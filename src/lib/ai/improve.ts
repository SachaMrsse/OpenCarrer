import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { resolveAI } from "@/lib/ai/resolve";
import { cleanAiText } from "@/lib/text/clean";
import { PLACEHOLDERS } from "@/lib/outreach/template";
import { PEOPLE_TARGETS, isPeopleTarget, type PeopleTarget } from "@/lib/outreach/lookup-plan";

// "Améliorer avec l'IA": one expert per field. The AI only reshapes what the user wrote (and
// their profile): it never invents an employer, a number or a degree.

export const IMPROVE_KINDS = ["headline", "summary", "background", "message_fr", "message_en", "signature"] as const;
export type ImproveKind = (typeof IMPROVE_KINDS)[number];

const RULES = `Règles absolues :
- N'invente rien : aucun employeur, chiffre, diplôme, outil ou résultat absent du texte ou du profil.
- Garde tous les chiffres exacts.
- Pas de tiret long, pas de markdown (**, #), pas de formules creuses (« passionné », « dynamique », « motivé »).
- Réponds uniquement avec le texte final, sans introduction ni commentaire.`;

const EXPERTS: Record<ImproveKind, { role: string; task: string; keepLines?: boolean; max: number }> = {
  headline: {
    role: "Tu es un coach carrière spécialiste des profils LinkedIn de jeunes diplômés en finance, VC et tech.",
    task: "Écris un titre professionnel d'une seule ligne (80 caractères maximum) : ce que la personne est et ce qu'elle vise, concret, lisible par un recruteur en 2 secondes. Exemple de forme : « Étudiant en master finance · Stage VC & M&A · ex-analyste chez X ».",
    max: 200,
  },
  summary: {
    role: "Tu es un recruteur senior qui réécrit des présentations de candidats pour qu'elles donnent envie d'appeler.",
    task: "Réécris la présentation à la première personne, en 3 à 5 phrases courtes : qui je suis, ce que j'ai fait de plus fort (avec un chiffre si le profil en donne), ce que je cherche. Ton direct et humain. Garde la langue du texte d'origine.",
    max: 900,
  },
  background: {
    role: "Tu es un rédacteur de CV expert qui structure un parcours pour qu'une IA puisse s'en servir ensuite.",
    task: "Restructure le parcours en sections, dans cet ordre si l'information existe : EXPÉRIENCES, PROJETS, FORMATION, COMPÉTENCES, LANGUES. Une ligne par élément : « Rôle, Entreprise, Lieu, Dates : réalisations avec chiffres ». Sections en majuscules sur leur propre ligne, éléments précédés de « - ». Ne supprime aucune information, corrige seulement l'ordre, les fautes et les répétitions.",
    keepLines: true,
    max: 6000,
  },
  message_fr: {
    role: "Tu es un expert des candidatures spontanées et des emails à froid qui obtiennent des réponses de recruteurs et de partners.",
    task: "Améliore ce modèle d'email en français : court (120 mots maximum hors variables), une idée par paragraphe, une demande claire à la fin (un échange de 15 minutes). Conserve EXACTEMENT toutes les variables entre doubles accolades, comme {{prenom}}, {{entreprise}}, {{accroche}}, {{recherche}}, {{interet}} : ne les traduis pas, ne les supprime pas. Vouvoiement.",
    keepLines: true,
    max: 2500,
  },
  message_en: {
    role: "You are an expert in cold emails and speculative job applications that get replies from recruiters and partners.",
    task: "Improve this English email template: short (120 words max, variables excluded), one idea per paragraph, one clear ask at the end (a 15-minute call). Keep EVERY variable in double braces EXACTLY as written, such as {{prenom}}, {{entreprise}}, {{accroche}}, {{recherche}}, {{interet}}: never translate or drop them. Answer in English.",
    keepLines: true,
    max: 2500,
  },
  signature: {
    role: "Tu es un spécialiste des signatures d'email professionnelles sobres.",
    task: "Propose une signature de 2 à 4 lignes : une formule de politesse adaptée à la langue du texte, puis {{nom}}, puis {{coordonnees}} (ces variables doivent rester telles quelles, Robin les remplit). Rien d'autre.",
    keepLines: true,
    max: 400,
  },
};

export async function profileContext(userId: string) {
  const [p] = await db.select().from(schema.profiles).where(eq(schema.profiles.userId, userId));
  const [u] = await db.select({ name: schema.user.name }).from(schema.user).where(eq(schema.user.id, userId));
  if (!p) return `Nom : ${u?.name ?? ""}`;
  return [
    `Nom : ${u?.name ?? ""}`,
    p.headline && `Titre : ${p.headline}`,
    p.targetRoles.length && `Postes visés : ${p.targetRoles.join(", ")}`,
    p.targetSectors.length && `Secteurs : ${p.targetSectors.join(", ")}`,
    p.availability && `Recherche : ${p.availability}`,
    p.summary && `Présentation : ${p.summary}`,
    p.background && `Parcours :\n${p.background.slice(0, 6000)}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export async function ask(userId: string, system: string, user: string, maxTokens: number) {
  const ai = await resolveAI(userId);
  if (!ai) throw new Error("Aucune IA connectée : va dans Key & Connect > Intelligence artificielle.");
  const res = await ai.provider.chat(ai.apiKey, {
    model: ai.model,
    system,
    maxTokens,
    messages: [{ role: "user", content: user }],
    signal: AbortSignal.timeout(120_000),
  });
  return res.text.trim();
}

export async function improveText(userId: string, kind: ImproveKind, text: string): Promise<string> {
  const e = EXPERTS[kind];
  const context = await profileContext(userId);
  const vars = kind.startsWith("message")
    ? `\n\nVariables disponibles (Robin les remplace pour chaque entreprise) :\n${PLACEHOLDERS.filter(
        ([v]) => v !== "{{objet}}",
      )
        .map(([v, d]) => `${v} : ${d}`)
        .join(
          "\n",
        )}\nUtilise au moins {{prenom}}, {{accroche}} et {{recherche}}. La signature est ajoutée à part : ne signe pas.`
    : "";
  const out = await ask(
    userId,
    `${e.role}\n\n${RULES}`,
    `${e.task}\n\nProfil de la personne (source de vérité) :\n${context}\n\nTexte actuel à améliorer${text.trim() ? "" : " (vide : écris-le à partir du profil)"} :\n"""\n${text.slice(0, 8000)}\n"""${vars}`,
    Math.ceil(e.max / 2) + 400,
  );
  // Lists and sections are wanted in the background and templates: only strip markdown emphasis there.
  const cleaned = e.keepLines
    ? out
        .replace(/\*\*(.+?)\*\*/g, "$1")
        .replace(/^#{1,6}\s+/gm, "")
        .replace(/\s*[—–]\s*/g, ", ")
    : cleanAiText(out);
  const final = cleaned.replace(/^["«»]+|["«»]+$/g, "").trim();
  if (!final) throw new Error("L'IA n'a rien renvoyé, réessaie.");
  // A template must keep every variable it had.
  for (const v of text.match(/\{\{\w+\}\}/g) ?? [])
    if (!final.includes(v)) throw new Error(`L'IA a retiré la variable ${v} : réessaie.`);
  return final.slice(0, e.max);
}

/** Which kinds of people to look for, given the profile (e.g. VC: partners + investment team). */
export async function suggestPeopleTargets(userId: string): Promise<PeopleTarget[]> {
  const context = await profileContext(userId);
  const list = PEOPLE_TARGETS.map((t) => `${t.id} : ${t.label} (${t.hint})`).join("\n");
  const out = await ask(
    userId,
    `Tu es un expert de la candidature spontanée : tu sais qui, dans une entreprise, répond à un candidat selon son métier.\n${RULES}`,
    `Profil :\n${context}\n\nTypes de personnes possibles :\n${list}\n\nChoisis les 2 ou 3 types les plus utiles pour ce profil. Réponds uniquement avec leurs identifiants séparés par des virgules (ex : talent,partners).`,
    100,
  );
  const ids = out
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(isPeopleTarget);
  return ids.length ? [...new Set(ids)] : ["talent", "partners"];
}

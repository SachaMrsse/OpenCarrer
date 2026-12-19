"use client";

import { useActionState, useState, useTransition } from "react";
import {
  createTestDraftAction,
  removeIntegrationAction,
  saveGoogleClientAction,
  saveIntegrationAction,
  testIntegrationAction,
  type ActionResult,
} from "@/app/(app)/settings/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import type { IntegrationStatus } from "@/lib/integrations/types";
import { ExtLink, Linkify } from "@/components/ui/linkify";
import { cn } from "@/lib/utils";
import { StatusBadge } from "./status-badge";

export interface IntegrationCardProps {
  id: string;
  name: string;
  category: string;
  description: string;
  capabilities: string[];
  requiresSecret: boolean;
  secretLabel: string;
  secretPlaceholder: string;
  fields: { key: string; label: string; placeholder: string; type?: string }[];
  setup: string[];
  costNote?: string;
  available: boolean;
  availableInPhase?: number;
  /** Connected through an OAuth redirect (Google, Microsoft) instead of a pasted key. */
  oauth?: {
    provider: "Google" | "Microsoft";
    start: string;
    /** False when the server has no OAuth app yet (client id and secret). */
    ready: boolean;
    redirect: string;
    /** The instance owner may paste the OAuth app's id and secret here. */
    canConfigure?: boolean;
  };
  view: {
    status: IntegrationStatus;
    source: "user" | "env" | null;
    secretHint: string | null;
    config: Record<string, string>;
    lastCheckedAt: string | null;
    lastMessage: string | null;
  };
}

export function IntegrationCard(p: IntegrationCardProps) {
  const [saveState, saveAction, saving] = useActionState<ActionResult | null, FormData>(saveIntegrationAction, null);
  const [other, setOther] = useState<ActionResult | null>(null);
  const [busy, startTransition] = useTransition();
  const result = other ?? saveState;
  const configured = Boolean(p.view.source);
  // Once connected, only the essentials: status, key hint, test. "Modifier" brings the rest back.
  const [editing, setEditing] = useState(false);
  const compact = p.view.status === "connected" && !editing;

  return (
    <div className="py-5">
      <div className="flex items-start justify-between gap-6">
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="text-sm font-medium">{p.name}</h3>
            <span className="text-xs text-muted-foreground">{p.category}</span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>
          {!compact && <p className="mt-1.5 text-xs text-muted-foreground/80">{p.capabilities.join(" · ")}</p>}
        </div>
        {p.available ? (
          <StatusBadge
            status={p.view.status}
            untested={configured && p.view.status === "not_configured" && !p.view.lastCheckedAt}
          />
        ) : (
          <span className="shrink-0 text-xs text-muted-foreground">Phase {p.availableInPhase}</span>
        )}
      </div>

      {/* Before the OAuth app exists, its own wizard comes first: these steps would only confuse. */}
      {!compact && !(p.oauth && !p.oauth.ready) && (
        <ol className="mt-4 max-w-xl list-decimal space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground">
          {p.setup.map((s) => (
            <li key={s}>
              <Linkify text={s} />
            </li>
          ))}
        </ol>
      )}
      {!compact && p.costNote && (
        <p className="mt-2 max-w-xl text-xs text-muted-foreground/80">
          <Linkify text={p.costNote} />
        </p>
      )}

      {p.id === "email" && p.view.status === "invalid_credentials" && (
        <div role="alert" className="mt-4 max-w-xl rounded-lg border border-warning/40 bg-warning/10 p-4 text-sm">
          <p className="font-medium">Ton mot de passe habituel ne marchera jamais ici.</p>
          <p className="mt-1 text-muted-foreground">
            Google refuse les connexions d&apos;apps avec le mot de passe du compte. Il faut un « mot de passe
            d&apos;application » : 16 lettres, créé pour Robin seulement, révocable à tout moment.
          </p>
          <ol className="mt-2 list-decimal space-y-1 pl-4 text-muted-foreground">
            <li>Active la validation en 2 étapes de ton compte Google (obligatoire).</li>
            <li>
              Ouvre{" "}
              <a
                className="font-medium text-foreground underline"
                href="https://myaccount.google.com/apppasswords"
                target="_blank"
                rel="noreferrer"
              >
                myaccount.google.com/apppasswords
              </a>
              , nomme-le « Robin » et copie les 16 lettres.
            </li>
            <li>Colle-les ci-dessous dans « Mot de passe d&apos;application », puis Enregistrer et tester.</li>
          </ol>
        </div>
      )}

      {p.available &&
        p.oauth &&
        !p.oauth.ready &&
        (p.oauth.provider === "Google" ? (
          <GoogleSetup redirect={p.oauth.redirect} canConfigure={Boolean(p.oauth.canConfigure)} />
        ) : (
          <OAuthSetup provider={p.oauth.provider} redirect={p.oauth.redirect} />
        ))}

      {p.available && p.oauth?.ready && (
        <div className="mt-4 space-y-3">
          {p.view.config.user && p.view.source === "user" && (
            <p className="text-sm">
              Boîte connectée : <span className="font-medium">{p.view.config.user}</span>
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <a href={p.oauth.start} className={buttonVariants({ variant: "ink", size: "sm" })}>
              {p.view.source === "user"
                ? `Reconnecter avec ${p.oauth.provider}`
                : `Se connecter avec ${p.oauth.provider}`}
            </a>
            {p.view.source === "user" && (
              <>
                <Button
                  type="button"
                  size="sm"
                  disabled={busy}
                  onClick={() => startTransition(async () => setOther(await testIntegrationAction(p.id)))}
                >
                  Tester
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={busy}
                  onClick={() => startTransition(async () => setOther(await createTestDraftAction(p.id)))}
                >
                  Créer un brouillon de test
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="danger"
                  disabled={busy}
                  onClick={() => startTransition(async () => setOther(await removeIntegrationAction(p.id)))}
                >
                  Déconnecter
                </Button>
              </>
            )}
          </div>
          {(other || p.view.lastMessage) && (
            <p className={cn("text-xs", other ? (other.ok ? "text-success" : "text-danger") : "text-muted-foreground")}>
              {other?.message ?? p.view.lastMessage}
            </p>
          )}
        </div>
      )}

      {p.available && !p.oauth && compact && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {p.view.secretHint && (
            <span className="mr-1 font-mono text-xs text-muted-foreground">Clé {p.view.secretHint}</span>
          )}
          <Button
            type="button"
            size="sm"
            disabled={busy}
            onClick={() => startTransition(async () => setOther(await testIntegrationAction(p.id)))}
          >
            {busy ? "Test…" : "Tester"}
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(true)}>
            Modifier
          </Button>
          {(other || p.view.lastMessage) && (
            <p
              className={cn(
                "basis-full text-xs",
                other ? (other.ok ? "text-success" : "text-danger") : "text-muted-foreground",
              )}
            >
              {other?.message ?? p.view.lastMessage}
            </p>
          )}
        </div>
      )}

      {p.available && !p.oauth && !compact && (
        <form
          action={(fd) => {
            setOther(null);
            saveAction(fd);
          }}
          className="mt-4 grid max-w-xl gap-3"
        >
          <input type="hidden" name="provider" value={p.id} />
          {p.fields.map((f) => (
            <div key={f.key} className="space-y-1.5">
              <Label htmlFor={`${p.id}-${f.key}`}>{f.label}</Label>
              <Input
                id={`${p.id}-${f.key}`}
                name={f.key}
                type={f.type ?? "text"}
                defaultValue={p.view.config[f.key] ?? ""}
                placeholder={f.placeholder}
              />
            </div>
          ))}
          {p.requiresSecret && (
            <div className="space-y-1.5">
              <Label htmlFor={`${p.id}-secret`}>{p.secretLabel}</Label>
              <Input
                id={`${p.id}-secret`}
                name="secret"
                type="password"
                autoComplete="off"
                placeholder={
                  p.view.secretHint ? `${p.view.secretHint} (laisser vide pour garder)` : p.secretPlaceholder
                }
              />
              {p.view.source === "env" && (
                <p className="text-xs text-muted-foreground">
                  Clé lue depuis le serveur (.env). Une clé saisie ici la remplace pour ton compte.
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button type="submit" variant="ink" size="sm" disabled={saving || busy}>
              {saving ? "Vérification…" : "Enregistrer et tester"}
            </Button>
            {configured && (
              <Button
                type="button"
                size="sm"
                disabled={saving || busy}
                onClick={() => startTransition(async () => setOther(await testIntegrationAction(p.id)))}
              >
                {busy ? "Test…" : "Tester"}
              </Button>
            )}
            {p.id === "email" && p.view.status === "connected" && (
              <Button
                type="button"
                size="sm"
                disabled={saving || busy}
                onClick={() => startTransition(async () => setOther(await createTestDraftAction(p.id)))}
              >
                Créer un brouillon de test
              </Button>
            )}
            {p.requiresSecret && p.view.source === "user" && (
              <Button
                type="button"
                size="sm"
                variant="danger"
                disabled={saving || busy}
                onClick={() => startTransition(async () => setOther(await removeIntegrationAction(p.id)))}
              >
                Retirer
              </Button>
            )}
            {p.view.status === "connected" && (
              <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>
                Fermer
              </Button>
            )}
          </div>

          {(result || p.view.lastMessage) && (
            <p
              className={cn("text-xs", result ? (result.ok ? "text-success" : "text-danger") : "text-muted-foreground")}
            >
              {result?.message ?? p.view.lastMessage}
            </p>
          )}
        </form>
      )}
    </div>
  );
}

/** One-time steps for whoever hosts Robin: create the OAuth app, then restart. */
function OAuthSetup({ provider, redirect }: { provider: "Google" | "Microsoft"; redirect: string }) {
  const google = provider === "Google";
  return (
    <div className="mt-4 max-w-xl rounded-xl bg-muted/60 p-4 text-sm">
      <p className="font-medium">Une seule fois : créer l&apos;app {provider} de ton Robin (5 minutes, gratuit)</p>
      <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-muted-foreground">
        {google ? (
          <>
            <li>
              Ouvre <ExtLink href="https://console.cloud.google.com/projectcreate">console.cloud.google.com</ExtLink>,
              crée un projet « Robin », puis active l&apos;API{" "}
              <ExtLink href="https://console.cloud.google.com/apis/library/gmail.googleapis.com">Gmail API</ExtLink>.
            </li>
            <li>
              <ExtLink href="https://console.cloud.google.com/auth/overview">Écran de consentement OAuth</ExtLink> :
              type <b>Externe</b>, ajoute ton adresse dans{" "}
              <ExtLink href="https://console.cloud.google.com/auth/audience">Utilisateurs test</ExtLink>.
            </li>
            <li>
              <ExtLink href="https://console.cloud.google.com/apis/credentials">Identifiants</ExtLink> :{" "}
              <b>Créer un ID client OAuth</b>, type <b>Application Web</b>.
            </li>
          </>
        ) : (
          <li>
            Ouvre{" "}
            <ExtLink href="https://entra.microsoft.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade">
              entra.microsoft.com
            </ExtLink>
            , App registrations, New registration (comptes professionnels ou scolaires).
          </li>
        )}
        <li>
          URI de redirection autorisée :{" "}
          <code className="rounded bg-surface px-1 py-0.5 text-[11px] text-foreground select-all">{redirect}</code>
        </li>
        <li>
          Colle l&apos;ID et le secret dans le fichier <code>.env.local</code> (
          <code>
            {google ? "GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET" : "MICROSOFT_CLIENT_ID / MICROSOFT_CLIENT_SECRET"}
          </code>
          ), puis relance Robin.
        </li>
      </ol>
    </div>
  );
}

const GOOGLE_STEPS = ["Projet", "Consentement", "Identifiants", "Coller"] as const;

/** Gmail setup as a wizard: one step on screen, « Suivant » to go on, the id and secret pasted at the end. */
function GoogleSetup({ redirect, canConfigure }: { redirect: string; canConfigure: boolean }) {
  const [step, setStep] = useState(0);
  const [copied, setCopied] = useState(false);
  const [state, save, saving] = useActionState(saveGoogleClientAction, null);
  const last = GOOGLE_STEPS.length - 1;
  return (
    <div className="mt-4 max-w-xl rounded-xl bg-muted/60 p-4 text-sm">
      <p className="font-medium">Une seule fois : créer l&apos;app Google de ton Robin (5 minutes, gratuit)</p>
      <ol className="mt-3 flex gap-1.5" aria-label="Étapes">
        {GOOGLE_STEPS.map((label, i) => (
          <li key={label} className="flex-1">
            <button
              type="button"
              onClick={() => setStep(i)}
              aria-current={i === step ? "step" : undefined}
              className="w-full text-left"
            >
              <span className={cn("block h-1 rounded-full", i <= step ? "bg-primary" : "bg-border")} />
              <span className={cn("mt-1 block text-[11px]", i === step ? "text-foreground" : "text-muted-foreground")}>
                {i + 1}. {label}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-4 min-h-24 space-y-2 text-xs leading-relaxed text-muted-foreground">
        {step === 0 && (
          <>
            <p>
              Ouvre <ExtLink href="https://console.cloud.google.com/projectcreate">console.cloud.google.com</ExtLink> et
              crée un projet nommé « Robin ».
            </p>
            <p>
              Puis active l&apos;
              <ExtLink href="https://console.cloud.google.com/apis/library/gmail.googleapis.com">
                API Gmail
              </ExtLink>{" "}
              (bouton « Activer »).
            </p>
          </>
        )}
        {step === 1 && (
          <>
            <p>
              Ouvre l&apos;
              <ExtLink href="https://console.cloud.google.com/auth/overview">écran de consentement OAuth</ExtLink>,
              choisis le type <b className="text-foreground">Externe</b>, nom de l&apos;app « Robin ».
            </p>
            <p>
              Dans <ExtLink href="https://console.cloud.google.com/auth/audience">Audience</ExtLink>, ajoute ton adresse
              Gmail dans <b className="text-foreground">Utilisateurs test</b>.
            </p>
          </>
        )}
        {step === 2 && (
          <>
            <p>
              Ouvre <ExtLink href="https://console.cloud.google.com/apis/credentials">Identifiants</ExtLink>, puis{" "}
              <b className="text-foreground">Créer des identifiants, ID client OAuth</b>, type{" "}
              <b className="text-foreground">Application Web</b>.
            </p>
            <p>Dans « URI de redirection autorisés », ajoute exactement :</p>
            <p className="flex items-center gap-2">
              <code className="rounded bg-surface px-1.5 py-1 text-[11px] text-foreground select-all">{redirect}</code>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(redirect);
                  setCopied(true);
                }}
                className="rounded-full px-2 py-0.5 text-[11px] text-foreground ring-1 ring-border hover:bg-surface"
              >
                {copied ? "Copié" : "Copier"}
              </button>
            </p>
            <p>Google affiche alors un ID client et un secret : garde la fenêtre ouverte.</p>
          </>
        )}
        {step === 3 &&
          (canConfigure ? (
            <form action={save} className="space-y-3">
              <p>
                Colle les deux valeurs de ton ID client OAuth « Robin ». Elles sont dans{" "}
                <ExtLink href="https://console.cloud.google.com/apis/credentials">Identifiants</ExtLink>, clique sur le
                client Robin : l&apos;ID est en haut, le secret dans « Client secrets ». Si le secret est masqué, clique
                « Add secret » pour en créer un nouveau.
              </p>
              <p>Une clé API (elle commence par AIza…) ne marche pas ici : elle ne donne accès à aucune boîte mail.</p>
              <div className="space-y-1">
                <Label htmlFor="google-client-id">ID client</Label>
                <Input
                  id="google-client-id"
                  name="clientId"
                  required
                  autoComplete="off"
                  placeholder="123456-abc.apps.googleusercontent.com"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="google-client-secret">Secret client</Label>
                <Input
                  id="google-client-secret"
                  name="clientSecret"
                  type="password"
                  required
                  autoComplete="off"
                  placeholder="GOCSPX-…"
                />
              </div>
              <Button type="submit" variant="ink" size="sm" disabled={saving}>
                {saving ? "Enregistrement…" : "Enregistrer l'app Google"}
              </Button>
              {state && (
                <p role="status" className={state.ok ? "text-success" : "text-danger"}>
                  {state.message}
                </p>
              )}
            </form>
          ) : (
            <p>Seul le propriétaire de ce Robin peut coller l&apos;ID client et le secret.</p>
          ))}
      </div>

      <div className="mt-4 flex items-center justify-between">
        <Button type="button" size="sm" variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>
          Précédent
        </Button>
        {step < last && (
          <Button type="button" size="sm" variant="ink" onClick={() => setStep(step + 1)}>
            C&apos;est fait, suivant
          </Button>
        )}
      </div>
    </div>
  );
}

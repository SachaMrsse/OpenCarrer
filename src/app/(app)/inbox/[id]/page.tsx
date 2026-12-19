import { ArrowLeft, ExternalLink, ImageOff, Reply } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConnectOutlook } from "@/components/inbox/connect-outlook";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { withOutlook } from "@/lib/email/mailbox";
import { getOutlookMessage, isGraphId } from "@/lib/email/microsoft";
import { getTrackedMail, isGmailId } from "@/lib/email/gmail-inbox";
import { sanitizeEmailHtml } from "@/lib/email/sanitize";
import { MissingIntegrationError } from "@/lib/integrations/credentials";

// The email is shown in an iframe without scripts or same-origin access, and with a CSP that
// forbids any network request except images the user chose to load.
const frameDoc = (body: string, images: boolean) => `<!doctype html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data: ${images ? "https:" : ""}">
<base target="_blank">
<style>body{margin:0;padding:20px;font:14px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#1a1a1a;background:#fff;word-wrap:break-word}img{max-width:100%;height:auto}table{max-width:100%}pre{white-space:pre-wrap}</style>
</head><body>${body}</body></html>`;

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export default async function MessagePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ images?: string }>;
}) {
  const user = await requireUser();
  const raw = decodeURIComponent((await params).id);
  // "g_<id>": a Gmail message (only from a tracked sender). Otherwise an Outlook (Graph) id.
  const gmailId = raw.startsWith("g_") ? raw.slice(2) : null;
  if (gmailId ? !isGmailId(gmailId) : !isGraphId(raw)) notFound();
  const images = (await searchParams).images === "1";

  let m: {
    subject: string;
    fromName: string;
    fromAddress: string;
    to: string[];
    receivedAt: string;
    body: { contentType: "html" | "text"; content: string };
    webLink: string | null;
    company?: { id: string; name: string } | null;
  };
  try {
    if (gmailId) {
      const g = await getTrackedMail(user.id, gmailId);
      if (!g) notFound();
      m = { ...g, to: g.to ? [g.to] : [] };
    } else m = await withOutlook(user.id, (token) => getOutlookMessage(token, raw));
  } catch (err) {
    if (err instanceof MissingIntegrationError) return <ConnectOutlook reason="expired" />;
    return (
      <EmptyState
        title="Message illisible"
        action={
          <Link href="/inbox" className={buttonVariants({ variant: "ghost", size: "md" })}>
            Retour à la boîte
          </Link>
        }
      >
        {err instanceof Error ? err.message : "Erreur."}
      </EmptyState>
    );
  }

  const isHtml = m.body.contentType === "html";
  const clean = isHtml
    ? sanitizeEmailHtml(m.body.content, { remoteImages: images })
    : { html: `<pre>${escape(m.body.content)}</pre>`, blockedImages: 0 };
  const replyHref = `/inbox?compose=1&to=${encodeURIComponent(m.fromAddress)}&subject=${encodeURIComponent(
    /^re\s*:/i.test(m.subject) ? m.subject : `RE: ${m.subject}`,
  )}`;

  return (
    <article>
      <Link
        href="/inbox"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Boîte de réception
      </Link>
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 max-w-3xl">
          <h1 className="font-display text-[2.2rem] leading-[1.1] tracking-tight">{m.subject}</h1>
          <p className="mt-3 text-sm">
            <span className="font-medium">{m.fromName}</span>{" "}
            {m.fromAddress && <span className="text-xs text-muted-foreground">&lt;{m.fromAddress}&gt;</span>}
          </p>
          {m.company && (
            <Link
              href={`/companies/${m.company.id}`}
              className="mt-1 inline-block text-xs text-primary hover:underline"
            >
              {m.company.name}
            </Link>
          )}
          <p className="mt-0.5 text-xs text-muted-foreground">
            À {m.to.join(", ") || "toi"} ·{" "}
            {new Date(m.receivedAt).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" })}
          </p>
        </div>
        <div className="flex gap-2">
          {m.fromAddress && !gmailId && (
            <Link href={replyHref} className={buttonVariants({ variant: "ink", size: "md" })}>
              <Reply className="size-4" /> Répondre
            </Link>
          )}
          {m.webLink && (
            <a
              href={m.webLink}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: gmailId ? "ink" : "ghost", size: "md" })}
            >
              {gmailId ? "Répondre dans Gmail" : "Ouvrir dans Outlook"} <ExternalLink className="size-3.5" />
            </a>
          )}
        </div>
      </header>
      {clean.blockedImages > 0 && !images && (
        <p className="mb-3 flex items-center gap-2 text-xs text-muted-foreground">
          <ImageOff className="size-3.5" />
          {clean.blockedImages} image{clean.blockedImages > 1 ? "s" : ""} masquée{clean.blockedImages > 1 ? "s" : ""} :
          elles peuvent prévenir l&apos;expéditeur que tu as ouvert le mail.
          <Link href={`?images=1`} className="underline hover:text-foreground">
            Afficher les images
          </Link>
        </p>
      )}
      <iframe
        title={`Contenu du message : ${m.subject}`}
        sandbox="allow-popups allow-popups-to-escape-sandbox"
        referrerPolicy="no-referrer"
        srcDoc={frameDoc(clean.html, images)}
        className="h-[70vh] w-full rounded-xl border border-border bg-white"
      />
    </article>
  );
}

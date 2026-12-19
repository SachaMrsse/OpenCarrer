import { Fragment } from "react";

// Bare domains in help text ("myaccount.google.com/permissions") become real links.
const URL_RE = /\b((?:https?:\/\/)?(?:[a-z0-9-]+\.)+(?:com|io|ai|dev|org|net|fr|app)(?:\/[^\s,;)»]*)?)/gi;

export function Linkify({ text }: { text: string }) {
  const parts = text.split(URL_RE);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <a
            key={i}
            href={/^https?:\/\//.test(part) ? part : `https://${part.replace(/\.$/, "")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-foreground underline decoration-primary/50 underline-offset-2 hover:decoration-primary"
          >
            {part.replace(/^https?:\/\//, "").replace(/\.$/, "")}
          </a>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

/** A link written inline in a step: "Ouvre <ExtLink href=…>console.cloud.google.com</ExtLink>". */
export function ExtLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-foreground underline decoration-primary/50 underline-offset-2 hover:decoration-primary"
    >
      {children}
    </a>
  );
}

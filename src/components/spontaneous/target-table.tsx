import { ExternalLink, Search } from "lucide-react";
import Link from "next/link";
import { EmailStatus } from "@/components/crm/email-status";
import { Monogram } from "@/components/folder/monogram";
import { Badge } from "@/components/ui/badge";
import type { SpontaneousTarget } from "@/lib/data/companies";
import { STATUS_LABELS } from "@/lib/stats/labels";
import { TIERS, tierLabel } from "@/lib/outreach/tiers";
import { cn } from "@/lib/utils";

const day = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });

/** LinkedIn people search for that person: free, opens in the user's own session. */
function linkedinSearch(name: string | undefined, company: string) {
  const q = [name, company].filter(Boolean).join(" ");
  return `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(q)}`;
}

function TierDot({ tier }: { tier: string | null }) {
  const i = TIERS.findIndex((t) => t.id === tier);
  return (
    <span className="inline-flex items-center gap-2 text-xs whitespace-nowrap text-muted-foreground">
      <span
        className="size-2 rounded-full ring-1 ring-black/10"
        style={{ background: i >= 0 ? `var(--track-${i + 1}-ink)` : "var(--neutral)" }}
      />
      {tierLabel(tier)}
    </span>
  );
}

const TH = "px-3 py-2.5 text-left font-mono text-[10px] font-normal tracking-widest text-muted-foreground uppercase";

export function TargetTable({ rows, now }: { rows: SpontaneousTarget[]; now: Date }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-surface">
      <table className="w-full text-sm">
        <thead className="border-b border-border">
          <tr>
            <th className={TH}>Catégorie</th>
            <th className={TH}>Entreprise</th>
            <th className={TH}>Contact</th>
            <th className={TH}>Mail</th>
            <th className={TH}>LinkedIn</th>
            <th className={TH}>Relance</th>
            <th className={TH}>Statut</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((r) => {
            const due = r.followUp && r.followUp <= now;
            return (
              <tr key={r.id} className="align-top hover:bg-muted/40">
                <td className="px-3 py-3">
                  <TierDot tier={r.tier} />
                </td>
                <td className="max-w-56 px-3 py-3">
                  <Link href={`/companies/${r.id}`} className="flex items-center gap-2.5 font-medium hover:underline">
                    <Monogram name={r.name} />
                    <span className="truncate">{r.name}</span>
                  </Link>
                  <p className="mt-0.5 truncate pl-8.5 text-xs text-muted-foreground">
                    {[r.priority && `Priorité ${r.priority}`, r.target, r.location].filter(Boolean).join(" · ") ||
                      r.domain ||
                      "—"}
                  </p>
                </td>
                <td className="max-w-52 px-3 py-3">
                  {r.contact ? (
                    <>
                      <p className="truncate">{r.contact.fullName}</p>
                      <p className="truncate text-xs text-muted-foreground">{r.contact.title ?? "—"}</p>
                    </>
                  ) : (
                    <span className="text-xs text-muted-foreground">Décideur à identifier</span>
                  )}
                </td>
                <td className="px-3 py-3">
                  {r.contact?.email ? (
                    <div className="space-y-1">
                      <a href={`mailto:${r.contact.email}`} className="block truncate text-sm hover:underline">
                        {r.contact.email}
                      </a>
                      <EmailStatus status={r.contact.emailStatus} />
                    </div>
                  ) : (
                    <EmailStatus status="unknown" />
                  )}
                </td>
                <td className="px-3 py-3">
                  {r.contact?.linkedinUrl ? (
                    <a
                      href={r.contact.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs hover:underline"
                    >
                      Profil <ExternalLink className="size-3" />
                    </a>
                  ) : (
                    <a
                      href={linkedinSearch(r.contact?.fullName, r.name)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                      title="Recherche LinkedIn, sans crédit"
                    >
                      <Search className="size-3" /> Chercher
                    </a>
                  )}
                </td>
                <td className="px-3 py-3 text-xs whitespace-nowrap tabular-nums">
                  {r.followUp ? (
                    <span className={cn(due ? "font-medium text-danger" : "text-muted-foreground")}>
                      {due ? "À relancer" : day.format(r.followUp)}
                    </span>
                  ) : (
                    <span className="text-muted-foreground/60">—</span>
                  )}
                </td>
                <td className="px-3 py-3">
                  {r.application ? (
                    <Badge tone={r.application.status === "preparing" ? "neutral" : "primary"}>
                      {STATUS_LABELS[r.application.status]}
                    </Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">À préparer</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

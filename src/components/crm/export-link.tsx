import { Download } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { ExportType } from "@/lib/export/xlsx";

/** Plain download link: the route answers with an .xlsx file. Same label on every page. */
export function ExportLink({ type }: { type: ExportType }) {
  return (
    <a
      href={`/export/${type}`}
      download
      title="Télécharger en Excel (.xlsx)"
      className={buttonVariants({ variant: "ghost", size: "md" })}
    >
      <Download className="size-3.5" />
      Exporter
    </a>
  );
}

import { Download } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { ExportType } from "@/lib/export/xlsx";

/** Plain download link: the route answers with an .xlsx file. */
export function ExportLink({ type, label = "Exporter Excel" }: { type: ExportType; label?: string }) {
  return (
    <a href={`/export/${type}`} download className={buttonVariants({ variant: "ghost", size: "md" })}>
      <Download className="size-3.5" />
      {label}
    </a>
  );
}

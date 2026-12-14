"use client";

import { useRouter } from "next/navigation";
import { ImportPanel } from "@/components/crm/import-panel";

/** Spontaneous target list: every tab of the workbook, company-only rows accepted. */
export function ImportList() {
  const router = useRouter();
  return <ImportPanel mode="spontaneous" compact onDone={() => router.refresh()} />;
}

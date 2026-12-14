"use client";

import { useRouter } from "next/navigation";
import { ImportPanel } from "./import-panel";

export function ImportSection() {
  const router = useRouter();
  return (
    <div className="mb-8">
      <ImportPanel onDone={() => router.refresh()} />
    </div>
  );
}

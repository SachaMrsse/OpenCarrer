"use client";

import { useRouter } from "next/navigation";
import { ImportPanel } from "./import-panel";

export function ImportSection() {
  const router = useRouter();
  return (
    <div>
      <ImportPanel onDone={() => router.refresh()} />
    </div>
  );
}

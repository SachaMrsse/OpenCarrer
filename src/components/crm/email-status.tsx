import { Badge } from "@/components/ui/badge";

// Never present a guessed address as verified.
const MAP: Record<string, { label: string; tone: "success" | "neutral" | "warning" | "primary" }> = {
  verified: { label: "Vérifié", tone: "success" },
  provided: { label: "Fourni par toi", tone: "primary" },
  guessed: { label: "Supposé", tone: "warning" },
  unknown: { label: "À trouver", tone: "neutral" },
};

export function EmailStatus({ status }: { status: string }) {
  const s = MAP[status] ?? MAP.unknown;
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

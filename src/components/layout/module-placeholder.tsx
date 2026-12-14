import type { UpcomingModule } from "@/lib/navigation";
import { PageHeader } from "./page-header";

// Honest placeholder: says what the module will do and when. No fake buttons.
export function ModulePlaceholder({ item }: { item: UpcomingModule }) {
  return (
    <>
      <PageHeader title={item.label} description={item.purpose} />
      <div className="max-w-lg rounded-lg border border-dashed border-border p-6">
        <p className="text-sm font-medium">Pas encore construit</p>
        <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
          {item.upcoming.map((u) => (
            <li key={u} className="flex gap-2">
              <span className="mt-2 size-1 shrink-0 rounded-full bg-neutral" />
              {u}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

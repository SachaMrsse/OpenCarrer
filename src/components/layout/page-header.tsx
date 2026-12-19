import { PixelRobin } from "@/components/brand/pixel-robin";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  /** Small mono label above the title, e.g. the module name. */
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="eyebrow mb-2 flex items-center gap-1.5">
            <PixelRobin className="h-3 w-auto text-foreground" breast="var(--dot-robin)" />
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-[2.75rem] leading-[1]">{title}</h1>
        {description && <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

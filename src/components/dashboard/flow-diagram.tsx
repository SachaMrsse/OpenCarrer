"use client";

import { sankey, sankeyLinkHorizontal, type SankeyLink, type SankeyNode } from "d3-sankey";
import { useEffect, useMemo, useRef, useState } from "react";
import type { FlowGraph } from "@/lib/stats/funnel";
import { NODE_TONES, STATUS_LABELS } from "@/lib/stats/labels";
import { cn, formatDate } from "@/lib/utils";
import type { Status } from "@/lib/stats/funnel";

interface AppRow {
  id: string;
  title: string;
  company: string | null;
  status: Status;
  date: string;
  kind: "job" | "spontaneous";
}

type N = { id: string; label: string; value: number };
type L = { source: string; target: string; value: number; applicationIds: string[] };

const HEIGHT = 440;
const LABEL_SPACE = 190;

const fill = (id: string) => `var(--flow-${NODE_TONES[id] ?? "neutral"})`;

export function FlowDiagram({ graph, applications }: { graph: FlowGraph; applications: AppRow[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState<{ label: string; ids: string[] } | null>(null);
  const [hover, setHover] = useState<string | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);

  const layout = useMemo(() => {
    if (width === 0 || graph.nodes.length === 0) return null;
    const generator = sankey<N, L>()
      .nodeId((d) => d.id)
      .nodeWidth(5)
      .nodePadding(22)
      .nodeSort(null)
      .extent([
        [1, 8],
        [Math.max(width - LABEL_SPACE, 200), HEIGHT - 8],
      ]);
    return generator({
      nodes: graph.nodes.map((n) => ({ ...n })),
      links: graph.links.map((l) => ({ ...l })),
    });
  }, [graph, width]);

  const byId = useMemo(() => new Map(applications.map((a) => [a.id, a])), [applications]);
  const selectedApps = selected ? selected.ids.map((id) => byId.get(id)).filter(Boolean) as AppRow[] : [];

  return (
    <div>
      <div ref={ref} className="w-full">
        {layout && (
          <svg width={width} height={HEIGHT} role="img" aria-label="Flux des candidatures">
            <g fill="none">
              {layout.links.map((l: SankeyLink<N, L>, i) => {
                const target = l.target as SankeyNode<N, L>;
                const key = `${(l.source as SankeyNode<N, L>).id}-${target.id}`;
                return (
                  <path
                    key={i}
                    d={sankeyLinkHorizontal()(l) ?? undefined}
                    stroke={fill(target.id)}
                    strokeWidth={Math.max(1, l.width ?? 1)}
                    strokeOpacity={hover === key ? 0.75 : 0.4}
                    className="cursor-pointer transition-[stroke-opacity]"
                    onMouseEnter={() => setHover(key)}
                    onMouseLeave={() => setHover(null)}
                    onClick={() =>
                      setSelected({
                        label: `${(l.source as SankeyNode<N, L>).label} → ${target.label}`,
                        ids: l.applicationIds,
                      })
                    }
                  >
                    <title>{`${(l.source as SankeyNode<N, L>).label} → ${target.label} : ${l.value}`}</title>
                  </path>
                );
              })}
            </g>
            {layout.nodes.map((n) => (
              <g
                key={n.id}
                className="cursor-pointer"
                onClick={() => setSelected({ label: n.label, ids: graph.members[n.id] ?? [] })}
              >
                <rect
                  x={n.x0}
                  y={n.y0}
                  width={(n.x1 ?? 0) - (n.x0 ?? 0)}
                  height={Math.max(2, (n.y1 ?? 0) - (n.y0 ?? 0))}
                  rx={1.5}
                  fill={fill(n.id)}
                />
                <text
                  x={(n.x1 ?? 0) + 8}
                  y={((n.y0 ?? 0) + (n.y1 ?? 0)) / 2}
                  dy="0.35em"
                  className="fill-foreground text-[12px] font-medium"
                >
                  {n.label}
                  <tspan className="fill-muted-foreground font-normal" dx={6}>
                    {n.value}
                  </tspan>
                </text>
              </g>
            ))}
          </svg>
        )}
      </div>

      {selected && (
        <div className="mt-6 border-t border-border pt-5">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-medium">
              {selected.label} <span className="text-muted-foreground">· {selectedApps.length}</span>
            </p>
            <button onClick={() => setSelected(null)} className="text-xs text-muted-foreground hover:text-foreground">
              Fermer
            </button>
          </div>
          <ul className="max-h-72 divide-y divide-border overflow-auto">
            {selectedApps.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-4 py-2 text-sm">
                <span className="min-w-0 truncate">
                  {a.title}
                  {a.company && <span className="text-muted-foreground"> · {a.company}</span>}
                </span>
                <span className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
                  <span className={cn(a.kind === "spontaneous" && "text-primary")}>
                    {a.kind === "spontaneous" ? "Spontanée" : "Offre"}
                  </span>
                  <span>{STATUS_LABELS[a.status]}</span>
                  <span className="w-14 text-right">{formatDate(a.date)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

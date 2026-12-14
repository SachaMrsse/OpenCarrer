const TONES = ["#d9534f", "#3b5bdb", "#2f9e6b", "#e8890c", "#7b4fd6", "#0c8599", "#c2255c", "#495057"];

/** Company mark without calling any logo service (no third-party request, no tracking). */
export function Monogram({ name }: { name: string }) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (
    <span
      aria-hidden
      className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-[11px] font-semibold text-white"
      style={{ background: TONES[h % TONES.length] }}
    >
      {name.trim()[0]?.toUpperCase() ?? "?"}
    </span>
  );
}

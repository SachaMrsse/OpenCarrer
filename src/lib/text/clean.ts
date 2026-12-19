// Strips the typography that makes text look machine-written: markdown emphasis, bullets,
// headings, em and en dashes used as punctuation, curly quotes around plain words.

export function cleanAiText(s: string): string {
  return s
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/(^|\s)\*(\S[^*\n]*?)\*(?=\s|[.,;:!?]|$)/g, "$1$2")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*(?:[-*•]|\d+[.)])\s+/gm, "")
    .replace(/\s*[—–]\s*/g, ", ")
    .replace(/,\s*,/g, ",")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export interface IntelLine {
  label: string | null;
  text: string;
}

/** Splits a company brief into "Label : text" lines (labels optional). */
export function intelLines(intel: string): IntelLine[] {
  return intel
    .split(/\n+/)
    .map((raw) => cleanAiText(raw))
    .filter(Boolean)
    .map((line) => {
      const m = line.match(/^([^:.]{2,40}?)\s?:\s+(.+)$/);
      return m ? { label: m[1].replace(/\s*\/\s*/g, " / ").trim(), text: m[2].trim() } : { label: null, text: line };
    });
}

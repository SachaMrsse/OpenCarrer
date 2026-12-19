/** Exa summaries often start with "# Name Name is…": keep only the sentence. */
export function cleanSnippet(text: string, name: string) {
  let s = text
    .replace(/^#+\s*/, "")
    .replace(/\s+/g, " ")
    .trim();
  const n = name.trim();
  while (n && s.toLowerCase().startsWith(`${n.toLowerCase()} ${n.toLowerCase()}`)) s = s.slice(n.length + 1);
  return s.slice(0, 280);
}

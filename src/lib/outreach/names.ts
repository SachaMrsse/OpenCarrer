const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/-/g, " ")
    .replace(/[^a-z ]/g, "")
    .trim();

/** Same person if every word of the name we have appears in theirs ("Jean Dupont" = "Jean-Marc Dupont"). */
export function sameName(ours: string, theirs: string) {
  const want = plain(ours)
    .split(/\s+/)
    .filter((w) => w.length > 1);
  const have = new Set(plain(theirs).split(/\s+/));
  return want.length >= 2 && want.every((w) => have.has(w));
}

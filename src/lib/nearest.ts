import type { Entry } from "./catalogSearch";

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

/** How many letters to add, drop, change or swap to turn one word into the other. */
function edits(a: string, b: string) {
  const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i++) {
    rows[i] = [i];
    for (let j = 1; j <= b.length; j++) {
      rows[i][j] = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + Number(a[i - 1] !== b[j - 1]),
        i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]
          ? rows[i - 2][j - 2] + 1
          : Infinity,
      );
    }
  }
  return rows[a.length][b.length];
}

/**
 * The pages a broken link may have meant. Search also finds companies by what
 * they do, which suits a reader who can see the words they typed; here only a
 * name or an address like the link's will do.
 */
export function nearest(query: string, results: Entry[]) {
  const wanted = plain(query);
  const numbers = (text: string) => text.replace(/\D/g, "");
  const like = (text: string) => {
    const name = plain(text);
    return wanted.length > 2 && name.length > 2 &&
      (name.includes(wanted) || wanted.startsWith(name) || // 555 California is no misspelling of 650.
        (numbers(wanted) === numbers(name) && edits(wanted, name) <= wanted.length / 5));
  };
  return results
    .filter((r) => (r.selection || r.landmark) && r.group !== "Open Roles" && [r.name, r.detail.split(" · ")[0]].some(like))
    .slice(0, 4);
}

// Return a character offset at a natural paragraph/line break without changing
// a single character of the original article. Short articles stay uninterrupted.
export function findInlineAdBreak(body: string): number | null {
  const words = (value: string) => value.trim().split(/\s+/).filter(Boolean).length;
  const total = words(body);
  if (total < 120) return null;

  const breaks = /\r?\n(?:[ \t]*\r?\n)*/g;
  let match: RegExpExecArray | null;
  let last = 0;
  let before = 0;
  let best: number | null = null;
  let score = Infinity;

  while ((match = breaks.exec(body)) !== null) {
    before += words(body.slice(last, match.index));
    const end = match.index + match[0].length;
    last = end;
    if (before < 40 || total - before < 40) continue;

    // Prefer paragraph boundaries over single line breaks at comparable positions.
    const paragraph = /\n[ \t\r]*\n/.test(match[0]);
    const distance = Math.abs(before - total / 2) + (paragraph ? 0 : 8);
    if (distance < score) {
      score = distance;
      best = end;
    }
  }
  return best;
}

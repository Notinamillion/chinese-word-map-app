// Daily Sentences: which sentence to show for a target word.
const HAN = /[㐀-鿿]/;
export const isKnownish = (s) => s === 'known' || s === 'ignored';

// How many words of sentence `s` (other than the target) you don't know yet. Words you're learning count
// half: seeing them again in other sentences is the repetition you want.
export function unknownWords(s, target, status) {
  let unknown = 0;
  for (const t of s[3]) {
    if (!Array.isArray(t) || t[0] === target) continue;
    const st = status.get(t[0]);
    if (!isKnownish(st)) unknown += st === 'learning' ? 0.5 : 1;
  }
  return unknown;
}

// The easiest unseen sentence: as few unknown words as possible (one new thing at a time), then
// 6-14 Chinese characters long. Returns [sentence, unknown words] or [null, Infinity].
export function pickSentence(candidates, target, status, exclude) {
  let best = null;
  let bestScore = Infinity;
  let bestUnknown = Infinity;
  for (const s of candidates) {
    if (exclude.has(s[0])) continue;
    const unknown = unknownWords(s, target, status);
    const chars = [...s[1]].filter((c) => HAN.test(c)).length;
    const lengthCost = chars < 6 ? (6 - chars) * 2 : Math.max(0, chars - 14);
    const score = unknown * 10 + lengthCost;
    if (score < bestScore) {
      best = s;
      bestScore = score;
      bestUnknown = unknown;
    }
  }
  return [best, bestUnknown];
}

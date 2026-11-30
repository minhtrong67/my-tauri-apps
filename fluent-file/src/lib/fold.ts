/** lower-case and strip accents (also Vietnamese, đ -> d) so "tai lieu" finds "Tài liệu" */
export const fold = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();

/** 0 = no match. Every word of the query has to match; higher is better (exact > prefix > word start > contains > letters in order). */
export function matchScore(text: string, words: string[]): number {
  if (!words.length) return 1;
  const hay = fold(text); let total = 0;
  for (const w of words) {
    let s = 0;
    if (hay === w) s = 100;
    else if (hay.startsWith(w)) s = 80;
    else {
      const i = hay.indexOf(w);
      if (i > 0) s = /[\s._\-()[\]]/.test(hay[i - 1]) ? 60 : 40;
      else if (w.length >= 3) { // letters in order, e.g. "scrsht" -> "Screenshot"
        let j = 0; for (let k = 0; k < hay.length && j < w.length; k++) if (hay[k] === w[j]) j++;
        if (j === w.length) s = 12;
      }
    }
    if (!s) return 0;
    total += s;
  }
  return total / words.length;
}

/**
 * Folds Latin letters with diacritics to their base letter (é -> e, ñ -> n,
 * ç -> c). Only the Latin-1/Latin Extended range is touched, so Persian,
 * Arabic and CJK text is left exactly as it was.
 */
export function foldLatin(value: string): string {
  return value
    .replace(/œ/g, 'oe')
    .replace(/Œ/g, 'OE')
    .replace(/æ/g, 'ae')
    .replace(/[\u00C0-\u024F]/g, (c) => c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
}

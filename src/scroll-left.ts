/**
 * Converts between a raw `scrollLeft` and the distance from the start edge.
 * Both directions use the same formula, because negation is its own inverse.
 * In RTL `scrollLeft` is 0 at the start edge and decreases from there
 */
export function convertScrollLeft(value: number, isRtl: boolean): number {
  const sign = isRtl ? -1 : 1;
  return sign * value;
}

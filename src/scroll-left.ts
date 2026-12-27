/**
 * How `scrollLeft` behaves in a right-to-left scroller.
 * `"negative"` is 0 at the start edge and decreases from there (Chrome, Firefox).
 * `"reverse"` is the scrollable maximum at the start edge and decreases to 0 (older Safari)
 */
export type RtlScrollModel = "negative" | "reverse";

/**
 * Converts between a raw `scrollLeft` and the distance from the start edge.
 * Both directions use the same formula, because each model is its own inverse.
 * `max` is the scrollable distance (`scrollWidth - clientWidth`), used only by the reverse model
 */
export function convertScrollLeft(
  value: number,
  isRtl: boolean,
  model: RtlScrollModel,
  max: number,
): number {
  if (!isRtl) return value;
  return model === "negative" ? -value : max - value;
}

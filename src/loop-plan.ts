/** How items are laid out so that they can loop */
export interface LoopPlan {
  /** Number of items that are at least partly visible */
  visible: number;
  /** Number of items to lay out: the visible ones plus spares on both sides */
  total: number;
}

/** Tolerance for size differences caused by rounding (px) */
const TOLERANCE = 1;

/** Spare items to keep on each side, enough not to hit the edge when sent repeatedly */
const SPARE = 8;

/** Decides the layout. `undefined` when everything fits or sizes are not available yet */
export function planLoop({
  count,
  itemWidth,
  step,
  width,
}: {
  count: number;
  itemWidth: number;
  /** Distance between items (item width + gap) */
  step: number;
  /** Width of the area that shows the items */
  width: number;
}): LoopPlan | undefined {
  if (step <= 0 || (count - 1) * step + itemWidth <= width + TOLERANCE)
    return undefined;
  const visible = Math.ceil((width - TOLERANCE) / step);
  // Half of the items must fit on one side, so that any item can be reached in one go
  const spare = Math.max(SPARE * 2, Math.ceil(count / 2) + 1);
  const setCount = Math.ceil((visible + spare) / count);
  return { visible, total: count * setCount };
}

/**
 * Returns how many items to move from the start to the end so that the target has equal spares on both sides.
 * Negative means from the end to the start. Items that are currently visible are never moved.
 * @param position current position in items from the left (fractional while scrolling)
 * @param target position to scroll to
 */
export function countLoopShift(
  { visible, total }: LoopPlan,
  position: number,
  target: number,
): number {
  const spare = total - visible;
  const shift = target - Math.floor(spare / 2);
  return Math.max(
    Math.min(shift, Math.floor(position)),
    Math.ceil(position) - spare,
  );
}

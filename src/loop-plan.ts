/** 途切れずに送るための、項目の並べ方 */
export interface LoopPlan {
  /** 画面に一部でも見える項目の枚数 */
  visible: number;
  /** 並べる項目の枚数。見える分のほかに、左右に控えを置けるだけ要る */
  total: number;
}

/** 小数の丸めで生じる、寸法のずれの許容（px） */
const TOLERANCE = 1;

/** 左右に控えておく枚数。素早く続けて送っても、端に当たらないだけ要る */
const SPARE = 8;

/** 項目の並べ方を決める。すべて収まっているか、寸法が取れていないときは `undefined` */
export function planLoop({
  count,
  itemWidth,
  step,
  width,
}: {
  count: number;
  itemWidth: number;
  /** 項目 1 枚分の送り幅（項目の幅 + 間隔） */
  step: number;
  /** 項目を並べる場所の幅 */
  width: number;
}): LoopPlan | undefined {
  if (step <= 0 || (count - 1) * step + itemWidth <= width + TOLERANCE)
    return undefined;
  const visible = Math.ceil((width - TOLERANCE) / step);
  const setCount = Math.ceil((visible + SPARE * 2) / count);
  return { visible, total: count * setCount };
}

/**
 * 送った先の左右に同じだけ項目が残るように、左端から右端へ付け替える枚数を返す。負の数は右端から左端へ。
 * 今見えている項目は付け替えない
 * @param position 今の位置（左から何枚目か。送っている途中は小数）
 * @param target 送る先の位置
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

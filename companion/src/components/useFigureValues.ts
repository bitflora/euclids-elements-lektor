import { useEffect, useState } from "react";
import { evaluate, figureBus } from "../lib/measure";

/**
 * Magnitudes read from the figure on screen — expressions in its letters
 * (lib/measure.ts) — and followed as it is dragged. Null until all are positive.
 */
export function useFigureValues(exprs: readonly string[] | undefined): number[] | null {
  const [values, setValues] = useState<number[] | null>(null);
  const key = exprs?.join("|");
  useEffect(() => {
    if (!exprs) return;
    return figureBus.subscribe((f) => {
      if (!f) return;
      const vs = exprs.map((e) => evaluate(f, e));
      if (vs.every((x) => Number.isFinite(x) && x > 0)) setValues(vs);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return values;
}

// Book V, Def. 5 and Def. 7 as a picture: the grid of comparisons that the
// definition of "same ratio" calls for. Row m, column n of the left grid
// compares mA with nB; the right grid compares mC with nD. Two ratios are the
// same exactly when the two grids agree in every cell, for every m and n; a
// cell where they disagree is the witness Def. 7 asks for.
import { useEffect, useMemo, useState } from "react";
import { evaluate, figureBus } from "../lib/measure";

export type GridPreset = { label: string; a: number; b: number; c: number; d: number };

const R2 = Math.SQRT2;
export const GRID_PRESETS: Record<string, GridPreset[]> = {
  same: [
    { label: "6 : 4 and 9 : 6", a: 6, b: 4, c: 9, d: 6 },
    { label: "Two squares' diagonal : side", a: 7 * R2, b: 7, c: 10 * R2, d: 10 },
    { label: "3 : 2 and 4 : 3", a: 3, b: 2, c: 4, d: 3 },
    { label: "Diagonal : side and 1.41 : 1", a: 10 * R2, b: 10, c: 14.1, d: 10 },
  ],
  greater: [
    { label: "3 : 2 and 4 : 3", a: 3, b: 2, c: 4, d: 3 },
    { label: "Diagonal : side and 1.41 : 1", a: 10 * R2, b: 10, c: 14.1, d: 10 },
    { label: "6 : 4 and 9 : 6", a: 6, b: 4, c: 9, d: 6 },
  ],
};

const G = 12; // cells per side
const CELL = 12;
const AXIS = 18;
const GRID_W = AXIS + G * CELL;
const GAP = 16;

/** −1, 0, 1 for x < y, x = y, x > y, allowing for rounding. */
function cmp(x: number, y: number) {
  const eps = 1e-9 * Math.max(Math.abs(x), Math.abs(y), 1);
  return Math.abs(x - y) <= eps ? 0 : x > y ? 1 : -1;
}

type Witness = { m: number; n: number; first: boolean }; // first: A : B is the greater

/** The witness pair of Def. 7 with the least m (then least n), or null if the ratios are the same. */
function findWitness(a: number, b: number, c: number, d: number): Witness | null {
  if (cmp(a * d, b * c) === 0) return null;
  for (let m = 1; m <= 1_000_000; m++) {
    const lo = Math.max(1, Math.floor(Math.min((m * a) / b, (m * c) / d)));
    const hi = Math.ceil(Math.max((m * a) / b, (m * c) / d));
    for (let n = lo; n <= hi; n++) {
      const s1 = cmp(m * a, n * b);
      const s2 = cmp(m * c, n * d);
      if (s1 > 0 && s2 <= 0) return { m, n, first: true };
      if (s2 > 0 && s1 <= 0) return { m, n, first: false };
    }
  }
  return null;
}

/** "3A", but "3 arc BC": a multiplier, run on to a short name. */
const times = (k: number | string, name: string) => (name.includes(" ") ? `${k} ${name}` : `${k}${name}`);

const SIGN = { 1: ">", 0: "=", [-1]: "<" } as Record<number, string>;
const fmt = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(3).replace(/0+$/, ""));

/**
 * `live`: instead of sliders, take A, B, C, D from the figure on screen — four
 * expressions in its letters (lib/measure.ts) — and follow it as it is dragged.
 */
export function MultiplesGrid({
  mode = "same",
  live,
}: {
  mode?: "same" | "greater";
  live?: { exprs: [string, string, string, string]; names: [string, string, string, string] };
}) {
  const presets = GRID_PRESETS[mode];
  const [v, setV] = useState(presets[0]);
  const N = (live?.names ?? ["A", "B", "C", "D"]) as [string, string, string, string];
  const liveKey = live?.exprs.join("|");
  useEffect(() => {
    if (!live) return;
    return figureBus.subscribe((f) => {
      if (!f) return;
      const [a, b, c, d] = live.exprs.map((e) => evaluate(f, e));
      if ([a, b, c, d].every((x) => Number.isFinite(x) && x > 0)) setV({ label: "", a, b, c, d });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveKey]);
  const [win, setWin] = useState({ m0: 0, n0: 0 }); // the grid shows m0+1 … m0+G, n0+1 … n0+G
  const [hover, setHover] = useState<{ m: number; n: number } | null>(null);

  const { a, b, c, d } = v;
  const witness = useMemo(() => findWitness(a, b, c, d), [a, b, c, d]);
  const same = cmp(a * d, b * c) === 0;
  const inView = (m: number, n: number) => m > win.m0 && m <= win.m0 + G && n > win.n0 && n <= win.n0 + G;

  const set = (k: "a" | "b" | "c" | "d") => (e: React.ChangeEvent<HTMLInputElement>) => {
    setV({ ...v, [k]: Number(e.target.value), label: "" });
    setWin({ m0: 0, n0: 0 });
  };

  const grid = (x: number, y: number, other: [number, number], dx: number, names: [string, string]) => {
    const cells = [];
    for (let i = 0; i < G; i++) {
      for (let j = 0; j < G; j++) {
        const m = win.m0 + i + 1;
        const n = win.n0 + j + 1;
        const s = cmp(m * x, n * y);
        const t = cmp(m * other[0], n * other[1]);
        const isW = witness && witness.m === m && witness.n === n;
        const isH = hover && hover.m === m && hover.n === n;
        cells.push(
          <rect
            key={`${i}-${j}`}
            x={dx + AXIS + j * CELL + 0.5}
            y={AXIS + i * CELL + 0.5}
            width={CELL - 1}
            height={CELL - 1}
            className={`mg-c mg-${s > 0 ? "gt" : s < 0 ? "lt" : "eq"}${s !== t ? " mg-diff" : ""}${isW ? " mg-w" : ""}${isH ? " mg-h" : ""}`}
            onPointerEnter={() => setHover({ m, n })}
          >
            <title>{`${times(m, names[0])} ${SIGN[s]} ${times(n, names[1])}`}</title>
          </rect>,
        );
      }
    }
    const labels = [];
    for (let i = 0; i < G; i++) {
      if (i % 4 !== 0 && i !== G - 1) continue;
      labels.push(
        <text key={`r${i}`} className="mg-ax" x={dx + AXIS - 3} y={AXIS + i * CELL + CELL - 3} textAnchor="end">
          {win.m0 + i + 1}
        </text>,
        <text key={`c${i}`} className="mg-ax" x={dx + AXIS + i * CELL + CELL / 2} y={AXIS - 4} textAnchor="middle">
          {win.n0 + i + 1}
        </text>,
      );
    }
    return (
      <g>
        <text className="mg-ax mg-axname" x={dx + 1} y={9}>
          m↓ n→
        </text>
        {labels}
        {cells}
        <text className="mg-cap" x={dx + AXIS + (G * CELL) / 2} y={AXIS + G * CELL + 14} textAnchor="middle">
          {`${times("m", names[0])} against ${times("n", names[1])}`}
        </text>
      </g>
    );
  };

  // Bars for A, B (left) and C, D (right), each pair on its own scale: they may be of different kinds.
  const bars = (p: number, q: number, dx: number, names: [string, string]) => {
    const off = 8 + 8 * Math.max(names[0].length, names[1].length);
    const k = (GRID_W - off - 6) / Math.max(p, q);
    return (
      <g>
        {[p, q].map((len, i) => (
          <g key={i}>
            <text className="fig-label" x={dx} y={14 + i * 18}>
              {names[i]}
            </text>
            <line className={i ? "l" : "l2"} x1={dx + off} x2={dx + off + len * k} y1={9 + i * 18} y2={9 + i * 18} />
          </g>
        ))}
      </g>
    );
  };

  const h = hover;
  const hs = h && [cmp(h.m * a, h.n * b), cmp(h.m * c, h.n * d)];

  return (
    <div className="mg" onPointerLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${2 * GRID_W + GAP} 40`} className="mg-bars" aria-hidden="true">
        {bars(a, b, 0, [N[0], N[1]])}
        {bars(c, d, GRID_W + GAP, [N[2], N[3]])}
      </svg>
      <svg
        viewBox={`0 0 ${2 * GRID_W + GAP} ${AXIS + G * CELL + 20}`}
        role="img"
        aria-label="Comparisons of multiples: mA with nB on the left, mC with nD on the right"
      >
        {grid(a, b, [c, d], 0, [N[0], N[1]])}
        {grid(c, d, [a, b], GRID_W + GAP, [N[2], N[3]])}
      </svg>
      <p className="mg-legend">
        <span className="mg-key mg-gt" /> greater <span className="mg-key mg-eq" /> equal <span className="mg-key mg-lt" /> less
        <span className="mg-key mg-diff-key" /> the grids disagree
      </p>

      <p className="mg-status" aria-live="polite">
        {h && hs ? (
          <>
            m = {h.m}, n = {h.n}: {times(h.m, N[0])} {SIGN[hs[0]]} {times(h.n, N[1])} and {times(h.m, N[2])} {SIGN[hs[1]]}{" "}
            {times(h.n, N[3])} —{" "}
            {hs[0] === hs[1] ? "alike." : <b>they differ.</b>}
          </>
        ) : same ? (
          <>
            <b>Same ratio.</b> Every comparison agrees, for every m and n, not only those shown.
            {!live && !hasEqualCell(a, b) ?" No cell is ever “equal”: the magnitudes are incommensurable." : ""}
          </>
        ) : witness ? (
          <>
            <b>Not the same ratio.</b> At m = {witness.m}, n = {witness.n}: {witness.m}
            {witness.first ? "A > " : "C > "}
            {witness.n}
            {witness.first ? "B" : "D"} but {witness.m}
            {witness.first ? "C ≤ " : "A ≤ "}
            {witness.n}
            {witness.first ? "D" : "B"}, so {witness.first ? "A : B" : "C : D"} is the greater ratio (Def. 7).
            {!inView(witness.m, witness.n) && " That pair is off the grid: every comparison shown agrees."}
          </>
        ) : (
          <>The ratios differ, but only for very large multiples.</>
        )}
      </p>

      <div className="mg-controls">
        {witness && !inView(witness.m, witness.n) && (
          <button
            type="button"
            className="btn-quiet small"
            onClick={() => setWin({ m0: Math.max(0, witness.m - G / 2), n0: Math.max(0, witness.n - G / 2) })}
          >
            Show m = {witness.m}, n = {witness.n}
          </button>
        )}
        {(win.m0 > 0 || win.n0 > 0) && (
          <button type="button" className="btn-quiet small" onClick={() => setWin({ m0: 0, n0: 0 })}>
            Back to m, n = 1
          </button>
        )}
      </div>

      {!live && (
      <>
      <div className="mg-sliders">
        {(["a", "b", "c", "d"] as const).map((k) => (
          <label key={k}>
            <span className="fig-label">{k.toUpperCase()}</span>
            <input type="range" min={1} max={20} step={0.5} value={v[k]} onChange={set(k)} />
            <span className="mg-val">{fmt(v[k])}</span>
          </label>
        ))}
      </div>
      <div className="mg-presets">
        {presets.map((p) => (
          <button
            key={p.label}
            type="button"
            className={`btn-quiet small${p.label === v.label ? " on" : ""}`}
            onClick={() => {
              setV(p);
              setWin({ m0: 0, n0: 0 });
            }}
          >
            {p.label}
          </button>
        ))}
      </div>
      </>
      )}
    </div>
  );
}

/** Whether mA = nB for some m, n (A, B commensurable), judged up to a large bound. */
function hasEqualCell(a: number, b: number) {
  for (let m = 1; m <= 2000; m++) if (cmp((m * a) / b, Math.round((m * a) / b)) === 0) return true;
  return false;
}

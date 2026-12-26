// Book V explorations: what the operations on proportions do, followed live on
// the figure. V.16 (alternation) as two pairs of grids of multiples; V.22 and
// V.23 (ex aequali, in order and perturbed) as two ratios chained through a
// middle term.
import { useState, type ReactNode } from "react";
import { MultiplesGrid } from "./MultiplesGrid";
import { useFigureValues } from "./useFigureValues";

const fmt = (x: number) => (Number.isFinite(x) ? x.toFixed(3) : "—");

// ─── V.16: alternation ───────────────────────────────────────────────────
/**
 * A : B against C : D, and below it A : C against B : D. The figure's D is the
 * fourth proportional, so both pairs agree; the slider spoils D, and both fail.
 */
export function Alternation() {
  const [a, b, c, fourth] = useFigureValues(["A", "B", "C", "D"]) ?? [60, 50, 55, (50 * 55) / 60];
  const [percent, setPercent] = useState(100);
  const d = (fourth * percent) / 100;
  return (
    <div className="wg">
      <h5 className="wg-head">
        Given: <i>A</i> : <i>B</i> and <i>C</i> : <i>D</i>
      </h5>
      <MultiplesGrid given={{ values: [a, b, c, d], names: ["A", "B", "C", "D"] }} />
      <div className="wg-sliders">
        <label className="wg-slider">
          <span className="wg-sl-name">
            Change <i className="wg-l">D</i>
          </span>
          <input type="range" min={70} max={130} step={1} value={percent} onChange={(e) => setPercent(Number(e.target.value))} />
          <span className="mg-val">{percent}%</span>
        </label>
      </div>
      <p className="wg-status">
        {percent === 100 ? (
          <>
            <i>D</i> is the fourth proportional, as in the figure: both pairs of grids agree.
          </>
        ) : (
          <>
            Here <i>D</i> is {percent}% of the fourth proportional (the figure keeps the true one): neither proportion holds.{" "}
            <button type="button" className="btn-quiet small" onClick={() => setPercent(100)}>
              Restore D
            </button>
          </>
        )}
      </p>
      <h5 className="wg-head">
        Alternately: <i>A</i> : <i>C</i> and <i>B</i> : <i>D</i>
      </h5>
      <MultiplesGrid given={{ values: [a, c, b, d], names: ["A", "C", "B", "D"] }} />
    </div>
  );
}

// ─── V.22, V.23: ex aequali ──────────────────────────────────────────────
export type ChainOrder = "ordered" | "perturbed";

/** The E and F that the hypotheses fix, given A, B, C and D. */
export function chain(order: ChainOrder, a: number, b: number, c: number, d: number): { e: number; f: number } {
  if (order === "ordered") return { e: (d * b) / a, f: (d * c) / a }; // A : B = D : E, B : C = E : F
  const e = (d * c) / b; // B : C = D : E
  return { e, f: (e * b) / a }; // A : B = E : F
}

// Centres of the three columns, and of the two gaps between them, where the links run.
const COL = [60, 181, 302];
const MID = [120.5, 241.5];
const BAR = 84;

export function RatioChain({ order: initial }: { order: ChainOrder }) {
  const [order, setOrder] = useState(initial);
  const [a, b, c, d] = useFigureValues(["A", "B", "C", "D"]) ?? [40, 50, 60, 40];
  const { e, f } = chain(order, a, b, c, d);
  const crossed = order === "perturbed";
  // The ratios above and below, each with the colour of the one it is equal to.
  const above = [
    { names: ["A", "B"], value: a / b, tone: 1 },
    { names: ["B", "C"], value: b / c, tone: 2 },
  ];
  const below = [
    { names: ["D", "E"], value: d / e, tone: crossed ? 2 : 1 },
    { names: ["E", "F"], value: e / f, tone: crossed ? 1 : 2 },
  ];

  const row = (names: string[], values: number[], y: number, labelY: number) => {
    const k = BAR / Math.max(...values); // each row on its own scale: the two may be of different kinds
    return values.map((v, i) => (
      <g key={names[i]}>
        <line className="l" x1={COL[i] - (v * k) / 2} x2={COL[i] + (v * k) / 2} y1={y} y2={y} />
        <text className="fig-label" x={COL[i]} y={labelY} textAnchor="middle">
          {names[i]}
        </text>
      </g>
    ));
  };
  const link = (i: number, tone: number, tip: number, spine: number) => {
    const inset = 5; // two links meet at the middle term without touching
    const [x1, x2] = [COL[i] + (i ? inset : 0), COL[i + 1] - (i ? 0 : inset)];
    return <path className={`rc-link rc-${tone}`} d={`M${x1} ${tip}V${spine}H${x2}V${tip}`} />;
  };
  const ratioText = (r: { names: string[]; value: number; tone: number }, x: number, y: number) => (
    <text className={`fig-note rc-text rc-${r.tone}`} x={x} y={y} textAnchor="middle">
      {r.names.join(" : ")} = {fmt(r.value)}
    </text>
  );
  const product = (whole: string, rs: typeof above): ReactNode => (
    <tr>
      <th scope="row">{whole}</th>
      {rs.map((r, i) => (
        <td key={i}>
          {i ? "× " : ""}
          <span className={`rc-val rc-${r.tone}`}>{fmt(r.value)}</span>
        </td>
      ))}
      <td>= {fmt(rs[0].value * rs[1].value)}</td>
    </tr>
  );

  return (
    <div className="wg">
      <div className="tabs wg-tabs" role="tablist">
        {(["ordered", "perturbed"] as const).map((o) => (
          <button key={o} role="tab" aria-selected={order === o} className={order === o ? "on" : ""} onClick={() => setOrder(o)}>
            {o === "ordered" ? "In order (V.22)" : "Crosswise (V.23)"}
          </button>
        ))}
      </div>
      <svg
        viewBox="0 0 362 206"
        role="img"
        aria-label={
          crossed
            ? "A : B is linked to E : F, and B : C to D : E: the links cross"
            : "A : B is linked to D : E, and B : C to E : F: the links run straight down"
        }
      >
        {above.map((r, i) => (
          <g key={i}>
            {ratioText(r, MID[i], 12)}
            {link(i, r.tone, 34, 20)}
            <path className={`rc-wire rc-${r.tone}`} d={`M${MID[i]} 20V72L${MID[crossed ? 1 - i : i]} 134V186`} />
          </g>
        ))}
        {below.map((r, i) => (
          <g key={i}>
            {link(i, r.tone, 172, 186)}
            {ratioText(r, MID[i], 200)}
          </g>
        ))}
        {row(["A", "B", "C"], [a, b, c], 42, 58)}
        {row(["D", "E", "F"], [d, e, f], 164, 156)}
      </svg>
      <table className="wg-table">
        <tbody>
          {product("A : C", above)}
          {product("D : F", below)}
        </tbody>
      </table>
      <p className="wg-status">
        <b>
          <i>A</i> : <i>C</i> = <i>D</i> : <i>F</i>.
        </b>{" "}
        {crossed
          ? "The same two ratios are chained, but in the opposite order, and the ends come out the same."
          : "The same two ratios are chained in the same order."}{" "}
        <i>B</i> and <i>E</i> are each the end of one ratio and the start of the next, so they drop out.
        {order !== initial && (
          <>
            {" "}
            (<i>E</i> and <i>F</i> are found here for this arrangement; the figure keeps its own.)
          </>
        )}
      </p>
    </div>
  );
}

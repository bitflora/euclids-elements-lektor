// Book VI explorations: small interactive pictures that show what a proposition
// or definition says in a way the construction figure cannot — a graph, a family
// of cases, a quantity followed as something is varied. Shown in the panel's
// Explore tab (propositions) or in place of a static figure (definitions).
import { useState, type ReactNode } from "react";

const fmt = (x: number, d = 3) => (Number.isFinite(x) ? x.toFixed(d) : "—");
const near = (x: number, y: number, tol = 2e-3) => Math.abs(x - y) <= tol * Math.max(1, Math.abs(x), Math.abs(y));

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  show,
}: {
  label: ReactNode;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  show?: string;
}) {
  return (
    <label className="wg-slider">
      <span className="wg-sl-name">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <span className="mg-val">{show ?? fmt(value, 2)}</span>
    </label>
  );
}

const I = ({ children }: { children: ReactNode }) => <i className="wg-l">{children}</i>;

// ─── VI.27–29: application of areas as a graph ───────────────────────────
// AB = a = 1. The defect (or excess) is a figure of the shape of D, whose sides
// are as 1 : k; drawn as rectangles (any fixed angle behaves the same, every
// area being multiplied by the same sine).
//   defect, applied side x:  area = k·x·(a − x)   (greatest, a²k/4, at x = a/2)
//   excess, overshoot x:     area = k·x·(a + x)
export function ApplicationGraph({ mode }: { mode: "greatest" | "defect" | "excess" }) {
  const excess = mode === "excess";
  const [k, setK] = useState(0.8);
  const [x, setX] = useState(excess ? 0.4 : 0.7);
  const f = (t: number) => (excess ? k * t * (1 + t) : k * t * (1 - t));
  const yMax = excess ? 2 * k * 1.08 : (k / 4) * 1.45;
  const [cFrac, setCFrac] = useState(excess ? 0.35 : 0.55); // C as a fraction of the graph's height
  const C = cFrac * yMax;
  const greatest = k / 4;

  // Roots of f(x) = C.
  const disc = excess ? 1 + (4 * C) / k : 1 - (4 * C) / k;
  const roots = excess ? [(-1 + Math.sqrt(disc)) / 2] : disc >= 0 ? [(1 + Math.sqrt(disc)) / 2, (1 - Math.sqrt(disc)) / 2] : [];
  const cut = mode === "greatest" ? "K" : excess ? "P" : "S";

  // Picture of the application on AB.
  const PW = 300;
  const span = excess ? 2 : 1;
  // One scale for both directions, so the defect keeps the shape of D; the
  // picture is as tall as the tallest figure the slider can make.
  const u = Math.min((PW - 40) / span, 120 / k);
  const ox = 18;
  const base = k * u + 8;
  const picH = base + 20;
  const X = (t: number) => ox + t * u;
  const h = excess ? k * x * u : k * (1 - x) * u;
  const applied = excess ? [X(0), X(1 + x)] : [X(0), X(x)];
  const rest = excess ? [X(1), X(1 + x)] : [X(x), X(1)];

  // Graph.
  const GW = 300;
  const GH = 150;
  const gx = 26;
  const gy = 8;
  const xMax = 1;
  const PX = (t: number) => gx + (t / xMax) * (GW - gx - 8);
  const PY = (v: number) => gy + (GH - gy - 20) * (1 - v / yMax);
  const curve = Array.from({ length: 81 }, (_, i) => {
    const t = (i / 80) * xMax;
    return `${i ? "L" : "M"}${PX(t).toFixed(1)},${PY(f(t)).toFixed(1)}`;
  }).join("");

  const onRoot = roots.some((r) => near(r, x, 4e-3));

  return (
    <div className="wg">
      <svg viewBox={`0 0 ${PW + 20} ${picH}`} aria-label="The parallelogram applied to AB, with its defect or excess" role="img">
        {!excess && (
          <>
            <rect className="thin" x={X(0)} y={base - k * 0.5 * u} width={X(1) - X(0)} height={k * 0.5 * u} />
            <line className="thin" x1={X(0.5)} y1={base - k * 0.5 * u} x2={X(0.5)} y2={base} />
          </>
        )}
        {X(span) + 60 < PW + 20 && (
          <g>
            <rect className="fill2" x={PW - 30} y={base - 34 * k} width={34} height={34 * k} />
            <text className="fig-label" x={PW - 17} y={base + 15}>
              D
            </text>
          </g>
        )}
        <rect className="fill" x={applied[0]} y={base - h} width={applied[1] - applied[0]} height={h} />
        <rect className="fill2" x={rest[0]} y={base - h} width={rest[1] - rest[0]} height={h} />
        <line className="l" x1={X(0)} y1={base} x2={X(1)} y2={base} />
        {excess && <line className="thin" x1={X(1)} y1={base} x2={X(1 + x)} y2={base} />}
        <text className="fig-label" x={X(0) - 4} y={base + 15}>
          A
        </text>
        <text className="fig-label" x={X(1) - 4} y={base + 15}>
          B
        </text>
        <text className="fig-label" x={(excess ? X(1 + x) : X(x)) - 3} y={base + 15}>
          {cut}
        </text>
      </svg>

      <svg viewBox={`0 0 ${GW + 20} ${GH}`} role="img" aria-label="Area of the applied parallelogram against where it ends">
        <line className="wg-axis" x1={gx} y1={PY(0)} x2={GW} y2={PY(0)} />
        <line className="wg-axis" x1={gx} y1={gy} x2={gx} y2={PY(0)} />
        <text className="fig-note" x={GW - 4} y={PY(0) + 14} textAnchor="end">
          {excess ? "overshoot BP" : `A${cut}`} →
        </text>
        <text className="fig-note" x={gx - 4} y={gy + 8} textAnchor="end">
          area
        </text>
        {!excess && (
          <>
            <text className="fig-note" x={PX(0.5)} y={PY(0) + 14} textAnchor="middle">
              half
            </text>
            <line className="thin" x1={PX(0.5)} y1={PY(greatest)} x2={PX(0.5)} y2={PY(0)} />
          </>
        )}
        <path className="l2" d={curve} />
        {mode !== "greatest" && (
          <>
            <line className="wg-c" x1={gx} y1={PY(C)} x2={GW} y2={PY(C)} />
            <text className="fig-label" x={GW + 2} y={PY(C) + 4}>
              C
            </text>
            {roots.map((r, i) => (
              <circle key={i} className="wg-root" cx={PX(r)} cy={PY(C)} r={4} />
            ))}
          </>
        )}
        {mode === "greatest" && <circle className="wg-root" cx={PX(0.5)} cy={PY(greatest)} r={4} />}
        <line className="wg-now" x1={PX(x)} y1={PY(f(x))} x2={PX(x)} y2={PY(0)} />
        <circle className="wg-pt" cx={PX(x)} cy={PY(f(x))} r={3.5} />
      </svg>

      <p className="wg-status" aria-live="polite">
        {mode === "greatest" ? (
          <>
            Applied figure on <I>A{cut}</I>: {fmt(f(x))}. On the half: {fmt(greatest)}. It falls short by {fmt(greatest - f(x))} ={" "}
            <I>k</I>(½ − <I>x</I>)², the small figure the gnomon leaves out{near(x, 0.5) ? " — here nothing: this is the greatest." : "."}
          </>
        ) : excess ? (
          <>
            Applied figure: {fmt(f(x))}, <I>C</I> = {fmt(C)}
            {onRoot ? <b> — equal: this is the application.</b> : "."} The curve rises without limit, so the line <I>C</I> always
            meets it once: VI.29 has no condition.
          </>
        ) : roots.length ? (
          <>
            Applied figure: {fmt(f(x))}, <I>C</I> = {fmt(C)}
            {onRoot ? <b> — equal: this is an application.</b> : "."} Two points work: Euclid constructs the one with{" "}
            <I>AS</I> longer than the half; the other is its mirror image.
          </>
        ) : (
          <>
            <b>Impossible:</b> <I>C</I> = {fmt(C)} is greater than the figure on the half, {fmt(greatest)}. The line misses the curve
            — this is the condition VI.27 imposes on VI.28.
          </>
        )}
      </p>

      <div className="wg-sliders">
        <Slider label={excess ? <>BP</> : <>A{cut}</>} value={x} min={0} max={1} step={0.005} onChange={setX} show={fmt(x, 2)} />
        {mode !== "greatest" && <Slider label={<I>C</I>} value={cFrac} min={0.02} max={0.98} step={0.005} onChange={setCFrac} show={fmt(C, 2)} />}
        <Slider label={<>shape of <I>D</I></>} value={k} min={0.3} max={2} step={0.05} onChange={setK} show={`1 : ${fmt(k, 2)}`} />
      </div>
      <div className="mg-presets">
        {mode === "greatest" && (
          <button type="button" className="btn-quiet small" onClick={() => setX(0.5)}>
            Apply to the half
          </button>
        )}
        {roots.map((r, i) => (
          <button key={i} type="button" className="btn-quiet small" onClick={() => setX(r)}>
            {excess ? "Solve" : i === 0 ? "Euclid's solution" : "The other solution"}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── VI.19–20: the duplicate ratio ───────────────────────────────────────
export function DuplicateRatio() {
  const [k, setK] = useState(3);
  const isInt = near(k, Math.round(k), 1e-6);
  // A scalene triangle, base along the bottom: B = (0,0), C = (1,0), A above.
  const apex = { x: 0.32, y: 0.78 };
  const W = 320;
  const small = 46;
  const big = small * k;
  const scale = Math.min(1, 190 / big, 200 / (big * apex.y + 1));
  const s = small * scale;
  const L = s * k;
  const top = 12;
  const by = top + L * apex.y;
  const bx = 14;
  const P = (x: number, y: number, len: number, x0: number) => `${(x0 + x * len).toFixed(1)},${(by - y * len).toFixed(1)}`;
  const tri = (len: number, x0: number) => [P(0, 0, len, x0), P(1, 0, len, x0), P(apex.x, apex.y, len, x0)].join(" ");

  // Lines parallel to each side at steps of 1/k cut the big triangle into k² copies.
  const grid: ReactNode[] = [];
  if (isInt) {
    const n = Math.round(k);
    const pt = (u: number, v: number) => {
      // barycentric-ish: point = B + u·(C − B) + v·(A − B)
      const x = u + v * apex.x;
      const y = v * apex.y;
      return [bx + x * L, by - y * L];
    };
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const lines = [
        [pt(0, t), pt(1 - t, t)], // parallel to BC
        [pt(t, 0), pt(t, 1 - t)], // parallel to BA
        [pt(t, 0), pt(0, t)], // parallel to AC
      ];
      lines.forEach(([p, q], j) => grid.push(<line key={`${i}-${j}`} className="thin" x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} />));
    }
  }
  const sx = bx + L + 24;

  // Euclid's third proportional: BC : EF = EF : BG.
  const BC = k;
  const EF = 1;
  const BG = 1 / k;
  const barU = 150 / Math.max(BC, 1);

  return (
    <div className="wg">
      <svg viewBox={`0 0 ${W} ${by + 18}`} role="img" aria-label="Two similar triangles, the greater cut into copies of the less">
        <polygon className="fill" points={tri(L, bx)} />
        {grid}
        <polygon className="fill2" points={tri(s, sx)} />
        <text className="fig-label" x={bx + L / 2 - 14} y={by + 15}>
          ABC
        </text>
        <text className="fig-label" x={sx + s / 2 - 12} y={by + 15}>
          DEF
        </text>
      </svg>
      <svg viewBox="0 0 320 58" aria-label="The lines BC, EF and the third proportional BG" role="img">
        {[
          ["BC", BC, "l2"],
          ["EF", EF, "l"],
          ["BG", BG, "l"],
        ].map(([n, v, c], i) => (
          <g key={n as string}>
            <text className="fig-label" x={4} y={14 + i * 18}>
              {n}
            </text>
            <line className={c as string} x1={34} x2={34 + (v as number) * barU} y1={10 + i * 18} y2={10 + i * 18} />
          </g>
        ))}
      </svg>
      <p className="wg-status">
        <I>BC</I> : <I>EF</I> = {fmt(k, 2)}; <I>ABC</I> : <I>DEF</I> = {fmt(k * k, 2)} = ({fmt(k, 2)})². With <I>BG</I> the third
        proportional (<I>BC</I> : <I>EF</I> = <I>EF</I> : <I>BG</I>), <I>BC</I> : <I>BG</I> is the same {fmt(k * k, 2)}: Euclid's
        “duplicate ratio”.
        {isInt && Math.round(k) > 1 && (
          <>
            {" "}
            Here the greater triangle is made of exactly {Math.round(k * k)} copies of the less.
          </>
        )}
      </p>
      <div className="wg-sliders">
        <Slider label={<>BC : EF</>} value={k} min={1} max={4} step={0.05} onChange={setK} show={fmt(k, 2)} />
      </div>
      <div className="mg-presets">
        {[2, 3, 4].map((n) => (
          <button key={n} type="button" className={`btn-quiet small${near(k, n, 1e-6) ? " on" : ""}`} onClick={() => setK(n)}>
            Sides {n} : 1
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── VI.23 and VI.Def.5: compound ratio ──────────────────────────────────
export function CompoundRatio() {
  // Parallelogram AC has sides BC, DC; CF has CG, CE; the angles at C are equal.
  const [bc, setBC] = useState(3);
  const [dc, setDC] = useState(2);
  const [cg, setCG] = useState(2);
  const [ce, setCE] = useState(3.5);
  const K = 1;
  const Lv = (K * cg) / bc;
  const Mv = (Lv * ce) / dc;
  const ang = (62 * Math.PI) / 180;
  const u = 26;
  const para = (w: number, h: number, x0: number, y0: number) => {
    const dx = h * u * Math.cos(ang);
    const dy = h * u * Math.sin(ang);
    return `${x0},${y0} ${x0 + w * u},${y0} ${x0 + w * u + dx},${y0 - dy} ${x0 + dx},${y0 - dy}`;
  };
  const y0 = 4.4 * u * Math.sin(ang) + 6;
  const x2 = 4.4 * u + 4.4 * u * Math.cos(ang) + 18;
  const barU = 70 / Math.max(K, Lv, Mv);
  const ratio = (bc * dc) / (cg * ce);
  return (
    <div className="wg">
      <svg viewBox={`0 0 362 ${y0 + 18}`} role="img" aria-label="Two equiangular parallelograms">
        <polygon className="fill" points={para(bc, dc, 6, y0)} />
        <polygon className="fill2" points={para(cg, ce, x2, y0)} />
        <text className="fig-label" x={6 + (bc * u) / 2} y={y0 + 15}>
          BC
        </text>
        <text className="fig-label" x={x2 + (cg * u) / 2} y={y0 + 15}>
          CG
        </text>
        <text className="fig-note" x={8} y={12}>
          AC: sides BC, DC
        </text>
        <text className="fig-note" x={x2} y={12}>
          CF: sides CG, CE
        </text>
      </svg>
      <svg viewBox="0 0 330 60" role="img" aria-label="The lines K, L, M">
        {(
          [
            ["K", K],
            ["L", Lv],
            ["M", Mv],
          ] as const
        ).map(([n, v], i) => (
          <g key={n}>
            <text className="fig-label" x={4} y={14 + i * 18}>
              {n}
            </text>
            <line className={i === 1 ? "l" : "l2"} x1={22} x2={22 + v * barU} y1={10 + i * 18} y2={10 + i * 18} />
          </g>
        ))}
        <text className="fig-note" x={110} y={14}>
          K : L = BC : CG = {fmt(bc / cg, 3)}
        </text>
        <text className="fig-note" x={110} y={32}>
          L : M = DC : CE = {fmt(dc / ce, 3)}
        </text>
        <text className="fig-note" x={110} y={50}>
          K : M = {fmt(K / Mv, 3)}
        </text>
      </svg>
      <p className="wg-status">
        <I>AC</I> : <I>CF</I> = {fmt(ratio, 3)} = <I>K</I> : <I>M</I>. The two ratios of the sides are chained through the middle term{" "}
        <I>L</I>: <I>K</I> : <I>L</I> is the first, <I>L</I> : <I>M</I> the second, and <I>K</I> : <I>M</I> is the ratio
        “compounded” of them — in modern terms, the product ({fmt(bc / cg, 3)} × {fmt(dc / ce, 3)}).
      </p>
      <div className="wg-sliders">
        <Slider label={<I>BC</I>} value={bc} min={1} max={4.4} step={0.1} onChange={setBC} show={fmt(bc, 1)} />
        <Slider label={<I>DC</I>} value={dc} min={1} max={4.4} step={0.1} onChange={setDC} show={fmt(dc, 1)} />
        <Slider label={<I>CG</I>} value={cg} min={1} max={4.4} step={0.1} onChange={setCG} show={fmt(cg, 1)} />
        <Slider label={<I>CE</I>} value={ce} min={1} max={4.4} step={0.1} onChange={setCE} show={fmt(ce, 1)} />
      </div>
    </div>
  );
}

// ─── VI.Def.3 and VI.30: extreme and mean ratio ──────────────────────────
const PHI_INV = (Math.sqrt(5) - 1) / 2;
export function GoldenSection() {
  const [t, setT] = useState(0.66); // AC : AB
  // Cut the whole at the given fraction; then treat the greater part as a new whole,
  // cut by the less part laid off on it, and so on.
  const levels: { whole: number; greater: number; less: number }[] = [];
  let whole = 1;
  let greater = t;
  for (let i = 0; i < 5; i++) {
    const less = whole - greater;
    if (greater <= 0 || less <= 0) break;
    levels.push({ whole, greater, less });
    const g2 = Math.max(less, greater - less);
    whole = greater;
    greater = g2;
  }
  const exact = near(t, PHI_INV, 1e-3);
  const W = 290;
  return (
    <div className="wg">
      <svg viewBox={`0 0 320 ${levels.length * 22 + 8}`} role="img" aria-label="A line cut, and its greater part cut again by the less">
        {levels.map((l, i) => {
          const y = 12 + i * 22;
          const scale = W;
          // The greater part sits on the left, as AC on AB.
          return (
            <g key={i}>
              <line className="l2" x1={20} x2={20 + l.greater * scale} y1={y} y2={y} />
              <line className="l" x1={20 + l.greater * scale} x2={20 + l.whole * scale} y1={y} y2={y} />
              <circle className="pt" cx={20 + l.greater * scale} cy={y} r={2.5} />
              <text className="fig-note" x={2} y={y + 4}>
                {i === 0 ? "AB" : i}
              </text>
            </g>
          );
        })}
      </svg>
      <table className="wg-table">
        <thead>
          <tr>
            <th />
            <th>whole : greater</th>
            <th>greater : less</th>
          </tr>
        </thead>
        <tbody>
          {levels.map((l, i) => {
            const r1 = l.whole / l.greater;
            const r2 = l.greater / l.less;
            return (
              <tr key={i} className={near(r1, r2, 1e-3) ? "agree" : ""}>
                <td>{i === 0 ? <I>AB</I> : `cut ${i}`}</td>
                <td>{fmt(r1)}</td>
                <td>{fmt(r2)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="wg-status">
        {exact ? (
          <>
            <b>Extreme and mean ratio.</b> <I>AB</I> : <I>AC</I> = <I>AC</I> : <I>CB</I> = 1.618…, and the cut repeats: laying the
            less part off on the greater cuts the greater in the same ratio, for ever.
          </>
        ) : (
          <>
            The two ratios differ, and each further cut makes them wander further. Only one point of <I>AB</I> makes them equal (VI.30).
          </>
        )}
      </p>
      <div className="wg-sliders">
        <Slider label={<I>AC</I>} value={t} min={0.52} max={0.9} step={0.002} onChange={setT} show={`${fmt(t, 3)} AB`} />
      </div>
      <div className="mg-presets">
        <button type="button" className={`btn-quiet small${exact ? " on" : ""}`} onClick={() => setT(PHI_INV)}>
          Cut in extreme and mean ratio
        </button>
      </div>
    </div>
  );
}

// ─── VI.Def.1: what "similar" requires ───────────────────────────────────
export function SimilarFigures() {
  const [mode, setMode] = useState<"quad" | "tri">("quad");
  return (
    <div className="wg">
      <div className="tabs wg-tabs" role="tablist">
        <button role="tab" aria-selected={mode === "quad"} className={mode === "quad" ? "on" : ""} onClick={() => setMode("quad")}>
          Parallelograms
        </button>
        <button role="tab" aria-selected={mode === "tri"} className={mode === "tri" ? "on" : ""} onClick={() => setMode("tri")}>
          Triangles
        </button>
      </div>
      {mode === "quad" ? <SimilarQuads /> : <SimilarTris />}
    </div>
  );
}

function verdict(anglesEq: boolean, sidesProp: boolean) {
  return (
    <p className="wg-status">
      Angles {anglesEq ? <b className="ok">equal</b> : <b className="no">not equal</b>}; sides about them{" "}
      {sidesProp ? <b className="ok">proportional</b> : <b className="no">not proportional</b>}.{" "}
      {anglesEq && sidesProp ? <b>Similar.</b> : <>Not similar: the definition needs both.</>}
    </p>
  );
}

function SimilarQuads() {
  // First figure: a square. Second: angle, side ratio and size adjustable.
  const [deg, setDeg] = useState(90);
  const [r, setR] = useState(1);
  const [s, setS] = useState(1.3);
  const para = (w: number, h: number, a: number, x0: number, y0: number) => {
    const rad = (a * Math.PI) / 180;
    const dx = h * Math.cos(rad);
    const dy = h * Math.sin(rad);
    return `${x0},${y0} ${x0 + w},${y0} ${x0 + w + dx},${y0 - dy} ${x0 + dx},${y0 - dy}`;
  };
  const u = 70;
  const w2 = u * s;
  const h2 = u * s * r;
  const anglesEq = near(deg, 90, 1e-3);
  const sidesProp = near(r, 1, 1e-3);
  const presets: [string, number, number][] = [
    ["Similar (a larger square)", 90, 1],
    ["Equal angles only (rectangle)", 90, 0.55],
    ["Proportional sides only (rhombus)", 60, 1],
  ];
  return (
    <>
      <svg viewBox="0 0 330 160" role="img" aria-label="A square and a second parallelogram">
        <polygon className="fill" points={para(u, u, 90, 12, 140)} />
        <polygon className="fill2" points={para(w2, h2, deg, 110 + Math.max(0, -h2 * Math.cos((deg * Math.PI) / 180)), 140)} />
      </svg>
      {verdict(anglesEq, sidesProp)}
      <div className="wg-sliders">
        <Slider label="angle" value={deg} min={40} max={140} step={1} onChange={setDeg} show={`${deg}°`} />
        <Slider label="sides" value={r} min={0.4} max={1.6} step={0.01} onChange={setR} show={`1 : ${fmt(r, 2)}`} />
        <Slider label="size" value={s} min={0.6} max={1.7} step={0.01} onChange={setS} show={`× ${fmt(s, 2)}`} />
      </div>
      <div className="mg-presets">
        {presets.map(([l, d, rr]) => (
          <button
            key={l}
            type="button"
            className="btn-quiet small"
            onClick={() => {
              setDeg(d);
              setR(rr);
            }}
          >
            {l}
          </button>
        ))}
      </div>
    </>
  );
}

function SimilarTris() {
  // First triangle: angles 50°, 60°, 70° at A, B, C. Second: angles at E, F chosen, size chosen.
  const [b2, setB2] = useState(60);
  const [c2, setC2] = useState(70);
  const [s, setS] = useState(1.3);
  const a2 = 180 - b2 - c2;
  const tri = (B: number, C: number, base: number, x0: number, y0: number) => {
    const rb = (B * Math.PI) / 180;
    const rc = (C * Math.PI) / 180;
    const side = (base * Math.sin(rc)) / Math.sin(rb + rc); // BA, by the sine rule
    return { pts: `${x0},${y0} ${x0 + base},${y0} ${x0 + side * Math.cos(rb)},${y0 - side * Math.sin(rb)}`, sides: sides(B, C, base) };
  };
  function sides(B: number, C: number, base: number) {
    const A = 180 - B - C;
    const k = base / Math.sin((A * Math.PI) / 180);
    return [base, k * Math.sin((C * Math.PI) / 180), k * Math.sin((B * Math.PI) / 180)]; // BC, AB, AC
  }
  // Both drawn at one scale, shrunk together if the second would not fit.
  const apex = (B: number, C: number, base: number) => {
    const rb = (B * Math.PI) / 180;
    const rc = (C * Math.PI) / 180;
    const side = (base * Math.sin(rc)) / Math.sin(rb + rc);
    return { h: side * Math.sin(rb), right: Math.max(base, side * Math.cos(rb)), left: Math.min(0, side * Math.cos(rb)) };
  };
  const g1 = apex(60, 70, 90);
  const g2 = apex(b2, c2, 90 * s);
  const fit = Math.min(1, 130 / Math.max(g1.h, g2.h), 310 / (g1.right + 20 + g2.right - g2.left));
  const one = tri(60, 70, 90 * fit, 10, 140);
  const two = tri(b2, c2, 90 * s * fit, 10 + g1.right * fit + 20 - g2.left * fit, 140);
  const ratios = two.sides.map((x, i) => x / one.sides[i]);
  const anglesEq = near(b2, 60, 1e-3) && near(c2, 70, 1e-3);
  const sidesProp = near(ratios[0], ratios[1], 1e-3) && near(ratios[1], ratios[2], 1e-3);
  return (
    <>
      <svg viewBox="0 0 330 156" role="img" aria-label="Two triangles">
        <polygon className="fill" points={one.pts} />
        {a2 > 0 && <polygon className="fill2" points={two.pts} />}
        <text className="fig-label" x={10 + 30 * fit} y={154}>
          ABC
        </text>
        <text className="fig-label" x={10 + g1.right * fit + 20 - g2.left * fit + 30 * s * fit} y={154}>
          DEF
        </text>
      </svg>
      <p className="wg-status small">
        <I>EF</I> : <I>BC</I> = {fmt(ratios[0], 3)}, <I>DE</I> : <I>AB</I> = {fmt(ratios[1], 3)}, <I>DF</I> : <I>AC</I> ={" "}
        {fmt(ratios[2], 3)}
      </p>
      {verdict(anglesEq, sidesProp)}
      <p className="wg-status small muted">
        For triangles the two conditions cannot be separated: change an angle and the sides stop being proportional (VI.4,
        VI.5).
      </p>
      <div className="wg-sliders">
        <Slider label="∠E" value={b2} min={30} max={100} step={1} onChange={(v) => setB2(Math.min(v, 175 - c2))} show={`${b2}°`} />
        <Slider label="∠F" value={c2} min={30} max={100} step={1} onChange={(v) => setC2(Math.min(v, 175 - b2))} show={`${c2}°`} />
        <Slider label="size" value={s} min={0.6} max={1.6} step={0.01} onChange={setS} show={`× ${fmt(s, 2)}`} />
      </div>
      <div className="mg-presets">
        <button
          type="button"
          className="btn-quiet small"
          onClick={() => {
            setB2(60);
            setC2(70);
          }}
        >
          Same angles as ABC
        </button>
      </div>
    </>
  );
}

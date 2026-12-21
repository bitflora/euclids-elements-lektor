// Live measurements on a geomlib figure, for the readouts under a diagram and
// for widgets that follow the figure.
//
// An expression is written in the figure's own letters:
//   AB            a line (its length), a figure (its area) or two points (their distance)
//   ABC           a polygon element, or three points (the triangle's area)
//   ∠ABC          the angle at B, in degrees
//   X : Y         a ratio (lowest precedence)
//   X + Y, X·Y, X²,  ( … )
// Names are runs of letters, digits and primes; "·" or "×" multiplies.

export interface Figure {
  lookupElement(n: string): FigElement | null;
}
interface FigElement {
  dimension: number;
  x?: number;
  y?: number;
  A?: FigElement;
  B?: FigElement;
  area?: () => number;
  V?: FigElement[];
}

type Node =
  | { t: "name"; name: string }
  | { t: "angle"; name: string }
  | { t: "op"; op: ":" | "+" | "·"; a: Node; b: Node }
  | { t: "sq"; a: Node };

export interface Parsed {
  node: Node;
  /** The names it mentions, for lighting them in the figure. */
  names: string[];
  /** A bare angle or sum of angles: shown in degrees. */
  isAngle: boolean;
}

const cache = new Map<string, Parsed>();

export function parse(src: string): Parsed {
  const hit = cache.get(src);
  if (hit) return hit;
  const toks = src.match(/∠?[A-Za-z0-9′']+|[:+·×²()]/g) ?? [];
  let i = 0;
  const names: string[] = [];
  const peek = () => toks[i];
  const next = () => toks[i++];
  const atom = (): Node => {
    const t = next();
    if (t === "(") {
      const n = ratio();
      if (next() !== ")") throw new Error(`missing ) in "${src}"`);
      return n;
    }
    if (!t || !/^∠?[A-Za-z0-9′']+$/.test(t)) throw new Error(`unexpected "${t}" in "${src}"`);
    if (t.startsWith("∠")) {
      names.push(`ang${t.slice(1)}`);
      return { t: "angle", name: t.slice(1) };
    }
    names.push(t);
    return { t: "name", name: t };
  };
  const pow = (): Node => {
    const a = atom();
    if (peek() === "²") {
      next();
      return { t: "sq", a };
    }
    return a;
  };
  const prod = (): Node => {
    let a = pow();
    while (peek() === "·" || peek() === "×") {
      next();
      a = { t: "op", op: "·", a, b: pow() };
    }
    return a;
  };
  const sum = (): Node => {
    let a = prod();
    while (peek() === "+") {
      next();
      a = { t: "op", op: "+", a, b: prod() };
    }
    return a;
  };
  const ratio = (): Node => {
    const a = sum();
    if (peek() === ":") {
      next();
      return { t: "op", op: ":", a, b: sum() };
    }
    return a;
  };
  const node = ratio();
  if (i < toks.length) throw new Error(`unexpected "${toks[i]}" in "${src}"`);
  const angleOnly = (n: Node): boolean => n.t === "angle" || (n.t === "op" && n.op === "+" && angleOnly(n.a) && angleOnly(n.b));
  const p = { node, names, isAngle: angleOnly(node) };
  cache.set(src, p);
  return p;
}

type Pt = { x: number; y: number };

function point(f: Figure, n: string): Pt | null {
  const e = f.lookupElement(n);
  return e && e.dimension === 0 && e.x != null && e.y != null ? { x: e.x, y: e.y } : null;
}

/** Split a run of letters into point names: "ABC" → A, B, C; "D2D3" → D2, D3. */
function points(f: Figure, name: string): Pt[] | null {
  const parts = name.match(/[A-Za-z][0-9′']*/g) ?? [];
  const ps = parts.map((p) => point(f, p));
  return ps.every(Boolean) ? (ps as Pt[]) : null;
}

const dist = (p: Pt, q: Pt) => Math.hypot(p.x - q.x, p.y - q.y);
function shoelace(ps: Pt[]) {
  let s = 0;
  for (let k = 0; k < ps.length; k++) {
    const p = ps[k];
    const q = ps[(k + 1) % ps.length];
    s += p.x * q.y - q.x * p.y;
  }
  return Math.abs(s) / 2;
}

function magnitude(f: Figure, name: string): number {
  const e = f.lookupElement(name);
  if (e && e.dimension === 1 && e.A?.x != null && e.B?.x != null) return dist(e.A as Pt, e.B as Pt);
  if (e && e.dimension === 2 && typeof e.area === "function") return Math.abs(e.area());
  const ps = points(f, name);
  if (ps?.length === 2) return dist(ps[0], ps[1]);
  if (ps && ps.length >= 3) return shoelace(ps);
  return NaN;
}

function angle(f: Figure, name: string): number {
  const ps = points(f, name);
  if (!ps || ps.length !== 3) return NaN;
  const [a, b, c] = ps;
  const u = { x: a.x - b.x, y: a.y - b.y };
  const v = { x: c.x - b.x, y: c.y - b.y };
  const cos = (u.x * v.x + u.y * v.y) / (Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y));
  return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
}

function evalNode(f: Figure, n: Node): number {
  switch (n.t) {
    case "name":
      return magnitude(f, n.name);
    case "angle":
      return angle(f, n.name);
    case "sq": {
      const v = evalNode(f, n.a);
      return v * v;
    }
    case "op": {
      const a = evalNode(f, n.a);
      const b = evalNode(f, n.b);
      return n.op === ":" ? a / b : n.op === "+" ? a + b : a * b;
    }
  }
}

export function evaluate(f: Figure, src: string): number {
  try {
    return evalNode(f, parse(src).node);
  } catch {
    return NaN;
  }
}

/** Values the same up to rounding in the figure's arithmetic. */
export function agree(vs: number[]) {
  if (vs.length < 2 || vs.some((v) => !Number.isFinite(v))) return false;
  const m = Math.max(...vs.map(Math.abs), 1e-12);
  return vs.every((v) => Math.abs(v - vs[0]) <= 1e-6 * m);
}

export function fmtValue(v: number, isAngle: boolean) {
  if (!Number.isFinite(v)) return "—";
  return isAngle ? `${v.toFixed(1)}°` : v.toFixed(3);
}

// ─── The figure on screen, for widgets that follow it ────────────────────
type Listener = (f: Figure | null) => void;
const listeners = new Set<Listener>();
let current: Figure | null = null;

export const figureBus = {
  /** Called by the diagram whenever its points may have moved. */
  publish(f: Figure | null) {
    current = f;
    listeners.forEach((l) => l(f));
  },
  subscribe(l: Listener) {
    listeners.add(l);
    l(current);
    return () => void listeners.delete(l);
  },
};

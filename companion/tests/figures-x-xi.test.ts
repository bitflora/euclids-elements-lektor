// What the proofs of Books X and XI say about the lengths in their figures, checked on
// the figures as geomlib draws them. (geomlib is loaded as in figures.test.ts.)
import fs from "node:fs";
import { expect, it } from "vitest";
import { items } from "../src/lib/corpus";
import type { DiagramSpec } from "../src/types";

type Pt = { x: number; y: number; z?: number };
type El = Pt & { A: Pt; B: Pt };
type Slate = { lookupElement(n: string): El | null };

const ctx: unknown = new Proxy({}, { get: (_, k) => () => (k === "measureText" ? { width: 0 } : ctx), set: () => true });
const canvas = {
  width: 400, height: 400, style: {}, getContext: () => ctx, setAttribute() {}, addEventListener() {}, removeEventListener() {},
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 400 }),
};
const doc = { getElementById: () => canvas, createElement: () => canvas, addEventListener() {}, body: { appendChild() {} } };
const win = { document: doc, addEventListener() {}, removeEventListener() {}, devicePixelRatio: 1 };
const bundle = fs.readFileSync(new URL("../node_modules/@brownnrl/geomlib/dist/bundle.js", import.meta.url), "utf8");
const geomlib = new Function("window", "document", "requestAnimationFrame", `${bundle}\nreturn geomlib;`)(win, doc, () => 0) as {
  init(config: object): void;
  slates: Slate[];
};

/** The figure with every point the reader can drag moved a few pixels by `shift`. */
function draw(spec: DiagramSpec, shift: () => number): Slate {
  const elements = spec.elements.map((e) => {
    const [name, type, construction, params, ...colors] = e.split(";");
    const hidden = colors[0] === "0" && colors[1] === "0";
    if (type !== "point" || hidden || !/^(free|\w+Slider)$/.test(construction)) return e;
    const moved = params.split(",").map((p) => (/^-?[\d.]+$/.test(p) ? String(Number(p) + shift()) : p));
    return [name, type, construction, moved.join(","), ...colors].join(";");
  });
  geomlib.init({ canvasid: "c", title: "", background: "#fff", pivot: spec.pivot, elements, aliases: spec.aliases ?? {} });
  return geomlib.slates.pop()!;
}

const figure = (id: string) => items.get(id)!.prop!.annotation!.diagram;

// Relations are written as Euclid states them: "AE.EB = BD.BD" says that the rectangle AE, EB
// is equal to the square on BD. Two letters are two points, one letter is a line, a number is a number.
function check(id: string, slate: Slate, relation: string) {
  const length = (name: string) => {
    const line = name.length === 1 ? slate.lookupElement(name)! : null;
    const [p, q] = line ? [line.A, line.B] : [...name].map((n) => slate.lookupElement(n)!);
    return Math.hypot(p.x - q.x, p.y - q.y, (p.z ?? 0) - (q.z ?? 0));
  };
  const factor = (f: string) => (/^\d+$/.test(f) ? Number(f) : length(f));
  const value = (side: string) => side.split(" + ").reduce((sum, term) => sum + term.split(".").reduce((product, f) => product * factor(f), 1), 0);
  const [left, sign, right] = relation.split(/ ([=<]) /);
  const [l, r] = [value(left), value(right)];
  const holds = sign === "<" ? l < r : Math.abs(l / r - 1) < 1e-4;
  expect(holds, `${id}: ${relation} is drawn as ${l.toFixed(2)} and ${r.toFixed(2)}`).toBe(true);
}

// Lines found from the others by a construction: these hold wherever the figure is dragged.
const constructed: Record<string, string[]> = {
  "X.12": ["A.E = C.D", "C.G = B.F", "H.E = K.D", "K.G = L.F"], // A : C = D : E = H : K and C : B = F : G = K : L
  "X.32": ["D.D = A.B", "D.E = B.C"],
  "X.33": ["AE.EB = BD.BD", "EF = BD"],
  "X.34": ["AF.FB = BE.BE", "FD = BE"],
  "X.35": ["AF.FB = BE.BE", "FD = BE"],
  "X.48": ["EF.EF = FG.FG + H.H"],
  "X.49": ["FG.FG = EF.EF + H.H"],
  "X.51": ["EF.EF = FG.FG + H.H"],
  "X.52": ["FG.FG = EF.EF + H.H"],
  "X.85": ["BG.BG = GC.GC + H.H"],
  "X.86": ["BG.BG = GC.GC + H.H"],
  "X.87": ["FG.FG = GH.GH + K.K"],
  "X.88": ["BG.BG = GC.GC + H.H"],
  "X.89": ["BG.BG = GC.GC + H.H"],
  "X.90": ["FG.FG = GH.GH + K.K"],
  "X.113": ["HF.HE = FE.KH"], // HF : FE = KH : HE
  "X.114": ["AF.ED = FB.CE", "KM.ED = ML.CE"], // AF : FB = KM : ML = CE : ED
  "XI.26": ["AB = DE", "HB = FE"],
  "XI.36": ["GE = LO"],
};

it.each(Object.entries(constructed))("%s: the figure keeps what its proof says of the lines", (id, relations) => {
  let seed = 1;
  const shift = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 12;
  for (let k = 0; k < 5; k++) {
    const slate = draw(figure(id), k ? shift : () => 0);
    for (const relation of relations) check(id, slate, relation);
  }
});

// Lines the reader sets by hand: the figure must start out as the proof takes them.
const opening: Record<string, string[]> = {
  "X.2": ["FD = 2.AB", "BG = 2.CF", "AG < CF", "AG < E"],
  "X.3": ["ED = 2.AB", "FB = 2.EC", "EC = 2.AF", "AF < G"],
  "X.4": ["A = 3.D", "B = 2.D", "D = 5.E", "C = 6.E", "E < F"],
  "X.5": ["A = 6.C", "B = 4.C"],
  "X.15": ["AB = 4.D", "BC = 2.D"],
  "X.32": ["C < A"],
  "X.71": ["BD < AC"],
  // numbers in the ratio of one square to another, whose difference (in X.30, sum) is not a square
  "X.29": ["9.CD = 16.DE"],
  "X.30": ["CE = 4.DE"],
  "X.48": ["36.AB = 121.CB"],
  "X.49": ["81.AB = 196.CB"],
  "X.50": ["25.AB = 36.CB"],
  "X.85": ["4.DE = 9.EF"],
  "X.86": ["4.DE = 9.EF"],
  "X.87": ["4.BC = 9.BD"],
};

it.each(Object.entries(opening))("%s: the figure opens as its proof takes the lines", (id, relations) => {
  const slate = draw(figure(id), () => 0);
  for (const relation of relations) check(id, slate, relation);
});

it("XI.32: the parallelogram FH is equal to the base AE", () => {
  const slate = draw(figure("XI.32"), () => 0);
  const area = (corner: string, p: string, q: string) => {
    const [o, a, b] = [corner, p, q].map((n) => slate.lookupElement(n)!).map((e) => [e.x, e.y, e.z ?? 0]);
    const [u, v] = [a, b].map((e) => e.map((x, i) => x - o[i]));
    return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
  };
  expect(area("G", "F", "H") / area("E", "N", "P")).toBeCloseTo(1, 4);
});

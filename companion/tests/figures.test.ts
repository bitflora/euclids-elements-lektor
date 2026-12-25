// The figures as geomlib actually draws them. Parts in one `equal:` class share a
// colour, so they must stay equal wherever the reader drags the figure, not only
// where it starts.
import fs from "node:fs";
import { expect, it } from "vitest";
import { items } from "../src/lib/corpus";
import type { DiagramSpec } from "../src/types";

type Pt = { x: number; y: number; z?: number };
type El = Pt & { dimension: number; A: Pt; B: Pt };
type Slate = { lookupElement(n: string): El | null };

// geomlib is a browser script; give it a canvas that ignores all drawing.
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

/** Length of a line or size of an angle marker: in space, and as drawn (Book XI's solid figures). */
function sizes(slate: Slate, spec: DiagramSpec, name: string): [number, number] {
  const target = spec.aliases?.[name] ?? name;
  const [, type, construction, params] = spec.elements.map((e) => e.split(";")).find((e) => e[0] === target)!;
  const vec = (p: Pt, q: Pt, flat: boolean) => [q.x - p.x, q.y - p.y, flat ? 0 : (q.z ?? 0) - (p.z ?? 0)];
  if (type === "sector" && construction === "angleMarker") {
    const [v, a, b] = params.split(",").map((n) => slate.lookupElement(n)!);
    const angle = (flat: boolean) => {
      const [p, q] = [vec(v, a, flat), vec(v, b, flat)];
      return Math.acos(Math.min(1, Math.max(-1, p.reduce((s, x, i) => s + x * q[i], 0) / Math.hypot(...p) / Math.hypot(...q))));
    };
    return [angle(false), angle(true)];
  }
  const e = slate.lookupElement(target)!;
  return [Math.hypot(...vec(e.A, e.B, false)), Math.hypot(...vec(e.A, e.B, true))];
}

const same = (vs: number[]) => Math.max(...vs) - Math.min(...vs) <= 1e-4 * Math.max(...vs);

const marked = [...items.values()].filter((i) => i.prop?.annotation?.diagram.equal?.length);

/** Repeatable pseudo-random shifts, ±6 px. */
function shifts(): () => number {
  let seed = 1;
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 12;
}

it.each(marked.map((i) => [i.id, i.prop!.annotation!.diagram] as const))("%s: parts marked equal stay equal when dragged", (id, spec) => {
  const shift = shifts();
  for (let k = 0; k < 5; k++) {
    const slate = draw(spec, shift);
    for (const group of spec.equal!) {
      const all = group.map((n) => sizes(slate, spec, n));
      const space = all.map((s) => s[0]);
      const drawn = all.map((s) => s[1]);
      expect(same(space) || same(drawn), `${id}: ${group.join(" = ")} is false once dragged: ${drawn.map((v) => v.toFixed(2)).join(", ")}`).toBe(true);
    }
  }
});

// A line called BD lights up when the notes mention BD, so it must join B and D
// (or points on it produced, which are named Bx, Dx).
it("lines named by two points join those points", () => {
  const wrong: string[] = [];
  for (const i of items.values())
    for (const e of i.prop?.annotation?.diagram.elements ?? []) {
      const [name, type, construction, params] = e.split(";");
      if (type !== "line" || construction !== "connect" || !/^[A-Z]{2}$/.test(name)) continue;
      const ends = params.split(",").map((p) => p[0]);
      if ([...name].sort().join() !== ends.sort().join()) wrong.push(`${i.id}: ${e}`);
    }
  expect(wrong).toEqual([]);
});

// Measures the proofs depend on that `equal:` cannot state. Each pair must agree
// wherever the figure is dragged.
type Measure = (at: (n: string) => number[]) => [number, number][];
const sub = (a: number[], b: number[]) => a.map((x, i) => x - b[i]);
const dist = (a: number[], b: number[]) => Math.hypot(...sub(a, b));
const angle = (a: number[], v: number[], b: number[]) => {
  const [p, q] = [sub(a, v), sub(b, v)];
  return (Math.acos(p.reduce((s, x, i) => s + x * q[i], 0) / Math.hypot(...p) / Math.hypot(...q)) * 180) / Math.PI;
};
const measures: Record<string, Measure> = {
  // equal cylinders: radius² × height
  "XII.15": (at) => [[dist(at("K"), at("A")) ** 2 * dist(at("K"), at("L")), dist(at("N"), at("E")) ** 2 * dist(at("N"), at("M"))]],
  // LD is the side of a regular octagon
  "XII.16": (at) => [[angle(at("L"), at("K"), at("D")), 45]],
  // BC is the side of a regular decagon
  "XIII.9": (at) => [[angle(at("B"), at("E"), at("C")), 36]],
  // the pentagon is equilateral, with its corners on the sphere about Z
  "XIII.17": (at) =>
    [..."UBWCV"].flatMap((p, i, all): [number, number][] => [
      [dist(at(p), at(all[(i + 1) % 5])), dist(at("U"), at("V"))],
      [dist(at(p), at("Z")), dist(at("B"), at("Z"))],
    ]),
  // N cuts FB in extreme and mean ratio, NB the greater segment
  "XIII.18": (at) => [
    [dist(at("F"), at("N")) + dist(at("N"), at("B")), dist(at("F"), at("B"))],
    [dist(at("F"), at("B")) * dist(at("F"), at("N")), dist(at("N"), at("B")) ** 2],
  ],
};

const place = (slate: Slate) => (n: string) => {
  const p = slate.lookupElement(n)!;
  return [p.x, p.y, p.z ?? 0];
};

it.each(Object.entries(measures))("%s: the figure keeps the measures its proof uses", (id, measure) => {
  const spec = items.get(id)!.prop!.annotation!.diagram;
  const shift = shifts();
  for (let k = 0; k < 5; k++)
    for (const [got, want] of measure(place(draw(spec, shift)))) expect(Math.abs(got / want - 1), `${id}: ${got} should be ${want}`).toBeLessThan(1e-4);
});

// Book V's proofs take multiples, and the figures draw them: "N=3B" says that N is three times B.
const multiples: Record<string, string> = {
  "V.1": "AB=2E CD=2F",
  "V.2": "AB=3C BG=2C DE=3F EH=2F",
  "V.3": "A=3B C=3D EF=2A GH=2C",
  "V.4": "E=2A F=2C G=3B H=3D K=2E L=2F M=3G N=3H",
  "V.5": "AE=3CF EB=3CG",
  "V.6": "AB=4E AG=3E CD=4F CH=3F",
  "V.7": "D=3A E=3B F=3C",
  "V.8": "FG=2AE GH=2EB K=2C L=2D M=3D N=4D",
  "V.11": "G=2A H=2C K=2E L=3B M=3D N=3F",
  "V.12": "G=2A H=2C K=2E L=3B M=3D N=3F",
  "V.13": "G=2C H=2E M=2A K=3D L=3F N=3B",
  "V.15": "AB=3C DE=3F",
  "V.16": "E=3A F=3B G=2C H=2D",
  "V.17": "GH=2AE HK=2EB LM=2CF MN=2FD KO=3EB NP=3FD",
  "V.22": "G=2A H=2D K=3B L=3E M=2C N=2F",
  "V.23": "G=3A H=3B K=3D L=2C M=2E N=2F",
};

it.each(Object.entries(multiples))("%s: the multiples are drawn as many times their parts as the proof takes", (id, rows) => {
  const spec = items.get(id)!.prop!.annotation!.diagram;
  const shift = shifts();
  for (let k = 0; k < 5; k++) {
    const slate = draw(spec, shift);
    for (const [, whole, times, part] of rows.matchAll(/(\w+)=(\d)(\w+)/g)) {
      const got = sizes(slate, spec, whole)[0] / sizes(slate, spec, part)[0];
      expect(Math.abs(got / Number(times) - 1), `${id}: ${whole} is ${got.toFixed(2)} times ${part}, not ${times}`).toBeLessThan(1e-4);
    }
  }
});

it("XII.3: the pyramid is solid, not flat", () => {
  const at = place(draw(items.get("XII.3")!.prop!.annotation!.diagram, () => 0));
  const [a, b, c] = ["A", "B", "C"].map((n) => sub(at(n), at("D")));
  const cross = [b[1] * c[2] - b[2] * c[1], b[2] * c[0] - b[0] * c[2], b[0] * c[1] - b[1] * c[0]];
  const volume = Math.abs(a.reduce((s, x, i) => s + x * cross[i], 0)) / 6;
  expect(volume).toBeGreaterThan(1e5);
});

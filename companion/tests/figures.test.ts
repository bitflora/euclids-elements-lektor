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

it.each(marked.map((i) => [i.id, i.prop!.annotation!.diagram] as const))("%s: parts marked equal stay equal when dragged", (id, spec) => {
  let seed = 1;
  const shift = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 12; // repeatable, ±6 px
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

// The arithmetic behind Book V's Explore tabs (V.16, V.22, V.23).
import { expect, it } from "vitest";
import { findWitness } from "../src/components/MultiplesGrid";
import { chain, type ChainOrder } from "../src/components/Proportions";
import { items } from "../src/lib/corpus";

const magnitudes = [
  [40, 50, 60, 40],
  [60, 40, 50, 40],
  [7 * Math.SQRT2, 7, 3, 11],
  [1, 9, 2.5, 100],
];

it.each<ChainOrder>(["ordered", "perturbed"])("ex aequali, %s: the hypotheses hold and the ends are in the same ratio", (order) => {
  for (const [a, b, c, d] of magnitudes) {
    const { e, f } = chain(order, a, b, c, d);
    const [first, second] = order === "ordered" ? [d / e, e / f] : [e / f, d / e];
    expect(first).toBeCloseTo(a / b, 9);
    expect(second).toBeCloseTo(b / c, 9);
    expect(d / f).toBeCloseTo(a / c, 9);
  }
});

it("alternation: A : B = C : D and A : C = B : D hold together and fail together", () => {
  for (const [a, b, c] of magnitudes)
    for (const percent of [70, 99, 100, 101, 130]) {
      const d = (((b * c) / a) * percent) / 100;
      const given = findWitness(a, b, c, d);
      const alternate = findWitness(a, c, b, d);
      expect(given === null, `${a}, ${b}, ${c} at ${percent}%`).toBe(percent === 100);
      expect(alternate === null, `${a}, ${b}, ${c} at ${percent}%`).toBe(percent === 100);
      // A smaller D makes C : D and B : D the greater ratios.
      if (given && alternate) expect([given.first, alternate.first]).toEqual([percent > 100, percent > 100]);
    }
});

it("the Explore tabs are where the notes say", () => {
  const explore = (id: string) => items.get(id)!.prop!.annotation!.explore?.map((x) => (x.type === "ratio-chain" ? x.order : x.type));
  expect(explore("V.16")).toEqual(["alternation"]);
  expect(explore("V.22")).toEqual(["ordered"]);
  expect(explore("V.23")).toEqual(["perturbed"]);
});

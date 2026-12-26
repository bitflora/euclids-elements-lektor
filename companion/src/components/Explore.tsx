// The Explore tab of a proposition, and the interactive figures definitions can
// name in place of a static one.
import type { Exploration, WidgetName } from "../types";
import { ApplicationGraph, CompoundRatio, DuplicateRatio, GoldenSection, SimilarFigures } from "./Explorations";
import { MultiplesGrid } from "./MultiplesGrid";
import { Alternation, RatioChain } from "./Proportions";
import { Rich } from "./Rich";

function Widget({ x }: { x: Exploration }) {
  switch (x.type) {
    case "multiples-grid":
      return <MultiplesGrid live={{ exprs: x.values, names: x.names }} />;
    case "alternation":
      return <Alternation />;
    case "ratio-chain":
      return <RatioChain order={x.order} />;
    case "application":
      return <ApplicationGraph mode={x.mode} />;
    case "duplicate-ratio":
      return <DuplicateRatio />;
    case "compound-ratio":
      return <CompoundRatio />;
    case "golden-section":
      return <GoldenSection />;
  }
}

export function ExplorePanel({ list }: { list: Exploration[] }) {
  return (
    <div className="explore">
      {list.map((x, i) => (
        <section key={i} className="explore-item">
          <h4>{x.title}</h4>
          {x.intro && <Rich md={x.intro} className="small" />}
          <figure className="svg-figure">
            <Widget x={x} />
          </figure>
        </section>
      ))}
    </div>
  );
}

/** A definition's interactive figure, by name. */
export function PrincipleWidget({ name }: { name: WidgetName }) {
  switch (name) {
    case "multiples-grid":
      return <MultiplesGrid mode="same" />;
    case "multiples-grid-greater":
      return <MultiplesGrid mode="greater" />;
    case "similar-figures":
      return <SimilarFigures />;
    case "compound-ratio":
      return <CompoundRatio />;
    case "golden-section":
      return <GoldenSection />;
  }
}

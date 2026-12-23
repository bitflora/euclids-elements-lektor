import { describe, expect, it } from "vitest";
import { isReadable } from "../src/lib/resume";
import { parseHash } from "../src/lib/router";

describe("reading positions worth resuming", () => {
  it.each(["#/VI.2", "#/XIII.18/3", "#/VI.Def.3", "#/VI/propositions", "#/book/X", "#/JZ.9.1/4", "#/jiuzhang/9", "#/ZB.Pref"])("%s", (h) =>
    expect(isReadable(parseHash(h))).toBe(true),
  );
  it.each(["", "#/", "#/about", "#/graph", "#/search?q=circle", "#/XX.99", "#/VI.99", "#/XX/propositions", "#/VI.Def.99", "#/JZ.9.99", "#/zhoubi/9", "#/nonsense"])(
    "not %s",
    (h) => expect(isReadable(parseHash(h))).toBe(false),
  );
});

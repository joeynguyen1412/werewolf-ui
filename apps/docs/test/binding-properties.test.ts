import fs from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";

const repoRoot = path.resolve(import.meta.dirname, "../../..");
const specDir = path.join(repoRoot, "components");
const vocabularyPath = path.join(specDir, "binding-properties.json");

const ROLES = new Set([
  "blur",
  "corner",
  "elevation",
  "fill",
  "focusRing",
  "foreground",
  "gap",
  "gloss",
  "inset",
  "margin",
  "minSize",
  "motion",
  "offset",
  "opacity",
  "overlay",
  "scale",
  "scrollbar",
  "size",
  "stacking",
  "stroke",
  "strokeWidth",
  "type",
]);

type Entry = { role: string; native?: string };

test("binding properties cover every spec key, with a closed role and a native flag", () => {
  const table = JSON.parse(fs.readFileSync(vocabularyPath, "utf8")) as Record<
    string,
    Entry
  >;
  const used = bindingKeys();

  expect(Object.keys(table).sort()).toEqual([...used].sort());
  expect(Object.keys(table)).toHaveLength(50);

  for (const [key, entry] of Object.entries(table)) {
    expect(ROLES.has(entry.role), key).toBe(true);
    expect(Object.keys(entry).sort(), key).toEqual(
      entry.native === undefined ? ["role"] : ["native", "role"],
    );
    if (entry.native !== undefined)
      expect(["deferred", "skip"], key).toContain(entry.native);
  }

  expect(table["background-color"]).toEqual({ role: "fill" });
  expect(table.color).toEqual({ role: "foreground" });
  expect(table["border-color"]).toEqual({ role: "stroke" });
  expect(table["border-width"]).toEqual({ role: "strokeWidth" });
  expect(table["border-radius"]).toEqual({ role: "corner" });
  expect(table.height).toEqual({ role: "size" });
  expect(table["min-height"]).toEqual({ role: "minSize" });
  expect(table["padding-inline"]).toEqual({ role: "inset" });
  expect(table["margin-bottom"]).toEqual({ role: "margin", native: "skip" });
  expect(table.gap).toEqual({ role: "gap" });
  expect(table["offset-inline-start"]).toEqual({ role: "offset" });
  expect(table["font-size"]).toEqual({ role: "type" });
  expect(table["box-shadow"]).toEqual({ role: "elevation" });
  expect(table.overlay).toEqual({ role: "overlay" });
  expect(table.scale).toEqual({ role: "scale" });
  expect(table["outline-color"]).toEqual({ role: "focusRing" });
  expect(table["transition-duration"]).toEqual({ role: "motion" });
  expect(table["gloss-highlight"]).toEqual({
    role: "gloss",
    native: "deferred",
  });
  expect(table["z-index"]).toEqual({ role: "stacking", native: "skip" });

  const flagged = (flag: string) =>
    Object.entries(table)
      .filter(([, entry]) => entry.native === flag)
      .map(([key]) => key)
      .sort();
  expect(flagged("deferred")).toEqual(["gloss-highlight", "gloss-shade", "inset-shadow"]);
  expect(flagged("skip")).toEqual([
    "animation-duration",
    "filter-blur",
    "margin-bottom",
    "ring-offset-color",
    "row-gap",
    "scrollbar-color",
    "z-index",
  ]);
});

function bindingKeys() {
  const keys = new Set<string>();
  for (const file of fs.readdirSync(specDir)) {
    if (!file.endsWith(".spec.json")) continue;
    const spec = JSON.parse(
      fs.readFileSync(path.join(specDir, file), "utf8"),
    ) as {
      tokens?: {
        base?: Record<string, Record<string, unknown>>;
        variants?: Record<
          string,
          Record<string, Record<string, Record<string, unknown>>>
        >;
        states?: Record<string, Record<string, Record<string, unknown>>>;
        variantStates?: Record<
          string,
          Record<
            string,
            Record<string, Record<string, Record<string, unknown>>>
          >
        >;
        compoundVariants?: {
          bindings?: Record<string, Record<string, unknown>>;
        }[];
      };
    };
    const take = (
      parts: Record<string, Record<string, unknown>> | undefined,
    ) => {
      for (const properties of Object.values(parts ?? {})) {
        for (const key of Object.keys(properties ?? {})) keys.add(key);
      }
    };
    const tokens = spec.tokens ?? {};
    take(tokens.base);
    for (const values of Object.values(tokens.variants ?? {})) {
      for (const parts of Object.values(values)) take(parts);
    }
    for (const parts of Object.values(tokens.states ?? {})) take(parts);
    for (const values of Object.values(tokens.variantStates ?? {})) {
      for (const byState of Object.values(values)) {
        for (const parts of Object.values(byState)) take(parts);
      }
    }
    for (const compound of tokens.compoundVariants ?? [])
      take(compound.bindings);
  }
  return keys;
}

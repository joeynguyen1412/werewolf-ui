// @vitest-environment jsdom
// Every brand and every flag must render its own SVG, copied unchanged from the source package. The first Logo tests
// only checked github and vn, so they missed the docs galleries drawing the default mark for every name and country.
import * as React from "react";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import * as simpleIcons from "simple-icons";
import { describe, expect, test } from "vitest";

import spec from "../../../components/logo.spec.json";
import { exampleHandlers, scopeComponents } from "@/lib/example-scope";
import { renderJsx } from "@/lib/jsx-lite";
import { defaultValues, controlsFor, previewTree, variantTrees } from "@/lib/previews";
import type { ComponentSpec } from "@/lib/spec";
import { FLAGS } from "@/registry/werewolf/lib/flag-data";
import { BRAND_LOGOS } from "@/registry/werewolf/lib/logo-data";
import { Logo, logoCountries, logoNames } from "@/registry/werewolf/ui/logo";

const require = createRequire(import.meta.url);
const flagIconsDir = path.dirname(require.resolve("flag-icons/package.json"));
const pkgVersion = (dir: string) => JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8")).version;
// simple-icons exports only its entry, index.js at the package root.
const simpleIconsDir = path.dirname(require.resolve("simple-icons"));

type SimpleIcon = { title: string; slug: string; path: string; hex: string };
const icons = Object.values(simpleIcons as unknown as Record<string, SimpleIcon>).filter(
  (i) => typeof i === "object" && i !== null && typeof i.path === "string",
);
const brands = logoNames.filter((name) => name !== "werewolf");

const dom = (html: string) => {
  const container = document.createElement("div");
  container.innerHTML = html;
  return container;
};
const svgOf = (el: Element | null) => el?.querySelector("svg")?.outerHTML ?? "";
// The inside of a flag-icons 4x3 file, without the pretty-print whitespace between tags.
const flagSource = (code: string) => {
  const file = fs.readFileSync(path.join(flagIconsDir, "flags/4x3", `${code}.svg`), "utf8");
  const viewBox = file.match(/<svg[^>]*viewBox="([^"]+)"/)?.[1];
  const inner = file.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").replace(/>\s+</g, "><").trim();
  return { viewBox, inner };
};

describe("Logo data matches its source packages", () => {
  test("the pinned versions are the ones the data header names", () => {
    expect(pkgVersion(simpleIconsDir)).toBe("16.36.0");
    expect(pkgVersion(flagIconsDir)).toBe("7.6.0");
    const header = fs.readFileSync(path.join(import.meta.dirname, "../../../registry/werewolf/lib/logo-data.ts"), "utf8");
    expect(header).toContain("Simple Icons 16.36.0");
    expect(fs.readFileSync(path.join(import.meta.dirname, "../../../registry/werewolf/lib/flag-data.ts"), "utf8")).toContain("flag-icons 7.6.0");
  });

  test.each(brands)("brand %s is the Simple Icons path and color, unchanged", (name) => {
    const brand = BRAND_LOGOS[name] as { title: string; path: string; hex: string | null };
    const icon = icons.find((i) => i.title === brand.title);
    expect(icon, brand.title).toBeDefined();
    expect(brand.path).toBe(icon!.path);
    if (brand.hex !== null) expect(brand.hex.toUpperCase()).toBe(`#${icon!.hex.toUpperCase()}`);
  });

  test.each(logoCountries)("flag %s is the flag-icons 4x3 SVG, unchanged", (code) => {
    const { viewBox, inner } = flagSource(code);
    expect(viewBox).toBe("0 0 640 480");
    expect(FLAGS[code]).toBe(inner);
  });

  test("no raster images anywhere in the marks", () => {
    for (const markup of [...Object.values(FLAGS), ...Object.values(BRAND_LOGOS).flatMap((b) => ("svg" in b ? [b.svg] : [b.path, ("color" in b && b.color?.svg) || ""]))])
      expect(markup).not.toMatch(/<image|data:image|\.png|\.jpe?g|\.webp/i);
  });
});

// The nine brands whose Simple Icons mark is only a one-color outline (or, for Cline, not its current mark) draw the brand's own full-color file instead.
// The downloaded files sit in fixtures/logos unchanged; see SOURCES.md there for each URL and license.
const fixturesDir = path.join(import.meta.dirname, "fixtures/logos");
const colorBrands = ["gemini", "google", "google-drive", "google-cloud", "google-meet", "chrome", "instagram", "zalo", "cline"] as const;
const fixture = (name: string) => fs.readFileSync(path.join(fixturesDir, `${name}.svg`), "utf8");
// Every drawn element of an SVG as tag plus attributes, with editor metadata left out and the per-instance id prefix
// taken off, so a rendered mark and its source file compare equal only if no shape, color or stop was changed.
const shapes = (svg: Element, prefix = "") =>
  [...svg.querySelectorAll("*")]
    .filter((el) => !el.tagName.includes(":"))
    .map((el) => [
      el.tagName.toLowerCase(),
      ...[...el.attributes]
        .filter((a) => !/^(inkscape|sodipodi):/.test(a.name))
        .map((a) => `${a.name}=${prefix ? a.value.split(prefix).join("") : a.value}`)
        .sort(),
    ].join(" "));

describe("full-color brand marks match the brand's own file", () => {
  test("the fixtures are the nine brands, each with a source and license in SOURCES.md and the data header", () => {
    const sources = fs.readFileSync(path.join(fixturesDir, "SOURCES.md"), "utf8");
    const header = fs.readFileSync(path.join(import.meta.dirname, "../../../registry/werewolf/lib/logo-data.ts"), "utf8");
    expect(fs.readdirSync(fixturesDir).filter((f) => f.endsWith(".svg")).sort()).toEqual(colorBrands.map((n) => `${n}.svg`).sort());
    for (const name of colorBrands) {
      expect(sources).toContain(`| ${name}.svg | https://`);
      expect(header).toMatch(new RegExp(`//   ${name} +https://`));
    }
    const withColor = logoNames.filter((n) => { const b = BRAND_LOGOS[n]; return "color" in b && b.color; });
    expect(withColor.sort()).toEqual([...colorBrands].sort());
  });

  test.each(colorBrands)("%s renders its source file's shapes, colors and gradients unchanged", (name) => {
    const file = fixture(name);
    expect(file).not.toMatch(/<image|data:image/i);
    const source = dom(file).querySelector("svg")!;
    const root = dom(renderToStaticMarkup(<Logo name={name} />)).firstElementChild!;
    expect(root.hasAttribute("data-colored")).toBe(true);
    const svg = root.querySelector("svg")!;
    expect(svg.getAttribute("viewBox")).toBe(source.getAttribute("viewBox"));
    const firstId = source.querySelector("[id]")?.getAttribute("id");
    const prefix = firstId ? svg.querySelector("[id]")!.getAttribute("id")!.slice(0, -firstId.length) : "";
    if (firstId) expect(prefix).not.toBe("");
    expect(shapes(svg, prefix)).toEqual(shapes(source));
    // More than one color: several fills or a gradient's stops, never the one-color outline.
    const colors = new Set(
      [...svg.querySelectorAll("*")].flatMap((el) => [el.getAttribute("fill"), el.getAttribute("stop-color"), el.getAttribute("style")])
        .filter((c): c is string => !!c && !c.startsWith("url(") && c !== "none"),
    );
    expect(colors.size).toBeGreaterThan(1);
  });

  test.each(colorBrands)("%s with colored={false} is the one-color Simple Icons outline", (name) => {
    const brand = BRAND_LOGOS[name];
    const root = dom(renderToStaticMarkup(<Logo name={name} colored={false} />)).firstElementChild!;
    expect(root.hasAttribute("data-colored")).toBe(false);
    const svg = root.querySelector("svg")!;
    expect(svg.getAttribute("fill")).toBe("currentColor");
    expect(svg.getAttribute("style")).toBeNull();
    expect([...svg.querySelectorAll("*")].map((el) => el.tagName.toLowerCase())).toEqual(["path"]);
    expect(svg.querySelector("path")!.getAttribute("d")).toBe(brand.path);
  });

  test("two copies of a full-color mark get their own ids and references", () => {
    const html = renderToStaticMarkup(
      <>{colorBrands.map((n) => <React.Fragment key={n}><Logo name={n} /><Logo name={n} /></React.Fragment>)}</>,
    );
    const page = dom(html);
    const ids = [...page.querySelectorAll("[id]")].map((el) => el.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    for (const ref of html.matchAll(/(?:url\(#|href="#)([^)"]+)/g)) expect(ids).toContain(ref[1]);
  });
});

describe("every brand and every flag renders its own SVG", () => {
  test("Logo draws a distinct SVG per name, with the source path", () => {
    const seen = new Map<string, string>();
    for (const name of logoNames) {
      const root = dom(renderToStaticMarkup(<Logo name={name} />)).firstElementChild!;
      expect(root.getAttribute("data-name")).toBe(name);
      const svg = svgOf(root);
      expect(seen.has(svg), `${name} draws the same SVG as ${seen.get(svg)}`).toBe(false);
      seen.set(svg, name);
      const brand = BRAND_LOGOS[name];
      if ("path" in brand && !("color" in brand && brand.color)) expect(root.querySelector("path")?.getAttribute("d")).toBe(brand.path);
    }
  });

  test("Logo draws a distinct SVG per country, with the source markup", () => {
    const seen = new Map<string, string>();
    for (const code of logoCountries) {
      const root = dom(renderToStaticMarkup(<Logo country={code} />)).firstElementChild!;
      expect(root.getAttribute("data-country")).toBe(code);
      const svg = root.querySelector("svg")!;
      expect(svg.getAttribute("viewBox")).toBe("0 0 640 480");
      expect(seen.has(svg.innerHTML), `${code} draws the same flag as ${seen.get(svg.innerHTML)}`).toBe(false);
      seen.set(svg.innerHTML, code);
      // Same elements and paths as the source file once parsed.
      const source = dom(`<svg>${flagSource(code).inner}</svg>`).firstElementChild!;
      const paths = (el: Element) => [...el.querySelectorAll("path")].map((p) => p.getAttribute("d"));
      expect(paths(svg)).toEqual(paths(source));
    }
  });

  // The docs page builds one copy per value for the name and country galleries. This is where every name and every
  // country showed Claude on the live site.
  const render = (tree: ReturnType<typeof previewTree>) =>
    dom(renderToStaticMarkup(<>{renderJsx(tree, { components: scopeComponents, values: { ...exampleHandlers, open: true, setOpen: () => {} } })}</>));

  test.each(["name", "country"] as const)("the docs %s gallery shows each value's own mark", (prop) => {
    const variants = variantTrees(spec as unknown as ComponentSpec, prop);
    expect(variants.map((v) => v.value)).toEqual(prop === "name" ? logoNames : logoCountries);
    const seen = new Map<string, string>();
    for (const { value, tree } of variants) {
      const root = render(tree).querySelector('[data-slot="logo"]')!;
      expect(root.getAttribute(prop === "name" ? "data-name" : "data-country"), value).toBe(value);
      const svg = svgOf(root);
      expect(seen.has(svg), `${value} draws the same SVG as ${seen.get(svg)}`).toBe(false);
      seen.set(svg, value);
    }
  });

  test("the docs preview and the component card default to the Werewolf mark", () => {
    const s = spec as unknown as ComponentSpec;
    const root = render(previewTree(s, defaultValues(controlsFor(s)))).querySelector('[data-slot="logo"]')!;
    expect(root.getAttribute("data-name")).toBe("werewolf");
    expect(root.querySelectorAll("circle")).toHaveLength(34);
  });
});

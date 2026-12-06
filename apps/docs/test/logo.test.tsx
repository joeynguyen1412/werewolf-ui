// @vitest-environment jsdom
import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";

import spec from "../../../components/logo.spec.json";
import { FLAGS } from "@/registry/werewolf/lib/flag-data";
import { BRAND_LOGOS } from "@/registry/werewolf/lib/logo-data";
import { Logo, logoCountries, logoNames } from "@/registry/werewolf/ui/logo";
import { repoRoot } from "./helpers/tokens";

const dom = (node: React.ReactElement) => {
  const container = document.createElement("div");
  container.innerHTML = renderToStaticMarkup(node);
  return container.firstElementChild as HTMLElement;
};

describe("Logo", () => {
  test("a brand is one outline in the icon color", () => {
    const logo = dom(<Logo name="github" />);
    expect(logo.dataset.kind).toBe("brand");
    expect(logo.className).toContain("text-icon-primary");
    expect(logo.className).toContain("size-5");
    expect(logo.querySelector("path")?.getAttribute("d")).toBe(
      BRAND_LOGOS.github.path,
    );
    expect(logo.querySelector("svg")?.getAttribute("style")).toBeNull();
  });

  test("a brand shows its own color by default, but a black brand stays in the icon color", () => {
    expect(
      dom(<Logo name="discord" colored />)
        .querySelector("svg")
        ?.getAttribute("style"),
    ).toContain("color");
    expect(BRAND_LOGOS.github.hex).toBeNull();
    expect(
      dom(<Logo name="github" colored />)
        .querySelector("svg")
        ?.getAttribute("style"),
    ).toBeNull();
  });

  test("sizes are 16, 20, 24 and 32px", () => {
    const sizes = {
      sm: "size-4",
      md: "size-5",
      lg: "size-6",
      xl: "size-8",
    } as const;
    for (const [size, cls] of Object.entries(sizes)) {
      expect(
        dom(<Logo name="claude" size={size as keyof typeof sizes} />).className,
      ).toContain(cls);
    }
    expect(dom(<Logo country="vn" size="xl" />).className).toContain("w-8");
  });

  test("a flag keeps its colors, has a hairline border and is 4:3 until cropped", () => {
    const flag = dom(<Logo country="vn" />);
    expect(flag.dataset.kind).toBe("flag");
    expect(flag.className).toContain("border-border");
    expect(flag.className).toContain("aspect-[4/3]");
    expect(flag.querySelector("svg")?.getAttribute("viewBox")).toBe(
      "0 0 640 480",
    );
    expect(flag.innerHTML).toContain("#da251d");
  });

  test("every flag is the same 4:3 rectangle: one border, one corner, never cropped", () => {
    const classesOf = (code: string) => {
      const flag = dom(<Logo country={code as "vn"} />);
      return { className: flag.className, viewBox: flag.querySelector("svg")?.getAttribute("viewBox"), shape: flag.dataset.shape };
    };
    const first = classesOf("vn");
    expect(first.className).toContain("rounded-inner");
    expect(first.className).not.toContain("rounded-full");
    expect(first.className).not.toContain("aspect-square");
    for (const code of logoCountries) expect(classesOf(code), code).toEqual(first);
    // shape is gone from the spec and the component.
    expect(Object.keys(spec.props)).not.toContain("shape");
    expect(dom(<Logo country="jp" {...({ shape: "circle" } as object)} />).className).not.toContain("rounded-full");
  });

  test("Werewolf is the default mark, the exact wolf head from app/icon.svg", () => {
    const bare = dom(<Logo />);
    expect(bare.dataset.kind).toBe("brand");
    expect(bare.dataset.name).toBe("werewolf");
    expect(logoNames[0]).toBe("werewolf");
    expect((spec.props.name as { default?: string }).default).toBe("werewolf");
    const icon = fs.readFileSync(path.join(repoRoot, "apps/docs/app/icon.svg"), "utf8");
    const norm = (svg: string) => svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").replace(/>\s+</g, "><").replace(/\s*\/>/g, "/>").trim();
    expect(BRAND_LOGOS.werewolf.svg).toBe(norm(icon));
    expect(bare.querySelector("svg")?.getAttribute("viewBox")).toBe("0 0 100 100");
    expect(bare.querySelectorAll("circle")).toHaveLength(34);
    expect(bare.querySelector("rect")?.getAttribute("fill")).toBe("#000000");
    // The docs mark component draws the same dots.
    const mark = fs.readFileSync(path.join(repoRoot, "apps/docs/components/logo-mark.tsx"), "utf8");
    const circles = (src: string) => [...src.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/g)].map((m) => m.slice(1).join(","));
    expect(circles(BRAND_LOGOS.werewolf.svg)).toEqual(circles(mark));
  });

  test("app/favicon.ico is an ICO of the same brand mark, with 16, 32 and 48 sizes", () => {
    const bytes = fs.readFileSync(path.join(repoRoot, "apps/docs/app/favicon.ico"));
    expect([...bytes.subarray(0, 6)]).toEqual([0, 0, 1, 0, 3, 0]);
    const sizes = new Set(
      [0, 1, 2].map((i) => {
        const at = 6 + i * 16;
        return `${bytes[at] || 256}x${bytes[at + 1] || 256}`;
      }),
    );
    expect(sizes).toEqual(new Set(["16x16", "32x32", "48x48"]));
  });

  test("with label it is one named image; without it, hidden from screen readers", () => {
    const named = dom(<Logo name="claude" label="Claude" />);
    expect(named.getAttribute("role")).toBe("img");
    expect(named.getAttribute("aria-label")).toBe("Claude");
    expect(named.getAttribute("aria-hidden")).toBeNull();
    const bare = dom(<Logo country="us" />);
    expect(bare.getAttribute("aria-hidden")).toBe("true");
    expect(bare.getAttribute("role")).toBeNull();
  });

  test("className and other span props are kept", () => {
    const logo = dom(
      <Logo name="claude" className="mx-auto" data-testid="x" />,
    );
    expect(logo.className).toContain("mx-auto");
    expect(logo.getAttribute("data-testid")).toBe("x");
  });

  test("two copies of one flag on a page get their own ids and point at their own defs", () => {
    const page = document.createElement("div");
    page.innerHTML = renderToStaticMarkup(<><Logo country="vn" /><Logo country="vn" /></>);
    const ids = [...page.querySelectorAll("[id]")].map((el) => el.id);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
    const refs = [...page.querySelectorAll("[clip-path]")].map((el) => el.getAttribute("clip-path"));
    expect(refs).toEqual(ids.map((id) => `url(#${id})`));
  });

  test("an unknown name or country renders nothing", () => {
    expect(renderToStaticMarkup(<Logo name={"nope" as "github"} />)).toBe("");
    expect(renderToStaticMarkup(<Logo country={"zz" as "vn"} />)).toBe("");
  });

  test("the spec lists every name and country the data has", () => {
    const props = (spec as { props: Record<string, { values?: string[] }> })
      .props;
    expect(props.name.values).toEqual(logoNames);
    expect(props.country.values).toEqual(logoCountries);
    expect(logoCountries).toEqual(Object.keys(FLAGS));
  });

  test("flag ids stay unique per country, so two flags on a page never clash", () => {
    for (const [code, markup] of Object.entries(FLAGS)) {
      for (const [, id] of markup.matchAll(/\bid="([^"]+)"/g))
        expect(id.startsWith(`${code}-`), `${code}: ${id}`).toBe(true);
    }
  });
});

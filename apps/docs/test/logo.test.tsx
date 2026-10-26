// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";

import spec from "../../../components/logo.spec.json";
import { FLAGS } from "@/registry/werewolf/lib/flag-data";
import { BRAND_LOGOS } from "@/registry/werewolf/lib/logo-data";
import { Logo, logoCountries, logoNames } from "@/registry/werewolf/ui/logo";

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

  test("square and circle crop the flag to its middle", () => {
    const square = dom(<Logo country="jp" shape="square" />);
    expect(square.className).toContain("aspect-square");
    expect(square.querySelector("svg")?.getAttribute("viewBox")).toBe(
      "80 0 480 480",
    );
    expect(dom(<Logo country="jp" shape="circle" />).className).toContain(
      "rounded-full",
    );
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

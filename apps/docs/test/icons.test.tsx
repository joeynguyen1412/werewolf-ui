import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { IconHeart, IconPlus, IconStar } from "@/registry/werewolf/lib/icons";
import { repoRoot } from "./helpers/tokens";

const html = (node: React.ReactElement) => renderToStaticMarkup(node);

describe("icons", () => {
  test("stroke width is 1.25px on screen at 12, 16 and 20", () => {
    for (const size of [12, 16, 20]) {
      const out = html(<IconPlus size={size} />);
      const width = Number(out.match(/stroke-width="([^"]+)"/)?.[1]);
      expect(width).toBeCloseTo((1.25 * 16) / size, 5);
      expect(out).toContain(`width="${size}"`);
      expect(out).toContain(`height="${size}"`);
      expect(out).toContain('viewBox="0 0 16 16"');
    }
  });

  test("className is passed through and the name is data-icon", () => {
    const out = html(<IconPlus className="text-icon-primary" />);
    expect(out).toContain('class="text-icon-primary"');
    expect(out).toContain('data-slot="icon"');
    expect(out).toContain('data-icon="plus"');
    expect(out).not.toContain("icon-plus");
  });

  test("children render inside the svg", () => {
    const out = html(
      <IconStar>
        <defs id="half" />
      </IconStar>,
    );
    const svg = out.indexOf("<svg");
    const defs = out.indexOf('id="half"');
    expect(defs).toBeGreaterThan(svg);
    expect(defs).toBeLessThan(out.indexOf("</svg>"));
  });

  test("filled paints star and heart with the icon color", () => {
    for (const node of [<IconStar filled />, <IconHeart filled />]) {
      const out = html(node);
      expect(out).toContain('fill="currentColor"');
      expect(out).toContain("data-filled");
    }
    const open = html(<IconStar />);
    expect(open).toContain('fill="none"');
    expect(open).not.toContain("data-filled");
  });

  test("the module renders without a client boundary", () => {
    const source = readFileSync(
      path.join(repoRoot, "registry/werewolf/lib/icons.tsx"),
      "utf8",
    );
    expect(source).not.toContain("use client");
    expect(html(<IconPlus />)).toContain("<svg");
  });
});

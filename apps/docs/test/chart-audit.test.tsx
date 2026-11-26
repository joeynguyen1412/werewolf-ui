// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";

import {
  chartTicks,
  niceDomain,
  tickIntervals,
} from "@/registry/werewolf/lib/chart/geometry";
import { moveChartInspection } from "@/registry/werewolf/lib/chart/interaction";
import { chartLabels } from "@/registry/werewolf/lib/chart/model";
import { ChartPlot } from "@/registry/werewolf/lib/chart/plot";
import type {
  ChartPlotProps,
  ChartProps,
} from "@/registry/werewolf/lib/chart/types";
import { Chart } from "@/registry/werewolf/ui/chart";
import { controlsFor, defaultValues, previewTree } from "@/lib/previews";
import { printJsx } from "@/lib/jsx-lite";
import { SPECS } from "@/lib/specs";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const week = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const series = [
  { id: "a", label: "Visits" },
  { id: "b", label: "Readers" },
];
const rows = week.map((label, index) => ({
  id: label,
  label,
  x: Date.UTC(2026, 9, 12 + index),
  values: { a: 90 + index * 70, b: 40 + index * 30 },
}));

function plot(chart: ChartProps, overrides: Partial<ChartPlotProps> = {}) {
  const node = document.createElement("div");
  node.innerHTML = renderToStaticMarkup(
    createElement(ChartPlot, {
      chart,
      width: 640,
      height: 256,
      uid: "audit",
      hidden: new Set<string>(),
      active: null,
      onInspect() {},
      format: (value: number) => new Intl.NumberFormat("en").format(value),
      labels: chartLabels(),
      ...overrides,
    }),
  );
  return node;
}
// Category labels carry their full text in a <title>; read the visible text only.
const visible = (text: Element) => text.lastChild?.textContent ?? "";
// Value pills carry data, not axis ticks, so axis assertions read only the text outside them.
const texts = (node: Element) => [...node.querySelectorAll("svg text")].filter((text) => !text.closest('[data-slot="chart-pill"]')).map(visible);
const y = (element: Element | null | undefined, attribute = "y") =>
  Number(element?.getAttribute(attribute));

describe("value axis", () => {
  test("derived domains extend to whole tick steps and the tick count follows the axis length", () => {
    expect(niceDomain([90, 520])).toEqual([0, 600]);
    expect(niceDomain([-35, 80])).toEqual([-40, 80]);
    expect(tickIntervals(212, 48)).toBe(4);
    expect(tickIntervals(40, 48)).toBe(1);
    expect(chartTicks([0, 600], 3)).toEqual([0, 200, 400, 600]);
  });

  test("the highest mark sits on a labeled tick instead of touching the plot top", () => {
    const node = plot({ type: "line", label: "Activity", data: rows, series });
    const ticks = texts(node).filter((text) => /^\d/.test(text));
    expect(Number(ticks.at(-1)?.replace(/\D/g, ""))).toBeGreaterThanOrEqual(
      510,
    );
  });

  test("large values shorten with locale notation and never with an ellipsis", () => {
    const large = rows.map((row) => ({
      ...row,
      values: { a: row.values.a * 10_000, b: row.values.b * 10_000 },
    }));
    const labels = texts(
      plot({ type: "bar", label: "Revenue", data: large, series }),
    );
    expect(labels.some((label) => label.endsWith("M"))).toBe(true);
    expect(
      labels
        .filter((label) => /\d/.test(label))
        .every((label) => !label.includes("…")),
    ).toBe(true);
  });

  test("time positions without formatX show UTC dates in the axis and the data table", () => {
    const node = plot({
      type: "line",
      label: "Activity",
      data: rows,
      series,
      xScale: "time",
    });
    expect(texts(node).join(" ")).toContain("Oct 12");
    expect(texts(node).join(" ")).not.toMatch(/\d{10}/);
    const figure = document.createElement("div");
    figure.innerHTML = renderToStaticMarkup(
      <Chart
        type="line"
        label="Activity"
        data={rows}
        series={series}
        xScale="time"
      />,
    );
    expect(
      figure.querySelector('[data-slot="chart-data"] tbody')?.textContent,
    ).toContain("Oct 12");
  });

  test("signed vertical bars draw the solid baseline at zero, not at the minimum", () => {
    const signed = [
      { id: "n", label: "North", values: { a: 80 } },
      { id: "s", label: "South", values: { a: -40 } },
    ];
    const node = plot({
      type: "bar",
      label: "Net",
      data: signed,
      series: [series[0]],
    });
    const baseline = [...node.querySelectorAll("line")].find(
      (line) => line.getAttribute("stroke") === "var(--color-border-strong)" && line.getAttribute("y1") === line.getAttribute("y2") && !line.getAttribute("stroke-dasharray"),
    );
    // Bars run past zero and a half-plane clip cuts them flat exactly at the baseline.
    const above = node.querySelector('[id="audit-above-zero"] rect');
    expect(y(baseline, "y1")).toBeCloseTo(y(above) + y(above, "height"));
    expect(node.querySelector('[data-row="0"][data-slot="chart-mark"]')?.closest("g")?.getAttribute("clip-path")).toBe("url(#audit-above-zero)");
    expect(node.querySelector('[data-row="1"][data-slot="chart-mark"]')?.closest("g")?.getAttribute("clip-path")).toBe("url(#audit-below-zero)");
  });
});

describe("category axis", () => {
  test("vertical bar labels center on their bars", () => {
    const anchors = [
      ...plot({
        type: "bar",
        label: "Activity",
        data: rows,
        series,
      }).querySelectorAll("svg text"),
    ]
      .filter((text) => week.includes(visible(text)))
      .map((text) => text.getAttribute("text-anchor"));
    expect(new Set(anchors)).toEqual(new Set(["middle"]));
  });

  test("horizontal bars label every row that has room for a line of text", () => {
    const labels = texts(
      plot({
        type: "bar",
        label: "Activity",
        data: rows,
        series,
        orientation: "horizontal",
      }),
    );
    expect(week.every((day) => labels.includes(day))).toBe(true);
  });

  test("the last label never crowds the previous kept label", () => {
    const eight = [...rows, { ...rows[0], id: "next", label: "Next" }];
    const labels = texts(
      plot(
        { type: "line", label: "Activity", data: eight, series },
        { width: 360 },
      ),
    );
    const kept = eight
      .map((row) => row.label)
      .filter((label) => labels.includes(label));
    const indices = kept.map((label) =>
      eight.findIndex((row) => row.label === label),
    );
    const step = indices[1] - indices[0];
    expect(indices.at(-1)).toBe(eight.length - 1);
    expect(indices.at(-1)! - indices.at(-2)!).toBeGreaterThanOrEqual(step);
  });
});

describe("inspection", () => {
  test("a bar group is one hit band across the value axis, with gaps left to the background", () => {
    const node = plot({ type: "bar", label: "Activity", data: rows, series });
    const bands = node.querySelectorAll(
      '[data-slot="chart-interaction"][data-band]',
    );
    expect(bands).toHaveLength(rows.length);
    const band = bands[0];
    expect(y(band, "height")).toBeGreaterThan(150);
    expect(
      node.querySelector('[data-slot="chart-interaction"]:not([data-band])'),
    ).not.toBeNull();
  });

  test("horizontal bars move between rows with Up and Down and between series with Left and Right", () => {
    const chart: ChartProps = {
      type: "bar",
      label: "Activity",
      data: rows,
      series,
      orientation: "horizontal",
    };
    const move = (key: string) =>
      moveChartInspection({
        chart,
        current: { row: 1, series: 0 },
        key,
        rows: 7,
        columns: 2,
        visible: [0, 1],
      });
    expect(move("ArrowDown")).toEqual({ row: 2, series: 0 });
    expect(move("ArrowRight")).toEqual({ row: 1, series: 1 });
    const vertical = moveChartInspection({
      chart: { ...chart, orientation: "vertical" },
      current: { row: 1, series: 0 },
      key: "ArrowDown",
      rows: 7,
      columns: 2,
      visible: [0, 1],
    });
    expect(vertical).toEqual({ row: 1, series: 1 });
  });

  test("the focus ring does not depend on keyboard inspection state, and the tooltip keeps a forced-colors border", () => {
    const node = document.createElement("div");
    node.innerHTML = renderToStaticMarkup(
      <Chart type="line" label="Activity" data={rows} series={series} />,
    );
    const surface = node.querySelector('[data-slot="chart-surface"]');
    expect(surface?.className).toContain("focus-visible:focus-ring");
    expect(surface?.className).not.toContain("data-keyboard-focus:");
  });

  test("the tooltip point row has no series color dot", async () => {
    const element = document.createElement("div");
    document.body.append(element);
    const root = createRoot(element);
    await act(async () =>
      root.render(
        <Chart
          type="line"
          label="Activity"
          data={rows}
          series={series}
          xScale="linear"
        />,
      ),
    );
    try {
      await act(async () =>
        element
          .querySelector<HTMLElement>('[data-slot="chart-surface"]')
          ?.focus(),
      );
      const tooltip = element.querySelector('[data-slot="chart-tooltip"]');
      expect(tooltip?.className).toContain("border-transparent");
      const entries = [...(tooltip?.querySelectorAll("dl > div") ?? [])];
      expect(entries).toHaveLength(3);
      expect(entries[0].querySelector("circle")).toBeNull();
      expect(entries[1].querySelector("circle")?.getAttribute("fill")).toBe(
        "var(--color-chart-1)",
      );
    } finally {
      await act(async () => root.unmount());
      element.remove();
    }
  });
});

describe("forms", () => {
  const cohort: ChartProps = {
    type: "cohort",
    label: "Retention",
    columns: [
      { id: "w0", label: "Week 0" },
      { id: "w1", label: "Week 1" },
      { id: "w2", label: "Week 2" },
    ],
    data: [
      {
        id: "a",
        label: "A cohort with a long name that must not spill",
        size: 100,
        values: [100, 45, null],
      },
    ],
  };

  test("cohort bands step through four chart tints to the series solid and unobserved cells are hatched with a border", () => {
    const node = plot(cohort);
    const fill = (bucket: string) =>
      node
        .querySelector(`[data-slot="chart-density-legend"] [data-bucket="${bucket}"] rect`)
        ?.getAttribute("fill");
    expect([0, 1, 2, 3, 4].map((bucket) => fill(String(bucket)))).toEqual([
      "var(--color-chart-band-1)",
      "var(--color-chart-band-2)",
      "var(--color-chart-band-3)",
      "var(--color-chart-band-4)",
      "var(--color-chart-1)",
    ]);
    expect(node.querySelector("[fill-opacity]")).toBeNull();
    const missing = node.querySelector(
      '[data-row="0"][data-series="2"] [data-bucket="missing"]',
    );
    expect(missing?.querySelector("rect")?.getAttribute("fill")).toBe("none");
    expect(missing?.getAttribute("style")).toContain("repeating-linear-gradient(135deg");
    expect(missing?.getAttribute("style")).toContain("1px solid var(--color-border)");
    expect(node.querySelector('th[scope="row"] span')?.className).toContain(
      "truncate",
    );
  });

  test("timeline, cohort and uptime size to their rows unless a height is given", () => {
    const uptime: ChartProps = {
      type: "uptime",
      label: "Uptime",
      data: [
        {
          id: "api",
          label: "API",
          samples: [
            { id: "d1", label: "Day 1", status: "success", availability: 100 },
          ],
        },
      ],
    };
    const timeline: ChartProps = {
      type: "timeline",
      label: "Plan",
      range: [0, 10],
      data: [{ id: "r", label: "Build", start: 1, end: 4 }],
    };
    for (const chart of [cohort, uptime]) {
      expect(
        plot(chart).querySelector<HTMLElement>(".overflow-auto")?.style
          .maxHeight,
      ).toBe("");
      expect(
        plot(
          { ...chart, height: 120 },
          { height: 120 },
        ).querySelector<HTMLElement>(".overflow-auto")?.style.maxHeight,
      ).toBe("120px");
    }
    expect(y(plot(timeline).querySelector("svg"), "height")).toBe(108);
  });

  test("uptime rows share one scroller and offer 44px row targets", () => {
    const samples = Array.from({ length: 90 }, (_, index) => ({
      id: String(index),
      label: `Day ${index}`,
      status: "success" as const,
      availability: 100,
    }));
    const node = plot(
      {
        type: "uptime",
        label: "Uptime",
        data: [
          { id: "a", label: "A", samples },
          { id: "b", label: "B", samples },
        ],
      },
      { width: 320 },
    );
    expect(
      node.querySelectorAll(".overflow-x-auto, .overflow-auto"),
    ).toHaveLength(1);
    const targets = node.querySelectorAll('[data-slot="chart-interaction"]');
    expect(targets).toHaveLength(2);
    expect(y(targets[0], "height")).toBe(44);
  });

  test("donut paints no surface disc and part shares show one decimal", () => {
    const node = plot({
      type: "donut",
      label: "Mix",
      data: [
        { id: "a", label: "A", value: 2 },
        { id: "b", label: "B", value: 1 },
      ],
    });
    expect(node.querySelector('[data-slot="chart-svg"] circle')).toBeNull();
    expect(node.textContent).toContain("66.7%");
    expect(node.textContent).not.toContain("66.67%");
  });
});

describe("documentation playground", () => {
  test("a sparkline preview keeps its own height, legend and table defaults", () => {
    const tree = previewTree(SPECS.chart, {
      ...defaultValues(controlsFor(SPECS.chart)),
      type: "sparkline",
    });
    const code = printJsx(tree);
    for (const prop of ["height=", "legend", "table=", "interactive"])
      expect(code).not.toContain(prop);
  });
});

test("uptime availability keeps two decimals so 99.96% never reads as 100%", () => {
  const samples = Array.from({ length: 25 }, (_, index) => ({ id: String(index), label: `Day ${index}`, status: "success" as const, availability: index ? 100 : 99 }))
  expect(plot({ type: "uptime", label: "Uptime", data: [{ id: "a", label: "A", samples }] }).textContent).toContain("99.96%")
})

describe("inspected parts grow above their neighbors", () => {
  const parts = [{ id: "a", label: "A", value: 3 }, { id: "b", label: "B", value: 2 }, { id: "c", label: "C", value: 1 }]
  const outerRadius = (path: Element | null | undefined, center: number) => {
    const [x, y] = (path?.getAttribute("d") ?? "").replace(/^M\s*/, "").split(/\s+/).map(Number)
    return Math.hypot(x - center, y - center)
  }

  test("composition lifts the inspected part out of the track, taller than the others", () => {
    const node = plot({ type: "composition", label: "Mix", data: parts }, { active: { row: 1, series: 0 } })
    const marks = [...node.querySelectorAll('svg rect[data-slot="chart-mark"]')]
    const active = marks.find(mark => mark.getAttribute("data-row") === "1")
    const resting = marks.filter(mark => mark !== active)
    expect(active?.hasAttribute("data-active")).toBe(true)
    expect(active?.closest("g[clip-path]")).toBeNull()
    for (const mark of resting) expect(y(active, "height")).toBeGreaterThan(y(mark, "height"))
    expect(y(active)).toBeLessThan(y(resting[0]))
    expect(y(active) + y(active, "height")).toBeLessThanOrEqual(y(node.querySelector("svg"), "height"))
  })

  test("donut draws the inspected sector last with a larger outer radius", () => {
    const node = plot({ type: "donut", label: "Mix", data: parts }, { active: { row: 0, series: 0 } })
    const sectors = [...node.querySelectorAll('path[data-slot="chart-mark"]')]
    const center = y(node.querySelector("svg"), "width") / 2
    expect(sectors.at(-1)?.getAttribute("data-row")).toBe("0")
    expect(outerRadius(sectors.at(-1), center)).toBeGreaterThan(outerRadius(sectors[0], center))
    expect(outerRadius(sectors.at(-1), center)).toBeCloseTo(center)
  })

  test("without inspection every part keeps the resting size", () => {
    const node = plot({ type: "composition", label: "Mix", data: parts })
    expect(new Set([...node.querySelectorAll('svg rect[data-slot="chart-mark"]')].map(mark => mark.getAttribute("height")))).toEqual(new Set(["14"]))
    expect(node.querySelector("[data-active]")).toBeNull()
  })
})

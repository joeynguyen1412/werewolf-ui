// Written by packages/angular/scripts/chart-lib.mjs from registry/werewolf/lib/chart. Edit the React file, then run it.
import { createElement } from "./h"
import type { ChartNode } from "./h"
import { CartesianPlot } from "./cartesian"
import { ActivityPlot, CohortPlot, UptimePlot } from "./matrices"
import { PartsPlot } from "./parts"
import { TimelinePlot } from "./timeline"
import type { ChartPlotProps } from "./types"
export function ChartPlot(props: ChartPlotProps): ChartNode {
  const { chart } = props
  switch (chart.type) {
    case "line":
    case "area":
    case "bar":
    case "sparkline":
      return createElement(CartesianPlot, { ...props, chart: chart })
    case "composition":
    case "donut":
    case "funnel":
      return createElement(PartsPlot, { ...props, chart: chart })
    case "timeline":
      return createElement(TimelinePlot, { ...props, chart: chart })
    case "cohort":
      return createElement(CohortPlot, { ...props, chart: chart })
    case "uptime":
      return createElement(UptimePlot, { ...props, chart: chart })
    case "activity":
      return createElement(ActivityPlot, { ...props, chart: chart })
  }
}

import * as React from "react"

// The components index: the page header, then one section per group down the page, each a heading and a grid of cards
// straight on the canvas. The docs sidebar beside it names every group and component, and a component opens as its own
// page (Joey, 2026-11-03: the sideways row hid most cards past the edge, and the BottomNav named only the groups).
export function LibraryList({ header, children }: { header: React.ReactNode; children: React.ReactNode }) {
  return (
    <div data-slot="library-list" className="flex flex-col gap-xl px-md pt-xl pb-4xl md:gap-2xl md:px-xl md:pt-lg">
      {header}
      <div className="flex flex-col gap-2xl lg:gap-3xl">{children}</div>
    </div>
  )
}

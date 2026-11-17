import { Skeleton } from "@/registry/werewolf/ui/skeleton"

// Skeletons in the layout of the two kinds of docs pages, with the same containers, gaps and type sizes, so nothing
// moves when the page arrives: text lines take the line height of the text they stand in for (h-lh in Skeleton),
// controls the element heights, boxes the corners of what they replace. Keep them in step with ComponentDoc and DocView.

function OnThisPageSkeleton() {
  // On this page: the label and a list of section links, from xl up, as in OnThisPage.
  return (
    <div className="-ml-lg hidden w-[calc(14rem+var(--spacing-lg))] shrink-0 self-start pl-lg xl:block">
      <div className="flex flex-col gap-sm">
        <Skeleton className="w-24 text-xs" />
        <Skeleton lines={6} className="text-sm" />
      </div>
    </div>
  )
}

/** A component page: title and description, the Preview section with its demo cell, the Usage section. */
export function ComponentPageSkeleton() {
  return (
    <div data-skeleton="component" className="mx-auto flex max-w-6xl gap-2xl px-md py-2xl md:px-xl">
      <div className="flex min-w-0 flex-1 flex-col gap-3xl">
        <div className="flex flex-col gap-md">
          <Skeleton className="w-48 text-heading-1" />
          <Skeleton lines={3} className="max-w-prose text-body" />
        </div>
        <div className="flex flex-col gap-lg">
          <Skeleton className="w-24 text-heading-3" />
          {/* The demo cell: the tab row (segmented sm tabs and Copy), then the preview at its minimum height. */}
          <div className="rounded-container border border-border">
            <div className="flex items-center justify-between gap-md border-b border-border px-md py-sm">
              <Skeleton shape="control" size="sm" className="w-36" />
              <Skeleton shape="control" size="sm" className="w-20" />
            </div>
            <div className="min-h-[240px]" />
          </div>
        </div>
        <div className="flex flex-col gap-lg">
          <Skeleton className="w-24 text-heading-3" />
          <div className="grid gap-xl md:grid-cols-2">
            <Skeleton lines={3} className="text-sm" />
            <Skeleton lines={3} className="text-sm" />
          </div>
        </div>
      </div>
      <OnThisPageSkeleton />
    </div>
  )
}

/** A written docs page: title and intro, then sections of a heading and paragraphs. */
export function DocPageSkeleton() {
  return (
    <div data-skeleton="doc" className="mx-auto w-full xl:grid xl:grid-cols-[minmax(0,1fr)_calc(14rem+var(--spacing-lg))] xl:items-start">
      <div className="mx-auto flex w-full min-w-0 max-w-[720px] flex-col gap-2xl px-md py-2xl md:px-xl">
        <div className="flex flex-col gap-md">
          <Skeleton className="w-56 text-heading-1" />
          <Skeleton lines={2} className="text-body" />
        </div>
        {[0, 1].map((i) => (
          <div key={i} className="flex flex-col gap-lg">
            <Skeleton className="w-40 text-heading-2" />
            <Skeleton lines={3} className="text-body" />
          </div>
        ))}
      </div>
      <OnThisPageSkeleton />
    </div>
  )
}

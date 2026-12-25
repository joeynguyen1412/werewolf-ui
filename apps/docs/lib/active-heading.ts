/**
 * Index of the current heading for "On this page", from heading tops in px relative to the viewport. A heading is
 * current once it reaches `line` (the anchor offset under the sticky bar); at the bottom of the page the last one is,
 * since short closing sections can't scroll that far.
 */
export function activeIndex(tops: number[], line: number, atBottom: boolean): number {
  if (!tops.length) return -1
  if (atBottom) return tops.length - 1
  return Math.max(0, tops.findLastIndex((top) => top <= line))
}

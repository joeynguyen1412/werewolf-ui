/**
 * The props a part passes on from a primitive's child snippet, less the keys it leaves out of React's markup. A copy, so
 * the primitive's attachments (symbol keys) come along.
 */
export function omitProps<T extends Record<string, unknown>>(props: T, keys: string[]): T {
  const kept: Record<PropertyKey, unknown> = { ...props }
  for (const key of keys) delete kept[key]
  return kept as T
}

/**
 * Two primitives' props for one element, as when a Tooltip wraps a PopoverTrigger: both sets of event handlers run, in
 * order, and the later wins for any other key. Attachments (symbol keys) from both come along.
 */
export function mergeProps(first: Record<PropertyKey, unknown>, second: Record<PropertyKey, unknown>): Record<PropertyKey, unknown> {
  const merged: Record<PropertyKey, unknown> = { ...first, ...second }
  for (const key of Object.keys(first)) {
    const a = first[key]
    const b = second[key]
    if (/^on[a-z]/.test(key) && typeof a === "function" && typeof b === "function") {
      merged[key] = (...args: unknown[]) => {
        a(...args)
        b(...args)
      }
    }
  }
  return merged
}

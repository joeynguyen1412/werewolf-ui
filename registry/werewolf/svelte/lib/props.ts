/**
 * The props a part passes on from a primitive's child snippet, less the keys it leaves out of React's markup. A copy, so
 * the primitive's attachments (symbol keys) come along.
 */
export function omitProps<T extends Record<string, unknown>>(props: T, keys: string[]): T {
  const kept: Record<PropertyKey, unknown> = { ...props }
  for (const key of keys) delete kept[key]
  return kept as T
}

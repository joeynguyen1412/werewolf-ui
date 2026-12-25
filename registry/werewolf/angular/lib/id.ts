let count = 0

/** An id for one element of a component, to point an ARIA attribute or a label at. */
export const useId = (part: string) => `ww-${part}-${++count}`

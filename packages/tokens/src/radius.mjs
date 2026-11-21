// radius-base: a preset name or a px value. Four presets from square to round; `default` is the default seed. Preset steps
// (inner / element / container / page, px): sharp 2/4/6/8, default 6/12/16/20, round and pill 6/24/20/28. round and pill
// have the same radii: round eases its corners (corner-smoothing 0.6), pill keeps them circular (corner-smoothing 0), so
// pill is the capsule. sharp is circular too. No imports: the docs header reads the names without loading the color math.
// A pill element is half the tallest element (size-element-xl, 48px on touch), so every button, input and badge is fully
// round, while a box taller than an element that uses radius-element by mistake keeps a finite 24px corner instead of
// turning into a stadium. full is always 9999.
export const RADIUS_PRESETS = {
  sharp: { inner: 2, element: 4, container: 6, page: 8 },
  default: { inner: 6, element: 12, container: 16, page: 20 },
  round: { inner: 6, element: 24, container: 20, page: 28 },
  pill: { inner: 6, element: 24, container: 20, page: 28 },
};

/**
 * corner-smoothing: the iOS continuous corner (0.6) for `default`, `round` and px values. `sharp` and `pill` keep circular
 * corners: sharp's corners are too small to read as eased, and pill is the capsule.
 */
export const CORNER_SMOOTHING = 0.6;
const UNSMOOTHED = ['sharp', 'pill'];
export function cornerSmoothing(value = 'default') {
  return UNSMOOTHED.includes(value) ? 0 : CORNER_SMOOTHING;
}

/** Preset names from square to round: the one list the build, CLI, MCP and docs accept. */
export const RADIUS_PRESET_NAMES = Object.freeze(Object.keys(RADIUS_PRESETS));

// radius-inner never passes 6px: at 8px the 16px Checkbox becomes a circle and reads as a radio button.
export const INNER_MAX = 6;

// radius-item: a row inside a container (menu item, select option). The row sits spacing-xs (4px) plus the 1px
// border in from the container's outer edge, so a concentric corner is the container radius minus 5px.
export const ITEM_INSET = 5;

export function radiusScale(value = 'default') {
  const px = (n) => `${n}px`;
  let steps = Object.hasOwn(RADIUS_PRESETS, value) ? RADIUS_PRESETS[value] : undefined;
  if (!steps) {
    const base = parseFloat(value);
    if (!Number.isFinite(base) || base < 0) {
      throw new Error(`seed.radius-base must be one of ${RADIUS_PRESET_NAMES.join(', ')} or a px value, got "${value}"`);
    }
    steps = { inner: Math.min(Math.max(base - 4, 0), INNER_MAX), element: base, container: base + 4, page: base + 8 };
  }
  const { inner, element, container, page } = steps;
  return { inner: px(inner), item: px(Math.max(container - ITEM_INSET, 0)), element: px(element), container: px(container), page: px(page) };
}

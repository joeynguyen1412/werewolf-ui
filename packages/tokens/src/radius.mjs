// radius-base: a preset name or a px value. Four presets from square to round; `default` is the default seed.
// Proportional concentric steps (inner / element / container / page / shell, px):
//   sharp 2/4/6/8/12, default 6/14/20/28/36, round and pill 6/24/24/32/44.
// `item` is derived concentrically from `container - ITEM_INSET` (clamped at `inner`), so rows inside a container
// share the exact corner center. `round` eases its corners (corner-smoothing 0.6), `pill` keeps them circular (0).
// No imports: the docs header reads the names without loading the color math.
export const RADIUS_PRESETS = {
  sharp: { inner: 2, element: 4, container: 6, page: 8, shell: 12 },
  default: { inner: 6, element: 14, container: 20, page: 28, shell: 36 },
  round: { inner: 6, element: 24, container: 24, page: 32, shell: 44 },
  pill: { inner: 6, element: 24, container: 24, page: 32, shell: 44 },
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

// radius-inner never passes 6px: at 10px the 20px Checkbox becomes a circle and reads as a radio button.
export const INNER_MAX = 6;

// radius-item: a row inside a container (menu item, select option, concentric list row). Inset 6px from container
// radius (spacing-xs padding + optical alignment), clamped so it never drops below `inner`.
export const ITEM_INSET = 6;

export function radiusScale(value = 'default') {
  const px = (n) => `${n}px`;
  let steps = Object.hasOwn(RADIUS_PRESETS, value) ? RADIUS_PRESETS[value] : undefined;
  if (!steps) {
    const base = parseFloat(value);
    if (!Number.isFinite(base) || base < 0) {
      throw new Error(`seed.radius-base must be one of ${RADIUS_PRESET_NAMES.join(', ')} or a px value, got "${value}"`);
    }
    steps = {
      inner: Math.min(Math.max(base - 4, 0), INNER_MAX),
      element: base,
      container: base + 4,
      page: base + 12,
      shell: base + 20,
    };
  }
  const { inner, element, container, page, shell } = steps;
  return {
    inner: px(inner),
    item: px(Math.max(container - ITEM_INSET, inner)),
    element: px(element),
    container: px(container),
    page: px(page),
    shell: px(shell),
  };
}

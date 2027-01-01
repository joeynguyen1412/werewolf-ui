import { colorNamespaces } from '@werewolf-ui/tokens/tailwind';
import { splitCandidate, compare } from './utilities.mjs';
import { rankSuggestions, uniqueTypo, colorSuggestions, parseColor } from './suggest.mjs';

export const RULE_CODES = Object.freeze(['WW_COLOR_LITERAL', 'WW_TOKEN_UNKNOWN', 'WW_TOKEN_PROPERTY', 'WW_CLASS_REMOVED', 'WW_SPACING', 'WW_OPACITY', 'WW_DARK_VARIANT', 'WW_SIZE', 'WW_SOLID_PAIR', 'WW_VIEWPORT_HEIGHT', 'WW_PLACEHOLDER', 'WW_TRANSITION', 'WW_Z_INDEX', 'WW_SURFACE', 'WW_SHADOW_BORDER', 'WW_GLASS', 'WW_MOTION']);
const VIEWPORT_HEIGHT = /\d(?:\.\d+)?vh\b/;
const HEIGHT_PROPERTY = /^(?:(?:min-|max-)?height|(?:min-|max-)?block-size)$/;
const PUBLIC_PREFIX = /^(?:color-|radius-|size-|spacing-|line-height-|letter-spacing-|font-(?:size|weight|family)-|shadow-|blur-|saturate-|opacity-|duration-|ease-|scale-|border-width(?:$|-)|outline-(?:width|offset)-|display-|heading-\d+-|body-|z-index-)/;
const OUTLINE_TRANSITION = /\b(?:all|colors|outline-color)\b/i;
const Z_CLASS = /^(-?)z-(.+)$/;
const Z_STEPS = ['sticky', 'overlay', 'popover'];
const SPACING_CLASS = /^(-?)(p[xysetrbl]?|m[xysetrbl]?|gap(?:-[xy])?|space-[xy])-(.+)$/;
const SAFE_AREA_PADDING = /^calc\(\s*var\(--(spacing-(?!safe-)[\w-]+)\)\s*\+\s*var\(--spacing-safe-(top|right|bottom|left)\)\s*\)$/;
const ELEMENT_SIZE = /^(h|w|size)-element-(.+)$/;
const RESPONSIVE_VARIANT = /^(?:sm|md|lg|xl|2xl|min-|max-)/;
const SPACING_PROPERTY = /^(?:padding|margin)(?:-(?:top|right|bottom|left|block|inline)(?:-(?:start|end))?)?$|^(?:column-|row-)?gap$/;
const COLOR_PROPERTY = /^(?:color|background(?:-color|-image)?|border(?:-(?:top|right|bottom|left|block|inline))?(?:-color)?|outline(?:-color)?|box-shadow|text-shadow|fill|stroke|caret-color|accent-color|text-decoration(?:-color)?)$/;
const BORDER_COLOR_PROPERTY = /^border(?:-(?:top|right|bottom|left|(?:block|inline)(?:-(?:start|end))?))?(?:-color)?$/;
const COLOR_UTILITY = /^(bg|text|border(?:-[xysetrbl])?|ring(?:-offset)?|inset-ring|outline|fill|stroke|divide|placeholder|decoration|shadow|inset-shadow|text-shadow|from|via|to|caret|accent)-(.+)$/;
const RESET = new Set(['inherit', 'initial', 'unset', 'revert', 'revert-layer']);

function family(property) {
  if (property === 'color' || property === 'text-decoration-color' || property === 'caret-color') return 'text-color';
  if (/^background(?:-color)?$/.test(property)) return 'background-color';
  if (BORDER_COLOR_PROPERTY.test(property)) return 'border-color';
  if (/^outline(?:-color)?$/.test(property)) return 'outline-color';
  if (property === 'fill' || property === 'stroke') return property;
  return null;
}

export function compatibleTokens(property, utilities) {
  const names = [...utilities.names];
  if (property === 'border-spacing') return names.filter(name => name.startsWith('spacing-'));
  const colors = colorNamespaces(names);
  const colorFamily = family(property);
  if (property === 'background-image') return names.filter(name => /^(?:color-background-|color-overlay-|color-accent)/.test(name));
  if (colorFamily) {
    const colorNames = (colors[colorFamily] ?? []).map(name => `color-${name}`);
    if (/^border(?!.*-color$)/.test(property)) return [...colorNames, 'border-width'];
    if (property === 'outline') return [...colorNames, ...names.filter(name => name.startsWith('outline-width-'))];
    return colorNames;
  }
  if (SPACING_PROPERTY.test(property) || property === 'border-spacing' || /^(?:top|left|right|bottom|inset)(?:-|$)/.test(property)) return names.filter(name => name.startsWith('spacing-'));
  if (/^(?:min-|max-)?(?:width|height)$/.test(property)) return names.filter(name => name.startsWith('size-'));
  const prefixes = { 'font-size': 'font-size-', 'font-weight': 'font-weight-', 'font-family': 'font-family-', 'line-height': 'line-height-', 'letter-spacing': 'letter-spacing-', opacity: 'opacity-', 'border-radius': 'radius-', 'transition-duration': 'duration-', 'animation-duration': 'duration-', 'transition-timing-function': 'ease-', scale: 'scale-', 'outline-width': 'outline-width-', 'outline-offset': 'outline-offset-' };
  if (Object.hasOwn(prefixes, property)) return names.filter(name => name.startsWith(prefixes[property]) ||
    (/^(?:font-size|font-weight|line-height)$/.test(property) && name.endsWith(property === 'font-size' ? '-size' : property === 'font-weight' ? '-weight' : '-leading')));
  if (/^border-.+-radius$/.test(property)) return names.filter(name => name.startsWith('radius-'));
  if (/^border.*width$/.test(property)) return names.filter(name => name === 'border-width');
  if (property === 'box-shadow' || property === 'text-shadow') return names.filter(name => /^(?:shadow-|color-)/.test(name));
  if (property === 'filter' || property === 'backdrop-filter') return names.filter(name => /^(?:blur-|saturate-)/.test(name));
  return null;
}

function classGroup(base, utilities) {
  return utilities.parse(base)[0]?.root ?? base;
}

function classChoices(base, utilities) {
  const group = classGroup(base, utilities);
  return [...utilities.metadata.keys()].filter(name => !name.startsWith('-') && classGroup(name, utilities) === group).sort(compare);
}

function replacementClass(original, base) {
  const { prefix, important, suffix } = splitCandidate(original);
  return `${prefix}${important && !suffix ? '!' : ''}${base}${suffix}`;
}

function report(site, file, code, message, suggestions = [], replacement = null, severity = 'error') {
  return { code, severity, file, range: site.range, offsets: site.offsets, message,
    suggestions: suggestions.slice(0, 3), fix: replacement !== null && site.editOffsets
      ? { ...site.editOffsets, replacement } : null };
}

function variableNames(value) {
  const result = [];
  let quote;
  for (let index = 0; index < value.length; index++) {
    if (value[index] === '\\') { index++; continue; }
    if (quote) { if (value[index] === quote) quote = undefined; continue; }
    if (value[index] === '"' || value[index] === "'") { quote = value[index]; continue; }
    if (/^url\(/i.test(value.slice(index))) { index = value.indexOf(')', index); if (index < 0) break; continue; }
    const match = /^var\(\s*--([\w-]+)/.exec(value.slice(index));
    if (match) { result.push(match[1]); index += match[0].length - 1; }
  }
  return result;
}

function colorParts(value) {
  const parts = [];
  let index = 0;
  while (index < value.length) {
    if (value[index] === '"' || value[index] === "'") {
      const quote = value[index++];
      while (index < value.length && value[index] !== quote) { if (value[index] === '\\') index++; index++; }
      index++; continue;
    }
    const rest = value.slice(index);
    const word = /^(?:#[\da-f]{3,8}\b|[a-z][\w-]*)/i.exec(rest);
    if (!word) { index++; continue; }
    const start = index;
    index += word[0].length;
    if (value[index] === '(') {
      let depth = 1;
      let quote;
      while (++index < value.length && depth) {
        const char = value[index];
        if (char === '\\') { index++; continue; }
        if (quote) { if (char === quote) quote = undefined; continue; }
        if (char === '"' || char === "'") quote = char;
        else if (char === '(') depth++;
        else if (char === ')') depth--;
      }
      if (/^(?:url|env)$/i.test(word[0])) continue;
      if (word[0] === 'var') {
        const fallback = value.slice(start, index).indexOf(',');
        if (fallback >= 0) parts.push(...colorParts(value.slice(start + fallback + 1, index - 1)));
        continue;
      }
      const expression = value.slice(start, index);
      if (parseColor(expression) || /^(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color|color-mix|light-dark)\(/i.test(expression)) parts.push(expression);
      else parts.push(...colorParts(expression.slice(word[0].length + 1, -1)));
    } else if (parseColor(word[0]) || /^(?:Canvas|CanvasText)$/i.test(word[0])) parts.push(word[0]);
  }
  return parts;
}

function structuralColor(value, property, context) {
  if (RESET.has(value)) return true;
  if (/^(?:Canvas|CanvasText)$/i.test(value) && context.atRules?.some(rule => /forced-colors:\s*active/.test(rule))) return true;
  if (value.toLowerCase() === 'currentcolor') return /^(?:color|fill|stroke|border|outline)/.test(property);
  return value.toLowerCase() === 'transparent' && /^(?:background|border|outline)/.test(property);
}

function declarationRules(site, file, utilities) {
  const diagnostics = [];
  const { property, value } = site;
  if (property.startsWith('--')) return diagnostics;
  let compatible = compatibleTokens(property, utilities);
  if (/^(?:min-|max-)?(?:width|height)$/.test(property) && /(?:calc|min|max|clamp)\(/.test(value)) compatible = [...compatible, ...utilities.names].filter(name => /^(?:size-|spacing-|border-width$)/.test(name));
  if (property === 'border-radius' && /(?:calc|min|max|clamp)\(/.test(value)) compatible = [...compatible, ...utilities.names].filter(name => /^(?:radius-|spacing-|border-width$)/.test(name));
  if (/^background/.test(property) && /::-webkit-scrollbar-thumb(?:\b|:)/.test(site.context.selector ?? '')) compatible = [...compatible, ...utilities.names].filter(name => /^(?:color-background-|color-border)/.test(name));
  if (property === 'stroke') compatible = [...compatible, 'color-background-raised', 'color-background-track'];
  const variables = variableNames(value);
  for (const name of variables) {
    if (!PUBLIC_PREFIX.test(name)) continue;
    const choices = compatible ?? [...utilities.names];
    if (!utilities.names.has(name)) {
      const typo = uniqueTypo(name, choices);
      const replacement = typo && value.trim() === `var(--${name})` ? value.replace(name, typo) : null;
      diagnostics.push(report(site, file, 'WW_TOKEN_UNKNOWN', `Unknown public token --${name}.`, rankSuggestions(name, choices).map(n => `var(--${n})`), replacement));
    } else if (compatible && !compatible.includes(name)) {
      const equivalent = /^(?:fill|stroke)$/.test(property) && name.startsWith('color-text-') ? name.replace('color-text-', 'color-icon-') : null;
      const replacement = equivalent && compatible.includes(equivalent) && value.trim() === `var(--${name})` ? `var(--${equivalent})` : null;
      diagnostics.push(report(site, file, 'WW_TOKEN_PROPERTY', `Token --${name} does not supply ${property}.`, rankSuggestions(name, compatible).map(n => `var(--${n})`), replacement));
    }
  }
  if (COLOR_PROPERTY.test(property)) {
    const literals = colorParts(value).filter(color => !structuralColor(color, property, site.context));
    if (literals.some(color => { const parsed = parseColor(color); return parsed && parsed.alpha < 1; })) diagnostics.push(report(site, file, 'WW_OPACITY', 'Color alpha is disallowed. Use a semantic color token.'));
    if (literals.length) {
      const suggestions = colorSuggestions(literals[0], compatible ?? [], utilities.theme.modes.dark).map(n => `var(--${n})`);
      diagnostics.push(report(site, file, 'WW_COLOR_LITERAL', `Use a semantic color token for ${property}.`, suggestions));
    }
  }
  if (SPACING_PROPERTY.test(property) && !variables.length && !RESET.has(value.trim()) && !/^(?:0(?:px|rem|em|%)?\s*)+$/.test(value.trim()) && value !== 'auto') {
    const choices = compatible ?? [];
    const exact = choices.filter(name => utilities.theme.modes.dark[name] === value.trim());
    diagnostics.push(report(site, file, 'WW_SPACING', `Use spacing tokens for ${property}.`, rankSuggestions(value, choices).map(n => `var(--${n})`), exact.length === 1 ? `var(--${exact[0]})` : null));
  }
  if (HEIGHT_PROPERTY.test(property) && VIEWPORT_HEIGHT.test(value)) {
    const replacement = /^\s*100vh\s*$/.test(value) ? '100dvh' : null;
    diagnostics.push(report(site, file, 'WW_VIEWPORT_HEIGHT', 'Use dynamic viewport units (dvh): vh ignores mobile browser bars and cuts off the bottom of the page.', ['100dvh'], replacement));
  }
  if (property === 'opacity' && !RESET.has(value) && !/^(?:0(?:\.0+)?|1(?:\.0+)?|0%|100%)$/.test(value) && !variables.some(name => utilities.names.has(name) && name.startsWith('opacity-'))) {
    diagnostics.push(report(site, file, 'WW_OPACITY', 'Use a role opacity token; text uses semantic text colors.', (compatible ?? []).map(n => `var(--${n})`)));
  }
  if ((property === 'transition' || property === 'transition-property') && OUTLINE_TRANSITION.test(value)) diagnostics.push(transitionReport(site, file));
  if (property === 'z-index' && !RESET.has(value.trim()) && value.trim() !== 'auto' && !onlyZTokens(value, utilities)) {
    const names = variableNames(value);
    if (!names.some(name => name.startsWith('z-index-') && !utilities.names.has(name))) diagnostics.push(zReport(site, file));
  }
  return diagnostics;
}

function onlyZTokens(value, utilities) {
  const names = variableNames(value);
  if (!names.length || names.some(name => !utilities.names.has(name) || !name.startsWith('z-index-'))) return false;
  return value.replace(/var\(\s*--[\w-]+\s*\)/g, '').replace(/[\s,]/g, '') === '';
}

function transitionReport(site, file) {
  return report(site, file, 'WW_TRANSITION', 'transition-colors and transition-all include outline-color, so the focus ring fades in. Use transition-control, or list only the properties that should move.', site.kind === 'class' ? ['transition-control'] : []);
}

function zReport(site, file) {
  const suggestions = site.kind === 'class'
    ? Z_STEPS.map(step => replacementClass(site.value, `z-${step}`))
    : Z_STEPS.map(step => `var(--z-index-${step})`);
  return report(site, file, 'WW_Z_INDEX', 'Stack with a z-index token: z-sticky, z-overlay, z-popover, z-toast or z-tooltip.', suggestions);
}

function zTokenClass(base, utilities) {
  return Boolean(utilities.metadata.get(base)?.tokens.some(name => name.startsWith('z-index-')));
}

function tabsIndicator(base, variants) {
  return base === '-z-1' && variants.includes('after');
}

function declaredProperty(arbitrary) {
  if (!arbitrary) return null;
  if (arbitrary.property) return arbitrary.property;
  if (arbitrary.root === 'transition' || arbitrary.root === 'transition-property') return 'transition-property';
  if (arbitrary.root === 'z') return 'z-index';
  return arbitraryProperty(arbitrary.root, arbitrary.value, arbitrary.type) ?? null;
}

function arbitraryValue(base, utilities) {
  const candidate = utilities.parse(base)[0];
  if (candidate?.kind === 'arbitrary') return { property: candidate.property, value: candidate.value };
  if (candidate?.value?.kind !== 'arbitrary') return null;
  return { root: candidate.root, value: candidate.value.value, type: candidate.value.dataType };
}

function arbitraryProperty(root, value, type) {
  const color = COLOR_UTILITY.exec(`${root}-x`);
  if (color && !(root === 'text' && (type === 'length' || (!colorParts(value).length && !/--color-/.test(value))))) {
    if (root === 'bg' || /^(from|via|to)$/.test(root)) return 'background-color';
    if (/^border|^divide/.test(root)) return 'border-color';
    if (/ring|outline/.test(root)) return 'outline-color';
    if (/^(fill|stroke)$/.test(root)) return root;
    return 'color';
  }
  if (/^p[xysetrbl]?$/.test(root)) return 'padding';
  if (/^m[xysetrbl]?$/.test(root)) return 'margin';
  if (/^gap/.test(root)) return 'gap';
  return { text: 'font-size', opacity: 'opacity', rounded: 'border-radius', h: 'height', w: 'width', size: 'width' }[root];
}

function safeAreaPadding(base, utilities) {
  const candidate = arbitraryValue(base, utilities);
  const padding = /^p([trbl])$/.exec(candidate?.root ?? '');
  const match = padding && SAFE_AREA_PADDING.exec(candidate.value);
  return Boolean(match) && utilities.names.has(match[1]) && match[2].startsWith(padding[1]);
}

const isResponsive = variants => variants.some(variant => RESPONSIVE_VARIANT.test(variant));

function keepsElementStep(site, size, sites) {
  if (size[1] !== 'w') return false;
  const steps = sites.filter(other => other !== site && other.kind === 'class' && compatibleContext(other, site))
    .map(other => splitCandidate(other.value)).filter(({ variants }) => !isResponsive(variants))
    .map(({ base }) => ELEMENT_SIZE.exec(base)?.[2]).filter(Boolean);
  return steps.length > 0 && steps.every(step => step === size[2]);
}

function classRules(site, file, utilities, sites) {
  const diagnostics = [];
  const parsed = splitCandidate(site.value);
  const { base, variants } = parsed;
  const choices = classChoices(base.replace(/^-/, ''), utilities).filter(name => !/^(?:text-(?:text-|icon-|background-|white|black))/.test(base) || utilities.metadata.get(name).tokens.some(token => token.startsWith('color-')));
  const suggest = () => rankSuggestions(base, choices).map(name => replacementClass(site.value, name));
  if (variants.includes('dark')) diagnostics.push(report(site, file, 'WW_DARK_VARIANT', 'Tokens switch with data-theme. Inspect this dark variant manually.'));
  const spacing = SPACING_CLASS.exec(base);
  const zeroSpacing = spacing && /^(?:0(?:\.0+)?|\[0(?:px|rem|em|%)?\])$/.test(spacing[3]);
  if (spacing && !zeroSpacing && !safeAreaPadding(base, utilities) && /^(?:\d+(?:\.\d+)?$|px$|\[|\()/.test(spacing[3])) {
    const pixels = /^\[([\d.]+px)\]$/.exec(spacing[3])?.[1];
    const exact = choices.filter(name => utilities.metadata.get(name).tokens.some(token => utilities.theme.modes.dark[token] === pixels));
    const replacement = exact.length === 1 ? replacementClass(site.value, `${spacing[1]}${exact[0]}`) : null;
    diagnostics.push(report(site, file, 'WW_SPACING', 'Use spacing tokens for padding, margin, gap and space.', suggest(), replacement));
  }
  const size = ELEMENT_SIZE.exec(base);
  const responsive = isResponsive(variants);
  const control = /^(?:button|input|select|textarea)$/.test(site.context.element ?? '');
  if (/^(?:h|w|size)-(?:xs|sm|md|lg|xl)$/.test(base) || (control && responsive && /^h-(?:\d|\[|\()/.test(base))) diagnostics.push(report(site, file, 'WW_SIZE', 'Control heights use element tokens without breakpoint overrides.'));
  if (size && (!utilities.available(base) || (responsive && !keepsElementStep(site, size, sites)))) diagnostics.push(report(site, file, 'WW_SIZE', 'Control sizes are sm, md, lg or xl and do not change at layout breakpoints.', suggest()));
  const meta = utilities.metadata.get(base.split('/')[0]);
  const fontSize = meta?.tokens.some(name => /^font-size-|(?:heading-\d+|body)-size$/.test(name)) ||
    (base.startsWith('text-') && utilities.declarations(base).some(declaration => declaration.property === 'font-size'));
  const textElement = site.context.textContent;
  if (textElement && /^opacity-(?:disabled|subtle)$/.test(base)) diagnostics.push(report(site, file, 'WW_OPACITY', 'Use semantic text colors instead of dimming text.'));
  if ((base.startsWith('opacity-') && !/^(?:opacity-0|opacity-100)$/.test(base) && !meta) || (COLOR_UTILITY.test(base) && base.includes('/') && !fontSize)) {
    diagnostics.push(report(site, file, 'WW_OPACITY', 'Use role opacity tokens, without color alpha modifiers.', suggest()));
  }
  const screenHeight = /^(-?)((?:min-|max-)?h)-screen$/.exec(base);
  if (screenHeight) {
    diagnostics.push(report(site, file, 'WW_VIEWPORT_HEIGHT', 'Use dynamic viewport units: h-screen is 100vh, which ignores mobile browser bars.', [replacementClass(site.value, `${screenHeight[2]}-dvh`)], replacementClass(site.value, `${screenHeight[2]}-dvh`)));
  }
  if (base === 'transition-all' || base === 'transition-colors') diagnostics.push(transitionReport(site, file));
  const arbitrary = arbitraryValue(base, utilities);
  const property = declaredProperty(arbitrary);
  if (Z_CLASS.test(base) && !tabsIndicator(base, variants) && property !== 'z-index' && !zTokenClass(base, utilities)) diagnostics.push(zReport(site, file));
  if (arbitrary && /^(?:min|max)-h$/.test(arbitrary.root ?? '') && VIEWPORT_HEIGHT.test(arbitrary.value)) {
    diagnostics.push(report(site, file, 'WW_VIEWPORT_HEIGHT', 'Use dynamic viewport units (dvh): vh ignores mobile browser bars and cuts off the bottom of the page.', [replacementClass(site.value, `${arbitrary.root}-dvh`)]));
  }
  if (arbitrary && !spacing && property) diagnostics.push(...declarationRules({ ...site, property, value: arbitrary.value, editOffsets: null }, file, utilities));
  const color = COLOR_UTILITY.exec(base);
  if (color && /^(?:white|black|[a-z]+-\d{2,3})(?:\/.*)?$/.test(color[2]) && !utilities.available(base)) {
    diagnostics.push(report(site, file, 'WW_CLASS_REMOVED', 'This palette utility has no generated system output.', suggest()));
  } else if (!arbitrary && !size && !zeroSpacing && !base.startsWith('opacity-') && !utilities.available(base)) {
    const token = color ? `color-${color[2].split('/')[0]}` : null;
    if (token && utilities.names.has(token)) diagnostics.push(report(site, file, 'WW_TOKEN_PROPERTY', `Token ${token} is incompatible with this utility.`, suggest()));
    else if (spacing || (color && /^(?:background-|text-|icon-|border-|focus-ring|overlay-)/.test(color[2]))) {
      const typo = uniqueTypo(base, choices);
      diagnostics.push(report(site, file, 'WW_TOKEN_UNKNOWN', 'This token-shaped utility is absent from the selected theme.', suggest(), typo ? replacementClass(site.value, typo) : null));
    } else if (/^(?:rounded|font|shadow|inset-shadow|drop-shadow|text-shadow|blur|backdrop-blur|ease|duration)-/.test(base) || /^text-(?:\d*xl|xs|sm|base|lg)$/.test(base)) {
      diagnostics.push(report(site, file, 'WW_CLASS_REMOVED', 'This utility has no generated system output.', suggest()));
    }
  }
  return diagnostics;
}

function sameContext(a, b) {
  return a.context.siteId === b.context.siteId && JSON.stringify(a.context.branches ?? []) === JSON.stringify(b.context.branches ?? []) &&
    JSON.stringify(a.context.variantPath ?? []) === JSON.stringify(b.context.variantPath ?? []) && a.context.compound === b.context.compound;
}

function compatibleContext(a, b) {
  if (a.context.siteId !== b.context.siteId || a.context.compound !== b.context.compound) return false;
  const left = a.context.branches ?? [];
  const right = b.context.branches ?? [];
  if (left.some(branch => right.some(other => other.start === branch.start && other.side !== branch.side))) return false;
  const av = a.context.variantPath ?? [];
  const bv = b.context.variantPath ?? [];
  return !av.length || !bv.length || JSON.stringify(av) === JSON.stringify(bv);
}

const isTargetVariant = variant => variant.includes('&') || /^(?:before|after|placeholder|marker|first-letter|first-line|selection|file|backdrop)$/.test(variant);
function candidateScope(variants) {
  return { target: variants.filter(isTargetVariant).join(':'), state: variants.filter(v => !isTargetVariant(v)).join(':') };
}

function hasUnresolved(site, unresolved) {
  const { siteId, siteEnd } = site.context;
  return unresolved.some(d => d.offsets.start >= siteId && d.offsets.start <= (siteEnd ?? siteId));
}

function pairInfo(site) {
  if (site.kind === 'declaration') {
    const match = /^var\(--(color-[\w-]+)\)$/.exec(site.value.trim());
    return match ? { token: match[1], target: '', state: '', kind: site.property === 'background-color' ? 'fill' : site.property === 'color' ? 'foreground' : null } : null;
  }
  const { base, variants } = splitCandidate(site.value);
  const match = /^(bg|text)-(.*)$/.exec(base);
  if (!match) return null;
  const { target, state } = candidateScope(variants);
  return { token: `color-${match[2]}`, target, state, kind: match[1] === 'bg' ? 'fill' : 'foreground' };
}

function matchingScope(entry, other) {
  return sameContext(entry.site, other.site) && entry.info.target === other.info.target && entry.info.state === other.info.state;
}

function scopeDepth(entry) {
  return (entry.site.context.branches?.length ?? 0) + (entry.site.context.variantPath?.length ? 1 : 0) + (entry.info.state ? 1 : 0);
}

function pairCandidates(foreground, entries) {
  return entries.filter(fill => {
    if (fill.info.kind !== 'fill' || !compatibleContext(fill.site, foreground.site) || fill.info.target !== foreground.info.target) return false;
    if (fill.info.state && foreground.info.state && fill.info.state !== foreground.info.state) return false;
    if (!matchingScope(fill, foreground)) {
      const foregroundOverride = (fill.info.state && !foreground.info.state || scopeDepth(fill) > scopeDepth(foreground)) && entries.some(other => other !== foreground && other.info.kind === 'foreground' && matchingScope(other, fill));
      const fillOverride = (foreground.info.state && !fill.info.state || scopeDepth(foreground) > scopeDepth(fill)) && entries.some(other => other !== fill && other.info.kind === 'fill' && matchingScope(other, foreground));
      if (foregroundOverride || fillOverride) return false;
    }
    return entries.filter(other => other.info.kind === 'fill' && matchingScope(other, fill)).length === 1;
  });
}

function safePair(foreground, fill, entries) {
  return matchingScope(foreground, fill) && !entries.some(other => other.info.kind === 'fill' &&
    compatibleContext(other.site, foreground.site) && other.info.target === foreground.info.target && other.info.token !== fill.info.token);
}

function literalRepairs(sites, diagnostics, utilities, unresolved) {
  for (const diagnostic of diagnostics.filter(d => d.code === 'WW_COLOR_LITERAL')) {
    const site = sites.find(candidate => candidate.offsets.start === diagnostic.offsets.start);
    if (site?.kind !== 'declaration' || site.property !== 'color' || !site.editOffsets) continue;
    if (unresolved.some(d => d.offsets.start >= site.context.siteId && d.offsets.start <= (site.context.siteEnd ?? site.context.siteId))) continue;
    const literal = parseColor(site.value.trim());
    if (!literal) continue;
    const fills = sites.filter(candidate => sameContext(candidate, site) && pairInfo(candidate)?.kind === 'fill' && !pairInfo(candidate).state && !pairInfo(candidate).target);
    if (fills.length !== 1) continue;
    if (sites.some(candidate => compatibleContext(candidate, site) && pairInfo(candidate)?.kind === 'fill' && pairInfo(candidate).token !== pairInfo(fills[0]).token)) continue;
    const solid = pairInfo(fills[0]).token.slice('color-'.length);
    const role = site.context.element === 'svg' ? 'icon' : 'text';
    const token = `color-${role}-on-${solid}`;
    if (!utilities.names.has(token)) continue;
    const exact = ['dark', 'light'].every(mode => {
      const generated = parseColor(utilities.theme.modes[mode][token]);
      return generated && literal.alpha === generated.alpha && literal.deltaEOK(generated) < 1e-8;
    });
    if (exact) { diagnostic.fix = { ...site.editOffsets, replacement: `var(--${token})` }; diagnostic.suggestions = [`var(--${token})`]; }
  }
}

function pairDiagnostic(foreground, fill, entries, file, utilities) {
  const solid = fill.info.token.slice('color-'.length);
  if (!/^(?:color-text-|color-icon-)/.test(foreground.info.token)) return null;
  const onSolid = /color-(?:text|icon)-on-(.+)/.exec(foreground.info.token);
  if (!utilities.names.has(`color-text-on-${solid}`)) return onSolid && onSolid[1] !== 'muted'
    ? report(foreground.site, file, 'WW_SOLID_PAIR', 'This on-solid token does not match the known fill.') : null;
  const role = foreground.info.token.startsWith('color-icon-') ? 'icon' : 'text';
  const expected = `color-${role}-on-${solid}`;
  if (foreground.info.token === expected) return null;
  const replacement = utilities.names.has(expected) ? foreground.site.kind === 'class'
    ? replacementClass(foreground.site.value, `text-${expected.slice('color-'.length)}`) : `var(--${expected})` : null;
  return report(foreground.site, file, 'WW_SOLID_PAIR', `Use the corresponding ${role} token on ${solid} in this static branch or state.`,
    replacement ? [replacement] : [], safePair(foreground, fill, entries) ? replacement : null);
}

function pairingRules(sites, file, utilities, unresolved) {
  const entries = sites.map(site => ({ site, info: pairInfo(site) })).filter(entry => entry.info && utilities.names.has(entry.info.token));
  return entries.filter(entry => entry.info.kind === 'foreground').flatMap(foreground => {
    const { siteId, siteEnd } = foreground.site.context;
    if (unresolved.some(d => d.offsets.start >= siteId && d.offsets.start <= (siteEnd ?? siteId))) return [];
    return pairCandidates(foreground, entries).map(fill => pairDiagnostic(foreground, fill, entries, file, utilities)).filter(Boolean);
  });
}

const FIELD_ELEMENT = /^(?:Input|Textarea|Select|input|textarea|select)$/;
const FLOATING_ELEMENT = /^(?:DialogContent|SheetContent|PopoverContent|DropdownMenuContent|ContextMenuContent|HoverCardContent)$/;
const GLASS_FORBIDDEN_ELEMENT = /^(?:li|main|body)$/;
const ALL_SIDES_BORDER = /^border(?:-(?:[1-9]\d*|\[[^\]]+\]))?$/;
const BORDER_COLOR = /^border-border(?:-(?:strong|control))?$|^border-focus-ring$/;
const BORDER_CLEAR = /^border-(?:0|none|transparent)$/;
const DIRECTIONAL_BORDER = /^border-[tblrsexy](?:-|$)/;
const ELEVATION_SHADOW = /^shadow-(?:low|med|high)$/;
const MATERIAL_CLASS = /^material-(?:thin|thick|refract|clear|chrome)$/;

function classifySite(site, utilities) {
  if (site.kind === 'declaration') {
    const val = site.value.trim();
    const { property } = site;
    return {
      site, target: '', state: '', variants: [], base: '',
      allSidesBorder: (property === 'border' && !RESET.has(val) && !/\b(?:none|transparent|0(?:px|rem|em)?)\b/i.test(val)) ||
        (property === 'border-width' && !RESET.has(val) && !/^(?:0(?:px|rem|em)?\s*)+$/.test(val)),
      borderClear: (property === 'border-color' && val.toLowerCase() === 'transparent') ||
        (property === 'border' && /\b(?:none|transparent|0(?:px|rem|em)?)\b/i.test(val)),
      borderColor: false, directionalBorder: false,
      elevationShadow: property === 'box-shadow' && /var\(\s*--shadow-(?:low|med|high)\s*\)/.test(val),
      shadowNone: property === 'box-shadow' && val.toLowerCase() === 'none',
      shadowInset: property === 'box-shadow' && /var\(\s*--shadow-inset\s*\)/.test(val),
      surfaceFill: (property === 'background' || property === 'background-color') && /var\(\s*--color-background-surface\s*\)/.test(val),
      raisedFill: (property === 'background' || property === 'background-color') && /var\(\s*--color-background-raised\s*\)/.test(val),
      surfacePanel: false, material: false, fillClass: false,
      backdropBlur: (property === 'backdrop-filter' || property === '-webkit-backdrop-filter') && /\bblur\(/i.test(val),
    };
  }
  const { base, variants } = splitCandidate(site.value);
  const { target, state } = candidateScope(variants);
  const meta = utilities.metadata.get(base);
  return {
    site, target, state, variants, base,
    allSidesBorder: ALL_SIDES_BORDER.test(base),
    borderClear: BORDER_CLEAR.test(base),
    borderColor: BORDER_COLOR.test(base),
    directionalBorder: DIRECTIONAL_BORDER.test(base),
    elevationShadow: ELEVATION_SHADOW.test(base),
    shadowNone: base === 'shadow-none',
    shadowInset: base === 'shadow-inset',
    surfaceFill: base === 'bg-background-surface',
    raisedFill: base === 'bg-background-raised',
    surfacePanel: base === 'surface-panel',
    material: MATERIAL_CLASS.test(base),
    fillClass: base.startsWith('bg-') && base !== 'bg-transparent' && base !== 'bg-none' && Boolean(meta?.tokens.some(token => token.startsWith('color-'))),
    backdropBlur: /^backdrop-blur(?:-(?!none$).+)?$/.test(base) && utilities.available(base),
  };
}

function coexists(a, b) {
  return compatibleContext(a.site, b.site) && a.target === b.target && a.state === b.state;
}

function v2Rules(sites, file, utilities, unresolved) {
  const diagnostics = [];
  const entries = sites.map(site => classifySite(site, utilities));
  const bySite = new Map();
  for (const entry of entries) {
    const id = entry.site.context.siteId;
    if (!bySite.has(id)) bySite.set(id, []);
    bySite.get(id).push(entry);
  }
  for (const group of bySite.values()) {
    const has = (entry, predicate) => group.some(other => other !== entry && coexists(entry, other) && predicate(other));
    for (const entry of group) {
      const { site, base, variants } = entry;
      const element = site.context.element ?? '';
      const resolvedScope = !hasUnresolved(site, unresolved);
      const isCard = element === 'Card';

      if (site.kind === 'class' && base === 'bevel-raised') {
        diagnostics.push(report(site, file, 'WW_SURFACE', 'bevel-raised is paused in v2. Use surface-seat for a lifted seat or bg-background-raised with shadow-low.', ['surface-seat', 'bg-background-raised'], null, 'warning'));
      }
      if (site.kind === 'class' && isCard && (base === 'ring-accent' || base === 'glow-accent')) {
        diagnostics.push(report(site, file, 'WW_SURFACE', 'Do not put ring-accent or glow-accent on a Card. Use surface-picked for a picked card, or position, a Badge or the primary Button for a featured one.', ['surface-picked'], null, 'warning'));
      }
      if (site.kind === 'class' && base === 'ring-accent' && !isCard && (FIELD_ELEMENT.test(element) || variants.some(v => /^focus(?:-visible|-within)?$/.test(v)))) {
        diagnostics.push(report(site, file, 'WW_SURFACE', 'Do not use ring-accent for focus. Use focus-visible:focus-ring, or border-focus-ring with ring-4 ring-border and glow-accent on a field.', ['focus-visible:focus-ring', 'ring-border', 'glow-accent'], null, 'warning'));
      }
      if (entry.shadowInset && (isCard || FIELD_ELEMENT.test(element) || FLOATING_ELEMENT.test(element) ||
        (resolvedScope && has(entry, other => other.surfacePanel || other.raisedFill || other.elevationShadow)))) {
        diagnostics.push(report(site, file, 'WW_SURFACE', 'shadow-inset is only for recessed rails (bg-background-track shadow-inset), not cards, fields or floating layers.', site.kind === 'class' ? ['surface-panel', 'bg-background-well'] : [], null, 'warning'));
      }
      if (site.kind === 'class' && entry.material && GLASS_FORBIDDEN_ELEMENT.test(element)) {
        diagnostics.push(report(site, file, 'WW_GLASS', 'Glass belongs only on floating layers, bars and tactile chrome controls, never on page backgrounds or list rows.', ['surface-panel', 'surface-seat'], null, 'warning'));
      }
      if (entry.backdropBlur && (!resolvedScope || !has(entry, other => other.material))) {
        diagnostics.push(report(site, file, 'WW_GLASS', site.kind === 'class'
          ? 'Use a material-* glass utility (material-thin, material-thick, material-chrome) instead of backdrop-blur-*; it includes the fill, rim and solid fallbacks.'
          : 'Use a material-* glass utility instead of a raw backdrop-filter blur so solid fallbacks for reduced transparency and high contrast stay intact.',
        site.kind === 'class' ? ['material-thin', 'material-thick', 'material-chrome'] : [], null, 'warning'));
      }
      if (!resolvedScope) continue;

      if (site.kind === 'class' && entry.fillClass && has(entry, other => other.material)) {
        diagnostics.push(report(site, file, 'WW_GLASS', 'material-* already supplies the translucent glass fill and solid fallbacks; remove the extra bg-* fill.', [], null, 'warning'));
      }

      const clearedBorder = has(entry, other => other.borderClear);
      const hasElevation = has(entry, other => other.elevationShadow) && !has(entry, other => other.shadowNone);
      if (entry.allSidesBorder && !clearedBorder && hasElevation && !isCard) {
        diagnostics.push(report(site, file, 'WW_SHADOW_BORDER', 'A layer with a shadow takes ring-1 ring-border instead of a border so the edge stays sharp outside layout.', site.kind === 'class' ? ['ring-1', 'ring-border'] : [], null, 'warning'));
      }
      if (entry.surfaceFill && !isCard && !hasElevation && !has(entry, other => other.surfacePanel || other.material || other.base === 'hatch') &&
        has(entry, other => other.allSidesBorder) && !clearedBorder) {
        diagnostics.push(report(site, file, 'WW_SURFACE', 'Use surface-panel for matte containers instead of pairing bg-background-surface with a visible border.', site.kind === 'class' ? ['surface-panel'] : [], null, 'warning'));
      }
      if (site.kind === 'class' && !isCard && has(entry, other => other.surfacePanel) &&
        ((entry.allSidesBorder && !clearedBorder && !hasElevation) || entry.elevationShadow)) {
        diagnostics.push(report(site, file, 'WW_SURFACE', 'surface-panel already supplies its fill, transparent border and shadow-panel; remove the extra border or shadow.', [], null, 'warning'));
      }
      if (site.kind === 'class' && isCard) {
        const cardBorder = (entry.allSidesBorder && !clearedBorder) ||
          (entry.borderColor && !clearedBorder && !has(entry, other => other.allSidesBorder || other.directionalBorder));
        const cardRing = /^(?:ring-1|ring-2|ring-border)$/.test(base) && !has(entry, other => other.base === 'ring-accent') &&
          !(base === 'ring-border' && has(entry, other => other.base === 'ring-1' || other.base === 'ring-2'));
        if (cardBorder || cardRing || entry.elevationShadow) {
          diagnostics.push(report(site, file, 'WW_SURFACE', 'A page Card is already a borderless surface-panel; remove the extra border, ring or shadow.', ['surface-panel'], null, 'warning'));
        }
      }
    }
  }
  return diagnostics;
}

const RAW_DURATION = /^duration-(?:(\d+)|\[(.+)\]|\((.+)\))$/;
const RAW_TIME = /(?:^|[\s,(])(\d*\.?\d+)(ms|s)\b/g;
const TIME_PROPERTY = /^(?:transition|animation)(?:-duration)?$/;
const PAIRED_EASE = /^ease-(tactile|seat|spring)$/;
const MOVES = /\b(?:transform|translate|scale|rotate)\b/;
const ARRIVAL_MOVE = /^-?(?:translate-|scale-|rotate-|(?:h|w|size)-0$)/;
const HOVER = /^(?:group-|peer-)?hover(?:\/.+)?$/;
const STEP_DURATIONS = ['fast', 'medium', 'slow'];

function milliseconds(value) {
  const match = /^(\d*\.?\d+)(ms|s)$/.exec(value.trim());
  return match ? Number(match[1]) * (match[2] === 's' ? 1000 : 1) : null;
}

function nearestDuration(ms, utilities) {
  const steps = STEP_DURATIONS.map(step => `duration-${step}`).filter(name => utilities.names.has(name));
  return steps.sort((a, b) => Math.abs(milliseconds(utilities.theme.modes.dark[a]) - ms) - Math.abs(milliseconds(utilities.theme.modes.dark[b]) - ms));
}

function rawTimes(value) {
  const literal = value.replace(/var\([^()]*\)/g, '');
  return [...literal.matchAll(RAW_TIME)].map(match => Number(match[1]) * (match[2] === 's' ? 1000 : 1)).filter(ms => ms > 0);
}

function motionReport(site, file, message, suggestions = []) {
  return report(site, file, 'WW_MOTION', message, suggestions, null, 'warning');
}

function classMotion(entry, group, file, utilities, resolvedScope) {
  const { site, base, variants } = entry;
  const others = group.filter(other => other !== entry && other.site.kind === 'class' && compatibleContext(other.site, site));
  const safe = variants.includes('motion-safe') || others.some(other => other.variants.includes('motion-reduce') && /^(?:animate|transition)-none$/.test(other.base));
  const guarded = replacementClass(`motion-safe:${site.value}`, base);
  const raw = RAW_DURATION.exec(base);
  if (raw && !/^(?:0|var\(--duration-[\w-]+\)|--duration-[\w-]+)$/.test(raw[1] ?? raw[2] ?? raw[3])) {
    const ms = raw[1] ? Number(raw[1]) : milliseconds(raw[2] ?? '');
    return motionReport(site, file, 'Use a duration token: fast for hover and press, medium for menus and rows, slow for dialogs.',
      ms === null ? [] : nearestDuration(ms, utilities).map(name => replacementClass(site.value, name)));
  }
  if (/^animate-(?:bounce|ping)$/.test(base)) {
    return motionReport(site, file, 'A bouncing or pinging loop pulls the eye with no end. Use a Spinner, a Skeleton or motion-safe:animate-pulse.', ['motion-safe:animate-pulse']);
  }
  if (HOVER.test(variants.at(-1) ?? '') && /^-?scale-/.test(base)) {
    return motionReport(site, file, 'Hover changes the surface, not the size. Use hover:overlay-hover; scale is for a press (motion-safe:active:scale-pressed).', ['hover:overlay-hover']);
  }
  if (!resolvedScope) return null;
  if (base.startsWith('duration-') && !variants.includes('motion-safe')) {
    const scope = list => list.filter(variant => variant !== 'motion-safe').join(':');
    const transitions = others.filter(other => /^transition(?:-|$)/.test(other.base) && scope(other.variants) === scope(variants));
    if (transitions.length && transitions.every(other => other.variants.includes('motion-safe'))) {
      return motionReport(site, file, 'Under reduced motion this duration still applies, and a transition with no property list moves everything. Add transition-none before the motion-safe: transition.', [replacementClass(site.value, 'transition-none')]);
    }
  }
  if (!safe && (/^animate-(?:spin|pulse)$/.test(base) || (/^animate-\[/.test(base) && /infinite/.test(base)))) {
    return motionReport(site, file, 'A loop stops under reduced motion. Put it behind motion-safe:.', [guarded]);
  }
  if (!safe && variants.includes('starting') && ARRIVAL_MOVE.test(base)) {
    return motionReport(site, file, 'Movement goes behind motion-safe:, so reduced motion keeps only the fade.', [guarded]);
  }
  if (!safe && (/^transition-transform$/.test(base) || (/^transition-\[/.test(base) && MOVES.test(base) && !others.some(other => other.variants.includes('motion-safe'))))) {
    return motionReport(site, file, 'Movement goes behind motion-safe:. Keep colors and opacity in a transition of their own, so they still ease.', [guarded]);
  }
  const ease = PAIRED_EASE.exec(base);
  if (ease && !others.some(other => other.base === `duration-${ease[1]}`)) {
    return motionReport(site, file, `ease-${ease[1]} is made for duration-${ease[1]}. Use them together, or ease-standard, ease-enter or ease-exit with another duration.`, [replacementClass(site.value, `duration-${ease[1]}`)]);
  }
  return null;
}

function motionRules(sites, file, utilities, unresolved) {
  const groups = new Map();
  for (const site of sites) {
    const id = site.context.siteId;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push({ site, ...(site.kind === 'class' ? splitCandidate(site.value) : { base: '', variants: [] }) });
  }
  const diagnostics = [];
  for (const group of groups.values()) {
    for (const entry of group) {
      const { site } = entry;
      if (site.kind === 'class') {
        const found = classMotion(entry, group, file, utilities, !hasUnresolved(site, unresolved));
        if (found) diagnostics.push(found);
        continue;
      }
      if (!TIME_PROPERTY.test(site.property)) continue;
      // A long animation of its own, such as a marquee, has no token to use.
      const times = rawTimes(site.value).filter(ms => site.property.startsWith('transition') || ms < 1000);
      if (times.length) diagnostics.push(motionReport(site, file, `Use a duration token for ${site.property}.`, nearestDuration(times[0], utilities).map(name => `var(--${name})`)));
    }
  }
  return diagnostics;
}

export function evaluateRules({ sites, file, utilities, unresolved = [] }) {
  const resolved = sites.filter(site => !site.context.unresolved);
  const diagnostics = [...resolved.flatMap(site => site.kind === 'class' ? classRules(site, file, utilities, resolved) : declarationRules(site, file, utilities)),
    ...pairingRules(resolved, file, utilities, unresolved),
    ...v2Rules(resolved, file, utilities, unresolved),
    ...motionRules(resolved, file, utilities, unresolved)];
  literalRepairs(resolved, diagnostics, utilities, unresolved);
  return diagnostics;
}

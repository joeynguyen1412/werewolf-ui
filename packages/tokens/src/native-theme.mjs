import StyleDictionary from 'style-dictionary';
import { parse } from 'culori';
import { RADIUS_PRESET_NAMES, cornerSmoothing, radiusScale } from './radius.mjs';

const pascal = (s) => s.replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase());
const camel = (s) => pascal(s).replace(/^\w/, (c) => c.toLowerCase());
const f = (n) => Number(n.toFixed(4));
const num = (v) => parseFloat(v);
const HEADER = '// Do not edit. Generated from @werewolf-ui/tokens.';

const isWebOnly = (t) => t.path[0] === 'z-index' || t.path[0] === 'letter-spacing' || (t.path[0] === 'spacing' && t.path[1] === 'safe') || t.path.at(-1) === 'scrim-sheet' || t.path.at(-1) === 'spring';
const isFontSize = (t) => t.path[0] === 'font' || t.path[0] === 'line-height' || t.path.at(-1) === 'leading' || (t.path.at(-1) === 'size' && t.path[0] !== 'size');
const KINDS = new Set(['color', 'dimension', 'fontWeight', 'number', 'duration', 'fontFamily', 'shadow', 'cubicBezier']);

StyleDictionary.registerFormat({
  name: 'werewolf/native-capture',
  format: ({ dictionary }) => JSON.stringify(dictionary.allTokens
    .filter((t) => !isWebOnly(t) && KINDS.has(t.$type))
    .map((t) => ({ name: camel(t.path.filter((p) => p !== 'DEFAULT').join('-')), type: t.$type, fontSize: isFontSize(t), value: t.$value }))),
});

export async function captureNativeTokens(tokens) {
  const sd = new StyleDictionary({
    tokens,
    usesDtcg: true,
    log: { verbosity: 'silent', warnings: 'disabled' },
    platforms: {
      capture: {
        transforms: ['attribute/cti'],
        files: [{ destination: 'capture.json', format: 'werewolf/native-capture', filter: (t) => t.path[0] !== '_derived' }],
      },
    },
  });
  const [file] = await sd.formatPlatform('capture');
  return JSON.parse(file.output);
}

function shadowLayers(value) {
  return value.map((layer) => {
    const c = parse(layer.color);
    return {
      inset: layer.inset === true,
      r: f(c.r), g: f(c.g), b: f(c.b), a: f(c.alpha ?? 1),
      argb: layer.color.replace('#', '').toUpperCase(),
      x: num(layer.offsetX), y: num(layer.offsetY), blur: num(layer.blur), spread: num(layer.spread),
    };
  });
}

const argbOf = (hex) => {
  const h = hex.replace('#', '').toUpperCase();
  return h.length === 8 ? h.slice(6, 8) + h.slice(0, 6) : `FF${h.slice(0, 6)}`;
};

const swiftLayer = (l) => `WerewolfShadowLayer(color: Color(.sRGB, red: ${l.r}, green: ${l.g}, blue: ${l.b}, opacity: ${l.a}), x: ${l.x}, y: ${l.y}, blur: ${l.blur}, spread: ${l.spread}, inset: ${l.inset})`;
const kotlinLayer = (l) => `WerewolfShadowLayer(Color(0x${argbOf(l.argb)}), ${l.x}.dp, ${l.y}.dp, ${l.blur}.dp, ${l.spread}.dp, ${l.inset})`;

// The steps a runtime radius preset replaces: WerewolfRoot(radius:) on iOS and WerewolfTheme(radius =) on Android pick one
// of the web presets at run time, over the seed's radius-base. radius-none and radius-full do not depend on the preset.
const RADIUS_STEPS = { radiusInner: 'inner', radiusItem: 'item', radiusElement: 'element', radiusContainer: 'container', radiusPage: 'page', radiusShell: 'shell' };
const PRESET_OVERRIDES = new Set([...Object.keys(RADIUS_STEPS), 'cornerSmoothing']);

function radiusPresets() {
  return RADIUS_PRESET_NAMES.map((name) => {
    const scale = radiusScale(name);
    const steps = Object.fromEntries(Object.values(RADIUS_STEPS).map((step) => [step, num(scale[step])]));
    return { name, steps, smoothing: cornerSmoothing(name) };
  });
}

function swiftRadius() {
  const presets = radiusPresets();
  const member = (name) => (name === 'default' ? '`default`' : name);
  const property = (field, type, value) => [
    `    var ${field}: ${type} {`,
    '        switch self {',
    ...presets.map((preset) => `        case .${preset.name}: return ${value(preset)}`),
    '        }',
    '    }',
  ];
  return [
    '/// A radius preset chosen at run time, matching the web presets (the `radius-base` names): it replaces the five radius',
    '/// steps and the corner smoothing of the seed. Pass it to `WerewolfRoot(radius:)`.',
    'public enum WerewolfRadius: CaseIterable {',
    ...presets.map((preset) => `    case ${member(preset.name)}`),
    '}',
    '',
    'extension WerewolfRadius {',
    ...Object.values(RADIUS_STEPS).flatMap((step) => property(step, 'CGFloat', (preset) => preset.steps[step])),
    ...property('cornerSmoothing', 'Double', (preset) => preset.smoothing),
    '}',
    '',
    'extension WerewolfRadius: Sendable {}',
  ];
}

function kotlinRadius() {
  const presets = radiusPresets();
  const fields = [...Object.values(RADIUS_STEPS).map((step) => `internal val ${step}: Dp`), 'internal val cornerSmoothing: Float'];
  const args = (preset) => [...Object.values(RADIUS_STEPS).map((step) => `${preset.steps[step]}.dp`), `${preset.smoothing}f`].join(', ');
  return [
    '/** A radius preset chosen at run time, matching the web presets (the `radius-base` names): it replaces the five radius',
    ' *  steps and the corner smoothing of the seed. Pass it to `WerewolfTheme(radius = ...)`. */',
    '@Immutable',
    'enum class WerewolfRadius(',
    ...fields.map((field) => `    ${field},`),
    ') {',
    ...presets.map((preset, i) => `    ${pascal(preset.name)}(${args(preset)})${i === presets.length - 1 ? ';' : ','}`),
    '}',
  ];
}

function checkSameShape(dark, light) {
  const shape = (list) => list.map((t) => `${t.name}:${t.type}`).join('|');
  if (shape(dark) !== shape(light)) throw new Error('dark and light must expose the same native tokens.');
}

export function swiftTheme({ dark, light }) {
  checkSameShape(dark, light);
  const storageFields = ['    let isDark: Bool', '    let radius: WerewolfRadius?'];
  const forwardingVars = [];
  const inits = ['        self.isDark = isDark', '        self.radius = radius'];
  const swiftType = { color: 'Color', dimension: 'CGFloat', fontWeight: 'Double', number: 'Double', duration: 'TimeInterval', fontFamily: 'String' };
  const addField = (name, type, initLine) => {
    storageFields.push(`    let ${name}: ${type}`);
    forwardingVars.push(`    public var ${name}: ${type} { storage.${name} }`);
    inits.push(initLine);
  };
  dark.forEach((t, i) => {
    if (t.type === 'shadow') {
      const d = shadowLayers(t.value).map(swiftLayer).join(', ');
      const l = shadowLayers(light[i].value).map(swiftLayer).join(', ');
      addField(t.name, '[WerewolfShadowLayer]', `        ${t.name} = isDark ? [${d}] : [${l}]`);
    } else if (t.type === 'cubicBezier') {
      const [x1, y1, x2, y2] = t.value;
      addField(t.name, 'WerewolfEasing', `        ${t.name} = WerewolfEasing(x1: ${x1}, y1: ${y1}, x2: ${x2}, y2: ${y2})`);
    } else {
      const seeded = `isDark ? WerewolfDark.${t.name} : WerewolfLight.${t.name}`;
      const preset = t.name === 'cornerSmoothing' ? 'cornerSmoothing' : RADIUS_STEPS[t.name];
      addField(t.name, swiftType[t.type], `        ${t.name} = ${PRESET_OVERRIDES.has(t.name) ? `radius?.${preset} ?? (${seeded})` : seeded}`);
    }
  });
  addField('chartPalette', '[Color]', '        chartPalette = isDark ? WerewolfDark.chartPalette : WerewolfLight.chartPalette');
  return [
    HEADER,
    'import SwiftUI',
    '',
    'public struct WerewolfShadowLayer: Equatable, Sendable {',
    '    public let color: Color',
    '    public let x: CGFloat',
    '    public let y: CGFloat',
    '    public let blur: CGFloat',
    '    public let spread: CGFloat',
    '    public let inset: Bool',
    '}',
    '',
    'public struct WerewolfEasing: Equatable, Sendable {',
    '    public let x1: Double',
    '    public let y1: Double',
    '    public let x2: Double',
    '    public let y2: Double',
    '}',
    '',
    ...swiftRadius(),
    '',
    'private final class WerewolfTokensStorage: Sendable {',
    ...storageFields,
    '',
    '    init(isDark: Bool, radius: WerewolfRadius? = nil) {',
    ...inits,
    '    }',
    '}',
    '',
    'public struct WerewolfTokens: Equatable, Sendable {',
    '    private let storage: WerewolfTokensStorage',
    '',
    ...forwardingVars,
    '',
    '    public static let dark = WerewolfTokens(isDark: true)',
    '    public static let light = WerewolfTokens(isDark: false)',
    '',
    '    // Internal, not public: the runtime (WerewolfRoot) builds a preset theme; apps pick one through it.',
    '    init(isDark: Bool, radius: WerewolfRadius? = nil) {',
    '        self.storage = WerewolfTokensStorage(isDark: isDark, radius: radius)',
    '    }',
    '',
    '    public static func == (lhs: WerewolfTokens, rhs: WerewolfTokens) -> Bool {',
    '        lhs.storage === rhs.storage || (lhs.storage.isDark == rhs.storage.isDark && lhs.storage.radius == rhs.storage.radius)',
    '    }',
    '}',
    '',
  ].join('\n');
}

export function kotlinTheme({ dark, light }) {
  checkSameShape(dark, light);
  const fields = [];
  const kotlinType = { color: 'Color', fontWeight: 'Float', number: 'Float' };
  dark.forEach((t, i) => {
    if (t.type === 'shadow') {
      fields.push(`    val ${t.name}: List<WerewolfShadowLayer> =\n        if (isDark) listOf(${shadowLayers(t.value).map(kotlinLayer).join(', ')})\n        else listOf(${shadowLayers(light[i].value).map(kotlinLayer).join(', ')})`);
    } else if (t.type === 'cubicBezier') {
      const [x1, y1, x2, y2] = t.value;
      fields.push(`    val ${t.name}: WerewolfEasing = WerewolfEasing(${x1}f, ${y1}f, ${x2}f, ${y2}f)`);
    } else if (t.type === 'dimension') {
      const type = t.fontSize ? 'TextUnit' : 'Dp';
      const seeded = `if (isDark) WerewolfDark.${t.name} else WerewolfLight.${t.name}`;
      fields.push(`    val ${t.name}: ${type} = ${RADIUS_STEPS[t.name] ? `radius?.${RADIUS_STEPS[t.name]} ?: ${seeded}` : seeded}`);
    } else if (t.type === 'duration') {
      fields.push(`    val ${t.name}Ms: Int = if (isDark) WerewolfDark.${t.name}Ms else WerewolfLight.${t.name}Ms`);
    } else if (t.type === 'fontFamily') {
      fields.push(`    val ${t.name}: String = if (isDark) WerewolfDark.${t.name} else WerewolfLight.${t.name}`);
    } else {
      const seeded = `if (isDark) WerewolfDark.${t.name} else WerewolfLight.${t.name}`;
      fields.push(`    val ${t.name}: ${kotlinType[t.type]} = ${t.name === 'cornerSmoothing' ? `radius?.cornerSmoothing ?: ${seeded}` : seeded}`);
    }
  });
  fields.push('    val chartPalette: List<Color> = if (isDark) WerewolfDark.chartPalette else WerewolfLight.chartPalette');
  return [
    HEADER,
    'package dev.werewolfui.tokens',
    '',
    'import androidx.compose.runtime.Immutable',
    'import androidx.compose.ui.graphics.Color',
    'import androidx.compose.ui.unit.Dp',
    'import androidx.compose.ui.unit.TextUnit',
    'import androidx.compose.ui.unit.dp',
    '',
    '@Immutable',
    'data class WerewolfShadowLayer(',
    '    val color: Color,',
    '    val x: Dp,',
    '    val y: Dp,',
    '    val blur: Dp,',
    '    val spread: Dp,',
    '    val inset: Boolean,',
    ')',
    '',
    '@Immutable',
    'data class WerewolfEasing(val x1: Float, val y1: Float, val x2: Float, val y2: Float)',
    '',
    ...kotlinRadius(),
    '',
    '// Internal, not public: the runtime (WerewolfTheme) builds a preset theme; apps pick one through it.',
    '@Immutable',
    'class WerewolfTokens internal constructor(val isDark: Boolean, radius: WerewolfRadius? = null) {',
    '    private val radiusPreset: WerewolfRadius? = radius',
    ...fields,
    '',
    '    override fun equals(other: Any?): Boolean =',
    '        this === other || (other is WerewolfTokens && isDark == other.isDark && radiusPreset == other.radiusPreset)',
    '',
    '    override fun hashCode(): Int = 31 * isDark.hashCode() + (radiusPreset?.hashCode() ?: 0)',
    '',
    '    companion object {',
    '        val dark = WerewolfTokens(true)',
    '        val light = WerewolfTokens(false)',
    '    }',
    '}',
    '',
  ].join('\n');
}

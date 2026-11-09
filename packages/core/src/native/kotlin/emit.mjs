import { emit as emitExpr } from '../expr.mjs';
import { ariaRoles } from '../mapping/a11y.mjs';
import { kotlinEnumCase, kotlinProp, publicType, tokenReference } from '../mapping/naming.mjs';
import { roles } from '../mapping/roles.mjs';
import { states } from '../mapping/states.mjs';
import { branchMarker, indent, kotlinFile } from './format.mjs';

const ROLE_ORDER = ['corner', 'size', 'minSize', 'fill', 'strokeWidth', 'stroke', 'foreground', 'inset', 'gap', 'opacity', 'offset', 'overlay', 'scale', 'motion', 'type', 'focusRing'];
const STATE_PRIORITY = ['disabled', 'pressed', 'hover', 'focus-visible', 'checked', 'indeterminate', 'selected', 'dragging', 'invalid', 'loading', 'read-only', 'open', 'placeholder', 'highlighted', 'current', 'completed', 'unread'];
const SUPPORTED_KINDS = new Set(['box', 'text', 'slot']);

export function emitKotlin(ir, { version, spec, tokens } = {}) {
  if (typeof version !== 'string' || version.length === 0) throw new TypeError('emitKotlin needs a version string.');
  const warnings = new Set();
  const imports = new Set();
  const use = (name) => imports.add(name);
  const numbers = numericTokenMap(tokens);
  const typeName = publicType(spec.name);
  const maps = ir.combinations.map((combination) => ({
    combination,
    bindings: bindingMap(combination, warnings),
  }));
  const fields = planFields(maps, ir.combinations.length, warnings);
  for (const field of fields) typeImport(field.type, use);
  if (spec.behavior && Object.keys(spec.behavior).length > 0) warnings.add('behavior is not emitted yet');
  if (ir.props.fullWidth) warnings.add('fullWidth is not emitted yet');
  walkKinds(spec.structure?.root, 'root', warnings);

  const lines = [];
  lines.push(...enumLines(spec.name, ir.props));
  if (fields.length > 0) {
    lines.push('');
    lines.push(...styleClass(typeName, fields));
  }
  lines.push('');
  lines.push(...functionLines({ spec, ir, typeName, fields, maps, numbers, use, warnings }));

  const content = kotlinFile({
    header: `// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`,
    packageName: 'dev.werewolfui',
    imports: [...imports],
    body: lines,
  });
  return { path: `android/${typeName}.kt`, content, warnings: [...warnings].sort() };
}

function enumLines(name, props) {
  const lines = [];
  for (const [prop, definition] of Object.entries(props)) {
    if (definition.type !== 'enum') continue;
    if (lines.length > 0) lines.push('');
    const type = `${publicType(name)}${pascal(prop)}`;
    lines.push(`enum class ${type} {`);
    for (const value of definition.values) lines.push(`${indent(1)}${kotlinEnumCase(value)},`);
    lines.push('}');
  }
  return lines;
}

function styleClass(typeName, fields) {
  const lines = [`private data class ${typeName}Style(`];
  for (const field of fields) lines.push(`${indent(1)}val ${field.name}: ${field.type},`);
  lines.push(')');
  return lines;
}

function functionLines({ spec, ir, typeName, fields, maps, numbers, use, warnings }) {
  use('androidx.compose.runtime.Composable');
  use('androidx.compose.ui.Modifier');
  const params = parameterLines(spec.name, ir.props, use);
  const lines = ['@Composable', `fun ${typeName}(`];
  for (const param of params) lines.push(`${indent(1)}${param}`);
  lines.push(') {');
  const body = functionBody({ spec, ir, typeName, fields, maps, numbers, use, warnings });
  for (const line of body) lines.push(`${indent(1)}${line}`);
  lines.push('}');
  return lines;
}

function parameterLines(name, props, use) {
  const required = [];
  const optional = [];
  const slots = [];
  let trailing = null;
  for (const [prop, definition] of Object.entries(props)) {
    const mapped = kotlinProp(prop);
    if (definition.type === 'function') {
      required.push(`${mapped}: () -> Unit`);
      continue;
    }
    if (definition.type === 'node') {
      use('androidx.compose.runtime.Composable');
      if (definition.required) trailing = `${prop}: @Composable () -> Unit`;
      else slots.push(`${prop}: (@Composable () -> Unit)? = null`);
      continue;
    }
    if (prop === 'disabled' || mapped?.parameter === 'enabled') {
      const enabledDefault = definition.default === true ? 'false' : 'true';
      optional.push(`enabled: Boolean = ${enabledDefault}`);
      continue;
    }
    if (definition.type === 'enum') {
      const type = `${publicType(name)}${pascal(prop)}`;
      const fallback = definition.default ?? definition.values[0];
      optional.push(`${prop}: ${type} = ${type}.${kotlinEnumCase(String(fallback))}`);
      continue;
    }
    if (definition.type === 'boolean') {
      optional.push(`${prop}: Boolean = ${definition.default === true ? 'true' : 'false'}`);
      continue;
    }
    if (definition.type === 'string') {
      if (definition.default === undefined) required.push(`${prop}: String`);
      else optional.push(`${prop}: String = ${JSON.stringify(definition.default)}`);
    }
  }
  return [...required, 'modifier: Modifier = Modifier', ...optional, ...slots, ...(trailing ? [trailing] : [])].map((line) => `${line},`);
}

function functionBody({ spec, ir, typeName, fields, maps, numbers, use, warnings }) {
  const lines = [];
  use('dev.werewolfui.runtime.LocalWerewolf');
  lines.push('val t = LocalWerewolf.current');
  const stateNames = ir.combinations.map((combination) => combination.state);
  const interactive = isInteractive(spec, ir, stateNames);
  const needs = {
    pressed: stateNames.some((state) => hasPart(state, 'pressed')),
    hover: stateNames.some((state) => hasPart(state, 'hover')),
    focus: stateNames.some((state) => hasPart(state, 'focus-visible')),
  };
  const hasClick = Boolean(ir.props.onPress);
  const reduced = fields.some((field) => field.role === 'scale' || field.role === 'motion');
  if (reduced) {
    use('dev.werewolfui.runtime.rememberReduceMotion');
    lines.push('val reduced = rememberReduceMotion()');
  }
  if (needs.pressed || needs.hover || needs.focus || hasClick) {
    use('androidx.compose.runtime.remember');
    use('androidx.compose.foundation.interaction.MutableInteractionSource');
    lines.push('val interactionSource = remember { MutableInteractionSource() }');
  }
  if (needs.pressed) {
    use('androidx.compose.runtime.getValue');
    use('androidx.compose.foundation.interaction.collectIsPressedAsState');
    lines.push('val pressed by interactionSource.collectIsPressedAsState()');
  }
  if (needs.hover) {
    use('androidx.compose.runtime.getValue');
    use('androidx.compose.foundation.interaction.collectIsHoveredAsState');
    lines.push('val hovered by interactionSource.collectIsHoveredAsState()');
  }
  if (needs.focus) {
    use('androidx.compose.runtime.getValue');
    use('androidx.compose.foundation.interaction.collectIsFocusedAsState');
    lines.push('val focusVisible by interactionSource.collectIsFocusedAsState()');
  }
  if (fields.length > 0) {
    lines.push(...styleWhen(typeName, fields, maps, numbers, use));
  }
  const animated = animatedNames(fields, reduced);
  for (const name of animated.colors) {
    use('androidx.compose.runtime.getValue');
    use('androidx.compose.animation.animateColorAsState');
    use('androidx.compose.animation.core.tween');
    use('androidx.compose.animation.core.snap');
    use('dev.werewolfui.runtime.toCubicBezierEasing');
    lines.push(`val ${name} by animateColorAsState(`);
    lines.push(`${indent(1)}targetValue = style.${name},`);
    lines.push(`${indent(1)}animationSpec = if (reduced) snap() else tween(durationMillis = style.${motionDuration(fields)}, easing = style.${motionEasing(fields)}.toCubicBezierEasing()),`);
    lines.push(`${indent(1)}label = ${JSON.stringify(name)},`);
    lines.push(')');
  }
  if (animated.scale) {
    use('androidx.compose.runtime.getValue');
    use('androidx.compose.animation.core.animateFloatAsState');
    use('androidx.compose.animation.core.tween');
    use('androidx.compose.animation.core.snap');
    use('dev.werewolfui.runtime.toCubicBezierEasing');
    lines.push('val scale by animateFloatAsState(');
    lines.push(`${indent(1)}targetValue = if (reduced) 1f else style.${animated.scale},`);
    lines.push(`${indent(1)}animationSpec = if (reduced) snap() else tween(durationMillis = style.${motionDuration(fields)}, easing = style.${motionEasing(fields)}.toCubicBezierEasing()),`);
    lines.push(`${indent(1)}label = "scale",`);
    lines.push(')');
  }
  const provided = providedColor(fields);
  const tree = containerLines({ spec, ir, fields, interactive, hasClick, needs, use, warnings, animated, provided });
  if (provided) {
    use('androidx.compose.runtime.CompositionLocalProvider');
    use('dev.werewolfui.runtime.LocalWerewolfContentColor');
    const color = animated.colors.includes(provided) ? provided : `style.${provided}`;
    lines.push('CompositionLocalProvider(LocalWerewolfContentColor provides ' + color + ') {');
    for (const line of tree) lines.push(`${indent(1)}${line}`);
    lines.push('}');
  } else {
    lines.push(...tree);
  }
  return lines;
}

function styleWhen(typeName, fields, maps, numbers, use) {
  const lines = ['val style = '];
  const axes = axisNames(maps.map((row) => row.combination));
  const rendered = renderAxes(maps, axes, 0, typeName, fields, numbers, use);
  lines[0] += rendered[0].trimStart();
  lines.push(...rendered.slice(1));
  return lines;
}

function renderAxes(maps, axes, depth, typeName, fields, numbers, use) {
  if (depth >= axes.length) return renderStates(maps, typeName, fields, numbers, use);
  const axis = axes[depth];
  const groups = [];
  for (const row of maps) {
    const value = row.combination[axis];
    const group = groups.find((item) => item.value === value);
    if (group) group.rows.push(row);
    else groups.push({ value, rows: [row] });
  }
  const singleState = groups.every((group) => group.rows.length === 1 && group.rows[0].combination.state === 'default');
  const lines = [`when (${axis}) {`];
  for (const group of groups) {
    const enumType = `${typeName.replace(/Style$/, '')}${pascal(axis)}`;
    const label = `${enumType}.${kotlinEnumCase(String(group.value))}`;
    if (singleState) {
      const selection = selectionOf(group.rows[0].combination);
      lines.push(`${indent(1)}${branchMarker(selection)}`);
      const call = styleCall(typeName, fields, group.rows[0], numbers, use);
      lines.push(`${indent(1)}${label} -> ${call[0]}`);
      for (const line of call.slice(1)) lines.push(`${indent(1)}${line}`);
    } else {
      const nested = renderAxes(group.rows, axes, depth + 1, typeName, fields, numbers, use);
      lines.push(`${indent(1)}${label} -> ${nested[0].trimStart()}`);
      for (const line of nested.slice(1)) lines.push(`${indent(1)}${line}`);
    }
  }
  lines.push('}');
  return lines;
}

function renderStates(maps, typeName, fields, numbers, use) {
  const ordered = [...maps].sort((left, right) => stateRank(left.combination.state) - stateRank(right.combination.state));
  const lines = ['when {'];
  for (const row of ordered) {
    const selection = selectionOf(row.combination);
    const condition = row.combination.state === 'default' ? 'else' : stateCondition(row.combination.state);
    lines.push(`${indent(1)}${branchMarker(selection)}`);
    const call = styleCall(typeName, fields, row, numbers, use);
    lines.push(`${indent(1)}${condition} -> ${call[0]}`);
    for (const line of call.slice(1)) lines.push(`${indent(1)}${line}`);
  }
  lines.push('}');
  return lines;
}

function styleCall(typeName, fields, row, numbers, use) {
  const lines = [`${typeName}Style(`];
  for (const field of fields) {
    const expr = fieldValue(field, row, numbers);
    noteExpr(expr, use);
    lines.push(`${indent(1)}${field.name} = ${expr},`);
  }
  lines.push(')');
  return lines;
}

function containerLines({ spec, ir, fields, interactive, hasClick, needs, use, warnings, animated, provided }) {
  const root = spec.structure?.root;
  if (!root) return ['Box(modifier = modifier)'];
  const kind = containerKind(root);
  use(`androidx.compose.foundation.layout.${kind}`);
  const chain = modifierLines(spec, fields, interactive, hasClick, needs, use, animated);
  const lines = [`${kind}(`];
  if (chain.length === 0) lines.push(`${indent(1)}modifier = modifier,`);
  else {
    lines.push(`${indent(1)}modifier = modifier`);
    chain.forEach((line, index) => {
      lines.push(`${indent(2)}${line}${index === chain.length - 1 ? ',' : ''}`);
    });
  }
  for (const line of arrangementArgs(root, fields, use)) lines.push(`${indent(1)}${line}`);
  lines.push(') {');
  for (const child of root.children ?? []) {
    for (const line of childLines(child, spec, ir, fields, use, warnings, animated, provided)) {
      lines.push(`${indent(1)}${line}`);
    }
  }
  lines.push('}');
  return lines;
}

function modifierLines(spec, fields, interactive, hasClick, needs, use, animated) {
  const lines = [];
  const add = (text) => lines.push(text.startsWith('.') ? text : `.${text}`);
  const role = spec.native?.a11y?.android?.role ?? ariaRoles[spec.a11y?.role]?.android?.role ?? null;
  if (role) {
    use('androidx.compose.ui.semantics.Role');
    use('androidx.compose.ui.semantics.role');
    use('androidx.compose.ui.semantics.semantics');
    add(`semantics { role = Role.${role} }`);
  }
  if (interactive) {
    use('dev.werewolfui.runtime.werewolfHitArea');
    add('werewolfHitArea()');
  }
  if (hasClick) {
    use('androidx.compose.foundation.clickable');
    add('clickable(');
    lines.push(`${indent(1)}interactionSource = interactionSource,`);
    lines.push(`${indent(1)}indication = null,`);
    lines.push(`${indent(1)}enabled = enabled,`);
    lines.push(`${indent(1)}onClick = onClick,`);
    lines.push(')');
  }
  if (needs.hover) {
    use('androidx.compose.foundation.hoverable');
    add('hoverable(interactionSource = interactionSource)');
  }
  if (needs.focus) {
    use('androidx.compose.foundation.focusable');
    add('focusable(interactionSource = interactionSource)');
  }
  const scale = fields.find((field) => field.kind === 'scale' && field.part === 'root');
  if (scale) {
    use('androidx.compose.ui.graphics.graphicsLayer');
    add('graphicsLayer {');
    lines.push(`${indent(1)}scaleX = scale`);
    lines.push(`${indent(1)}scaleY = scale`);
    lines.push('}');
  }
  for (const field of fields) {
    if (field.part !== 'root' || field.kind === 'optional' || field.kind === 'overlay' || field.kind === 'overlayActive' || field.kind === 'scale' || field.kind === 'shape') continue;
    const call = sizeCall(field, use);
    if (call) add(call);
  }
  const shape = fields.find((field) => field.kind === 'shape' && field.part === 'root');
  const fill = fields.find((field) => field.role === 'fill' && field.part === 'root');
  if (fill && shape) {
    use('androidx.compose.foundation.background');
    const color = animated.colors.includes(fill.name) ? fill.name : `style.${fill.name}`;
    add(`background(${color}, style.${shape.name})`);
  }
  const stroke = fields.find((field) => field.role === 'stroke' && field.part === 'root');
  const strokeWidth = fields.find((field) => field.role === 'strokeWidth' && field.part === 'root');
  if (stroke && strokeWidth && shape) {
    use('androidx.compose.foundation.border');
    add(`border(style.${strokeWidth.name}, style.${stroke.name}, style.${shape.name})`);
  }
  const opacity = fields.find((field) => field.role === 'opacity' && field.part === 'root' && field.kind === 'value');
  if (opacity) {
    use('androidx.compose.ui.draw.alpha');
    add(`alpha(style.${opacity.name})`);
  }
  const offset = fields.find((field) => field.role === 'offset' && field.part === 'root' && field.kind === 'value');
  if (offset) {
    use('androidx.compose.foundation.layout.offset');
    use('androidx.compose.ui.platform.LocalLayoutDirection');
    use('androidx.compose.ui.unit.LayoutDirection');
    add('offset(x = if (LocalLayoutDirection.current == LayoutDirection.Rtl) -style.' + offset.name + ' else style.' + offset.name + ')');
  }
  for (const field of fields) {
    if (field.part !== 'root' || field.role !== 'inset' || field.kind !== 'value') continue;
    use('androidx.compose.foundation.layout.padding');
    add(paddingCall(field));
  }
  const overlay = fields.find((field) => field.kind === 'overlay' && field.part === 'root');
  const overlayActive = fields.find((field) => field.kind === 'overlayActive' && field.part === 'root');
  if (overlay && overlayActive && shape) {
    use('dev.werewolfui.runtime.werewolfOverlay');
    add(`werewolfOverlay(style.${overlay.name}, style.${shape.name}, style.${overlayActive.name})`);
  }
  const focus = fields.filter((field) => field.role === 'focusRing' && field.part === 'root');
  if ((focus.length > 0 || needs.focus) && shape) {
    use('dev.werewolfui.runtime.werewolfFocusRing');
    const present = focus.map((field) => `style.${field.name} != null`).join(' && ');
    const visible = present ? `focusVisible && ${present}` : 'focusVisible';
    add('werewolfFocusRing(');
    lines.push(`${indent(1)}${visible},`);
    lines.push(`${indent(1)}style.${shape.name},`);
    lines.push(')');
  }
  return lines;
}

function sizeCall(field, use) {
  const calls = {
    height: ['androidx.compose.foundation.layout.height', `height(style.${field.name})`],
    width: ['androidx.compose.foundation.layout.width', `width(style.${field.name})`],
    'min-height': ['androidx.compose.foundation.layout.heightIn', `heightIn(min = style.${field.name})`],
    'min-width': ['androidx.compose.foundation.layout.widthIn', `widthIn(min = style.${field.name})`],
  };
  const call = calls[field.property];
  if (!call || field.kind !== 'value') return null;
  use(call[0]);
  return call[1];
}

function paddingCall(field) {
  const name = `style.${field.name}`;
  if (field.property === 'padding') return `padding(${name})`;
  if (field.property === 'padding-inline') return `padding(start = ${name}, end = ${name})`;
  if (field.property === 'padding-block') return `padding(top = ${name}, bottom = ${name})`;
  if (field.property === 'padding-top') return `padding(top = ${name})`;
  if (field.property === 'padding-bottom') return `padding(bottom = ${name})`;
  return `padding(${name})`;
}

function arrangementArgs(root, fields, use) {
  const kind = containerKind(root);
  const gap = fields.find((field) => field.role === 'gap' && field.part === 'root' && field.kind === 'value');
  if (kind === 'Box') {
    use('androidx.compose.ui.Alignment');
    return [`contentAlignment = ${boxAlignment(root)},`];
  }
  use('androidx.compose.foundation.layout.Arrangement');
  use('androidx.compose.ui.Alignment');
  const horizontal = kind === 'Row';
  const arrangement = gap
    ? `Arrangement.spacedBy(style.${gap.name}, ${groupAlignment(root.justify, horizontal)})`
    : arrangementOf(root.justify, horizontal);
  const alignment = crossAlignment(root.align, horizontal);
  if (horizontal) {
    return [`horizontalArrangement = ${arrangement},`, `verticalAlignment = ${alignment},`];
  }
  return [`verticalArrangement = ${arrangement},`, `horizontalAlignment = ${alignment},`];
}

function childLines(node, spec, ir, fields, use, warnings, animated, provided) {
  const part = node.part ?? node.slot ?? 'child';
  if (!SUPPORTED_KINDS.has(node.kind)) {
    warnings.add(`${part} kind ${node.kind} is not emitted yet`);
    return [];
  }
  const inner = node.kind === 'slot'
    ? slotLines(node, use)
    : node.kind === 'text'
      ? textLines(node, spec, fields, use, animated, provided)
      : nestedBox(part, warnings);
  if (!node.when) return inner;
  const test = whenTest(node.when, spec, ir);
  const lines = [`if (${test}) {`];
  for (const line of inner) lines.push(`${indent(1)}${line}`);
  lines.push('}');
  return lines;
}

function slotLines(node, use) {
  use('androidx.compose.runtime.Composable');
  const name = node.slot;
  return [`${name}?.invoke()`];
}

function textLines(node, spec, fields, use, animated, provided) {
  const part = node.part ?? node.slot ?? 'label';
  const slot = node.slot;
  const prop = slot && spec.props?.[slot];
  if (prop?.type === 'node') return slotLines({ slot }, use);
  use('androidx.compose.foundation.text.BasicText');
  use('androidx.compose.ui.text.TextStyle');
  const text = prop?.type === 'string' ? slot : part;
  const fontSize = fields.find((field) => field.part === part && field.property === 'font-size');
  const fontWeight = fields.find((field) => field.part === part && field.property === 'font-weight');
  const fontFamily = fields.find((field) => field.part === part && field.property === 'font-family');
  const lineHeight = fields.find((field) => field.part === part && field.property === 'line-height');
  const colorField = fields.find((field) => field.part === part && field.role === 'foreground');
  const lines = ['BasicText(', `${indent(1)}text = ${text},`, `${indent(1)}style = TextStyle(`];
  if (colorField && colorField.name !== provided) {
    const color = animated.colors.includes(colorField.name) ? colorField.name : `style.${colorField.name}`;
    lines.push(`${indent(2)}color = ${color},`);
  } else if (provided || colorField) {
    use('dev.werewolfui.runtime.LocalWerewolfContentColor');
    lines.push(`${indent(2)}color = LocalWerewolfContentColor.current,`);
  }
  if (fontFamily || fontSize || fontWeight) {
    use('dev.werewolfui.runtime.LocalWerewolfFonts');
    use('dev.werewolfui.runtime.WerewolfFontRole');
  }
  if (fontFamily) {
    lines.push(`${indent(2)}fontFamily = LocalWerewolfFonts.current.resolve(`);
    lines.push(`${indent(3)}when (style.${fontFamily.name}) {`);
    lines.push(`${indent(4)}${tokenReference(fontFamilyToken(fontFamily), { platform: 'kotlin' })} -> WerewolfFontRole.${fontRole(fontFamilyToken(fontFamily))}`);
    lines.push(`${indent(4)}else -> WerewolfFontRole.${fontRole(fontFamilyToken(fontFamily)) === 'Sans' ? 'Mono' : 'Sans'}`);
    lines.push(`${indent(3)}},`);
    lines.push(`${indent(2)}),`);
  }
  if (fontSize && !lineHeight) lines.push(`${indent(2)}fontSize = style.${fontSize.name},`);
  if (fontWeight && !lineHeight) {
    use('dev.werewolfui.runtime.werewolfFontWeight');
    lines.push(`${indent(2)}fontWeight = werewolfFontWeight(style.${fontWeight.name}),`);
  }
  if (lineHeight && fontSize && fontWeight) {
    use('dev.werewolfui.runtime.werewolfFontWeight');
    lines.push(`${indent(2)}fontSize = style.${fontSize.name},`);
    lines.push(`${indent(2)}fontWeight = werewolfFontWeight(style.${fontWeight.name}),`);
    lines.push(`${indent(2)}lineHeight = style.${lineHeight.name},`);
  }
  lines.push(`${indent(1)}),`);
  lines.push(')');
  return lines;
}

function nestedBox(part, warnings) {
  warnings.add(`${part} nested box is not emitted yet`);
  return [];
}

function whenTest(when, spec, ir) {
  const match = /^([a-z][a-zA-Z0-9]*)(?:=([A-Za-z0-9_-]+))?$/.exec(when);
  const prop = match[1];
  const value = match[2];
  const definition = ir.props[prop] ?? spec.props?.[prop] ?? {};
  const mapped = kotlinProp(prop);
  const parameter = mapped?.parameter ?? (typeof mapped === 'string' ? mapped : prop);
  if (value === undefined) {
    if (definition.type === 'node') return `${parameter} != null`;
    if (prop === 'disabled') return '!enabled';
    return parameter;
  }
  if (definition.type === 'enum') {
    const type = `${publicType(spec.name)}${pascal(prop)}`;
    return `${parameter} == ${type}.${kotlinEnumCase(value)}`;
  }
  return `${parameter} == ${JSON.stringify(value)}`;
}

function planFields(maps, total, warnings) {
  const presence = new Map();
  const sample = new Map();
  for (const row of maps) {
    for (const [key, binding] of row.bindings) {
      presence.set(key, (presence.get(key) ?? 0) + 1);
      sample.set(key, binding);
    }
  }
  const fields = [];
  const corners = new Map();
  for (const [key, binding] of sample) {
    if (binding.role !== 'corner') continue;
    const list = corners.get(binding.part) ?? [];
    list.push(key);
    corners.set(binding.part, list);
  }
  for (const [part, keys] of corners) {
    const preferred = keys.find((key) => key.endsWith('\0border-radius')) ?? keys[0];
    for (const key of keys) {
      if (key !== preferred) warnings.add(`${part} ${sample.get(key).property} is not emitted yet`);
    }
    fields.push(describeField(preferred, sample.get(preferred), presence.get(preferred) === total, 'shape'));
  }
  for (const [key, binding] of sample) {
    if (binding.role === 'corner') continue;
    const universal = presence.get(key) === total;
    if (binding.role === 'overlay') {
      fields.push(describeField(key, binding, true, 'overlay'));
      fields.push({
        key: `${key}:active`,
        sourceKey: key,
        name: `${fieldName(binding.part, binding.property)}Active`,
        type: 'Boolean',
        kind: 'overlayActive',
        role: 'overlay',
        part: binding.part,
        property: `${binding.property}-active`,
      });
      continue;
    }
    if (binding.role === 'scale') {
      fields.push(describeField(key, binding, true, 'scale'));
      continue;
    }
    if (!universal && binding.role !== 'focusRing') {
      warnings.add(`${binding.part} ${binding.property} varies by combination and is not emitted yet`);
      continue;
    }
    fields.push(describeField(key, binding, universal, binding.role === 'focusRing' ? 'optional' : 'value'));
  }
  return fields.sort(compareFields);
}

function describeField(key, binding, universal, kind) {
  const type = fieldType(binding);
  return {
    key,
    sourceKey: key,
    name: kind === 'shape' ? `${binding.part}Shape` : fieldName(binding.part, binding.property),
    type: kind === 'optional' ? `${type}?` : type,
    kind,
    role: binding.role,
    part: binding.part,
    property: binding.property,
    token: binding.token ?? null,
    universal,
  };
}

function fieldValue(field, row, numbers) {
  const binding = row.bindings.get(field.sourceKey);
  if (field.kind === 'shape') {
    if (!binding) return 'RectangleShape';
    if (binding.token === 'radius-full') return 'CircleShape';
    return `RoundedCornerShape(${tokenExpr(binding, row.combination, numbers)})`;
  }
  if (field.kind === 'overlay') return binding ? tokenExpr(binding, row.combination, numbers) : 'Color.Transparent';
  if (field.kind === 'overlayActive') return binding ? 'true' : 'false';
  if (field.kind === 'scale') return binding ? tokenExpr(binding, row.combination, numbers) : '1f';
  if (field.kind === 'optional') return binding ? tokenExpr(binding, row.combination, numbers) : 'null';
  return tokenExpr(binding, row.combination, numbers);
}

function tokenExpr(binding, combination, numbers) {
  if (binding.expr) {
    const props = {};
    for (const [key, value] of Object.entries(combination)) {
      if (key !== 'state' && key !== 'bindings') props[key] = String(value);
    }
    return emitExpr(binding.expr, { platform: 'kotlin', tokens: numbers, props });
  }
  const type = binding.token.startsWith('duration-') ? 'duration' : undefined;
  return tokenReference(binding.token, { platform: 'kotlin', type });
}

function bindingMap(combination, warnings) {
  const map = new Map();
  for (const binding of combination.bindings) {
    const row = roles[binding.role];
    if (!row) {
      warnings.add(`${binding.part} ${binding.property} has no Kotlin role`);
      continue;
    }
    if (row.native === 'skip') continue;
    if (row.native === 'deferred') {
      warnings.add(`${binding.part} ${binding.property} is deferred`);
      continue;
    }
    if (binding.role === 'elevation') {
      warnings.add(`${binding.part} elevation is not emitted yet`);
      continue;
    }
    map.set(`${binding.part}\0${binding.property}`, binding);
  }
  return map;
}

function fieldType(binding) {
  if (binding.role === 'corner') return 'Shape';
  if (binding.role === 'fill' || binding.role === 'foreground' || binding.role === 'stroke' || binding.role === 'overlay') return 'Color';
  if (binding.role === 'focusRing' && binding.property.endsWith('color')) return 'Color';
  if (binding.role === 'focusRing') return 'Dp';
  if (binding.role === 'scale' || binding.role === 'opacity' || binding.property === 'font-weight') return 'Float';
  if (binding.property === 'font-size' || binding.property === 'line-height') return 'TextUnit';
  if (binding.property === 'font-family') return 'String';
  if (binding.role === 'motion' && binding.property === 'transition-duration') return 'Int';
  if (binding.role === 'motion') return 'WerewolfEasing';
  return 'Dp';
}

function fieldName(part, property) {
  return part + pascal(property);
}

function compareFields(left, right) {
  const part = (left.part === 'root' ? '0' : `1${left.part}`).localeCompare(right.part === 'root' ? '0' : `1${right.part}`);
  if (part !== 0) return part;
  const role = ROLE_ORDER.indexOf(left.role) - ROLE_ORDER.indexOf(right.role);
  if (role !== 0) return role;
  return left.property.localeCompare(right.property);
}

function typeImport(type, use) {
  if (type.startsWith('Shape')) use('androidx.compose.ui.graphics.Shape');
  if (type.startsWith('Color')) use('androidx.compose.ui.graphics.Color');
  if (type.startsWith('Dp')) use('androidx.compose.ui.unit.Dp');
  if (type.startsWith('TextUnit')) use('androidx.compose.ui.unit.TextUnit');
  if (type.startsWith('WerewolfEasing')) use('dev.werewolfui.tokens.WerewolfEasing');
}

function noteExpr(expr, use) {
  if (expr.includes('RoundedCornerShape')) use('androidx.compose.foundation.shape.RoundedCornerShape');
  if (expr.includes('CircleShape')) use('androidx.compose.foundation.shape.CircleShape');
  if (expr.includes('RectangleShape')) use('androidx.compose.ui.graphics.RectangleShape');
  if (expr.includes('Color.')) use('androidx.compose.ui.graphics.Color');
}

function animatedNames(fields, reduced) {
  if (!reduced || !motionDuration(fields)) return { colors: [], scale: null };
  const colors = fields
    .filter((field) => (field.role === 'fill' || field.role === 'foreground') && field.kind === 'value')
    .map((field) => field.name);
  const scale = fields.find((field) => field.kind === 'scale');
  return { colors, scale: scale?.name ?? null };
}

function motionDuration(fields) {
  return fields.find((field) => field.role === 'motion' && field.property === 'transition-duration')?.name;
}

function motionEasing(fields) {
  return fields.find((field) => field.role === 'motion' && field.property === 'transition-timing-function')?.name;
}

function providedColor(fields) {
  return fields.find((field) => field.role === 'foreground' && field.kind === 'value')?.name ?? null;
}

function isInteractive(spec, ir, stateNames) {
  if (ir.props.onPress) return true;
  const role = spec.a11y?.role;
  if (role === 'button' || role === 'switch') return true;
  return stateNames.some((state) => hasPart(state, 'pressed') || hasPart(state, 'hover') || hasPart(state, 'focus-visible'));
}

function hasPart(state, part) {
  return state.split('+').includes(part);
}

function stateRank(state) {
  if (state === 'default') return 1000;
  const parts = state.split('+');
  const rank = Math.min(...parts.map((part) => {
    const index = STATE_PRIORITY.indexOf(part);
    return index === -1 ? 500 : index;
  }));
  return rank - parts.length;
}

function stateCondition(state) {
  return state.split('+').map((part) => {
    const source = states[part]?.android;
    if (part === 'disabled' || source === 'enabled') return '!enabled';
    if (part === 'pressed' || source === 'collectIsPressedAsState') return 'pressed';
    if (part === 'hover' || source === 'hoverable') return 'hovered';
    if (part === 'focus-visible' || source === 'collectIsFocusedAsState') return 'focusVisible';
    return ident(part);
  }).join(' && ');
}

function selectionOf(combination) {
  const selection = {};
  for (const [key, value] of Object.entries(combination)) {
    if (key !== 'bindings') selection[key] = value;
  }
  return selection;
}

function axisNames(combinations) {
  const names = new Set();
  for (const combination of combinations) {
    for (const key of Object.keys(combination)) {
      if (key !== 'state' && key !== 'bindings') names.add(key);
    }
  }
  return [...names].sort();
}

function containerKind(node) {
  if (node.axis === 'horizontal') return 'Row';
  if (node.axis === 'vertical') return 'Column';
  return 'Box';
}

function arrangementOf(justify, horizontal) {
  if (justify === 'center') return 'Arrangement.Center';
  if (justify === 'end') return 'Arrangement.End';
  if (justify === 'between') return 'Arrangement.SpaceBetween';
  return horizontal ? 'Arrangement.Start' : 'Arrangement.Top';
}

function groupAlignment(justify, horizontal) {
  if (justify === 'end') return horizontal ? 'Alignment.End' : 'Alignment.Bottom';
  if (justify === 'start') return horizontal ? 'Alignment.Start' : 'Alignment.Top';
  return horizontal ? 'Alignment.CenterHorizontally' : 'Alignment.CenterVertically';
}

function crossAlignment(align, horizontal) {
  if (horizontal) {
    if (align === 'start') return 'Alignment.Top';
    if (align === 'end') return 'Alignment.Bottom';
    return 'Alignment.CenterVertically';
  }
  if (align === 'start') return 'Alignment.Start';
  if (align === 'end') return 'Alignment.End';
  return 'Alignment.CenterHorizontally';
}

function boxAlignment(node) {
  if ((node.align ?? 'center') === 'center' && (node.justify ?? 'center') === 'center') return 'Alignment.Center';
  return 'Alignment.TopStart';
}

function fontFamilyToken(field) {
  return field.token;
}

function fontRole(token) {
  return token === 'font-family-mono' ? 'Mono' : 'Sans';
}

function walkKinds(node, part, warnings) {
  if (!node) return;
  const name = node.part ?? part;
  if (node.kind && !SUPPORTED_KINDS.has(node.kind)) warnings.add(`${name} kind ${node.kind} is not emitted yet`);
  for (const child of node.children ?? []) walkKinds(child, child.part ?? child.slot ?? name, warnings);
}

function pascal(value) {
  return String(value).replace(/(^|-)([a-z0-9])/g, (_, __, character) => character.toUpperCase());
}

function ident(value) {
  return value.replace(/-([a-z])/g, (_, character) => character.toUpperCase());
}

function numericTokenMap(tokens) {
  const defaults = tokens?.defaults ?? {};
  const names = new Set([
    ...Object.keys(defaults.dark ?? {}),
    ...Object.keys(defaults.light ?? {}),
    ...Object.keys(defaults.touch ?? {}),
  ]);
  const out = {};
  for (const name of names) {
    const value = present(pickToken(name, defaults));
    if (typeof value === 'number' && Number.isFinite(value)) out[name] = value;
  }
  return out;
}

function pickToken(name, defaults) {
  if (Object.hasOwn(defaults.touch ?? {}, name)) return defaults.touch[name];
  if (Object.hasOwn(defaults.dark ?? {}, name)) return defaults.dark[name];
  if (Object.hasOwn(defaults.light ?? {}, name)) return defaults.light[name];
  return undefined;
}

function present(raw) {
  if (typeof raw === 'number') return raw;
  if (typeof raw === 'string') {
    const px = /^(-?\d+(?:\.\d+)?)px$/.exec(raw);
    if (px) return Number(px[1]);
  }
  return raw;
}

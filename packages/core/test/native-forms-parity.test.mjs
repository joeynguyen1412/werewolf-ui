import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const golden = new URL('./golden/', import.meta.url);
const read = file => fs.readFile(new URL(file, golden), 'utf8');
const components = new URL('../../../components/', import.meta.url);
const spec = async name => JSON.parse(await fs.readFile(new URL(`${name}.spec.json`, components), 'utf8'));
const registry = JSON.parse(await fs.readFile(new URL('../../../registry.json', import.meta.url), 'utf8'));
const forms = registry.items.filter(item => item.categories?.[0] === 'Forms').map(item => item.name);

// Every binding block of a spec, with where it sits, so a test can look at one property across states and variants.
function blocks(node, path = []) {
  if (!node || typeof node !== 'object') return [];
  const own = Object.values(node).some(value => typeof value === 'string' || value?.expr) ? [{ path, bindings: node }] : [];
  return [...own, ...Object.entries(node).flatMap(([key, value]) => blocks(value, [...path, key]))];
}

// The web draws a field's focus halo and glow as box-shadow, which overflow-hidden never clips. Natively the clip that
// keeps step buttons and addons inside the corners must come before the halo: SwiftUI clips what it wraps, and Compose
// draws every modifier after `clip` inside the clip.
test('a clipping field keeps its focus halo outside the clip on iOS and Android', async () => {
  for (const [name, part] of [['Input', 'group'], ['NumberInput', 'root'], ['Counter', 'root']]) {
    const swift = await read(`ios/Werewolf${name}.swift`);
    const ring = swift.indexOf(`.werewolfRing(${part}RingColor, width: ${part}RingWidth, in: ${part}Shape)`);
    const clip = swift.indexOf(`.clipShape(${part}Shape)`);
    assert.ok(ring > 0 && clip > 0 && clip < ring, `iOS ${name}: clip before the halo`);
    const kotlin = await read(`android/Werewolf${name}.kt`);
    const kRing = kotlin.indexOf(`${part}RingColor,\n`);
    const kClip = kotlin.indexOf(`.clip(${part}Shape)`);
    assert.ok(kRing > 0 && kClip > 0 && kRing < kClip, `Android ${name}: halo before the clip`);
  }
});

// A focused field wears a ring-4 halo flush against its border on the web. The spec gives that width beside the color,
// so iOS and Android draw the same 4-point halo instead of the 2-point focus ring with its gap.
test('a form field that binds a ring color also binds its width, and native draws it flush', async () => {
  for (const name of forms) {
    let found;
    try {
      found = await spec(name);
    } catch {
      continue;
    }
    for (const { path, bindings } of blocks(found.tokens)) {
      if (!('ring-color' in bindings)) continue;
      assert.deepEqual(bindings['ring-width'], { expr: 'outline-offset-focus-ring + outline-width-focus-ring' }, `${name} ${path.join('.')}`);
    }
  }
  for (const [name, part] of [['Input', 'group'], ['Textarea', 'group'], ['Select', 'trigger'], ['Combobox', 'group'], ['DatePicker', 'root'], ['TimePicker', 'root']]) {
    const swift = await read(`ios/Werewolf${name}.swift`);
    assert.match(swift, new RegExp(`\\.werewolfRing\\(${part}RingColor, width: ${part}RingWidth, in: ${part}Shape\\)`), `iOS ${name}`);
    assert.doesNotMatch(swift, /werewolfFocusRing\(\w+RingColor/, `iOS ${name}`);
    const kotlin = await read(`android/Werewolf${name}.kt`);
    assert.match(kotlin, new RegExp(`werewolfRing\\(\\n\\s+${part}RingColor,\\n\\s+${part}RingWidth,`), `Android ${name}`);
  }
  assert.match(await read('ios/WerewolfOtpInput.swift'), /\.werewolfRing\(isActive \? slotRingColor : nil, width: slotRingWidth, in: cellShape\)/);
  assert.match(await read('android/WerewolfOtpInput.kt'), /\.werewolfRing\(if \(isActive\) slotRingColor else null, slotRingWidth, cellShape\)/);
});

// On the web focus-visible: comes after hover: in the variant order, so a focused field keeps its focus border while
// the pointer rests on it. Invalid still wins over both, as the web keeps border-danger while focused.
test('a focused field keeps its focus border under the pointer, and invalid still wins', async () => {
  for (const name of ['Input', 'Textarea', 'Select', 'Combobox', 'NumberInput', 'Counter', 'DatePicker', 'TimePicker']) {
    for (const [platform, file, focus, hover] of [
      ['iOS', `ios/Werewolf${name}.swift`, 'if isFocused {', 'if isHovered {'],
      ['Android', `android/Werewolf${name}.kt`, 'if (focusVisible', 'if (hovered'],
    ]) {
      const source = await read(file);
      const start = source.search(/property=\w+\.border-color\n/);
      const block = source.slice(start, source.indexOf('state=default', start));
      const f = block.indexOf(focus);
      const h = block.indexOf(hover);
      assert.ok(f > 0 && h > 0 && f < h, `${platform} ${name}: focus before hover`);
      const invalid = block.search(/invalid/);
      if (invalid > 0) assert.ok(invalid < f, `${platform} ${name}: invalid before focus`);
    }
  }
});

// A disabled field on the web is a dashed outline with no fill (disabled:border-dashed, disabled:bg-transparent).
test('a disabled field dashes its border and drops its fill on iOS and Android', async () => {
  for (const [name, part] of [['Input', 'group'], ['Textarea', 'group'], ['NumberInput', 'root'], ['Counter', 'root'], ['Select', 'trigger'], ['Combobox', 'group'], ['DatePicker', 'root'], ['TimePicker', 'root']]) {
    const swift = await read(`ios/Werewolf${name}.swift`);
    assert.match(swift, new RegExp(`\\.werewolfBorder\\(${part}BorderColor \\?\\? \\.clear, width: ${part}BorderWidth \\?\\? 0, dashed: !isEnabled, in: ${part}Shape\\)`), `iOS ${name}`);
    assert.match(swift, new RegExp(`var ${part}BackgroundColor: Color\\? \\{\\n.*\\n.*state=disabled\\n\\s+if !isEnabled \\{\\n\\s+return nil`), `iOS ${name} fill`);
    const kotlin = await read(`android/Werewolf${name}.kt`);
    assert.match(kotlin, new RegExp(`\\.werewolfBorder\\(${part}BorderWidth, ${part}BorderColor, ${part}Shape, dashed = !enabled\\)`), `Android ${name}`);
    assert.match(kotlin, new RegExp(`val ${part}BackgroundColor: Color\\? = run \\{\\n.*state=disabled\\n\\s+if \\(!enabled\\) \\{\\n\\s+return@run null`), `Android ${name} fill`);
  }
  assert.match(await read('ios/WerewolfOtpInput.swift'), /\.werewolfBorder\(borderPaint, width: slotBorderWidth \?\? 0, dashed: !isEnabled, in: cellShape\)/);
  assert.match(await read('android/WerewolfOtpInput.kt'), /\.werewolfBorder\(slotBorderWidth, borderPaint, cellShape, dashed = !enabled\)/);
});

// Read one computed property's state chain as [condition, value] pairs, from `// werewolf:property=` to the next one.
function chain(source, property) {
  const start = source.indexOf(`werewolf:property=${property}\n`);
  assert.ok(start > 0, `missing ${property}`);
  const end = source.indexOf('werewolf:property=', start + 1);
  const block = source.slice(start, end < 0 ? undefined : end);
  return [...block.matchAll(/werewolf:state=(\S+)\n[^\n]*\n\s+return(?:@run)? ([^\n]+)/g)].map(m => [m[1], m[2].trim()]);
}

// On the web a checked or mixed box is a solid accent fill: the field border and the seat inset go away
// (border-transparent, shadow-none in the checked: variants), and a disabled box or switch track loses its inset too.
test('a checked box drops its border and inset, and a disabled radio dot dims', async () => {
  for (const [file, properties] of [
    ['ios/WerewolfCheckbox.swift', ['root.border-color', 'root.inset-shadow']],
    ['android/WerewolfCheckbox.kt', ['root.border-color', 'root.inset-shadow']],
  ]) {
    const source = await read(file);
    for (const property of properties) {
      const states = chain(source, property).filter(([state]) => /checked|indeterminate/.test(state) && !/invalid/.test(state));
      assert.ok(states.length >= 4, `${file} ${property} has checked states`);
      for (const [state, value] of states) assert.match(value, /^(nil|null)$/, `${file} ${property} ${state}`);
    }
    for (const [state, value] of chain(source, 'root.inset-shadow').filter(([s]) => s === 'disabled')) assert.match(value, /^(nil|null)$/, `${file} disabled inset`);
  }
  for (const file of ['ios/WerewolfSwitch.swift', 'android/WerewolfSwitch.kt']) {
    const source = await read(file);
    assert.doesNotMatch(source, /isEnabled && !checked|enabled && !checked/, `${file} no hand-coded inset rule`);
    for (const [state, value] of chain(source, 'root.inset-shadow').filter(([s]) => /checked|disabled/.test(s))) assert.match(value, /^(nil|null)$/, `${file} track inset ${state}`);
    for (const [state, value] of chain(source, 'thumb.box-shadow').filter(([s]) => /disabled/.test(s))) assert.match(value, /^(nil|null)$/, `${file} thumb shadow ${state}`);
  }
  for (const file of ['ios/WerewolfRadioGroup.swift', 'android/WerewolfRadioGroup.kt']) {
    const source = await read(file);
    for (const [state, value] of chain(source, 'indicator.background-color').filter(([s]) => /disabled/.test(s))) assert.match(value, /colorIconDisabled|ColorIconDisabled/, `${file} dot ${state}`);
    for (const [state, value] of chain(source, 'indicator.box-shadow').filter(([s]) => /disabled/.test(s))) assert.match(value, /^(nil|null)$/, `${file} dot shadow ${state}`);
  }
});

// On the web a choice label is font-medium text-primary, dims with data-disabled, and sits gap-xs above its description.
test('a choice label is medium weight, dims when disabled, and keeps gap-xs to its description', async () => {
  for (const name of ['Checkbox', 'Switch', 'RadioGroup']) {
    const swift = await read(`ios/Werewolf${name}.swift`);
    assert.match(swift, /VStack\(alignment: \.leading, spacing: textGap \?\? 0\) \{\n\s+label\n\s+\.applying\(labelFontSize\) \{ \$0\.werewolfFont\(\.sans, size: \$1, weight: labelFontWeight\.map/, `iOS ${name}`);
    assert.match(swift, /private var textGap: CGFloat\? \{\n.*\n\s+return t\.spacingXs/, `iOS ${name} gap`);
    const kotlin = await read(`android/Werewolf${name}.kt`);
    assert.match(kotlin, /val textGap = t\.spacingXs/, `Android ${name} gap`);
    assert.match(kotlin, /verticalArrangement = Arrangement\.spacedBy\(textGap, Alignment\.Top\)/, `Android ${name} column`);
    assert.match(kotlin, /copy\(color = (animatedL|l)abelColor, .*fontWeight = werewolfFontWeight\(labelFontWeight\)\),\n\s+LocalWerewolfContentColor provides (animatedL|l)abelColor,/, `Android ${name} label color reaches WerewolfText`);
    assert.match(kotlin, /copy\(color = (animatedD|d)escriptionColor, .*\),\n\s+LocalWerewolfContentColor provides (animatedD|d)escriptionColor,/, `Android ${name} description color reaches WerewolfText`);
    for (const source of [swift, kotlin]) {
      const states = chain(source, 'label.color');
      assert.ok(states.some(([s]) => s === 'disabled'), `${name} has a disabled label`);
      for (const [state, value] of states.filter(([s]) => s.includes('disabled'))) assert.match(value, /colorTextDisabled/, `${name} ${state}`);
    }
  }
});

// On the web the trigger icon is 20px at xl and 16px below (size={size === "xl" ? 20 : 16}).
test('an xl field trigger icon is size-icon-lg on iOS and Android', async () => {
  for (const [name, part] of [['Select', 'icon'], ['Combobox', 'groupIcon'], ['DatePicker', 'icon'], ['TimePicker', 'icon']]) {
    for (const file of [`ios/Werewolf${name}.swift`, `android/Werewolf${name}.kt`]) {
      const source = await read(file);
      for (const axis of ['width', 'height']) {
        const start = source.indexOf(`werewolf:property=${part}.${axis}\n`);
        const block = source.slice(start, source.indexOf('werewolf:property=', start + 1));
        assert.match(block, /werewolf:size=xl\n\s+(case \.xl:\n\s+return |\w+Size\.Xl -> )t\.sizeIconLg/, `${file} ${part}.${axis} xl`);
        assert.match(block, /werewolf:size=md\n\s+(case \.md:\n\s+return |\w+Size\.Md -> )t\.sizeIconMd/, `${file} ${part}.${axis} md`);
      }
    }
  }
});

// The web sizes a Select leading icon like the trigger icon and paints it icon-secondary through [&_svg].
test('a Select leading icon is size-icon-md, size-icon-lg at xl, in color-icon-secondary', async () => {
  for (const file of ['ios/WerewolfSelect.swift', 'android/WerewolfSelect.kt']) {
    const source = await read(file);
    for (const axis of ['width', 'height']) {
      const start = source.indexOf(`werewolf:property=leadingIcon.${axis}\n`);
      assert.ok(start > 0, `${file} leadingIcon.${axis}`);
      const block = source.slice(start, source.indexOf('werewolf:property=', start + 1));
      assert.match(block, /werewolf:size=xl\n\s+(case \.xl:\n\s+return |\w+Size\.Xl -> )t\.sizeIconLg/, `${file} xl`);
      assert.match(block, /werewolf:size=sm\n\s+(case \.sm:\n\s+return |\w+Size\.Sm -> )t\.sizeIconMd/, `${file} sm`);
    }
    assert.match(source, /leadingIconColor[^}]*t\.colorIconSecondary/, `${file} color`);
  }
  assert.match(await read('android/WerewolfSelect.kt'), /\.width\(leadingIconWidth\)\n\s+\.height\(leadingIconHeight\)/);
});

// On the web aria-invalid: comes after aria-checked: and hover:, so a checked box that is invalid keeps the danger
// border under the pointer and while pressed.
test('an invalid checked box keeps its danger border under the pointer', async () => {
  for (const name of ['Checkbox', 'Switch']) {
    for (const file of [`ios/Werewolf${name}.swift`, `android/Werewolf${name}.kt`]) {
      const states = chain(await read(file), 'root.border-color').map(([state]) => state);
      const invalid = states.indexOf('invalid');
      assert.ok(invalid >= 0, `${file} has an invalid border`);
      for (const [index, state] of states.entries()) {
        if (/hover|pressed|checked|indeterminate|focus/.test(state) && !state.includes('disabled')) assert.ok(index > invalid, `${file}: invalid before ${state}`);
      }
    }
  }
});

// The ColorPicker trigger and the Tokenizer field are drawn by the runtime, not generated, so this holds each runtime
// to its spec: every token the spec gives the field in a state appears in the runtime on iOS and Android, the halo
// shows on focus (and while a ColorPicker is open), a disabled field dashes, and invalid outranks focus and hover.
test('runtime-drawn fields follow the spec field states', async () => {
  const camel = token => `t.${token.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())}`;
  const runtime = new URL('../src/native/runtime/', import.meta.url);
  for (const [name, file, part, prefix, ringWhen] of [
    ['color-picker', 'ColorPicker', 'trigger', 'trigger', /triggerFocused \|\| isOpen/],
    ['tokenizer', 'Tokenizer', 'group', 'group', /werewolfRing\(\s*(\n\s*)?if \(groupFocusVisible\)|werewolfRing\(groupFocusVisible \?/],
  ]) {
    const found = await spec(name);
    assert.deepEqual(found.native.disabledDashed, [part], name);
    const sources = {
      iOS: await fs.readFile(new URL(`ios/Werewolf${file}Runtime.swift`, runtime), 'utf8'),
      Android: await fs.readFile(new URL(`android/Werewolf${file}Runtime.kt`, runtime), 'utf8'),
    };
    for (const [platform, source] of Object.entries(sources)) {
      for (const [state, bindings] of Object.entries(found.tokens.states)) {
        for (const [property, token] of Object.entries(bindings[part] ?? {})) {
          if (property === 'ring-width') {
            assert.deepEqual(token, { expr: 'outline-offset-focus-ring + outline-width-focus-ring' });
            assert.ok(source.includes('t.outlineOffsetFocusRing + t.outlineWidthFocusRing'), `${platform} ${name} ring width`);
          } else {
            assert.ok(source.includes(camel(token)), `${platform} ${name} ${state} ${part}.${property} = ${token}`);
          }
        }
      }
      assert.match(source, ringWhen, `${platform} ${name} halo`);
      assert.match(source, platform === 'iOS' ? /dashed: effectiveDisabled/ : /dashed = !enabled/, `${platform} ${name} dashed when disabled`);
      const border = source.slice(source.indexOf(platform === 'iOS' ? `var ${prefix}Border` : `val ${prefix}Border`));
      const order = ['colorBorderDanger', 'colorFocusRing', 'colorBorderControl'].map(token => border.indexOf(token));
      assert.ok(order.every((at, index) => at > 0 && (index === 0 || at > order[index - 1])), `${platform} ${name}: invalid, then focus, then hover`);
    }
  }
});

// SwiftUI strokes a continuous corner close to half the short side as a broken outline with a stray straight segment
// at each end (every 28pt sm field, with its 14pt radius). Themed shapes go through WerewolfRoundedRectangle, which
// draws such a corner circular.
test('iOS themed shapes use WerewolfRoundedRectangle, which turns circular near a pill', async () => {
  const iosGolden = new URL('ios/', golden);
  const runtime = new URL('../src/native/runtime/ios/', import.meta.url);
  const files = [
    ...(await fs.readdir(iosGolden)).map(name => new URL(name, iosGolden)),
    ...(await fs.readdir(runtime)).filter(name => name.endsWith('.swift')).map(name => new URL(name, runtime)),
  ];
  for (const file of files) {
    const source = await fs.readFile(file, 'utf8');
    assert.doesNotMatch(source, /(?<![A-Za-z])RoundedRectangle\(cornerRadius: [^\n]*, theme: /, file.pathname);
  }
  const theme = await fs.readFile(new URL('WerewolfTheme.swift', runtime), 'utf8');
  assert.match(theme, /let nearPill = radius >= short \* 0\.45\n\s+return RoundedRectangle\(cornerRadius: radius, style: nearPill \? \.circular : style\)/);
  assert.match(await read('ios/WerewolfSelect.swift'), /WerewolfRoundedRectangle\(cornerRadius: triggerBorderRadius \?\? 0, theme: t\)/);
});

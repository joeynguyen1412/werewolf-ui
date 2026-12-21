import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
const VERSION = '0.0.0-test';

const readSpec = (name) => JSON.parse(readFileSync(new URL(`../../../components/${name}.spec.json`, import.meta.url), 'utf8'));
const readRuntime = (platform, name) => readFileSync(new URL(`../src/native/runtime/${platform}/${name}`, import.meta.url), 'utf8');

function emit(name) {
  const ir = resolveSpec(readSpec(name), options);
  return {
    swift: emitSwift(ir, { version: VERSION }).content,
    kotlin: emitKotlin(ir, { version: VERSION }).content,
  };
}

test('MessageBubble puts the author before the forwarded note, draws the forward and pin icons and rises in', () => {
  const bubble = emit('message-bubble');

  assert.match(bubble.swift, /if let author, !grouped \{[\s\S]*?\n\s+\}\n\s+if forwarded \{\n\s+HStack\(spacing: t\.spacing2xs\) \{\n\s+werewolfIcons\.arrowForwardUp/);
  assert.match(bubble.kotlin, /if \(author != null && !grouped\) \{[\s\S]*?\n\s+\}\n\s+if \(forwarded\) \{\n\s+Row\([\s\S]*?imageVector = icons\.arrowForwardUp/);

  assert.match(bubble.swift, /if pinned \{\n\s+werewolfIcons\.pin[\s\S]*?\.accessibilityLabel\(labels\.pinned\)/);
  assert.doesNotMatch(bubble.swift, /Text\(labels\.pinned\)/);
  assert.match(bubble.kotlin, /imageVector = icons\.pin,\n\s+contentDescription = labels\.pinned,/);
  assert.doesNotMatch(bubble.kotlin, /WerewolfText\(labels\.pinned\)/);

  assert.match(bubble.swift, /case \.failed: return werewolfIcons\.alertCircle/);
  assert.match(bubble.kotlin, /WerewolfMessageBubbleStatus\.Failed -> icons\.alertCircle/);
  assert.match(JSON.stringify(readSpec('message-bubble').structure), /"glyph":"alert-circle","when":"status=failed"/);

  assert.match(bubble.swift, /\.offset\(y: appeared \|\| motion\.reduced \? 0 : t\.spacingSm\)/);
  assert.match(bubble.kotlin, /val settled = reduced \|\| LocalInspectionMode\.current/);
  assert.match(bubble.kotlin, /translationY = \(1f - appearAlpha\.value\) \* t\.spacingSm\.toPx\(\)/);
});

test('MessageBubble Android puts the press target outside the hit area, then the ring, then the press scale', () => {
  const bubble = emit('message-bubble');

  assert.match(bubble.kotlin, /\.toggleable\([\s\S]*?\n\s+\)\n\s+\.werewolfHitArea\(\)\n\s+\.werewolfFocusRing\(focused, chipShape\)\n\s+\.werewolfPressScale\(pressed\)/);
  assert.match(bubble.kotlin, /Modifier\.clickable\(role = Role\.Button, onClick = onRetry\)\.werewolfHitArea\(\)/);
});

test('MessageList lines the typing row up with the avatar column, sizes the dots box to one line and announces who is typing', () => {
  const list = emit('message-list');

  assert.match(list.swift, /HStack\(alignment: \.top, spacing: t\.spacingSm\) \{\n\s+if hasTypingAvatar \{\n\s+resolvedTypingAvatar\n\s+\.frame\(minWidth: t\.spacing2xl\)/);
  assert.match(list.swift, /WerewolfTypingDots\(spacing: t\.spacingXs, dotSize: t\.spacingXs \+ t\.spacing2xs\)\n\s+\.frame\(height: t\.lineHeightSm\)/);
  assert.match(list.swift, /UIAccessibility\.post\(notification: \.announcement, argument: words\)/);

  assert.match(list.kotlin, /Box\(modifier = Modifier\.widthIn\(min = t\.spacing2xl\), contentAlignment = Alignment\.TopCenter\)/);
  assert.match(list.kotlin, /WerewolfTypingDots\(modifier = Modifier\.height\(dotsHeight\), spacing = t\.spacingXs, dotSize = t\.spacingXs \+ t\.spacing2xs\)/);
  assert.match(list.kotlin, /liveRegion = LiveRegionMode\.Polite/);

  assert.match(readRuntime('ios', 'WerewolfChatRuntime.swift'), /\.frame\(width: dotSize \?\? theme\.spacingXs, height: dotSize \?\? theme\.spacingXs\)/);
  assert.match(readRuntime('android', 'WerewolfChatRuntime.kt'), /\.size\(dotSize \?: theme\.spacingXs\)/);
});

test('Composer raises the field, adds the accent glow and the wide ring while the text has focus, with 16pt icons', () => {
  const composer = emit('composer');

  assert.match(composer.swift, /isFocused \? t\.colorBackgroundRaised : t\.colorBackgroundWell/);
  assert.match(composer.swift, /isFocused && !effectiveDisabled \? t\.shadowGlowAccent : nil/);
  assert.match(composer.swift, /\.werewolfRing\(ringColor, width: ringWidth, in: rootShape\)/);
  assert.doesNotMatch(composer.swift, /sizeIconSm/);

  assert.doesNotMatch(composer.kotlin, /\.clip\(rootShape\)/);
  assert.match(composer.kotlin, /focused -> t\.colorBackgroundRaised/);
  assert.match(composer.kotlin, /\.werewolfBorder\(t\.borderWidth, animatedBorderColor, rootShape, dashed = !enabled\)/);
  assert.match(composer.kotlin, /\.werewolfRing\(ringColor, ringWidth, rootShape\)/);
  assert.doesNotMatch(composer.kotlin, /sizeIconSm/);
});

test('AttachmentPreview draws a 20pt type icon and a 16pt remove icon, and settles in previews', () => {
  const preview = emit('attachment-preview');

  assert.match(preview.swift, /private var iconWidth: CGFloat\? \{\n\s+\/\/ werewolf:property=icon\.width\n\s+return t\.sizeIconLg/);
  assert.match(preview.swift, /private var removeWidth: CGFloat\? \{\n\s+\/\/ werewolf:property=remove\.width\n\s+return t\.sizeIconMd/);
  assert.match(preview.kotlin, /var appeared by remember \{ mutableStateOf\(inspection\) \}/);
});

test('EmptyState caps the description at the md panel width and wraps the action row on Android', () => {
  const empty = emit('empty-state');

  assert.match(empty.swift, /private var descriptionMaxWidth: CGFloat\? \{\n\s+\/\/ werewolf:property=description\.max-width\n\s+return t\.sizePanelMd/);
  assert.match(empty.swift, /\.frame\(maxWidth: descriptionMaxWidth\)/);
  assert.match(empty.kotlin, /val descriptionMaxWidth = t\.sizePanelMd/);
  assert.match(empty.kotlin, /Box\(modifier = Modifier\.widthIn\(max = descriptionMaxWidth\)\)/);
  assert.match(empty.kotlin, /FlowRow\([\s\S]*?horizontalArrangement = Arrangement\.spacedBy\(actionsGap, Alignment\.CenterHorizontally\),\n\s+verticalArrangement = Arrangement\.spacedBy\(actionsGap\),/);
  assert.doesNotMatch(empty.swift, /WerewolfFlowLayout/);
});

test('GroupAvatar applies its root weight on iOS, which inherits the size around it', () => {
  const group = emit('group-avatar');

  assert.match(group.swift, /\.applying\(rootFontWeight\) \{ \$0\.werewolfFont\(\.sans, weight: WerewolfFonts\.weight\(forToken: \$1\)\) \}/);
});

test('The alert and status glyphs trace the outline icon set on both platforms, with its notice', () => {
  const ios = readRuntime('ios', 'WerewolfIcons.swift');
  const android = readRuntime('android', 'WerewolfIcons.kt');

  for (const source of [ios, android]) {
    assert.match(source, /Copyright \(c\) 2020-2026 Paweł Kuna/);
    assert.match(source, /Permission is hereby granted, free of charge/);
  }
  for (const glyph of ['checkDouble', 'alertTriangle', 'circleCheck', 'alertCircle', 'infoCircle', 'clock']) {
    assert.doesNotMatch(ios, new RegExp(`\\b${glyph}: Image = Image\\(systemName:`));
  }
  assert.match(ios, /path\.addArc\(tangent1End: left, tangent2End: right, radius: 1\.914\)/);
  assert.match(ios, /arrowForwardUp: Image = WerewolfTablerGlyph\.arrowForwardUp/);
  assert.match(ios, /pin: Image = WerewolfTablerGlyph\.image\(/);

  assert.match(android, /moveTo\(10\.363f, 3\.591f\)\n\s+lineToRelative\(-8\.106f, 13\.534f\)/);
  assert.match(android, /val arrowForwardUp: ImageVector = WerewolfIconDefaults\.arrowForwardUp/);
  assert.match(android, /val pin: ImageVector = WerewolfIconDefaults\.pin/);
});

test('Alert hides its icon on native with iconHidden, the counterpart of icon={null} on the web', () => {
  const alert = emit('alert');
  const spec = readSpec('alert');

  assert.deepEqual(spec.props.iconHidden, {
    type: 'boolean',
    default: false,
    platforms: ['ios', 'android'],
    description: spec.props.iconHidden.description,
  });
  assert.equal(spec.structure.root.children[0].when, '!iconHidden');
  assert.match(alert.swift, /iconHidden: Bool = false,/);
  assert.match(alert.swift, /if !iconHidden \{\n\s+HStack\(alignment: \.top\) \{\n\s+if let icon \{[\s\S]*?if icon == nil \{/);
  assert.match(alert.kotlin, /iconHidden: Boolean = false,/);
  assert.match(alert.kotlin, /if \(!iconHidden\) \{\n\s+Row\([\s\S]*?if \(icon != null\) \{[\s\S]*?if \(icon == null\) \{/);
});

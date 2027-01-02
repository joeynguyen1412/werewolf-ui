import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build, readSeed } from '../src/build.mjs';
import { readBuiltTokens } from '../src/read.mjs';
import { deriveTouchOverrides } from '../src/derive.mjs';
import { colorNamespaces, bridges, tailwindCss, splitShadow, GLASS_DROP } from '../src/tailwind.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-tw-'));
const seedPath = path.join(dir, 'seed.json');
fs.writeFileSync(seedPath, fs.readFileSync(path.join(ROOT, 'tokens/fixtures/seed.violet.json')));
const out = await build({ seedPath, out: path.join(dir, 'out') });
const json = (mode) => readBuiltTokens(path.join(out, 'json'), { theme: mode }).tokens;
const dark = json('dark');
const light = json('light');
const names = Object.keys(dark);
const touch = deriveTouchOverrides(readSeed(seedPath));
const css = fs.readFileSync(path.join(out, 'web/tailwind.css'), 'utf8');
const blockOf = (selector) => {
  const start = css.indexOf(`${selector} {`);
  assert.ok(start > -1, `missing block ${selector}`);
  return css.slice(start, css.indexOf('\n}', start));
};

test('build writes web/tailwind.css from the same tokens as werewolf.css', () => {
  assert.equal(css, tailwindCss({ dark, light, touch }));
  assert.ok(!css.includes('_derived'), 'internal tokens leaked');
});

test('every color token is reachable through a utility; hover and pressed overlays only through overlay-*, gloss layers only through gloss-on-*, material colors only through material-*', () => {
  const reachable = new Set(Object.values(colorNamespaces(names)).flat().map((t) => `color-${t}`));
  const colors = names.filter((n) => n.startsWith('color-'));
  const unreachable = colors.filter((n) => !reachable.has(n)).sort();
  const layers = colors.filter((n) => /^color-overlay-(hover|pressed)/.test(n)).sort();
  const material = colors.filter((n) => /material/.test(n)).sort();
  const bevel = ['color-overlay-highlight-on-raised', 'color-overlay-shade-on-raised'];
  const gloss = colors.filter((n) => /^color-overlay-(highlight|shade)-on-/.test(n) && !material.includes(n) && !bevel.includes(n)).sort();
  assert.equal(layers.length, 12); // generic hover and pressed, plus hover and pressed on accent, danger, success, warning, info
  assert.equal(gloss.length, 4); // highlight and shade on accent and danger
  assert.equal(material.length, 7); // five fills (thin, thick, refract, clear, chrome), the edge and the top highlight
  for (const n of material) assert.ok(/@utility material-thin \{[^}]*/.test(css) && css.includes(`var(--${n})`), `${n} unused by material-*`);
  assert.deepEqual(unreachable, [...layers, ...gloss, ...bevel, ...material].sort());
  assert.deepEqual(names.filter((n) => /^color-chart-\d+$/.test(n)), Array.from({ length: 8 }, (_, i) => `color-chart-${i + 1}`));
  const chart = Array.from({ length: 8 }, (_, i) => `chart-${i + 1}`);
  for (const ns of ['background-color', 'fill', 'stroke']) {
    for (const name of chart) assert.ok(colorNamespaces(names)[ns].includes(name), `${ns} cannot use ${name}`);
  }
  // Each overlay keeps material-rim, gloss and surface-gradient under it, so hovering never flattens them.
  for (const n of layers) {
    const u = n.slice('color-'.length);
    assert.ok(css.includes(`@utility ${u} {\n  --werewolf-overlay: var(--${n});\n  background-image: linear-gradient(var(--werewolf-overlay), var(--werewolf-overlay)), var(--werewolf-material-rim, none), var(--werewolf-gloss, none), var(--werewolf-surface-gradient, none);\n  background-origin: border-box;\n  background-repeat: no-repeat;\n}`), `missing @utility ${u}`);
  }
  // Transparent until an overlay-* class sets it, and never inherited from a hovered parent.
  assert.ok(css.includes('@property --werewolf-overlay {\n  syntax: "<color>";\n  inherits: false;\n  initial-value: transparent;\n}'), 'missing @property --werewolf-overlay');
  for (const s of ['accent', 'danger']) {
    assert.ok(css.includes(`@utility gloss-on-${s} {
  --werewolf-gloss: linear-gradient(transparent 55%, rgb(255 255 255 / 0.14));
  --tw-inset-shadow: inset 0 var(--border-width) 0 rgb(255 255 255 / 0.28), inset 0 calc(var(--border-width) * 2) calc(var(--border-width) * 2) calc(var(--border-width) * -1) rgb(255 255 255 / 0.1), inset 0 calc(var(--border-width) * -1) 0 rgb(255 255 255 / 0.3), inset 0 calc(var(--border-width) * -3) calc(var(--border-width) * 4) calc(var(--border-width) * -2) rgb(255 255 255 / 0.22), inset 0 0 0 var(--border-width) rgb(255 255 255 / 0.14);
  --werewolf-shadow-edge: 0 0 #0000;
  background-image: linear-gradient(var(--werewolf-overlay), var(--werewolf-overlay)), var(--werewolf-gloss);
  background-origin: border-box;
}`), `missing @utility gloss-on-${s}`);
  }
  assert.ok(!/gloss-on-raised/.test(css), 'the raised bevel must not make a gloss utility');
  assert.ok(css.includes(`@utility bevel-raised {
  --werewolf-gloss: linear-gradient(var(--color-overlay-highlight-on-raised), transparent 25%, transparent 75%, var(--color-overlay-shade-on-raised));
  --tw-inset-shadow: inset 0 var(--border-width) 0 color-mix(in srgb, var(--color-overlay-highlight-on-raised) 35%, transparent), inset 0 calc(var(--border-width) * -1) 0 color-mix(in srgb, var(--color-overlay-shade-on-raised) 35%, transparent);
  --werewolf-shadow-edge: 0 0 #0000;
  background-image: linear-gradient(var(--werewolf-overlay), var(--werewolf-overlay)), var(--werewolf-gloss);
}`), 'missing @utility bevel-raised');
  // Not inherited: a child with an overlay must not pick up its glossy parent's sheen.
  assert.ok(css.includes('@property --werewolf-gloss {\n  syntax: "*";\n  inherits: false;\n}'), 'missing @property --werewolf-gloss');
  for (const t of reachable) assert.ok(names.includes(t), `namespace points at unknown token ${t}`);
});

test('spacing tokens reach padding, margin, gap, space and inset, but not widths', () => {
  const tw = bridges(names).map(([v]) => v);
  for (const step of ['2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl']) {
    for (const ns of ['padding', 'margin', 'gap', 'space', 'inset']) assert.ok(tw.includes(`--${ns}-${step}`), `--${ns}-${step}`);
  }
  // --spacing-* would also feed w-*, max-w-*: max-w-md must stay the container width.
  assert.ok(!tw.some((v) => v.startsWith('--spacing-')), 'spacing tokens leaked into --spacing-*');
});

test('focus ring is one utility built from the focus ring tokens', () => {
  assert.match(css, /@utility focus-ring \{\n {2}--tw-outline-style: solid;\n {2}outline: var\(--outline-width-focus-ring\) solid var\(--color-focus-ring\);\n {2}outline-offset: var\(--outline-offset-focus-ring\);/);
  assert.match(css, /@utility code-inline \{\n {2}font-family: var\(--font-family-mono\);\n {2}font-size: 0\.9em;/);
});

test('each utility only sees tokens made for its property', () => {
  const ns = colorNamespaces(names);
  assert.ok(ns['background-color'].every((t) => !/^(text|icon|border)-/.test(t) && !/^overlay-(hover|pressed|highlight|shade)/.test(t)), 'bg-* exposes a non-fill token');
  assert.ok(ns['text-color'].every((t) => /^(text|icon)-/.test(t)), 'text-* exposes a non-text token');
  assert.ok(ns['border-color'].every((t) => t === 'border' || t.startsWith('border-') || t === 'focus-ring'), 'border-* exposes a non-border token');
  assert.deepEqual(ns['outline-color'], ['focus-ring']);
  // Shadowed layers draw their edge with ring-1 ring-border (DESIGN.md 15 rule 9).
  assert.ok(ns['ring-color'].includes('border'), 'ring-border missing');
  // The material colors are only drawn through the material-* utilities.
  assert.ok(Object.values(ns).flat().every((t) => !/material/.test(t)), 'a material color leaked into a color utility');
  // ring-accent marks a picked tile, such as a RadioGroup card (DECISIONS 2026-10-20); no other fill is a ring color.
  assert.ok(ns['ring-color'].every((t) => t === 'border' || t.startsWith('border-') || t === 'focus-ring' || t === 'accent'), 'ring-* exposes a non-border token');
  assert.ok(ns['ring-color'].includes('accent'), 'ring-accent missing');
  // Solids and soft fills are both fills, under different names: bg-red is the solid, bg-background-red the soft fill.
  assert.ok(ns['background-color'].includes('red') && ns['background-color'].includes('background-red'));
});

test('Tailwind defaults that Werewolf replaces are cleared', () => {
  const theme = blockOf('@theme');
  for (const ns of ['color', 'font', 'font-weight', 'text', 'radius', 'shadow', 'ease', 'blur']) {
    assert.ok(theme.includes(`--${ns}-*: initial;`), `--${ns}-* not cleared`);
  }
});

test('bridges point at existing tokens only', () => {
  for (const [tw, token] of bridges(names)) {
    assert.ok(names.includes(token), `${tw} -> unknown token ${token}`);
    assert.ok(css.includes(`${tw}: var(--${token});`), `${tw} missing from output`);
  }
  const twNames = bridges(names).map(([tw]) => tw);
  for (const n of ['--text-heading-1', '--text-body', '--text-md', '--font-sans', '--height-element-md', '--default-border-width']) {
    assert.ok(twNames.includes(n), `missing bridge ${n}`);
  }
});

test('shared tokens once in :root, colors and mode-dependent tokens in both theme blocks', () => {
  const root = blockOf(':root');
  const d = blockOf(':root, [data-theme="dark"]');
  const l = blockOf('[data-theme="light"]');
  assert.match(d, /color-scheme: dark;/);
  assert.match(l, /color-scheme: light;/);
  for (const n of names) {
    const shared = !n.startsWith('color-') && dark[n] === light[n];
    if (shared) {
      assert.ok(root.includes(`--${n}: ${dark[n]};`), `:root missing ${n}`);
      assert.ok(!d.includes(`--${n}:`) && !l.includes(`--${n}:`), `${n} must not be re-declared in a theme block`);
    } else {
      assert.ok(d.includes(`--${n}: ${dark[n]};`), `dark block missing ${n}`);
      assert.ok(l.includes(`--${n}: ${light[n]};`), `light block missing ${n}`);
    }
  }
  for (const n of names.filter((x) => x.startsWith('color-'))) assert.ok(l.includes(`--${n}:`), `light block missing color ${n}`);
});

test('touch block comes last and no theme block can undo it', () => {
  const at = css.indexOf('@media (pointer: coarse) {');
  assert.ok(at > css.indexOf('[data-theme="light"] {'), 'touch block must follow the theme blocks');
  const media = css.slice(at, css.indexOf('\n}', css.indexOf('\n  }', at)) + 2);
  assert.ok(Object.keys(touch).length >= 4);
  for (const [n, v] of Object.entries(touch)) {
    assert.ok(media.includes(`--${n}: ${v};`), `touch block missing --${n}`);
    for (const sel of [':root, [data-theme="dark"]', '[data-theme="light"]']) {
      assert.ok(!blockOf(sel).includes(`--${n}:`), `${sel} re-declares --${n}`);
    }
  }
  assert.throws(() => tailwindCss({ dark, light, touch: { 'color-accent': '#000000' } }), /must be a shared non-color token/);
});

test('w-element-* and size-element-* match h-element-* on mouse and grow with it on touch', () => {
  const inline = blockOf('@theme inline');
  const media = css.slice(css.indexOf('@media (pointer: coarse) {'));
  const valueIn = (block, v) => block.match(new RegExp(`\\n\\s*${v}: ([^;]+);`))?.[1];
  const resolve = (v, coarse) => (coarse && valueIn(media, v)) || valueIn(blockOf(':root'), v);
  const steps = { sm: ['28px', '28px'], md: ['32px', '36px'], lg: ['36px', '44px'], xl: ['44px', '48px'] }; // [mouse, touch]
  for (const [s, [mouse, touchPx]] of Object.entries(steps)) {
    const h = valueIn(inline, `--height-element-${s}`);
    assert.equal(valueIn(inline, `--width-element-${s}`), h, `--width-element-${s} differs from --height-element-${s}`);
    assert.equal(h, `var(--size-element-${s})`);
    assert.equal(valueIn(blockOf('@theme'), `--size-element-${s}`), mouse, `size-element-${s} utility missing`);
    assert.equal(resolve(`--size-element-${s}`, false), mouse, `${s} on mouse`);
    assert.equal(resolve(`--size-element-${s}`, true), touchPx, `${s} on touch`);
  }
  // The coarse-pointer block raises md, lg and xl, so every class that reads them (h-, w-, size-element-*) grows too.
  assert.equal(touch['size-element-md'], '36px');
  assert.equal(touch['size-element-lg'], '44px');
  assert.equal(touch['size-element-xl'], '48px');
  // Nothing below 28px: no xs element size in any namespace.
  assert.ok(!/element-xs/.test(css), 'an element-xs size leaked into tailwind.css');
});

test('a light map missing a token fails loudly', () => {
  const { 'color-accent': _, ...partial } = light;
  assert.throws(() => tailwindCss({ dark, light: partial }), /light mode is missing color-accent/);
});

test('duration-loop times the pulse loop and is not a transition duration', () => {
  assert.equal(dark['duration-loop'], '2000ms');
  const theme = blockOf('@theme inline');
  assert.match(theme, /--animate-pulse: pulse var\(--duration-loop\) ease-in-out infinite;/);
  assert.ok(!theme.includes('--transition-duration-loop'), 'duration-loop must not become a duration-* transition class');
  assert.ok(bridges(names).every(([, token]) => token !== 'duration-loop'));
});

test('shadow-low/med/high follow the theme and split off the dark edge, which a layer can replace', () => {
  // Not in @theme: Tailwind would copy one value into the utility for both themes.
  assert.ok(!/--shadow-(low|med|high):/.test(blockOf('@theme')), 'shadow tokens must not be @theme values');
  const darkBlock = blockOf(':root, [data-theme="dark"]');
  const lightBlock = blockOf('[data-theme="light"]');
  for (const l of ['low', 'med', 'high']) {
    const d = splitShadow(dark[`shadow-${l}`]), li = splitShadow(light[`shadow-${l}`]);
    assert.ok(darkBlock.includes(`--werewolf-shadow-${l}: ${d.drop};`), `dark drop ${l}`);
    assert.ok(lightBlock.includes(`--werewolf-shadow-${l}: ${li.drop};`), `light drop ${l}`);
    assert.ok(!d.drop.includes('inset'), 'the drop layers carry no edge');
    assert.equal(`${d.drop}, ${d.edge}`, dark[`shadow-${l}`], 'drop + edge is the whole token');
    assert.equal(li.drop, light[`shadow-${l}`], 'light is the token as it is');
    assert.ok(css.includes(`@utility shadow-${l} {
  --tw-shadow: var(--werewolf-shadow-${l}), var(--werewolf-shadow-edge, var(--werewolf-shadow-edge-default));`), `missing @utility shadow-${l}`);
  }
  assert.ok(darkBlock.includes(`--werewolf-shadow-edge-default: ${splitShadow(dark['shadow-med']).edge};`));
  assert.ok(darkBlock.includes('--werewolf-shadow-edge-default: inset '), 'dark edge is an inset layer');
  assert.ok(lightBlock.includes('--werewolf-shadow-edge-default: 0 0 #0000;'), 'light has no edge');
  assert.ok(css.includes('@property --werewolf-shadow-edge {\n  syntax: "*";\n  inherits: false;\n}'));
  assert.deepEqual(splitShadow('0 1px 2px rgb(0 0 0 / 0.5), inset 0 1px 0 #fff'), { drop: '0 1px 2px rgb(0 0 0 / 0.5)', edge: 'inset 0 1px 0 #fff' });
});

test('material-even-edge gives a round glass control one edge color, and the fallbacks still hide it', () => {
  const start = css.indexOf('@utility material-even-edge {');
  assert.ok(start >= 0, 'material-even-edge missing');
  const body = css.slice(start, css.indexOf('\n}\n', start));
  assert.ok(body.includes('--werewolf-material-top-edge: var(--color-border-material-edge);'));
  // Not inherited, so a glass child of an even-edged control keeps its lighter top.
  assert.match(css, /@property --werewolf-material-top-edge \{\n {2}syntax: "\*";\n {2}inherits: false;\n\}/);
  const thin = css.slice(css.indexOf('@utility material-thin {'), css.indexOf('\n}\n', css.indexOf('@utility material-thin {')));
  assert.equal(thin.split('border-top-color: transparent;').length - 1, 3, 'solid fallbacks hide the top edge whatever the hook says');
  assert.ok(thin.includes('border-top-color: CanvasText;'), 'forced colors paint the top edge');
});

test('material utilities: fill, blur and saturation, highlights, and every fallback', () => {
  for (const level of ['thin', 'thick', 'refract', 'clear']) {
    const start = css.indexOf(`@utility material-${level} {`);
    assert.ok(start >= 0, `material-${level} missing`);
    const body = css.slice(start, css.indexOf('\n}\n', start));
    const filter = `blur(var(--blur-material-${level})) saturate(var(--saturate-material-${level}))`;
    assert.ok(body.includes(`background-color: var(--color-background-material-${level});`), `${level}: fill`);
    // A real border around the glass, lighter on top; no inner highlight.
    assert.ok(body.includes('  border: var(--border-width) solid var(--color-border-material-edge);'), `${level}: real border`);
    assert.ok(body.includes('  border-top-color: var(--werewolf-material-top-edge, var(--color-overlay-highlight-on-material));'), `${level}: lighter top border`);
    assert.ok(body.includes('  --tw-inset-shadow: 0 0 #0000;'), `${level}: no inner highlight`);
    assert.ok(body.includes(`-webkit-backdrop-filter: ${filter};`) && body.includes(`  backdrop-filter: ${filter};`), `${level}: backdrop filter`);
    assert.ok(body.includes('var(--color-overlay-highlight-on-material)') && body.includes('var(--color-border-material-edge)'), `${level}: highlights`);
    const solid = level === 'thin' ? 'background-surface' : 'background-raised';
    assert.ok(body.includes('@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))'), `${level}: @supports fallback`);
    assert.ok(body.includes('@media (prefers-reduced-transparency: reduce)'), `${level}: reduced transparency`);
    assert.ok(body.includes('@media (prefers-contrast: more)'), `${level}: more contrast`);
    assert.equal(body.split(`background-color: var(--color-${solid});`).length - 1, 3, `${level}: solid ${solid} in all three fallbacks`);
    assert.equal(body.split('border-color: transparent;').length - 1, 3, `${level}: border hidden only in the solid fallbacks`);
    // The level draws its own edge, so it drops the dark shadow edge; the solid fallbacks (no highlights) hand it back.
    assert.ok(body.includes('\n  --werewolf-shadow-edge: 0 0 #0000;'), `${level}: drops the shadow edge`);
    assert.equal(body.split('--werewolf-shadow-edge: initial;').length - 1, 3, `${level}: shadow edge back in all three solid fallbacks`);
    assert.match(body, /@media \(forced-colors: active\) \{\n {4}background-color: Canvas;[\s\S]*border-color: CanvasText;/, `${level}: forced colors`);
    assert.ok(!/\/\d/.test(body.replace(/\/\*[\s\S]*?\*\//g, '')), `${level}: no slash alpha`);
    // Refraction never comes from @supports url(): only material-refract, material-clear and material-chrome have it, only under the root attribute.
    assert.equal(body.includes('--werewolf-refract-filter'), level === 'refract' || level === 'clear', `${level}: refraction filter`);
    assert.ok(!/@supports[^{]*url\(/.test(body), `${level}: refraction must not be gated on @supports url()`);
  }
  for (const level of ['refract', 'clear', 'chrome']) {
    const body = css.slice(css.indexOf(`@utility material-${level} {`));
    assert.match(body, /:root\[data-material-refract\] & \{\n\s*backdrop-filter: blur\(var\(--blur-material-\w+\)\) var\(--werewolf-refract-filter\) (?:brightness\(var\(--werewolf-glass-gain, 1\)\) )?saturate/);
  }
  assert.ok(css.includes('@property --werewolf-refract-filter {'), 'refraction filter property');
  assert.ok(css.includes('@property --werewolf-material-rim {'), 'material rim property');
  assert.ok(!/gloss-on-material/.test(css), 'material highlight must not make a gloss utility');
});

test('no opacity-material tokens: the alpha is baked into the material colors', () => {
  assert.ok(!names.some((n) => n.startsWith('opacity-material')), 'opacity-material-* must not ship');
  assert.ok(!css.includes('--opacity-material'), 'opacity-material-* in tailwind.css');
});

test('shadow-inset is a recessed rail: its own variable per mode, no drop layer, no dark edge, and no drop-shadow utility', () => {
  const darkBlock = blockOf(':root, [data-theme="dark"]');
  const lightBlock = blockOf('[data-theme="light"]');
  assert.ok(darkBlock.includes(`--werewolf-shadow-inset: ${dark['shadow-inset']};`), 'dark rail');
  assert.ok(lightBlock.includes(`--werewolf-shadow-inset: ${light['shadow-inset']};`), 'light rail');
  assert.ok(dark['shadow-inset'].startsWith('inset ') && !dark['shadow-inset'].includes(','), 'dark rail is one inset layer');
  assert.ok(light['shadow-inset'].startsWith('inset ') && !light['shadow-inset'].includes(','), 'light rail is one inset layer');
  assert.ok(!darkBlock.includes('--werewolf-shadow-inset: 0 0 #0000') && !/--werewolf-shadow-edge-default: inset 0px 1px 3px/.test(darkBlock), 'the rail is never the shared edge');
  assert.ok(css.includes('@utility shadow-inset {\n  --tw-inset-shadow: var(--werewolf-shadow-inset);'), 'missing @utility shadow-inset');
  const body = css.slice(css.indexOf('@utility shadow-inset {'), css.indexOf('}', css.indexOf('@utility shadow-inset {')));
  assert.ok(!body.includes('--werewolf-shadow-edge'), 'shadow-inset takes no edge');
  assert.ok(body.includes('var(--tw-ring-shadow'), 'shadow-inset sits with a ring or the focus gap');
  assert.ok(!css.includes('@utility drop-shadow-inset'), 'an inset rail has no SVG drop shadow');
  assert.ok(!css.includes('--werewolf-drop-shadow-inset'), 'an inset rail has no SVG drop shadow variable');
});

test('the glass drop: faint under all light chrome glass, and in dark only where a control asks for it', () => {
  const darkBlock = blockOf(':root, [data-theme="dark"]');
  const lightBlock = blockOf('[data-theme="light"]');
  assert.ok(darkBlock.includes('--werewolf-glass-drop: transparent;'), 'dark bars and pills float with no drop');
  assert.ok(darkBlock.includes(`--werewolf-glass-drop-control: rgb(0 0 0 / ${GLASS_DROP.darkControl});`), 'dark control drop');
  assert.ok(lightBlock.includes(`--werewolf-glass-drop: rgb(0 0 0 / ${GLASS_DROP.light});`), 'light drop');
  assert.ok(lightBlock.includes(`--werewolf-glass-drop-control: rgb(0 0 0 / ${GLASS_DROP.light});`), 'light control drop');
  const start = css.indexOf('@utility material-chrome {');
  const body = css.slice(start, css.indexOf('\n}', start));
  assert.ok(body.includes(`0 ${GLASS_DROP.y}px ${GLASS_DROP.blur}px var(--werewolf-glass-drop, transparent)`), 'chrome drop layer');
  assert.ok(!body.includes('glass-drop-control'), 'material-chrome alone never takes the control drop');
});

test('transition-control fades colors, shadow, press scale and the overlay, never the focus ring', () => {
  const start = css.indexOf('@utility transition-control {');
  assert.ok(start > -1, 'missing @utility transition-control');
  const body = css.slice(start, css.indexOf('\n}', start));
  const properties = body.match(/transition-property: ([^;]+);/)[1].split(', ');
  assert.deepEqual(properties, ['color', 'background-color', 'border-color', 'box-shadow', 'scale', '--werewolf-overlay']);
  assert.ok(!properties.includes('outline-color') && !properties.includes('all'), 'the focus ring must show at once');
  // duration-* and ease-* classes still win; alone it is duration-fast with ease-standard.
  assert.match(body, /transition-duration: var\(--tw-duration, var\(--duration-fast\)\);/);
  assert.match(body, /transition-timing-function: var\(--tw-ease, var\(--ease-standard\)\);/);
  // The overlay layer stays painted at rest, so leaving with the pointer fades it out instead of dropping it.
  assert.match(body, /background-image: linear-gradient\(var\(--werewolf-overlay\), var\(--werewolf-overlay\)\), var\(--werewolf-material-rim, none\), var\(--werewolf-gloss, none\), var\(--werewolf-surface-gradient, none\);/);
});

test('exits leave with ease-exit, one step faster than they came, and only fade under reduced motion', () => {
  const exits = { fade: 'fast', scale: 'fast', 'slide-top': 'medium', 'slide-right': 'medium', 'slide-bottom': 'medium', 'slide-left': 'medium', collapse: 'medium' };
  for (const [name, duration] of Object.entries(exits)) {
    const start = css.indexOf(`@utility animate-exit-${name} {`);
    assert.ok(start > -1, `missing @utility animate-exit-${name}`);
    const body = css.slice(start, css.indexOf('\n}', start));
    assert.ok(body.includes(`animation: werewolf-exit-${name} var(--duration-${duration}) var(--ease-exit) forwards;`), name);
    assert.ok(css.includes(`@keyframes werewolf-exit-${name} {`), `missing keyframes ${name}`);
    if (name !== 'fade') assert.match(body, /@media \(prefers-reduced-motion: reduce\) \{\n {4}animation-name: werewolf-exit-fade;/, name);
  }
  // A collapsing panel animates its height down from auto, and only fades where the browser can't.
  const collapse = css.slice(css.indexOf('@utility animate-exit-collapse {'));
  assert.match(collapse, /interpolate-size: allow-keywords;/);
  assert.match(collapse, /@supports not \(interpolate-size: allow-keywords\) \{\n {4}animation-name: werewolf-exit-fade;/);
  // Every exit ends fully transparent, except the spring exit of a bottom Sheet, which ends fully off its edge like the
  // iOS system sheet; nothing shrinks to nothing (no scale below 0.95).
  for (const [, name, body] of css.matchAll(/@keyframes werewolf-exit-([a-z-]+) \{\n {2}to \{\n([^}]*)\}/g)) {
    assert.match(body, name === 'spring-bottom' ? /translate: 0 100%;/ : /opacity: 0;/, name);
  }
  assert.ok(!/scale: 0(?:\.[0-8]\d*)?;/.test(css), 'an exit must not scale below 0.95');
});

test('icon-check-draw strokes the last path, completes on data-copied, and is fully drawn under reduced motion', () => {
  const start = css.indexOf('@utility icon-check-draw {');
  assert.ok(start > -1, 'missing @utility icon-check-draw');
  const body = css.slice(start, css.indexOf('@utility icon-leave-scale {', start));
  assert.match(body, /stroke-dasharray: 22;/);
  assert.match(body, /stroke-dashoffset: 22;/);
  assert.match(body, /transition-delay: var\(--duration-fast\);/);
  assert.match(body, /&\[data-copied\] path:last-of-type \{\n {4}stroke-dashoffset: 0;\n {4}transition-duration: var\(--duration-medium\);/);
  assert.match(body, /@media \(prefers-reduced-motion: reduce\) \{/);
  assert.match(body, /transition-property: none;/);
  assert.ok(!body.includes('transition: all'));
  const scale = css.slice(css.indexOf('@utility icon-leave-scale {'), css.indexOf('}', css.indexOf('@utility icon-leave-scale {')));
  assert.match(scale, /scale: 0\.95;/);
});

test('the spring exits of a bottom Sheet run on duration-spring and ease-spring, and only fade under reduced motion', () => {
  for (const name of ['spring-bottom', 'spring-fade']) {
    const start = css.indexOf(`@utility animate-exit-${name} {`);
    assert.ok(start > -1, `missing @utility animate-exit-${name}`);
    const body = css.slice(start, css.indexOf('\n}', start));
    assert.ok(body.includes(`animation: werewolf-exit-${name} var(--duration-spring) var(--ease-spring) forwards;`), name);
    assert.match(body, /@media \(prefers-reduced-motion: reduce\) \{\n {4}animation: werewolf-exit-fade var\(--duration-medium\) var\(--ease-exit\) forwards;/, name);
  }
  assert.match(css, /@keyframes werewolf-exit-spring-bottom \{\n {2}to \{\n {4}translate: 0 100%;\n {2}\}/);
  assert.match(css, /@keyframes werewolf-exit-spring-fade \{\n {2}to \{\n {4}opacity: 0;\n {2}\}/);
});

test('soft chart roles are background and SVG fill utilities, never text or stroke colors', () => {
  const ns = colorNamespaces(names);
  for (let i = 1; i <= 8; i++) {
    const role = `background-chart-${i}`;
    assert.ok(ns['background-color'].includes(role));
    assert.ok(ns.fill.includes(role));
    assert.ok(!ns['text-color'].includes(role));
    assert.ok(!ns.stroke.includes(role));
  }
});

test('SVG shadow utilities reuse each mode low shadow drop layers without box-only inset edges', async () => {
  const { dropShadowFilter } = await import('../src/tailwind.mjs');
  assert.equal(dropShadowFilter(dark['shadow-low']), 'drop-shadow(0px 1px 3px #00000066)');
  assert.equal(dropShadowFilter(light['shadow-low']), 'drop-shadow(0px 1px 2px #0000000f) drop-shadow(0px 1px 3px #0000001a)');
  assert.match(css, /@utility drop-shadow-low \{\n  filter: var\(--werewolf-drop-shadow-low\);\n\}/);
  assert.equal(dropShadowFilter('0px 1px 2px 0px rgba(0, 0, 0, 0.1), inset 0px 1px 0px 0px #ffffff1a'), 'drop-shadow(0px 1px 2px rgba(0, 0, 0, 0.1))');
});


import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The compile gate needs Xcode and an Android SDK, which most machines that change the generator do not have, so
// these checks catch the mistakes that only a compiler reported before: Kotlin overloads that share one signature,
// gallery names that are not imported, and Swift arguments out of declaration order.

const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));
const iosRoot = path.join(repoRoot, 'packages/cli/consumers/native/ios');
const androidRoot = path.join(repoRoot, 'packages/cli/consumers/native/android/src/main/kotlin/dev/werewolfui');

// Returns the text between the parenthesis at `open` and its match, skipping strings and nested brackets.
export function balanced(source, open) {
  let depth = 0;
  for (let index = open; index < source.length; index += 1) {
    const char = source[index];
    if (char === '"') {
      index += 1;
      while (index < source.length && source[index] !== '"') index += source[index] === '\\' ? 2 : 1;
      continue;
    }
    if (char === '(' || char === '[' || char === '{') depth += 1;
    if (char === ')' || char === ']' || char === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(open + 1, index);
    }
  }
  return null;
}

// Splits on commas that are not inside brackets, strings or a lambda type's arrow.
export function topLevel(list) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < list.length; index += 1) {
    const char = list[index];
    if (char === '"') {
      index += 1;
      while (index < list.length && list[index] !== '"') index += list[index] === '\\' ? 2 : 1;
      continue;
    }
    if ('([{<'.includes(char)) depth += 1;
    else if (')]}'.includes(char) || (char === '>' && list[index - 1] !== '-')) depth -= 1;
    else if (char === ',' && depth === 0) {
      parts.push(list.slice(start, index));
      start = index + 1;
    }
  }
  parts.push(list.slice(start));
  return parts.map((part) => part.trim()).filter(Boolean);
}

export function kotlinOverloadConflicts(source) {
  const seen = new Map();
  const conflicts = [];
  for (const match of source.matchAll(/^(?:private |internal )?fun (Werewolf\w+)\(/gm)) {
    const list = balanced(source, match.index + match[0].length - 1);
    const types = topLevel(list).map((param) => {
      const colon = param.indexOf(':');
      const rest = param.slice(colon + 1);
      const equals = topLevel(rest.replace(/ = /, '\u0000')).join(',').split('\u0000')[0];
      return equals.replace(/\s+/g, '');
    });
    const key = `${match[1]}(${types.join(',')})`;
    if (seen.has(key)) conflicts.push(key);
    seen.set(key, true);
  }
  return conflicts;
}

export function swiftInitLabels(source) {
  const inits = [];
  for (const match of source.matchAll(/public init(?:<[^>]*>)?\(/g)) {
    const list = balanced(source, match.index + match[0].length - 1);
    inits.push(topLevel(list).map((param) => param.replace(/^@\w+\s+/, '').split(':')[0].trim().split(/\s+/)[0]));
  }
  return inits;
}

export function swiftCalls(source, typeName) {
  const calls = [];
  for (const match of source.matchAll(new RegExp(`\\b${typeName}\\(`, 'g'))) {
    const list = balanced(source, match.index + match[0].length - 1);
    if (list === null) continue;
    const labels = topLevel(list).map((argument) => /^(\w+)\s*:/.exec(argument)?.[1]).filter(Boolean);
    const line = source.slice(0, match.index).split('\n').length;
    calls.push({ line, labels });
  }
  return calls;
}

const inOrder = (labels, declared) => {
  let at = -1;
  for (const label of labels) {
    const next = declared.indexOf(label, at + 1);
    if (next === -1) return false;
    at = next;
  }
  return true;
};

test('balanced and topLevel read nested calls, strings and lambda types', () => {
  const source = 'f(a: (Float) -> Unit = {}, b: String = "x, (y)", c: List<Pair<Int, Int>>)';
  assert.equal(balanced(source, 1), 'a: (Float) -> Unit = {}, b: String = "x, (y)", c: List<Pair<Int, Int>>');
  assert.deepEqual(topLevel(balanced(source, 1)), ['a: (Float) -> Unit = {}', 'b: String = "x, (y)"', 'c: List<Pair<Int, Int>>']);
});

test('two Kotlin overloads that differ only in parameter names are a conflict', () => {
  const source = [
    'fun WerewolfCounter(value: Float, onValueChange: (Float) -> Unit, modifier: Modifier = Modifier) {}',
    'fun WerewolfCounter(defaultValue: Float = 0f, onValueChange: (Float) -> Unit = {}, modifier: Modifier = Modifier) {}',
    'fun WerewolfCounter(defaultValue: Float = 0f, modifier: Modifier = Modifier, onValueChange: (Float) -> Unit = {}) {}',
  ].join('\n');
  assert.deepEqual(kotlinOverloadConflicts(source), ['WerewolfCounter(Float,(Float)->Unit,Modifier)']);
});

test('a Swift call with its labels out of declaration order is found', () => {
  const declared = swiftInitLabels('public init(\n  isPresented: Binding<Bool>,\n  title: String,\n  description: AnyView? = nil,\n  size: Size = .md,\n  @ViewBuilder content: () -> C\n) {}');
  assert.deepEqual(declared, [['isPresented', 'title', 'description', 'size', 'content']]);
  const [call] = swiftCalls('WerewolfSheet(isPresented: $open, title: "A", size: .sm, description: AnyView(Text("B"))) { Text("C") }', 'WerewolfSheet');
  assert.deepEqual(call.labels, ['isPresented', 'title', 'size', 'description']);
  assert.equal(inOrder(call.labels, declared[0]), false);
});

test('no generated Kotlin component declares two overloads with the same parameter types', async () => {
  const files = (await readdir(androidRoot)).filter((name) => name.endsWith('.kt'));
  assert.ok(files.length > 0);
  for (const name of files) {
    const conflicts = kotlinOverloadConflicts(await readFile(path.join(androidRoot, name), 'utf8'));
    assert.deepEqual(conflicts, [], `${name}: conflicting overloads ${conflicts.join('; ')}`);
  }
});

test('the Android gallery imports every generated component it uses', async () => {
  const defined = new Set();
  for (const name of (await readdir(androidRoot)).filter((file) => file.endsWith('.kt'))) {
    const source = await readFile(path.join(androidRoot, name), 'utf8');
    for (const match of source.matchAll(/^(?:fun|(?:data |enum )?class|object) (Werewolf\w+)/gm)) defined.add(match[1]);
  }
  const gallery = await readFile(path.join(androidRoot, 'gallery/Gallery.kt'), 'utf8');
  const imported = new Set([...gallery.matchAll(/^import dev\.werewolfui\.(Werewolf\w+)$/gm)].map((match) => match[1]));
  const used = new Set([...gallery.matchAll(/\b(Werewolf\w+)\b/g)].map((match) => match[1]).filter((name) => defined.has(name)));
  const missing = [...used].filter((name) => !imported.has(name)).sort();
  assert.deepEqual(missing, [], `Gallery.kt uses without importing: ${missing.join(', ')}`);
});

test('every Swift gallery call passes its labels in the order the generated init declares them', async () => {
  const componentsDir = path.join(iosRoot, 'Sources/Generated/Components');
  const gallery = await readFile(path.join(iosRoot, 'Sources/Gallery.swift'), 'utf8');
  const problems = [];
  for (const name of (await readdir(componentsDir)).filter((file) => file.endsWith('.swift'))) {
    const source = await readFile(path.join(componentsDir, name), 'utf8');
    for (const match of source.matchAll(/public struct (Werewolf\w+)/g)) {
      const typeName = match[1];
      const body = source.slice(match.index);
      const end = body.indexOf('\npublic struct ', 1);
      const inits = swiftInitLabels(end === -1 ? body : body.slice(0, end));
      if (inits.length === 0) continue;
      for (const call of swiftCalls(gallery, typeName)) {
        if (!inits.some((declared) => inOrder(call.labels, declared))) {
          problems.push(`Gallery.swift:${call.line} ${typeName}(${call.labels.join(', ')}) matches no init order`);
        }
      }
    }
  }
  assert.deepEqual(problems, []);
});

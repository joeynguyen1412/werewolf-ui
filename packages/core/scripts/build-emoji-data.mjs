import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SOURCE_URL = new URL('../../../registry/werewolf/lib/emoji-data.ts', import.meta.url);
const SWIFT_OUT_URL = new URL('../src/native/runtime/ios/WerewolfEmojiData.swift', import.meta.url);
const KOTLIN_OUT_URL = new URL('../src/native/runtime/android/WerewolfEmojiData.kt', import.meta.url);

export function parseEmojiDataTs(source) {
  const blocks = new Map();
  for (const match of source.matchAll(/const\s+([A-Z_]+)\s*=\s*`([\s\S]*?)`/g)) {
    const emojis = match[2]
      .trim()
      .split('\n')
      .map((line) => {
        const [emoji, name, words = ''] = line.trim().split('|');
        const keywords = words.split(' ').filter(Boolean);
        return { emoji, name, keywords };
      });
    blocks.set(match[1], emojis);
  }

  const listMatch = source.match(/export const EMOJI_CATEGORIES:\s*EmojiCategory\[\]\s*=\s*\[([\s\S]*?)\]/);
  if (!listMatch) throw new Error('Could not find EMOJI_CATEGORIES in emoji-data.ts');

  const categories = [];
  for (const entry of listMatch[1].matchAll(/\{\s*id:\s*"([^"]+)",\s*label:\s*"([^"]+)",\s*emojis:\s*parse\(([A-Z_]+)\)\s*\}/g)) {
    const [, id, label, blockName] = entry;
    const emojis = blocks.get(blockName);
    if (!emojis) throw new Error(`Missing emoji block ${blockName} for category ${id}`);
    categories.push({ id, label, emojis });
  }
  if (categories.length === 0) throw new Error('Parsed 0 categories from emoji-data.ts');
  return categories;
}

function swiftString(value) {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function kotlinString(value) {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\$/g, '\\$')}"`;
}

export function renderSwiftEmojiData(categories) {
  const lines = [
    '// Werewolf native runtime. Hand-written, independent of the seed.',
    '// Generated from registry/werewolf/lib/emoji-data.ts.',
    'import Foundation',
    '',
    'public struct WerewolfEmoji: Hashable, Sendable {',
    '    public let emoji: String',
    '    public let name: String',
    '    public let keywords: [String]',
    '',
    '    public init(emoji: String, name: String, keywords: [String] = []) {',
    '        self.emoji = emoji',
    '        self.name = name',
    '        self.keywords = keywords',
    '    }',
    '}',
    '',
    'public struct WerewolfEmojiCategory: Hashable, Sendable, Identifiable {',
    '    public let id: String',
    '    public let label: String',
    '    public let emojis: [WerewolfEmoji]',
    '',
    '    public init(id: String, label: String, emojis: [WerewolfEmoji]) {',
    '        self.id = id',
    '        self.label = label',
    '        self.emojis = emojis',
    '    }',
    '}',
    '',
    'public enum WerewolfEmojiData {',
  ];

  for (const category of categories) {
    lines.push(`    private static let ${category.id}: [WerewolfEmoji] = [`);
    for (const item of category.emojis) {
      const kw = item.keywords.map(swiftString).join(', ');
      lines.push(`        WerewolfEmoji(emoji: ${swiftString(item.emoji)}, name: ${swiftString(item.name)}, keywords: [${kw}]),`);
    }
    lines.push('    ]');
    lines.push('');
  }

  lines.push('    public static let categories: [WerewolfEmojiCategory] = [');
  for (const category of categories) {
    lines.push(`        WerewolfEmojiCategory(id: ${swiftString(category.id)}, label: ${swiftString(category.label)}, emojis: ${category.id}),`);
  }
  lines.push('    ]');
  lines.push('}');
  lines.push('');
  return lines.join('\n');
}

export function renderKotlinEmojiData(categories) {
  const lines = [
    '// Werewolf native runtime. Hand-written, independent of the seed.',
    '// Generated from registry/werewolf/lib/emoji-data.ts.',
    'package dev.werewolfui.runtime',
    '',
    'import androidx.compose.runtime.Immutable',
    '',
    '@Immutable',
    'data class WerewolfEmoji(',
    '    val emoji: String,',
    '    val name: String,',
    '    val keywords: List<String> = emptyList(),',
    ')',
    '',
    '@Immutable',
    'data class WerewolfEmojiCategory(',
    '    val id: String,',
    '    val label: String,',
    '    val emojis: List<WerewolfEmoji>,',
    ')',
    '',
    'object WerewolfEmojiData {',
  ];

  for (const category of categories) {
    lines.push(`    private val ${category.id}: List<WerewolfEmoji> = listOf(`);
    for (const item of category.emojis) {
      const kw = item.keywords.map(kotlinString).join(', ');
      const kwArg = item.keywords.length > 0 ? `, listOf(${kw})` : '';
      lines.push(`        WerewolfEmoji(${kotlinString(item.emoji)}, ${kotlinString(item.name)}${kwArg}),`);
    }
    lines.push('    )');
    lines.push('');
  }

  lines.push('    val categories: List<WerewolfEmojiCategory> by lazy {');
  lines.push('        listOf(');
  for (const category of categories) {
    lines.push(`            WerewolfEmojiCategory(${kotlinString(category.id)}, ${kotlinString(category.label)}, ${category.id}),`);
  }
  lines.push('        )');
  lines.push('    }');
  lines.push('}');
  lines.push('');
  return lines.join('\n');
}

export function generateEmojiDataFiles() {
  const source = readFileSync(SOURCE_URL, 'utf8');
  const categories = parseEmojiDataTs(source);
  return {
    categories,
    swift: renderSwiftEmojiData(categories),
    kotlin: renderKotlinEmojiData(categories),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const checkOnly = process.argv.includes('--check');
  const { categories, swift, kotlin } = generateEmojiDataFiles();
  if (checkOnly) {
    const existingSwift = readFileSync(SWIFT_OUT_URL, 'utf8');
    const existingKotlin = readFileSync(KOTLIN_OUT_URL, 'utf8');
    if (existingSwift !== swift || existingKotlin !== kotlin) {
      console.error('WerewolfEmojiData.swift or WerewolfEmojiData.kt is out of sync with registry/werewolf/lib/emoji-data.ts.');
      process.exit(1);
    }
    console.log(`emoji-data sync ok (${categories.length} categories, ${categories.reduce((sum, c) => sum + c.emojis.length, 0)} emoji).`);
  } else {
    writeFileSync(SWIFT_OUT_URL, swift);
    writeFileSync(KOTLIN_OUT_URL, kotlin);
    console.log(`wrote WerewolfEmojiData.swift and WerewolfEmojiData.kt (${categories.length} categories, ${categories.reduce((sum, c) => sum + c.emojis.length, 0)} emoji).`);
  }
}

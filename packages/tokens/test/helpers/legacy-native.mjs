// Restore only the five approved native changes for comparison with the A3 snapshots.
export function legacyOutputBytes(file, contents) {
  if (!file.startsWith('ios/') && !file.startsWith('android/')) return contents;
  let text = contents.toString('utf8');
  for (const [name, touch, mouse] of [['sizeElementMd', 36, 32], ['sizeElementLg', 44, 36], ['sizeElementXl', 48, 44], ['sizeTargetMin', 44, 24], ['fontSizeInput', 16, 14]]) {
    if (file.endsWith('.swift')) text = text.replace(`    public static let ${name}: CGFloat = ${touch}\n`, `    public static let ${name}: CGFloat = ${mouse}\n`);
    else {
      const unit = name === 'fontSizeInput' ? 'sp' : 'dp';
      text = text.replace(`    val ${name} = ${touch}.${unit}\n`, `    val ${name} = ${mouse}.${unit}\n`);
    }
  }
  return Buffer.from(text);
}

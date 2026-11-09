export function indent(level) {
  return '    '.repeat(level);
}

export function marker(kind, value) {
  return `// werewolf:${kind}=${value}`;
}

export function kotlinFile({ header, packageName, imports, body }) {
  const lines = [
    header,
    `package ${packageName}`,
    '',
    ...[...new Set(imports)].sort().map((name) => `import ${name}`),
    '',
    ...body,
  ];
  while (lines.length > 0 && lines.at(-1) === '') lines.pop();
  return `${lines.join('\n')}\n`;
}

export const BRANCH_MARKER_PREFIX = 'werewolf:branch';

export function indent(level) {
  return '    '.repeat(level);
}

export function branchMarker(selection) {
  const body = Object.keys(selection)
    .filter((key) => key !== 'bindings')
    .sort()
    .map((key) => `${key}=${selection[key]}`)
    .join(' ');
  return `// ${BRANCH_MARKER_PREFIX} ${body}`;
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

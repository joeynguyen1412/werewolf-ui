const LINT_RULE_DESCRIPTIONS = {
  WW_CLASS_REMOVED: 'A palette utility that the system does not generate.',
  WW_COLOR_LITERAL: 'A hardcoded color where a semantic color token is required.',
  WW_DARK_VARIANT: 'A dark: variant; tokens switch with data-theme.',
  WW_DYNAMIC: 'A style expression that cannot be resolved statically.',
  WW_ENCODING: 'A source file is not valid UTF-8; fixes are not applied in that run.',
  WW_GLASS: 'Hand-rolled glass (backdrop-blur-* without material-*), glass on a list row or page root (<li>, <main>, <body>), or a bg-* fill added on top of material-*. Use material-thin, material-thick or material-chrome on floating layers and bars.',
  WW_IGNORE_NO_REASON: 'An inline ignore comment is missing a reason after ":". The finding was not waived.',
  WW_IGNORE_UNKNOWN_CODE: 'An inline ignore comment names an unknown lint rule code or no code.',
  WW_IGNORE_UNUSED: 'An inline ignore comment waived no finding in this run (reported with --report-unused-ignores).',
  WW_LIMIT: 'A file, file count or traversal limit was exceeded.',
  WW_MOTION: 'Motion outside the system: a raw duration, animate-bounce or animate-ping, a hover that scales, a loop or movement without motion-safe:, or ease-tactile, ease-seat or ease-spring without its own duration.',
  WW_OPACITY: 'A color with alpha, or an opacity outside the role tokens.',
  WW_PARSE: 'A source file cannot be parsed. Its styles were not checked.',
  WW_PLACEHOLDER: 'Copy that was never written: lorem ipsum or "your text here" in any string, TODO or FIXME in text the page shows, and href="#", href="" or src="".',
  WW_SHADOW_BORDER: 'A visible all-sides border paired with an elevation shadow (shadow-low, shadow-med, shadow-high) on the same layer. Use ring-1 ring-border with the shadow instead.',
  WW_SIZE: 'A control height outside the element size tokens, or a per-breakpoint size.',
  WW_SOLID_PAIR: 'An on-solid text or icon token paired with a different fill.',
  WW_SPACING: 'Numeric or arbitrary spacing where a spacing token is required.',
  WW_SURFACE: 'A v1 surface pattern where v2 uses tactile utilities: border + bg-background-surface instead of surface-panel, extra border/ring/shadow on <Card> or surface-panel, paused bevel-raised, shadow-inset on cards/fields/floating layers, or ring-accent/glow-accent on a <Card> or field focus.',
  WW_SYMLINK: 'A symbolic link was skipped during traversal.',
  WW_TOKEN_PROPERTY: 'A real token used for a property it does not supply.',
  WW_TOKEN_UNKNOWN: 'A token name that does not exist.',
  WW_TRANSITION: 'transition-colors, transition-all, or a transition property list of all, colors or outline-color. The focus ring fades in. Use transition-control, or list only the properties that should move.',
  WW_TRUNCATED: 'The diagnostic limit was reached; rerun on fewer files.',
  WW_VIEWPORT_HEIGHT: 'A page height in vh (h-screen, min-h-screen, 100vh). Use dvh (h-dvh, min-h-dvh) so mobile browser bars do not cut off the bottom of the page; h-screen has an exact fix.',
  WW_Z_INDEX: 'A numeric or arbitrary z-index (z-50, z-[60], z-index: 40, calc(var(--z-index-sticky) + 1)). Stack with z-base, z-sticky, z-overlay, z-popover, z-toast or z-tooltip.',
};

function diagnosticText(diagnostic) {
  return diagnostic.suggestions?.length
    ? `${diagnostic.message} Suggestions: ${diagnostic.suggestions.join(', ')}`
    : diagnostic.message;
}

export function formatSarif(result, { version = '0.2.4' } = {}) {
  const ruleIds = [...new Set(result.diagnostics.map(diagnostic => diagnostic.code))].sort();
  const rules = ruleIds.map(id => ({
    id,
    shortDescription: { text: LINT_RULE_DESCRIPTIONS[id] ?? `Werewolf lint diagnostic ${id}.` },
  }));
  const results = result.diagnostics.map(diagnostic => {
    const entry = {
      ruleId: diagnostic.code,
      level: diagnostic.severity === 'warning' ? 'warning' : 'error',
      message: { text: diagnosticText(diagnostic) },
    };
    if (diagnostic.file) {
      const physicalLocation = {
        artifactLocation: { uri: encodeURI(diagnostic.file.replace(/\\/g, '/')) },
      };
      if (diagnostic.range?.start) {
        physicalLocation.region = {
          startLine: diagnostic.range.start.line,
          startColumn: diagnostic.range.start.column,
          ...(diagnostic.range.end ? { endLine: diagnostic.range.end.line, endColumn: diagnostic.range.end.column } : {}),
        };
      }
      entry.locations = [{ physicalLocation }];
    }
    return entry;
  });
  return {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [
      {
        tool: {
          driver: {
            name: 'werewolf-ui',
            version,
            informationUri: 'https://www.werewolf-ui.dev/docs/cli',
            rules,
          },
        },
        results,
      },
    ],
  };
}

const escapeGithubData = value => String(value).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
const escapeGithubProperty = value => escapeGithubData(value).replace(/:/g, '%3A').replace(/,/g, '%2C');

export function formatGithubAnnotations(result) {
  if (!result.diagnostics.length) return '';
  return result.diagnostics.map(diagnostic => {
    const level = diagnostic.severity === 'warning' ? 'warning' : 'error';
    const props = [];
    if (diagnostic.file) props.push(`file=${escapeGithubProperty(diagnostic.file.replace(/\\/g, '/'))}`);
    if (diagnostic.range?.start) {
      props.push(`line=${diagnostic.range.start.line}`);
      props.push(`col=${diagnostic.range.start.column}`);
    }
    props.push(`title=${escapeGithubProperty(diagnostic.code)}`);
    return `::${level} ${props.join(',')}::${escapeGithubData(diagnosticText(diagnostic))}`;
  }).join('\n') + '\n';
}

const plural = count => `${count} file${count === 1 ? '' : 's'}`;

function usedBy(names) {
  const rest = names.length > 3 ? ` and ${names.length - 3} more` : '';
  return names.length ? ` (used by ${names.slice(0, 3).join(', ')}${rest})` : '';
}

export function updateText({ version, applied, updated, added, kept, removed, notInCatalog, dependencies }) {
  const changes = updated.length + added.length;
  const section = (title, lines) => lines.length ? [title, ...lines.map(line => `  ${line}`)] : [];
  return [
    `Werewolf ${version}: ${changes ? applied ? 'updated' : 'preview, nothing was written' : kept.length ? 'only files you edited are behind' : 'installed components are up to date'}.`,
    ...section(`${applied ? 'Updated' : 'Update'} ${plural(updated.length)} you have not edited:`, updated),
    ...section(`${applied ? 'Added' : 'Add'} ${plural(added.length)} they need:`, added),
    ...section(`${applied ? 'Installed' : 'Install'} packages they need:`, dependencies),
    ...section(`${applied ? 'Kept' : 'Keep'} ${plural(kept.length)} you edited or created. This version has different content for them:`, kept.map(file => file.path + usedBy(file.usedBy))),
    ...section('No longer in the catalog, left in place:', removed.map(file => `${file.path}: ${file.replacement}`)),
    ...section('Not from this catalog, left alone:', notInCatalog),
    ...(changes && !applied ? ['Commit your work, then write these changes with: npx werewolf-ui update --apply'] : []),
    ...(changes && applied ? ['Run your type check and look at the changed screens before you commit.'] : []),
  ].join('\n') + '\n';
}

export function writeOutput(result, { json, format = json ? 'json' : 'text', version, stdout, stderr }) {
  if (json) {
    stdout.write(JSON.stringify(result) + '\n');
  } else if (result.command === 'lint' && result.data && format === 'sarif') {
    stdout.write(JSON.stringify(formatSarif(result, { version }), null, 2) + '\n');
  } else if (result.command === 'lint' && result.data && format === 'github') {
    stdout.write(formatGithubAnnotations(result));
  } else if (result.command === 'lint' && result.data) {
    const { checkedFiles, changedFiles, coverage } = result.data;
    stdout.write(`Checked ${checkedFiles.length} file(s). Changed ${changedFiles.length}: ${changedFiles.join(', ') || 'none'}.\n`);
    stdout.write(`Coverage: ${coverage.staticSites} static, ${coverage.dynamicSites} dynamic, ${coverage.parseFailures} parse failures, ${coverage.limitFailures} limit failures.\n`);
    for (const diagnostic of result.diagnostics) {
      const { line, column } = diagnostic.range.start;
      stderr.write(`${diagnostic.file}:${line}:${column} ${diagnostic.severity} ${diagnostic.code}: ${diagnostic.message}\n`);
      if (diagnostic.suggestions.length) stderr.write(`Suggestions: ${diagnostic.suggestions.join(', ')}\n`);
    }
  } else if (result.command === 'check' && result.data) {
    const { screenshotsDir, pages } = result.data;
    stdout.write(`Checked ${pages.length} view(s). Screenshots: ${screenshotsDir}\n`);
    for (const page of pages) stdout.write(`${page.url} ${page.view} ${page.theme}: ${page.findings || 'no'} finding(s)\n`);
    for (const diagnostic of result.diagnostics) stderr.write(`${diagnostic.severity} ${diagnostic.code}: ${diagnostic.message}\n`);
  } else if (result.command === 'update' && result.ok) {
    stdout.write(updateText(result.data));
  } else if (result.command === 'docs' && result.ok) {
    stdout.write(result.data.url + '\n');
    for (const diagnostic of result.diagnostics) stderr.write(`${diagnostic.code}: ${diagnostic.message}\n`);
  } else if (result.ok) {
    const message = result.data.help ?? result.data.version ?? result.data.message ??
      (result.data.changedFiles.length ? `Werewolf ${result.command}: ${result.data.changedFiles.join(', ')}.` : 'No files changed.');
    stdout.write(message + '\n');
    if (result.data.message && result.data.changedFiles?.length) stdout.write(`Changed: ${result.data.changedFiles.join(', ')}.\n`);
    for (const hint of result.data.hints ?? []) stdout.write(`Hint: ${hint}\n`);
  } else {
    for (const diagnostic of result.diagnostics) {
      stderr.write(`${diagnostic.code}: ${diagnostic.message}\n`);
      if (diagnostic.details?.dependencyChanges?.length) stderr.write(`Dependency files changed: ${diagnostic.details.dependencyChanges.join(', ')}.\n`);
      if (diagnostic.details?.stderr) stderr.write(diagnostic.details.stderr.trimEnd() + '\n');
      for (const failure of diagnostic.details?.dependencyInspectionFailures ?? []) stderr.write(`Cannot inspect ${failure.path}: ${failure.message}\n`);
    }
  }
}

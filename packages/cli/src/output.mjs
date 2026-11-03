export function writeOutput(result, { json, stdout, stderr }) {
  if (json) {
    stdout.write(JSON.stringify(result) + '\n');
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

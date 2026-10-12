export function writeOutput(result, { json, stdout, stderr }) {
  if (json) {
    stdout.write(JSON.stringify(result) + '\n');
  } else if (result.ok) {
    const message = result.data.help ?? result.data.version ??
      (result.data.changedFiles.length ? `Werewolf ${result.command}: ${result.data.changedFiles.join(', ')}.` : 'No files changed.');
    stdout.write(message + '\n');
  } else {
    for (const diagnostic of result.diagnostics) {
      stderr.write(`${diagnostic.code}: ${diagnostic.message}\n`);
      if (diagnostic.details?.dependencyChanges?.length) stderr.write(`Dependency files changed: ${diagnostic.details.dependencyChanges.join(', ')}.\n`);
      if (diagnostic.details?.stderr) stderr.write(diagnostic.details.stderr.trimEnd() + '\n');
      for (const failure of diagnostic.details?.dependencyInspectionFailures ?? []) stderr.write(`Cannot inspect ${failure.path}: ${failure.message}\n`);
    }
  }
}

export function writeOutput(result, { json, stdout, stderr }) {
  if (json) {
    stdout.write(JSON.stringify(result) + '\n');
  } else if (result.ok) {
    const message = result.data.help ?? result.data.version ??
      (result.data.changedFiles.length ? `Initialized Werewolf: ${result.data.changedFiles.join(', ')}.` : 'Werewolf is already initialized. No files changed.');
    stdout.write(message + '\n');
  } else {
    for (const diagnostic of result.diagnostics) stderr.write(`${diagnostic.code}: ${diagnostic.message}\n`);
  }
}

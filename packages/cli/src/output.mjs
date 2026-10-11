export function writeOutput(result, { json, stdout, stderr }) {
  if (json) {
    stdout.write(JSON.stringify(result) + '\n');
  } else if (result.ok) {
    stdout.write((result.data.help ?? result.data.version) + '\n');
  } else {
    for (const diagnostic of result.diagnostics) stderr.write(`${diagnostic.code}: ${diagnostic.message}\n`);
  }
}

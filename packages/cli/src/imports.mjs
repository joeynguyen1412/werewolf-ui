import ts from 'typescript';
import { WerewolfError } from '../../core/src/errors.mjs';
import { validateRelativePath } from '../../core/src/path-policy.mjs';

const PREFIX = '@/registry/werewolf/';
const importError = message => new WerewolfError('WW_IMPORT', message, { exitCode: 2 });

function moduleLiteral(node) {
  if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return node.moduleSpecifier;
  if (ts.isExternalModuleReference(node)) return node.expression;
  if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) return node.argument.literal;
  if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) return node.arguments[0];
}

function mappedSpecifier(specifier, aliases) {
  // A Vue, Svelte or Angular component's own imports (vue/ui/label, angular/lib/overlay) land in the same ui and lib
  // folders as the shared ones.
  const [kind, ...parts] = specifier.slice(PREFIX.length).replace(/^(?:vue|svelte|angular)\//, '').split('/');
  if (!['ui', 'lib', 'hooks'].includes(kind) || !aliases[kind]) throw importError(`No configured mapping for registry module ${specifier}.`);
  const suffix = parts.join('/');
  try { validateRelativePath(suffix); }
  catch (cause) { throw importError(`Unsafe registry module ${specifier}: ${cause.message}`); }
  return `${aliases[kind].replace(/\/$/, '')}/${suffix}`;
}

// Remote registry items import with the common registry aliases. Longest prefix first.
function remoteSpecifier(specifier, aliases) {
  const components = aliases.ui.replace(/\/$/, '').endsWith('/ui') ? aliases.ui.replace(/\/$/, '').slice(0, -3) : null;
  const prefixes = [['@/components/ui/', aliases.ui], ['@/components/', components], ['@/lib/', aliases.lib], ['@/hooks/', aliases.hooks]];
  const match = prefixes.find(([prefix]) => specifier.startsWith(prefix));
  if (!match) return null;
  if (!match[1]) throw importError(`No configured mapping for ${specifier}. Set a ui alias that ends in /ui.`);
  const suffix = specifier.slice(match[0].length);
  try { validateRelativePath(suffix); }
  catch (cause) { throw importError(`Unsafe module ${specifier}: ${cause.message}`); }
  return `${match[1].replace(/\/$/, '')}/${suffix}`;
}

/**
 * Edit module literal ranges, retaining directives, comments and all other source bytes. `complete` finishes a mapped
 * specifier for an app whose aliases need the whole file name.
 */
export function remapImports({ source, aliases, fileName = 'component.tsx', remote = false, complete = specifier => specifier }) {
  const tree = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, /\.(?:ts|mts|cts)$/.test(fileName) ? ts.ScriptKind.TS : ts.ScriptKind.TSX);
  if (tree.parseDiagnostics.length) throw importError(`Cannot parse ${fileName}: ${ts.flattenDiagnosticMessageText(tree.parseDiagnostics[0].messageText, ' ')}`);
  const edits = [];
  function visit(node) {
    const literal = moduleLiteral(node);
    const mapped = literal && ts.isStringLiteralLike(literal)
      ? literal.text.startsWith(PREFIX) ? mappedSpecifier(literal.text, aliases) : remote ? remoteSpecifier(literal.text, aliases) : null
      : null;
    if (mapped !== null) {
      const start = literal.getStart(tree);
      const quote = source[start];
      let escaped = JSON.stringify(complete(mapped)).slice(1, -1).replaceAll("'", quote === "'" ? "\\'" : "'");
      if (quote === '`') escaped = escaped.replaceAll('`', '\\`').replaceAll('${', '\\${');
      edits.push({ start, end: literal.end, text: quote + escaped + quote });
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
  for (const edit of edits.sort((a, b) => b.start - a.start)) source = source.slice(0, edit.start) + edit.text + source.slice(edit.end);
  return source;
}

/**
 * The imports in each <script> block of a Vue single-file component or a Svelte component; the markup and styles are
 * left as they are.
 */
export function remapComponentImports({ source, aliases, fileName = 'component.vue', remote = false, complete }) {
  return source.replace(/(<script\b[^>]*>)([\s\S]*?)(<\/script>)/g, (_, open, body, close) =>
    open + remapImports({ source: body, aliases, fileName: `${fileName}.ts`, remote, complete }) + close);
}

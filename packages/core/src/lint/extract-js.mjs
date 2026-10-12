import path from 'node:path';
import ts from 'typescript';
import { literalMapping, sourceMapping, tokenizeClasses } from './sites.mjs';
import { WerewolfError } from '../errors.mjs';

const GRAMMARS = { '.js': ts.ScriptKind.JS, '.mjs': ts.ScriptKind.JS, '.jsx': ts.ScriptKind.JSX, '.ts': ts.ScriptKind.TS, '.tsx': ts.ScriptKind.TSX };

function syntaxProgram(tree) {
  const host = {
    getSourceFile: name => name === tree.fileName ? tree : undefined,
    getDefaultLibFileName: () => '', writeFile() {}, getCurrentDirectory: () => '',
    getDirectories: () => [], fileExists: name => name === tree.fileName, readFile: () => undefined,
    getCanonicalFileName: name => name, useCaseSensitiveFileNames: () => true, getNewLine: () => '\n',
  };
  return ts.createProgram([tree.fileName], { noLib: true, noResolve: true, allowJs: true, jsx: ts.JsxEmit.Preserve }, host);
}

function importedHelpers(tree, checker, configured) {
  const helpers = new Map();
  for (const statement of tree.statements) {
    if (!ts.isImportDeclaration(statement) || statement.importClause?.isTypeOnly) continue;
    const matches = name => configured.filter(item => item.name === name && (item.module === undefined || item.module === statement.moduleSpecifier.text));
    const defaultName = statement.importClause?.name;
    if (defaultName && matches('default')[0]) helpers.set(checker.getSymbolAtLocation(defaultName), matches('default')[0].kind);
    const bindings = statement.importClause?.namedBindings;
    if (bindings && ts.isNamespaceImport(bindings)) {
      helpers.set(checker.getSymbolAtLocation(bindings.name), configured.filter(item => item.module === undefined || item.module === statement.moduleSpecifier.text));
    }
    if (!bindings || !ts.isNamedImports(bindings)) continue;
    for (const binding of bindings.elements) {
      if (binding.isTypeOnly) continue;
      const name = (binding.propertyName ?? binding.name).text;
      const helper = matches(name)[0];
      if (helper) helpers.set(checker.getSymbolAtLocation(binding.name), helper.kind);
    }
  }
  return helpers;
}

function unwrap(node) {
  while (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isTypeAssertionExpression(node) ||
    ts.isNonNullExpression(node) || ts.isSatisfiesExpression(node)) node = node.expression;
  return node;
}

function propertyName(node) {
  if (ts.isIdentifier(node) || ts.isStringLiteral(node) || ts.isNumericLiteral(node)) return node.text;
  if (ts.isComputedPropertyName(node) && ts.isStringLiteralLike(node.expression)) return node.expression.text;
}

function cssProperty(name) {
  if (name.startsWith('--')) return name;
  return name.replace(/[A-Z]/g, char => '-' + char.toLowerCase()).replace(/^ms-/, '-ms-');
}

function branchContext(context, node, side, tree) {
  return { ...context, branches: [...(context.branches ?? []), { start: node.getStart(tree), side }] };
}

export function extractJavaScript({ file, content, classHelpers, collector }) {
  const grammar = GRAMMARS[path.extname(file).toLowerCase()];
  if (grammar === undefined) throw new WerewolfError('WW_ARGUMENT', 'Style extraction supports .js, .jsx, .ts, .tsx, .mjs and .css files.');
  const tree = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true, grammar);
  const program = syntaxProgram(tree);
  const errors = program.getSyntacticDiagnostics(tree);
  if (errors.length) {
    collector.result.coverage.parseFailures++;
    for (const error of errors) collector.diagnostic('WW_PARSE', 'error',
      `Cannot parse source: ${ts.flattenDiagnosticMessageText(error.messageText, ' ')}`, error.start ?? 0, (error.start ?? 0) + (error.length ?? 0));
    return;
  }
  const checker = program.getTypeChecker();
  const helpers = importedHelpers(tree, checker, classHelpers);
  const start = node => node.getStart(tree);
  const dynamic = node => collector.dynamic(start(node), node.end);
  function helperKind(node) {
    if (!ts.isCallExpression(node)) return;
    const callee = unwrap(node.expression);
    if (ts.isIdentifier(callee)) {
      const kind = helpers.get(checker.getSymbolAtLocation(callee));
      return typeof kind === 'string' ? kind : undefined;
    }
    if (ts.isPropertyAccessExpression(callee) && ts.isIdentifier(callee.expression)) {
      const configured = helpers.get(checker.getSymbolAtLocation(callee.expression));
      return Array.isArray(configured) ? configured.find(item => item.name === callee.name.text)?.kind : undefined;
    }
  }

  function stringMapping(node, jsx = false) {
    const begin = start(node) + 1;
    const raw = content.slice(begin, node.end - 1);
    return literalMapping(raw, begin, jsx ? 'jsx' : ts.isNoSubstitutionTemplateLiteral(node) ? 'template' : 'js', jsx ? undefined : node.text);
  }

  function addString(node, kind, context, property, jsx = false) {
    collector.add(kind, stringMapping(node, jsx), { ...context, quote: content[start(node)] }, property);
  }

  function templates(node, context) {
    const fragments = [node.head, ...node.templateSpans.map(span => span.literal)];
    const mapping = { value: '', spans: [] };
    for (let index = 0; index < fragments.length; index++) {
      const fragment = fragments[index];
      const begin = start(fragment) + 1;
      const end = fragment.end - (index === fragments.length - 1 ? 1 : 2);
      const part = literalMapping(content.slice(begin, end), begin, 'template', fragment.text);
      mapping.value += part.value;
      for (const span of part.spans) mapping.spans.push(span);
      if (index < node.templateSpans.length) {
        const expression = node.templateSpans[index].expression;
        dynamic(expression);
        mapping.value += '\0';
        mapping.spans.push({ start: start(expression), end: expression.end, editable: false, dynamic: true });
      }
    }
    if (tokenizeClasses(mapping.value).some(candidate => !candidate.value.includes('\0'))) collector.add('class', mapping, { ...context, quote: '`' });
  }

  function conditional(node, context, visit) {
    if (ts.isConditionalExpression(node)) {
      visit(node.whenTrue, branchContext(context, node, 'true', tree));
      visit(node.whenFalse, branchContext(context, node, 'false', tree));
      return true;
    }
    if (ts.isBinaryExpression(node) && [ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken].includes(node.operatorToken.kind)) {
      if (node.operatorToken.kind !== ts.SyntaxKind.AmpersandAmpersandToken) visit(node.left, branchContext(context, node, 'left', tree));
      visit(node.right, branchContext(context, node, 'right', tree));
      return true;
    }
    return false;
  }

  function classObject(node, context) {
    for (const member of node.properties) {
      if (ts.isSpreadAssignment(member)) { dynamic(member.expression); continue; }
      if (!ts.isPropertyAssignment(member) && !ts.isShorthandPropertyAssignment(member)) { dynamic(member); continue; }
      const key = member.name;
      const keyContext = ts.isPropertyAssignment(member) ? branchContext(context, member.initializer, 'truthy', tree) : context;
      if (ts.isComputedPropertyName(key)) {
        if (ts.isStringLiteralLike(key.expression)) addString(key.expression, 'class', keyContext);
        else dynamic(key.expression);
      } else if (ts.isStringLiteralLike(key)) addString(key, 'class', keyContext);
      else if (ts.isIdentifier(key) || ts.isNumericLiteral(key)) collector.add('class', sourceMapping(key.text, start(key)), keyContext);
    }
  }

  function classes(expression, context, container = false) {
    const node = unwrap(expression);
    if (ts.isStringLiteralLike(node)) { addString(node, 'class', context); return; }
    if (ts.isTemplateExpression(node)) { templates(node, context); return; }
    if (conditional(node, context, (child, branch) => classes(child, branch, container))) return;
    const helper = helperKind(node);
    if (helper) { helperCall(node, helper, context); return; }
    if (container && ts.isArrayLiteralExpression(node)) {
      for (const child of node.elements) classes(child, context, true);
      return;
    }
    if (container && ts.isObjectLiteralExpression(node)) { classObject(node, context); return; }
    if (node.kind === ts.SyntaxKind.NullKeyword || node.kind === ts.SyntaxKind.FalseKeyword || node.kind === ts.SyntaxKind.TrueKeyword ||
      ts.isOmittedExpression(node) || (container && ts.isNumericLiteral(node))) return;
    if (ts.isSpreadElement(node)) dynamic(node.expression);
    else dynamic(node);
  }

  function variantMap(expression, context, variantPath = []) {
    const node = unwrap(expression);
    if (conditional(node, context, (child, branch) => variantMap(child, branch, variantPath))) return;
    if (!ts.isObjectLiteralExpression(node)) { classes(node, { ...context, variantPath }, true); return; }
    for (const member of node.properties) {
      if (ts.isSpreadAssignment(member)) { dynamic(member.expression); continue; }
      const name = propertyName(member.name);
      if (name === undefined || !ts.isPropertyAssignment(member)) { dynamic(member); continue; }
      if (variantPath.length === 0) variantMap(member.initializer, context, [name]);
      else classes(member.initializer, { ...context, variantPath: [...variantPath, name] }, true);
    }
  }

  function compounds(expression, context) {
    const node = unwrap(expression);
    if (conditional(node, context, compounds)) return;
    if (!ts.isArrayLiteralExpression(node)) { dynamic(node); return; }
    for (const entry of node.elements) {
      if (!ts.isObjectLiteralExpression(entry)) { dynamic(entry); continue; }
      for (const member of entry.properties) {
        if (ts.isSpreadAssignment(member)) { dynamic(member.expression); continue; }
        if (ts.isPropertyAssignment(member) && ['class', 'className'].includes(propertyName(member.name))) {
          classes(member.initializer, { ...context, compound: start(entry) }, true);
        }
      }
    }
  }

  function variantConfig(expression, context) {
    const node = unwrap(expression);
    if (conditional(node, context, variantConfig)) return;
    if (!ts.isObjectLiteralExpression(node)) { dynamic(node); return; }
    for (const member of node.properties) {
      if (ts.isSpreadAssignment(member)) { dynamic(member.expression); continue; }
      if (!ts.isPropertyAssignment(member)) { dynamic(member); continue; }
      const name = propertyName(member.name);
      if (name === 'variants') variantMap(member.initializer, context);
      if (name === 'compoundVariants') compounds(member.initializer, context);
      if (name === undefined) dynamic(member);
    }
  }

  function helperCall(node, kind, context) {
    if (kind === 'merge') {
      for (const argument of node.arguments) classes(argument, { ...context, source: 'merge' }, true);
    } else {
      if (node.arguments[0]) classes(node.arguments[0], { ...context, source: 'variant', variantPath: [] }, true);
      if (node.arguments[1]) variantConfig(node.arguments[1], { ...context, source: 'variant' });
      for (const extra of node.arguments.slice(2)) dynamic(extra);
    }
  }

  function declaration(expression, property, context) {
    const node = unwrap(expression);
    if (conditional(node, context, (child, branch) => declaration(child, property, branch))) return;
    if (ts.isStringLiteralLike(node)) { addString(node, 'declaration', context, property); return; }
    if (ts.isNumericLiteral(node) || (ts.isPrefixUnaryExpression(node) && [ts.SyntaxKind.MinusToken, ts.SyntaxKind.PlusToken].includes(node.operator) && ts.isNumericLiteral(node.operand))) {
      collector.add('declaration', sourceMapping(content.slice(start(node), node.end), start(node)), context, property);
    } else if (node.kind !== ts.SyntaxKind.NullKeyword) dynamic(node);
  }

  function styles(expression, context) {
    const node = unwrap(expression);
    if (conditional(node, context, styles)) return;
    if (node.kind === ts.SyntaxKind.NullKeyword) return;
    if (!ts.isObjectLiteralExpression(node)) { dynamic(node); return; }
    for (const member of node.properties) {
      if (ts.isSpreadAssignment(member)) { dynamic(member.expression); continue; }
      const name = propertyName(member.name);
      if (!ts.isPropertyAssignment(member) || name === undefined) {
        dynamic(ts.isComputedPropertyName(member.name) ? member.name.expression : member);
        continue;
      }
      declaration(member.initializer, cssProperty(name), context);
    }
  }

  function visit(node) {
    if (ts.isJsxSpreadAttribute(node)) { dynamic(node.expression); return; }
    if (ts.isJsxAttribute(node) && ['className', 'style'].includes(node.name.text)) {
      const element = node.parent.parent;
      const textContent = ts.isJsxOpeningElement(element) && element.parent.children.some(child =>
        ts.isJsxText(child) && child.text.trim() || ts.isJsxExpression(child) && child.expression && ts.isStringLiteralLike(child.expression));
      const context = { siteId: start(element), siteEnd: element.end, element: element.tagName.getText(tree), textContent, source: node.name.text === 'style' ? 'inline-style' : 'jsx-class', branches: [] };
      const value = node.initializer;
      if (value && ts.isStringLiteral(value) && node.name.text === 'className') addString(value, 'class', context, undefined, true);
      else if (value && ts.isJsxExpression(value) && value.expression) {
        if (node.name.text === 'className') classes(value.expression, context);
        else styles(value.expression, context);
      } else if (value) dynamic(value);
      return;
    }
    const helper = helperKind(node);
    if (helper) { helperCall(node, helper, { siteId: start(node), siteEnd: node.end, source: helper, branches: [] }); return; }
    ts.forEachChild(node, visit);
  }
  visit(tree);
}

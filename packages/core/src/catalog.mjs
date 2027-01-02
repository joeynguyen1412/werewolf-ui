import { WerewolfError } from './errors.mjs';
import { dependencyCounts } from './dependency-count.mjs';
import { REMOTE_KINDS, remoteFingerprint, remoteListRecord, remoteSearchRecords } from './registry-index.mjs';
import { compareRanked, relevance, searchTerms } from './search-score.mjs';

function page(records, { cursor, limit = 10, ...filters }, dataVersion) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new WerewolfError('WW_ARGUMENT', 'limit must be an integer from 1 to 100.', { exitCode: 2 });
  }
  const signature = JSON.stringify(filters);
  let offset = 0;
  if (cursor !== undefined) {
    try {
      const decoded = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
      if (decoded.dataVersion !== dataVersion || decoded.filters !== signature ||
          !Number.isInteger(decoded.offset) || decoded.offset < 0 || decoded.offset >= records.length) throw new Error('Invalid cursor');
      offset = decoded.offset;
    } catch (cause) {
      throw new WerewolfError('WW_CURSOR', 'Cursor is invalid, stale or belongs to different filters.', { cause, exitCode: 2 });
    }
  }
  const next = offset + limit;
  return {
    dataVersion,
    items: structuredClone(records.slice(offset, next)),
    nextCursor: next < records.length
      ? Buffer.from(JSON.stringify({ dataVersion, filters: signature, offset: next })).toString('base64url') : null,
  };
}

function dependencyClosure(name, byName, visited = new Set()) {
  for (const dependency of byName.get(name).registryDependencies) {
    if (visited.has(dependency)) continue;
    dependencyClosure(dependency, byName, visited);
    visited.add(dependency);
  }
  return [...visited];
}

function tokenDocuments(tree, prefix = []) {
  return Object.entries(tree).flatMap(([key, value]) => {
    if (key === 'DEFAULT') throw new Error('Root token must be named "$root", not "DEFAULT".');
    if (key.startsWith('$') && key !== '$root') return [];
    const parts = key === '$root' ? prefix : [...prefix, key];
    if (value && typeof value === 'object' && '$value' in value) {
      return [{ kind: 'token', name: parts.join('-'), description: value.$description ?? '' }];
    }
    return value && typeof value === 'object' ? tokenDocuments(value, parts) : [];
  });
}

function skillDocuments(files) {
  return Object.entries(files).map(([name, description]) => ({ kind: 'rule', name, title: name, description }));
}

const SEARCH_KINDS = ['all', 'component', 'token', 'rule', ...REMOTE_KINDS];
// Remote entries (cleaned by registry-index.mjs) join a page only when there are some, so results without them
// and their cursors stay exactly as before.
// add takes components, and the one support item an app adds by name: agent-bridge, which page-bridge and the docs tell
// people to add.
const ADDABLE_LIBS = new Set(['agent-bridge']);
const addable = item => item?.type === 'registry:ui' || (item?.type === 'registry:lib' && ADDABLE_LIBS.has(item.name));

const FRAMEWORK_NAMES = { vue: 'Vue', svelte: 'Svelte', angular: 'Angular' };

const remoteFilter = remote => remote.length ? { remote: remoteFingerprint(remote) } : {};

export function createCatalog(manifest) {
  const byName = new Map(manifest.items.map(item => [item.name, item]));
  // A Vue, Svelte or Angular app installs that framework's items, which share the React items' names (button is ui/button/ there).
  const byFramework = {
    react: byName,
    ...Object.fromEntries(Object.entries(manifest.frameworks ?? {}).map(([framework, group]) => [framework, new Map(group.items.map(item => [item.name, item]))])),
  };
  const counts = dependencyCounts(manifest.items);
  const components = manifest.items.filter(item => item.type === 'registry:ui')
    .map(item => ({ ...item, dependencyCount: counts.get(item.name) }));
  const componentByName = new Map(components.map(item => [item.name, item]));
  const lower = parts => parts.filter(Boolean).join('\n').toLowerCase();
  const documents = [
    ...components.map(({ name, title, description, categories, usage }) => ({
      document: { kind: 'component', name, title, description, categories },
      fields: { name: lower([name, title]), useWhen: lower([...(usage?.when ?? []), ...(categories ?? [])]), text: lower([description]) },
    })),
    ...[...tokenDocuments(manifest.tokens.alias), ...skillDocuments(manifest.skill.files)].map(document => ({
      document, fields: { useWhen: lower([document.name]), text: lower([document.description]) },
    })),
  ];

  return {
    dataVersion: manifest.dataVersion,
    siteUrl: manifest.siteUrl,
    /** True when the bundled catalog has an item of any type with this name. */
    hasItem: (name, framework = 'react') => Boolean(byFramework[framework]?.has(name) || (framework === 'react' && byName.has(name))),
    /** The web frameworks with their own items, besides React. */
    frameworks: Object.keys(manifest.frameworks ?? {}),
    /** Every item of one framework with its files, for a caller that starts from installed files instead of names. */
    listItems({ framework = 'react' } = {}) {
      const items = byFramework[framework];
      if (!items) throw new WerewolfError('WW_ARGUMENT', `Unknown framework: ${framework}.`, { exitCode: 2 });
      return structuredClone([...items.values()].map(({ name, type, files, dependencies, registryDependencies }) => ({ name, type, files, dependencies, registryDependencies })));
    },
    /** `dependencies` are catalog items a remote registry item needs ({ name, requiredBy }); any item type may be named. */
    resolveComponents({ names, dependencies = [], framework = 'react' }) {
      const byName = byFramework[framework];
      if (!byName) throw new WerewolfError('WW_ARGUMENT', `Unknown framework: ${framework}.`, { exitCode: 2 });
      if (!Array.isArray(names) || (!names.length && !dependencies.length) || names.some(name => typeof name !== 'string' || !name)) {
        throw new WerewolfError('WW_ARGUMENT', 'Choose one or more component names: npx werewolf-ui add button input.', { exitCode: 2 });
      }
      for (const name of names) {
        if (addable(byName.get(name))) continue;
        if (framework !== 'react' && addable(byFramework.react.get(name))) {
          throw new WerewolfError('WW_COMPONENT', `${name} has no ${FRAMEWORK_NAMES[framework] ?? framework} version yet.`, { exitCode: 2, details: { name, framework } });
        }
        throw new WerewolfError('WW_COMPONENT', `Unknown component: ${name}.`, { exitCode: 2 });
      }
      for (const { name, requiredBy } of dependencies) {
        if (!byName.has(name)) throw new WerewolfError('WW_COMPONENT', `Unknown component: ${name} (needed by ${requiredBy}).`, { exitCode: 2 });
      }
      const visited = new Set();
      for (const name of [...names, ...dependencies.map(dependency => dependency.name)]) {
        if (visited.has(name)) continue;
        dependencyClosure(name, byName, visited);
        visited.add(name);
      }
      const items = [...visited].map(name => byName.get(name));
      return structuredClone({ items, componentNames: items.filter(item => item.type === 'registry:ui' || (names.includes(item.name) && addable(item))).map(item => item.name) });
    },
    listComponents({ category, status, cursor, limit, remote = [] } = {}) {
      if ((category !== undefined && (typeof category !== 'string' || !category.trim())) ||
          (status !== undefined && !['draft', 'stable', 'deprecated'].includes(status))) {
        throw new WerewolfError('WW_ARGUMENT', 'category must be a non-empty string and status must be draft, stable or deprecated.', { exitCode: 2 });
      }
      const matches = components.filter(item =>
        (category === undefined || item.categories.includes(category)) && (status === undefined || item.status === status));
      const remoteRecords = status === undefined ? remote.filter(entry => category === undefined || entry.kind === category).map(remoteListRecord) : [];
      return page([...matches.map(({ files, spec, ...record }) => record), ...remoteRecords],
        { operation: 'list', category, status, ...remoteFilter(remote), cursor, limit }, manifest.dataVersion);
    },
    getComponent({ name }) {
      const component = componentByName.get(name);
      if (!component) {
        throw new WerewolfError('WW_COMPONENT', `Unknown component: ${name}.`, { exitCode: 2 });
      }
      const closure = dependencyClosure(name, byName);
      const records = [...closure, name].map(key => byName.get(key));
      const files = [...new Map(records.flatMap(record => record.files).map(file => [file.path, file])).values()];
      const dependencies = [...new Set(records.flatMap(record => record.dependencies))];
      return structuredClone({ ...component, dataVersion: manifest.dataVersion, registryDependencies: closure, dependencies, files });
    },
    getSkillFile({ path: file } = {}) {
      const files = manifest.skill.files;
      const references = Object.keys(files).filter(name => name.startsWith('references/')).sort();
      if (file == null || file === '') return structuredClone({ path: 'SKILL.md', content: files['SKILL.md'], references });
      if (typeof file !== 'string' || file.startsWith('/') || file.split(/[\\/]/).includes('..') || file === 'evals' || file.startsWith('evals/')) {
        throw new WerewolfError('WW_ARGUMENT', 'path must stay inside the skill folder.', { exitCode: 2 });
      }
      if (!Object.hasOwn(files, file)) throw new WerewolfError('WW_ARGUMENT', `Unknown skill file: ${file}.`, { exitCode: 2 });
      return { path: file, content: files[file] };
    },
    docsUrl({ name } = {}) {
      if (name === undefined) return `${manifest.siteUrl}/docs/installation`;
      if (byName.get(name)?.type !== 'registry:ui') throw new WerewolfError('WW_COMPONENT', `Unknown component: ${name}.`, { exitCode: 2 });
      return `${manifest.siteUrl}/components/${name}`;
    },
    search({ query, kind = 'all', cursor, limit, remote = [] } = {}) {
      if (typeof query !== 'string' || !query.trim() || query.length > 500 || !SEARCH_KINDS.includes(kind)) {
        throw new WerewolfError('WW_ARGUMENT', 'Search needs a non-empty query of at most 500 characters and a valid kind.', { exitCode: 2 });
      }
      const normalized = query.trim().toLowerCase();
      const terms = searchTerms(normalized);
      const matches = documents.filter(({ document }) => kind === 'all' || document.kind === kind)
        .map(({ document, fields }) => ({
          record: {
            ...document,
            ...(document.kind === 'component' && { dependencyCount: componentByName.get(document.name).dependencyCount }),
            score: document.name === normalized ? 3 : document.name.includes(normalized) ? 2 : 1,
          },
          relevance: relevance(terms, fields),
        }))
        .filter(match => match.relevance > 0)
        .concat(remoteSearchRecords(remote, { normalized, terms, kind }))
        .sort((a, b) => compareRanked({ ...a.record, relevance: a.relevance }, { ...b.record, relevance: b.relevance }))
        .map(match => match.record);
      return page(matches, { operation: 'search', query: normalized, kind, ...remoteFilter(remote), cursor, limit }, manifest.dataVersion);
    },
  };
}

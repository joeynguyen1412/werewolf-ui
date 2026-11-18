// Shared by the catalog and remote index search, so bundled and remote results rank on one scale.
const STOP_WORDS = new Set(['a', 'an', 'and', 'at', 'by', 'for', 'from', 'in', 'into', 'of', 'on', 'or', 'the', 'to', 'with']);

// A word in a component's name or title counts most, then its use cases (or a token or rule file name), then any other text.
export const FIELD_WEIGHTS = Object.freeze({ name: 3, useWhen: 2, text: 1 });

/** Query words to match. Stop words are dropped unless the query has nothing else. */
export function searchTerms(normalized) {
  const words = normalized.split(/\s+/).filter(Boolean);
  const kept = words.filter(word => !STOP_WORDS.has(word));
  return [...new Set(kept.length ? kept : words)];
}

const escape = term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A term matches where a word starts with it, so "load" finds "loading"; a plural also tries its singular. */
function termPattern(term) {
  const forms = [term];
  if (term.length > 3 && term.endsWith('s')) forms.push(term.slice(0, -1));
  return new RegExp(`(?:^|[^a-z0-9])(?:${forms.map(escape).join('|')})`);
}

/**
 * Relevance of one record: for each query word, the weight of the best field it appears in, summed.
 * `fields` maps a FIELD_WEIGHTS key to lowercase text. 0 means no query word matched.
 */
export function relevance(terms, fields) {
  return terms.reduce((total, term) => {
    const pattern = termPattern(term);
    const best = Math.max(0, ...Object.entries(fields)
      .filter(([, text]) => text && pattern.test(text))
      .map(([field]) => FIELD_WEIGHTS[field]));
    return total + best;
  }, 0);
}

// Components first: an agent should start from a component, then read the skill file it points to.
const KIND_ORDER = ['component', 'screen', 'effect', 'motion', 'token', 'rule'];
const kindRank = kind => {
  const index = KIND_ORDER.indexOf(kind);
  return index === -1 ? KIND_ORDER.length : index;
};
const compare = (left, right) => left < right ? -1 : left > right ? 1 : 0;

/** Exact name match (score) first, then relevance, then components before remote kinds, tokens and rules, then name. */
export function compareRanked(a, b) {
  return b.score - a.score || b.relevance - a.relevance || kindRank(a.kind) - kindRank(b.kind) || compare(a.name, b.name);
}

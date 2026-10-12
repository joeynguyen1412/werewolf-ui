import Color from 'colorjs.io';
import { compare } from './utilities.mjs';

export function spellingDistance(left, right) {
  let row = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 0; i < left.length; i++) {
    const next = [i + 1];
    for (let j = 0; j < right.length; j++) next.push(Math.min(next[j] + 1, row[j + 1] + 1, row[j] + (left[i] === right[j] ? 0 : 1)));
    row = next;
  }
  return row[right.length];
}

export function rankSuggestions(value, candidates, distance = spellingDistance) {
  return [...new Set(candidates)].map(name => ({ name, score: distance(value, name) }))
    .sort((a, b) => a.score - b.score || compare(a.name, b.name)).slice(0, 3).map(entry => entry.name);
}

export function uniqueTypo(value, candidates) {
  const ranked = rankSuggestions(value, candidates);
  if (!ranked.length || spellingDistance(value, ranked[0]) > 1) return null;
  if (ranked[1] && spellingDistance(value, ranked[0]) === spellingDistance(value, ranked[1])) return null;
  return ranked[0];
}

export function parseColor(value) {
  try { return new Color(value); } catch { return null; }
}

export function colorSuggestions(value, candidates, tokens) {
  const literal = parseColor(value);
  if (!literal) return rankSuggestions(value, candidates);
  return rankSuggestions(value, candidates, (_, name) => {
    const color = parseColor(tokens[name]);
    return color ? literal.deltaEOK(color) : Infinity;
  });
}

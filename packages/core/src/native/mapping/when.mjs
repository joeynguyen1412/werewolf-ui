// A structure `when` is a prop name, !prop (the prop is absent or false) or prop=value.
export function whenParts(when) {
  const negated = when.startsWith('!');
  const [name, expected] = (negated ? when.slice(1) : when).split('=');
  return { name, expected, negated };
}

export function whenName(when) {
  return when ? whenParts(when).name : undefined;
}

// Words follow the enum's own value order, so a spec with reordered keys emits the same bytes.
export function orderedWords(model, words) {
  const values = model.ir.props?.[words.prop]?.values ?? [];
  return values.filter(value => Object.hasOwn(words.words, value)).map(value => [value, words.words[value]]);
}

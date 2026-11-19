// A structure `when` is a prop name, !prop (the prop is absent or false) or prop=value.
export function whenParts(when) {
  const negated = when.startsWith('!');
  const [name, expected] = (negated ? when.slice(1) : when).split('=');
  return { name, expected, negated };
}

export function whenName(when) {
  return when ? whenParts(when).name : undefined;
}

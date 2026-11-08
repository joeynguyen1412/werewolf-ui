const pascal = (value) => String(value).replace(/(^|-)([a-z0-9])/g, (_, __, character) => character.toUpperCase());

const camel = (value) => pascal(value).replace(/^[A-Z]/, character => character.toLowerCase());

export function swiftEnumCase(value) {
  return camel(value);
}

export function kotlinEnumCase(value) {
  return pascal(value);
}

export function swiftProp(name) {
  if (name === 'disabled') return { environment: 'disabled', inverted: false };
  if (name === 'onPress') return 'action';
  return name;
}

export function kotlinProp(name) {
  if (name === 'disabled') return { parameter: 'enabled', inverted: true };
  if (name === 'onPress') return 'onClick';
  return name;
}

export function publicType(name) {
  return `Werewolf${pascal(name)}`;
}

export function tokenReference(name) {
  return `t.${name.replace(/-([a-z0-9])/g, (_, character) => character.toUpperCase())}`;
}

export function tokenName(reference) {
  const body = reference.startsWith('t.') ? reference.slice(2) : reference;
  return body.replace(/[A-Z]/g, character => `-${character.toLowerCase()}`).replace(/([a-z])(\d+)/g, '$1-$2');
}

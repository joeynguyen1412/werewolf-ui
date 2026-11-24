import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const componentsDirectory = fileURLToPath(new URL('../components/', import.meta.url));

export function nativeSpecs() {
  const specs = [];
  for (const file of readdirSync(componentsDirectory).filter((name) => name.endsWith('.spec.json')).sort()) {
    const spec = JSON.parse(readFileSync(componentsDirectory + file, 'utf8'));
    const status = spec.native?.status;
    if (status && (typeof status.ios === 'string' || typeof status.android === 'string')) specs.push(spec);
  }
  return specs.sort((left, right) => (left.name < right.name ? -1 : 1));
}

export function nativeNames({ status } = {}) {
  return nativeSpecs()
    .filter((spec) => status === undefined || spec.native.status.ios === status || spec.native.status.android === status)
    .map((spec) => spec.name);
}

export function pascal(name) {
  return name.split('-').map((part) => part[0].toUpperCase() + part.slice(1)).join('');
}

export function nativeTypeNames() {
  return nativeNames().map((name) => `Werewolf${pascal(name)}`);
}

export function nativeTitleList() {
  return nativeNames().map(pascal).sort((a, b) => a.localeCompare(b, 'en')).join(', ');
}

import { extractStyleSites, normalizeHelpers } from './sites.mjs';
import { WerewolfError } from '../errors.mjs';

/** Internal extraction stage. Token rules and the public core.lint operation follow in C2. */
export function createStyleAnalyzer({ dataVersion, classHelpers } = {}) {
  if (typeof dataVersion !== 'string' || !dataVersion.trim()) throw new WerewolfError('WW_ARGUMENT', 'Style analyzer requires a package data version.');
  const helpers = normalizeHelpers(classHelpers);
  return Object.freeze({ dataVersion, extractStyleSites(file) {
    return { dataVersion, ...extractStyleSites({ ...file, classHelpers: helpers }) };
  } });
}

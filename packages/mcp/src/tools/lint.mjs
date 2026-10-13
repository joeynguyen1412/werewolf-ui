import { validatedHandler } from '../result.mjs';

export function lint(core) {
  return validatedHandler('lint', core, ({ files, paths, rules }) => {
    if (paths !== undefined) {
      const error = new Error('Disk-backed lint is unavailable in D1. Submit files with source content.');
      error.code = 'WW_UNAVAILABLE';
      throw error;
    }
    return core.lint({ files, options: rules === undefined ? {} : { rules } });
  });
}

export const NATIVE_PROJECT = 'WW_NATIVE_PROJECT';
export const NATIVE_UNSUPPORTED = 'WW_NATIVE_UNSUPPORTED';

export function nativeUnsupported({ name, platform, status = 'none', deferred = {} }) {
  const list = Object.keys(deferred).length
    ? Object.entries(deferred).map(([key, values]) => `${key}: ${values.join(', ')}`).join('; ')
    : 'none';
  return new WerewolfError(NATIVE_UNSUPPORTED, `${name} is not generated for ${platform}. Status: ${status}. Deferred: ${list}.`, {
    exitCode: 2,
    details: { name, platform, status, deferred },
  });
}

export class WerewolfError extends Error {
  constructor(code, message, { exitCode = 1, cause, details } = {}) {
    super(message, { cause });
    this.name = 'WerewolfError';
    this.code = code;
    this.exitCode = exitCode;
    if (details !== undefined) this.details = details;
  }
}

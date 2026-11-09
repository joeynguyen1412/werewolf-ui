export const NATIVE_UNSUPPORTED = 'WW_NATIVE_UNSUPPORTED';

export class WerewolfError extends Error {
  constructor(code, message, { exitCode = 1, cause, details } = {}) {
    super(message, { cause });
    this.name = 'WerewolfError';
    this.code = code;
    this.exitCode = exitCode;
    if (details !== undefined) this.details = details;
  }
}

import { validatedHandler } from '../result.mjs';

export function getSkillFile(core) {
  return validatedHandler('get_skill_file', core, async (args) => core.getSkillFile(args));
}

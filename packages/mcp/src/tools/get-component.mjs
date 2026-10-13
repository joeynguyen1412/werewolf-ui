import { validatedHandler } from '../result.mjs';

function destinations(files) {
  return files.map(file => ({ sourcePath: file.path, target: file.target ?? file.path
    .replace(/^registry\/werewolf\/ui\//, 'components/ui/')
    .replace(/^registry\/werewolf\/(lib|hooks)\//, '$1/') }));
}

export function getComponent(core) {
  return validatedHandler('get_component', core, async args => {
    try {
      const component = await core.getComponent(args);
      return { ...component, installCommand: `npx werewolf-ui add ${args.name}`, destinations: destinations(component.files) };
    } catch (error) {
      if (error.code !== 'WW_COMPONENT') throw error;
      const matches = await core.search({ query: args.name, kind: 'component', limit: 3 });
      const fallback = matches.items.length ? matches.items : (await core.listComponents({ limit: 3 })).items;
      error.suggestions = fallback.map(item => item.name);
      throw error;
    }
  });
}

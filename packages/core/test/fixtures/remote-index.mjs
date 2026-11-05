// A small remote registry index for tests: one screen, one effect and one motion piece, two sharing an item.
export const screen = {
  name: 'team-members',
  kind: 'screen',
  title: 'Team members',
  summary: 'A settings page that lists the people in a workspace, their roles and pending invites.',
  useWhen: ['manage team members and roles', 'invite people to a workspace'],
  avoidWhen: ['edit my own profile'],
  item: 'settings',
  preview: { image: 'https://registry.example/previews/team-members.png' },
  usage: { api: '<SettingsApp />', example: 'import { SettingsApp } from "@/components/settings-app"\n\nexport default function Page() {\n\treturn <SettingsApp />\n}' },
  needs: { client: true, npm: [] },
  access: 'key',
  guide: 'https://registry.example/guides/settings',
  recipe: { shell: 'sidebar', regions: [{ region: 'list', components: ['table', 'avatar'] }] },
};

export const effect = {
  name: 'glow',
  kind: 'effect',
  title: 'Glow',
  summary: 'A soft pool of color under an element.',
  useWhen: ['make the main button stand out on a landing page'],
  item: 'effects',
  usage: { api: 'data-glow="strong"', example: '<Button data-glow>Get started</Button>' },
  needs: { client: false, npm: [] },
  access: 'key',
  appliesTo: 'attribute',
  reducedMotion: 'The glow holds still.',
  forcedColors: 'The glow is hidden.',
};

export const motion = {
  name: 'count-up',
  kind: 'motion',
  title: 'Count up',
  summary: 'A number that counts up to its value when it first appears.',
  useWhen: ['animate a key number on a dashboard'],
  item: 'effects',
  usage: { api: 'useCountUp(value)', example: 'const shown = useCountUp(total)' },
  needs: { client: true, npm: [] },
  access: 'open',
  appliesTo: 'hook',
  reducedMotion: 'The final value shows at once.',
};

export const remoteIndex = (entries = [screen, effect, motion], namespace = '@acme') =>
  ({ schemaVersion: 1, namespace, updated: '2026-11-05T00:00:00Z', entries });

export const source = { registry: 'https://registry.example', index: 'https://registry.example/r/index.json' };

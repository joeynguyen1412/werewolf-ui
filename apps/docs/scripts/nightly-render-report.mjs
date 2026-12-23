// What the nightly render check counts as news. No browser here: it takes what two looks at the site found, last night's
// report and the list of known findings, and sorts every finding into new, wider, open, fixed, seen once or known.

/**
 * @typedef {{ name: string, where: string, note: string }} Finding
 * @typedef {{ path: string, view: string, theme: string, findings: Finding[] }} Look
 * @typedef {{ path: string, view: string, name: string, where: string, note: string, reason: string, added: string }} Known
 * @typedef {{ path: string, view: string, themes: string[], since: string, new: boolean }} Place
 * @typedef {{ key: string, name: string, where: string, note: string, state: 'new' | 'wider' | 'open', since: string, picture: string | null, places: Place[] }} Fault
 * @typedef {Finding & { id: string, key: string, path: string, view: string, themes: string[] }} Seen
 * @typedef {{ commit: string, startedAt: string, finishedAt: string, url: string }} Run
 * @typedef {Finding & { path: string, view: string }} Listed
 * @typedef {{ schema: 1, news: boolean, firstRun: boolean, pages: number, run: Run, faults: Fault[], fixed: Listed[], unconfirmed: Listed[], known: Known[], staleKnown: Known[],
 *   counts: { new: number, wider: number, open: number, fixed: number, unconfirmed: number, known: number } }} Report
 */

const SITE = 'https://www.werewolf-ui.dev'

// Findings where the label alone does not say which fault it is: "page", or a bare tag.
const NOTE_IS_IDENTITY = new Set(['reduced-motion', 'page-error', 'page-load'])

const DATE_WORDS = /\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b/gi

/** The demos show today's date and live counts, so a label is compared without its numbers, months and weekdays. */
const plain = text => text.replace(DATE_WORDS, '*').replace(/\d+(?:st|nd|rd|th)?/g, '#')

const keyOf = ({ name, where, note }) => [name, plain(where), ...(NOTE_IS_IDENTITY.has(name) ? [plain(note)] : [])].join(' | ')
const idOf = (key, path, view) => [key, path, view].join(' | ')

/**
 * One entry per fault, page and width; dark and light are merged.
 * @param {Look[]} looks
 * @returns {Map<string, Seen>}
 */
export function placesOf(looks) {
  const places = new Map()
  for (const { path, view, theme, findings } of looks) {
    for (const finding of findings) {
      const key = keyOf(finding)
      const id = idOf(key, path, view)
      const place = places.get(id) ?? { ...finding, id, key, path, view, themes: [] }
      if (!place.themes.includes(theme)) place.themes.push(theme)
      places.set(id, place)
    }
  }
  return places
}

/**
 * Takes the known findings out. An entry matches one page, width, control and note, so a known control that gets smaller
 * is reported again.
 * @param {Look[]} looks
 * @param {Known[]} known
 */
export function withoutKnown(looks, known) {
  const hit = new Set()
  const rest = looks.map(look => ({
    ...look,
    findings: look.findings.filter(finding => {
      const entry = known.find(k => k.path === look.path && k.view === look.view && k.name === finding.name && plain(k.where) === plain(finding.where) && k.note === finding.note)
      if (entry) hit.add(entry)
      return !entry
    }),
  }))
  return { looks: rest, hit: known.filter(k => hit.has(k)), stale: known.filter(k => !hit.has(k)) }
}

/** @param {Report | null} previous */
export const openBefore = previous => new Map((previous?.faults ?? []).flatMap(fault => fault.places.map(place => [idOf(fault.key, place.path, place.view), { fault, place }])))

/**
 * Pages worth a second look: something is there that was not there last night, or the other way round.
 * @param {Report | null} previous
 * @param {Map<string, Seen>} seen
 * @returns {string[]}
 */
export function changedPaths(previous, seen) {
  const before = openBefore(previous)
  const paths = new Set()
  for (const [id, { path }] of seen) if (!before.has(id)) paths.add(path)
  for (const [id, { place }] of before) if (!seen.has(id)) paths.add(place.path)
  return [...paths].sort()
}

const listed = ({ name, where, note, path, view }) => ({ name, where, note, path, view })

/**
 * A new finding counts when both looks see it. An open one stays open until neither sees it, so one slow page can
 * neither raise an alarm nor close a fault.
 * @param {{ first: Look[], second: Look[], previous: Report | null, known: Known[], paths: string[], run: Run }} input
 * @returns {Report}
 */
export function buildReport({ first, second, previous, known, paths, run }) {
  const one = withoutKnown(first, known)
  const two = withoutKnown(second, known)
  const seen = placesOf(one.looks)
  const again = placesOf(two.looks)
  const before = openBefore(previous)
  const today = run.finishedAt.slice(0, 10)
  const down = new Set([...seen.values()].filter(place => place.name === 'page-load').map(place => place.path))

  /** @type {Map<string, Fault>} */
  const faults = new Map()
  const add = (place, since, isNew) => {
    const fault = faults.get(place.key) ?? { key: place.key, name: place.name, where: place.where, note: place.note, state: 'open', since, picture: null, places: [] }
    fault.places.push({ path: place.path, view: place.view, themes: place.themes, since, new: isNew })
    if (since < fault.since) fault.since = since
    faults.set(place.key, fault)
  }

  const unconfirmed = []
  for (const [id, place] of seen) {
    if (before.has(id)) add(place, before.get(id).place.since, false)
    else if (again.has(id)) add(place, today, true)
    else unconfirmed.push(listed(place))
  }
  const fixed = []
  for (const [id, { fault, place }] of before) {
    if (seen.has(id)) continue
    const old = { ...fault, ...place }
    if (paths.includes(place.path) && (again.has(id) || down.has(place.path))) add(old, place.since, false)
    else fixed.push(listed(old))
  }
  for (const fault of faults.values()) {
    fault.picture = previous?.faults.find(({ key }) => key === fault.key)?.picture ?? null
    if (fault.places.every(place => place.new)) fault.state = 'new'
    else if (fault.places.some(place => place.new)) fault.state = 'wider'
  }

  const rank = { new: 0, wider: 1, open: 2 }
  const all = [...faults.values()].sort((a, b) => rank[a.state] - rank[b.state] || a.key.localeCompare(b.key))
  const count = state => all.filter(fault => fault.state === state).length
  const counts = { new: count('new'), wider: count('wider'), open: count('open'), fixed: new Set(fixed.map(keyOf)).size, unconfirmed: unconfirmed.length, known: one.hit.length }
  return {
    schema: 1, news: counts.new + counts.wider > 0, firstRun: !previous, pages: paths.length, run, counts,
    faults: all, fixed, unconfirmed, known: one.hit, staleKnown: one.stale,
  }
}

const code = text => `\`${text.replace(/`/g, "'")}\``
const link = path => `[${path}](${SITE}${path})`

/** @param {Fault} fault */
function faultLines(fault) {
  const shown = fault.state === 'wider' ? fault.places.filter(place => place.new) : fault.places
  const lines = [`### ${fault.name}: ${code(fault.where)}`, '', fault.note, '']
  for (const view of new Set(shown.map(place => place.view))) {
    const paths = shown.filter(place => place.view === view).map(place => place.path)
    lines.push(`- ${view}, ${fault.state === 'wider' ? 'now also on ' : ''}${paths.slice(0, 5).map(link).join(', ')}${paths.length > 5 ? ` and ${paths.length - 5} more` : ''}`)
  }
  if (fault.state !== 'new') lines.push(`- First seen ${fault.since}`)
  lines.push('', fault.picture ? `![${fault.name}](${fault.picture})` : 'No picture.', '')
  return lines
}

/**
 * The page a person opens. report.json has every place; this names at most five pages per width.
 * @param {Report} report
 */
export function markdown(report) {
  const { counts, run, faults } = report
  const lines = ['# Nightly render check', '',
    report.news ? `**${counts.new} new**, ${counts.wider} on more pages, ${counts.open} still open, ${counts.fixed} fixed.` : `Nothing new. ${counts.open} still open, ${counts.fixed} fixed.`, '',
    `${report.pages} pages at desktop and phone width, dark and light. Commit ${run.commit.slice(0, 7)}, finished ${run.finishedAt}.${run.url ? ` [Run](${run.url})` : ''}`, '',
    'Findings are candidates for a person to look at, not a verdict. What each one means: `docs/proposals/render-check.md` on `main`.', '']
  if (report.firstRun) lines.push('First run: there is no earlier night to compare with, so every finding is new.', '')
  for (const [state, title] of [['new', 'New'], ['wider', 'On more pages']]) {
    const group = faults.filter(fault => fault.state === state)
    if (group.length) lines.push(`## ${title}`, '', ...group.flatMap(faultLines))
  }
  const list = (title, items) => { if (items.length) lines.push(`## ${title}`, '', ...items, '') }
  const row = item => `- ${item.name}: ${code(item.where)}, ${item.note} (${item.path}, ${item.view})`
  list('Still open', faults.filter(fault => fault.state === 'open').map(fault => `- ${fault.name}: ${code(fault.where)}, ${fault.note} (since ${fault.since}, ${fault.places.length} place(s))${fault.picture ? `, [picture](${fault.picture})` : ''}`))
  list('Fixed', report.fixed.map(row))
  list('Seen in one look only, not counted', report.unconfirmed.map(row))
  list('Known, left out', report.known.map(entry => `${row(entry)}: ${entry.reason}`))
  list('Known entries that match nothing: remove or correct them', report.staleKnown.map(row))
  return lines.join('\n')
}

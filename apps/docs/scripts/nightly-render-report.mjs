// What the nightly render check counts as news. No browser here: it takes what two looks at the site found, last night's
// report and the list of known findings, and sorts every finding into new, wider, open, fixed, seen once or known.

/**
 * @typedef {{ name: string, where: string, note: string }} Finding
 * @typedef {{ path: string, view: string, theme: string, findings: Finding[] }} Look
 * @typedef {{ paths: string[], views: string[], name: string, where: string, notes?: string[], reason: string, added: string }} Known
 * @typedef {{ path: string, view: string, where: string, note: string, themes: string[], since: string, new: boolean }} Place
 * @typedef {{ key: string, name: string, where: string, state: 'new' | 'wider' | 'open', since: string, picture: string | null, places: Place[] }} Fault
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

/** The control without its text, when its data-slot already says what it is: every cell of a grid is one kind. Button is every kind. */
const kindOf = where => where.replace(/(\[data-slot=(?!button\])[^\]]+\]) "[^"]*"/g, '$1')

const joined = ({ name, note }, where, ...rest) => [name, plain(where), ...(NOTE_IS_IDENTITY.has(name) ? [plain(note)] : []), ...rest].join(' | ')
/** One fault: a kind of control and what is wrong with it. */
const keyOf = finding => joined(finding, kindOf(finding.where))
/** One control on one page at one width: what last night is compared by. */
const idOf = place => joined(place, place.where, place.path, place.view)

/**
 * One entry per fault, page and width; dark and light are merged.
 * @param {Look[]} looks
 * @returns {Map<string, Seen>}
 */
export function placesOf(looks) {
  const places = new Map()
  for (const { path, view, theme, findings } of looks) {
    for (const finding of findings) {
      const id = idOf({ ...finding, path, view })
      const place = places.get(id) ?? { ...finding, id, key: keyOf(finding), path, view, themes: [] }
      if (!place.themes.includes(theme)) place.themes.push(theme)
      places.set(id, place)
    }
  }
  return places
}

const knownEntry = (known, { name, where, note, path, view }) => known.find(k => k.paths.includes(path) && k.views.includes(view) && k.name === name
  && [plain(where), plain(kindOf(where))].includes(plain(k.where)) && (!k.notes || k.notes.includes(note)))

/**
 * Takes the known findings out. An entry names pages, widths and one control or kind of control. With notes, a control
 * that gets smaller is reported again; without them any size is left out.
 * @param {Look[]} looks
 * @param {Known[]} known
 */
export function withoutKnown(looks, known) {
  const hit = new Set()
  const rest = looks.map(look => ({
    ...look,
    findings: look.findings.filter(finding => {
      const entry = knownEntry(known, { ...finding, path: look.path, view: look.view })
      if (entry) hit.add(entry)
      return !entry
    }),
  }))
  return { looks: rest, hit: known.filter(k => hit.has(k)), stale: known.filter(k => !hit.has(k)) }
}

/**
 * Every place that was open last night, by id. One that the known list covers since then is left out, or it would read as
 * fixed. The first published report kept the control and the note on the fault, not on each place.
 * @param {Report | null} previous
 * @param {Known[]} known
 */
export const openBefore = (previous, known) => new Map((previous?.faults ?? []).flatMap(fault => fault.places
  .map(place => ({ where: fault.where, note: fault.note, ...place, name: fault.name }))
  .filter(place => !knownEntry(known, place))
  .map(place => [idOf(place), { fault, place }])))

/**
 * Pages worth a second look: something is there that was not there last night, or the other way round.
 * @param {Report | null} previous
 * @param {Map<string, Seen>} seen
 * @param {Known[]} known
 * @returns {string[]}
 */
export function changedPaths(previous, seen, known) {
  const before = openBefore(previous, known)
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
  const before = openBefore(previous, known)
  const today = run.finishedAt.slice(0, 10)
  const down = new Set([...seen.values()].filter(place => place.name === 'page-load').map(place => place.path))

  /** @type {Map<string, Fault>} */
  const faults = new Map()
  const add = (place, since, isNew) => {
    const fault = faults.get(place.key) ?? { key: place.key, name: place.name, where: kindOf(place.where), state: 'open', since, picture: null, places: [] }
    fault.places.push({ path: place.path, view: place.view, where: place.where, note: place.note, themes: place.themes, since, new: isNew })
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
  for (const [id, { place }] of before) {
    if (seen.has(id)) continue
    const old = { ...place, key: keyOf(place) }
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

const some = (items, max, more) => items.slice(0, max).join(', ') + (items.length > max ? ` and ${items.length - max} ${more}` : '')

/** @param {Fault} fault */
function faultLines(fault) {
  const shown = fault.state === 'wider' ? fault.places.filter(place => place.new) : fault.places
  const lines = [`### ${fault.name}: ${code(fault.where)}`, '']
  for (const view of new Set(shown.map(place => place.view))) {
    const places = shown.filter(place => place.view === view)
    const labels = new Set(places.map(place => place.where.slice(fault.where.length).trim()).filter(Boolean))
    const controls = labels.size > 1 ? `. ${labels.size} controls, such as ${code([...labels][0])}` : ''
    lines.push(`- ${view}: ${[...new Set(places.map(place => place.note))].slice(0, 5).join('; ')}${controls}, ${fault.state === 'wider' ? 'now also ' : ''}on ${some([...new Set(places.map(place => link(place.path)))], 5, 'more pages')}`)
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
  list('Still open', faults.filter(fault => fault.state === 'open').map(fault => `- ${fault.name}: ${code(fault.where)}, ${fault.places[0].note} on ${some([...new Set(fault.places.map(place => link(place.path)))], 5, 'more pages')}, since ${fault.since}${fault.picture ? `, [picture](${fault.picture})` : ''}`))
  list('Fixed', report.fixed.map(row))
  list('Seen in one look only, not counted', report.unconfirmed.map(row))
  const entryRow = entry => `- ${entry.name}: ${code(entry.where)} on ${some(entry.paths, 5, 'more pages')}: ${entry.reason}`
  list('Known, left out', report.known.map(entryRow))
  list('Known entries that match nothing: remove or correct them', report.staleKnown.map(entryRow))
  return lines.join('\n')
}

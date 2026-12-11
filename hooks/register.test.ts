import { expect, test } from 'claude-code/testing'

const STEP = { turnId: 't1', index: 0, model: 'claude-opus-5-5', messageCount: 1 }
const done = (e: { turnId: string; index: number }) => ({
  turnId: e.turnId,
  index: e.index,
  answer: '',
  toolUses: [],
  stopReason: 'end_turn' as const,
  usage: null,
})

const CASES = [
  ['opus-sonnet', 'plan', 'opus'],
  ['opus-sonnet', 'default', 'sonnet'],
  ['fable-sonnet', 'plan', 'claude-fable-5-2'],
  ['fable-sonnet', 'auto', 'sonnet'],
  ['opus-haiku', 'plan', 'claude-opus-5-5'],
  ['opus-haiku', 'auto', 'claude-haiku-5-5'],
  ['fable-haiku', 'plan', 'claude-fable-5-2'],
  ['fable-haiku', 'auto', 'claude-haiku-5-5'],
  ['fable-opus', 'plan', 'claude-fable-5-2'],
  ['fable-opus', 'auto', 'claude-opus-5-5'],
] as const

for (const [combo, mode, want] of CASES) {
  test(`${combo} in ${mode} mode asks ${want}`, async ($, on) => {
    let seen = ''
    on('store.get', () => ({ value: combo }))
    on('state.get', () => ({ value: { value: mode, version: 1 } }))
    on('turn.step', async function* (_, e) {
      seen = e.model
      return done(e)
    })
    for await (const _ of $.turn.step(STEP)) void _
    expect(seen).toBe(want)
  })
}

test('off leaves the model alone', async ($, on) => {
  let seen = ''
  on('store.get', () => ({ value: undefined }))
  on('turn.step', async function* (_, e) {
    seen = e.model
    return done(e)
  })
  for await (const _ of $.turn.step(STEP)) void _
  expect(seen).toBe('claude-opus-5-5')
})

test('a value an older version stored is treated as off', async ($, on) => {
  let seen = ''
  on('store.get', () => ({ value: 'claude-fable-5-2' }))
  on('turn.step', async function* (_, e) {
    seen = e.model
    return done(e)
  })
  for await (const _ of $.turn.step(STEP)) void _
  expect(seen).toBe('claude-opus-5-5')
})

test('status line names the model in use', async ($, on) => {
  const lines: (string | undefined)[] = []
  on('store.get', () => ({ value: 'fable-haiku' }))
  on('state.get', () => ({ value: { value: 'auto', version: 1 } }))
  on('command.register', () => ({ value: { command: 'x' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.status', (_, e) => (lines.push((e as { text?: string }).text), { value: undefined }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  expect(lines.at(-1)).toBe('fable → [haiku]')
})

test('a pick stored under an old name keeps working', async ($, on) => {
  let seen = ''
  on('store.get', () => ({ value: 'fablehaiku' }))
  on('state.get', () => ({ value: { value: 'plan', version: 1 } }))
  on('turn.step', async function* (_, e) {
    seen = e.model
    return done(e)
  })
  for await (const _ of $.turn.step(STEP)) void _
  expect(seen).toBe('claude-fable-5-2')
})

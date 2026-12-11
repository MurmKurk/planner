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
  ['opusplan', 'plan', 'opus'],
  ['opusplan', 'default', 'sonnet'],
  ['fableplan', 'plan', 'claude-fable-5-2'],
  ['fableplan', 'auto', 'sonnet'],
  ['opushaiku', 'plan', 'claude-opus-5-5'],
  ['opushaiku', 'auto', 'claude-haiku-5-5'],
  ['fablehaiku', 'plan', 'claude-fable-5-2'],
  ['fablehaiku', 'auto', 'claude-haiku-5-5'],
  ['fableopus', 'plan', 'claude-fable-5-2'],
  ['fableopus', 'auto', 'claude-opus-5-5'],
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
  on('store.get', () => ({ value: 'fablehaiku' }))
  on('state.get', () => ({ value: { value: 'auto', version: 1 } }))
  on('command.register', () => ({ value: { command: 'x' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.status', (_, e) => (lines.push((e as { text?: string }).text), { value: undefined }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  expect(lines.at(-1)).toBe('fablehaiku: haiku')
})

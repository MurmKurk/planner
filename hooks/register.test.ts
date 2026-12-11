import { expect, test } from 'claude-code/testing'

const STEP = { turnId: 't1', index: 0, model: 'claude-opus-5-5', messageCount: 1 }

for (const [mode, want] of [['plan', 'opus'], ['default', 'sonnet']] as const) {
  test(`on, mode ${mode} asks ${want}`, async ($, on) => {
    let seen = ''
    on('store.get', () => ({ value: 'opus' }))
    on('state.get', () => ({ value: { value: mode, version: 1 } }))
    on('turn.step', async function* (_, e) {
      seen = e.model
      return { turnId: e.turnId, index: e.index, answer: '', toolUses: [], stopReason: 'end_turn', usage: null }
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
    return { turnId: e.turnId, index: e.index, answer: '', toolUses: [], stopReason: 'end_turn', usage: null }
  })
  for await (const _ of $.turn.step(STEP)) void _
  expect(seen).toBe('claude-opus-5-5')
})

test('fableplan plans with fable', async ($, on) => {
  let seen = ''
  on('store.get', () => ({ value: 'claude-fable-5-2' }))
  on('state.get', () => ({ value: { value: 'plan', version: 1 } }))
  on('turn.step', async function* (_, e) {
    seen = e.model
    return { turnId: e.turnId, index: e.index, answer: '', toolUses: [], stopReason: 'end_turn', usage: null }
  })
  for await (const _ of $.turn.step(STEP)) void _
  expect(seen).toBe('claude-fable-5-2')
})

test('status line names the model in use', async ($, on) => {
  const lines: (string | undefined)[] = []
  on('store.get', () => ({ value: 'claude-fable-5-2' }))
  on('state.get', () => ({ value: { value: 'plan', version: 1 } }))
  on('command.register', () => ({ value: { command: 'x' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.status', (_, e) => (lines.push((e as { text?: string }).text), { value: undefined }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  expect(lines.at(-1)).toBe('fableplan: fable')
})

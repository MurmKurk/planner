import type { EngineInterface, Register } from 'claude-code'

const MODE = { plugin: 'engine', key: 'mode' } as const
// One command per combination: the model in plan mode, the model otherwise.
const COMBOS = {
  opusplan: { plan: 'opus', run: 'sonnet' },
  fableplan: { plan: 'claude-fable-5-2', run: 'sonnet' },
  opushaiku: { plan: 'claude-opus-5-5', run: 'claude-haiku-5-5' },
  fablehaiku: { plan: 'claude-fable-5-2', run: 'claude-haiku-5-5' },
  fableopus: { plan: 'claude-fable-5-2', run: 'claude-opus-5-5' },
} as const
type Combo = keyof typeof COMBOS

// "claude-fable-5-2" -> "fable"; aliases such as "sonnet" stay as they are.
const label = (model: string) => model.replace(/^claude-/, '').replace(/-\d.*$/, '')
const isCombo = (name: unknown): name is Combo => typeof name === 'string' && name in COMBOS

// Status line: which model the next request uses, e.g. "fablehaiku: haiku".
function show($: EngineInterface, name: unknown, mode: unknown) {
  if (!isCombo(name)) return $.ui.status(undefined)
  const { plan, run } = COMBOS[name]
  $.ui.status(`${name}: ${label(mode === 'plan' ? plan : run)}`)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    for (const [name, { plan, run }] of Object.entries(COMBOS)) {
      await $.command.register({
        name,
        description: `Toggle ${name}: ${label(plan)} while planning, ${label(run)} otherwise`,
      })
    }
    show($, await $.store.get('combo'), (await $.state.get(MODE)).value)

    return next(e)
  })

  on('command.run', { command: ['opusplan', 'fableplan', 'opushaiku', 'fablehaiku', 'fableopus'] }, async ($, e) => {
    const name = e.command as Combo
    const { plan, run } = COMBOS[name]
    const isOn = (await $.store.get('combo')) !== name
    if (isOn) await $.store.set('combo', name)
    else await $.store.delete('combo')
    show($, isOn ? name : undefined, (await $.state.get(MODE)).value)

    return {
      text: isOn
        ? `${name} on: ${label(plan)} in plan mode, ${label(run)} otherwise.`
        : `${name} off: the model picker decides again.`,
    }
  })

  // Plan mode toggled: move the status line along without waiting for a message.
  on('state.set', { plugin: 'engine', key: 'mode' }, async ($, e, next) => {
    show($, await $.store.get('combo'), e.value)

    return next(e)
  })

  // Main loop only: subagents keep the model they were given.
  on('turn.step', async function* ($, e, next) {
    const name = await $.store.get('combo')
    if (e.agentId !== undefined || !isCombo(name)) return yield* next(e)
    const { value: mode } = await $.state.get(MODE)
    const { plan, run } = COMBOS[name]

    return yield* next({ ...e, model: mode === 'plan' ? plan : run })
  })
}

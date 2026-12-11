import type { EngineInterface, Register } from 'claude-code'

const MODE = { plugin: 'engine', key: 'mode' } as const
// The planner model per command; execution is always Sonnet.
const PLANNERS = { opusplan: 'opus', fableplan: 'claude-fable-5-2' } as const

// Status line: which model the next request uses, e.g. "fableplan: fable".
function show($: EngineInterface, planner: unknown, mode: unknown) {
  const name = Object.entries(PLANNERS).find(([, m]) => m === planner)?.[0]
  if (!name) return $.ui.status(undefined)
  $.ui.status(`${name}: ${mode === 'plan' ? name.replace('plan', '') : 'sonnet'}`)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    for (const [name, model] of Object.entries(PLANNERS)) {
      await $.command.register({
        name,
        description: `Toggle ${name}: ${model} while planning, Sonnet otherwise`,
      })
    }
    show($, await $.store.get('planner'), (await $.state.get(MODE)).value)

    return next(e)
  })

  on('command.run', { command: ['opusplan', 'fableplan'] }, async ($, e) => {
    const name = e.command as keyof typeof PLANNERS
    const model = PLANNERS[name]
    const isOn = (await $.store.get('planner')) !== model
    if (isOn) await $.store.set('planner', model)
    else await $.store.delete('planner')
    show($, isOn ? model : undefined, (await $.state.get(MODE)).value)

    return {
      text: isOn
        ? `${name} on: ${model} in plan mode, Sonnet otherwise.`
        : `${name} off: the model picker decides again.`,
    }
  })

  // Plan mode toggled: move the status line along without waiting for a message.
  on('state.set', { plugin: 'engine', key: 'mode' }, async ($, e, next) => {
    show($, await $.store.get('planner'), e.value)

    return next(e)
  })

  // Main loop only: subagents keep the model they were given.
  on('turn.step', async function* ($, e, next) {
    const planner = await $.store.get('planner')
    if (e.agentId !== undefined || typeof planner !== 'string') return yield* next(e)
    const { value: mode } = await $.state.get(MODE)

    return yield* next({ ...e, model: mode === 'plan' ? planner : 'sonnet' })
  })
}

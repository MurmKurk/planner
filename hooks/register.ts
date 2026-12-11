import type { EngineInterface, Register } from 'claude-code'

const MODE = { plugin: 'engine', key: 'mode' } as const
// One command per pair, named planner-builder: the model in plan mode, then the model otherwise.
const COMBOS = {
  'opus-sonnet': { plan: 'opus', run: 'sonnet' },
  'fable-sonnet': { plan: 'claude-fable-5-2', run: 'sonnet' },
  'opus-haiku': { plan: 'claude-opus-5-5', run: 'claude-haiku-5-5' },
  'fable-haiku': { plan: 'claude-fable-5-2', run: 'claude-haiku-5-5' },
  'fable-opus': { plan: 'claude-fable-5-2', run: 'claude-opus-5-5' },
} as const
type Combo = keyof typeof COMBOS
const NAMES = Object.keys(COMBOS) as Combo[]

// Names an earlier version stored, so a pick made before the rename keeps working.
const RENAMED: Record<string, Combo> = {
  opusplan: 'opus-sonnet',
  fableplan: 'fable-sonnet',
  opushaiku: 'opus-haiku',
  fablehaiku: 'fable-haiku',
  fableopus: 'fable-opus',
}

// "claude-fable-5-2" -> "fable"; aliases such as "sonnet" stay as they are.
const label = (model: string) => model.replace(/^claude-/, '').replace(/-\d.*$/, '')

async function current($: EngineInterface): Promise<Combo | undefined> {
  const stored = await $.store.get('combo')
  if (typeof stored !== 'string') return undefined
  if (stored in COMBOS) return stored as Combo
  return RENAMED[stored]
}

// Status line: both models, the one the next request uses in brackets, e.g. "fable → [haiku]".
function show($: EngineInterface, name: Combo | undefined, mode: unknown) {
  if (!name) return $.ui.status(undefined)
  const plan = label(COMBOS[name].plan)
  const run = label(COMBOS[name].run)
  $.ui.status(mode === 'plan' ? `[${plan}] → ${run}` : `${plan} → [${run}]`)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    for (const name of NAMES) {
      const { plan, run } = COMBOS[name]
      await $.command.register({
        name,
        description: `Toggle: ${label(plan)} while planning, ${label(run)} otherwise`,
      })
    }
    show($, await current($), (await $.state.get(MODE)).value)
    return next(e)
  })

  on('command.run', { command: NAMES }, async ($, e) => {
    const name = e.command as Combo
    const { plan, run } = COMBOS[name]
    const isOn = (await current($)) !== name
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
    show($, await current($), e.value)
    return next(e)
  })

  // Main loop only: subagents keep the model they were given.
  on('turn.step', async function* ($, e, next) {
    const name = await current($)
    if (e.agentId !== undefined || !name) return yield* next(e)
    const { value: mode } = await $.state.get(MODE)
    const { plan, run } = COMBOS[name]
    return yield* next({ ...e, model: mode === 'plan' ? plan : run })
  })
}

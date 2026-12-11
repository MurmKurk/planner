# planner

**Plan with a strong model, build with a cheaper one, in the Claude desktop app.**

`planner` is a [Claude Code](https://claude.com/claude-code) mod that adds `opusplan`-style model switching where the app's model picker has none. Turn it on once, and every request is routed by your permission mode:

| Mode | Model used |
| --- | --- |
| Plan mode | the planner you picked: **Opus** (`/opusplan`) or **Fable** (`/fableplan`) |
| Any other mode (Auto, default, accept edits, ...) | **Sonnet** |

Subagents are left alone and keep the model they were given.

## Install

Type this at the prompt of a Claude Code session:

```
/plugin install planner --marketplace MurmKurk/planner
```

Answer `y` to add the marketplace, then pick a scope. Restart the session if the commands below do not show up.

## Use

1. Type `/fableplan` (Fable plans) or `/opusplan` (Opus plans). The reply says it is on.
2. Switch the permission mode to **Plan mode** and send a message. The planner answers.
3. Switch back to Auto (or any other mode). Sonnet answers.
4. Type the same command again to turn it off. Your model picker then decides again.

Only one planner is active at a time: typing the other command replaces it.

The status line under the prompt shows what the **next** request will use, and follows the mode as you toggle it:

```
planner  fableplan: fable     <- plan mode is on
planner  fableplan: sonnet    <- any other mode
```

| Command | Planner | Model id |
| --- | --- | --- |
| `/opusplan` | Opus | `opus` |
| `/fableplan` | Fable | `claude-fable-5-2` |

## Good to know

- **The model picker does not change.** It keeps showing the model you chose, because the mod switches per request and never touches that setting. The status line is the place to look. For proof, the session log (`~/.claude/projects/.../<session>.jsonl`) records the model that answered each message.
- **While a planner is on, it overrides the picker** for every request, also outside plan mode (Sonnet). Turn it off to get your picker back.
- **The mode is read when the request goes out.** Switching mode between two messages is enough; no restart is needed.
- **Fable needs access.** If your account cannot use the Fable model, `/fableplan` requests may fail in plan mode. Use `/opusplan` or turn it off.
- **Your choice is remembered** across sessions.

## Change a model

The model ids live at the top of [`hooks/register.ts`](hooks/register.ts):

```ts
const PLANNERS = { opusplan: 'opus', fableplan: 'claude-fable-5-2' } as const
```

Edit an id, or add a line to get a third command. The execution model (`'sonnet'`) is set in the `turn.step` hook at the bottom of the same file.

## How it works

A mod is a small hooks module that Claude Code loads. This one hooks three things:

- `turn.step`: runs before each model request. It reads the permission mode and rewrites the request's `model`.
- `state.set` on the engine's `mode`: updates the status line the moment you change mode.
- `command.run`: the `/opusplan` and `/fableplan` toggles, stored with `$.store` so they survive restarts.

## Develop

```
claude plugin validate .
claude plugin test .
```

The tests run against a simulated engine, so they check the routing logic, not the app itself.

## License

[MIT](LICENSE)

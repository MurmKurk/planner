# planner

**Plan with one model, build with another, in the Claude desktop app.**

`planner` is a [Claude Code](https://claude.com/claude-code) mod that adds `opusplan`-style model switching where the app's model picker has none. Turn on a combination once, and every request is routed by your permission mode: one model in **plan mode**, another in every other mode.

## Combinations

| Command | Plan mode | Every other mode | Model ids |
| --- | --- | --- | --- |
| `/opus-sonnet` | Opus | Sonnet | `opus` / `sonnet` |
| `/fable-sonnet` | Fable 5.2 | Sonnet | `claude-fable-5-2` / `sonnet` |
| `/opus-haiku` | Opus 5.5 | Haiku 5.5 | `claude-opus-5-5` / `claude-haiku-5-5` |
| `/fable-haiku` | Fable 5.2 | Haiku 5.5 | `claude-fable-5-2` / `claude-haiku-5-5` |
| `/fable-opus` | Fable 5.2 | Opus 5.5 | `claude-fable-5-2` / `claude-opus-5-5` |

Every name reads **planner-builder**: the first model plans, the second does the work. `/opus-sonnet` is the CLI's `opusplan`.

Subagents are left alone and keep the model they were given.

## Install

Type this at the prompt of a Claude Code session:

```
/plugin install planner --marketplace MurmKurk/planner
```

Answer `y` to add the marketplace, then pick a scope. Restart the session if the commands do not show up.

## Use

1. Type a command from the table, for example `/fable-haiku`. The reply says it is on.
2. Switch the permission mode to **Plan mode** and send a message. The plan model answers.
3. Switch back to Auto (or any other mode). The other model answers.
4. Type the same command again to turn it off. Your model picker then decides again.

Only one combination is active at a time: typing another command replaces it.

The status line under the prompt shows both models, with the one the **next** request uses in brackets. It follows the mode as you toggle it:

```
planner  [fable] → haiku     <- plan mode is on
planner  fable → [haiku]     <- any other mode
```

## Good to know

- **The model picker does not change.** It keeps showing the model you chose, because the mod switches per request and never touches that setting. The status line is the place to look. For proof, the session log (`~/.claude/projects/.../<session>.jsonl`) records the model that answered each message.
- **While a combination is on, it overrides the picker** for every request. Turn it off to get your picker back.
- **The mode is read when the request goes out.** Switching mode between two messages is enough; no restart is needed.
- **Models need access.** If your account cannot use a model in a combination (Fable, for example), requests to it may fail. Pick another combination or turn it off.
- **Your choice is remembered** across sessions. A pick made under the old names (`/opusplan`, `/fableplan`, ...) carries over to the new one.

## Change a model

Every combination is one line at the top of [`hooks/register.ts`](hooks/register.ts):

```ts
const COMBOS = {
  'opus-sonnet': { plan: 'opus', run: 'sonnet' },
  'fable-opus': { plan: 'claude-fable-5-2', run: 'claude-opus-5-5' },
  // ...
} as const
```

Edit an id, or add a line for a new combination: its key becomes the command.

## How it works

A mod is a small hooks module that Claude Code loads. This one hooks four things:

- `turn.step`: runs before each model request. It reads the permission mode and rewrites the request's `model`.
- `state.set` on the engine's `mode`: updates the status line the moment you change mode.
- `command.run`: the toggles, stored with `$.store` so they survive restarts.
- `session.start`: registers the commands.

## Develop

```
claude plugin validate .
claude plugin test .
```

The tests run against a simulated engine, so they check the routing logic, not the app itself.

## License

[MIT](LICENSE)

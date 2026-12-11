# planner

A Claude Code mod that brings `opusplan`-style model switching to the Claude desktop app, with a choice of planner: plan with Opus or Fable, execute with Sonnet.

The desktop app's model picker has no `opusplan`. This mod hooks each model request: while plan mode is on it asks for the planner model, otherwise for Sonnet. Subagents keep the model they were given.

## Install

```
/plugin install planner --marketplace MurmKurk/planner
```

## Use

- `/opusplan` toggles Opus in plan mode, Sonnet otherwise.
- `/fableplan` toggles Fable (`claude-fable-5-2`) in plan mode, Sonnet otherwise.
- Only one planner is active at a time. Typing the active command again turns it off and the model picker decides again.
- The status line shows the model the next request uses, for example `fableplan: sonnet`.

## Good to know

- The model picker keeps showing the model you chose. The mod switches per request and does not change that setting. The session log shows the model that really answered.
- While a planner is on, the mod overrides the picker for every request, also outside plan mode (Sonnet).
- The Fable model id is hard-coded in `hooks/register.ts`. Change it there if you want another model.
- Tests: `claude plugin test .`

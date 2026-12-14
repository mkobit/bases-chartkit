# End-to-end testing

[scripts/run-e2e.ts](../scripts/run-e2e.ts) starts one Obsidian instance per suite (`standard`, `light`, `dark`) and runs `bun test` over `e2e/*.e2e.ts` through the Chrome DevTools Protocol fixture in [obsidian.ts](fixtures/obsidian.ts). Use `bun run test:e2e:headless` for `xvfb-run` execution.

## Use the internal Obsidian API

Use `evaluateObsidian` to inspect or change Obsidian state through the internal API instead of scraping the UI.

## Context isolation

`evaluateObsidian` serializes the callback with `.toString()` and runs it in the Obsidian renderer. Variables from the test scope are not available inside the callback. Pass all inputs explicitly in the third argument:

```typescript
await evaluateObsidian(page, async (app, args: { filename: string }) => {
  await app.vault.create(args.filename, '')
}, { filename })
```

## Internal API types

[obsidian-internal.d.ts](obsidian-internal.d.ts) augments `App` with internal members (`app.plugins`, `app.setting`, `app.internalPlugins`). Add new internal API declarations there when a test needs them.

## Screenshot verification

[scripts/survey-chart-types.ts](../scripts/survey-chart-types.ts) writes chart screenshots to `docs/images/chart-types/`. Follow [AGENTS.md](../AGENTS.md#screenshot-review) before you commit screenshot changes.

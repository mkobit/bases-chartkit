# End-to-end testing

[scripts/run-e2e.ts](../scripts/run-e2e.ts) starts one Obsidian instance per suite (`standard`, `light`, `dark`, `mobile`).
It runs `bun test` over `e2e/*.e2e.ts` through the Chrome DevTools Protocol fixture in [obsidian.ts](fixtures/obsidian.ts).
Use `bun run test:e2e:headless` for `xvfb-run` execution.

## Use the internal Obsidian API

Use `evaluateObsidian` to inspect or change Obsidian state through the internal API instead of scraping the UI.

## Context isolation

`evaluateObsidian` serializes the callback with `.toString()` and runs it in the Obsidian renderer.
Test-scope variables are not available inside the callback.
Pass all inputs in the third argument:

```typescript
await evaluateObsidian(page, async (app, args: { filename: string }) => {
  await app.vault.create(args.filename, '')
}, { filename })
```

## Shared state

All tests of a suite use the same Obsidian instance.
Before each test, the fixture closes the Bases tabs and the open windows, which also removes the charts.
After each test, [shared-state.ts](fixtures/shared-state.ts) compares the vault files, plugin settings, and appearance with the state before the test, and the test fails if they are different.
Restore each change that a test makes.

To run a suite with a different Obsidian version, set `OBSIDIAN_APP_VERSION` and `OBSIDIAN_INSTALLER_VERSION`.
The scheduled workflow [e2e-latest.yml](../.github/workflows/e2e-latest.yml) sets both to `latest`.

## Containers

The headless suite runs in a plain Docker container that has the Electron libraries and `xvfb`.
Start the container with `--init`, or `xvfb-run` does not start the tests.
Use `--shm-size=2g`: with the default 64 MB of shared memory, the renderer process stops during the suite.

## Internal API types

[obsidian-internal.d.ts](obsidian-internal.d.ts) augments `App` with internal members (`app.plugins`, `app.setting`, `app.internalPlugins`). Add new internal API declarations there when a test needs them.

## Screenshot verification

[scripts/survey-chart-types.ts](../scripts/survey-chart-types.ts) writes chart screenshots to `docs/images/chart-types/`. Follow [AGENTS.md](../AGENTS.md#screenshot-review) before you commit screenshot changes.

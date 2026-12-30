# Chart transformers

This directory contains ECharts option builders and chart transformers.

## Chart integration map

Adding a chart type can affect every layer below.
Updating an option or style can affect only a transformer and its tests.

- **Transformer types and dispatch**: [transformer.ts](transformer.ts) (`ChartTransformerOptions`, `transformDataToOption`), [base.ts](transformers/base.ts), and builders in `src/charts/transformers/`.
- **View type registry**: [registered-views.ts](registered-views.ts) (`REGISTERED_CHART_VIEW_TYPES`).
- **View registration and classes**: [register-views.ts](../views/register-views.ts) (`CHART_VIEW_REGISTRATIONS`) and view classes in `src/views/`.
- **Options schema**: Run `bun run schema:generate` after you change the options of a view. A unit test compares [base-chart-views.schema.json](../../docs/base-chart-views.schema.json) with the views.
- **Localization**: [src/lang/AGENTS.md](../lang/AGENTS.md) and [en.json](../lang/locales/en.json).
- **Example vault generators**: [scripts/vault-gen/AGENTS.md](../../scripts/vault-gen/AGENTS.md) and [registry.ts](../../scripts/vault-gen/registry.ts).
- **Tests**: unit tests in `tests/` (for example, [transformer_dispatch.test.ts](../../tests/transformer_dispatch.test.ts)) and end-to-end tests in [e2e/AGENTS.md](../../e2e/AGENTS.md) (for example, [bases-registration.e2e.ts](../../e2e/bases-registration.e2e.ts)).

## Color and data visualization

Read [dataviz.md](../../.agents/references/dataviz.md) when you change chart palettes, gradients, legends, or axes.

## Visual verification

Follow [AGENTS.md](../../AGENTS.md#screenshot-review) before you commit changes that affect rendered chart visuals.

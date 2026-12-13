# Chart transformers

This directory contains ECharts option builders and chart transformers.

## Chart integration map
Applicable integration points depend on the change. Adding a new chart type can cross every layer below, while updating an existing option or style can affect only a transformer and its tests.

- **Transformer types and dispatch**: [transformer.ts](transformer.ts) (`ChartTransformerOptions`, `transformDataToOption`), [base.ts](transformers/base.ts), and chart builders in `src/charts/transformers/`.
- **View type registry**: [registered-views.ts](registered-views.ts) (`REGISTERED_CHART_VIEW_TYPES`).
- **View registration and classes**: [register-views.ts](../views/register-views.ts) (`CHART_VIEW_REGISTRATIONS`) and view classes in `src/views/`.
- **Localization**: [src/lang/AGENTS.md](../lang/AGENTS.md) and [en.json](../lang/locales/en.json).
- **Example vault generators**: [scripts/vault-gen/AGENTS.md](../../scripts/vault-gen/AGENTS.md) and [registry.ts](../../scripts/vault-gen/registry.ts).
- **Tests**: unit tests in `tests/` (for example, [transformer_dispatch.test.ts](../../tests/transformer_dispatch.test.ts)) and end-to-end tests in [e2e/AGENTS.md](../../e2e/AGENTS.md) (for example, [bases-registration.e2e.ts](../../e2e/bases-registration.e2e.ts)).

## Color and data visualization guidelines
- When you change chart color palettes, gradients, legends, or axes, consult [.agents/references/dataviz.md](../../.agents/references/dataviz.md).
- Follow the rules to select categorical, sequential, or diverging palettes.
- Verify color contrast and color-vision deficiency safety.

## Visual verification
- Changes to chart options or transformers can alter rendered visuals unexpectedly.
- Regenerate screenshots and follow the review process in [AGENTS.md](../../AGENTS.md#screenshot-review-process) before committing.

# Example vault coverage from the Apache ECharts gallery

Add **10 original Bases views** in the first batch.
Use eight standard Chart Kit views and two custom `echarts` views.
Each view should exercise a behavior that the current vault does not show.

The first survey captured 39 gallery categories, 365 cards, and 329 unique examples.
A gallery example can appear in more than one category.
The screenshots show every card in a category. The manifest links to the editor and JavaScript source for each card. [Apache ECharts gallery](https://echarts.apache.org/examples/en/index.html), [Gallery category and card source](https://github.com/apache/echarts-examples/tree/gh-pages/src/explore)

## Run the survey

```sh
mise run docs:screenshots:gallery --chrome /path/to/chrome
```

The task also finds `chromium` or `google-chrome` on `PATH`.
Each run creates a new directory under `.test-output/echarts-gallery/`.
Use `--out-dir` to change the parent directory.
Open `index.md` for the screenshots and `manifest.json` for the full inventory.
The manifest lists any thumbnails that fail to load.

## Add a gallery example to the vault

A recipe connects one or more gallery source IDs to one Bases view and its notes.
Recipes are in [recipes.ts](../../scripts/vault-gen/gallery/recipes.ts). The generator does not read the live gallery.

1. Review the example source at the revision in [recipe.ts](../../scripts/vault-gen/gallery/recipe.ts).
2. Add a recipe with the source IDs, gallery category IDs, note data, and view options. If the example cannot be a recipe now, add a status and a reason to [decisions.ts](../../scripts/vault-gen/gallery/decisions.ts).
3. Generate the recipe, or all recipes in a category, into a temporary vault.

   ```sh
   vault="$(mktemp -d)"
   mise run vault:generate --recipe daily-reading --out-dir "$vault" --skip-confirm
   mise run vault:generate --category line --out-dir "$vault" --skip-confirm
   ```

4. Build the plugin and capture the temporary vault in light and dark themes. The images go to `.test-output/custom-vault-light/` and `.test-output/custom-vault-dark/`. Each run replaces the images from the previous run.

   ```sh
   mise run build
   bun run docs:screenshots:headless --vault "$vault"
   bun run docs:screenshots:dark:headless --vault "$vault"
   ```

5. Generate the recipe into the example vault with `mise run vault:generate --recipe daily-reading`. Add an end-to-end test for the interaction that the example shows.

Each recipe has the stable path `gallery/<recipe-id>/<recipe-id>.base`. Its screenshot is `gallery-<recipe-id>--<view-name>.webp`.
`Directory.md` in the vault links to each generated recipe.

## Report coverage

```sh
mise run docs:gallery-coverage .test-output/echarts-gallery/<survey>/manifest.json
```

The command writes `coverage.md` and `coverage.json` next to the manifest.
Each example has the status `generated`, `requires-adapter`, `deferred`, or `unreviewed`. The `requires-adapter` and `deferred` statuses include a reason.
The command fails if a recipe or decision does not match the manifest.

## First batch

Start with the combo, touch zoom, and dataset views.
They cover a missing standard example, a phone interaction, and the custom ECharts data path.
These three views have recipes.

| Proposed vault view | Chart Kit path | What to verify in Obsidian | Upstream source |
| --- | --- | --- | --- |
| Monthly costs and budget variance | New combo example | Show costs as bars and variance as a line. Check both axes, the axis tooltip, and note navigation. | [Mixed line and bar](https://echarts.apache.org/examples/examples/js/mix-line-bar.js) |
| Reading by format | New custom ECharts example | Filter the injected Bases dataset into two series. Edit a note to verify that both series use current query results. | [Dataset filter](https://echarts.apache.org/examples/examples/js/data-transform-filter.js) |
| Daily reading time | Line variant | Touch a point to read its value. Zoom the time axis and check that a resize preserves the selected range. | [Mobile tooltip and zoom](https://echarts.apache.org/examples/examples/js/line-tooltip-touch.js) |
| Room temperature limits | Line variant | Label a minimum, a maximum, and a threshold. Check contrast and confirm that the series still uses Bases data. | [Line markers](https://echarts.apache.org/examples/examples/js/line-marker.js) |
| Changes to scheduled hours | Stacked bar variant | Show positive and negative values in a horizontal stack. Check that both stacks start at zero and the labels remain legible. | [Negative bars](https://echarts.apache.org/examples/examples/js/bar-negative2.js), [Horizontal stacks](https://echarts.apache.org/examples/examples/js/bar-y-category-stack.js) |
| Price and trade volume | Custom ECharts candlestick example | Put price and volume on separate grids. Check synchronized tooltips and zoom when the grids share a date range. | [Candlestick touch and axis links](https://echarts.apache.org/examples/examples/js/candlestick-touch.js) |
| Collection by genre | Pie variant | Use long labels and a scrollable legend. Check the labels at desktop and phone widths. | [Pie label alignment](https://echarts.apache.org/examples/examples/js/pie-alignTo.js), [Scrollable legend](https://echarts.apache.org/examples/examples/js/pie-legend.js) |
| Library visits by district | Map variant with a local region file | Join notes to named regions and show a color scale. Include a region with no data and a note with an unmatched region name. | [Choropleth map](https://echarts.apache.org/examples/examples/js/map-usa.js) |
| Work requests by stage | Sankey variant | Give each stage a different style. Check that links remain legible in both Obsidian themes. | [Sankey levels](https://echarts.apache.org/examples/examples/js/sankey-levels.js) |
| Project and topic links | Graph variant | Hide overlapping labels in a dense graph. Check that a visible node still opens its note. | [Graph label overlap](https://echarts.apache.org/examples/examples/js/graph-label-overlap.js) |

Use original local notes, property names, and assets. Give each gallery example its own recipe and notes.
Reuse the same view for light- and dark-mode checks. [Vault generator layout](../../scripts/vault-gen/AGENTS.md), [Palette and axis rules](../../.agents/references/dataviz.md)

## Findings from the source review

- **Series customization can discard chart data.** A standard chart override with a `series` array replaces the generated array. A probe with only `markLine` in the override removed the line data. Pie label alignment, Sankey levels, and graph label layout also use series options. Resolve the series override behavior before adding standard examples that need these options. [Option merge](../../src/charts/option-override.ts), [Line marker source](https://echarts.apache.org/examples/examples/js/line-marker.js)
- **A custom view can derive multiple datasets from Bases rows.** The `bases` entry holds the injected source. Put each filter in a separate dataset and point it to `bases` with `fromDatasetId`. A local ECharts render confirmed that two filtered series displayed the expected categories and legend labels. The vault view still needs a live edit check. [Dataset injection](../../src/charts/dataset.ts), [Dataset filter source](https://echarts.apache.org/examples/examples/js/data-transform-filter.js)
- **Gallery thumbnails do not verify interaction.** Check zoom, note navigation, tooltips, and the resize behavior inside Obsidian. Use the same local data for the two theme screenshots. [Vault visual review](../visual-review.md)

## Source review before more vault examples

| Area | Question to resolve | Upstream source |
| --- | --- | --- |
| Matrix | Can a heatmap use Bases properties for both matrix dimensions? Start with the declarative heatmap. The confusion matrix uses a custom renderer. | [Correlation heatmap](https://echarts.apache.org/examples/examples/js/matrix-correlation-heatmap.js), [Confusion matrix](https://echarts.apache.org/examples/examples/js/matrix-confusion.js) |
| Chord | Can Chart Kit reuse the graph or Sankey note schema for nodes and links? The example supplies explicit node and link arrays. | [Basic chord](https://echarts.apache.org/examples/examples/js/chord-simple.js) |
| SVG geography | What asset registration would a local floor plan need? The example registers SVG and the standard map view reads GeoJSON. | [SVG map](https://echarts.apache.org/examples/examples/js/geo-svg-map.js), [Map view](../../src/views/map-chart-view.ts) |
| Custom renderers and graphic interactions | Which behavior needs a built-in adapter? The examples use JavaScript callbacks for rendering or dragging. | [Error bars](https://echarts.apache.org/examples/examples/js/custom-error-bar.js), [Draggable points](https://echarts.apache.org/examples/examples/js/line-draggable.js) |
| Rich labels | Which labels can use a declarative format? Review label layout and theme colors after the first pie variant. | [Rich pie labels](https://echarts.apache.org/examples/examples/js/pie-rich-text.js) |

Keep the 11 3D and GL categories as references for a separate investigation.
The first batch uses the existing ECharts dependency and standard chart registry.
The current vault also covers basic scatter, radar, boxplot, heatmap, hierarchy, parallel, funnel, gauge, pictorial bar, ThemeRiver, and calendar examples. Add another view in those groups when a specific behavior needs coverage. [Plugin dependencies](../../package.json), [Chart registry](../../src/charts/registered-views.ts), [Vault index](../../bases-chartkit-example-vault/Directory.md)

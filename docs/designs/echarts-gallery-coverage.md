# Example vault coverage from the Apache ECharts gallery

The example vault has 63 gallery recipes that use 66 of the 329 gallery examples.
Each recipe is an original Bases view with its own notes, and it shows a behavior that the other vault views do not show.

## Status of the 329 gallery examples

| Status | Examples |
| --- | --- |
| Built as a recipe | 66 |
| The behavior is in a different vault view | 87 |
| Needs a new plugin feature, or a version without JavaScript | 97 |
| Low value for note data | 29 |
| Needs the `echarts-gl` package (3D and WebGL) | 50 |

The source IDs of the built examples are in the `sourceIds` field of each file in [recipes](../../scripts/vault-gen/gallery/recipes).
A test makes sure that two recipes do not use the same example.

### Examples that need a plugin feature

| Missing feature | Examples |
| --- | --- |
| JavaScript callback, event handler, timer, or image | `dynamic-data2`, `line-fisheye-lens`, `line-pen`, `line-draggable`, `dataset-link`, `bar-gradient`, `bar-stack-borderRadius`, `bar-stack-normalization-and-variation`, `bar-brush`, `bar-animation-delay`, `bar-drilldown`, `bar-race`, `bar-multi-drilldown`, `bar-race-country`, `bar-rich-text`, `dynamic-data`, `watermark`, `bar-breaks-brush`, `pie-pattern`, `pie-labelLine-adjust`, `calendar-pie`, `scatter-aggregate-bar`, `scatter-label-align-right`, `scatter-symbol-morph`, `scatter-nutrients`, `scatter-nutrients-matrix`, `scatter-life-expectancy-timeline`, `scatter-painter-choice`, `matrix-stock`, `radar-custom`, `radar2`, `graph-force-dynamic`, `graph-life-expectancy`, `treemap-sunburst-transition`, `treemap-obama`, `treemap-visual`, `sunburst-book`, `parallel-nutrients`, `gauge-speed`, `gauge-stage`, `gauge-grade`, `gauge-multi-title`, `gauge-temperature`, `gauge-ring`, `gauge-barometer`, `pictorialBar-bar-transition`, `pictorialBar-body-fill`, `pictorialBar-forest`, `pictorialBar-spirit`, `pictorialBar-velocity`, `calendar-lunar`, `matrix-mbti` |
| Custom series renderer (`renderItem`) | `scatter-clustering-process`, `custom-hexbin`, `custom-ohlc`, `custom-calendar-icon`, `matrix-confusion`, `matrix-periodic-table`, `custom-profit`, `custom-error-scatter`, `custom-bar-trend`, `custom-cartesian-polygon`, `custom-error-bar`, `custom-profile`, `cycle-plot`, `custom-gantt-flight`, `custom-polar-heatmap`, `flame-graph`, `wind-barb`, `custom-wind`, `custom-gauge`, `geo-svg-custom-effect`, `pie-parliament-transition`, `circle-packing-with-d3`, `custom-spiral-race` |
| Statistics transform (regression, clusters, aggregate) | `scatter-clustering`, `scatter-exponential-regression`, `scatter-linear-regression`, `scatter-polynomial-regression`, `scatter-logarithmic-regression`, `data-transform-aggregate`, `bar-histogram` |
| SVG map file | `geo-beef-cuts`, `geo-organ`, `geo-seatmap-flight`, `geo-svg-lines`, `geo-svg-map`, `geo-svg-scatter-simple`, `geo-svg-traffic` |
| Region map in a custom `echarts` view | `matrix-mini-bar-geo`, `map-iceland-pie`, `geo-choropleth-scatter`, `geo-graph`, `map-bar-morph`, `map-usa-projection` |
| Note data for a graph on a calendar or matrix | `calendar-graph`, `matrix-graph` |

The group for callbacks, handlers, and timers includes examples that use a timer or a callback only for the demo.
A static version of such an example can be possible, so read the source before you reject it.

### Examples with low value for note data

These examples show generated data, art, or performance tests: `line-function`, `line-markline`, `line-in-cartesian-coordinate-system`, `line-easing`, `line-polar`, `line-polar2`, `bar-data-color`, `polar-endAngle`, `bar-large`, `dataset-series-layout-by`, `scatter-large`, `scatter-nebula`, `scatter-stream-visual`, `lines-ny`, `candlestick-large`, `radar-multiple`, `heatmap-large`, `graph-grid`, `sunburst-monochrome`, `sankey-itemstyle`, `gauge-clock`, `gauge-car`, `pictorialBar-dotted`, `pictorialBar-hill`, `matrix-pie`, `matrix-grid-layout`, `graphic-stroke-animation`, `graphic-loading`, `graphic-wave-animation`.

## Gallery survey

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
Each recipe has its own file in [recipes](../../scripts/vault-gen/gallery/recipes). The generator does not read the live gallery.

1. Review the example source at the revision in [recipe.ts](../../scripts/vault-gen/gallery/recipe.ts).
2. Add a file in `scripts/vault-gen/gallery/recipes/` with the source IDs, gallery category IDs, note data, and view options. Add the recipe to [recipes.ts](../../scripts/vault-gen/gallery/recipes.ts). If many series differ only in a name, derive them with the helpers in [option.ts](../../scripts/vault-gen/gallery/option.ts).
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

5. Generate the recipe into the example vault with `mise run vault:generate --recipe daily-reading`. One end-to-end test makes sure that every series of every recipe has note data. Add a test only for an interaction that the example shows.

If a view reads a file, such as a region file for a map, put its content in the `assets` field of the recipe. The generator writes it to `gallery/<recipe-id>/assets/`.

Each recipe has the stable path `gallery/<recipe-id>/<recipe-id>.base`. Its screenshot is `gallery-<recipe-id>--<view-name>.webp`.
`Directory.md` in the vault links to each generated recipe.

## Findings from the source review

- **Series options keep the chart data.** A `series` entry without `type` changes the generated series with the same name or position. If every entry has a `type`, the override replaces the generated series. Line markers, pie label alignment, Sankey levels, and graph label layout can use this path. [Option merge](../../src/charts/option-override.ts), [Line marker source](https://echarts.apache.org/examples/examples/js/line-marker.js)
- **A custom view can derive multiple datasets from Bases rows.** The `bases` entry holds the injected source. Put each filter in a separate dataset and point it to `bases` with `fromDatasetId`. A local ECharts render confirmed that two filtered series displayed the expected categories and legend labels. The vault view still needs a live edit check. [Dataset injection](../../src/charts/dataset.ts), [Dataset filter source](https://echarts.apache.org/examples/examples/js/data-transform-filter.js)
- **Gallery thumbnails do not verify interaction.** Check zoom, note navigation, tooltips, and the resize behavior inside Obsidian. Use the same local data for the two theme screenshots. [Vault visual review](../visual-review.md)

## 3D and GL examples

Keep the 11 3D and GL categories as references for a separate investigation.
They need `echarts-gl`, which is not a dependency of this plugin. [Plugin dependencies](../../package.json)

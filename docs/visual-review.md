# Review chart UX in Obsidian

Use a short visual review for one Bases view. Use the same example data and interaction for the baseline and the candidate.

## Capture a view on Linux

Install Xvfb, GNU timeout, and FFmpeg. From the repository root, run the capture. Mise builds the plugin first.

```bash
mise run vault:review .scratch/visual-review/before
```

Use a new output directory for each run. Omit the output argument to create a timestamped run under the current checkout's `.scratch/visual-review/`. To select another view, append its vault-relative Bases file and exact view name. The default is `area/Basic.base 'Sales by region (area)'`. The runner uses light mode and hovers the first point of the first series. Select a view whose first point has a tooltip.

The runner starts one Obsidian instance with a copied vault and a temporary profile. It waits for the view, takes an idle PNG, then samples a hover and saves its PNG and GIF. It closes Obsidian before FFmpeg encodes the GIF. The runner uses the same process-group cleanup as the end-to-end suite on exit, SIGINT, and SIGTERM. The Mise task removes the private temporary directory even if its three-minute timeout expires during startup. Set `VAULT_REVIEW_TIMEOUT` to change the limit, for example `VAULT_REVIEW_TIMEOUT=60s`.

### Choose a pointer action

Use `--action` to select `hover`, `click` (left), `right-click`, `middle-click`, `mod-hover`, `mod-click`, `mod-right-click`, or `mod-middle-click`. Mod is Ctrl on Linux and Windows and Command on macOS. The runner targets the first point in the first series and names the result PNG and GIF after the action. Hover remains the default.

```bash
mise run vault:review .scratch/visual-review/before-right-click --action right-click
mise run vault:review --action mod-middle-click
```

Use the same action for both sides of a comparison. A gesture can leave the chart unchanged. Capture includes the Obsidian renderer and its menus. Menus displayed by the OS can be outside the capture.

### Docker Sandbox

Run `mise run vault:review` inside a sandbox that has the repository tools installed. To provision a dedicated sandbox with the current SBX CLI, run these commands from the checkout that owns the captures:

```bash
sbx env create .sbx/sbxenv.visual-review.yaml
sbx env exec .sbx/sbxenv.visual-review.yaml -- ./.mise/tasks/vault/review/setup
sbx env exec .sbx/sbxenv.visual-review.yaml -- mise run vault:review
```

Run the setup task directly once if the sandbox has no Mise binary. If Mise is already available, use `mise run vault:review:setup` inside the sandbox. It installs Xvfb, FFmpeg, the Electron runtime libraries, and the locked project tools. For a second worktree, use a distinct `--name` on all three commands. Each sandbox mounts its own checkout and writes captures to that checkout's `.scratch/`.

### Manual exploration

For an exploratory session with a display, run `mise run vault:dev` in the foreground. Use `mise run vault:screenshot` while it runs and Ctrl+C when done. Use the bounded runner to reproduce findings for before-and-after review.

## Compare before and after

Keep the Bases file, view, Obsidian version, screen size, and action the same. After you edit the plugin, capture the candidate and compare the results.

```bash
mise run vault:review .scratch/visual-review/after
mise run vault:review:compare \
  .scratch/visual-review/before .scratch/visual-review/after
```

The comparison reports changed pixels in matching PNGs. Review the two PNG sets side by side and play both GIFs. Pixel counts show where further inspection is necessary. Judge labels, layout, and interaction against the intended result.

## Pair on a change

1. Describe the user goal, the current problem, and the interaction that shows it. Capture the current state from the example vault.
2. Draft a mockup before editing plugin code. Include the idle and interaction states, the proposed copy, and the changes you want to see. Use a local HTML prototype or an authenticated Stitch project. Give Stitch example data and the relevant crop. [Google Stitch MCP setup](https://stitch.withgoogle.com/docs/mcp/setup/)
3. Review the mockup together. Select one direction and agree on which visual changes the next capture should show.
4. Make the smallest plugin change that can test the direction. Rebuild, replay the same interaction, and report the PNG comparisons, GIFs, and any behavior changes. Decide whether to accept, revise, or drop the change.

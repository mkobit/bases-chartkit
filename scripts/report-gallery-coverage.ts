#!/usr/bin/env bun
// Compares the gallery survey manifest with the reviewed recipes and decisions,
// and writes coverage.md and coverage.json next to the manifest.
import * as path from 'node:path'
import { parseArgs } from 'node:util'
import {
  buildCoverage,
  GalleryManifestSchema,
  renderCoverageMarkdown,
} from './vault-gen/gallery/coverage'
import { categoryDecisions, exampleDecisions } from './vault-gen/gallery/decisions'
import { galleryRecipes } from './vault-gen/gallery/recipes'

async function main(): Promise<void> {
  const { positionals } = parseArgs({ args: process.argv.slice(2), allowPositionals: true })
  const [manifestPath] = positionals
  if (manifestPath === undefined) {
    throw new Error('Usage: mise run docs:gallery-coverage <manifest.json>')
  }
  const manifest = GalleryManifestSchema.parse(await Bun.file(manifestPath).json())
  const report = buildCoverage({
    manifest,
    recipes: galleryRecipes,
    exampleDecisions,
    categoryDecisions,
  })
  const outDir = path.dirname(path.resolve(manifestPath))
  await Bun.write(
    path.join(outDir, 'coverage.json'),
    `${JSON.stringify({ capturedAt: manifest.capturedAt, examples: report.entries }, null, 2)}\n`,
  )
  await Bun.write(
    path.join(outDir, 'coverage.md'),
    renderCoverageMarkdown(manifest, report.entries),
  )
  console.log(`Wrote coverage for ${report.entries.length} examples to ${outDir}/coverage.md.`)
  if (report.problems.length > 0) {
    throw new Error(report.problems.join('\n'))
  }
}

if (import.meta.main) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  })
}

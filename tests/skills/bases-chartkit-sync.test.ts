import { describe, expect, it } from 'bun:test'
import fs from 'node:fs'
import path from 'node:path'
import { REGISTERED_CHART_VIEW_TYPES } from '../../src/charts/registered-views'

const REPO_ROOT = path.resolve(import.meta.dir, '../..')
const SKILL_DIR = path.join(REPO_ROOT, 'skills/bases-chartkit')
const VIEWS_DIR = path.join(REPO_ROOT, 'src/views')

function readSkillCorpus(): string {
  const skillMd = fs.readFileSync(path.join(SKILL_DIR, 'SKILL.md'), 'utf8')
  const refsDir = path.join(SKILL_DIR, 'references')
  const refContents = fs
    .readdirSync(refsDir)
    .filter(name => name.endsWith('.md'))
    .sort()
    .map(name => fs.readFileSync(path.join(refsDir, name), 'utf8'))
  return [skillMd, ...refContents].join('\n')
}

function extractViewConfigKeys(): readonly string[] {
  const viewFiles = fs
    .readdirSync(VIEWS_DIR)
    .filter(
      name =>
        name.endsWith('-chart-view.ts') ||
        name === 'echarts-view.ts' ||
        name === 'base-chart-view.ts',
    )
    .sort()

  const keyConsts = viewFiles.flatMap(file => {
    const content = fs.readFileSync(path.join(VIEWS_DIR, file), 'utf8')
    const staticMatches = [...content.matchAll(/static readonly \w+_KEY\s*=\s*'([^']+)'/g)].map(
      m => m[1],
    )
    const inlineMatches = [...content.matchAll(/\bkey:\s*'([^']+)'/g)].map(m => m[1])
    return [...staticMatches, ...inlineMatches]
  })

  return [
    ...new Set(keyConsts.filter((k): k is string => typeof k === 'string' && k.length > 0)),
  ].sort()
}

describe('skills/bases-chartkit drift prevention', () => {
  it('lists every registered chart view type in SKILL.md', () => {
    const skillMd = fs.readFileSync(path.join(SKILL_DIR, 'SKILL.md'), 'utf8')
    const missingTypes = REGISTERED_CHART_VIEW_TYPES.filter(
      viewType => !skillMd.includes(`\`${viewType}\``),
    )
    expect(missingTypes).toEqual([])
  })

  it('documents every registered chart view type', () => {
    const corpus = readSkillCorpus()
    const missingTypes = REGISTERED_CHART_VIEW_TYPES.filter(
      viewType => !corpus.includes(`\`${viewType}\``),
    )
    expect(missingTypes).toEqual([])
  })

  it('documents every BaseChartView and chart-specific config key', () => {
    const corpus = readSkillCorpus()
    const keys = extractViewConfigKeys()
    const missingKeys = keys.filter(key => !corpus.includes(`\`${key}\``))
    expect(missingKeys).toEqual([])
  })

  it('resolves all relative markdown links in SKILL.md', () => {
    const skillMd = fs.readFileSync(path.join(SKILL_DIR, 'SKILL.md'), 'utf8')
    const links = [...skillMd.matchAll(/\]\((references\/[^)]+)\)/g)]
      .map(m => m[1])
      .filter((rel): rel is string => typeof rel === 'string')

    expect(links.length).toBeGreaterThan(0)
    const missingTargets = links.filter(rel => !fs.existsSync(path.join(SKILL_DIR, rel)))
    expect(missingTargets).toEqual([])
  })
})

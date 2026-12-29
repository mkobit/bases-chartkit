import * as fs from 'node:fs'
import * as path from 'node:path'
import { describe, expect, test } from 'bun:test'

const REPO_ROOT = path.resolve(import.meta.dir, '..')
const kitSpec = fs.readFileSync(path.join(REPO_ROOT, '.sbx/kit/spec.yaml'), 'utf8')
const miseConfig = fs.readFileSync(path.join(REPO_ROOT, '.mise/config.toml'), 'utf8')

function allMatches(text: string, pattern: RegExp): readonly (string | undefined)[] {
  return Array.from(text.matchAll(pattern), match => match[1])
}

describe('sandbox kit tool versions', () => {
  test.each([
    ['bun', /^bun = "([^"]+)"$/gm, /mise use -g bun@([\w.-]+)/g],
    [
      'beads',
      /^"github:gastownhall\/beads" = "([^"]+)"$/gm,
      /mise use -g github:gastownhall\/beads@([\w.-]+)/g,
    ],
  ])('installs the %s version from the mise config', (_tool, misePattern, kitPattern) => {
    const pinned = allMatches(miseConfig, misePattern)
    expect(pinned).toHaveLength(1)
    expect(allMatches(kitSpec, kitPattern)).toEqual([...pinned])
  })
})

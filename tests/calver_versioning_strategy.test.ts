import { describe, expect, test } from 'bun:test'
import { type ConventionalCommit, GitHub } from 'release-please'
import { parseConventionalCommits } from 'release-please/build/src/commit'
import { Simple } from 'release-please/build/src/strategies/simple'
import { TagName } from 'release-please/build/src/util/tag-name'
import { Version } from 'release-please/build/src/version'
import { createCalverVersioningStrategy } from '../scripts/release/calver-versioning-strategy'

function makeCommit(notes: ConventionalCommit['notes'] = []): ConventionalCommit {
  return {
    sha: 'abc1234',
    message: 'feat: example change',
    type: 'feat',
    scope: null,
    notes,
    references: [],
    bareMessage: 'example change',
    breaking: false,
  }
}

describe('createCalverVersioningStrategy', () => {
  test('bumps from SemVer 0.4.0 to UTC YYYY.M.D-beta.1 when prerelease is true', () => {
    const strategy = createCalverVersioningStrategy({
      prerelease: true,
      today: { year: 2026, month: 12, day: 24 },
    })
    const next = strategy.bump(Version.parse('0.4.0'), [makeCommit()])
    expect(next.toString()).toBe('2026.12.24-beta.1')
  })

  test('increments -beta.N when multiple releases occur on the same UTC day', () => {
    const strategy = createCalverVersioningStrategy({
      prerelease: true,
      today: { year: 2026, month: 12, day: 24 },
    })
    const next = strategy.bump(Version.parse('2026.12.24-beta.1'), [makeCommit()])
    expect(next.toString()).toBe('2026.12.24-beta.2')
  })

  test('resets to -beta.1 on a new UTC day without leading zeros', () => {
    const strategy = createCalverVersioningStrategy({
      prerelease: true,
      today: { year: 2027, month: 1, day: 5 },
    })
    const next = strategy.bump(Version.parse('2026.12.24-beta.3'), [makeCommit()])
    expect(next.toString()).toBe('2027.1.5-beta.1')
  })

  test('produces bare YYYY.M.D when prerelease is false', () => {
    const strategy = createCalverVersioningStrategy({
      prerelease: false,
      today: { year: 2027, month: 1, day: 5 },
    })
    const next = strategy.bump(Version.parse('2026.12.24-beta.3'), [makeCommit()])
    expect(next.toString()).toBe('2027.1.5')
  })

  test('release-please applies a Release-As footer before the strategy', async () => {
    const github = await GitHub.create({ owner: 'owner', repo: 'repo', defaultBranch: 'main' })
    const strategy = new Simple({
      github,
      targetBranch: 'main',
      versioningStrategy: createCalverVersioningStrategy({
        prerelease: true,
        today: { year: 2026, month: 12, day: 24 },
      }),
    })
    const pullRequest = await strategy.buildReleasePullRequest(
      parseConventionalCommits([
        { sha: 'abc1234', message: 'feat: example change\n\nRelease-As: 2026.12.25-beta.1' },
      ]),
      { tag: new TagName(Version.parse('0.4.0')), sha: 'def5678', notes: '' },
    )
    expect(pullRequest?.version?.toString()).toBe('2026.12.25-beta.1')
  })
})

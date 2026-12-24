import { type ConventionalCommit } from 'release-please'
import { Version } from 'release-please/build/src/version'
import {
  type VersioningStrategy,
  type VersionUpdater,
} from 'release-please/build/src/versioning-strategy'

export interface CalverDate {
  readonly year: number
  readonly month: number
  readonly day: number
}

export interface CalverVersioningStrategyOptions {
  readonly prerelease?: boolean
  readonly today?: CalverDate
}

function parseBetaNumber(preRelease: string | undefined): number | undefined {
  if (preRelease === undefined) {
    return undefined
  }
  const match = /^beta\.(\d+)$/.exec(preRelease)
  return match === null ? undefined : Number(match[1])
}

function findReleaseAsOverride(commits: readonly ConventionalCommit[]): string | undefined {
  for (const commit of commits) {
    const releaseAsNote = commit.notes.find(note => note.title === 'RELEASE-AS')
    if (releaseAsNote !== undefined) {
      return releaseAsNote.text.trim()
    }
  }
  return undefined
}

/**
 * Creates a release-please VersioningStrategy for UTC CalVer (`YYYY.M.D` or `YYYY.M.D-beta.N`).
 */
export function createCalverVersioningStrategy(
  options: CalverVersioningStrategyOptions = {},
): VersioningStrategy {
  const prerelease = options.prerelease ?? false

  const determineReleaseType = (
    _version: Version,
    commits: ConventionalCommit[],
  ): VersionUpdater => {
    const releaseAs = findReleaseAsOverride(commits)
    if (releaseAs !== undefined) {
      return {
        bump: () => Version.parse(releaseAs),
      }
    }

    const { year, month, day } = options.today ?? Temporal.Now.plainDateISO('UTC')

    return {
      bump: (currentVersion: Version): Version => {
        const sameUtcDay =
          currentVersion.major === year &&
          currentVersion.minor === month &&
          currentVersion.patch === day

        if (!prerelease) {
          return new Version(year, month, day)
        }

        if (sameUtcDay) {
          const betaNumber = parseBetaNumber(currentVersion.preRelease)
          if (betaNumber !== undefined) {
            return new Version(year, month, day, `beta.${betaNumber + 1}`)
          }
        }

        return new Version(year, month, day, 'beta.1')
      },
    }
  }

  return {
    determineReleaseType,
    bump(version: Version, commits: ConventionalCommit[]): Version {
      return determineReleaseType(version, commits).bump(version)
    },
  }
}

#!/usr/bin/env bun
/**
 * Runs release-please with the repository's UTC CalVer versioning strategy.
 */

import * as fs from 'node:fs'
import { GitHub, Manifest, registerVersioningStrategy } from 'release-please'
import { createCalverVersioningStrategy } from './calver-versioning-strategy'

registerVersioningStrategy('calver', options =>
  createCalverVersioningStrategy({
    prerelease: options.prerelease,
  }),
)

function getRequiredEnv(name: string): string {
  const value = process.env[name]
  if (value === undefined || value.trim() === '') {
    throw new Error(`Missing required environment variable: ${name}`)
  }
  return value
}

function writeGithubOutput(outputs: Record<string, string>): void {
  const outputPath = process.env['GITHUB_OUTPUT']
  if (outputPath === undefined || outputPath === '') {
    return
  }
  const lines = Object.entries(outputs).map(([key, value]) => `${key}=${value}`)
  fs.appendFileSync(outputPath, `${lines.join('\n')}\n`, 'utf8')
}

async function main(): Promise<void> {
  const repository = getRequiredEnv('GITHUB_REPOSITORY')
  const token = getRequiredEnv('GITHUB_TOKEN')
  const [owner, repo] = repository.split('/')
  if (owner === undefined || repo === undefined || owner === '' || repo === '') {
    throw new Error(`Invalid GITHUB_REPOSITORY format: ${repository}`)
  }

  const targetBranch = process.env['RELEASE_PLEASE_TARGET_BRANCH'] ?? 'main'
  const github = await GitHub.create({
    owner,
    repo,
    token,
    defaultBranch: targetBranch,
  })

  const manifest = await Manifest.fromManifest(
    github,
    targetBranch,
    'release-please-config.json',
    '.release-please-manifest.json',
  )

  const releases = await manifest.createReleases()
  const createdRelease = releases.find(release => release !== undefined)
  await manifest.createPullRequests()

  if (createdRelease !== undefined) {
    writeGithubOutput({
      release_created: 'true',
      tag_name: createdRelease.tagName,
    })
    console.log(`Created release ${createdRelease.tagName}`)
  } else {
    writeGithubOutput({
      release_created: 'false',
      tag_name: '',
    })
    console.log('No release created on this run.')
  }
}

main().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})

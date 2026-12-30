#!/usr/bin/env bun
/**
 * Validates Obsidian plugin release metadata files (manifest.json, package.json, versions.json).
 */

import * as fs from 'node:fs'
import * as path from 'node:path'

const VERSION_REGEX = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-beta\.(0|[1-9]\d*))?$/

type VersionTuple = readonly [number, number, number, number, number]

export function isValidReleaseVersion(version: string): boolean {
  return VERSION_REGEX.test(version)
}

export function parseVersionTuple(version: string): VersionTuple | undefined {
  const match = VERSION_REGEX.exec(version)
  if (match === null) {
    return undefined
  }
  const major = Number(match[1])
  const minor = Number(match[2])
  const patch = Number(match[3])
  if (match[4] === undefined) {
    return [major, minor, patch, 1, 0]
  }
  return [major, minor, patch, 0, Number(match[4])]
}

function compareTuples(a: VersionTuple, b: VersionTuple): number {
  const pairs: readonly (readonly [number, number])[] = [
    [a[0], b[0]],
    [a[1], b[1]],
    [a[2], b[2]],
    [a[3], b[3]],
    [a[4], b[4]],
  ]
  const diff = pairs.find(([left, right]) => left !== right)
  return diff === undefined ? 0 : diff[0] - diff[1]
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readJsonObject(
  filePath: string,
):
  | { readonly ok: true; readonly data: Record<string, unknown> }
  | { readonly ok: false; readonly error: string } {
  if (!fs.existsSync(filePath)) {
    return { ok: false, error: `Missing required metadata file: ${filePath}.` }
  }
  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(filePath, 'utf8'))
    if (!isPlainObject(parsed)) {
      return { ok: false, error: `Invalid JSON object in metadata file: ${filePath}.` }
    }
    return { ok: true, data: parsed }
  } catch {
    return { ok: false, error: `Invalid JSON object in metadata file: ${filePath}.` }
  }
}

export interface ValidationResult {
  readonly ok: boolean
  readonly error?: string
}

/**
 * Validates release tag alignment and versions.json consistency in metadataDir.
 */
export function validateReleaseMetadata(tag: string, metadataDir = '.'): ValidationResult {
  const targetTuple = parseVersionTuple(tag)
  if (targetTuple === undefined) {
    return {
      ok: false,
      error: `Invalid release tag "${tag}": expected bare X.Y.Z or X.Y.Z-beta.N version with non-negative integers and no leading zeros or "v" prefix.`,
    }
  }

  if (!fs.existsSync(metadataDir) || !fs.statSync(metadataDir).isDirectory()) {
    return { ok: false, error: `Metadata directory does not exist: ${metadataDir}.` }
  }

  const manifestPath = path.join(metadataDir, 'manifest.json')
  const packagePath = path.join(metadataDir, 'package.json')
  const versionsPath = path.join(metadataDir, 'versions.json')

  const manifestResult = readJsonObject(manifestPath)
  if (!manifestResult.ok) {
    return { ok: false, error: manifestResult.error }
  }
  const packageResult = readJsonObject(packagePath)
  if (!packageResult.ok) {
    return { ok: false, error: packageResult.error }
  }
  const versionsResult = readJsonObject(versionsPath)
  if (!versionsResult.ok) {
    return { ok: false, error: versionsResult.error }
  }

  const manifestVersion =
    typeof manifestResult.data['version'] === 'string' ? manifestResult.data['version'] : undefined
  if (manifestVersion !== tag) {
    return {
      ok: false,
      error: `Version mismatch in ${manifestPath}: expected "${tag}", got "${manifestVersion ?? '<missing or non-string>'}".`,
    }
  }

  const packageVersion =
    typeof packageResult.data['version'] === 'string' ? packageResult.data['version'] : undefined
  if (packageVersion !== tag) {
    return {
      ok: false,
      error: `Version mismatch in ${packagePath}: expected "${tag}", got "${packageVersion ?? '<missing or non-string>'}".`,
    }
  }

  const manifestMinAppVersion =
    typeof manifestResult.data['minAppVersion'] === 'string' &&
    manifestResult.data['minAppVersion'].length > 0
      ? manifestResult.data['minAppVersion']
      : undefined
  if (manifestMinAppVersion === undefined) {
    return {
      ok: false,
      error: `Missing or empty "minAppVersion" string in ${manifestPath}.`,
    }
  }

  const entries = Object.entries(versionsResult.data)
  const validEntries: {
    readonly key: string
    readonly value: string
    readonly tuple: VersionTuple
  }[] = []
  const invalidErrors: string[] = []

  for (const [key, value] of entries) {
    const tuple = parseVersionTuple(key)
    if (tuple === undefined) {
      invalidErrors.push(`invalid version key "${key}"`)
    } else if (typeof value !== 'string' || value.length === 0) {
      invalidErrors.push(`invalid minAppVersion value for key "${key}"`)
    } else {
      validEntries.push({ key, value, tuple })
    }
  }

  if (invalidErrors.length > 0) {
    return {
      ok: false,
      error: `Invalid entries in ${versionsPath}:\n${invalidErrors.join('\n')}`,
    }
  }

  const applicableEntry = validEntries
    .filter(entry => compareTuples(entry.tuple, targetTuple) <= 0)
    .toSorted((a, b) => compareTuples(a.tuple, b.tuple))
    .at(-1)

  if (applicableEntry === undefined) {
    return {
      ok: false,
      error: `No applicable entry in ${versionsPath} for release tag "${tag}" (no key <= tag).`,
    }
  }

  if (manifestMinAppVersion !== applicableEntry.value) {
    return {
      ok: false,
      error: `minAppVersion mismatch: ${manifestPath} has "${manifestMinAppVersion}", but ${versionsPath}["${applicableEntry.key}"] requires "${applicableEntry.value}".`,
    }
  }

  return { ok: true }
}

function main(): void {
  const tag = process.argv[2]
  const metadataDir = process.argv[3] ?? '.'
  if (tag === undefined || tag.length === 0) {
    process.stderr.write(
      `Usage: ${process.argv[1] ?? 'validate-metadata.ts'} <release-tag> [metadata-dir]\n`,
    )
    process.exit(1)
  }

  const result = validateReleaseMetadata(tag, metadataDir)
  if (!result.ok) {
    process.stderr.write(`${result.error ?? 'Metadata validation failed.'}\n`)
    process.exit(1)
  }
}

if (import.meta.main) {
  main()
}

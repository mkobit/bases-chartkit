import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import * as fs from 'node:fs/promises'
import * as os from 'node:os'
import * as path from 'node:path'

const SCRIPT = path.resolve(import.meta.dirname, '../scripts/compare-screenshots.ts')

// A 2x2 PNG with one red, one green, one blue, and one white pixel.
const PIXELS = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAE0lEQVR4nGP4z8AAxgz/////DwAf7gX7AY5H3QAAAABJRU5ErkJggg==',
  'base64',
)

let root = ''

async function compare(dirA: string, dirB: string) {
  const child = Bun.spawn(['bun', SCRIPT, path.join(root, dirA), path.join(root, dirB)], {
    stdout: 'pipe',
    stderr: 'pipe',
  })
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])
  return { stdout, stderr, exitCode }
}

beforeAll(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), 'compare-screenshots-'))
  await Promise.all(['a', 'b', 'empty'].map(dir => fs.mkdir(path.join(root, dir))))
  const image = () => new Bun.Image(PIXELS)
  await Promise.all([
    image().webp({ lossless: true }).write(path.join(root, 'a/same.webp')),
    image().webp({ lossless: true }).write(path.join(root, 'b/same.webp')),
    image().webp({ lossless: true }).write(path.join(root, 'a/mirrored.webp')),
    image().flop().webp({ lossless: true }).write(path.join(root, 'b/mirrored.webp')),
    image().png().write(path.join(root, 'a/same.png')),
    image().png().write(path.join(root, 'b/same.png')),
  ])
})

afterAll(async () => {
  await fs.rm(root, { recursive: true, force: true })
})

describe('compare-screenshots', () => {
  test('compares WebP and PNG images and reports only the changed image', async () => {
    const { stdout, exitCode } = await compare('a', 'b')
    expect(exitCode).toBe(0)
    expect(stdout).toContain('2/3 identical, 1/3 differ')
    expect(stdout).toMatch(/mirrored\.webp\s+100\.00%\s+4\s+4\s+255/)
  })

  test('fails when the directories have no image name in common', async () => {
    const { stderr, exitCode } = await compare('a', 'empty')
    expect(exitCode).toBe(1)
    expect(stderr).toContain('no .png or .webp file name in common')
  })
})

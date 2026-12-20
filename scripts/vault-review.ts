import * as fs from 'node:fs/promises'
import * as path from 'node:path'
import { connectCdp } from '../e2e/cdp/client'
import { createObsidianPage } from '../e2e/fixtures/obsidian'
import type { Page } from '../e2e/fixtures/obsidian'
import {
  evaluateObsidian,
  getTooltipText,
  waitForChartDataPoint,
  waitForChartFinished,
} from '../e2e/helpers/evaluate'
import type { ScreenPosition } from '../e2e/helpers/evaluate'
import { expect } from '../e2e/helpers/poll'
import { launchObsidianForSuite, stopObsidian, waitForCdpReady } from './run-e2e'

const framesPerSecond = 4
const frameIntervalMs = 1_000 / framesPerSecond
const frameCount = 24

async function recordHover(page: Page, outputDir: string, target: ScreenPosition): Promise<Buffer> {
  const [recording, hover] = await Promise.allSettled([
    (async () => {
      const frames: Buffer[] = []
      const start = performance.now()
      for (const index of Array.from({ length: frameCount }).keys()) {
        await Bun.sleep(Math.max(0, start + index * frameIntervalMs - performance.now()))
        frames.push(await page.screenshot())
      }
      return frames
    })(),
    (async () => {
      await Bun.sleep(500)
      await page.mouse.move(target.pageX, target.pageY)
      await expect.poll(() => getTooltipText(page), { timeout: 5_000 }).not.toBeNull()
      await waitForChartFinished(page)
      const frame = await page.screenshot()
      await Bun.write(path.join(outputDir, 'hover.png'), frame)
      return frame
    })(),
  ])
  if (recording.status === 'rejected') {
    throw new Error('Could not capture GIF frames', { cause: recording.reason })
  }
  if (hover.status === 'rejected') {
    throw new Error('Could not record the chart hover', { cause: hover.reason })
  }
  return Buffer.concat([...recording.value, hover.value, hover.value])
}

async function capture(baseFile: string, viewName: string, outputDir: string): Promise<Buffer> {
  const launched = await launchObsidianForSuite({ name: 'light', theme: 'light', files: [] })
  try {
    await waitForCdpReady(launched.port, launched.proc)
    const client = await connectCdp(launched.port)
    try {
      const page = createObsidianPage(client)
      await expect
        .poll(() => page.evaluate('typeof window.app?.workspace?.onLayoutReady === "function"'))
        .toBe(true)
      await evaluateObsidian(
        page,
        async (app, args) => {
          await new Promise<void>(resolve => app.workspace.onLayoutReady(resolve))
          await app.workspace.getLeaf('tab').setViewState({
            type: 'bases',
            state: { file: args.baseFile, viewName: args.viewName },
            active: true,
          })
        },
        { baseFile, viewName },
      )
      const target = await waitForChartDataPoint(page, { seriesIndex: 0, dataIndex: 0 })
      await waitForChartFinished(page)
      await Bun.write(path.join(outputDir, 'idle.png'), await page.screenshot())
      return await recordHover(page, outputDir, target)
    } finally {
      await client.close()
    }
  } finally {
    launched.removeSignalHandlers()
    await stopObsidian(launched.proc, launched.configDir, launched.vault)
  }
}

async function main(): Promise<void> {
  const [output, baseFile = 'area/Basic.base', viewName = 'Sales by region (area)'] =
    process.argv.slice(2)
  if (output === undefined || output === '--help') {
    console.log('Usage: bun scripts/vault-review.ts <new-output-directory> [base-file] [view-name]')
    process.exitCode = output === undefined ? 1 : 0
    return
  }

  const ffmpeg = Bun.which('ffmpeg')
  if (ffmpeg === null) {
    throw new Error('Install FFmpeg to record the interaction GIF.')
  }
  const outputDir = path.resolve(output)
  await fs.mkdir(path.dirname(outputDir), { recursive: true })
  await fs.mkdir(outputDir)
  const frames = await capture(baseFile, viewName, outputDir)
  const recorder = Bun.spawn(
    [
      ffmpeg,
      '-nostdin',
      '-loglevel',
      'error',
      '-filter_complex_threads',
      '1',
      '-framerate',
      String(framesPerSecond),
      '-f',
      'image2pipe',
      '-c:v',
      'png',
      '-i',
      'pipe:0',
      '-filter_complex',
      'scale=960:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse',
      '-loop',
      '0',
      path.join(outputDir, 'hover.gif'),
    ],
    { stdin: frames, stdout: 'ignore', stderr: 'inherit', timeout: 30_000, killSignal: 'SIGKILL' },
  )
  const exitCode = await recorder.exited
  if (exitCode !== 0) {
    throw new Error(`FFmpeg exited with code ${exitCode}`)
  }
  console.log(`Visual review written to ${outputDir}`)
}

main().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})

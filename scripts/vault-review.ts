import * as fs from 'node:fs/promises'
import * as path from 'node:path'
import { parseArgs } from 'node:util'
import { connectCdp } from '../e2e/cdp/client'
import type { CdpClient } from '../e2e/cdp/client'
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

const pointerActions = {
  'hover': { button: null, mod: false },
  'click': { button: 'left', mod: false },
  'right-click': { button: 'right', mod: false },
  'middle-click': { button: 'middle', mod: false },
  'mod-hover': { button: null, mod: true },
  'mod-click': { button: 'left', mod: true },
  'mod-right-click': { button: 'right', mod: true },
  'mod-middle-click': { button: 'middle', mod: true },
} as const

const buttonMask = { left: 1, right: 2, middle: 4 } as const

type PointerAction = keyof typeof pointerActions

function isPointerAction(value: string): value is PointerAction {
  return Object.hasOwn(pointerActions, value)
}

async function dispatchPointerAction(
  client: CdpClient,
  target: ScreenPosition,
  action: PointerAction,
): Promise<void> {
  const { button, mod } = pointerActions[action]
  // CDP modifier bits are Control = 2 and Meta = 4.
  const modifiers = mod ? (process.platform === 'darwin' ? 4 : 2) : 0
  const position = { x: target.pageX, y: target.pageY, modifiers }
  await client.dispatchMouseEvent({ ...position, type: 'mouseMoved' })
  if (button !== null) {
    const click = { ...position, button, clickCount: 1 }
    await client.dispatchMouseEvent({ ...click, type: 'mousePressed', buttons: buttonMask[button] })
    await client.dispatchMouseEvent({ ...click, type: 'mouseReleased', buttons: 0 })
  }
}

async function recordAction(
  page: Page,
  outputDir: string,
  action: PointerAction,
  interact: () => Promise<void>,
): Promise<Buffer> {
  const [recording, interaction] = await Promise.allSettled([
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
      await interact()
      if (action === 'hover') {
        await expect.poll(() => getTooltipText(page), { timeout: 5_000 }).not.toBeNull()
      }
    })(),
  ])
  if (recording.status === 'rejected') {
    throw new Error('Could not capture GIF frames', { cause: recording.reason })
  }
  if (interaction.status === 'rejected') {
    throw new Error(`Could not record ${action}`, { cause: interaction.reason })
  }
  const frame = await page.screenshot()
  await Bun.write(path.join(outputDir, `${action}.png`), frame)
  return Buffer.concat([...recording.value, frame, frame])
}

async function capture(
  baseFile: string,
  viewName: string,
  outputDir: string,
  action: PointerAction,
): Promise<Buffer> {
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
      return await recordAction(page, outputDir, action, () =>
        dispatchPointerAction(client, target, action),
      )
    } finally {
      await client.close()
    }
  } finally {
    launched.removeSignalHandlers()
    await stopObsidian(launched.proc, launched.configDir, launched.vault)
  }
}

async function main(): Promise<void> {
  const { positionals, values } = parseArgs({
    args: process.argv.slice(2),
    allowPositionals: true,
    options: { action: { type: 'string', default: 'hover' }, help: { type: 'boolean' } },
  })
  const [output, baseFile = 'area/Basic.base', viewName = 'Sales by region (area)'] = positionals
  if (values.help || output === undefined || positionals.length > 3) {
    console.log(
      'Usage: mise run vault:review <new-output-directory> [base-file] [view-name] [--action <action>]',
    )
    console.log(`Actions: ${Object.keys(pointerActions).join(', ')}`)
    process.exitCode = values.help ? 0 : 1
    return
  }
  const action = values.action
  if (!isPointerAction(action)) {
    throw new Error(`Unknown action "${action}". Use ${Object.keys(pointerActions).join(', ')}.`)
  }

  const ffmpeg = Bun.which('ffmpeg')
  if (ffmpeg === null) {
    throw new Error('Install FFmpeg to record the interaction GIF.')
  }
  const outputDir = path.resolve(output)
  await fs.mkdir(path.dirname(outputDir), { recursive: true })
  await fs.mkdir(outputDir)
  const frames = await capture(baseFile, viewName, outputDir, action)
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
      path.join(outputDir, `${action}.gif`),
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

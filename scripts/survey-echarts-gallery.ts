#!/usr/bin/env bun
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { connectCdp, type CdpClient } from '../e2e/cdp/client'

const GALLERY_URL = 'https://echarts.apache.org/examples/en/index.html'
const CATEGORY_PREFIX = 'chart-type-'
const WIDTH = 1440
const DEFAULT_HEIGHT = 1000

interface Example {
  readonly id: string
  readonly title: string
  readonly editorUrl: string
  readonly sourceUrl: string
  readonly thumbnailUrl: string
}

interface Category {
  readonly id: string
  readonly name: string
  readonly url: string
  readonly examples: readonly Example[]
}

interface CategoryCapture extends Category {
  readonly screenshot: string
  readonly missingThumbnails: readonly string[]
}

async function waitFor<T>(
  label: string,
  read: () => Promise<T | undefined>,
  timeoutMs = 30_000,
): Promise<T> {
  const deadline = performance.now() + timeoutMs
  while (performance.now() < deadline) {
    const result = await read()
    if (result !== undefined) {
      return result
    }
    await Bun.sleep(150)
  }
  throw new Error(`Timed out waiting for ${label}.`)
}

function readCategories(prefix: string): readonly Category[] {
  return Array.from(document.querySelectorAll<HTMLElement>(`h3[id^="${prefix}"]`), heading => {
    const id = heading.id.slice(prefix.length)
    if (!/^[a-z0-9-]+$/i.test(id)) {
      throw new Error(`Unexpected gallery category ID ${id}.`)
    }
    const nav = document.getElementById(`left-chart-nav-${id}`)
    const examples = Array.from(
      heading.parentElement?.querySelectorAll<HTMLElement>('.example-list-item') ?? [],
      card => {
        const link = card.querySelector<HTMLAnchorElement>('a.example-link')
        const title = card.querySelector('.example-title')?.textContent?.trim()
        const thumbnail = card.querySelector<HTMLSourceElement>('source[data-srcset]')
        const editorUrl = new URL(link?.href ?? '', location.href)
        const exampleId = editorUrl.searchParams.get('c')
        if (!exampleId || !title || !thumbnail?.dataset['srcset']) {
          throw new Error(`Incomplete gallery card in ${id}.`)
        }
        const sourceRoot = editorUrl.searchParams.has('gl')
          ? '../examples/js/gl/'
          : '../examples/js/'
        return {
          id: exampleId,
          title,
          editorUrl: editorUrl.href,
          sourceUrl: new URL(`${sourceRoot}${encodeURIComponent(exampleId)}.js`, editorUrl).href,
          thumbnailUrl: new URL(thumbnail.dataset['srcset'], location.href).href,
        }
      },
    )
    return {
      id,
      name: nav?.querySelector('.chart-name')?.textContent?.trim() || id,
      url: new URL(`#${heading.id}`, location.href).href,
      examples,
    }
  })
}

function showCategory(headingId: string, prefix: string): number {
  const category = document.getElementById(headingId)?.parentElement
  if (!category) {
    throw new Error(`Could not find gallery heading ${headingId}.`)
  }
  document.querySelectorAll<HTMLElement>(`h3[id^="${prefix}"]`).forEach(heading => {
    const section = heading.parentElement
    if (section) {
      section.hidden = section !== category
    }
  })
  document.getElementById('example-explore')?.scrollTo(0, 0)
  return Math.ceil(category.getBoundingClientRect().bottom + 24)
}

async function loadThumbnails(headingId: string): Promise<{
  readonly bounds: {
    readonly x: number
    readonly y: number
    readonly width: number
    readonly height: number
  }
  readonly missing: readonly string[]
}> {
  const category = document.getElementById(headingId)?.parentElement
  if (!category) {
    throw new Error(`Could not find gallery heading ${headingId}.`)
  }
  category.querySelectorAll<HTMLSourceElement>('source[data-srcset]').forEach(source => {
    source.srcset = source.dataset['srcset'] ?? ''
  })
  const images = Array.from(category.querySelectorAll<HTMLImageElement>('img.chart-area'))
  await Promise.race([
    Promise.allSettled(images.map(image => image.decode())),
    new Promise<void>(resolve => setTimeout(resolve, 12_000)),
  ])
  const missing = images.flatMap(image => {
    const loaded =
      image.complete && image.naturalWidth > 0 && !image.currentSrc.includes('placeholder')
    const link = image.closest('a')?.href
    return loaded || !link ? [] : [new URL(link).searchParams.get('c') ?? link]
  })
  const bounds = category.getBoundingClientRect()
  return {
    bounds: {
      x: Math.floor(bounds.left),
      y: Math.floor(bounds.top),
      width: Math.ceil(bounds.width),
      height: Math.ceil(bounds.height),
    },
    missing,
  }
}

async function resize(client: CdpClient, height: number): Promise<void> {
  await client.send('Emulation.setDeviceMetricsOverride', {
    width: WIDTH,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  })
}

async function capture(
  client: CdpClient,
  category: Category,
  output: string,
): Promise<CategoryCapture> {
  const headingId = CATEGORY_PREFIX + category.id
  const args = JSON.stringify(headingId)
  const height = await client.evaluate<number>(
    `(${showCategory.toString()})(${args}, ${JSON.stringify(CATEGORY_PREFIX)})`,
  )
  await resize(client, Math.max(DEFAULT_HEIGHT, height))
  const result = await client.evaluate<Awaited<ReturnType<typeof loadThumbnails>>>(
    `(${loadThumbnails.toString()})(${args})`,
  )
  const screenshot = `${category.id}.webp`
  const bytes = await client.captureScreenshot({
    format: 'webp',
    quality: 90,
    clip: { ...result.bounds, scale: 1 },
  })
  await Bun.write(join(output, screenshot), bytes)
  return { ...category, screenshot, missingThumbnails: result.missing }
}

async function survey(chrome: string, output: string): Promise<void> {
  const profile = await mkdtemp(join(tmpdir(), 'echarts-gallery-'))
  const browser = Bun.spawn(
    [
      chrome,
      '--headless',
      '--no-first-run',
      '--remote-debugging-port=0',
      `--user-data-dir=${profile}`,
      'about:blank',
    ],
    { stdout: 'ignore', stderr: 'ignore' },
  )
  try {
    const port = await waitFor('Chromium to start', async () => {
      if (browser.exitCode !== null) {
        throw new Error(`Chromium exited with status ${browser.exitCode}.`)
      }
      const data = await readFile(join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '')
      return data ? Number.parseInt(data, 10) : undefined
    })
    const client = await connectCdp(port)
    try {
      await resize(client, DEFAULT_HEIGHT)
      const page = await client.send<{ readonly errorText?: string }>('Page.navigate', {
        url: GALLERY_URL,
      })
      if (page.errorText) {
        throw new Error(page.errorText)
      }
      const categories = await waitFor('the ECharts gallery', async () => {
        const entries = await client.evaluate<readonly Category[]>(
          `(${readCategories.toString()})(${JSON.stringify(CATEGORY_PREFIX)})`,
        )
        return entries.length > 0 ? entries : undefined
      })
      const captures: CategoryCapture[] = []
      for (const category of categories) {
        const result = await capture(client, category, output)
        captures.push(result)
        console.log(
          `${category.name}: ${category.examples.length} cards, ${result.missingThumbnails.length} missing thumbnails`,
        )
      }
      const uniqueExamples = new Set(
        captures.flatMap(category => category.examples.map(example => example.sourceUrl)),
      ).size
      await Bun.write(
        join(output, 'manifest.json'),
        JSON.stringify(
          {
            gallery: GALLERY_URL,
            capturedAt: Temporal.Now.instant().toString(),
            uniqueExamples,
            categories: captures,
          },
          null,
          2,
        ) + '\n',
      )
      const rows = captures.map(
        category =>
          `| [${category.name}](${category.url}) | ${category.examples.length} | [Screenshot](${category.screenshot}) | ${category.missingThumbnails.length} |`,
      )
      await Bun.write(
        join(output, 'index.md'),
        [
          '# Apache ECharts gallery survey',
          '',
          `Captured ${captures.length} categories with ${uniqueExamples} unique examples from the [Apache ECharts gallery](${GALLERY_URL}). The manifest has example titles and links to the editor and JavaScript source.`,
          '',
          '| Category | Cards | Capture | Missing thumbnails |',
          '| --- | ---: | --- | ---: |',
          ...rows,
          '',
        ].join('\n'),
      )
      console.log(`Saved ${captures.length} category screenshots and the inventory to ${output}.`)
    } finally {
      await client.close()
    }
  } finally {
    browser.kill()
    await browser.exited
    await rm(profile, { recursive: true, force: true })
  }
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      'chrome': { type: 'string' },
      'out-dir': { type: 'string' },
      'help': { type: 'boolean' },
    },
  })
  if (values.help) {
    console.log(
      'Usage: mise run docs:screenshots:gallery [--chrome <executable>] [--out-dir <directory>]',
    )
    return
  }
  const chrome = values.chrome
    ? Bun.which(values.chrome)
    : (Bun.which('chromium') ?? Bun.which('google-chrome'))
  if (!chrome) {
    if (values.chrome) {
      throw new Error(`Chrome executable not found: ${values.chrome}`)
    }
    throw new Error('Pass --chrome with the path to a Chromium or Chrome executable.')
  }
  const parent = resolve(values['out-dir'] ?? '.test-output/echarts-gallery')
  await mkdir(parent, { recursive: true })
  const output = await mkdtemp(join(parent, 'survey-'))
  await survey(chrome, output)
}

if (import.meta.main) {
  void main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  })
}

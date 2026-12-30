#!/usr/bin/env bun
/**
 * End-to-end test orchestrator script.
 * Manages Obsidian process lifecycle and executes Bun test suites with Chrome DevTools Protocol.
 */

import ObsidianLauncher from 'obsidian-launcher'
import type { ChildProcess } from 'node:child_process'
import * as fs from 'node:fs/promises'
import * as net from 'node:net'
import * as path from 'node:path'
import { applyViewMode } from '../shared/appearance'
import { writeExampleSettings } from './example-settings'
import type { ViewMode } from '../shared/appearance'
import { connectCdp, fetchCdpTargets, findPageTarget } from '../e2e/cdp/client'

export const ROOT_DIR = path.resolve(import.meta.dirname, '..')
export const VAULT_PATH = path.join(ROOT_DIR, 'bases-chartkit-example-vault')
export const CACHE_DIR = path.join(ROOT_DIR, '.obsidian-cache')

export const DEFAULT_OBSIDIAN_APP_VERSION = process.env['OBSIDIAN_APP_VERSION'] ?? '1.15.1'
export const DEFAULT_OBSIDIAN_INSTALLER_VERSION =
  process.env['OBSIDIAN_INSTALLER_VERSION'] ?? '1.15.1'

export const SIGTERM_GRACE_PERIOD_MS = 5_000
export const DEFAULT_CDP_TIMEOUT_MS = 60_000
export const DEFAULT_POLL_INTERVAL_MS = 500
export const DEFAULT_TEST_TIMEOUT_MS = 180_000

export type SuiteName = 'standard' | 'light' | 'dark' | 'mobile'

export interface TestSuite {
  readonly name: SuiteName
  readonly theme: ViewMode | undefined
  readonly files: readonly string[]
  readonly label?: string
}

export interface ParsedCliArgs {
  readonly suite?: SuiteName | 'all'
  readonly concurrency?: number
  readonly shards?: number
  readonly fileFilters: readonly string[]
  readonly passthroughArgs: readonly string[]
  readonly showHelp: boolean
}

const FLAGS_WITH_VALUE = new Set([
  '--timeout',
  '-t',
  '--reporter',
  '--test-name-pattern',
  '--rerun-each',
])

function isSuiteName(val: string): val is SuiteName | 'all' {
  return (
    val === 'standard' || val === 'light' || val === 'dark' || val === 'mobile' || val === 'all'
  )
}

function parseSuiteValue(value: string | undefined): SuiteName | 'all' {
  if (value === undefined || !isSuiteName(value)) {
    throw new Error(
      `--suite must be "standard", "light", "dark", "mobile", or "all", got: ${String(value)}`,
    )
  }
  return value
}

function parseThemeValue(value: string | undefined): SuiteName {
  if (value !== 'light' && value !== 'dark') {
    throw new Error(`--theme must be "light" or "dark", got: ${String(value)}`)
  }
  return value
}

function parsePositiveIntValue(value: string | undefined, source: string): number {
  const trimmed = value?.trim()
  if (trimmed === undefined || !/^\d+$/.test(trimmed)) {
    throw new Error(`${source} must be a positive integer, got: ${String(value)}`)
  }
  const parsed = Number.parseInt(trimmed, 10)
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new Error(`${source} must be a positive integer, got: ${String(value)}`)
  }
  return parsed
}

function parseConcurrencyValue(value: string | undefined, source = '--concurrency'): number {
  return parsePositiveIntValue(value, source)
}

function parseShardsValue(value: string | undefined, source = '--shards'): number {
  return parsePositiveIntValue(value, source)
}

/**
 * Parses command line arguments into test orchestrator options.
 */
export function parseCliArgs(argv: readonly string[]): ParsedCliArgs {
  const consume = (args: readonly string[], acc: ParsedCliArgs): ParsedCliArgs => {
    if (args.length === 0) {
      return acc
    }

    const first = args[0]
    if (first === undefined) {
      return acc
    }
    const rest = args.slice(1)

    if (first === '--help' || first === '-h') {
      return consume(rest, { ...acc, showHelp: true })
    }

    if (first === '--') {
      return {
        ...acc,
        passthroughArgs: [...acc.passthroughArgs, ...rest],
      }
    }

    if (first.startsWith('--suite=')) {
      const suite = parseSuiteValue(first.slice('--suite='.length))
      return consume(rest, { ...acc, suite })
    }

    if (first === '--suite' || first === '-s') {
      const suite = parseSuiteValue(rest[0])
      return consume(rest.slice(1), { ...acc, suite })
    }

    if (first.startsWith('-s=')) {
      const suite = parseSuiteValue(first.slice('-s='.length))
      return consume(rest, { ...acc, suite })
    }

    if (first.startsWith('--theme=')) {
      const suite = parseThemeValue(first.slice('--theme='.length))
      return consume(rest, { ...acc, suite })
    }

    if (first === '--theme') {
      const suite = parseThemeValue(rest[0])
      return consume(rest.slice(1), { ...acc, suite })
    }

    if (first.startsWith('--concurrency=')) {
      const concurrency = parseConcurrencyValue(first.slice('--concurrency='.length))
      return consume(rest, { ...acc, concurrency })
    }

    if (first === '--concurrency') {
      const concurrency = parseConcurrencyValue(rest[0])
      return consume(rest.slice(1), { ...acc, concurrency })
    }

    if (first.startsWith('--shards=')) {
      const shards = parseShardsValue(first.slice('--shards='.length))
      return consume(rest, { ...acc, shards })
    }

    if (first === '--shards') {
      const shards = parseShardsValue(rest[0])
      return consume(rest.slice(1), { ...acc, shards })
    }

    if (first.startsWith('-')) {
      if (FLAGS_WITH_VALUE.has(first)) {
        const nextArg = rest[0]
        if (nextArg !== undefined && !nextArg.startsWith('-')) {
          return consume(rest.slice(1), {
            ...acc,
            passthroughArgs: [...acc.passthroughArgs, first, nextArg],
          })
        }
      }
      return consume(rest, {
        ...acc,
        passthroughArgs: [...acc.passthroughArgs, first],
      })
    }

    return consume(rest, {
      ...acc,
      fileFilters: [...acc.fileFilters, first],
    })
  }

  return consume(argv, {
    fileFilters: [],
    passthroughArgs: [],
    showHelp: false,
  })
}

/**
 * Checks if a file path is the light theme fixture test.
 */
export function isLightFixture(file: string): boolean {
  return file.includes('theme-fixture-light')
}

/**
 * Checks if a file path is the dark theme fixture test.
 */
export function isDarkFixture(file: string): boolean {
  return file.includes('theme-fixture-dark')
}

function isMobileFixture(file: string): boolean {
  return path.basename(file) === 'mobile-area-chart.e2e.ts'
}

/**
 * Checks if a file path is a standard end-to-end test.
 */
export function isStandardTest(file: string): boolean {
  return !isLightFixture(file) && !isDarkFixture(file) && !isMobileFixture(file)
}

/**
 * Filters the available test files matching user patterns.
 */
export function filterTestFiles(
  allFiles: readonly string[],
  filters: readonly string[],
): readonly string[] {
  if (filters.length === 0) {
    return allFiles
  }
  const normalizedFilters = filters.map(filter =>
    filter.startsWith('./') ? filter.slice(2) : filter,
  )
  return allFiles.filter(file =>
    normalizedFilters.some(
      filter => file === filter || file.endsWith(`/${filter}`) || file.includes(filter),
    ),
  )
}

/**
 * Distributes files into balanced round-robin shards.
 */
export function shardTestFiles(
  files: readonly string[],
  shardCount: number,
): readonly (readonly string[])[] {
  const effectiveShards = Math.min(Math.max(1, shardCount), files.length)
  if (effectiveShards <= 1) {
    return files.length === 0 ? [] : [files]
  }
  const buckets: string[][] = Array.from({ length: effectiveShards }, () => [])
  files.forEach((file, index) => {
    buckets[index % effectiveShards]?.push(file)
  })
  return buckets
}

function suiteDisplayName(suite: TestSuite): string {
  return suite.label ?? suite.name
}

/**
 * Plans the sequence of test suites to execute.
 */
export function planTestSuites(
  files: readonly string[],
  suiteChoice?: SuiteName | 'all',
  standardShards = 1,
): readonly TestSuite[] {
  const standardFiles = files.filter(isStandardTest)
  const lightFiles = files.filter(isLightFixture)
  const darkFiles = files.filter(isDarkFixture)

  const shardedStandard = shardTestFiles(standardFiles, standardShards)
  const standardSuites: readonly TestSuite[] =
    shardedStandard.length <= 1
      ? [{ name: 'standard', theme: undefined, files: standardFiles }]
      : shardedStandard.map((shardFiles, index) => ({
          name: 'standard',
          theme: undefined,
          files: shardFiles,
          label: `standard (${index + 1}/${shardedStandard.length})`,
        }))

  const candidateSuites: readonly TestSuite[] = [
    ...standardSuites,
    { name: 'light', theme: 'light', files: lightFiles },
    { name: 'dark', theme: 'dark', files: darkFiles },
    { name: 'mobile', theme: 'light', files: files.filter(isMobileFixture) },
  ]

  const activeSuites = candidateSuites.filter(suite => suite.files.length > 0)

  if (suiteChoice === undefined || suiteChoice === 'all') {
    return activeSuites
  }

  return activeSuites.filter(suite => suite.name === suiteChoice)
}

/**
 * Discovers all end-to-end test files in the repository.
 */
export async function findE2eTestFiles(rootDir: string = ROOT_DIR): Promise<readonly string[]> {
  const glob = new Bun.Glob('e2e/*.e2e.ts')
  const matches = await Array.fromAsync(glob.scan({ cwd: rootDir }))
  return [...matches].sort()
}

/**
 * Finds an available ephemeral port for Chrome DevTools Protocol.
 */
export function findFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer()
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      server.close(closeErr => {
        if (closeErr) {
          reject(closeErr)
          return
        }
        if (address !== null && typeof address === 'object') {
          resolve(address.port)
        } else {
          reject(new Error('Could not determine free port'))
        }
      })
    })
  })
}

export interface WaitForCdpOptions {
  readonly timeoutMs?: number
  readonly pollIntervalMs?: number
}

/**
 * Waits until the Obsidian Chrome DevTools Protocol endpoint is ready.
 */
export async function waitForCdpReady(
  port: number,
  proc: ChildProcess,
  options?: WaitForCdpOptions,
): Promise<void> {
  const timeoutMs = options?.timeoutMs ?? DEFAULT_CDP_TIMEOUT_MS
  const pollIntervalMs = options?.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS
  const startTime = Temporal.Now.instant().epochMilliseconds
  const deadline = startTime + timeoutMs

  const poll = async (): Promise<void> => {
    if (proc.exitCode !== null) {
      throw new Error(`Obsidian process exited early with code ${proc.exitCode}`)
    }
    if (proc.signalCode !== null) {
      throw new Error(`Obsidian process exited early with signal ${proc.signalCode}`)
    }

    const now = Temporal.Now.instant().epochMilliseconds
    if (now >= deadline) {
      throw new Error(
        `Timed out waiting for Obsidian CDP endpoint on port ${port} after ${timeoutMs}ms`,
      )
    }

    try {
      const remainingMs = Math.max(10, Math.min(deadline - now, 250))
      const targets = await fetchCdpTargets(port, remainingMs)
      const page = findPageTarget(targets)
      if (page !== undefined) {
        const client = await connectCdp(page.webSocketDebuggerUrl)
        try {
          const isAppReady = await client.evaluate<boolean>(
            // Obsidian sets window.app before it creates the workspace.
            'typeof window.app?.workspace?.onLayoutReady === "function"',
          )
          if (isAppReady === true) {
            return
          }
        } finally {
          await client.close()
        }
      }
    } catch (fetchErr: unknown) {
      // Retry until port and websocket become ready
      void fetchErr
    }

    await Bun.sleep(pollIntervalMs)
    return poll()
  }

  return poll()
}

/**
 * Stops the Obsidian process and removes temporary directories.
 */
export async function stopObsidian(
  proc: ChildProcess,
  configDir: string,
  vault: string | undefined,
  gracePeriodMs: number = SIGTERM_GRACE_PERIOD_MS,
): Promise<void> {
  const exited =
    proc.exitCode !== null || proc.signalCode !== null
      ? Promise.resolve()
      : new Promise<void>(resolve => {
          proc.once('exit', () => resolve())
        })

  if (proc.pid !== undefined) {
    try {
      if (process.platform === 'win32') {
        process.kill(proc.pid, 'SIGTERM')
      } else {
        process.kill(-proc.pid, 'SIGTERM')
      }
    } catch (killErr: unknown) {
      // Process may already have stopped
      void killErr
    }
  }

  const outcome = await Promise.race<string>([
    exited.then(() => 'exited'),
    Bun.sleep(gracePeriodMs).then(() => 'timed-out'),
  ])

  if (outcome === 'timed-out' && proc.pid !== undefined) {
    process.stderr.write(
      'Obsidian did not exit within the SIGTERM grace period, escalating to SIGKILL\n',
    )
    try {
      if (process.platform === 'win32') {
        process.kill(proc.pid, 'SIGKILL')
      } else {
        process.kill(-proc.pid, 'SIGKILL')
      }
    } catch (killErr: unknown) {
      // Process may already have stopped
      void killErr
    }
  }

  await exited

  const results = await Promise.allSettled([
    fs.rm(configDir, { recursive: true, force: true }),
    vault !== undefined && vault !== ''
      ? fs.rm(vault, { recursive: true, force: true })
      : Promise.resolve(),
  ])

  results
    .filter(result => result.status === 'rejected')
    .forEach(result => {
      process.stderr.write(`Obsidian directory cleanup failed: ${String(result.reason)}\n`)
    })
}

export type CleanupFn = () => Promise<void> | void

export interface SignalTarget {
  readonly on: (signal: NodeJS.Signals, listener: (signal: NodeJS.Signals) => void) => unknown
  readonly removeListener: (
    signal: NodeJS.Signals,
    listener: (signal: NodeJS.Signals) => void,
  ) => unknown
}

export type ShutdownCoordinatorOptions = Readonly<{
  signalTarget?: SignalTarget
  signals?: readonly NodeJS.Signals[]
}> &
  Readonly<{
    reraiseSignal?: (signal: NodeJS.Signals) => void
  }>

export interface ShutdownCoordinator {
  readonly register: (cleanup: CleanupFn) => () => void
  readonly activeCount: () => number
  readonly isShuttingDown: () => boolean
}

const DEFAULT_SHUTDOWN_SIGNALS: readonly NodeJS.Signals[] = ['SIGTERM', 'SIGINT']

/**
 * Creates a shared shutdown coordinator that runs all registered cleanup
 * callbacks concurrently on termination signals before re-raising the signal.
 */
export function createShutdownCoordinator(
  options?: ShutdownCoordinatorOptions,
): ShutdownCoordinator {
  const signalTarget: SignalTarget = options?.signalTarget ?? process
  const reraiseSignal =
    options?.reraiseSignal ??
    ((signal: NodeJS.Signals) => {
      process.kill(process.pid, signal)
    })
  const signals = options?.signals ?? DEFAULT_SHUTDOWN_SIGNALS

  const cleanups = new Map<symbol, CleanupFn>()
  const state = {
    listenersAttached: false,
    shuttingDown: false,
  }

  function detachListeners(): void {
    if (!state.listenersAttached) {
      return
    }
    signals.forEach(signal => {
      signalTarget.removeListener(signal, onSignal)
    })
    state.listenersAttached = false
  }

  async function drainCleanups(): Promise<void> {
    const batch = [...cleanups.values()]
    if (batch.length === 0) {
      return
    }
    cleanups.clear()
    await Promise.allSettled(
      batch.map(async cleanup => {
        await cleanup()
      }),
    )
    return drainCleanups()
  }

  function onSignal(signal: NodeJS.Signals): void {
    if (state.shuttingDown) {
      return
    }
    state.shuttingDown = true

    void drainCleanups().finally(() => {
      detachListeners()
      state.shuttingDown = false
      reraiseSignal(signal)
    })
  }

  function attachListeners(): void {
    if (state.listenersAttached) {
      return
    }
    signals.forEach(signal => {
      signalTarget.on(signal, onSignal)
    })
    state.listenersAttached = true
  }

  return {
    register: (cleanup: CleanupFn): (() => void) => {
      const id = Symbol('shutdown-cleanup')
      cleanups.set(id, cleanup)
      if (!state.shuttingDown) {
        attachListeners()
      }
      return () => {
        cleanups.delete(id)
        if (cleanups.size === 0 && !state.shuttingDown) {
          detachListeners()
        }
      }
    },
    activeCount: () => cleanups.size,
    isShuttingDown: () => state.shuttingDown,
  }
}

const defaultShutdownCoordinator = createShutdownCoordinator()

/**
 * Registers termination signal handlers for graceful process exit.
 */
export function terminateOnSignal(
  proc: ChildProcess,
  configDir: string,
  vault: string | undefined,
  coordinator: ShutdownCoordinator = defaultShutdownCoordinator,
): () => void {
  return coordinator.register(() => stopObsidian(proc, configDir, vault))
}

export type LauncherLike = Pick<ObsidianLauncher, 'setupVault' | 'launch'>

export type LaunchSuiteOptions = Readonly<{
  rootDir?: string
  vaultPath?: string
  cacheDir?: string
  appVersion?: string
  installerVersion?: string
  port?: number
}> &
  Readonly<{
    launcher?: LauncherLike
    shutdownCoordinator?: ShutdownCoordinator
  }>

export type LaunchedObsidian = Readonly<{
  proc: ChildProcess
  configDir: string
  vault: string | undefined
  port: number
}> &
  Readonly<{
    removeSignalHandlers: () => void
  }>

// By default, Obsidian moves the files that a test deletes to the system trash of
// the user. A container has no system trash, so there the files stay in the vault.
async function deleteFilesPermanently(vaultPath: string): Promise<void> {
  const settingsPath = path.join(vaultPath, '.obsidian', 'app.json')
  const existing = await fs.readFile(settingsPath, 'utf8').catch(() => '{}')
  const settings: Record<string, unknown> = JSON.parse(existing)
  await fs.writeFile(settingsPath, JSON.stringify({ ...settings, trashOption: 'none' }))
}

/**
 * Launches an Obsidian instance configured for the specified suite.
 */
export async function launchObsidianForSuite(
  suite: TestSuite,
  options?: LaunchSuiteOptions,
): Promise<LaunchedObsidian> {
  const rootDir = options?.rootDir ?? ROOT_DIR
  const vaultPath = options?.vaultPath ?? VAULT_PATH
  const cacheDir = options?.cacheDir ?? CACHE_DIR
  const appVersion = options?.appVersion ?? DEFAULT_OBSIDIAN_APP_VERSION
  const installerVersion = options?.installerVersion ?? DEFAULT_OBSIDIAN_INSTALLER_VERSION
  const port = options?.port ?? (await findFreePort())

  const launcher: LauncherLike = options?.launcher ?? new ObsidianLauncher({ cacheDir })

  const copiedVault = await launcher.setupVault({
    vault: vaultPath,
    copy: true,
    plugins: [rootDir],
  })
  await writeExampleSettings(copiedVault)
  await deleteFilesPermanently(copiedVault)

  if (suite.theme !== undefined) {
    await applyViewMode(copiedVault, suite.theme)
  }

  const { proc, configDir, vault } = await launcher.launch({
    appVersion,
    installerVersion,
    vault: copiedVault,
    copy: false,
    args: [
      `--remote-debugging-port=${port}`,
      '--remote-allow-origins=*',
      '--disable-gpu',
      '--disable-gpu-compositing',
      '--disable-software-rasterizer',
      '--disable-gpu-sandbox',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
    ],
    spawnOptions: { stdio: 'pipe', detached: true },
  })

  if (proc.stderr) {
    proc.stderr.on('data', (data: Buffer) => {
      if (process.env['DEBUG_OBSIDIAN']) {
        process.stderr.write(`[obsidian] ${data.toString()}`)
      }
    })
  }

  const removeSignalHandlers = terminateOnSignal(
    proc,
    configDir,
    vault,
    options?.shutdownCoordinator,
  )

  return {
    proc,
    configDir,
    vault,
    port,
    removeSignalHandlers,
  }
}

export interface RunBunTestOptions {
  readonly cdpPort: number
  readonly testFiles: readonly string[]
  readonly passthroughArgs?: readonly string[] | undefined
  readonly env?: Record<string, string | undefined>
  readonly stdio?: [
    'inherit' | 'pipe' | 'ignore',
    'inherit' | 'pipe' | 'ignore',
    'inherit' | 'pipe' | 'ignore',
  ]
}

export function toBunTestArg(file: string): string {
  if (file.startsWith('./') || file.startsWith('../') || path.isAbsolute(file)) {
    return file
  }
  if (file.includes('/') || file.endsWith('.ts')) {
    return `./${file}`
  }
  return file
}

/**
 * Builds the `bun test` CLI argument list with default timeout and path prefixes.
 */
export function buildBunTestArgs(
  testFiles: readonly string[],
  passthroughArgs: readonly string[] = [],
): readonly string[] {
  const hasTimeoutArg = passthroughArgs.some(
    arg =>
      arg === '--timeout' || arg === '-t' || arg.startsWith('--timeout=') || arg.startsWith('-t='),
  )
  const timeoutArgs = hasTimeoutArg ? [] : ['--timeout', String(DEFAULT_TEST_TIMEOUT_MS)]
  return ['bun', 'test', ...timeoutArgs, ...passthroughArgs, ...testFiles.map(toBunTestArg)]
}

/**
 * Executes Bun test with the targeted test files and Obsidian debugging port.
 */
export async function runBunTest(options: RunBunTestOptions): Promise<number> {
  const args = [...buildBunTestArgs(options.testFiles, options.passthroughArgs)]
  const env = {
    ...process.env,
    ...(options.env ?? {}),
    OBSIDIAN_CDP_PORT: String(options.cdpPort),
  }
  const proc = Bun.spawn(args, {
    env,
    stdio: options.stdio ?? ['inherit', 'inherit', 'inherit'],
  })
  return proc.exited
}

export type RunSuiteOptions = Readonly<{
  launchOptions?: LaunchSuiteOptions | undefined
  passthroughArgs?: readonly string[] | undefined
  cdpTimeoutMs?: number | undefined
}> &
  Readonly<{
    runner?: (options: RunBunTestOptions) => Promise<number>
  }>

/**
 * Runs a single test suite with dedicated Obsidian process lifecycle.
 */
export async function runTestSuite(suite: TestSuite, options?: RunSuiteOptions): Promise<number> {
  const displayName = suiteDisplayName(suite)
  console.log(`Starting test suite: ${displayName} (${suite.files.length} test file(s))`)
  const launched = await launchObsidianForSuite(suite, options?.launchOptions)
  try {
    console.log(`Waiting for Obsidian CDP on port ${launched.port}...`)
    await waitForCdpReady(launched.port, launched.proc, {
      timeoutMs: options?.cdpTimeoutMs ?? DEFAULT_CDP_TIMEOUT_MS,
    })
    console.log(`Obsidian is ready on port ${launched.port}`)

    const runner = options?.runner ?? runBunTest
    const exitCode = await runner({
      cdpPort: launched.port,
      testFiles: suite.files,
      passthroughArgs: options?.passthroughArgs,
    })

    if (exitCode === 0) {
      console.log(`Suite ${displayName} passed`)
    } else {
      console.error(`Suite ${displayName} failed with exit code ${exitCode}`)
    }

    return exitCode
  } finally {
    launched.removeSignalHandlers()
    await stopObsidian(launched.proc, launched.configDir, launched.vault)
  }
}

export type OrchestratorOptions = Readonly<{
  allFiles?: readonly string[]
  launchOptions?: LaunchSuiteOptions
  cdpTimeoutMs?: number
  env?: NodeJS.ProcessEnv
}> &
  Readonly<{
    suiteRunner?: (suite: TestSuite, options?: RunSuiteOptions) => Promise<number>
  }>

function printHelp(): void {
  console.log(
    `
Usage: bun scripts/run-e2e.ts [options] [files/filters...] [-- passthroughArgs]

Options:
  --suite, -s <name>     Target suite: standard, light, dark, mobile, or all
  --theme <light|dark>   Alias to target light or dark suite
  --concurrency <n>      Max concurrent suites (default: 1, or E2E_CONCURRENCY)
  --shards <n>           Split standard suite into N balanced shards (default: 1, or E2E_SHARDS)
  --help, -h             Show this help message

Examples:
  bun scripts/run-e2e.ts
  bun scripts/run-e2e.ts --suite standard
  bun scripts/run-e2e.ts --suite light
  bun scripts/run-e2e.ts --concurrency 3
  bun scripts/run-e2e.ts --concurrency 3 --shards 3
  bun scripts/run-e2e.ts e2e/pie-chart-rendering.e2e.ts
  bun scripts/run-e2e.ts --bail e2e/bar-chart-rendering.e2e.ts
`.trim(),
  )
}

async function resolveExistingFiles(filters: readonly string[]): Promise<readonly string[]> {
  const checks = await Promise.all(
    filters.map(async filter => {
      const candidate = path.isAbsolute(filter) ? filter : path.resolve(ROOT_DIR, filter)
      try {
        const stats = await fs.stat(candidate)
        return stats.isFile() ? filter : undefined
      } catch {
        return undefined
      }
    }),
  )
  return checks.filter((file): file is string => file !== undefined)
}

/**
 * Orchestrates the full end-to-end test run across suites.
 */
export async function runOrchestrator(
  argv: readonly string[],
  options?: OrchestratorOptions,
): Promise<number> {
  const parsed = parseCliArgs(argv)
  if (parsed.showHelp) {
    printHelp()
    return 0
  }

  const allFiles = options?.allFiles ?? (await findE2eTestFiles())
  const matchedFiles = filterTestFiles(allFiles, parsed.fileFilters)
  const filteredFiles =
    parsed.fileFilters.length === 0 || matchedFiles.length > 0
      ? matchedFiles
      : await resolveExistingFiles(parsed.fileFilters)
  const env = options?.env ?? process.env
  const envShards = env['E2E_SHARDS']
  const requestedShards =
    parsed.shards ??
    (envShards !== undefined && envShards.trim() !== ''
      ? parseShardsValue(envShards, 'E2E_SHARDS')
      : 1)

  const suites = planTestSuites(filteredFiles, parsed.suite, requestedShards)

  if (suites.length === 0) {
    console.error('No matching test suites found to run.')
    return 1
  }

  console.log(`Planned suites: ${suites.map(suiteDisplayName).join(', ')}`)

  const envConcurrency = env['E2E_CONCURRENCY']
  const requestedConcurrency =
    parsed.concurrency ??
    (envConcurrency !== undefined && envConcurrency.trim() !== ''
      ? parseConcurrencyValue(envConcurrency, 'E2E_CONCURRENCY')
      : 1)
  const effectiveConcurrency = Math.min(requestedConcurrency, suites.length)
  if (effectiveConcurrency > 1) {
    console.log(`Running up to ${effectiveConcurrency} suite(s) concurrently`)
  }

  const suiteRunner = options?.suiteRunner ?? runTestSuite
  const shutdownCoordinator =
    options?.launchOptions?.shutdownCoordinator ?? defaultShutdownCoordinator
  const shouldBail =
    parsed.passthroughArgs.includes('--bail') || parsed.passthroughArgs.includes('-b')

  interface PoolTaskResult {
    readonly id: number
    readonly suiteName: string
    readonly exitCode: number
  }

  const runPool = async (
    remaining: readonly { readonly id: number; readonly suite: TestSuite }[],
    inFlight: readonly { readonly id: number; readonly promise: Promise<PoolTaskResult> }[],
    failureCount: number,
    bailed: boolean,
  ): Promise<number> => {
    const stopScheduling = bailed || shutdownCoordinator.isShuttingDown()
    if (inFlight.length === 0 && (stopScheduling || remaining.length === 0)) {
      return failureCount
    }

    if (!stopScheduling && inFlight.length < effectiveConcurrency && remaining.length > 0) {
      const next = remaining[0]
      if (next === undefined) {
        return runPool(remaining.slice(1), inFlight, failureCount, bailed)
      }
      const promise = suiteRunner(next.suite, {
        launchOptions: options?.launchOptions,
        passthroughArgs: parsed.passthroughArgs,
        cdpTimeoutMs: options?.cdpTimeoutMs,
      }).then(exitCode => ({
        id: next.id,
        suiteName: suiteDisplayName(next.suite),
        exitCode,
      }))
      return runPool(
        remaining.slice(1),
        [...inFlight, { id: next.id, promise }],
        failureCount,
        bailed,
      )
    }

    const completed = await Promise.race(inFlight.map(item => item.promise))
    const nextInFlight = inFlight.filter(item => item.id !== completed.id)
    const nextFailureCount = completed.exitCode === 0 ? failureCount : failureCount + 1
    const didFail = completed.exitCode !== 0
    if (shouldBail && didFail) {
      console.error(`Bailing after failure in suite: ${completed.suiteName}`)
    }

    return runPool(remaining, nextInFlight, nextFailureCount, bailed || (shouldBail && didFail))
  }

  const indexedSuites = suites.map((suite, id) => ({ id, suite }))
  const totalFailures = await runPool(indexedSuites, [], 0, false)
  if (totalFailures > 0) {
    console.error(`E2E test run failed: ${totalFailures} suite(s) had errors.`)
    return 1
  }

  console.log('All E2E test suites passed successfully.')
  return 0
}

async function main(): Promise<void> {
  const exitCode = await runOrchestrator(process.argv.slice(2))
  process.exit(exitCode)
}

if (import.meta.main) {
  main().catch((err: unknown) => {
    console.error('Fatal error in run-e2e:', err instanceof Error ? err.message : String(err))
    process.exit(1)
  })
}

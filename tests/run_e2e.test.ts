import { describe, expect, test } from 'bun:test'
import * as childProcess from 'node:child_process'
import { EventEmitter } from 'node:events'
import * as fs from 'node:fs/promises'
import * as os from 'node:os'
import * as path from 'node:path'
import {
  buildBunTestArgs,
  createShutdownCoordinator,
  DEFAULT_TEST_TIMEOUT_MS,
  filterTestFiles,
  findFreePort,
  isDarkFixture,
  isLightFixture,
  isStandardTest,
  parseCliArgs,
  planTestSuites,
  runBunTest,
  runOrchestrator,
  shardTestFiles,
  stopObsidian,
  terminateOnSignal,
  toBunTestArg,
  waitForCdpReady,
} from '../scripts/run-e2e'
import type { TestSuite } from '../scripts/run-e2e'

describe('Command line argument parsing', () => {
  test('parses default options when empty array provided', () => {
    const result = parseCliArgs([])
    expect(result.suite).toBeUndefined()
    expect(result.concurrency).toBeUndefined()
    expect(result.fileFilters).toEqual([])
    expect(result.passthroughArgs).toEqual([])
    expect(result.showHelp).toBe(false)
  })

  test('parses --concurrency flag and inline assignment', () => {
    expect(parseCliArgs(['--concurrency', '2']).concurrency).toBe(2)
    expect(parseCliArgs(['--concurrency=3']).concurrency).toBe(3)
    expect(parseCliArgs(['--concurrency', '1']).concurrency).toBe(1)
  })

  test('throws error on invalid concurrency value', () => {
    expect(() => parseCliArgs(['--concurrency', '0'])).toThrow(
      '--concurrency must be a positive integer',
    )
    expect(() => parseCliArgs(['--concurrency', '-1'])).toThrow(
      '--concurrency must be a positive integer',
    )
    expect(() => parseCliArgs(['--concurrency', 'abc'])).toThrow(
      '--concurrency must be a positive integer',
    )
    expect(() => parseCliArgs(['--concurrency', '1.5'])).toThrow(
      '--concurrency must be a positive integer',
    )
    expect(() => parseCliArgs(['--concurrency'])).toThrow(
      '--concurrency must be a positive integer',
    )
  })

  test('parses --shards flag and inline assignment', () => {
    expect(parseCliArgs(['--shards', '2']).shards).toBe(2)
    expect(parseCliArgs(['--shards=3']).shards).toBe(3)
    expect(parseCliArgs(['--shards', '1']).shards).toBe(1)
  })

  test('throws error on invalid shards value', () => {
    expect(() => parseCliArgs(['--shards', '0'])).toThrow('--shards must be a positive integer')
    expect(() => parseCliArgs(['--shards', '-1'])).toThrow('--shards must be a positive integer')
    expect(() => parseCliArgs(['--shards', 'abc'])).toThrow('--shards must be a positive integer')
    expect(() => parseCliArgs(['--shards', '1.5'])).toThrow('--shards must be a positive integer')
    expect(() => parseCliArgs(['--shards'])).toThrow('--shards must be a positive integer')
  })

  test('parses --suite flag with valid suite names', () => {
    expect(parseCliArgs(['--suite', 'standard']).suite).toBe('standard')
    expect(parseCliArgs(['--suite', 'light']).suite).toBe('light')
    expect(parseCliArgs(['--suite', 'dark']).suite).toBe('dark')
    expect(parseCliArgs(['--suite', 'all']).suite).toBe('all')
  })

  test('parses -s shorthand and inline assignment', () => {
    expect(parseCliArgs(['-s', 'standard']).suite).toBe('standard')
    expect(parseCliArgs(['--suite=light']).suite).toBe('light')
    expect(parseCliArgs(['-s=dark']).suite).toBe('dark')
  })

  test('parses --theme flag as suite alias', () => {
    expect(parseCliArgs(['--theme', 'light']).suite).toBe('light')
    expect(parseCliArgs(['--theme', 'dark']).suite).toBe('dark')
    expect(parseCliArgs(['--theme=light']).suite).toBe('light')
  })

  test('parses help flags', () => {
    expect(parseCliArgs(['--help']).showHelp).toBe(true)
    expect(parseCliArgs(['-h']).showHelp).toBe(true)
  })

  test('parses file paths and patterns into fileFilters', () => {
    const result = parseCliArgs(['e2e/pie-chart-rendering.e2e.ts', 'bar-chart'])
    expect(result.fileFilters).toEqual(['e2e/pie-chart-rendering.e2e.ts', 'bar-chart'])
  })

  test('preserves ordered passthrough arguments after double dash separator', () => {
    const cases: readonly {
      readonly argv: readonly string[]
      readonly expectedFilters: readonly string[]
      readonly expectedPassthrough: readonly string[]
      readonly expectedHelp: boolean
    }[] = [
      {
        argv: ['--', '--test-name-pattern', 'donut'],
        expectedFilters: [],
        expectedPassthrough: ['--test-name-pattern', 'donut'],
        expectedHelp: false,
      },
      {
        argv: ['--', 'e2e/smoke.e2e.ts', '--bail'],
        expectedFilters: [],
        expectedPassthrough: ['e2e/smoke.e2e.ts', '--bail'],
        expectedHelp: false,
      },
      {
        argv: [
          'e2e/smoke.e2e.ts',
          '--bail',
          '--',
          '--test-name-pattern',
          'donut',
          '--rerun-each',
          '2',
        ],
        expectedFilters: ['e2e/smoke.e2e.ts'],
        expectedPassthrough: ['--bail', '--test-name-pattern', 'donut', '--rerun-each', '2'],
        expectedHelp: false,
      },
      {
        argv: ['--', '--help'],
        expectedFilters: [],
        expectedPassthrough: ['--help'],
        expectedHelp: false,
      },
    ]

    for (const testCase of cases) {
      const result = parseCliArgs(testCase.argv)
      expect(result.fileFilters).toEqual(testCase.expectedFilters)
      expect(result.passthroughArgs).toEqual(testCase.expectedPassthrough)
      expect(result.showHelp).toBe(testCase.expectedHelp)
    }
  })

  test('collects passthrough flags for bun test', () => {
    const result = parseCliArgs([
      '--timeout',
      '30000',
      '--bail',
      '-t',
      'donut chart',
      'e2e/pie-chart-rendering.e2e.ts',
    ])
    expect(result.suite).toBeUndefined()
    expect(result.fileFilters).toEqual(['e2e/pie-chart-rendering.e2e.ts'])
    expect(result.passthroughArgs).toEqual(['--timeout', '30000', '--bail', '-t', 'donut chart'])
  })

  test('throws error on invalid suite name', () => {
    expect(() => parseCliArgs(['--suite', 'invalid'])).toThrow(
      '--suite must be "standard", "light", "dark", "mobile", or "all"',
    )
  })

  test('throws error on invalid theme name', () => {
    expect(() => parseCliArgs(['--theme', 'sepia'])).toThrow('--theme must be "light" or "dark"')
  })
})

describe('Test file classification and suite planning', () => {
  const sampleFiles = [
    'e2e/area-chart-rendering.e2e.ts',
    'e2e/pie-chart-rendering.e2e.ts',
    'e2e/theme-fixture-light.e2e.ts',
    'e2e/theme-fixture-dark.e2e.ts',
  ]

  test('classifies fixture and standard tests', () => {
    expect(isLightFixture('e2e/theme-fixture-light.e2e.ts')).toBe(true)
    expect(isLightFixture('e2e/theme-fixture-dark.e2e.ts')).toBe(false)
    expect(isDarkFixture('e2e/theme-fixture-dark.e2e.ts')).toBe(true)
    expect(isDarkFixture('e2e/pie-chart-rendering.e2e.ts')).toBe(false)
    expect(isStandardTest('e2e/pie-chart-rendering.e2e.ts')).toBe(true)
    expect(isStandardTest('e2e/theme-fixture-light.e2e.ts')).toBe(false)
    expect(isStandardTest('e2e/theme-fixture-dark.e2e.ts')).toBe(false)
  })

  test('filters test files by matching filters and returns empty for unmatched filters', () => {
    expect(filterTestFiles(sampleFiles, [])).toEqual(sampleFiles)
    expect(filterTestFiles(sampleFiles, ['pie-chart'])).toEqual(['e2e/pie-chart-rendering.e2e.ts'])
    expect(filterTestFiles(sampleFiles, ['./e2e/pie-chart-rendering.e2e.ts'])).toEqual([
      'e2e/pie-chart-rendering.e2e.ts',
    ])
    expect(filterTestFiles(sampleFiles, ['theme-fixture'])).toEqual([
      'e2e/theme-fixture-light.e2e.ts',
      'e2e/theme-fixture-dark.e2e.ts',
    ])
    expect(filterTestFiles(sampleFiles, ['nonexistent.e2e.ts'])).toEqual([])
  })

  test('plans three suites in order when all files are present', () => {
    const suites = planTestSuites(sampleFiles)
    expect(suites).toHaveLength(3)

    expect(suites[0]?.name).toBe('standard')
    expect(suites[0]?.theme).toBeUndefined()
    expect(suites[0]?.files).toEqual([
      'e2e/area-chart-rendering.e2e.ts',
      'e2e/pie-chart-rendering.e2e.ts',
    ])

    expect(suites[1]?.name).toBe('light')
    expect(suites[1]?.theme).toBe('light')
    expect(suites[1]?.files).toEqual(['e2e/theme-fixture-light.e2e.ts'])

    expect(suites[2]?.name).toBe('dark')
    expect(suites[2]?.theme).toBe('dark')
    expect(suites[2]?.files).toEqual(['e2e/theme-fixture-dark.e2e.ts'])
  })

  test('filters suites by suiteChoice', () => {
    const standardOnly = planTestSuites(sampleFiles, 'standard')
    expect(standardOnly).toHaveLength(1)
    expect(standardOnly[0]?.name).toBe('standard')

    const lightOnly = planTestSuites(sampleFiles, 'light')
    expect(lightOnly).toHaveLength(1)
    expect(lightOnly[0]?.name).toBe('light')

    const darkOnly = planTestSuites(sampleFiles, 'dark')
    expect(darkOnly).toHaveLength(1)
    expect(darkOnly[0]?.name).toBe('dark')
  })

  test('omits suites with no test files', () => {
    const onlyLight = planTestSuites(['e2e/theme-fixture-light.e2e.ts'])
    expect(onlyLight).toHaveLength(1)
    expect(onlyLight[0]?.name).toBe('light')

    const onlyStandard = planTestSuites(['e2e/pie-chart-rendering.e2e.ts'])
    expect(onlyStandard).toHaveLength(1)
    expect(onlyStandard[0]?.name).toBe('standard')
  })

  test('shards standard test files evenly and caps at file count', () => {
    const fiveFiles = [
      'e2e/a.e2e.ts',
      'e2e/b.e2e.ts',
      'e2e/c.e2e.ts',
      'e2e/d.e2e.ts',
      'e2e/e.e2e.ts',
    ]
    expect(shardTestFiles(fiveFiles, 1)).toEqual([fiveFiles])
    expect(shardTestFiles(fiveFiles, 2)).toEqual([
      ['e2e/a.e2e.ts', 'e2e/c.e2e.ts', 'e2e/e.e2e.ts'],
      ['e2e/b.e2e.ts', 'e2e/d.e2e.ts'],
    ])
    expect(shardTestFiles(fiveFiles, 10)).toHaveLength(5)
    expect(shardTestFiles([], 3)).toEqual([])
  })

  test('plans sharded standard suites with labels and preserves --suite standard selection', () => {
    const mixedFiles = [
      'e2e/a.e2e.ts',
      'e2e/b.e2e.ts',
      'e2e/c.e2e.ts',
      'e2e/d.e2e.ts',
      'e2e/theme-fixture-light.e2e.ts',
      'e2e/theme-fixture-dark.e2e.ts',
    ]
    const allSuites = planTestSuites(mixedFiles, 'all', 2)
    expect(allSuites.map(s => s.label ?? s.name)).toEqual([
      'standard (1/2)',
      'standard (2/2)',
      'light',
      'dark',
    ])
    expect(allSuites[0]?.files).toEqual(['e2e/a.e2e.ts', 'e2e/c.e2e.ts'])
    expect(allSuites[1]?.files).toEqual(['e2e/b.e2e.ts', 'e2e/d.e2e.ts'])

    const standardOnly = planTestSuites(mixedFiles, 'standard', 2)
    expect(standardOnly).toHaveLength(2)
    expect(standardOnly.every(s => s.name === 'standard')).toBe(true)
  })
})

describe('Ephemeral port finding', () => {
  test('resolves to a valid port number', async () => {
    const port = await findFreePort()
    expect(typeof port).toBe('number')
    expect(port).toBeGreaterThan(1_024)
    expect(port).toBeLessThan(65_536)
  })
})

describe('Chrome DevTools Protocol readiness wait', () => {
  test('rejects immediately when process exited early with code', async () => {
    const proc = childProcess.spawn('true')
    await new Promise<void>(resolve => {
      proc.once('exit', () => resolve())
    })

    const attempt = waitForCdpReady(9_999, proc, { timeoutMs: 1_000, pollIntervalMs: 20 })
    await Promise.resolve(
      expect(attempt).rejects.toThrow('Obsidian process exited early with code 0'),
    )
  })

  test('rejects with timeout error when CDP endpoint does not respond', async () => {
    const proc = childProcess.spawn('bun', ['-e', 'setInterval(() => {}, 60_000)'], {
      detached: true,
    })
    try {
      const attempt = waitForCdpReady(9_999, proc, { timeoutMs: 50, pollIntervalMs: 10 })
      await Promise.resolve(
        expect(attempt).rejects.toThrow('Timed out waiting for Obsidian CDP endpoint on port 9999'),
      )
    } finally {
      if (proc.pid !== undefined) {
        try {
          process.kill(-proc.pid, 'SIGKILL')
        } catch (err: unknown) {
          // Process may have exited
          void err
        }
      }
    }
  })

  test('resolves when CDP target and window.app are ready', async () => {
    const server = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      websocket: {
        message(ws, raw) {
          const parsed: unknown = JSON.parse(String(raw))
          if (
            typeof parsed === 'object' &&
            parsed !== null &&
            'method' in parsed &&
            parsed.method === 'Runtime.evaluate' &&
            'id' in parsed &&
            typeof parsed.id === 'number'
          ) {
            ws.send(
              JSON.stringify({
                id: parsed.id,
                result: { result: { type: 'boolean', value: true } },
              }),
            )
          }
        },
      },
      fetch(req, srv) {
        const url = new URL(req.url)
        if (url.pathname === '/json/list') {
          return Response.json([
            {
              id: 'target-1',
              type: 'page',
              webSocketDebuggerUrl: `ws://127.0.0.1:${srv.port}/devtools/page/1`,
            },
          ])
        }
        if (srv.upgrade(req)) {
          return undefined
        }
        return new Response('Not found', { status: 404 })
      },
    })

    const proc = childProcess.spawn('bun', ['-e', 'await new Promise(() => {})'], {
      detached: true,
    })
    const port = server.port ?? 0

    try {
      await waitForCdpReady(port, proc, { timeoutMs: 2_000, pollIntervalMs: 50 })
    } finally {
      if (proc.pid !== undefined) {
        try {
          process.kill(-proc.pid, 'SIGKILL')
        } catch (err: unknown) {
          // Process may have exited
          void err
        }
      }
      await server.stop(true)
    }
  })
})

describe('Obsidian process termination and cleanup', () => {
  test('terminates child process and cleans up temporary directory', async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'bck-e2e-stop-test-'))
    const proc = childProcess.spawn('sleep', ['10'], { detached: true })

    await stopObsidian(proc, tempDir, undefined, 500)

    expect(proc.exitCode !== null || proc.signalCode !== null).toBe(true)
    const exists = await fs
      .access(tempDir)
      .then(() => true)
      .catch(() => false)
    expect(exists).toBe(false)
  })

  test('handles already stopped process cleanly', async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'bck-e2e-dead-test-'))
    const proc = childProcess.spawn('true')
    await new Promise<void>(resolve => {
      proc.once('exit', () => resolve())
    })

    await stopObsidian(proc, tempDir, undefined, 500)

    const exists = await fs
      .access(tempDir)
      .then(() => true)
      .catch(() => false)
    expect(exists).toBe(false)
  })

  test('registers and removes termination signal handlers without leaking listeners', () => {
    const sigtermBefore = process.listenerCount('SIGTERM')
    const sigintBefore = process.listenerCount('SIGINT')
    const procA = childProcess.spawn('sleep', ['5'])
    const procB = childProcess.spawn('sleep', ['5'])

    const removeA = terminateOnSignal(procA, '/tmp/nonexistent-config-a', undefined)
    const removeB = terminateOnSignal(procB, '/tmp/nonexistent-config-b', undefined)

    expect(typeof removeA).toBe('function')
    expect(process.listenerCount('SIGTERM')).toBe(sigtermBefore + 1)
    expect(process.listenerCount('SIGINT')).toBe(sigintBefore + 1)

    removeA()
    expect(process.listenerCount('SIGTERM')).toBe(sigtermBefore + 1)
    expect(process.listenerCount('SIGINT')).toBe(sigintBefore + 1)

    removeB()
    expect(process.listenerCount('SIGTERM')).toBe(sigtermBefore)
    expect(process.listenerCount('SIGINT')).toBe(sigintBefore)

    procA.kill()
    procB.kill()
  })
})

class ShutdownRecorder {
  public readonly reraised: NodeJS.Signals[] = []
  public readonly events: string[] = []
  public readonly started: string[] = []
  public readonly finished: string[] = []
  public readonly callCounts = new Map<string, number>()

  public recordReraise(signal: NodeJS.Signals): void {
    this.reraised.push(signal)
    this.events.push(`reraise:${signal}`)
  }

  public recordEvent(event: string): void {
    this.events.push(event)
  }

  public recordStart(name: string): void {
    this.started.push(name)
  }

  public recordFinish(name: string): void {
    this.finished.push(name)
  }

  public incrementCalls(name: string): void {
    this.callCounts.set(name, (this.callCounts.get(name) ?? 0) + 1)
  }
}

describe('Shared shutdown coordinator', () => {
  test('awaits single-suite cleanup before re-raising signal and detaches listeners', async () => {
    const emitter = new EventEmitter()
    const cleanupGate = Promise.withResolvers<void>()
    const reraiseGate = Promise.withResolvers<NodeJS.Signals>()
    const recorder = new ShutdownRecorder()

    const coordinator = createShutdownCoordinator({
      signalTarget: emitter,
      reraiseSignal: signal => {
        recorder.recordReraise(signal)
        reraiseGate.resolve(signal)
      },
    })

    coordinator.register(async () => {
      recorder.recordEvent('cleanup:start')
      await cleanupGate.promise
      recorder.recordEvent('cleanup:done')
    })

    expect(coordinator.activeCount()).toBe(1)
    expect(emitter.listenerCount('SIGTERM')).toBe(1)
    expect(emitter.listenerCount('SIGINT')).toBe(1)

    emitter.emit('SIGTERM', 'SIGTERM')
    await Promise.resolve()

    expect(coordinator.isShuttingDown()).toBe(true)
    expect(recorder.events).toEqual(['cleanup:start'])
    expect(recorder.reraised).toEqual([])

    cleanupGate.resolve()
    const reraisedSignal = await reraiseGate.promise

    expect(reraisedSignal).toBe('SIGTERM')
    expect(recorder.events).toEqual(['cleanup:start', 'cleanup:done', 'reraise:SIGTERM'])
    expect(coordinator.activeCount()).toBe(0)
    expect(coordinator.isShuttingDown()).toBe(false)
    expect(emitter.listenerCount('SIGTERM')).toBe(0)
    expect(emitter.listenerCount('SIGINT')).toBe(0)
  })

  test('awaits all concurrent suite cleanups before re-raising signal even if one fails', async () => {
    const emitter = new EventEmitter()
    const suiteAGate = Promise.withResolvers<void>()
    const suiteBGate = Promise.withResolvers<void>()
    const suiteCGate = Promise.withResolvers<void>()
    const reraiseGate = Promise.withResolvers<NodeJS.Signals>()
    const recorder = new ShutdownRecorder()

    const coordinator = createShutdownCoordinator({
      signalTarget: emitter,
      reraiseSignal: signal => {
        recorder.recordReraise(signal)
        reraiseGate.resolve(signal)
      },
    })

    coordinator.register(async () => {
      recorder.recordStart('suite-a')
      await suiteAGate.promise
      recorder.recordFinish('suite-a')
    })
    coordinator.register(async () => {
      recorder.recordStart('suite-b')
      await suiteBGate.promise
      recorder.recordFinish('suite-b')
    })
    coordinator.register(async () => {
      recorder.recordStart('suite-c')
      await suiteCGate.promise
      recorder.recordFinish('suite-c')
      throw new Error('simulated cleanup failure')
    })

    expect(coordinator.activeCount()).toBe(3)
    expect(emitter.listenerCount('SIGTERM')).toBe(1)
    expect(emitter.listenerCount('SIGINT')).toBe(1)

    emitter.emit('SIGINT', 'SIGINT')
    await Promise.resolve()

    expect(recorder.started).toEqual(['suite-a', 'suite-b', 'suite-c'])
    expect(recorder.reraised).toEqual([])

    suiteAGate.resolve()
    suiteCGate.resolve()
    await Bun.sleep(10)

    expect(recorder.finished).toEqual(['suite-a', 'suite-c'])
    expect(recorder.reraised).toEqual([])

    suiteBGate.resolve()
    const reraisedSignal = await reraiseGate.promise

    expect(reraisedSignal).toBe('SIGINT')
    expect(recorder.finished).toEqual(['suite-a', 'suite-c', 'suite-b'])
    expect(recorder.reraised).toEqual(['SIGINT'])
    expect(emitter.listenerCount('SIGTERM')).toBe(0)
    expect(emitter.listenerCount('SIGINT')).toBe(0)
  })

  test('ignores repeated signals while shutdown cleanup is in progress', async () => {
    const emitter = new EventEmitter()
    const gateA = Promise.withResolvers<void>()
    const gateB = Promise.withResolvers<void>()
    const reraiseGate = Promise.withResolvers<NodeJS.Signals>()
    const recorder = new ShutdownRecorder()

    const coordinator = createShutdownCoordinator({
      signalTarget: emitter,
      reraiseSignal: signal => {
        recorder.recordReraise(signal)
        reraiseGate.resolve(signal)
      },
    })

    coordinator.register(async () => {
      recorder.incrementCalls('a')
      await gateA.promise
    })
    coordinator.register(async () => {
      recorder.incrementCalls('b')
      await gateB.promise
    })

    emitter.emit('SIGTERM', 'SIGTERM')
    emitter.emit('SIGTERM', 'SIGTERM')
    emitter.emit('SIGINT', 'SIGINT')
    await Promise.resolve()

    expect(recorder.callCounts.get('a')).toBe(1)
    expect(recorder.callCounts.get('b')).toBe(1)
    expect(recorder.reraised).toEqual([])

    gateA.resolve()
    gateB.resolve()
    await reraiseGate.promise

    expect(recorder.callCounts.get('a')).toBe(1)
    expect(recorder.callCounts.get('b')).toBe(1)
    expect(recorder.reraised).toEqual(['SIGTERM'])
    expect(emitter.listenerCount('SIGTERM')).toBe(0)
    expect(emitter.listenerCount('SIGINT')).toBe(0)
  })

  test('removes signal listeners on normal completion and re-attaches on later runs', () => {
    const emitter = new EventEmitter()
    const coordinator = createShutdownCoordinator({
      signalTarget: emitter,
      reraiseSignal: () => {},
    })

    expect(emitter.listenerCount('SIGTERM')).toBe(0)
    expect(emitter.listenerCount('SIGINT')).toBe(0)

    const unregisterA = coordinator.register(() => {})
    const unregisterB = coordinator.register(() => {})
    expect(coordinator.activeCount()).toBe(2)
    expect(emitter.listenerCount('SIGTERM')).toBe(1)
    expect(emitter.listenerCount('SIGINT')).toBe(1)

    unregisterA()
    unregisterA()
    expect(coordinator.activeCount()).toBe(1)
    expect(emitter.listenerCount('SIGTERM')).toBe(1)
    expect(emitter.listenerCount('SIGINT')).toBe(1)

    unregisterB()
    expect(coordinator.activeCount()).toBe(0)
    expect(emitter.listenerCount('SIGTERM')).toBe(0)
    expect(emitter.listenerCount('SIGINT')).toBe(0)

    const unregisterC = coordinator.register(() => {})
    expect(coordinator.activeCount()).toBe(1)
    expect(emitter.listenerCount('SIGTERM')).toBe(1)
    expect(emitter.listenerCount('SIGINT')).toBe(1)

    unregisterC()
    expect(coordinator.activeCount()).toBe(0)
    expect(emitter.listenerCount('SIGTERM')).toBe(0)
    expect(emitter.listenerCount('SIGINT')).toBe(0)
  })
})

describe('Bun test runner spawn helper', () => {
  test('prefixes relative file paths with ./ so bun test treats them as paths', () => {
    expect(toBunTestArg('e2e/smoke.e2e.ts')).toBe('./e2e/smoke.e2e.ts')
    expect(toBunTestArg('./e2e/smoke.e2e.ts')).toBe('./e2e/smoke.e2e.ts')
    expect(toBunTestArg('/abs/e2e/smoke.e2e.ts')).toBe('/abs/e2e/smoke.e2e.ts')
    expect(toBunTestArg('pie-chart')).toBe('pie-chart')
  })

  test('builds args with default timeout when none is provided', () => {
    expect(buildBunTestArgs(['e2e/smoke.e2e.ts'])).toEqual([
      'bun',
      'test',
      '--timeout',
      String(DEFAULT_TEST_TIMEOUT_MS),
      './e2e/smoke.e2e.ts',
    ])
  })

  test('preserves caller timeout flags without duplicating --timeout', () => {
    expect(buildBunTestArgs(['e2e/smoke.e2e.ts'], ['--timeout', '30000'])).toEqual([
      'bun',
      'test',
      '--timeout',
      '30000',
      './e2e/smoke.e2e.ts',
    ])
    expect(buildBunTestArgs(['e2e/smoke.e2e.ts'], ['-t=15000'])).toEqual([
      'bun',
      'test',
      '-t=15000',
      './e2e/smoke.e2e.ts',
    ])
  })

  test('executes command and sets environment variable', async () => {
    const exitCode = await runBunTest({
      cdpPort: 12_345,
      testFiles: [],
      passthroughArgs: ['--help'],
      stdio: ['ignore', 'ignore', 'ignore'],
    })
    expect(exitCode).toBe(0)
  })
})

class SuiteRecorder {
  public executedSuites: string[] = []
  public active = 0
  public maxActive = 0

  public record(suiteName: string): void {
    this.executedSuites.push(suiteName)
  }

  public enter(suiteName: string): void {
    this.executedSuites.push(suiteName)
    this.active += 1
    this.maxActive = Math.max(this.maxActive, this.active)
  }

  public leave(): void {
    this.active -= 1
  }
}

describe('High-level orchestrator execution', () => {
  const mockFiles = [
    'e2e/area-chart-rendering.e2e.ts',
    'e2e/theme-fixture-light.e2e.ts',
    'e2e/theme-fixture-dark.e2e.ts',
  ]

  test('returns 0 when help flag is passed', async () => {
    const exitCode = await runOrchestrator(['--help'])
    expect(exitCode).toBe(0)
  })

  test('returns nonzero when planned suites are empty for requested suite', async () => {
    const recorder = new SuiteRecorder()
    const exitCode = await runOrchestrator(['--suite', 'light'], {
      allFiles: ['e2e/area-chart-rendering.e2e.ts'],
      suiteRunner: (suite: TestSuite): Promise<number> => {
        recorder.record(suite.name)
        return Promise.resolve(0)
      },
    })
    expect(exitCode).not.toBe(0)
    expect(recorder.executedSuites).toEqual([])
  })

  test('returns nonzero when file filter matches no files', async () => {
    const recorder = new SuiteRecorder()
    const exitCode = await runOrchestrator(['nonexistent-filter'], {
      allFiles: mockFiles,
      suiteRunner: (suite: TestSuite): Promise<number> => {
        recorder.record(suite.name)
        return Promise.resolve(0)
      },
    })
    expect(exitCode).not.toBe(0)
    expect(recorder.executedSuites).toEqual([])
  })

  test('retains explicit existing file support when not in discovered files', async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'bck-e2e-explicit-file-'))
    const explicitFile = path.join(tempDir, 'custom.e2e.ts')
    await fs.writeFile(explicitFile, '// explicit test file\n')

    const recorder = new SuiteRecorder()
    try {
      const exitCode = await runOrchestrator([explicitFile], {
        allFiles: mockFiles,
        suiteRunner: (suite: TestSuite): Promise<number> => {
          recorder.record(suite.name)
          expect(suite.files).toEqual([explicitFile])
          return Promise.resolve(0)
        },
      })
      expect(exitCode).toBe(0)
      expect(recorder.executedSuites).toEqual(['standard'])
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true })
    }
  })

  test('forwards ordered arguments after -- to suite runner', async () => {
    const recorder = new SuiteRecorder()
    const exitCode = await runOrchestrator(
      ['e2e/area-chart-rendering.e2e.ts', '--', '--test-name-pattern', 'donut'],
      {
        allFiles: mockFiles,
        suiteRunner: (suite: TestSuite, runOptions): Promise<number> => {
          recorder.record(suite.name)
          expect(runOptions?.passthroughArgs).toEqual(['--test-name-pattern', 'donut'])
          return Promise.resolve(0)
        },
      },
    )
    expect(exitCode).toBe(0)
    expect(recorder.executedSuites).toEqual(['standard'])
  })

  test('executes planned suites in order and returns 0 on success', async () => {
    const recorder = new SuiteRecorder()
    const exitCode = await runOrchestrator([], {
      allFiles: mockFiles,
      suiteRunner: (suite: TestSuite): Promise<number> => {
        recorder.record(suite.name)
        return Promise.resolve(0)
      },
    })

    expect(exitCode).toBe(0)
    expect(recorder.executedSuites).toEqual(['standard', 'light', 'dark'])
  })

  test('returns 1 when any suite fails', async () => {
    const exitCode = await runOrchestrator([], {
      allFiles: mockFiles,
      suiteRunner: (suite: TestSuite): Promise<number> => {
        if (suite.name === 'light') {
          return Promise.resolve(1)
        }
        return Promise.resolve(0)
      },
    })

    expect(exitCode).toBe(1)
  })

  test('bails immediately after suite failure when --bail flag is set', async () => {
    const recorder = new SuiteRecorder()
    const exitCode = await runOrchestrator(['--bail'], {
      allFiles: mockFiles,
      suiteRunner: (suite: TestSuite): Promise<number> => {
        recorder.record(suite.name)
        return Promise.resolve(1)
      },
    })

    expect(exitCode).toBe(1)
    expect(recorder.executedSuites).toEqual(['standard'])
  })

  test('limits concurrent suite execution to requested --concurrency', async () => {
    const recorder = new SuiteRecorder()
    const exitCode = await runOrchestrator(['--concurrency', '2'], {
      allFiles: mockFiles,
      suiteRunner: async (suite: TestSuite): Promise<number> => {
        recorder.enter(suite.name)
        await Bun.sleep(25)
        recorder.leave()
        return 0
      },
    })

    expect(exitCode).toBe(0)
    expect(recorder.executedSuites).toHaveLength(3)
    expect(recorder.maxActive).toBe(2)
  })

  test('reads concurrency from E2E_CONCURRENCY and lets CLI flag override it', async () => {
    const envRecorder = new SuiteRecorder()
    const envExitCode = await runOrchestrator([], {
      allFiles: mockFiles,
      env: { E2E_CONCURRENCY: '3' },
      suiteRunner: async (suite: TestSuite): Promise<number> => {
        envRecorder.enter(suite.name)
        await Bun.sleep(25)
        envRecorder.leave()
        return 0
      },
    })
    expect(envExitCode).toBe(0)
    expect(envRecorder.maxActive).toBe(3)

    const overrideRecorder = new SuiteRecorder()
    const overrideExitCode = await runOrchestrator(['--concurrency', '1'], {
      allFiles: mockFiles,
      env: { E2E_CONCURRENCY: '3' },
      suiteRunner: async (suite: TestSuite): Promise<number> => {
        overrideRecorder.enter(suite.name)
        await Bun.sleep(15)
        overrideRecorder.leave()
        return 0
      },
    })
    expect(overrideExitCode).toBe(0)
    expect(overrideRecorder.maxActive).toBe(1)
  })

  test('rejects invalid E2E_CONCURRENCY value', async () => {
    const attempt = runOrchestrator([], {
      allFiles: mockFiles,
      env: { E2E_CONCURRENCY: '0' },
      suiteRunner: (): Promise<number> => Promise.resolve(0),
    })
    await Promise.resolve(
      expect(attempt).rejects.toThrow('E2E_CONCURRENCY must be a positive integer'),
    )
  })

  test('stops scheduling remaining suites on failure when --bail is used concurrently', async () => {
    const recorder = new SuiteRecorder()
    const exitCode = await runOrchestrator(['--concurrency', '2', '--bail'], {
      allFiles: mockFiles,
      suiteRunner: async (suite: TestSuite): Promise<number> => {
        recorder.record(suite.name)
        await Bun.sleep(suite.name === 'standard' ? 10 : 30)
        return suite.name === 'standard' ? 1 : 0
      },
    })

    expect(exitCode).toBe(1)
    expect(recorder.executedSuites).toEqual(['standard', 'light'])
  })

  test('stops scheduling remaining suites while shutdown coordinator is shutting down', async () => {
    const emitter = new EventEmitter()
    const cleanupGate = Promise.withResolvers<void>()
    const reraiseGate = Promise.withResolvers<NodeJS.Signals>()
    const coordinator = createShutdownCoordinator({
      signalTarget: emitter,
      reraiseSignal: signal => {
        reraiseGate.resolve(signal)
      },
    })

    const recorder = new SuiteRecorder()
    const runPromise = runOrchestrator(['--concurrency', '1'], {
      allFiles: mockFiles,
      launchOptions: { shutdownCoordinator: coordinator },
      suiteRunner: async (suite: TestSuite): Promise<number> => {
        recorder.record(suite.name)
        coordinator.register(async () => {
          await cleanupGate.promise
        })
        emitter.emit('SIGTERM', 'SIGTERM')
        await Promise.resolve()
        return 1
      },
    })

    const exitCode = await runPromise
    expect(exitCode).toBe(1)
    expect(recorder.executedSuites).toEqual(['standard'])

    cleanupGate.resolve()
    expect(await reraiseGate.promise).toBe('SIGTERM')
  })

  test('shards standard suite from --shards and E2E_SHARDS and runs shards concurrently', async () => {
    const manyFiles = [
      'e2e/a.e2e.ts',
      'e2e/b.e2e.ts',
      'e2e/c.e2e.ts',
      'e2e/d.e2e.ts',
      'e2e/theme-fixture-light.e2e.ts',
      'e2e/theme-fixture-dark.e2e.ts',
    ]

    const cliRecorder = new SuiteRecorder()
    const cliExitCode = await runOrchestrator(
      ['--suite', 'standard', '--shards', '2', '--concurrency', '2'],
      {
        allFiles: manyFiles,
        suiteRunner: async (suite: TestSuite): Promise<number> => {
          cliRecorder.enter(suite.label ?? suite.name)
          await Bun.sleep(25)
          cliRecorder.leave()
          return 0
        },
      },
    )
    expect(cliExitCode).toBe(0)
    expect(cliRecorder.executedSuites).toEqual(['standard (1/2)', 'standard (2/2)'])
    expect(cliRecorder.maxActive).toBe(2)

    const envRecorder = new SuiteRecorder()
    const envExitCode = await runOrchestrator(['--suite', 'standard'], {
      allFiles: manyFiles,
      env: { E2E_SHARDS: '2', E2E_CONCURRENCY: '2' },
      suiteRunner: async (suite: TestSuite): Promise<number> => {
        envRecorder.enter(suite.label ?? suite.name)
        await Bun.sleep(25)
        envRecorder.leave()
        return 0
      },
    })
    expect(envExitCode).toBe(0)
    expect(envRecorder.executedSuites).toEqual(['standard (1/2)', 'standard (2/2)'])
    expect(envRecorder.maxActive).toBe(2)
  })

  test('rejects invalid E2E_SHARDS value', async () => {
    const attempt = runOrchestrator([], {
      allFiles: mockFiles,
      env: { E2E_SHARDS: '0' },
      suiteRunner: (): Promise<number> => Promise.resolve(0),
    })
    await Promise.resolve(expect(attempt).rejects.toThrow('E2E_SHARDS must be a positive integer'))
  })
})

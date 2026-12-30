/**
 * Chrome DevTools Protocol client for end-to-end tests.
 * Connects to Obsidian over WebSocket and sends JSON-RPC commands.
 */

export interface CdpTarget {
  readonly description?: string
  readonly devtoolsFrontendUrl?: string
  readonly id: string
  readonly title: string
  readonly type: string
  readonly url: string
  readonly webSocketDebuggerUrl: string
}

export interface ViewportClip {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
  readonly scale?: number
}

export interface ScreenshotOptions {
  readonly format?: 'png' | 'jpeg' | 'webp'
  readonly quality?: number
  readonly clip?: ViewportClip
}

export type MouseEventType = 'mousePressed' | 'mouseReleased' | 'mouseMoved' | 'mouseWheel'
export type MouseButton = 'none' | 'left' | 'middle' | 'right'

export interface MouseEventParams {
  readonly type: MouseEventType
  readonly x: number
  readonly y: number
  readonly button?: MouseButton
  readonly buttons?: number
  readonly clickCount?: number
  readonly deltaX?: number
  readonly deltaY?: number
  readonly modifiers?: number
}

export type KeyEventType = 'keyDown' | 'keyUp' | 'rawKeyDown' | 'char'

export interface KeyEventParams {
  readonly type: KeyEventType
  readonly key?: string
  readonly code?: string
  readonly text?: string
  readonly unmodifiedText?: string
  readonly windowsVirtualKeyCode?: number
  readonly nativeVirtualKeyCode?: number
  readonly macCharCode?: number
}

export interface CdpClient {
  readonly wsUrl: string
  readonly send: <T = unknown>(method: string, params?: Record<string, unknown>) => Promise<T>
  readonly evaluate: <T = unknown>(expression: string) => Promise<T>
  readonly captureScreenshot: (options?: ScreenshotOptions) => Promise<Buffer>
  readonly dispatchMouseEvent: (params: MouseEventParams) => Promise<void>
  readonly dispatchKeyEvent: (params: KeyEventParams) => Promise<void>
  readonly close: () => Promise<void>
}

interface PendingRequest {
  readonly resolve: (value: unknown) => void
  readonly reject: (reason: Error) => void
}

interface JsonRpcMessage {
  readonly id?: number
  readonly method?: string
  readonly params?: Record<string, unknown>
  readonly result?: unknown
  readonly error?: {
    readonly code?: number
    readonly message: string
    readonly data?: unknown
  }
}

interface RuntimeEvaluateResponse {
  readonly result?: {
    readonly type?: string
    readonly value?: unknown
    readonly description?: string
  }
  readonly exceptionDetails?: {
    readonly text?: string
    readonly exception?: {
      readonly description?: string
      readonly value?: unknown
    }
  }
}

interface ScreenshotResponse {
  readonly data: string
}

/** Obsidian cannot recover from this, so a new attempt has no effect. */
export class RendererStoppedError extends Error {
  public override readonly name = 'RendererStoppedError'

  public constructor() {
    super('The Obsidian renderer process stopped')
  }
}

export class CdpClientSession implements CdpClient {
  public readonly wsUrl: string
  private readonly ws: WebSocket
  private nextId: number = 1
  private readonly pendingRequests: Map<number, PendingRequest> = new Map()
  private endReason: Error | null = null

  public constructor(ws: WebSocket, wsUrl: string) {
    this.ws = ws
    this.wsUrl = wsUrl

    this.ws.addEventListener('message', event => {
      this.handleMessage(event.data)
    })

    this.ws.addEventListener('close', () => {
      this.end(new Error('WebSocket connection closed before response'))
    })
  }

  public async send<T = unknown>(method: string, params?: Record<string, unknown>): Promise<T> {
    const id = this.nextId
    this.nextId += 1

    const payload = JSON.stringify({
      id,
      method,
      ...(params !== undefined ? { params } : {}),
    })

    return new Promise<T>((resolve, reject) => {
      if (this.endReason !== null) {
        reject(this.endReason)
        return
      }
      // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- store callback for json-rpc response resolution
      this.pendingRequests.set(id, { resolve: resolve as (value: unknown) => void, reject })
      this.ws.send(payload)
    })
  }

  public async evaluate<T = unknown>(expression: string): Promise<T> {
    const response = await this.send<RuntimeEvaluateResponse>('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    })

    if (response.exceptionDetails !== undefined) {
      const description = response.exceptionDetails.exception?.description
      const message = description ?? response.exceptionDetails.text ?? 'Script evaluation failed'
      throw new Error(message)
    }

    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- bridge cdp runtime value to requested return type
    return response.result?.value as T
  }

  public async captureScreenshot(options?: ScreenshotOptions): Promise<Buffer> {
    const response = await this.send<ScreenshotResponse>('Page.captureScreenshot', {
      format: options?.format ?? 'png',
      ...(options?.quality !== undefined ? { quality: options.quality } : {}),
      ...(options?.clip !== undefined ? { clip: options.clip } : {}),
    })

    return Buffer.from(response.data, 'base64')
  }

  public async dispatchMouseEvent(params: MouseEventParams): Promise<void> {
    await this.send<Record<string, never>>('Input.dispatchMouseEvent', {
      type: params.type,
      x: params.x,
      y: params.y,
      ...(params.button !== undefined ? { button: params.button } : {}),
      ...(params.buttons !== undefined ? { buttons: params.buttons } : {}),
      ...(params.clickCount !== undefined ? { clickCount: params.clickCount } : {}),
      ...(params.deltaX !== undefined ? { deltaX: params.deltaX } : {}),
      ...(params.deltaY !== undefined ? { deltaY: params.deltaY } : {}),
      ...(params.modifiers !== undefined ? { modifiers: params.modifiers } : {}),
    })
  }

  public async dispatchKeyEvent(params: KeyEventParams): Promise<void> {
    await this.send<Record<string, never>>('Input.dispatchKeyEvent', {
      type: params.type,
      ...(params.key !== undefined ? { key: params.key } : {}),
      ...(params.code !== undefined ? { code: params.code } : {}),
      ...(params.text !== undefined ? { text: params.text } : {}),
      ...(params.unmodifiedText !== undefined ? { unmodifiedText: params.unmodifiedText } : {}),
      ...(params.windowsVirtualKeyCode !== undefined
        ? { windowsVirtualKeyCode: params.windowsVirtualKeyCode }
        : {}),
      ...(params.nativeVirtualKeyCode !== undefined
        ? { nativeVirtualKeyCode: params.nativeVirtualKeyCode }
        : {}),
      ...(params.macCharCode !== undefined ? { macCharCode: params.macCharCode } : {}),
    })
  }

  public async close(): Promise<void> {
    if (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING) {
      this.ws.close()
    }
  }

  private handleMessage(data: unknown): void {
    const raw = typeof data === 'string' ? data : ''
    if (raw === '') {
      return
    }

    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- parse json-rpc message payload
    const parsed = JSON.parse(raw) as JsonRpcMessage
    // The main process keeps the connection open, so a call to a stopped renderer
    // has no response and waits for the full test timeout.
    if (parsed.method === 'Inspector.targetCrashed') {
      this.end(new RendererStoppedError())
      return
    }
    if (parsed.id === undefined) {
      return
    }

    const pending = this.pendingRequests.get(parsed.id)
    if (pending === undefined) {
      return
    }

    this.pendingRequests.delete(parsed.id)

    if (parsed.error !== undefined) {
      pending.reject(new Error(parsed.error.message))
      return
    }

    pending.resolve(parsed.result)
  }

  /** Rejects all open calls and all later calls. */
  private end(reason: Error): void {
    this.endReason ??= reason
    const remainingRequests = Array.from(this.pendingRequests.values())
    this.pendingRequests.clear()
    remainingRequests.forEach(req => {
      req.reject(reason)
    })
  }
}

export interface FetchCdpTargetsOptions {
  readonly host?: string
}

type FetchAttemptResult =
  | { readonly ok: true; readonly response: Response }
  | { readonly ok: false; readonly error: unknown }

function formatUrlHost(host: string): string {
  if (host.includes(':') && !host.startsWith('[')) {
    return `[${host}]`
  }
  return host
}

function buildCdpListUrl(host: string, port: number): string {
  return `http://${formatUrlHost(host)}:${port}/json/list`
}

async function tryFetch(url: string, timeoutMs: number): Promise<FetchAttemptResult> {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
    })
    return { ok: true, response }
  } catch (error: unknown) {
    return { ok: false, error }
  }
}

async function parseCdpTargetsResponse(
  response: Response,
  port: number,
): Promise<readonly CdpTarget[]> {
  if (!response.ok) {
    throw new Error(`Failed to fetch CDP targets from port ${port}: ${response.statusText}`)
  }

  const raw: unknown = await response.json()
  if (!Array.isArray(raw)) {
    throw new Error(`Invalid CDP response from port ${port}: expected array`)
  }

  return raw.filter(
    (item): item is CdpTarget =>
      typeof item === 'object' &&
      item !== null &&
      'id' in item &&
      'type' in item &&
      'webSocketDebuggerUrl' in item,
  )
}

/**
 * Fetches Chrome DevTools Protocol targets from the specified HTTP port.
 * Uses `options.host` when provided; otherwise tries `127.0.0.1` and falls back to `::1` on connection failure.
 */
export async function fetchCdpTargets(
  port: number,
  timeoutMs: number = 1_000,
  options?: FetchCdpTargetsOptions,
): Promise<readonly CdpTarget[]> {
  const configuredHost = options?.host?.trim()
  if (configuredHost !== undefined && configuredHost !== '') {
    const attempt = await tryFetch(buildCdpListUrl(configuredHost, port), timeoutMs)
    if (!attempt.ok) {
      throw attempt.error
    }
    return parseCdpTargetsResponse(attempt.response, port)
  }

  const deadline = Temporal.Now.instant().epochMilliseconds + timeoutMs
  const ipv4Attempt = await tryFetch(buildCdpListUrl('127.0.0.1', port), timeoutMs)
  if (ipv4Attempt.ok) {
    return parseCdpTargetsResponse(ipv4Attempt.response, port)
  }

  const remainingMs = deadline - Temporal.Now.instant().epochMilliseconds
  if (remainingMs <= 0) {
    throw ipv4Attempt.error
  }

  const ipv6Attempt = await tryFetch(buildCdpListUrl('::1', port), remainingMs)
  if (ipv6Attempt.ok) {
    return parseCdpTargetsResponse(ipv6Attempt.response, port)
  }

  throw ipv6Attempt.error
}

/**
 * Finds the page target representing the primary Obsidian window.
 */
export function findPageTarget(targets: readonly CdpTarget[]): CdpTarget | undefined {
  return targets.find(target => target.type === 'page')
}

/**
 * Connects to a Chrome DevTools Protocol endpoint.
 * Accepts either a numeric debugging port or a WebSocket URL string.
 */
export async function connectCdp(
  target: string | number,
  options?: FetchCdpTargetsOptions,
): Promise<CdpClient> {
  const wsUrl =
    typeof target === 'number'
      ? await (async () => {
          const targets = await fetchCdpTargets(target, undefined, options)
          const page = findPageTarget(targets)
          if (page === undefined) {
            throw new Error(`No page target found on CDP port ${target}`)
          }
          return page.webSocketDebuggerUrl
        })()
      : target

  return new Promise<CdpClient>((resolve, reject) => {
    const ws = new WebSocket(wsUrl)

    const onOpen = (): void => {
      ws.removeEventListener('open', onOpen)
      ws.removeEventListener('error', onError)
      const session = new CdpClientSession(ws, wsUrl)
      // Chrome then also reports a renderer that stopped before this connection.
      session.send('Inspector.enable').catch(() => undefined)
      resolve(session)
    }

    const onError = (event: unknown): void => {
      ws.removeEventListener('open', onOpen)
      ws.removeEventListener('error', onError)

      reject(new Error(`Failed to connect to CDP WebSocket at ${wsUrl}: ${String(event)}`))
    }

    ws.addEventListener('open', onOpen)
    ws.addEventListener('error', onError)
  })
}

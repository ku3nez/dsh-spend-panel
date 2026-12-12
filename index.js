/**
 * Host half of the spend-panel bundle.
 *
 * The panel shows money, tokens and per-operation detail for Session logs.
 * All pricing and log parsing live in analyzer/spend.mjs inside this package: this
 * plugin only runs that analyzer in its `--json` mode and caches the reply.
 *
 * The route returns aggregates, never raw events, credentials or paths.
 */
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import { homedir } from 'node:os'
import { join } from 'node:path'

/** Exact route the Client half polls. */
const ENDPOINT = '/plugins/spend-panel/data'
/** The single source of truth for prices and log parsing. */
const ANALYZER = process.env.SPEND_ANALYZER ?? fileURLToPath(new URL('./analyzer/spend.mjs', import.meta.url))
/** The page polls once a minute; ?refresh=1 bypasses the cache. */
const CACHE_MS = 60_000
const TIMEOUT_MS = 45_000
/** The JSON report is ~75 KB; the cap leaves room for future detail. */
const MAX_BUFFER = 32 * 1024 * 1024
const ALLOWED_DAYS = new Set([0, 7, 30, 90])

const run = promisify(execFile)

/** DSH data directory: DSH_HOME if set, otherwise ~/.dsh (no machine-specific default). */
function dshHome() {
  return process.env.DSH_HOME || join(homedir(), '.dsh')
}

/** Resolve provider keys through the Host credential seam; unconfigured refs are simply omitted. */
async function resolveProviderEnv(credentials) {
  const env = {}
  for (const ref of PROVIDER_REFS) {
    const hit = await credentials.resolve(ref).catch(() => undefined)
    if (hit?.value) env[ref] = hit.value
  }
  return env
}

export const inject = ['webServer', 'credentials']

/** Provider keys the analyzer needs; resolved per run from ctx.credentials, never stored or returned. */
const PROVIDER_REFS = ['TOKENHARBOR_API_KEY', 'TOKENHARBOR_FREE_API_KEY', 'DEEPSEEK_API_KEY', 'FORSAPI_ACCESS_TOKEN']

export function apply(ctx) {
  const webServer = ctx.webServer
  const credentials = ctx.credentials
  /** key -> { report, at } */
  const cache = new Map()
  /** key -> Promise; one analyzer process per filter combination at a time. */
  const pending = new Map()

  const collect = (key, args) => {
    const hit = cache.get(key)
    if (hit !== undefined && Date.now() - hit.at < CACHE_MS) return Promise.resolve({ report: hit.report, cached: true })
    const running = pending.get(key)
    if (running !== undefined) return running

    const job = resolveProviderEnv(credentials)
      .then((secretEnv) =>
        run(process.execPath, [ANALYZER, '--json', ...args], {
          timeout: TIMEOUT_MS,
          maxBuffer: MAX_BUFFER,
          env: { ...process.env, ...secretEnv, DSH_HOME: dshHome() },
        }),
      )
      .then(({ stdout }) => {
        const report = JSON.parse(stdout)
        if (report === null || typeof report !== 'object' || report.totals === undefined) {
          throw new Error('unexpected analyzer output')
        }
        cache.set(key, { report, at: Date.now() })
        return { report, cached: false }
      })
      .finally(() => {
        pending.delete(key)
      })
    pending.set(key, job)
    return job
  }

  const dispose = webServer.register({
    kind: 'exact',
    path: ENDPOINT,
    handler: (req, res) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, { allow: 'GET, HEAD', 'cache-control': 'no-store' }).end()
        return
      }

      // The same browser cookie and Host/Origin fence as the API bridge:
      // spending history is not readable by an unauthenticated peer.
      let rejection
      const connection = ctx.get('connection')
      if (connection === undefined) rejection = 404
      else {
        try {
          rejection = connection.requestRejection({ headers: req.headers })
        } catch {
          rejection = 403
        }
      }
      if (rejection !== undefined) {
        res.writeHead(rejection, { 'cache-control': 'no-store' }).end()
        return
      }

      const url = new URL(req.url ?? ENDPOINT, 'http://localhost')
      const days = Number(url.searchParams.get('days') ?? 7)
      if (!ALLOWED_DAYS.has(days)) {
        res.writeHead(400, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
        res.end(JSON.stringify({ error: 'bad-period' }))
        return
      }
      const readFilter = (name) => {
        const value = url.searchParams.get(name)
        if (value === null || value === '') return undefined
        // Filter values are project folder names and provider/model ids.
        if (value.length > 400 || /[\u0000-\u001f]/.test(value)) return null
        return value
      }
      const project = readFilter('project')
      const model = readFilter('model')
      if (project === null || model === null) {
        res.writeHead(400, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
        res.end(JSON.stringify({ error: 'bad-filter' }))
        return
      }

      const args = ['--days', String(days)]
      if (project !== undefined) args.push('--project', project)
      if (model !== undefined) args.push('--model', model)
      const key = `${days}|${project ?? ''}|${model ?? ''}`
      const force = url.searchParams.get('refresh') === '1'
      const work = force ? evict(key).then(() => collect(key, args)) : collect(key, args)

      function evict(k) {
        cache.delete(k)
        return Promise.resolve()
      }

      work.then(
        ({ report, cached }) => {
          const body = JSON.stringify({ ...report, meta: { servedAt: Date.now(), cached } })
          res.writeHead(200, {
            'content-type': 'application/json; charset=utf-8',
            'cache-control': 'no-store',
          })
          if (req.method === 'HEAD') res.end()
          else res.end(body)
        },
        () => {
          // Never echo the analyzer's stderr: it can contain local paths.
          res.writeHead(502, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
          res.end(JSON.stringify({ error: 'spend-unavailable' }))
        },
      )
    },
  })

  ctx.effect(() => dispose)
}

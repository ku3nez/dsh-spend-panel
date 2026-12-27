#!/usr/bin/env node
// Расход по сессиям DSH. Читает журналы $DSH_HOME/sessions/ (по умолчанию ~/.dsh)**/session.v4.jsonl.zstd
// (zstd-фреймы, склеенные в один файл) и считает каждый вызов по тарифу его провайдера:
//   DeepSeek   — официальные цены с пиковым/ночным тарифом;
//   TokenHarbor — каталог /v1/models (цена использования Pass/кошелька);
//   Google     — прайс Gemini (списание препейд-кредитов).
// Модели и провайдеры без таблицы цен попадают в «без цены» и в деньги не входят.
import { readFileSync, readdirSync, existsSync, statSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { homedir } from 'node:os'
import { zstdDecompressSync } from 'node:zlib'
import { parseBillingExpr } from './billing-expr.mjs'

const HOME = process.env.DSH_HOME || join(homedir(), '.dsh')
const ROOT = join(HOME, 'sessions')
const CATALOG = join(HOME, 'cache', 'spend-tokenharbor-prices.json')
const CATALOG_TTL = 24 * 3600e3

// Публичные тарифы DeepSeek и Google ($ за 1M токенов) — в prices/deepseek-google.json (дата и источник внутри).
const PRICES = JSON.parse(readFileSync(new URL('./prices/deepseek-google.json', import.meta.url), 'utf8'))
const DEEPSEEK = PRICES.deepseek.models
const DEFAULT_MODEL = PRICES.deepseek.defaultModel
const PEAK_HOURS = PRICES.deepseek.peakHours
const GOOGLE = PRICES.google.models


/** Кэш скомпилированных выражений billing_expr (null — неподдерживаемое выражение). */
const forsapiCompiled = new Map()
function compileForsapiExpr(model, expr) {
  if (forsapiCompiled.has(model)) return forsapiCompiled.get(model)
  let fn = null
  try {
    fn = parseBillingExpr(expr)
  } catch {
    fn = null
  }
  forsapiCompiled.set(model, fn)
  return fn
}

/** Компонентная стоимость вызова 4sapi напрямую через billing_expr с учётом workday/hour/len/cc. */
function forsapiCallBreakdown(model, expr, time, usage) {
  const fn = compileForsapiExpr(model, expr)
  if (fn === null) return null
  const shanghai = new Date(time + 8 * 3600e3)
  const hour = shanghai.getUTCHours()
  const day = shanghai.getUTCDay()
  const workday = day >= 1 && day <= 5
  const p = usage.inputTokens || 0
  const c = usage.outputTokens || 0
  const cr = usage.cacheReadTokens || 0
  const cc = usage.cacheWriteTokens || 0
  const len = p + cr
  const k = forsapi.groupRatio / 2 / forsapi.quotaPerUsd
  try {
    const evalAt = (vars) => fn({ hour, workday, len, ...vars }).value * k
    const input = p > 0 ? evalAt({ p, c: 0, cr: 0, cc: 0 }) : 0
    const output = c > 0 ? evalAt({ p: 0, c, cr: 0, cc: 0 }) : 0
    const cacheRead = cr > 0 ? evalAt({ p: 0, c: 0, cr, cc: 0 }) : 0
    const cacheWrite = cc > 0 ? evalAt({ p: 0, c: 0, cr: 0, cc }) : 0
    const total = evalAt({ p, c, cr, cc })
    if (!Number.isFinite(total) || total < 0) return null
    return { input, output, cacheRead, cacheWrite, total }
  } catch {
    return null
  }
}

function isPeak(time) {
  const date = new Date(time)
  const weekday = date.getUTCDay()
  if (weekday === 0 || weekday === 6) return false
  const hour = date.getUTCHours()
  return PEAK_HOURS.some(([from, to]) => hour >= from && hour < to)
}

/** Ключ провайдера из окружения. Его передаёт плагин через ctx.credentials; файл DSH анализатор не читает. */
function secret(name) {
  return process.env[name] || undefined
}

/** Цены TokenHarbor из каталога /v1/models, кэш на сутки (при сбое сети — fallback на старый кэш). */
async function tokenharborCatalog() {
  let stale = null
  try {
    const info = statSync(CATALOG)
    stale = JSON.parse(readFileSync(CATALOG, 'utf8'))
    if (Date.now() - info.mtimeMs < CATALOG_TTL) return stale
  } catch {}
  const key = secret('TOKENHARBOR_API_KEY') ?? secret('TOKENHARBOR_FREE_API_KEY')
  if (key === undefined) return stale
  try {
    const response = await fetch('https://tokenharbor.ai/v1/models', {
      headers: { authorization: `Bearer ${key}`, accept: 'application/json' },
      signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) return stale
    const payload = await response.json()
    const table = {}
    for (const model of payload.data ?? []) {
      const price = model.pricing
      if (price === undefined || price === null) continue
      table[model.id] = {
        input: price.input_usd_per_1m,
        output: price.output_usd_per_1m,
        cacheRead: price.cache_read_usd_per_1m ?? 0,
        longContext: price.long_context
          ? {
              over: price.long_context.over_prompt_tokens,
              input: price.long_context.input_usd_per_1m,
              output: price.long_context.output_usd_per_1m,
              cacheRead: price.long_context.cache_read_usd_per_1m ?? 0,
            }
          : null,
      }
    }
    mkdirSync(dirname(CATALOG), { recursive: true })
    writeFileSync(CATALOG, JSON.stringify(table))
    return table
  } catch {
    return stale
  }
}

const catalog = await tokenharborCatalog()

/** Тарифы 4sapi из публичного /api/pricing: billing_expr и group_ratio, кэш на сутки (с fallback на старый кэш). */
async function forsapiCatalog() {
  const CACHE = join(HOME, 'cache', 'spend-forsapi-prices.json')
  let stale = null
  try {
    const info = statSync(CACHE)
    stale = JSON.parse(readFileSync(CACHE, 'utf8'))
    if (Date.now() - info.mtimeMs < CATALOG_TTL) return stale
  } catch {}
  try {
    const response = await fetch('https://4sapi.org/api/pricing', { signal: AbortSignal.timeout(10_000) })
    if (!response.ok) return stale
    const payload = await response.json()
    const groupRatio = payload.group_ratio?.deepseek ?? 1
    const table = { groupRatio, quotaPerUsd: 500000, models: {} }
    for (const model of payload.data ?? []) {
      if (typeof model.billing_expr !== 'string') continue
      table.models[model.model_name] = model.billing_expr
    }
    mkdirSync(dirname(CACHE), { recursive: true })
    writeFileSync(CACHE, JSON.stringify(table))
    return table
  } catch {
    return stale
  }
}
const forsapi = await forsapiCatalog()

/** Сверка с биллингом 4sapi: журнал сессий против /api/log/self (quota / 500000). Без токена — null. */
/** Баланс DeepSeek по ключу (публичный /user/balance). История списаний API не отдаёт, поэтому
 *  сверка — по снимкам: текущий баланс сравнивается с предыдущим снимком в кэше. Без ключа — null. */
async function deepseekBalance() {
  const key = secret('DEEPSEEK_API_KEY')
  if (key === undefined) return null
  try {
    const response = await fetch('https://api.deepseek.com/user/balance', {
      headers: { authorization: `Bearer ${key}`, accept: 'application/json' },
      signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) return null
    const payload = await response.json()
    const info = payload.balance_infos?.find((b) => b.currency === 'USD') ?? payload.balance_infos?.[0]
    if (info === undefined) return null
    return { usd: Number(info.total_balance), at: Date.now() }
  } catch {
    return null
  }
}

async function forsapiBilling() {
  const token = secret('FORSAPI_ACCESS_TOKEN')
  if (token === undefined) return null
  try {
    const items = []
    for (let page = 1; page <= 50; page += 1) {
      const response = await fetch(`https://4sapi.org/api/log/self?p=${page}&page_size=100`, {
        headers: { authorization: `Bearer ${token}`, accept: 'application/json' },
        signal: AbortSignal.timeout(20_000),
      })
      if (!response.ok) return null
      const payload = await response.json()
      const batch = payload.data?.items ?? []
      items.push(...batch)
      if (batch.length < 100) break
    }
    const rows = new Map()
    for (const row of items) if (row.type === 2) rows.set(row.id, row)
    const usd = [...rows.values()].reduce((sum, row) => sum + row.quota, 0) / 500000
    return { usd: round(usd, 6), requests: rows.size }
  } catch {
    return null
  }
}

/** Стоимость одного вызова по компонентам (или null, если цены для пары провайдер/модель нет). */
function costBreakdown(provider, model, time, usage) {
  if (provider === 'forsapi') {
    const expr = forsapi?.models?.[model]
    if (expr === undefined) return null
    return forsapiCallBreakdown(model, expr, time, usage)
  }
  let rate = null
  if (provider.startsWith('deepseek')) {
    const entry = DEEPSEEK[model]
    if (entry !== undefined) rate = isPeak(time) ? entry.peak : entry.offPeak
  } else if (provider.startsWith('tokenharbor')) {
    if (model?.endsWith(':free')) rate = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }
    else rate = catalog?.[model] ?? null
  } else if (provider === 'google') {
    rate = GOOGLE[model] ?? null
  }
  if (rate === null) return null
  const prompt = (usage.inputTokens || 0) + (usage.cacheReadTokens || 0)
  const price = rate.longContext && prompt > rate.longContext.over ? rate.longContext : rate
  const input = ((usage.inputTokens || 0) * price.input) / 1e6
  const output = ((usage.outputTokens || 0) * price.output) / 1e6
  const cacheRead = ((usage.cacheReadTokens || 0) * price.cacheRead) / 1e6
  const cacheWrite = ((usage.cacheWriteTokens || 0) * (price.cacheWrite ?? 0)) / 1e6
  return { input, output, cacheRead, cacheWrite, total: input + output + cacheRead + cacheWrite }
}

const cli = (() => {
  let days = 0
  let by = ''
  let topN = 10
  let jsonOut = false
  let detail = false
  let reconcileFlag = false
  let projectFilter
  let modelFilter
  const argv = process.argv.slice(2)
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (a === '--days' && i + 1 < argv.length) { days = Number(argv[++i]) || 0; continue }
    if (a === '--by' && i + 1 < argv.length) { by = argv[++i]; continue }
    if (a === '--top' && i + 1 < argv.length) { topN = Number(argv[++i]) || 10; continue }
    if (a === '--project' && i + 1 < argv.length) { projectFilter = argv[++i]; continue }
    if (a === '--model' && i + 1 < argv.length) { modelFilter = argv[++i]; continue }
    if (a === '--json') { jsonOut = true; continue }
    if (a === '--detail') { detail = true; continue }
    if (a === '--reconcile') { reconcileFlag = true; continue }
  }
  return { days, by, topN, jsonOut, detail, reconcileFlag, projectFilter, modelFilter }
})()
const { days, by, topN, jsonOut, detail, reconcileFlag, projectFilter, modelFilter } = cli
const cutoff = days > 0 ? Date.now() - days * 864e5 : 0
// In --json mode the text report is suppressed; only the JSON document goes out.
const log = jsonOut ? () => {} : console.log

function readEvents(file) {
  const buf = readFileSync(file)
  // Native Node zstd handles concatenated frames directly without risking
  // false splits on magic bytes inside compressed payloads.
  try {
    const text = zstdDecompressSync(buf).toString('utf8')
    const out = []
    for (const line of text.split('\n')) {
      if (!line) continue
      try { out.push(JSON.parse(line)) } catch {}
    }
    return out
  } catch {
    // Fallback for sessions with an incomplete trailing frame.
    const M = [0x28, 0xb5, 0x2f, 0xfd]
    const idx = []
    for (let i = 0; i < buf.length - 3; i++) {
      if (buf[i] === M[0] && buf[i + 1] === M[1] && buf[i + 2] === M[2] && buf[i + 3] === M[3]) idx.push(i)
    }
    const out = []
    for (let k = 0; k < idx.length; k++) {
      try {
        const text = zstdDecompressSync(buf.subarray(idx[k], k + 1 < idx.length ? idx[k + 1] : buf.length)).toString('utf8')
        for (const line of text.split('\n')) {
          if (!line) continue
          try { out.push(JSON.parse(line)) } catch {}
        }
      } catch {}
    }
    return out
  }
}

const byProvider = new Map()
const rows = []
const allTurns = []
const sessionMeta = []
const byModel = new Map()
for (const ws of existsSync(ROOT) ? readdirSync(ROOT) : []) {
  const wsDir = join(ROOT, ws)
  if (!statSync(wsDir).isDirectory()) continue
  for (const ses of readdirSync(wsDir)) {
    const file = join(wsDir, ses, 'session.v4.jsonl.zstd')
    if (!existsSync(file)) continue
    if (cutoff > 0 && statSync(file).mtimeMs < cutoff - 864e5) continue
    const wsName = ws.replace(/^--|--$/g, '').replaceAll('--', '/').replace(/~([0-9A-Fa-f]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    if (projectFilter !== undefined && wsName !== projectFilter) continue
    const events = readEvents(file)
    const allMsgs = events.filter((e) => e.type === 'assistant/message' && e.data?.usage && (cutoff === 0 || e.time >= cutoff))
    const keyOf = (m) => {
      const source = m.data.message?.source ?? {}
      return `${source.provider ?? '?'}/${source.model ?? '?'}`
    }
    const msgs = modelFilter === undefined ? allMsgs : allMsgs.filter((m) => keyOf(m) === modelFilter)
    if (!msgs.length) continue
    const last = new Date(msgs[msgs.length - 1].time)
    // Filter turns strictly to turns that contain at least one message inside the active period/model filter.
    const matchingTurns = cutoff === 0 && modelFilter === undefined ? null : new Set(msgs.map((m) => m.data.turn))
    // --- разбивка по ходам: инструменты, стоимость, запрос пользователя ---
    const textOf = (data) => (data?.content ?? []).map((c) => c?.text ?? '').join('')
    const resultChars = new Map()
    for (const e of events) {
      if (e.type !== 'tool/result') continue
      const id = e.data?.message?.toolCallId
      if (id) resultChars.set(id, textOf(e.data.message).length)
    }
    const userByTurn = new Map()
    let lastUser = ''
    const sessionEvent = events.find((e) => e.type === 'session')
    const depth = sessionEvent?.delegationDepth ?? 0
    const parentSession = sessionEvent?.parentSession ?? ''
    const systemChars = events.reduce((m, e) => (e.type === 'system/message' ? Math.max(m, textOf(e.data?.message ?? e.data).length) : m), 0)
    const headerEvent = events.find((e) => e.type === 'request/header')
    const headerTools = headerEvent?.data?.header?.tools ?? []
    const toolsChars = JSON.stringify(headerTools).length
    const compactionCount = events.filter((e) => e.type === 'compaction/start' && (cutoff === 0 || e.time >= cutoff)).length
    const imageCalls = events.filter((e) => e.type === 'tool/call' && (cutoff === 0 || e.time >= cutoff) && /image/.test(e.data?.name ?? '')).length
    const genCalls = events.filter((e) => e.type === 'tool/call' && (cutoff === 0 || e.time >= cutoff) && /^(generate_image|generate_images|edit_image)$/.test(e.data?.name ?? '')).length
    const turnAgg = new Map()
    const ensureTurn = (turn) => {
      let agg = turnAgg.get(turn)
      if (!agg) {
        agg = { turn, time: 0, requests: 0, cost: 0, tokens: 0, usage: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }, parts: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }, tools: new Map(), models: new Map() }
        turnAgg.set(turn, agg)
      }
      return agg
    }
    for (const e of events) {
      if (e.type === 'user/message') {
        const text = textOf(e.data).replace(/\s+/g, ' ').trim()
        if (text && !/^(<system-reminder|Time sampled|This is an automatically generated checkpoint|\[dsh-code-graph\])/i.test(text)) lastUser = text
      } else if (e.type === 'turn/start') userByTurn.set(e.data.turn, lastUser)
      else if (e.type === 'tool/call') {
        if (matchingTurns !== null && !matchingTurns.has(e.data?.turn)) continue
        const agg = ensureTurn(e.data?.turn)
        const call = agg.tools.get(e.data.name) ?? { calls: 0, chars: 0 }
        call.calls += 1
        call.chars += resultChars.get(e.data.callId) ?? 0
        agg.tools.set(e.data.name, call)
      }
    }
    for (const m of msgs) {
      const agg = ensureTurn(m.data.turn)
      const usage = m.data.usage
      const source = m.data.message?.source ?? {}
      const bd = costBreakdown(source.provider ?? '?', source.model, m.time, usage)
      agg.requests += 1
      agg.time = Math.max(agg.time, m.time)
      agg.tokens += (usage.inputTokens || 0) + (usage.outputTokens || 0) + (usage.cacheReadTokens || 0) + (usage.cacheWriteTokens || 0)
      agg.usage.input += usage.inputTokens || 0
      agg.usage.output += usage.outputTokens || 0
      agg.usage.cacheRead += usage.cacheReadTokens || 0
      agg.usage.cacheWrite += usage.cacheWriteTokens || 0
      const modelKey = `${source.provider ?? '?'}/${source.model ?? '?'}`
      const turnModel = agg.models.get(modelKey) ?? { requests: 0, cost: 0, tokens: 0 }
      turnModel.requests += 1
      turnModel.tokens += (usage.inputTokens || 0) + (usage.outputTokens || 0) + (usage.cacheReadTokens || 0) + (usage.cacheWriteTokens || 0)
      agg.models.set(modelKey, turnModel)
      if (bd !== null) {
        agg.parts.input += bd.input
        agg.parts.output += bd.output
        agg.parts.cacheRead += bd.cacheRead
        agg.parts.cacheWrite += bd.cacheWrite
        agg.cost += bd.total
        turnModel.cost += bd.total
      }
    }
    const t = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }
    let cost = 0
    let unpriced = 0
    for (const m of msgs) {
      const source = m.data.message?.source ?? {}
      const provider = source.provider ?? '?'
      const usage = m.data.usage
      const billed =
        (usage.inputTokens || 0) + (usage.outputTokens || 0) +
        (usage.cacheReadTokens || 0) + (usage.cacheWriteTokens || 0)
      t.input += usage.inputTokens || 0
      t.output += usage.outputTokens || 0
      t.cacheRead += usage.cacheReadTokens || 0
      t.cacheWrite += usage.cacheWriteTokens || 0
      const bd = costBreakdown(provider, source.model, m.time, usage)
      const value = bd === null ? null : bd.total
      const agg = byProvider.get(provider) ?? { requests: 0, tokens: 0, cost: 0, unpriced: 0 }
      agg.requests += 1
      agg.tokens += billed
      const modelKey = `${provider}/${source.model ?? '?'}`
      const mAgg = byModel.get(modelKey) ?? { requests: 0, tokens: 0, cost: 0, unpriced: 0, input: 0, output: 0, cacheRead: 0, sessions: new Set(), sessionCosts: new Map(), projects: new Map(), prompts: [], days: new Map() }
      mAgg.requests += 1
      mAgg.tokens += billed
      mAgg.input += usage.inputTokens || 0
      mAgg.output += usage.outputTokens || 0
      mAgg.cacheRead += usage.cacheReadTokens || 0
      mAgg.sessions.add(ses)
      mAgg.prompts.push((usage.inputTokens || 0) + (usage.cacheReadTokens || 0))
      const day = new Date(m.time).toISOString().slice(0, 10)
      const dayAgg = mAgg.days.get(day) ?? { requests: 0, cost: 0, tokens: 0 }
      dayAgg.requests += 1
      dayAgg.tokens += billed
      const projAgg = mAgg.projects.get(wsName) ?? { requests: 0, cost: 0, tokens: 0 }
      projAgg.requests += 1
      projAgg.tokens += billed
      if (value === null) {
        unpriced += billed
        agg.unpriced += billed
        mAgg.unpriced += billed
      } else {
        cost += value
        agg.cost += value
        mAgg.cost += value
        dayAgg.cost += value
        projAgg.cost += value
      }
      const sessAgg = mAgg.sessionCosts.get(ses) ?? { requests: 0, cost: 0, tokens: 0 }
      sessAgg.requests += 1
      sessAgg.tokens += billed
      if (value !== null) sessAgg.cost += value
      mAgg.sessionCosts.set(ses, sessAgg)
      mAgg.days.set(day, dayAgg)
      mAgg.projects.set(wsName, projAgg)
      byProvider.set(provider, agg)
      byModel.set(modelKey, mAgg)
    }
    const prompts = msgs.map((m) => (m.data.usage.inputTokens || 0) + (m.data.usage.cacheReadTokens || 0))
    sessionMeta.push({
      workspace: wsName,
      session: ses.slice(0, 18),
      id: ses,
      when: last.toISOString(),
      depth,
      parentSession,
      requests: msgs.length,
      tokens: t.input + t.output + t.cacheRead + t.cacheWrite,
      types: { ...t },
      cost,
      systemChars,
      toolsChars,
      toolCount: headerTools.length,
      compactionCount,
      imageCalls,
      genCalls,
      prompts,
    })
    for (const agg of turnAgg.values()) {
      if (matchingTurns !== null && !matchingTurns.has(agg.turn)) continue
      allTurns.push({
        workspace: wsName,
        session: ses.slice(0, 18),
        sessionId: ses,
        ...agg,
        user: (userByTurn.get(agg.turn) ?? '').replace(/\s+/g, ' ').trim(),
        when: new Date(agg.time).toISOString().slice(0, 16).replace('T', ' '),
        time: agg.time,
      })
    }
    const billed = t.input + t.output + t.cacheRead + t.cacheWrite
    rows.push({
      workspace: wsName,
      session: ses.slice(0, 18),
      id: ses,
      when: last.toISOString().slice(0, 16).replace('T', ' '),
      requests: msgs.length,
      tokens: billed,
      cache: billed ? Math.round((t.cacheRead / billed) * 100) : 0,
      usd: cost,
      unpriced,
    })
  }
}

const pad = (v, n) => String(v).padStart(n)
const money = (v) => `$${v.toFixed(4)}`
rows.sort((a, b) => (a.when < b.when ? 1 : -1))
log(['когда            ', 'запросы', 'токены   ', 'кэш', '      $', ' сессия'].join(' '))
for (const r of rows) {
  log([
    r.when,
    pad(r.requests, 7),
    pad(r.tokens.toLocaleString('ru-RU'), 9),
    pad(r.cache + '%', 4),
    pad(money(r.usd) + (r.unpriced > 0 ? '*' : ''), 9),
    ' ' + r.session,
  ].join(' '))
}

const providers = [...byProvider].sort((a, b) => b[1].tokens - a[1].tokens)
const LABEL = (id) => {
  if (id.startsWith('deepseek')) return 'пик/ночь DeepSeek'
  if (id.startsWith('tokenharbor')) return 'каталог TokenHarbor'
  if (id === 'google') return 'прайс Gemini'
  if (id === 'forsapi') return 'биллинг 4sapi'
  return 'нет таблицы цен'
}
log('\nПо провайдерам:')
for (const [id, agg] of providers) {
  const priced = agg.tokens - agg.unpriced
  const value = agg.unpriced === agg.tokens ? '—' : money(agg.cost)
  const extra = agg.unpriced > 0 && agg.tokens > agg.unpriced ? ` (${agg.unpriced.toLocaleString('ru-RU')} без цены)` : ''
  log(
    `  ${pad(id, 20)} ${pad(agg.requests, 6)} ${pad((agg.tokens / 1e6).toFixed(1) + 'M', 8)}  ${pad(value, 9)}  (${LABEL(id)})${extra}`,
  )
}

// The operation of a turn is named by its dominant tool: the one called most
// often in the turn. Image work, edits and web calls own the turn when they
// appear at all — they are the purpose of the turn, while a shell call is
// usually its verification. Turns without tool calls are answers.
const TOOL_CATEGORIES = [
  [/^(generate_image|generate_images|edit_image)$/, 'генерация картинок'],
  [/image|canvas/, 'картинки'],
  [/^(edit|write|apply_patch|str_replace_editor)$/, 'правки кода'],
  [/^(read|glob|grep|codegraph|lsp|session_)/, 'чтение и поиск'],
  [/^(web_search|web_fetch)$/, 'интернет'],
  [/^(bash|pwsh|terminal)$/, 'терминал и проверки'],
]
const toolCategory = (name) => TOOL_CATEGORIES.find(([re]) => re.test(name))?.[1]
const categoryOf = (t) => {
  const names = [...t.tools.keys()]
  const firstOf = (re) => names.find((name) => re.test(name))
  const image = firstOf(/^(generate_image|generate_images|edit_image)$/)
  if (image !== undefined) return 'генерация картинок'
  if (firstOf(/image|canvas/) !== undefined) return 'картинки'
  if (firstOf(/^(edit|write|apply_patch|str_replace_editor)$/) !== undefined) return 'правки кода'
  if (firstOf(/^(web_search|web_fetch)$/) !== undefined) return 'интернет'
  let winner
  let winnerCalls = -1
  let winnerChars = -1
  for (const [name, call] of t.tools) {
    if (call.calls > winnerCalls || (call.calls === winnerCalls && call.chars > winnerChars)) {
      winner = name
      winnerCalls = call.calls
      winnerChars = call.chars
    }
  }
  if (winner === undefined) return 'ответ без инструментов'
  return toolCategory(winner) ?? 'прочие инструменты'
}
const modelRows = [...byModel].sort((a, b) => b[1].cost - a[1].cost || b[1].tokens - a[1].tokens)
const pricedTotal = modelRows.reduce((s, [, a]) => s + a.cost, 0) || 1
if (detail) {
  for (const [key, a] of modelRows) {
    const cache = a.tokens ? Math.round((a.cacheRead / a.tokens) * 100) : 0
    const prompts = [...a.prompts].sort((x, y) => x - y)
    const p90 = prompts.length ? prompts[Math.min(prompts.length - 1, Math.floor(prompts.length * 0.9))] : 0
    const avgCtx = prompts.length ? Math.round(prompts.reduce((x, y) => x + y, 0) / prompts.length) : 0
    const days = [...a.days].sort((x, y) => (x[0] < y[0] ? -1 : 1))
    const projects = [...a.projects].sort((x, y) => y[1].cost - x[1].cost)
    const per100 = a.cost ? ` · ${((a.cost / Math.max(a.requests, 1)) * 100).toFixed(2)} USD/100 запр.` : ''
    log(`\n${key}`)
    log(`  запросов ${a.requests} · сессий ${a.sessions.size} · проектов ${a.projects.size} · дни ${days[0]?.[0].slice(5) ?? '—'}…${days.at(-1)?.[0].slice(5) ?? '—'}`)
    log(`  токены: вход ${a.input.toLocaleString('ru-RU')} · выход ${a.output.toLocaleString('ru-RU')} · кэш ${a.cacheRead.toLocaleString('ru-RU')} (${cache}%)`)
    log(`  деньги: ${money(a.cost)} (${Math.round((a.cost / pricedTotal) * 100)}%)${per100} · контекст средний ${avgCtx.toLocaleString('ru-RU')}, p90 ${p90.toLocaleString('ru-RU')}`)
    const topSessions = [...a.sessionCosts].sort((x, y) => y[1].cost - x[1].cost).slice(0, 3)
    log(`  проекты: ${projects.slice(0, 4).map(([n, v]) => `${n} ${v.requests} запр. ${money(v.cost)}`).join(' · ') || '—'}`)
    log(`  сессии: ${topSessions.map(([id, v]) => `${id.slice(0, 12)}… ${money(v.cost)}`).join(' · ') || '—'}`)
    log(`  дни: ${days.slice(-5).map(([d, v]) => `${d.slice(5)} ${money(v.cost)}`).join(' · ')}`)
  }
  log('\nОперации по моделям:')
  for (const [key, a] of modelRows) {
    const cats = new Map()
    for (const t of allTurns) {
      const tm = t.models.get(key)
      if (!tm) continue
      const cat = categoryOf(t)
      const c = cats.get(cat) ?? { turns: 0, requests: 0, cost: 0 }
      c.turns += 1
      c.requests += tm.requests
      c.cost += tm.cost
      cats.set(cat, c)
    }
    const top = [...cats].sort((x, y) => y[1].cost - x[1].cost).slice(0, 5)
    log(`  ${key}`)
    log(`    ${top.map(([n, v]) => `${n} ${money(v.cost)} (${Math.round((v.cost / (a.cost || 1)) * 100)}%, ${v.requests} запр.)`).join(' · ')}`)
  }

  const byProject = new Map()
  for (const t of allTurns) {
    const a = byProject.get(t.workspace) ?? { turns: 0, cost: 0, cats: new Map() }
    a.turns += 1
    a.cost += t.cost
    const cat = categoryOf(t)
    const c = a.cats.get(cat) ?? { turns: 0, cost: 0 }
    c.turns += 1
    c.cost += t.cost
    a.cats.set(cat, c)
    byProject.set(t.workspace, a)
  }
  log('\nОперации по проектам:')
  for (const [name, a] of [...byProject].sort((x, y) => y[1].cost - x[1].cost)) {
    if (a.cost < 0.01) continue
    const top = [...a.cats].sort((x, y) => y[1].cost - x[1].cost).slice(0, 5)
    log(`  ${name}: ${top.map(([n, v]) => `${n} ${money(v.cost)} (${Math.round((v.cost / (a.cost || 1)) * 100)}%)`).join(' · ')}`)
  }

  log('\nМодели по проектам:')
  for (const [name, a] of [...byProject].sort((x, y) => y[1].cost - x[1].cost)) {
    if (a.cost < 0.01) continue
    const models = new Map()
    for (const t of allTurns) {
      if (t.workspace !== name) continue
      for (const [mk, tm] of t.models) {
        const m = models.get(mk) ?? { cost: 0, requests: 0 }
        m.cost += tm.cost
        m.requests += tm.requests
        models.set(mk, m)
      }
    }
    const top = [...models].sort((x, y) => y[1].cost - x[1].cost).slice(0, 4)
    log(`  ${name}: ${top.map(([mk, m]) => `${mk.split('/')[1] ?? mk} ${money(m.cost)} (${m.requests} запр.)`).join(' · ')}`)
  }
} else if (by === 'models' || by === 'all') {
  log('\nПо моделям:')
  for (const [key, a] of modelRows) {
    const cache = a.tokens ? Math.round((a.cacheRead / a.tokens) * 100) : 0
    const priced = a.unpriced !== a.tokens
    log(
      `  ${pad(key.slice(0, 34), 34)} ${pad(a.requests, 6)} запр. ${pad((a.tokens / 1e6).toFixed(1) + 'M', 7)} кэш ${pad(cache + '%', 4)} ${pad(priced ? money(a.cost) : '—', 9)} ${pad(priced ? Math.round((a.cost / pricedTotal) * 100) + '%' : '—', 4)}`,
    )
  }
}

if (by) {
  const sum = allTurns.reduce((s, t) => s + t.cost, 0)
  const typeTotals = { input: 0, cacheRead: 0, output: 0, cacheWrite: 0 }
  for (const t of allTurns) {
    typeTotals.input += t.usage.input
    typeTotals.cacheRead += t.usage.cacheRead
    typeTotals.output += t.usage.output
    typeTotals.cacheWrite += t.usage.cacheWrite
  }
  const typeSum = typeTotals.input + typeTotals.cacheRead + typeTotals.output + typeTotals.cacheWrite
  const pct = (v) => (typeSum ? Math.round((v / typeSum) * 100) : 0)
  log('\nПо типам токенов:')
  log(`  новые входные  ${pad(typeTotals.input.toLocaleString('ru-RU'), 12)}  ${pad(pct(typeTotals.input) + '%', 4)}  — контекст, оплаченный полностью`)
  log(`  кэш-чтение    ${pad(typeTotals.cacheRead.toLocaleString('ru-RU'), 12)}  ${pad(pct(typeTotals.cacheRead) + '%', 4)}  — повторное чтение контекста, в 25–50 раз дешевле`)
  log(`  выход         ${pad(typeTotals.output.toLocaleString('ru-RU'), 12)}  ${pad(pct(typeTotals.output) + '%', 4)}  — сгенерированный текст и код`)
  log(`  кэш-запись    ${pad(typeTotals.cacheWrite.toLocaleString('ru-RU'), 12)}  ${pad(pct(typeTotals.cacheWrite) + '%', 4)}`)

  const parts = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }
  for (const t of allTurns) {
    parts.input += t.parts.input
    parts.output += t.parts.output
    parts.cacheRead += t.parts.cacheRead
    parts.cacheWrite += t.parts.cacheWrite
  }
  const partsSum = parts.input + parts.output + parts.cacheRead + parts.cacheWrite
  log('\nДеньги по типу токенов:')
  for (const [key, label] of [
    ['output', 'выход (текст и код)'],
    ['cacheRead', 'кэш-чтение контекста'],
    ['input', 'новый вход'],
    ['cacheWrite', 'кэш-запись'],
  ]) {
    log(`  ${pad(label, 24)} ${pad(money(parts[key]), 9)} ${pad((partsSum ? Math.round((parts[key] / partsSum) * 100) : 0) + '%', 4)}`)
  }

  if (by === 'categories' || by === 'all') {
    const cats = new Map()
    for (const t of allTurns) {
      const name = categoryOf(t)
      const a = cats.get(name) ?? { turns: 0, requests: 0, cost: 0, tokens: 0 }
      a.turns += 1
      a.requests += t.requests
      a.cost += t.cost
      a.tokens += t.tokens
      cats.set(name, a)
    }
    log('\nПо доминирующей операции в ходе:')
    for (const [name, a] of [...cats].sort((x, y) => y[1].cost - x[1].cost)) {
      log(`  ${pad(name, 24)} ${pad(a.turns, 5)} ходов ${pad(a.requests, 6)} запр. ${pad(money(a.cost), 9)} ${pad((sum ? Math.round((a.cost / sum) * 100) : 0) + '%', 4)} ${pad((a.tokens / 1e6).toFixed(1) + 'M', 6)} ток.`)
    }
  }

  if (by === 'tools' || by === 'all') {
    const tools = new Map()
    for (const t of allTurns) {
      for (const [name, c] of t.tools) {
        const a = tools.get(name) ?? { calls: 0, chars: 0, turnCost: 0 }
        a.calls += c.calls
        a.chars += c.chars
        a.turnCost += t.cost
        tools.set(name, a)
      }
    }
    log('\nИнструменты (вывод — то, что попало в контекст):')
    for (const [name, a] of [...tools].sort((x, y) => y[1].chars - x[1].chars).slice(0, 15)) {
      log(`  ${pad(name, 20)} ${pad(a.calls, 5)} вызовов ${pad((a.chars / 1e6).toFixed(2) + 'M', 8)} симв. ${pad(money(a.turnCost), 9)} в ходах`)
    }
  }

  if (by === 'turns' || by === 'all') {
    log('\nТоп ходов по стоимости:')
    for (const t of [...allTurns].sort((x, y) => y.cost - x.cost).slice(0, topN)) {
      const top = [...t.tools]
        .sort((x, y) => y[1].chars - x[1].chars)
        .slice(0, 3)
        .map(([n, c]) => `${n} ${(c.chars / 1024).toFixed(0)}K`)
        .join(', ')
      log(`  ${t.when} ${pad(money(t.cost), 9)} ${pad((t.tokens / 1e6).toFixed(1) + 'M', 6)} ${t.workspace.slice(0, 16)}|${t.session} ${top}`)
      log(`     ${t.user.slice(0, 90)}`)
    }
  }

  log('\nСтоимость хода — сумма LLM-вызовов хода. Инструменты отдельно не биллятся: их вклад — текст, вернувшийся в контекст, поэтому «$ в ходах» у разных инструментов перекрывается. Генерация картинок оплачивается провайдеру отдельно и в токены не входит.')
}

if (detail) {
  const main = sessionMeta.filter((s) => s.depth === 0)
  const sub = sessionMeta.filter((s) => s.depth > 0)
  const sum = (arr, key) => arr.reduce((a, s) => a + (s[key] ?? 0), 0)
  const totalCost = sum(sessionMeta, 'cost') || 1
  const med = (arr) => {
    const a = [...arr].sort((x, y) => x - y)
    return a.length ? a[Math.floor(a.length / 2)] : 0
  }
  const mainCost = sum(main, 'cost')
  const subCost = sum(sub, 'cost')
  const sysTok = Math.round(med(main.map((s) => s.systemChars)) / 4)
  const toolsTok = Math.round(med(main.map((s) => s.toolsChars)) / 4)
  const toolCount = med(main.map((s) => s.toolCount))
  const prompts = main.flatMap((s) => s.prompts).sort((a, b) => a - b)
  const q = (f) => (prompts.length ? prompts[Math.min(prompts.length - 1, Math.floor(prompts.length * f))] : 0)
  const avgPrompt = prompts.length ? Math.round(prompts.reduce((a, b) => a + b, 0) / prompts.length) : 0
  const compactions = sum(sessionMeta, 'compactionCount')
  const readImages = sessionMeta.reduce((a, s) => a + s.imageCalls, 0) - sessionMeta.reduce((a, s) => a + s.genCalls, 0)
  const genImages = sum(sessionMeta, 'genCalls')

  log('\nДетализация:')
  log(`  сессий: ${sessionMeta.length} (основных ${main.length}, субагентских ${sub.length})`)
  log(`  основные:        ${pad(money(mainCost), 9)} ${pad(Math.round((mainCost / totalCost) * 100) + '%', 4)} ${pad((sum(main, 'tokens') / 1e6).toFixed(1) + 'M', 7)} ток.`)
  log(`  субагентские:    ${pad(money(subCost), 9)} ${pad(Math.round((subCost / totalCost) * 100) + '%', 4)} ${pad((sum(sub, 'tokens') / 1e6).toFixed(1) + 'M', 7)} ток.  — отдельные сессии, в ходы родителя не входят`)
  log(`  накладные на запрос: системный промпт ~${sysTok.toLocaleString('ru-RU')} ток., схемы ${toolCount} инструментов ~${toolsTok.toLocaleString('ru-RU')} ток. (оценка по символам)`)
  log(`  контекст на запрос: средний ${avgPrompt.toLocaleString('ru-RU')} ток., медиана ${q(0.5).toLocaleString('ru-RU')}, p90 ${q(0.9).toLocaleString('ru-RU')}, максимум ${(prompts.at(-1) ?? 0).toLocaleString('ru-RU')}`)
  log(`  сжатий контекста: ${compactions}; картинок: просмотр ${readImages}, генерация ${genImages} (генерация в токены не входит)`)

  const projects = new Map()
  for (const s of sessionMeta) {
    const a = projects.get(s.workspace) ?? { sessions: 0, requests: 0, tokens: 0, cost: 0 }
    a.sessions += 1
    a.requests += s.requests
    a.tokens += s.tokens
    a.cost += s.cost
    projects.set(s.workspace, a)
  }
  log('\nПо проектам:')
  for (const [name, a] of [...projects].sort((x, y) => y[1].cost - x[1].cost)) {
    if (a.cost < 0.01) continue
    log(`  ${pad(name.slice(0, 28), 28)} ${pad(a.sessions, 3)} сес. ${pad(a.requests, 6)} запр. ${pad(money(a.cost), 9)} ${pad((a.tokens / 1e6).toFixed(1) + 'M', 7)} ток.`)
  }

  log('\nСамые дорогие сессии:')
  for (const s of [...sessionMeta].sort((x, y) => y.cost - x.cost).slice(0, topN)) {
    log(`  ${s.workspace.slice(0, 20)}|${s.session} ${s.depth ? 'sub ' : 'main'} ${pad(s.requests, 5)} запр. ${pad(money(s.cost), 9)} ср.контекст ${Math.round(s.prompts.reduce((a, b) => a + b, 0) / Math.max(s.prompts.length, 1)).toLocaleString('ru-RU')}`)
  }
}

const total = rows.reduce((s, r) => s + r.usd, 0)
const tokens = rows.reduce((s, r) => s + r.tokens, 0)
const requests = rows.reduce((s, r) => s + r.requests, 0)
const unpriced = rows.reduce((s, r) => s + r.unpriced, 0)
log(
  `\nВсего по тарифам: ${money(total)} · ${tokens.toLocaleString('ru-RU')} токенов · ${requests} запросов` +
    ` · ~$${(total / Math.max(requests, 1) * 100).toFixed(2)} на 100 запросов` +
    (unpriced > 0 ? ` · без цены: ${unpriced.toLocaleString('ru-RU')} токенов (*)` : ''),
)

// ---------------------------------------------------------------------------
// Machine-readable report for the Web panel. The same aggregates the text
// report above prints, plus per-model/per-project detail and the top turns.
const round = (v, digits = 4) => {
  const factor = 10 ** digits
  return Math.round(v * factor) / factor
}
const sharePct = (v, base) => (base > 0 ? round((v / base) * 100, 1) : null)
const medianOf = (input) => {
  const a = [...input].sort((x, y) => x - y)
  return a.length ? a[Math.floor(a.length / 2)] : 0
}
const quantileOf = (sorted, f) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * f))] : 0)
const dayOf = (time) => new Date(time).toISOString().slice(0, 10)
// Turns without an assistant message carry no cost; keep them out of detail.
const turns = allTurns.filter((t) => t.time > 0)
const mainSessions = sessionMeta.filter((s) => s.depth === 0)
const subSessions = sessionMeta.filter((s) => s.depth > 0)
const contextPrompts = mainSessions.flatMap((s) => s.prompts).sort((a, b) => a - b)
const cacheReadTokens = turns.reduce((s, t) => s + t.usage.cacheRead, 0)
const turnTokens = turns.reduce((s, t) => s + t.tokens, 0)
const totalUsd = modelRows.reduce((s, [, a]) => s + a.cost, 0)

const typeTotals = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }
const typeUsd = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }
for (const t of turns) {
  typeTotals.input += t.usage.input
  typeTotals.output += t.usage.output
  typeTotals.cacheRead += t.usage.cacheRead
  typeTotals.cacheWrite += t.usage.cacheWrite
  typeUsd.input += t.parts.input
  typeUsd.output += t.parts.output
  typeUsd.cacheRead += t.parts.cacheRead
  typeUsd.cacheWrite += t.parts.cacheWrite
}
const typeUsdSum = typeUsd.input + typeUsd.output + typeUsd.cacheRead + typeUsd.cacheWrite

const operationRows = (keyOfTurn, base) => {
  const map = new Map()
  for (const t of turns) {
    const value = keyOfTurn(t)
    if (value === null) continue
    const name = categoryOf(t)
    const row = map.get(name) ?? { name, turns: 0, requests: 0, tokens: 0, usd: 0 }
    row.turns += 1
    row.requests += value.requests
    row.tokens += value.tokens
    row.usd += value.usd
    map.set(name, row)
  }
  return [...map.values()]
    .sort((a, b) => b.usd - a.usd || b.turns - a.turns)
    .map((row) => ({ ...row, usd: round(row.usd, 6), share: sharePct(row.usd, base) }))
}

const modelDetail = modelRows.map(([key, a]) => {
  const slash = key.indexOf('/')
  const provider = slash > -1 ? key.slice(0, slash) : key
  const model = slash > -1 ? key.slice(slash + 1) : ''
  const days = [...a.days].sort((x, y) => (x[0] < y[0] ? -1 : 1))
  const prompts = [...a.prompts].sort((x, y) => x - y)
  const projects = [...a.projects].sort((x, y) => y[1].cost - x[1].cost)
  const sessions = [...a.sessionCosts].sort((x, y) => y[1].cost - x[1].cost)
  const pricedTokens = a.tokens - a.unpriced
  const hasPrice = pricedTokens > 0
  const operations = operationRows((t) => {
    const tm = t.models.get(key)
    return tm === undefined ? null : { requests: tm.requests, tokens: tm.tokens, usd: tm.cost }
  }, a.cost)
  return {
    key,
    provider,
    model,
    requests: a.requests,
    tokens: a.tokens,
    tokensByType: { input: a.input, output: a.output, cacheRead: a.cacheRead, cacheWrite: a.tokens - a.input - a.output - a.cacheRead },
    cacheShare: a.tokens ? Math.round((a.cacheRead / a.tokens) * 100) : 0,
    sessions: a.sessions.size,
    projects: a.projects.size,
    firstDay: days[0]?.[0] ?? null,
    lastDay: days.at(-1)?.[0] ?? null,
    usd: round(a.cost, 6),
    hasPrice,
    unpricedTokens: a.unpriced,
    share: hasPrice ? sharePct(a.cost, totalUsd) : null,
    usdPer100: hasPrice && a.requests > 0 ? round((a.cost / a.requests) * 100, 2) : null,
    context: {
      avg: prompts.length ? Math.round(prompts.reduce((x, y) => x + y, 0) / prompts.length) : 0,
      median: quantileOf(prompts, 0.5),
      p90: quantileOf(prompts, 0.9),
      max: prompts.at(-1) ?? 0,
    },
    topProjects: projects.slice(0, 5).map(([name, v]) => ({ name, requests: v.requests, tokens: v.tokens, usd: round(v.cost, 6) })),
    topSessions: sessions.slice(0, 5).map(([id, v]) => ({ id, short: id.slice(0, 18), requests: v.requests, tokens: v.tokens, usd: round(v.cost, 6) })),
    days: days.map(([day, v]) => ({ day, requests: v.requests, tokens: v.tokens, usd: round(v.cost, 6) })),
    operations,
  }
})

const projectMap = new Map()
const ensureProject = (name) => {
  let a = projectMap.get(name)
  if (!a) {
    a = { name, sessions: 0, requests: 0, turns: 0, tokens: 0, usd: 0, days: new Map(), models: new Map(), operations: new Map(), topSessions: [] }
    projectMap.set(name, a)
  }
  return a
}
for (const s of sessionMeta) {
  const a = ensureProject(s.workspace)
  a.sessions += 1
  a.requests += s.requests
  a.tokens += s.tokens
  a.usd += s.cost
  a.topSessions.push({ id: s.id, short: s.session, requests: s.requests, tokens: s.tokens, usd: round(s.cost, 6) })
}
for (const t of turns) {
  const a = ensureProject(t.workspace)
  a.turns += 1
  const day = dayOf(t.time)
  const d = a.days.get(day) ?? { day, requests: 0, tokens: 0, usd: 0 }
  d.requests += t.requests
  d.tokens += t.tokens
  d.usd += t.cost
  a.days.set(day, d)
  for (const [key, tm] of t.models) {
    const m = a.models.get(key) ?? { key, requests: 0, tokens: 0, usd: 0 }
    m.requests += tm.requests
    m.tokens += tm.tokens
    m.usd += tm.cost
    a.models.set(key, m)
  }
  const name = categoryOf(t)
  const op = a.operations.get(name) ?? { name, turns: 0, requests: 0, tokens: 0, usd: 0 }
  op.turns += 1
  op.requests += t.requests
  op.tokens += t.tokens
  op.usd += t.cost
  a.operations.set(name, op)
}
for (const a of projectMap.values()) {
  a.topSessions.sort((x, y) => y.usd - x.usd)
  a.topSessions = a.topSessions.slice(0, 5)
}
const projectDetail = [...projectMap.values()]
  .sort((a, b) => b.usd - a.usd)
  .map((a) => ({
    name: a.name,
    sessions: a.sessions,
    requests: a.requests,
    turns: a.turns,
    tokens: a.tokens,
    usd: round(a.usd, 6),
    share: sharePct(a.usd, totalUsd),
    usdPer100: a.requests > 0 ? round((a.usd / a.requests) * 100, 2) : 0,
    days: [...a.days.values()].sort((x, y) => (x.day < y.day ? -1 : 1)).map((d) => ({ ...d, usd: round(d.usd, 6) })),
    models: [...a.models.values()].sort((x, y) => y.usd - x.usd).map((m) => ({ ...m, usd: round(m.usd, 6) })),
    operations: [...a.operations.values()]
      .sort((x, y) => y.usd - x.usd)
      .map((op) => ({ ...op, usd: round(op.usd, 6), share: sharePct(op.usd, a.usd) })),
    topSessions: a.topSessions,
  }))

const firstTurn = turns.reduce((min, t) => (t.time < min ? t.time : min), Number.POSITIVE_INFINITY)
const lastTurn = turns.reduce((max, t) => (t.time > max ? t.time : max), 0)
const overhead = {
  systemPromptTokens: Math.round(medianOf(mainSessions.map((s) => s.systemChars)) / 4),
  toolSchemasTokens: Math.round(medianOf(mainSessions.map((s) => s.toolsChars)) / 4),
  toolCount: medianOf(mainSessions.map((s) => s.toolCount)),
  context: {
    avg: contextPrompts.length ? Math.round(contextPrompts.reduce((a, b) => a + b, 0) / contextPrompts.length) : 0,
    median: quantileOf(contextPrompts, 0.5),
    p90: quantileOf(contextPrompts, 0.9),
    max: contextPrompts.at(-1) ?? 0,
  },
  compactions: sessionMeta.reduce((s, v) => s + v.compactionCount, 0),
  images: {
    read: sessionMeta.reduce((s, v) => s + v.imageCalls, 0) - sessionMeta.reduce((s, v) => s + v.genCalls, 0),
    generate: sessionMeta.reduce((s, v) => s + v.genCalls, 0),
  },
  sessions: {
    total: sessionMeta.length,
    main: mainSessions.length,
    sub: subSessions.length,
    mainUsd: round(mainSessions.reduce((s, v) => s + v.cost, 0), 6),
    subUsd: round(subSessions.reduce((s, v) => s + v.cost, 0), 6),
    subShare: sharePct(subSessions.reduce((s, v) => s + v.cost, 0), sessionMeta.reduce((s, v) => s + v.cost, 0)),
  },
}

// External billing reconciliation runs only on explicit --reconcile (and only for unfiltered all-time runs,
// since provider billing endpoints report all-time totals and up to 50 sequential pages).
const shouldReconcile = reconcileFlag && days === 0 && projectFilter === undefined && modelFilter === undefined
const forsapiBill = shouldReconcile ? await forsapiBilling() : null
const forsapiJournal = byProvider.get('forsapi')
const deepseekBill = shouldReconcile ? await deepseekBalance() : null
const deepseekJournal = [...byProvider].filter(([id]) => id.startsWith('deepseek')).reduce((sum, [, a]) => sum + a.cost, 0)
const deepseekRecon = deepseekBill === null ? null : { provider: 'deepseek', balanceUsd: round(deepseekBill.usd, 6), journalUsd: round(deepseekJournal, 6), note: 'Баланс — снимок на момент запроса; история списаний API не отдаёт.' }
const reconcile = forsapiBill === null || forsapiJournal === undefined
  ? null
  : { provider: 'forsapi', billingUsd: forsapiBill.usd, billingRequests: forsapiBill.requests, journalUsd: round(forsapiJournal.cost, 6), journalRequests: forsapiJournal.requests, diffUsd: round(forsapiBill.usd - forsapiJournal.cost, 6) }

const report = {
  reconciliation: reconcile,
  reconciliationDeepseek: deepseekRecon,
  version: 1,
  generatedAt: new Date().toISOString(),
  days,
  filters: { project: projectFilter ?? null, model: modelFilter ?? null },
  period: {
    from: turns.length ? new Date(firstTurn).toISOString() : null,
    to: turns.length ? new Date(lastTurn).toISOString() : null,
    days: turns.length ? Math.max(1, Math.ceil((lastTurn - firstTurn) / 864e5) + 1) : 0,
  },
  totals: {
    usd: round(total, 6),
    tokens,
    requests,
    sessions: sessionMeta.length,
    cacheShare: tokens ? Math.round((cacheReadTokens / tokens) * 100) : 0,
    usdPer100: requests > 0 ? round((total / requests) * 100, 2) : 0,
    unpricedTokens: unpriced,
    pricedTokens: tokens - unpriced,
  },
  tokensByType: [
    { key: 'output', label: 'Выход (текст и код)', tokens: typeTotals.output, usd: round(typeUsd.output, 6), share: sharePct(typeUsd.output, typeUsdSum), tokenShare: turnTokens ? Math.round((typeTotals.output / turnTokens) * 100) : 0 },
    { key: 'cacheRead', label: 'Кэш-чтение контекста', tokens: typeTotals.cacheRead, usd: round(typeUsd.cacheRead, 6), share: sharePct(typeUsd.cacheRead, typeUsdSum), tokenShare: turnTokens ? Math.round((typeTotals.cacheRead / turnTokens) * 100) : 0 },
    { key: 'input', label: 'Новый вход', tokens: typeTotals.input, usd: round(typeUsd.input, 6), share: sharePct(typeUsd.input, typeUsdSum), tokenShare: turnTokens ? Math.round((typeTotals.input / turnTokens) * 100) : 0 },
    { key: 'cacheWrite', label: 'Кэш-запись', tokens: typeTotals.cacheWrite, usd: round(typeUsd.cacheWrite, 6), share: sharePct(typeUsd.cacheWrite, typeUsdSum), tokenShare: turnTokens ? Math.round((typeTotals.cacheWrite / turnTokens) * 100) : 0 },
  ],
  providers: providers.map(([id, agg]) => ({
    id,
    label: LABEL(id),
    requests: agg.requests,
    tokens: agg.tokens,
    unpricedTokens: agg.unpriced,
    usd: round(agg.cost, 6),
    hasPrice: agg.unpriced < agg.tokens,
    share: agg.unpriced < agg.tokens ? sharePct(agg.cost, totalUsd) : null,
  })),
  models: modelDetail,
  projects: projectDetail,
  operations: {
    overall: operationRows((t) => ({ requests: t.requests, tokens: t.tokens, usd: t.cost }), totalUsd),
    byModel: modelDetail.map((m) => ({ key: m.key, usd: m.usd, operations: m.operations })),
    byProject: projectDetail.map((p) => ({ name: p.name, usd: p.usd, operations: p.operations })),
  },
  turns: [...turns]
    .sort((a, b) => b.cost - a.cost)
    .slice(0, 50)
    .map((t) => ({
      when: new Date(t.time).toISOString(),
      day: dayOf(t.time),
      project: t.workspace,
      session: t.sessionId,
      sessionShort: t.session,
      usd: round(t.cost, 6),
      tokens: t.tokens,
      requests: t.requests,
      operation: categoryOf(t),
      user: t.user.slice(0, 240),
      models: [...t.models].sort((x, y) => y[1].cost - x[1].cost).map(([key, v]) => ({ key, requests: v.requests, tokens: v.tokens, usd: round(v.cost, 6) })),
      tools: [...t.tools]
        .sort((x, y) => y[1].chars - x[1].chars)
        .slice(0, 3)
        .map(([name, v]) => ({ name, calls: v.calls, chars: v.chars })),
    })),
  overhead,
  pricing: {
    catalogLoaded: catalog !== null,
    unpricedTokens: unpriced,
    caveats: [
      'Операция определяется по доминирующему инструменту хода, а при смене модели стоимость хода делится между моделями по их вызовам. Это оценка, а не бухгалтерия провайдера.',
      'Генерация картинок оплачивается провайдеру отдельно и в токены не входит; просмотр изображений (read_image) входит.',
      `Модели без таблицы цен показаны с прочерком и не суммируются в деньги${unpriced > 0 ? `: ${unpriced.toLocaleString('ru-RU')} токенов без цены` : ''}.`,
      'DeepSeek считается по пиковому и ночному тарифу, TokenHarbor — по каталогу, Google — по прайсу Gemini, 4sapi — по тарифу биллинга (пик/ночь по Шанхаю); сумма по тарифам не равна списанию с карты.',
      ...(catalog === null ? ['Каталог цен TokenHarbor сейчас не загружен: его вызовы могут попасть в «без цены».'] : []),
    ],
  },
}

if (jsonOut) process.stdout.write(JSON.stringify(report) + '\n')

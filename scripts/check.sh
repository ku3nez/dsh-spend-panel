#!/usr/bin/env bash
# Проверка плагина и его источника данных.
set -euo pipefail
cd "$(dirname "$0")/.."

ANALYZER="${SPEND_ANALYZER:-analyzer/spend.mjs}"
export DSH_HOME="${DSH_HOME:-$HOME/.dsh}"

node --check index.js
node --check client.js
node --check "$ANALYZER"
node --check analyzer/billing-expr.mjs
node analyzer/test/billing-expr.test.mjs

node --input-type=module -e "
import('./index.js').then((m) => {
  if (typeof m.apply !== 'function' || !m.inject.includes('webServer')) throw new Error('bad host entry')
})
"

node - <<'NODE'
const fs = require('node:fs')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
for (const name of ['ru', 'en', 'zh']) {
  const locale = JSON.parse(fs.readFileSync(`locale/${name}.json`, 'utf8'))
  if (!locale.meta?.title || !locale.meta?.description || !locale.meta?.detail) throw new Error(`bad ${name} locale meta`)
  const detail = locale.meta.detail.replace(/^\.\//, '')
  if (!fs.existsSync(detail)) throw new Error(`missing ${detail}`)
  const lines = fs.readFileSync(detail, 'utf8').trim().split(/\r?\n/)
  if (lines.length !== 1) throw new Error(`${detail} must contain exactly one image line`)
  const image = lines[0].match(/^!\[[^\]]+\]\(([^)]+)\)$/)
  if (!image) throw new Error(`${detail} must be one markdown image`)
  if (!fs.existsSync(`docs/${image[1]}`)) throw new Error(`missing docs/${image[1]}`)
}
const client = fs.readFileSync('client.js', 'utf8')
const readDict = (name) => {
  const match = client.match(new RegExp(`const ${name} = \\{([\\s\\S]*?)\\n    \\}`))
  if (!match) throw new Error(`missing ${name} dictionary`)
  return JSON.parse(`{${match[1]}}`)
}
const en = readDict('EN')
const zh = readDict('ZH')
const enKeys = Object.keys(en).sort().join(',')
if (enKeys !== Object.keys(zh).sort().join(',')) throw new Error('EN/ZH dictionary keys differ')
for (const key of ['localeCode', 'panel', 'title', 'subtitle', 'caveatOperations', 'opCode', 'providerOpenrouter']) {
  if (!(key in en) || !(key in zh)) throw new Error(`missing UI key ${key}`)
}
for (const target of Object.values(pkg.exports || {})) {
  const path = target.replace(/^\.\//, '')
  if (!path.includes('*') && !fs.existsSync(path)) throw new Error(`missing export ${path}`)
}
if (!fs.existsSync(pkg.dsh.bundle.patch.replace(/^\.\//, ''))) throw new Error('missing cordis patch')
console.log('spend-check: metadata ok')
NODE

report="$(mktemp)"
trap 'rm -f "$report"' EXIT
node "$ANALYZER" --days 7 --json > "$report"
node - "$report" <<'NODE'
const fs = require('node:fs')
const r = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))
const fail = (message) => { throw new Error(message) }
if (r.version !== 1) fail('unsupported report version')
if (!Number.isFinite(r.totals?.usd) || r.totals.usd < 0) fail('bad total usd')
if (!Number.isInteger(r.totals?.requests) || r.totals.requests < 0) fail('bad requests')
if (!Array.isArray(r.tokensByType) || r.tokensByType.map((x) => x.key).join(',') !== 'output,cacheRead,input,cacheWrite') fail('bad token types')
if (!Array.isArray(r.providers) || !Array.isArray(r.models) || !Array.isArray(r.projects)) fail('bad dimensions')
if (!Array.isArray(r.turns) || r.turns.length > 50) fail('bad turns')
if (!r.overhead || !Number.isFinite(r.overhead.context?.p90)) fail('bad overhead')
if (!Array.isArray(r.pricing?.caveats) || r.pricing.caveats.length < 3) fail('bad caveats')
const modelsUsd = r.models.reduce((sum, m) => sum + m.usd, 0)
const providersUsd = r.providers.reduce((sum, p) => sum + p.usd, 0)
if (Math.abs(modelsUsd - r.totals.usd) > 0.02) fail(`models sum ${modelsUsd} != ${r.totals.usd}`)
if (Math.abs(providersUsd - r.totals.usd) > 0.02) fail(`providers sum ${providersUsd} != ${r.totals.usd}`)
for (const t of r.turns) {
  if (!Number.isFinite(t.usd) || t.usd < 0) fail('bad turn cost')
  if (!Array.isArray(t.models) || !Array.isArray(t.tools)) fail('bad turn detail')
}
console.log(`spend-check: report ok (${r.totals.usd} USD, ${r.totals.requests} requests, ${r.models.length} models)`)
NODE

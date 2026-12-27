import assert from 'node:assert/strict'
import { parseBillingExpr } from '../billing-expr.mjs'

const expr = '(hour("Asia/Shanghai") >= 9 && hour("Asia/Shanghai") < 12) ? tier("高峰时段", p * 2 + c * 8 + cr * 0.04) : (hour("Asia/Shanghai") >= 14 && hour("Asia/Shanghai") < 18) ? tier("高峰时段", p * 2 + c * 8 + cr * 0.04) : tier("空闲时段", p * 1 + c * 4 + cr * 0.02)'
const f = parseBillingExpr(expr)
// пик 10:00 Шанхая
assert.deepEqual(f({ hour: 10, p: 100, c: 10, cr: 1000 }), { value: 100 * 2 + 10 * 8 + 1000 * 0.04, tier: '高峰时段' })
// 13:00 — ночной
assert.deepEqual(f({ hour: 13, p: 100, c: 10, cr: 1000 }), { value: 100 + 40 + 20, tier: '空闲时段' })
// 15:00 — пик
assert.equal(f({ hour: 15, p: 1, c: 0, cr: 0 }).value, 2)
// граница 12:00 — ночной, 18:00 — ночной
assert.equal(f({ hour: 12, p: 1, c: 0, cr: 0 }).value, 1)
assert.equal(f({ hour: 18, p: 1, c: 0, cr: 0 }).value, 1)

// реальное выражение 4sapi с workday("Asia/Shanghai")
const workdayExpr = 'workday("Asia/Shanghai") && (hour("Asia/Shanghai") >= 9 && hour("Asia/Shanghai") < 12) ? tier("工作日高峰", p * 2 + c * 8 + cr * 0.04) : workday("Asia/Shanghai") && (hour("Asia/Shanghai") >= 14 && hour("Asia/Shanghai") < 18) ? tier("工作日高峰", p * 2 + c * 8 + cr * 0.04) : tier("空闲时段", p * 1 + c * 4 + cr * 0.02)'
const fw = parseBillingExpr(workdayExpr)
assert.deepEqual(fw({ hour: 10, workday: true, p: 10, c: 2, cr: 100 }), { value: 10 * 2 + 2 * 8 + 100 * 0.04, tier: '工作日高峰' })
assert.deepEqual(fw({ hour: 10, workday: false, p: 10, c: 2, cr: 100 }), { value: 10 * 1 + 2 * 4 + 100 * 0.02, tier: '空闲时段' })

// ступенчатый тариф с len и cc (qwen3.6-flash)
const tieredExpr = 'len <= 256000 ? tier("short", p * 1.2 + c * 7.2 + cr * 0.24 + cc * 1.2) : tier("mid", p * 4.8 + c * 28.8 + cr * 0.96 + cc * 4.8)'
const ft = parseBillingExpr(tieredExpr)
assert.deepEqual(ft({ hour: 0, p: 1000, c: 100, cr: 5000, cc: 200 }), { value: 1000 * 1.2 + 100 * 7.2 + 5000 * 0.24 + 200 * 1.2, tier: 'short' })
assert.deepEqual(ft({ hour: 0, p: 100000, c: 100, cr: 200000, cc: 200 }), { value: 100000 * 4.8 + 100 * 28.8 + 200000 * 0.96 + 200 * 4.8, tier: 'mid' })

// приоритет, скобки и комментарии
assert.equal(parseBillingExpr('/* meta */ 2 + 3 * 4')({ hour: 0, p: 0, c: 0, cr: 0 }).value, 14)
assert.equal(parseBillingExpr('(2 + 3) * 4')({ hour: 0, p: 0, c: 0, cr: 0 }).value, 20)
// несуществующий оператор / чужой вызов — ошибка, а не выполнение
assert.throws(() => parseBillingExpr('process.exit(1)'))
assert.throws(() => parseBillingExpr('hour("Europe/Moscow") > 1'))
assert.throws(() => parseBillingExpr('workday("Europe/Moscow")'))
console.log('billing-expr: ok')

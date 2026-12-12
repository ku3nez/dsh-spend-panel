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
// приоритет и скобки
assert.equal(parseBillingExpr('2 + 3 * 4')({ hour: 0, p: 0, c: 0, cr: 0 }).value, 14)
assert.equal(parseBillingExpr('(2 + 3) * 4')({ hour: 0, p: 0, c: 0, cr: 0 }).value, 20)
// несуществующий оператор / чужой вызов — ошибка, а не выполнение
assert.throws(() => parseBillingExpr('process.exit(1)'))
assert.throws(() => parseBillingExpr('hour("Europe/Moscow") > 1'))
console.log('billing-expr: ok')

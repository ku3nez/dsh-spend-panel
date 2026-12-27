// Разбор billing_expr из /api/pricing (new-api, tiered_expr) без eval.
// Поддерживает: hour("Asia/Shanghai"), workday("Asia/Shanghai"), сравнения,
// !, &&, ||, ?:, tier("имя", выражение), переменные p (вход без кэша),
// c (выход), cr (кэш-чтение), cc (кэш-запись), len (длина промпта),
// числа, + - * /, скобки и блочные комментарии /* ... */.
// Возвращает функцию ({ hour, workday, p, c, cr, cc, len }) -> { value, tier }, где value — в quota.

const TOKEN = /\s*(hour\(\s*"[^"]*"\s*\)|workday\(\s*"[^"]*"\s*\)|tier|"[^"]*"|>=|<=|==|!=|&&|\|\||[0-9]+(?:\.[0-9]+)?|(?:len|cr|cc|p|c)\b|[-+*/()?:,<>!])/y

function tokenize(src) {
  const out = []
  let i = 0
  while (i < src.length) {
    if (/\s/.test(src[i])) { i++; continue }
    if (src[i] === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2)
      if (end === -1) throw new Error('billing_expr: unterminated comment')
      i = end + 2
      continue
    }
    TOKEN.lastIndex = i
    const m = TOKEN.exec(src)
    if (!m) throw new Error(`billing_expr: unexpected "${src.slice(i, i + 12)}"`)
    out.push(m[1])
    i += m[0].length
  }
  return out
}

export function parseBillingExpr(src) {
  const toks = tokenize(src)
  let pos = 0
  const peek = () => toks[pos]
  const next = () => toks[pos++]
  const expect = (t) => { if (next() !== t) throw new Error(`billing_expr: expected ${t}`) }

  // Узлы: ['num',v] ['var',n] ['hour'] ['workday'] ['tier',name,node] ['not',a] ['bin',op,a,b] ['cond',c,t,f] ['cmp',op,a,b] ['and'|'or',a,b]
  function ternary() {
    const c = orExpr()
    if (peek() === '?') {
      next()
      const t = ternary()
      expect(':')
      const f = ternary()
      return ['cond', c, t, f]
    }
    return c
  }
  function orExpr() {
    let a = andExpr()
    while (peek() === '||') { next(); a = ['or', a, andExpr()] }
    return a
  }
  function andExpr() {
    let a = cmpExpr()
    while (peek() === '&&') { next(); a = ['and', a, cmpExpr()] }
    return a
  }
  function cmpExpr() {
    const a = addExpr()
    const op = peek()
    if (['>=', '<=', '==', '!=', '>', '<'].includes(op)) { next(); return ['cmp', op, a, addExpr()] }
    return a
  }
  function addExpr() {
    let a = mulExpr()
    while (peek() === '+' || peek() === '-') { const op = next(); a = ['bin', op, a, mulExpr()] }
    return a
  }
  function mulExpr() {
    let a = unary()
    while (peek() === '*' || peek() === '/') { const op = next(); a = ['bin', op, a, unary()] }
    return a
  }
  function unary() {
    if (peek() === '-') { next(); return ['bin', '-', ['num', 0], unary()] }
    if (peek() === '!') { next(); return ['not', unary()] }
    return primary()
  }
  function primary() {
    const t = next()
    if (t === undefined) throw new Error('billing_expr: unexpected end')
    if (/^hour\(/.test(t)) {
      if (!/"Asia\/Shanghai"/.test(t)) throw new Error('billing_expr: only Asia/Shanghai hour() supported')
      return ['hour']
    }
    if (/^workday\(/.test(t)) {
      if (!/"Asia\/Shanghai"/.test(t)) throw new Error('billing_expr: only Asia/Shanghai workday() supported')
      return ['workday']
    }
    if (/^[0-9]/.test(t)) return ['num', Number(t)]
    if (t === 'p' || t === 'c' || t === 'cr' || t === 'cc' || t === 'len') return ['var', t]
    if (t === '(') { const e = ternary(); expect(')'); return e }
    if (t === 'tier') {
      expect('(')
      const name = next()
      if (!/^"/.test(name)) throw new Error('billing_expr: tier needs a name')
      expect(',')
      const body = ternary()
      expect(')')
      return ['tier', name.slice(1, -1), body]
    }
    throw new Error(`billing_expr: unexpected token ${t}`)
  }

  const tree = ternary()
  if (pos !== toks.length) throw new Error('billing_expr: trailing tokens')

  return function evaluate({ hour, workday = true, p = 0, c = 0, cr = 0, cc = 0, len } = {}) {
    const vars = { p, c, cr, cc, len: len ?? (p + cr) }
    let tierName = ''
    const ev = (n) => {
      switch (n[0]) {
        case 'num': return n[1]
        case 'var': return vars[n[1]]
        case 'hour': return hour
        case 'workday': return Boolean(workday)
        case 'not': return !ev(n[1])
        case 'tier': { tierName = n[1]; return ev(n[2]) }
        case 'bin': {
          const a = ev(n[2]), b = ev(n[3])
          return n[1] === '+' ? a + b : n[1] === '-' ? a - b : n[1] === '*' ? a * b : a / b
        }
        case 'cmp': {
          const a = ev(n[2]), b = ev(n[3])
          return { '>=': a >= b, '<=': a <= b, '>': a > b, '<': a < b, '==': a === b, '!=': a !== b }[n[1]]
        }
        case 'and': return ev(n[1]) && ev(n[2])
        case 'or': return ev(n[1]) || ev(n[2])
        case 'cond': return ev(n[1]) ? ev(n[2]) : ev(n[3])
        default: throw new Error('billing_expr: bad node')
      }
    }
    const value = ev(tree)
    return { value, tier: tierName }
  }
}

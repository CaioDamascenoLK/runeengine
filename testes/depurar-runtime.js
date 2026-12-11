const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')
const assert = require('node:assert/strict')

const read = file => fs.readFileSync(path.join(__dirname, '../src', file), 'utf8')
const context = vm.createContext({ performance })
for (const file of ['r3d.js', 'terreno.js', 'core.js']) vm.runInContext(read(file), context)
vm.runInContext('const R = Rune', context)
vm.runInContext(read('ed-graph.js'), context)
const { R, trace } = vm.runInContext('({ R, trace: RUNE_TRACE })', context)

const node = (id, t, p = {}) => ({ id, t, p })
const link = (a, ap, b, bp) => ({ a, ap, b, bp })
const porta = R.newEntity('Porta', '2d')
porta.c.runas = {
  nodes: [node('key', 'ev_key', { key: 'E' }), node('value', 'get', { name: 'aberta' }), node('cond', 'if'), node('yes', 'set', { name: 'resultado', v: 'aberta' }), node('no', 'set', { name: 'resultado', v: 'fechada' })],
  links: [link('key', 'then', 'cond', 'in'), link('value', 'v', 'cond', 'cond'), link('cond', 'yes', 'yes', 'in'), link('cond', 'no', 'no', 'in')]
}
const game = new R.Game({ assets: [{ id: 'molde', name: 'Porta', ent: porta, type: 'molde' }] }, { trace })
game.layers.push({ is3D: false })
const a = game.spawn('molde', 0, 0)
const b = game.spawn('molde', 10, 0)
a.vars.aberta = false
b.vars.aberta = true
function pressE () {
  const event = { code: 'KeyE', key: 'e' }
  game.onKey(event, true)
  game.onKey(event, false)
}
for (const [e, yes, no] of [[a, 'no', 'yes'], [b, 'yes', 'no']]) {
  trace.target(e.id)
  pressE()
  assert.equal(trace.owner, e)
  assert.equal(trace.pins.get('["cond","i","cond"]'), String(e.vars.aberta))
  assert.equal(trace.pins.get('["value","o","v"]'), String(e.vars.aberta))
  assert.equal(trace.pins.get('["key","o","key"]'), 'E')
  assert.ok(trace.wires.has(JSON.stringify(['cond', yes, yes, 'in'])))
  assert.ok(!trace.wires.has(JSON.stringify(['cond', no, no, 'in'])))
}
trace.target(null)
game.o.trace = null
pressE()
assert.equal(a.vars.resultado, 'fechada')
assert.equal(b.vars.resultado, 'aberta')
assert.equal(trace.pins.size + trace.wires.size, 0)
console.log('OK: evento E, duas instâncias do mesmo molde, valores, ramos e captura desligada')

const assert = require('node:assert/strict')
const { readFile } = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('playwright')

async function rodar () {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  try {
    const page = await browser.newPage()
    const html = await readFile(path.join(__dirname, '..', 'dist', 'rune-engine.html'), 'utf8')
    const [, runtime] = /<script id="rune-runtime">([\s\S]*?)<\/script>/.exec(html)
    const glb = await readFile(path.join(__dirname, 'assets', 'placa-normal.glb'))
    await page.route('http://127.0.0.1/worker-rune', rota => rota.fulfill({
      contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><script>' + runtime + '</script>',
      headers: { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' }
    }))
    await page.goto('http://127.0.0.1/worker-rune')
    const worker = page.waitForEvent('worker')
    const resultados = await page.evaluate(async b64 => {
      const obj = 'v 0 0 0\nv 1 0 0\nv 0 1 0\n' + 'f 1 2 3\n'.repeat(36000)
      const g = await RUNE_TAREFAS.modelo('obj', obj, { real: true })
      const buf = Uint8Array.from(atob(b64), c => c.charCodeAt(0))
      const m = await RUNE_TAREFAS.executar('glb', [buf, null])
      const ref = R3D.parseGLB(buf, null)
      const calc = await RUNE_TAREFAS.executar('colisor', [g.p.slice(0, 9), R3D.M.ident(), 'teste'])
      const col = Rune.colisorPronto(g.p.slice(0, 9), R3D.M.ident(), 'teste')
      const obstaculo = Rune.newEntity('Parede', '3d')
      obstaculo.solido = true
      obstaculo.sx = 2
      obstaculo.sz = 10
      const de = [-42, 0]
      const ate = [42, 44]
      const grade = Rune.navGrade([obstaculo], null, 0, 0.4, 0.5, [de, ate])
      const navegante = { x: de[0], z: de[1] }
      const st = {}
      const nav = Rune.Game.prototype.navTrajeto
      nav(navegante, st, grade, ate)
      const pedido = st.pedido
      const ate2 = [42, 36]
      nav(navegante, st, grade, ate2)
      const pendenteUnico = st.pedido === pedido
      while (!pedido.pronto) await new Promise(r => setTimeout(r, 5))
      nav(navegante, st, grade, ate2)
      const substituido = st.pedido
      while (!substituido.pronto) await new Promise(r => setTimeout(r, 5))
      nav(navegante, st, grade, ate2)
      const refTrajeto = Rune.navAchar(grade, de, ate2)
      const terreno = TER.novo(257, 110)
      const opcoes = { tipo: 'montanhas', semente: 101, somar: true }
      const dados = { n: terreno.n, tam: terreno.tam, h: terreno.h }
      const relevo = await RUNE_TAREFAS.executar('relevo', [dados, opcoes])
      TER.gerar(terreno, opcoes)
      RUNE_TAREFAS.indisponivel()
      const reserva = await RUNE_TAREFAS.executar('colisor', [g.p.slice(0, 9), R3D.M.ident(), 'teste'])
      return {
        vertices: g.count, tipado: g.p instanceof Float32Array,
        glbIgual: m.count === ref.count && m.p.every((p, i) => p === ref.p[i]),
        colIgual: calc.nt === 1 && calc.T.every((v, i) => v === col.T[i]),
        reserva: reserva.nt === calc.nt && reserva.T.every((v, i) => v === calc.T[i]),
        compartilha: grade.bl.buffer instanceof SharedArrayBuffer,
        trajeto: pendenteUnico && pedido !== substituido && !!refTrajeto && JSON.stringify(st.path) === JSON.stringify(refTrajeto),
        relevo: relevo === terreno.h && relevo !== dados.h
      }
    }, glb.toString('base64'))
    assert.ok(await worker)
    assert.deepEqual(resultados, { vertices: 108000, tipado: true, glbIgual: true, colIgual: true, reserva: true, compartilha: true, trajeto: true, relevo: true })
    console.log('Workers: importação, colisor, relevo, rota compartilhada e reserva conferidos.')
  } finally {
    await browser.close()
  }
}
rodar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

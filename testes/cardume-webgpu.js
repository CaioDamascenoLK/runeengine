const assert = require('node:assert/strict')
const { readFile } = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('playwright')

async function testar () {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader'] })
  try {
    const page = await browser.newPage()
    const html = await readFile(path.join(__dirname, '..', 'dist', 'rune-engine.html'), 'utf8')
    const [, runtime] = /<script id="rune-runtime">([\s\S]*?)<\/script>/.exec(html)
    await page.route('http://127.0.0.1/cardume-webgpu', rota => rota.fulfill({
      contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><script>' + runtime + '</script>'
    }))
    await page.goto('http://127.0.0.1/cardume-webgpu')
    const dados = await page.evaluate(async () => {
      if (!await navigator.gpu?.requestAdapter()) return null
      const estado = await RUNE_WEBGPU.iniciar()
      if (!estado) throw new Error('Adaptador encontrado, mas a inicialização do WebGPU falhou')
      const erros = []
      estado.device.addEventListener('uncapturederror', ev => erros.push(ev.error.message))
      Math.random = Rune.geraRnd(4533)
      const e = Rune.newEntity('Carpas', '3d')
      e.y = -0.6
      e._alive = true
      const c = e.c.cardume = Object.assign(Rune.newComp('cardume'), { quantidade: 64, raio: 7, profundidade: 2, seguirComida: true })
      const meio = { nivel: 0, jogador: { x: 2, y: -0.5, z: 0 }, obstaculos: [{ x: [-1, 0.1], y: [-1.5, 0], z: [-1.2, 1.3] }] }
      const st = Rune.cardumeState()
      Rune.cardumeStep(e, st, 0, meio)
      st.comida = { x: 3, y: -0.6, z: -2, ate: 5 }
      const cpu = structuredClone(st)
      const gpu = new RuneCardumeGPU(estado.device)
      const dt = 1 / 60
      for (const _ of Array.from({ length: 4 })) {
        st.t += dt
        Rune.cardumeStep(e, cpu, dt, meio)
        gpu.passo(e, st, dt, meio)
      }
      await gpu.sincronizar(st, 0)
      gpu.liberar()
      const diferenca = Math.max(...st.peixes.map((p, i) => Math.hypot(p.x - cpu.peixes[i].x, p.y - cpu.peixes[i].y, p.z - cpu.peixes[i].z)))
      const jogo = Object.create(Rune.Game.prototype)
      jogo.r3 = { backend: 'webgpu' }
      const agua = { _alive: true, y: 0, c: { agua: { on: true } } }
      jogo.ents = [e, agua]
      c.quantidade = 2048
      jogo.passoCardume(e, dt)
      await jogo.cardumesGPU.get(e).pendente
      const n = e._cd.peixes.length
      const primeiro = { ...e._cd.peixes[0] }
      e._cd.susto = { x: 0, y: -0.8, z: 0, ate: 1 }
      jogo.passoCardume(e, dt)
      const peixes = jogo.cardumesGPU.get(e)
      await peixes.sincronizar(e._cd, peixes.proximaLeitura)
      const depois = e._cd.peixes[0]
      const mudou = Math.hypot(primeiro.x - depois.x, primeiro.y - depois.y, primeiro.z - depois.z)
      const limites = e._cd.peixes.every(p => Number.isFinite(p.x + p.y + p.z) && Math.hypot(p.x, p.z) <= 7.001 && p.y < 0 && p.y >= -2.001)
      const off = document.createElement('canvas')
      off.width = 240
      off.height = 160
      const r = new Rune.R3D.Renderer(off)
      Rune.R3D.opc.backend = 'webgpu'
      const o = { scene: { bg: '#171425' }, cam: { eye: [0, 5, 13], target: [0, -0.7, 0] }, ents: [e], cardumes: [[e, peixes]] }
      e._cd.peixes.forEach(p => { p.x += 500 })
      const atual = peixes.atual
      const ultimo = peixes.proximaLeitura
      const ler = async () => (await r.capturar()).getContext('2d').getImageData(0, 0, off.width, off.height).data
      r.render({ ...o, cardumes: [] })
      const semPeixes = await ler()
      peixes.passo(e, e._cd, dt, meio)
      r.render(o)
      const comPeixes = await ler()
      const desenho = { backend: r.backend, instancias: r.desenhados, alterados: comPeixes.reduce((s, v, i) => s + (v !== semPeixes[i]), 0) }
      const avancou = peixes.atual !== atual
      const semLeitura = peixes.proximaLeitura === ultimo && !peixes.pendente
      r.liberar()
      jogo.r3.backend = 'webgl2'
      jogo.passoCardume(e, dt)
      const reserva = e._cd.peixes.length
      jogo.liberarCardumesGPU()
      return { diferenca, n, mudou, limites, reserva, erros, desenho, avancou, semLeitura }
    })
    if (!dados) {
      console.log('WebGPU indisponível no Chromium. Cálculo de cardume pulado.')
      return
    }
    assert.deepEqual(dados.erros, [])
    assert.ok(dados.diferenca <= 0.0005, JSON.stringify(dados))
    assert.equal(dados.n, 2048)
    assert.ok(dados.mudou > 0.001 && dados.limites, JSON.stringify(dados))
    assert.equal(dados.reserva, 200)
    assert.equal(dados.desenho.backend, 'webgpu')
    assert.equal(dados.desenho.instancias, 2048)
    assert.ok(dados.avancou && dados.semLeitura && dados.desenho.alterados > 250, JSON.stringify(dados))
    console.log('Cardume WebGPU: 2.048 peixes, limites de água e reserva. Desvio máximo contra CPU:', dados.diferenca)
  } finally {
    await browser.close()
  }
}
testar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

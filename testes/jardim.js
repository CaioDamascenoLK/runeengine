const assert = require('node:assert/strict')
const { readFile } = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('playwright')

async function rodar (modo) {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader'] })
  try {
    const page = await browser.newPage({ viewport: { width: 640, height: 400 } })
    const erros = []
    page.on('pageerror', err => erros.push(err.message))
    page.on('console', m => { if (/Rune WebGPU:|While calling|GPUDevice/.test(m.text())) erros.push(m.text()) })
    const html = await readFile(path.join(__dirname, '..', 'dist', 'rune-engine.html'), 'utf8')
    await page.route('http://127.0.0.1/jardim', rota => rota.fulfill({
      contentType: 'text/html', body: html.replace(/\nboot\(\)\n<\/script>/, '\n</script>')
    }))
    await page.goto('http://127.0.0.1/jardim')
    const dados = await page.evaluate(async modo => {
      if (modo === 'webgpu' && !await navigator.gpu?.requestAdapter()) return null
      if (modo === 'webgpu' && !await RUNE_WEBGPU.iniciar()) throw new Error('O WebGPU não iniciou com o adaptador disponível')
      Math.random = R.geraRnd(4478)
      const amostra = SAMPLES.find(x => x.id === 'jardim-noturno')
      const P = await amostra.build()
      P.w = 480
      P.h = 320
      const ents = P.scenes[0].ents
      const mount = document.createElement('div')
      Object.assign(mount.style, { position: 'fixed', inset: '0', zIndex: 1000 })
      document.body.replaceChildren(mount)
      R.R3D.opc.backend = modo
      window.jardim = new R.Game(P, { mount })
      await jardim.start()
      cancelAnimationFrame(jardim.raf)
      const render = jardim.render
      jardim.render = () => {}
      for (const _ of Array.from({ length: 28 })) {
        jardim.frame(jardim.last + 50)
        cancelAnimationFrame(jardim.raf)
      }
      jardim.render = render
      jardim.render()
      await jardim.r3?.gpu?.pendente
      jardim.render()
      return {
        nome: P.name,
        fps: ents.some(e => e.c.fps),
        presets: ents.filter(e => e.c.particles).map(e => e.c.particles.preset),
        lago: ents.some(e => e.c.agua && e.c.mesh.aguaSuperficie && e.c.mesh.reflexo > 0),
        raios: ents.some(e => e.c.light?.raios > 0),
        vento: ents.some(e => e.c.clima?.vento > 0) && ents.some(e => e.c.mesh?.ter?.veg.some(v => v.balanco > 0))
      }
    }, modo)
    if (!dados) {
      console.log('WebGPU indisponível no Chromium. Jardim Noturno em WebGPU pulado.')
      return
    }
    assert.equal(dados.nome, 'Jardim Noturno')
    assert.ok(dados.fps && dados.lago && dados.raios && dados.vento)
    assert.deepEqual(dados.presets.sort(), ['folhas', 'petalas', 'poeiraFeixe', 'vagalumes'])
    await page.waitForFunction(() => jardim.r3?.last &&
      jardim.ents.find(e => e.c.cardume)?._cd?.peixes.length === 23 &&
      jardim.ents.filter(e => e.c.particles).every(e => e._pt?.list.length), null, { timeout: 60000 })
    await page.waitForFunction(() => jardim.t > 0.35, null, { timeout: 60000 })
    await page.keyboard.press('f')
    await page.waitForFunction(() => !!jardim.ents.find(e => e.c.cardume)?._cd.comida)
    const captura = process.env.RUNE_CAPTURA
    if (captura) await page.screenshot({ path: process.env.RUNE_TESTE_BACKEND ? captura : captura.replace(/\.png$/, '-' + modo + '.png') })
    const clique = await page.evaluate(() => {
      const p = jardim.r3.project(0, 0.01, -1.1)
      const b = jardim.c2.getBoundingClientRect()
      return [b.left + p[0] * b.width / jardim.c2.width, b.top + p[1] * b.height / jardim.c2.height]
    })
    await page.mouse.click(...clique)
    await page.waitForFunction(() => !!jardim.ents.find(e => e.c.cardume)?._cd.susto)
    const resultado = await page.evaluate(async () => {
      const render = jardim.render
      jardim.render = () => {}
      for (const _ of Array.from({ length: 26 })) {
        jardim.frame(jardim.last + 50)
        cancelAnimationFrame(jardim.raf)
      }
      jardim.render = render
      const runtimes = []
      for (const _ of Array.from({ length: 8 })) {
        await jardim.r3.gpu?.pendente
        const t = performance.now()
        jardim.render()
        if (jardim.r3.gpu?.pendente) await jardim.r3.gpu.pendente
        else jardim.r3.gl.finish()
        runtimes.push(performance.now() - t)
      }
      runtimes.sort((a, b) => a - b)
      const { r3 } = jardim
      jardim.render()
      const w = r3.cv.width, h = r3.cv.height
      const rgba = new Uint8Array(w * h * 4)
      r3.gl.readPixels(0, 0, w, h, r3.gl.RGBA, r3.gl.UNSIGNED_BYTE, rgba)
      const amostras = Array.from({ length: 16 * 12 }, (_, i) => {
        const x = Math.floor((i % 16 + 0.5) * w / 16)
        const y = Math.floor((Math.floor(i / 16) + 0.5) * h / 12)
        const p = (y * w + x) * 4
        return Array.from(rgba.slice(p, p + 3))
      }).flat()
      return {
        contagem: jardim.r3.desenhados, backend: jardim.r3.backend, tempo: jardim.t,
        voltou: !jardim.ents.find(e => e.c.cardume)._cd.susto,
        resolucao: [jardim.r3.cv.width, jardim.r3.cv.height],
        medianaMs: Math.round((runtimes[3] + runtimes[4]) * 0.5), amostras
      }
    })
    assert.equal(resultado.backend, modo, JSON.stringify({ resultado, erros }))
    assert.ok(resultado.contagem > 15)
    assert.equal(resultado.voltou, true)
    assert.deepEqual(erros, [])
    const { amostras, ...resumo } = resultado
    console.log('Jardim Noturno abriu', JSON.stringify(resumo))
    return amostras
  } finally {
    await browser.close()
  }
}
async function testar () {
  const modos = process.env.RUNE_TESTE_BACKEND ? [process.env.RUNE_TESTE_BACKEND] : ['webgl2', 'webgpu']
  const amostras = []
  for (const modo of modos) amostras.push(await rodar(modo))
  if (amostras.length === 2 && amostras[1]) {
    const a = amostras[0], b = amostras[1]
    const desvio = a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length
    assert.ok(desvio < 36, 'Diferença média RGB do Jardim Noturno: ' + desvio)
    console.log('Jardim Noturno, diferença média RGB entre os backends:', desvio)
  }
}
testar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

const assert = require('node:assert/strict')
const { readFile } = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('playwright')

async function rodar () {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  try {
    const page = await browser.newPage({ viewport: { width: 640, height: 400 } })
    const erros = []
    page.on('pageerror', err => erros.push(err.message))
    const html = await readFile(path.join(__dirname, '..', 'dist', 'rune-engine.html'), 'utf8')
    await page.route('http://127.0.0.1/jardim', rota => rota.fulfill({
      contentType: 'text/html', body: html.replace(/\nboot\(\)\n<\/script>/, '\n</script>')
    }))
    await page.goto('http://127.0.0.1/jardim')
    const dados = await page.evaluate(async () => {
      const amostra = SAMPLES.find(x => x.id === 'jardim-noturno')
      const P = await amostra.build()
      P.w = 480
      P.h = 320
      const ents = P.scenes[0].ents
      const mount = document.createElement('div')
      Object.assign(mount.style, { position: 'fixed', inset: '0', zIndex: 1000 })
      document.body.replaceChildren(mount)
      R.R3D.opc.backend = 'auto'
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
      return {
        nome: P.name,
        fps: ents.some(e => e.c.fps),
        presets: ents.filter(e => e.c.particles).map(e => e.c.particles.preset),
        lago: ents.some(e => e.c.agua && e.c.mesh.aguaSuperficie && e.c.mesh.reflexo > 0),
        raios: ents.some(e => e.c.light?.raios > 0),
        vento: ents.some(e => e.c.clima?.vento > 0) && ents.some(e => e.c.mesh?.ter?.veg.some(v => v.balanco > 0))
      }
    })
    assert.equal(dados.nome, 'Jardim Noturno')
    assert.ok(dados.fps && dados.lago && dados.raios && dados.vento)
    assert.deepEqual(dados.presets.sort(), ['folhas', 'petalas', 'poeiraFeixe', 'vagalumes'])
    await page.waitForFunction(() => jardim.r3?.last &&
      jardim.ents.find(e => e.c.cardume)?._cd?.peixes.length === 23 &&
      jardim.ents.filter(e => e.c.particles).every(e => e._pt?.list.length), null, { timeout: 60000 })
    await page.waitForFunction(() => jardim.t > 0.35, null, { timeout: 60000 })
    await page.keyboard.press('f')
    await page.waitForFunction(() => !!jardim.ents.find(e => e.c.cardume)?._cd.comida)
    if (process.env.RUNE_CAPTURA) await page.screenshot({ path: process.env.RUNE_CAPTURA })
    const resultado = await page.evaluate(() => ({
      contagem: jardim.r3.desenhados,
      backend: jardim.r3.backend,
      tempo: jardim.t
    }))
    assert.equal(resultado.backend, 'webgl2')
    assert.ok(resultado.contagem > 15)
    assert.deepEqual(erros, [])
    console.log('Jardim Noturno abriu em WebGL2', JSON.stringify(resultado))
  } finally {
    await browser.close()
  }
}
rodar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

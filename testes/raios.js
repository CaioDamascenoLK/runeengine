const assert = require('node:assert/strict')
const { readFile, writeFile } = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('playwright')

async function rodar () {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader'] })
  try {
    const page = await browser.newPage()
    const html = await readFile(path.join(__dirname, '..', 'dist', 'rune-engine.html'), 'utf8')
    const [, runtime] = /<script id="rune-runtime">([\s\S]*?)<\/script>/.exec(html)
    await page.route('http://127.0.0.1/raios', rota => rota.fulfill({
      contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><script>' + runtime + '</script>'
    }))
    await page.goto('http://127.0.0.1/raios')
    const medidas = await page.evaluate(async () => {
      const cv = document.createElement('canvas')
      cv.width = 192
      cv.height = 128
      const r = new Rune.R3D.Renderer(cv)
      const a = { x: 0.2, y: 0, z: 1, sx: 1, sy: 1, sz: 0.35, c: { mesh: { shape: 'cube', color: '#222233', estilo: 'suave', sombra: false } } }
      const luz = { x: 0, y: 0.1, z: 0, c: { light: { tipo: 'ponto', color: '#f6ca86', power: 0.2, raios: 0, raiosDensidade: 1, sombra: false } } }
      const o = {
        scene: { bg: '#130f25', ambient: '#38333d', sun: { power: 0.05 } },
        cam: { eye: [0, 0.1, 5], target: [0, 0, 0] }, ents: [a, luz]
      }
      const medir = () => {
        const px = new Uint8Array(cv.width * cv.height * 4)
        r.gl.readPixels(0, 0, cv.width, cv.height, r.gl.RGBA, r.gl.UNSIGNED_BYTE, px)
        return px
      }
      const soma = (a, b) => a.reduce((n, v, i) => n + (i % 4 === 0 ? v - b[i] : 0), 0)
      const resultados = {}
      for (const modo of ['webgl2', 'webgpu']) {
        if (modo === 'webgpu' && !await RUNE_WEBGPU.iniciar()) continue
        Rune.R3D.opc.backend = modo
        const quadro = async () => {
          await r.gpu?.pendente
          if (r.gpu) r.gpu.quadro = null
          r.render(o)
          await r.gpu?.pendente
          if (modo === 'webgpu') r.render(o)
          assertBackend(r.backend, modo)
          return medir()
        }
        const assertBackend = (atual, esperado) => { if (atual !== esperado) throw new Error('Renderizador ' + atual + ' no lugar de ' + esperado) }
        a.hide = false
        luz.c.light.raiosNeblina = false
        luz.c.light.raios = 0
        const base = await quadro()
        luz.c.light.raios = 1.5
        const efeito = await quadro()
        const png = cv.toDataURL()
        luz.c.light.raiosNeblina = true
        const semNeblina = await quadro()
        a.hide = true
        luz.c.light.raios = 0
        const baseLivre = await quadro()
        luz.c.light.raios = 1.5
        luz.c.light.raiosNeblina = false
        const livre = await quadro()
        resultados[modo] = { efeito: soma(efeito, base), livre: soma(livre, baseLivre), semNeblina: soma(semNeblina, base), png }
      }
      await r.gpu?.pendente
      r.liberar()
      return resultados
    })
    assert.ok(medidas.webgl2)
    for (const [nome, r] of Object.entries(medidas)) {
      assert.ok(r.efeito > 25000, 'efeito visível em ' + nome)
      assert.ok(r.livre > r.efeito * 1.15, 'oclusão em ' + nome)
      assert.ok(Math.abs(r.semNeblina) < 300, 'filtro de neblina em ' + nome)
      if (process.env.RUNE_CAPTURA) await writeFile(process.env.RUNE_CAPTURA + '-' + nome + '.png', Buffer.from(r.png.split(',')[1], 'base64'))
    }
    console.log('Raios: brilho, máscara de oclusão e opção de neblina em', Object.keys(medidas).join(' e '))
  } finally {
    await browser.close()
  }
}
rodar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

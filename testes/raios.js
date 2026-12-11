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
      if (resultados.webgpu) {
        const erros = []
        const dispositivo = RUNE_WEBGPU.estado.device
        const escutar = ev => erros.push(ev.error.message)
        dispositivo.addEventListener('uncapturederror', escutar)
        const quadro = async modo => {
          Rune.R3D.opc.backend = modo
          await r.gpu?.pendente
          if (r.gpu) r.gpu.quadro = null
          r.render(o)
          await r.gpu?.pendente
          if (modo === 'webgpu') r.render(o)
          if (r.backend !== modo) throw new Error('Renderizador ' + r.backend + ' no lugar de ' + modo)
          return medir()
        }
        o.scene.fog = 0.12
        o.scene.fogColor = '#665075'
        o.cam = { eye: [0, 1.6, 5], target: [0, 0.25, 0] }
        a.hide = false
        a.y = 0.8
        a.sy = 2.4
        a.c.mesh.semLuz = true
        luz.y = 1.15
        luz.z = 0.35
        luz.c.light.range = 5
        luz.c.light.raios = 0
        const fogGL = await quadro('webgl2')
        const fogGPU = await quadro('webgpu')
        const centro = (64 * cv.width + 96) * 4
        const neblina = Math.max(...[0, 1, 2].map(i => Math.abs(fogGL[centro + i] - fogGPU[centro + i])))
        luz.c.light.raios = 1.8
        const ponto = await quadro('webgpu')
        luz.c.light.tipo = 'cone'
        luz.c.light.angulo = 33
        luz.ry = 180
        const cone = await quadro('webgpu')
        const png = cv.toDataURL()
        const sol = { x: 0, y: 3, z: 0, rx: -10, ry: 90, c: { light: { tipo: 'sol', power: 0.1, color: '#ffd99a', raios: 0.42, sombra: true } } }
        const piso = { x: 0, y: -0.25, z: 0, sx: 8, sy: 1, sz: 8, c: { mesh: { shape: 'plane', color: '#292238', semLuz: true, sombra: false } } }
        o.ents = [a, sol, piso]
        a.c.mesh.sombra = false
        const semSombra = await quadro('webgpu')
        a.c.mesh.sombra = true
        const comSombra = await quadro('webgpu')
        const pngSol = cv.toDataURL()
        await r.gpu?.pendente
        dispositivo.removeEventListener('uncapturederror', escutar)
        resultados.volume = { neblina, ponto: soma(ponto, fogGPU), cone: soma(cone, fogGPU), sombra: soma(semSombra, comSombra), erros, png, pngSol }
      }
      await r.gpu?.pendente
      r.liberar()
      return resultados
    })
    assert.ok(medidas.webgl2)
    for (const nome of ['webgl2', 'webgpu']) {
      const r = medidas[nome]
      if (!r) continue
      assert.ok(r.efeito > 25000, 'efeito visível em ' + nome)
      assert.ok(r.livre > r.efeito * 1.15, 'oclusão em ' + nome)
      assert.ok(Math.abs(r.semNeblina) < 300, 'filtro de neblina em ' + nome)
      if (process.env.RUNE_CAPTURA) await writeFile(process.env.RUNE_CAPTURA + '-' + nome + '.png', Buffer.from(r.png.split(',')[1], 'base64'))
    }
    console.log('Raios radiais: brilho, máscara de oclusão e opção de neblina em', medidas.webgpu ? 'WebGL2 e WebGPU' : 'WebGL2')
    if (medidas.volume) {
      const { png, pngSol, ...v } = medidas.volume
      assert.deepEqual(v.erros, [])
      assert.ok(v.neblina <= 2 && v.ponto > v.cone && v.cone > 5000 && v.sombra > 50, JSON.stringify(v))
      if (process.env.RUNE_CAPTURA) {
        await writeFile(process.env.RUNE_CAPTURA + '-cone.png', Buffer.from(png.split(',')[1], 'base64'))
        await writeFile(process.env.RUNE_CAPTURA + '-sol.png', Buffer.from(pngSol.split(',')[1], 'base64'))
      }
      console.log('WebGPU volumétrico: neblina, feixe pontual, cone e sombra do sol conferidos.', v)
    }
  } finally {
    await browser.close()
  }
}
rodar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

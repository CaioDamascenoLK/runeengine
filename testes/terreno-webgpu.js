const assert = require('node:assert/strict')
const { readFile, writeFile } = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('playwright')

async function testar () {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader'] })
  try {
    const page = await browser.newPage()
    const html = await readFile(path.join(__dirname, '..', 'dist', 'rune-engine.html'), 'utf8')
    const [, runtime] = /<script id="rune-runtime">([\s\S]*?)<\/script>/.exec(html)
    await page.route('http://127.0.0.1/terreno-webgpu', rota => rota.fulfill({
      contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><script>' + runtime + '</script>'
    }))
    await page.goto('http://127.0.0.1/terreno-webgpu')
    const resultados = await page.evaluate(async () => {
      if (!await navigator.gpu?.requestAdapter()) return null
      const estado = await RUNE_WEBGPU.iniciar()
      if (!estado) throw new Error('Adaptador WebGPU encontrado, mas a inicialização falhou')
      const erros = []
      estado.device.addEventListener('uncapturederror', ev => erros.push(ev.error.message))
      const cv = document.createElement('canvas')
      cv.width = 180
      cv.height = 128
      const r = new Rune.R3D.Renderer(cv)
      const t = TER.novo(33, 8)
      const img = {}
      const cores = ['#fc5040', '#38f14b', '#385df4', '#fdd938']
      cores.forEach((cor, i) => {
        const cv = document.createElement('canvas')
        cv.width = cv.height = 16
        const ctx = cv.getContext('2d')
        ctx.fillStyle = cor
        ctx.fillRect(0, 0, 16, 16)
        t.cam[i].tex = 'camada-' + i
        t.cam[i].cor = '#ffffff'
        img[t.cam[i].tex] = { frames: [cv] }
      })
      const pintar = primeira => {
        const c = TER.dados(t)
        c.w.fill(0)
        c.w.forEach((_, k) => {
          const i = Math.floor(k / 3)
          const direita = i % c.n >= (c.n - 1) / 2
          const fundo = Math.floor(i / c.n) >= (c.n - 1) / 2
          const camada = fundo ? direita ? 3 : 2 : direita ? 1 : primeira
          if (k % 3 === camada - 1) c.w[k] = 255
        })
        c.wv++
        TER.salvar(t, 'w')
      }
      const o = {
        scene: { bg: '#151523', ambient: '#202020', sun: { power: 0 } },
        cam: { eye: [0, 7, 0.01], target: [0, 0, 0] }, assets: { img },
        ents: [{ id: 'chao', x: 0, y: 0, z: 0, sx: 1, sy: 1, sz: 1,
          c: { mesh: { shape: 'terreno', ter: t, color: '#fff', estilo: 'suave', semLuz: true } } }]
      }
      const ler = async modo => {
        Rune.R3D.opc.backend = modo
        await r.gpu?.pendente
        if (r.gpu) r.gpu.quadro = null
        r.render(o)
        await r.gpu?.pendente
        if (modo === 'webgpu') r.render(o)
        if (r.backend !== modo) throw new Error('Renderizador ' + r.backend + ' no lugar de ' + modo)
        return [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]].map(([x, z]) => {
          const [px, py] = r.project(x, 0, z)
          const cor = new Uint8Array(4)
          r.gl.readPixels(Math.floor(px), cv.height - 1 - Math.floor(py), 1, 1, r.gl.RGBA, r.gl.UNSIGNED_BYTE, cor)
          return Array.from(cor.slice(0, 3))
        })
      }
      pintar(0)
      const gl = await ler('webgl2')
      const gpu = await ler('webgpu')
      const png = cv.toDataURL()
      pintar(3)
      const depois = await ler('webgpu')
      const antes = r.gpu.terrenos.get(t).geo
      TER.gerar(t, { tipo: 'colinas', altura: 2, semente: 42 })
      await ler('webgpu')
      const relevo = r.gpu.terrenos.get(t).geo !== antes && !r.gpu.geos.has(antes.n)
      await r.gpu?.pendente
      r.liberar()
      return { gl, gpu, depois, relevo, erros, png }
    })
    if (!resultados) {
      console.log('WebGPU indisponível no Chromium. Comparação de terreno pulada.')
      return
    }
    const { gl, gpu, depois, relevo, erros, png } = resultados
    const esperado = [[252, 80, 64], [56, 241, 75], [56, 93, 244], [253, 217, 56]]
    const diferenca = (a, b) => Math.max(...a.flatMap((c, i) => c.map((val, k) => Math.abs(val - b[i][k]))))
    assert.ok(diferenca(gl, esperado) <= 2 && diferenca(gpu, gl) <= 2, JSON.stringify({ gl, gpu }))
    assert.deepEqual(depois[0], gpu[3])
    assert.equal(relevo, true)
    assert.deepEqual(erros, [])
    if (process.env.RUNE_CAPTURA) await writeFile(process.env.RUNE_CAPTURA, Buffer.from(png.split(',')[1], 'base64'))
    console.log('Terreno WebGPU: quatro camadas texturizadas e atualização da pintura. Maior desvio RGB:', diferenca(gpu, gl))
  } finally {
    await browser.close()
  }
}
testar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

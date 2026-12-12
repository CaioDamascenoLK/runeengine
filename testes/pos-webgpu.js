const assert = require('node:assert/strict')
const { readFile, writeFile } = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('playwright')

async function testar () {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader'] })
  try {
    const page = await browser.newPage()
    const html = await readFile(path.join(__dirname, '..', 'dist', 'rune-engine.html'), 'utf8')
    const [, runtime] = /<script id="rune-runtime">([\s\S]*?)<\/script>/.exec(html)
    await page.route('http://127.0.0.1/pos-webgpu', rota => rota.fulfill({
      contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><script>' + runtime + '</script>'
    }))
    await page.goto('http://127.0.0.1/pos-webgpu')
    const dados = await page.evaluate(async () => {
      if (!await navigator.gpu?.requestAdapter()) return null
      const estado = await RUNE_WEBGPU.iniciar()
      if (!estado) throw new Error('Adaptador encontrado, mas a inicialização do WebGPU falhou')
      const erros = []
      estado.device.addEventListener('uncapturederror', ev => erros.push(ev.error.message))
      const cv = document.createElement('canvas')
      cv.width = 176
      cv.height = 132
      const r = new Rune.R3D.Renderer(cv)
      const o = {
        scene: { bg: '#29211d', ambient: '#202020', sun: { power: 0 } },
        cam: { eye: [0, 0, 4], target: [0, 0, 0] }, time: 0.42,
        ents: [{ id: 'luz', x: 0, y: 0, z: 0, sx: 0.8, sy: 0.85, sz: 0.65,
          c: { mesh: { shape: 'cube', color: '#c76b38', glow: 1.6, estilo: 'suave', semLuz: true, sombra: false } } }]
      }
      const render = async modo => {
        Rune.R3D.opc.backend = modo
        r.render(o)
        if (r.backend !== modo) throw new Error('Renderizador ' + r.backend + ' no lugar de ' + modo)
        const foto = await r.capturar()
        const origem = foto.getContext('2d').getImageData(0, 0, cv.width, cv.height).data
        const v = new Uint8Array(origem.length)
        const linha = cv.width * 4
        let y = 0
        while (y < cv.height) {
          v.set(origem.subarray(y * linha, (y + 1) * linha), (cv.height - 1 - y) * linha)
          y++
        }
        return v
      }
      const pos = (x, y) => (y * cv.width + x) * 4
      const amostrar = a => [pos(88, 66), pos(20, 20)].flatMap(i => Array.from(a.slice(i, i + 3)))
      const tonemap = {}
      for (const tom of ['rune', 'aces', 'agx', 'filmico', 'nenhum']) {
        o.scene.visual = { perfil: 'nenhum', tonemap: tom, exposicao: -0.7 }
        const gl = amostrar(await render('webgl2'))
        const gpu = amostrar(await render('webgpu'))
        tonemap[tom] = { amostras: gpu, desvio: Math.max(...gpu.map((v, i) => Math.abs(v - gl[i]))) }
      }
      o.scene.visual = { perfil: 'nenhum', tonemap: 'aces', exposicao: -0.7 }
      const base = await render('webgpu')
      const baseGL = await render('webgl2')
      o.scene.visual.bloom = 0.95
      o.scene.visual.limite = 0.8
      const bloom = await render('webgpu')
      const png = (await r.capturar()).toDataURL()
      const bloomGL = await render('webgl2')
      const halo = (a, b) => [pos(110, 66), pos(114, 66), pos(120, 66)].map(i => a[i] - b[i])
      o.scene.visual = { perfil: 'retro', grao: 0, bloom: 0, pixel: 6, posterizar: 12, vinheta: 0 }
      const glRetro = await render('webgl2')
      const gpuRetro = await render('webgpu')
      const pngRetro = (await r.capturar()).toDataURL()
      const retro = gpuRetro.reduce((n, v, i) => n + Math.abs(v - glRetro[i]), 0) / gpuRetro.length
      const marco = pos(111, 68)
      const diferente = Math.abs(base[marco] - gpuRetro[marco])
      r.liberar()
      return { tonemap, halo: halo(bloom, base), haloGL: halo(bloomGL, baseGL), retro, diferente, erros, png, pngRetro }
    })
    if (!dados) {
      console.log('WebGPU indisponível no Chromium. Comparação de pós-processamento pulada.')
      return
    }
    const { tonemap, halo, haloGL, retro, diferente, erros, png, pngRetro } = dados
    assert.deepEqual(erros, [])
    for (const [modo, m] of Object.entries(tonemap)) assert.ok(m.desvio <= 4, JSON.stringify({ modo, ...m }))
    assert.ok(halo.every(v => v > 0) && halo[0] > halo[2] && Math.max(...halo.map((v, i) => Math.abs(v - haloGL[i]))) <= 12, JSON.stringify({ halo, haloGL }))
    assert.ok(retro < 4 && diferente > 4, JSON.stringify({ retro, diferente }))
    if (process.env.RUNE_CAPTURA) {
      await writeFile(process.env.RUNE_CAPTURA + '-bloom.png', Buffer.from(png.split(',')[1], 'base64'))
      await writeFile(process.env.RUNE_CAPTURA + '-retro.png', Buffer.from(pngRetro.split(',')[1], 'base64'))
    }
    console.log('WebGPU: cinco tons, halo de bloom e perfil retrô. Comparação RGB:', { tonemap, halo, haloGL, retro })
  } finally {
    await browser.close()
  }
}
testar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

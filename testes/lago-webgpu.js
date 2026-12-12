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
    await page.route('http://127.0.0.1/lago-webgpu', rota => rota.fulfill({
      contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><script>' + runtime + '</script>'
    }))
    await page.goto('http://127.0.0.1/lago-webgpu')
    const dados = await page.evaluate(async () => {
      if (!await navigator.gpu?.requestAdapter()) return null
      const estado = await RUNE_WEBGPU.iniciar()
      if (!estado) throw new Error('Adaptador encontrado, mas a inicialização do WebGPU falhou')
      const erros = []
      estado.device.addEventListener('uncapturederror', ev => erros.push(ev.error.message))
      const cv = document.createElement('canvas')
      cv.width = 220
      cv.height = 150
      const r = new Rune.R3D.Renderer(cv)
      Rune.R3D.opc.backend = 'webgpu'
      const malha = (id, x, y, z, sx, sy, sz, extras) => ({ id, x, y, z, sx, sy, sz,
        c: { mesh: { estilo: 'suave', sombra: false, semLuz: true, ...extras } } })
      const lago = malha('lago', 0, 0, 0, 9, 1, 9, { shape: 'plane', color: '#326179', aguaSuperficie: true, reflexo: 1, reflexoOnda: 0.42, alpha: 0.5 })
      const arvore = malha('arvore', 0, 1.4, -1.3, 1, 1.7, 1, { shape: 'sphere', color: '#ff5838', balanco: 0.2 })
      const fundo = malha('fundo', 0, -1.3, 0, 9, 1, 9, { shape: 'plane', color: '#304554' })
      const o = {
        scene: { bg: '#111421', ceu: 'dia', sun: { power: 0 }, ambient: '#39354f' },
        cam: { eye: [0, 1.6, 5], target: [0, 0.0, -0.4], fov: 53 }, time: 0.4,
        agua: { on: true, nivel: 0, corFunda: '#264861' }, ents: [arvore, fundo, lago]
      }
      const render = async () => {
        r.render(o)
        r.render(o)
        if (r.backend !== 'webgpu') throw new Error('O lago caiu em ' + r.backend)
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
      const refletido = await render()
      const png = (await r.capturar()).toDataURL()
      lago.c.mesh.reflexo = 0
      const semReflexo = await render()
      const reflexo = refletido.reduce((n, v, i) => n + (i % 4 === 0 && v > semReflexo[i] + 20 && v > refletido[i + 1] + 18 ? 1 : 0), 0)
      lago.c.mesh.reflexo = 1
      o.time = 1.34
      const emMovimento = await render()
      const variacao = emMovimento.reduce((n, v, i) => n + Math.abs(v - refletido[i]), 0) / emMovimento.length
      o.cam = { eye: [0, -0.3, 2], target: [0, -0.3, 0] }
      r.render(o)
      const embaixo = r.backend
      r.liberar()
      return { reflexo, variacao, embaixo, erros, png }
    })
    if (!dados) {
      console.log('WebGPU indisponível no Chromium. Comparação do lago pulada.')
      return
    }
    const { reflexo, variacao, embaixo, erros, png } = dados
    assert.deepEqual(erros, [])
    assert.equal(embaixo, 'webgl2')
    assert.ok(reflexo > 15 && variacao > 0.08, JSON.stringify({ reflexo, variacao }))
    if (process.env.RUNE_CAPTURA) await writeFile(process.env.RUNE_CAPTURA, Buffer.from(png.split(',')[1], 'base64'))
    console.log('Lago WebGPU: copa refletida, ondas em movimento e reserva quando submerso.', { reflexo, variacao })
  } finally {
    await browser.close()
  }
}
testar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

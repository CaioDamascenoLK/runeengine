const assert = require('node:assert/strict')
const { readFile, writeFile } = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('playwright')

async function rodar () {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader'] })
  try {
    const page = await browser.newPage()
    const html = await readFile(path.join(__dirname, '..', 'dist', 'rune-engine.html'), 'utf8')
    const [, runtime] = /<script id="rune-runtime">([\s\S]*?)<\/script>/.exec(html)
    await page.route('http://127.0.0.1/ceu-vento', rota => rota.fulfill({
      contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><script>' + runtime + '</script>'
    }))
    await page.goto('http://127.0.0.1/ceu-vento')
    const valores = await page.evaluate(async () => {
      const adapter = await navigator.gpu?.requestAdapter()
      if (!adapter) return null
      const estado = await RUNE_WEBGPU.iniciar()
      if (!estado) throw new Error('Adaptador WebGPU encontrado, mas a inicialização falhou')
      const erros = []
      estado.device.addEventListener('uncapturederror', ev => erros.push(ev.error.message))
      const cv = document.createElement('canvas')
      cv.width = 180
      cv.height = 120
      const r = new Rune.R3D.Renderer(cv)
      const o = {
        ents: [], time: 0.4, cam: { eye: [0, 1.8, 5], target: [0, 2.4, 0] },
        scene: { bg: '#171626', ceu: 'dia', ambient: '#555555', sun: { power: 0 } }
      }
      const quadro = async modo => {
        Rune.R3D.opc.backend = modo
        r.render(o)
        if (r.backend !== modo) throw new Error('Esperava ' + modo + ' e recebi ' + r.backend)
        const foto = await r.capturar()
        const origem = foto.getContext('2d').getImageData(0, 0, cv.width, cv.height).data
        const dados = new Uint8Array(origem.length)
        const linha = cv.width * 4
        let y = 0
        while (y < cv.height) {
          dados.set(origem.subarray(y * linha, (y + 1) * linha), (cv.height - 1 - y) * linha)
          y++
        }
        return dados
      }
      const desvio = (a, b) => a.reduce((n, p, i) => n + Math.abs(p - b[i]), 0) / a.length
      const gl = await quadro('webgl2')
      const gpu = await quadro('webgpu')
      o.clima = {
        cena: { ceu: 'clima', ambient: '#555555', bg: '#8794a2' }, neblina: 0.008,
        sol: { dir: [0, -1, 0], cor: [1, 1, 1], forca: 1, sombra: 1 },
        ceu: { top: [0.15, 0.32, 0.62], hor: [0.52, 0.56, 0.63], bot: [0.1, 0.13, 0.2],
          sunC: [1, 1, 0.9], k: [1, 1, 0], nuv: [0.75, 0.15, 0, 0], nuvL: [1, 1, 1], nuvS: [0.45, 0.48, 0.55] },
        vento: [0, 0, 0, 0]
      }
      const nuvemGL = await quadro('webgl2')
      const nuvemA = await quadro('webgpu')
      o.clima.ceu.nuv[2] = 0.035
      const nuvemB = await quadro('webgpu')
      const png = (await r.capturar()).toDataURL()
      o.clima.cena.ceu = 'cor'
      o.clima.cena.bg = '#151522'
      o.clima.neblina = 0
      o.cam = { eye: [0, 1, 5], target: [0, 1, 0] }
      o.ents.push({ id: 'planta', x: 0, y: 1, z: 0, sx: 0.3, sy: 1.8, sz: 0.3,
        c: { mesh: { shape: 'cube', color: '#55af61', estilo: 'suave', balanco: 0.65, semLuz: true, sombra: false } } })
      const parada = await quadro('webgpu')
      o.clima.vento = [1, 0, 1, 1.2]
      const vento = await quadro('webgpu')
      const pngVento = (await r.capturar()).toDataURL()
      const ventoGL = await quadro('webgl2')
      const planta = o.ents[0]
      o.ents = Array.from({ length: 1024 }, (_, i) => ({ ...planta, id: 'planta-' + i, x: (i % 32 - 16) * 0.4, z: -Math.floor(i / 32) * 0.35 }))
      await quadro('webgpu')
      const lote = r.gpu.contagemLotes
      const instancias = r.desenhados
      o.ents = []
      o.extra = [{ id: 'peixe', x: 0, y: 1, z: 0, ry: 70, sx: 1.6, sy: 1.6, sz: 1.6,
        c: { mesh: { shape: 'editavel', geo: Rune.PEIXE_GEO, color: '#de8055', estilo: 'suave', ondulaPeixe: true, semLuz: true, sombra: false } } }]
      const peixeA = await quadro('webgpu')
      o.time = 1.2
      const peixeB = await quadro('webgpu')
      r.liberar()
      return { ceu: desvio(gl, gpu), nuvensComparacao: desvio(nuvemGL, nuvemA), nuvens: desvio(nuvemA, nuvemB),
        vento: desvio(parada, vento), ventoComparacao: desvio(vento, ventoGL), peixe: desvio(peixeA, peixeB), lote, instancias, erros, png, pngVento }
    })
    if (!valores) {
      console.log('WebGPU indisponível no Chromium. Comparação de céu e vento pulada.')
      return
    }
    const { png, pngVento, ...medidas } = valores
    assert.deepEqual(medidas.erros, [])
    assert.equal(medidas.lote, 1)
    assert.equal(medidas.instancias, 1024)
    assert.ok(medidas.ceu < 2 && medidas.nuvensComparacao < 3 && medidas.nuvens > 1 &&
      medidas.vento > 1 && medidas.ventoComparacao < 2 && medidas.peixe > 0.05, JSON.stringify(medidas))
    if (process.env.RUNE_CAPTURA) {
      await writeFile(process.env.RUNE_CAPTURA + '-nuvens.png', Buffer.from(png.split(',')[1], 'base64'))
      await writeFile(process.env.RUNE_CAPTURA + '-vento.png', Buffer.from(pngVento.split(',')[1], 'base64'))
    }
    console.log('Céu, nuvens em movimento, vento e cauda animada conferidos.', medidas)
  } finally {
    await browser.close()
  }
}
rodar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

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
    await page.route('http://127.0.0.1/particulas-webgpu', rota => rota.fulfill({
      contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><script>' + runtime + '</script>'
    }))
    await page.goto('http://127.0.0.1/particulas-webgpu')
    const medidas = await page.evaluate(async () => {
      if (!await navigator.gpu?.requestAdapter()) return null
      const estado = await RUNE_WEBGPU.iniciar()
      if (!estado) throw new Error('Adaptador encontrado, mas a inicialização do WebGPU falhou')
      const erros = []
      estado.device.addEventListener('uncapturederror', ev => erros.push(ev.error.message))
      const cv = document.createElement('canvas')
      cv.width = 180
      cv.height = 128
      const r = new Rune.R3D.Renderer(cv)
      const luz = { x: 0, y: 1, z: 0.7, c: { light: { tipo: 'ponto', power: 2, color: '#ffffff', range: 7, sombra: false } } }
      const o = {
        scene: { bg: '#121421', ambient: '#d0becf', sun: { power: 0 } },
        cam: { eye: [0, 1.8, 5], target: [0, 0.5, 0] }, time: 0.4,
        ents: [luz], parts: [], look: Rune.partLook
      }
      const desenhar = async modo => {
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
      const valor = (a, b) => a.reduce((n, v, i) => n + Math.abs(v - b[i]), 0)
      const part = (k, x, y = 0.5, z = 0) => ({ k, x, y, z, s: 0.8, seed: 0.01, age: 0.48, life: 4 })
      const emissor = (k, list, aneis = []) => [{ c: { particles: { preset: k, alpha: 1 } } }, { list, aneis }]
      const fundo = await desenhar('webgpu')
      const efeitos = {}
      for (const [k, x] of [['vagalumes', -1.15], ['petalas', -0.45], ['folhas', 0.45], ['poeiraFeixe', 1.15]]) {
        const p = part(k, x)
        o.parts = [emissor(k, [p], k === 'petalas' ? [{ x, y: -0.05, z: 0, t: 0.35 }] : [])]
        if (k === 'poeiraFeixe') {
          const semFeixe = valor(await desenhar('webgpu'), fundo)
          luz.c.light.raios = 1
          o.parts = []
          const base = await desenhar('webgpu')
          o.parts = [emissor(k, [p])]
          const comFeixe = valor(await desenhar('webgpu'), base)
          efeitos[k] = { semFeixe, comFeixe }
          luz.c.light.raios = 0
        } else {
          const gl = await desenhar('webgl2')
          const gpu = await desenhar('webgpu')
          p.age += 0.7
          p.y += 0.2
          efeitos[k] = { imagem: valor(gpu, fundo), movimento: valor(await desenhar('webgpu'), gpu), diferenca: valor(gpu, gl) }
        }
      }
      luz.c.light.raios = 1
      o.parts = ['vagalumes', 'petalas', 'folhas', 'poeiraFeixe'].map((k, i) => emissor(k, [part(k, (i - 1.5) * 0.78)]))
      await desenhar('webgpu')
      const png = (await r.capturar()).toDataURL()
      luz.c.light.raios = 0
      const lista = Array.from({ length: 12000 }, (_, i) => part('vagalumes', i < 384 ? (i % 24 - 11.5) * 0.12 : 140,
        i < 384 ? 0.15 + Math.floor(i / 24) * 0.07 : 1))
      o.parts = [emissor('vagalumes', lista)]
      await desenhar('webgpu')
      const { particulas } = r.gpu
      const leitura = estado.device.createBuffer({ size: 16, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
      const cmd = estado.device.createCommandEncoder()
      cmd.copyBufferToBuffer(particulas.comando, 0, leitura, 0, 16)
      estado.device.queue.submit([cmd.finish()])
      await leitura.mapAsync(GPUMapMode.READ)
      const comando = Array.from(new Uint32Array(leitura.getMappedRange()))
      leitura.unmap()
      leitura.destroy()
      const n = particulas.quantidade
      r.liberar()
      return { efeitos, comando, n, erros, png }
    })
    if (!medidas) {
      console.log('WebGPU indisponível no Chromium. Comparação de partículas pulada.')
      return
    }
    const { efeitos, comando, n, erros, png } = medidas
    assert.deepEqual(erros, [])
    assert.equal(n, 12000)
    assert.deepEqual(comando, [6, 384, 0, 0])
    for (const k of ['vagalumes', 'petalas', 'folhas']) {
      const e = efeitos[k]
      assert.ok(e.imagem > 120 && e.movimento > 120 && e.diferenca < e.imagem * 0.4, JSON.stringify({ k, ...e }))
    }
    assert.equal(efeitos.poeiraFeixe.semFeixe, 0)
    assert.ok(efeitos.poeiraFeixe.comFeixe > 40, JSON.stringify(efeitos.poeiraFeixe))
    if (process.env.RUNE_CAPTURA) await writeFile(process.env.RUNE_CAPTURA, Buffer.from(png.split(',')[1], 'base64'))
    console.log('Partículas WebGPU: quatro presets e recorte de 12.000 instâncias para', comando[1], efeitos)
  } finally {
    await browser.close()
  }
}
testar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

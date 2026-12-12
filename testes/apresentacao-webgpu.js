const assert = require('node:assert/strict')
const { readFile } = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('playwright')

async function testar () {
  const browser = await chromium.launch({ args: [
    '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader',
    '--enable-features=Vulkan', '--use-vulkan=swiftshader'
  ] })
  try {
    const page = await browser.newPage({ deviceScaleFactor: 2 })
    const html = await readFile(path.join(__dirname, '..', 'dist', 'rune-engine.html'), 'utf8')
    const [, runtime] = /<script id="rune-runtime">([\s\S]*?)<\/script>/.exec(html)
    await page.route('http://127.0.0.1/apresentacao', rota => rota.fulfill({
      contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><script>' + runtime + '</script>'
    }))
    await page.goto('http://127.0.0.1/apresentacao')
    const resultado = await page.evaluate(async () => {
      const estado = await RUNE_WEBGPU.iniciar()
      if (!estado) throw new Error('SwiftShader WebGPU indisponível')
      const erros = []
      estado.device.addEventListener('uncapturederror', ev => erros.push(ev.error.message))
      const chamadas = { copia: 0, mapa: 0, envio: 0 }
      const observar = (proto, nome, chave) => {
        const anterior = proto[nome]
        proto[nome] = function (...args) {
          chamadas[chave]++
          return anterior.apply(this, args)
        }
      }
      const cv = document.createElement('canvas')
      document.body.append(cv)
      cv.width = 320
      cv.height = 240
      cv.style.width = '160px'
      cv.style.height = '120px'
      const r = new Rune.R3D.Renderer(cv)
      const cubo = Rune.newEntity('Cubo', '3d')
      cubo.y = 0.5
      cubo.solido = true
      cubo.c.mesh = { shape: 'cube', color: '#843ca9', semLuz: true, sombra: false }
      const camera = Rune.newEntity('Câmera', '3d')
      camera.c.camera = { fov: 45 }
      camera.x = 2
      const o = {
        scene: { bg: '#291b59' }, cam: { eye: [4, 3, 6], target: [0, 0.5, 0] },
        ents: [cubo, camera], editor: true, grid: true, hitboxes: true,
        hitBox: () => ({ x: [-0.5, 0.5], y: [0, 1], z: [-0.5, 0.5] })
      }
      Rune.R3D.opc.backend = 'webgpu'
      r.render(o)
      const estadoInicial = r.backend
      const pixels = async () => (await r.capturar()).getContext('2d').getImageData(0, 0, cv.width, cv.height).data
      const semSelecao = await pixels()
      observar(GPUCommandEncoder.prototype, 'copyTextureToBuffer', 'copia')
      observar(GPUBuffer.prototype, 'mapAsync', 'mapa')
      observar(WebGL2RenderingContext.prototype, 'texImage2D', 'envio')
      o.sel = [cubo.id]
      for (const _ of Array.from({ length: 4 })) {
        r.render(o)
        await new Promise(requestAnimationFrame)
      }
      const depoisSelecao = r.backend
      const canvas = r.canvasAtual
      const vivo = canvas.previousSibling === cv && cv.style.visibility === 'hidden' && canvas.style.visibility !== 'hidden'
      const mesmoTamanho = canvas.width === cv.width && canvas.height === cv.height &&
        canvas.getBoundingClientRect().width === cv.getBoundingClientRect().width
      const normal = { ...chamadas }
      await new Promise(requestAnimationFrame)
      const comSelecao = await pixels()
      const diferenca = comSelecao.reduce((n, v, i) => n + (v !== semSelecao[i] ? 1 : 0), 0)
      const canto = Array.from(comSelecao.slice(0, 4))
      const captura = { ...chamadas }
      cv.width = 424
      cv.height = 256
      r.render(o)
      const redim = [canvas.width, canvas.height]
      r.render({ ...o, transparent: true })
      const reserva = r.backend
      const reservaVisivel = r.canvasAtual === cv && cv.style.visibility !== 'hidden' && canvas.style.visibility === 'hidden'
      r.render(o)
      const retorno = r.backend
      await estado.device.queue.onSubmittedWorkDone()
      r.liberar()
      return { estadoInicial, depoisSelecao, vivo, mesmoTamanho, normal, captura, diferenca, canto, redim, reserva, reservaVisivel, retorno, erros }
    })
    assert.deepEqual(resultado.erros, [])
    assert.equal(resultado.estadoInicial, 'webgpu')
    assert.equal(resultado.depoisSelecao, 'webgpu')
    assert.ok(resultado.vivo && resultado.mesmoTamanho && resultado.reservaVisivel)
    assert.deepEqual(resultado.normal, { copia: 0, mapa: 0, envio: 0 })
    assert.deepEqual(resultado.captura, { copia: 1, mapa: 1, envio: 0 })
    assert.ok(resultado.diferenca > 50)
    assert.deepEqual(resultado.canto, [41, 27, 89, 255])
    assert.deepEqual(resultado.redim, [424, 256])
    assert.equal(resultado.reserva, 'webgl2')
    assert.equal(resultado.retorno, 'webgpu')
    console.log('Canvas WebGPU, guias, DPR, troca de backend e captura sob demanda:', resultado)
  } finally {
    await browser.close()
  }
}

testar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

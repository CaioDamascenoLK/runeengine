const assert = require('node:assert/strict')
const { readFile, writeFile } = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('playwright')

async function testar () {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader'] })
  try {
    const page = await browser.newPage()
    const html = await readFile(path.join(__dirname, '..', 'dist', 'rune-engine.html'), 'utf8')
    const modelo = (await readFile(path.join(__dirname, 'assets', 'braco.glb'))).toString('base64')
    const [, runtime] = /<script id="rune-runtime">([\s\S]*?)<\/script>/.exec(html)
    await page.route('http://127.0.0.1/esqueleto-webgpu', rota => rota.fulfill({
      contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><script>' + runtime + '</script>'
    }))
    await page.goto('http://127.0.0.1/esqueleto-webgpu')
    const resultado = await page.evaluate(async modelo => {
      if (!await navigator.gpu?.requestAdapter()) return null
      const estado = await RUNE_WEBGPU.iniciar()
      if (!estado) throw new Error('Adaptador encontrado, mas a inicialização do WebGPU falhou')
      const erros = []
      estado.device.addEventListener('uncapturederror', e => erros.push(e.error.message))
      const geo = R3D.parseGLB(Uint8Array.from(atob(modelo), c => c.charCodeAt(0)), null)
      const cv = document.createElement('canvas')
      cv.width = 180
      cv.height = 150
      const r = new R3D.Renderer(cv)
      const figura = document.createElement('canvas')
      figura.width = figura.height = 8
      const pincel = figura.getContext('2d')
      pincel.fillStyle = '#98dacc'
      pincel.fillRect(0, 0, 8, 8)
      const e = { id: 'braço', x: 0, y: 0, z: 0, sx: 1, sy: 1, sz: 1, c: { mesh: { shape: 'model', model: 'braco', estilo: 'suave', color: '#fff', semLuz: true } } }
      const assets = { model: { braco: geo }, img: { img: { frames: [figura] } }, meta: { braco: { mats: { xadrez: { tex: 'img', color: '#eb98f0' } } } } }
      const o = { cam: { eye: [2, 2, 4], target: [0.15, 1, 0] }, scene: { bg: '#21192e', ambient: '#555', sun: { power: 0 } }, ents: [e], assets, skins: new Map() }
      const anim = geo.anims[0]
      const ossos = geo.bones
      const desenhar = async modo => {
        R3D.opc.backend = modo
        r.render(o)
        if (r.backend !== modo) throw new Error('Esperava ' + modo + ' e obtive ' + r.backend)
        const foto = await r.capturar()
        const origem = foto.getContext('2d').getImageData(0, 0, cv.width, cv.height).data
        const v = new Uint8Array(origem.length)
        const linha = cv.width * 4
        let y = 0
        while (y < cv.height) {
          v.set(origem.subarray(y * linha, (y + 1) * linha), (cv.height - 1 - y) * linha)
          y++
        }
        return { v, png: (await r.capturar()).toDataURL() }
      }
      const pose = (t, stamp) => o.skins.set(e, { ossos, mats: R3D.SK.mats(ossos, R3D.SK.sample(anim, t, false)), stamp })
      pose(0, 1)
      const inicio = (await desenhar('webgpu')).v
      pose(0.62, 2)
      const gpu = await desenhar('webgpu')
      const { p, n } = r.gpu.esqueleto.instancias.get(e).g
      const bytes = geo.p.byteLength
      const leitura = estado.device.createBuffer({ size: bytes * 2, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
      const cmd = estado.device.createCommandEncoder()
      cmd.copyBufferToBuffer(p, 0, leitura, 0, bytes)
      cmd.copyBufferToBuffer(n, 0, leitura, bytes, bytes)
      estado.device.queue.submit([cmd.finish()])
      await leitura.mapAsync(GPUMapMode.READ)
      const v = new Float32Array(leitura.getMappedRange())
      const pesos = r.pesosEsqueleto(geo, ossos, R3D.SK.sig(ossos))
      const cpu = { p: new Float32Array(geo.p.length), n: new Float32Array(geo.n.length), sm: new Float32Array(geo.sm.length) }
      R3D.SK.apply(geo, pesos.J, pesos.W, o.skins.get(e).mats, cpu)
      const posicao = cpu.p.reduce((max, f, i) => Math.max(max, Math.abs(f - v[i])), 0)
      const normal = cpu.n.reduce((max, f, i) => Math.max(max, Math.abs(f - v[geo.p.length + i])), 0)
      leitura.unmap()
      leitura.destroy()
      const gl = await desenhar('webgl2')
      const erroImagem = gpu.v.reduce((s, f, i) => s + Math.abs(f - gl.v[i]), 0) / gpu.v.length
      const pixelsMudaram = gpu.v.reduce((s, f, i) => s + Number(i % 4 === 0 && Math.abs(f - inicio[i]) > 10), 0)
      assets.meta.braco.mats.xadrez.nrm = 'img'
      R3D.opc.backend = 'webgpu'
      r.render(o)
      const reserva = r.backend
      delete assets.meta.braco.mats.xadrez.nrm
      o.ents = []
      o.skins.clear()
      await desenhar('webgpu')
      const memoria = r.gpu.esqueleto.bases.size + r.gpu.esqueleto.instancias.size
      r.liberar()
      return { posicao, normal, erroImagem, pixelsMudaram, memoria, reserva, erros, gpu: gpu.png, gl: gl.png }
    }, modelo)
    if (!resultado) {
      console.log('WebGPU indisponível no Chromium. Comparação de esqueletos pulada.')
      return
    }
    const { posicao, normal, erroImagem, pixelsMudaram, memoria, erros } = resultado
    assert.deepEqual(erros, [])
    assert.ok(posicao < 0.00001 && normal < 0.00001, JSON.stringify({ posicao, normal }))
    assert.ok(erroImagem < 4 && pixelsMudaram > 80, JSON.stringify({ erroImagem, pixelsMudaram }))
    assert.equal(memoria, 0)
    assert.equal(resultado.reserva, 'webgl2')
    if (process.env.RUNE_CAPTURA) for (const modo of ['gl', 'gpu']) {
      await writeFile(process.env.RUNE_CAPTURA + '-' + modo + '.png', Buffer.from(resultado[modo].split(',')[1], 'base64'))
    }
    console.log('Esqueleto WebGPU: GLB animado, posições, normais e pintura conferidos.', { posicao, normal, erroImagem, pixelsMudaram })
  } finally {
    await browser.close()
  }
}
testar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

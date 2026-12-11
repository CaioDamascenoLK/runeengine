const assert = require('node:assert/strict')
const { readFile, writeFile } = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('playwright')

async function rodar () {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader'] })
  try {
    const page = await browser.newPage()
    const html = await readFile(path.join(__dirname, '..', 'dist', 'rune-engine.html'), 'utf8')
    await page.route('http://127.0.0.1/rune-teste', rota => rota.fulfill({
      contentType: 'text/html',
      body: html.replace(/\nboot\(\)\n<\/script>/, '\n</script>')
    }))
    await page.goto('http://127.0.0.1/rune-teste')
    const r = await page.evaluate(async () => {
      const adapter = await navigator.gpu?.requestAdapter()
      const estado = adapter ? await RUNE_WEBGPU.iniciar() : null
      const cv = document.createElement('canvas')
      cv.width = 240
      cv.height = 160
      const r = new R.R3D.Renderer(cv)
      const e = (id, x, y, cor, shape) => ({
        id, x, y, z: 0, sx: 1, sy: 1, sz: 1,
        c: { mesh: { shape, color: cor, estilo: 'suave', sombra: false } }
      })
      const a = [e('um', -1, 0.5, '#ce4939', 'cube'), e('dois', 1, 0.4, '#2edfa5', 'cube')]
      const luz = { id: 'luz', x: 0, y: 2, z: 2, c: { light: { tipo: 'ponto', color: '#ffffff', range: 7, power: 0.65, sombra: false } } }
      const o = {
        ents: a.concat(luz),
        cam: { eye: [2, 2, 6], target: [0, 0.4, 0], fov: 48 },
        scene: { bg: '#181222', ambient: '#424047', sun: { power: 0.65 } }
      }
      const pixels = () => {
        const v = new Uint8Array(cv.width * cv.height * 4)
        r.gl.readPixels(0, 0, cv.width, cv.height, r.gl.RGBA, r.gl.UNSIGNED_BYTE, v)
        return v
      }
      const erros = []
      R.R3D.opc.backend = 'webgl2'
      r.render(o)
      const gl = pixels()
      const glPng = cv.toDataURL()
      R.R3D.opc.backend = 'webgpu'
      if (!estado) {
        r.render(o)
        return { adapter: !!adapter, backend: r.backend }
      }
      estado.device.addEventListener('uncapturederror', ev => erros.push(ev.error.message))
      const renderGPU = async op => {
        r.render(op)
        await r.gpu?.pendente
        r.render(op)
      }
      await renderGPU(o)
      const gpuBackend = r.backend
      const gpu = pixels()
      const gpuPng = cv.toDataURL()
      const lotes = r.gpu?.contagemLotes
      let diff = 0
      let mudou = 0
      for (let i = 0; i < gl.length; i++) {
        if (i % 4 < 3) diff += Math.abs(gl[i] - gpu[i])
        if (i % 4 === 0 && gpu[i] >= 40) mudou++
      }
      const piso = e('piso', 0, -0.05, '#cccccc', 'plane')
      piso.sx = 6
      piso.sz = 6
      const sol = { id: 'sol', x: 1, y: 3, z: 2, rx: -65, ry: 30, c: { light: { tipo: 'sol', color: '#fff8eb', power: 1, sombra: true } } }
      const s = { ...o, ents: [piso, ...a, sol], scene: { ...o.scene, sun: { power: 0 } } }
      a[0].c.mesh.sombra = true
      await renderGPU(s)
      const comSombra = pixels()
      a[0].c.mesh.sombra = false
      await r.gpu?.pendente
      await renderGPU(s)
      const semSombra = pixels()
      const sombra = comSombra.reduce((n, p, i) => n + (p + 12 < semSombra[i] ? 1 : 0), 0)
      o.ents[0].c.mesh.alpha = 0.5
      r.render(o)
      const fallback = r.backend
      await r.gpu?.pendente
      r.liberar()
      const medidas = await BENCH.medirOpacos()
      let recorte = null
      if (estado.recorte) {
        const c = { ...o, ents: Array.from({ length: 256 }, (_, i) => {
          const obj = e('peça-' + i, i % 128 < 18 ? (i % 18) / 10 - 0.85 : 90 + i, i >= 128 ? -0.48 : 0.48, '#a099da', i < 128 ? 'cube' : 'sphere')
          obj.sx = obj.sy = obj.sz = 0.18
          return obj
        }) }
        const outro = new R.R3D.Renderer(cv.cloneNode())
        outro.render(c)
        await outro.gpu?.pendente
        const gpu = outro.gpu
        const b = estado.device.createBuffer({ size: 32, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST })
        const cmd = estado.device.createCommandEncoder()
        cmd.copyBufferToBuffer(gpu.comandos, 0, b, 0, 32)
        estado.device.queue.submit([cmd.finish()])
        await b.mapAsync(GPUMapMode.READ)
        const indiretos = Array.from(new Uint32Array(b.getMappedRange()))
        b.unmap()
        b.destroy()
        const cortado = gpu.quadro.pixels.slice()
        c.semFrustum = true
        outro.render(c)
        await gpu.pendente
        const direto = gpu.quadro.pixels
        const diff = cortado.reduce((n, v, i) => n + Math.abs(v - direto[i]), 0) / cortado.length
        outro.liberar()
        recorte = { indiretos, diff }
      }
      return { medidas, recorte, adapter: true, gpuBackend, fallback, lotes, diff: diff / (cv.width * cv.height * 3), mudou, sombra, erros, glPng, gpuPng }
    })
    if (!r.adapter) {
      assert.equal(r.backend, 'webgl2')
      console.log('WebGPU indisponível no Chromium. Reserva WebGL2 conferida. Comparação visual pulada.')
      return
    }
    assert.equal(r.gpuBackend, 'webgpu', JSON.stringify(r.erros))
    assert.equal(r.fallback, 'webgl2')
    assert.equal(r.lotes, 1)
    assert.ok(r.medidas.webgl2 > 0 && r.medidas.webgpu > 0)
    assert.ok(r.mudou > 400, 'a imagem contém as malhas')
    assert.ok(r.diff < 11, 'diferença média entre os renderizadores: ' + r.diff)
    assert.ok(r.sombra > 60, 'o passe de profundidade precisa produzir uma sombra')
    assert.deepEqual(r.erros, [])
    if (r.recorte) {
      assert.deepEqual([r.recorte.indiretos[1], r.recorte.indiretos[5], r.recorte.indiretos[7]], [18, 18, 128])
      assert.ok(r.recorte.diff < 0.5, 'o recorte preserva a imagem')
      console.log('Compute: 36 de 256 instâncias visíveis em dois lotes. Diferença:', r.recorte.diff)
    } else console.log('Desenho indireto indisponível. O caminho de desenho direto foi verificado.')
    for (const [nome, data] of [['webgl2', r.glPng], ['webgpu', r.gpuPng]]) {
      if (process.env.RUNE_CAPTURA) await writeFile(process.env.RUNE_CAPTURA + '-' + nome + '.png', Buffer.from(data.split(',')[1], 'base64'))
    }
    console.log('WebGPU: instâncias, luz pontual, sombra solar e reserva. Diferença média RGB:', r.diff)
  } finally {
    await browser.close()
  }
}
rodar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

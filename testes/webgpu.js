const assert = require('node:assert/strict')
const { readFile, writeFile } = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('playwright')

async function rodar () {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader'] })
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
      const pixels = async (render = r) => {
        const foto = await render.capturar()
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
      const erros = []
      R.R3D.opc.backend = 'webgl2'
      r.render(o)
      const gl = await pixels()
      const glPng = (await r.capturar()).toDataURL()
      R.R3D.opc.backend = 'webgpu'
      if (!estado) {
        r.render(o)
        return { adapter: !!adapter, backend: r.backend }
      }
      estado.device.addEventListener('uncapturederror', ev => erros.push(ev.error.message))
      const renderGPU = async op => {
        r.render(op)
      }
      await renderGPU(o)
      const gpuBackend = r.backend
      const gpu = await pixels()
      const gpuPng = (await r.capturar()).toDataURL()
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
      const comSombra = await pixels()
      a[0].c.mesh.sombra = false
      await renderGPU(s)
      const semSombra = await pixels()
      const sombra = comSombra.reduce((n, p, i) => n + (p + 12 < semSombra[i] ? 1 : 0), 0)
      const img = document.createElement('canvas')
      img.width = img.height = 64
      const ctx = img.getContext('2d')
      ctx.fillStyle = '#fc5030'
      ctx.fillRect(0, 0, 64, 32)
      ctx.fillStyle = '#51fa70'
      ctx.fillRect(0, 32, 32, 32)
      const quad = e('quad', 0, 0, '#ffffff', 'cube')
      quad.sz = 0.05
      Object.assign(quad.c.mesh, { tex: 'pintura', quadro: 1, semLuz: true, texModo: 'esticar' })
      quad.c.shader = { wgsl: 'saida.cor = imagem.rgb * 0.65;', glsl: 'saida.cor = imagem.rgb * 0.65;' }
      const depois = e('depois', 0, 0, '#174ccf', 'cube')
      depois.sz = 0.05
      depois.z = -0.18
      Object.assign(depois.c.mesh, { semLuz: true, alpha: 0.4, sombra: false })
      const pintura = { ...o, ents: [quad, depois], assets: { img: { pintura: { frames: [img.cloneNode(), img] } } },
        cam: { eye: [0, 0, 4], target: [0, 0, 0], fov: 35 } }
      await RUNE_WEBGPU.validarMaterial(quad.c.shader.wgsl)
      const comparar = async () => {
        R.R3D.opc.backend = 'webgl2'
        r.render(pintura)
        const a = await pixels()
        const glPng = (await r.capturar()).toDataURL()
        R.R3D.opc.backend = 'webgpu'
        await renderGPU(pintura)
        const b = await pixels()
        const quadrantes = [[105, 100], [105, 60], [135, 60]].map(([x, y]) => (y * cv.width + x) * 4)
        const amostras = quadrantes.map(i => Array.from(b.slice(i, i + 3)))
        const desvio = Math.max(...quadrantes.flatMap(i => [0, 1, 2].map(k => Math.abs(a[i + k] - b[i + k]))))
        return { amostras, desvio, backend: r.backend, glPng, gpuPng: (await r.capturar()).toDataURL() }
      }
      const opaca = await comparar()
      depois.z = 0.18
      quad.c.mesh.alpha = 0.5
      quad.c.mesh.texAlfa = 'suave'
      pintura.ents.reverse()
      const suave = await comparar()
      quad.c.mesh.texAlfa = 'somar'
      const aditiva = await comparar()
      r.render({ ...o, scene: { ...o.scene, oclusao: true } })
      const fallback = r.backend
      r.liberar()
      const medidas = await BENCH.medirOpacos()
      let recorte = null
      if (estado.recorte) {
        const c = { ...o, ents: Array.from({ length: 256 }, (_, i) => {
          const obj = e('peça-' + i, i % 128 < 18 ? (i % 18) / 10 - 0.85 : 90 + i, i >= 128 ? -0.48 : 0.48, '#a099da', i < 128 ? 'cube' : 'sphere')
          obj.sx = obj.sy = obj.sz = 0.18
          return obj
        }).concat(depois) }
        const outro = new R.R3D.Renderer(cv.cloneNode())
        outro.render(c)
        const gpu = outro.gpu
        const b = estado.device.createBuffer({ size: 32, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST })
        const cmd = estado.device.createCommandEncoder()
        cmd.copyBufferToBuffer(gpu.comandos, 0, b, 0, 32)
        estado.device.queue.submit([cmd.finish()])
        await b.mapAsync(GPUMapMode.READ)
        const indiretos = Array.from(new Uint32Array(b.getMappedRange()))
        b.unmap()
        b.destroy()
        const cortado = await pixels(outro)
        c.semFrustum = true
        outro.render(c)
        const direto = await pixels(outro)
        const diff = cortado.reduce((n, v, i) => n + Math.abs(v - direto[i]), 0) / cortado.length
        outro.liberar()
        recorte = { indiretos, diff }
        const p = { ...o, scene: { ...o.scene, lodAdaptativo: true }, cam: { eye: [0, 0, 5], target: [0, 0, 0], fov: 48 },
          ents: [[-1.2, 0], [0, -7], [8, -40], [100, 0]].map(([x, z], i) => ({ ...e('lod-' + i, x, 0, '#c8e4dd', 'sphere'), z })) }
        const lodRenderer = new R.R3D.Renderer(cv.cloneNode())
        lodRenderer.render(p)
        const leituraLOD = estado.device.createBuffer({ size: 48, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST })
        const leituraCmd = estado.device.createCommandEncoder()
        leituraCmd.copyBufferToBuffer(lodRenderer.gpu.comandos, 0, leituraLOD, 0, 48)
        estado.device.queue.submit([leituraCmd.finish()])
        await leituraLOD.mapAsync(GPUMapMode.READ)
        const lod = Array.from(new Uint32Array(leituraLOD.getMappedRange()))
        leituraLOD.unmap()
        leituraLOD.destroy()
        lodRenderer.liberar()
        recorte.lod = lod
      }
      return { medidas, recorte, adapter: true, gpuBackend, fallback, lotes, diff: diff / (cv.width * cv.height * 3), mudou, sombra, erros, glPng, gpuPng, texturas: [opaca, suave, aditiva] }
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
    for (const { backend, desvio, amostras } of r.texturas) {
      assert.equal(backend, 'webgpu')
      assert.ok(desvio <= 4, JSON.stringify({ desvio, amostras }))
    }
    const [opaca, suave, aditiva] = r.texturas.map(x => x.amostras)
    assert.ok(opaca[0][0] > 130 && opaca[1][1] > 130 && opaca[2][2] > opaca[2][0], JSON.stringify(opaca))
    assert.ok(opaca[0][0] > suave[0][0] && aditiva[0][0] > suave[0][0])
    if (process.env.RUNE_CAPTURA) {
      for (const [i, { glPng, gpuPng }] of r.texturas.entries()) for (const [nome, data] of [['webgl2', glPng], ['webgpu', gpuPng]]) {
        await writeFile(`${process.env.RUNE_CAPTURA}-material-${i}-${nome}.png`, Buffer.from(data.split(',')[1], 'base64'))
      }
    }
    if (r.recorte) {
      assert.deepEqual([r.recorte.indiretos[1], r.recorte.indiretos[5], r.recorte.indiretos[7]], [18, 18, 128])
      assert.ok(r.recorte.diff < 0.5, 'o recorte preserva a imagem')
      console.log('Compute: 36 de 256 instâncias visíveis em dois lotes. Diferença:', r.recorte.diff)
      const lod = r.recorte.lod
      assert.deepEqual([lod[1], lod[5], lod[9]], [1, 1, 1])
      assert.ok(lod[0] > lod[4] && lod[4] > lod[8], JSON.stringify(lod))
      console.log('LOD WebGPU: uma esfera em cada nível. Vértices:', [lod[0], lod[4], lod[8]])
    } else console.log('Desenho indireto indisponível. O caminho de desenho direto foi verificado.')
    for (const [nome, data] of [['webgl2', r.glPng], ['webgpu', r.gpuPng]]) {
      if (process.env.RUNE_CAPTURA) await writeFile(process.env.RUNE_CAPTURA + '-' + nome + '.png', Buffer.from(data.split(',')[1], 'base64'))
    }
    console.log('WebGPU: instâncias, luz pontual, sombra solar e reserva. Diferença média RGB:', r.diff)
    console.log('Materiais texturizados: recorte, transparência suave e aditiva. Maior desvio nas amostras RGB:', Math.max(...r.texturas.map(t => t.desvio)))
  } finally {
    await browser.close()
  }
}
rodar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

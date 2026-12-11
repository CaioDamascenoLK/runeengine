const assert = require('node:assert/strict')
const { readFile } = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('playwright')

async function testar () {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader'] })
  try {
    const page = await browser.newPage()
    const html = await readFile(path.join(__dirname, '..', 'dist', 'rune-engine.html'), 'utf8')
    await page.route('http://127.0.0.1/material', rota => rota.fulfill({
      contentType: 'text/html',
      body: html.replace(/\nboot\(\)\n<\/script>/, '\n</script>')
    }))
    await page.goto('http://127.0.0.1/material')
    const dados = await page.evaluate(async () => {
      const cv = document.createElement('canvas')
      cv.width = cv.height = 96
      const r = new R.R3D.Renderer(cv)
      const cena = {
        scene: { bg: '#111111', sun: { power: 0 }, ambient: '#202020' },
        cam: { eye: [0, 0, 4], target: [0, 0, 0] },
        time: 2, ents: [{ id: 'peca', x: 0, y: 0, z: 0, sx: 1, sy: 1, sz: 1,
          c: { mesh: { shape: 'cube', color: '#fff', estilo: 'suave' }, shader: { preset: 'livre',
            glsl: 'saida.cor = vec3(0.1, 0.4, 0.1); saida.emissao = vec3(0.0, tempo * 0.05, 0.0);',
            wgsl: 'saida.cor = vec3f(0.1, 0.4, 0.1); saida.emissao = vec3f(0.0, tempo * 0.05, 0.0);' } } }]
      }
      const pixel = () => {
        const px = new Uint8Array(4)
        r.gl.readPixels(48, 48, 1, 1, r.gl.RGBA, r.gl.UNSIGNED_BYTE, px)
        return Array.from(px)
      }
      R.R3D.opc.backend = 'webgl2'
      r.render(cena)
      const gl = pixel()
      const e = cena.ents[0]
      const glErros = Object.keys(SHADER_PRESETS).map(preset => r.validarMaterial(shaderFonte({ preset }, 'glsl')))
      const glInvalido = r.validarMaterial('isto nao e GLSL;')
      const sonde = await navigator.gpu?.requestAdapter()
      if (!sonde) return { gl, glErros, glInvalido, gpu: null }
      const dev = await RUNE_WEBGPU.iniciar()
      if (!dev) throw new Error('Adaptador encontrado, mas o renderizador WebGPU falhou.')
      const errosGPU = []
      dev.device.addEventListener('uncapturederror', ev => errosGPU.push(ev.error.message))
      const gpuErros = []
      for (const preset of Object.keys(SHADER_PRESETS)) gpuErros.push(await RUNE_WEBGPU.validarMaterial(shaderFonte({ preset }, 'wgsl')))
      const gpuInvalido = await RUNE_WEBGPU.validarMaterial('isto nao e WGSL;')
      await RUNE_WEBGPU.validarMaterial(e.c.shader.wgsl)
      R.R3D.opc.backend = 'webgpu'
      r.render(cena)
      await r.gpu?.pendente
      r.render(cena)
      const gpu = pixel()
      const backend = r.backend
      await r.gpu?.pendente
      r.liberar()
      return { gl, glErros, glInvalido, gpu, backend, gpuErros, gpuInvalido, errosGPU }
    })
    assert.deepEqual(dados.glErros, ['', '', '', '', ''])
    assert.ok(dados.glInvalido)
    assert.ok(dados.gl[1] > 120 && dados.gl[0] < 35, JSON.stringify(dados))
    if (dados.gpu) {
      assert.equal(dados.backend, 'webgpu')
      assert.deepEqual(dados.gpuErros, ['', '', '', '', ''])
      assert.ok(dados.gpuInvalido)
      assert.deepEqual(dados.errosGPU, [])
      assert.ok(dados.gpu.every((v, i) => Math.abs(v - dados.gl[i]) <= 2), JSON.stringify(dados))
    }
    console.log(dados.gpu ? 'Cinco presets, erros e material personalizado conferidos em WebGL2 e WebGPU.' : 'GLSL conferido. Chromium sem adaptador WebGPU.')
  } finally {
    await browser.close()
  }
}
testar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

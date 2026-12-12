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
    const page = await browser.newPage({ viewport: { width: 1080, height: 720 } })
    const erros = []
    page.on('pageerror', err => erros.push(err.message))
    const html = await readFile(path.join(__dirname, '..', 'dist', 'rune-engine.html'), 'utf8')
    await page.route('http://127.0.0.1/jardim-editor', rota => rota.fulfill({
      contentType: 'text/html', body: html.replace('  await START.show()', '').replace('    requestAnimationFrame(loop)\n  },\n  gradeVisivel', '  },\n  gradeVisivel')
    }))
    await page.goto('http://127.0.0.1/jardim-editor')
    const dados = await page.evaluate(async () => {
      const estado = await RUNE_WEBGPU.iniciar()
      if (!estado) throw new Error('SwiftShader WebGPU indisponível')
      const gpuErros = []
      estado.device.addEventListener('uncapturederror', ev => gpuErros.push(ev.error.message))
      const amostra = SAMPLES.find(x => x.id === 'jardim-noturno')
      await openProject(await amostra.build(), { fresh: true })
      R.R3D.opc.backend = 'webgpu'
      const lago = scene().ents.find(e => e.c.agua)
      select(lago.id)
      VIEW.tool = 'hitbox'
      VIEW.grade3d = true
      const enquadramentos = [
        { yaw: 32, pitch: 30, dist: 15, t: [0, 0.5, 0] },
        { yaw: 18, pitch: 8, dist: 8, t: [0, 0.4, -1.1] },
        { yaw: 140, pitch: 12, dist: 12, t: [0, 0.6, -1.1] },
        { yaw: 82, pitch: 29, dist: 24, t: [-0.1, 0.05, -2.2] }
      ]
      const quadros = []
      for (const c of enquadramentos) {
        Object.assign(VIEW.cam3(), c)
        await VIEW.r3?.gpu?.concluido
        VIEW.draw()
        const r = VIEW.r3
        const foto = await r.capturar()
        const p = r.project(lago.x, lago.y, lago.z)
        const amostra = foto.getContext('2d').getImageData(Math.round(p[0]) - 18, Math.round(p[1]) - 12, 36, 24).data
        let azul = 0
        let preto = 0
        let i = 0
        while (i < amostra.length) {
          const [r, g, b] = amostra.subarray(i, i + 3)
          if (b > 65 && b >= r + 12 && g >= r + 6) azul++
          if (r + g + b <= 6) preto++
          i += 4
        }
        quadros.push({ backend: r.backend, azul, preto, canvas: r.canvasAtual !== VIEW.cv3 && r.canvasAtual.parentNode === VIEW.host })
      }
      const filtro = R.newEntity('Prévia de filtro', '3d')
      filtro.c.filtroTela = R.newComp('filtroTela')
      scene().ents.push(filtro)
      select(filtro.id)
      await VIEW.r3.gpu?.concluido
      VIEW.draw()
      const previaFiltro = { vista: VIEW.r3.backend, previa: VIEW.fp3?.backend }
      await estado.device.queue.onSubmittedWorkDone()
      return { quadros, gpuErros, previaFiltro }
    })
    assert.deepEqual(erros, [])
    assert.deepEqual(dados.gpuErros, [])
    assert.deepEqual(dados.previaFiltro, { vista: 'webgpu', previa: 'webgl2' })
    for (const quadro of dados.quadros) {
      assert.equal(quadro.backend, 'webgpu')
      assert.equal(quadro.canvas, true)
      assert.ok(quadro.azul > 120 && quadro.preto < 90, JSON.stringify(dados.quadros))
    }
    if (process.env.RUNE_CAPTURA) await page.screenshot({ path: process.env.RUNE_CAPTURA, animations: 'disabled' })
    console.log('Jardim Noturno no editor com lago, grade, seleção e colisores em quatro ângulos.', dados.quadros)
  } finally {
    await browser.close()
  }
}

testar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

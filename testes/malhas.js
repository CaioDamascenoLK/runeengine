const { chromium } = require('playwright')
const path = require('path')
;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const page = await (await browser.newContext({ viewport: { width: 1200, height: 760 }, locale: 'pt-BR' })).newPage()
  const errs = []
  page.on('pageerror', e => errs.push(e.message))
  await page.goto(require('url').pathToFileURL(path.join(__dirname, '..', 'dist', 'rune-engine.html')).href)
  await page.waitForSelector('#start.on')
  await page.evaluate(() => newProject('3d'))
  await page.waitForSelector('#start', { state: 'hidden' })
  await page.evaluate(() => {
    const s = scene()
    const cam = s.ents.find(e => e.c.camera)
    Object.assign(cam, { x: 0, y: 0, z: 0, rx: 0 })
    s.ents.find(e => e.name === 'Chão').active = false
    refresh('all')
    play()
  })
  await page.waitForTimeout(800)
  const r = await page.evaluate(async () => {
    const G = ED.game
    const a = G.api
    const q = () => new Promise(res => setTimeout(res, 250))
    const cor = () => {
      const c = document.createElement('canvas')
      c.width = G.c3.width
      c.height = G.c3.height
      G.render()
      const g = c.getContext('2d')
      g.drawImage(G.c3, 0, 0)
      return Array.from(g.getImageData(c.width >> 1, c.height >> 1, 1, 1).data.slice(0, 3))
    }
    const out = {}
    out.fundo = cor()
    const cv = document.createElement('canvas')
    cv.width = cv.height = 4
    const g = cv.getContext('2d')
    g.fillStyle = '#ff0000'
    g.fillRect(0, 0, 4, 4)
    const tex = a.textura('t', cv, { nitido: true })
    const p = [-300, -300, 0, 300, -300, 0, 300, 300, 0, -300, -300, 0, 300, 300, 0, -300, 300, 0]
    const id = a.malha('parede', { p, uv: new Float32Array(12) })
    const e = a.novo('Parede', { z: -900 }, { mesh: { shape: 'model', model: id, tex, texModo: 'pintura', color: '#ffffff', semLuz: true, outline: 0, sombra: false } })
    await q()
    out.longe500 = cor()
    a.camera().c.camera.longe = 3000
    out.longe3000 = cor()
    g.fillStyle = '#0000ff'
    g.fillRect(0, 0, 4, 4)
    a.textura('t', cv, { nitido: true })
    out.trocou = cor()
    const m = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 5000, 0, -900, 1])
    a.matriz(e, m)
    out.matriz = [cor(), e.x]
    a.matriz(e, null)
    const s = a.projetar(0, 0, -10)
    const raio = a.raioDaTela(s.x, s.y)
    out.tela = [Math.round(s.x - G.W / 2), Math.round(s.y - G.H / 2), raio.d.map(v => Math.round(v * 1000) / 1000)]
    const mcor = a.malha('colorida', { p: [-1, -1, 0, 1, -1, 0, 0, 1, 0], n: [0, 0, 1, 0, 0, 1, 0, 0, 1], cor: new Uint8Array([255, 0, 0, 255, 0, 0, 255, 0, 0]) })
    out.cor = !!mcor
    const M = new Float32Array(60)
    for (let k = 0; k < 3; k++) { const o = k * 20; M[o] = M[o + 5] = M[o + 10] = M[o + 15] = 1; M[o + 12] = k * 3; M[o + 14] = -8; M[o + 16] = M[o + 17] = M[o + 18] = 1 }
    const c3 = a.novo('Copias', {}, { mesh: { shape: 'model', model: mcor } })
    a.copias(c3, 3, M)
    out.copias = c3.c.mesh.copias ? c3.c.mesh.copias.n : 0
    a.copias(c3, 0, M)
    out.escala = [a.escala3D(0.5), a.escala3D(9), a.escala3D(0.1)]
    a.escala3D(1)
    a.malha('parede', null)
    out.apagou = !G.assets.model[id]
    return out
  })
  const eh = (c, k) => c[k] > 150 && c[(k + 1) % 3] < 90 && c[(k + 2) % 3] < 90
  console.log(JSON.stringify(r))
  console.log('corta em 500', !eh(r.longe500, 0) ? 'OK' : 'FALHOU', '| enxerga a 900', eh(r.longe3000, 0) ? 'OK' : 'FALHOU', '| troca a textura', eh(r.trocou, 2) ? 'OK' : 'FALHOU')
  console.log('matriz', !eh(r.matriz[0], 2) && r.matriz[1] === 5000 ? 'OK' : 'FALHOU', '| tela', r.tela[0] === 0 && r.tela[1] === 0 && r.tela[2][2] === -1 ? 'OK' : 'FALHOU', '| apaga', r.apagou ? 'OK' : 'FALHOU')
  console.log('cor por vertice', r.cor ? 'OK' : 'FALHOU', '| copias', r.copias === 3 ? 'OK' : 'FALHOU ' + r.copias, '| escala', String(r.escala) === '0.5,1,0.3' ? 'OK' : 'FALHOU ' + r.escala)
  console.log('erros', errs.length ? errs.join('\n') : 'nenhum')
  await browser.close()
})()

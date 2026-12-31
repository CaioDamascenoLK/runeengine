const { chromium } = require('playwright')
const path = require('path')
;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const page = await (await browser.newContext({ viewport: { width: 1200, height: 760 }, locale: 'pt-BR' })).newPage()
  const errs = []
  page.on('pageerror', e => errs.push(e.message))
  page.on('console', m => { if (/Rune 3D|GL_INVALID/.test(m.text())) errs.push(m.text().slice(0, 300)) })
  await page.goto(require('url').pathToFileURL(path.join(__dirname, '..', 'dist', 'rune-engine.html')).href)
  await page.waitForSelector('#start.on')
  await page.evaluate(() => newProject('3d'))
  await page.waitForSelector('#start', { state: 'hidden' })
  await page.evaluate(() => {
    const s = scene()
    s.ambient = '#0a0a10'
    for (const e of s.ents) if (e.c.light) e.active = false
    Object.assign(s.ents.find(e => e.c.camera), { x: 0, y: 30, z: 0.1, rx: -90 })
    const chao = s.ents.find(e => e.name === 'Chão')
    Object.assign(chao, { x: 0, y: -0.5, z: 0, sx: 80, sy: 1, sz: 80 })
    chao.c.mesh.color = '#ffffff'
    chao.c.mesh.toon = false
    refresh('all')
    play()
  })
  await page.waitForTimeout(800)
  const r = await page.evaluate(async () => {
    const G = ED.game
    const a = G.api
    const cor = (x, z, y = 0) => {
      const c = document.createElement('canvas')
      c.width = G.c3.width
      c.height = G.c3.height
      G.render()
      const q = G.r3.project(x, y, z)
      const g = c.getContext('2d')
      g.drawImage(G.c3, 0, 0)
      return Array.from(g.getImageData(Math.round(q[0]), Math.round(q[1]), 1, 1).data.slice(0, 3))
    }
    const out = { antes: [cor(0, 0), cor(8, 0)] }
    a.luzes('postes', [{ x: -8, y: 4, z: 0, raio: 9, cor: '#ff4040', forca: 2 }, { x: 8, y: 4, z: 0, raio: 9, cor: '#4060ff', forca: 2 }])
    out.esq = cor(-8, 0)
    out.dir = cor(8, 0)
    out.meio = cor(0, 9)
    a.luzes({ forca: 0 })
    out.apagado = cor(8, 0)
    a.luzes({ forca: 1 })
    a.luzes('postes', null)
    out.tirou = cor(8, 0)
    a.luzes('farol', new Float32Array([0, 3, 0, 14, 2, 2, 2, Math.cos(25 * Math.PI / 180), 1, 0, 0, 0]))
    out.frente = cor(6, 0)
    out.lado = cor(0, 6)
    a.luzes('farol', null)
    const muitas = new Float32Array(4000 * 12)
    for (let i = 0; i < 4000; i++) muitas.set([(i % 80 - 40) * 1.2, 3, (Math.floor(i / 80) - 25) * 1.2, 5, 0.1, 0.1, 0.1, -2, 0, 0, 0, 0], i * 12)
    a.luzes('muitas', muitas)
    G.render()
    const t0 = performance.now()
    for (let i = 0; i < 20; i++) {
      a.luzes('muitas', muitas)
      G.render()
    }
    out.ms = Math.round((performance.now() - t0) / 20)
    out.varias = cor(3, 3)
    out.erro = G.r3.gl.getError()
    a.luzes('muitas', null)
    out.fim = cor(8, 0)
    out.ok = G.r3.luzesOk
    return out
  })
  await page.screenshot({ path: '/tmp/luzes.png' })
  console.log(JSON.stringify(r), errs)
  const claro = c => c[0] + c[1] + c[2]
  const ok = r.ok && claro(r.esq) > claro(r.antes[0]) + 60 && r.esq[0] > r.esq[2] * 1.5 && r.dir[2] > r.dir[0] * 1.5 && claro(r.meio) < claro(r.esq) / 3 && claro(r.apagado) < 60 && claro(r.tirou) < 60 && claro(r.frente) > claro(r.lado) + 40 && claro(r.varias) > 90 && claro(r.fim) < 60 && !r.erro && !errs.length
  console.log(ok ? 'LUZES OK' : 'LUZES FALHOU')
  await browser.close()
  process.exit(ok ? 0 : 1)
})()

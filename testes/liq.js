const { chromium } = require('playwright')
const path = require('path')
const W = ms => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const page = await (await browser.newContext({ viewport: { width: 1300, height: 800 }, locale: 'pt-BR' })).newPage()
  const errs = []
  page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]))
  await page.goto(require('url').pathToFileURL(path.join(__dirname, '..', 'dist', 'rune-engine.html')).href)
  await page.waitForSelector('#start.on')
  await page.evaluate(() => newProject('2d'))
  await page.waitForSelector('#start', { state: 'hidden' })
  await W(300)
  await page.evaluate(() => {
    const s = scene()
    s.bg = '#e9e2d0'
    for (const e of s.ents.slice()) if (!e.c.camera) s.ents.splice(s.ents.indexOf(e), 1)
    const wall = (x, y, w, h) => {
      const e = makeEnt('shape', { x, y })
      Object.assign(e.c.shape, { kind: 'rect', w, h, fill: '#6a5a8a' })
      e.solido = true
    }
    wall(-150, 200, 20, 240)
    wall(150, 200, 20, 240)
    wall(0, 330, 320, 20)
    wall(-420, 320, 260, 20)
    const t = makeEnt('torneira', { x: -60, y: -260 })
    t.c.liquido.forca = 120
    t.rz = -20
    const b = makeEnt('balde', { x: -420, y: 100 })
    b.c.liquido.w = 120
    b.c.liquido.h = 100
    select(null)
  })
  await page.evaluate(() => play())
  await W(3500)
  const perf = await page.evaluate(() => {
    const G = ED.game
    const e = G.ents.find(x => x.c.liquido && x.c.liquido.modo === 'jato')
    const t0 = performance.now()
    for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) G.liqAll(1 / 60)
    return { ms: (performance.now() - t0) / 10, n: G.ents.filter(x => x._lq).map(x => x._lq.n) }
  })
  console.log('2D sim', JSON.stringify(perf))
  await page.screenshot({ path: path.join(__dirname, 'liq-1-2d.png') })
  await page.evaluate(() => stop())
  await page.evaluate(() => {
    ED.dirty = false
    newProject('3d')
  })
  await page.waitForSelector('#start', { state: 'hidden' })
  await W(300)
  await page.evaluate(() => {
    const s = scene()
    const chao = s.ents.find(e => e.name === 'Chão')
    if (chao) chao.solido = true
    const wall = (x, y, z, sx, sy, sz) => {
      const e = makeEnt('cube', { x: 0, y: 0, z: 0 })
      Object.assign(e, { x, y, z, sx, sy, sz })
      e.c.mesh.color = '#c0a080'
      e.c.mesh.alpha = 1
      e.solido = true
    }
    wall(0, 0.5, -1.25, 2.6, 1, 0.1)
    wall(0, 0.5, 1.25, 2.6, 1, 0.1)
    wall(-1.25, 0.5, 0, 0.1, 1, 2.6)
    wall(1.25, 0.25, 0, 0.1, 0.5, 2.6)
    const b = makeEnt('balde', { x: 0, y: 0, z: 0 })
    Object.assign(b, { x: -0.3, y: 1.6, z: 0 })
    b.c.liquido.w = 1.2
    b.c.liquido.h = 0.8
    b.c.liquido.quantidade = 500
    const cam = s.ents.find(e => e.c.camera)
    Object.assign(cam, { x: 3.2, y: 3.2, z: 3.6, rx: -32, ry: 42 })
    select(null)
  })
  await page.evaluate(() => play())
  await W(3500)
  const perf3 = await page.evaluate(() => {
    const G = ED.game
    const t0 = performance.now()
    for (const i of [0, 1, 2, 3, 4]) G.liqAll(1 / 60)
    return { ms: (performance.now() - t0) / 5, n: G.ents.filter(x => x._lq).map(x => x._lq.n) }
  })
  console.log('3D sim', JSON.stringify(perf3))
  await page.screenshot({ path: path.join(__dirname, 'liq-2-3d.png') })
  await page.evaluate(() => stop())
  console.log('errors', errs.length ? errs.join('\n') : 'none')
  await browser.close()
})()

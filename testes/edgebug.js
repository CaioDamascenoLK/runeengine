const { chromium } = require('playwright')
const path = require('path')
const W = ms => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const page = await (await browser.newContext({ viewport: { width: 1200, height: 760 }, locale: 'pt-BR' })).newPage()
  const errs = []
  page.on('pageerror', e => errs.push(e.message))
  await page.goto(require('url').pathToFileURL(path.join(__dirname, '..', 'dist', 'rune-engine.html')).href)
  await page.waitForSelector('#start.on')
  const run = async (mode) => {
    await page.evaluate(m => {
      ED.dirty = false
      newProject(m)
    }, mode)
    await page.waitForSelector('#start', { state: 'hidden' })
    await W(200)
    await page.evaluate((m) => {
      const s = scene()
      const three = m === '3d'
      const plats = []
      const seeds = three ? [[0.37, 0.731, 3.3], [2.1, 0.1 + 0.2, 1.7], [-1.3, 1.1 + 0.07, 2.9]] : [[300, 430.3, 400], [800, 390.7, 300], [1100, 455.1, 250]]
      seeds.forEach(([x, y, w], i) => {
        const p = three ? makeEnt('cube', { x: 0, y: 0, z: 0 }) : makeEnt('shape', { x: 0, y: 0 })
        if (three) Object.assign(p, { name: 'Plat' + i, x: x * 3, y, z: 0, sx: w, sy: 0.33 + i * 0.07, sz: w })
        else {
          Object.assign(p, { name: 'Plat' + i, x, y })
          p.c.shape.w = w
          p.c.shape.h = 37.3
        }
        p.solido = true
        plats.push(p)
      })
      const pl = three ? makeEnt('cube', { x: 0, y: 0, z: 0 }) : makeEnt('shape', { x: 0, y: 0 })
      pl.name = 'Jogador'
      if (three) Object.assign(pl, { x: 0.37 * 3 - 0.9, y: 3, z: 0.13, sx: 0.6, sy: 1.37, sz: 0.6 })
      else {
        Object.assign(pl, { x: 230, y: 300 })
        pl.c.shape.w = 41.3
        pl.c.shape.h = 63.7
      }
      pl.c.body = Object.assign(R.newComp('body'), { kind: 'dyn', gravity: true })
      select(null)
    }, mode)
    await page.evaluate(() => play())
    await W(400)
    const res = await page.evaluate(async (m) => {
      const G = ED.game
      const pl = G.ents.find(e => e.name === 'Jogador')
      const three = m === '3d'
      const log = []
      let jumps = 0
      let lastX = pl.x
      let lastZ = pl.z || 0
      const v = three ? 1.3 : 90
      let dir = 1
      const t0 = performance.now()
      await new Promise(done => {
        const tick = () => {
          const el = performance.now() - t0
          if (el > 6000) {
            done()
            return
          }
          if (pl.x > (three ? 7 : 470)) dir = -1
          if (pl.x < (three ? -5 : 130)) dir = 1
          pl.c.body.vx = v * dir
          if (three) pl.c.body.vz = Math.sin(el / 400) * 0.7
          const dx = Math.abs(pl.x - lastX)
          const dz = Math.abs((pl.z || 0) - lastZ)
          if (dx > v * 0.12 || dz > 0.5) {
            jumps++
            if (log.length < 6) log.push({ t: Math.round(el), from: [lastX, lastZ], to: [pl.x, pl.z || 0], y: pl.y })
          }
          lastX = pl.x
          lastZ = pl.z || 0
          requestAnimationFrame(tick)
        }
        tick()
      })
      return { jumps, log, end: [pl.x, pl.y, pl.z] }
    }, mode)
    await page.evaluate(() => stop())
    return res
  }
  console.log('3D', JSON.stringify(await run('3d')))
  console.log('2D', JSON.stringify(await run('2d')))
  console.log('errors', errs.length ? errs.join('\n') : 'none')
  await browser.close()
})()

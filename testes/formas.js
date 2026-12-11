const { chromium } = require('playwright')
const path = require('path')
const W = ms => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const page = await (await browser.newContext({ viewport: { width: 1200, height: 760 }, locale: 'pt-BR' })).newPage()
  const errs = []
  page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')))
  await page.goto(require('url').pathToFileURL(path.join(__dirname, '..', 'dist', 'rune-engine.html')).href)
  await page.waitForSelector('#start.on')
  await page.evaluate(() => newProject('3d'))
  await page.waitForSelector('#start', { state: 'hidden' })
  await W(300)
  const info = await page.evaluate(() => {
    const s = scene()
    const out = {}
    for (const [k, x] of [['prisma', -3], ['piramide', 3]]) {
      const e = makeEnt(k, { x, y: 1, z: -2 })
      Object.assign(e, { x, y: 1, z: -2, sx: 2, sy: 2, sz: 2 })
      out[k] = { shape: e.c.mesh.shape, color: e.c.mesh.color }
    }
    const r = makeEnt('rampa', { x: 0, y: 1, z: -2 })
    Object.assign(r, { x: 0, y: 1, z: -2, sx: 2, sy: 2, sz: 6 })
    out.rampa = { shape: r.c.mesh.shape, col: r.c.mesh.colisao, solido: r.solido }
    const hero = makeEnt('hero', { x: 0, y: 0.6, z: 3 })
    Object.assign(hero, { x: 0, y: 0.6, z: 3 })
    hero.name = 'Heroi'
    out.hero = Object.keys(hero.c)
    out.hier = document.querySelectorAll('#hier .row, #hier [data-id]').length
    select(r.id)
    return out
  })
  console.log(JSON.stringify(info))
  await W(600)
  await page.screenshot({ path: path.join(__dirname, 'formas-ed.png') })
  const opts = await page.evaluate(() => Array.from(document.querySelectorAll('#insp select option')).map(o => o.textContent).filter(t => /Telhado|Rampa|Pirâmide/.test(t)))
  console.log('opções', JSON.stringify(opts))
  await page.evaluate(() => play())
  await W(1200)
  const y0 = await page.evaluate(() => { const h = ED.game.find('Heroi'); return [h.y, h.z] })
  await page.keyboard.down('ArrowUp')
  let k = 0
  const track = []
  while (k < 12) {
    await W(500)
    track.push(await page.evaluate(() => { const h = ED.game.find('Heroi'); return [+h.y.toFixed(2), +h.z.toFixed(2)] }))
    k++
  }
  await page.keyboard.up('ArrowUp')
  console.log('inicio', JSON.stringify(y0), 'trilha', JSON.stringify(track))
  await page.screenshot({ path: path.join(__dirname, 'formas-play.png') })
  await page.evaluate(() => stop())
  console.log('errors', errs.length ? errs.join('\n') : 'none')
  await browser.close()
})()

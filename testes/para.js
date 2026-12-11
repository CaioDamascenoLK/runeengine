const { chromium } = require('playwright')
const path = require('path')
const W = ms => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const page = await (await browser.newContext({ viewport: { width: 1300, height: 820 }, locale: 'pt-BR' })).newPage()
  const errs = []
  page.on('pageerror', e => errs.push(e.message))
  await page.goto(require('url').pathToFileURL(path.join(__dirname, '..', 'dist', 'rune-engine.html')).href)
  await page.waitForSelector('#start.on')
  await page.evaluate(() => newProject('2d'))
  await page.waitForSelector('#start', { state: 'hidden' })
  await page.evaluate(async () => {
    const cv = document.createElement('canvas'); cv.width = 40; cv.height = 400
    const g = cv.getContext('2d'); g.fillStyle = '#ff2050'; g.fillRect(0, 0, 40, 400)
    const a = { id: R.uid('a'), type: 'image', name: 'faixa', frames: [cv.toDataURL()], fps: 8 }
    ED.P.assets.push(a); await ED.A.add(a)
    const s1 = makeEnt('sprite', { x: 0, y: 0 }, { img: a.id, name: 'fundo' })
    Object.assign(s1, { x: 640, y: 360 })
    s1.c.sprite.parallax = 0.5
    const s2 = makeEnt('sprite', { x: 0, y: 0 }, { img: a.id, name: 'normal' })
    Object.assign(s2, { x: 640, y: 600, sy: 0.3 })
    select(null)
  })
  await page.evaluate(() => play())
  await W(800)
  await page.evaluate(() => { const c = ED.game.ents.find(e => e.c.camera); c.x = 640; c.y = 360; ED.game.cam.x = 640; ED.game.cam.y = 360 })
  await W(800)
  const scan = async () => {
    const b = await page.screenshot({ clip: { x: 253, y: 150, width: 726, height: 405 } })
    return b
  }
  const fs = require('fs')
  fs.writeFileSync(path.join(__dirname, 'para-a.png'), await scan())
  await page.evaluate(() => { const c = ED.game.ents.find(e => e.c.camera); c.x = 1040; ED.game.cam.x = 1040 })
  await W(800)
  fs.writeFileSync(path.join(__dirname, 'para-b.png'), await scan())
  console.log('cam', await page.evaluate(() => [ED.game.cam.x, ED.game.cam.y]))
  console.log('errors', errs.length ? errs.join('\n') : 'none')
  await browser.close()
})()

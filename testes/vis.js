const { chromium } = require('playwright')
const path = require('path')
const W = ms => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const page = await (await browser.newContext({ viewport: { width: 1300, height: 820 }, locale: 'pt-BR' })).newPage()
  const errs = []
  page.on('pageerror', e => errs.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()) })
  await page.goto(require('url').pathToFileURL(path.join(__dirname, '..', 'dist', 'rune-engine.html')).href)
  await page.waitForSelector('#start.on')
  await page.evaluate(() => newProject('3d'))
  await page.waitForSelector('#start', { state: 'hidden' })
  console.log('deriv', await page.evaluate(() => VIEW.r3 && VIEW.r3.der))
  await page.evaluate(() => { window.__imp = new Promise(res => { const inp = document.querySelector('#fileIn'); inp.onchange = async () => res((await importFiles(inp.files)).length) }) })
  const files = ['teste.bsp', 'teste.wad', 'desertrt.tga', 'desertlf.tga', 'desertbk.tga', 'desertft.tga', 'desertup.tga', 'desertdn.tga'].map(f => path.join(__dirname, 'assets', f))
  await page.setInputFiles('#fileIn', files)
  await page.waitForSelector('#modalWrap.on .modal')
  await page.click('#modalWrap .acts .pri')
  await page.evaluate(() => window.__imp)
  await page.evaluate(() => {
    const e = makeEnt('sphere', { x: 0, y: 0, z: 0 })
    Object.assign(e, { x: 2, y: 1.2, z: -1, sx: 0.6, sy: 0.6, sz: 0.6 })
    Object.assign(e.c.mesh, { color: '#ffd27a', glow: 1, toon: false, outline: 0 })
  })
  await page.evaluate(() => play())
  await W(1500)
  const shot = async (name, set) => {
    await page.evaluate(set => {
      const g = ED.game
      const p = g.ents.find(e => e.c.fps)
      p.x = -1.2; p.z = 3.3; p.ry = -25
      const m = g.ents.find(e => e.name === 'teste')
      m.c.mesh.relevo = set.relevo
      g.scene.brilho = set.brilho
    }, set)
    await W(700)
    await page.screenshot({ path: path.join(__dirname, name), clip: { x: 253, y: 150, width: 726, height: 405 } })
  }
  await shot('vis-0-base.png', { relevo: 0, brilho: 0 })
  await shot('vis-1-relevo.png', { relevo: 0.7, brilho: 0 })
  await shot('vis-2-bloom.png', { relevo: 0.7, brilho: 0.9 })
  console.log('errors', errs.length ? errs.join('\n') : 'none')
  await browser.close()
})()

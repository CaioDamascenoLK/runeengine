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
  await page.evaluate(() => newProject('3d'))
  await page.waitForSelector('#start', { state: 'hidden' })
  const clip = { x: 253, y: 124, width: 726, height: 495 }
  for (const m of ['dia', 'tarde', 'noite', 'nublado']) {
    await page.evaluate(m => { const s = scene(); s.ceu = m; const p = R.R3D.SKY[m]; s.ceuTopo = p.top; s.ceuHorizonte = p.hor; select(null); refresh('insp'); VIEW.dirty = true }, m)
    await W(700)
    await page.screenshot({ path: path.join(__dirname, 'sky-' + m + '.png'), clip })
  }
  await page.screenshot({ path: path.join(__dirname, 'sky-insp.png') })
  if (process.argv[2] !== 'bsp') { console.log('errors', errs.length ? errs.join('\n') : 'none'); await browser.close(); return }
  await page.evaluate(() => { const s = scene(); s.ceu = 'cor' })
  await page.evaluate(() => { window.__imp = new Promise(res => { const inp = document.querySelector('#fileIn'); inp.onchange = async () => res((await importFiles(inp.files)).length) }) })
  const files = ['teste.bsp', 'teste.wad', 'desertrt.tga', 'desertlf.tga', 'desertbk.tga', 'desertft.tga', 'desertup.tga', 'desertdn.tga'].map(f => path.join(__dirname, 'assets', f))
  await page.setInputFiles('#fileIn', files)
  await page.waitForSelector('#modalWrap.on .modal')
  await page.click('#modalWrap .acts .pri')
  console.log('made', await page.evaluate(() => window.__imp))
  console.log('scene', await page.evaluate(() => { const s = scene(); const a = ED.P.assets.find(x => x.id === s.ceuImg); return JSON.stringify({ ceu: s.ceu, img: a ? a.name : null, n: ED.P.assets.length, names: ED.P.assets.map(x => x.name) }) }))
  const durl = await page.evaluate(() => { const s = scene(); return ED.P.assets.find(x => x.id === s.ceuImg).frames[0] })
  require('fs').writeFileSync(path.join(__dirname, 'sky-pano.jpg'), Buffer.from(durl.split(',')[1], 'base64'))
  await page.evaluate(() => play())
  await W(1500)
  const look = async (ry, rx, name) => {
    await page.evaluate(([ry, rx]) => { const p = ED.game.ents.find(e => e.c.fps); p.ry = ry; p.rx = rx }, [ry, rx])
    await W(600)
    await page.screenshot({ path: path.join(__dirname, name), clip: { x: 253, y: 150, width: 726, height: 405 } })
  }
  for (const [ry, nm] of [[0, 'n'], [90, 'w'], [180, 's'], [270, 'e']]) await look(ry + 1, -60, 'skyg-' + nm + '.png')
  await look(10, -89, 'skyg-up.png')
  console.log('errors', errs.length ? errs.join('\n') : 'none')
  await browser.close()
})()

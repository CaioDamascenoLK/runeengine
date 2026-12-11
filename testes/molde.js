const { chromium } = require('playwright')
const path = require('path')
const W = ms => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const page = await (await browser.newContext({ viewport: { width: 1300, height: 820 }, locale: 'pt-BR' })).newPage()
  const errs = []
  page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')))
  await page.goto(require('url').pathToFileURL(path.join(__dirname, '..', 'dist', 'rune-engine.html')).href)
  await page.waitForSelector('#start.on')
  await page.evaluate(() => newProject('2d'))
  await page.waitForSelector('#start', { state: 'hidden' })
  const r1 = await page.evaluate(() => {
    const e = makeEnt('shape', { x: 0, y: 0 })
    e.name = 'Moeda'
    Object.assign(e, { x: 100, y: 100 })
    e.c.shape.color = '#ffd000'
    moldeCriar(e)
    const a = ED.P.assets.find(x => x.type === 'molde')
    const b = moldePor(a, { x: 300, y: 100 })
    const c = moldePor(a, { x: 500, y: 100 })
    b.c.shape.color = '#00ff88'
    moldeAplicar(b)
    const s = scene()
    return { asset: a.name, cores: s.ents.filter(x => x.molde === a.id).map(x => [x.name, x.c.shape.color, x.x]) }
  })
  console.log('aplicar', JSON.stringify(r1))
  const r2 = await page.evaluate(() => {
    const a = ED.P.assets.find(x => x.type === 'molde')
    addScene('2d')
    const s2 = scene()
    const d = moldePor(a, { x: 50, y: 50 })
    d.c.shape.color = '#ff0000'
    moldeVoltar(d)
    const back = d.c.shape.color
    d.c.shape.color = '#123456'
    moldeAplicar(d)
    const s1 = ED.P.scenes[0]
    return { voltar: back, cena1: s1.ents.filter(x => x.molde === a.id).map(x => x.c.shape.color), cena2: s2.ents.filter(x => x.molde === a.id).map(x => x.c.shape.color) }
  })
  console.log('cenas', JSON.stringify(r2))
  await page.evaluate(() => { const s = scene(); s.ents = s.ents.filter(x => !x.molde); select(null) })
  await page.evaluate(() => play())
  await W(1200)
  const r3 = await page.evaluate(() => {
    const G = ED.game
    const e = G.spawn('Moeda', 77, 88)
    const e2 = G.api ? G.api.criar('moeda', 10, 20) : null
    return e ? [e.name, e.x, e.y, e.c.shape.color, e.molde, !!e2] : null
  })
  console.log('jogo', JSON.stringify(r3))
  await page.evaluate(() => stop())
  await page.evaluate(() => openScene(ED.P.scenes[0].id))
  await W(400)
  await page.evaluate(() => { const s = ED.P.scenes[0]; const e = s.ents.find(x => x.molde); if (e) select(e.id) })
  await W(600)
  await page.screenshot({ path: path.join(__dirname, 'molde-1.png') })
  console.log('errors', errs.length ? errs.join('\n') : 'none')
  await browser.close()
})()

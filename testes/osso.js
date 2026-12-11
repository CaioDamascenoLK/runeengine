const { chromium } = require('playwright')
const path = require('path')
const W = ms => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const page = await (await browser.newContext({ viewport: { width: 1400, height: 900 }, locale: 'pt-BR' })).newPage()
  const errs = []
  page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')))
  await page.goto(require('url').pathToFileURL(path.join(__dirname, '..', 'dist', 'rune-engine.html')).href)
  await page.waitForSelector('#start.on')
  await page.evaluate(() => newProject('3d'))
  await page.waitForSelector('#start', { state: 'hidden' })
  await W(300)
  await page.evaluate(() => {
    window.__imp = new Promise(res => {
      const inp = document.querySelector('#fileIn')
      inp.onchange = async () => res((await importFiles(inp.files)).length)
    })
  })
  await page.setInputFiles('#fileIn', [path.join(__dirname, 'assets', 'quadrado.obj')])
  await page.waitForSelector('#modalWrap.on .modal')
  await page.click('#modalWrap .acts .pri')
  await page.evaluate(() => window.__imp)
  await W(300)
  const info = await page.evaluate(() => {
    const e = scene().ents.find(x => x.name === 'quadrado')
    select(e.id)
    OSSO.enter(e)
    OSSO.template('humano')
    const c = VIEW.cam3()
    c.t = [0, 0.9, 0]
    c.dist = 3.6
    c.pitch = 8
    c.yaw = 20
    VIEW.dirty = true
    return e.c.esqueleto.ossos.map(o => o.nome + ':' + o.a.map(v => v.toFixed(2)).join(',') + '>' + o.b.map(v => v.toFixed(2)).join(','))
  })
  console.log('bones', info.length, info.slice(0, 18).join(' | '))
  await W(600)
  await page.locator('#sceneHost').screenshot({ path: path.join(__dirname, 'osso-1-ossos.png') })
  await page.evaluate(() => { OSSO.setMode('pose'); OSSO.preset('andar') })
  await W(400)
  const st = await page.evaluate(() => ({ anims: OSSO.sk().anims.map(a => a.nome + ':' + Object.keys(a.chaves).length + ':' + a.dur), playing: OSSO.playing, tocar: OSSO.sk().tocar }))
  console.log('preset', JSON.stringify(st))
  await page.evaluate(() => { OSSO.playing = false; OSSO.t = 0.0; VIEW.dirty = true })
  await W(500)
  await page.locator('#sceneHost').screenshot({ path: path.join(__dirname, 'osso-2-pose0.png') })
  await page.evaluate(() => { OSSO.t = 0.5; VIEW.dirty = true; OSSO.drawTime() })
  await W(500)
  await page.locator('#sceneHost').screenshot({ path: path.join(__dirname, 'osso-3-pose05.png') })
  const rot = await page.evaluate(() => {
    OSSO.sel = 'braco.D'
    OSSO.t = 0.25
    OSSO.mouse = [700, 300]
    OSSO.start('girar')
    OSSO.op.axis = 'z'
    OSSO.update(760, 360)
    const v = Math.round(OSSO.op.val)
    OSSO.confirm()
    const an = OSSO.curAnim()
    return [v, (an.chaves['braco.D'] || []).map(k => k.t)]
  })
  console.log('rotate R on braço.D at 0.25:', JSON.stringify(rot))
  await page.evaluate(() => { OSSO.preset('acenar'); OSSO.playing = false; OSSO.t = 0.3; VIEW.dirty = true })
  await W(500)
  await page.locator('#sceneHost').screenshot({ path: path.join(__dirname, 'osso-4-acenar.png') })
  await page.evaluate(() => { OSSO.exit(); const e = scene().ents.find(x => x.name === 'quadrado'); e.c.esqueleto.tocar = 'Andar'; select(null) })
  await page.evaluate(() => { const cam = scene().ents.find(e => e.c.camera); Object.assign(cam, { x: 1.2, y: 1.6, z: 3.6, rx: -8, ry: 18 }) })
  await page.evaluate(() => play())
  await W(2000)
  await page.screenshot({ path: path.join(__dirname, 'osso-5-jogo.png') })
  const g = await page.evaluate(() => ED.game.ents.filter(e => e._skin).map(e => [e.name, e._an.cur ? e._an.cur.anim.nome : '', +e._an.cur.t.toFixed(2)]))
  console.log('game', JSON.stringify(g))
  const api = await page.evaluate(async () => {
    const G = ED.game
    const r = []
    const e = G.ents.find(x => x.name === 'quadrado')
    G.api ? r.push('api') : r.push('noapi')
    const p = G.playAnim(e, 'Acenar', { repetir: false, mistura: 0.1 })
    r.push(G.ents.find(x => x.name === 'quadrado')._an.cur.anim.nome)
    const b = G.bone(e, 'mão.D')
    r.push(b ? [b.x, b.y, b.z].map(v => +v.toFixed(2)).join(',') : 'nobone')
    const done = await Promise.race([p, new Promise(res => setTimeout(() => res('timeout'), 15000))])
    r.push(String(done))
    return r
  })
  console.log('api', JSON.stringify(api))
  await page.evaluate(() => stop())
  console.log('errors', errs.length ? errs.join('\n') : 'none')
  await browser.close()
})()

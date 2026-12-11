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
  const res = {}
  for (const modo of ['caixa', 'bloco']) {
    await page.evaluate(() => {
      ED.dirty = false
      newProject('3d')
    })
    await page.waitForSelector('#start', { state: 'hidden' })
    await W(300)
    await page.evaluate(m => {
      const c = makeEnt('cylinder', { x: 0, y: 0.5, z: -2 })
      Object.assign(c, { x: 0, y: 0.5, z: -2, sx: 2, sy: 1, sz: 2, solido: true, name: 'Mesa' })
      c.c.mesh.colisao = m
      const s = makeEnt('sphere', { x: -4, y: 0.5, z: -2 })
      Object.assign(s, { x: -4, y: 0.5, z: -2, sx: 2, sy: 2, sz: 2, solido: true, name: 'Bola' })
      const hero = makeEnt('hero', { x: 0.85, y: 0.6, z: 2 })
      Object.assign(hero, { x: 0.85, y: 0.6, z: 2, name: 'Heroi' })
      select(c.id)
      VIEW.tool = 'hitbox'
      VIEW.dirty = true
    }, modo)
    await W(700)
    if (modo === 'caixa') await page.locator('#c3').screenshot({ path: path.join(__dirname, 'redondo-ed.png') })
    const opts = await page.evaluate(() => Array.from(document.querySelectorAll('#insp select option')).map(o => o.textContent).filter(t => /Automática|Caixa|Malha exata/.test(t)))
    await page.evaluate(() => play())
    await W(1200)
    await page.keyboard.down('ArrowUp')
    const track = []
    let k = 0
    while (k < 10) {
      await W(400)
      track.push(await page.evaluate(() => {
        const h = ED.game.find('Heroi')
        return [+h.x.toFixed(2), +h.y.toFixed(2), +h.z.toFixed(2)]
      }))
      k++
    }
    await page.keyboard.up('ArrowUp')
    const info = await page.evaluate(() => ({ mesa: R.isMeshCol(ED.game.find('Mesa')), bola: R.isMeshCol(ED.game.find('Bola')), linhas: (R.hitForma(ED.game.find('Mesa')) || []).length / 6 }))
    res[modo] = { opts, track, info }
    console.log(modo, JSON.stringify(res[modo]))
    if (modo === 'caixa') await page.locator('#c3').screenshot({ path: path.join(__dirname, 'redondo-play.png') })
    await page.evaluate(() => stop())
    await W(300)
  }
  const fim = m => res[m].track[res[m].track.length - 1][2]
  console.log('redondo passou', fim('caixa') < -3, 'caixa parou', fim('bloco') > -1.2)
  console.log('errors', errs.length ? errs.join('\n') : (fim('caixa') < -3 && fim('bloco') > -1.2 ? 'none' : 'colisao errada'))
  await browser.close()
})()

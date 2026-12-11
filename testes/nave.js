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
  await page.evaluate(() => newProject('2d'))
  await page.waitForSelector('#start', { state: 'hidden' })
  await page.evaluate(() => {
    ED.P.w = 480
    ED.P.h = 270
    const s = scene()
    s.bg = '#05030f'
    s.gravity = 0
    for (const e of s.ents) if (e.c.camera) Object.assign(e, { x: 240, y: 135 })
    const nv = R.newEntity('Dave', '2d')
    Object.assign(nv, { x: 60, y: 135 })
    nv.c.shape = Object.assign(R.newComp('shape'), { kind: 'round', w: 14, h: 10, fill: '#ffb040' })
    nv.c.nave = R.newComp('nave')
    nv.c.script = { code: "let danos = 0\nlet raspou = 0\nfunction aoEvento (e, nome) {\n  if (nome === 'dano') danos++\n  if (nome === 'raspou') raspou++\n  rune.vars.danos = danos\n  rune.vars.raspou = raspou\n}\n" }
    s.ents.push(nv)
    let i = 0
    while (i < 5) {
      const e = R.newEntity('Drone ' + i, '2d')
      Object.assign(e, { x: 300 + i * 30, y: 60 + i * 40 })
      e.c.shape = Object.assign(R.newComp('shape'), { kind: 'round', w: 14, h: 14, fill: '#8af' })
      e.c.inimigo = Object.assign(R.newComp('inimigo'), { mov: 'seno', vx: -20, amp: 10, intervalo: 0.5, padrao: i % 2 ? 'anel' : 'mirado', qtd: i % 2 ? 8 : 1 })
      s.ents.push(e)
      i++
    }
    refresh('all')
    play()
  })
  await W(1500)
  await page.keyboard.down('z')
  await W(2500)
  const r1 = await page.evaluate(() => {
    const G = ED.game
    return { balas: (G.balas || []).reduce((o, b) => { o[b.de] = (o[b.de] || 0) + 1; return o }, {}), pontos: G.globals.pontos || 0, inimigos: G.ents.filter(e => e._alive && e.c.inimigo).length, danos: G.globals.danos || 0, raspou: G.globals.raspou || 0, nave: (() => { const n = G.naveDe(); return n ? [Math.round(n.x), Math.round(n.y)] : null })() }
  })
  console.log('depois de atirar', JSON.stringify(r1))
  await page.keyboard.down('ArrowUp')
  await page.keyboard.down('Shift')
  await W(600)
  await page.keyboard.up('ArrowUp')
  await page.keyboard.up('Shift')
  await page.keyboard.press('Space')
  await W(300)
  await page.keyboard.up('z')
  await page.locator('#c2').screenshot({ path: path.join(__dirname, 'nave.png') })
  const r2 = await page.evaluate(() => {
    const G = ED.game
    const n = G.naveDe()
    return { pos: [Math.round(n.x), Math.round(n.y)], api: typeof G.api.anel, anel: G.api.anel(240, 135, 12, 60, { cor: '#0ff' }).length }
  })
  console.log('movimento', JSON.stringify(r2))
  await page.evaluate(() => stop())
  const ok = r1.pontos > 0 && r1.inimigos < 5 && (r1.balas.jogador || 0) > 0
  console.log('errors', errs.length ? errs.join('\n') : ok ? 'none' : 'o kit não funcionou')
  await browser.close()
})()

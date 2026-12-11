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
  await W(300)
  const cube = await page.evaluate(() => { const e = makeEnt('cube', { x: 0, y: 0.5, z: 0 }); select(e.id); touch(); return e.id })
  await page.mouse.click(650, 300)
  await page.evaluate(id => { select(id); MESHED.enter(ent(id)) }, cube)
  await W(300)
  await page.evaluate(() => { MESHED.selAll ? MESHED.selAll() : null })
  await page.mouse.move(650, 330)
  await page.keyboard.press('a')
  await page.keyboard.press('g')
  await W(100)
  for (let i = 0; i < 8; i++) {
    await page.mouse.move(650 + i * 60, 330)
    await W(40)
  }
  const anda = await page.evaluate(() => {
    const out = []
    let i = 0
    while (i < 30) {
      VIEW.cv2.dispatchEvent(new PointerEvent('pointermove', { movementX: 60, movementY: 0, bubbles: true, pointerType: 'mouse' }))
      if (i % 10 === 9) out.push([VIEW.vm[0], +MESHED.ent().c.mesh.geo.v[0][0].toFixed(2)])
      i++
    }
    return out
  })
  console.log('mouse infinito (x virtual, x do vértice):', JSON.stringify(anda))
  const st = await page.evaluate(() => ({ op: MESHED.op ? MESHED.op.kind : null, modal: VIEW.modal(), lock: document.pointerLockElement === VIEW.cv2, vm: VIEW.vm }))
  console.log('durante G', JSON.stringify(st))
  await page.mouse.click(1100, 330)
  await W(200)
  console.log('depois', JSON.stringify(await page.evaluate(() => ({ op: MESHED.op, modal: VIEW.modal(), lock: !!document.pointerLockElement }))))
  let dlg = null
  page.on('dialog', async d => { dlg = d.type(); await d.dismiss() })
  await page.close({ runBeforeUnload: true })
  await W(800)
  console.log('ao fechar com mudanças:', dlg, 'página ainda aberta:', !page.isClosed())
  console.log('errors', errs.length ? errs.join('\n') : 'none')
  await browser.close()
})()

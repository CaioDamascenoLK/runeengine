const { chromium } = require('playwright')
const path = require('path')
const W = ms => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const page = await (await browser.newContext({ viewport: { width: 1500, height: 880 }, locale: 'pt-BR' })).newPage()
  const errs = []
  page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]))
  await page.goto(require('url').pathToFileURL(path.join(__dirname, '..', 'dist', 'rune-engine.html')).href)
  await page.waitForSelector('#start.on')
  await page.evaluate(() => newProject('3d'))
  await page.waitForSelector('#start', { state: 'hidden' })
  await W(300)
  await page.evaluate(async () => {
    const mk = (draw) => {
      const c = document.createElement('canvas')
      c.width = 128
      c.height = 128
      draw(c.getContext('2d'))
      return c.toDataURL()
    }
    const planks = mk(g => {
      g.fillStyle = '#e8a650'
      g.fillRect(0, 0, 128, 128)
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? '#f2b964' : '#dc9440'
        g.fillRect(0, i * 16, 128, 15)
        g.fillStyle = '#9a5a20'
        g.fillRect(0, i * 16 + 15, 128, 1)
        g.fillRect(((i * 37) % 100) + 10, i * 16, 2, 15)
      }
    })
    const tiles = mk(g => {
      for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
        g.fillStyle = (x + y) % 2 ? '#f6d36a' : '#e9a94a'
        g.fillRect(x * 64, y * 64, 64, 64)
        g.strokeStyle = '#b07a2a'
        g.strokeRect(x * 64 + 0.5, y * 64 + 0.5, 63, 63)
      }
    })
    const a1 = { id: R.uid('a'), name: 'Tábuas', type: 'image', frames: [planks], w: 128, h: 128 }
    const a2 = { id: R.uid('a'), name: 'Piso', type: 'image', frames: [tiles], w: 128, h: 128 }
    await addAsset(a1)
    await addAsset(a2)
    const s = scene()
    s.bg = '#9fc2db'
    const chao = s.ents.find(e => e.name === 'Chão')
    chao.c.mesh.tex = a2.id
    chao.c.mesh.color = '#ffffff'
    const wall = makeEnt('cube', { x: 0, y: 0, z: 0 })
    Object.assign(wall, { name: 'Parede', x: 0, y: 1.5, z: -2, sx: 12, sy: 3, sz: 0.6 })
    wall.c.mesh.tex = a1.id
    wall.c.mesh.color = '#ffffff'
    const w2 = makeEnt('cube', { x: 0, y: 0, z: 0 })
    Object.assign(w2, { name: 'Parede 2', x: 6.3, y: 1.5, z: 2.7, sx: 0.6, sy: 3, sz: 10 })
    w2.c.mesh.tex = a1.id
    w2.c.mesh.color = '#ffffff'
    w2.c.mesh.texModo = 'mundo'
    select(null)
    const c = VIEW.cam3()
    c.yaw = -28
    c.pitch = 18
    c.dist = 12
    c.t = [1, 1.2, 0]
    VIEW.dirty = true
  })
  await W(800)
  await page.screenshot({ path: path.join(__dirname, 'tex-1.png') })
  await page.evaluate(() => {
    for (const e of scene().ents) if (e.c.mesh && e.c.mesh.tex) e.c.mesh.texModo = 'esticar'
    VIEW.dirty = true
  })
  await W(500)
  await page.screenshot({ path: path.join(__dirname, 'tex-0-antes.png') })
  console.log('erros:', errs.length ? errs.slice(0, 5) : 'nenhum')
  await browser.close()
})()

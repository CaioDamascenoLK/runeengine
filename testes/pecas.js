const { chromium } = require('playwright')
const path = require('path')
const W = ms => new Promise(r => setTimeout(r, ms))
;(async () => {
  const alvo = process.argv[2] || path.join(__dirname, 'assets', 'carrinho-pecas.glb')
  const browser = await chromium.launch({ executablePath: process.env.CH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const page = await (await browser.newContext({ viewport: { width: 1400, height: 860 }, locale: 'pt-BR' })).newPage()
  const errs = []
  page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')))
  await page.goto(require('url').pathToFileURL(path.join(__dirname, '..', 'dist', 'rune-engine.html')).href)
  await page.waitForSelector('#start.on')
  await page.evaluate(() => newProject('3d'))
  await page.waitForSelector('#start', { state: 'hidden' })
  const importa = async separado => {
    await page.evaluate(() => { document.querySelector('#fileIn').onchange = null })
    await page.setInputFiles('#fileIn', [])
    await page.evaluate(() => {
      window.__imp = new Promise(res => {
        const i = document.querySelector('#fileIn')
        i.onchange = async () => res((await importFiles(i.files)).length)
      })
    })
    await page.setInputFiles('#fileIn', [alvo])
    await page.waitForSelector('#modalWrap.on .modal', { timeout: 60000 })
    if (separado) await page.locator('#modalWrap .chk', { hasText: 'peças separadas' }).click()
    await page.screenshot({ path: path.join(__dirname, 'pecas-1-modal.png') })
    await page.click('#modalWrap .acts .pri')
    return page.evaluate(() => window.__imp)
  }
  const caixa = () => page.evaluate(() => {
    const lo = [1e9, 1e9, 1e9]
    const hi = [-1e9, -1e9, -1e9]
    let faces = 0
    for (const e of scene().ents.filter(x => x.c.mesh && x.c.mesh.shape === 'model')) {
      const g = ED.A.model[e.c.mesh.model]
      const m = R.R3D.M.trs(e.x, e.y, e.z, e.rx, e.ry, e.rz, e.sx, e.sy, e.sz)
      faces += g.p.length / 9
      let q = 0
      while (q < g.p.length) {
        for (const c of [0, 1, 2]) {
          const v = m[c] * g.p[q] + m[4 + c] * g.p[q + 1] + m[8 + c] * g.p[q + 2] + m[12 + c]
          lo[c] = Math.min(lo[c], v)
          hi[c] = Math.max(hi[c], v)
        }
        q += 3
      }
    }
    return { lo, hi, faces }
  })
  await importa(false)
  const a = await caixa()
  await page.evaluate(() => { for (const e of scene().ents.filter(x => x.c.mesh && x.c.mesh.shape === 'model')) scene().ents.splice(scene().ents.indexOf(e), 1) })
  const n = await importa(true)
  const b = await caixa()
  const dif = Math.max(...[0, 1, 2].flatMap(i => [Math.abs(a.lo[i] - b.lo[i]), Math.abs(a.hi[i] - b.hi[i])]))
  const lista = await page.evaluate(() => scene().ents.filter(e => e.pai).map(e => [e.name, e.x, e.y, e.z]))
  console.log('recursos', n, 'objetos', lista.length, 'faces', a.faces, b.faces, 'diferença', dif.toFixed(5), dif < 0.002 && a.faces === b.faces ? 'OK' : 'FALHOU')
  console.log(JSON.stringify(lista).slice(0, 900))
  console.log('extras', await page.evaluate(() => JSON.stringify(scene().ents.find(e => e.grupo)).slice(0, 700)))
  await W(1200)
  await page.screenshot({ path: path.join(__dirname, 'pecas-2-cena.png') })
  console.log('pilha', await page.evaluate(() => JSON.stringify(UNDO.st.map(x => JSON.parse(x).scenes[0].ents.length))))
  await page.evaluate(() => undo())
  console.log('desfazer', await page.evaluate(() => scene().ents.filter(e => e.pai).length === 0 ? 'OK' : 'FALHOU'))
  await page.evaluate(() => redo())
  await W(400)
  await page.evaluate(() => {
    scene().ents.find(e => e.grupo).c.script = { code: `function aCadaQuadro (e, dt) {
  e.x += 3 * dt
  e.ry += 40 * dt
  for (const f of rune.filhos(e)) if (f !== e.corpo) rune.local(f, { rz: rune.local(f).rz })
  const f = rune.filhos(e)[1]
  e.giro = ((e.giro || 0) + 200 * dt) % 360
  rune.local(f, { x: 1.5, y: 0.5, z: 0, rx: 0, ry: 0, rz: e.giro })
}` }
    play()
  })
  await W(1200)
  const jogo = await page.evaluate(() => {
    const g = ED.game.ents.find(e => e.grupo)
    const f = ED.game.api.filhos(g)[1]
    const a = g.ry * Math.PI / 180
    return { andou: g.x, erro: Math.hypot(f.x - g.x - 1.5 * Math.cos(a), f.y - g.y - 0.5, f.z - g.z + 1.5 * Math.sin(a)), tamanho: ED.game.api.filhos(g).map(x => [x.sx, x.sy, x.sz].map(v => Math.round(v * 100) / 100)) }
  })
  console.log('jogo', JSON.stringify(jogo), jogo.andou > 0.3 && jogo.erro < 0.001 ? 'OK' : 'FALHOU')
  console.log('erros', errs.length ? errs.join('\n') : 'nenhum')
  await browser.close()
})()

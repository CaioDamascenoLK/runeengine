const { chromium } = require('playwright')
const path = require('path')
const W = ms => new Promise(r => setTimeout(r, ms))
const perto = (a, b, t) => Math.abs(a - b) < (t || 0.01)
;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const page = await (await browser.newContext({ viewport: { width: 1360, height: 820 }, locale: 'pt-BR' })).newPage()
  const errs = []
  page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')))
  await page.goto(require('url').pathToFileURL(path.join(__dirname, '..', 'dist', 'rune-engine.html')).href)
  await page.waitForSelector('#start.on')
  await page.evaluate(() => newProject('2d'))
  await page.waitForSelector('#start', { state: 'hidden' })
  await page.evaluate(() => {
    const s = scene()
    const mk = (nome, x, y, kind) => {
      const e = Object.assign(R.newEntity(nome, '2d'), { x, y })
      e.c.shape = Object.assign(R.newComp('shape'), { kind: kind || 'rect', w: 40, h: 20, fill: '#88f' })
      s.ents.push(e)
      return e
    }
    const carro = mk('Carro', 0, 0)
    const roda = mk('Roda', 30, 20, 'round')
    mk('Outro', -200, 0)
    roda.pai = carro.id
    refresh('all')
  })
  await W(300)
  const e2d = await page.evaluate(async () => {
    const s = scene()
    const g = n => s.ents.find(e => e.name === n)
    const espera = () => new Promise(r => setTimeout(r, 120))
    const r = {}
    g('Carro').x = 100
    VIEW.dirty = true
    await espera()
    r.move = [g('Roda').x, g('Roda').y]
    g('Carro').rz = 90
    await espera()
    r.gira = [g('Roda').x, g('Roda').y, g('Roda').rz]
    g('Roda').x += 5
    await espera()
    g('Carro').rz = 0
    await espera()
    r.offset = [g('Roda').x, g('Roda').y, g('Roda').rz]
    r.linhas = Array.from(document.querySelectorAll('#entList .row')).map(x => x.querySelector('.nm').textContent + (x.classList.contains('filho') ? '*' : ''))
    return r
  })
  console.log('editor 2D', JSON.stringify(e2d))
  await page.locator('#entList .row', { hasText: 'Carro' }).locator('[data-car]').click()
  const fechado = await page.evaluate(() => Array.from(document.querySelectorAll('#entList .row .nm')).map(x => x.textContent))
  await page.locator('#entList .row', { hasText: 'Carro' }).locator('[data-car]').click()
  const outro = page.locator('#entList .row', { hasText: 'Outro' })
  const carroRow = page.locator('#entList .row', { hasText: 'Carro' })
  const bb = await carroRow.boundingBox()
  await outro.dragTo(carroRow, { targetPosition: { x: bb.width / 2, y: bb.height / 2 } })
  await W(200)
  const arrastou = await page.evaluate(() => {
    const s = scene()
    const g = n => s.ents.find(e => e.name === n)
    return { outroPai: g('Outro').pai === g('Carro').id, linhas: Array.from(document.querySelectorAll('#entList .row')).map(x => x.querySelector('.nm').textContent + (x.classList.contains('filho') ? '*' : '')) }
  })
  console.log('fechado', JSON.stringify(fechado), 'arrastou', JSON.stringify(arrastou))
  const ops = await page.evaluate(async () => {
    const s = () => scene()
    const g = n => s().ents.find(e => e.name === n)
    const r = {}
    select(g('Carro').id)
    r.paiSelect = !!document.querySelector('#insp [data-pai]')
    select(g('Roda').id)
    r.paiValor = document.querySelector('#insp [data-pai]').value === g('Carro').id
    select(g('Carro').id)
    dupEnt()
    const copia = s().ents.find(e => e.name !== 'Carro' && /Carro/.test(e.name))
    r.dup = { copia: !!copia, filhosDaCopia: s().ents.filter(e => copia && e.pai === copia.id).map(e => e.name) }
    select(g('Carro').id)
    delEnt()
    r.apagou = s().ents.map(e => e.name)
    undo()
    await new Promise(res => setTimeout(res, 100))
    r.desfez = s().ents.map(e => e.name)
    moldeCriar(g('Carro'))
    const m = ED.P.assets.find(a => a.type === 'molde')
    r.molde = { filhos: (m.filhos || []).length, raiz: m.raizId === g('Carro').id }
    const pos = moldePor(m, { x: 400, y: 100 })
    r.moldeNaCena = s().ents.filter(e => e.pai === pos.id).map(e => [e.name, Math.round(e.x), Math.round(e.y)])
    return r
  })
  console.log('operações', JSON.stringify(ops))
  await page.evaluate(() => {
    const s = scene()
    for (const e of s.ents.filter(e => e.name !== 'Carro' && e.name !== 'Roda' && e.name !== 'Câmera' && !e.c.camera)) s.ents.splice(s.ents.indexOf(e), 1)
    const carro = s.ents.find(e => e.name === 'Carro')
    carro.c.script = { code: "function aCadaQuadro (e, dt) {\n  e.x += 100 * dt\n}\n" }
    refresh('all')
    play()
  })
  await W(1000)
  const jogo = await page.evaluate(async () => {
    const G = ED.game
    const api = G.api
    const carro = api.achar('Carro')
    const roda = api.achar('Roda')
    const r = { dx: Math.round(roda.x - carro.x), dy: Math.round(roda.y - carro.y), filhos: api.filhos(carro).map(e => e.name), pai: api.pai(roda) ? api.pai(roda).name : null }
    api.soltar(roda)
    const x0 = roda.x
    await new Promise(res => setTimeout(res, 400))
    r.soltaParada = Math.abs(roda.x - x0) < 0.5
    api.prender(roda, carro)
    const nova = api.criar('Carro', 0, 200)
    r.criado = api.filhos(nova).map(e => [e.name, Math.round(e.x - nova.x), Math.round(e.y - nova.y)])
    api.destruir(carro)
    await new Promise(res => setTimeout(res, 100))
    r.rodaViva = roda._alive
    return r
  })
  console.log('jogo', JSON.stringify(jogo))
  await page.evaluate(() => stop())
  const page3 = await (await browser.newContext({ viewport: { width: 1360, height: 820 }, locale: 'pt-BR' })).newPage()
  page3.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')))
  await page3.goto(require('url').pathToFileURL(path.join(__dirname, '..', 'dist', 'rune-engine.html')).href)
  await page3.waitForSelector('#start.on')
  await page3.evaluate(() => newProject('3d'))
  await page3.waitForSelector('#start', { state: 'hidden' })
  const tres = await page3.evaluate(async () => {
    const s = scene()
    const mk = (nome, x) => {
      const e = Object.assign(R.newEntity(nome, '3d'), { x, y: 0, z: 0 })
      e.c.mesh = R.newComp('mesh')
      s.ents.push(e)
      return e
    }
    const corpo = mk('Corpo', 0)
    const braco = mk('Braço', 1)
    braco.pai = corpo.id
    refresh('all')
    await new Promise(res => setTimeout(res, 150))
    corpo.ry = 90
    VIEW.dirty = true
    await new Promise(res => setTimeout(res, 150))
    const r = { braco: [braco.x, braco.y, braco.z, braco.ry].map(v => Math.round(v * 1000) / 1000) }
    corpo.c.esqueleto = { ossos: [{ id: 'o1', nome: 'mão', a: [0, 0, 0], b: [0, 1, 0] }], anims: [] }
    select(braco.id)
    r.ossoSelect = !!document.querySelector('#insp [data-osso]')
    corpo.sx = 2
    await new Promise(res => setTimeout(res, 150))
    r.escala = [braco.x, braco.z, braco.sx].map(v => Math.round(v * 1000) / 1000)
    return r
  })
  const osso = await page3.evaluate(async () => {
    const s = scene()
    const corpo = s.ents.find(e => e.name === 'Corpo')
    const braco = s.ents.find(e => e.name === 'Braço')
    corpo.sx = 1
    corpo.ry = 0
    braco.paiOsso = 'mão'
    play()
    await new Promise(res => setTimeout(res, 400))
    const G = ED.game
    const c = G.api.achar('Corpo')
    const b = G.api.achar('Braço')
    const x0 = [b.x, b.y, b.z]
    const M = new Float32Array(12)
    M[0] = 1
    M[5] = 1
    M[10] = 1
    M[7] = 2
    c._skin = { mats: M }
    G.hierAll()
    const x1 = [b.x, b.y, b.z]
    stop()
    return { antes: x0.map(v => Math.round(v * 100) / 100), depois: x1.map(v => Math.round(v * 100) / 100) }
  })
  console.log('3D', JSON.stringify(tres), 'osso', JSON.stringify(osso))
  const ok = perto(e2d.move[0], 130) && perto(e2d.move[1], 20) && perto(e2d.gira[0], 80) && perto(e2d.gira[1], 30) && perto(e2d.gira[2], 90) && perto(e2d.offset[0], 130) && perto(e2d.offset[1], 15) && e2d.linhas.includes('Roda*') && !fechado.includes('Roda') && arrastou.outroPai && ops.paiSelect && ops.paiValor && ops.dup.copia && ops.dup.filhosDaCopia.length === 2 && ops.apagou.length === 4 && !ops.apagou.includes('Carro') && ops.desfez.includes('Roda') && ops.molde.filhos === 2 && ops.moldeNaCena.length === 2 && jogo.dx === 30 && jogo.dy === 15 && jogo.filhos[0] === 'Roda' && jogo.pai === 'Carro' && jogo.soltaParada && jogo.criado.length === 1 && !jogo.rodaViva && perto(tres.braco[0], 0, 0.001) && perto(tres.braco[2], -1, 0.001) && perto(tres.braco[3], 90, 0.01) && tres.ossoSelect && perto(tres.escala[1], -2, 0.001) && perto(osso.depois[1] - osso.antes[1], 2, 0.01)
  console.log('errors', errs.length ? errs.join('\n') : ok ? 'none' : 'pai e filho não funcionou')
  await browser.close()
})().catch(e => {
  console.log('FALHOU', e.message.split('\n').slice(0, 6).join(' | '))
  process.exit(1)
})

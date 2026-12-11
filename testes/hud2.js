const { chromium } = require('playwright')
const path = require('path')
const W = ms => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const page = await (await browser.newContext({ viewport: { width: 1360, height: 820 }, locale: 'pt-BR' })).newPage()
  const errs = []
  page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')))
  await page.goto(require('url').pathToFileURL(path.join(__dirname, '..', 'dist', 'rune-engine.html')).href)
  await page.waitForSelector('#start.on')
  await page.evaluate(() => newProject('2d'))
  await page.waitForSelector('#start', { state: 'hidden' })
  const prep = await page.evaluate(async () => {
    const P = ED.P
    P.w = 480
    P.h = 270
    const s = scene()
    s.bg = '#000000'
    for (const e of s.ents) if (e.c.camera) Object.assign(e, { x: 240, y: 135 })
    const img = async (nome, w, h, pinta) => {
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      pinta(c.getContext('2d'))
      const a = { id: R.uid('a'), type: 'image', name: nome, frames: [c.toDataURL()], fps: 6 }
      P.assets.push(a)
      await ED.A.add(a)
      return a.id
    }
    const moldura = await img('moldura', 12, 12, g => {
      g.fillStyle = '#00ff00'
      g.fillRect(0, 0, 12, 12)
      g.clearRect(4, 4, 4, 4)
      g.fillStyle = '#ff00ff'
      g.fillRect(0, 0, 4, 4)
    })
    const cheia = await img('cheia', 10, 4, g => {
      g.fillStyle = '#ff0000'
      g.fillRect(0, 0, 10, 4)
    })
    const ent = (nome, x, y, cor, plano, z) => {
      const e = Object.assign(R.newEntity(nome, '2d'), { x, y, z })
      e.c.shape = Object.assign(R.newComp('shape'), { kind: 'rect', w: 60, h: 60, fill: cor, stroke: '' })
      if (plano) e.plano = plano
      s.ents.push(e)
      return e
    }
    ent('Na frente', 240, 200, '#0000ff', 'Frente', 0)
    ent('No fundo', 240, 200, '#ffff00', 'Fundo', 50)
    refresh('all')
    setTab('hud')
    const hd = HUDED.novoHud()
    const gr = HUDED.addItem('grupo')
    gr.nome = 'Chefe'
    gr.mostrar = 'chefe'
    const bar = HUDED.addItem('barra')
    Object.assign(bar, { nome: 'Vida', ancora: 'tl', x: 20, y: 40, w: 100, h: 8, valor: 'vida', max: '100', imgCheia: cheia, fundo: '#333333', moldura, mBorda: 4, mPad: 3, suave: false, borda: '' })
    HUDED.escolher(null)
    const solto = HUDED.addItem('texto')
    Object.assign(solto, { nome: 'Solto', texto: 'OI', ancora: 'tl', x: 300, y: 10 })
    const outro = HUDED.addItem('painel')
    Object.assign(outro, { nome: 'Painel', ancora: 'tl', x: 300, y: 60, w: 40, h: 10 })
    hd.teste = { vida: 50, chefe: 1 }
    hd.tremeTela = true
    hd.balanco = 1
    HUDED.renderLista()
    await new Promise(r => setTimeout(r, 300))
    return { barNoGrupo: bar.grupo === gr.id, ordem: hd.itens.map(i => i.nome), linhas: Array.from(document.querySelectorAll('#vHud .ui-row .nm')).map(n => n.textContent) }
  })
  console.log('hud', JSON.stringify(prep))
  const linha = n => page.locator('#vHud .ui-row', { has: page.locator('.nm', { hasText: new RegExp('^' + n + '$') }) })
  const alvo = linha('Chefe')
  const bb = await alvo.boundingBox()
  await linha('Solto').dragTo(alvo, { targetPosition: { x: bb.width / 2, y: bb.height / 2 } })
  await W(200)
  const bb2 = await linha('Solto').boundingBox()
  await linha('Painel').dragTo(linha('Solto'), { targetPosition: { x: bb2.width / 2, y: 2 } })
  await W(200)
  const drag = await page.evaluate(() => {
    const hd = HUDED.hud()
    const g = n => hd.itens.find(i => i.nome === n)
    return { soltoNoGrupo: g('Solto').grupo === g('Chefe').id, painelNoGrupo: g('Painel').grupo === g('Chefe').id, ordem: hd.itens.map(i => i.nome), linhas: Array.from(document.querySelectorAll('#vHud .ui-row .nm')).map(n => n.textContent) }
  })
  console.log('arrastar', JSON.stringify(drag))
  const caixas = await page.evaluate(async () => {
    const hd = HUDED.hud()
    const g = n => hd.itens.find(i => i.nome === n)
    const box = n => {
      const c = HUDED.caixas.find(x => x.id === g(n).id)
      return c ? [c.x, c.y] : null
    }
    const r = { antes: box('Vida') }
    g('Chefe').x = 10
    await new Promise(res => setTimeout(res, 150))
    r.deslocado = box('Vida')
    hd.teste.chefe = 0
    await new Promise(res => setTimeout(res, 150))
    r.escondido = box('Vida')
    hd.teste.chefe = 1
    g('Chefe').x = 0
    return r
  })
  console.log('grupo', JSON.stringify(caixas))
  await page.evaluate(() => {
    setTab('scene')
    const s = scene()
    const e = R.newEntity('Jogo', '2d')
    e.c.script = { code: "function aoIniciar (e) {\n  rune.vars.vida = 50\n  rune.vars.chefe = 1\n}\n" }
    s.ents.push(e)
    play()
  })
  await W(1200)
  const jogo = await page.evaluate(async () => {
    const G = ED.game
    const g = G.c2.getContext('2d')
    const k = G.k
    const px = (x, y) => Array.from(g.getImageData(Math.round(x * k + k / 2), Math.round(y * k + k / 2), 1, 1).data).slice(0, 3)
    const r = { plano: px(240, 200), cheia: px(30, 43), vazia: px(110, 43), canto: px(18, 38), borda: px(60, 37) }
    G.api.tremer(8, 1)
    await new Promise(res => setTimeout(res, 300))
    r.bal = G.hudBal ? 'ok' : 'sem'
    return r
  })
  console.log('jogo', JSON.stringify(jogo))
  await page.evaluate(() => {
    stop()
    select(null)
  })
  await W(300)
  const planos = await page.evaluate(() => ({ secao: Array.from(document.querySelectorAll('#insp .isec .ihead b')).map(b => b.textContent).includes('Camadas de desenho'), linhas: document.querySelectorAll('#insp .layrow').length }))
  console.log('camadas', JSON.stringify(planos))
  const eq = (a, b) => a && b && a.every((v, i) => Math.abs(v - b[i]) < 30)
  const ok = prep.barNoGrupo && drag.soltoNoGrupo && drag.painelNoGrupo && caixas.antes && caixas.deslocado && caixas.deslocado[0] === caixas.antes[0] + 10 && caixas.escondido === null && eq(jogo.plano, [0, 0, 255]) && eq(jogo.cheia, [255, 0, 0]) && eq(jogo.vazia, [51, 51, 51]) && eq(jogo.canto, [255, 0, 255]) && eq(jogo.borda, [0, 255, 0]) && planos.secao && planos.linhas === 4
  console.log('errors', errs.length ? errs.join('\n') : ok ? 'none' : 'camadas e HUD estilizado não funcionaram')
  await browser.close()
})().catch(e => {
  console.log('FALHOU', e.message.split('\n').slice(0, 6).join(' | '))
  process.exit(1)
})

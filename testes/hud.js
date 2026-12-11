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
    P.pixel = true
    const s = scene()
    s.bg = '#101830'
    for (const e of s.ents) if (e.c.camera) Object.assign(e, { x: 240, y: 135 })
    const cv = document.createElement('canvas')
    cv.width = 9
    cv.height = 8
    const g = cv.getContext('2d')
    g.fillStyle = '#ff3a5a'
    g.fillRect(1, 1, 7, 6)
    const cheio = { id: R.uid('a'), type: 'image', name: 'coracao', frames: [cv.toDataURL()], fps: 6 }
    g.clearRect(0, 0, 9, 8)
    g.strokeStyle = '#ff3a5a'
    g.strokeRect(1.5, 1.5, 6, 5)
    const vazio = { id: R.uid('a'), type: 'image', name: 'coracao vazio', frames: [cv.toDataURL()], fps: 6 }
    for (const a of [cheio, vazio]) {
      P.assets.push(a)
      await ED.A.add(a)
    }
    const nave = R.newEntity('Nave', '2d')
    Object.assign(nave, { x: 120, y: 140 })
    nave.c.shape = Object.assign(R.newComp('shape'), { kind: 'round', w: 20, h: 14, fill: '#ffb040' })
    nave.c.script = { code: "function aoIniciar (e) {\n  rune.vars.pontos = 0\n  rune.vars.vidas = 2\n  rune.vars.chefe = 80\n}\nfunction aCadaQuadro (e, dt) {\n  rune.vars.pontos += 7\n  rune.vars.chefe = Math.max(0, rune.vars.chefe - 20 * dt)\n}\n" }
    s.ents.push(nave)
    assetsChanged()
    refresh('all')
    setTab('hud')
    const hd = HUDED.novoHud()
    const tx = HUDED.addItem('texto')
    Object.assign(tx, { texto: 'PONTOS {pontos:6}', tam: 10, nitido: true, ancora: 'tl', x: 6, y: 4 })
    const ic = HUDED.addItem('icones')
    Object.assign(ic, { img: cheio.id, vazio: vazio.id, valor: 'vidas', max: '4', ancora: 'tr', x: 6, y: 5 })
    const br = HUDED.addItem('barra')
    Object.assign(br, { valor: 'chefe', max: '100', w: 200, h: 6, cor: '#ffb070', cor2: '#c85020', fundo: '#330000', borda: '#c89a6a', ancora: 't', x: 0, y: 22, mostrar: 'chefe > 0' })
    const pn = HUDED.addItem('painel')
    Object.assign(pn, { w: 480, h: 16, cor: '#000000aa', ancora: 'tl', x: 0, y: 0 })
    HUDED.ordem(pn, -3)
    hd.teste = { pontos: 4242, vidas: 3, chefe: 60 }
    HUDED.escolher(br.id)
    await new Promise(r => setTimeout(r, 400))
    return { hud: hd.nome, itens: hd.itens.map(i => i.tipo), vars: R.hudVars(hd), lista: document.querySelectorAll('[data-hud-item]').length, insp: $('#inspTitle').textContent, secs: Array.from(document.querySelectorAll('#insp .isec .ihead b')).map(b => b.textContent), caixas: HUDED.caixas.length }
  })
  console.log('editor', JSON.stringify(prep))
  await page.locator('#vHud').screenshot({ path: path.join(__dirname, 'hud-editor.png') })
  const antes = await page.evaluate(() => {
    const it = HUDED.item()
    const b = HUDED.caixas.find(c => c.id === it.id)
    const v = HUDED.vista
    const r = HUDED.cv.getBoundingClientRect()
    return { x: it.x, y: it.y, px: r.left + v.ox + (b.x + b.w / 2) * v.k, py: r.top + v.oy + (b.y + b.h / 2) * v.k, k: v.k }
  })
  await page.mouse.move(antes.px, antes.py)
  await page.mouse.down()
  await page.mouse.move(antes.px + 10 * antes.k, antes.py + 20 * antes.k, { steps: 4 })
  await page.mouse.up()
  const depois = await page.evaluate(() => {
    const it = HUDED.item()
    const r = { x: it.x, y: it.y }
    HUDED.ancorar(it, 'bl')
    r.ancora = [it.ancora, it.x, it.y]
    const b = HUDED.caixas.find(c => c.id === it.id)
    r.caixa = b ? [b.x, b.y] : null
    return r
  })
  console.log('arrastar e ancorar', JSON.stringify({ antes: [antes.x, antes.y], depois }))
  await W(200)
  const ancoraOk = await page.evaluate(() => {
    const it = HUDED.item()
    const b = HUDED.caixas.find(c => c.id === it.id)
    return b ? [b.x, b.y] : null
  })
  console.log('caixa depois de ancorar', JSON.stringify(ancoraOk))
  await page.evaluate(() => {
    const it = HUDED.item()
    HUDED.ancorar(it, 't')
    it.x = 0
    it.y = 22
    setTab('scene')
    play()
  })
  await W(1500)
  const jogo = await page.evaluate(() => {
    const G = ED.game
    const c = G.c2
    const g = c.getContext('2d')
    const k = G.k
    const px = (x, y) => Array.from(g.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data).slice(0, 3)
    return { huds: G.hudsAtivos().map(h => h.nome), pontos: G.globals.pontos, chefe: Math.round(G.globals.chefe), barra: px(150, 25), painel: px(300, 8), coracao: px(480 - 6 - 42 + 4, 9), fundo: px(240, 200) }
  })
  console.log('jogo', JSON.stringify(jogo))
  await page.locator('#c2').screenshot({ path: path.join(__dirname, 'hud-jogo.png') })
  const escondido = await page.evaluate(async () => {
    const G = ED.game
    G.api.hud('HUD', false)
    await new Promise(r => setTimeout(r, 200))
    const g = G.c2.getContext('2d')
    const k = G.k
    return { huds: G.hudsAtivos().length, painel: Array.from(g.getImageData(Math.round(300 * k), Math.round(8 * k), 1, 1).data).slice(0, 3) }
  })
  console.log('rune.hud(false)', JSON.stringify(escondido))
  await page.evaluate(() => stop())
  const salvo = await page.evaluate(() => {
    const txt = serial(ED.P)
    const P2 = JSON.parse(txt)
    normalize(P2)
    return { huds: P2.huds.length, itens: P2.huds[0].itens.length, aot: typeof aotSource(ED.P) }
  })
  console.log('salvo', JSON.stringify(salvo))
  const vermelho = c => c[0] > 150 && c[1] < 120
  const ok = prep.itens.length === 4 && prep.caixas >= 3 && prep.insp === 'HUD' && depois.x !== antes.x && depois.y !== antes.y && ancoraOk && depois.caixa && ancoraOk[0] === depois.caixa[0] && ancoraOk[1] === depois.caixa[1] && jogo.huds.length === 1 && vermelho(jogo.coracao) && jogo.barra[0] > 150 && escondido.huds === 0 && salvo.itens === 4
  console.log('errors', errs.length ? errs.join('\n') : ok ? 'none' : 'o HUD não funcionou')
  await browser.close()
})().catch(e => {
  console.log('FALHOU', e.message.split('\n').slice(0, 6).join(' | '))
  process.exit(1)
})

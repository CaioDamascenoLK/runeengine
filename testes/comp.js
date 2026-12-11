const { chromium } = require('playwright')
const path = require('path')
const W = ms => new Promise(r => setTimeout(r, ms))
const VIDA = `const campos = {
  vida: 3,
  cor: '#ff0000',
  alvo: tipo.objeto('Alvo'),
  modo: tipo.lista('normal', ['normal', 'forte']),
  forca: tipo.faixa(0.5, 0, 1),
  tabela: [1, 2, 3]
}
let batidas = 0
function aoIniciar (e) {
  rune.vars['ini_' + e.name] = campos.vida
  rune.vars['modo_' + e.name] = campos.modo
}
function aCadaQuadro (e, dt) {
  if (campos.alvo) rune.vars['alvo_' + e.name] = campos.alvo.name
}
function levarDano (n) {
  campos.vida -= n
  batidas++
  if (campos.vida <= 0) rune.destruir(e)
  return campos.vida
}
function contar () {
  return batidas
}
`
const MOVER = `const campos = {
  velocidade: 100
}
function aCadaQuadro (e, dt) {
  e.x += campos.velocidade * dt
}
function aoDesenhar (e, g) {
  rune.vars.desenhou = (rune.vars.desenhou || 0) + 1
}
`
;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'pt-BR' })).newPage()
  const errs = []
  page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')))
  await page.goto(require('url').pathToFileURL(path.join(__dirname, '..', 'dist', 'rune-engine.html')).href)
  await page.waitForSelector('#start.on')
  await page.evaluate(() => newProject('2d'))
  await page.waitForSelector('#start', { state: 'hidden' })
  const ini = await page.evaluate(async ({ VIDA, MOVER }) => {
    const P = ED.P
    const s = scene()
    const mk = async (nome, code) => {
      const a = { id: R.uid('a'), type: 'componente', name: nome, code }
      P.assets.push(a)
      await ED.A.add(a)
      return a
    }
    const vida = await mk('Vida', VIDA)
    const mover = await mk('Mover', MOVER)
    const ent = (nome, x) => {
      const e = Object.assign(R.newEntity(nome, '2d'), { x, y: 0 })
      e.c.shape = Object.assign(R.newComp('shape'), { kind: 'rect', w: 40, h: 40, fill: '#88f' })
      s.ents.push(e)
      return e
    }
    const A = ent('A', -100)
    const B = ent('B', 100)
    compPor(A, vida)
    compPor(B, vida)
    compPor(A, mover)
    A.comps[0].v.vida = 5
    B.comps[0].v.alvo = 'A'
    B.comps[0].v.modo = 'forte'
    assetsChanged()
    refresh('all')
    select(A.id)
    await new Promise(r => setTimeout(r, 300))
    const secs = Array.from(document.querySelectorAll('#insp .isec .ihead b')).map(b => b.textContent)
    const lc = R.lerCampos(VIDA)
    return { secs, campos: lc.lista.map(c => c.k + ':' + c.__tipo), erro: lc.erro, menu: compItensMenu(B).map(i => i.label || i.head || i).slice(0, 6) }
  }, { VIDA, MOVER })
  console.log('inspetor', JSON.stringify(ini))
  const nums = page.locator('#insp .isec').filter({ hasText: 'Mover' }).locator('input[type=number]')
  await nums.first().fill('200')
  await W(200)
  const editado = await page.evaluate(() => {
    const A = scene().ents.find(e => e.name === 'A')
    return A.comps[1].v
  })
  console.log('editado no inspetor', JSON.stringify(editado))
  await page.evaluate(() => {
    const a = ED.P.assets.find(x => x.name === 'Vida')
    CODE.open({ k: 'comp', id: a.id })
  })
  await W(600)
  const cod = await page.evaluate(() => ({ label: CODE.label(), status: CODE.status.textContent }))
  console.log('editor de código', JSON.stringify(cod))
  await page.evaluate(() => {
    CODE.ta.value = CODE.ta.value.replace('vida: 3,', 'vida: 3,\n  escudo: 2,')
    CODE.changed()
    CODE.commit()
    setTab('scene')
    select(scene().ents.find(e => e.name === 'A').id)
  })
  await W(500)
  const novoCampo = await page.evaluate(() => Array.from(document.querySelectorAll('#insp .isec')).filter(s => /Vida/.test(s.querySelector('.ihead b').textContent)).map(s => Array.from(s.querySelectorAll('.f label, .f .scrub')).map(l => l.textContent.trim()).filter(Boolean)))
  console.log('campos depois de editar o código', JSON.stringify(novoCampo))
  await page.locator('#insp').screenshot({ path: path.join(__dirname, 'comp-insp.png') })
  await page.evaluate(() => play())
  await W(1500)
  const jogo = await page.evaluate(() => {
    const G = ED.game
    const api = G.api
    const A = api.achar('A')
    const B = api.achar('B')
    const r = {
      vars: Object.fromEntries(Object.entries(G.globals).filter(([k]) => /^(ini_|alvo_|modo_|desenhou)/.test(k)).map(([k, v]) => [k, k === 'desenhou' ? v > 10 : v])),
      ax: Math.round(A.x),
      nomes: api.componentes(A),
      todos: api.todosCom('Vida').map(e => e.name),
      vidaA: api.pegar(A, 'Vida').vida,
      tabela: api.pegar(A, 'vida').tabela
    }
    api.pegar(A, 'Vida').vida = 9
    r.vidaA2 = api.pegar(A, 'Vida').vida
    r.dano = api.pegar(B, 'Vida').levarDano(1)
    r.batidas = api.pegar(B, 'Vida').contar()
    api.pegar(B, 'Vida').levarDano(5)
    r.bVivo = B._alive
    r.todos2 = api.todosCom('Vida').map(e => e.name)
    r.semComp = api.pegar(A, 'Nada')
    return r
  })
  console.log('jogo', JSON.stringify(jogo))
  await page.evaluate(() => stop())
  const molde = await page.evaluate(async () => {
    const A = scene().ents.find(e => e.name === 'A')
    moldeCriar(A)
    const m = ED.P.assets.find(a => a.type === 'molde')
    const s = scene()
    const sp = R.newEntity('Fabrica', '2d')
    sp.c.script = { code: "function aoIniciar (e) {\n  const c = rune.criar('" + m.name + "', 0, 50)\n  rune.vars.cloneVida = rune.pegar(c, 'Vida').vida\n  rune.vars.cloneComps = rune.componentes(c).join(',')\n}\n" }
    s.ents.push(sp)
    refresh('all')
    play()
    await new Promise(r => setTimeout(r, 800))
    const G = ED.game
    const out = { cloneVida: G.globals.cloneVida, cloneComps: G.globals.cloneComps }
    stop()
    const aot = aotSource(ED.P)
    out.aot = aot.includes('__campos(')
    const txt = serial(ED.P)
    out.salvo = (txt.match(/"comps":/g) || []).length
    return out
  })
  console.log('molde e exportação', JSON.stringify(molde))
  await page.evaluate(() => {
    const a = ED.P.assets.find(x => x.name === 'Mover')
    window.__apagou = ASSETS.delMany([a])
  })
  await W(400)
  await page.locator('.modal button, dialog button').filter({ hasText: 'Apagar' }).last().click()
  const apagar = await page.evaluate(async () => {
    await window.__apagou
    const A = scene().ents.find(e => e.name === 'A')
    const m = ED.P.assets.find(x => x.type === 'molde')
    return { compsA: (A.comps || []).length, compsMolde: (m.ent.comps || []).length, existe: !!ED.P.assets.find(x => x.name === 'Mover') }
  })
  console.log('apagar componente', JSON.stringify(apagar))
  const ok = ini.secs.includes('Vida') && ini.secs.includes('Mover') && !ini.erro && editado.velocidade === 200 && jogo.vars.ini_A === 5 && jogo.vars.ini_B === 3 && jogo.vars.alvo_B === 'A' && jogo.vars.modo_B === 'forte' && jogo.vars.desenhou && jogo.ax > 100 && jogo.vidaA === 5 && jogo.vidaA2 === 9 && jogo.dano === 2 && jogo.batidas === 1 && !jogo.bVivo && jogo.semComp === null && molde.cloneVida === 5 && molde.aot && apagar.compsA === 1 && apagar.compsMolde === 1 && !apagar.existe && novoCampo.length && novoCampo[0].some(x => /Escudo/.test(x))
  console.log('errors', errs.length ? errs.join('\n') : ok ? 'none' : 'os componentes não funcionaram')
  await browser.close()
})().catch(e => {
  console.log('FALHOU', e.message.split('\n').slice(0, 6).join(' | '))
  process.exit(1)
})

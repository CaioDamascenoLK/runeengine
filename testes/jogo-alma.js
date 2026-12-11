const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const W = ms => new Promise(r => setTimeout(r, ms))

const JOGADOR = `function aCadaQuadro (e, dt) {
  const b = e.c.body
  if (rune.emDialogo()) {
    b.vx = 0
    b.vy = 0
    return
  }
  let x = 0
  let y = 0
  if (rune.tecla('ArrowLeft') || rune.tecla('A')) x -= 1
  if (rune.tecla('ArrowRight') || rune.tecla('D')) x += 1
  if (rune.tecla('ArrowUp') || rune.tecla('W')) y -= 1
  if (rune.tecla('ArrowDown') || rune.tecla('S')) y += 1
  const n = Math.hypot(x, y) || 1
  b.vx = x / n * 240
  b.vy = y / n * 240
}

async function aoApertar (e, tecla) {
  if (tecla !== 'Z' && tecla !== 'E' && tecla !== 'Enter') return
  if (rune.emDialogo()) return
  const m = rune.achar('Musgo')
  if (m && Math.hypot(m.x - e.x, m.y - e.y) < 140) {
    const r = await rune.dialogo([
      'Musgo: oi, pequena alma.',
      'Musgo: lá na frente mora o Guardião de Pedra.',
      'Musgo: ele joga pedrinhas em quem tenta passar.',
      'Musgo: quer que eu te ensine a desviar?',
      '> Quero | Não preciso'
    ])
    if (r.escolha === 1) {
      rune.globais.aprendeu = true
      await rune.dialogo(['Musgo: use as setas pra mexer a sua alma.', 'Musgo: não encoste nas pedrinhas brancas!', 'Musgo: e se não quiser brigar... poupe ele.'])
    } else await rune.dialogo(['Musgo: hm. boa sorte, então.'])
    return
  }
  const p = rune.achar('Placa')
  if (p && Math.hypot(p.x - e.x, p.y - e.y) < 120) await rune.dialogo(['* "Siga em frente. O Guardião não morde."', '* (tem um desenho de pedra sorrindo)'])
}

function aoColidir (e, outro) {
  if (outro.name === 'Porta') rune.cena('Batalha')
}
`

const ALMA = `function aCadaQuadro (e, dt) {
  const cx = 640
  const cy = 520
  const w = 340
  const h = 220
  if (rune.globais.fase !== 'desviar') return
  let x = 0
  let y = 0
  if (rune.tecla('ArrowLeft') || rune.tecla('A')) x -= 1
  if (rune.tecla('ArrowRight') || rune.tecla('D')) x += 1
  if (rune.tecla('ArrowUp') || rune.tecla('W')) y -= 1
  if (rune.tecla('ArrowDown') || rune.tecla('S')) y += 1
  const v = 210
  e.x = Math.max(cx - w / 2 + 12, Math.min(cx + w / 2 - 12, e.x + x * v * dt))
  e.y = Math.max(cy - h / 2 + 12, Math.min(cy + h / 2 - 12, e.y + y * v * dt))
  e.vars.inv = Math.max(0, (e.vars.inv || 0) - dt)
}

function aoColidir (e, outro) {
  if (outro.tag !== 'pedra' || rune.globais.fase !== 'desviar' || (e.vars.inv || 0) > 0) return
  rune.globais.hp = Math.max(0, rune.globais.hp - 3)
  e.vars.inv = 0.8
  rune.tocar('dano')
  rune.tremer(6, 0.2)
  rune.destruir(outro)
  rune.escrever(rune.achar('HP'), 'HP ' + rune.globais.hp + ' / 20')
}
`

const GUARDIAO = `async function aoIniciar (e) {
  rune.globais.hp = 20
  rune.globais.fase = 'falar'
  rune.escrever(rune.achar('HP'), 'HP 20 / 20')
  await rune.esperar(0.6)
  const r = await rune.dialogo(['Guardião: alto lá!', 'Guardião: ninguém passa pelas Ruínas.', '> Lutar | Poupar'])
  if (r.escolha === 2) {
    if (rune.globais.aprendeu) {
      await rune.dialogo(['Guardião: ...você não quer brigar?', 'Guardião: o Musgo te mandou, né.', 'Guardião: hm. pode passar.'])
      rune.globais.final = 'paz'
      rune.cena('Fim')
      return
    }
    await rune.dialogo(['Guardião: poupar? HA!', 'Guardião: prove que aguenta primeiro.'])
  }
  rune.globais.fase = 'desviar'
  rune.globais.t = 0
}

function aCadaQuadro (e, dt) {
  if (rune.globais.fase !== 'desviar') return
  rune.globais.t += dt
  e.vars.cd = (e.vars.cd || 0) - dt
  const t = rune.globais.t
  if (e.vars.cd <= 0) {
    e.vars.cd = t < 6 ? 0.55 : t < 12 ? 0.38 : 0.28
    const lado = Math.floor(Math.random() * 3)
    if (lado === 0) {
      const p = rune.criar('Pedrinha', 480 + Math.random() * 320, 395)
      p.rz = 90
    } else if (lado === 1) {
      const p = rune.criar('Pedrinha', 455, 425 + Math.random() * 190)
      p.rz = 0
    } else {
      const p = rune.criar('Pedrinha', 825, 425 + Math.random() * 190)
      p.rz = 180
    }
  }
  if (rune.globais.hp <= 0) {
    rune.globais.fase = 'fim'
    rune.dialogo(['* Não desista.', '* Você ainda pode tentar de novo!']).then(() => rune.reiniciar())
    return
  }
  if (t >= 18) {
    rune.globais.fase = 'fim'
    for (const p of rune.todos('pedra')) rune.destruir(p)
    rune.tocar('vitoria')
    rune.dialogo(['Guardião: ...chega.', 'Guardião: você é mais forte do que parece.', 'Guardião: pode passar.']).then(() => {
      rune.globais.final = 'luta'
      rune.cena('Fim')
    })
  }
}
`

const FIM = `function aoIniciar (e) {
  const paz = rune.globais.final === 'paz'
  rune.escrever(e, paz ? 'FINAL DA PAZ\\nVocê passou sem brigar.' : 'VOCÊ VENCEU\\nO Guardião deixou você passar.')
}

function aoApertar (e, tecla) {
  if (tecla === 'R' || tecla === 'Enter') {
    rune.globais.aprendeu = false
    rune.cena('Ruínas')
  }
}
`

;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] })
  const page = await (await browser.newContext({ viewport: { width: 1300, height: 820 }, locale: 'pt-BR' })).newPage()
  const errs = []
  page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')))
  await page.goto(require('url').pathToFileURL(path.join(__dirname, '..', 'dist', 'rune-engine.html')).href)
  await page.waitForSelector('#start.on')
  await page.evaluate(() => newProject('2d'))
  await page.waitForSelector('#start', { state: 'hidden' })
  await page.evaluate(async ({ JOGADOR, ALMA, GUARDIAO, FIM }) => {
    const P = ED.P
    P.name = 'Alma de Musgo'
    const som = async (nome, kind, tries) => {
      const p = SOMLAB.gen(kind)
      const a = { id: R.uid('a'), type: 'audio', name: nome, src: SOMLAB.wav(SOMLAB.synth(p, 1)) }
      P.assets.push(a)
      await ED.A.add(a)
    }
    await som('dano', 'dano')
    await som('vitoria', 'poder')
    const cv = document.createElement('canvas')
    cv.width = 32
    cv.height = 32
    const g = cv.getContext('2d')
    g.fillStyle = '#ff2a3a'
    g.beginPath()
    g.moveTo(16, 29)
    g.bezierCurveTo(2, 18, 0, 8, 8, 4)
    g.bezierCurveTo(12, 2, 15, 5, 16, 8)
    g.bezierCurveTo(17, 5, 20, 2, 24, 4)
    g.bezierCurveTo(32, 8, 30, 18, 16, 29)
    g.fill()
    const heart = { id: R.uid('a'), type: 'image', name: 'alma', frames: [cv.toDataURL()], fps: 8, filtro: 'nitido' }
    P.assets.push(heart)
    await ED.A.add(heart)
    const cv2 = document.createElement('canvas')
    cv2.width = 48
    cv2.height = 48
    const g2 = cv2.getContext('2d')
    g2.fillStyle = '#6fcf6f'
    g2.beginPath()
    g2.ellipse(24, 28, 20, 16, 0, 0, Math.PI * 2)
    g2.fill()
    g2.fillStyle = '#4ea84e'
    g2.beginPath()
    g2.ellipse(14, 22, 6, 5, 0, 0, Math.PI * 2)
    g2.ellipse(32, 18, 7, 6, 0, 0, Math.PI * 2)
    g2.fill()
    g2.fillStyle = '#111'
    g2.fillRect(17, 28, 4, 5)
    g2.fillRect(27, 28, 4, 5)
    const musgoImg = { id: R.uid('a'), type: 'image', name: 'Musgo', frames: [cv2.toDataURL()], fps: 8, filtro: 'nitido' }
    P.assets.push(musgoImg)
    await ED.A.add(musgoImg)
    const s1 = scene()
    s1.name = 'Ruínas'
    s1.gravity = 0
    s1.bg = '#0d0a14'
    const box = (name, x, y, w, h, fill, solid, stroke) => {
      const e = makeEnt('shape', { x, y })
      e.name = name
      Object.assign(e, { x, y })
      Object.assign(e.c.shape, { kind: 'rect', w, h, fill, stroke: stroke || fill, line: stroke ? 3 : 0, radius: 0 })
      if (solid) e.c.body = Object.assign(R.newComp('body'), { kind: 'static', gravity: false })
      return e
    }
    box('Chão', 640, 360, 1180, 300, '#2b2140')
    box('Parede de cima', 640, 195, 1180, 30, '#4a3a6b', true)
    box('Parede de baixo', 640, 525, 1180, 30, '#4a3a6b', true)
    box('Parede esquerda', 35, 360, 30, 360, '#4a3a6b', true)
    const porta = box('Porta', 1215, 360, 40, 120, '#ffd36b')
    porta.c.body = Object.assign(R.newComp('body'), { kind: 'trigger', gravity: false })
    box('Parede da porta cima', 1215, 255, 40, 90, '#4a3a6b', true)
    box('Parede da porta baixo', 1215, 465, 40, 90, '#4a3a6b', true)
    const placa = box('Placa', 420, 250, 70, 40, '#8a6a4a', true, '#5a4030')
    const musgo = makeEnt('sprite', { x: 760, y: 300 }, { img: musgoImg.id, name: 'Musgo' })
    Object.assign(musgo, { x: 760, y: 300, sx: 2, sy: 2 })
    musgo.c.body = Object.assign(R.newComp('body'), { kind: 'static', gravity: false })
    musgo.c.movimento = Object.assign(R.newComp('movimento'), { tipo: 'flutuar', dist: 4, vel: 0.6 })
    const p = makeEnt('shape', { x: 150, y: 400 })
    p.name = 'Criança'
    Object.assign(p, { x: 150, y: 400 })
    Object.assign(p.c.shape, { kind: 'round', w: 38, h: 46, fill: '#ffd36b', stroke: '#3a2a10', line: 3, radius: 14 })
    p.c.body = Object.assign(R.newComp('body'), { kind: 'dyn', gravity: false })
    p.c.script = Object.assign(R.newComp('script'), { code: JOGADOR })
    const dica = makeEnt('text', { x: 640, y: 640 })
    Object.assign(dica, { x: 640, y: 640 })
    Object.assign(dica.c.text, { text: 'Setas andam · Z conversa · vá até a porta amarela', size: 22, color: '#bfb3d9', bold: false })
    addScene('2d')
    const s2 = scene()
    s2.name = 'Batalha'
    s2.gravity = 0
    s2.bg = '#000000'
    const g3 = makeEnt('shape', { x: 640, y: 170 })
    g3.name = 'Guardião'
    Object.assign(g3, { x: 640, y: 170 })
    Object.assign(g3.c.shape, { kind: 'hex', w: 150, h: 150, fill: '#8d8a99', stroke: '#ffffff', line: 4 })
    g3.c.movimento = Object.assign(R.newComp('movimento'), { tipo: 'flutuar', dist: 10, vel: 0.4 })
    g3.c.script = Object.assign(R.newComp('script'), { code: GUARDIAO })
    const nm = makeEnt('text', { x: 640, y: 280 })
    Object.assign(nm, { x: 640, y: 280 })
    Object.assign(nm.c.text, { text: 'GUARDIÃO DE PEDRA', size: 24, color: '#ffffff' })
    const arena = box('Caixa', 640, 520, 340, 220, '#000000', false, '#ffffff')
    arena.c.shape.line = 5
    const alma = makeEnt('sprite', { x: 640, y: 520 }, { img: heart.id, name: 'Alma' })
    Object.assign(alma, { x: 640, y: 520 })
    alma.c.sprite.w = 22
    alma.c.sprite.h = 22
    alma.c.body = Object.assign(R.newComp('body'), { kind: 'trigger', gravity: false, w: 14, h: 14 })
    alma.c.script = Object.assign(R.newComp('script'), { code: ALMA })
    const hp = makeEnt('text', { x: 1080, y: 660 })
    hp.name = 'HP'
    Object.assign(hp, { x: 1080, y: 660 })
    Object.assign(hp.c.text, { text: 'HP 20 / 20', size: 28, color: '#ffd36b' })
    const pd = makeEnt('shape', { x: 200, y: 680 })
    pd.name = 'Pedrinha'
    Object.assign(pd, { x: 200, y: 680 })
    pd.tag = 'pedra'
    Object.assign(pd.c.shape, { kind: 'circle', w: 14, h: 14, fill: '#ffffff', stroke: '#ffffff', line: 0 })
    pd.c.body = Object.assign(R.newComp('body'), { kind: 'trigger', gravity: false })
    pd.c.movimento = Object.assign(R.newComp('movimento'), { tipo: 'bala', vel: 230, vida: 2.2 })
    moldeCriar(pd)
    const sc2 = scene()
    sc2.ents = sc2.ents.filter(x => x !== pd)
    addScene('2d')
    const s3 = scene()
    s3.name = 'Fim'
    s3.bg = '#0d0a14'
    const fim = makeEnt('text', { x: 640, y: 330 })
    Object.assign(fim, { x: 640, y: 330 })
    Object.assign(fim.c.text, { text: 'FIM', size: 46, color: '#ffd36b' })
    fim.c.script = Object.assign(R.newComp('script'), { code: FIM })
    const fim2 = makeEnt('text', { x: 640, y: 470 })
    Object.assign(fim2, { x: 640, y: 470 })
    Object.assign(fim2.c.text, { text: 'Obrigado por jogar! · Enter joga de novo', size: 24, color: '#bfb3d9', bold: false })
    for (const sc of P.scenes) {
      const cam = sc.ents.find(x => x.c.camera)
      if (cam) {
        cam.x = 640
        cam.y = 360
      }
    }
    P.start = s1.id
    openScene(s1.id)
    touch()
  }, { JOGADOR, ALMA, GUARDIAO, FIM })
  const json = await page.evaluate(() => serial(ED.P))
  fs.writeFileSync(path.join(__dirname, '..', 'exemplos', 'Alma-de-Musgo.rune'), json)
  console.log('saved', (json.length / 1024).toFixed(0) + ' KB')
  await page.evaluate(() => play(true))
  await W(1500)
  await page.screenshot({ path: path.join(__dirname, 'alma-1.png') })
  await page.evaluate(() => { const p = ED.game.achar ? null : null; const G = ED.game; const c = G.find('Criança'); c.x = 700; c.y = 330 })
  await W(300)
  await page.keyboard.press('Z')
  await W(1200)
  await page.screenshot({ path: path.join(__dirname, 'alma-2.png') })
  const d1 = await page.evaluate(() => ED.game.dlg ? [ED.game.dlg.i, ED.game.dlg.nome.textContent, ED.game.dlg.txt.textContent] : null)
  console.log('dialogo', JSON.stringify(d1))
  let guard = 0
  while (guard++ < 12) {
    const st = await page.evaluate(() => ED.game.dlg ? [ED.game.dlg.i, ED.game.dlg.done, (ED.game.dlg.list[ED.game.dlg.i].esc || []).length] : null)
    if (!st) break
    await page.keyboard.press('Z')
    await W(250)
  }
  console.log('aprendeu', await page.evaluate(() => ED.game.globals.aprendeu))
  await page.evaluate(() => { const c = ED.game.find('Criança'); c.x = 1185; c.y = 360 })
  await W(1500)
  console.log('cena', await page.evaluate(() => ED.game.scene.name))
  await W(2500)
  await page.screenshot({ path: path.join(__dirname, 'alma-3.png') })
  console.log('batalha dlg', await page.evaluate(() => ED.game.dlg ? ED.game.dlg.txt.textContent : null))
  guard = 0
  while (guard++ < 10) {
    const st = await page.evaluate(() => ED.game.dlg ? [ED.game.dlg.done, (ED.game.dlg.list[ED.game.dlg.i].esc || []).length] : null)
    if (!st) break
    await page.keyboard.press('Z')
    await W(300)
  }
  await W(3500)
  const b = await page.evaluate(() => ({ fase: ED.game.globals.fase, pedras: ED.game.ents.filter(e => e._alive && e.tag === 'pedra').length, hp: ED.game.globals.hp }))
  console.log('luta', JSON.stringify(b))
  await page.screenshot({ path: path.join(__dirname, 'alma-4.png') })
  await page.evaluate(() => stop())
  console.log('errors', errs.length ? errs.join('\n') : 'none')
  await browser.close()
})()

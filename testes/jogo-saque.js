const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const W = ms => new Promise(r => setTimeout(r, ms))

const JOGADOR = `function aoIniciar (e) {
  const G = rune.globais
  G.arma = { nome: 'Pistola Enferrujada', rar: 0, dano: 18, cad: 0.32 }
  e.c.fps.cadencia = G.arma.cad
}

function aoAtirar (e, alvo) {
  rune.tocar('tiro', 0.5)
}

function aoColidir (e, outro) {
  if (outro.tag !== 'saque' || !outro._alive) return
  const G = rune.globais
  const a = outro.vars.arma
  if (!a) return
  G.arma = a
  e.c.fps.cadencia = a.cad
  rune.destruir(outro)
  rune.tocar(a.rar >= 3 ? 'lendario' : 'pegar', 0.7)
  G.aviso = { txt: a.nome + '  ·  dano ' + a.dano, t: 2.2, cor: G.cores[a.rar] }
}
`

const BANDIDO = `function aoIniciar (e) {
  e.vars.vida = e.name.startsWith('Chefe') ? 500 : 70 + rune.globais.onda * 15
  e.vars.cd = 0
}

function aCadaQuadro (e, dt) {
  e.c.mesh.glow = Math.max(0, (e.c.mesh.glow || 0) - dt * 4)
  const j = rune.achar('Jogador')
  if (!j || rune.globais.fim) {
    e.c.movimento.on = false
    return
  }
  const d = Math.hypot(j.x - e.x, j.z - e.z)
  e.vars.cd -= dt
  if (d < 2 && e.vars.cd <= 0) {
    e.vars.cd = 0.8
    rune.globais.vida = Math.max(0, rune.globais.vida - (e.name.startsWith('Chefe') ? 14 : 6))
    rune.tocar('dano', 0.6)
  }
}

function aoLevarTiro (e, quem) {
  if (!e._alive) return
  e.vars.vida -= rune.globais.arma.dano
  e.c.mesh.glow = 1
  if (e.vars.vida > 0) return
  rune.globais.mortos++
  const chefe = e.name.startsWith('Chefe')
  if (chefe || Math.random() < 0.55) {
    const p = rune.criar('Saque', e.x, 0.9, e.z)
    const r = Math.random()
    const rar = chefe ? 4 : r < 0.02 ? 4 : r < 0.08 ? 3 : r < 0.22 ? 2 : r < 0.5 ? 1 : 0
    const tipos = [['Pistola', 26, 0.3], ['Fuzil', 16, 0.1], ['Escopeta', 60, 0.7], ['Revólver', 44, 0.45], ['Metralhadora', 12, 0.06]]
    const tp = tipos[Math.floor(Math.random() * tipos.length)]
    const mult = [1, 1.35, 1.8, 2.5, 3.6][rar]
    const dano = Math.round(tp[1] * mult * (0.9 + Math.random() * 0.3))
    p.vars.arma = { nome: tp[0] + ' ' + rune.globais.nomes[rar], rar, dano, cad: tp[2] }
    p.c.mesh.color = rune.globais.cores[rar]
    p.c.mesh.glow = rar >= 3 ? 0.7 : 0.35
  }
  rune.destruir(e)
}
`

const RODADA = `function aoIniciar (e) {
  const G = rune.globais
  G.vida = 100
  G.mortos = 0
  G.onda = 0
  G.fim = false
  G.cores = ['#e8e8e8', '#4be06a', '#3d9cff', '#b45cff', '#ff9a1f']
  G.nomes = ['Comum', 'Incomum', 'Rara', 'Épica', 'Lendária']
  G.aviso = null
  e.vars.espera = 2
}

function aCadaQuadro (e, dt) {
  const G = rune.globais
  const vivos = rune.todos('bandido').length
  rune.escrever(rune.achar('Vida'), '♥ ' + Math.ceil(G.vida))
  rune.escrever(rune.achar('Onda'), 'Onda ' + Math.max(1, G.onda) + ' / 3  ·  bandidos ' + vivos)
  const a = rune.achar('Arma')
  if (a && G.arma) {
    rune.escrever(a, G.arma.nome + '  ·  dano ' + G.arma.dano)
    a.c.text.color = G.cores[G.arma.rar]
  }
  const av = rune.achar('Aviso')
  if (G.aviso) {
    G.aviso.t -= dt
    rune.escrever(av, G.aviso.txt)
    av.c.text.color = G.aviso.cor || '#ffffff'
    if (G.aviso.t <= 0) G.aviso = null
  } else if (!G.fim) rune.escrever(av, '')
  if (G.fim) return
  if (G.vida <= 0) {
    G.fim = true
    G.aviso = { txt: 'VOCÊ CAIU!  tentando de novo…', t: 99, cor: '#ff5a4a' }
    rune.esperar(3.5).then(() => rune.reiniciar())
    return
  }
  if (vivos > 0) return
  e.vars.espera -= dt
  if (e.vars.espera > 0) return
  if (G.onda >= 3) {
    G.fim = true
    G.aviso = { txt: 'VOCÊ LIMPOU O DESERTO!  Arma final: ' + G.arma.nome, t: 99, cor: '#ff9a1f' }
    rune.tocar('lendario')
    return
  }
  G.onda++
  e.vars.espera = 2.5
  const n = 2 + G.onda * 2
  let i = 0
  while (i < n) {
    const ang = Math.random() * Math.PI * 2
    rune.criar('Bandido', Math.cos(ang) * 24, 1, Math.sin(ang) * 24)
    i++
  }
  if (G.onda === 3) {
    const c = rune.criar('Bandido', 0, 1.6, -26)
    c.name = 'Chefe Bruto'
    c.sx = 1.5
    c.sy = 2.4
    c.sz = 1.5
    c.c.mesh.color = '#d6402a'
    c.vars.vida = 500
    c.c.movimento.vel = 2.2
  }
  G.aviso = { txt: G.onda === 3 ? 'ONDA FINAL  ·  o Chefe Bruto chegou!' : 'ONDA ' + G.onda, t: 2, cor: '#ffe14a' }
  rune.tocar('onda', 0.6)
}
`

;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] })
  const page = await (await browser.newContext({ viewport: { width: 1300, height: 820 }, locale: 'pt-BR' })).newPage()
  const errs = []
  page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')))
  await page.goto(require('url').pathToFileURL(path.join(__dirname, '..', 'dist', 'rune-engine.html')).href)
  await page.waitForSelector('#start.on')
  await page.evaluate(() => newProject('3d'))
  await page.waitForSelector('#start', { state: 'hidden' })
  await page.evaluate(async ({ JOGADOR, BANDIDO, RODADA }) => {
    const P = ED.P
    P.name = 'Caçador de Saque'
    const add = async a => {
      P.assets.push(a)
      await ED.A.add(a)
      return a
    }
    const som = async (nome, kind, vol) => {
      const p = SOMLAB.gen(kind)
      if (vol) p.vol = vol
      return add({ id: R.uid('a'), type: 'audio', name: nome, src: SOMLAB.wav(SOMLAB.synth(p, 1)) })
    }
    await som('tiro', 'tiro')
    await som('dano', 'dano')
    await som('pegar', 'moeda')
    await som('lendario', 'poder')
    await som('onda', 'clique')
    const tex = async (nome, w, hh, draw) => {
      const cv = document.createElement('canvas')
      cv.width = w
      cv.height = hh
      draw(cv.getContext('2d'), w, hh)
      return add({ id: R.uid('a'), type: 'image', name: nome, frames: [cv.toDataURL('image/png')], fps: 8 })
    }
    const risco = await tex('terra riscada', 256, 256, (g, w, hh) => {
      g.fillStyle = '#c98f55'
      g.fillRect(0, 0, w, hh)
      g.strokeStyle = '#7a4c25'
      g.lineWidth = 2
      let i = 0
      while (i < 90) {
        const x = Math.random() * w
        const y = Math.random() * hh
        g.beginPath()
        g.moveTo(x, y)
        g.lineTo(x + (Math.random() - 0.5) * 30, y + (Math.random() - 0.5) * 30)
        g.stroke()
        i++
      }
      g.fillStyle = '#b57b45'
      i = 0
      while (i < 60) {
        g.beginPath()
        g.arc(Math.random() * w, Math.random() * hh, 2 + Math.random() * 6, 0, Math.PI * 2)
        g.fill()
        i++
      }
    })
    const s = scene()
    s.name = 'Deserto'
    Object.assign(s, { ceu: 'tarde', ceuTopo: R.R3D.SKY.tarde.top, ceuHorizonte: R.R3D.SKY.tarde.hor, brilho: 0.3, fog: 0.014, ambient: '#7a5a6a', saturacao: 0.12, contraste: 0.12, vinheta: 0.35 })
    for (const x of s.ents.slice()) if (x.name === 'Chão' || x.name === 'Luz') s.ents.splice(s.ents.indexOf(x), 1)
    const sol = s.ents.find(x => x.c.light && x.c.light.tipo === 'sol')
    if (sol) Object.assign(sol.c.light, { color: '#ffc58a', power: 1.2 })
    const chao = makeEnt('cube', { x: 0, y: -0.1, z: 0 })
    chao.name = 'Chão'
    Object.assign(chao, { x: 0, y: -0.1, z: 0, sx: 80, sy: 0.2, sz: 80, solido: true })
    Object.assign(chao.c.mesh, { color: '#c9a07a', tex: risco.id, texModo: 'mundo', texTam: 6, toon: true, outline: 0 })
    let n = 0
    for (const [x, z, r, hh] of [[-18, -12, 3, 7], [16, -20, 4, 9], [22, 10, 3, 6], [-24, 16, 5, 8], [6, 26, 2.5, 5], [-6, -28, 3, 6], [30, -4, 2, 4], [-30, -4, 2.5, 5]]) {
      n++
      const m = makeEnt('cylinder', { x, y: hh / 2, z })
      m.name = 'Mesa ' + n
      Object.assign(m, { x, y: hh / 2, z, sx: r * 2, sy: hh, sz: r * 2, solido: true })
      Object.assign(m.c.mesh, { color: '#b8693a', toon: true, outline: 0.05 })
      const topo = makeEnt('cylinder', { x, y: hh + 0.3, z })
      topo.name = 'Topo ' + n
      Object.assign(topo, { x, y: hh + 0.3, z, sx: r * 2.4, sy: 0.6, sz: r * 2.4, solido: true })
      Object.assign(topo.c.mesh, { color: '#d98b4c', toon: true, outline: 0.05 })
    }
    for (const [x, z] of [[-8, 6], [9, -6], [-12, -18], [14, 16], [0, -14]]) {
      const c = makeEnt('cube', { x, y: 0.7, z })
      c.name = 'Caixote'
      Object.assign(c, { x, y: 0.7, z, sx: 2.2, sy: 1.4, sz: 1.4, solido: true })
      Object.assign(c.c.mesh, { color: '#5f7a3a', toon: true, outline: 0.05 })
    }
    const j = makeEnt('fps', { x: 0, y: 1.2, z: 10 })
    Object.assign(j, { x: 0, y: 1.2, z: 10, ry: 0 })
    j.c.script = Object.assign(R.newComp('script'), { code: JOGADOR })
    const b = makeEnt('cylinder', { x: 40, y: 1, z: 40 })
    b.name = 'Bandido'
    b.tag = 'bandido'
    Object.assign(b, { x: 40, y: 1, z: 40, sx: 0.8, sy: 1.9, sz: 0.8 })
    Object.assign(b.c.mesh, { color: '#6a3fa8', toon: true, outline: 0.06 })
    b.c.body = Object.assign(R.newComp('body'), { kind: 'dyn', gravity: true })
    b.c.movimento = Object.assign(R.newComp('movimento'), { tipo: 'seguir', alvo: 'Jogador', vel: 3.4, dist: 1.4 })
    b.c.script = Object.assign(R.newComp('script'), { code: BANDIDO })
    moldeCriar(b)
    s.ents.splice(s.ents.indexOf(b), 1)
    const q = makeEnt('cube', { x: 40, y: 0.9, z: 42 })
    q.name = 'Saque'
    q.tag = 'saque'
    Object.assign(q, { x: 40, y: 0.9, z: 42, sx: 0.9, sy: 0.35, sz: 0.35 })
    Object.assign(q.c.mesh, { color: '#e8e8e8', toon: true, outline: 0.05, glow: 0.35 })
    q.c.body = Object.assign(R.newComp('body'), { kind: 'trigger', gravity: false, w: 1.4, h: 2, d: 1.4 })
    q.c.movimento = Object.assign(R.newComp('movimento'), { tipo: 'girar', eixo: 'y', vel: 0.4 })
    moldeCriar(q)
    s.ents.splice(s.ents.indexOf(q), 1)
    const ui = (nome, x, y, txt, size, color, align) => {
      const e = makeEnt('text', { x, y })
      e.name = nome
      e.layer = 'ui'
      Object.assign(e, { x, y })
      Object.assign(e.c.text, { text: txt, size, color, align: align || 'center', stroke: '#1a0f0a', line: 6 })
      return e
    }
    ui('Vida', 110, 668, '♥ 100', 44, '#ff6a5a', 'left')
    ui('Arma', 1170, 668, 'Pistola Enferrujada · dano 18', 28, '#e8e8e8', 'right')
    ui('Onda', 640, 44, 'Onda 1 / 3', 30, '#ffe14a')
    ui('Aviso', 640, 250, '', 44, '#ffffff')
    ui('Ajuda', 640, 84, 'mate bandidos · pegue as armas que eles soltam · a cor diz a raridade', 17, '#ffffffcc')
    const r = makeEnt('empty', { x: 0, y: 0, z: 0 })
    r.name = 'Rodada'
    r.c.script = Object.assign(R.newComp('script'), { code: RODADA })
    P.start = s.id
    select(null)
    touch()
  }, { JOGADOR, BANDIDO, RODADA })
  const json = await page.evaluate(() => serial(ED.P))
  fs.writeFileSync(path.join(__dirname, '..', 'exemplos', 'Cacador-de-Saque.rune'), json)
  console.log('saved', (json.length / 1024).toFixed(0) + ' KB')
  await page.evaluate(() => play())
  await W(6000)
  const st = await page.evaluate(() => { const G = ED.game; return { onda: G.globals.onda, bandidos: G.ents.filter(e => e._alive && e.tag === 'bandido').length, vida: G.globals.vida } })
  console.log('onda', JSON.stringify(st))
  let k = 0
  while (k < 30) {
    await page.evaluate(() => {
      const G = ED.game
      const j = G.find('Jogador')
      const c = G.camEnt(j._L)
      const alvo = G.ents.filter(e => e._alive && e.tag === 'bandido').sort((a, b) => Math.hypot(a.x - j.x, a.z - j.z) - Math.hypot(b.x - j.x, b.z - j.z))[0]
      if (!alvo) return
      j.ry = Math.atan2(-(alvo.x - c.x), -(alvo.z - c.z)) * 180 / Math.PI
      c.ry = j.ry
      c.rx = Math.atan2(alvo.y - c.y, Math.hypot(alvo.x - c.x, alvo.z - c.z)) * 180 / Math.PI
      j._pitch = c.rx
      j._nextShot = 0
      G.shoot(j)
    })
    await W(120)
    k++
  }
  const st2 = await page.evaluate(() => { const G = ED.game; return { mortos: G.globals.mortos, saques: G.ents.filter(e => e._alive && e.tag === 'saque').map(e => e.vars.arma ? e.vars.arma.nome + ':' + e.vars.arma.dano : '?'), vida: G.globals.vida } })
  console.log('combate', JSON.stringify(st2))
  const pick = await page.evaluate(() => {
    const G = ED.game
    const s = G.ents.find(e => e._alive && e.tag === 'saque')
    if (!s) return null
    const j = G.find('Jogador')
    j.x = s.x
    j.z = s.z
    return s.vars.arma.nome
  })
  await W(900)
  await page.evaluate(() => {
    const G = ED.game
    const j = G.find('Jogador')
    const c = G.camEnt(j._L)
    const alvo = G.ents.filter(e => e._alive && e.tag === 'bandido').sort((a, b) => Math.hypot(a.x - j.x, a.z - j.z) - Math.hypot(b.x - j.x, b.z - j.z))[0]
    if (alvo) {
      j.ry = Math.atan2(-(alvo.x - c.x), -(alvo.z - c.z)) * 180 / Math.PI
      j._pitch = -4
    }
  })
  await W(900)
  console.log('pegou', pick, '->', await page.evaluate(() => JSON.stringify(ED.game.globals.arma)))
  await page.screenshot({ path: path.join(__dirname, 'saque-1.png') })
  await page.evaluate(() => stop())
  console.log('errors', errs.length ? errs.join('\n') : 'none')
  await browser.close()
})()

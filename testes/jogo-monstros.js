const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const W = ms => new Promise(r => setTimeout(r, ms))

const JOGADOR = `function aoIniciar (e) {
  const G = rune.globais
  if (G.volta) {
    e.x = G.volta[0]
    e.z = G.volta[1]
    G.volta = null
  }
  e.vars.mov = null
}

function aCadaQuadro (e, dt) {
  if (rune.emDialogo()) return
  const m = e.vars.mov
  if (m) {
    m.t = Math.min(1, m.t + dt * 4.5)
    e.x = m.x0 + (m.x1 - m.x0) * m.t
    e.z = m.z0 + (m.z1 - m.z0) * m.t
    e.y = 0.55 + Math.sin(m.t * Math.PI) * 0.08
    if (m.t >= 1) {
      e.vars.mov = null
      chegou(e)
    }
    return
  }
  let dx = 0
  let dz = 0
  if (rune.tecla('ArrowLeft') || rune.tecla('A')) dx = -1
  else if (rune.tecla('ArrowRight') || rune.tecla('D')) dx = 1
  else if (rune.tecla('ArrowUp') || rune.tecla('W')) dz = -1
  else if (rune.tecla('ArrowDown') || rune.tecla('S')) dz = 1
  if (!dx && !dz) return
  e.ry = dx > 0 ? -90 : dx < 0 ? 90 : dz < 0 ? 0 : 180
  const nx = Math.round(e.x) + dx
  const nz = Math.round(e.z) + dz
  if (bloqueado(nx, nz)) return
  e.vars.mov = { x0: e.x, z0: e.z, x1: nx, z1: nz, t: 0 }
}

function bloqueado (x, z) {
  if (Math.abs(x) > 11 || Math.abs(z) > 11) return true
  for (const o of rune.todos('parede')) {
    if (Math.abs(o.x - x) < (o.sx || 1) / 2 + 0.2 && Math.abs(o.z - z) < (o.sz || 1) / 2 + 0.2) return true
  }
  return false
}

function chegou (e) {
  for (const g of rune.todos('grama')) {
    if (Math.abs(g.x - e.x) < 0.5 && Math.abs(g.z - e.z) < 0.5 && Math.random() < 0.2) {
      rune.globais.volta = [e.x, e.z]
      rune.tocar('encontro')
      rune.cena('Batalha')
      return
    }
  }
}

async function aoApertar (e, tecla) {
  if (tecla !== 'Z' && tecla !== 'E' && tecla !== 'Enter') return
  if (rune.emDialogo()) return
  const p = rune.achar('Professora')
  if (p && Math.hypot(p.x - e.x, p.z - e.z) < 1.6) {
    await rune.dialogo(['Professora: olá! cuidado na grama alta.', 'Professora: os Monstrinhos selvagens adoram se esconder lá.', 'Professora: o seu Brotinho vai te proteger!'])
    return
  }
  const c = rune.achar('Placa')
  if (c && Math.hypot(c.x - e.x, c.z - e.z) < 1.6) await rune.dialogo(['VILA BROTO', 'A grama alta fica ao norte e a leste.'])
}
`

const BATALHA = `async function aoIniciar (e) {
  const G = rune.globais
  if (G.meuHp === undefined || G.meuHp <= 0) G.meuHp = 40
  const tipos = [['Faiscão', 28, 'faísca'], ['Pedrito', 36, 'pedrada'], ['Bolhinha', 30, 'jato d’água']]
  const t = tipos[Math.floor(Math.random() * tipos.length)]
  for (const x of tipos) {
    const o = rune.achar(x[0])
    if (o) o.hide = x[0] !== t[0]
  }
  e.vars.nome = t[0]
  e.vars.hp = t[1]
  e.vars.max = t[1]
  e.vars.golpe = t[2]
  barras(e)
  await rune.dialogo(['Um ' + t[0] + ' selvagem apareceu!', 'Vai, Brotinho!'])
  turno(e)
}

function barras (e) {
  const G = rune.globais
  rune.escrever(rune.achar('Nome inimigo'), e.vars.nome + '  Nv. 4')
  rune.escrever(rune.achar('HP meu'), 'HP ' + G.meuHp + ' / 40')
  const b1 = rune.achar('Barra inimigo')
  const w1 = 220 * Math.max(0, e.vars.hp) / e.vars.max
  b1.c.shape.w = Math.max(1, w1)
  b1.x = 150 + w1 / 2
  b1.c.shape.fill = w1 > 110 ? '#4be06a' : w1 > 50 ? '#ffd23f' : '#ff4a3a'
  const b2 = rune.achar('Barra minha')
  const w2 = 220 * Math.max(0, G.meuHp) / 40
  b2.c.shape.w = Math.max(1, w2)
  b2.x = 930 + w2 / 2
  b2.c.shape.fill = w2 > 110 ? '#4be06a' : w2 > 50 ? '#ffd23f' : '#ff4a3a'
}

async function turno (e) {
  const G = rune.globais
  const r = await rune.dialogo(['O que o Brotinho vai fazer?', '> Folha Navalha | Investida | Fugir'])
  if (r.escolha === 3) {
    await rune.dialogo(['Você fugiu sem problemas!'])
    rune.cena('Mundo')
    return
  }
  const dano = r.escolha === 1 ? 7 + Math.floor(Math.random() * 6) : 5 + Math.floor(Math.random() * 9)
  rune.tocar('golpe')
  rune.tremer(5, 0.2)
  e.vars.hp -= dano
  barras(e)
  await rune.dialogo(['Brotinho usou ' + (r.escolha === 1 ? 'Folha Navalha' : 'Investida') + '! (' + dano + ' de dano)'])
  if (e.vars.hp <= 0) {
    rune.tocar('vitoria')
    await rune.dialogo([e.vars.nome + ' selvagem desmaiou!', 'Brotinho ganhou experiência!'])
    rune.cena('Mundo')
    return
  }
  const d2 = 3 + Math.floor(Math.random() * 6)
  G.meuHp = Math.max(0, G.meuHp - d2)
  rune.tocar('golpe')
  barras(e)
  await rune.dialogo([e.vars.nome + ' usou ' + e.vars.golpe + '! (' + d2 + ' de dano)'])
  if (G.meuHp <= 0) {
    await rune.dialogo(['Brotinho desmaiou...', 'Você correu pra Vila Broto pra cuidar dele.'])
    G.meuHp = 40
    G.volta = [0, 4]
    rune.cena('Mundo')
    return
  }
  turno(e)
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
  await page.evaluate(async ({ JOGADOR, BATALHA }) => {
    const P = ED.P
    P.name = 'Monstrinhos'
    const add = async a => {
      P.assets.push(a)
      await ED.A.add(a)
      return a
    }
    const som = async (nome, kind) => add({ id: R.uid('a'), type: 'audio', name: nome, src: SOMLAB.wav(SOMLAB.synth(SOMLAB.gen(kind), 1)) })
    await som('encontro', 'poder')
    await som('golpe', 'dano')
    await som('vitoria', 'moeda')
    const img = async (nome, w, hh, draw) => {
      const cv = document.createElement('canvas')
      cv.width = w
      cv.height = hh
      draw(cv.getContext('2d'), w, hh)
      return add({ id: R.uid('a'), type: 'image', name: nome, frames: [cv.toDataURL('image/png')], fps: 8, filtro: 'nitido' })
    }
    const olhos = (g, x, y, k) => {
      g.fillStyle = '#ffffff'
      g.beginPath()
      g.arc(x - 9 * k, y, 6 * k, 0, Math.PI * 2)
      g.arc(x + 9 * k, y, 6 * k, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = '#111'
      g.beginPath()
      g.arc(x - 8 * k, y + 1, 3 * k, 0, Math.PI * 2)
      g.arc(x + 10 * k, y + 1, 3 * k, 0, Math.PI * 2)
      g.fill()
    }
    const grama = await img('grama', 128, 128, (g, w, hh) => {
      g.fillStyle = '#4fa63d'
      g.fillRect(0, 0, w, hh)
      let i = 0
      while (i < 260) {
        g.fillStyle = i % 2 ? '#458f35' : '#5cb84a'
        g.fillRect(Math.random() * w, Math.random() * hh, 2, 4)
        i++
      }
    })
    const gramaAlta = await img('grama alta', 64, 64, (g, w, hh) => {
      g.fillStyle = '#1f6e2c'
      g.fillRect(0, 0, w, hh)
      let i = 0
      while (i < 90) {
        const x = Math.random() * w
        const y = Math.random() * hh
        g.strokeStyle = i % 3 ? '#3fa84a' : '#6fd36a'
        g.lineWidth = 2
        g.beginPath()
        g.moveTo(x, y + 8)
        g.lineTo(x + (Math.random() - 0.5) * 5, y - 6)
        g.stroke()
        i++
      }
    })
    const areia = await img('areia', 64, 64, (g, w, hh) => {
      g.fillStyle = '#c29a5a'
      g.fillRect(0, 0, w, hh)
      let i = 0
      while (i < 160) {
        g.fillStyle = i % 2 ? '#b08848' : '#d0aa6a'
        g.fillRect(Math.random() * w, Math.random() * hh, 2, 2)
        i++
      }
    })
    const faisca = await img('Faiscão', 96, 96, (g) => {
      g.fillStyle = '#ffd23f'
      g.beginPath()
      let a = 0
      while (a < 16) {
        const r = a % 2 ? 30 : 42
        const ang = a / 16 * Math.PI * 2
        if (a === 0) g.moveTo(48 + Math.cos(ang) * r, 52 + Math.sin(ang) * r)
        else g.lineTo(48 + Math.cos(ang) * r, 52 + Math.sin(ang) * r)
        a++
      }
      g.closePath()
      g.fill()
      g.strokeStyle = '#a07000'
      g.lineWidth = 3
      g.stroke()
      olhos(g, 48, 48, 1)
    })
    const pedrito = await img('Pedrito', 96, 96, (g) => {
      g.fillStyle = '#9a9aa8'
      g.beginPath()
      g.moveTo(14, 80)
      g.lineTo(22, 30)
      g.lineTo(52, 14)
      g.lineTo(80, 34)
      g.lineTo(84, 80)
      g.closePath()
      g.fill()
      g.strokeStyle = '#4a4a55'
      g.lineWidth = 4
      g.stroke()
      olhos(g, 50, 50, 1)
    })
    const bolha = await img('Bolhinha', 96, 96, (g) => {
      g.fillStyle = '#4aa8ff'
      g.beginPath()
      g.moveTo(48, 8)
      g.bezierCurveTo(70, 40, 84, 54, 80, 70)
      g.bezierCurveTo(74, 92, 22, 92, 16, 70)
      g.bezierCurveTo(12, 54, 26, 40, 48, 8)
      g.fill()
      g.strokeStyle = '#1a5aa0'
      g.lineWidth = 3
      g.stroke()
      olhos(g, 48, 60, 1)
    })
    const broto = await img('Brotinho', 96, 96, (g) => {
      g.fillStyle = '#58c25a'
      g.beginPath()
      g.ellipse(48, 62, 34, 28, 0, 0, Math.PI * 2)
      g.fill()
      g.strokeStyle = '#2a7a2c'
      g.lineWidth = 3
      g.stroke()
      g.fillStyle = '#7ee07e'
      g.beginPath()
      g.ellipse(36, 26, 14, 7, -0.6, 0, Math.PI * 2)
      g.ellipse(60, 26, 14, 7, 0.6, 0, Math.PI * 2)
      g.fill()
      g.strokeStyle = '#3a8a3a'
      g.beginPath()
      g.moveTo(48, 36)
      g.lineTo(48, 30)
      g.stroke()
    })
    const s = scene()
    s.name = 'Mundo'
    Object.assign(s, { ceu: 'dia', ceuTopo: R.R3D.SKY.dia.top, ceuHorizonte: R.R3D.SKY.dia.hor, brilho: 0.1, ambient: '#5a5c6e', saturacao: 0.15, contraste: 0.1 })
    const sol = s.ents.find(x => x.c.light && x.c.light.tipo === 'sol')
    if (sol) sol.c.light.power = 0.85
    for (const x of s.ents.slice()) if (x.name === 'Chão' || x.name === 'Luz') s.ents.splice(s.ents.indexOf(x), 1)
    const cube = (nome, x, y, z, w, hh, d, cor, extra) => {
      const e = makeEnt('cube', { x, y, z })
      e.name = nome
      Object.assign(e, { x, y, z, sx: w, sy: hh, sz: d })
      Object.assign(e.c.mesh, { color: cor, toon: true, outline: 0.025 }, extra || {})
      return e
    }
    cube('Chão', 0, -0.1, 0, 25, 0.2, 25, '#ffffff', { tex: grama.id, texModo: 'mundo', texTam: 2, outline: 0 })
    for (const [x0, z0, x1, z1] of [[-1, -11, 1, 11], [-11, 3, 11, 5]]) cube('Caminho', (x0 + x1) / 2, 0.01, (z0 + z1) / 2, x1 - x0 + 1, 0.04, z1 - z0 + 1, '#ffffff', { tex: areia.id, texModo: 'mundo', texTam: 2, outline: 0 })
    let n = 0
    const arvore = (x, z) => {
      n++
      const t = cube('Tronco ' + n, x, 0.5, z, 0.35, 1, 0.35, '#7a4f2a')
      t.tag = 'parede'
      const c = makeEnt('cone', { x, y: 1.6, z })
      c.name = 'Copa ' + n
      Object.assign(c, { x, y: 1.6, z, sx: 1.3, sy: 1.8, sz: 1.3 })
      Object.assign(c.c.mesh, { color: '#2f8f4a', toon: true, outline: 0.03 })
    }
    let k = -12
    while (k <= 12) {
      if (Math.abs(k) > 1) {
        arvore(k, -12)
        arvore(k, 12)
      }
      if (Math.abs(k - 4) > 1 && Math.abs(k) < 12) {
        arvore(-12, k)
        arvore(12, k)
      }
      k += 2
    }
    const casa = cube('Casa', -6, 1, 0, 4, 2, 3, '#f2eee4')
    casa.tag = 'parede'
    const teto = makeEnt('prisma', { x: -6, y: 2.7, z: 0 })
    teto.name = 'Telhado'
    Object.assign(teto, { x: -6, y: 2.7, z: 0, sx: 4.6, sy: 1.4, sz: 3.6 })
    Object.assign(teto.c.mesh, { color: '#d9483b', toon: true, outline: 0.03 })
    cube('Porta da casa', -6, 0.6, 1.52, 0.8, 1.2, 0.05, '#7a4f2a', { outline: 0.02 })
    const placa = cube('Placa', 2, 0.5, 6, 0.8, 0.6, 0.15, '#a0703c')
    placa.tag = 'parede'
    const prof = makeEnt('cylinder', { x: 3, y: 0.55, z: 2 })
    prof.name = 'Professora'
    prof.tag = 'parede'
    Object.assign(prof, { x: 3, y: 0.55, z: 2, sx: 0.6, sy: 1.1, sz: 0.6 })
    Object.assign(prof.c.mesh, { color: '#e07ab8', toon: true, outline: 0.03 })
    prof.c.movimento = Object.assign(R.newComp('movimento'), { tipo: 'flutuar', dist: 0.05, vel: 0.5 })
    for (const [cx, cz] of [[-5, -7], [6, -7], [7, 8]]) {
      let gx = -1
      while (gx <= 1) {
        let gz = -1
        while (gz <= 1) {
          const gg = cube('Grama alta', cx + gx, 0.2, cz + gz, 0.94, 0.4, 0.94, '#ffffff', { tex: gramaAlta.id, relevo: 0.8, outline: 0.02 })
          gg.tag = 'grama'
          gz++
        }
        gx++
      }
    }
    const j = makeEnt('cylinder', { x: 0, y: 0.55, z: 4 })
    j.name = 'Jogador'
    Object.assign(j, { x: 0, y: 0.55, z: 4, sx: 0.6, sy: 1.1, sz: 0.6 })
    Object.assign(j.c.mesh, { color: '#e8443a', toon: true, outline: 0.03 })
    j.c.script = Object.assign(R.newComp('script'), { code: JOGADOR })
    const cam = s.ents.find(x => x.c.camera)
    Object.assign(cam, { x: 0, y: 9.5, z: 11, rx: -52, ry: 0, rz: 0 })
    Object.assign(cam.c.camera, { follow: j.id, smooth: 0.2, fov: 42, main: true })
    addScene('2d')
    const b = scene()
    b.name = 'Batalha'
    b.bg = '#bfe3ff'
    b.gravity = 0
    const camB = b.ents.find(x => x.c.camera)
    if (camB) {
      camB.x = 640
      camB.y = 360
    }
    const forma = (nome, x, y, w, hh, fill, stroke, kind, line) => {
      const e = makeEnt('shape', { x, y })
      e.name = nome
      Object.assign(e, { x, y })
      Object.assign(e.c.shape, { kind: kind || 'rect', w, h: hh, fill, stroke: stroke || fill, line: line === undefined ? 0 : line, radius: 10 })
      return e
    }
    forma('Campo', 640, 520, 1280, 400, '#9ad97a')
    forma('Base inimigo', 900, 330, 300, 70, '#7cc35c', '#5aa040', 'circle', 4)
    forma('Base minha', 330, 488, 320, 70, '#7cc35c', '#5aa040', 'circle', 4)
    for (const [nm, a] of [['Faiscão', faisca], ['Pedrito', pedrito], ['Bolhinha', bolha]]) {
      const m = makeEnt('sprite', { x: 900, y: 270 }, { img: a.id, name: nm })
      Object.assign(m, { x: 900, y: 270, sx: 2, sy: 2 })
      m.c.movimento = Object.assign(R.newComp('movimento'), { tipo: 'flutuar', dist: 6, vel: 0.7 })
    }
    const meu = makeEnt('sprite', { x: 330, y: 400 }, { img: broto.id, name: 'Brotinho' })
    Object.assign(meu, { x: 330, y: 400, sx: 2.2, sy: 2.2 })
    forma('Caixa inimigo', 260, 110, 300, 90, '#fffbe8', '#3a3a3a', 'round', 4)
    forma('Fundo barra inimigo', 260, 132, 224, 16, '#3a3a3a')
    forma('Barra inimigo', 260, 132, 220, 12, '#4be06a')
    forma('Caixa minha', 1040, 420, 300, 116, '#fffbe8', '#3a3a3a', 'round', 4)
    forma('Fundo barra minha', 1040, 430, 224, 16, '#3a3a3a')
    forma('Barra minha', 1040, 430, 220, 12, '#4be06a')
    const tx = (nome, x, y, t, size, cor) => {
      const e = makeEnt('text', { x, y })
      e.name = nome
      Object.assign(e, { x, y })
      Object.assign(e.c.text, { text: t, size, color: cor || '#2a2a2a', align: 'center' })
      return e
    }
    tx('Nome inimigo', 260, 96, 'Faiscão  Nv. 4', 24)
    tx('Nome meu', 1040, 396, 'Brotinho  Nv. 5', 24)
    tx('HP meu', 1040, 456, 'HP 40 / 40', 20)
    const ctl = makeEnt('empty', { x: 0, y: 0 })
    ctl.name = 'Luta'
    ctl.c.script = Object.assign(R.newComp('script'), { code: BATALHA })
    P.start = s.id
    openScene(s.id)
    select(null)
    touch()
  }, { JOGADOR, BATALHA })
  const json = await page.evaluate(() => serial(ED.P))
  fs.writeFileSync(path.join(__dirname, '..', 'exemplos', 'Monstrinhos.rune'), json)
  console.log('saved', (json.length / 1024).toFixed(0) + ' KB')
  await page.evaluate(() => play(true))
  await W(2500)
  await page.screenshot({ path: path.join(__dirname, 'mon-1.png') })
  const pos0 = await page.evaluate(() => { const p = ED.game.find('Jogador'); return [p.x, p.z] })
  await page.keyboard.down('ArrowUp')
  await W(1600)
  await page.keyboard.up('ArrowUp')
  await W(600)
  const pos1 = await page.evaluate(() => { const p = ED.game.find('Jogador'); return [+p.x.toFixed(2), +p.z.toFixed(2)] })
  console.log('andou', JSON.stringify(pos0), '->', JSON.stringify(pos1))
  await page.evaluate(() => {
    const p = ED.game.find('Jogador')
    p.vars.mov = null
    p.x = 6
    p.z = -5
    window.__rnd = Math.random
    Math.random = () => 0.05
  })
  await page.keyboard.down('ArrowUp')
  let t = 0
  while (t++ < 40 && !(await page.evaluate(() => !!ED.game.find('Jogador').vars.mov))) await W(50)
  await page.keyboard.up('ArrowUp')
  let cena = 'Mundo'
  t = 0
  while (t++ < 120 && cena === 'Mundo') {
    await W(100)
    cena = await page.evaluate(() => ED.game.scene.name)
  }
  await page.evaluate(() => { Math.random = window.__rnd })
  console.log('encontro ->', cena, 'em', t * 100, 'ms')
  await W(2000)
  await page.screenshot({ path: path.join(__dirname, 'mon-2.png') })
  let guard = 0
  while (guard++ < 120) {
    const st = await page.evaluate(() => ({ cena: ED.game.scene.name, dlg: ED.game.dlg ? ED.game.dlg.txt.textContent : null }))
    if (st.cena !== 'Batalha') break
    if (guard === 6) await page.screenshot({ path: path.join(__dirname, 'mon-3.png') })
    await page.keyboard.press('Z')
    await W(400)
  }
  console.log('apertos de Z', guard)
  console.log('depois da luta', await page.evaluate(() => JSON.stringify({ cena: ED.game.scene.name, hp: ED.game.globals.meuHp, pos: (() => { const p = ED.game.find('Jogador'); return p ? [p.x, p.z] : null })() })))
  await page.evaluate(() => stop())
  console.log('errors', errs.length ? errs.join('\n') : 'none')
  await browser.close()
})()

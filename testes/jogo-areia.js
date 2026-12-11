const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const W = ms => new Promise(r => setTimeout(r, ms))

const JOGADOR = `function aoAtirar (e, alvo) {
  rune.tocar('tiro', 0.55)
}
`

const BOT = `function aoIniciar (e) {
  e.vars.vida = 100
  e.vars.cd = 1.5 + Math.random() * 1.5
}

function aCadaQuadro (e, dt) {
  e.c.mesh.glow = Math.max(0, (e.c.mesh.glow || 0) - dt * 3)
  const j = rune.achar('Jogador')
  if (!j || rune.globais.fim) {
    e.c.movimento.on = false
    return
  }
  const olho = [e.x, e.y + 0.6, e.z]
  const dir = [j.x - olho[0], j.y + 0.5 - olho[1], j.z - olho[2]]
  const d = Math.hypot(dir[0], dir[1], dir[2])
  const h = rune.raio(olho, dir, d + 1, e)
  const vendo = !!h && h.objeto === j
  e.c.movimento.on = !vendo || d > 11
  e.vars.cd -= dt
  if (vendo && d < 28 && e.vars.cd <= 0) {
    e.vars.cd = 0.9 + Math.random() * 0.9
    rune.tocar('tiro_longe', Math.max(0.15, 0.7 - d * 0.02))
    if (Math.random() < Math.max(0.12, 0.6 - d * 0.02)) {
      rune.globais.vida = Math.max(0, rune.globais.vida - (7 + Math.floor(Math.random() * 9)))
      rune.tocar('dano', 0.6)
    }
  }
}

function aoLevarTiro (e, quem) {
  e.vars.vida -= 34
  e.c.mesh.glow = 1
  if (e.vars.vida <= 0 && e._alive) {
    rune.globais.mortos = (rune.globais.mortos || 0) + 1
    rune.destruir(e)
  }
}
`

const RODADA = `function aoIniciar (e) {
  rune.globais.vida = 100
  rune.globais.mortos = 0
  rune.globais.total = rune.todos('inimigo').length
  rune.globais.fim = false
  rune.globais.t = 120
}

function aCadaQuadro (e, dt) {
  const G = rune.globais
  if (G.fim) return
  G.t = Math.max(0, G.t - dt)
  const m = Math.floor(G.t / 60)
  const s = Math.floor(G.t % 60)
  rune.escrever(rune.achar('Tempo'), m + ':' + String(s).padStart(2, '0'))
  rune.escrever(rune.achar('Vida'), '✚ ' + Math.ceil(G.vida))
  rune.escrever(rune.achar('Placar'), 'Inimigos ' + (G.total - G.mortos) + ' / ' + G.total)
  if (G.mortos >= G.total) acabar('CONTRA-TERRORISTAS VENCERAM', 'vitoria')
  else if (G.vida <= 0) acabar('VOCÊ MORREU', 'dano')
  else if (G.t <= 0) acabar('O TEMPO ACABOU', 'dano')
}

function acabar (msg, som) {
  rune.globais.fim = true
  rune.escrever(rune.achar('Aviso'), msg)
  rune.tocar(som)
  rune.esperar(4).then(() => rune.reiniciar())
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
  await page.evaluate(async ({ JOGADOR, BOT, RODADA }) => {
    const P = ED.P
    P.name = 'Operação Areia'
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
    await som('tiro_longe', 'explosao', 0.35)
    await som('dano', 'dano')
    await som('vitoria', 'poder')
    const tex = async (nome, w, hh, draw) => {
      const cv = document.createElement('canvas')
      cv.width = w
      cv.height = hh
      draw(cv.getContext('2d'), w, hh)
      return add({ id: R.uid('a'), type: 'image', name: nome, frames: [cv.toDataURL('image/png')], fps: 8 })
    }
    const ruido = (g, w, hh, n, cores) => {
      let i = 0
      while (i < n) {
        g.fillStyle = cores[i % cores.length]
        g.fillRect(Math.random() * w, Math.random() * hh, 1 + Math.random() * 3, 1 + Math.random() * 3)
        i++
      }
    }
    const pedra = await tex('arenito', 256, 256, (g, w, hh) => {
      g.fillStyle = '#d6b483'
      g.fillRect(0, 0, w, hh)
      ruido(g, w, hh, 2600, ['#c9a571', '#e2c497', '#bf9a66', '#d9bc8e'])
      g.strokeStyle = '#9c7a4c'
      g.lineWidth = 3
      let y = 0
      let row = 0
      while (y <= hh) {
        g.beginPath()
        g.moveTo(0, y)
        g.lineTo(w, y)
        g.stroke()
        let x = row % 2 ? 64 : 0
        while (x <= w) {
          g.beginPath()
          g.moveTo(x, y)
          g.lineTo(x, y + 64)
          g.stroke()
          x += 128
        }
        y += 64
        row++
      }
    })
    const areia = await tex('areia', 256, 256, (g, w, hh) => {
      g.fillStyle = '#e0c49a'
      g.fillRect(0, 0, w, hh)
      ruido(g, w, hh, 4200, ['#d4b688', '#ead2ab', '#cfae7c', '#e6cc9f'])
    })
    const madeira = await tex('caixa', 128, 128, (g, w, hh) => {
      g.fillStyle = '#9a6b3a'
      g.fillRect(0, 0, w, hh)
      ruido(g, w, hh, 500, ['#8c5f31', '#a87843'])
      g.strokeStyle = '#5e3d1d'
      g.lineWidth = 6
      g.strokeRect(3, 3, w - 6, hh - 6)
      g.beginPath()
      g.moveTo(6, 6)
      g.lineTo(w - 6, hh - 6)
      g.stroke()
      g.lineWidth = 2
      let y = 32
      while (y < hh) {
        g.beginPath()
        g.moveTo(6, y)
        g.lineTo(w - 6, y)
        g.stroke()
        y += 32
      }
    })
    const s = scene()
    s.name = 'Areia'
    Object.assign(s, { ceu: 'dia', ceuTopo: R.R3D.SKY.dia.top, ceuHorizonte: '#e7d6b8', brilho: 0.18, fog: 0.01, fogColor: '#dccbb0', ambient: '#7d6f5e', temperatura: 0.12, vinheta: 0.3, contraste: 0.1 })
    for (const x of s.ents.slice()) if (x.name === 'Chão' || x.name === 'Luz') s.ents.splice(s.ents.indexOf(x), 1)
    const sol = s.ents.find(x => x.c.light && x.c.light.tipo === 'sol')
    if (sol) Object.assign(sol.c.light, { color: '#fff0d2', power: 1.05 })
    const bloco = (nome, x, y, z, w, hh, d, img, rel) => {
      const e = makeEnt('cube', { x, y, z })
      e.name = nome
      Object.assign(e, { x, y, z, sx: w, sy: hh, sz: d, solido: true })
      Object.assign(e.c.mesh, { color: '#ffffff', tex: img.id, texModo: 'mundo', texTam: img === madeira ? 1.2 : 3, relevo: rel || 0, toon: false, outline: 0 })
      return e
    }
    const chao = bloco('Chão', 0, -0.1, 0, 64, 0.2, 64, areia, 0.25)
    chao.c.mesh.color = '#c9b394'
    bloco('Muro norte', 0, 2, -32, 64, 4, 0.8, pedra, 0.5)
    bloco('Muro sul', 0, 2, 32, 64, 4, 0.8, pedra, 0.5)
    bloco('Muro oeste', -32, 2, 0, 0.8, 4, 64, pedra, 0.5)
    bloco('Muro leste', 32, 2, 0, 0.8, 4, 64, pedra, 0.5)
    bloco('Meio esquerda', -8, 2, -6, 0.8, 4, 24, pedra, 0.5)
    bloco('Meio direita', 8, 2, 6, 0.8, 4, 24, pedra, 0.5)
    bloco('Fundo A', -20, 1.5, -8, 16, 3, 0.8, pedra, 0.5)
    bloco('Fundo B', 20, 1.5, 8, 16, 3, 0.8, pedra, 0.5)
    let n = 0
    for (const [x, y, z] of [[-4, 0.6, 10], [-4, 1.8, 10], [4, 0.6, -10], [-20, 0.6, 18], [-21.2, 0.6, 18], [20, 0.6, -18], [14, 0.6, 22], [-14, 0.6, -22], [0, 0.6, -2], [-26, 0.6, -14], [26, 0.6, 14]]) {
      n++
      bloco('Caixa ' + n, x, y, z, 1.2, 1.2, 1.2, madeira, 0.35)
    }
    bloco('Caixote grande', 24, 1.2, -4, 2.4, 2.4, 2.4, madeira, 0.35)
    const j = makeEnt('fps', { x: 0, y: 1.2, z: 27 })
    Object.assign(j, { x: 0, y: 1.2, z: 27, ry: 0 })
    j.c.script = Object.assign(R.newComp('script'), { code: JOGADOR })
    j.c.fps.cadencia = 0.12
    const b = makeEnt('cylinder', { x: 0, y: 0.95, z: -18 })
    b.name = 'Terrorista'
    b.tag = 'inimigo'
    Object.assign(b, { x: 0, y: 0.95, z: -18, sx: 0.7, sy: 1.8, sz: 0.7 })
    Object.assign(b.c.mesh, { color: '#b5462e', toon: true, outline: 0.03 })
    b.c.body = Object.assign(R.newComp('body'), { kind: 'dyn', gravity: true })
    b.c.movimento = Object.assign(R.newComp('movimento'), { tipo: 'seguir', alvo: 'Jogador', vel: 2.4, dist: 7 })
    b.c.script = Object.assign(R.newComp('script'), { code: BOT })
    moldeCriar(b)
    const molde = P.assets.find(a => a.type === 'molde')
    for (const [x, z] of [[-20, -26], [-4, -27], [10, -24], [22, -27]]) moldePor(molde, { x, y: 0.95, z })
    const ui = (nome, x, y, txt, size, color, align) => {
      const e = makeEnt('text', { x, y })
      e.name = nome
      e.layer = 'ui'
      Object.assign(e, { x, y })
      Object.assign(e.c.text, { text: txt, size, color, align: align || 'center', stroke: '#000000', line: 4 })
      return e
    }
    ui('Vida', 110, 670, '✚ 100', 40, '#ffe08a', 'left')
    ui('Tempo', 640, 46, '2:00', 34, '#ffffff')
    ui('Placar', 1180, 46, 'Inimigos 5 / 5', 28, '#ffffff', 'right')
    ui('Aviso', 640, 300, '', 52, '#ffe08a')
    ui('Ajuda', 640, 690, 'W A S D anda · mouse mira · clique atira · Shift corre · Espaço pula', 18, '#ffffffcc')
    const r = makeEnt('empty', { x: 0, y: 0, z: 0 })
    r.name = 'Rodada'
    r.c.script = Object.assign(R.newComp('script'), { code: RODADA })
    P.start = s.id
    select(null)
    touch()
  }, { JOGADOR, BOT, RODADA })
  const json = await page.evaluate(() => serial(ED.P))
  fs.writeFileSync(path.join(__dirname, '..', 'exemplos', 'Operacao-Areia.rune'), json)
  console.log('saved', (json.length / 1024).toFixed(0) + ' KB')
  await page.evaluate(() => { const c = VIEW.cam3(); c.t = [0, 0, 0]; c.dist = 55; c.pitch = 50; c.yaw = 20; VIEW.dirty = true })
  await W(1200)
  await page.screenshot({ path: path.join(__dirname, 'areia-0-editor.png') })
  await page.evaluate(() => play())
  await W(2500)
  await page.screenshot({ path: path.join(__dirname, 'areia-1.png') })
  const st = await page.evaluate(() => { const G = ED.game; return { bots: G.ents.filter(e => e._alive && e.tag === 'inimigo').map(e => [Math.round(e.x), Math.round(e.z)]), vida: G.globals.vida, total: G.globals.total, hud: G.find('Placar').c.text.text } })
  console.log('inicio', JSON.stringify(st))
  await W(4000)
  const st2 = await page.evaluate(() => { const G = ED.game; return { bots: G.ents.filter(e => e._alive && e.tag === 'inimigo').map(e => [Math.round(e.x), Math.round(e.z)]), vida: G.globals.vida } })
  console.log('depois', JSON.stringify(st2))
  const kill = await page.evaluate(() => {
    const G = ED.game
    const j = G.find('Jogador')
    const alvo = G.ents.filter(e => e._alive && e.tag === 'inimigo').sort((a, b) => Math.hypot(a.x - j.x, a.z - j.z) - Math.hypot(b.x - j.x, b.z - j.z))[0]
    j.ry = Math.atan2(-(alvo.x - j.x), -(alvo.z - j.z)) * 180 / Math.PI
    return alvo.name
  })
  await W(300)
  let shots = 0
  while (shots < 6) {
    const r = await page.evaluate(() => { const G = ED.game; const j = G.find('Jogador'); const c = G.camEnt(j._L); const alvo = G.ents.filter(e => e._alive && e.tag === 'inimigo').sort((a, b) => Math.hypot(a.x - j.x, a.z - j.z) - Math.hypot(b.x - j.x, b.z - j.z))[0]; if (alvo) { j.ry = Math.atan2(-(alvo.x - c.x), -(alvo.z - c.z)) * 180 / Math.PI; c.ry = j.ry; const dy = (alvo.y + 0.3) - (c.y); const dh = Math.hypot(alvo.x - c.x, alvo.z - c.z); c.rx = Math.atan2(dy, dh) * 180 / Math.PI; j._pitch = c.rx } j._nextShot = 0; const h = G.shoot(j); return [alvo ? alvo.name + '@' + [alvo.x, alvo.y, alvo.z].map(v => v.toFixed(1)).join(',') : '-', [c.x, c.y, c.z].map(v => v.toFixed(1)).join(','), h ? h.objeto.name + ' ' + h.dist.toFixed(1) : 'nada', alvo ? alvo.vars.vida : null] })
    console.log('tiro', JSON.stringify(r))
    await W(260)
    shots++
  }
  const st3 = await page.evaluate(() => { const G = ED.game; return { mortos: G.globals.mortos, vivos: G.ents.filter(e => e._alive && e.tag === 'inimigo').length, hud: G.find('Placar').c.text.text } })
  console.log('tiros', kill, JSON.stringify(st3))
  await page.screenshot({ path: path.join(__dirname, 'areia-2.png') })
  await page.evaluate(() => stop())
  console.log('errors', errs.length ? errs.join('\n') : 'none')
  await browser.close()
})()

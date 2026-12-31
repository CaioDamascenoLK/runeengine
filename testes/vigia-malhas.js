const { chromium } = require('playwright')
const path = require('path')
;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const page = await (await browser.newContext({ viewport: { width: 1200, height: 760 }, locale: 'pt-BR' })).newPage()
  const errs = []
  page.on('pageerror', e => errs.push(e.message))
  page.on('console', m => { if (/Rune 3D|GL_INVALID|INVALID_/.test(m.text())) errs.push(m.text().slice(0, 300)) })
  await page.goto(require('url').pathToFileURL(process.env.ENGINE || path.join(__dirname, '..', 'dist', 'rune-engine.html')).href)
  await page.waitForSelector('#start.on')
  await page.evaluate(() => newProject('3d'))
  await page.waitForSelector('#start', { state: 'hidden' })
  await page.evaluate(() => {
    const s = scene()
    Object.assign(s.ents.find(e => e.c.camera), { x: 0, y: 3, z: 14, rx: -8 })
    refresh('all')
    play()
  })
  await page.waitForTimeout(800)
  const r = await page.evaluate(async () => {
    const G = ED.game
    const a = G.api
    const caixa = (nome, lado) => {
      const p = []
      const n = []
      const f = (o, u, v, d) => {
        const q = (i, j) => [0, 1, 2].map(k => (o[k] + u[k] * i + v[k] * j) * lado)
        for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
          p.push(...q(i, j))
          n.push(...d)
        }
      }
      f([-0.5, -0.5, 0.5], [1, 0, 0], [0, 1, 0], [0, 0, 1])
      f([0.5, -0.5, -0.5], [-1, 0, 0], [0, 1, 0], [0, 0, -1])
      f([-0.5, 0.5, 0.5], [1, 0, 0], [0, 0, -1], [0, 1, 0])
      f([0.5, -0.5, 0.5], [0, 0, -1], [0, 1, 0], [1, 0, 0])
      f([-0.5, -0.5, -0.5], [0, 0, 1], [0, 1, 0], [-1, 0, 0])
      a.malha(nome, { p, n })
    }
    caixa('m1', 1)
    caixa('m2', 1.4)
    for (const k of [0, 1, 2]) caixa('u' + k, 2.4)
    const novos = []
    const base = G.ents.find(e => e.c.mesh)
    const faz = (nome, mesh, x, y, z, s = 1, resto = {}) => {
      const e = JSON.parse(JSON.stringify(base))
      Object.assign(e, { id: 'n' + novos.length, name: nome, x, y, z, rx: 0, ry: 0, rz: 0, sx: s, sy: s, sz: s, pai: undefined })
      e.c = { mesh: { ...mesh }, ...resto }
      e._alive = true
      e._L = base._L
      novos.push(e)
      G.ents.push(e)
      return e
    }
    for (let i = 0; i < 60; i++) faz('bloco', { shape: 'model', model: i % 2 ? 'malha:m1' : 'malha:m2', color: ['#ff3030', '#30ff30', '#3030ff'][i % 3], toon: false, outline: 0 }, (i % 12 - 5.5) * 1.8, 0.8, -Math.floor(i / 12) * 2.2, 1)
    for (const k of [0, 1, 2]) faz('unico', { shape: 'model', model: 'malha:u' + k, color: ['#ff3030', '#30ff30', '#3030ff'][k], toon: false, outline: 0 }, (k - 1) * 4, 1.4, 4, 1)
    const tela = faz('tela', { shape: 'plane', color: '#ffffff', toon: false, outline: 0, semLuz: true, texViva: 'cam:olho', texVivaSuave: true }, 0, 5.4, 2, 1)
    tela.rx = 90
    tela.sx = 8
    tela.sz = 4.5
    faz('olho', undefined, 9, 6, 9, 1, { vigia: { on: true, nome: 'olho', fov: 60, largura: 320, altura: 180, fps: 60, ruido: 0, chiado: 0 } })
    const olho = novos[novos.length - 1]
    delete olho.c.mesh
    olho.ry = 40
    olho.rx = -22
    const le = cv => {
      const c = document.createElement('canvas')
      c.width = 240
      c.height = 135
      const g = c.getContext('2d')
      g.drawImage(cv, 0, 0, 240, 135)
      const d = g.getImageData(0, 0, 240, 135).data
      const n = { r: 0, g: 0, b: 0 }
      for (let i = 0; i < d.length; i += 4) {
        if (d[i] > 90 && d[i] > d[i + 1] * 1.8 && d[i] > d[i + 2] * 1.8) n.r++
        if (d[i + 1] > 90 && d[i + 1] > d[i] * 1.8 && d[i + 1] > d[i + 2] * 1.8) n.g++
        if (d[i + 2] > 90 && d[i + 2] > d[i] * 1.8 && d[i + 2] > d[i + 1] * 1.8) n.b++
      }
      return n
    }
    const passos = []
    for (let k = 0; k < 5; k++) {
      await new Promise(r => setTimeout(r, 250))
      if (k === 3) {
        caixa('m1', 0.4)
        caixa('m2', 0.4)
        for (const j of [0, 1, 2]) caixa('u' + j, 0.4)
      }
      await new Promise(r => setTimeout(r, 250))
      G.render()
      const jogo = le(G.c3)
      const cam = olho._vg && olho._vg.cv ? le(olho._vg.cv) : null
      passos.push({ jogo, cam, gl: [G.r3.gl.getError(), ...[...(G.r3v || new Map()).values()].map(q => q.gl.getError())] })
    }
    return passos
  })
  console.log(JSON.stringify(r))
  const cheio = n => n && n.r > 60 && n.g > 60 && n.b > 60
  const ok = !errs.length && r.every(q => q.gl.every(v => v === 0)) && cheio(r[2].jogo) && cheio(r[2].cam) && r[4].cam.r < r[2].cam.r * 0.6 && r[4].jogo.r < r[2].jogo.r * 0.6
  console.log(errs)
  console.log(ok ? 'VIGIA OK' : 'VIGIA COM PROBLEMA')
  await browser.close()
  process.exitCode = ok ? 0 : 1
})()

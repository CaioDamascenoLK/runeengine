const { chromium } = require('playwright')
const path = require('path')
const W = ms => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const page = await (await browser.newContext({ viewport: { width: 1400, height: 860 }, locale: 'pt-BR' })).newPage()
  const errs = []
  page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')))
  await page.goto(require('url').pathToFileURL(path.join(__dirname, '..', 'dist', 'rune-engine.html')).href)
  await page.waitForSelector('#start.on')
  await page.evaluate(() => newProject('3d'))
  await page.waitForSelector('#start', { state: 'hidden' })
  const r = await page.evaluate(async () => {
    const mk = async (nome, draw) => {
      const cv = document.createElement('canvas')
      cv.width = 64
      cv.height = 64
      draw(cv.getContext('2d'))
      const a = { id: R.uid('a'), type: 'image', name: nome, frames: [cv.toDataURL('image/png')], fps: 8 }
      ED.P.assets.push(a)
      await ED.A.add(a)
      return a
    }
    const caixote = await mk('caixote de madeira', g => {
      g.fillStyle = '#a0662a'
      g.fillRect(0, 0, 64, 64)
      g.strokeStyle = '#5a3612'
      g.lineWidth = 8
      g.strokeRect(4, 4, 56, 56)
      g.beginPath()
      g.moveTo(8, 8)
      g.lineTo(56, 56)
      g.moveTo(56, 8)
      g.lineTo(8, 56)
      g.stroke()
    })
    const grama = await mk('grama', g => {
      g.fillStyle = '#3f9a3a'
      g.fillRect(0, 0, 64, 64)
      g.fillStyle = '#62c255'
      g.fillRect(10, 10, 12, 12)
      g.fillRect(40, 36, 12, 12)
    })
    const poca = await mk('agua suja', g => {
      g.clearRect(0, 0, 64, 64)
      g.fillStyle = '#3a6ea8'
      g.beginPath()
      g.ellipse(32, 32, 24, 16, 0, 0, Math.PI * 2)
      g.fill()
    })
    const s = scene()
    const cubo = (nome, x, tex, sx, sz) => {
      const e = makeEnt('cube', { x, y: 0.75, z: 0 })
      e.name = nome
      Object.assign(e, { x, y: 0.75, z: 0, sx, sy: 1.5, sz })
      e.c.mesh.tex = tex.id
      return e
    }
    const c1 = cubo('Caixote', -2.5, caixote, 2.2, 1.6)
    const c2 = cubo('Bloco de grama', 0.5, grama, 2.2, 1.6)
    const p = makeEnt('plane', { x: 3.5, y: 0.02, z: 0.5 })
    p.name = 'Poça'
    Object.assign(p, { x: 3.5, y: 0.02, z: 0.5, sx: 2.5, sy: 1, sz: 1.6 })
    p.c.mesh.tex = poca.id
    select(c1.id)
    return { caixote: ED.A.esticar[caixote.id], grama: ED.A.esticar[grama.id], poca: ED.A.esticar[poca.id], m1: R.R3D.estica(c1.c.mesh, ED.A), m2: R.R3D.estica(c2.c.mesh, ED.A), m3: R.R3D.estica(p.c.mesh, ED.A) }
  })
  console.log(JSON.stringify(r))
  await W(500)
  console.log('hint:', await page.evaluate(() => Array.from(document.querySelectorAll('#insp .hint')).map(x => x.textContent).filter(t => /Agora/.test(t)).join(' | ')))
  await page.evaluate(() => {
    const c = VIEW.cam3()
    c.t = [0.5, 0.6, 0]
    c.dist = 8
    c.pitch = 28
    select(null)
    VIEW.dirty = true
  })
  await W(600)
  await page.locator('#c3').screenshot({ path: path.join(__dirname, 'estica-1.png') })
  await page.evaluate(() => {
    const a = ED.P.assets.find(x => x.name === 'grama')
    a.cobrir = 'esticar'
    VIEW.dirty = true
  })
  await W(400)
  console.log('grama forçada:', await page.evaluate(() => R.R3D.estica(scene().ents.find(e => e.name === 'Bloco de grama').c.mesh, ED.A)))
  await page.evaluate(() => refresh('assets'))
  await W(200)
  await page.locator('#assetGrid .acard').nth(1).click({ button: 'right' })
  await W(200)
  console.log('menu:', await page.evaluate(() => (document.querySelector('.menu') || document.body).innerText.split('\n').filter(t => /3D|Automático|Repetir|Esticar|Agora/.test(t)).join(' | ')))
  console.log('errors', errs.length ? errs.join('\n') : 'none')
  await browser.close()
})()

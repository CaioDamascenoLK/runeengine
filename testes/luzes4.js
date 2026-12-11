const { chromium } = require('playwright')
const path = require('path')
const W = ms => new Promise(r => setTimeout(r, ms))
const OUT = process.argv[2] || 'luzes4'
;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const page = await (await browser.newContext({ viewport: { width: Number(process.env.VW || 1000), height: Number(process.env.VH || 800) }, locale: 'pt-BR' })).newPage()
  const errs = []
  if (process.env.POUCAS) await page.addInitScript(() => {
    const orig = WebGLRenderingContext.prototype.getParameter
    WebGLRenderingContext.prototype.getParameter = function (p) {
      if (p === 0x8872) return 8
      return orig.call(this, p)
    }
  })
  page.on('pageerror', e => errs.push(e.message))
  await page.goto(require('url').pathToFileURL(path.join(__dirname, '..', 'dist', 'rune-engine.html')).href)
  await page.waitForSelector('#start.on')
  await page.evaluate(() => newProject('3d'))
  await page.waitForSelector('#start', { state: 'hidden' })
  await W(300)
  const montar = async (qual) => page.evaluate(([qual, FORCA, PITCH, DIST]) => {
    const s = scene()
    s.ents = s.ents.filter(x => !x.c.light && x.name !== 'Cubo')
    s.ambient = '#3b3458'
    const b = makeEnt('cube', { x: 0, y: 0, z: 0 })
    Object.assign(b, { name: 'Cubo', x: 0, y: 0.5, z: 0, sx: 1, sy: 1, sz: 1 })
    b.c.mesh.color = '#ffffff'
    const luz = (x, y, z, extra) => {
      const l = makeEnt('light', { x: 0, y: 0, z: 0 })
      Object.assign(l, { x, y, z })
      Object.assign(l.c.light, { tipo: 'ponto', color: '#fff1dc', power: 1, range: 8 }, extra || {})
      return l
    }
    if (qual === 'quatro') {
      luz(-2.5, 1.2, -2.5)
      luz(2.5, 1.2, -2.5)
      luz(-2.5, 1.2, 2.5)
      luz(2.5, 1.2, 2.5)
    } else if (qual === 'cores') {
      luz(-2.5, 1.2, -2.5, { color: '#ff3030' })
      luz(2.5, 1.2, -2.5, { color: '#30ff30' })
      luz(-2.5, 1.2, 2.5, { color: '#3060ff' })
      luz(2.5, 1.2, 2.5, { color: '#ffff30' })
    } else if (qual === 'sol') {
      const sol = makeEnt('light', { x: 0, y: 0, z: 0 })
      Object.assign(sol, { name: 'Sol', x: -3, y: 8, z: 4, rx: -55, ry: 35 })
      Object.assign(sol.c.light, { tipo: 'sol', color: '#fff1dc', power: 1.05 })
      luz(2.5, 1.2, 0.5)
    } else if (qual === 'seis') {
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2
        luz(Math.cos(a) * 3, 1.2, Math.sin(a) * 3, FORCA === null ? { range: 9 } : { range: 9, forcaSombra: FORCA })
      }
    }
    select(null)
    const c = VIEW.cam3()
    c.t = [0, 0, 0]
    c.yaw = 0
    c.pitch = PITCH || (qual === 'sol' ? 35 : 89)
    c.dist = DIST || 10
    VIEW.dirty = true
  }, [qual, process.env.FORCA === undefined ? null : Number(process.env.FORCA), Number(process.env.PITCH || 0), Number(process.env.DIST || 0)])
  const medir = async (pts) => page.evaluate((pts) => {
    const cv = document.getElementById('c3')
    const g = document.createElement('canvas')
    g.width = cv.width
    g.height = cv.height
    const x = g.getContext('2d')
    x.drawImage(cv, 0, 0)
    const L = VIEW.r3.last
    const mul = (m, v) => [0, 1, 2, 3].map(i => m[i] * v[0] + m[4 + i] * v[1] + m[8 + i] * v[2] + m[12 + i] * v[3])
    return pts.map(([wx, wy, wz]) => {
      const c = mul(L.P, mul(L.V, [wx, wy, wz, 1]))
      const px = Math.round((c[0] / c[3] * 0.5 + 0.5) * cv.width)
      const py = Math.round((1 - (c[1] / c[3] * 0.5 + 0.5)) * cv.height)
      const d = x.getImageData(px, py, 1, 1).data
      return [wx, wz, px, py, Math.round((d[0] + d[1] + d[2]) / 3)]
    })
  }, pts)
  const ruins = []
  for (const q of (process.argv[3] || 'quatro,seis').split(',')) {
    await montar(q)
    await W(700)
    await page.locator('#c3').screenshot({ path: path.join(__dirname, OUT + '-' + q + '.png') })
    if (q === 'quatro' || q === 'seis') {
      const d = 1.6
      const pts = q === 'quatro' ? [[d, 0, d], [-d, 0, d], [d, 0, -d], [-d, 0, -d], [d * 1.4, 0, 0], [0, 0, d * 1.4]] : [0, 1, 2, 3, 4, 5].map(i => [-Math.cos(i / 6 * Math.PI * 2) * d, 0, -Math.sin(i / 6 * Math.PI * 2) * d])
      const r = await medir(pts)
      console.log(q, JSON.stringify(r.map(p => p[4])))
      const v = (q === 'quatro' ? r.slice(0, 4) : r).map(p => p[4])
      if (Math.max(...v) - Math.min(...v) > 2) ruins.push(q + ': uma lâmpada sem sombra ' + v.join(','))
    }
  }
  console.log('nc', await page.evaluate(() => VIEW.r3.nc), 'unidades', await page.evaluate(() => VIEW.r3.gl.getParameter(VIEW.r3.gl.MAX_TEXTURE_IMAGE_UNITS)))
  console.log('errors', errs.length || ruins.length ? errs.concat(ruins).join('\n') : 'none')
  await browser.close()
})().catch(e => { console.log('FALHOU', e.message); process.exit(1) })

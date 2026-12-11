const { chromium } = require('playwright')
const path = require('path')
const W = ms => new Promise(r => setTimeout(r, ms))
const Z = f => path.join(__dirname, 'assets', 'zips', f)
const lista = process.argv.slice(2).length ? process.argv.slice(2) : ['sketchfab', 'free3d', 'itch', 'kenney', 'tif', 'nested', 'pbr', 'altext', 'fbx-max', 'fbx-embutido.fbx', 'fbx-ascii.fbx']

;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const page = await (await browser.newContext({ viewport: { width: 1400, height: 860 }, locale: 'pt-BR' })).newPage()
  const errs = []
  page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')))
  await page.goto(require('url').pathToFileURL(path.join(__dirname, '..', 'dist', 'rune-engine.html')).href)
  await page.waitForSelector('#start.on')
  const res = {}
  for (const nome of lista) {
    await page.evaluate(() => {
      ED.dirty = false
      newProject('3d')
    })
    await page.waitForSelector('#start', { state: 'hidden' })
    await W(200)
    await page.evaluate(() => {
      window.__toasts = []
      if (!window.__t0) window.__t0 = window.toast
      window.toast = (m, k) => {
        window.__toasts.push((k || '') + ':' + m)
        return window.__t0(m, k)
      }
      window.__imp = new Promise(ok => {
        const inp = document.querySelector('#fileIn')
        inp.onchange = async () => ok((await importFiles(inp.files)).length)
      })
      window.__done = false
      window.__imp.then(() => { window.__done = true })
    })
    await page.setInputFiles('#fileIn', [Z(/\.\w+$/.test(nome) ? nome : nome + '.zip')])
    const modais = []
    let t = 0
    while (t++ < 300) {
      const st = await page.evaluate(() => ({ done: window.__done, modal: !!document.querySelector('#modalWrap.on .modal') }))
      if (st.modal) {
        modais.push(await page.evaluate(() => document.querySelector('#modalWrap .modal').innerText.replace(/\n+/g, ' | ').slice(0, 260)))
        await page.click('#modalWrap .acts .pri')
        await W(150)
        continue
      }
      if (st.done) break
      await W(100)
    }
    await W(400)
    const r = await page.evaluate(() => {
      const A = ED.P.assets
      const models = A.filter(a => a.type === 'model').map(a => ({ nome: a.name, fmt: a.fmt || 'obj', tam: ED.A.model[a.id] ? [ED.A.model[a.id].min, ED.A.model[a.id].max].map(v => v.map(x => +x.toFixed(2))) : null, mats: Object.fromEntries(Object.entries(a.mats || {}).map(([k, v]) => [k, (v.tex ? 'tex:' + (A.find(x => x.id === v.tex) || {}).name : 'semtex') + (v.nrm ? ' nrm:' + (A.find(x => x.id === v.nrm) || {}).name : '') + (v.color ? ' cor:' + v.color : '')])) }))
      const imgs = A.filter(a => a.type === 'image').map(a => a.name)
      const ents = scene().ents.filter(e => e.c.mesh && e.c.mesh.shape === 'model').map(e => e.name + '@' + [e.x, e.y, e.z].map(v => +(+v).toFixed(2)).join(','))
      return { models, imgs, ents, toasts: window.__toasts }
    })
    r.modais = modais
    res[nome] = r
    console.log('== ' + nome)
    console.log(JSON.stringify(r, null, 1))
    await page.evaluate(() => {
      select(null)
      VIEW.dirty = true
    })
    await W(500)
    await page.locator('#c3').screenshot({ path: path.join(__dirname, 'zip-' + nome.replace(/\.\w+$/, '') + '.png') })
  }
  console.log('errors', errs.length ? errs.join('\n') : 'none')
  await browser.close()
})()

const { chromium } = require('playwright')
const path = require('path')
const W = ms => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] })
  const page = await (await browser.newContext({ viewport: { width: 1300, height: 820 }, locale: 'pt-BR' })).newPage()
  const errs = []
  page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')))
  await page.goto(require('url').pathToFileURL(path.join(__dirname, '..', 'dist', 'rune-engine.html')).href)
  await page.waitForSelector('#start.on')
  await page.evaluate(() => newProject('2d'))
  await page.waitForSelector('#start', { state: 'hidden' })
  const st = await page.evaluate(() => SOMLAB.kinds.map(([k]) => {
    const r = []
    let i = 0
    while (i < 6) {
      const s = SOMLAB.synth(SOMLAB.gen(k), 1)
      let pk = 0
      let nan = false
      for (const v of s) { if (Number.isNaN(v)) nan = true; pk = Math.max(pk, Math.abs(v)) }
      r.push([+(s.length / 44100).toFixed(2), +pk.toFixed(2), nan])
      i++
    }
    return [k, r]
  }))
  for (const [k, r] of st) console.log(k, JSON.stringify(r))
  await page.click('#assetBar button:nth-child(3)')
  await page.waitForSelector('#modalWrap.on .modal')
  await W(500)
  await page.click('.sfx-grid button[data-k="explosao"]')
  await W(400)
  await page.screenshot({ path: path.join(__dirname, 'sfx-1.png') })
  await page.click('#modalWrap .acts .pri')
  await W(500)
  console.log('asset', await page.evaluate(() => { const a = ED.P.assets.find(x => x.type === 'audio'); return a ? [a.name, a.src.length, a.src.slice(0, 30)] : null }))
  console.log('errors', errs.length ? errs.join('\n') : 'none')
  await browser.close()
})()

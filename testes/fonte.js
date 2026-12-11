const { chromium } = require('playwright')
const path = require('path')
const W = ms => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const ctx = await browser.newContext({ viewport: { width: 1300, height: 820 }, locale: 'pt-BR' })
  try {
    await ctx.grantPermissions(['local-fonts'])
  } catch (err) {
    console.log('sem permissão local-fonts no teste')
  }
  const page = await ctx.newPage()
  const errs = []
  page.on('pageerror', e => errs.push(e.message))
  await page.goto(require('url').pathToFileURL(path.join(__dirname, '..', 'dist', 'rune-engine.html')).href)
  await page.waitForSelector('#start.on')
  await page.evaluate(() => newProject('2d'))
  await page.waitForSelector('#start', { state: 'hidden' })
  await W(300)
  const F = path.join(__dirname, 'assets', 'fontes', 'texgyrecursor-regular.otf')
  await page.evaluate(() => { const e = makeEnt('text', { x: 400, y: 300 }); select(e.id) })
  await W(300)
  const sel = page.locator('#insp .colr select.sel2').first()
  console.log('opções:', JSON.stringify(await sel.evaluate(s => Array.from(s.options).map(o => o.textContent))))
  console.log('botão:', await page.evaluate(() => document.querySelector('#insp button[title^="Importar fonte"]').textContent))
  const ch = page.waitForEvent('filechooser')
  await sel.selectOption('__arquivo')
  const fc = await ch
  await fc.setFiles(F)
  await W(800)
  console.log('pela lista:', JSON.stringify(await page.evaluate(() => ({ fontes: ED.P.assets.filter(a => a.type === 'font').map(a => a.name), usa: scene().ents.find(e => e.c.text).c.text.font === ED.P.assets.find(a => a.type === 'font').id, sel: document.querySelector('#insp .colr select.sel2').value !== '__arquivo' }))))
  const temLocal = await page.evaluate(() => !!window.queryLocalFonts)
  console.log('navegador tem fontes instaladas:', temLocal)
  if (temLocal) {
    await page.locator('#insp .colr select.sel2').first().selectOption('__instalada')
    await W(1500)
    const m = await page.evaluate(() => { const w = document.querySelector('#modalWrap.on .modal'); return w ? [w.querySelector('h3').textContent, w.querySelectorAll('.fonte-pc').length] : null })
    console.log('janela:', JSON.stringify(m))
    if (m && m[1]) {
      await page.locator('#modalWrap .fonte-pc').first().click()
      await page.screenshot({ path: path.join(__dirname, 'fonte-pc.png') })
      await page.click('#modalWrap .acts .pri')
      await W(1000)
      console.log('instalada:', JSON.stringify(await page.evaluate(() => ED.P.assets.filter(a => a.type === 'font').map(a => [a.name, Math.round(a.src.length / 1024) + ' KB']))))
    } else if (m) await page.click('#modalWrap .acts button')
    else console.log('toasts:', await page.evaluate(() => Array.from(document.querySelectorAll('#toasts .toast')).map(t => t.textContent).join(' | ')))
  }
  await page.evaluate(() => {
    const e = makeEnt('uitext', { x: 100, y: 100 })
    select(e.id)
  })
  console.log('errors', errs.length ? errs.join('\n') : 'none')
  await browser.close()
})()

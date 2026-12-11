const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

async function run () {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--no-sandbox'] })
  try {
    const page = await browser.newPage({ viewport: { width: 1500, height: 900 }, locale: 'pt-BR' })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(pathToFileURL(path.join(__dirname, '../dist/rune-engine.html')).href)
    await page.waitForSelector('#start.on')
    await page.evaluate(() => newProject('2d'))
    await page.waitForSelector('#start', { state: 'hidden' })
    await page.evaluate(() => {
      const door = makeEnt('shape', { x: 0, y: 0 })
      door.name = 'Porta'
      const node = (id, t, x, y, p = {}) => ({ id, t, x, y, p })
      const link = (a, ap, b, bp) => ({ a, ap, b, bp })
      door.c.runas = {
        vars: [{ name: 'aberta', type: 'bool', value: false }],
        nodes: [node('key', 'ev_key', 0, 0, { key: 'E' }), node('get', 'get', 0, 160, { name: 'aberta' }), node('cond', 'if', 300, 0), node('yes', 'set', 600, 0, { name: 'resultado', v: 'aberta' }), node('no', 'set', 600, 180, { name: 'resultado', v: 'fechada' })],
        links: [link('key', 'then', 'cond', 'in'), link('get', 'v', 'cond', 'cond'), link('cond', 'yes', 'yes', 'in'), link('cond', 'no', 'no', 'in')]
      }
      moldeCriar(door)
      select(door.id)
      setTab('runas')
      FRASES.setMode('diagrama')
    })
    await page.getByRole('button', { name: 'Depurar fios' }).click()
    await page.evaluate(() => play())
    const clone = await page.evaluate(() => {
      const e = ED.game.spawn('Porta', 50, 50)
      e.vars.aberta = true
      return e.id
    })
    const badge = page.locator('.rn-node[data-id="cond"] .rn-value')
    await page.keyboard.press('e')
    await page.waitForFunction(() => document.querySelector('.rn-node[data-id="cond"] .rn-value')?.textContent === 'false')
    const branches = () => page.evaluate(() => [...GRAPH.svg.querySelectorAll('path.traced')].map(p => p._l.b))
    assert.ok((await branches()).includes('no'))
    assert.ok(!(await branches()).includes('yes'))
    await page.getByRole('combobox', { name: 'Instância em execução' }).selectOption(clone)
    await page.keyboard.press('e')
    await page.waitForFunction(() => document.querySelector('.rn-node[data-id="cond"] .rn-value')?.textContent === 'true')
    assert.ok((await branches()).includes('yes'))
    assert.ok(!(await branches()).includes('no'))
    await page.evaluate(() => stop())
    await page.waitForFunction(() => document.querySelector('.rn-node[data-id="cond"] .rn-value')?.textContent === '—')
    assert.equal(await badge.textContent(), '—')
    assert.deepEqual(errors, [])
    console.log('OK: tecla E, molde e clone, ramos opostos, pinos e limpeza ao parar')
  } finally {
    await browser.close()
  }
}
run().catch(err => { console.error(err); process.exitCode = 1 })

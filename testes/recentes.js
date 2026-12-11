const assert = require('node:assert/strict')
const { mkdtemp, rename, rm } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const path = require('node:path')
const { chromium } = require('playwright')
const { launcher, janela, resposta } = require('./dialogos')

async function rodar () {
  if (process.platform !== 'linux') return
  assert.equal(await resposta('/rune/ping').catch(() => null), null, 'Feche o launcher que já está na porta 47821')
  const dir = await mkdtemp(path.join(tmpdir(), 'rune-recentes-'))
  const arquivo = path.join(dir, 'Primeiro.rune')
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  try {
    await launcher(dir, arquivo, () => janela(browser, async page => {
      await page.getByRole('button', { name: /Novo jogo 2D/ }).click()
      await page.keyboard.press('Control+s')
      const registro = page.waitForResponse(r => r.url().endsWith('/recentes/registrar'))
      await page.locator('.salvar-jeitos .jeito').filter({ hasText: 'Arquivo único .rune' }).click()
      assert.equal((await registro).status(), 204)
    }))
    await launcher(dir, '', () => janela(browser, async page => {
      const sec = page.locator('.st-recente-sec')
      const toggle = sec.getByRole('checkbox', { name: 'Abrir o último projeto ao iniciar' })
      assert.equal(await toggle.isChecked(), false)
      const token = await page.evaluate(() => RUNE_HOST.token)
      const libera = await resposta('/rune/recentes/abrir', {
        method: 'POST', headers: { 'X-Rune': token }, body: JSON.stringify({ caminho: path.join(dir, 'Outro.rune') })
      })
      assert.equal(libera.status, 404)
      const recente = sec.getByRole('button', { name: /Meu Jogo/ })
      await recente.click()
      await page.waitForFunction(p => ED.disk === p, arquivo)
      await page.evaluate(() => START.show())
      await toggle.check()
      await page.reload()
      await page.waitForFunction(p => ED.disk === p, arquivo)
      await page.evaluate(() => START.show())
      const sumiu = arquivo + '.movido'
      await rename(arquivo, sumiu)
      await page.evaluate(() => START.recentes(document.querySelector('.st-recentes')))
      await sec.getByText('Arquivo não encontrado').waitFor()
      assert.equal(await recente.isDisabled(), true)
      await sec.getByRole('button', { name: 'Tirar dos recentes' }).click()
      await recente.waitFor({ state: 'detached' })
      const lista = await resposta('/rune/recentes', { headers: { 'X-Rune': token } })
      assert.deepEqual(await lista.json(), [])
      if (process.env.RUNE_CAPTURA) await page.screenshot({ path: process.env.RUNE_CAPTURA })
    }))
    console.log('Recentes: registro, persistência, reabrir, arquivo ausente e remoção conferidos.')
  } finally {
    await browser.close()
    await rm(dir, { recursive: true, force: true })
  }
}

rodar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

const assert = require('node:assert/strict')
const { mkdtemp, readFile, rm } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const path = require('node:path')
const { launcher, janela, resposta } = require('./dialogos')

async function rodar () {
  if (process.platform !== 'linux') return
  assert.equal(await resposta('/rune/ping').catch(() => null), null, 'Feche o launcher que já está na porta 47821')
  const dir = await mkdtemp(path.join(tmpdir(), 'rune-janela-'))
  const arquivo = path.join(dir, 'Projeto.rune')
  try {
    await launcher(dir, arquivo, () => janela(async page => {
      let fechamentos = 0
      await page.route('**/rune/fechar', async rota => {
        fechamentos++
        await rota.fulfill({ body: 'ok' })
      })
      await page.getByRole('button', { name: /Novo jogo 2D/ }).click()
      assert.equal(await page.title(), 'Meu Jogo • Rune Engine')
      await page.keyboard.press('Control+s')
      await page.locator('.salvar-jeitos .jeito').filter({ hasText: 'Arquivo único .rune' }).click()
      await page.waitForFunction(p => ED.disk === p && !ED.dirty, arquivo)
      await page.locator('#projName').fill('Teste de janela')
      assert.equal(await page.title(), '● Teste de janela • Rune Engine')
      await page.evaluate(() => { window.runePedirFechar(); window.runePedirFechar() })
      await page.getByRole('button', { name: 'Cancelar', exact: true }).click()
      assert.equal(fechamentos, 0)
      await page.evaluate(() => { window.runePedirFechar() })
      if (process.env.RUNE_CAPTURA) await page.screenshot({ path: process.env.RUNE_CAPTURA })
      const fechar = page.waitForResponse(r => r.url().endsWith('/rune/fechar'))
      await page.locator('#modalWrap').getByRole('button', { name: 'Salvar', exact: true }).click()
      await fechar
      assert.equal(await page.title(), 'Teste de janela • Rune Engine')
      assert.equal(JSON.parse(await readFile(arquivo, 'utf8')).name, 'Teste de janela')
      assert.equal(fechamentos, 1)
    }))
    console.log('Janela: título, marca de alteração, cancelar e fechar depois de salvar conferidos.')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
rodar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

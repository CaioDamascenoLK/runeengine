const assert = require('node:assert/strict')
const { mkdtemp, readFile, readdir, rm, utimes, writeFile } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const path = require('node:path')
const { launcher, janela, resposta } = require('./dialogos')

async function rodar () {
  if (process.platform !== 'linux') return
  assert.equal(await resposta('/rune/ping').catch(() => null), null, 'Feche o launcher que já está na porta 47821')
  const dir = await mkdtemp(path.join(tmpdir(), 'rune-backup-'))
  const arquivo = path.join(dir, 'Projeto.rune')
  try {
    await launcher(dir, arquivo, () => janela(async page => {
      await page.getByRole('button', { name: /Novo jogo 2D/ }).click()
      await page.keyboard.press('Control+s')
      await page.locator('.salvar-jeitos .jeito').filter({ hasText: 'Arquivo único .rune' }).click()
      await page.waitForFunction(p => ED.disk === p && !ED.dirty, arquivo)
      await utimes(arquivo, new Date(0), new Date(0))
      const id = await page.evaluate(() => ED.P.id)
      const token = await page.evaluate(() => RUNE_HOST.token)
      const base = path.join(dir, 'RuneEngine', 'backups', id)
      await page.evaluate(async () => {
        ED.P.name = 'Mudança recuperável'
        touch()
        await hostBackup()
      })
      const [gerado] = await readdir(base)
      const dados = await readFile(path.join(base, gerado), 'utf8')
      assert.equal(JSON.parse(dados).name, 'Mudança recuperável')
      for (const n of [1, 2, 3, 4, 5, 6]) {
        const velho = path.join(base, '20000101-00000' + n + '.rune')
        await writeFile(velho, dados)
        await utimes(velho, new Date(n * 1000), new Date(n * 1000))
      }
      await page.evaluate(() => hostBackup())
      assert.equal((await readdir(base)).length, 5)
      assert.equal((await resposta('/rune/backup?id=../fora', { headers: { 'X-Rune': token } })).status, 400)
      await page.keyboard.press('Control+o')
      await page.getByRole('button', { name: 'Não salvar', exact: true }).click()
      await page.getByText(/Recuperar as mudanças de/).waitFor()
      if (process.env.RUNE_CAPTURA) await page.screenshot({ path: process.env.RUNE_CAPTURA })
      await page.getByRole('button', { name: 'Recuperar', exact: true }).click()
      await page.waitForFunction(() => ED.P.name === 'Mudança recuperável' && ED.dirty)
      assert.equal(await page.evaluate(() => ED.disk), arquivo)
      assert.equal(JSON.parse(await readFile(arquivo, 'utf8')).name, 'Meu Jogo')
      await page.keyboard.press('Control+s')
      await page.waitForFunction(() => !ED.dirty)
      assert.equal(JSON.parse(await readFile(arquivo, 'utf8')).name, 'Mudança recuperável')
      await page.keyboard.press('Control+o')
      await page.waitForFunction(() => ED.P.name === 'Mudança recuperável')
      await page.evaluate(() => { backupsDialog() })
      await page.getByText('Escolha um backup pra restaurar.').waitFor()
    }))
    console.log('Backups: cópia automática, limite, recuperação e gravação conferidos.')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
rodar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

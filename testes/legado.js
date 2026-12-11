const assert = require('node:assert/strict')
const { execFile } = require('node:child_process')
const { copyFile, mkdtemp, readFile, readdir, rm } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const path = require('node:path')
const { promisify } = require('node:util')
const { launcher, janela, resposta } = require('./dialogos')

async function rodar () {
  if (process.platform !== 'linux') return
  assert.equal(await resposta('/rune/ping').catch(() => null), null, 'Feche o launcher que já está na porta 47821')
  const dir = await mkdtemp(path.join(tmpdir(), 'rune-legado-'))
  const fonte = path.join(__dirname, 'assets', 'legado', 'rune-1.30.5.rune')
  const exemplos = process.env.RUNE_EXEMPLOS_LEGADOS || path.join(__dirname, '..', 'exemplos')
  const nomes = await readdir(exemplos).catch(err => {
    if (err.code !== 'ENOENT') throw err
    return []
  })
  const projetos = [fonte, ...nomes.filter(n => n.toLowerCase().endsWith('.rune')).map(n => path.join(exemplos, n))]
  try {
    await launcher(dir, '', () => janela(async page => {
      for (const fonte of projetos) {
        const original = JSON.parse(await readFile(fonte, 'utf8'))
        const arquivo = path.join(dir, path.basename(fonte))
        await copyFile(fonte, arquivo)
        await promisify(execFile)(path.join(__dirname, '..', 'dist', 'RuneEngine-linux'), [arquivo])
        await page.waitForFunction(p => ED.disk === p && !document.querySelector('#start.on'), arquivo)
        await page.evaluate(() => touch())
        await page.keyboard.press('Control+s')
        await page.waitForFunction(() => !ED.dirty)
        const depois = JSON.parse(await readFile(arquivo, 'utf8'))
        for (const k of ['format', 'id', 'version', 'name', 'start', 'html', 'css', 'assets', 'arquivos']) {
          if (original[k] !== undefined) assert.deepEqual(depois[k], original[k], k)
        }
        assert.equal(depois.scenes.length, original.scenes.length)
        assert.equal(depois.modules.length, original.modules.length)
      }
      const prefs = page.getByRole('checkbox', { name: 'Procurar atualizações' })
      let verificacoes = 0
      await page.route('**/rune/atualizacao', async rota => {
        verificacoes++
        await rota.fulfill({ json: { nova: true, versao: '1.32.0', instalavel: false } })
      })
      await page.route('**/rune/atualizacao/novidades', rota => rota.fulfill({ status: 204 }))
      await page.evaluate(() => START.show())
      assert.equal(await prefs.isChecked(), false)
      assert.equal(verificacoes, 0)
      await prefs.check()
      const novidades = page.getByRole('button', { name: 'Ver novidades' })
      await novidades.waitFor()
      if (process.env.RUNE_CAPTURA) await page.screenshot({ path: process.env.RUNE_CAPTURA })
      const [abriu] = await Promise.all([
        page.waitForResponse(r => r.url().endsWith('/rune/atualizacao/novidades')),
        novidades.click()
      ])
      assert.equal(abriu.status(), 204)
      await prefs.uncheck()
      await novidades.waitFor({ state: 'detached' })
    }))
    console.log(`${projetos.length} projeto(s) legado(s) aberto(s) pelo launcher e salvo(s). Aviso de atualização conferido.`)
    if (projetos.length === 1) console.log('A pasta de exemplos legados não foi incluída. Teste feito com a amostra gerada no motor 1.30.5.')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
rodar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

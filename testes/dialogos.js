const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { cp, mkdtemp, readFile, readdir, rm, writeFile } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const path = require('node:path')
const { chromium } = require('playwright')

const base = 'http://127.0.0.1:47821'
const raiz = path.join(__dirname, '..')

async function resposta (u, op) {
  return fetch(base + u, op)
}

async function launcher (dir, escolha, teste) {
  const filho = spawn(path.join(raiz, 'dist', 'RuneEngine-linux'), ['--navegador'], {
    env: { ...process.env, RUNE_NAVEGADOR: '/bin/true', XDG_DATA_HOME: dir, XDG_CONFIG_HOME: dir, RUNE_TESTE_DIALOGO: escolha },
    stdio: 'inherit'
  })
  const saiu = new Promise(r => filho.once('close', r))
  try {
    for (let n = 0; n < 80; n++) {
      if (filho.exitCode !== null) throw new Error('O launcher encerrou cedo')
      const r = await resposta('/rune/ping').catch(() => null)
      if (r && r.ok) return await teste()
      await new Promise(r => setTimeout(r, 100))
    }
    throw new Error('O launcher não iniciou')
  } finally {
    filho.kill()
    await saiu
  }
}

async function janela (teste, preparar) {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const page = await browser.newPage({ locale: 'pt-BR', viewport: { width: 1300, height: 800 } })
  try {
    await page.addInitScript(() => {
      window.showOpenFilePicker = undefined
      window.showSaveFilePicker = undefined
      window.showDirectoryPicker = undefined
      localStorage.setItem('rune.procurar-atualizacoes', 'false')
    })
    await page.route(base + '/', async rota => {
      const r = await rota.fetch()
      const html = await r.text()
      await rota.fulfill({ response: r, body: html
        .replace('if (!HERO3D.init(cubeCv))', 'if (true)')
        .replace('for (const j of jobs) await j()', 'jobs.length = 0') })
    })
    if (preparar) await preparar(page)
    await page.goto(base)
    await page.waitForSelector('#start.on')
    await teste(page)
  } finally {
    await browser.close()
  }
}

async function rodar () {
  if (process.platform !== 'linux') {
    console.log('Teste do launcher headless disponível no Linux.')
    return
  }
  assert.equal(await resposta('/rune/ping').catch(() => null), null, 'Feche o launcher que já está na porta 47821')
  const dir = await mkdtemp(path.join(tmpdir(), 'rune-dialogos-'))
  const arquivo = path.join(dir, 'Projeto.rune')
  try {
    await launcher(dir, arquivo, () => janela(async page => {
      const token = await page.evaluate(() => RUNE_HOST.token)
      const dialogo = (body, headers = {}) => resposta('/rune/dialogo', { method: 'POST', headers, body: JSON.stringify(body) })
      assert.equal((await dialogo({ tipo: 'salvar' })).status, 403)
      assert.equal((await dialogo({ tipo: 'pasta', projeto: '../fora' }, { 'X-Rune': token })).status, 400)
      assert.equal((await resposta('/rune/ler?caminho=' + encodeURIComponent(arquivo), { headers: { 'X-Rune': token } })).status, 403)
      await page.getByRole('button', { name: /Novo jogo 2D/ }).click()
      await page.keyboard.press('Control+s')
      await page.locator('.salvar-jeitos .jeito').filter({ hasText: 'Arquivo único .rune' }).click()
      await page.waitForFunction(p => ED.disk === p && !ED.dirty, arquivo)
      assert.equal(JSON.parse(await readFile(arquivo, 'utf8')).format, 'rune')
      const pedidos = []
      page.on('request', r => { if (r.url().endsWith('/rune/dialogo')) pedidos.push(r.url()) })
      await page.evaluate(() => { ED.P.name = 'Nome atualizado'; touch() })
      await page.keyboard.press('Control+s')
      await page.waitForFunction(() => !ED.dirty)
      assert.equal(JSON.parse(await readFile(arquivo, 'utf8')).name, 'Nome atualizado')
      assert.deepEqual(pedidos, [])
      const abriu = page.waitForResponse(r => r.url().includes('/rune/ler?') && r.ok())
      await page.keyboard.press('Control+o')
      await abriu
      assert.equal(await page.evaluate(() => ED.P.name), 'Nome atualizado')
    }))
    await launcher(dir, dir, () => janela(async page => {
      await page.getByRole('button', { name: /Novo jogo 2D/ }).click()
      await page.keyboard.press('Control+Shift+s')
      await page.locator('.salvar-jeitos .jeito').filter({ hasText: 'Pasta do projeto' }).click()
      await page.waitForFunction(() => ED.pasta?.tipo === 'host' && !ED.dirty)
      const manifesto = await page.evaluate(() => ED.pasta.caminho)
      assert.equal(path.dirname(path.dirname(manifesto)), dir)
      const man = JSON.parse(await readFile(manifesto, 'utf8'))
      assert.equal(man.format, 'rune-pasta')
      assert.ok((await readdir(path.join(path.dirname(manifesto), 'cenas'))).length)
      await cp(path.join(path.dirname(manifesto), 'cenas'), path.join(dir, 'cenas'), { recursive: true })
      await writeFile(path.join(dir, 'manifesto.rune'), JSON.stringify({ ...man, name: 'Projeto da pasta' }))
      await page.evaluate(() => { ED.P.name = 'Nome na pasta'; touch() })
      await page.keyboard.press('Control+s')
      await page.waitForFunction(() => !ED.dirty)
      assert.equal(JSON.parse(await readFile(manifesto, 'utf8')).name, 'Nome na pasta')
      const fora = page.locator('#start')
      await page.evaluate(() => START.show())
      await fora.getByRole('button', { name: /Abrir pasta de projeto/ }).click()
      await page.waitForFunction(() => ED.pasta?.manifesto === 'manifesto.rune')
      assert.equal(await page.evaluate(() => ED.P.name), 'Projeto da pasta')
      if (process.env.RUNE_CAPTURA) await page.screenshot({ path: process.env.RUNE_CAPTURA })
    }))
    await launcher(dir, '', async () => {
      const html = await (await resposta('/')).text()
      const [, token] = /window.RUNE_HOST = \{ token: "([a-f0-9]+)"/.exec(html)
      const cancelado = await resposta('/rune/dialogo', {
        method: 'POST', headers: { 'X-Rune': token }, body: JSON.stringify({ tipo: 'abrir' })
      })
      assert.deepEqual(await cancelado.json(), { caminho: '' })
    })
    console.log('Diálogos: autorização, abrir, salvar como, Ctrl+S e cancelar conferidos.')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

if (require.main === module) {
  rodar().catch(err => {
    console.error(err)
    process.exitCode = 1
  })
}

module.exports = { launcher, janela, resposta }

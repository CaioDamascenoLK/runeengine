const assert = require('node:assert/strict')
const { mkdir, mkdtemp, readFile, rm, stat, truncate, writeFile } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const path = require('node:path')
const { launcher, janela, resposta } = require('./dialogos')
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2oAAAAASUVORK5CYII=', 'base64')

async function rodar () {
  if (process.platform !== 'linux') return
  assert.equal(await resposta('/rune/ping').catch(() => null), null, 'Feche o launcher que já está na porta 47821')
  const dir = await mkdtemp(path.join(tmpdir(), 'rune-recursos-'))
  const arquivo = path.join(dir, 'Projeto.rune')
  const imagem = path.join(dir, 'recursos', 'imagens', 'Ponto.png')
  const som = path.join(dir, 'recursos', 'sons', 'Trilha.wav')
  try {
    await mkdir(path.dirname(imagem), { recursive: true })
    await mkdir(path.dirname(som), { recursive: true })
    await writeFile(imagem, png)
    await writeFile(som, '')
    await truncate(som, 75 * 1024 * 1024)
    const P = {
      format: 'rune-pasta', version: 2, id: 'projeto-recursos', name: 'Projeto', start: 'cena',
      scenes: [{ id: 'cena', name: 'Cena 1', mode: '2d', ents: [] }], modules: [],
      assets: [
        { id: 'ponto', type: 'image', name: 'Ponto', frames: [{ $arquivo: 'recursos/imagens/Ponto.png' }] },
        { id: 'trilha', type: 'audio', name: 'Trilha', src: { $arquivo: 'recursos/sons/Trilha.wav' } }
      ]
    }
    await writeFile(arquivo, JSON.stringify(P))
    await launcher(dir, arquivo, () => janela(async page => {
      const html = await resposta('/')
      assert.equal(html.headers.get('cross-origin-opener-policy'), 'same-origin')
      assert.equal(html.headers.get('cross-origin-embedder-policy'), 'require-corp')
      assert.equal(await page.evaluate(() => crossOriginIsolated && typeof SharedArrayBuffer === 'function'), true)
      const inicio = Date.now()
      const reqs = []
      page.on('request', r => { if (r.url().includes('/rune/recurso?')) reqs.push([r.method(), r.url()]) })
      await page.getByRole('button', { name: /Abrir projeto Um arquivo/ }).click()
      await page.waitForFunction(() => ED.pasta?.tipo === 'host' && !document.querySelector('#start.on'))
      console.log('Projeto com recurso de 75 MiB abriu em', Date.now() - inicio, 'ms')
      const [url] = await page.evaluate(() => ED.P.assets[0].frames)
      assert.ok(url.startsWith('/rune/recurso?'))
      assert.equal(await page.evaluate(() => ED.A.img.ponto.frames.length), 1)
      assert.ok(reqs.some(([m, u]) => m === 'HEAD' && u.includes('Trilha.wav')))
      assert.ok(!reqs.some(([m, u]) => m === 'GET' && u.includes('Trilha.wav')))
      const r = await resposta(url)
      assert.equal(r.headers.get('content-type'), 'image/png')
      const etag = r.headers.get('etag')
      assert.ok(etag)
      await r.arrayBuffer()
      assert.equal((await resposta(url, { headers: { 'If-None-Match': etag } })).status, 304)
      const antes = (await stat(imagem)).mtimeMs
      await page.evaluate(() => { ED.P.name = 'Outra versão'; touch() })
      await page.keyboard.press('Control+s')
      await page.waitForFunction(() => !ED.dirty)
      assert.equal((await stat(imagem)).mtimeMs, antes)
      assert.equal((await stat(som)).size, 75 * 1024 * 1024)
      const P = await page.evaluate(() => projetoPortatil({ ...ED.P, assets: ED.P.assets.slice(0, 1) }))
      assert.equal(P.assets[0].frames[0], 'data:image/png;base64,' + png.toString('base64'))
      assert.equal(JSON.parse(await readFile(arquivo, 'utf8')).assets[0].frames[0].$arquivo, 'recursos/imagens/Ponto.png')
      if (process.env.RUNE_CAPTURA) await page.screenshot({ path: process.env.RUNE_CAPTURA })
      const edicao = await page.evaluate(async () => {
        const s = scene()
        s.mode = '3d'
        const e = R.newEntity('Terreno', '3d')
        const t = TER.novo(257, 90)
        e.c.mesh = Object.assign(R.newComp('mesh'), { shape: 'terreno', ter: t })
        s.ents.push(e)
        const antes = t.h
        await TERR.gerar(e, false)
        const gerado = t.h
        undo()
        const desfeito = ent(e.id).c.mesh.ter.h
        redo()
        return gerado !== antes && desfeito === antes && ent(e.id).c.mesh.ter.h === gerado
      })
      assert.equal(edicao, true)
    }))
    console.log('Recursos: abertura por URL, ETag, gravação diferencial e cópia portátil conferidos.')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
rodar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

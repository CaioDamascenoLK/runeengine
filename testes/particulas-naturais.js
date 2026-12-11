const assert = require('node:assert/strict')
const { readFile, writeFile } = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('playwright')

async function rodar () {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  try {
    const page = await browser.newPage()
    const html = await readFile(path.join(__dirname, '..', 'dist', 'rune-engine.html'), 'utf8')
    const [, runtime] = /<script id="rune-runtime">([\s\S]*?)<\/script>/.exec(html)
    await page.route('http://127.0.0.1/particulas', rota => rota.fulfill({
      contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><script>' + runtime + '</script>'
    }))
    await page.goto('http://127.0.0.1/particulas')
    const dados = await page.evaluate(() => {
      const R = Rune
      const p = (k, age, x, y, z) => ({ k, age, x, y, z, vx: 0, vy: -0.3, vz: 0, seed: 0.12, life: 7, s: 0.25 })
      const emissor = k => ({ c: { particles: { preset: k, on: false, alpha: 1 } } })
      const passo = (e, st, sol, n) => {
        for (const _ of Array.from({ length: n })) R.partStep(e, st, 1 / 60, true, 0, sol)
      }
      const fogo = Array.from({ length: 24 }, (_, i) => R.partLook(p('vagalumes', 1 + i * 0.2, 0, 0, 0), {}).a)
      const petalas = R.partState()
      petalas.list.push(p('petalas', 1, 0, 0.025, 0))
      passo(emissor('petalas'), petalas, { vento: [1, 0, 0.7], superficie: () => [0, true] }, 15)
      const ondas = petalas.aneis.length
      const folhas = R.partState()
      folhas.list.push(p('folhas', 1, 0, 0.02, 0))
      passo(emissor('folhas'), folhas, { vento: [1, 0, 0.8], superficie: () => [0, false] }, 45)
      const semVento = R.partState()
      semVento.list.push(p('folhas', 1, 0, 0.02, 0))
      passo(emissor('folhas'), semVento, { vento: [0, 0, 0], superficie: () => [0, false] }, 45)
      const folha = folhas.list[0]
      const t = TER.novo(33, 12)
      const veg = TER.novaVeg('grama')
      TER.vegSalvar(t, veg, new Float32Array([0, 0, 0, 1, 2, 0, 1, 1]))
      const g = TER.vegGeo(t, veg)[0]
      const pesos = Array.from(g.uv).filter((_, i) => i % 2 === 0)
      const raiz = pesos.includes(0)
      const ponta = pesos.some(v => v >= 0.5)
      const cv = document.createElement('canvas')
      cv.width = 320
      cv.height = 220
      R.R3D.opc.backend = 'webgl2'
      const r = new R.R3D.Renderer(cv)
      const luz = { x: 0, y: 2, z: 0, rx: -55, c: { light: { tipo: 'cone', angulo: 30, power: 1, range: 6, color: '#ffeabc', feixe: 1, sombra: false } } }
      const d = R.partState()
      d.list.push(p('poeiraFeixe', 2, 0, 1, -0.8))
      const v = R.partState()
      const i = fogo.indexOf(Math.max(...fogo))
      v.list.push(p('vagalumes', 1 + i * 0.2, -0.9, 1.3, 0))
      const cena = {
        scene: { bg: '#241838', ambient: '#cfb3cb' },
        cam: { eye: [2, 1.8, 5], target: [0, 0.65, 0] },
        ents: [luz], look: R.partLook,
        parts: [[emissor('petalas'), petalas], [emissor('folhas'), folhas], [emissor('vagalumes'), v], [emissor('poeiraFeixe'), d]]
      }
      r.render(cena)
      const dentro = r.forcaFeixe(cena, d.list[0])
      const fora = r.forcaFeixe(cena, { x: 8, y: 3, z: -0.8 })
      const png = cv.toDataURL()
      r.liberar()
      return { pulso: Math.max(...fogo) - Math.min(...fogo), ondas, chao: folha.noChao, vento: folha.x - semVento.list[0].x > 0.02, raiz, ponta, dentro, fora, png }
    })
    assert.ok(dados.pulso > 0.5)
    assert.equal(dados.ondas, 1)
    assert.ok(dados.chao && dados.vento, 'a folha deve rolar com a rajada e pousar')
    assert.ok(dados.raiz && dados.ponta)
    assert.ok(dados.dentro > 0.2 && dados.fora === 0)
    if (process.env.RUNE_CAPTURA) await writeFile(process.env.RUNE_CAPTURA, Buffer.from(dados.png.split(',')[1], 'base64'))
    console.log('Partículas e vento: pulsos, pouso, anéis, rajadas, poeira em cone e peso da vegetação conferidos.')
  } finally {
    await browser.close()
  }
}
rodar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

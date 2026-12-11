const assert = require('node:assert/strict')
const { readFile } = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('playwright')

async function rodar () {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  try {
    const page = await browser.newPage({ viewport: { width: 720, height: 480 } })
    const html = await readFile(path.join(__dirname, '..', 'dist', 'rune-engine.html'), 'utf8')
    const [, runtime] = /<script id="rune-runtime">([\s\S]*?)<\/script>/.exec(html)
    await page.route('http://127.0.0.1/cardume', rota => rota.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><meta charset="utf-8"><style>body{margin:0}</style><main id="game" style="width:100vw;height:100vh"></main><script>' + runtime + '</script>'
    }))
    await page.goto('http://127.0.0.1/cardume')
    const dados = await page.evaluate(() => {
      const p = Rune.newEntity('Teste', '3d')
      const c = p.c.cardume = Object.assign(Rune.newComp('cardume'), { quantidade: 1, raio: 5, on: true, profundidade: 2, seguirComida: true })
      const st = Rune.cardumeState()
      const peixe = { x: 0.6, y: -0.8, z: 0, vx: 0, vy: 0, vz: 0, k: 1, fase: 0 }
      st.peixes.push(peixe)
      const meio = { nivel: 0 }
      st.susto = { x: 0, y: -0.8, z: 0, ate: 0.65 }
      const mover = n => {
        for (const _ of Array.from({ length: n })) Rune.cardumeStep(p, st, 1 / 60, meio)
      }
      mover(30)
      const fugiu = peixe.x > 1
      mover(360)
      const voltou = st.susto === null && Math.hypot(peixe.x, peixe.z) < c.raio
      st.comida = { x: 0, y: -0.8, z: 0, ate: st.t + 2 }
      const d = Math.hypot(peixe.x, peixe.z)
      mover(50)
      const comeu = Math.hypot(peixe.x, peixe.z) < d
      return { fugiu, voltou, comeu, profundidade: peixe.y }
    })
    assert.ok(dados.fugiu && dados.voltou && dados.comeu, JSON.stringify(dados))
    assert.ok(dados.profundidade <= -0.08 && dados.profundidade >= -2)
    await page.evaluate(async () => {
      Rune.R3D.opc.backend = 'webgl2'
      const P = Rune.newProject('Cardume', '3d')
      P.w = 360
      P.h = 240
      const [camera, chao, sol] = P.scenes[0].ents
      camera.y = 3
      camera.z = 5
      camera.rx = -32
      chao.y = -2.4
      sol.c.light.sombra = false
      P.scenes[0].ceu = 'cor'
      const cardume = Rune.newEntity('Carpas', '3d')
      cardume.y = -0.8
      cardume.c.cardume = Object.assign(Rune.newComp('cardume'), { quantidade: 10, raio: 3, seguirComida: true })
      const lago = Rune.newEntity('Lago', '3d')
      lago.c.agua = Rune.newComp('agua')
      P.scenes[0].ents.push(lago, cardume)
      window.g = new Rune.Game(P, { mount: document.querySelector('#game') })
      await g.start()
    })
    await page.waitForFunction(() => g.r3?.last && g.ents.find(e => e.name === 'Carpas')?._cd?.peixes.length === 10)
    const pos = await page.evaluate(() => {
      const p = g.r3.project(0, 0, 0)
      const b = g.c2.getBoundingClientRect()
      return [b.left + p[0] * b.width / g.c2.width, b.top + p[1] * b.height / g.c2.height]
    })
    await page.mouse.click(...pos)
    await page.waitForFunction(() => !!g.ents.find(e => e.name === 'Carpas')._cd.susto)
    assert.equal(await page.evaluate(() => g.api.alimentarCardume('Carpas', 1, -0.5, 0, 2)), true)
    await page.waitForFunction(() => !g.ents.find(e => e.name === 'Carpas')._cd.susto)
    if (process.env.RUNE_CAPTURA) await page.screenshot({ path: process.env.RUNE_CAPTURA })
    console.log('Cardume: fuga, retorno, profundidade e comida conferidos, com clique na água.')
  } finally {
    await browser.close()
  }
}
rodar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

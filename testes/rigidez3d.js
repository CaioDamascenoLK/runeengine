const assert = require('node:assert/strict')
const { readFile } = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('playwright')

async function rodar () {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  try {
    const page = await browser.newPage()
    const html = await readFile(path.join(__dirname, '..', 'dist', 'rune-engine.html'), 'utf8')
    await page.route('http://127.0.0.1/rigidez', rota => rota.fulfill({
      contentType: 'text/html', body: html.replace(/\nboot\(\)\n<\/script>/, '\n</script>')
    }))
    await page.goto('http://127.0.0.1/rigidez')
    const r = await page.evaluate(async () => {
      const lib = await RIGIDEZ_RUNE.carregar()
      if (!lib) throw new Error('O módulo WASM não abriu')
      const mk = (nome, y, op = {}) => ({
        name: nome, x: 0, y, z: 0, sx: 1, sy: 1, sz: 1,
        c: { rigido3d: Object.assign(Rune.newComp('rigido3d'), { quique: 0, massa: 2, ...op }) }
      })
      const piso = () => ({ name: 'Piso', x: 0, y: 0, z: 0, sx: 10, sz: 10, solido: true, c: { mesh: { shape: 'plane' } } })
      const teste = () => {
        const a = mk('A', 2)
        const b = mk('B', 5)
        const mundo = new FisicaRigida3D(lib, 9.81)
        const ents = [piso(), a, b]
        const passo = n => {
          for (const _ of Array.from({ length: n })) mundo.atualizar(ents, 1 / 60)
        }
        passo(10)
        const caiu = a.y < 2
        passo(300)
        const massa = mundo.corpos.get(a).corpo.mass()
        const fim = [a.x, a.y, a.z, b.x, b.y, b.z]
        const presa = mk('Presa', 5, { junta: 'bola', alvoJunta: 'Topo', ancoraY: 1 })
        presa.x = 2
        const topo = mk('Topo', 6, { tipo: 'fixo' })
        topo.x = 2
        ents.push(presa, topo)
        passo(120)
        const ligada = mundo.juntas.has(presa) && presa.y > 4
        mundo.liberar()
        return { caiu, fim, massa, ligada }
      }
      const a = teste()
      const b = teste()
      const P = Rune.newProject('Física', '3d')
      const [cam] = P.scenes[0].ents
      P.scenes[0].ents = [cam, piso(), mk('Corpo', 3)]
      const mount = document.createElement('div')
      document.body.replaceChildren(mount)
      const jogo = new Rune.Game(P, { mount })
      await jogo.start()
      cancelAnimationFrame(jogo.raf)
      const corpo = jogo.ents.find(e => e.name === 'Corpo')
      const antes = corpo.y
      jogo.passoRigidez(1 / 30)
      const jogoCai = corpo.y < antes
      jogo.stop()
      return { ...a, determinista: a.fim.every((x, i) => x === b.fim[i]), jogoCai }
    })
    assert.ok(r.caiu && r.determinista && r.ligada && r.jogoCai, JSON.stringify(r))
    assert.ok(Math.abs(r.fim[1] - 0.5) < 0.08 && Math.abs(r.fim[4] - 1.5) < 0.08, JSON.stringify(r.fim))
    assert.ok(Math.abs(r.massa - 2) < 0.001)
    console.log('Rapier: queda, empilhamento, massa, junta e determinismo conferidos no runtime.')
  } finally {
    await browser.close()
  }
}
rodar().catch(err => {
  console.error(err)
  process.exitCode = 1
})

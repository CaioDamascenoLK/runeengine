const { chromium } = require('playwright')
const path = require('path')
const W = ms => new Promise(r => setTimeout(r, ms))
const wav = () => {
  const sr = 8000, n = sr * 2
  const b = Buffer.alloc(44 + n * 2)
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12)
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34)
  b.write('data', 36); b.writeUInt32LE(n * 2, 40)
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin(i / sr * 2 * Math.PI * 440) * 8000), 44 + i * 2)
  return 'data:audio/wav;base64,' + b.toString('base64')
}
;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] })
  const page = await (await browser.newContext({ viewport: { width: 1300, height: 820 }, locale: 'pt-BR' })).newPage()
  const errs = []
  page.on('pageerror', e => errs.push(e.message))
  await page.goto(require('url').pathToFileURL(path.join(__dirname, '..', 'dist', 'rune-engine.html')).href)
  await page.waitForSelector('#start.on')
  await page.evaluate(() => newProject('3d'))
  await page.waitForSelector('#start', { state: 'hidden' })
  const mode = process.argv[2] || '3d'
  await page.evaluate(async src => {
    const a = { id: R.uid('a'), type: 'audio', name: 'tom', src }
    ED.P.assets.push(a)
    await ED.A.add(a)
    const e = makeEnt('cube', { x: 0, y: 0, z: 0 })
    e.name = 'Radio'
    Object.assign(e, { x: 0, y: 0.5, z: 0 })
    e.c.audio = Object.assign(R.newComp('audio'), { clip: a.id, autoplay: true, loop: true, espacial: true, alcance: 10, perto: 2, volume: 1 })
    const p = makeEnt('cube', { x: 0, y: 0, z: 0 })
    p.name = 'Jogador'
    Object.assign(p, { x: 0, y: 0.9, z: 20 })
    p.c.fps = R.newComp('fps')
    assetsChanged()
  }, wav())
  await page.evaluate(() => { const e = scene().ents.find(x => x.name === 'Radio'); select(e.id) })
  await W(900)
  await page.screenshot({ path: path.join(__dirname, 'audio-1-editor.png') })
  await page.evaluate(() => play())
  await W(1200)
  const at = async (x, z, ry) => {
    await page.evaluate(([x, z, ry]) => { const p = ED.game.ents.find(e => e.c.fps); p.x = x; p.z = z; p.ry = ry }, [x, z, ry])
    await W(400)
    return page.evaluate(() => { const e = ED.game.ents.find(e => e.name === 'Radio'); const s = e._snd; return s ? { vol: +s.volume.toFixed(3), pan: s._pan ? +s._pan.pan.value.toFixed(2) : null, paused: s.paused, ctx: ED.game.actx ? ED.game.actx.state : null } : null })
  }
  console.log('longe   z=20', JSON.stringify(await at(0, 20, 0)))
  console.log('borda   z=9 ', JSON.stringify(await at(0, 9, 0)))
  console.log('meio    z=6 ', JSON.stringify(await at(0, 6, 0)))
  console.log('perto   z=1.5', JSON.stringify(await at(0, 1.5, 0)))
  console.log('direita x=-5 olhando -z', JSON.stringify(await at(-5, 0, 0)))
  console.log('esquerda x=5 olhando -z', JSON.stringify(await at(5, 0, 0)))
  console.log('virado 180 x=-5', JSON.stringify(await at(-5, 0, 180)))
  await page.evaluate(() => stop())
  await W(300)
  console.log('apos parar', await page.evaluate(() => { const g = ED.game; return JSON.stringify({ actx: g ? g.actx : 'nogame' }) }))
  console.log('errors', errs.length ? errs.join('\n') : 'none')
  await browser.close()
})()

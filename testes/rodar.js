const { spawnSync } = require('child_process')
const path = require('path')
const fs = require('fs')
const TODOS = ['boot', 'fps', 'castelo', 'mole', 'tex', 'edgebug', 'liq', 'pano3d', 'drape', 'imp3d', 'osso', 'bsptest', 'audio3d', 'sky', 'vis', 'nrm', 'here', 'molde', 'rpg', 'sfx', 'para', 'formas', 'zips', 'multi', 'estica', 'fechar', 'fonte', 'redondo', 'nave', 'comp', 'hud', 'pai', 'hud2', 'luzes4', 'webgpu', 'cardume', 'workers', 'raios', 'particulas-naturais', 'jardim', 'rigidez3d', 'shader-material', 'ceu-vento-gpu', 'terreno-webgpu', 'pos-webgpu', 'particulas-webgpu', 'lago-webgpu', 'cardume-webgpu', 'esqueleto-webgpu', 'malhas', 'luzes', 'vigia-malhas', 'depurar-fios']
if (process.platform === 'linux' && fs.existsSync(path.join(__dirname, '..', 'dist', 'RuneEngine-linux'))) TODOS.push('dialogos', 'recentes', 'backup', 'recursos', 'janela', 'legado')
const pedidos = process.argv.slice(2)
const lista = pedidos.length ? pedidos : TODOS
const ruins = []
const t0 = Date.now()
for (const t of lista) {
  const arq = path.join(__dirname, t.replace(/\.js$/, '') + '.js')
  if (!fs.existsSync(arq)) {
    console.log('== ' + t + ' (não achei o arquivo)')
    ruins.push(t)
    continue
  }
  console.log('== ' + t)
  const r = spawnSync(process.execPath, [arq], { cwd: __dirname, encoding: 'utf8', timeout: 240000, maxBuffer: 64 * 1024 * 1024 })
  const linhas = ((r.stdout || '') + (r.stderr || '')).split(/\r?\n/).filter(x => x.trim() && !/GL Driver|ERR_TUNNEL|DevTools/.test(x))
  console.log(linhas.slice(-4).join('\n'))
  const erro = r.status !== 0 || r.error || linhas.some(x => /^(errors|erros:?)\s/.test(x) && !/^(errors none|erros:? nenhum|erros \[\])/.test(x))
  if (erro) ruins.push(t)
}
const seg = Math.round((Date.now() - t0) / 1000)
console.log('')
console.log(ruins.length ? ruins.length + ' teste(s) com problema: ' + ruins.join(', ') : 'Tudo certo: ' + lista.length + ' teste(s) em ' + seg + ' s.')
process.exit(ruins.length ? 1 : 0)

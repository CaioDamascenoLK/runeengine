const SHADER_PRESETS = {
  folhas: ['Folhagem com vento', '0.55 + 0.45 * sin(posicao.x * 3.0 + tempo * 2.0 + uv.y)', 'vec3(0.30, 0.68, 0.25) * (0.65 + onda * 0.55) * imagem.rgb * luz', 'vec3(0.04, 0.08, 0.02) * onda', 0.28],
  agua: ['Água estilizada', 'smoothstep(0.3, 0.94, sin(posicao.x * 5.0 + tempo * 1.4) * 0.5 + sin(posicao.z * 4.0 - tempo * 1.6) * 0.5)', 'mix(vec3(0.02, 0.29, 0.46), vec3(0.32, 0.86, 0.92), onda)', 'vec3(0.10, 0.34, 0.43) * onda'],
  holograma: ['Holograma', 'smoothstep(0.25, 0.72, fract(posicao.y * 22.0 - tempo * 1.9))', 'vec3(0.025, 0.24, 0.29) * (0.5 + onda)', 'vec3(0.07, 0.75, 0.98) * onda'],
  nuvens: ['Céu com nuvens em movimento', 'smoothstep(0.02, 0.42, sin(uv.x * 22.0 + tempo * 0.16) * 0.26 + sin(uv.y * 14.0 + uv.x * 13.0) * 0.24 + sin(uv.x * 51.0 - tempo * 0.12 + uv.y * 20.0) * 0.13)', 'mix(vec3(0.12, 0.32, 0.67), vec3(0.76, 0.85, 0.98), onda)', 'vec3(0.0)'],
  molhado: ['Chão molhado', 'pow(max(0.0, dot(normal, normalize(vec3(0.2, 1.0, 0.3)))), 6.0) * smoothstep(0.13, 0.55, abs(sin(posicao.x * 2.8 + posicao.z * 4.7)))', 'vec3(0.12, 0.17, 0.24) * imagem.rgb * luz', 'vec3(0.29, 0.38, 0.62) * onda']
}

function shaderFonte (c, linguagem) {
  if (!c || c.on === false) return ''
  const codigo = String(c[linguagem] || '').trim()
  if (codigo) return codigo
  const p = SHADER_PRESETS[c.preset]
  if (!p) return ''
  const s = 'float onda = ' + p[1] + ';\nsaida.cor = ' + p[2] + ';\nsaida.emissao = ' + p[3] + ';'
  return linguagem === 'wgsl' ? s.replace('float onda', 'let onda').replace(/\bvec3\(/g, 'vec3f(') : s
}

function shaderLista (o, linguagem) {
  const lista = new Map()
  for (const e of o.ents.concat(o.extra || [])) {
    const fonte = e.c.mesh && e.active !== false && !e.hide ? shaderFonte(e.c.shader, linguagem) : ''
    if (fonte && fonte.length <= 8192 && !lista.has(fonte) && lista.size < 8) lista.set(fonte, lista.size + 1)
  }
  return lista
}

function shaderGLSL (fonte, lista) {
  const defs = ['struct RuneMaterial { vec3 cor; vec3 emissao; };', 'uniform int uShaderMaterial;', 'uniform float uShaderTempo;']
  const chama = []
  for (const [snippet, n] of lista) {
    defs.push(`RuneMaterial runeMaterial${n}(float tempo, vec3 posicao, vec3 normal, vec2 uv, vec3 luz, vec4 imagem, vec3 corBase, vec3 corFinal) {
  RuneMaterial saida = RuneMaterial(corFinal, vec3(0.0));
  ${snippet}
  return saida;
}`)
    chama.push(`if (uShaderMaterial == ${n}) {
      RuneMaterial r = runeMaterial${n}(uShaderTempo, vW, N, tuv, light, uUseTex > 0.5 ? texture2D(uTex, tuv) : vec4(1.0), base, c);
      c = max(r.cor + r.emissao, vec3(0.0));
    }`)
  }
  const pos = fonte.lastIndexOf('void main()')
  return (fonte.slice(0, pos) + defs.join('\n') + '\n' + fonte.slice(pos))
    .replace('  if (uHDR < 0.5) {', '  ' + chama.join(' else ') + '\n  if (uHDR < 0.5) {')
    .replace('if (uSemLuz > 0.5) c = base + glowC;', 'if (uSemLuz > 0.5 && uShaderMaterial == 0) c = base + glowC;')
}

function shaderWGSL (fonte, lista) {
  const defs = ['struct RuneMaterial { cor: vec3f, emissao: vec3f, }']
  const chama = []
  for (const [snippet, n] of lista) {
    defs.push(`fn runeMaterial${n}(tempo: f32, posicao: vec3f, normal: vec3f, uv: vec2f, luz: vec3f, imagem: vec4f, corBase: vec3f, corFinal: vec3f) -> RuneMaterial {
  var saida = RuneMaterial(corFinal, vec3f(0.0));
  ${snippet}
  return saida;
}`)
    chama.push(`if (u32(v.cor.w + 0.5) == ${n}u) {
    let r = runeMaterial${n}(cena.sol.w, v.mundo, n, v.uv, corLuz, imagem, base, c);
    c = max(r.cor + r.emissao, vec3f(0));
  }`)
  }
  return fonte.replace('@fragment fn corFinal', defs.join('\n') + '\n@fragment fn corFinal')
    .replace('  let hi = max(c - 0.75', '  ' + chama.join(' else ') + '\n  let hi = max(c - 0.75')
    .replace('base + glow, v.material.z > 0.5);', 'base + glow, v.material.z > 0.5 && v.cor.w < 0.5);')
}

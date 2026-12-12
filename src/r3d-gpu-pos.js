const RUNE_WGSL_POS = `
struct Ajustes {
  tom: vec4f,
  cor: vec4f,
  efeitos: vec4f,
  pixel: vec4f,
  sombras: vec4f,
  luzes: vec4f,
  quadro: vec4f,
}
struct TelaPos {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
}
@group(0) @binding(0) var fonte: texture_2d<f32>;
@group(0) @binding(1) var filtrar: sampler;
@group(0) @binding(2) var<uniform> cfg: Ajustes;
@group(0) @binding(3) var bloomPerto: texture_2d<f32>;
@group(0) @binding(4) var bloomLonge: texture_2d<f32>;
override ETAPA: u32 = 0;
@vertex fn tela(@builtin(vertex_index) i: u32) -> TelaPos {
  let p = array(vec2f(-1, -1), vec2f(3, -1), vec2f(-1, 3))[i];
  return TelaPos(vec4f(p, 0, 1), p * vec2f(0.5, -0.5) + 0.5);
}
fn brilho(c: vec3f) -> vec3f {
  let l = max(c.x, max(c.y, c.z));
  let s = clamp(l - cfg.quadro.z + 0.3, 0, 0.6);
  return c * max(s * s / 1.2, l - cfg.quadro.z) / max(l, 0.0001);
}
@fragment fn espalhar(v: TelaPos) -> @location(0) vec4f {
  let t = 1.0 / vec2f(textureDimensions(fonte));
  let uv = v.uv;
  var cor = vec3f(0);
  if (ETAPA == 0u || ETAPA == 3u) {
    let offsets = array(vec2f(-1, -1), vec2f(1, -1), vec2f(-1, 1), vec2f(1, 1));
    for (var i = 0u; i < 4u; i++) {
      let c = textureSample(fonte, filtrar, uv + offsets[i] * t).rgb;
      cor += select(c, brilho(c), ETAPA == 0u);
    }
    cor *= 0.25;
  } else {
    let horizontal = ETAPA == 1u || ETAPA == 4u;
    let d = select(vec2f(0, t.y), vec2f(t.x, 0), horizontal) * select(1.0, 2.0, ETAPA >= 4u);
    cor = textureSample(fonte, filtrar, uv).rgb * 0.227027;
    cor += (textureSample(fonte, filtrar, uv + d * 1.384615).rgb + textureSample(fonte, filtrar, uv - d * 1.384615).rgb) * 0.316216;
    cor += (textureSample(fonte, filtrar, uv + d * 3.230769).rgb + textureSample(fonte, filtrar, uv - d * 3.230769).rgb) * 0.070270;
  }
  return vec4f(cor, 1);
}
fn aces(x: vec3f) -> vec3f {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), vec3f(0), vec3f(1));
}
fn hable(x: vec3f) -> vec3f {
  return ((x * (0.15 * x + 0.05) + 0.004) / (x * (0.15 * x + 0.5) + 0.06)) - 0.0667;
}
fn agx(c: vec3f) -> vec3f {
  let m = mat3x3f(vec3f(0.84247906, 0.04232824, 0.04237565), vec3f(0.0784336, 0.87846864, 0.0784336), vec3f(0.07922375, 0.07916613, 0.87914297));
  let x = (clamp(log2(m * max(c, vec3f(0.00001))), vec3f(-12.47393), vec3f(4.026069)) + 12.47393) / 16.49999;
  let x2 = x * x;
  let x4 = x2 * x2;
  return clamp(15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232, vec3f(0), vec3f(1));
}
fn mapearTom(c: vec3f) -> vec3f {
  let t = cfg.tom.y;
  if (t < 0.5) {
    let hi = max(c - 0.75, vec3f(0));
    return min(c, vec3f(0.75)) + 0.25 * (1.0 - exp(-hi * 4.0));
  }
  let lin = pow(max(c, vec3f(0)), vec3f(2.2));
  if (t < 1.5) { return pow(aces(lin * 1.25), vec3f(1.0 / 2.2)); }
  if (t < 2.5) { return agx(lin * 1.6); }
  if (t < 3.5) { return pow(max(hable(lin * 3.2) / hable(vec3f(11.2)), vec3f(0)), vec3f(1.0 / 2.2)); }
  return clamp(c, vec3f(0), vec3f(1));
}
fn ruido(p: vec2f) -> f32 {
  var q = fract(p.xyx * 0.1031);
  q += vec3f(dot(q, q.yzx + 33.33));
  return fract((q.x + q.y) * q.z);
}
fn bayer(p: vec2f) -> f32 {
  let q = vec2u(floor(p)) % vec2u(4);
  let valores = array(0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  return valores[q.y * 4u + q.x] / 16;
}
@fragment fn compor(v: TelaPos) -> @location(0) vec4f {
  if (cfg.quadro.w < 0.5) { return textureLoad(fonte, vec2i(v.pos.xy), 0); }
  let tamanho = cfg.quadro.xy;
  let pixel = cfg.pixel.x;
  let uv = select(v.uv, (floor(v.uv * tamanho / pixel) + 0.5) * pixel / tamanho, pixel > 1);
  var c = textureSample(fonte, filtrar, uv).rgb;
  if (cfg.efeitos.y > 0) {
    let d = (uv - 0.5) * cfg.efeitos.y * 0.014;
    c = vec3f(textureSample(fonte, filtrar, uv + d).r, c.g, textureSample(fonte, filtrar, uv - d).b);
  }
  if (cfg.efeitos.w > 0) {
    let dx = vec2f(pixel / tamanho.x, 0);
    let dy = vec2f(0, pixel / tamanho.y);
    let m = textureSample(fonte, filtrar, uv + dx).rgb + textureSample(fonte, filtrar, uv - dx).rgb + textureSample(fonte, filtrar, uv + dy).rgb + textureSample(fonte, filtrar, uv - dy).rgb;
    c = max(c + (c - m * 0.25) * cfg.efeitos.w * 1.6, vec3f(0));
  }
  c *= cfg.tom.x;
  if (cfg.tom.z > 0) {
    c += (textureSample(bloomPerto, filtrar, uv).rgb + textureSample(bloomLonge, filtrar, uv).rgb * cfg.tom.w) * cfg.tom.z;
  }
  c = mapearTom(c);
  let temp = cfg.cor.z;
  let tinta = cfg.cor.w;
  c *= vec3f(1 + temp * 0.12 + tinta * 0.04, 1 + temp * 0.02 - tinta * 0.08, 1 - temp * 0.12 + tinta * 0.04);
  let luma = vec3f(0.2126, 0.7152, 0.0722);
  c = mix(vec3f(dot(c, luma)), c, 1 + cfg.cor.y);
  c = clamp((c - 0.5) * (1 + cfg.cor.x * 0.6) + 0.5, vec3f(0), vec3f(1));
  let l = dot(c, luma);
  c = mix(c, c * cfg.sombras.rgb * 2, (1 - smoothstep(0.0, 0.55, l)) * cfg.pixel.z * 0.5);
  c = mix(c, c * cfg.luzes.rgb * 2, smoothstep(0.45, 1.0, l) * cfg.pixel.z * 0.35);
  let q = (v.uv - 0.5) * vec2f(tamanho.x / tamanho.y, 1);
  c *= 1 - cfg.efeitos.x * smoothstep(0.35, 1.05, length(q) * 1.25);
  if (cfg.efeitos.z > 0) {
    let n = ruido(v.uv * tamanho + fract(cfg.pixel.w * 7.13) * 917) - 0.5;
    c += vec3f(n * cfg.efeitos.z * 0.16 * (1 - l * 0.6));
  }
  if (cfg.pixel.y > 1) {
    let niveis = cfg.pixel.y - 1;
    let p = vec2f(v.pos.x, tamanho.y - v.pos.y) / pixel;
    c = floor(c * niveis + bayer(p) * 0.999) / niveis;
  }
  return vec4f(clamp(c, vec3f(0), vec3f(1)), 1);
}
`

class RunePostGPU {
  constructor (estado, branco) {
    this.d = estado.device
    this.formato = estado.formato
    this.saida = estado.formatoSaida
    this.branco = branco
    this.uniforme = this.d.createBuffer({ size: 112, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    this.filtro = this.d.createSampler({ minFilter: 'linear', magFilter: 'linear' })
    this.shader = this.d.createShaderModule({ code: RUNE_WGSL_POS })
    this.composicao = this.pipeline('compor', this.saida)
    this.vistas = new WeakMap()
    this.binds = new WeakMap()
    this.buffers = null
  }

  pipeline (entryPoint, format, constants) {
    return this.d.createRenderPipeline({
      layout: 'auto', vertex: { module: this.shader, entryPoint: 'tela' },
      fragment: { module: this.shader, entryPoint, constants, targets: [{ format }] }
    })
  }

  configuracao (perfil, w, h, t) {
    const p = perfil || R3D.PERFIS.nenhum
    const cl = (n, a, b) => Math.max(a, Math.min(b, Number(n) || 0))
    const tons = ['rune', 'aces', 'agx', 'filmico', 'nenhum']
    const dados = new Float32Array(28)
    dados.set([2 ** cl(p.exposicao, -4, 4), Math.max(0, tons.indexOf(p.tonemap)), cl(p.bloom, 0, 4), cl(p.largo, 0, 2)])
    dados.set([p.contraste, p.saturacao, p.temperatura, p.tinta].map(x => cl(x, -1, 1)), 4)
    dados.set([p.vinheta, p.aberracao, p.grao, p.nitidez].map(x => cl(x, 0, 1)), 8)
    dados.set([Math.round(cl(p.pixel, 1, 16)), Math.round(cl(p.posterizar, 0, 64)), cl(p.divisao, 0, 1), t % 100], 12)
    dados.set(R3D.hex(p.corSombras), 16)
    dados.set(R3D.hex(p.corLuzes), 20)
    dados.set([w, h, cl(p.limite, 0, 8), perfil ? 1 : 0], 24)
    return dados
  }

  alvo (w, h, escala) {
    return this.d.createTexture({
      size: [Math.max(2, Math.ceil(w / escala)), Math.max(2, Math.ceil(h / escala))], format: this.formato,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
    })
  }

  tamanho (w, h) {
    if (this.buffers?.w === w && this.buffers.h === h) return
    this.soltarAlvos()
    const perto = [this.alvo(w, h, 4), this.alvo(w, h, 4)]
    const longe = [this.alvo(w, h, 16), this.alvo(w, h, 16)]
    this.buffers = { w, h, perto, longe }
  }

  soltarAlvos () {
    if (!this.buffers) return
    for (const t of this.buffers.perto.concat(this.buffers.longe)) t.destroy()
    this.buffers = null
  }

  vista (texture) {
    if (!this.vistas.has(texture)) this.vistas.set(texture, texture.createView())
    return this.vistas.get(texture)
  }

  passe (cmd, pipeline, fonte, destino, bloom) {
    if (!this.binds.has(fonte)) this.binds.set(fonte, new Map())
    const binds = this.binds.get(fonte)
    let atual = binds.get(pipeline)
    if (!atual || (bloom && (bloom[0] !== atual.bloom[0] || bloom[1] !== atual.bloom[1]))) {
      const entries = [{ binding: 0, resource: this.vista(fonte) }, { binding: 1, resource: this.filtro }, { binding: 2, resource: { buffer: this.uniforme } }]
      if (bloom) entries.push({ binding: 3, resource: bloom[0] }, { binding: 4, resource: bloom[1] })
      atual = { bind: this.d.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries }), bloom }
      binds.set(pipeline, atual)
    }
    const pass = cmd.beginRenderPass({ colorAttachments: [{ view: this.vista(destino), clearValue: [0, 0, 0, 1], loadOp: 'clear', storeOp: 'store' }] })
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, atual.bind)
    pass.draw(3)
    pass.end()
  }

  render (cmd, alvo, destino, perfil, tempo) {
    const dados = this.configuracao(perfil, alvo.w, alvo.h, tempo)
    this.d.queue.writeBuffer(this.uniforme, 0, dados)
    let bloom = [this.branco, this.branco]
    if (perfil && dados[2] > 0) {
      if (!this.blur) this.blur = Array.from({ length: 6 }, (_, ETAPA) => this.pipeline('espalhar', this.formato, { ETAPA }))
      this.tamanho(alvo.w, alvo.h)
      const { perto, longe } = this.buffers
      const aplicar = (indice, fonte, destino) => this.passe(cmd, this.blur[indice], fonte, destino)
      aplicar(0, alvo.cor, perto[0])
      aplicar(1, perto[0], perto[1])
      aplicar(2, perto[1], perto[0])
      aplicar(4, perto[0], perto[1])
      aplicar(5, perto[1], perto[0])
      aplicar(3, perto[0], longe[0])
      aplicar(1, longe[0], longe[1])
      aplicar(2, longe[1], longe[0])
      aplicar(4, longe[0], longe[1])
      aplicar(5, longe[1], longe[0])
      bloom = [this.vista(perto[0]), this.vista(longe[0])]
    }
    this.passe(cmd, this.composicao, alvo.cor, destino, bloom)
  }

  liberar () {
    this.soltarAlvos()
    this.uniforme.destroy()
  }
}

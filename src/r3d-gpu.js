const RUNE_WEBGPU = {
  pedido: null,
  estado: null,
  iniciar () {
    if (!this.pedido) {
      this.pedido = this.preparar().then(estado => {
        this.estado = estado
        if (estado) estado.device.lost.then(info => {
          this.estado = null
          console.warn('Rune WebGPU: ' + info.message)
        })
        return estado
      }).catch(err => {
        console.warn('Rune WebGPU:', err, err.stack)
        return null
      })
    }
    return this.pedido
  },
  material (estado, lista) {
    const chave = JSON.stringify(Array.from(lista.keys()))
    if (estado.materiais.has(chave)) return estado.materiais.get(chave)
    const mat = { lista, pipelines: null, erro: '' }
    const criar = async () => {
      const code = shaderWGSL(RUNE_WGSL_OPACO, lista)
      estado.device.pushErrorScope('validation')
      const shader = estado.device.createShaderModule({ code })
      const validacao = estado.device.popErrorScope()
      const info = await shader.getCompilationInfo()
      const erros = info.messages.filter(m => m.type === 'error')
      if (erros.length) throw new Error(erros.map(m => m.message).join('\n'))
      const erro = await validacao
      if (erro) throw new Error(erro.message)
      mat.pipelines = await estado.prepararMalhas(shader)
    }
    mat.pronto = criar().catch(err => { mat.erro = err.message || 'Erro WGSL' })
    estado.materiais.set(chave, mat)
    if (estado.materiais.size > 8) estado.materiais.delete(estado.materiais.keys().next().value)
    return mat
  },
  async validarMaterial (codigo) {
    if (!codigo) return ''
    if (codigo.length > 8192) return 'O trecho precisa ter até 8192 caracteres.'
    const estado = this.estado || await this.iniciar()
    if (!estado) return null
    const mat = this.material(estado, new Map([[codigo, 1]]))
    await mat.pronto
    return mat.erro
  },
  async preparar () {
    if (typeof navigator === 'undefined' || !navigator.gpu) return null
    const adapter = await navigator.gpu.requestAdapter()
    if (!adapter) return null
    const podeRecortar = adapter.features.has('indirect-first-instance')
    const device = await adapter.requestDevice({ requiredFeatures: podeRecortar ? ['indirect-first-instance'] : [] })
    try {
      const formato = 'rgba16float'
      const formatoSaida = navigator.gpu.getPreferredCanvasFormat()
      const shader = device.createShaderModule({ code: RUNE_WGSL_OPACO })
      const info = await shader.getCompilationInfo()
      const erros = info.messages.filter(m => m.type === 'error')
      if (erros.length) throw new Error(erros.map(m => m.message).join('\n'))
      const cena = device.createBindGroupLayout({ entries: [
        { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
        { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
        { binding: 2, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }
      ] })
      const sombras = device.createBindGroupLayout({ entries: [
        { binding: 0, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'depth' } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'comparison' } }
      ] })
      const textura = device.createBindGroupLayout({ entries: [
        { binding: 0, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'filtering' } }
      ] })
      const terreno = device.createBindGroupLayout({ entries: [
        ...Array.from({ length: 5 }, (_, binding) => ({ binding, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } })),
        { binding: 5, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'filtering' } },
        { binding: 6, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'filtering' } },
        { binding: 7, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } }
      ] })
      const vertex = { module: shader, entryPoint: 'malha', buffers: [
        { arrayStride: 12, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }] },
        { arrayStride: 12, attributes: [{ shaderLocation: 1, offset: 0, format: 'float32x3' }] },
        { arrayStride: 8, attributes: [{ shaderLocation: 2, offset: 0, format: 'float32x2' }] },
        { arrayStride: 12, attributes: [{ shaderLocation: 3, offset: 0, format: 'float32x3' }] }
      ] }
      const layout = device.createPipelineLayout({ bindGroupLayouts: [cena, sombras, textura, terreno] })
      const misturas = [null, 'one-minus-src-alpha', 'one']
      const prepararMalhas = module => Promise.all(misturas.concat(misturas, [null]).map((dest, i) => {
        const alvo = { format: formato }
        if (dest) alvo.blend = {
          color: { srcFactor: 'src-alpha', dstFactor: dest },
          alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }
        }
        return device.createRenderPipelineAsync({
          layout, vertex: { ...vertex, module },
          fragment: { module, entryPoint: 'corFinal', targets: [alvo] },
          primitive: { topology: 'triangle-list', cullMode: i < 3 ? 'back' : i === 6 ? 'front' : 'none' },
          depthStencil: { format: 'depth24plus', depthWriteEnabled: !dest, depthCompare: 'less' }
        })
      }))
      const pipelines = await prepararMalhas(shader)
      const contorno = await device.createRenderPipelineAsync({
        layout,
        vertex: { ...vertex, entryPoint: 'expandirContorno' },
        fragment: { module: shader, entryPoint: 'pintarContorno', targets: [{ format: formato }] },
        primitive: { topology: 'triangle-list', cullMode: 'front' },
        depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'less' }
      })
      const vazio = device.createBindGroupLayout({ entries: [] })
      const vazioBind = device.createBindGroup({ layout: vazio, entries: [] })
      const profundidade = await device.createRenderPipelineAsync({
        layout: device.createPipelineLayout({ bindGroupLayouts: [cena, vazio, textura] }),
        vertex: { module: shader, entryPoint: 'sombra', buffers: [vertex.buffers[0], vertex.buffers[2], vertex.buffers[3]] },
        fragment: { module: shader, entryPoint: 'sombraCorte', targets: [] },
        primitive: { topology: 'triangle-list' },
        depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less', depthBias: 2, depthBiasSlopeScale: 2 }
      })
      const recorte = podeRecortar ? await device.createComputePipelineAsync({
        layout: 'auto', compute: { module: device.createShaderModule({ code: RUNE_WGSL_RECORTE }), entryPoint: 'escolher' }
      }) : null
      return { adapter, device, formato, formatoSaida, cena, sombras, textura, terreno, vazioBind, pipelines, contorno, profundidade, recorte, prepararMalhas, materiais: new Map() }
    } catch (err) {
      device.destroy()
      throw err
    }
  }
}

const RUNE_WGSL_INSTANCIA = `
struct Instancia {
  modelo: mat4x4f,
  normal: mat3x3f,
  cor: vec4f,
  material: vec4f,
  esfera: vec4f,
  mapeamento: vec4f,
  escalaModo: vec4f,
  superficie: vec4f,
  contorno: vec4f,
}
`
const RUNE_GPU_INST_FLOATS = 56
const RUNE_GPU_CENA_FLOATS = 188
const peixePadraoGPU = m => m?.shape === 'editavel' && m.geo === Rune.PEIXE_GEO

const RUNE_WGSL_RECORTE = `
${RUNE_WGSL_INSTANCIA}
struct Desenho {
  vertices: u32,
  visiveis: atomic<u32>,
  verticeInicial: u32,
  instanciaInicial: u32,
}
struct Volume {
  planos: array<vec4f, 6>,
  olhoEscala: vec4f,
  frente: vec4f,
}
@group(0) @binding(0) var<storage, read> objetos: array<Instancia>;
@group(0) @binding(1) var<storage, read_write> indices: array<u32>;
@group(0) @binding(2) var<storage, read_write> comandos: array<Desenho>;
@group(0) @binding(3) var<storage, read> faixas: array<vec4u>;
@group(0) @binding(4) var<uniform> volume: Volume;
@compute @workgroup_size(64)
fn escolher(@builtin(global_invocation_id) id: vec3u) {
  let faixa = faixas[id.y];
  if (id.x >= faixa.y) { return; }
  let origem = faixa.x + id.x;
  let obj = objetos[origem];
  let esfera = obj.esfera;
  for (var p = 0u; p < 6u; p++) {
    let plano = volume.planos[p];
    if (dot(plano.xyz, esfera.xyz) + plano.w < -esfera.w) { return; }
  }
  var nivel = 0u;
  if (faixa.w > 1u) {
    let m = obj.modelo;
    let raio = max(max(length(m[0].xyz), length(m[1].xyz)), length(m[2].xyz)) * 0.5;
    let z = dot(esfera.xyz - volume.olhoEscala.xyz, volume.frente.xyz);
    let px = volume.olhoEscala.w * raio / max(0.01, z - raio);
    nivel = select(select(0u, 1u, px < 24.0), 2u, px < 9.0);
  }
  let comando = faixa.z + nivel;
  let destino = atomicAdd(&comandos[comando].visiveis, 1u);
  indices[comandos[comando].instanciaInicial + destino] = origem;
}
`

const RUNE_WGSL_CENA = `
struct Luz {
  posAlcance: vec4f,
  cor: vec4f,
  direcaoTipo: vec4f,
  cone: vec4f,
}
struct Cena {
  vp: mat4x4f,
  solVp: mat4x4f,
  ambiente: vec4f,
  sol: vec4f,
  solDir: vec4f,
  luzes: array<Luz, 8>,
  olhoNeblina: vec4f,
  corNeblina: vec4f,
  vento: vec4f,
  reflexo: vec4f,
}
`

const RUNE_WGSL_OPACO = `
${RUNE_WGSL_CENA}
${RUNE_WGSL_INSTANCIA}
struct Fragmento {
  @builtin(position) pos: vec4f,
  @location(0) mundo: vec3f,
  @location(1) normal: vec3f,
  @location(2) cor: vec4f,
  @location(3) material: vec4f,
  @location(4) uv: vec2f,
  @location(5) @interpolate(flat) opacidade: vec2f,
}
@group(0) @binding(0) var<uniform> cena: Cena;
@group(0) @binding(1) var<storage, read> objetos: array<Instancia>;
@group(0) @binding(2) var<storage, read> indices: array<u32>;
@group(1) @binding(0) var mapaSombra: texture_depth_2d;
@group(1) @binding(1) var compararSombra: sampler_comparison;
@group(2) @binding(0) var mapaCor: texture_2d<f32>;
@group(2) @binding(1) var filtrarCor: sampler;
struct Camadas {
  cores: array<vec4f, 4>,
  dimensoes: vec4f,
}
@group(3) @binding(0) var mapaPesos: texture_2d<f32>;
@group(3) @binding(1) var camada0: texture_2d<f32>;
@group(3) @binding(2) var camada1: texture_2d<f32>;
@group(3) @binding(3) var camada2: texture_2d<f32>;
@group(3) @binding(4) var camada3: texture_2d<f32>;
@group(3) @binding(5) var filtrarPesos: sampler;
@group(3) @binding(6) var filtrarCamadas: sampler;
@group(3) @binding(7) var<uniform> terreno: Camadas;

fn recorte(p: vec4f) -> vec4f {
  return vec4f(p.xy, 0.5 * (p.z + p.w), p.w);
}
fn caixaUV(p: vec3f, n: vec3f, s: vec3f, off: f32) -> vec2f {
  let a = abs(n);
  if (a.x >= a.y && a.x >= a.z) { return vec2f((off - p.z * sign(n.x)) * s.z, (p.y + off) * s.y); }
  if (a.y >= a.z) { return vec2f((p.x + off) * s.x, (off - p.z * sign(n.y)) * s.z); }
  return vec2f((off + p.x * sign(n.z)) * s.x, (p.y + off) * s.y);
}
fn mapear(e: Instancia, p: vec3f, mundo: vec3f, face: vec3f, uv: vec2f) -> vec2f {
  let m = e.escalaModo.w;
  var u = uv;
  if (m > 2.5) { u = uv * e.mapeamento.xy; }
  else if (m > 1.5) { u = caixaUV(mundo, (e.modelo * vec4f(face, 0)).xyz, e.escalaModo.xyz, 0); }
  else if (m > 0.5) { u = caixaUV(p, face, e.escalaModo.xyz, 0.5); }
  if (e.mapeamento.z > 0.5) { u = vec2f(u.y, -u.x); }
  return u * e.mapeamento.w;
}
fn mover(e: Instancia, p: vec3f, uv: vec2f) -> vec4f {
  let cauda = clamp(p.z + 0.08, 0, 0.6);
  let tempo = cena.sol.w;
  let peixe = sin(tempo * 11.0 + dot(e.modelo[3].xz, vec2f(1.7, 2.1)) - p.z * 8.0) * cauda * cauda * e.superficie.z;
  let mundo = e.modelo * vec4f(p + vec3f(peixe, 0, 0), 1);
  let forca = e.material.w;
  if (forca <= 0.0) { return mundo; }
  let noTerreno = e.superficie.w > 0.5;
  let h = select(clamp(p.y + 0.5, 0, 1), uv.x, noTerreno);
  let o = select(e.modelo[3].xyz, mundo.xyz, noTerreno);
  let rajada = cena.vento.z;
  let k = h * h * forca * (1.0 + rajada * 1.4) * select(1.0, min(rajada * 2.0, 1.0), noTerreno);
  let t = tempo * (1.0 + rajada * 0.8);
  var x = (sin(t * 1.5 + o.x * 0.9 + o.z * 0.6 + h * 1.7) * 0.8 + sin(t * 2.7 + o.z * 1.3) * 0.2) * k;
  var z = (cos(t * 1.2 + o.z * 0.8 + o.x * 0.5 + h * 1.3) * 0.6 + cos(t * 2.3 + o.x * 1.1) * 0.15) * k;
  if (rajada > 0.001) {
    let gv = 0.6 + 0.3 * sin(cena.vento.w * 1.3 + o.x * 0.11 + o.z * 0.07) + 0.2 * sin(cena.vento.w * 3.1 + o.x * 0.5 + o.z * 0.3);
    let dir = cena.vento.xy * rajada * gv * h * h * forca * 2.2 * max(length(e.modelo[1].xyz), 0.5);
    x += dir.x;
    z += dir.y;
  }
  return mundo + vec4f(x, 0, z, 0);
}
@vertex fn malha(@location(0) p: vec3f, @location(1) n: vec3f, @location(2) uv: vec2f, @location(3) face: vec3f, @builtin(instance_index) i: u32) -> Fragmento {
  let e = objetos[select(indices[i], i, cena.reflexo.x < 1e19)];
  let w = mover(e, p, uv);
  return Fragmento(recorte(cena.vp * w), w.xyz, e.normal * n, e.cor, e.material, mapear(e, p, w.xyz, face, uv), e.superficie.xy);
}
struct FragmentoSombra {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
}
@vertex fn sombra(@location(0) p: vec3f, @location(2) uv: vec2f, @location(3) face: vec3f, @builtin(instance_index) i: u32) -> FragmentoSombra {
  let e = objetos[i];
  let w = mover(e, p, uv);
  return FragmentoSombra(recorte(cena.solVp * w), mapear(e, p, w.xyz, face, uv));
}
@fragment fn sombraCorte(v: FragmentoSombra) {
  if (textureSample(mapaCor, filtrarCor, vec2f(v.uv.x, 1 - v.uv.y)).a < 0.4) { discard; }
}
@vertex fn expandirContorno(@location(0) p: vec3f, @location(1) n: vec3f, @location(2) uv: vec2f, @builtin(instance_index) i: u32) -> @builtin(position) vec4f {
  let e = objetos[indices[i]];
  if (e.contorno.x <= 0.0) { return vec4f(2, 2, 2, 1); }
  let w = mover(e, p, uv);
  let normal = normalize((e.modelo * vec4f(n, 0)).xyz);
  return recorte(cena.vp * (w + vec4f(normal * e.contorno.x, 0)));
}
@fragment fn pintarContorno() -> @location(0) vec4f {
  return vec4f(cena.reflexo.yzw, 1);
}
fn faixa(d: f32) -> f32 {
  return 0.12 + 0.43 * smoothstep(0.03, 0.12, d) + 0.45 * smoothstep(0.28, 0.42, d);
}
fn sombraSol(w: vec3f, n: vec3f) -> f32 {
  let p = recorte(cena.solVp * vec4f(w + n * 0.008, 1));
  let uv = vec2f(p.x, -p.y) * 0.5 + 0.5;
  let dentro = all(uv >= vec2f(0)) && all(uv <= vec2f(1)) && p.z >= 0 && p.z <= 1;
  let s = textureSampleCompareLevel(mapaSombra, compararSombra, uv, p.z - 0.0004);
  return select(1, s, dentro);
}
fn misturarCamadas(uv: vec2f) -> vec3f {
  let n = terreno.dimensoes.x;
  let pesos = textureSample(mapaPesos, filtrarPesos, (uv * (n - 1) + 0.5) / n).rgb;
  let soma = pesos.x + pesos.y + pesos.z;
  let w = pesos / max(1.0, soma);
  let cores = terreno.cores;
  let u0 = uv * cores[0].w;
  let u1 = uv * cores[1].w;
  let u2 = uv * cores[2].w;
  let u3 = uv * cores[3].w;
  let c0 = textureSample(camada0, filtrarCamadas, vec2f(u0.x, 1 - u0.y)).rgb * cores[0].rgb;
  let c1 = textureSample(camada1, filtrarCamadas, vec2f(u1.x, 1 - u1.y)).rgb * cores[1].rgb;
  let c2 = textureSample(camada2, filtrarCamadas, vec2f(u2.x, 1 - u2.y)).rgb * cores[2].rgb;
  let c3 = textureSample(camada3, filtrarCamadas, vec2f(u3.x, 1 - u3.y)).rgb * cores[3].rgb;
  return c0 * max(0.0, 1.0 - soma) + c1 * w.r + c2 * w.g + c3 * w.b;
}
@fragment fn corFinal(v: Fragmento, @builtin(front_facing) frente: bool) -> @location(0) vec4f {
  let espelho = cena.reflexo.x < 1e19;
  if (espelho && v.mundo.y < cena.reflexo.x) { discard; }
  let imagem = textureSample(mapaCor, filtrarCor, vec2f(v.uv.x, 1 - v.uv.y));
  let suave = v.opacidade.y > 0.5;
  let alfa = v.opacidade.x * select(1.0, imagem.a, suave);
  if ((!suave && imagem.a < 0.4) || (suave && alfa < 0.004)) { discard; }
  var base = v.cor.xyz * imagem.rgb;
  if (terreno.dimensoes.x > 1) { base = v.cor.xyz * misturarCamadas(v.uv); }
  let n = normalize(v.normal) * select(-1.0, 1.0, frente != espelho);
  let cartoon = fract(v.material.y * 0.5) > 0.25;
  let plana = v.material.y > 1.5;
  let d = select(max(dot(n, -cena.solDir.xyz), 0), 0.85, plana);
  let faixaSol = select(select(0.3, 0.62, d > 0.25), 1, d > 0.62);
  var corLuz = cena.ambiente.xyz + cena.sol.xyz * select(d, faixaSol, cartoon);
  let quantidade = u32(cena.ambiente.w);
  var sombra = 1.0;
  if (cena.solDir.w > 0.5) { sombra = sombraSol(v.mundo, n); }
  for (var i = 0u; i < quantidade; i++) {
    let luz = cena.luzes[i];
    let direcional = luz.direcaoTipo.w > 1.5;
    let p = luz.posAlcance.xyz - v.mundo;
    let d2 = dot(p, p);
    if (!direcional && d2 >= luz.posAlcance.w * luz.posAlcance.w) { continue; }
    var dir = -luz.direcaoTipo.xyz;
    var att = 1.0;
    if (!direcional) {
      let distancia = sqrt(d2);
      dir = p / max(distancia, 0.0001);
      let queda = clamp(1.0 - distancia / max(0.0001, luz.posAlcance.w), 0, 1);
      att = queda * queda;
      if (luz.direcaoTipo.w > 0.5) {
        att *= smoothstep(luz.cone.x, max(luz.cone.x + 0.0001, luz.cone.y), dot(-dir, luz.direcaoTipo.xyz));
      }
    }
    let nl = select(max(dot(n, dir), 0), 0.85, plana);
    let sh = mix(1, sombra, luz.cor.w);
    var ilum = nl * sh;
    if (cartoon) {
      let st = smoothstep(0.2, 0.8, sh);
      ilum = 0.12 * mix(0.3, 1, st) + st * (faixa(nl) - 0.12);
    }
    corLuz += luz.cor.xyz * ilum * att * 1.35;
  }
  let glow = base * v.material.x;
  var c = base * corLuz + glow;
  let hi = max(c - 0.75, vec3f(0));
  let cor = min(c, vec3f(0.75)) + 0.25 * (1 - exp(-hi * 4));
  let iluminada = select(select(cor, c, cena.corNeblina.w > 0.5), base + glow, v.material.z > 0.5);
  let neblina = 1.0 - exp(-cena.olhoNeblina.w * length(v.mundo - cena.olhoNeblina.xyz));
  return vec4f(mix(iluminada, cena.corNeblina.rgb, neblina), alfa);
}
`

const RUNE_WGSL_RAIOS = `
struct Luzes {
  fontes: array<vec4f, 8>,
}
@group(0) @binding(0) var profundidade: texture_depth_2d;
@group(0) @binding(1) var<uniform> dados: Luzes;
struct TelaRaio {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
}
@vertex fn tela(@builtin(vertex_index) i: u32) -> TelaRaio {
  let pontos = array(vec2f(-1, -1), vec2f(3, -1), vec2f(-1, 3));
  return TelaRaio(vec4f(pontos[i], 0, 1), pontos[i] * vec2f(0.5, -0.5) + 0.5);
}
@fragment fn raios(v: TelaRaio) -> @location(0) vec4f {
  let tam = vec2f(textureDimensions(profundidade));
  let uv = vec2f(v.uv.x, 1 - v.uv.y);
  var soma = vec3f(0);
  for (var i = 0u; i < 4u; i++) {
    let luz = dados.fontes[i * 2u];
    if (luz.w <= 0) { break; }
    let cfg = dados.fontes[i * 2u + 1u];
    let d = luz.xy - uv;
    let raio = length(d * vec2f(1.25, 1));
    let alcance = max(0.0, 1.0 - raio / max(0.12, cfg.a));
    if (alcance <= 0) { continue; }
    var acum = 0.0;
    for (var k = 0u; k < 24u; k++) {
      let t = (f32(k) + 0.5) / 24.0;
      let p = uv + d * t;
      let dentro = select(0.0, 1.0, all(p >= vec2f(0)) && all(p <= vec2f(1)));
      let pixel = vec2i(clamp(vec2f(p.x, 1 - p.y) * tam, vec2f(0), tam - 1));
      let z = textureLoad(profundidade, pixel, 0);
      acum += smoothstep(luz.z - 0.00025, luz.z + 0.00003, z) * dentro * mix(0.55, 1, t);
    }
    soma += cfg.rgb * acum * (1.0 / 24.0) * alcance * alcance * luz.w;
  }
  return vec4f(soma, 0);
}
`

const RUNE_WGSL_RAIOS_COMPOSICAO = RUNE_WGSL_RAIOS + `
@group(0) @binding(2) var reduzido: texture_2d<f32>;
@group(0) @binding(3) var filtrar: sampler;
@fragment fn comporRaios(v: TelaRaio) -> @location(0) vec4f {
  let perto = textureLoad(profundidade, vec2i(v.pos.xy), 0);
  let luz = textureSample(reduzido, filtrar, v.uv);
  let peso = 1 - smoothstep(0.0015, 0.025, abs(luz.a - perto));
  return vec4f(luz.rgb * peso, 0);
}
`

const RUNE_WGSL_VOLUME = RUNE_WGSL_RAIOS + `
struct Feixe {
  posAlcance: vec4f,
  direcaoTipo: vec4f,
  cor: vec4f,
  coneSombra: vec4f,
}
struct Volume {
  vpInversa: mat4x4f,
  solVp: mat4x4f,
  olhoNeblina: vec4f,
  feixes: array<Feixe, 4>,
}
@group(0) @binding(2) var<uniform> vol: Volume;
@group(0) @binding(3) var sombraVolume: texture_depth_2d;
@group(0) @binding(4) var amostraSombra: sampler_comparison;

fn visibilidade(mundo: vec3f) -> f32 {
  let p = vol.solVp * vec4f(mundo, 1);
  let uv = vec2f(p.x, -p.y) * 0.5 + 0.5;
  let z = p.z * 0.5 + 0.5;
  let dentro = all(uv >= vec2f(0)) && all(uv <= vec2f(1)) && z >= 0 && z <= 1;
  let s = textureSampleCompareLevel(sombraVolume, amostraSombra, uv, z - 0.0004);
  return select(1.0, s, dentro);
}
@fragment fn volumeRaios(v: TelaRaio) -> @location(0) vec4f {
  let tamanho = vec2f(textureDimensions(profundidade));
  let ndc = v.uv * vec2f(2, -2) + vec2f(-1, 1);
  let z = textureLoad(profundidade, vec2i(clamp(v.uv * tamanho, vec2f(0), tamanho - 1)), 0);
  let ponto = vol.vpInversa * vec4f(ndc, min(z, 0.99999) * 2 - 1, 1);
  let delta = ponto.xyz / ponto.w - vol.olhoNeblina.xyz;
  let distancia = length(delta);
  let raio = delta / max(0.0001, distancia);
  let passo = min(distancia, 45.0) / 20.0;
  let inicio = fract(dot(floor(v.pos.xy), vec2f(0.754878, 0.569840)));
  var soma = vec3f(0);
  for (var i = 0u; i < 20u; i++) {
    let t = (f32(i) + inicio) * passo;
    let amostra = vol.olhoNeblina.xyz + t * raio;
    let transmissao = exp(-vol.olhoNeblina.w * t);
    for (var j = 0u; j < 4u; j++) {
      let l = vol.feixes[j];
      if (l.cor.w <= 0) { break; }
      let d = amostra - l.posAlcance.xyz;
      let dist = length(d);
      let direcao = select(d / max(0.0001, dist), l.direcaoTipo.xyz, l.direcaoTipo.w > 1.5);
      let alcance = clamp(1 - dist / max(0.01, l.posAlcance.w), 0, 1);
      var f = alcance * alcance;
      if (l.direcaoTipo.w > 1.5) {
        f = 1.0;
        if (l.coneSombra.z > 0.0) { f = mix(1.0, visibilidade(amostra), l.coneSombra.z); }
      } else if (l.direcaoTipo.w > 0.5) {
        f *= smoothstep(l.coneSombra.x, l.coneSombra.y, dot(direcao, l.direcaoTipo.xyz));
      }
      let fase = 0.28 + 0.72 * pow(max(0.0, dot(-raio, direcao)), 4.0);
      soma += l.cor.rgb * (transmissao * f * fase * l.cor.w);
    }
  }
  return vec4f(soma * passo * min(0.55, vol.olhoNeblina.w * 2.0), z);
}
`

const RUNE_WGSL_CEU = `
struct Ceu {
  inversa: mat4x4f,
  topo: vec4f,
  horizonte: vec4f,
  base: vec4f,
  dir: vec4f,
  sol: vec4f,
  efeitos: vec4f,
  nuvens: vec4f,
  nuvensLuz: vec4f,
  nuvensSombra: vec4f,
}
struct TelaCeu {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
}
@group(0) @binding(0) var<uniform> ceu: Ceu;
@vertex fn fundo(@builtin(vertex_index) i: u32) -> TelaCeu {
  let pontos = array(vec2f(-1, -1), vec2f(3, -1), vec2f(-1, 3));
  return TelaCeu(vec4f(pontos[i], 1, 1), pontos[i]);
}
fn hash(p: vec3f) -> f32 {
  let q = fract(p * 0.3183099 + vec3f(0.71, 0.113, 0.419)) * 17.0;
  return fract(q.x * q.y * q.z * (q.x + q.y + q.z));
}
fn hashNuvem(p: vec2f) -> f32 {
  var q = fract(p.xyx * 0.1031);
  q += vec3f(dot(q, q.yzx + 33.33));
  return fract((q.x + q.y) * q.z);
}
fn ruido(p: vec2f) -> f32 {
  let i = floor(p);
  let fr = fract(p);
  let f = fr * fr * (3.0 - 2.0 * fr);
  return mix(mix(hashNuvem(i), hashNuvem(i + vec2f(1, 0)), f.x), mix(hashNuvem(i + vec2f(0, 1)), hashNuvem(i + vec2f(1)), f.x), f.y);
}
fn nuvem(p: vec2f) -> f32 {
  var q = p;
  var v = 0.0;
  var a = 0.5;
  for (var i = 0u; i < 5u; i++) {
    v += a * ruido(q);
    q = q * 2.03 + vec2f(1.7, 9.2);
    a *= 0.5;
  }
  return v * 0.78 + ruido(p * 0.23 + 3.7) * 0.22;
}
@fragment fn pintarCeu(v: TelaCeu) -> @location(0) vec4f {
  let ponto = ceu.inversa * vec4f(v.uv, -1, 1);
  let d = normalize(ponto.xyz / ponto.w);
  let y = d.y;
  var c = select(mix(ceu.horizonte.rgb, ceu.base.rgb, pow(clamp(-y * 1.6, 0, 1), 0.45)), mix(ceu.horizonte.rgb, ceu.topo.rgb, sqrt(max(y, 0.0))), y >= 0);
  let s = max(dot(d, ceu.dir.xyz), 0.0);
  c += ceu.sol.rgb * ((pow(s, 6.0) * 0.18 + pow(s, 48.0) * 0.35) * ceu.efeitos.x + smoothstep(0.99935, 0.99965, s) * ceu.efeitos.y * 2.0);
  if (ceu.efeitos.z > 0.01) {
    let q = d * 210.0;
    let h = hash(floor(q));
    let estrela = step(0.9965, h) * (1.0 - smoothstep(0.0, 0.32, length(fract(q) - 0.5))) * smoothstep(-0.02, 0.2, y);
    c += vec3f(estrela * (0.6 + 0.4 * fract(h * 91.7)) * min(ceu.efeitos.z, 1.0));
  }
  if (ceu.nuvens.x > 0.001 && y > -0.03) {
    let q = d.xz / (max(y, 0.0) + 0.12) * 1.6 + ceu.nuvens.zw * 40.0;
    let n = nuvem(q);
    let ns = nuvem(q + ceu.dir.xz * 0.35);
    let th = mix(0.7, 0.1, clamp(ceu.nuvens.x, 0, 1));
    let dens = smoothstep(th, th + 0.16, n) * smoothstep(-0.03, 0.16, y);
    var cor = mix(ceu.nuvensSombra.rgb, ceu.nuvensLuz.rgb, clamp(0.55 + (n - ns) * 4.0, 0, 1));
    cor *= mix(1.0, 0.6, ceu.nuvens.y * smoothstep(th, th + 0.5, n));
    cor += ceu.sol.rgb * (pow(s, 10.0) * (1.0 - dens) * 1.4 + pow(s, 3.0) * 0.12);
    c = mix(c, cor, dens * 0.97);
  }
  return vec4f(min(c, vec3f(1.0)), 1);
}
`

class RuneRendererGPU {
  static materialModelo (m, g, o) {
    const meta = o.assets?.meta?.[m.model]
    if (m.luzPronta !== false && g.uv2 && meta?.lm) return null
    if (m.tex || !meta?.mats || !g.groups) return m
    const grupo = g.groups[0]
    if (g.groups.length !== 1 || grupo.start !== 0 || grupo.count !== g.count) return null
    const mat = meta.mats[grupo.mat] || {}
    if (mat.oculto || mat.nrm) return null
    return { ...m, tex: mat.tex || '', quadro: 0, texModo: 'pintura', semLuz: mat.semLuz || m.semLuz, corModelo: mat.color, brilhoFator: 1 }
  }

  static compativel (r, o) {
    const ceu = o.clima?.cena.ceu || o.scene.ceu || 'cor'
    const altura = o.cam.eye?.[1] ?? (o.cam.y || 0)
    const chovendo = o.chuva && (o.chuva.linhas?.length || o.chuva.molhado > 0.001 || o.chuva.pingos > 0.001)
    if (!r.v2 || o.transparent || o.retro || o.filtroComposto || chovendo ||
      (o.agua && altura < (Number(o.agua.nivel) || 0)) ||
      (o.parts?.length && typeof o.look !== 'function') || o.liq?.length ||
      o.scene.oclusao || (ceu !== 'cor' && ceu !== 'clima' && !Object.hasOwn(R3D.SKY, ceu))) return false
    if (o.extra?.some(e => !e.c.mesh?.ventoTerreno && !e.c.mesh?.ondulaPeixe && !peixePadraoGPU(e.c.mesh))) return false
    let solares = 0
    let lagos = 0
    for (const e of o.ents.concat(o.extra || [])) {
      if (e.hide || e.active === false) continue
      const m = e.c.mesh
      const sk = o.skins?.get(e)
      if (m && sk?.mats?.length && (m.shape === 'terreno' || sk.ossos.length > 256)) return false
      if (m?.shape === 'model') {
        const g = o.assets?.model?.[m.model]
        if (!sk?.mats?.length || !g || !this.materialModelo(m, g, o)) return false
      }
      if (m && shaderFonte(e.c.shader, 'glsl') && !shaderFonte(e.c.shader, 'wgsl')) return false
      if (m?.aguaSuperficie && (!R3D.lagoMaterial(m) || e.rx || e.rz || shaderFonte(e.c.shader, 'wgsl') || ++lagos > 1 || altura < (e.y || 0))) return false
      if (m && (m.texViva || (m.reflexo && !m.aguaSuperficie) || (m.tex && (m.texAlfa === 'luz' || m.relevo > 0)) ||
        m.naCamera || m.arred || (m.shape === 'terreno' && m.tex) || m.estilo === 'realista' ||
        (m.outline && !m.ondulaPeixe && !peixePadraoGPU(m)))) return false
      const l = e.c.light
      if (!l) continue
      if (l.chama || l.acendeNoite || (l.tipo !== 'sol' && R3D.fazSombra(e))) return false
      if (l.tipo === 'sol' && R3D.fazSombra(e) && ++solares > 1) return false
    }
    return true
  }

  constructor (r, estado) {
    this.r = r
    this.estado = estado
    this.d = estado.device
    this.cenaBuffer = this.d.createBuffer({ size: RUNE_GPU_CENA_FLOATS * 4, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    this.ceuAlvos = []
    this.sombra = this.d.createTexture({ size: [1024, 1024], format: 'depth24plus', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING })
    this.sombraView = this.sombra.createView()
    this.filtroSombra = this.d.createSampler({ compare: 'less-equal', magFilter: 'linear', minFilter: 'linear' })
    this.sombraBind = this.d.createBindGroup({
      layout: estado.sombras,
      entries: [
        { binding: 0, resource: this.sombraView },
        { binding: 1, resource: this.filtroSombra }
      ]
    })
    this.geos = new Map()
    this.texturas = new Map()
    this.passesRaios = [null, null]
    this.filtros = [false, true].map(nitido => this.d.createSampler({
      addressModeU: 'repeat', addressModeV: 'repeat', magFilter: nitido ? 'nearest' : 'linear', minFilter: 'linear', mipmapFilter: 'linear'
    }))
    this.branco = this.d.createTexture({ size: [1, 1], format: 'rgba8unorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST })
    this.d.queue.writeTexture({ texture: this.branco }, new Uint8Array([255, 255, 255, 255]), { bytesPerRow: 4 }, [1, 1])
    const brancoView = this.branco.createView()
    this.brancoBind = this.ligarTextura(brancoView, false)
    this.texturaBranca = { view: brancoView, bind: this.brancoBind }
    this.pos = new RunePostGPU(estado, brancoView)
    this.terrenos = new Map()
    this.filtrarPesos = this.d.createSampler({ minFilter: 'linear', magFilter: 'linear' })
    this.semTerreno = this.d.createBuffer({ size: 80, usage: GPUBufferUsage.UNIFORM })
    this.semTerrenoBind = this.ligarTerreno(brancoView, Array(4).fill(brancoView), this.semTerreno, false)
    this.instancias = new Float32Array(0)
    this.alvo = null
    this.cv = document.createElement('canvas')
    this.contexto = this.cv.getContext('webgpu')
    if (!this.contexto) throw new Error('Canvas WebGPU indisponível')
    this.contexto.configure({ device: this.d, format: estado.formatoSaida, alphaMode: 'opaque', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC })
  }

  tamanho (w, h) {
    if (this.alvo && this.alvo.w === w && this.alvo.h === h) return
    this.soltarAlvo()
    this.cv.width = w
    this.cv.height = h
    this.alvo = {
      w, h,
      foto: this.d.createTexture({ size: [w, h], format: this.estado.formatoSaida, usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.COPY_SRC }),
      cor: this.d.createTexture({ size: [w, h], format: this.estado.formato, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC }),
      prof: this.d.createTexture({ size: [w, h], format: 'depth24plus', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING })
    }
  }

  soltarAlvo () {
    if (!this.alvo) return
    this.lago?.soltarAlvo()
    this.alvo.foto.destroy()
    this.alvo.cor.destroy()
    this.alvo.prof.destroy()
    this.alvo.raiosCor?.destroy()
    this.alvo = null
  }

  buffer (dados) {
    const b = this.d.createBuffer({ size: dados.byteLength, usage: GPUBufferUsage.VERTEX, mappedAtCreation: true })
    new Float32Array(b.getMappedRange()).set(dados)
    b.unmap()
    return b
  }

  geometria (g, suave) {
    const normal = suave === 'facetado' ? g.fn || g.n : suave === 'tudo' ? g.sm || g.n : g.n
    let gpu = this.geos.get(normal)
    if (gpu) this.geos.delete(normal)
    else {
      const min = g.min || [-1, -1, -1]
      const max = g.max || [1, 1, 1]
      gpu = { p: this.buffer(g.p), n: this.buffer(normal), uv: this.buffer(g.uv || new Float32Array(g.count * 2)), face: this.buffer(g.fn || g.n), count: g.count, centro: min.map((v, i) => (v + max[i]) * 0.5), raio: Math.hypot(...min.map((v, i) => (max[i] - v) * 0.5)) }
    }
    this.geos.set(normal, gpu)
    return gpu
  }

  soltarGeometria (chave, g) {
    this.geos.delete(chave)
    g.p.destroy()
    g.n.destroy()
    g.uv.destroy()
    g.face.destroy()
  }

  soltarGeometriaTerreno (geo) {
    if (!geo) return
    for (const chave of new Set([geo.n, geo.sm, geo.fn])) {
      const g = this.geos.get(chave)
      if (g) this.soltarGeometria(chave, g)
    }
  }

  guia (e, o) {
    if (!o.editor) return null
    if (e.c.light) return { shape: 'sphere', color: e.c.light.color, glow: 1, toon: false, gizmo: 0.25, sombra: false }
    if (e.c.camera) return { shape: 'cone', color: '#7ef3ff', glow: 0.4, gizmo: 0.45, cam: true, sombra: false }
    return null
  }

  ligarTextura (view, nitido) {
    return this.d.createBindGroup({ layout: this.estado.textura, entries: [
      { binding: 0, resource: view }, { binding: 1, resource: this.filtros[Number(nitido)] }
    ] })
  }

  enviarTextura (im, w, h, nitido) {
    const pot = n => Math.min(2048, 2 ** Math.ceil(Math.log2(n)))
    let largura = pot(w)
    let altura = pot(h)
    const niveis = 1 + Math.log2(Math.max(largura, altura))
    const tex = this.d.createTexture({ size: [largura, altura], mipLevelCount: niveis, format: 'rgba8unorm',
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT })
    const cv = document.createElement('canvas')
    const ctx = cv.getContext('2d')
    let nivel = 0
    try {
      while (nivel < niveis) {
        cv.width = largura
        cv.height = altura
        ctx.imageSmoothingEnabled = nivel > 0 || !nitido
        ctx.drawImage(im, 0, 0, largura, altura)
        this.d.queue.copyExternalImageToTexture({ source: cv }, { texture: tex, mipLevel: nivel }, [largura, altura])
        largura = Math.max(1, largura >> 1)
        altura = Math.max(1, altura >> 1)
        nivel++
      }
      const view = tex.createView()
      return { tex, view, bind: this.ligarTextura(view, nitido) }
    } catch (err) {
      tex.destroy()
      throw err
    }
  }

  texturaDe (m, o, usadas) {
    const quadros = m.tex && o.assets?.img?.[m.tex]?.frames
    const quadro = Math.max(0, Math.min((quadros?.length || 1) - 1, Math.floor(m.quadro || 0)))
    const im = quadros?.[quadro]
    const w = im?.naturalWidth || im?.width || 0
    const h = im?.naturalHeight || im?.height || 0
    if (!w || !h) return this.texturaBranca
    const filtro = o.assets?.meta?.[m.tex]?.filtro
    const nitido = m.nitido === true || filtro === 'nitido' || (filtro !== 'suave' && (!!o.pixel || Math.max(w, h) <= 128))
    if (!this.texturas.has(im)) this.texturas.set(im, new Map())
    const porFiltro = this.texturas.get(im)
    if (!porFiltro.has(nitido)) porFiltro.set(nitido, this.enviarTextura(im, w, h, nitido))
    const t = porFiltro.get(nitido)
    usadas.add(t)
    return t
  }

  ligarTerreno (pesos, camadas, buffer, pixel) {
    const entries = [pesos, ...camadas, this.filtrarPesos, this.filtros[Number(pixel)], { buffer }].map((resource, binding) => ({ binding, resource }))
    return this.d.createBindGroup({ layout: this.estado.terreno, entries })
  }

  terrenoDe (m, o, usadas) {
    const t = m.ter || (m.ter = TER.novo(129, 64))
    const c = TER.dados(t)
    let g = this.terrenos.get(t)
    if (!g || g.n !== c.n) {
      if (g) this.soltarTerreno(g)
      const tex = this.d.createTexture({ size: [c.n, c.n], format: 'rgba8unorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST })
      const buffer = this.d.createBuffer({ size: 80, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
      g = { tex, buffer, view: tex.createView(), n: c.n }
      this.terrenos.set(t, g)
    }
    if (g.c !== c || g.wv !== c.wv) {
      const pesos = new Uint8Array(c.n * c.n * 4)
      let i = 0
      while (i < c.n * c.n) {
        pesos[i * 4] = c.w[i * 3]
        pesos[i * 4 + 1] = c.w[i * 3 + 1]
        pesos[i * 4 + 2] = c.w[i * 3 + 2]
        i++
      }
      this.d.queue.writeTexture({ texture: g.tex }, pesos, { bytesPerRow: c.n * 4 }, [c.n, c.n])
      g.c = c
      g.wv = c.wv
    }
    if (g.h !== t.h || g.tam !== t.tam || !g.geo) {
      this.soltarGeometriaTerreno(g.geo)
      g.geo = TER.geo(t)
      g.h = t.h
      g.tam = t.tam
    }
    const dados = new Float32Array(20)
    dados[16] = c.n
    const camadas = TER.CAMADAS.map((padrao, i) => {
      const camada = t.cam?.[i] || padrao
      dados.set([...R3D.hex(camada.cor), t.tam / Math.max(0.05, Number(camada.tam) || 4)], i * 4)
      return this.texturaDe({ tex: camada.tex, nitido: !!o.pixel }, o, usadas).view
    })
    const pixel = !!o.pixel
    if (!g.bind || pixel !== g.pixel || camadas.some((view, i) => view !== g.camadas[i])) {
      g.bind = this.ligarTerreno(g.view, camadas, g.buffer, pixel)
      g.pixel = pixel
      g.camadas = camadas
    }
    this.d.queue.writeBuffer(g.buffer, 0, dados)
    return g
  }

  soltarTerreno (g) {
    this.soltarGeometriaTerreno(g.geo)
    g.tex.destroy()
    g.buffer.destroy()
  }

  lotes (o, C, lago) {
    const porGeo = new Map()
    const usadas = new Set()
    const terrenos = new Set()
    const transparentes = []
    this.esqueleto?.iniciarQuadro()
    for (const e of (o.extra || []).concat(o.ents)) {
      let m = e.c.mesh || this.guia(e, o)
      if (!m || e === lago || e.hide || e.active === false) continue
      const terr = m.shape === 'terreno' ? this.terrenoDe(m, o, usadas) : null
      if (terr) terrenos.add(m.ter)
      const g = terr ? terr.geo : this.r.geoBase(m, o.assets, e).g
      if (m.shape === 'model') m = RuneRendererGPU.materialModelo(m, g, o)
      const sk = o.skins?.get(e)
      if (sk?.mats?.length && !this.esqueleto) this.esqueleto = new RuneEsqueletoGPU(this.d)
      const gpu = sk?.mats?.length ? this.esqueleto.geometria(e, g, sk, this.r) : this.geometria(g, m.suave)
      const textura = this.texturaDe(m, o, usadas).bind
      const terrenoBind = terr?.bind || this.semTerrenoBind
      const dupla = m.shape === 'plane' || m.shape === 'editavel' || m.shape === 'model'
      if ((m.alpha ?? 1) < 1 || m.texAlfa === 'suave' || m.texAlfa === 'somar') {
        const dist = ((e.x || 0) - C.eye[0]) ** 2 + ((e.y || 0) - C.eye[1]) ** 2 + ((e.z || 0) - C.eye[2]) ** 2
        transparentes.push({ g: gpu, textura, terrenoBind, sombra: m.sombra === false ? 0 : 1, ents: [[e, m]], misturar: m.texAlfa === 'somar' ? 2 : 1, dist, dupla })
        continue
      }
      if (!porGeo.has(gpu)) porGeo.set(gpu, new Map())
      const materiais = porGeo.get(gpu)
      if (!materiais.has(textura)) materiais.set(textura, [[], [], terrenoBind])
      materiais.get(textura)[m.sombra === false ? 1 : 0].push([e, m])
    }
    this.esqueleto?.finalizarQuadro()
    for (const [id, g] of this.terrenos) if (!terrenos.has(id)) {
      this.soltarTerreno(g)
      this.terrenos.delete(id)
    }
    for (const [im, filtros] of this.texturas) {
      for (const [filtro, t] of filtros) if (!usadas.has(t)) {
        t.tex.destroy()
        filtros.delete(filtro)
      }
      if (!filtros.size) this.texturas.delete(im)
    }
    const opacos = Array.from(porGeo, ([g, materiais]) => Array.from(materiais, ([textura, [sombra, semSombra, terrenoBind]]) => {
      const ents = sombra.concat(semSombra)
      const shape = ents[0][1].shape
      const lod = !g.animada && o.scene.lodAdaptativo === true && shape === 'sphere' && ents.every(([, m]) => !m.geo && !m.arred && !m.gizmo)
      return { g, textura, terrenoBind, sombra: sombra.length, ents, lod, dupla: shape === 'plane' || shape === 'editavel' || shape === 'model', contorno: ents.some(([, m]) => m.outline > 0) }
    })).flat()
    transparentes.sort((a, b) => b.dist - a.dist)
    for (const [e, gpu] of o.cardumes || []) {
      if (!gpu.n || gpu.encerrado || e.hide || e.active === false || e.c.cardume.on === false) continue
      const geo = this.r.geoBase({ shape: 'editavel', geo: Rune.PEIXE_GEO }, o.assets, e).g
      opacos.push({ g: this.geometria(geo, 'auto'), textura: this.brancoBind, terrenoBind: this.semTerrenoBind,
        sombra: gpu.n, quantidade: gpu.n, ents: [], cardume: [e, gpu], dupla: true, contorno: true })
    }
    for (const l of opacos.concat(transparentes)) l.quantidade ??= l.ents.length
    return { opacos, transparentes }
  }

  grupos (lotes, inicioDireto, material, o) {
    const total = lotes.reduce((n, l) => n + l.quantidade, 0)
    const stride = RUNE_GPU_INST_FLOATS
    if (this.instancias.length < total * stride || !this.instBuffer) {
      if (this.instBuffer) this.instBuffer.destroy()
      if (this.indiceBuffer) this.indiceBuffer.destroy()
      this.recorteBind = null
      this.grupoReflexo = null
      const cap = Math.max(32, 2 ** Math.ceil(Math.log2(Math.max(1, total))))
      this.instancias = new Float32Array(cap * stride)
      this.indices = Uint32Array.from({ length: cap }, (_, i) => i)
      this.indiceBuffer = this.d.createBuffer({ size: cap * 12, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST })
      this.instBuffer = this.d.createBuffer({ size: this.instancias.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST })
      this.grupo = this.d.createBindGroup({
        layout: this.estado.cena,
        entries: [{ binding: 0, resource: { buffer: this.cenaBuffer } }, { binding: 1, resource: { buffer: this.instBuffer } }, { binding: 2, resource: { buffer: this.indiceBuffer } }]
      })
    }
    let i = 0
    const dados = this.instancias
    for (const l of lotes) {
      l.inicio = i
      if (l.cardume) i += l.quantidade
      for (const [e, m] of l.ents) {
        const W = this.r.model(e, m)
        const inv = R3D.M.inv(W)
        const corMaterial = m.corModelo ? R3D.hex(m.corModelo) : null
        const cor = R3D.hex(m.color).map((c, k) => c * (corMaterial?.[k] ?? 1) * (m.brilhoFator ?? 1))
        const est = m.estilo || (m.toon === false ? 'suave' : 'cartoon')
        const j = i++ * stride
        dados.set(W, j)
        dados.set([inv[0], inv[4], inv[8], 0, inv[1], inv[5], inv[9], 0, inv[2], inv[6], inv[10], 0], j + 16)
        const slot = material?.lista.get(shaderFonte(e.c.shader, 'wgsl')) || 0
        const presetOnda = e.c.shader?.on !== false ? SHADER_PRESETS[e.c.shader?.preset]?.[4] || 0 : 0
        const onda = Number(m.balanco) || presetOnda
        const glow = (m.glow || 0) * (m.brilhoNoite ? o.noite ?? 1 : 1)
        dados.set([...cor, slot, glow, (est === 'cartoon' ? 1 : 0) + (m.plano ? 2 : 0), m.semLuz ? 1 : 0, onda], j + 28)
        const centro = R3D.M.xf(W, ...l.g.centro, 1)
        const escala = Math.max(Math.abs(e.sx ?? 1), Math.abs(e.sy ?? 1), Math.abs(e.sz ?? 1), m.gizmo || 0)
        const tam = l.g.animada || m.geo?.raw ? 1e12 : (l.g.raio + (m.ondulaPeixe ? 0.2 : 0)) * escala + Math.max(0, onda) * (3.4 + 4 * Math.max(0.5, escala))
        dados.set([centro[0], centro[1], centro[2], tam], j + 36)
        const tm = m.texModo || 'auto'
        const flat = !m.shape || ['cube', 'plane', 'editavel'].includes(m.shape)
        const modo = l.textura === this.brancoBind ? 0 : tm === 'mundo' ? 2 : tm === 'pintura' || R3D.estica(m, o.assets) ? 0 : flat ? 1 : 3
        const s = Math.max(0.01, Number(m.texTam) || 1)
        const ax = Math.abs(e.sx ?? 1), ay = Math.abs(e.sy ?? 1), az = Math.abs(e.sz ?? 1)
        const per = Math.PI * Math.max(ax, az)
        const tile = l.textura !== this.brancoBind && !modo && tm !== 'pintura' ? m.tile || 1 : 1
        dados.set([Math.max(1, Math.round(per / s)), Math.max(1, Math.round((m.shape === 'sphere' ? per / 2 : ay) / s)), l.textura !== this.brancoBind && m.texGiro ? 1 : 0, tile], j + 40)
        dados.set(modo === 2 ? [1 / s, 1 / s, 1 / s, modo] : [ax / s, ay / s, az / s, modo], j + 44)
        dados.set([m.alpha ?? 1, m.texAlfa === 'suave' || m.texAlfa === 'somar' ? 1 : 0, m.ondulaPeixe ? 0.55 : 0, m.ventoTerreno ? 1 : 0], j + 48)
        dados[j + 52] = m.ondulaPeixe || peixePadraoGPU(m) ? Number(m.outline) || 0 : 0
      }
    }
    let inicio = 0
    for (const l of lotes) {
      if (!l.cardume) continue
      const fim = l.inicio * stride
      if (fim > inicio) this.d.queue.writeBuffer(this.instBuffer, inicio * 4, dados.subarray(inicio, fim))
      inicio = (l.inicio + l.quantidade) * stride
    }
    if (inicio < total * stride) this.d.queue.writeBuffer(this.instBuffer, inicio * 4, dados.subarray(inicio, total * stride))
    if (total > inicioDireto) this.d.queue.writeBuffer(this.indiceBuffer, inicioDireto * 4, this.indices.subarray(inicioDireto, total))
  }

  recortar (cmd, lotes, C, total) {
    const n = lotes.length
    if (this.capLotes === undefined || this.capLotes < n) {
      if (this.comandos) this.comandos.destroy()
      if (this.faixas) this.faixas.destroy()
      this.capLotes = Math.max(16, 2 ** Math.ceil(Math.log2(n)))
      this.comandos = this.d.createBuffer({ size: this.capLotes * 48, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.INDIRECT | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC })
      this.faixas = this.d.createBuffer({ size: this.capLotes * 16, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST })
      this.recorteBind = null
    }
    if (!this.planos) this.planos = this.d.createBuffer({ size: 128, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    if (!this.recorteBind) this.recorteBind = this.d.createBindGroup({
      layout: this.estado.recorte.getBindGroupLayout(0),
      entries: [this.instBuffer, this.indiceBuffer, this.comandos, this.faixas, this.planos].map((buffer, binding) => ({ binding, resource: { buffer } }))
    })
    const desenhos = []
    const faixas = new Uint32Array(n * 4)
    let maiores = 0
    let livre = total
    lotes.forEach((l, i) => {
      const tam = l.quantidade
      l.ordem = desenhos.length / 4
      desenhos.push(l.g.count, 0, 0, l.inicio)
      if (l.lod) {
        if (!this.lodEsferas) this.lodEsferas = [R3D.GEO.sphere(14, 8), R3D.GEO.sphere(8, 5)]
        l.niveis = this.lodEsferas.map(g => this.geometria(g, l.ents[0][1].suave))
        for (const g of l.niveis) {
          desenhos.push(g.count, 0, 0, livre)
          livre += tam
        }
      }
      faixas.set([l.inicio, tam, l.ordem, l.lod ? 3 : 1], i * 4)
      maiores = Math.max(maiores, tam)
    })
    const planos = new Float32Array(32)
    planos.set(this.r.planos(R3D.M.mul(C.P, C.V)).flat())
    planos.set([...C.eye, C.P[5] * this.alvo.h, ...C.fw, 0], 24)
    this.d.queue.writeBuffer(this.comandos, 0, new Uint32Array(desenhos))
    this.d.queue.writeBuffer(this.faixas, 0, faixas)
    this.d.queue.writeBuffer(this.planos, 0, planos)
    const compute = cmd.beginComputePass()
    compute.setPipeline(this.estado.recorte)
    compute.setBindGroup(0, this.recorteBind)
    compute.dispatchWorkgroups(Math.ceil(maiores / 64), n)
    compute.end()
  }

  luzes (o, C, lotes, ceu, hdr) {
    const dados = new Float32Array(RUNE_GPU_CENA_FLOATS)
    dados.set(R3D.M.mul(C.P, C.V))
    dados.set(R3D.hex(o.scene.ambient || '#3a3550'), 32)
    const solCena = o.scene.sun || {}
    const yaw = (solCena.yaw ?? 35) * Math.PI / 180
    const pit = (solCena.pitch ?? 55) * Math.PI / 180
    dados.set(R3D.hex(solCena.color || '#fff4e0').map(c => c * (solCena.power ?? 1)), 36)
    dados[39] = o.time ?? performance.now() / 1000
    dados.set([-Math.cos(pit) * Math.sin(yaw), -Math.sin(pit), -Math.cos(pit) * Math.cos(yaw)], 40)
    const dist = e => Math.hypot(e.x - C.eye[0], e.y - C.eye[1], e.z - C.eye[2])
    const ent = o.ents.filter(e => e.c.light && !e.hide && e.active !== false).sort((a, b) => (b.c.light.tipo === 'sol') - (a.c.light.tipo === 'sol') || dist(a) - dist(b)).slice(0, 8)
    if (ent.length < 8 && o.parts?.length) ent.push(...this.r.luzesVagalume(o, 8 - ent.length))
    dados[35] = ent.length
    const solClima = o.ents.find(e => e.c.light?.tipo === 'sol' && !e.hide && e.active !== false)
    let solVp = null
    ent.forEach((e, i) => {
      const l = e.c.light
      const cl = e === solClima ? o.clima?.sol : null
      const dir = cl?.dir || R3D.lightDir(e, o.ents)
      const direcional = l.tipo === 'sol'
      const sombras = direcional && R3D.fazSombra(e)
      const j = 44 + i * 16
      const cor = (cl?.cor || R3D.hex(l.color)).map(c => c * (l.power ?? 1) * (cl?.forca ?? 1))
      const feixe = R3D.luzTemRaios(e, o) ? Math.min(1, Number(l.raios)) : l.tipo === 'cone' && Number(l.feixe) > 0 ? 1 : 0
      dados.set([e.x || 0, (e.y || 0) + (Number(l.alto) || 0), e.z || 0, l.range || 8, ...cor, sombras ? (l.forcaSombra ?? 1) * (cl?.sombra ?? 1) : 0, ...dir, direcional ? 2 : l.tipo === 'cone' ? 1 : 0, ...this.cone(l), feixe], j)
      if (sombras) solVp = this.cameraSombra(dir, lotes)
    })
    if (solVp) {
      dados[43] = 1
      dados.set(solVp, 16)
    }
    dados.set([...C.eye, Math.max(0, Number(o.scene.fog) || 0)], 172)
    dados.set(o.scene.fogColor ? R3D.hex(o.scene.fogColor) : ceu?.subarray(20, 23) || R3D.hex(o.scene.bg), 176)
    dados[179] = hdr ? 1 : 0
    if (o.clima?.vento) dados.set(o.clima.vento, 180)
    dados.set([1e20, ...R3D.hex(o.ink || '#05030a')], 184)
    this.d.queue.writeBuffer(this.cenaBuffer, 0, dados)
    return { solVp, dados }
  }

  cone (l) {
    const ang = Math.max(1, Math.min(89, l.angulo ?? 35)) * Math.PI / 180
    const suave = Math.max(0.001, Math.min(1, l.suave ?? 0.3))
    return [Math.cos(ang), Math.cos(ang * (1 - suave))]
  }

  cameraSombra (dir, lotes) {
    const min = [Infinity, Infinity, Infinity]
    const max = [-Infinity, -Infinity, -Infinity]
    for (const { ents } of lotes) for (const [e] of ents) {
      const p = [e.x || 0, e.y || 0, e.z || 0]
      const raio = Math.hypot(e.sx ?? 1, e.sy ?? 1, e.sz ?? 1)
      p.forEach((v, i) => {
        min[i] = Math.min(min[i], v - raio)
        max[i] = Math.max(max[i], v + raio)
      })
    }
    if (!Number.isFinite(min[0])) return R3D.M.ident()
    const centro = min.map((v, i) => (v + max[i]) / 2)
    const raio = Math.max(1, Math.hypot(...min.map((v, i) => max[i] - v)) * 0.5)
    const olho = centro.map((v, i) => v - dir[i] * raio * 2)
    const cima = Math.abs(dir[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0]
    return R3D.M.mul(R3D.M.ortho(-raio, raio, -raio, raio, 0.01, raio * 4), R3D.M.lookAt(olho, centro, cima))
  }

  render (o) {
    const r = this.r
    const w = r.cv.width
    const h = r.cv.height
    if (!w || !h || w > this.d.limits.maxTextureDimension2D || h > this.d.limits.maxTextureDimension2D) return false
    if (this.concluido && r.continuo && r.backend === 'webgpu' && this.alvo?.w === w && this.alvo?.h === h) {
      this.redesenhar = true
      return true
    }
    if (o.scene.lodAdaptativo && (!this.estado.recorte || o.semFrustum)) return false
    if (o.clima) o = { ...o, scene: { ...o.scene, ...o.clima.cena, fog: (Number(o.scene.fog) || 0) + (Number(o.clima.neblina) || 0) } }
    const shaders = shaderLista(o, 'wgsl')
    const material = shaders.size ? RUNE_WEBGPU.material(this.estado, shaders) : null
    if (material && !material.pipelines) return false
    this.tamanho(w, h)
    const quadro = this.enviar(o, w, h, material)
    r.cam = quadro.C
    r.last = { P: quadro.C.P, V: quadro.C.V, w, h }
    r.camMs = null
    r.desenhados = quadro.contagem
    return true
  }

  ceuDados (o, C) {
    const mode = o.scene.ceu || 'cor'
    if (mode === 'cor') return null
    const pre = R3D.SKY[mode] || R3D.SKY.dia
    const cl = o.clima
    const sol = o.ents.find(e => e.c.light?.tipo === 'sol' && !e.hide && e.active !== false)
    const dir = cl ? cl.sol.dir.map(x => -x) : sol ? R3D.lightDir(sol, o.ents).map(x => -x) : [0.42, 0.55, -0.72]
    const ln = Math.hypot(...dir) || 1
    const sun = R3D.hex(pre.sun)
    const cor = cl ? cl.ceu.sunC : sol ? R3D.hex(sol.c.light.color).map((v, i) => (v + sun[i]) * 0.5) : sun
    const efeitos = (cl ? cl.ceu.k : pre.k).slice()
    if (dir[1] <= -0.05) efeitos[1] = 0
    const V = Array.from(C.V)
    V[12] = V[13] = V[14] = 0
    const dados = new Float32Array(52)
    dados.set(R3D.M.inv(R3D.M.mul(C.P, V)))
    dados.set(cl ? cl.ceu.top : R3D.hex(o.scene.ceuTopo || pre.top), 16)
    dados.set(cl ? cl.ceu.hor : R3D.hex(o.scene.ceuHorizonte || pre.hor), 20)
    dados.set(cl ? cl.ceu.bot : R3D.hex(pre.bot), 24)
    dados.set(dir.map(x => x / ln), 28)
    dados.set(cor, 32)
    dados.set(efeitos, 36)
    if (cl) {
      dados.set(cl.ceu.nuv, 40)
      dados.set(cl.ceu.nuvL, 44)
      dados.set(cl.ceu.nuvS, 48)
    }
    return dados
  }

  desenharCeu (passe, dados, indice = 0) {
    if (!this.ceuPipeline) {
      const module = this.d.createShaderModule({ code: RUNE_WGSL_CEU })
      this.ceuPipeline = this.d.createRenderPipeline({
        layout: 'auto', vertex: { module, entryPoint: 'fundo' }, fragment: { module, entryPoint: 'pintarCeu', targets: [{ format: this.estado.formato }] },
        depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'always' }
      })
    }
    if (!this.ceuAlvos[indice]) {
      const buffer = this.d.createBuffer({ size: dados.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
      const bind = this.d.createBindGroup({ layout: this.ceuPipeline.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer } }] })
      this.ceuAlvos[indice] = { buffer, bind }
    }
    const { buffer, bind } = this.ceuAlvos[indice]
    this.d.queue.writeBuffer(buffer, 0, dados)
    passe.setPipeline(this.ceuPipeline)
    passe.setBindGroup(0, bind)
    passe.draw(3)
  }

  raiosVolume (o, C, solVp) {
    const fog = Number(o.scene.fog) || 0
    if (fog <= 0.001) return null
    const luzes = o.ents.filter(e => R3D.luzTemRaios(e, o)).slice(0, 4)
    if (!luzes.length) return null
    const dados = new Float32Array(100)
    dados.set(R3D.M.inv(R3D.M.mul(C.P, C.V)))
    dados.set(solVp || R3D.M.ident(), 16)
    dados.set([...C.eye, fog], 32)
    luzes.forEach((e, i) => {
      const l = e.c.light
      const sol = l.tipo === 'sol'
      const k = 36 + i * 16
      const intensidade = Math.min(3, Number(l.raios)) * Math.max(0.1, Math.min(1.5, Number(l.raiosDensidade) || 0.7))
      const decaimento = Math.max(0.05, Math.min(1, Number(l.raiosDecaimento) || 0.85))
      const sombra = sol && solVp && R3D.fazSombra(e) ? l.forcaSombra ?? 1 : 0
      dados.set([
        e.x || 0, (e.y || 0) + (Number(l.alto) || 0), e.z || 0, l.range || 8,
        ...(sol && o.clima ? o.clima.sol.dir : R3D.lightDir(e, o.ents)), sol ? 2 : l.tipo === 'cone' ? 1 : 0,
        ...R3D.hex(l.raiosCor || l.color || '#ffe6af'), intensidade * decaimento,
        ...this.cone(l), sombra, 0
      ], k)
    })
    return dados
  }

  raios (cmd, alvo, dados, volume, reduzido = false) {
    const i = volume ? 1 : 0
    if (!this.passesRaios[i]) {
      const shader = this.d.createShaderModule({ code: volume ? RUNE_WGSL_VOLUME : RUNE_WGSL_RAIOS })
      const pipeline = this.d.createRenderPipeline({
        layout: 'auto',
        vertex: { module: shader, entryPoint: 'tela' },
        fragment: { module: shader, entryPoint: volume ? 'volumeRaios' : 'raios', targets: [{ format: this.estado.formato, blend: volume ? undefined : {
          color: { srcFactor: 'one', dstFactor: 'one' },
          alpha: { srcFactor: 'zero', dstFactor: 'one' }
        } }] }
      })
      const buffer = this.d.createBuffer({ size: dados.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
      this.passesRaios[i] = { pipeline, buffer }
    }
    const { pipeline, buffer } = this.passesRaios[i]
    const binds = alvo.raiosBinds || (alvo.raiosBinds = [])
    if (!binds[i]) {
      const entries = [{ binding: 0, resource: alvo.prof.createView() }, { binding: volume ? 2 : 1, resource: { buffer } }]
      if (volume) entries.push({ binding: 3, resource: this.sombraView }, { binding: 4, resource: this.filtroSombra })
      binds[i] = this.d.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries })
    }
    this.d.queue.writeBuffer(buffer, 0, dados)
    const cor = volume || reduzido ? alvo.raiosCor : alvo.cor
    const passe = cmd.beginRenderPass({ colorAttachments: [{ view: cor.createView(), loadOp: volume ? 'clear' : 'load', clearValue: [0, 0, 0, 1], storeOp: 'store' }] })
    passe.setPipeline(pipeline)
    passe.setBindGroup(0, binds[i])
    passe.draw(3)
    passe.end()
  }

  comporRaios (cmd, alvo, volume, radial) {
    if (!alvo.raiosCor) alvo.raiosCor = this.d.createTexture({
      size: [Math.max(1, Math.ceil(alvo.w / 4)), Math.max(1, Math.ceil(alvo.h / 4))], format: this.estado.formato,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
    })
    this.raios(cmd, alvo, volume, true)
    if (radial.n) {
      const dados = radial.dados.slice()
      radial.dados.forEach((v, i) => { if (i % 8 === 3) dados[i] = v * 0.55 })
      this.raios(cmd, alvo, dados, false, true)
    }
    if (!this.raiosCompor) {
      const module = this.d.createShaderModule({ code: RUNE_WGSL_RAIOS_COMPOSICAO })
      this.raiosCompor = this.d.createRenderPipeline({ layout: 'auto', vertex: { module, entryPoint: 'tela' },
        fragment: { module, entryPoint: 'comporRaios', targets: [{ format: this.estado.formato, blend: {
          color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'zero', dstFactor: 'one' }
        } }] } })
      this.raiosFiltrar = this.d.createSampler({ magFilter: 'linear', minFilter: 'linear' })
    }
    if (!alvo.raiosComporBind) alvo.raiosComporBind = this.d.createBindGroup({ layout: this.raiosCompor.getBindGroupLayout(0), entries: [
      { binding: 0, resource: alvo.prof.createView() }, { binding: 2, resource: alvo.raiosCor.createView() }, { binding: 3, resource: this.raiosFiltrar }
    ] })
    const passe = cmd.beginRenderPass({ colorAttachments: [{ view: alvo.cor.createView(), loadOp: 'load', storeOp: 'store' }] })
    passe.setPipeline(this.raiosCompor)
    passe.setBindGroup(0, alvo.raiosComporBind)
    passe.draw(3)
    passe.end()
  }

  desenharMalhas (passe, lotes, grupo, pipelines, recorte, espelho = false) {
    passe.setBindGroup(0, grupo)
    passe.setBindGroup(1, this.sombraBind)
    let atual = -1
    for (const l of lotes) {
      const variante = (l.dupla ? 3 : espelho ? 6 : 0) + (l.misturar || 0)
      if (variante !== atual) {
        atual = variante
        passe.setPipeline(pipelines[atual])
      }
      passe.setBindGroup(2, l.textura)
      passe.setBindGroup(3, l.terrenoBind)
      const niveis = recorte && l.niveis ? [l.g, ...l.niveis] : [l.g]
      for (const [i, g] of niveis.entries()) {
        passe.setVertexBuffer(0, g.p)
        passe.setVertexBuffer(1, g.n)
        passe.setVertexBuffer(2, g.uv)
        passe.setVertexBuffer(3, g.face)
        if (recorte) passe.drawIndirect(this.comandos, (l.ordem + i) * 16)
        else passe.draw(g.count, l.quantidade, 0, l.inicio)
      }
    }
  }

  desenharContornos (passe, lotes, recorte) {
    if (!lotes.some(l => l.contorno)) return
    passe.setPipeline(this.estado.contorno)
    passe.setBindGroup(0, this.grupo)
    passe.setBindGroup(1, this.sombraBind)
    passe.setBindGroup(2, this.brancoBind)
    passe.setBindGroup(3, this.semTerrenoBind)
    for (const l of lotes) {
      if (!l.contorno) continue
      passe.setVertexBuffer(0, l.g.p)
      passe.setVertexBuffer(1, l.g.n)
      passe.setVertexBuffer(2, l.g.uv)
      passe.setVertexBuffer(3, l.g.face)
      if (recorte) passe.drawIndirect(this.comandos, l.ordem * 16)
      else passe.draw(l.g.count, l.quantidade, 0, l.inicio)
    }
  }

  desenharEspelho (cmd, o, C, e, luz, lotes, pipelines, bg) {
    if (!this.lago) this.lago = new RuneLagoGPU(this.estado)
    this.lago.tamanho(this.alvo)
    const y = e.y || 0
    const vista = this.lago.espelho(C, y)
    if (!this.cenaReflexo) this.cenaReflexo = this.d.createBuffer({ size: RUNE_GPU_CENA_FLOATS * 4, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    if (!this.grupoReflexo) this.grupoReflexo = this.d.createBindGroup({ layout: this.estado.cena,
      entries: [this.cenaReflexo, this.instBuffer, this.indiceBuffer].map((buffer, binding) => ({ binding, resource: { buffer } })) })
    const dados = luz.slice()
    dados.set(R3D.M.mul(vista.P, vista.V))
    dados.set(vista.eye, 172)
    dados[184] = y - 0.001
    this.d.queue.writeBuffer(this.cenaReflexo, 0, dados)
    const passe = cmd.beginRenderPass({
      colorAttachments: [{ view: this.lago.reflexo.createView(), clearValue: [...bg, 1], loadOp: 'clear', storeOp: 'store' }],
      depthStencilAttachment: { view: this.lago.refProf.createView(), depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'discard' }
    })
    const ceu = this.ceuDados(o, vista)
    if (ceu) this.desenharCeu(passe, ceu, 1)
    this.desenharMalhas(passe, lotes, this.grupoReflexo, pipelines, false, true)
    passe.end()
  }

  enviar (o, w, h, material) {
    const alvo = this.alvo
    const C = this.r.camera(o.cam, o.vw || w, o.vh || h)
    const lago = o.ents.find(e => e.active !== false && !e.hide && e.c.mesh && R3D.lagoMaterial(e.c.mesh))
    const { opacos: lotesOpacos, transparentes } = this.lotes(o, C, lago)
    const lotes = lotesOpacos.concat(transparentes)
    const totalOpacos = lotesOpacos.reduce((n, l) => n + l.quantidade, 0)
    const recorte = !!this.estado.recorte && !o.semFrustum && lotesOpacos.length > 0 && lotesOpacos.length <= 1024 && (totalOpacos >= 128 || lotesOpacos.some(l => l.lod))
    this.grupos(lotes, recorte ? totalOpacos : 0, material, o)
    const ceu = this.ceuDados(o, C)
    const perfil = o.post === false ? null : R3D.perfilDe(o.scene)
    const { solVp, dados: luz } = this.luzes(o, C, lotes, ceu, !!perfil)
    const volume = this.raiosVolume(o, C, solVp)
    const raios = R3D.raiosNaTela(o, C)
    const cmd = this.d.createCommandEncoder()
    this.esqueleto?.deformar(cmd)
    for (const l of lotesOpacos) {
      if (l.cardume) l.cardume[1].instanciar(cmd, this.instBuffer, l)
    }
    if (recorte) this.recortar(cmd, lotesOpacos, C, totalOpacos + transparentes.length)
    const usaParticulas = !!o.parts?.length
    if (usaParticulas) {
      if (!this.particulas) this.particulas = new RuneParticulasGPU(this.estado, this.cenaBuffer)
      this.particulas.preparar(cmd, o, C)
    }
    if (solVp) {
      const sombra = cmd.beginRenderPass({
        colorAttachments: [],
        depthStencilAttachment: { view: this.sombraView, depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' }
      })
      sombra.setPipeline(this.estado.profundidade)
      sombra.setBindGroup(0, this.grupo)
      sombra.setBindGroup(1, this.estado.vazioBind)
      for (const l of lotes) {
        if (!l.sombra) continue
        sombra.setBindGroup(2, l.textura)
        sombra.setVertexBuffer(0, l.g.p)
        sombra.setVertexBuffer(1, l.g.uv)
        sombra.setVertexBuffer(2, l.g.face)
        sombra.draw(l.g.count, l.sombra, 0, l.inicio)
      }
      sombra.end()
    }
    const bg = R3D.hex(o.scene.bg)
    const pipelines = material?.pipelines || this.estado.pipelines
    if (lago) this.desenharEspelho(cmd, o, C, lago, luz, lotesOpacos, pipelines, bg)
    else this.lago?.soltarAlvo()
    const opacos = cmd.beginRenderPass({
      colorAttachments: [{ view: alvo.cor.createView(), clearValue: [...bg, 1], loadOp: 'clear', storeOp: 'store' }],
      depthStencilAttachment: { view: alvo.prof.createView(), depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: lago || volume || raios.n || o.grid || o.editor || o.hitboxes ? 'store' : 'discard' }
    })
    if (ceu) this.desenharCeu(opacos, ceu)
    this.desenharMalhas(opacos, lotesOpacos, this.grupo, pipelines, recorte)
    this.desenharContornos(opacos, lotesOpacos, recorte)
    this.desenharMalhas(opacos, transparentes, this.grupo, pipelines, false)
    if (!lago && usaParticulas) this.particulas.desenhar(opacos)
    opacos.end()
    if (lago) {
      this.lago.desenhar(cmd, alvo, o, C, lago, this.r.model(lago, lago.c.mesh))
      if (usaParticulas && this.particulas.quantidade) {
        const passe = cmd.beginRenderPass({
          colorAttachments: [{ view: alvo.cor.createView(), loadOp: 'load', storeOp: 'store' }],
          depthStencilAttachment: { view: alvo.prof.createView(), depthReadOnly: true }
        })
        this.particulas.desenhar(passe)
        passe.end()
      }
    }
    if (volume) this.comporRaios(cmd, alvo, volume, raios)
    else if (raios.n) this.raios(cmd, alvo, raios.dados, false)
    const saida = this.contexto.getCurrentTexture()
    this.pos.render(cmd, alvo, saida, perfil, o.time ?? performance.now() / 1000)
    if (o.editor || o.grid || o.hitboxes || o.sel?.length) {
      if (!this.guias) this.guias = new RuneGuiasGPU(this.estado)
      this.guias.desenhar(cmd, saida, alvo.prof, this, o, C)
    }
    cmd.copyTextureToTexture({ texture: saida }, { texture: alvo.foto }, [w, h])
    this.d.queue.submit([cmd.finish()])
    if (this.r.continuo) this.concluido = this.d.queue.onSubmittedWorkDone().catch(() => {}).finally(() => {
      this.concluido = null
      if (this.redesenhar && typeof this.r.continuo === 'function') this.r.continuo()
      this.redesenhar = false
    })
    this.contagemLotes = lotes.length
    this.recorteUsado = recorte
    let velhos = this.geos.size - Math.max(128, lotes.length)
    for (const [key, g] of this.geos) {
      if (velhos-- <= 0) break
      this.soltarGeometria(key, g)
    }
    return { C, contagem: lotes.reduce((n, l) => n + l.quantidade, lago ? 1 : 0) }
  }

  async capturar () {
    const { w, h, foto } = this.alvo
    const passo = Math.ceil(w * 4 / 256) * 256
    const buffer = this.d.createBuffer({ size: passo * h, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
    const cmd = this.d.createCommandEncoder()
    cmd.copyTextureToBuffer({ texture: foto }, { buffer, bytesPerRow: passo }, [w, h])
    this.d.queue.submit([cmd.finish()])
    try {
      await buffer.mapAsync(GPUMapMode.READ)
      const bytes = new Uint8Array(buffer.getMappedRange())
      const p = new Uint8ClampedArray(w * h * 4)
      const bgra = this.estado.formatoSaida === 'bgra8unorm'
      let y = 0
      while (y < h) {
        p.set(bytes.subarray(y * passo, y * passo + w * 4), y * w * 4)
        y++
      }
      if (bgra) {
        let i = 0
        while (i < p.length) {
          const b = p[i]
          p[i] = p[i + 2]
          p[i + 2] = b
          i += 4
        }
      }
      const cv = document.createElement('canvas')
      cv.width = w
      cv.height = h
      cv.getContext('2d').putImageData(new ImageData(p, w, h), 0, 0)
      return cv
    } finally {
      buffer.destroy()
    }
  }

  liberar () {
    this.soltarAlvo()
    this.cenaBuffer.destroy()
    this.sombra.destroy()
    this.branco.destroy()
    this.pos.liberar()
    this.particulas?.liberar()
    this.esqueleto?.liberar()
    this.guias?.liberar()
    this.semTerreno.destroy()
    for (const g of this.terrenos.values()) this.soltarTerreno(g)
    this.terrenos.clear()
    this.lago?.liberar()
    if (this.cenaReflexo) this.cenaReflexo.destroy()
    for (const a of this.ceuAlvos) if (a) a.buffer.destroy()
    for (const filtros of this.texturas.values()) for (const t of filtros.values()) t.tex.destroy()
    this.texturas.clear()
    for (const p of this.passesRaios) if (p) p.buffer.destroy()
    for (const b of [this.instBuffer, this.indiceBuffer, this.comandos, this.faixas, this.planos]) if (b) b.destroy()
    for (const [chave, g] of this.geos) this.soltarGeometria(chave, g)
    this.contexto.unconfigure()
    this.cv.remove()
  }
}

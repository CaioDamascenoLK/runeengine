const RUNE_WGSL_ESQUELETO = `
struct Vertice {
  posicao: vec4f,
  normal: vec4f,
  juntas: vec4u,
  pesos: vec4f,
}
@group(0) @binding(0) var<storage, read> origem: array<Vertice>;
@group(0) @binding(1) var<storage, read> ossos: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> posicoes: array<f32>;
@group(0) @binding(3) var<storage, read_write> normais: array<f32>;

@compute @workgroup_size(64)
fn deformar(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= arrayLength(&origem)) { return; }
  let v = origem[i];
  var soma = 0.0;
  var p = vec3f(0);
  var n = vec3f(0);
  for (var j = 0u; j < 4u; j++) {
    let peso = v.pesos[j];
    let b = v.juntas[j] * 3;
    if (peso <= 0 || b + 2 >= arrayLength(&ossos)) { continue; }
    let x = ossos[b];
    let y = ossos[b + 1];
    let z = ossos[b + 2];
    p += vec3f(dot(x, v.posicao), dot(y, v.posicao), dot(z, v.posicao)) * peso;
    n += vec3f(dot(x, v.normal), dot(y, v.normal), dot(z, v.normal)) * peso;
    soma += peso;
  }
  if (soma < 0.000001) {
    p = v.posicao.xyz;
    n = v.normal.xyz;
  } else if (soma < 0.999) {
    p += v.posicao.xyz * (1 - soma);
  }
  let tamanho = length(n);
  if (tamanho > 0) { n /= tamanho; }
  let deslocamento = i * 3;
  posicoes[deslocamento] = p.x;
  posicoes[deslocamento + 1] = p.y;
  posicoes[deslocamento + 2] = p.z;
  normais[deslocamento] = n.x;
  normais[deslocamento + 1] = n.y;
  normais[deslocamento + 2] = n.z;
}
`

class RuneEsqueletoGPU {
  constructor (device) {
    this.d = device
    const module = device.createShaderModule({ code: RUNE_WGSL_ESQUELETO })
    this.pipeline = device.createComputePipeline({ layout: 'auto', compute: { module, entryPoint: 'deformar' } })
    this.bases = new Map()
    this.instancias = new Map()
    this.basesEmUso = new Set()
    this.instanciasEmUso = new Set()
    this.pendentes = []
  }

  buffer (dados, usage) {
    const b = this.d.createBuffer({ size: dados.byteLength, usage, mappedAtCreation: true })
    new Uint8Array(b.getMappedRange()).set(new Uint8Array(dados.buffer, dados.byteOffset, dados.byteLength))
    b.unmap()
    return b
  }

  iniciarQuadro () {
    this.basesEmUso.clear()
    this.instanciasEmUso.clear()
    this.pendentes.length = 0
  }

  base (g, pesos) {
    if (this.bases.has(pesos)) return this.bases.get(pesos)
    const limites = this.d.limits
    if (g.count * 64 > Math.min(limites.maxBufferSize, limites.maxStorageBufferBindingSize) || Math.ceil(g.count / 64) > limites.maxComputeWorkgroupsPerDimension) {
      throw new RangeError('A malha animada excede a capacidade do adaptador WebGPU.')
    }
    const dados = new Float32Array(g.count * 16)
    const juntas = new Uint32Array(dados.buffer)
    let i = 0
    while (i < g.count) {
      const k = i * 16
      dados.set(g.p.subarray(i * 3, i * 3 + 3), k)
      dados[k + 3] = 1
      dados.set(g.n.subarray(i * 3, i * 3 + 3), k + 4)
      juntas.set(pesos.J.subarray(i * 4, i * 4 + 4), k + 8)
      dados.set(pesos.W.subarray(i * 4, i * 4 + 4), k + 12)
      i++
    }
    const origem = this.buffer(dados, GPUBufferUsage.STORAGE)
    const uv = this.buffer(g.uv || new Float32Array(g.count * 2), GPUBufferUsage.VERTEX)
    const base = { origem, uv }
    this.bases.set(pesos, base)
    return base
  }

  geometria (e, g, sk, renderer) {
    const pesos = renderer.pesosEsqueleto(g, sk.ossos, R3D.SK.sig(sk.ossos))
    this.basesEmUso.add(pesos)
    this.instanciasEmUso.add(e)
    const base = this.base(g, pesos)
    let atual = this.instancias.get(e)
    if (!atual || atual.base !== base || atual.ossos.size !== sk.mats.byteLength) {
      if (atual) this.soltarInstancia(atual)
      const uso = GPUBufferUsage.STORAGE | GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_SRC
      const p = this.d.createBuffer({ size: g.p.byteLength, usage: uso })
      const n = this.d.createBuffer({ size: g.n.byteLength, usage: uso })
      const ossos = this.d.createBuffer({ size: sk.mats.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST })
      const entries = [base.origem, ossos, p, n].map((buffer, binding) => ({ binding, resource: { buffer } }))
      const bind = this.d.createBindGroup({ layout: this.pipeline.getBindGroupLayout(0), entries })
      const centro = g.min.map((v, i) => (v + g.max[i]) * 0.5)
      atual = { base, ossos, bind, stamp: null, g: { p, n, face: n, uv: base.uv, count: g.count, centro, animada: true } }
      this.instancias.set(e, atual)
    }
    if (atual.stamp !== sk.stamp) {
      this.d.queue.writeBuffer(atual.ossos, 0, sk.mats)
      this.pendentes.push(atual)
      atual.stamp = sk.stamp
    }
    return atual.g
  }

  finalizarQuadro () {
    for (const [e, i] of this.instancias) if (!this.instanciasEmUso.has(e)) {
      this.soltarInstancia(i)
      this.instancias.delete(e)
    }
    for (const [pesos, b] of this.bases) if (!this.basesEmUso.has(pesos)) {
      b.origem.destroy()
      b.uv.destroy()
      this.bases.delete(pesos)
    }
  }

  deformar (cmd) {
    if (!this.pendentes.length) return
    const passe = cmd.beginComputePass()
    passe.setPipeline(this.pipeline)
    for (const i of this.pendentes) {
      passe.setBindGroup(0, i.bind)
      passe.dispatchWorkgroups(Math.ceil(i.g.count / 64))
    }
    passe.end()
  }

  soltarInstancia (i) {
    i.ossos.destroy()
    i.g.p.destroy()
    i.g.n.destroy()
  }

  liberar () {
    this.iniciarQuadro()
    this.finalizarQuadro()
  }
}

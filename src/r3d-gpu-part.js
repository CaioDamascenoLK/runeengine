const RUNE_WGSL_PARTICULA = `
struct Particula {
  posTamanho: vec4f,
  cor: vec4f,
  movimento: vec4f,
  efeitos: vec4f,
}
`

function wgslParticulas () {
  return RUNE_WGSL_CENA + RUNE_WGSL_PARTICULA + `
struct CameraParticula {
  direita: vec4f,
  cima: vec4f,
}
struct FragParticula {
  @builtin(position) pos: vec4f,
  @location(0) perfil: vec2f,
  @location(1) cor: vec4f,
  @location(2) @interpolate(flat) parametros: vec3f,
}
@group(0) @binding(0) var<uniform> cena: Cena;
@group(0) @binding(1) var<uniform> camera: CameraParticula;
@group(0) @binding(2) var<storage, read> particulas: array<Particula>;
@group(0) @binding(3) var<storage, read> visiveis: array<u32>;
override USAR_INDICES: bool = false;

fn luzParticula(p: vec3f, lit: bool, feixe: bool) -> vec4f {
  if (!lit && !feixe) { return vec4f(1); }
  var cor = cena.ambiente.rgb * 0.2 + cena.sol.rgb * 0.12;
  var mascara = 0.0;
  for (var i = 0u; i < 8u; i++) {
    let l = cena.luzes[i];
    let delta = p - l.posAlcance.xyz;
    let d = length(delta);
    let angulo = dot(delta / max(d, 0.0001), l.direcaoTipo.xyz);
    let alcance = clamp(1 - d / max(l.posAlcance.w, 0.0001), 0, 1);
    let sol = l.direcaoTipo.w > 1.5;
    let cone = !sol && l.direcaoTipo.w > 0.5;
    if (lit) {
      let coneLuz = select(1.0, smoothstep(l.cone.x, max(l.cone.y, l.cone.x + 0.0001), angulo) * 1.8, cone);
      cor += l.cor.rgb * select(alcance * alcance * coneLuz, 0.12, sol);
    }
    if (feixe && l.cone.z > 0) {
      let coneFeixe = select(1.0, clamp((angulo - l.cone.x) * 9, 0, 1), cone);
      mascara = max(mascara, select(alcance * coneFeixe, l.cone.z, sol));
    }
  }
  return vec4f(select(vec3f(1), cor * 1.5, lit), select(1.0, mascara, feixe));
}
@vertex fn expandir(@builtin(vertex_index) v: u32, @builtin(instance_index) i: u32) -> FragParticula {
  let cantos = array(vec2f(-1, -1), vec2f(1, -1), vec2f(1, 1), vec2f(-1, -1), vec2f(1, 1), vec2f(-1, 1));
  let o = cantos[v];
  var indice = i;
  if (USAR_INDICES) { indice = visiveis[i]; }
  let p = particulas[indice];
  let forma = p.movimento.x;
  let k = o * p.posTamanho.w * 0.5;
  var mundo = p.posTamanho.xyz;
  if (forma > 2.5) {
    mundo += vec3f(k.x, 0, k.y);
  } else if (forma > 0.5) {
    let d = vec2f(k.x * select(0.80, 0.48, forma > 1.5), k.y);
    let c = cos(p.movimento.y);
    let s = sin(p.movimento.y);
    let q = cos(p.movimento.z);
    let h = sin(p.movimento.z);
    mundo += vec3f(d.x * c - d.y * q * s, d.y * h, d.x * s + d.y * q * c);
  } else {
    mundo += camera.direita.xyz * k.x + camera.cima.xyz * k.y;
  }
  let proj = cena.vp * vec4f(mundo, 1);
  let neblina = 1 - exp(-cena.olhoNeblina.w * length(mundo - cena.olhoNeblina.xyz));
  let luz = luzParticula(p.posTamanho.xyz, p.movimento.w > 0.5, p.efeitos.x > 0.5);
  let rgba = vec4f(p.cor.rgb * luz.rgb, p.cor.a * luz.a);
  return FragParticula(vec4f(proj.xy, 0.5 * (proj.z + proj.w), proj.w), o, rgba, vec3f(forma, neblina, p.efeitos.y));
}
@fragment fn colorir(v: FragParticula) -> @location(0) vec4f {
  let r = length(v.perfil);
  if (r > 1 || v.cor.a < 0.003) { discard; }
  let centro = 1 - r;
  let suave = centro * centro * (3 - 2 * centro);
  let folha = 1 - smoothstep(0.84, 0.95, r);
  let anel = smoothstep(0.78, 0.9, r) * (1 - smoothstep(0.92, 1.0, r));
  let mascara = select(select(suave, folha, v.parametros.x > 0.5), anel, v.parametros.x > 2.5);
  let add = v.parametros.z > 0.5;
  let cor = select(mix(v.cor.rgb, cena.corNeblina.rgb, v.parametros.y), v.cor.rgb, add);
  return vec4f(cor, v.cor.a * mascara * select(1.0, 1.0 - v.parametros.y, add));
}
`
}

function wgslParticulasVisiveis () {
  return RUNE_WGSL_CENA + RUNE_WGSL_PARTICULA + `
struct Comando {
  vertices: u32,
  instancias: atomic<u32>,
  verticeInicial: u32,
  instanciaInicial: u32,
}
@group(0) @binding(0) var<uniform> cena: Cena;
@group(0) @binding(1) var<storage, read> particulas: array<Particula>;
@group(0) @binding(2) var<storage, read_write> visiveis: array<u32>;
@group(0) @binding(3) var<storage, read_write> comando: Comando;
@group(0) @binding(4) var<uniform> intervalo: vec4u;
@compute @workgroup_size(64) fn recortar(@builtin(global_invocation_id) tid: vec3u) {
  let i = tid.x + intervalo.x;
  if (i >= intervalo.y) { return; }
  let p = particulas[i].posTamanho;
  let v = cena.vp * vec4f(p.xyz, 1);
  let r = p.w * 0.75;
  let m = cena.vp;
  let margem = vec4f(length(vec3f(m[0].x, m[1].x, m[2].x)), length(vec3f(m[0].y, m[1].y, m[2].y)), length(vec3f(m[0].z, m[1].z, m[2].z)), length(vec3f(m[0].w, m[1].w, m[2].w))) * r;
  if (v.w + margem.w <= 0 || any(abs(v.xyz) > v.w + margem.w + margem.xyz)) { return; }
  let k = atomicAdd(&comando.instancias, 1u);
  visiveis[k] = i;
}
`
}

class RuneParticulasGPU {
  constructor (estado, cenaBuffer) {
    this.d = estado.device
    this.cena = cenaBuffer
    this.layout = this.d.createBindGroupLayout({ entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: 'uniform' } },
      { binding: 2, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }
    ] })
    const layout = this.d.createPipelineLayout({ bindGroupLayouts: [this.layout] })
    const module = this.d.createShaderModule({ code: wgslParticulas() })
    this.pipelines = ['one-minus-src-alpha', 'one', 'one'].map((dstFactor, i) => this.d.createRenderPipeline({
      layout, vertex: { module, entryPoint: 'expandir', constants: { USAR_INDICES: i === 2 } },
      fragment: { module, entryPoint: 'colorir', targets: [{ format: estado.formato, blend: {
        color: { srcFactor: 'src-alpha', dstFactor }, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }
      } }] },
      depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'less' }
    }))
    this.camera = this.d.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    this.intervalo = this.d.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    this.comando = this.d.createBuffer({ size: 16, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.INDIRECT | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC })
    this.capacidade = 0
  }

  assegurar (n) {
    if (this.capacidade >= n) return
    if (this.buffer) this.buffer.destroy()
    if (this.indices) this.indices.destroy()
    this.capacidade = Math.max(32, 2 ** Math.ceil(Math.log2(n)))
    this.dados = new Float32Array(this.capacidade * 16)
    this.buffer = this.d.createBuffer({ size: this.dados.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST })
    this.indices = this.d.createBuffer({ size: this.capacidade * 4, usage: GPUBufferUsage.STORAGE })
    const entries = [this.cena, this.camera, this.buffer, this.indices].map((buffer, binding) => ({ binding, resource: { buffer } }))
    this.bind = this.d.createBindGroup({ layout: this.layout, entries })
    this.recorteBind = null
  }

  preparar (cmd, o, C) {
    const V = C.V
    const z = p => V[2] * p.x + V[6] * p.y + V[10] * p.z + V[14]
    const normais = []
    const aditivas = []
    for (const [e, st] of o.parts) {
      for (const p of st?.list || []) {
        const v = o.look(p, e.c.particles)
        const dz = z(p)
        if (!(v.a > 0.003) || dz > -0.05) continue
        const d = v.d
        const luz = (d.pisca ? 1.8 : 1) / 255
        const k = d.glow ? aditivas : normais
        k.push({ dz, dados: [p.x, p.y, p.z, v.s, v.r * luz, v.g * luz, v.b * luz, Math.min(1, v.a),
          d.forma || 0, p.seed * 6.28 + p.age * (p.noChao ? 0.7 : 2.8), p.noChao ? 0.05 : 0.5 + p.age * 3.2, d.lit ? 1 : 0,
          d.feixe ? 1 : 0, d.glow ? 1 : 0, 0, 0] })
      }
      for (const a of st?.aneis || []) {
        const opacidade = 0.55 * Math.max(0, 1 - a.t / 0.75)
        normais.push({ dz: z(a), dados: [a.x, a.y, a.z, (0.04 + a.t * 0.65) * 2, 0.62, 0.78, 1, opacidade, 3, 0, 0, 0, 0, 0, 0, 0] })
      }
    }
    this.normais = normais.length
    this.aditivas = aditivas.length
    this.quantidade = this.normais + this.aditivas
    this.recortou = this.aditivas >= 256
    if (!this.quantidade) return
    normais.sort((a, b) => a.dz - b.dz)
    this.assegurar(this.quantidade)
    const lotes = [normais, aditivas]
    let i = 0
    for (const lote of lotes) for (const p of lote) this.dados.set(p.dados, i++ * 16)
    this.d.queue.writeBuffer(this.camera, 0, new Float32Array([V[0], V[4], V[8], 0, V[1], V[5], V[9], 0]))
    this.d.queue.writeBuffer(this.buffer, 0, this.dados.subarray(0, this.quantidade * 16))
    if (this.recortou) this.recortar(cmd)
  }

  recortar (cmd) {
    if (!this.recorte) this.recorte = this.d.createComputePipeline({
      layout: 'auto', compute: { module: this.d.createShaderModule({ code: wgslParticulasVisiveis() }), entryPoint: 'recortar' }
    })
    if (!this.recorteBind) {
      const entries = [this.cena, this.buffer, this.indices, this.comando, this.intervalo].map((buffer, binding) => ({ binding, resource: { buffer } }))
      this.recorteBind = this.d.createBindGroup({ layout: this.recorte.getBindGroupLayout(0), entries })
    }
    this.d.queue.writeBuffer(this.comando, 0, new Uint32Array([6, 0, 0, 0]))
    this.d.queue.writeBuffer(this.intervalo, 0, new Uint32Array([this.normais, this.quantidade, 0, 0]))
    const passe = cmd.beginComputePass()
    passe.setPipeline(this.recorte)
    passe.setBindGroup(0, this.recorteBind)
    passe.dispatchWorkgroups(Math.ceil(this.aditivas / 64))
    passe.end()
  }

  desenhar (passe) {
    if (!this.quantidade) return
    passe.setBindGroup(0, this.bind)
    if (this.normais) {
      passe.setPipeline(this.pipelines[0])
      passe.draw(6, this.normais)
    }
    if (this.aditivas) {
      passe.setPipeline(this.pipelines[this.recortou ? 2 : 1])
      if (this.recortou) passe.drawIndirect(this.comando, 0)
      else passe.draw(6, this.aditivas, 0, this.normais)
    }
  }

  liberar () {
    this.camera.destroy()
    this.comando.destroy()
    this.intervalo.destroy()
    if (this.buffer) this.buffer.destroy()
    if (this.indices) this.indices.destroy()
  }
}

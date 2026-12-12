const RUNE_WGSL_GUIAS = `
struct Vista {
  vp: mat4x4f,
  olhoRaio: vec4f,
}
@group(0) @binding(0) var<uniform> vista: Vista;

fn projetar(p: vec3f) -> vec4f {
  let q = vista.vp * vec4f(p, 1);
  return vec4f(q.xy, (q.z + q.w) * 0.5, q.w);
}
struct Linha {
  @builtin(position) pos: vec4f,
  @location(0) cor: vec4f,
}
@vertex fn segmento(@location(0) p: vec3f, @location(1) cor: vec4f) -> Linha {
  return Linha(projetar(p), cor);
}
@fragment fn pintarSegmento(v: Linha) -> @location(0) vec4f {
  return v.cor;
}
struct Grade {
  @builtin(position) pos: vec4f,
  @location(0) mundo: vec3f,
}
@vertex fn grade(@builtin(vertex_index) i: u32) -> Grade {
  let cantos = array(vec2f(-1, -1), vec2f(1, -1), vec2f(-1, 1), vec2f(1, 1));
  let p = floor(vista.olhoRaio.xz) + cantos[i] * vista.olhoRaio.w;
  let mundo = vec3f(p.x, 0, p.y);
  return Grade(projetar(mundo), mundo);
}
fn linha(p: vec2f, passo: f32, largura: f32) -> f32 {
  let f = abs(fract(p / passo - 0.5) - 0.5) * passo;
  return 1.0 - smoothstep(largura * 0.5, largura, min(f.x, f.y));
}
@fragment fn pintarGrade(v: Grade) -> @location(0) vec4f {
  let olho = vista.olhoRaio.xyz;
  let raio = vista.olhoRaio.w;
  let delta = v.mundo - olho;
  let d = length(delta);
  let largura = max(0.012, d * 0.0022);
  let altura = abs(olho.y);
  let perto = 1.0 - smoothstep(12.0 + altura * 2.0, 45.0 + altura * 4.0, d);
  let longe = 1.0 - smoothstep(raio * 0.45, raio * 0.95, length(delta.xz));
  let eixos = 1.0 - smoothstep(vec2f(largura * 0.6), vec2f(largura * 1.3), abs(v.mundo.zx));
  let cor = mix(mix(vec3f(1), vec3f(1, 0.36, 0.36), eixos.x), vec3f(0.36, 0.58, 1), eixos.y);
  let a = max(max(linha(v.mundo.xz, 1, largura) * perto * 0.09, linha(v.mundo.xz, 10, largura * 1.4) * 0.2), max(eixos.x, eixos.y) * 0.55);
  return vec4f(cor, a * longe * smoothstep(0.015, 0.12, abs(delta.y) / max(0.001, d)));
}
`

class RuneGuiasGPU {
  constructor (estado) {
    this.d = estado.device
    const module = this.d.createShaderModule({ code: RUNE_WGSL_GUIAS })
    const vista = this.d.createBindGroupLayout({ entries: [{
      binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' }
    }] })
    this.uniforme = this.d.createBuffer({ size: 80, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    const layout = this.d.createPipelineLayout({ bindGroupLayouts: [vista] })
    this.bind = this.d.createBindGroup({ layout: vista, entries: [{ binding: 0, resource: { buffer: this.uniforme } }] })
    const targets = [{ format: estado.formatoSaida, blend: {
      color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' },
      alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }
    } }]
    const depth = { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'less-equal' }
    const vertice = { module, entryPoint: 'segmento', buffers: [{ arrayStride: 28, attributes: [
      { shaderLocation: 0, format: 'float32x3', offset: 0 }, { shaderLocation: 1, format: 'float32x4', offset: 12 }
    ] }] }
    this.segmentos = [depth, { ...depth, depthCompare: 'always' }].map(depthStencil => this.d.createRenderPipeline({
      layout, vertex: vertice, fragment: { module, entryPoint: 'pintarSegmento', targets },
      primitive: { topology: 'line-list' }, depthStencil
    }))
    this.grade = this.d.createRenderPipeline({
      layout, vertex: { module, entryPoint: 'grade' }, fragment: { module, entryPoint: 'pintarGrade', targets },
      primitive: { topology: 'triangle-strip' }, depthStencil: { ...depth, depthBias: -4, depthBiasSlopeScale: -1 }
    })
  }

  selecao (gpu, o) {
    const segmentos = []
    const ids = new Set(Array.isArray(o.sel) ? o.sel : [o.sel])
    for (const e of o.ents) {
      if (!ids.has(e.id) || e.hide || e.active === false) continue
      const m = e.c.mesh || gpu.guia(e, o)
      if (!m) continue
      const g = (m.shape === 'terreno' && gpu.terrenos.get(m.ter)?.geo) || gpu.r.geoBase(m, o.assets, e).g
      const min = g.min || [-0.5, -0.5, -0.5]
      const max = g.max || [0.5, 0.5, 0.5]
      const W = gpu.r.model(e, m)
      const cantos = Array.from({ length: 8 }, (_, j) => R3D.M.xf(W, ...min.map((v, i) => j & (1 << i) ? max[i] : v), 1).slice(0, 3))
      for (const [a, b] of [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]]) {
        segmentos.push(...cantos[a], ...cantos[b])
      }
    }
    return segmentos
  }

  desenhar (cmd, cor, prof, gpu, o, C) {
    const linhas = o.editor || o.hitboxes ? gpu.r.linhasGuias(o) : []
    if (o.sel?.length) linhas.push([this.selecao(gpu, o), [0.494, 0.953, 1, 0.95]])
    const dados = []
    const faixas = linhas.filter(([p]) => p.length).map(([p, rgba, depth]) => {
      const inicio = dados.length / 7
      let i = 0
      while (i < p.length) {
        dados.push(p[i], p[i + 1], p[i + 2], ...rgba)
        i += 3
      }
      return { inicio, n: p.length / 3, depth }
    })
    if (!o.grid && !dados.length) return
    if (dados.length) {
      const bytes = dados.length * 4
      if (!this.buffer || this.buffer.size < bytes) {
        this.buffer?.destroy()
        this.buffer = this.d.createBuffer({ size: 2 ** Math.ceil(Math.log2(bytes)), usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST })
      }
      this.d.queue.writeBuffer(this.buffer, 0, new Float32Array(dados))
    }
    this.d.queue.writeBuffer(this.uniforme, 0, new Float32Array([...R3D.M.mul(C.P, C.V), ...C.eye, Math.min(480, 120 + Math.abs(C.eye[1]) * 30)]))
    const passe = cmd.beginRenderPass({
      colorAttachments: [{ view: cor.createView(), loadOp: 'load', storeOp: 'store' }],
      depthStencilAttachment: { view: prof.createView(), depthReadOnly: true }
    })
    passe.setBindGroup(0, this.bind)
    if (o.grid) {
      passe.setPipeline(this.grade)
      passe.draw(4)
    }
    if (faixas.length) passe.setVertexBuffer(0, this.buffer)
    for (const f of faixas) {
      passe.setPipeline(this.segmentos[f.depth ? 0 : 1])
      passe.draw(f.n, 1, f.inicio)
    }
    passe.end()
  }

  liberar () {
    this.uniforme.destroy()
    this.buffer?.destroy()
  }
}

const RUNE_WGSL_LAGO = `
struct Lago {
  vp: mat4x4f,
  modelo: mat4x4f,
  olhoTempo: vec4f,
  cor: vec4f,
  corFunda: vec4f,
  curva: vec4f,
}
struct Superficie {
  @builtin(position) pos: vec4f,
  @location(0) mundo: vec3f,
  @location(1) uv: vec2f,
}
@group(0) @binding(0) var<uniform> lago: Lago;
@group(0) @binding(1) var refletido: texture_2d<f32>;
@group(0) @binding(2) var transmitido: texture_2d<f32>;
@group(0) @binding(3) var prof: texture_depth_2d;
@group(0) @binding(4) var amostra: sampler;

@vertex fn nivel(@builtin(vertex_index) i: u32) -> Superficie {
  let cantos = array(vec2f(-0.5, -0.5), vec2f(0.5, -0.5), vec2f(0.5, 0.5), vec2f(-0.5, -0.5), vec2f(0.5, 0.5), vec2f(-0.5, 0.5));
  let p = cantos[i];
  let mundo = lago.modelo * vec4f(p.x, 0, p.y, 1);
  let clip = lago.vp * mundo;
  return Superficie(vec4f(clip.xy, 0.5 * (clip.z + clip.w), clip.w), mundo.xyz, p + 0.5);
}
fn distancia(z: f32) -> f32 {
  return 25.0 / (500.0 - z * 499.95);
}
@fragment fn agua(v: Superficie) -> @location(0) vec4f {
  let tam = vec2f(textureDimensions(prof));
  let tela = v.pos.xy / tam;
  let solo = textureLoad(prof, vec2i(v.pos.xy), 0);
  let espessura = max(0, distancia(solo) - distancia(v.pos.z));
  let fase = lago.olhoTempo.w;
  let ponto = v.mundo.xz;
  let seno = sin(dot(ponto, vec2f(5.1, 3.3)) - fase * 1.8);
  let cosseno = cos(dot(ponto, vec2f(3.2, -5.7)) + fase * 2.2);
  let onda = vec2f(seno, cosseno) * lago.curva.y;
  let normal = normalize(vec3f(onda.x * 0.22, 1, onda.y * 0.22));
  let olho = normalize(lago.olhoTempo.xyz - v.mundo);
  let coseno = clamp(dot(normal, olho), 0, 1);
  let fresnel = 0.14 + 0.86 * pow(1 - coseno, 3.0);
  let distorcao = onda * 0.014 * smoothstep(0.02, 0.28, espessura);
  let uvFundo = clamp(tela - distorcao * 0.35, vec2f(0), vec2f(1));
  let amostraFundo = textureLoad(prof, vec2i(clamp(uvFundo * tam, vec2f(0), tam - 1)), 0);
  let fundo = textureSample(transmitido, amostra, select(tela, uvFundo, amostraFundo > v.pos.z)).rgb;
  let profundidade = 1 - exp(-espessura * max(0.03, lago.curva.w));
  let cor = mix(lago.cor.rgb, lago.corFunda.rgb, profundidade);
  let transparencia = exp(-espessura * 0.42) * (1 - lago.cor.a * 0.66);
  let base = mix(cor, fundo, transparencia);
  let reflexo = textureSample(refletido, amostra, clamp(tela + distorcao, vec2f(0), vec2f(1))).rgb;
  let espuma = (1 - smoothstep(0, 0.13, espessura)) * lago.curva.z * (0.52 + 0.24 * seno + 0.24 * cosseno);
  let misturada = mix(base, reflexo, clamp(fresnel * lago.curva.x, 0, 1));
  return vec4f(mix(misturada, vec3f(0.73, 0.84, 0.89), espuma), 1);
}
`

class RuneLagoGPU {
  constructor (estado) {
    this.d = estado.device
    this.formato = estado.formato
    this.uniforme = this.d.createBuffer({ size: 192, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    this.sampler = this.d.createSampler({ magFilter: 'linear', minFilter: 'linear' })
    const module = this.d.createShaderModule({ code: RUNE_WGSL_LAGO })
    this.pipeline = this.d.createRenderPipeline({
      layout: 'auto', vertex: { module, entryPoint: 'nivel' },
      fragment: { module, entryPoint: 'agua', targets: [{ format: this.formato }] },
      depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'less-equal' }
    })
  }

  tamanho (alvo) {
    if (this.alvo === alvo) return
    this.soltarAlvo()
    this.alvo = alvo
    const w = Math.max(1, Math.ceil(alvo.w / 2))
    const h = Math.max(1, Math.ceil(alvo.h / 2))
    this.reflexo = this.d.createTexture({ size: [w, h], format: this.formato, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING })
    this.refProf = this.d.createTexture({ size: [w, h], format: 'depth24plus', usage: GPUTextureUsage.RENDER_ATTACHMENT })
    this.transmissao = this.d.createTexture({ size: [alvo.w, alvo.h], format: this.formato, usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST })
    const recursos = [{ buffer: this.uniforme }, this.reflexo.createView(), this.transmissao.createView(), alvo.prof.createView(), this.sampler]
    this.bind = this.d.createBindGroup({
      layout: this.pipeline.getBindGroupLayout(0), entries: recursos.map((resource, binding) => ({ binding, resource }))
    })
  }

  espelho (C, y) {
    const S = R3D.M.ident()
    S[5] = -1
    S[13] = 2 * y
    return { P: C.P, V: R3D.M.mul(C.V, S), eye: [C.eye[0], 2 * y - C.eye[1], C.eye[2]] }
  }

  desenhar (cmd, alvo, o, C, e, modelo) {
    const m = e.c.mesh
    const a = o.agua || {}
    const u = x => Math.max(0, Math.min(1, Number(x) || 0))
    const dados = new Float32Array(48)
    dados.set(R3D.M.mul(C.P, C.V))
    dados.set(modelo, 16)
    dados.set([...C.eye, o.time ?? performance.now() / 1000], 32)
    const rasa = a.corRasa ? R3D.hex(a.corRasa) : R3D.hex(m.color)
    const cor = R3D.hex(m.color).map((v, i) => v * 0.65 + rasa[i] * 0.35)
    dados.set([...cor, u(m.alpha ?? 0.82)], 36)
    dados.set(R3D.hex(a.corFunda || '#173850'), 40)
    dados.set([u(m.reflexo ?? 0.75), u(m.reflexoOnda ?? a.ondas ?? 0.55), u(m.espumaAgua ?? 0.15), u(a.densidade ?? 0.25)], 44)
    this.d.queue.writeBuffer(this.uniforme, 0, dados)
    cmd.copyTextureToTexture({ texture: alvo.cor }, { texture: this.transmissao }, [alvo.w, alvo.h])
    const passe = cmd.beginRenderPass({
      colorAttachments: [{ view: alvo.cor.createView(), loadOp: 'load', storeOp: 'store' }],
      depthStencilAttachment: { view: alvo.prof.createView(), depthReadOnly: true }
    })
    passe.setPipeline(this.pipeline)
    passe.setBindGroup(0, this.bind)
    passe.draw(6)
    passe.end()
  }

  soltarAlvo () {
    if (!this.alvo) return
    this.reflexo.destroy()
    this.refProf.destroy()
    this.transmissao.destroy()
    this.alvo = null
  }

  liberar () {
    this.soltarAlvo()
    this.uniforme.destroy()
  }
}

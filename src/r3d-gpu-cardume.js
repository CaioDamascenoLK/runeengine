const RUNE_WGSL_CARDUME = `
struct Peixe {
  posFase: vec4f,
  velEscala: vec4f,
}
struct Parametros {
  centroRaio: vec4f,
  destinoQuantidade: vec4f,
  limitesDt: vec4f,
  tempo: vec4f,
  susto: vec4f,
  comida: vec4f,
  origemGrade: vec4f,
}
@group(0) @binding(0) var<uniform> cfg: Parametros;
@group(0) @binding(1) var<storage, read> peixes: array<Peixe>;
@group(0) @binding(2) var<storage, read_write> cabecas: array<atomic<u32>>;
@group(0) @binding(3) var<storage, read_write> seguintes: array<u32>;
@group(0) @binding(4) var<storage, read_write> saida: array<Peixe>;
@group(0) @binding(5) var<storage, read> obstaculos: array<vec4f>;

fn celula(p: vec3f) -> vec3i {
  return vec3i(clamp(floor((p - cfg.origemGrade.xyz) / cfg.tempo.y), vec3f(0), vec3f(15)));
}
fn endereco(p: vec3i) -> u32 {
  return u32(p.x + 16 * p.y + 256 * p.z);
}
@compute @workgroup_size(64)
fn distribuir(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= u32(cfg.destinoQuantidade.w)) { return; }
  let k = endereco(celula(peixes[i].posFase.xyz));
  seguintes[i] = atomicExchange(&cabecas[k], i + 1);
}
fn evitar(p: vec3f, vel: vec3f) -> vec3f {
  let futuro = p + vel * 0.5;
  var f = vec3f(0);
  for (var j = 0u; j < u32(cfg.origemGrade.w); j++) {
    let mi = obstaculos[j * 2u].xyz;
    let ma = obstaculos[j * 2u + 1u].xyz;
    var d = futuro - clamp(futuro, mi, ma);
    if (all(d == vec3f(0))) {
      let margem = min(futuro - mi, ma - futuro);
      let sinal = select(vec3f(0.1), vec3f(-0.1), futuro < (ma + mi) * 0.5);
      if (margem.x <= min(margem.y, margem.z)) { d.x = sinal.x; }
      else if (margem.y <= margem.z) { d.y = sinal.y; }
      else { d.z = sinal.z; }
    }
    let distancia = length(d);
    if (distancia > 0.001 && distancia < cfg.tempo.y) {
      f += d * (6.0 * cfg.limitesDt.z * (1.0 - distancia / cfg.tempo.y) / distancia);
    }
  }
  return f;
}
@compute @workgroup_size(64)
fn nadar(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= u32(cfg.destinoQuantidade.w)) { return; }
  let peixe = peixes[i];
  let p = peixe.posFase.xyz;
  let v = peixe.velEscala.xyz;
  let fase = peixe.posFase.w;
  let cel = celula(p);
  let menor = max(vec3i(0), cel - 1);
  let maior = min(vec3i(15), cel + 1);
  let viz = cfg.tempo.y;
  let sep = cfg.tempo.z;
  var centro = vec3f(0);
  var media = vec3f(0);
  var separar = vec3f(0);
  var n = 0.0;
  for (var z = menor.z; z <= maior.z; z++) {
    for (var y = menor.y; y <= maior.y; y++) {
      for (var x = menor.x; x <= maior.x; x++) {
        var k = atomicLoad(&cabecas[endereco(vec3i(x, y, z))]);
        while (k > 0) {
          let j = k - 1;
          k = seguintes[j];
          if (j == i) { continue; }
          let q = peixes[j];
          let d = q.posFase.xyz - p;
          let d2 = dot(d, d);
          if (d2 > viz * viz) { continue; }
          centro += q.posFase.xyz;
          media += q.velEscala.xyz;
          n += 1.0;
          if (d2 < sep * sep) { separar -= d / max(0.05, d2); }
        }
      }
    }
  }
  let raio = cfg.centroRaio.w;
  let dt = cfg.limitesDt.w;
  let velocidade = cfg.limitesDt.z;
  let fundo = cfg.limitesDt.x;
  let teto = cfg.limitesDt.y;
  var f = (cfg.destinoQuantidade.xyz - p) * vec3f(0.35, 0.5, 0.35);
  if (n > 0) { f += (centro / n - p) * 0.6 + (media / n - v) * 0.9 + separar * 0.35; }
  let paraBorda = p.xz - cfg.centroRaio.xz;
  let dist = length(paraBorda);
  let borda = 0.78 * raio;
  if (dist > borda) {
    let volta = -paraBorda / dist * (dist - borda) * 3.0;
    f += vec3f(volta.x, 0, volta.y);
  }
  f.y += (clamp(p.y + v.y * 0.7, fundo + 0.1, teto - 0.1) - p.y) * 2.0;
  var corre = false;
  let fuga = cfg.tempo.w;
  if (cfg.susto.w > 0 && fuga > 0) {
    let longe = p - cfg.susto.xyz;
    let d = length(longe);
    if (d < fuga) {
      f += longe * (8.0 * velocidade * (1.0 - d / fuga) / max(0.15, d));
      corre = true;
    }
  }
  if (cfg.comida.w > 0 && !corre) {
    let alimento = cfg.comida.xyz - p;
    f += alimento * (4.0 * velocidade / max(0.6, length(alimento)));
  }
  f += evitar(p, v);
  f.y += sin(cfg.tempo.x * 0.7 + fase) * 0.3;
  var vel = (v + f * dt) * vec3f(1, max(0.0, 1.0 - dt * 1.5), 1);
  let sp = max(0.0001, length(vel));
  let cruzeiro = velocidade * abs(peixe.velEscala.w) * (1.0 + sin(cfg.tempo.x * 1.1 + fase) * 0.1);
  vel *= clamp(sp, cruzeiro * 0.55, cruzeiro * select(1.35, 2.4, corre)) / sp;
  var pos = p + vel * dt;
  let radial = pos.xz - cfg.centroRaio.xz;
  if (length(radial) > raio) {
    let n = normalize(radial);
    let v = n * max(0.0, dot(vel.xz, n));
    pos = vec3f(cfg.centroRaio.x + n.x * raio, pos.y, cfg.centroRaio.z + n.y * raio);
    vel -= vec3f(v.x, 0, v.y);
  }
  pos.y = clamp(pos.y, fundo, teto);
  if ((pos.y <= fundo && vel.y < 0) || (pos.y >= teto && vel.y > 0)) { vel.y = 0; }
  saida[i] = Peixe(vec4f(pos, fase), vec4f(vel, peixe.velEscala.w));
}
`

const RUNE_CARDUME_MAX = 4096
const RUNE_CARDUME_GPU = new WeakMap()

class RuneCardumeGPU {
  constructor (device) {
    this.d = device
    const u = GPUBufferUsage
    this.parametros = device.createBuffer({ size: 112, usage: u.UNIFORM | u.COPY_DST })
    this.cabecas = device.createBuffer({ size: 4096 * 4, usage: u.STORAGE | u.COPY_DST })
    this.capacidade = 0
    this.n = 0
    this.atual = 0
    this.capObstaculos = 0
    this.pendente = null
    this.proximaLeitura = 0
    this.encerrado = false
  }

  preparar (n, obstaculos) {
    const u = GPUBufferUsage
    if (n > this.capacidade) {
      const anteriores = this.buffers || []
      const origem = this.peixes
      this.capacidade = 2 ** Math.ceil(Math.log2(n))
      this.dados = new Float32Array(this.capacidade * 8)
      this.entrada = this.d.createBuffer({ size: this.dados.byteLength, usage: u.STORAGE | u.COPY_DST | u.COPY_SRC })
      this.saida = this.d.createBuffer({ size: this.dados.byteLength, usage: u.STORAGE | u.COPY_DST | u.COPY_SRC })
      this.leitura = this.d.createBuffer({ size: this.dados.byteLength, usage: u.MAP_READ | u.COPY_DST })
      this.seguinte = this.d.createBuffer({ size: this.capacidade * 4, usage: u.STORAGE })
      this.buffers = [this.entrada, this.saida, this.leitura, this.seguinte]
      this.binds = null
      this.instancias = null
      this.atual = 0
      if (this.n) {
        const cmd = this.d.createCommandEncoder()
        cmd.copyBufferToBuffer(origem, 0, this.entrada, 0, this.n * 32)
        this.d.queue.submit([cmd.finish()])
      }
      for (const t of anteriores) t.destroy()
    }
    if (Math.max(1, obstaculos) > this.capObstaculos) {
      this.obstaculos?.destroy()
      this.capObstaculos = 2 ** Math.ceil(Math.log2(Math.max(1, obstaculos)))
      this.obstaculos = this.d.createBuffer({ size: this.capObstaculos * 32, usage: u.STORAGE | u.COPY_DST })
      this.binds = null
    }
    if (this.binds) return
    if (!RUNE_CARDUME_GPU.has(this.d)) {
      const layout = this.d.createBindGroupLayout({ entries: ['uniform', 'read-only-storage', 'storage', 'storage', 'storage', 'read-only-storage']
        .map((type, binding) => ({ binding, visibility: GPUShaderStage.COMPUTE, buffer: { type } })) })
      const pipelineLayout = this.d.createPipelineLayout({ bindGroupLayouts: [layout] })
      const module = this.d.createShaderModule({ code: RUNE_WGSL_CARDUME })
      const passes = ['distribuir', 'nadar'].map(entryPoint => this.d.createComputePipeline({ layout: pipelineLayout, compute: { module, entryPoint } }))
      RUNE_CARDUME_GPU.set(this.d, { layout, passes })
    }
    const { layout, passes } = RUNE_CARDUME_GPU.get(this.d)
    this.passes = passes
    this.binds = [[this.entrada, this.saida], [this.saida, this.entrada]].map(([entrada, saida]) => {
      const entries = [this.parametros, entrada, this.cabecas, this.seguinte, saida, this.obstaculos]
        .map((buffer, binding) => ({ binding, resource: { buffer } }))
      return this.d.createBindGroup({ layout, entries })
    })
  }

  get peixes () {
    return this.atual ? this.saida : this.entrada
  }

  passo (e, st, dt, meio) {
    const n = st.peixes.length
    if (!n || !dt || this.encerrado) return
    const passo = Math.min(0.05, dt)
    const c = e.c.cardume
    const raio = Math.max(0.5, Number(c.raio) || 6)
    const vel = Math.max(0.05, Number(c.velocidade) || 1.4)
    const a = Number(c.tamanho) || 0.35
    const t = st.t
    const temAgua = Number.isFinite(meio.nivel)
    const fundo = temAgua ? meio.nivel - Math.max(0.4, Number(c.profundidade) || raio * 0.55) : -1e8
    const teto = temAgua ? meio.nivel - Math.max(0.08, a * 0.29) : 1e8
    const cx = e.x || 0, cz = e.z || 0
    const cy = Math.max(fundo + 0.1, Math.min(teto - 0.1, e.y || 0))
    const w = 0.13 * vel / Math.max(1, raio * 0.3)
    const sinal = alvo => alvo ? [alvo.x || 0, alvo.y || 0, alvo.z || 0, 1] : [0, 0, 0, 0]
    const caixas = meio.obstaculos || []
    this.preparar(n, caixas.length)
    const dados = new Float32Array([
      cx, cy, cz, raio,
      cx + Math.cos(t * w) * raio * 0.55, cy + Math.sin(t * w * 1.7) * raio * 0.12, cz + Math.sin(t * w) * raio * 0.55, n,
      fundo, teto, vel, passo,
      t, Math.max(0.8, raio * 0.25), Math.max(0.25, a * 1.4), c.fugir === false ? 0 : Math.max(0, Number(c.distanciaFuga ?? 3)),
      ...sinal(st.susto || meio.jogador), ...sinal(c.seguirComida && st.comida),
      cx - raio * 2, cy - raio * 2, cz - raio * 2, caixas.length
    ])
    if (n > this.n) {
      st.peixes.slice(this.n).forEach((p, i) => this.dados.set([p.x, p.y, p.z, p.fase, p.vx, p.vy, p.vz, p.cor < 0.5 ? p.k : -p.k], (this.n + i) * 8))
      this.d.queue.writeBuffer(this.peixes, this.n * 32, this.dados.subarray(this.n * 8, n * 8))
    }
    this.n = n
    if (caixas.length) {
      const pontos = caixas.flatMap(b => [b.x[0], b.y[0], b.z[0], 0, b.x[1], b.y[1], b.z[1], 0])
      this.d.queue.writeBuffer(this.obstaculos, 0, new Float32Array(pontos))
    }
    this.d.queue.writeBuffer(this.parametros, 0, dados)
    const cmd = this.d.createCommandEncoder()
    cmd.clearBuffer(this.cabecas)
    for (const pipeline of this.passes) {
      const pass = cmd.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, this.binds[this.atual])
      pass.dispatchWorkgroups(Math.ceil(n / 64))
      pass.end()
    }
    this.atual = 1 - this.atual
    this.d.queue.submit([cmd.finish()])
  }

  sincronizar (st, agora = performance.now()) {
    if (!this.n || this.encerrado || agora < this.proximaLeitura || this.pendente) return this.pendente
    this.proximaLeitura = agora + 250
    const n = this.n
    const leitura = this.leitura
    const cmd = this.d.createCommandEncoder()
    cmd.copyBufferToBuffer(this.peixes, 0, leitura, 0, n * 32)
    this.d.queue.submit([cmd.finish()])
    this.pendente = leitura.mapAsync(GPUMapMode.READ).then(() => {
      const v = new Float32Array(leitura.getMappedRange())
      if (!this.encerrado && this.leitura === leitura && st.peixes.length === n) st.peixes.forEach((p, i) => {
        const j = i * 8
        p.x = v[j]
        p.y = v[j + 1]
        p.z = v[j + 2]
        p.vx = v[j + 4]
        p.vy = v[j + 5]
        p.vz = v[j + 6]
      })
      leitura.unmap()
    }).catch(() => {}).finally(() => { this.pendente = null })
    return this.pendente
  }

  instanciar (cmd, instancias, lote) {
    if (!RUNE_CARDUME_INSTANCIA.has(this.d)) {
      const module = this.d.createShaderModule({ code: RUNE_WGSL_INSTANCIA + RUNE_WGSL_CARDUME_INSTANCIA })
      RUNE_CARDUME_INSTANCIA.set(this.d, this.d.createComputePipeline({ layout: 'auto', compute: { module, entryPoint: 'instanciar' } }))
    }
    const pipeline = RUNE_CARDUME_INSTANCIA.get(this.d)
    if (!this.aparencia) this.aparencia = this.d.createBuffer({ size: 64, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    if (this.instancias !== instancias) {
      this.instancias = instancias
      this.bindsInstancias = [this.entrada, this.saida].map(peixes => this.d.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [peixes, instancias, this.aparencia].map((buffer, binding) => ({ binding, resource: { buffer } }))
      }))
    }
    const [e] = lote.cardume
    const c = e.c.cardume
    const ondula = c.ondular !== false
    const dados = new Float32Array([
      ...R3D.hex(c.cor1 || '#ffb347'), Number(c.brilho) || 0.12,
      ...R3D.hex(c.cor2 || '#7fd4ff'), Math.max(0.05, Number(c.tamanho) || 0.35) * 2,
      e._cd.t, ondula ? 0.55 : 0, lote.inicio, this.n,
      ...lote.g.centro, lote.g.raio
    ])
    this.d.queue.writeBuffer(this.aparencia, 0, dados)
    const pass = cmd.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, this.bindsInstancias[this.atual])
    pass.dispatchWorkgroups(Math.ceil(this.n / 64))
    pass.end()
  }

  liberar () {
    if (this.encerrado) return
    this.encerrado = true
    for (const t of this.buffers || []) t.destroy()
    this.parametros.destroy()
    this.cabecas.destroy()
    this.obstaculos?.destroy()
    this.aparencia?.destroy()
  }
}

const RUNE_CARDUME_INSTANCIA = new WeakMap()
const RUNE_WGSL_CARDUME_INSTANCIA = `
struct Peixe {
  posFase: vec4f,
  velEscala: vec4f,
}
struct Aparencia {
  corBrilho: vec4f,
  corTamanho: vec4f,
  tempoFaixa: vec4f,
  esfera: vec4f,
}
@group(0) @binding(0) var<storage, read> peixes: array<Peixe>;
@group(0) @binding(1) var<storage, read_write> objetos: array<Instancia>;
@group(0) @binding(2) var<uniform> cfg: Aparencia;

@compute @workgroup_size(64)
fn instanciar(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= u32(cfg.tempoFaixa.w)) { return; }
  let p = peixes[i];
  let v = p.velEscala.xyz;
  let k = abs(p.velEscala.w);
  let escala = cfg.corTamanho.w * k;
  let ritmo = sin(cfg.tempoFaixa.x * 9 * k + p.posFase.w) * 0.122173;
  let yaw = select(0.0, atan2(-v.x, -v.z), dot(v.xz, v.xz) > 0) + ritmo;
  let pitch = atan2(v.y, max(0.001, length(v.xz)));
  let cp = cos(pitch);
  let sp = sin(pitch);
  let cy = cos(yaw);
  let sy = sin(yaw);
  let rot = mat3x3f(vec3f(cy, 0, -sy), vec3f(sy * sp, cp, cy * sp), vec3f(sy * cp, -sp, cy * cp));
  let modelo = mat4x4f(vec4f(rot[0] * escala, 0), vec4f(rot[1] * escala, 0), vec4f(rot[2] * escala, 0), vec4f(p.posFase.xyz, 1));
  let cor = select(cfg.corBrilho.xyz, cfg.corTamanho.xyz, p.velEscala.w < 0);
  let centro = (modelo * vec4f(cfg.esfera.xyz, 1)).xyz;
  let onda = cfg.tempoFaixa.y;
  objetos[u32(cfg.tempoFaixa.z) + i] = Instancia(modelo, rot * (1 / escala), vec4f(cor, 0),
    vec4f(cfg.corBrilho.w, 0, 0, 0), vec4f(centro, (cfg.esfera.w + select(0.0, 0.2, onda > 0)) * escala),
    vec4f(1), vec4f(escala, escala, escala, 0), vec4f(1, 0, onda, 0), vec4f(0.012, 0, 0, 0));
}
`

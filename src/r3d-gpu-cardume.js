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
  let cruzeiro = velocidade * peixe.velEscala.w * (1.0 + sin(cfg.tempo.x * 1.1 + fase) * 0.1);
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
    this.capObstaculos = 0
    this.pendente = null
    this.restante = 0
    this.encerrado = false
  }

  preparar (n, obstaculos) {
    const u = GPUBufferUsage
    if (n > this.capacidade) {
      for (const t of this.buffers || []) t.destroy()
      this.capacidade = 2 ** Math.ceil(Math.log2(n))
      this.dados = new Float32Array(this.capacidade * 8)
      this.entrada = this.d.createBuffer({ size: this.dados.byteLength, usage: u.STORAGE | u.COPY_DST })
      this.saida = this.d.createBuffer({ size: this.dados.byteLength, usage: u.STORAGE | u.COPY_SRC })
      this.leitura = this.d.createBuffer({ size: this.dados.byteLength, usage: u.MAP_READ | u.COPY_DST })
      this.seguinte = this.d.createBuffer({ size: this.capacidade * 4, usage: u.STORAGE })
      this.buffers = [this.entrada, this.saida, this.leitura, this.seguinte]
      this.bind = null
    }
    if (Math.max(1, obstaculos) > this.capObstaculos) {
      this.obstaculos?.destroy()
      this.capObstaculos = 2 ** Math.ceil(Math.log2(Math.max(1, obstaculos)))
      this.obstaculos = this.d.createBuffer({ size: this.capObstaculos * 32, usage: u.STORAGE | u.COPY_DST })
      this.bind = null
    }
    if (this.bind) return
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
    const entries = [this.parametros, this.entrada, this.cabecas, this.seguinte, this.saida, this.obstaculos]
      .map((buffer, binding) => ({ binding, resource: { buffer } }))
    this.bind = this.d.createBindGroup({ layout, entries })
  }

  passo (e, st, dt, meio) {
    const n = st.peixes.length
    if (!n || !dt || this.encerrado) return this.pendente
    this.restante = Math.min(0.1, this.restante + dt)
    if (this.pendente) return this.pendente
    const passo = Math.min(0.05, this.restante)
    this.restante -= passo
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
    st.peixes.forEach((p, i) => this.dados.set([p.x, p.y, p.z, p.fase, p.vx, p.vy, p.vz, p.k], i * 8))
    if (caixas.length) {
      const pontos = caixas.flatMap(b => [b.x[0], b.y[0], b.z[0], 0, b.x[1], b.y[1], b.z[1], 0])
      this.d.queue.writeBuffer(this.obstaculos, 0, new Float32Array(pontos))
    }
    this.d.queue.writeBuffer(this.parametros, 0, dados)
    this.d.queue.writeBuffer(this.entrada, 0, this.dados.subarray(0, n * 8))
    const cmd = this.d.createCommandEncoder()
    cmd.clearBuffer(this.cabecas)
    for (const pipeline of this.passes) {
      const pass = cmd.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, this.bind)
      pass.dispatchWorkgroups(Math.ceil(n / 64))
      pass.end()
    }
    cmd.copyBufferToBuffer(this.saida, 0, this.leitura, 0, n * 32)
    this.d.queue.submit([cmd.finish()])
    this.pendente = this.leitura.mapAsync(GPUMapMode.READ).then(() => {
      const v = new Float32Array(this.leitura.getMappedRange())
      if (!this.encerrado && st.peixes.length === n) st.peixes.forEach((p, i) => {
        const j = i * 8
        p.x = v[j]
        p.y = v[j + 1]
        p.z = v[j + 2]
        p.vx = v[j + 4]
        p.vy = v[j + 5]
        p.vz = v[j + 6]
      })
      this.leitura.unmap()
    }).catch(() => {
      this.liberar()
    }).finally(() => { this.pendente = null })
    return this.pendente
  }

  liberar () {
    if (this.encerrado) return
    this.encerrado = true
    for (const t of this.buffers || []) t.destroy()
    this.parametros.destroy()
    this.cabecas.destroy()
    this.obstaculos?.destroy()
  }
}

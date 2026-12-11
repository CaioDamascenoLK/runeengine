const RIGIDEZ_RUNE = {
  pedido: null,
  api: null,
  carregar () {
    if (!this.pedido) this.pedido = this.ler().then(api => {
      this.api = api
      return api
    }).catch(err => {
      console.warn('Rune: não deu pra iniciar a física 3D em WASM. ' + err.message)
      return null
    })
    return this.pedido
  },
  async ler () {
    const fonte = document.getElementById('rune-rapier')
    if (!fonte) return null
    const gzip = Uint8Array.from(atob(fonte.textContent.trim()), c => c.charCodeAt(0))
    const fluxo = new Blob([gzip]).stream().pipeThrough(new DecompressionStream('gzip'))
    const js = await new Response(fluxo).arrayBuffer()
    const url = URL.createObjectURL(new Blob([js], { type: 'text/javascript' }))
    try {
      const lib = await import(url)
      await lib.init()
      return lib
    } finally {
      URL.revokeObjectURL(url)
    }
  }
}

const vetorRigido = (x, y, z) => ({ x, y, z })
const quaternionRigido = ([x, y, z, w]) => ({ x, y, z, w })
const quadroRigido = e => R3D.M.trs(e.x || 0, e.y || 0, e.z || 0, e.rx || 0, e.ry || 0, e.rz || 0, 1, 1, 1)
function giroRigido (m) {
  return quaternionRigido(R3D.SK.mq([m[0], m[4], m[8], m[1], m[5], m[9], m[2], m[6], m[10]]))
}

class FisicaRigida3D {
  constructor (A, gravidade) {
    this.A = A
    this.mundo = new A.World(vetorRigido(0, -gravidade, 0))
    this.passo = 1 / 60
    this.mundo.timestep = this.passo
    this.resto = 0
    this.corpos = new Map()
    this.juntas = new Map()
  }

  liberar () {
    this.mundo.free()
    this.corpos.clear()
    this.juntas.clear()
  }

  dados (e) {
    const c = e.c.rigido3d
    if (c?.on === false || e.pai) return null
    if (!c && !(e.solido && e.c.mesh && !e.c.body && ['cube', 'sphere', 'plane'].includes(e.c.mesh.shape))) return null
    const plano = e.c.mesh?.shape === 'plane'
    const dim = [e.sx, e.sy, e.sz].map(n => Math.max(0.01, Math.abs(n ?? 1) * 0.5))
    if (plano) dim[1] = 0.035
    return {
      tipo: c?.tipo === 'dinamico' && !plano ? 'dinamico' : 'fixo',
      forma: c?.forma || (e.c.mesh?.shape === 'sphere' ? 'esfera' : 'caixa'),
      dim, plano,
      massa: Math.max(0.001, Number(c?.massa) || 1),
      atrito: Math.max(0, Math.min(1, Number(c?.atrito ?? 0.6))),
      quique: Math.max(0, Math.min(1, Number(c?.quique ?? 0.05)))
    }
  }

  criar (e, d, chave) {
    const A = this.A
    const din = d.tipo === 'dinamico'
    const bd = din ? A.RigidBodyDesc.dynamic().setCcdEnabled(true) : A.RigidBodyDesc.fixed()
    const m = quadroRigido(e)
    bd.setTranslation(m[12], m[13], m[14]).setRotation(giroRigido(m))
    const corpo = this.mundo.createRigidBody(bd)
    const [x, y, z] = d.dim
    const raio = Math.min(x, z)
    const col = d.forma === 'esfera' ? A.ColliderDesc.ball(Math.max(x, y, z))
      : d.forma === 'capsula' ? A.ColliderDesc.capsule(Math.max(0, y - raio), raio)
        : A.ColliderDesc.cuboid(x, y, z)
    col.setFriction(d.atrito).setRestitution(d.quique)
    if (din) col.setMass(d.massa)
    if (d.plano) col.setTranslation(0, -y, 0)
    this.mundo.createCollider(col, corpo)
    return { corpo, din, chave, pose: this.pose(e) }
  }

  pose (e) {
    return [e.x || 0, e.y || 0, e.z || 0, e.rx || 0, e.ry || 0, e.rz || 0].join(',')
  }

  tirarJunta (e) {
    const j = this.juntas.get(e)
    if (!j) return
    this.juntas.delete(e)
    if (j.obj.isValid()) this.mundo.removeImpulseJoint(j.obj, true)
  }

  tirarCorpo (e, atual) {
    for (const [a, j] of this.juntas) if (a === e || j.alvo === e) this.tirarJunta(a)
    this.mundo.removeRigidBody(atual.corpo)
    this.corpos.delete(e)
  }

  sincronizar (ents) {
    const ativos = new Set()
    for (const e of ents) {
      if (e._alive === false || e.active === false || e.layer === 'ui') continue
      const d = this.dados(e)
      if (!d) continue
      ativos.add(e)
      const chave = JSON.stringify(d)
      let r = this.corpos.get(e)
      if (r && r.chave !== chave) {
        this.tirarCorpo(e, r)
        r = null
      }
      if (!r) {
        this.corpos.set(e, this.criar(e, d, chave))
      } else if (r.pose !== this.pose(e)) {
        const m = quadroRigido(e)
        r.corpo.setTranslation(vetorRigido(m[12], m[13], m[14]), true)
        r.corpo.setRotation(giroRigido(m), true)
        r.pose = this.pose(e)
      }
    }
    for (const [e, atual] of this.corpos) if (!ativos.has(e)) this.tirarCorpo(e, atual)
    this.sincronizarJuntas()
  }

  sincronizarJuntas () {
    const nomes = new Map(Array.from(this.corpos.keys(), e => [e.name, e]))
    for (const [e, r] of this.corpos) {
      const c = e.c.rigido3d
      const alvo = c && nomes.get(c.alvoJunta)
      const tipo = c?.junta || ''
      const chave = c ? [tipo, c.ancoraX || 0, c.ancoraY || 0, c.ancoraZ || 0].join(',') : ''
      const atual = this.juntas.get(e)
      if (atual && atual.alvo === alvo && atual.chave === chave) continue
      this.tirarJunta(e)
      if (!alvo || alvo === e || !['fixa', 'bola', 'dobradica'].includes(tipo)) continue
      const b = this.corpos.get(alvo)
      if (!r.din && !b.din) continue
      const m = quadroRigido(e)
      const B = R3D.M.inv(quadroRigido(alvo))
      const x = Number(c.ancoraX) || 0, y = Number(c.ancoraY) || 0, z = Number(c.ancoraZ) || 0
      const ponto = R3D.M.xf(m, x, y, z, 1)
      const outro = R3D.M.xf(B, ponto[0], ponto[1], ponto[2], 1)
      const p = vetorRigido(x, y, z), q = vetorRigido(outro[0], outro[1], outro[2])
      const D = this.A.JointData
      const desc = tipo === 'bola' ? D.spherical(p, q)
        : tipo === 'dobradica' ? D.revolute(p, q, vetorRigido(0, 1, 0))
          : D.fixed(p, quaternionRigido([0, 0, 0, 1]), q, giroRigido(R3D.M.mul(B, m)))
      this.juntas.set(e, { chave, alvo, obj: this.mundo.createImpulseJoint(desc, r.corpo, b.corpo, true) })
    }
  }

  atualizar (ents, dt) {
    if (dt <= 0) return
    this.sincronizar(ents)
    this.resto = Math.min(0.1, this.resto + dt)
    while (this.resto >= this.passo) {
      this.mundo.step()
      this.resto -= this.passo
    }
    for (const [e, r] of this.corpos) {
      if (!r.din) continue
      const p = r.corpo.translation()
      const q = r.corpo.rotation()
      const [rx, ry, rz] = R3D.SK.eul([q.x, q.y, q.z, q.w])
      Object.assign(e, { x: p.x, y: p.y, z: p.z, rx, ry, rz })
      r.pose = this.pose(e)
    }
  }
}

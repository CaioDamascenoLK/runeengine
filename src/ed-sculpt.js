const SC_FERR = [
  { id: 'empurrar', nome: 'Empurrar', ic: 'sc_push', k: '1', dica: 'Puxa o barro pra fora. Ctrl afunda.' },
  { id: 'argila', nome: 'Argila', ic: 'sc_clay', k: '2', dica: 'Acumula barro em camadas planas, como argila de verdade. Ctrl raspa.' },
  { id: 'inflar', nome: 'Inflar', ic: 'sc_inflate', k: '3', dica: 'Estufa a área, como um balão. Ctrl esvazia.' },
  { id: 'suavizar', nome: 'Suavizar', ic: 'sc_smooth', k: '4', dica: 'Alisa calombos e arestas. Segure Shift com qualquer pincel pra suavizar.' },
  { id: 'aplainar', nome: 'Aplainar', ic: 'sc_flat', k: '5', dica: 'Achata a área num plano. Ctrl só enche os buracos.' },
  { id: 'pincar', nome: 'Pinçar', ic: 'sc_pinch', k: '6', dica: 'Aperta o barro pro centro do pincel, bom pra afinar dobras. Ctrl abre.' },
  { id: 'vincar', nome: 'Vincar', ic: 'sc_crease', k: '7', dica: 'Corta um vinco fino, bom pra olhos, boca e dobras. Ctrl levanta uma quina.' },
  { id: 'mover', nome: 'Mover', ic: 'sc_grab', k: '8', dica: 'Pega um pedaço e arrasta pra onde quiser. Bom pra mudar a forma toda.' }
]
const SCULPT = {
  on: false,
  id: null,
  tool: 'empurrar',
  raio: 70,
  forca: 0.5,
  dureza: 0.4,
  sim: { x: false, y: false, z: false },
  inv: false,
  wire: false,
  hover: null,
  stroke: null,
  mouse: [0, 0],
  tp: null,
  MAXF: 150000,
  ent () {
    return this.id ? ent(this.id) : null
  },
  geo () {
    const e = this.ent()
    return e && e.c.mesh && e.c.mesh.shape === 'editavel' ? e.c.mesh.geo : null
  },
  esfera (n) {
    const v = []
    const f = []
    const keys = new Map()
    const id = p => {
      const k = p.map(x => Math.round(x * 100000)).join(',')
      let i = keys.get(k)
      if (i === undefined) {
        i = v.length
        v.push(p)
        keys.set(k, i)
      }
      return i
    }
    const at = (a, s, i, j) => {
      const q = [0, 0, 0]
      q[a] = s
      q[(a + 1) % 3] = i / n * 2 - 1
      q[(a + 2) % 3] = j / n * 2 - 1
      const x2 = q[0] * q[0]
      const y2 = q[1] * q[1]
      const z2 = q[2] * q[2]
      return [
        r3n(q[0] * Math.sqrt(1 - y2 / 2 - z2 / 2 + y2 * z2 / 3) * 0.5),
        r3n(q[1] * Math.sqrt(1 - z2 / 2 - x2 / 2 + z2 * x2 / 3) * 0.5),
        r3n(q[2] * Math.sqrt(1 - x2 / 2 - y2 / 2 + x2 * y2 / 3) * 0.5)
      ]
    }
    for (const a of [0, 1, 2]) {
      for (const s of [-1, 1]) {
        const grid = Array.from({ length: n + 1 }, (x, i) => Array.from({ length: n + 1 }, (y, j) => id(at(a, s, i, j))))
        Array.from({ length: n }, (x, i) => Array.from({ length: n }, (y, j) => {
          const q = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]]
          const c = V3.avg(q.map(k => v[k]))
          f.push(V3.dot(R.R3D.polyNormal(v, q), c) < 0 ? q.reverse() : q)
        }))
      }
    }
    return { v, f, ver: 1, esc: true }
  },
  topo (g) {
    const T0 = this.tp
    if (T0 && T0.g === g && T0.nv === g.v.length && T0.nf === g.f.length) return T0
    const adj = g.v.map(() => new Set())
    const vf = g.v.map(() => [])
    g.f.forEach((f, fi) => f.forEach((a, i) => {
      const b = f[(i + 1) % f.length]
      if (a !== b && adj[a] && adj[b]) {
        adj[a].add(b)
        adj[b].add(a)
      }
      if (vf[a]) vf[a].push(fi)
    }))
    this.tp = { g, nv: g.v.length, nf: g.f.length, adj: adj.map(s => Array.from(s)), vf }
    return this.tp
  },
  fnrm (g, f) {
    const V = g.v
    let x = 0
    let y = 0
    let z = 0
    f.forEach((a, i) => {
      const p = V[a]
      const q = V[f[(i + 1) % f.length]]
      x += (p[1] - q[1]) * (p[2] + q[2])
      y += (p[2] - q[2]) * (p[0] + q[0])
      z += (p[0] - q[0]) * (p[1] + q[1])
    })
    return [x, y, z]
  },
  vnorm (g, T, i) {
    const s = [0, 0, 0]
    for (const fi of T.vf[i]) {
      const q = this.fnrm(g, g.f[fi])
      s[0] += q[0]
      s[1] += q[1]
      s[2] += q[2]
    }
    return V3.norm(s)
  },
  fall (t, dur) {
    if (t <= dur) return 1
    const u = (1 - t) / Math.max(1e-6, 1 - dur)
    return u * u * (3 - 2 * u)
  },
  ctxE () {
    const e = this.ent()
    return { e, W: MESHED.W.call({ ent: () => e }) }
  },
  rayL (sx, sy) {
    return MESHED.ray.call({ W: () => MESHED.W.call({ ent: () => this.ent() }) }, sx, sy)
  },
  hit (sx, sy) {
    const g = this.geo()
    const r = g ? this.rayL(sx, sy) : null
    if (!r) return null
    const V = g.v
    const o = r.o
    const d = r.d
    let best = Infinity
    let bf = -1
    let fi = 0
    while (fi < g.f.length) {
      const f = g.f[fi]
      const a = V[f[0]]
      let t = 1
      while (a && t < f.length - 1) {
        const b = V[f[t]]
        const c = V[f[t + 1]]
        if (b && c) {
          const e1x = b[0] - a[0]
          const e1y = b[1] - a[1]
          const e1z = b[2] - a[2]
          const e2x = c[0] - a[0]
          const e2y = c[1] - a[1]
          const e2z = c[2] - a[2]
          const px = d[1] * e2z - d[2] * e2y
          const py = d[2] * e2x - d[0] * e2z
          const pz = d[0] * e2y - d[1] * e2x
          const det = e1x * px + e1y * py + e1z * pz
          if (Math.abs(det) > 1e-14) {
            const tx = o[0] - a[0]
            const ty = o[1] - a[1]
            const tz = o[2] - a[2]
            const u = (tx * px + ty * py + tz * pz) / det
            if (u >= 0 && u <= 1) {
              const qx = ty * e1z - tz * e1y
              const qy = tz * e1x - tx * e1z
              const qz = tx * e1y - ty * e1x
              const v = (d[0] * qx + d[1] * qy + d[2] * qz) / det
              if (v >= 0 && u + v <= 1) {
                const tt = (e2x * qx + e2y * qy + e2z * qz) / det
                if (tt > 1e-6 && tt < best) {
                  best = tt
                  bf = fi
                }
              }
            }
          }
        }
        t++
      }
      fi++
    }
    if (bf < 0) return null
    let n = V3.norm(this.fnrm(g, g.f[bf]))
    if (V3.dot(n, d) > 0) n = V3.mul(n, -1)
    return { p: [o[0] + d[0] * best, o[1] + d[1] * best, o[2] + d[2] * best], n, fi: bf }
  },
  rLocal (p) {
    const { e, W } = this.ctxE()
    const sc = [e.sx, e.sy, e.sz].map(x => Math.abs(x === undefined ? 1 : Number(x) || 1))
    return this.raio * MESHED.wpp(MESHED.toW(p, W)) / Math.max(1e-6, (sc[0] + sc[1] + sc[2]) / 3)
  },
  mirrors () {
    const out = []
    for (const sx of this.sim.x ? [1, -1] : [1]) for (const sy of this.sim.y ? [1, -1] : [1]) for (const sz of this.sim.z ? [1, -1] : [1]) out.push([sx, sy, sz])
    return out
  },
  region (g, T, c, R, nh) {
    const R2 = R * R
    const dur = this.dureza * 0.85
    const idx = []
    const w = []
    const vn = []
    g.v.forEach((p, i) => {
      const dx = p[0] - c[0]
      const dy = p[1] - c[1]
      const dz = p[2] - c[2]
      const d2 = dx * dx + dy * dy + dz * dz
      if (d2 >= R2) return
      const q = this.vnorm(g, T, i)
      if (nh && V3.dot(q, nh) < 0.05) return
      idx.push(i)
      w.push(this.fall(Math.sqrt(d2) / R, dur))
      vn.push(q)
    })
    return { idx, w, vn }
  },
  dab (S, c, nh, R) {
    const g = S.g
    const T = S.T
    const V = g.v
    const { idx, w, vn } = this.region(g, T, c, R, nh)
    if (!idx.length) return
    for (const i of idx) S.touched.add(i)
    const s = this.forca * S.pres * (S.inv ? -1 : 1)
    const tool = S.tool
    let n = [0, 0, 0]
    let wsum = 0
    const p0 = [0, 0, 0]
    idx.forEach((i, k) => {
      n = V3.add(n, V3.mul(vn[k], w[k]))
      p0[0] += V[i][0] * w[k]
      p0[1] += V[i][1] * w[k]
      p0[2] += V[i][2] * w[k]
      wsum += w[k]
    })
    n = V3.len(n) < 1e-6 ? nh : V3.norm(n)
    const C = [p0[0] / wsum, p0[1] / wsum, p0[2] / wsum]
    if (tool === 'empurrar') idx.forEach((i, k) => {
      V[i] = V3.add(V[i], V3.mul(n, R * 0.035 * s * w[k]))
    })
    else if (tool === 'inflar') idx.forEach((i, k) => {
      V[i] = V3.add(V[i], V3.mul(vn[k], R * 0.035 * s * w[k]))
    })
    else if (tool === 'suavizar') {
      const k0 = Math.min(1, Math.abs(s) * 0.6)
      const tg = idx.map(i => {
        const l = T.adj[i]
        return l.length ? V3.avg(l.map(j => V[j])) : V[i]
      })
      idx.forEach((i, k) => {
        V[i] = V3.lerp(V[i], tg[k], k0 * w[k])
      })
    } else if (tool === 'aplainar') idx.forEach((i, k) => {
      const dist = V3.dot(V3.sub(V[i], C), n)
      if (s < 0 && dist > 0) return
      V[i] = V3.sub(V[i], V3.mul(n, dist * Math.min(1, Math.abs(s) * 0.6) * w[k]))
    })
    else if (tool === 'argila') {
      const q = V3.add(C, V3.mul(n, R * 0.05 * s))
      idx.forEach((i, k) => {
        const dist = V3.dot(V3.sub(V[i], q), n)
        if (s < 0 && dist < 0) return
        V[i] = V3.sub(V[i], V3.mul(n, dist * 0.35 * w[k]))
      })
    } else if (tool === 'pincar' || tool === 'vincar') {
      const dent = tool === 'vincar' ? R * 0.03 * s : 0
      idx.forEach((i, k) => {
        let d = V3.sub(c, V[i])
        d = V3.sub(d, V3.mul(n, V3.dot(d, n)))
        V[i] = V3.sub(V3.add(V[i], V3.mul(d, 0.2 * s * w[k])), V3.mul(n, dent * w[k]))
      })
    }
  },
  passo (S, p, n) {
    const R = this.rLocal(p)
    for (const m of this.mirrors()) {
      const c = [p[0] * m[0], p[1] * m[1], p[2] * m[2]]
      const same = m[0] === 1 && m[1] === 1 && m[2] === 1
      if (!same && V3.len(V3.sub(c, p)) < R * 0.08) continue
      this.dab(S, c, same ? n : [n[0] * m[0], n[1] * m[1], n[2] * m[2]], R)
    }
  },
  grabIni (S, h0, sx, sy) {
    const R = this.rLocal(h0.p)
    const g = S.g
    const groups = []
    for (const m of this.mirrors()) {
      const c = [h0.p[0] * m[0], h0.p[1] * m[1], h0.p[2] * m[2]]
      const nh = [h0.n[0] * m[0], h0.n[1] * m[1], h0.n[2] * m[2]]
      const { idx, w } = this.region(g, S.T, c, R, nh)
      idx.forEach(i => S.touched.add(i))
      groups.push({ m, idx, w, orig: idx.map(i => g.v[i].slice()) })
    }
    S.grab = { groups, m0: [sx, sy], c: h0.p.slice() }
  },
  grabMove (S, sx, sy) {
    const G = S.grab
    const g = S.g
    const { W } = this.ctxE()
    const eye = VIEW.eye()
    const fw = V3.norm(V3.sub(VIEW.cam3().t, eye))
    const rt = V3.norm(V3.cross(fw, [0, 1, 0]))
    const up = V3.cross(rt, fw)
    const wpp = MESHED.wpp(MESHED.toW(G.c, W))
    const wd = V3.add(V3.mul(rt, (sx - G.m0[0]) * wpp), V3.mul(up, -(sy - G.m0[1]) * wpp))
    const iv = R.R3D.M.inv(W)
    const ld = R.R3D.M.xf(iv, wd[0], wd[1], wd[2], 0)
    const dl = [ld[0], ld[1], ld[2]]
    for (const gr of G.groups) {
      const dm = [dl[0] * gr.m[0], dl[1] * gr.m[1], dl[2] * gr.m[2]]
      gr.idx.forEach((i, k) => {
        g.v[i] = V3.add(gr.orig[k], V3.mul(dm, gr.w[k]))
      })
    }
  },
  lanca (g) {
    g.ver = (g.ver || 0) + 1
    VIEW.dirty = true
  },
  down (ev, sx, sy) {
    this.mouse = [sx, sy]
    if (ev.button !== 0 || ev.altKey) return false
    const g = this.geo()
    if (!g) return true
    if (g.f.length > this.MAXF || !g.v.length) return true
    const h0 = this.hit(sx, sy)
    if (!h0) return true
    mark()
    const tool = ev.shiftKey && this.tool !== 'mover' ? 'suavizar' : this.tool
    const inv = (ev.ctrlKey || ev.metaKey) !== this.inv
    const pres = ev.pointerType === 'pen' && ev.pressure > 0 ? Math.min(1, ev.pressure * 1.4) : 1
    const S = { tool, inv, pres, g, T: this.topo(g), lastP: h0.p, nh: h0.n, touched: new Set() }
    this.stroke = S
    this.hover = h0
    if (tool === 'mover') this.grabIni(S, h0, sx, sy)
    else this.passo(S, h0.p, h0.n)
    this.lanca(g)
    return true
  },
  move (sx, sy, ev) {
    this.mouse = [sx, sy]
    const S = this.stroke
    if (!S) {
      this.hover = this.hit(sx, sy)
      VIEW.dirty = true
      return false
    }
    if (ev && ev.pointerType === 'pen' && ev.pressure > 0) S.pres = Math.min(1, ev.pressure * 1.4)
    if (S.grab) {
      this.grabMove(S, sx, sy)
      this.lanca(S.g)
      return true
    }
    const h0 = this.hit(sx, sy)
    this.hover = h0
    VIEW.dirty = true
    if (!h0) {
      S.lastP = null
      return true
    }
    const R = this.rLocal(h0.p)
    const step = Math.max(1e-5, R * 0.14)
    if (!S.lastP) {
      S.lastP = h0.p
      S.nh = h0.n
      this.passo(S, h0.p, h0.n)
      this.lanca(S.g)
      return true
    }
    const dv = V3.sub(h0.p, S.lastP)
    const dist = V3.len(dv)
    if (dist > R * 5) {
      S.lastP = h0.p
      S.nh = h0.n
      return true
    }
    const n = Math.min(30, Math.floor(dist / step))
    if (n < 1) return true
    const dir = V3.mul(dv, 1 / dist)
    Array.from({ length: n }).forEach(() => {
      S.lastP = V3.add(S.lastP, V3.mul(dir, step))
      this.passo(S, S.lastP, h0.n)
    })
    S.nh = h0.n
    this.lanca(S.g)
    return true
  },
  up () {
    const S = this.stroke
    if (!S) return false
    this.stroke = null
    const g = S.g
    S.touched.forEach(i => {
      const p = g.v[i]
      if (p) g.v[i] = [r3n(p[0]), r3n(p[1]), r3n(p[2])]
    })
    this.lanca(g)
    touch()
    refresh('insp')
    return true
  },
  enter (e) {
    if (PAINT.on) PAINT.exit()
    if (TERR.on) TERR.exit()
    if (MESHED.on) MESHED.exit()
    if (!MESHED.can(e)) {
      toast(T('Escolha um objeto 3D com malha (cubo, esfera, cilindro…) pra esculpir.'), 'err')
      return
    }
    const m = e.c.mesh
    mark()
    if (m.shape !== 'editavel' || !m.geo) {
      m.geo = R.R3D.primGeo(m.shape)
      m.shape = 'editavel'
    }
    if (Number(m.arred) > 0) {
      const res = R.R3D.bevelGeo(m.geo, R.R3D.sharpEdges(m.geo, 30), Number(m.arred), Math.round(Number(m.arredSeg) || 3), PAINT.sc(e))
      if (res.n) m.geo = { v: res.v, f: res.f, ver: (m.geo.ver || 0) + 1 }
      m.arred = 0
    }
    const g = m.geo
    if (!g.esc) {
      g.esc = true
      m.suave = 'tudo'
      if (m.estilo === undefined || m.estilo === 'cartoon') m.estilo = 'suave'
      m.outline = 0
    }
    this.id = e.id
    let n = 0
    UNDO.trava = true
    try {
      while (g.f.length < 1500 && n < 4) {
        this.dividir(true)
        n++
      }
    } finally {
      UNDO.trava = false
    }
    if (n) toast(T('A malha foi dividida pra dar pra esculpir (agora com') + ' ' + g.f.length + ' ' + T('faces).'), 'ok', 4500)
    this.on = true
    this.stroke = null
    this.hover = null
    this.bar(true)
    touch()
    VIEW.dirty = true
    refresh('insp')
  },
  exit () {
    if (!this.on) return
    this.stroke = null
    this.on = false
    this.id = null
    this.bar(false)
    VIEW.dirty = true
    refresh('insp')
  },
  dividir (quieto) {
    const g = this.geo()
    if (!g) return
    if (g.f.length * 4 > this.MAXF) {
      toast(T('A malha já está bem detalhada (limite de 150 mil faces).'), 'err')
      return
    }
    const old = g.v.length
    const pm = MESHED.mode
    const pid = MESHED.id
    MESHED.id = this.id
    MESHED.mode = 'face'
    MESHED.selF = new Set(g.f.map((x, i) => i))
    MESHED.subdivide()
    MESHED.clearSel()
    MESHED.mode = pm
    MESHED.id = pid
    this.tp = null
    const T0 = this.topo(g)
    const tg = []
    g.v.forEach((p, i) => {
      if (i < old || !T0.adj[i].length) return
      tg.push([i, V3.avg(T0.adj[i].map(j => g.v[j]))])
    })
    for (const [i, q] of tg) g.v[i] = V3.lerp(g.v[i], q, 0.5).map(r3n)
    this.lanca(g)
    if (!quieto) {
      touch()
      refresh('insp')
      this.bar(true)
    }
  },
  alisar () {
    const g = this.geo()
    if (!g) return
    mark()
    const T0 = this.topo(g)
    const tg = g.v.map((p, i) => T0.adj[i].length ? V3.lerp(p, V3.avg(T0.adj[i].map(j => g.v[j])), 0.5) : p)
    g.v = tg.map(p => p.map(r3n))
    this.lanca(g)
    touch()
  },
  setTool (t) {
    this.tool = t
    this.bar(true)
    refresh('insp')
    VIEW.dirty = true
  },
  setRaio (v) {
    this.raio = Math.max(8, Math.min(400, Math.round(v)))
    this.syncNum()
    VIEW.dirty = true
  },
  setForca (v) {
    this.forca = Math.max(0.05, Math.min(1, Math.round(v * 100) / 100))
    this.syncNum()
    VIEW.dirty = true
  },
  setDureza (v) {
    this.dureza = Math.max(0, Math.min(1, Math.round(v * 100) / 100))
    this.syncNum()
    VIEW.dirty = true
  },
  syncNum () {
    for (const el of document.querySelectorAll('[data-sc]')) {
      const k = el.getAttribute('data-sc')
      const v = k === 'raio' ? this.raio : k === 'forca' ? this.forca : this.dureza
      if (Number(el.value) !== v) {
        el.value = String(v)
        rangeFill(el)
      }
    }
  },
  toggleSim (a) {
    this.sim[a] = !this.sim[a]
    this.bar(true)
    refresh('insp')
    VIEW.dirty = true
  },
  toggleInv () {
    this.inv = !this.inv
    this.bar(true)
    refresh('insp')
    VIEW.dirty = true
  },
  toggleWire () {
    this.wire = !this.wire
    this.bar(true)
    refresh('insp')
    VIEW.dirty = true
  },
  suavidade (m) {
    const e = this.ent()
    if (!e) return
    mark()
    e.c.mesh.suave = m
    touch()
    refresh('insp')
    VIEW.dirty = true
  },
  key (ev) {
    const k = ev.key
    const lk = k.length === 1 ? k.toLowerCase() : k
    const mod = ev.ctrlKey || ev.metaKey
    if (mod) return false
    const f = SC_FERR.find(x => x.k === k)
    if (f) this.setTool(f.id)
    else if (k === 'Tab' || k === 'Escape') this.exit()
    else if (k === '[') this.setRaio(this.raio / 1.15)
    else if (k === ']') this.setRaio(this.raio * 1.15)
    else if (k === '{') this.setForca(this.forca - 0.1)
    else if (k === '}') this.setForca(this.forca + 0.1)
    else if (lk === 'x' || lk === 'y' || lk === 'z') this.toggleSim(lk)
    else if (lk === 'i') this.toggleInv()
    else if (lk === 'm') this.toggleWire()
    else if (lk === 'w') this.dividir()
    else if (lk === 'f') VIEW.focus()
    else return false
    return true
  },
  wheel (ev) {
    if (!ev.shiftKey) return false
    this.setRaio(this.raio * (ev.deltaY < 0 ? 1.1 : 0.9))
    return true
  },
  draw (g) {
    const e = this.ent()
    const geo = this.geo()
    if (!e || !geo || ED.sel !== this.id || scene().mode !== '3d') {
      if (this.on) this.exit()
      return
    }
    const { W } = this.ctxE()
    if (this.wire && geo.f.length < 30000) {
      const S = geo.v.map(p => MESHED.scr(p, W))
      g.strokeStyle = 'rgba(20,12,40,0.38)'
      g.lineWidth = 1
      g.beginPath()
      geo.f.forEach(f => {
        let a = 0
        let ok = true
        f.forEach((k, i) => {
          const p = S[k]
          const q = S[f[(i + 1) % f.length]]
          if (!p || !q) {
            ok = false
            return
          }
          a += p[0] * q[1] - q[0] * p[1]
        })
        if (!ok || a > 0) return
        f.forEach((k, i) => i ? g.lineTo(S[k][0], S[k][1]) : g.moveTo(S[k][0], S[k][1]))
        g.closePath()
      })
      g.stroke()
    }
    const h0 = this.hover
    const S0 = this.stroke
    const inv = S0 ? S0.inv : this.inv
    if (h0) {
      const ms = this.mirrors()
      for (const m of ms) {
        const c = [h0.p[0] * m[0], h0.p[1] * m[1], h0.p[2] * m[2]]
        const s = MESHED.scr(c, W)
        if (!s) continue
        const main = m[0] === 1 && m[1] === 1 && m[2] === 1
        const r = this.raio
        g.lineWidth = 3
        g.strokeStyle = 'rgba(10,8,20,0.7)'
        g.setLineDash([])
        g.beginPath()
        g.arc(s[0], s[1], r, 0, Math.PI * 2)
        g.stroke()
        g.lineWidth = 1.4
        g.strokeStyle = inv ? '#6fd6ff' : '#ff9a3c'
        g.setLineDash(main ? [] : [5, 4])
        g.beginPath()
        g.arc(s[0], s[1], r, 0, Math.PI * 2)
        g.stroke()
        g.setLineDash([])
        if (main) {
          g.lineWidth = 1
          g.strokeStyle = inv ? 'rgba(111,214,255,0.6)' : 'rgba(255,154,60,0.6)'
          g.beginPath()
          g.arc(s[0], s[1], r * this.dureza * 0.85, 0, Math.PI * 2)
          g.stroke()
          g.fillStyle = inv ? '#6fd6ff' : '#ff9a3c'
          g.beginPath()
          g.arc(s[0], s[1], 2, 0, Math.PI * 2)
          g.fill()
        }
      }
    }
    const f = SC_FERR.find(x => x.id === (S0 ? S0.tool : this.tool))
    const sim = ['x', 'y', 'z'].filter(a => this.sim[a]).map(a => a.toUpperCase()).join('')
    const txt = `${T('Esculpindo')} · ${T(f.nome)}${inv ? ' (' + T('invertido') + ')' : ''} · ${T('tamanho')} ${Math.round(this.raio)} · ${T('força')} ${Math.round(this.forca * 100)}%${sim ? ' · ' + T('simetria') + ' ' + sim : ''} · ${geo.f.length} ${T('faces')} · ${T('[ ] tamanho · Ctrl inverte · Shift suaviza · Tab sai')}`
    g.font = '600 12px Inter, system-ui, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'bottom'
    const tw = Math.min(VIEW.w - 24, g.measureText(txt).width)
    g.fillStyle = 'rgba(12,9,21,0.84)'
    g.beginPath()
    if (g.roundRect) g.roundRect(VIEW.w / 2 - tw / 2 - 12, VIEW.h - 60, tw + 24, 26, 7)
    else g.rect(VIEW.w / 2 - tw / 2 - 12, VIEW.h - 60, tw + 24, 26)
    g.fill()
    g.fillStyle = '#ece7ff'
    g.fillText(txt, VIEW.w / 2, VIEW.h - 40, VIEW.w - 30)
  },
  rng (attr, min, max, step, val, fn, title) {
    const r = h('input', { type: 'range', class: 'prng', min, max, step, value: val, title: T(title), 'data-sc': attr })
    r.oninput = () => fn(Number(r.value))
    return r
  },
  bar (show) {
    let b = $('#sculptBar')
    if (!show) {
      if (b) b.remove()
      return
    }
    if (!b) {
      b = h('div', { id: 'sculptBar', class: 'mesh-bar sculpt-bar' })
      $('#c2').parentElement.append(b)
    }
    b.innerHTML = ''
    const btn = (icon, label, key, fn, on, dica) => h('button', { class: 'bsm' + (on ? ' on' : '') + (icon === 'sym' ? ' keep' : ''), title: (dica ? T(dica) + ' ' : '') + (key ? `(${key})` : ''), onclick: fn, 'data-sk': key || label }, ic(icon), h('span', null, T(label)))
    b.append(
      h('b', { class: 'mb-t' }, T('Escultura')),
      ...SC_FERR.map(f => btn(f.ic, f.nome, f.k, () => this.setTool(f.id), this.tool === f.id, f.dica)),
      h('i', { class: 'sep' }),
      h('label', { class: 'plbl' }, T('Tamanho')),
      this.rng('raio', 8, 300, 1, this.raio, v => this.setRaio(v), 'Tamanho do pincel ([ e ])'),
      h('label', { class: 'plbl' }, T('Força')),
      this.rng('forca', 0.05, 1, 0.05, this.forca, v => this.setForca(v), 'Força do pincel'),
      h('i', { class: 'sep' }),
      btn('sym', 'X', 'X', () => this.toggleSim('x'), this.sim.x, 'Simetria no eixo X (esquerda e direita)'),
      btn('sym', 'Y', 'Y', () => this.toggleSim('y'), this.sim.y, 'Simetria no eixo Y (em cima e embaixo)'),
      btn('sym', 'Z', 'Z', () => this.toggleSim('z'), this.sim.z, 'Simetria no eixo Z (frente e trás)'),
      btn('wire', 'Malha', 'M', () => this.toggleWire(), this.wire, 'Mostra a malha por cima'),
      h('i', { class: 'sep' }),
      btn('grid', 'Dividir', 'W', () => this.dividir(), false, 'Divide cada face em quatro: mais detalhe pra esculpir'),
      btn('cube', 'Modelar', 'Tab', () => {
        const e = this.ent()
        this.exit()
        MESHED.enter(e)
      }, false, 'Voltar pra modelagem de vértices'),
      btn('pencil', 'Pintar', 'P', () => {
        const e = this.ent()
        this.exit()
        PAINT.enter(e)
      }),
      btn('x', 'Sair', 'Esc', () => this.exit()))
  },
  inspector (box, e) {
    const geo = this.geo()
    if (!geo) return
    const f0 = SC_FERR.find(x => x.id === this.tool)
    const grid = h('div', { class: 'sc-tools' }, SC_FERR.map(f => h('button', { class: 'sc-t' + (this.tool === f.id ? ' on' : ''), title: T(f.dica), onclick: () => this.setTool(f.id), 'data-st': f.id }, ic(f.ic), h('span', null, T(f.nome)), h('kbd', null, f.k))))
    const chip = (label, on, fn, title) => h('button', { class: 'chip' + (on ? ' on' : ''), title: T(title), onclick: fn }, T(label))
    const suave = e.c.mesh.suave || 'auto'
    const rows = [
      grid,
      h('div', { class: 'hint' }, T(f0.dica)),
      INSP.row('Tamanho', this.rng('raio', 8, 300, 1, this.raio, v => this.setRaio(v), 'Tamanho do pincel ([ e ])')),
      INSP.row('Força', this.rng('forca', 0.05, 1, 0.05, this.forca, v => this.setForca(v), 'Força do pincel')),
      INSP.row('Dureza', this.rng('dureza', 0, 1, 0.05, this.dureza, v => this.setDureza(v), 'Dureza da borda: baixa deixa o pincel mais macio')),
      INSP.row('Simetria', h('div', { class: 'chips' }, chip('X', this.sim.x, () => this.toggleSim('x'), 'Espelha a pincelada entre esquerda e direita'), chip('Y', this.sim.y, () => this.toggleSim('y'), 'Espelha entre em cima e embaixo'), chip('Z', this.sim.z, () => this.toggleSim('z'), 'Espelha entre frente e trás'))),
      INSP.row('Pincel', h('div', { class: 'chips' }, chip('Inverter', this.inv, () => this.toggleInv(), 'Faz o contrário (afunda em vez de puxar). Ctrl faz o mesmo na hora.'), chip('Mostrar malha', this.wire, () => this.toggleWire(), 'Linhas da malha por cima do barro'))),
      INSP.row('Sombreado', h('div', { class: 'chips' }, chip('Liso', suave === 'tudo', () => this.suavidade('tudo'), 'Barro liso, sem quinas'), chip('Facetado', suave === 'facetado', () => this.suavidade('facetado'), 'Mostra cada face, bom pra ver a malha'))),
      INSP.row('Malha', h('span', null, `${MESHED.count(geo.v.length, 'vértice', 'vértices')} · ${MESHED.count(geo.f.length, 'face', 'faces')}`)),
      h('div', { class: 'sc-acts' },
        h('button', { class: 'bsm', title: T('Divide cada face em quatro: mais detalhe pra esculpir (W)'), onclick: () => this.dividir() }, ic('grid'), h('span', null, T('Dividir malha'))),
        h('button', { class: 'bsm', title: T('Alisa a malha toda, tirando os calombos'), onclick: () => this.alisar() }, ic('sc_smooth'), h('span', null, T('Alisar tudo')))),
      h('div', { class: 'sc-acts' },
        h('button', { class: 'bsm', onclick: () => {
          this.exit()
          MESHED.enter(e)
        } }, ic('cube'), h('span', null, T('Modelar vértices'))),
        h('button', { class: 'bsm', onclick: () => {
          this.exit()
          PAINT.enter(e)
        } }, ic('pencil'), h('span', null, T('Pintar')))),
      h('button', { class: 'bsm', style: { marginTop: '6px' }, onclick: () => this.exit() }, ic('x'), h('span', null, T('Sair da escultura (Esc)')))
    ]
    box.append(INSP.sec('mesh:sculpt', T('Escultura') + ': ' + e.name, 'sculpt', '#d9925a', rows))
  }
}

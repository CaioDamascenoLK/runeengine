const V3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]),
  norm: a => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1
    return [a[0] / l, a[1] / l, a[2] / l]
  },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  avg: list => {
    const s = [0, 0, 0]
    for (const p of list) {
      s[0] += p[0]
      s[1] += p[1]
      s[2] += p[2]
    }
    const n = list.length || 1
    return [s[0] / n, s[1] / n, s[2] / n]
  }
}
const r3n = v => Math.round(v * 10000) / 10000
const ekey = (a, b) => a < b ? a + ':' + b : b + ':' + a
const MESHED = {
  on: false,
  id: null,
  mode: 'face',
  selF: new Set(),
  selV: new Set(),
  selE: new Set(),
  op: null,
  mouse: [0, 0],
  ent () {
    return this.id ? ent(this.id) : null
  },
  geo () {
    const e = this.ent()
    return e && e.c.mesh && e.c.mesh.shape === 'editavel' ? e.c.mesh.geo : null
  },
  can (e) {
    return !!(e && e.c.mesh && e.c.mesh.shape !== 'model' && e.c.mesh.shape !== 'terreno' && scene().mode === '3d')
  },
  enter (e) {
    if (PAINT.on) PAINT.exit()
    if (SCULPT.on) SCULPT.exit()
    if (TERR.on) TERR.exit()
    if (!this.can(e)) {
      toast(T('Escolha um objeto 3D com malha (cubo, plano, cilindro…) pra modelar.'), 'err')
      return
    }
    const m = e.c.mesh
    if (m.shape !== 'editavel' || !m.geo) {
      mark()
      m.geo = R.R3D.primGeo(m.shape)
      m.shape = 'editavel'
      touch()
    }
    this.on = true
    this.id = e.id
    this.op = null
    this.clearSel()
    this.bar(true)
    VIEW.dirty = true
    refresh('insp')
  },
  exit () {
    if (this.op) this.cancel()
    this.on = false
    this.id = null
    this.bar(false)
    VIEW.dirty = true
    refresh('insp')
  },
  uv (g) {
    if (!Array.isArray(g.fu)) return null
    if (g.fu.length !== g.f.length || !Array.isArray(g.fch) || g.fch.length !== g.f.length) {
      delete g.fu
      delete g.fch
      delete g.ch
      return null
    }
    return g.fu
  },
  addUV (g, uv, ch) {
    if (!g.fu) return
    g.fu.push(uv.map(q => q.slice()))
    g.fch.push(ch)
  },
  clearSel () {
    this.selF.clear()
    this.selV.clear()
    this.selE.clear()
  },
  topo () {
    const g = this.geo()
    if (!g) return null
    const T0 = this.tp
    if (T0 && T0.g === g && T0.ver === g.ver && T0.nf === g.f.length) return T0
    const edges = new Map()
    const ve = new Map()
    g.f.forEach((f, fi) => f.forEach((a, i) => {
      const b = f[(i + 1) % f.length]
      if (a === b) return
      const k = ekey(a, b)
      let e = edges.get(k)
      if (!e) {
        e = { k, a: Math.min(a, b), b: Math.max(a, b), f: [] }
        edges.set(k, e)
        for (const v of [a, b]) {
          const l = ve.get(v)
          if (l) l.push(k)
          else ve.set(v, [k])
        }
      }
      e.f.push(fi)
    }))
    this.tp = { g, ver: g.ver, nf: g.f.length, edges, ve }
    return this.tp
  },
  edgesSel () {
    const g = this.geo()
    const T = this.topo()
    if (!g || !T) return []
    if (this.mode === 'edge') return Array.from(this.selE).filter(k => T.edges.has(k))
    if (this.mode === 'vert') return Array.from(T.edges.values()).filter(e => this.selV.has(e.a) && this.selV.has(e.b)).map(e => e.k)
    const out = new Set()
    for (const fi of this.selF) if (g.f[fi]) g.f[fi].forEach((a, i, f) => out.add(ekey(a, f[(i + 1) % f.length])))
    return Array.from(out)
  },
  bump () {
    const g = this.geo()
    if (!g) return
    g.ver = (g.ver || 0) + 1
    VIEW.dirty = true
  },
  W () {
    const e = this.ent()
    return R.R3D.M.trs(e.x || 0, e.y || 0, e.z || 0, e.rx || 0, e.ry || 0, e.rz || 0, e.sx === undefined ? 1 : e.sx, e.sy === undefined ? 1 : e.sy, e.sz === undefined ? 1 : e.sz)
  },
  toW (p, W) {
    const r = R.R3D.M.xf(W || this.W(), p[0], p[1], p[2], 1)
    return [r[0], r[1], r[2]]
  },
  scr (p, W) {
    const w = this.toW(p, W)
    return VIEW.proj(w[0], w[1], w[2])
  },
  verts () {
    const g = this.geo()
    if (!g) return new Set()
    const n = g.v.length
    if (this.mode === 'vert') return new Set(Array.from(this.selV).filter(i => i < n))
    const s = new Set()
    if (this.mode === 'edge') {
      for (const k of this.selE) for (const v of k.split(':')) if (Number(v) < n) s.add(Number(v))
      return s
    }
    for (const fi of this.selF) if (g.f[fi]) for (const k of g.f[fi]) s.add(k)
    return s
  },
  faces () {
    const g = this.geo()
    if (!g) return []
    if (this.mode === 'face') return Array.from(this.selF).filter(i => g.f[i])
    if (this.mode === 'edge') return g.f.map((f, i) => [f, i]).filter(([f]) => f.every((a, j) => this.selE.has(ekey(a, f[(j + 1) % f.length])))).map(x => x[1])
    return g.f.map((f, i) => [f, i]).filter(([f]) => f.every(k => this.selV.has(k))).map(x => x[1])
  },
  ray (sx, sy) {
    const r = VIEW.r3.ray(sx * VIEW.dpr, sy * VIEW.dpr)
    if (!r) return null
    const inv = R.R3D.M.inv(this.W())
    const o = R.R3D.M.xf(inv, r.o[0], r.o[1], r.o[2], 1)
    const d = R.R3D.M.xf(inv, r.d[0], r.d[1], r.d[2], 0)
    return { o: [o[0], o[1], o[2]], d: [d[0], d[1], d[2]] }
  },
  pickFace (sx, sy) {
    const g = this.geo()
    const r = this.ray(sx, sy)
    if (!g || !r) return -1
    let best = -1
    let bt = Infinity
    g.f.forEach((f, fi) => {
      f.slice(1, -1).forEach((x, i) => {
        const a = g.v[f[0]]
        const b = g.v[f[i + 1]]
        const c = g.v[f[i + 2]]
        if (!a || !b || !c) return
        const e1 = V3.sub(b, a)
        const e2 = V3.sub(c, a)
        const p = V3.cross(r.d, e2)
        const det = V3.dot(e1, p)
        if (Math.abs(det) < 1e-12) return
        const t0 = V3.sub(r.o, a)
        const u = V3.dot(t0, p) / det
        if (u < 0 || u > 1) return
        const q = V3.cross(t0, e1)
        const v = V3.dot(r.d, q) / det
        if (v < 0 || u + v > 1) return
        const t = V3.dot(e2, q) / det
        if (t > 1e-6 && t < bt) {
          bt = t
          best = fi
        }
      })
    })
    return best
  },
  seenV (i) {
    const L = this.lv
    const g = this.geo()
    return !L || L.g !== g || L.ver !== g.ver || L.vis[i] !== false
  },
  pickVert (sx, sy) {
    const g = this.geo()
    if (!g) return -1
    const W = this.W()
    let best = -1
    let bs = Infinity
    g.v.forEach((p, i) => {
      const s = this.scr(p, W)
      if (!s) return
      const d = Math.hypot(s[0] - sx, s[1] - sy)
      if (d > 14) return
      const sc = d + (this.seenV(i) ? 0 : 30)
      if (sc < bs) {
        bs = sc
        best = i
      }
    })
    return best
  },
  pickEdge (sx, sy) {
    const g = this.geo()
    const T = this.topo()
    if (!g || !T) return null
    const W = this.W()
    const S = g.v.map(p => this.scr(p, W))
    let best = null
    let bs = Infinity
    for (const e of T.edges.values()) {
      const p = S[e.a]
      const q = S[e.b]
      if (!p || !q) continue
      const vx = q[0] - p[0]
      const vy = q[1] - p[1]
      const l2 = vx * vx + vy * vy || 1
      const t = Math.max(0, Math.min(1, ((sx - p[0]) * vx + (sy - p[1]) * vy) / l2))
      const d = Math.hypot(sx - p[0] - vx * t, sy - p[1] - vy * t)
      if (d > 10) continue
      const sc = d + (this.seenV(e.a) && this.seenV(e.b) ? 0 : 30)
      if (sc < bs) {
        bs = sc
        best = { k: e.k, a: e.a, b: e.b, t }
      }
    }
    return best
  },
  loopOf (k0) {
    const g = this.geo()
    const T = this.topo()
    const e0 = T.edges.get(k0)
    if (!e0) return []
    const out = [k0]
    const has = new Set(out)
    const walk = (from, cur) => {
      let a = from
      let b = cur
      let guard = 0
      while (guard < 100000) {
        guard++
        const es = T.ve.get(b) || []
        const ke = ekey(a, b)
        const ed = T.edges.get(ke)
        if (!ed) return false
        let nx
        if (ed.f.length === 1) nx = es.filter(x => x !== ke && T.edges.get(x).f.length === 1)
        else {
          if (es.length !== 4 || ed.f.length !== 2) return false
          const adj = new Set([ke])
          for (const fi of ed.f) {
            const f = g.f[fi]
            const i = f.indexOf(b)
            adj.add(ekey(b, f[(i + 1) % f.length]))
            adj.add(ekey(b, f[(i + f.length - 1) % f.length]))
          }
          nx = es.filter(x => !adj.has(x))
        }
        if (nx.length !== 1) return false
        if (nx[0] === k0) return true
        if (has.has(nx[0])) return false
        out.push(nx[0])
        has.add(nx[0])
        const ne = T.edges.get(nx[0])
        a = b
        b = ne.a === b ? ne.b : ne.a
      }
      return false
    }
    if (!walk(e0.a, e0.b)) walk(e0.b, e0.a)
    return out
  },
  ring (k0) {
    const g = this.geo()
    const T = this.topo()
    const e0 = T.edges.get(k0)
    if (!e0) return null
    const E = [[e0.a, e0.b]]
    const Q = []
    const ends = []
    const seenF = new Set()
    let closed = false
    const walk = (fi0, fwd) => {
      let p = e0.a
      let q = e0.b
      let fi = fi0
      let guard = 0
      while (fi !== undefined && guard < 100000) {
        guard++
        const f = g.f[fi]
        if (seenF.has(fi)) return
        if (f.length !== 4) {
          ends.push([fi, p, q])
          return
        }
        seenF.add(fi)
        Q.push(fi)
        const i = f.indexOf(p)
        const j = f.indexOf(q)
        const pn = f[(i + 1) % 4] === q ? f[(i + 3) % 4] : f[(i + 1) % 4]
        const qn = f[(j + 1) % 4] === p ? f[(j + 3) % 4] : f[(j + 1) % 4]
        const k = ekey(pn, qn)
        if (k === k0) {
          closed = true
          return
        }
        if (fwd) E.push([pn, qn])
        else E.unshift([pn, qn])
        const ne = T.edges.get(k)
        p = pn
        q = qn
        fi = ne ? ne.f.find(x => x !== fi) : undefined
      }
    }
    walk(e0.f[0], true)
    if (!closed && e0.f.length > 1) walk(e0.f[1], false)
    return { E, Q, ends, closed }
  },
  dbl (sx, sy, add) {
    if (this.op) return
    const pk = this.pickEdge(sx, sy)
    if (!pk) return
    if (!add) this.clearSel()
    if (this.mode === 'face') {
      const r = this.ring(pk.k)
      if (r) for (const fi of r.Q) this.selF.add(fi)
    } else {
      const lp = this.loopOf(pk.k)
      if (this.mode === 'edge') for (const k of lp) this.selE.add(k)
      else for (const k of lp) for (const v of k.split(':')) this.selV.add(Number(v))
    }
    VIEW.dirty = true
    refresh('insp')
  },
  down (ev, sx, sy) {
    this.mouse = [sx, sy]
    if (this.op) {
      if (ev.button === 0) this.confirm()
      else if (ev.button === 2) {
        this.cancel()
        ev.preventDefault()
      }
      return true
    }
    if (ev.button !== 0 || ev.altKey) return false
    const add = ev.shiftKey || ev.ctrlKey
    if (this.mode === 'edge') {
      const pk = this.pickEdge(sx, sy)
      if (!add) this.selE.clear()
      if (pk) {
        if (add && this.selE.has(pk.k)) this.selE.delete(pk.k)
        else this.selE.add(pk.k)
      }
    } else if (this.mode === 'vert') {
      const i = this.pickVert(sx, sy)
      if (!add) this.selV.clear()
      if (i >= 0) {
        if (add && this.selV.has(i)) this.selV.delete(i)
        else this.selV.add(i)
      }
    } else {
      const i = this.pickFace(sx, sy)
      if (!add) this.selF.clear()
      if (i >= 0) {
        if (add && this.selF.has(i)) this.selF.delete(i)
        else this.selF.add(i)
      }
    }
    VIEW.dirty = true
    refresh('insp')
    return true
  },
  move (sx, sy) {
    this.mouse = [sx, sy]
    if (this.op) {
      if (this.op.kind === 'loopcut') this.cutHover()
      else this.update()
      VIEW.dirty = true
      return true
    }
    return false
  },
  key (ev) {
    const k = ev.key
    const lk = k.length === 1 ? k.toLowerCase() : k
    const mod = ev.ctrlKey || ev.metaKey
    if (this.op) {
      if (this.op.kind === 'bevel' && /^[1-9]$/.test(k)) {
        this.op.segs = Number(k)
        this.update()
        return true
      }
      if (k === 'Escape') this.cancel()
      else if (k === 'Enter') this.confirm()
      else if (['x', 'y', 'z'].includes(lk) && this.op.kind !== 'loopcut') {
        this.op.axis = this.op.axis === lk ? null : lk
        this.update()
      } else return false
      return true
    }
    if (mod && lk === 'r') {
      this.loopcut()
      return true
    }
    if (mod && lk === 'b') {
      this.bevel()
      return true
    }
    if (mod && lk === 'i') {
      this.invertSel()
      return true
    }
    if (mod) return false
    if (k === 'Tab' || k === 'Escape') this.exit()
    else if (lk === '1') this.setMode('vert')
    else if (lk === '2') this.setMode('edge')
    else if (lk === '3') this.setMode('face')
    else if (lk === 'e') this.extrude()
    else if (lk === 'g') this.start('grab')
    else if (lk === 's') this.start('scale')
    else if (lk === 'r') this.start('rotate')
    else if (lk === 'i') this.inset()
    else if (lk === 'x' || k === 'Delete') this.remove()
    else if (lk === 'm') this.merge()
    else if (lk === 'a') this.selectAll()
    else if (k === '+' || k === '=') this.growSel()
    else if (lk === 'w') this.subdivide()
    else if (lk === 'n') this.flip()
    else if (lk === 'f') VIEW.focus()
    else return false
    return true
  },
  setMode (m) {
    if (m === this.mode) return
    const vs = this.verts()
    const es = this.edgesSel()
    const fs = this.faces()
    this.mode = m
    if (m === 'vert') this.selV = new Set(vs)
    else if (m === 'edge') this.selE = new Set(es)
    else this.selF = new Set(fs)
    this.bar(true)
    VIEW.dirty = true
    refresh('insp')
  },
  selectAll () {
    const g = this.geo()
    if (!g) return
    if (this.mode === 'vert') this.selV = this.selV.size === g.v.length ? new Set() : new Set(g.v.map((x, i) => i))
    else if (this.mode === 'edge') {
      const all = Array.from(this.topo().edges.keys())
      this.selE = this.selE.size === all.length ? new Set() : new Set(all)
    } else this.selF = this.selF.size === g.f.length ? new Set() : new Set(g.f.map((x, i) => i))
    VIEW.dirty = true
    refresh('insp')
  },
  center (vs) {
    const g = this.geo()
    return V3.avg(Array.from(vs).map(i => g.v[i]))
  },
  normalOf (fs) {
    const g = this.geo()
    const n = V3.avg(fs.map(fi => R.R3D.polyNormal(g.v, g.f[fi])))
    return V3.len(n) < 1e-6 ? [0, 1, 0] : V3.norm(n)
  },
  start (kind, extra) {
    const g = this.geo()
    const vs = Array.from(this.verts())
    if (!g || !vs.length) {
      toast(T('Escolha faces ou vértices primeiro (clique; Shift soma; A pega tudo).'), 'err')
      return
    }
    if (!extra || !extra.marked) mark()
    this.op = Object.assign({ kind, vs, orig: vs.map(i => g.v[i].slice()), axis: null, m0: this.mouse.slice(), c: this.center(vs), snap: extra && extra.snap ? extra.snap : JSON.parse(JSON.stringify(g)), amt: 0 }, extra || {})
    this.update()
  },
  extrude () {
    const g = this.geo()
    const fs = this.faces()
    if (g && !fs.length && this.edgesSel().length) {
      this.extrudeEdges(this.edgesSel())
      return
    }
    if (!g || !fs.length) {
      toast(T('Extrudar puxa faces: escolha uma ou mais faces primeiro.'), 'err')
      return
    }
    const snap = JSON.parse(JSON.stringify(g))
    mark()
    const U = this.uv(g)
    const sel = new Set(fs)
    const dir = new Set()
    for (const fi of fs) g.f[fi].forEach((a, i, f) => dir.add(a + '>' + f[(i + 1) % f.length]))
    const dup = new Map()
    const nv = i => {
      if (!dup.has(i)) {
        g.v.push(g.v[i].slice())
        dup.set(i, g.v.length - 1)
      }
      return dup.get(i)
    }
    const sides = []
    for (const fi of fs) {
      const f = g.f[fi]
      f.forEach((a, i) => {
        const b = f[(i + 1) % f.length]
        if (!dir.has(b + '>' + a)) sides.push([a, b, fi, i])
      })
    }
    for (const fi of fs) g.f[fi] = g.f[fi].map(nv)
    for (const [a, b, fi, i] of sides) {
      g.f.push([a, b, nv(b), nv(a)])
      if (U) {
        const ua = U[fi][i]
        const ub = U[fi][(i + 1) % U[fi].length]
        this.addUV(g, [ua, ub, ub, ua], g.fch[fi])
      }
    }
    this.bump()
    if (this.mode === 'vert') this.selV = new Set(Array.from(dup.values()))
    else if (this.mode === 'edge') {
      this.selE = new Set()
      for (const fi of fs) g.f[fi].forEach((a, i, f) => this.selE.add(ekey(a, f[(i + 1) % f.length])))
    } else this.selF = sel
    const n = this.normalOf(fs)
    this.start('extrude', { n, snap, marked: true })
  },
  extrudeEdges (keys) {
    const g = this.geo()
    const T = this.topo()
    const snap = JSON.parse(JSON.stringify(g))
    mark()
    this.uv(g)
    const dup = new Map()
    const nv = i => {
      if (!dup.has(i)) {
        g.v.push(g.v[i].slice())
        dup.set(i, g.v.length - 1)
      }
      return dup.get(i)
    }
    const fresh = []
    for (const k of keys) {
      const e = T.edges.get(k)
      if (!e) continue
      const f0 = e.f.length ? g.f[e.f[0]] : null
      const i = f0 ? f0.indexOf(e.a) : -1
      const fwd = f0 && f0[(i + 1) % f0.length] === e.b
      const a = fwd ? e.b : e.a
      const b = fwd ? e.a : e.b
      g.f.push([a, b, nv(b), nv(a)])
      if (g.fu && f0) {
        const fu0 = g.fu[e.f[0]]
        const ua = fu0[f0.indexOf(a)]
        const ub = fu0[f0.indexOf(b)]
        this.addUV(g, [ua, ub, ub, ua], g.fch[e.f[0]])
      } else if (g.fu) this.addUV(g, [[0, 0], [0, 0], [0, 0], [0, 0]], 0)
      fresh.push(ekey(nv(a), nv(b)))
    }
    this.bump()
    if (this.mode === 'vert') this.selV = new Set(Array.from(dup.values()))
    else {
      if (this.mode === 'face') this.mode = 'edge'
      this.selE = new Set(fresh)
      this.bar(true)
    }
    this.start('grab', { snap, marked: true })
  },
  inset () {
    const g = this.geo()
    const fs = this.faces()
    if (!g || !fs.length) {
      toast(T('Afundar (inset) cria uma borda por dentro da face: escolha faces primeiro.'), 'err')
      return
    }
    const snap = JSON.parse(JSON.stringify(g))
    mark()
    const U = this.uv(g)
    const inner = []
    const iuv = []
    for (const fi of fs) {
      const f = g.f[fi]
      const c = V3.avg(f.map(k => g.v[k]))
      const w = f.map(k => {
        g.v.push(g.v[k].slice())
        return g.v.length - 1
      })
      const rim0 = g.f.length
      const u0 = U ? U[fi].map(q => q.slice()) : null
      f.forEach((a, i) => {
        g.f.push([a, f[(i + 1) % f.length], w[(i + 1) % f.length], w[i]])
        if (u0) this.addUV(g, [u0[i], u0[(i + 1) % f.length], u0[(i + 1) % f.length], u0[i]], g.fch[fi])
      })
      g.f[fi] = w
      inner.push(...w.map((k, i) => [k, f[i], c]))
      if (u0) iuv.push({ fi, rim0, u0, uc: [u0.reduce((a, q) => a + q[0], 0) / u0.length, u0.reduce((a, q) => a + q[1], 0) / u0.length] })
    }
    this.bump()
    if (this.mode === 'vert') this.selV = new Set(inner.map(x => x[0]))
    this.start('inset', { snap, marked: true, rim: inner, iuv })
  },
  axisDir (W, ax) {
    const i = { x: 0, y: 1, z: 2 }[ax]
    const v = [0, 0, 0]
    v[i] = 1
    return v
  },
  wpp (cw) {
    const eye = VIEW.eye()
    const c = VIEW.cam3()
    const fw = V3.norm(V3.sub(c.t, eye))
    const dz = Math.max(0.05, V3.dot(V3.sub(cw, eye), fw))
    return 2 * dz * Math.tan((c.fov || 55) * Math.PI / 360) / Math.max(1, VIEW.h)
  },
  perUnit (c, dirLocal, W) {
    const a = this.scr(c, W)
    const b = this.scr(V3.add(c, dirLocal), W)
    if (!a || !b) return null
    return [b[0] - a[0], b[1] - a[1]]
  },
  update () {
    const O = this.op
    const g = this.geo()
    if (!O || !g) return
    const W = this.W()
    const dx = this.mouse[0] - O.m0[0]
    const dy = this.mouse[1] - O.m0[1]
    const set = (i, p) => {
      g.v[O.vs[i]] = [r3n(p[0]), r3n(p[1]), r3n(p[2])]
    }
    if (O.kind === 'bevel') {
      const cs = this.scr(O.c, W) || O.m0
      const d0 = Math.hypot(O.m0[0] - cs[0], O.m0[1] - cs[1])
      const d1 = Math.hypot(this.mouse[0] - cs[0], this.mouse[1] - cs[1])
      const wd = Math.max(0, d1 - d0) * this.wpp(this.toW(O.c, W))
      O.amt = wd
      const res = R.R3D.bevelGeo(O.snap, O.keys, wd, O.segs, O.sc)
      g.v = res.v
      g.f = res.f
      delete g.fu
      delete g.fch
      delete g.ch
      this.bump()
      return
    }
    if (O.kind === 'grab' || O.kind === 'extrude') {
      let delta = [0, 0, 0]
      const along = O.kind === 'extrude' && !O.axis ? O.n : O.axis ? this.axisDir(W, O.axis) : null
      if (along) {
        const s = this.perUnit(O.c, along, W)
        const L2 = s ? s[0] * s[0] + s[1] * s[1] : 0
        let amt = L2 > 36 ? (dx * s[0] + dy * s[1]) / L2 : 0
        if (L2 <= 36) {
          const aw = R.R3D.M.xf(W, along[0], along[1], along[2], 0)
          amt = -dy * this.wpp(this.toW(O.c, W)) / Math.max(1e-4, V3.len([aw[0], aw[1], aw[2]]))
        }
        O.amt = amt
        delta = V3.mul(along, amt)
      } else {
        const eye = VIEW.eye()
        const fw = V3.norm(V3.sub(VIEW.cam3().t, eye))
        const rt = V3.norm(V3.cross(fw, [0, 1, 0]))
        const up = V3.cross(rt, fw)
        const wpp = this.wpp(this.toW(O.c, W))
        const wd = V3.add(V3.mul(rt, dx * wpp), V3.mul(up, -dy * wpp))
        const inv = R.R3D.M.inv(W)
        const ld = R.R3D.M.xf(inv, wd[0], wd[1], wd[2], 0)
        delta = [ld[0], ld[1], ld[2]]
        O.amt = V3.len(wd)
      }
      O.orig.forEach((p, i) => set(i, V3.add(p, delta)))
    } else if (O.kind === 'scale' || O.kind === 'inset') {
      const cs = this.scr(O.c, W) || O.m0
      const d0 = Math.max(4, Math.hypot(O.m0[0] - cs[0], O.m0[1] - cs[1]))
      const d1 = Math.hypot(this.mouse[0] - cs[0], this.mouse[1] - cs[1])
      if (O.kind === 'inset') {
        const t = Math.max(0, Math.min(0.98, 0.25 * d1 / d0))
        O.amt = t
        O.rim.forEach(([k, src, c]) => {
          const i = O.vs.indexOf(k)
          if (i >= 0) set(i, V3.lerp(g.v[src], c, t))
        })
        if (g.fu) {
          for (const q of O.iuv || []) {
            const n = q.u0.length
            const inn = q.u0.map(u => [u[0] + (q.uc[0] - u[0]) * t, u[1] + (q.uc[1] - u[1]) * t])
            g.fu[q.fi] = inn
            q.u0.forEach((u, j) => {
              if (g.fu[q.rim0 + j]) g.fu[q.rim0 + j] = [u, q.u0[(j + 1) % n], inn[(j + 1) % n], inn[j]]
            })
          }
        }
      } else {
        const k = d1 / d0
        O.amt = k
        const ai = O.axis ? { x: 0, y: 1, z: 2 }[O.axis] : -1
        O.orig.forEach((p, i) => {
          const q = V3.add(O.c, V3.mul(V3.sub(p, O.c), k))
          if (ai >= 0) {
            const r = p.slice()
            r[ai] = q[ai]
            set(i, r)
          } else set(i, q)
        })
      }
    } else if (O.kind === 'rotate') {
      const cs = this.scr(O.c, W) || O.m0
      const a0 = Math.atan2(O.m0[1] - cs[1], O.m0[0] - cs[0])
      const a1 = Math.atan2(this.mouse[1] - cs[1], this.mouse[0] - cs[0])
      const ang = a1 - a0
      O.amt = ang * 180 / Math.PI
      let axis
      if (O.axis) axis = this.axisDir(W, O.axis)
      else {
        const eye = VIEW.eye()
        const fw = V3.norm(V3.sub(VIEW.cam3().t, eye))
        const inv = R.R3D.M.inv(W)
        const la = R.R3D.M.xf(inv, fw[0], fw[1], fw[2], 0)
        axis = V3.norm([la[0], la[1], la[2]])
      }
      let sg = 1
      if (O.axis) {
        const eye = VIEW.eye()
        const fw = V3.norm(V3.sub(VIEW.cam3().t, eye))
        const aw = R.R3D.M.xf(W, axis[0], axis[1], axis[2], 0)
        sg = V3.dot([aw[0], aw[1], aw[2]], fw) >= 0 ? 1 : -1
      }
      const co = Math.cos(ang * sg)
      const si = Math.sin(ang * sg)
      O.orig.forEach((p, i) => {
        const v = V3.sub(p, O.c)
        const r = V3.add(V3.add(V3.mul(v, co), V3.mul(V3.cross(axis, v), si)), V3.mul(axis, V3.dot(axis, v) * (1 - co)))
        set(i, V3.add(O.c, r))
      })
    }
    this.bump()
  },
  bevel () {
    const g = this.geo()
    if (!g) return
    if (this.op) this.cancel()
    let keys = this.edgesSel()
    if (!keys.length) keys = R.R3D.sharpEdges(g, 30)
    if (!keys.length) {
      toast(T('Nada pra arredondar: escolha arestas (tecla 2) ou faces.'), 'err')
      return
    }
    const e = this.ent()
    const vs = new Set()
    for (const k of keys) for (const x of k.split(':')) vs.add(Number(x))
    const snap = JSON.parse(JSON.stringify(g))
    mark()
    if (g.fu) toast(T('Depois de arredondar, use “Refazer mapa” na Pintura pra pintar as partes novas.'), 'info', 5000)
    this.op = { kind: 'bevel', snap, keys, segs: this.bevSeg || 3, m0: this.mouse.slice(), c: this.center(vs), sc: [e.sx, e.sy, e.sz].map(x => Math.abs(x === undefined ? 1 : Number(x) || 1)), amt: 0, axis: null }
    this.update()
  },
  wheel (ev) {
    if (!this.op || this.op.kind !== 'bevel') return false
    this.op.segs = Math.max(1, Math.min(12, this.op.segs + (ev.deltaY < 0 ? 1 : -1)))
    this.update()
    return true
  },
  loopcut () {
    const g = this.geo()
    if (!g) return
    if (this.op) this.cancel()
    this.op = { kind: 'loopcut', hover: null }
    this.cutHover()
    VIEW.dirty = true
  },
  cutHover () {
    const O = this.op
    const g = this.geo()
    const pk = this.pickEdge(this.mouse[0], this.mouse[1])
    if (!pk) {
      O.hover = null
      return
    }
    const r = this.ring(pk.k)
    if (!r || !r.Q.length) {
      O.hover = null
      return
    }
    const first = r.E.find(([p, q]) => ekey(p, q) === pk.k)
    let t = pk.a === first[0] ? pk.t : 1 - pk.t
    t = Math.max(0.04, Math.min(0.96, t))
    if (Math.abs(t - 0.5) < 0.06) t = 0.5
    O.hover = { r, t, pts: r.E.map(([p, q]) => V3.lerp(g.v[p], g.v[q], t)) }
  },
  doCut (O) {
    const g = this.geo()
    const H = O.hover
    if (!g || !H) return
    mark()
    const U = this.uv(g)
    const mid = new Map()
    const dirOf = new Map()
    H.r.E.forEach(([p, q], i) => {
      g.v.push(H.pts[i].map(r3n))
      mid.set(ekey(p, q), g.v.length - 1)
      dirOf.set(ekey(p, q), p)
    })
    const at = (a, b, ua, ub) => {
      const s = dirOf.get(ekey(a, b)) === a ? H.t : 1 - H.t
      return [ua[0] + (ub[0] - ua[0]) * s, ua[1] + (ub[1] - ua[1]) * s]
    }
    const fresh = []
    const freshUV = []
    const loop = new Set()
    for (const fi of H.r.Q) {
      let f = g.f[fi]
      let u = U ? U[fi] : null
      if (!(mid.has(ekey(f[0], f[1])) && mid.has(ekey(f[2], f[3])))) {
        f = [f[1], f[2], f[3], f[0]]
        if (u) u = [u[1], u[2], u[3], u[0]]
      }
      const m01 = mid.get(ekey(f[0], f[1]))
      const m23 = mid.get(ekey(f[2], f[3]))
      if (m01 === undefined || m23 === undefined) continue
      g.f[fi] = [f[0], m01, m23, f[3]]
      fresh.push([m01, f[1], f[2], m23])
      if (u) {
        const u01 = at(f[0], f[1], u[0], u[1])
        const u23 = at(f[2], f[3], u[2], u[3])
        U[fi] = [u[0], u01, u23, u[3]]
        freshUV.push([[u01, u[1], u[2], u23], g.fch[fi]])
      }
      loop.add(ekey(m01, m23))
    }
    for (const [fi, p, q] of H.r.ends) {
      const f = g.f[fi]
      const m = mid.get(ekey(p, q))
      const i = f.findIndex((x, j) => {
        const y = f[(j + 1) % f.length]
        return (x === p && y === q) || (x === q && y === p)
      })
      if (i >= 0 && m !== undefined) {
        if (U) U[fi].splice(i + 1, 0, at(f[i], f[(i + 1) % f.length], U[fi][i], U[fi][(i + 1) % f.length]))
        f.splice(i + 1, 0, m)
      }
    }
    g.f.push(...fresh)
    if (U) for (const [uv, ch] of freshUV) this.addUV(g, uv, ch)
    this.clearSel()
    if (this.mode === 'face') this.mode = 'edge'
    if (this.mode === 'edge') this.selE = loop
    else for (const k of loop) for (const v of k.split(':')) this.selV.add(Number(v))
    this.op = null
    this.bump()
    this.bar(true)
    touch()
    refresh('insp')
  },
  confirm () {
    if (!this.op) return
    if (this.op.kind === 'loopcut') {
      this.doCut(this.op)
      return
    }
    if (this.op.kind === 'bevel') {
      this.bevSeg = this.op.segs
      this.clearSel()
    }
    this.op = null
    this.bump()
    touch()
    refresh('insp')
  },
  cancel () {
    const O = this.op
    const e = this.ent()
    this.op = null
    if (O && O.kind === 'loopcut') {
      VIEW.dirty = true
      return
    }
    if (O && e && e.c.mesh) {
      e.c.mesh.geo = O.snap
      e.c.mesh.geo.ver = (O.snap.ver || 0) + 1
      if (UNDO.st.length) UNDO.st.pop()
      updUndo()
      touch()
    }
    VIEW.dirty = true
    refresh('insp')
  },
  clean (g) {
    const U = this.uv(g)
    const keepC = g.f.map(f => f.map((k, i) => k !== f[(i + 1) % f.length]))
    const f1 = g.f.map((f, fi) => f.filter((k, i) => keepC[fi][i]))
    const keepF = f1.map(f => new Set(f).size >= 3)
    if (U) {
      g.fu = U.map((u, fi) => u.filter((x, i) => keepC[fi][i])).filter((x, fi) => keepF[fi])
      g.fch = g.fch.filter((x, fi) => keepF[fi])
    }
    g.f = f1.filter((x, fi) => keepF[fi])
    const used = new Set()
    for (const f of g.f) for (const k of f) used.add(k)
    const map = new Map()
    const nv = []
    g.v.forEach((p, i) => {
      if (!used.has(i)) return
      map.set(i, nv.length)
      nv.push(p)
    })
    g.v = nv
    g.f = g.f.map(f => f.map(k => map.get(k)))
  },
  remove () {
    const g = this.geo()
    if (!g) return
    let del
    if (this.mode === 'vert') del = new Set(g.f.map((f, i) => [f, i]).filter(([f]) => f.some(k => this.selV.has(k))).map(x => x[1]))
    else if (this.mode === 'edge') del = new Set(g.f.map((f, i) => [f, i]).filter(([f]) => f.some((a, j) => this.selE.has(ekey(a, f[(j + 1) % f.length])))).map(x => x[1]))
    else del = new Set(this.selF)
    if (!del.size) return
    mark()
    if (this.uv(g)) {
      g.fu = g.fu.filter((x, i) => !del.has(i))
      g.fch = g.fch.filter((x, i) => !del.has(i))
    }
    g.f = g.f.filter((f, i) => !del.has(i))
    this.clean(g)
    this.clearSel()
    this.bump()
    touch()
    refresh('insp')
  },
  merge () {
    const g = this.geo()
    const vs = Array.from(this.verts())
    if (!g || vs.length < 2) {
      toast(T('Juntar precisa de 2 ou mais vértices escolhidos.'), 'err')
      return
    }
    mark()
    const c = this.center(vs)
    const keep = vs[0]
    g.v[keep] = c.map(r3n)
    const set = new Set(vs)
    g.f = g.f.map(f => f.map(k => set.has(k) ? keep : k))
    this.clean(g)
    this.clearSel()
    this.bump()
    touch()
    refresh('insp')
  },
  flip () {
    const g = this.geo()
    if (!g) return
    mark()
    const fs = this.faces()
    const U = this.uv(g)
    for (const fi of fs.length ? fs : g.f.map((x, i) => i)) {
      g.f[fi] = g.f[fi].slice().reverse()
      if (U) U[fi] = U[fi].slice().reverse()
    }
    this.bump()
    touch()
  },
  subdivide () {
    const g = this.geo()
    const fs = this.faces()
    if (!g || !fs.length) {
      toast(T('Escolha faces pra subdividir.'), 'err')
      return
    }
    mark()
    const mids = new Map()
    const mid = (a, b) => {
      const k = a < b ? a + ':' + b : b + ':' + a
      if (!mids.has(k)) {
        g.v.push(V3.lerp(g.v[a], g.v[b], 0.5).map(r3n))
        mids.set(k, g.v.length - 1)
      }
      return mids.get(k)
    }
    const U = this.uv(g)
    const half = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
    const sel = new Set(fs)
    const out = []
    const outUV = []
    const fresh = []
    const freshUV = []
    g.f.forEach((f, fi) => {
      if (!sel.has(fi)) return
      const ms = f.map((a, i) => mid(a, f[(i + 1) % f.length]))
      const u = U ? U[fi] : null
      const mu = u ? u.map((q, i) => half(q, u[(i + 1) % u.length])) : null
      const cu = u ? [u.reduce((a, q) => a + q[0], 0) / u.length, u.reduce((a, q) => a + q[1], 0) / u.length] : null
      const ch = U ? g.fch[fi] : 0
      if (f.length === 3) {
        fresh.push([f[0], ms[0], ms[2]], [ms[0], f[1], ms[1]], [ms[2], ms[1], f[2]], [ms[0], ms[1], ms[2]])
        if (u) freshUV.push([[u[0], mu[0], mu[2]], ch], [[mu[0], u[1], mu[1]], ch], [[mu[2], mu[1], u[2]], ch], [[mu[0], mu[1], mu[2]], ch])
      } else {
        g.v.push(V3.avg(f.map(k => g.v[k])).map(r3n))
        const c = g.v.length - 1
        const n = f.length
        f.forEach((a, i) => {
          fresh.push([a, ms[i], c, ms[(i + n - 1) % n]])
          if (u) freshUV.push([[u[i], mu[i], cu, mu[(i + n - 1) % n]], ch])
        })
      }
    })
    g.f.forEach((f, fi) => {
      if (sel.has(fi)) return
      const nf = []
      const nu = []
      f.forEach((a, i) => {
        const b = f[(i + 1) % f.length]
        nf.push(a)
        if (U) nu.push(U[fi][i])
        const k = a < b ? a + ':' + b : b + ':' + a
        if (mids.has(k)) {
          nf.push(mids.get(k))
          if (U) nu.push(half(U[fi][i], U[fi][(i + 1) % f.length]))
        }
      })
      out.push(nf)
      if (U) outUV.push([nu, g.fch[fi]])
    })
    g.f = out.concat(fresh)
    if (U) {
      g.fu = outUV.map(x => x[0]).concat(freshUV.map(x => x[0]))
      g.fch = outUV.map(x => x[1]).concat(freshUV.map(x => x[1]))
    }
    this.clearSel()
    if (this.mode === 'face') this.selF = new Set(fresh.map((x, i) => out.length + i))
    else if (this.mode === 'vert') for (const f of fresh) for (const k of f) this.selV.add(k)
    else for (const f of fresh) f.forEach((a, i) => this.selE.add(ekey(a, f[(i + 1) % f.length])))
    this.bump()
    touch()
    refresh('insp')
  },
  blocked (o, p, tris) {
    const d = V3.sub(p, o)
    return tris.some(({ a, b, c }) => {
      const e1 = V3.sub(b, a)
      const e2 = V3.sub(c, a)
      const q = V3.cross(d, e2)
      const det = V3.dot(e1, q)
      if (Math.abs(det) < 1e-12) return false
      const t0 = V3.sub(o, a)
      const u = V3.dot(t0, q) / det
      if (u < -1e-6 || u > 1 + 1e-6) return false
      const r = V3.cross(t0, e1)
      const v = V3.dot(d, r) / det
      if (v < -1e-6 || u + v > 1 + 1e-6) return false
      const t = V3.dot(e2, r) / det
      return t > 1e-4 && t < 1 - 1e-3
    })
  },
  count (n, one, many) {
    return `${n} ${T(n === 1 ? one : many)}`
  },
  draw (g) {
    const e = this.ent()
    const geo = this.geo()
    if (!e || !geo || ED.sel !== this.id || scene().mode !== '3d') {
      if (this.on) this.exit()
      return
    }
    const W = this.W()
    const eye = VIEW.eye()
    const S = geo.v.map(p => this.scr(p, W))
    const iw = R.R3D.M.inv(W)
    const le4 = R.R3D.M.xf(iw, eye[0], eye[1], eye[2], 1)
    const le = [le4[0], le4[1], le4[2]]
    const tris = []
    const always = []
    const grid = new Map()
    const CELL = 40
    geo.f.forEach(f => f.slice(1, -1).forEach((x, i) => {
      const ks = [f[0], f[i + 1], f[i + 2]]
      if (ks.some(k => !geo.v[k])) return
      const t = { a: geo.v[ks[0]], b: geo.v[ks[1]], c: geo.v[ks[2]] }
      tris.push(t)
      const ss = ks.map(k => S[k])
      if (ss.some(q => !q)) {
        always.push(t)
        return
      }
      const x0 = Math.floor(Math.min(ss[0][0], ss[1][0], ss[2][0]) / CELL)
      const x1 = Math.floor(Math.max(ss[0][0], ss[1][0], ss[2][0]) / CELL)
      const y0 = Math.floor(Math.min(ss[0][1], ss[1][1], ss[2][1]) / CELL)
      const y1 = Math.floor(Math.max(ss[0][1], ss[1][1], ss[2][1]) / CELL)
      if ((x1 - x0 + 1) * (y1 - y0 + 1) > 900) {
        always.push(t)
        return
      }
      let cx = x0
      while (cx <= x1) {
        let cy = y0
        while (cy <= y1) {
          const key = cx + ',' + cy
          const l = grid.get(key)
          if (l) l.push(t)
          else grid.set(key, [t])
          cy++
        }
        cx++
      }
    }))
    const cheap = tris.length > 40000
    const seen = p => {
      if (cheap) return true
      const q = this.scr(p, W)
      if (!q) return false
      const l = grid.get(Math.floor(q[0] / CELL) + ',' + Math.floor(q[1] / CELL)) || []
      return !this.blocked(le, p, always.length ? l.concat(always) : l)
    }
    const cen = geo.f.map(f => V3.avg(f.map(k => geo.v[k])))
    const facing = geo.f.map((f, fi) => V3.dot(R.R3D.polyNormal(geo.v, f), V3.sub(le, cen[fi])) > 0)
    const vis = geo.v.map(p => seen(p))
    this.lv = { g: geo, ver: geo.ver, vis }
    const fvis = geo.f.map((f, fi) => facing[fi] && seen(cen[fi]))
    const vs = this.verts()
    const path = f => {
      g.beginPath()
      f.forEach((k, i) => i ? g.lineTo(S[k][0], S[k][1]) : g.moveTo(S[k][0], S[k][1]))
      g.closePath()
    }
    for (const fi of this.faces()) {
      const f = geo.f[fi]
      if (!f || f.some(k => !S[k])) continue
      g.fillStyle = fvis[fi] ? 'rgba(255,138,31,0.34)' : 'rgba(255,138,31,0.09)'
      path(f)
      g.fill()
    }
    const edges = new Map()
    geo.f.forEach((f, fi) => f.forEach((a, i) => {
      const b = f[(i + 1) % f.length]
      const k = a < b ? a + ':' + b : b + ':' + a
      const o = edges.get(k) || { a, b, front: false }
      if (facing[fi]) o.front = true
      edges.set(k, o)
    }))
    const front = []
    const back = []
    for (const ed of edges.values()) {
      if (!S[ed.a] || !S[ed.b]) continue
      if (ed.front && vis[ed.a] && vis[ed.b]) front.push(ed)
      else back.push(ed)
    }
    const line = (list, style, w) => {
      g.strokeStyle = style
      g.lineWidth = w
      g.beginPath()
      for (const ed of list) {
        g.moveTo(S[ed.a][0], S[ed.a][1])
        g.lineTo(S[ed.b][0], S[ed.b][1])
      }
      g.stroke()
    }
    g.lineCap = 'round'
    line(back, 'rgba(126,110,190,0.28)', 1)
    line(front, 'rgba(255,255,255,0.4)', 3)
    line(front, 'rgba(18,12,36,0.92)', 1.25)
    const hot = Array.from(edges.values()).filter(ed => S[ed.a] && S[ed.b] && (this.mode === 'edge' ? this.selE.has(ekey(ed.a, ed.b)) : vs.has(ed.a) && vs.has(ed.b)))
    line(hot.filter(ed => vis[ed.a] && vis[ed.b]), 'rgba(18,12,36,0.7)', 4)
    line(hot, '#ff8a1f', 2)
    if (this.mode === 'vert') {
      S.forEach((p, i) => {
        if (!p) return
        const on = vs.has(i)
        if (!vis[i] && !on) return
        g.globalAlpha = vis[i] ? 1 : 0.35
        g.fillStyle = on ? '#ff8a1f' : '#140e26'
        g.strokeStyle = on ? '#ffe2c2' : '#f2eeff'
        g.lineWidth = 1.4
        g.beginPath()
        g.arc(p[0], p[1], on ? 4.5 : 3.5, 0, Math.PI * 2)
        g.fill()
        g.stroke()
      })
      g.globalAlpha = 1
    } else if (this.mode === 'face') {
      geo.f.forEach((f, fi) => {
        if (!fvis[fi]) return
        const c = this.scr(cen[fi], W)
        if (!c) return
        const on = this.selF.has(fi)
        g.fillStyle = on ? '#ff8a1f' : '#140e26'
        g.strokeStyle = on ? '#ffe2c2' : 'rgba(242,238,255,0.85)'
        g.lineWidth = 1
        g.fillRect(c[0] - 2.5, c[1] - 2.5, 5, 5)
        g.strokeRect(c[0] - 2.5, c[1] - 2.5, 5, 5)
      })
    }
    const O = this.op
    if (O && O.kind === 'loopcut' && O.hover) {
      const P = O.hover.pts.map(q => this.scr(q, W))
      g.strokeStyle = '#ffe14d'
      g.lineWidth = 2.2
      g.setLineDash([])
      g.beginPath()
      let pen = false
      P.forEach(q => {
        if (!q) {
          pen = false
          return
        }
        if (pen) g.lineTo(q[0], q[1])
        else g.moveTo(q[0], q[1])
        pen = true
      })
      if (O.hover.r.closed && P[0] && P[P.length - 1]) g.lineTo(P[0][0], P[0][1])
      g.stroke()
    }
    const names = { grab: 'Mover', scale: 'Escalar', rotate: 'Girar', extrude: 'Extrudar', inset: 'Afundar', bevel: 'Arredondar' }
    const amt = O && O.kind !== 'loopcut' ? (O.kind === 'rotate' ? Math.round(O.amt) + '°' : O.kind === 'scale' ? '×' + (Math.round(O.amt * 100) / 100) : String(Math.round(O.amt * 100) / 100)) : ''
    const chosen = this.mode === 'vert' ? this.count(vs.size, 'vértice escolhido', 'vértices escolhidos') : this.mode === 'edge' ? this.count(this.selE.size, 'aresta escolhida', 'arestas escolhidas') : this.count(this.selF.size, 'face escolhida', 'faces escolhidas')
    let txt = `${T('Modelando')} · ${this.count(geo.v.length, 'vértice', 'vértices')} · ${this.count(geo.f.length, 'face', 'faces')} · ${chosen}`
    if (O && O.kind === 'loopcut') txt = T(O.hover ? 'Corte em loop: clique corta onde está a linha amarela · Esc cancela' : 'Corte em loop: passe o mouse numa aresta de uma faixa de quadrados')
    else if (O && O.kind === 'bevel') txt = `${T('Arredondar')}: ${T('largura')} ${Math.round(O.amt * 100) / 100} · ${this.count(O.segs, 'segmento', 'segmentos')} · ${T('afaste o mouse pra arredondar mais · roda ou 1-9 mudam os segmentos · clique confirma · Esc cancela')}`
    else if (O) txt = `${T(names[O.kind])}: ${amt}${O.axis ? ' · ' + T('eixo') + ' ' + O.axis.toUpperCase() : ''} · ${T('clique confirma · Esc cancela · X Y Z trava eixo')}`
    g.font = '600 12px Inter, system-ui, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'bottom'
    let lines = [txt]
    if (g.measureText(txt).width > VIEW.w - 48) {
      const parts = txt.split(' · ')
      const half = Math.ceil(parts.length / 2)
      lines = [parts.slice(0, half).join(' · '), parts.slice(half).join(' · ')]
    }
    const tw = Math.min(VIEW.w - 24, Math.max(...lines.map(l => g.measureText(l).width)))
    const hb = 18 * lines.length + 8
    const top = VIEW.h - 34 - hb
    g.fillStyle = 'rgba(12,9,21,0.84)'
    g.beginPath()
    if (g.roundRect) g.roundRect(VIEW.w / 2 - tw / 2 - 12, top, tw + 24, hb, 7)
    else g.rect(VIEW.w / 2 - tw / 2 - 12, top, tw + 24, hb)
    g.fill()
    g.fillStyle = O ? '#ffd2a3' : '#ece7ff'
    lines.forEach((l, i) => g.fillText(l, VIEW.w / 2, top + 22 + i * 18, VIEW.w - 30))
  },
  menuItems () {
    const has = this.mode === 'vert' ? this.selV.size > 0 : this.mode === 'edge' ? this.selE.size > 0 : this.selF.size > 0
    const modes = [['vert', 'Modo vértice', 'vert', '1'], ['edge', 'Modo aresta', 'edge', '2'], ['face', 'Modo face', 'face', '3']].filter(x => x[0] !== this.mode)
    return [
      { head: 'Modelagem' },
      { label: 'Extrudar', icon: 'extrude', kbd: 'E', disabled: !this.faces().length && !this.edgesSel().length, act: () => this.extrude() },
      { label: 'Corte em loop', icon: 'loopcut', kbd: 'Ctrl+R', act: () => this.loopcut() },
      { label: 'Arredondar', icon: 'bevel', kbd: 'Ctrl+B', act: () => this.bevel() },
      { label: 'Afundar', icon: 'inset', kbd: 'I', disabled: !this.faces().length, act: () => this.inset() },
      { label: 'Subdividir', icon: 'grid', kbd: 'W', disabled: !this.faces().length, act: () => this.subdivide() },
      { label: 'Juntar', icon: 'merge', kbd: 'M', disabled: this.verts().size < 2, act: () => this.merge() },
      { label: 'Inverter', icon: 'mirror', kbd: 'N', act: () => this.flip() },
      { label: 'Apagar', icon: 'trash', kbd: 'X', disabled: !has, act: () => this.remove() },
      '-',
      ...modes.map(([m, label, icon, kbd]) => ({ label, icon, kbd, act: () => this.setMode(m) })),
      { label: 'Escolher tudo', icon: 'check', kbd: 'A', act: () => this.selectAll() },
      { label: 'Sair da modelagem', icon: 'x', kbd: 'Tab', act: () => this.exit() }
    ]
  },
  invertSel () {
    const g = this.geo()
    const T0 = this.topo()
    if (!g || !T0) return
    if (this.mode === 'vert') this.selV = new Set(g.v.map((x, i) => i).filter(i => !this.selV.has(i)))
    else if (this.mode === 'edge') this.selE = new Set(Array.from(T0.edges.keys()).filter(k => !this.selE.has(k)))
    else this.selF = new Set(g.f.map((x, i) => i).filter(i => !this.selF.has(i)))
    VIEW.dirty = true
    refresh('insp')
  },
  growSel () {
    const g = this.geo()
    const T0 = this.topo()
    if (!g || !T0) return
    const vs = this.verts()
    if (!vs.size) return
    if (this.mode === 'vert') {
      for (const k of T0.edges.values()) {
        if (vs.has(k.a)) this.selV.add(k.b)
        if (vs.has(k.b)) this.selV.add(k.a)
      }
    } else if (this.mode === 'edge') {
      for (const k of T0.edges.values()) if (vs.has(k.a) || vs.has(k.b)) this.selE.add(k.k)
    } else g.f.forEach((f, fi) => {
      if (f.some(k => vs.has(k))) this.selF.add(fi)
    })
    VIEW.dirty = true
    refresh('insp')
  },
  clearPick () {
    this.clearSel()
    VIEW.dirty = true
    refresh('insp')
  },
  need (n) {
    if (n === 'face') return !this.faces().length
    if (n === 'merge') return this.verts().size < 2
    if (n === 'extrude') return !this.faces().length && !this.edgesSel().length
    return this.verts().size === 0 && !this.edgesSel().length && !this.faces().length
  },
  barState () {
    for (const el of document.querySelectorAll('#meshBar [data-need], .mh-tools [data-need]')) el.classList.toggle('off', this.need(el.getAttribute('data-need')))
  },
  FERR: [
    ['extrude', 'Extrudar', 'E', 'extrude', 'extrude', 'Puxa as faces escolhidas pra fora, criando paredes novas'],
    ['inset', 'Afundar', 'I', 'inset', 'face', 'Cria uma borda por dentro da face'],
    ['loopcut', 'Corte em loop', 'Ctrl+R', 'loopcut', null, 'Corta uma faixa inteira de quadrados'],
    ['bevel', 'Arredondar', 'Ctrl+B', 'bevel', null, 'Arredonda as arestas escolhidas (ou as quinas vivas)'],
    ['move', 'Mover', 'G', 'grab', 'sel', 'Move o que está escolhido (X Y Z travam o eixo)'],
    ['rotate', 'Girar', 'R', 'rotate', 'sel', 'Gira o que está escolhido'],
    ['scale', 'Escalar', 'S', 'scale', 'sel', 'Aumenta ou diminui o que está escolhido'],
    ['grid', 'Subdividir', 'W', 'subdivide', 'face', 'Divide as faces escolhidas em partes menores'],
    ['merge', 'Juntar', 'M', 'merge', 'merge', 'Junta os vértices escolhidos num só'],
    ['mirror', 'Inverter', 'N', 'flip', null, 'Vira o lado de fora das faces escolhidas'],
    ['trash', 'Apagar', 'X', 'remove', 'sel', 'Apaga o que está escolhido']
  ],
  rodar (nome) {
    if (nome === 'grab' || nome === 'rotate' || nome === 'scale') this.start(nome)
    else this[nome]()
  },
  mudaSuave (m) {
    const e = this.ent()
    if (!e) return
    mark()
    e.c.mesh.suave = m
    touch()
    VIEW.dirty = true
    refresh('insp')
  },
  irParaEsculpir () {
    const e = this.ent()
    this.exit()
    SCULPT.enter(e)
  },
  irParaPintar () {
    const e = this.ent()
    this.exit()
    PAINT.enter(e)
  },
  bar (show) {
    let b = $('#meshBar')
    if (!show) {
      if (b) b.remove()
      return
    }
    if (!b) {
      b = h('div', { id: 'meshBar', class: 'mesh-bar' })
      $('#c2').parentElement.append(b)
    }
    b.innerHTML = ''
    const btn = (icon, label, key, fn, on, need, dica) => h('button', { class: 'bsm' + (on ? ' on' : ''), title: `${T(dica || label)} (${key})`, onclick: fn, 'data-mk': key, 'data-need': need }, ic(icon), h('span', null, T(label)))
    const f = id => this.FERR.find(x => x[3] === id)
    const fb = id => {
      const x = f(id)
      return btn(x[0], x[1], x[2], () => this.rodar(id), false, x[4], x[5])
    }
    const modo = (m, icon, label, key) => btn(icon, label, key, () => this.setMode(m), this.mode === m)
    b.append(
      h('b', { class: 'mb-t' }, T('Modelagem')),
      barGrp('Escolher', modo('vert', 'vert', 'Vértice', '1'), modo('edge', 'edge', 'Aresta', '2'), modo('face', 'face', 'Face', '3')),
      h('i', { class: 'sep' }),
      barGrp('Criar', fb('extrude'), fb('inset'), fb('loopcut'), fb('bevel')),
      h('i', { class: 'sep' }),
      barGrp('Transformar', fb('grab'), fb('rotate'), fb('scale')),
      h('i', { class: 'sep' }),
      barGrp('Malha', fb('subdivide'), fb('merge'), fb('flip'), fb('remove')),
      h('i', { class: 'sep' }),
      barGrp('Ir pra', btn('sculpt', 'Esculpir', 'B', () => this.irParaEsculpir(), false, null, 'Esculpir como barro'), btn('pencil', 'Pintar', 'P', () => this.irParaPintar(), false, null, 'Pintar a textura no modelo'), btn('x', 'Sair', 'Tab', () => this.exit())))
    this.barState()
  },
  inspector (box, e) {
    const geo = this.geo()
    if (!geo) return
    const vs = this.verts()
    const chip = (label, on, fn, title) => h('button', { class: 'chip' + (on ? ' on' : ''), title: T(title), onclick: fn }, T(label))
    const total = this.mode === 'vert' ? geo.v.length : this.mode === 'edge' ? this.topo().edges.size : geo.f.length
    const chosen = this.mode === 'vert' ? vs.size : this.mode === 'edge' ? this.selE.size : this.selF.size
    const unit = this.mode === 'vert' ? 'vértices' : this.mode === 'edge' ? 'arestas' : 'faces'
    const pick = [
      INSP.row('Escolher', h('div', { class: 'chips' }, chip('Vértice', this.mode === 'vert', () => this.setMode('vert'), 'Pontos da malha (1)'), chip('Aresta', this.mode === 'edge', () => this.setMode('edge'), 'Linhas entre os pontos (2)'), chip('Face', this.mode === 'face', () => this.setMode('face'), 'Superfícies (3)'))),
      INSP.row('Escolhido', h('span', { class: 'mh-count' }, `${chosen} ${T('de')} ${total} ${T(unit)}`)),
      h('div', { class: 'sc-acts' },
        h('button', { class: 'bsm', title: T('Escolhe tudo (A)'), onclick: () => this.selectAll() }, ic('check'), h('span', null, T('Tudo'))),
        h('button', { class: 'bsm', title: T('Troca o que está escolhido pelo que não está (Ctrl+I)'), onclick: () => this.invertSel() }, ic('mirror'), h('span', null, T('Inverter'))),
        h('button', { class: 'bsm', title: T('Escolhe também os vizinhos do que já está escolhido (+)'), onclick: () => this.growSel() }, ic('plus'), h('span', null, T('Crescer'))),
        h('button', { class: 'bsm', title: T('Tira a escolha'), onclick: () => this.clearPick() }, ic('x'), h('span', null, T('Nada'))))
    ]
    const tools = h('div', { class: 'sc-tools mh-tools' }, this.FERR.map(x => h('button', { class: 'sc-t', title: T(x[5]), 'data-need': x[4], onclick: () => this.rodar(x[3]) }, ic(x[0]), h('span', null, T(x[1])), h('kbd', null, x[2]))))
    const rows = [
      INSP.sec('mesh:pick', 'Seleção', 'sel', '#ff9a3c', pick),
      INSP.sec('mesh:tools', 'Ferramentas', 'extrude', '#ff9a3c', [tools, h('div', { class: 'hint' }, T('Durante a ação, mexa o mouse. X, Y ou Z travam o eixo; clique confirma e Esc cancela. Dois cliques numa aresta pegam o loop inteiro.'))])
    ]
    if (vs.size) {
      const c = this.center(vs)
      const nums = h('div', { class: 'colr' })
      const axes3 = [0, 1, 2]
      axes3.forEach(j => {
        const i = h('input', { class: 'in', value: String(Math.round(c[j] * 1000) / 1000), title: 'XYZ'[j] })
        i.onchange = () => {
          const v = Number(i.value)
          if (!Number.isFinite(v)) return
          mark()
          const d = v - c[j]
          for (const k of vs) geo.v[k][j] = r3n(geo.v[k][j] + d)
          this.bump()
          touch()
          refresh('insp')
        }
        nums.append(i)
      })
      rows.push(INSP.sec('mesh:pos', 'Posição da escolha', 'move', '#ff9a3c', [INSP.row('Centro (local)', nums)]))
    }
    const suave = e.c.mesh.suave || 'auto'
    rows.push(INSP.sec('mesh:info', 'Malha', 'cube', '#ff9a3c', [
      INSP.row('Tamanho', h('span', null, `${this.count(geo.v.length, 'vértice', 'vértices')} · ${this.count(geo.f.length, 'face', 'faces')}`)),
      INSP.row('Sombreado', h('div', { class: 'chips' }, chip('Automático', suave === 'auto', () => this.mudaSuave('auto'), 'Suaviza só nas curvas'), chip('Liso', suave === 'tudo', () => this.mudaSuave('tudo'), 'Tudo suave, sem quinas'), chip('Facetado', suave === 'facetado', () => this.mudaSuave('facetado'), 'Mostra cada face'))),
      h('div', { class: 'sc-acts' },
        h('button', { class: 'bsm', onclick: () => this.irParaEsculpir() }, ic('sculpt'), h('span', null, T('Esculpir (B)'))),
        h('button', { class: 'bsm', onclick: () => this.irParaPintar() }, ic('pencil'), h('span', null, T('Pintar (P)')))),
      h('button', { class: 'bsm', style: { marginTop: '6px' }, onclick: () => this.exit() }, ic('x'), h('span', null, T('Sair da modelagem (Tab)')))
    ]))
    box.append(...rows)
    this.barState()
  }
}
function barGrp (titulo, ...itens) {
  return h('div', { class: 'mb-g' }, h('small', null, T(titulo)), h('div', { class: 'mb-r' }, ...itens))
}
const GEOCHECK = {
  chave (p) {
    return p.map(x => Math.round(x * 1e5)).join(',')
  },
  area (V, f) {
    let ax = 0
    let ay = 0
    let az = 0
    const p0 = V[f[0]]
    let i = 1
    while (i < f.length - 1) {
      const a = V[f[i]]
      const b = V[f[i + 1]]
      const u = [a[0] - p0[0], a[1] - p0[1], a[2] - p0[2]]
      const w = [b[0] - p0[0], b[1] - p0[1], b[2] - p0[2]]
      ax += u[1] * w[2] - u[2] * w[1]
      ay += u[2] * w[0] - u[0] * w[2]
      az += u[0] * w[1] - u[1] * w[0]
      i++
    }
    return Math.hypot(ax, ay, az) / 2
  },
  volume (V, faces) {
    let s = 0
    for (const f of faces) {
      const p0 = V[f[0]]
      let i = 1
      while (i < f.length - 1) {
        const a = V[f[i]]
        const b = V[f[i + 1]]
        s += p0[0] * (a[1] * b[2] - a[2] * b[1]) - p0[1] * (a[0] * b[2] - a[2] * b[0]) + p0[2] * (a[0] * b[1] - a[1] * b[0])
        i++
      }
    }
    return s / 6
  },
  orienta (faces) {
    const lados = new Map()
    faces.forEach((f, fi) => f.forEach((a, i) => {
      const b = f[(i + 1) % f.length]
      const k = a < b ? a + ':' + b : b + ':' + a
      const l = lados.get(k) || []
      l.push([fi, a, b])
      lados.set(k, l)
    }))
    const vira = new Array(faces.length).fill(null)
    const comps = []
    faces.forEach((f0, s) => {
      if (vira[s] !== null) return
      const comp = [s]
      vira[s] = false
      const fila = [s]
      while (fila.length) {
        const fi = fila.shift()
        const f = faces[fi]
        f.forEach((a, i) => {
          const b = f[(i + 1) % f.length]
          const da = vira[fi] ? b : a
          const k = a < b ? a + ':' + b : b + ':' + a
          for (const [gj, x] of lados.get(k) || []) {
            if (gj === fi || vira[gj] !== null) continue
            vira[gj] = x === da
            comp.push(gj)
            fila.push(gj)
          }
        })
      }
      comps.push(comp)
    })
    return { vira, comps, lados }
  },
  analisa (geo) {
    const V = (geo && geo.v) || []
    const F = (geo && geo.f) || []
    const r = { vertices: V.length, faces: F.length, nan: 0, duplicados: 0, degeneradas: 0, invertidas: 0, dentroPraFora: 0, soltos: 0, naoManifold: 0, bordas: 0 }
    const ruim = new Set()
    V.forEach((p, i) => {
      if (!Array.isArray(p) || p.length < 3 || !p.slice(0, 3).every(Number.isFinite)) {
        r.nan++
        ruim.add(i)
      }
    })
    const vistos = new Map()
    V.forEach((p, i) => {
      if (ruim.has(i)) return
      const k = this.chave(p)
      if (vistos.has(k)) r.duplicados++
      else vistos.set(k, i)
    })
    const usados = new Set()
    const boas = []
    for (const f of F) {
      const ok = Array.isArray(f) && f.every(i => Number.isInteger(i) && i >= 0 && i < V.length && !ruim.has(i))
      const uni = ok ? new Set(f) : null
      if (!ok || uni.size < 3 || uni.size < f.length || this.area(V, f) < 1e-10) {
        r.degeneradas++
        continue
      }
      for (const i of f) usados.add(i)
      boas.push(f)
    }
    V.forEach((p, i) => {
      if (!usados.has(i) && !ruim.has(i)) r.soltos++
    })
    const o = this.orienta(boas)
    for (const l of o.lados.values()) {
      if (l.length === 1) r.bordas++
      else if (l.length > 2) r.naoManifold++
    }
    for (const comp of o.comps) {
      const n = comp.filter(fi => o.vira[fi]).length
      r.invertidas += Math.min(n, comp.length - n)
      const fechado = comp.every(fi => boas[fi].every((a, i, f) => {
        const b = f[(i + 1) % f.length]
        return (o.lados.get(a < b ? a + ':' + b : b + ':' + a) || []).length === 2
      }))
      if (fechado && n * 2 <= comp.length) {
        const fs = comp.map(fi => o.vira[fi] ? boas[fi].slice().reverse() : boas[fi])
        if (this.volume(V, fs) < 0) r.dentroPraFora += comp.length
      }
    }
    r.problemas = r.nan + r.duplicados + r.degeneradas + r.invertidas + r.dentroPraFora + r.soltos + r.naoManifold
    return r
  },
  conserta (geo) {
    const V = geo.v || []
    const F0 = geo.f || []
    const fu0 = Array.isArray(geo.fu) && geo.fu.length === F0.length ? geo.fu : null
    const ruim = new Set()
    V.forEach((p, i) => {
      if (!Array.isArray(p) || p.length < 3 || !p.slice(0, 3).every(Number.isFinite)) ruim.add(i)
    })
    const mapa = new Map()
    const para = V.map((p, i) => {
      if (ruim.has(i)) return -1
      const k = this.chave(p)
      if (!mapa.has(k)) mapa.set(k, i)
      return mapa.get(k)
    })
    const faces = []
    const fus = []
    F0.forEach((f, fi) => {
      if (!Array.isArray(f)) return
      const g = []
      const u = []
      f.forEach((a, j) => {
        const b = Number.isInteger(a) && a >= 0 && a < V.length ? para[a] : -1
        if (b < 0) return
        if (g.length && g[g.length - 1] === b) return
        g.push(b)
        if (fu0) u.push(fu0[fi][j])
      })
      while (g.length > 1 && g[0] === g[g.length - 1]) {
        g.pop()
        u.pop()
      }
      if (new Set(g).size < 3 || new Set(g).size < g.length || this.area(V, g) < 1e-10) return
      faces.push(g)
      fus.push(u)
    })
    const o = this.orienta(faces)
    for (const comp of o.comps) {
      const n = comp.filter(fi => o.vira[fi]).length
      const contra = n * 2 > comp.length
      for (const fi of comp) {
        if (o.vira[fi] !== contra) {
          faces[fi].reverse()
          fus[fi].reverse()
        }
      }
      const fechado = comp.every(fi => faces[fi].every((a, i, f) => {
        const b = f[(i + 1) % f.length]
        return (o.lados.get(a < b ? a + ':' + b : b + ':' + a) || []).length === 2
      }))
      if (fechado && this.volume(V, comp.map(fi => faces[fi])) < 0) {
        for (const fi of comp) {
          faces[fi].reverse()
          fus[fi].reverse()
        }
      }
    }
    const novo = new Map()
    const nv = []
    for (const f of faces) {
      f.forEach((a, i) => {
        if (!novo.has(a)) {
          novo.set(a, nv.length)
          nv.push(V[a].slice(0, 3))
        }
        f[i] = novo.get(a)
      })
    }
    geo.v = nv
    geo.f = faces
    if (fu0) geo.fu = fus
    else delete geo.fu
    delete geo.fch
    delete geo.ch
    geo.ver = (geo.ver || 0) + 1
    return geo
  },
  texto (r) {
    if (!r.problemas) return T('Malha limpa') + ': ' + r.vertices + ' ' + T('vértices') + ', ' + r.faces + ' ' + T('faces') + (r.bordas ? ', ' + r.bordas + ' ' + T('arestas de borda (malha aberta)') : '') + '.'
    const p = []
    if (r.duplicados) p.push(r.duplicados + ' ' + T('vértices duplicados'))
    if (r.degeneradas) p.push(r.degeneradas + ' ' + T('faces quebradas'))
    if (r.invertidas) p.push(r.invertidas + ' ' + T('faces viradas ao contrário'))
    if (r.dentroPraFora) p.push(T('malha do avesso') + ' (' + r.dentroPraFora + ' ' + T('faces') + ')')
    if (r.nan) p.push(r.nan + ' ' + T('vértices com posição inválida'))
    if (r.soltos) p.push(r.soltos + ' ' + T('vértices soltos'))
    if (r.naoManifold) p.push(r.naoManifold + ' ' + T('arestas com mais de duas faces'))
    return p.join(', ') + '.'
  }
}

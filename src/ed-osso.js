const OSSO = {
  on: false,
  id: null,
  mode: 'pose',
  sel: '',
  anim: '',
  t: 0,
  playing: false,
  auto: true,
  espelho: true,
  tool: '',
  op: null,
  tmp: null,
  cache: new WeakMap(),
  SIDES: [[/\.E$/, '.D'], [/\.D$/, '.E'], [/\.L$/, '.R'], [/\.R$/, '.L'], [/_L$/, '_R'], [/_R$/, '_L'], [/Left/, 'Right'], [/Right/, 'Left'], [/left/, 'right'], [/right/, 'left']],
  can (e) {
    return !!(e && e.c.mesh && is3D() && e.layer !== 'ui')
  },
  ent () {
    return this.id ? ent(this.id) : null
  },
  sk () {
    const e = this.ent()
    return e ? e.c.esqueleto : null
  },
  ossos () {
    const s = this.sk()
    return s ? s.ossos || (s.ossos = []) : []
  },
  bone (id) {
    return this.ossos().find(o => o.id === id) || null
  },
  curAnim () {
    const s = this.sk()
    return s && this.anim ? (s.anims || []).find(a => a.id === this.anim) || null : null
  },
  enter (e) {
    if (PAINT.on) PAINT.exit()
    if (MESHED.on) MESHED.exit()
    if (SCULPT.on) SCULPT.exit()
    if (TERR.on) TERR.exit()
    if (!this.can(e)) {
      toast(T('Escolha um objeto 3D com malha pra montar o esqueleto.'), 'err')
      return
    }
    if (!e.c.esqueleto) {
      mark()
      e.c.esqueleto = R.newComp('esqueleto')
      touch()
    }
    this.on = true
    this.id = e.id
    this.op = null
    this.tmp = null
    this.playing = false
    const s = e.c.esqueleto
    this.mode = (s.ossos || []).length ? 'pose' : 'ossos'
    this.sel = ''
    this.anim = s.anims && s.anims.length && this.anim && s.anims.some(a => a.id === this.anim) ? this.anim : ''
    this.t = 0
    this.bar(true)
    this.timeline(true)
    VIEW.dirty = true
    refresh('insp')
  },
  exit () {
    if (this.op) this.cancel()
    this.on = false
    this.id = null
    this.playing = false
    this.tool = ''
    this.bar(false)
    this.timeline(false)
    VIEW.dirty = true
    refresh('insp')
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
  ray (sx, sy) {
    const r = VIEW.r3.ray(sx * VIEW.dpr, sy * VIEW.dpr)
    if (!r) return null
    const inv = R.R3D.M.inv(this.W())
    const o = R.R3D.M.xf(inv, r.o[0], r.o[1], r.o[2], 1)
    const d = R.R3D.M.xf(inv, r.d[0], r.d[1], r.d[2], 0)
    return { o: [o[0], o[1], o[2]], d: [d[0], d[1], d[2]] }
  },
  restGeo () {
    const e = this.ent()
    if (!e) return null
    const m = e.c.mesh
    const key = m.shape === 'model' ? 'm:' + m.model : m.shape === 'editavel' && m.geo ? 'e:' + (m.geo.ver || 0) : 'p:' + m.shape
    const old = this.cache.get(e)
    if (old && old.key === key) return old.g
    let g = null
    if (m.shape === 'model') g = ED.A.model[m.model] || null
    else if (m.shape === 'editavel' && m.geo) g = R.R3D.polyGeo(m.geo, 'auto')
    else g = R.R3D.polyGeo(R.R3D.primGeo(m.shape), 'auto')
    this.cache.set(e, { key, g })
    return g
  },
  hits (r) {
    const g = this.restGeo()
    if (!g || !r) return []
    const P = g.p
    const out = []
    const n = Math.floor(g.count / 3)
    let t = 0
    while (t < n) {
      const b = t * 9
      const e1 = [P[b + 3] - P[b], P[b + 4] - P[b + 1], P[b + 5] - P[b + 2]]
      const e2 = [P[b + 6] - P[b], P[b + 7] - P[b + 1], P[b + 8] - P[b + 2]]
      const d = r.d
      const pv = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]]
      const det = e1[0] * pv[0] + e1[1] * pv[1] + e1[2] * pv[2]
      t++
      if (Math.abs(det) < 1e-14) continue
      const inv = 1 / det
      const tv = [r.o[0] - P[b], r.o[1] - P[b + 1], r.o[2] - P[b + 2]]
      const u = (tv[0] * pv[0] + tv[1] * pv[1] + tv[2] * pv[2]) * inv
      if (u < 0 || u > 1) continue
      const qv = [tv[1] * e1[2] - tv[2] * e1[1], tv[2] * e1[0] - tv[0] * e1[2], tv[0] * e1[1] - tv[1] * e1[0]]
      const v = (d[0] * qv[0] + d[1] * qv[1] + d[2] * qv[2]) * inv
      if (v < 0 || u + v > 1) continue
      const tt = (e2[0] * qv[0] + e2[1] * qv[1] + e2[2] * qv[2]) * inv
      if (tt > 1e-5) out.push(tt)
    }
    return out.sort((a, b) => a - b)
  },
  inside (sx, sy, depth) {
    const r = this.ray(sx, sy)
    if (!r) return null
    const hs = this.hits(r)
    const at = t => [r.o[0] + r.d[0] * t, r.o[1] + r.d[1] * t, r.o[2] + r.d[2] * t]
    if (hs.length >= 2) return at((hs[0] + hs[1]) / 2)
    if (hs.length === 1) return at(hs[0])
    if (depth) return this.onPlane(sx, sy, depth)
    return null
  },
  onPlane (sx, sy, p) {
    const r = this.ray(sx, sy)
    if (!r) return null
    const eye = this.ray(VIEW.cv2.clientWidth / 2, VIEW.cv2.clientHeight / 2)
    const n = eye ? eye.d : r.d
    const den = r.d[0] * n[0] + r.d[1] * n[1] + r.d[2] * n[2]
    if (Math.abs(den) < 1e-9) return null
    const t = ((p[0] - r.o[0]) * n[0] + (p[1] - r.o[1]) * n[1] + (p[2] - r.o[2]) * n[2]) / den
    return [r.o[0] + r.d[0] * t, r.o[1] + r.d[1] * t, r.o[2] + r.d[2] * t]
  },
  bounds () {
    const g = this.restGeo()
    if (!g) return { min: [-0.5, 0, -0.5], max: [0.5, 1, 0.5] }
    return { min: g.min.slice(), max: g.max.slice() }
  },
  editPose () {
    const s = this.sk()
    if (!s) return {}
    const an = this.curAnim()
    const base = an ? R.R3D.SK.sample(an, this.t, an.loop !== false) : R.R3D.SK.still(s.pose)
    if (this.tmp && this.tmp.anim === this.anim && Math.abs(this.tmp.t - this.t) < 1e-6) Object.assign(base, this.tmp.over)
    return base
  },
  mats () {
    const os = this.ossos()
    const pose = this.op && this.op.preview ? this.op.preview : this.editPose()
    return { pose, M: R.R3D.SK.mats(os, pose) }
  },
  skins (ents) {
    const out = new Map()
    for (const e of ents) {
      const s = e.c.esqueleto
      if (!s || !e.c.mesh || !(s.ossos || []).length || e.active === false) continue
      if (this.on && this.id === e.id) {
        if (this.mode === 'ossos' && !this.op) continue
        const { M } = this.mats()
        this.stamp = (this.stamp || 0) + 1
        out.set(e, { ossos: s.ossos, mats: M, stamp: this.stamp })
        continue
      }
      const ks = Object.keys(s.pose || {})
      if (!ks.length) continue
      const sig = JSON.stringify(s.pose) + '|' + R.R3D.SK.sig(s.ossos)
      let c = this.cache.get(s)
      if (!c || c.sig !== sig) {
        this.stamp = (this.stamp || 0) + 1
        c = { sig, v: { ossos: s.ossos, mats: R.R3D.SK.mats(s.ossos, R.R3D.SK.still(s.pose)), stamp: this.stamp } }
        this.cache.set(s, c)
      }
      out.set(e, c.v)
    }
    return out
  },
  side (nome) {
    for (const [re, to] of this.SIDES) if (re.test(nome)) return nome.replace(re, to)
    return null
  },
  twin (o) {
    const n = this.side(o.nome || '')
    return n ? this.ossos().find(x => x !== o && x.nome === n) || null : null
  },
  uid () {
    return R.uid('o')
  },
  name (base) {
    const used = new Set(this.ossos().map(o => o.nome))
    if (!used.has(base)) return base
    let i = 2
    while (used.has(base + ' ' + i)) i++
    return base + ' ' + i
  },
  template (kind) {
    const e = this.ent()
    if (!e) return
    const B = this.bounds()
    const g = this.restGeo()
    const H = B.max[1] - B.min[1] || 1
    const y0 = B.min[1]
    const cx = (B.min[0] + B.max[0]) / 2
    const cz = (B.min[2] + B.max[2]) / 2
    const ws = B.max[0] - B.min[0]
    const ds = B.max[2] - B.min[2]
    const s = this.sk()
    mark()
    if (kind === 'corrente') {
      const ax = ws >= H && ws >= ds ? 0 : H >= ds ? 1 : 2
      const n = 4
      const lo = B.min.slice()
      const hi = B.max.slice()
      const mid = [cx, (B.min[1] + B.max[1]) / 2, cz]
      const out = []
      let i = 0
      while (i < n) {
        const a = mid.slice()
        const b = mid.slice()
        a[ax] = lo[ax] + (hi[ax] - lo[ax]) * i / n
        b[ax] = lo[ax] + (hi[ax] - lo[ax]) * (i + 1) / n
        if (ax === 1) {
          a[1] = lo[1] + (hi[1] - lo[1]) * i / n
          b[1] = lo[1] + (hi[1] - lo[1]) * (i + 1) / n
        }
        out.push({ id: 'elo' + (i + 1), nome: 'Elo ' + (i + 1), pai: i ? 'elo' + i : '', a, b })
        i++
      }
      s.ossos = out
    } else {
      const P = g ? g.p : null
      let footZ = 0
      let footN = 0
      let legX = 0
      let legN = 0
      let tipY = y0 + H * 0.42
      const tipX = ws / 2
      let armOuter = 0
      if (P) {
        let k = 0
        let lowY = Infinity
        const reach = ws / 2 * 0.85
        while (k < g.count) {
          const x = P[k * 3] - cx
          const y = P[k * 3 + 1] - y0
          const z = P[k * 3 + 2] - cz
          if (y < H * 0.06) {
            footZ += z
            footN++
          }
          if (y < H * 0.25) {
            legX += Math.abs(x)
            legN++
          }
          if (y > H * 0.6 && y < H * 0.78) armOuter = Math.max(armOuter, Math.abs(x))
          if (Math.abs(x) > reach && y > H * 0.2 && y < lowY) lowY = y
          k++
        }
        if (lowY < Infinity) tipY = y0 + lowY
      }
      const hanging = tipY < y0 + H * 0.62
      const frente = footN && footZ / footN < -ds * 0.04 ? -1 : 1
      const hx = legN ? Math.max(H * 0.04, Math.min(ws * 0.3, legX / legN)) : H * 0.09
      const sx = Math.min(H * 0.12, ws * 0.18)
      const Y = f => y0 + H * f
      const ax = hanging && armOuter > sx ? Math.max(sx, armOuter - H * 0.035) : sx
      const sh = hanging ? [ax, Y(0.79), cz] : [sx, Y(0.8), cz]
      const tip = hanging ? [ax, tipY + H * 0.02, cz] : [Math.max(sx + H * 0.05, tipX * 0.98), tipY + H * 0.02, cz]
      const L = t => [sh[0] + (tip[0] - sh[0]) * t, sh[1] + (tip[1] - sh[1]) * t, cz]
      const el = L(hanging ? 0.48 : 0.45)
      const wr = L(0.85)
      const mir = p => [cx - (p[0]), p[1], p[2]]
      const at = p => [cx + p[0], p[1], p[2]]
      const bone = (id, nome, pai, a, b, def) => ({ id, nome, pai, a: a.map(v => Math.round(v * 10000) / 10000), b: b.map(v => Math.round(v * 10000) / 10000), def: def === false ? false : undefined })
      const out = [
        bone('raiz', 'raiz', '', [cx, y0, cz], [cx, y0 + H * 0.08, cz], false),
        bone('quadril', 'quadril', 'raiz', [cx, Y(0.5), cz], [cx, Y(0.6), cz]),
        bone('coluna', 'coluna', 'quadril', [cx, Y(0.6), cz], [cx, Y(0.71), cz]),
        bone('peito', 'peito', 'coluna', [cx, Y(0.71), cz], [cx, Y(0.81), cz]),
        bone('pescoco', 'pescoço', 'peito', [cx, Y(0.81), cz], [cx, Y(0.87), cz]),
        bone('cabeca', 'cabeça', 'pescoco', [cx, Y(0.87), cz], [cx, Y(1), cz])
      ]
      for (const [sd, f] of [['E', at], ['D', p => mir(at(p))]]) {
        const s3 = p => f([p[0] * (frente > 0 ? 1 : -1), p[1], p[2]])
        out.push(bone('braco.' + sd, 'braço.' + sd, 'peito', s3(sh), s3(el)))
        out.push(bone('antebraco.' + sd, 'antebraço.' + sd, 'braco.' + sd, s3(el), s3(wr)))
        out.push(bone('mao.' + sd, 'mão.' + sd, 'antebraco.' + sd, s3(wr), s3(tip)))
        out.push(bone('coxa.' + sd, 'coxa.' + sd, 'quadril', s3([hx, Y(0.5), cz]), s3([hx, Y(0.27), cz])))
        out.push(bone('canela.' + sd, 'canela.' + sd, 'coxa.' + sd, s3([hx, Y(0.27), cz]), s3([hx, Y(0.05), cz])))
        out.push(bone('pe.' + sd, 'pé.' + sd, 'canela.' + sd, s3([hx, Y(0.05), cz]), s3([hx, Y(0.01), cz + frente * H * 0.07])))
      }
      s.ossos = out.map(o => {
        if (o.def === undefined) delete o.def
        return o
      })
      s.frente = frente
    }
    s.pose = {}
    this.sel = ''
    this.mode = 'ossos'
    touch()
    this.refresh()
    toast(kind === 'corrente' ? T('Corrente criada: arraste as juntas pra ajustar.') : T('Esqueleto humano criado: arraste as juntas (bolinhas) pra encaixar no modelo.'), 'ok', 5000)
  },
  refresh () {
    this.bar(true)
    this.timeline(true)
    VIEW.dirty = true
    refresh('insp')
  },
  setMode (m) {
    if (this.op) this.cancel()
    this.mode = m
    this.tool = ''
    this.refresh()
  },
  posed (M, i, p) {
    return M ? R.R3D.SK.xf(M, i, p) : p
  },
  screenBones () {
    const os = this.ossos()
    const W = this.W()
    const { M } = this.mode === 'ossos' && !(this.op && this.op.preview) ? { M: null } : this.mats()
    return os.map((o, i) => {
      const a = this.posed(M, i, o.a)
      const b = this.posed(M, i, o.b)
      return { o, i, a, b, sa: this.scr(a, W), sb: this.scr(b, W) }
    })
  },
  pick (sx, sy) {
    let best = null
    let bd = 12
    for (const x of this.screenBones()) {
      if (!x.sa || !x.sb) continue
      const dx = x.sb[0] - x.sa[0]
      const dy = x.sb[1] - x.sa[1]
      const l2 = dx * dx + dy * dy
      let t = l2 > 1e-6 ? ((sx - x.sa[0]) * dx + (sy - x.sa[1]) * dy) / l2 : 0
      t = Math.max(0, Math.min(1, t))
      const d = Math.hypot(sx - (x.sa[0] + dx * t), sy - (x.sa[1] + dy * t))
      if (d < bd) {
        bd = d
        best = x
      }
    }
    return best
  },
  pickJoint (sx, sy) {
    let best = null
    let bd = 10
    for (const x of this.screenBones()) {
      for (const [end, s] of [['a', x.sa], ['b', x.sb]]) {
        if (!s) continue
        const d = Math.hypot(sx - s[0], sy - s[1])
        if (d < bd || (d === bd && x.o.id === this.sel)) {
          bd = d
          best = { o: x.o, end }
        }
      }
    }
    return best
  },
  down (ev, sx, sy) {
    if (ev.button !== 0) {
      if (this.op) {
        this.cancel()
        return true
      }
      return false
    }
    if (ev.altKey) return false
    if (this.op) {
      this.confirm()
      return true
    }
    if (this.mode === 'ossos' && this.tool === 'novo') {
      const s = this.bone(this.sel)
      let a = null
      if (s) {
        const sb = this.scr(s.b)
        if (sb && Math.hypot(sb[0] - sx, sb[1] - sy) < 14) a = s.b.slice()
      }
      if (!a) a = this.inside(sx, sy, this.bounds().max.map((v, j) => (v + this.bounds().min[j]) / 2))
      if (!a) return true
      this.op = { kind: 'novo', a, b: a.slice(), pai: s ? s.id : '' }
      return true
    }
    if (this.mode === 'ossos') {
      const j = this.pickJoint(sx, sy)
      if (j) {
        this.sel = j.o.id
        mark()
        this.op = { kind: 'junta', o: j.o, end: j.end, from: j.o[j.end].slice(), snap: JSON.stringify(this.ossos()) }
        this.refresh()
        return true
      }
    }
    const b = this.pick(sx, sy)
    this.sel = b ? b.o.id : ''
    this.refresh()
    return true
  },
  move (sx, sy) {
    this.mouse = [sx, sy]
    const op = this.op
    if (!op) return false
    if (op.kind === 'novo') {
      const p = this.inside(sx, sy, op.a) || this.onPlane(sx, sy, op.a)
      if (p) op.b = p
      VIEW.dirty = true
      return true
    }
    if (op.kind === 'junta') {
      const p = this.onPlane(sx, sy, op.from)
      if (!p) return true
      this.moveJoint(op.o, op.end, p)
      VIEW.dirty = true
      return true
    }
    if (op.kind === 'girar' || op.kind === 'mover') {
      this.update(sx, sy)
      VIEW.dirty = true
      return true
    }
    return false
  },
  up () {
    const op = this.op
    if (!op) return false
    if (op.kind === 'novo') {
      this.op = null
      if (Math.hypot(op.b[0] - op.a[0], op.b[1] - op.a[1], op.b[2] - op.a[2]) < 1e-3) {
        VIEW.dirty = true
        return true
      }
      mark()
      const id = this.uid()
      this.ossos().push({ id, nome: this.name(T('Osso')), pai: op.pai, a: op.a.map(v => Math.round(v * 10000) / 10000), b: op.b.map(v => Math.round(v * 10000) / 10000) })
      this.sel = id
      touch()
      this.refresh()
      return true
    }
    if (op.kind === 'junta') {
      this.op = null
      touch()
      this.refresh()
      return true
    }
    return false
  },
  moveJoint (o, end, p) {
    const old = o[end].slice()
    const set = (b, k, v) => {
      b[k] = v.map(x => Math.round(x * 10000) / 10000)
    }
    const same = (q, r) => Math.hypot(q[0] - r[0], q[1] - r[1], q[2] - r[2]) < 1e-4
    const links = []
    for (const b of this.ossos()) {
      if (b !== o && same(b.a, old)) links.push([b, 'a'])
      if (b !== o && same(b.b, old)) links.push([b, 'b'])
    }
    set(o, end, p)
    for (const [b, k] of links) set(b, k, p)
    const tw = this.espelho ? this.twin(o) : null
    if (tw) {
      const cx = (this.bounds().min[0] + this.bounds().max[0]) / 2
      const m = [2 * cx - p[0], p[1], p[2]]
      const told = tw[end].slice()
      const tl = []
      for (const b of this.ossos()) {
        if (b !== tw && same(b.a, told)) tl.push([b, 'a'])
        if (b !== tw && same(b.b, told)) tl.push([b, 'b'])
      }
      set(tw, end, m)
      for (const [b, k] of tl) set(b, k, m)
    }
  },
  remove () {
    const o = this.bone(this.sel)
    if (!o) return
    mark()
    const s = this.sk()
    for (const b of s.ossos) if (b.pai === o.id) b.pai = o.pai || ''
    s.ossos = s.ossos.filter(b => b !== o)
    delete s.pose[o.id]
    for (const an of s.anims || []) delete an.chaves[o.id]
    this.sel = ''
    touch()
    this.refresh()
  },
  parentRot (pose, o) {
    const os = this.ossos()
    const O = R.R3D.SK.order(os)
    const SK = R.R3D.SK
    const acc = new Map()
    for (const i of O.ord) {
      const b = os[i]
      const pi = O.par[i]
      const q = pose[b.id] && pose[b.id].q ? pose[b.id].q : SK.I
      acc.set(b.id, pi >= 0 ? SK.qm(acc.get(os[pi].id), q) : q)
    }
    return o.pai && acc.has(o.pai) ? acc.get(o.pai) : SK.I
  },
  start (kind) {
    const o = this.bone(this.sel)
    if (!o || this.mode !== 'pose') {
      if (this.mode !== 'pose') toast(T('Mude pra Pose (botão no topo) pra girar os ossos.'), 'err')
      else toast(T('Escolha um osso primeiro (clique nele).'), 'err')
      return
    }
    const pose = this.editPose()
    const cur = pose[o.id] || { q: R.R3D.SK.I, p: null }
    const os = this.ossos()
    const i = os.indexOf(o)
    const M = R.R3D.SK.mats(os, pose)
    const head = R.R3D.SK.xf(M, i, o.a)
    const sh = this.scr(head)
    this.op = { kind: kind === 'mover' ? 'mover' : 'girar', o, base: pose, q0: cur.q, p0: cur.p ? cur.p.slice() : [0, 0, 0], head, sh, m0: (this.mouse || sh || [0, 0]).slice(), axis: '', P: this.parentRot(pose, o), preview: pose, val: 0 }
    VIEW.dirty = true
    this.bar(true)
  },
  axisDir (op) {
    if (op.axis === 'x') return [1, 0, 0]
    if (op.axis === 'y') return [0, 1, 0]
    if (op.axis === 'z') return [0, 0, 1]
    const r = this.ray(VIEW.cv2.clientWidth / 2, VIEW.cv2.clientHeight / 2)
    const d = r ? r.d : [0, 0, -1]
    const l = Math.hypot(d[0], d[1], d[2]) || 1
    return [-d[0] / l, -d[1] / l, -d[2] / l]
  },
  update (sx, sy) {
    const op = this.op
    const SK = R.R3D.SK
    const pose = Object.assign({}, op.base)
    if (op.kind === 'girar') {
      if (!op.sh) return
      const a0 = Math.atan2(op.m0[1] - op.sh[1], op.m0[0] - op.sh[0])
      const a1 = Math.atan2(sy - op.sh[1], sx - op.sh[0])
      let ang = (a1 - a0) * 180 / Math.PI
      if (this.snapOn) ang = Math.round(ang / 15) * 15
      op.val = ang
      const ax = this.axisDir(op)
      const Q = SK.qa(ax, op.axis ? ang : -ang)
      const loc = SK.qm(SK.qm(SK.qi(op.P), Q), op.P)
      pose[op.o.id] = { q: SK.qn(SK.qm(loc, op.q0)), p: op.p0 }
    } else {
      const now = this.onPlane(sx, sy, op.head)
      const was = this.onPlane(op.m0[0], op.m0[1], op.head)
      if (!now || !was) return
      let d = [now[0] - was[0], now[1] - was[1], now[2] - was[2]]
      if (op.axis) d = d.map((v, j) => j === 'xyz'.indexOf(op.axis) ? v : 0)
      const R3 = SK.qmat(SK.qi(op.P))
      const dl = [R3[0] * d[0] + R3[1] * d[1] + R3[2] * d[2], R3[3] * d[0] + R3[4] * d[1] + R3[5] * d[2], R3[6] * d[0] + R3[7] * d[1] + R3[8] * d[2]]
      op.val = Math.hypot(d[0], d[1], d[2])
      pose[op.o.id] = { q: op.q0, p: [op.p0[0] + dl[0], op.p0[1] + dl[1], op.p0[2] + dl[2]] }
    }
    op.preview = pose
  },
  confirm () {
    const op = this.op
    if (!op) return
    this.op = null
    if (op.kind === 'girar' || op.kind === 'mover') {
      const v = op.preview[op.o.id]
      if (v) this.write(op.o.id, v)
    }
    this.bar(true)
    VIEW.dirty = true
  },
  cancel () {
    const op = this.op
    this.op = null
    if (op && op.kind === 'junta' && op.snap) {
      this.sk().ossos = JSON.parse(op.snap)
      touch()
    }
    this.bar(true)
    VIEW.dirty = true
  },
  clean (v) {
    const q = R.R3D.SK.qn(v.q || R.R3D.SK.I)
    const o = { q: q.map(x => Math.round(x * 100000) / 100000) }
    if (v.p && Math.hypot(v.p[0], v.p[1], v.p[2]) > 1e-6) o.p = v.p.map(x => Math.round(x * 100000) / 100000)
    return o
  },
  write (id, v, all) {
    const s = this.sk()
    if (!s) return
    mark()
    const an = this.curAnim()
    if (!an) {
      s.pose[id] = this.clean(v)
      touch()
      refresh('insp')
      return
    }
    if (!this.auto && !all) {
      if (!this.tmp || this.tmp.anim !== this.anim || Math.abs(this.tmp.t - this.t) > 1e-6) this.tmp = { anim: this.anim, t: this.t, over: {} }
      this.tmp.over[id] = v
      VIEW.dirty = true
      refresh('insp')
      return
    }
    this.setKey(an, id, this.t, v)
    touch()
    this.timeline(true)
    refresh('insp')
  },
  setKey (an, id, t, v) {
    const ks = an.chaves[id] || (an.chaves[id] = [])
    const k = Object.assign({ t: Math.round(t * 1000) / 1000 }, this.clean(v))
    const i = ks.findIndex(x => Math.abs(x.t - k.t) < 1 / 240)
    if (i >= 0) ks[i] = k
    else {
      ks.push(k)
      ks.sort((a, b) => a.t - b.t)
    }
  },
  keyNow (all) {
    const s = this.sk()
    const an = this.curAnim()
    if (!s) return
    if (!an) {
      toast(T('Crie uma animação primeiro (botão + embaixo).'), 'err')
      return
    }
    const pose = this.editPose()
    const ids = all ? this.ossos().map(o => o.id) : this.sel ? [this.sel] : []
    if (!ids.length) {
      toast(T('Escolha um osso (ou use Shift+I pra marcar todos).'), 'err')
      return
    }
    mark()
    for (const id of ids) this.setKey(an, id, this.t, pose[id] || { q: R.R3D.SK.I })
    this.tmp = null
    touch()
    this.timeline(true)
    VIEW.dirty = true
  },
  delKey (all) {
    const an = this.curAnim()
    if (!an) return
    mark()
    const ids = all ? Object.keys(an.chaves) : [this.sel]
    let n = 0
    for (const id of ids) {
      const ks = an.chaves[id]
      if (!ks) continue
      const before = ks.length
      an.chaves[id] = ks.filter(k => Math.abs(k.t - this.t) > 1 / 240)
      n += before - an.chaves[id].length
      if (!an.chaves[id].length) delete an.chaves[id]
    }
    if (n) touch()
    this.timeline(true)
    VIEW.dirty = true
  },
  reset (what) {
    const o = this.bone(this.sel)
    const pose = this.editPose()
    const ids = o ? [o.id] : this.ossos().map(b => b.id)
    if (!ids.length) return
    mark()
    for (const id of ids) {
      const cur = pose[id] || {}
      const v = what === 'q' ? { q: R.R3D.SK.I, p: cur.p } : what === 'p' ? { q: cur.q || R.R3D.SK.I, p: null } : { q: R.R3D.SK.I, p: null }
      if (this.curAnim()) {
        if (this.auto) this.setKey(this.curAnim(), id, this.t, v)
      } else {
        if (what === 'all' || (!v.p && Math.abs(v.q[3]) > 0.99999)) delete this.sk().pose[id]
        else this.sk().pose[id] = this.clean(v)
      }
    }
    touch()
    this.timeline(true)
    VIEW.dirty = true
    refresh('insp')
  },
  mirrorPose () {
    const SK = R.R3D.SK
    const pose = this.editPose()
    const out = {}
    for (const o of this.ossos()) {
      const tw = this.twin(o)
      const src = pose[tw ? tw.id : o.id]
      if (!src) continue
      const q = src.q || SK.I
      out[o.id] = { q: [q[0], -q[1], -q[2], q[3]], p: src.p ? [-src.p[0], src.p[1], src.p[2]] : null }
    }
    mark()
    const an = this.curAnim()
    for (const o of this.ossos()) {
      const v = out[o.id] || { q: SK.I, p: null }
      if (an) this.setKey(an, o.id, this.t, v)
      else if (out[o.id]) this.sk().pose[o.id] = this.clean(v)
      else delete this.sk().pose[o.id]
    }
    touch()
    this.timeline(true)
    VIEW.dirty = true
    refresh('insp')
  },
  newAnim (nome, dur) {
    const s = this.sk()
    if (!s) return null
    mark()
    s.anims = s.anims || []
    const an = { id: R.uid('an'), nome: uniqueName(nome || T('Animação'), s.anims.map(a => a.nome)), dur: dur || 1, loop: true, chaves: {} }
    s.anims.push(an)
    this.anim = an.id
    this.t = 0
    this.tmp = null
    touch()
    this.refresh()
    return an
  },
  delAnim () {
    const s = this.sk()
    const an = this.curAnim()
    if (!s || !an) return
    mark()
    s.anims = s.anims.filter(a => a !== an)
    if (s.tocar === an.nome) s.tocar = ''
    this.anim = ''
    this.playing = false
    touch()
    this.refresh()
  },
  async renameAnim () {
    const an = this.curAnim()
    if (!an) return
    const inp = h('input', { class: 'in', value: an.nome, style: { width: '100%' } })
    const ok = await modal({ title: T('Nome da animação'), body: inp, acts: [{ label: T('Cancelar'), value: false }, { label: T('Salvar'), value: true, kind: 'pri' }] })
    if (!ok) return
    const v = inp.value.trim()
    if (!v) return
    mark()
    const s = this.sk()
    if (s.tocar === an.nome) s.tocar = v
    an.nome = v
    touch()
    this.refresh()
  },
  role (r) {
    const os = this.ossos()
    const by = re => os.find(o => re.test(o.nome) || re.test(o.id)) || null
    const T2 = {
      quadril: /^(quadril|hips?|pelvis|mixamorig:?hips)$/i,
      coluna: /^(coluna|spine|spine\.?0*1?|mixamorig:?spine)$/i,
      peito: /^(peito|chest|spine\.?0*2|upperchest|mixamorig:?spine[12])$/i,
      pescoco: /^(pescoço|pescoco|neck|mixamorig:?neck)$/i,
      cabeca: /^(cabeça|cabeca|head|mixamorig:?head)$/i,
      'braco.E': /^(braço\.E|braco\.E|upper_?arm[._]?l|l(eft)?_?upper_?arm|mixamorig:?leftarm|leftarm)$/i,
      'braco.D': /^(braço\.D|braco\.D|upper_?arm[._]?r|r(ight)?_?upper_?arm|mixamorig:?rightarm|rightarm)$/i,
      'antebraco.E': /^(antebraço\.E|antebraco\.E|fore_?arm[._]?l|l(eft)?_?fore_?arm|mixamorig:?leftforearm|leftforearm)$/i,
      'antebraco.D': /^(antebraço\.D|antebraco\.D|fore_?arm[._]?r|r(ight)?_?fore_?arm|mixamorig:?rightforearm|rightforearm)$/i,
      'coxa.E': /^(coxa\.E|thigh[._]?l|l(eft)?_?thigh|upper_?leg[._]?l|mixamorig:?leftupleg|leftupleg)$/i,
      'coxa.D': /^(coxa\.D|thigh[._]?r|r(ight)?_?thigh|upper_?leg[._]?r|mixamorig:?rightupleg|rightupleg)$/i,
      'canela.E': /^(canela\.E|shin[._]?l|calf[._]?l|lower_?leg[._]?l|mixamorig:?leftleg|leftleg)$/i,
      'canela.D': /^(canela\.D|shin[._]?r|calf[._]?r|lower_?leg[._]?r|mixamorig:?rightleg|rightleg)$/i
    }
    return T2[r] ? by(T2[r]) : null
  },
  preset (kind) {
    const SK = R.R3D.SK
    const s = this.sk()
    const os = this.ossos()
    if (!s || !os.length) return
    const roles = ['quadril', 'coluna', 'peito', 'pescoco', 'cabeca', 'braco.E', 'braco.D', 'antebraco.E', 'antebraco.D', 'coxa.E', 'coxa.D', 'canela.E', 'canela.D']
    const B = {}
    for (const r of roles) B[r] = this.role(r)
    if (!B['coxa.E'] || !B['coxa.D'] || !B['canela.E'] || !B['canela.D']) {
      toast(T('As animações prontas precisam de um esqueleto humano (use o botão Humano).'), 'err', 5000)
      return
    }
    const fr = s.frente === -1 ? -1 : 1
    const H = (this.bounds().max[1] - this.bounds().min[1]) || 1
    const X = d => SK.qa([1, 0, 0], d * fr)
    const Y = d => SK.qa([0, 1, 0], d)
    const Z = d => SK.qa([0, 0, 1], d)
    const lower = r => {
      const o = B[r]
      if (!o) return SK.I
      const d = [o.b[0] - o.a[0], o.b[1] - o.a[1], o.b[2] - o.a[2]]
      const l = Math.hypot(d[0], d[1], d[2]) || 1
      if (Math.abs(d[1]) / l > 0.6) return SK.I
      return Z(d[0] > 0 ? -72 : 72)
    }
    const P = {
      parado: { dur: 2.4, loop: true, at: [0, 1.2], k: (t, i) => ({ peito: X(i ? 2.5 : 0), cabeca: X(i ? -1.5 : 1), 'braco.E': SK.qm(Z(i ? 3 : 0), lower('braco.E')), 'braco.D': SK.qm(Z(i ? -3 : 0), lower('braco.D')), 'antebraco.E': X(-8), 'antebraco.D': X(-8), quadril: { q: SK.I, p: [0, i ? -0.005 * H : 0, 0] } }) },
      andar: { dur: 1, loop: true, at: [0, 0.25, 0.5, 0.75], k: (t, i) => {
        const L = [-25, 0, 25, 0][i]
        const kL = [5, 15, 10, 50][i]
        const kR = [10, 50, 5, 15][i]
        return { 'coxa.E': X(L), 'coxa.D': X(-L), 'canela.E': X(kL), 'canela.D': X(kR), 'braco.E': SK.qm(X(-L * 0.8), lower('braco.E')), 'braco.D': SK.qm(X(L * 0.8), lower('braco.D')), 'antebraco.E': X(-15), 'antebraco.D': X(-15), quadril: { q: Y([6, 0, -6, 0][i]), p: [0, [-0.02, 0.012, -0.02, 0.012][i] * H, 0] }, coluna: SK.qm(Y([-5, 0, 5, 0][i]), X(3)), cabeca: Y([2, 0, -2, 0][i]) }
      } },
      correr: { dur: 0.62, loop: true, at: [0, 0.155, 0.31, 0.465], k: (t, i) => {
        const L = [-45, 0, 40, 0][i]
        const kL = [20, 40, 30, 95][i]
        const kR = [30, 95, 20, 40][i]
        return { 'coxa.E': X(L), 'coxa.D': X(-L), 'canela.E': X(kL), 'canela.D': X(kR), 'braco.E': SK.qm(X(-L * 1.1), lower('braco.E')), 'braco.D': SK.qm(X(L * 1.1), lower('braco.D')), 'antebraco.E': X(-75), 'antebraco.D': X(-75), quadril: { q: Y([10, 0, -10, 0][i]), p: [0, [-0.035, 0.03, -0.035, 0.03][i] * H, 0] }, coluna: SK.qm(Y([-8, 0, 8, 0][i]), X(12)), cabeca: X(-6) }
      } },
      pular: { dur: 1, loop: false, at: [0, 0.18, 0.36, 0.58, 0.82, 1], k: (t, i) => {
        const crouch = [0, 1, 0, 0, 0.8, 0][i]
        const tuck = [0, 0, 0, 1, 0, 0][i]
        const up = [0, 0, 1, 0.4, 0, 0][i]
        return { 'coxa.E': X(-40 * crouch - 50 * tuck), 'coxa.D': X(-40 * crouch - 50 * tuck), 'canela.E': X(70 * crouch + 80 * tuck), 'canela.D': X(70 * crouch + 80 * tuck), 'braco.E': SK.qm(X(30 * crouch - 150 * up - 40 * tuck), lower('braco.E')), 'braco.D': SK.qm(X(30 * crouch - 150 * up - 40 * tuck), lower('braco.D')), 'antebraco.E': X(-20), 'antebraco.D': X(-20), coluna: X(20 * crouch + 10 * tuck), quadril: { q: SK.I, p: [0, -0.12 * H * crouch, 0] } }
      } },
      acenar: { dur: 1.2, loop: true, at: [0, 0.3, 0.6, 0.9], k: (t, i) => ({ 'braco.D': SK.qm(Z(-150), lower('braco.D')), 'antebraco.D': Z([25, -10, 25, -10][i]), 'braco.E': lower('braco.E'), cabeca: Z([3, 0, -3, 0][i]), coluna: Y(-6) }) },
      soco: { dur: 0.6, loop: false, at: [0, 0.15, 0.3, 0.6], k: (t, i) => {
        const hit = [0, 0.3, 1, 0][i]
        return { 'braco.D': SK.qm(X(-85 * hit), lower('braco.D')), 'antebraco.D': X(-60 * (1 - hit)), 'braco.E': SK.qm(X(-30), lower('braco.E')), 'antebraco.E': X(-90), coluna: Y(-25 * hit + 10 * (1 - hit) * (i ? 1 : 0)), quadril: Y(-10 * hit), 'coxa.E': X(-10), 'canela.E': X(10), 'coxa.D': X(10), 'canela.D': X(15) }
      } }
    }
    const def = P[kind]
    if (!def) return
    const nomes = { parado: T('Parado'), andar: T('Andar'), correr: T('Correr'), pular: T('Pular'), acenar: T('Acenar'), soco: T('Soco') }
    const an = this.newAnim(nomes[kind], def.dur)
    an.loop = def.loop
    const O = SK.order(os)
    def.at.forEach((t, i) => {
      const want = def.k(t, i)
      const acc = new Map()
      const local = {}
      for (const ix of O.ord) {
        const o = os[ix]
        const pa = O.par[ix] >= 0 ? acc.get(os[O.par[ix]].id) : SK.I
        const role = roles.find(r => B[r] === o)
        const w = role ? want[role] : null
        let q = SK.I
        let p = null
        if (w) {
          const Q = w.q ? w.q : w
          p = w.p || null
          q = SK.qn(SK.qm(SK.qm(SK.qi(pa), Q), pa))
        }
        acc.set(o.id, SK.qm(pa, q))
        local[o.id] = { q, p }
      }
      for (const o of os) {
        const role = roles.find(r => B[r] === o)
        if (!role || !want[role]) continue
        this.setKey(an, o.id, t, local[o.id])
      }
    })
    if (!def.loop) {
      for (const id of Object.keys(an.chaves)) {
        const ks = an.chaves[id]
        if (ks.length && ks[ks.length - 1].t < def.dur) this.setKey(an, id, def.dur, ks[ks.length - 1])
      }
    }
    if (!s.tocar && kind !== 'pular' && kind !== 'soco') s.tocar = an.nome
    this.mode = 'pose'
    this.playing = true
    touch()
    this.refresh()
    toast(`${T('Animação pronta criada')}: ${an.nome}`, 'ok')
  },
  tick (dt) {
    if (!this.on || !this.playing) return false
    const an = this.curAnim()
    if (!an) {
      this.playing = false
      return false
    }
    const dur = Math.max(0.05, Number(an.dur) || 1)
    this.t += dt
    if (this.t > dur) {
      if (an.loop !== false) this.t = this.t % dur
      else {
        this.t = dur
        this.playing = false
        this.bar(true)
      }
    }
    this.drawTime()
    return true
  },
  key (ev) {
    const k = ev.key
    const lk = k.toLowerCase()
    const mod = ev.ctrlKey || ev.metaKey
    if (this.op) {
      if (k === 'Escape') {
        this.cancel()
        return true
      }
      if (k === 'Enter') {
        this.confirm()
        return true
      }
      if (['x', 'y', 'z'].includes(lk) && (this.op.kind === 'girar' || this.op.kind === 'mover')) {
        this.op.axis = this.op.axis === lk ? '' : lk
        if (this.mouse) this.update(this.mouse[0], this.mouse[1])
        VIEW.dirty = true
        return true
      }
      return true
    }
    if (mod) return false
    if (k === 'Escape' || k === 'Tab' || (lk === 'k' && !ev.shiftKey)) {
      this.exit()
      return true
    }
    if (k === ' ') {
      if (this.curAnim()) {
        this.playing = !this.playing
        this.bar(true)
      }
      return true
    }
    if (this.mode === 'pose') {
      if (lk === 'r' && ev.altKey) {
        this.reset('q')
        return true
      }
      if (lk === 'g' && ev.altKey) {
        this.reset('p')
        return true
      }
      if (lk === 'r') {
        this.start('girar')
        return true
      }
      if (lk === 'g') {
        this.start('mover')
        return true
      }
      if (lk === 'i') {
        this.keyNow(ev.shiftKey)
        return true
      }
      if (lk === 'm') {
        this.mirrorPose()
        return true
      }
    }
    if (this.mode === 'ossos') {
      if (lk === 'b' || lk === 'e') {
        this.tool = this.tool === 'novo' ? '' : 'novo'
        this.bar(true)
        return true
      }
      if (k === 'Delete' || lk === 'x') {
        this.remove()
        return true
      }
    }
    if (k === '1') {
      this.setMode('ossos')
      return true
    }
    if (k === '2') {
      this.setMode('pose')
      return true
    }
    return false
  },
  draw (g) {
    if (!this.ent()) {
      this.exit()
      return
    }
    const xs = this.screenBones()
    g.save()
    g.lineCap = 'round'
    for (const x of xs) {
      if (!x.sa || !x.sb) continue
      const on = x.o.id === this.sel
      const dx = x.sb[0] - x.sa[0]
      const dy = x.sb[1] - x.sa[1]
      const l = Math.hypot(dx, dy) || 1
      const nx = -dy / l
      const ny = dx / l
      const w = Math.min(7, Math.max(3, l * 0.12))
      const m = [x.sa[0] + dx * 0.18, x.sa[1] + dy * 0.18]
      g.beginPath()
      g.moveTo(x.sa[0], x.sa[1])
      g.lineTo(m[0] + nx * w, m[1] + ny * w)
      g.lineTo(x.sb[0], x.sb[1])
      g.lineTo(m[0] - nx * w, m[1] - ny * w)
      g.closePath()
      g.fillStyle = on ? '#ffd23ccc' : x.o.def === false ? '#9aa0b866' : '#7ef3ff55'
      g.strokeStyle = on ? '#fff3b0' : '#05030acc'
      g.lineWidth = on ? 2 : 1.4
      g.fill()
      g.stroke()
      if (this.mode === 'ossos') {
        for (const s of [x.sa, x.sb]) {
          g.beginPath()
          g.arc(s[0], s[1], on ? 5 : 4, 0, Math.PI * 2)
          g.fillStyle = on ? '#ffd23c' : '#e9e4ff'
          g.fill()
          g.strokeStyle = '#05030a'
          g.lineWidth = 1.5
          g.stroke()
        }
      }
    }
    const o = this.bone(this.sel)
    const xo = o ? xs.find(x => x.o === o) : null
    if (xo && xo.sa && xo.sb) {
      g.font = '600 12px system-ui, sans-serif'
      g.fillStyle = '#05030acc'
      const txt = o.nome
      const tw = g.measureText(txt).width
      const px = (xo.sa[0] + xo.sb[0]) / 2 + 10
      const py = (xo.sa[1] + xo.sb[1]) / 2 - 10
      g.fillRect(px - 4, py - 13, tw + 8, 18)
      g.fillStyle = '#ffd23c'
      g.fillText(txt, px, py)
    }
    const op = this.op
    if (op && op.kind === 'novo') {
      const a = this.scr(op.a)
      const b = this.scr(op.b)
      if (a && b) {
        g.strokeStyle = '#ffd23c'
        g.lineWidth = 3
        g.setLineDash([6, 4])
        g.beginPath()
        g.moveTo(a[0], a[1])
        g.lineTo(b[0], b[1])
        g.stroke()
        g.setLineDash([])
      }
    }
    if (op && (op.kind === 'girar' || op.kind === 'mover') && op.sh) {
      g.strokeStyle = op.axis === 'x' ? '#ff5a5a' : op.axis === 'y' ? '#5aff8a' : op.axis === 'z' ? '#5a9aff' : '#ffd23c'
      g.setLineDash([4, 4])
      g.lineWidth = 1.5
      g.beginPath()
      g.moveTo(op.sh[0], op.sh[1])
      if (this.mouse) g.lineTo(this.mouse[0], this.mouse[1])
      g.stroke()
      g.setLineDash([])
      const label = op.kind === 'girar' ? `${Math.round(op.val)}°` : `${(Math.round(op.val * 100) / 100).toLocaleString()} m`
      const ax = op.axis ? ' · ' + op.axis.toUpperCase() : ''
      g.font = '600 12px system-ui, sans-serif'
      g.fillStyle = '#05030acc'
      const t2 = (op.kind === 'girar' ? T('Girando') : T('Movendo')) + ' ' + label + ax + ' · ' + T('X Y Z travam · clique confirma · Esc cancela')
      const tw = g.measureText(t2).width
      g.fillRect(10, 10, tw + 12, 20)
      g.fillStyle = '#ffd23c'
      g.fillText(t2, 16, 24)
    }
    g.restore()
  },
  bar (show) {
    let b = $('#ossoBar')
    if (!show) {
      if (b) b.remove()
      return
    }
    if (!b) {
      b = h('div', { id: 'ossoBar', class: 'mesh-bar osso-bar' })
      $('#c2').parentElement.append(b)
    }
    b.innerHTML = ''
    const btn = (icon, label, key, fn, on) => h('button', { class: 'bsm' + (on ? ' on' : ''), title: key ? `${T(label)} (${key})` : T(label), onclick: fn, 'data-ok': label }, ic(icon), h('span', null, label))
    const kids = [
      h('b', { class: 'mb-t' }, T('Esqueleto')),
      btn('bone', 'Ossos', '1', () => this.setMode('ossos'), this.mode === 'ossos'),
      btn('move', 'Pose', '2', () => this.setMode('pose'), this.mode === 'pose'),
      h('i', { class: 'sep' })
    ]
    if (this.mode === 'ossos') {
      kids.push(btn('plus', 'Novo osso', 'B', () => {
        this.tool = this.tool === 'novo' ? '' : 'novo'
        this.bar(true)
      }, this.tool === 'novo'))
      kids.push(btn('body', 'Humano', '', () => this.template('humano')))
      kids.push(btn('loopcut', 'Corrente', '', () => this.template('corrente')))
      kids.push(btn('mirror', 'Simetria', '', () => {
        this.espelho = !this.espelho
        this.bar(true)
      }, this.espelho))
      kids.push(btn('trash', 'Apagar', 'X', () => this.remove()))
    } else {
      kids.push(btn('rotate', 'Girar', 'R', () => this.start('girar')))
      kids.push(btn('move', 'Mover', 'G', () => this.start('mover')))
      kids.push(btn('key', 'Chave', 'I', () => this.keyNow(false)))
      kids.push(btn('mirror', 'Espelhar pose', 'M', () => this.mirrorPose()))
      kids.push(btn('undo', 'Zerar', 'Alt+R', () => this.reset('all')))
    }
    kids.push(h('i', { class: 'sep' }), btn('x', 'Sair', 'K', () => this.exit()))
    b.append(...kids)
  },
  timeline (show) {
    let b = $('#ossoTime')
    if (!show) {
      if (b) b.remove()
      return
    }
    if (!b) {
      b = h('div', { id: 'ossoTime', class: 'osso-time' })
      $('#c2').parentElement.append(b)
    }
    b.innerHTML = ''
    const s = this.sk()
    if (!s) return
    const an = this.curAnim()
    const sel = h('select', { class: 'in ot-sel' }, h('option', { value: '' }, T('— pose parada —')), ...(s.anims || []).map(a => h('option', { value: a.id, selected: a.id === this.anim }, a.nome)))
    sel.onchange = () => {
      this.anim = sel.value
      this.t = 0
      this.tmp = null
      this.playing = false
      this.refresh()
    }
    const ib = (icon, title, fn, on) => h('button', { class: 'bsm' + (on ? ' on' : ''), title: T(title), onclick: fn }, ic(icon))
    const prontas = h('button', { class: 'bsm', title: T('Animações prontas (pra esqueleto humano)') }, ic('sparkle'), h('span', null, T('Prontas')))
    prontas.onclick = ev => {
      ev.stopPropagation()
      menu(prontas, [['parado', 'Parado (respirando)'], ['andar', 'Andar'], ['correr', 'Correr'], ['pular', 'Pular'], ['acenar', 'Acenar'], ['soco', 'Soco']].map(([k, l]) => ({ label: T(l), icon: 'play', act: () => this.preset(k) })))
    }
    const row1 = h('div', { class: 'ot-row' },
      sel,
      ib('plus', 'Nova animação', () => this.newAnim()),
      an ? ib('pencil', 'Renomear', () => this.renameAnim()) : null,
      an ? ib('trash', 'Apagar animação', () => this.delAnim()) : null,
      prontas,
      h('i', { class: 'sep' }),
      an ? ib(this.playing ? 'pause' : 'play', this.playing ? 'Pausar (Espaço)' : 'Tocar (Espaço)', () => {
        this.playing = !this.playing
        this.bar(true)
        this.timeline(true)
      }, this.playing) : null,
      an ? h('span', { class: 'ot-t', id: 'otTime' }, '') : null,
      an ? h('label', { class: 'ot-l' }, T('Duração'), (() => {
        const d = h('input', { class: 'in', type: 'number', step: '0.05', min: '0.05', value: String(an.dur), style: { width: '64px' } })
        d.onchange = () => {
          mark()
          an.dur = Math.max(0.05, Number(d.value) || 1)
          touch()
          this.timeline(true)
        }
        return d
      })()) : null,
      an ? h('label', { class: 'ot-l' }, (() => {
        const c = h('input', { type: 'checkbox', checked: an.loop !== false })
        c.onchange = () => {
          mark()
          an.loop = c.checked
          touch()
        }
        return c
      })(), T('Repetir')) : null,
      an ? h('label', { class: 'ot-l', title: T('Mexer num osso grava uma chave no tempo atual') }, (() => {
        const c = h('input', { type: 'checkbox', checked: this.auto })
        c.onchange = () => {
          this.auto = c.checked
        }
        return c
      })(), h('span', { class: 'rec' }), T('Gravar')) : null,
      an ? ib('key', 'Chave no osso (I) · Shift+I em todos', ev => this.keyNow(ev.shiftKey)) : null,
      an ? ib('minus', 'Apagar chave do osso neste tempo (Shift: de todos)', ev => this.delKey(ev.shiftKey)) : null)
    b.append(row1)
    if (an) {
      const cv = h('canvas', { class: 'ot-cv', height: 56 })
      b.append(cv)
      this.cv = cv
      this.bindTrack(cv, an)
      requestAnimationFrame(() => this.drawTime())
    } else {
      this.cv = null
      b.append(h('div', { class: 'hint ot-hint' }, (s.ossos || []).length ? T('Sem animação escolhida: mexer nos ossos muda a pose parada do objeto. Crie uma animação (+) ou use as Prontas.') : T('Monte o esqueleto primeiro: botão Humano (personagem) ou Corrente (cobra, rabo), ou Novo osso (B) arrastando no modelo.')))
    }
  },
  trackX (t, an, w) {
    const dur = Math.max(0.05, Number(an.dur) || 1)
    return 74 + (w - 88) * t / dur
  },
  trackT (x, an, w) {
    const dur = Math.max(0.05, Number(an.dur) || 1)
    return Math.max(0, Math.min(dur, (x - 74) / Math.max(1, w - 88) * dur))
  },
  drawTime () {
    const cv = this.cv
    const an = this.curAnim()
    const tl = $('#otTime')
    if (tl && an) tl.textContent = `${this.t.toFixed(2)} / ${Number(an.dur).toFixed(2)} s`
    if (!cv || !an || !cv.isConnected) return
    const w = cv.clientWidth || 600
    const dpr = window.devicePixelRatio || 1
    if (cv.width !== Math.round(w * dpr)) cv.width = Math.round(w * dpr)
    cv.height = Math.round(56 * dpr)
    const g = cv.getContext('2d')
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, w, 56)
    const dur = Math.max(0.05, Number(an.dur) || 1)
    g.fillStyle = '#ffffff0d'
    g.fillRect(0, 18, w, 18)
    g.fillRect(0, 38, w, 18)
    g.font = '10px system-ui, sans-serif'
    g.textAlign = 'center'
    const step = dur > 6 ? 1 : dur > 2.5 ? 0.5 : 0.1
    let t = 0
    while (t <= dur + 1e-6) {
      const x = this.trackX(t, an, w)
      const big = Math.abs(t / (step * 5) - Math.round(t / (step * 5))) < 1e-6
      g.fillStyle = big ? '#ffffff88' : '#ffffff33'
      g.fillRect(Math.round(x), big ? 4 : 10, 1, big ? 12 : 6)
      if (big || step >= 0.5) {
        g.fillStyle = '#ffffffaa'
        g.fillText(String(Math.round(t * 100) / 100), x, 13)
      }
      t += step
    }
    const all = new Set()
    for (const ks of Object.values(an.chaves)) for (const k of ks) all.add(k.t)
    const dia = (x, y, c) => {
      g.beginPath()
      g.moveTo(x, y - 6)
      g.lineTo(x + 5, y)
      g.lineTo(x, y + 6)
      g.lineTo(x - 5, y)
      g.closePath()
      g.fillStyle = c
      g.fill()
      g.strokeStyle = '#05030a'
      g.lineWidth = 1
      g.stroke()
    }
    for (const k of all) dia(this.trackX(k, an, w), 27, '#c9b8ff')
    const mine = this.sel && an.chaves[this.sel] ? an.chaves[this.sel] : []
    for (const k of mine) dia(this.trackX(k.t, an, w), 47, '#ffd23c')
    g.textAlign = 'left'
    g.fillStyle = '#ffffff88'
    const fit = (txt, mw) => {
      let t2 = String(txt)
      while (t2.length > 2 && g.measureText(t2).width > mw) t2 = t2.slice(0, -2) + '…'
      return t2
    }
    g.fillText(fit(T('todos'), 64), 6, 31)
    g.fillText(fit(this.sel ? (this.bone(this.sel) || {}).nome || '' : T('(escolha um osso)'), 64), 6, 51)
    const x = this.trackX(this.t, an, w)
    g.fillStyle = '#ff5a7a'
    g.fillRect(Math.round(x) - 1, 0, 2, 56)
  },
  bindTrack (cv, an) {
    const at = ev => {
      const r = cv.getBoundingClientRect()
      return [ev.clientX - r.left, ev.clientY - r.top, r.width]
    }
    cv.onpointerdown = ev => {
      ev.preventDefault()
      const [x, y, w] = at(ev)
      const near = (list, row) => list.find(t => Math.abs(this.trackX(t, an, w) - x) < 7) !== undefined ? list.find(t => Math.abs(this.trackX(t, an, w) - x) < 7) : null
      let drag = null
      if (y > 18) {
        const all = Array.from(new Set(Object.values(an.chaves).flatMap(ks => ks.map(k => k.t))))
        const mine = this.sel && an.chaves[this.sel] ? an.chaves[this.sel].map(k => k.t) : []
        const hit = y > 38 ? near(mine) : near(all)
        if (hit !== null) {
          if (ev.button === 2) {
            mark()
            for (const id of y > 38 ? [this.sel] : Object.keys(an.chaves)) {
              if (!an.chaves[id]) continue
              an.chaves[id] = an.chaves[id].filter(k => Math.abs(k.t - hit) > 1e-6)
              if (!an.chaves[id].length) delete an.chaves[id]
            }
            touch()
            this.drawTime()
            VIEW.dirty = true
            return
          }
          mark()
          drag = { from: hit, ids: y > 38 ? [this.sel] : Object.keys(an.chaves) }
        }
      }
      if (ev.button === 2) return
      this.playing = false
      this.t = drag ? drag.from : this.trackT(x, an, w)
      this.tmp = null
      cv.setPointerCapture(ev.pointerId)
      const mv = e2 => {
        const [x2, , w2] = at(e2)
        const t2 = this.trackT(x2, an, w2)
        if (drag) {
          const nt = Math.round(t2 * 100) / 100
          for (const id of drag.ids) {
            const ks = an.chaves[id]
            if (!ks) continue
            const k = ks.find(q => Math.abs(q.t - drag.from) < 1e-6)
            if (k && !ks.some(q => q !== k && Math.abs(q.t - nt) < 1e-6)) k.t = nt
            ks.sort((a, b) => a.t - b.t)
          }
          drag.from = nt
          this.t = nt
        } else this.t = t2
        this.drawTime()
        VIEW.dirty = true
        refresh('insp')
      }
      const upf = () => {
        cv.removeEventListener('pointermove', mv)
        cv.removeEventListener('pointerup', upf)
        if (drag) touch()
        this.bar(true)
      }
      cv.addEventListener('pointermove', mv)
      cv.addEventListener('pointerup', upf)
      this.drawTime()
      VIEW.dirty = true
      refresh('insp')
    }
    cv.oncontextmenu = ev => ev.preventDefault()
  },
  inspector (box, e) {
    const s = e.c.esqueleto
    if (!s) return
    const rows = [h('div', { class: 'hint' }, this.mode === 'ossos' ? T('Ossos: arraste as bolinhas pra encaixar as juntas no modelo. B cria um osso novo arrastando no modelo (sai do osso escolhido). X apaga. A Rune calcula sozinha que parte da malha cada osso mexe.') : T('Pose: clique num osso e aperte R pra girar ou G pra mover (X, Y ou Z travam o eixo). I grava uma chave, M espelha a pose, Espaço toca a animação.'))]
    const o = this.bone(this.sel)
    if (o) {
      const nome = h('input', { class: 'in', value: o.nome })
      nome.onchange = () => {
        mark()
        o.nome = nome.value.trim() || o.nome
        touch()
        this.refresh()
      }
      rows.push(INSP.row(T('Osso'), nome))
      const pai = h('select', { class: 'in' }, h('option', { value: '' }, T('— nenhum —')), ...s.ossos.filter(b => b !== o).map(b => h('option', { value: b.id, selected: b.id === o.pai }, b.nome)))
      pai.onchange = () => {
        mark()
        o.pai = pai.value
        touch()
        this.refresh()
      }
      rows.push(INSP.row(T('Pai'), pai))
      const def = h('input', { type: 'checkbox', checked: o.def !== false })
      def.onchange = () => {
        mark()
        if (def.checked) delete o.def
        else o.def = false
        touch()
        VIEW.dirty = true
      }
      rows.push(INSP.row(T('Mexe na malha'), def))
      if (this.mode === 'pose') {
        const pose = this.editPose()
        const cur = pose[o.id] || { q: R.R3D.SK.I }
        const eu = R.R3D.SK.eul(cur.q || R.R3D.SK.I).map(v => Math.round(v * 10) / 10)
        const ax = ['X', 'Y', 'Z'].map((n, j) => {
          const inp = h('input', { class: 'in', type: 'number', step: '1', value: String(eu[j]), style: { width: '64px' } })
          inp.onchange = () => {
            const v = eu.slice()
            v[j] = Number(inp.value) || 0
            this.write(o.id, { q: R.R3D.SK.qe(v), p: cur.p || null })
            VIEW.dirty = true
          }
          return h('label', { class: 'ot-ax' }, n, inp)
        })
        rows.push(INSP.row(T('Giro (graus)'), h('div', { class: 'ot-axes' }, ...ax)))
      }
    } else rows.push(h('div', { class: 'hint' }, `${s.ossos.length} ${T('ossos')} · ${(s.anims || []).length} ${T('animações')}`))
    box.append(INSP.sec('osso', T('Esqueleto e animação'), 'bone', '#e0b23e', rows))
  }
}

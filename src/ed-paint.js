const PAINT = {
  on: false,
  id: null,
  tool: 'pincel',
  color: '#e0603c',
  size: 0.2,
  forca: 0.85,
  dureza: 0.45,
  T: 1024,
  cv: null,
  g: null,
  texId: null,
  hist: [],
  fut: [],
  hover: null,
  stroke: null,
  mouse: [0, 0],
  ent () {
    return this.id ? ent(this.id) : null
  },
  geo () {
    const e = this.ent()
    return e && e.c.mesh && e.c.mesh.shape === 'editavel' ? e.c.mesh.geo : null
  },
  sc (e) {
    return [e.sx, e.sy, e.sz].map(x => Math.abs(x === undefined ? 1 : Number(x) || 1))
  },
  uvOk (g) {
    return !!(g && Array.isArray(g.fu) && g.fu.length === g.f.length && g.f.every((f, i) => g.fu[i] && g.fu[i].length === f.length) && Array.isArray(g.fch) && g.fch.length === g.f.length && Array.isArray(g.ch) && g.uvs > 0 && g.uvsc)
  },
  unwrap (geo, sc) {
    const V = geo.v.map(p => [p[0] * sc[0], p[1] * sc[1], p[2] * sc[2]])
    const F = geo.f
    const FN = F.map(f => R.R3D.polyNormal(V, f))
    const area = F.map(f => {
      const n = [0, 0, 0]
      f.forEach((a, i) => {
        const p = V[a]
        const q = V[f[(i + 1) % f.length]]
        n[0] += (p[1] - q[1]) * (p[2] + q[2])
        n[1] += (p[2] - q[2]) * (p[0] + q[0])
        n[2] += (p[0] - q[0]) * (p[1] + q[1])
      })
      return V3.len(n) / 2
    })
    const adj = new Map()
    F.forEach((f, fi) => f.forEach((a, i) => {
      const k = ekey(a, f[(i + 1) % f.length])
      const l = adj.get(k)
      if (l) l.push(fi)
      else adj.set(k, [fi])
    }))
    const fch = F.map(() => -1)
    const charts = []
    const order = F.map((f, i) => i).sort((a, b) => area[b] - area[a])
    for (const s of order) {
      if (fch[s] >= 0) continue
      const n = FN[s]
      const id = charts.length
      const list = [s]
      fch[s] = id
      const stack = [s]
      while (stack.length) {
        const fi = stack.pop()
        F[fi].forEach((a, i) => {
          for (const nb of adj.get(ekey(a, F[fi][(i + 1) % F[fi].length])) || []) {
            if (fch[nb] >= 0 || V3.dot(FN[nb], n) < 0.82) continue
            fch[nb] = id
            list.push(nb)
            stack.push(nb)
          }
        })
      }
      const t = V3.norm(Math.abs(n[1]) < 0.9 ? V3.cross([0, 1, 0], n) : V3.cross(n, [0, 0, 1]))
      const b = V3.cross(n, t)
      const o = V[F[s][0]].slice()
      let u0 = Infinity
      let v0 = Infinity
      let u1 = -Infinity
      let v1 = -Infinity
      for (const fi of list) {
        for (const k of F[fi]) {
          const d = V3.sub(V[k], o)
          const u = V3.dot(d, t)
          const v = V3.dot(d, b)
          u0 = Math.min(u0, u)
          v0 = Math.min(v0, v)
          u1 = Math.max(u1, u)
          v1 = Math.max(v1, v)
        }
      }
      charts.push({ list, t, b, o, u0, v0, w: Math.max(1e-4, u1 - u0), h: Math.max(1e-4, v1 - v0) })
    }
    const total = charts.reduce((a, c) => a + c.w * c.h, 0)
    let side = Math.sqrt(total * 1.4) + Math.max(...charts.map(c => Math.max(c.w, c.h))) * 0.2
    let pad = 0
    let tries = 0
    const sorted = charts.slice().sort((a, b) => b.h - a.h)
    while (tries < 80) {
      tries++
      pad = 6 / this.T * side
      let x = 0
      let y = 0
      let rowH = 0
      for (const c of sorted) {
        const W = c.w + pad * 2
        const H = c.h + pad * 2
        if (x + W > side && x > 0) {
          y += rowH
          x = 0
          rowH = 0
        }
        c.x = x
        c.y = y
        x += W
        rowH = Math.max(rowH, H)
      }
      if (y + rowH <= side && sorted.every(c => c.x + c.w + pad * 2 <= side + 1e-9)) break
      side *= 1.07
    }
    const r5 = x => Math.round(x * 100000) / 100000
    geo.fu = F.map((f, fi) => {
      const c = charts[fch[fi]]
      return f.map(k => {
        const d = V3.sub(V[k], c.o)
        return [r5((c.x + pad + V3.dot(d, c.t) - c.u0) / side), r5((c.y + pad + V3.dot(d, c.b) - c.v0) / side)]
      })
    })
    geo.fch = fch
    geo.ch = charts.map(c => ({ t: c.t.map(r5), b: c.b.map(r5), o: c.o.map(r5), du: r5(c.x + pad - c.u0), dv: r5(c.y + pad - c.v0), r: [r5(c.x / side), r5(c.y / side), r5((c.x + c.w + pad * 2) / side), r5((c.y + c.h + pad * 2) / side)] }))
    geo.uvs = side
    geo.uvsc = sc.slice()
  },
  boxUV (p, n, s, off) {
    const a = n.map(Math.abs)
    if (a[0] >= a[1] && a[0] >= a[2]) return [(off - p[2] * Math.sign(n[0])) * s[2], (p[1] + off) * s[1]]
    if (a[1] >= a[2]) return [(p[0] + off) * s[0], (off - p[2] * Math.sign(n[1])) * s[2]]
    return [(off + p[0] * Math.sign(n[2])) * s[0], (p[1] + off) * s[1]]
  },
  oldUV (e, m, geo, old, fi, ci, p, nf) {
    const tm = m.texModo || 'auto'
    let uv
    if (tm === 'pintura') {
      if (!old || !old[fi] || old[fi].length !== geo.f[fi].length) return null
      return old[fi][ci]
    }
    const ts = Math.max(0.01, Number(m.texTam) || 1)
    if (tm === 'esticar' || (tm === 'auto' && R.R3D.estica(m, ED.A))) {
      const a = Math.abs(nf[0]) >= Math.abs(nf[1]) && Math.abs(nf[0]) >= Math.abs(nf[2]) ? 0 : Math.abs(nf[1]) >= Math.abs(nf[2]) ? 1 : 2
      const k = m.tile || 1
      if (a === 0) uv = [(-p[2] * Math.sign(nf[0]) + 0.5) * k, (p[1] + 0.5) * k]
      else if (a === 1) uv = [(p[0] + 0.5) * k, (-p[2] * Math.sign(nf[1]) + 0.5) * k]
      else uv = [(p[0] * Math.sign(nf[2]) + 0.5) * k, (p[1] + 0.5) * k]
    } else if (tm === 'mundo') {
      const W = MESHED.W.call({ ent: () => e })
      const pw = R.R3D.M.xf(W, p[0], p[1], p[2], 1)
      const nw = R.R3D.M.xf(W, nf[0], nf[1], nf[2], 0)
      uv = this.boxUV([pw[0], pw[1], pw[2]], V3.norm([nw[0], nw[1], nw[2]]), [1, 1, 1], 0).map(x => x / ts)
    } else uv = this.boxUV(p, nf, this.sc(e), 0.5).map(x => x / ts)
    return m.texGiro ? [uv[1], -uv[0]] : uv
  },
  affine (S, D) {
    const sx1 = S[1][0] - S[0][0]
    const sy1 = S[1][1] - S[0][1]
    const sx2 = S[2][0] - S[0][0]
    const sy2 = S[2][1] - S[0][1]
    const det = sx1 * sy2 - sx2 * sy1
    if (Math.abs(det) < 1e-9) return null
    const dx1 = D[1][0] - D[0][0]
    const dy1 = D[1][1] - D[0][1]
    const dx2 = D[2][0] - D[0][0]
    const dy2 = D[2][1] - D[0][1]
    const a = (dx1 * sy2 - dx2 * sy1) / det
    const c = (dx2 * sx1 - dx1 * sx2) / det
    const b = (dy1 * sy2 - dy2 * sy1) / det
    const d = (dy2 * sx1 - dy1 * sx2) / det
    return [a, b, c, d, D[0][0] - a * S[0][0] - c * S[0][1], D[0][1] - b * S[0][0] - d * S[0][1]]
  },
  bake (g, geo, color, img, uvOf) {
    const T = this.T
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalCompositeOperation = 'source-over'
    g.globalAlpha = 1
    g.fillStyle = img ? '#ffffff' : color
    g.fillRect(0, 0, T, T)
    if (!img) return
    const iw = img.naturalWidth || img.width || 1
    const ih = img.naturalHeight || img.height || 1
    const pat = g.createPattern(img, 'repeat')
    geo.f.forEach((f, fi) => {
      const nf = R.R3D.polyNormal(geo.v, f)
      const olds = f.map((k, ci) => uvOf(fi, ci, geo.v[k], nf))
      if (olds.some(x => !x)) return
      f.slice(1, -1).forEach((x, i) => {
        const tri = [0, i + 1, i + 2]
        const S = tri.map(c => [olds[c][0] * iw, (1 - olds[c][1]) * ih])
        const D = tri.map(c => [geo.fu[fi][c][0] * T, (1 - geo.fu[fi][c][1]) * T])
        const M = this.affine(S, D)
        if (!M) return
        const cx = (D[0][0] + D[1][0] + D[2][0]) / 3
        const cy = (D[0][1] + D[1][1] + D[2][1]) / 3
        g.save()
        g.beginPath()
        D.forEach(([px, py], j) => {
          const l = Math.hypot(px - cx, py - cy) || 1
          const X = px + (px - cx) / l * 3
          const Y = py + (py - cy) / l * 3
          if (j) g.lineTo(X, Y)
          else g.moveTo(X, Y)
        })
        g.closePath()
        g.clip()
        g.setTransform(M[0], M[1], M[2], M[3], M[4], M[5])
        g.fillStyle = pat
        const xs = S.map(q => q[0])
        const ys = S.map(q => q[1])
        const pw = Math.max(...xs) - Math.min(...xs)
        const ph = Math.max(...ys) - Math.min(...ys)
        g.fillRect(Math.min(...xs) - pw * 0.2 - 4, Math.min(...ys) - ph * 0.2 - 4, pw * 1.4 + 8, ph * 1.4 + 8)
        g.restore()
      })
    })
    if (color && color.toLowerCase() !== '#ffffff') {
      g.globalCompositeOperation = 'multiply'
      g.fillStyle = color
      g.fillRect(0, 0, T, T)
      g.globalCompositeOperation = 'source-over'
    }
  },
  canvas () {
    if (!this.cv) {
      this.cv = document.createElement('canvas')
      this.cv.width = this.T
      this.cv.height = this.T
      this.g = this.cv.getContext('2d', { willReadFrequently: true })
    }
    return this.g
  },
  async enter (e) {
    if (this.on) await this.exit()
    if (!MESHED.can(e)) {
      toast(T('Escolha um objeto 3D com malha (cubo, plano, cilindro…) pra pintar.'), 'err')
      return
    }
    if (MESHED.on) MESHED.exit()
    if (SCULPT.on) SCULPT.exit()
    if (TERR.on) TERR.exit()
    const m = e.c.mesh
    mark()
    const sc = this.sc(e)
    if (m.shape !== 'editavel' || !m.geo) {
      m.geo = R.R3D.primGeo(m.shape)
      m.shape = 'editavel'
    }
    if (Number(m.arred) > 0) {
      const res = R.R3D.bevelGeo(m.geo, R.R3D.sharpEdges(m.geo, 30), Number(m.arred), Math.round(Number(m.arredSeg) || 3), sc)
      if (res.n) {
        m.geo = { v: res.v, f: res.f, ver: (m.geo.ver || 0) + 1 }
        toast(T('O arredondado foi aplicado na malha pra dar pra pintar nele.'), 'ok')
      }
      m.arred = 0
    }
    const geo = m.geo
    const g = this.canvas()
    const prev = m.tex && ED.A.img[m.tex] ? ED.A.img[m.tex].frames[0] : null
    const reuse = m.texModo === 'pintura' && prev && this.uvOk(geo)
    if (!reuse) {
      const old = geo.fu
      this.unwrap(geo, sc)
      this.bake(g, geo, m.tex && prev ? m.color || '#ffffff' : m.color || '#b48cff', m.tex ? prev : null, (fi, ci, p, nf) => this.oldUV(e, m, geo, old, fi, ci, p, nf))
      const url = this.cv.toDataURL('image/png')
      const a = await addAsset({ id: R.uid('a'), type: 'image', name: uniqueName(T('Pintura') + ' ' + e.name, ED.P.assets.map(x => x.name)), frames: [url], fps: 8, filtro: 'suave' })
      m.tex = a.id
      m.texModo = 'pintura'
      m.color = '#ffffff'
      geo.ver = (geo.ver || 0) + 1
    } else {
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.globalCompositeOperation = 'source-over'
      g.globalAlpha = 1
      g.clearRect(0, 0, this.T, this.T)
      g.drawImage(prev, 0, 0, this.T, this.T)
    }
    this.texId = m.tex
    if (ED.A.img[m.tex]) ED.A.img[m.tex].frames[0] = this.cv
    if (VIEW.r3) VIEW.r3.forget(m.tex)
    this.on = true
    this.id = e.id
    this.hist = []
    this.fut = []
    this.stroke = null
    touch()
    this.bar(true)
    VIEW.dirty = true
    refresh('insp', 'assets')
  },
  async exit () {
    if (!this.on) return
    const id = this.texId
    this.on = false
    this.id = null
    this.stroke = null
    this.hover = null
    this.bar(false)
    const a = ED.P.assets.find(x => x.id === id)
    if (a) {
      this.save()
      await ED.A.add(a)
      if (VIEW.r3) VIEW.r3.forget(id)
    }
    VIEW.dirty = true
    refresh('insp', 'assets')
  },
  save () {
    const a = ED.P.assets.find(x => x.id === this.texId)
    if (!a || !this.cv) return
    a.frames = [this.cv.toDataURL('image/png')]
    assetsChanged()
    touch()
  },
  live () {
    if (VIEW.r3) VIEW.r3.forget(this.texId)
    VIEW.dirty = true
  },
  hit (sx, sy) {
    const geo = this.geo()
    if (!geo || !VIEW.r3) return null
    const r = MESHED.ray.call({ W: () => MESHED.W.call({ ent: () => this.ent() }) }, sx, sy)
    if (!r) return null
    let best = null
    let bt = Infinity
    geo.f.forEach((f, fi) => f.slice(1, -1).forEach((x, i) => {
      const a = geo.v[f[0]]
      const b = geo.v[f[i + 1]]
      const c = geo.v[f[i + 2]]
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
        best = { fi, p: V3.add(r.o, V3.mul(r.d, t)) }
      }
    }))
    return best
  },
  prep () {
    const geo = this.geo()
    const sc = geo.uvsc
    const V = geo.v.map(p => [p[0] * sc[0], p[1] * sc[1], p[2] * sc[2]])
    return geo.f.map((f, fi) => {
      const c = V3.avg(f.map(k => V[k]))
      return { fi, ch: geo.fch[fi], n: R.R3D.polyNormal(V, f), c, rad: Math.max(...f.map(k => V3.len(V3.sub(V[k], c)))), v0: V[f[0]] }
    })
  },
  rgba (a) {
    const h = this.color.replace('#', '')
    const n = parseInt(h.length === 3 ? h.split('').map(x => x + x).join('') : h, 16)
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
  },
  dab (P) {
    const geo = this.geo()
    const g = this.g
    const sc = geo.uvsc
    const Ps = [P[0] * sc[0], P[1] * sc[1], P[2] * sc[2]]
    const r = Math.max(0.005, this.size)
    const best = new Map()
    for (const F of this.stroke.faces) {
      if (V3.len(V3.sub(Ps, F.c)) > F.rad + r) continue
      const dp = Math.abs(V3.dot(V3.sub(Ps, F.v0), F.n))
      if (dp >= r) continue
      const o = best.get(F.ch)
      if (o === undefined || dp < o) best.set(F.ch, dp)
    }
    const T = this.T
    const side = geo.uvs
    for (const [ci, d] of best) {
      const ch = geo.ch[ci]
      if (!ch) continue
      const dd = V3.sub(Ps, ch.o)
      const u = (V3.dot(dd, ch.t) + ch.du) / side
      const v = (V3.dot(dd, ch.b) + ch.dv) / side
      const rr = Math.sqrt(r * r - d * d) / side * T
      const x = u * T
      const y = (1 - v) * T
      g.save()
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.beginPath()
      g.rect(ch.r[0] * T, (1 - ch.r[3]) * T, (ch.r[2] - ch.r[0]) * T, (ch.r[3] - ch.r[1]) * T)
      g.clip()
      const gr = g.createRadialGradient(x, y, 0, x, y, Math.max(0.5, rr))
      const a = Math.max(0.02, Math.min(1, this.forca))
      gr.addColorStop(0, this.rgba(a))
      gr.addColorStop(Math.max(0.01, Math.min(0.99, this.dureza)), this.rgba(a))
      gr.addColorStop(1, this.rgba(0))
      g.fillStyle = gr
      g.fillRect(x - rr, y - rr, rr * 2, rr * 2)
      g.restore()
    }
  },
  fillFace (fi) {
    const geo = this.geo()
    const g = this.g
    const T = this.T
    const uv = geo.fu[fi]
    if (!uv) return
    const P = uv.map(q => [q[0] * T, (1 - q[1]) * T])
    const cx = P.reduce((s, q) => s + q[0], 0) / P.length
    const cy = P.reduce((s, q) => s + q[1], 0) / P.length
    g.save()
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.beginPath()
    P.forEach(([x, y], j) => {
      const l = Math.hypot(x - cx, y - cy) || 1
      const X = x + (x - cx) / l * 2
      const Y = y + (y - cy) / l * 2
      if (j) g.lineTo(X, Y)
      else g.moveTo(X, Y)
    })
    g.closePath()
    g.fillStyle = this.rgba(Math.max(0.02, Math.min(1, this.forca)))
    g.fill()
    g.restore()
  },
  pickColor (P) {
    const geo = this.geo()
    const sc = geo.uvsc
    const Ps = [P[0] * sc[0], P[1] * sc[1], P[2] * sc[2]]
    const near = this.prep().filter(F => V3.len(V3.sub(Ps, F.c)) <= F.rad + 1e-3).sort((a, b) => Math.abs(V3.dot(V3.sub(Ps, a.v0), a.n)) - Math.abs(V3.dot(V3.sub(Ps, b.v0), b.n)))[0]
    if (!near) return
    const ch = geo.ch[near.ch]
    const dd = V3.sub(Ps, ch.o)
    const x = Math.round((V3.dot(dd, ch.t) + ch.du) / geo.uvs * this.T)
    const y = Math.round((1 - (V3.dot(dd, ch.b) + ch.dv) / geo.uvs) * this.T)
    const px = this.g.getImageData(Math.max(0, Math.min(this.T - 1, x)), Math.max(0, Math.min(this.T - 1, y)), 1, 1).data
    this.color = '#' + [px[0], px[1], px[2]].map(v => v.toString(16).padStart(2, '0')).join('')
    this.bar(true)
  },
  remember () {
    this.hist.push(this.g.getImageData(0, 0, this.T, this.T))
    if (this.hist.length > 14) this.hist.shift()
    this.fut = []
  },
  undo () {
    if (!this.hist.length) return
    this.fut.push(this.g.getImageData(0, 0, this.T, this.T))
    this.g.putImageData(this.hist.pop(), 0, 0)
    this.save()
    this.live()
  },
  redo () {
    if (!this.fut.length) return
    this.hist.push(this.g.getImageData(0, 0, this.T, this.T))
    this.g.putImageData(this.fut.pop(), 0, 0)
    this.save()
    this.live()
  },
  down (ev, sx, sy) {
    this.mouse = [sx, sy]
    if (ev.button !== 0 || ev.altKey) return false
    const h0 = this.hit(sx, sy)
    if (!h0) return true
    if (this.tool === 'gotas') {
      this.pickColor(h0.p)
      return true
    }
    this.remember()
    if (this.tool === 'balde') {
      this.fillFace(h0.fi)
      this.save()
      this.live()
      return true
    }
    this.stroke = { faces: this.prep(), last: [sx, sy] }
    this.dab(h0.p)
    this.live()
    return true
  },
  move (sx, sy) {
    this.mouse = [sx, sy]
    const h0 = this.hit(sx, sy)
    this.hover = h0
    VIEW.dirty = true
    if (!this.stroke) return false
    const S = this.stroke
    const rpx = Math.max(2, this.rpx(h0) * 0.3)
    const dx = sx - S.last[0]
    const dy = sy - S.last[1]
    const n = Math.min(40, Math.ceil(Math.hypot(dx, dy) / rpx))
    Array.from({ length: n }).forEach((x, i) => {
      const t = (i + 1) / n
      const hh = i === n - 1 ? h0 : this.hit(S.last[0] + dx * t, S.last[1] + dy * t)
      if (hh) this.dab(hh.p)
    })
    S.last = [sx, sy]
    this.live()
    return true
  },
  up () {
    if (!this.stroke) return false
    this.stroke = null
    this.save()
    this.live()
    return true
  },
  rpx (h0) {
    if (!h0) return 20
    const W = MESHED.W.call({ ent: () => this.ent() })
    const pw = MESHED.toW(h0.p, W)
    return this.size / Math.max(1e-6, MESHED.wpp(pw))
  },
  key (ev) {
    const k = ev.key
    const lk = k.length === 1 ? k.toLowerCase() : k
    const mod = ev.ctrlKey || ev.metaKey
    if (mod && lk === 'z') {
      if (ev.shiftKey) this.redo()
      else this.undo()
      return true
    }
    if (mod && lk === 'y') {
      this.redo()
      return true
    }
    if (mod) return false
    if (k === 'Escape' || k === 'Tab') this.exit()
    else if (lk === 'b') this.setTool('pincel')
    else if (lk === 'g') this.setTool('balde')
    else if (lk === 'i') this.setTool('gotas')
    else if (k === '[') this.setSize(this.size / 1.25)
    else if (k === ']') this.setSize(this.size * 1.25)
    else if (lk === 'f') VIEW.focus()
    else if (k === 'Delete' || k === 'Backspace') return true
    else return false
    return true
  },
  setTool (t) {
    this.tool = t
    this.bar(true)
    VIEW.dirty = true
  },
  setSize (v) {
    this.size = Math.max(0.01, Math.min(5, Math.round(v * 1000) / 1000))
    this.bar(true)
    VIEW.dirty = true
  },
  async remap () {
    const e = this.ent()
    const geo = this.geo()
    if (!e || !geo) return
    this.remember()
    const old = geo.fu
    const snapC = document.createElement('canvas')
    snapC.width = this.T
    snapC.height = this.T
    snapC.getContext('2d').drawImage(this.cv, 0, 0)
    this.unwrap(geo, this.sc(e))
    this.bake(this.g, geo, '#ffffff', snapC, (fi, ci) => old && old[fi] && old[fi].length === geo.f[fi].length ? old[fi][ci] : null)
    geo.ver = (geo.ver || 0) + 1
    this.save()
    this.live()
    touch()
    toast(T('Mapa refeito: cada parte da malha tem seu pedaço da textura.'), 'ok')
  },
  async atelie () {
    const id = this.texId
    await this.exit()
    ATELIE.open(id)
    setTab('atelie')
  },
  draw (g) {
    const e = this.ent()
    const geo = this.geo()
    if (!e || !geo || ED.sel !== this.id || scene().mode !== '3d') {
      if (this.on) this.exit()
      return
    }
    const h0 = this.hover
    if (h0 && this.tool !== 'gotas') {
      const W = MESHED.W.call({ ent: () => e })
      const s = MESHED.scr(h0.p, W)
      if (s) {
        const r = this.tool === 'balde' ? 7 : this.rpx(h0)
        g.lineWidth = 2.5
        g.strokeStyle = 'rgba(10,8,20,0.7)'
        g.beginPath()
        g.arc(s[0], s[1], r, 0, Math.PI * 2)
        g.stroke()
        g.lineWidth = 1.2
        g.strokeStyle = this.color
        g.beginPath()
        g.arc(s[0], s[1], r, 0, Math.PI * 2)
        g.stroke()
      }
    }
    const names = { pincel: 'Pincel', balde: 'Balde (pinta a face)', gotas: 'Conta-gotas' }
    const txt = `${T('Pintando')} · ${T(names[this.tool])} · ${T('tamanho')} ${this.size} · ${T('[ e ] mudam o tamanho · Ctrl+Z desfaz · Tab sai')}`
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
  bar (show) {
    let b = $('#paintBar')
    if (!show) {
      if (b) b.remove()
      return
    }
    if (!b) {
      b = h('div', { id: 'paintBar', class: 'mesh-bar paint-bar' })
      $('#c2').parentElement.append(b)
    }
    b.innerHTML = ''
    const btn = (icon, label, key, fn, on) => h('button', { class: 'bsm' + (on ? ' on' : ''), title: key ? `${T(label)} (${key})` : T(label), onclick: fn, 'data-pk': key || label }, ic(icon), h('span', null, label))
    const col = h('input', { type: 'color', class: 'pcol', value: this.color, title: T('Cor do pincel') })
    col.oninput = () => {
      this.color = col.value
      VIEW.dirty = true
    }
    const rng = (min, max, step, val, fn, title) => {
      const r = h('input', { type: 'range', class: 'prng', min, max, step, value: val, title: T(title) })
      r.oninput = () => fn(Number(r.value))
      return r
    }
    b.append(
      h('b', { class: 'mb-t' }, T('Pintura')),
      btn('pencil', 'Pincel', 'B', () => this.setTool('pincel'), this.tool === 'pincel'),
      btn('bucket', 'Balde', 'G', () => this.setTool('balde'), this.tool === 'balde'),
      btn('picker', 'Conta-gotas', 'I', () => this.setTool('gotas'), this.tool === 'gotas'),
      h('i', { class: 'sep' }),
      col,
      h('label', { class: 'plbl' }, T('Tamanho')),
      rng(0.01, 1.5, 0.01, this.size, v => {
        this.size = v
        VIEW.dirty = true
      }, 'Tamanho do pincel ([ e ])'),
      h('label', { class: 'plbl' }, T('Força')),
      rng(0.05, 1, 0.05, this.forca, v => {
        this.forca = v
      }, 'Força (opacidade) do pincel'),
      h('i', { class: 'sep' }),
      btn('undo', 'Desfazer', 'Ctrl+Z', () => this.undo()),
      btn('grid', 'Refazer mapa', '', () => this.remap()),
      btn('image', 'Abrir no Ateliê', '', () => this.atelie()),
      h('i', { class: 'sep' }),
      btn('x', 'Sair', 'Tab', () => this.exit()))
  },
  inspector (box, e) {
    const a = ED.P.assets.find(x => x.id === this.texId)
    const rows = [
      h('div', { class: 'hint' }, 'Pinte direto no modelo: clique e arraste. Balde pinta a face inteira, conta-gotas pega a cor. [ e ] mudam o tamanho, Ctrl+Z desfaz. A textura fica salva nos Recursos e abre no Ateliê.'),
      INSP.row('Textura', h('span', null, a ? a.name : '—'))
    ]
    rows.push(h('button', { class: 'bsm', style: { marginTop: '6px' }, onclick: () => this.exit() }, ic('x'), h('span', null, 'Sair da pintura (Tab)')))
    box.append(INSP.sec('mesh:paint', 'Pintura: ' + e.name, 'pencil', '#e0603c', rows))
  }
}

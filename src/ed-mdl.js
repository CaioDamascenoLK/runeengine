const MDL = {
  txt (u8, o, n) {
    let s = ''
    let i = 0
    while (i < n && o + i < u8.length && u8[o + i]) {
      s += String.fromCharCode(u8[o + i])
      i++
    }
    return s
  },
  abrir (buf) {
    const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf)
    const d = new DataView(u8.buffer, u8.byteOffset, u8.byteLength)
    const tag = String.fromCharCode(u8[0], u8[1], u8[2], u8[3])
    return { u8, d, tag, ver: u8.length >= 8 ? d.getInt32(4, true) : 0 }
  },
  qang (x, y, z) {
    const sr = Math.sin(x / 2)
    const cr = Math.cos(x / 2)
    const sp = Math.sin(y / 2)
    const cp = Math.cos(y / 2)
    const sy = Math.sin(z / 2)
    const cy = Math.cos(z / 2)
    return [sr * cp * cy - cr * sp * sy, cr * sp * cy + sr * cp * sy, cr * cp * sy - sr * sp * cy, cr * cp * cy + sr * sp * sy]
  },
  rot (q, v) {
    const m = R.R3D.SK.qmat(q)
    return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]
  },
  QC: null,
  conv (v) {
    return [-v[1], v[2], -v[0]]
  },
  qc () {
    if (!this.QC) this.QC = R.R3D.SK.mq([0, -1, 0, 0, 0, 1, -1, 0, 0])
    return this.QC
  },
  texturas (F) {
    const { u8, d } = F
    const nt = d.getInt32(180, true)
    const ti = d.getInt32(184, true)
    const out = []
    let i = 0
    while (i < nt) {
      const o = ti + i * 80
      const w = d.getInt32(o + 68, true)
      const h = d.getInt32(o + 72, true)
      const at = d.getInt32(o + 76, true)
      const flags = d.getInt32(o + 64, true)
      const nome = this.txt(u8, o, 64)
      const pal = at + w * h
      const rgba = new Uint8ClampedArray(w * h * 4)
      const masc = (flags & 64) !== 0
      let p = 0
      if (pal + 768 <= u8.length) {
        while (p < w * h) {
          const c = u8[at + p]
          rgba[p * 4] = u8[pal + c * 3]
          rgba[p * 4 + 1] = u8[pal + c * 3 + 1]
          rgba[p * 4 + 2] = u8[pal + c * 3 + 2]
          rgba[p * 4 + 3] = masc && c === 255 ? 0 : 255
          p++
        }
      }
      out.push({ nome, w, h, flags, rgba })
      i++
    }
    const nsr = d.getInt32(192, true)
    const nsf = d.getInt32(196, true)
    const si = d.getInt32(200, true)
    const pele = []
    let f = 0
    while (f < Math.max(1, nsf)) {
      const row = []
      let r = 0
      while (r < nsr) {
        row.push(si + (f * nsr + r) * 2 + 2 <= u8.length ? d.getInt16(si + (f * nsr + r) * 2, true) : r)
        r++
      }
      pele.push(row)
      f++
    }
    return { tex: out, pele }
  },
  ler (buf, achar) {
    const F = this.abrir(buf)
    if (F.tag !== 'IDST') throw new Error('mdl')
    if (F.ver !== 10) throw new Error('mdl-versao')
    const { u8, d } = F
    const I = o => d.getInt32(o, true)
    const Fl = o => d.getFloat32(o, true)
    const nome = this.txt(u8, 8, 64).replace(/\\/g, '/').split('/').pop().replace(/\.mdl$/i, '')
    const ossos = []
    let i = 0
    while (i < I(140)) {
      const o = I(144) + i * 112
      ossos.push({ nome: this.txt(u8, o, 32) || 'osso ' + i, pai: I(o + 32), v: [0, 1, 2, 3, 4, 5].map(c => Fl(o + 64 + c * 4)), s: [0, 1, 2, 3, 4, 5].map(c => Fl(o + 88 + c * 4)) })
      i++
    }
    let T = I(180) > 0 ? this.texturas(F) : null
    if (!T && achar) {
      const tf = achar('t')
      if (tf) {
        const F2 = this.abrir(tf)
        if (F2.tag === 'IDST') T = this.texturas(F2)
      }
    }
    if (!T) T = { tex: [], pele: [[]] }
    const grupos = []
    i = 0
    while (i < I(172)) {
      grupos.push(this.txt(u8, I(176) + i * 104 + 32, 64))
      i++
    }
    const seqs = []
    i = 0
    while (i < I(164)) {
      const o = I(168) + i * 176
      const ev = []
      let k = 0
      while (k < I(o + 48)) {
        const eo = I(o + 52) + k * 76
        ev.push({ quadro: I(eo), id: I(eo + 4), txt: this.txt(u8, eo + 12, 64) })
        k++
      }
      seqs.push({ nome: this.txt(u8, o, 32), fps: Fl(o + 32) || 30, loop: (I(o + 36) & 1) !== 0, nf: Math.max(1, I(o + 56)), mov: I(o + 68), mb: I(o + 72), nb: Math.max(1, I(o + 120)), anim: I(o + 124), grupo: I(o + 156), ev, ativ: I(o + 40) })
      i++
    }
    const partes = []
    i = 0
    while (i < I(204)) {
      const o = I(208) + i * 76
      const mods = []
      let m = 0
      while (m < I(o + 64)) {
        const mo = I(o + 72) + m * 112
        const nv = I(mo + 80)
        const vi = I(mo + 84)
        const vv = I(mo + 88)
        const nn = I(mo + 92)
        const ni = I(mo + 96)
        const nvv = I(mo + 100)
        const vert = []
        let q = 0
        while (q < nv) {
          vert.push({ p: [Fl(vv + q * 12), Fl(vv + q * 12 + 4), Fl(vv + q * 12 + 8)], b: u8[vi + q] })
          q++
        }
        const norm = []
        q = 0
        while (q < nn) {
          norm.push({ p: [Fl(nvv + q * 12), Fl(nvv + q * 12 + 4), Fl(nvv + q * 12 + 8)], b: u8[ni + q] })
          q++
        }
        const malhas = []
        let s = 0
        while (s < I(mo + 72)) {
          const so = I(mo + 76) + s * 20
          const tris = []
          let p = I(so + 4)
          let guard = 0
          while (p + 2 <= u8.length && guard < 100000) {
            guard++
            let n = d.getInt16(p, true)
            p += 2
            if (n === 0) break
            const leque = n < 0
            n = Math.abs(n)
            const vs = []
            let c = 0
            while (c < n) {
              vs.push([d.getInt16(p, true), d.getInt16(p + 2, true), d.getInt16(p + 4, true), d.getInt16(p + 6, true)])
              p += 8
              c++
            }
            c = 2
            while (c < n) {
              if (leque) tris.push([vs[0], vs[c - 1], vs[c]])
              else if (c % 2 === 0) tris.push([vs[c - 2], vs[c - 1], vs[c]])
              else tris.push([vs[c - 1], vs[c - 2], vs[c]])
              c++
            }
          }
          malhas.push({ pele: I(so + 8), tris })
          s++
        }
        mods.push({ nome: this.txt(u8, mo, 64), vert, norm, malhas })
        m++
      }
      partes.push({ nome: this.txt(u8, o, 64), mods })
      i++
    }
    const presos = []
    i = 0
    while (i < I(212)) {
      const o = I(216) + i * 88
      presos.push({ nome: this.txt(u8, o, 32), osso: I(o + 36), p: [Fl(o + 40), Fl(o + 44), Fl(o + 48)] })
      i++
    }
    const caixas = []
    i = 0
    while (i < I(156)) {
      const o = I(160) + i * 32
      caixas.push({ osso: I(o), grupo: I(o + 4), min: [Fl(o + 8), Fl(o + 12), Fl(o + 16)], max: [Fl(o + 20), Fl(o + 24), Fl(o + 28)] })
      i++
    }
    const arqs = new Map()
    const arq = g => {
      if (!g) return F
      if (arqs.has(g)) return arqs.get(g)
      const b = achar ? achar(String(g).padStart(2, '0')) : null
      const F2 = b ? this.abrir(b) : null
      arqs.set(g, F2 && F2.tag === 'IDSQ' ? F2 : null)
      return arqs.get(g)
    }
    return { nome, ossos, T, seqs, partes, presos, caixas, grupos, arq, olhos: [Fl(76), Fl(80), Fl(84)] }
  },
  quadro (Fa, base, nb, o, f) {
    const { u8, d } = Fa
    const out = new Float32Array(nb * 6)
    let j = 0
    while (j < nb) {
      const bo = base + j * 12
      let c = 0
      while (c < 6) {
        const off = bo + 12 <= u8.length ? d.getUint16(bo + c * 2, true) : 0
        let v = 0
        if (off) {
          let p = bo + off
          let k = f
          let guard = 0
          while (p + 1 < u8.length && u8[p + 1] <= k && guard < 4000) {
            k -= u8[p + 1]
            p += (u8[p] + 1) * 2
            guard++
          }
          if (p + 1 < u8.length) {
            const valid = u8[p]
            v = valid > k ? d.getInt16(p + (k + 1) * 2, true) : d.getInt16(p + valid * 2, true)
          }
        }
        out[j * 6 + c] = o[j].v[c] + v * o[j].s[c]
        c++
      }
      j++
    }
    return out
  },
  pose (M, s, f) {
    const Fa = M.arq(s.grupo)
    const nb = M.ossos.length
    const pega = b => this.quadro(Fa || M.arq(0), s.anim + b * nb * 12, nb, M.ossos, Math.min(f, s.nf - 1))
    const SK = R.R3D.SK
    const conv = x => {
      const out = []
      let j = 0
      while (j < nb) {
        const p = [x[j * 6], x[j * 6 + 1], x[j * 6 + 2]]
        if (j === s.mb) {
          if (s.mov & 1) p[0] = 0
          if (s.mov & 2) p[1] = 0
          if (s.mov & 4) p[2] = 0
        }
        out.push({ p, q: this.qang(x[j * 6 + 3], x[j * 6 + 4], x[j * 6 + 5]) })
        j++
      }
      return out
    }
    if (!Fa) return conv(M.ossos.reduce((a, o) => a.concat(o.v), []))
    if (s.nb <= 1) return conv(pega(0))
    if (s.nb % 2 === 1) return conv(pega((s.nb - 1) / 2))
    const A = conv(pega(s.nb / 2 - 1))
    const B = conv(pega(s.nb / 2))
    return A.map((a, j) => ({ p: a.p.map((v, c) => (v + B[j].p[c]) / 2), q: SK.qs(a.q, B[j].q, 0.5) }))
  },
  mundo (ossos, local) {
    const SK = R.R3D.SK
    const W = []
    ossos.forEach((o, j) => {
      const l = local[j]
      if (o.pai < 0 || o.pai >= j) W.push({ p: l.p, q: l.q })
      else {
        const P = W[o.pai]
        const r = this.rot(P.q, l.p)
        W.push({ p: [P.p[0] + r[0], P.p[1] + r[1], P.p[2] + r[2]], q: SK.qn(SK.qm(P.q, l.q)) })
      }
    })
    return W
  },
  local (M, pose, k) {
    const SK = R.R3D.SK
    const QC = this.qc()
    return pose.map((x, j) => {
      const raiz = M.ossos[j].pai < 0
      const p = raiz ? this.conv(x.p) : x.p
      return { p: [p[0] * k, p[1] * k, p[2] * k], q: raiz ? SK.qn(SK.qm(QC, x.q)) : x.q }
    })
  },
  url (t) {
    const cv = document.createElement('canvas')
    cv.width = Math.max(1, t.w)
    cv.height = Math.max(1, t.h)
    if (t.w && t.h) cv.getContext('2d').putImageData(new ImageData(t.rgba, t.w, t.h), 0, 0)
    return cv.toDataURL('image/png')
  },
  mesclar (M, A) {
    const SK = R.R3D.SK
    const linha = M.T.pele[0] || (M.T.pele[0] = [])
    const peleA = A.T.pele[0] || []
    const base = M.T.tex.length
    for (const t of A.T.tex) M.T.tex.push(t)
    const idx = new Map(M.ossos.map((o, i) => [o.nome, i]))
    const WA = this.mundo(A.ossos, A.ossos.map(o => ({ p: o.v.slice(0, 3), q: this.qang(o.v[3], o.v[4], o.v[5]) })))
    const dono = b => {
      let c = b
      let guard = 0
      while (c >= 0 && guard < 200) {
        if (idx.has(A.ossos[c].nome)) return c
        c = A.ossos[c].pai
        guard++
      }
      return -1
    }
    const leva = (b, v, ponto) => {
      const a = dono(b)
      if (a < 0) return { p: v, b: 0 }
      if (a === b) return { p: v, b: idx.get(A.ossos[a].nome) }
      const W = WA[b]
      const Wa = WA[a]
      const r = this.rot(W.q, v)
      const w = ponto ? [W.p[0] + r[0] - Wa.p[0], W.p[1] + r[1] - Wa.p[1], W.p[2] + r[2] - Wa.p[2]] : r
      return { p: this.rot(SK.qi(Wa.q), w), b: idx.get(A.ossos[a].nome) }
    }
    for (const pt of A.partes) {
      const md = pt.mods[0]
      if (!md) continue
      const malhas = md.malhas.map(ms => {
        linha.push(base + (peleA[ms.pele] !== undefined ? peleA[ms.pele] : ms.pele))
        return { pele: linha.length - 1, tris: ms.tris }
      })
      M.partes.push({ nome: 'arma ' + pt.nome, mods: [{ nome: md.nome, vert: md.vert.map(v => leva(v.b, v.p, true)), norm: md.norm.map(v => leva(v.b, v.p, false)), malhas }] })
    }
    return M
  },
  async png (t) {
    const cv = document.createElement('canvas')
    cv.width = Math.max(1, t.w)
    cv.height = Math.max(1, t.h)
    if (t.w && t.h) cv.getContext('2d').putImageData(new ImageData(t.rgba, t.w, t.h), 0, 0)
    const b = await new Promise(ok => cv.toBlob(ok, 'image/png'))
    return new Uint8Array(await b.arrayBuffer())
  },
  async glb (M, o) {
    const op = o || {}
    const k = op.k || 0.0254
    const SK = R.R3D.SK
    const ossos = M.ossos
    const nb = ossos.length
    const mx = op.espelho ? -1 : 1
    const loc = pose => {
      const l = this.local(M, pose, k)
      return mx > 0 ? l : l.map(x => ({ p: [-x.p[0], x.p[1], x.p[2]], q: [x.q[0], -x.q[1], -x.q[2], x.q[3]] }))
    }
    const bind = loc(ossos.map(x => ({ p: x.v.slice(0, 3), q: this.qang(x.v[3], x.v[4], x.v[5]) })))
    const BW = this.mundo(ossos, bind)
    const json = { asset: { version: '2.0', generator: 'Rune MDL' }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [], textures: [], images: [], samplers: [{ magFilter: 9729, minFilter: 9987 }], accessors: [], bufferViews: [], buffers: [{ byteLength: 0 }], skins: [], animations: [] }
    const pedacos = []
    let tam = 0
    const vista = (arr, alvo) => {
      const b = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength)
      const pad = (4 - (tam % 4)) % 4
      if (pad) {
        pedacos.push(new Uint8Array(pad))
        tam += pad
      }
      const bv = { buffer: 0, byteOffset: tam, byteLength: b.length }
      if (alvo) bv.target = alvo
      json.bufferViews.push(bv)
      pedacos.push(b)
      tam += b.length
      return json.bufferViews.length - 1
    }
    const acc = (arr, tipo, comp, n, extra) => {
      json.accessors.push(Object.assign({ bufferView: vista(arr, extra && extra.alvo), componentType: comp, count: n, type: tipo }, extra && extra.mm ? { min: extra.mm[0], max: extra.mm[1] } : {}))
      return json.accessors.length - 1
    }
    ossos.forEach((x, j) => {
      json.nodes.push({ name: x.nome, translation: bind[j].p, rotation: bind[j].q })
    })
    ossos.forEach((x, j) => {
      if (x.pai >= 0 && x.pai < j) {
        const pn = json.nodes[x.pai]
        if (!pn.children) pn.children = []
        pn.children.push(j)
      } else json.scenes[0].nodes.push(j)
    })
    const pele = M.T.pele[op.pele || 0] || M.T.pele[0] || []
    const porTex = new Map()
    const sub = op.sub || {}
    M.partes.forEach((pt, pi) => {
      const md = pt.mods[Math.min(pt.mods.length - 1, sub[pt.nome] !== undefined ? sub[pt.nome] : sub[pi] || 0)]
      if (!md) return
      for (const ms of md.malhas) {
        const ti = pele[ms.pele] !== undefined ? pele[ms.pele] : ms.pele
        const tx = M.T.tex[ti]
        if (!porTex.has(ti)) porTex.set(ti, { tx, p: [], n: [], u: [], j: [] })
        const G = porTex.get(ti)
        let vira = 0
        const tri = []
        for (const t of ms.tris) {
          const ps = t.map(v => {
            const vt = md.vert[v[0]]
            if (!vt) return null
            const W = BW[vt.b] || BW[0]
            const lp = [vt.p[0] * k * mx, vt.p[1] * k, vt.p[2] * k]
            const r = this.rot(W.q, lp)
            const nr = md.norm[v[1]]
            const Wn = nr ? BW[nr.b] || W : W
            return { p: [W.p[0] + r[0], W.p[1] + r[1], W.p[2] + r[2]], n: nr ? this.rot(Wn.q, [nr.p[0] * mx, nr.p[1], nr.p[2]]) : [0, 1, 0], u: [tx && tx.w ? v[2] / tx.w : 0, tx && tx.h ? v[3] / tx.h : 0], j: vt.b }
          })
          if (ps.some(x => !x)) continue
          const e1 = [0, 1, 2].map(c => ps[1].p[c] - ps[0].p[c])
          const e2 = [0, 1, 2].map(c => ps[2].p[c] - ps[0].p[c])
          const fn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]
          const an = [0, 1, 2].map(c => ps[0].n[c] + ps[1].n[c] + ps[2].n[c])
          vira += fn[0] * an[0] + fn[1] * an[1] + fn[2] * an[2] < 0 ? 1 : -1
          tri.push(ps)
        }
        for (const ps of tri) {
          for (const x of vira > 0 ? [ps[0], ps[2], ps[1]] : ps) {
            G.p.push(x.p[0], x.p[1], x.p[2])
            const l = Math.hypot(x.n[0], x.n[1], x.n[2]) || 1
            G.n.push(x.n[0] / l, x.n[1] / l, x.n[2] / l)
            G.u.push(x.u[0], x.u[1])
            G.j.push(x.j)
          }
        }
      }
    })
    const imgs = new Map()
    const texUrl = new Map()
    const prims = []
    for (const [ti, G] of porTex) {
      const nv = G.p.length / 3
      if (!nv) continue
      let mat
      if (G.tx) {
        if (op.semImg) {
          const nm = G.tx.nome.replace(/\.bmp$/i, '')
          if (!texUrl.has(nm)) texUrl.set(nm, this.url(G.tx))
        } else if (!imgs.has(ti)) {
          const bv = vista(await this.png(G.tx))
          json.images.push({ name: G.tx.nome.replace(/\.bmp$/i, ''), bufferView: bv, mimeType: 'image/png' })
          json.textures.push({ source: json.images.length - 1, sampler: 0 })
          imgs.set(ti, json.textures.length - 1)
        }
        const pbr = op.semImg ? { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 1 } : { baseColorTexture: { index: imgs.get(ti) }, metallicFactor: 0, roughnessFactor: 1 }
        json.materials.push({ name: G.tx.nome.replace(/\.bmp$/i, ''), pbrMetallicRoughness: pbr, alphaMode: G.tx.flags & 64 ? 'MASK' : 'OPAQUE', extras: { goldsrc: G.tx.flags } })
      } else json.materials.push({ name: 'material ' + ti, pbrMetallicRoughness: { baseColorFactor: [0.8, 0.8, 0.8, 1], metallicFactor: 0, roughnessFactor: 1 } })
      mat = json.materials.length - 1
      const P = new Float32Array(G.p)
      const lo = [Infinity, Infinity, Infinity]
      const hi = [-Infinity, -Infinity, -Infinity]
      let q = 0
      while (q < P.length) {
        lo[q % 3] = Math.min(lo[q % 3], P[q])
        hi[q % 3] = Math.max(hi[q % 3], P[q])
        q++
      }
      const J = new Uint8Array(nv * 4)
      const Wt = new Float32Array(nv * 4)
      q = 0
      while (q < nv) {
        J[q * 4] = Math.min(255, G.j[q])
        Wt[q * 4] = 1
        q++
      }
      prims.push({ attributes: { POSITION: acc(P, 'VEC3', 5126, nv, { mm: [lo, hi], alvo: 34962 }), NORMAL: acc(new Float32Array(G.n), 'VEC3', 5126, nv, { alvo: 34962 }), TEXCOORD_0: acc(new Float32Array(G.u), 'VEC2', 5126, nv, { alvo: 34962 }), JOINTS_0: acc(J, 'VEC4', 5121, nv, { alvo: 34962 }), WEIGHTS_0: acc(Wt, 'VEC4', 5126, nv, { alvo: 34962 }) }, material: mat })
    }
    const ibm = new Float32Array(nb * 16)
    BW.forEach((W, j) => {
      const m = SK.qmat(SK.qi(W.q))
      const t = this.rot(SK.qi(W.q), W.p)
      ibm.set([m[0], m[3], m[6], 0, m[1], m[4], m[7], 0, m[2], m[5], m[8], 0, -t[0], -t[1], -t[2], 1], j * 16)
    })
    json.skins.push({ joints: ossos.map((x, j) => j), inverseBindMatrices: acc(ibm, 'MAT4', 5126, nb) })
    json.meshes.push({ name: M.nome, primitives: prims })
    json.nodes.push({ name: M.nome, mesh: 0, skin: 0 })
    json.scenes[0].nodes.push(json.nodes.length - 1)
    const quer = op.seqs
    const eventos = {}
    const nomes = new Set()
    for (const s of M.seqs) {
      if (quer && !quer(s.nome)) continue
      if (nomes.has(s.nome)) continue
      nomes.add(s.nome)
      if (s.ev.length) eventos[s.nome] = s.ev.map(e => ({ t: Math.round(e.quadro / s.fps * 1000) / 1000, id: e.id, txt: e.txt }))
      const nf = s.nf
      const quadros = []
      let f = 0
      while (f < nf) {
        quadros.push(loc(this.pose(M, s, f)))
        f++
      }
      const tempos = new Float32Array(nf)
      f = 0
      while (f < nf) {
        tempos[f] = f / s.fps
        f++
      }
      const t1 = new Float32Array([0])
      const tIn = acc(tempos, 'SCALAR', 5126, nf, { mm: [[0], [tempos[nf - 1]]] })
      const t0 = acc(t1, 'SCALAR', 5126, 1, { mm: [[0], [0]] })
      const an = { name: s.nome, channels: [], samplers: [] }
      let j = 0
      while (j < nb) {
        const ps = quadros.map(x => x[j].p)
        const qs = quadros.map(x => x[j].q)
        const fixoP = j > 0 && ps.every(p => Math.abs(p[0] - ps[0][0]) + Math.abs(p[1] - ps[0][1]) + Math.abs(p[2] - ps[0][2]) < 1e-6)
        const fixoQ = qs.every(q => Math.abs(q[0] * qs[0][0] + q[1] * qs[0][1] + q[2] * qs[0][2] + q[3] * qs[0][3]) > 0.999999)
        an.samplers.push({ input: fixoP ? t0 : tIn, output: acc(new Float32Array((fixoP ? ps.slice(0, 1) : ps).flat()), 'VEC3', 5126, fixoP ? 1 : nf), interpolation: 'LINEAR' })
        an.channels.push({ sampler: an.samplers.length - 1, target: { node: j, path: 'translation' } })
        const qq = (fixoQ ? qs.slice(0, 1) : qs).map(q => q.slice())
        let c = 1
        while (c < qq.length) {
          const a = qq[c - 1]
          const b = qq[c]
          if (a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0) qq[c] = b.map(x => -x)
          c++
        }
        an.samplers.push({ input: fixoQ ? t0 : tIn, output: acc(new Float32Array(qq.flat()), 'VEC4', 5126, fixoQ ? 1 : nf), interpolation: 'LINEAR' })
        an.channels.push({ sampler: an.samplers.length - 1, target: { node: j, path: 'rotation' } })
        j++
      }
      json.animations.push(an)
    }
    if (!json.animations.length) delete json.animations
    if (!json.images.length) {
      delete json.images
      delete json.textures
    }
    const bin = new Uint8Array(tam + ((4 - (tam % 4)) % 4))
    let at = 0
    for (const p of pedacos) {
      bin.set(p, at)
      at += p.length
    }
    json.buffers[0].byteLength = bin.length
    const presos = M.presos.map(x => ({ nome: x.nome, osso: (ossos[x.osso] || {}).nome || '', p: [x.p[0] * k * mx, x.p[1] * k, x.p[2] * k] }))
    const caixas = M.caixas.map(x => ({ osso: (ossos[x.osso] || {}).nome || '', grupo: x.grupo, min: x.min.map(v => v * k), max: x.max.map(v => v * k) }))
    return { glb: R.R3D.GL.pack(json, bin), eventos, presos, caixas, seqs: Array.from(nomes), texturas: Array.from(texUrl.entries()) }
  },
  filtro (M) {
    const total = M.seqs.reduce((a, s) => a + s.nf, 0)
    if (total <= 1500) return null
    const base = /^(idle1?|crouch_idle|walk|run|crouchrun|jump|death\d|head|gutshot|left|back|right|forward|crouch_die|gut_flinch|head_flinch)$/i
    const arma = /^(ref|crouch)_(aim|shoot)_(ak47|carbine|rifle|onehanded|knife|mp5|shotgun|grenade|c4|m249|dualpistols)$/i
    const recarga = /^ref_reload_(ak47|carbine|rifle|onehanded|mp5|shotgun)$/i
    return n => base.test(n) || arma.test(n) || recarga.test(n)
  },
  irmaos (f, files) {
    const caminho = (f.zipPath || f.webkitRelativePath || f.name).replace(/\\/g, '/').toLowerCase()
    const base = caminho.replace(/\.mdl$/i, '')
    const nome = base.split('/').pop()
    return suf => {
      const alvo = (base + suf + '.mdl').toLowerCase()
      const so = (nome + suf + '.mdl').toLowerCase()
      return files.find(x => (x.zipPath || x.webkitRelativePath || x.name).replace(/\\/g, '/').toLowerCase() === alvo) || files.find(x => x.name.toLowerCase() === so) || null
    }
  },
  async lerArquivo (f, files, used) {
    const ach = this.irmaos(f, files || [])
    const extras = new Map()
    for (const suf of ['t', '01', '02', '03', '04', '05', '06', '07', '08']) {
      const x = ach(suf)
      if (x && x !== f) {
        extras.set(suf, new Uint8Array(await x.arrayBuffer()))
        if (used) used.add(x)
      }
    }
    return this.ler(new Uint8Array(await f.arrayBuffer()), suf => extras.get(suf) || null)
  },
  restos (files) {
    const nomes = new Set(files.filter(x => /\.mdl$/i.test(x.name)).map(x => x.name.toLowerCase().replace(/\.mdl$/i, '')))
    return files.filter(x => {
      const m = /^(.*?)(t|\d\d)\.mdl$/i.exec(x.name)
      return m && nomes.has(m[1].toLowerCase())
    })
  }
}

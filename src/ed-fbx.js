const FBX = {
  ascii (u8) {
    const head = new TextDecoder().decode(u8.subarray(0, 64))
    return /^\s*;\s*FBX/i.test(head)
  },
  binario (u8) {
    return u8.length > 27 && new TextDecoder().decode(u8.subarray(0, 18)) === 'Kaydara FBX Binary'
  },
  arvore (u8) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength)
    const ver = dv.getUint32(23, true)
    const v75 = ver >= 7500
    const td = new TextDecoder()
    const u = o => v75 ? Number(dv.getBigUint64(o, true)) : dv.getUint32(o, true)
    const prop = p => {
      const t = String.fromCharCode(u8[p])
      p++
      if (t === 'Y') return [dv.getInt16(p, true), p + 2]
      if (t === 'C') return [u8[p] !== 0, p + 1]
      if (t === 'I') return [dv.getInt32(p, true), p + 4]
      if (t === 'F') return [dv.getFloat32(p, true), p + 4]
      if (t === 'D') return [dv.getFloat64(p, true), p + 8]
      if (t === 'L') return [dv.getBigInt64(p, true).toString(), p + 8]
      if (t === 'S' || t === 'R') {
        const n = dv.getUint32(p, true)
        const raw = u8.subarray(p + 4, p + 4 + n)
        return [t === 'S' ? td.decode(raw) : raw, p + 4 + n]
      }
      if ('fdlib'.includes(t)) {
        const n = dv.getUint32(p, true)
        const enc = dv.getUint32(p + 4, true)
        const cl = dv.getUint32(p + 8, true)
        return [{ arr: t, n, enc, raw: u8.subarray(p + 12, p + 12 + cl) }, p + 12 + cl]
      }
      throw new Error('fbx: tipo ' + t)
    }
    const no = o => {
      const end = u(o)
      const np = u(o + (v75 ? 8 : 4))
      const pl = u(o + (v75 ? 16 : 8))
      const nl = u8[o + (v75 ? 24 : 12)]
      if (!end && !np && !pl && !nl) return null
      const s = o + (v75 ? 25 : 13)
      const name = td.decode(u8.subarray(s, s + nl))
      let p = s + nl
      const props = []
      let k = 0
      while (k < np) {
        const r = prop(p)
        props.push(r[0])
        p = r[1]
        k++
      }
      p = s + nl + pl
      const kids = []
      while (p < end) {
        const c = no(p)
        if (!c) break
        kids.push(c)
        p = c.end
      }
      return { name, props, kids, end }
    }
    const raiz = []
    let p = 27
    while (p < u8.length - 13) {
      const c = no(p)
      if (!c) break
      raiz.push(c)
      p = c.end
    }
    return { ver, raiz }
  },
  async valores (v) {
    if (!v || typeof v !== 'object' || !v.arr) return v
    let bytes = v.raw
    if (v.enc === 1) {
      const ds = new DecompressionStream('deflate')
      bytes = new Uint8Array(await new Response(new Blob([v.raw]).stream().pipeThrough(ds)).arrayBuffer())
    }
    const b = bytes.slice()
    const dv = new DataView(b.buffer)
    const out = []
    let i = 0
    while (i < v.n) {
      if (v.arr === 'd') out.push(dv.getFloat64(i * 8, true))
      else if (v.arr === 'f') out.push(dv.getFloat32(i * 4, true))
      else if (v.arr === 'i') out.push(dv.getInt32(i * 4, true))
      else if (v.arr === 'l') out.push(Number(dv.getBigInt64(i * 8, true)))
      else out.push(b[i])
      i++
    }
    return out
  },
  filho (n, nome) {
    return n ? n.kids.find(k => k.name === nome) : null
  },
  p70 (n) {
    const out = {}
    const P = this.filho(n, 'Properties70')
    for (const p of P ? P.kids : []) if (p.name === 'P') out[p.props[0]] = p.props.slice(4)
    return out
  },
  nome (s) {
    return String(s || '').split('\u0000\u0001')[0].replace(/^(Model|Material|Texture|Geometry|Video)::/, '')
  },
  euler (r, ordem) {
    const rad = Math.PI / 180
    const cx = Math.cos(r[0] * rad)
    const sx = Math.sin(r[0] * rad)
    const cy = Math.cos(r[1] * rad)
    const sy = Math.sin(r[1] * rad)
    const cz = Math.cos(r[2] * rad)
    const sz = Math.sin(r[2] * rad)
    const X = [1, 0, 0, 0, cx, sx, 0, -sx, cx]
    const Y = [cy, 0, -sy, 0, 1, 0, sy, 0, cy]
    const Z = [cz, sz, 0, -sz, cz, 0, 0, 0, 1]
    const m3 = (a, b) => [0, 1, 2].flatMap(c => [0, 1, 2].map(rr => a[rr] * b[c * 3] + a[3 + rr] * b[c * 3 + 1] + a[6 + rr] * b[c * 3 + 2]))
    const seq = [[X, Y, Z], [X, Z, Y], [Y, Z, X], [Y, X, Z], [Z, X, Y], [Z, Y, X]][ordem || 0] || [X, Y, Z]
    return m3(seq[2], m3(seq[1], seq[0]))
  },
  m4 (r3, t) {
    return [r3[0], r3[1], r3[2], 0, r3[3], r3[4], r3[5], 0, r3[6], r3[7], r3[8], 0, t ? t[0] : 0, t ? t[1] : 0, t ? t[2] : 0, 1]
  },
  mul (a, b) {
    const o = new Array(16).fill(0)
    let c = 0
    while (c < 4) {
      let r = 0
      while (r < 4) {
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]
        r++
      }
      c++
    }
    return o
  },
  inv (m) {
    const a = [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]]
    const det = a[0] * (a[4] * a[8] - a[5] * a[7]) - a[3] * (a[1] * a[8] - a[2] * a[7]) + a[6] * (a[1] * a[5] - a[2] * a[4])
    if (Math.abs(det) < 1e-12) return m
    const c = [
      (a[4] * a[8] - a[5] * a[7]) / det, -(a[1] * a[8] - a[2] * a[7]) / det, (a[1] * a[5] - a[2] * a[4]) / det,
      -(a[3] * a[8] - a[5] * a[6]) / det, (a[0] * a[8] - a[2] * a[6]) / det, -(a[0] * a[5] - a[2] * a[3]) / det,
      (a[3] * a[7] - a[4] * a[6]) / det, -(a[0] * a[7] - a[1] * a[6]) / det, (a[0] * a[4] - a[1] * a[3]) / det
    ]
    const t = [m[12], m[13], m[14]]
    const it = [-(c[0] * t[0] + c[3] * t[1] + c[6] * t[2]), -(c[1] * t[0] + c[4] * t[1] + c[7] * t[2]), -(c[2] * t[0] + c[5] * t[1] + c[8] * t[2])]
    return this.m4(c, it)
  },
  local (P) {
    const v = (k, d) => P[k] && P[k].length >= 3 ? P[k].slice(0, 3).map(Number) : d
    const ordem = P.RotationOrder ? Number(P.RotationOrder[0]) || 0 : 0
    const T = this.m4([1, 0, 0, 0, 1, 0, 0, 0, 1], v('Lcl Translation', [0, 0, 0]))
    const Roff = this.m4([1, 0, 0, 0, 1, 0, 0, 0, 1], v('RotationOffset', [0, 0, 0]))
    const Rp = this.m4([1, 0, 0, 0, 1, 0, 0, 0, 1], v('RotationPivot', [0, 0, 0]))
    const Rpre = this.m4(this.euler(v('PreRotation', [0, 0, 0]), 0))
    const R = this.m4(this.euler(v('Lcl Rotation', [0, 0, 0]), ordem))
    const Rpost = this.m4(this.euler(v('PostRotation', [0, 0, 0]), 0))
    const Soff = this.m4([1, 0, 0, 0, 1, 0, 0, 0, 1], v('ScalingOffset', [0, 0, 0]))
    const Sp = this.m4([1, 0, 0, 0, 1, 0, 0, 0, 1], v('ScalingPivot', [0, 0, 0]))
    const s = v('Lcl Scaling', [1, 1, 1])
    const S = this.m4([s[0], 0, 0, 0, s[1], 0, 0, 0, s[2]])
    let M = T
    for (const x of [Roff, Rp, Rpre, R, this.inv(Rpost), this.inv(Rp), Soff, Sp, S, this.inv(Sp)]) M = this.mul(M, x)
    return M
  },
  geometrico (P) {
    const v = (k, d) => P[k] && P[k].length >= 3 ? P[k].slice(0, 3).map(Number) : d
    const s = v('GeometricScaling', [1, 1, 1])
    let M = this.m4([1, 0, 0, 0, 1, 0, 0, 0, 1], v('GeometricTranslation', [0, 0, 0]))
    M = this.mul(M, this.m4(this.euler(v('GeometricRotation', [0, 0, 0]), 0)))
    return this.mul(M, this.m4([s[0], 0, 0, 0, s[1], 0, 0, 0, s[2]]))
  },
  async ler (file) {
    const u8 = new Uint8Array(await file.arrayBuffer())
    if (this.ascii(u8)) throw new Error('fbx-ascii')
    if (!this.binario(u8)) return null
    const { raiz } = this.arvore(u8)
    const top = n => raiz.find(x => x.name === n)
    const objs = top('Objects')
    if (!objs) return null
    const G = this.p70(top('GlobalSettings'))
    const g1 = (k, d) => G[k] && G[k].length ? Number(G[k][0]) : d
    const unit = g1('UnitScaleFactor', 1) / 100
    const up = g1('UpAxis', 1)
    const front = g1('FrontAxis', 2)
    const coord = g1('CoordAxis', 0)
    const e = i => [0, 1, 2].map(j => j === i ? 1 : 0)
    const rows = [e(coord).map(x => x * g1('CoordAxisSign', 1)), e(up).map(x => x * g1('UpAxisSign', 1)), e(front).map(x => x * g1('FrontAxisSign', 1))]
    const d3 = rows[0][0] * (rows[1][1] * rows[2][2] - rows[1][2] * rows[2][1]) - rows[0][1] * (rows[1][0] * rows[2][2] - rows[1][2] * rows[2][0]) + rows[0][2] * (rows[1][0] * rows[2][1] - rows[1][1] * rows[2][0])
    if (d3 < 0) rows[2] = rows[2].map(x => -x)
    const EIXO = this.mul(this.m4([rows[0][0], rows[1][0], rows[2][0], rows[0][1], rows[1][1], rows[2][1], rows[0][2], rows[1][2], rows[2][2]]), this.m4([unit, 0, 0, 0, unit, 0, 0, 0, unit]))
    const byId = new Map()
    for (const n of objs.kids) byId.set(String(n.props[0]), n)
    const pais = new Map()
    const filhos = new Map()
    const conns = top('Connections')
    for (const c of conns ? conns.kids : []) {
      if (c.name !== 'C') continue
      const ch = String(c.props[1])
      const pa = String(c.props[2])
      const rel = c.props[3] || ''
      if (!pais.has(ch)) pais.set(ch, [])
      pais.get(ch).push([pa, rel])
      if (!filhos.has(pa)) filhos.set(pa, [])
      filhos.get(pa).push([ch, rel])
    }
    const deTipo = (id, tipo) => (filhos.get(id) || []).map(([ch, rel]) => [byId.get(ch), rel]).filter(([n]) => n && n.name === tipo)
    const mundo = new Map()
    const W = id => {
      if (mundo.has(id)) return mundo.get(id)
      const n = byId.get(id)
      let M = n ? this.local(this.p70(n)) : this.m4([1, 0, 0, 0, 1, 0, 0, 0, 1])
      const pa = (pais.get(id) || []).find(([p]) => byId.get(p) && byId.get(p).name === 'Model')
      if (pa && pa[0] !== id) M = this.mul(W(pa[0]), M)
      mundo.set(id, M)
      return M
    }
    const json = { asset: { version: '2.0', generator: 'Rune FBX' }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [], textures: [], images: [], accessors: [], bufferViews: [], buffers: [] }
    const partes = []
    let tam = 0
    const blob = dados => {
      const al = (4 - tam % 4) % 4
      if (al) {
        partes.push(new Uint8Array(al))
        tam += al
      }
      const bv = json.bufferViews.length
      json.bufferViews.push({ buffer: 0, byteOffset: tam, byteLength: dados.byteLength })
      partes.push(new Uint8Array(dados.buffer, dados.byteOffset, dados.byteLength))
      tam += dados.byteLength
      return bv
    }
    const acc = (arr, tipo) => {
      const n = tipo === 'VEC3' ? 3 : 2
      const a = { bufferView: blob(arr), componentType: 5126, count: arr.length / n, type: tipo }
      if (tipo === 'VEC3') {
        const lo = [Infinity, Infinity, Infinity]
        const hi = [-Infinity, -Infinity, -Infinity]
        let i = 0
        while (i < arr.length) {
          lo[i % 3] = Math.min(lo[i % 3], arr[i])
          hi[i % 3] = Math.max(hi[i % 3], arr[i])
          i++
        }
        a.min = lo
        a.max = hi
      }
      json.accessors.push(a)
      return json.accessors.length - 1
    }
    const texIdx = new Map()
    const imgDe = tex => {
      const id = String(tex.props[0])
      if (texIdx.has(id)) return texIdx.get(id)
      const fn = this.filho(tex, 'RelativeFilename') || this.filho(tex, 'FileName')
      const caminho = fn ? String(fn.props[0]) : this.nome(tex.props[1])
      const vid = deTipo(id, 'Video')[0]
      const cont = vid ? this.filho(vid[0], 'Content') : null
      const im = { name: caminho.replace(/\\/g, '/').split('/').pop().replace(/\.[^.]+$/, '') }
      if (cont && cont.props[0] && cont.props[0].length > 16) {
        const b = cont.props[0]
        const png = b[0] === 0x89 && b[1] === 0x50
        const jpg = b[0] === 0xff && b[1] === 0xd8
        if (png || jpg) {
          im.bufferView = blob(b.slice())
          im.mimeType = png ? 'image/png' : 'image/jpeg'
        } else im.uri = encodeURI(caminho.replace(/\\/g, '/'))
      } else im.uri = encodeURI(caminho.replace(/\\/g, '/'))
      json.images.push(im)
      json.textures.push({ source: json.images.length - 1 })
      texIdx.set(id, json.textures.length - 1)
      return json.textures.length - 1
    }
    const matIdx = new Map()
    const matDe = mat => {
      const id = String(mat.props[0])
      if (matIdx.has(id)) return matIdx.get(id)
      const P = this.p70(mat)
      const cor = (P.DiffuseColor || P.Diffuse || [0.8, 0.8, 0.8]).slice(0, 3).map(Number)
      const m = { name: this.nome(mat.props[1]) || 'material ' + (json.materials.length + 1), pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.8 } }
      const texs = deTipo(id, 'Texture')
      const cort = texs.find(([t, rel]) => /diffuse|basecolor|base color/i.test(rel)) || texs.find(([t, rel]) => !/normal|bump|specular|shininess|reflection|emissive|transparen|ambient/i.test(rel))
      const nrm = texs.find(([t, rel]) => /normal/i.test(rel)) || texs.find(([t, rel]) => /bump/i.test(rel) && /normal|nrm|_n\b/i.test(this.nome(t.props[1]) + ' ' + String((this.filho(t, 'RelativeFilename') || this.filho(t, 'FileName') || { props: [''] }).props[0])))
      if (cort) m.pbrMetallicRoughness.baseColorTexture = { index: imgDe(cort[0]) }
      else m.pbrMetallicRoughness.baseColorFactor = [cor[0], cor[1], cor[2], 1]
      if (nrm) m.normalTexture = { index: imgDe(nrm[0]) }
      json.materials.push(m)
      matIdx.set(id, json.materials.length - 1)
      return json.materials.length - 1
    }
    for (const [id, n] of byId) {
      if (n.name !== 'Model') continue
      const geo = deTipo(id, 'Geometry').map(x => x[0]).find(g => this.filho(g, 'Vertices'))
      if (!geo) continue
      const V = await this.valores(this.filho(geo, 'Vertices').props[0])
      const PVI = await this.valores((this.filho(geo, 'PolygonVertexIndex') || { props: [[]] }).props[0])
      if (!V.length || !PVI.length) continue
      const camada = async nome => {
        const L = this.filho(geo, nome)
        if (!L) return null
        const map = String((this.filho(L, 'MappingInformationType') || { props: [''] }).props[0])
        const ref = String((this.filho(L, 'ReferenceInformationType') || { props: [''] }).props[0])
        const dn = { LayerElementNormal: 'Normals', LayerElementUV: 'UV', LayerElementMaterial: 'Materials' }[nome]
        const ix = { LayerElementNormal: 'NormalsIndex', LayerElementUV: 'UVIndex' }[nome]
        const d = this.filho(L, dn)
        const iN = ix ? this.filho(L, ix) : null
        return { map, ref, d: d ? await this.valores(d.props[0]) : [], ix: iN ? await this.valores(iN.props[0]) : null }
      }
      const NL = await camada('LayerElementNormal')
      const UL = await camada('LayerElementUV')
      const ML = await camada('LayerElementMaterial')
      const mats = deTipo(id, 'Material').map(x => matDe(x[0]))
      const P = this.p70(byId.get(id))
      const M = this.mul(EIXO, this.mul(W(id), this.geometrico(P)))
      const det = M[0] * (M[5] * M[10] - M[6] * M[9]) - M[4] * (M[1] * M[10] - M[2] * M[9]) + M[8] * (M[1] * M[6] - M[2] * M[5])
      const NM = this.inv(M)
      const pt = (x, y, z) => [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]]
      const dir = (x, y, z) => {
        const r = [NM[0] * x + NM[1] * y + NM[2] * z, NM[4] * x + NM[5] * y + NM[6] * z, NM[8] * x + NM[9] * y + NM[10] * z]
        const l = Math.hypot(r[0], r[1], r[2]) || 1
        return [r[0] / l, r[1] / l, r[2] / l]
      }
      const pega = (L, pv, vi, poly, n) => {
        if (!L || !L.d.length) return null
        let k = L.map === 'ByPolygonVertex' ? pv : L.map === 'ByPolygon' ? poly : L.map === 'AllSame' ? 0 : vi
        if (L.ref === 'IndexToDirect' && L.ix) k = L.ix[k]
        if (k === undefined || k < 0) return null
        return L.d.slice(k * n, k * n + n)
      }
      const grupos = new Map()
      let poly = 0
      let ini = 0
      let i = 0
      while (i < PVI.length) {
        if (PVI[i] < 0) {
          const cantos = []
          let j = ini
          while (j <= i) {
            const vi = j === i ? ~PVI[j] : PVI[j]
            cantos.push([j, vi])
            j++
          }
          const mi = ML && ML.d.length ? (ML.map === 'AllSame' ? ML.d[0] : ML.d[poly]) : 0
          const g = mats.length ? mats[Math.min(mats.length - 1, Math.max(0, mi || 0))] : -1
          if (!grupos.has(g)) grupos.set(g, { p: [], n: [], u: [] })
          const G0 = grupos.get(g)
          let k = 1
          while (k < cantos.length - 1) {
            const tri = det < 0 ? [cantos[0], cantos[k + 1], cantos[k]] : [cantos[0], cantos[k], cantos[k + 1]]
            for (const [pv, vi] of tri) {
              const q = pt(V[vi * 3], V[vi * 3 + 1], V[vi * 3 + 2])
              G0.p.push(q[0], q[1], q[2])
              const nn = pega(NL, pv, vi, poly, 3)
              const d = nn ? dir(nn[0], nn[1], nn[2]) : [0, 0, 0]
              G0.n.push(d[0], d[1], d[2])
              const uv = pega(UL, pv, vi, poly, 2)
              G0.u.push(uv ? uv[0] : 0, uv ? 1 - uv[1] : 0)
            }
            k++
          }
          poly++
          ini = i + 1
        }
        i++
      }
      const prims = []
      for (const [g, G0] of grupos) {
        if (!G0.p.length) continue
        const attrs = { POSITION: acc(new Float32Array(G0.p), 'VEC3'), TEXCOORD_0: acc(new Float32Array(G0.u), 'VEC2') }
        if (NL) attrs.NORMAL = acc(new Float32Array(G0.n), 'VEC3')
        const pr = { attributes: attrs }
        if (g >= 0) pr.material = g
        prims.push(pr)
      }
      if (!prims.length) continue
      json.meshes.push({ name: this.nome(byId.get(id).props[1]), primitives: prims })
      json.nodes.push({ name: this.nome(byId.get(id).props[1]), mesh: json.meshes.length - 1 })
      json.scenes[0].nodes.push(json.nodes.length - 1)
    }
    if (!json.meshes.length) return null
    const bin = new Uint8Array(tam + (4 - tam % 4) % 4)
    let o = 0
    for (const p of partes) {
      bin.set(p, o)
      o += p.length
    }
    json.buffers.push({ byteLength: bin.length })
    if (!json.textures.length) {
      delete json.textures
      delete json.images
    }
    return R.R3D.GL.pack(json, bin)
  }
}

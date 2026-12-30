const MODELO = {
  decodeTGA (buf) {
    const b = new Uint8Array(buf)
    if (b.length < 18) return null
    const idLen = b[0]
    const cmType = b[1]
    const type = b[2]
    const cmFirst = b[3] | (b[4] << 8)
    const cmLen = b[5] | (b[6] << 8)
    const cmSize = b[7]
    const w = b[12] | (b[13] << 8)
    const h = b[14] | (b[15] << 8)
    const bpp = b[16]
    const desc = b[17]
    if (!w || !h || ![1, 2, 3, 9, 10, 11].includes(type)) return null
    let pos = 18 + idLen
    let pal = null
    if (cmType === 1) {
      const sz = Math.ceil(cmSize / 8)
      pal = []
      let i = 0
      while (i < cmLen) {
        pal.push(this.px(b, pos + i * sz, cmSize))
        i++
      }
      pos += cmLen * sz
    }
    const out = new Uint8ClampedArray(w * h * 4)
    const n = w * h
    const ps = Math.ceil(bpp / 8)
    const read = at => {
      if (type === 1 || type === 9) {
        const idx = ps === 2 ? b[at] | (b[at + 1] << 8) : b[at]
        return (pal && pal[idx - cmFirst]) || [0, 0, 0, 255]
      }
      if (type === 3 || type === 11) return [b[at], b[at], b[at], bpp === 16 ? b[at + 1] : 255]
      return this.px(b, at, bpp)
    }
    const pix = []
    if (type >= 9) {
      let i = 0
      while (i < n && pos < b.length) {
        const hd = b[pos]
        pos++
        const cnt = (hd & 127) + 1
        if (hd & 128) {
          const c = read(pos)
          pos += ps
          let k = 0
          while (k < cnt) {
            pix.push(c)
            k++
          }
        } else {
          let k = 0
          while (k < cnt) {
            pix.push(read(pos))
            pos += ps
            k++
          }
        }
        i += cnt
      }
    } else {
      let i = 0
      while (i < n) {
        pix.push(read(pos))
        pos += ps
        i++
      }
    }
    const top = (desc & 32) !== 0
    const right = (desc & 16) !== 0
    pix.slice(0, n).forEach((c, i) => {
      const x = i % w
      const y = Math.floor(i / w)
      const tx = right ? w - 1 - x : x
      const ty = top ? y : h - 1 - y
      out.set(c, (ty * w + tx) * 4)
    })
    return { w, h, data: out }
  },
  px (b, at, bits) {
    if (bits === 32) return [b[at + 2], b[at + 1], b[at], b[at + 3]]
    if (bits === 24) return [b[at + 2], b[at + 1], b[at], 255]
    if (bits === 16 || bits === 15) {
      const v = b[at] | (b[at + 1] << 8)
      return [((v >> 10) & 31) * 255 / 31, ((v >> 5) & 31) * 255 / 31, (v & 31) * 255 / 31, 255]
    }
    return [b[at], b[at], b[at], 255]
  },
  toURL (img, key) {
    const cv = document.createElement('canvas')
    cv.width = img.w
    cv.height = img.h
    const g = cv.getContext('2d')
    const id = new ImageData(img.data, img.w, img.h)
    if (key) {
      const d = id.data
      let i = 0
      while (i < d.length) {
        if (d[i] < 20 && d[i + 1] < 20 && d[i + 2] > 235) d[i + 3] = 0
        i += 4
      }
    }
    g.putImageData(id, 0, 0)
    let opaco = !key && img.w * img.h > 65536
    let i = 3
    while (opaco && i < id.data.length) {
      if (id.data[i] < 255) opaco = false
      i += 4
    }
    return opaco ? cv.toDataURL('image/jpeg', 0.92) : cv.toDataURL('image/png')
  },
  async imageURL (f, key) {
    const ext = String(f.name).split('.').pop().toLowerCase()
    if (['tga', 'tif', 'tiff', 'dds', 'psd'].includes(ext)) {
      let img = null
      try {
        img = ext === 'tga' ? this.decodeTGA(await f.arrayBuffer()) : await IMGDEC.decode(f)
      } catch (err) {
        img = null
      }
      return img ? this.toURL(img, key) : null
    }
    const url = await readURL(f)
    if (!key) return url
    const im = await loadImg(url)
    if (!im) return url
    const cv = document.createElement('canvas')
    cv.width = im.naturalWidth
    cv.height = im.naturalHeight
    const g = cv.getContext('2d')
    g.drawImage(im, 0, 0)
    return this.toURL({ w: cv.width, h: cv.height, data: g.getImageData(0, 0, cv.width, cv.height).data }, true)
  },
  parseMTL (txt) {
    const out = []
    let cur = null
    let note = ''
    const NOPT = { '-bm': 1, '-boost': 1, '-mm': 2, '-o': 3, '-s': 3, '-t': 3, '-texres': 1, '-clamp': 1, '-blendu': 1, '-blendv': 1, '-imfchan': 1, '-type': 1, '-cc': 1 }
    const arq = rest => {
      const parts = String(rest || '').trim().match(/"[^"]*"|\S+/g) || []
      let i = 0
      while (i < parts.length && NOPT[parts[i].toLowerCase()] !== undefined) {
        const n = NOPT[parts[i].toLowerCase()]
        i++
        let j = 0
        while (j < n && i < parts.length && /^(-?[\d.]+(e-?\d+)?|on|off|[rgbmlz]|sphere|cube_\w+)$/i.test(parts[i])) {
          i++
          j++
        }
      }
      return parts.slice(i).join(' ').replace(/^"|"$/g, '')
    }
    for (const raw of String(txt || '').split('\n')) {
      const ln = raw.trim()
      if (!ln) continue
      if (ln[0] === '#') {
        note = ln.slice(1).trim()
        continue
      }
      const m = /^(\S+)\s*(.*)$/.exec(ln)
      const k = m[1].toLowerCase()
      const rest = m[2]
      if (k === 'newmtl') {
        cur = { name: rest.trim().split(/\s+/).join(' '), kd: null, map: '', nrm: '', bump: '', alpha: '', d: 1, orig: note }
        out.push(cur)
        note = ''
      } else if (!cur) continue
      else if (k === 'kd') {
        const t = rest.trim().split(/\s+/)
        cur.kd = [+t[0], +t[1], +t[2]]
      } else if (k === 'map_kd') cur.map = arq(rest)
      else if (k === 'norm' || k === 'map_kn' || k === 'map_normal') cur.nrm = arq(rest)
      else if (k === 'map_bump' || k === 'bump') cur.bump = arq(rest)
      else if (k === 'map_d') cur.alpha = arq(rest)
      else if (k === 'd') cur.d = +rest.trim().split(/\s+/)[0]
      else if (k === 'tr') cur.d = 1 - +rest.trim().split(/\s+/)[0]
    }
    return out
  },
  base (name) {
    return String(name || '').replace(/\\/g, '/').split('/').pop().toLowerCase()
  },
  find (files, name) {
    const want = this.base(name)
    if (!want) return null
    return files.find(f => f.name.toLowerCase() === want) || files.find(f => f.name.toLowerCase().endsWith('-' + want) || f.name.toLowerCase().endsWith('_' + want)) || files.find(f => f.name.toLowerCase().endsWith(want)) || null
  },
  bounds (txt) {
    const lo = [Infinity, Infinity, Infinity]
    const hi = [-Infinity, -Infinity, -Infinity]
    const xs = []
    const ys = []
    const zs = []
    let faces = 0
    for (const raw of txt.split('\n')) {
      if (raw[0] === 'v' && (raw[1] === ' ' || raw[1] === '\t')) {
        const t = raw.trim().split(/\s+/)
        const q = [+t[1], +t[2], +t[3]]
        q.forEach((x, j) => {
          if (x < lo[j]) lo[j] = x
          if (x > hi[j]) hi[j] = x
        })
        xs.push(q[0])
        ys.push(q[1])
        zs.push(q[2])
      } else if (raw[0] === 'f' && (raw[1] === ' ' || raw[1] === '\t')) faces++
    }
    if (!xs.length) return { lo: [0, 0, 0], hi: [0, 0, 0], size: [0, 0, 0], faces, xs, ys, zs }
    return { lo, hi, size: hi.map((x, j) => x - lo[j]), faces, xs, ys, zs }
  },
  hex (kd) {
    if (!kd) return null
    return '#' + kd.map(x => Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16).padStart(2, '0')).join('')
  },
  cstr (u8, off, len) {
    let out = ''
    let i = 0
    while (i < len && u8[off + i]) {
      out += String.fromCharCode(u8[off + i])
      i++
    }
    return out
  },
  parseWAD (u8) {
    const out = new Map()
    if (u8.length < 12) return out
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength)
    const tag = this.cstr(u8, 0, 4)
    if (tag !== 'WAD3' && tag !== 'WAD2') return out
    const n = dv.getInt32(4, true)
    const dir = dv.getInt32(8, true)
    let i = 0
    while (i < n) {
      const o = dir + i * 32
      if (o + 32 > u8.length) break
      const pos = dv.getInt32(o, true)
      const size = dv.getInt32(o + 4, true)
      const type = u8[o + 12]
      const comp = u8[o + 13]
      const name = this.cstr(u8, o + 16, 16).toLowerCase()
      if ((type === 0x43 || type === 0x44) && !comp && pos >= 0 && pos + size <= u8.length) out.set(name, u8.subarray(pos, pos + size))
      i++
    }
    return out
  },
  miptex (u8) {
    if (!u8 || u8.length < 40) return null
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength)
    const name = this.cstr(u8, 0, 16)
    const w = dv.getUint32(16, true)
    const h = dv.getUint32(20, true)
    const o0 = dv.getUint32(24, true)
    const o3 = dv.getUint32(36, true)
    if (!w || !h || w > 4096 || h > 4096) return { name, w: 64, h: 64, rgba: null }
    const pal = o3 + (w >> 3) * (h >> 3) + 2
    if (!o0 || o0 + w * h > u8.length || pal + 768 > u8.length) return { name, w, h, rgba: null }
    const rgba = new Uint8ClampedArray(w * h * 4)
    const key = name[0] === '{'
    let i = 0
    while (i < w * h) {
      const c = u8[o0 + i]
      rgba[i * 4] = u8[pal + c * 3]
      rgba[i * 4 + 1] = u8[pal + c * 3 + 1]
      rgba[i * 4 + 2] = u8[pal + c * 3 + 2]
      rgba[i * 4 + 3] = key && c === 255 ? 0 : 255
      i++
    }
    return { name, w, h, rgba }
  },
  texURL (t) {
    const cv = document.createElement('canvas')
    cv.width = t.w
    cv.height = t.h
    const g = cv.getContext('2d')
    g.putImageData(new ImageData(t.rgba, t.w, t.h), 0, 0)
    return cv.toDataURL('image/png')
  },
  parseBSP (u8) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength)
    if (dv.getInt32(0, true) !== 30) throw new Error('bsp')
    const L = i => [dv.getInt32(4 + i * 8, true), dv.getInt32(8 + i * 8, true)]
    const [eo, el] = L(0)
    const etxt = new TextDecoder('latin1').decode(u8.subarray(eo, eo + el))
    const ents = []
    const reB = /\{([^{}]*)\}/g
    let m = reB.exec(etxt)
    while (m) {
      const o = {}
      const reK = /"([^"]*)"\s*"([^"]*)"/g
      let k = reK.exec(m[1])
      while (k) {
        o[k[1]] = k[2]
        k = reK.exec(m[1])
      }
      ents.push(o)
      m = reB.exec(etxt)
    }
    const [po, pl] = L(1)
    const planes = []
    let i = 0
    while (i < pl / 20) {
      const b = po + i * 20
      planes.push([dv.getFloat32(b, true), dv.getFloat32(b + 4, true), dv.getFloat32(b + 8, true)])
      i++
    }
    const [to, tl] = L(2)
    const tex = []
    if (tl >= 4) {
      const n = dv.getInt32(to, true)
      i = 0
      while (i < n) {
        const ofs = dv.getInt32(to + 4 + i * 4, true)
        if (ofs < 0 || to + ofs + 40 > u8.length) tex.push({ name: 'missing', w: 64, h: 64, rgba: null })
        else tex.push(this.miptex(u8.subarray(to + ofs)) || { name: 'missing', w: 64, h: 64, rgba: null })
        i++
      }
    }
    const [vo, vl] = L(3)
    const V = new Float32Array(vl / 4)
    i = 0
    while (i < V.length) {
      V[i] = dv.getFloat32(vo + i * 4, true)
      i++
    }
    const [io, il] = L(6)
    const ti = []
    i = 0
    while (i < il / 40) {
      const b = io + i * 40
      const f = j => dv.getFloat32(b + j * 4, true)
      ti.push({ s: [f(0), f(1), f(2)], ss: f(3), t: [f(4), f(5), f(6)], ts: f(7), mip: dv.getUint32(b + 32, true) })
      i++
    }
    const [fo, fl] = L(7)
    const faces = []
    i = 0
    while (i < fl / 20) {
      const b = fo + i * 20
      faces.push({ plane: dv.getUint16(b, true), side: dv.getUint16(b + 2, true), first: dv.getUint32(b + 4, true), n: dv.getUint16(b + 8, true), ti: dv.getUint16(b + 10, true), st: [u8[b + 12], u8[b + 13], u8[b + 14], u8[b + 15]], lo: dv.getInt32(b + 16, true) })
      i++
    }
    const [go, gl] = L(12)
    const E = new Uint16Array(gl / 2)
    i = 0
    while (i < E.length) {
      E[i] = dv.getUint16(go + i * 2, true)
      i++
    }
    const [so, sl] = L(13)
    const SE = new Int32Array(sl / 4)
    i = 0
    while (i < SE.length) {
      SE[i] = dv.getInt32(so + i * 4, true)
      i++
    }
    const [mo, ml] = L(14)
    const models = []
    i = 0
    while (i < ml / 64) {
      const b = mo + i * 64
      models.push({ first: dv.getInt32(b + 56, true), n: dv.getInt32(b + 60, true), lo: [0, 4, 8].map(k => dv.getFloat32(b + k, true)), hi: [12, 16, 20].map(k => dv.getFloat32(b + k, true)) })
      i++
    }
    const [lo2, ll] = L(8)
    const light = ll > 0 ? u8.subarray(lo2, lo2 + ll) : null
    return { ents, planes, tex, V, ti, faces, E, SE, models, light }
  },
  facePts (B, F) {
    const pts = []
    let j = 0
    while (j < F.n) {
      const se = B.SE[F.first + j]
      const vi = se >= 0 ? B.E[se * 2] : B.E[-se * 2 + 1]
      pts.push([B.V[vi * 3], B.V[vi * 3 + 1], B.V[vi * 3 + 2]])
      j++
    }
    return pts
  },
  bspLight (B, lists) {
    if (!B.light) return null
    const items = []
    const seen = new Set()
    for (const mi of lists) {
      const md = B.models[mi]
      if (!md) continue
      let f = md.first
      while (f < md.first + md.n) {
        const F = B.faces[f]
        const T = F ? B.ti[F.ti] : null
        const nm = F ? F.st.filter(x => x !== 255).length : 0
        if (F && T && !seen.has(f) && F.n >= 3 && F.lo >= 0 && nm > 0) {
          seen.add(f)
          const pts = this.facePts(B, F)
          let s0 = Infinity
          let s1 = -Infinity
          let t0 = Infinity
          let t1 = -Infinity
          for (const p of pts) {
            const ss = p[0] * T.s[0] + p[1] * T.s[1] + p[2] * T.s[2] + T.ss
            const tt = p[0] * T.t[0] + p[1] * T.t[1] + p[2] * T.t[2] + T.ts
            s0 = Math.min(s0, ss)
            s1 = Math.max(s1, ss)
            t0 = Math.min(t0, tt)
            t1 = Math.max(t1, tt)
          }
          const bs = Math.floor(s0 / 16)
          const bt = Math.floor(t0 / 16)
          const w = Math.ceil(s1 / 16) - bs + 1
          const h = Math.ceil(t1 / 16) - bt + 1
          let nmap = nm
          while (nmap > 0 && F.lo + w * h * 3 * nmap > B.light.length) nmap--
          if (w > 0 && h > 0 && w <= 256 && h <= 256 && nmap > 0) items.push({ f, w, h, bs, bt, lo: F.lo, nmap })
        }
        f++
      }
    }
    if (!items.length) return null
    const pot = n => {
      let q = 1
      while (q < n) q *= 2
      return q
    }
    items.sort((a, b) => b.h - a.h || b.w - a.w)
    const area = items.reduce((t, it) => t + (it.w + 2) * (it.h + 2), 4)
    const pack = AW => {
      let x = 2
      let y = 0
      let row = 2
      for (const it of items) {
        if (x + it.w + 2 > AW) {
          x = 0
          y += row
          row = 0
        }
        it.x = x
        it.y = y
        x += it.w + 2
        row = Math.max(row, it.h + 2)
      }
      return pot(y + row)
    }
    let AW = Math.max(64, Math.min(2048, pot(Math.ceil(Math.sqrt(area * 1.15)))))
    let AH = pack(AW)
    while (AH > AW && AW < 2048) {
      AW *= 2
      AH = pack(AW)
    }
    const rgba = new Uint8ClampedArray(AW * AH * 4)
    for (const q of [0, 1, AW, AW + 1]) rgba.set([160, 160, 160, 255], q * 4)
    const L8 = B.light
    for (const it of items) {
      const plane = it.w * it.h * 3
      let yy = -1
      while (yy <= it.h) {
        let xx = -1
        while (xx <= it.w) {
          const sx = Math.max(0, Math.min(it.w - 1, xx))
          const sy = Math.max(0, Math.min(it.h - 1, yy))
          const src = it.lo + (sy * it.w + sx) * 3
          const dst = ((it.y + 1 + yy) * AW + (it.x + 1 + xx)) * 4
          let c = 0
          while (c < 3) {
            let v = 0
            let m = 0
            while (m < it.nmap) {
              v += L8[src + m * plane + c]
              m++
            }
            rgba[dst + c] = v
            c++
          }
          rgba[dst + 3] = 255
          xx++
        }
        yy++
      }
    }
    const rect = new Map(items.map(it => [it.f, it]))
    return { w: AW, h: AH, rgba, rect }
  },
  bspBuild (B, k, off, list, LM) {
    const skip = /^(aaatrigger|null|skip|hint|origin|bevel|black_hidden)$/i
    const hide = /^(sky|clip|clipbevel|clipbevelbrush)$/i
    const conv = p => [p[0] * k + off[0], p[2] * k + off[1], -p[1] * k + off[2]]
    const byMat = new Map()
    for (const mi of list) {
      const md = B.models[mi]
      if (!md) continue
      let f = md.first
      while (f < md.first + md.n) {
        const F = B.faces[f]
        f++
        if (!F || F.n < 3) continue
        const T = B.ti[F.ti]
        if (!T) continue
        const tx = B.tex[T.mip] || { name: 'missing', w: 64, h: 64 }
        const nm = (tx.name || 'missing').toLowerCase()
        if (skip.test(nm)) continue
        const pts = this.facePts(B, F)
        let j = 0
        const pn = B.planes[F.plane] || [0, 0, 1]
        const sg = F.side ? -1 : 1
        const n = [pn[0] * sg, pn[2] * sg, -pn[1] * sg]
        let rec = byMat.get(nm)
        if (!rec) {
          rec = { p: [], n: [], u: [], l: [], tex: tx, hidden: hide.test(nm) }
          byMat.set(nm, rec)
        }
        const w = tx.w || 64
        const h = tx.h || 64
        const uv = p => [(p[0] * T.s[0] + p[1] * T.s[1] + p[2] * T.s[2] + T.ss) / w, (p[0] * T.t[0] + p[1] * T.t[1] + p[2] * T.t[2] + T.ts) / h]
        const R2 = LM ? LM.rect.get(f - 1) : null
        const lmuv = p => {
          if (!LM) return [0, 0]
          if (!R2) return [1 / LM.w, 1 / LM.h]
          const ss = (p[0] * T.s[0] + p[1] * T.s[1] + p[2] * T.s[2] + T.ss) / 16 - R2.bs + 0.5
          const tt = (p[0] * T.t[0] + p[1] * T.t[1] + p[2] * T.t[2] + T.ts) / 16 - R2.bt + 0.5
          return [(R2.x + 1 + ss) / LM.w, (R2.y + 1 + tt) / LM.h]
        }
        j = 1
        while (j + 1 < pts.length) {
          for (const q of [pts[0], pts[j + 1], pts[j]]) {
            const c = conv(q)
            rec.p.push(c[0], c[1], c[2])
            rec.n.push(n[0], n[1], n[2])
            const t2 = uv(q)
            rec.u.push(t2[0], t2[1])
            const l2 = lmuv(q)
            rec.l.push(l2[0], l2[1])
          }
          j++
        }
      }
    }
    return byMat
  },
  bspGLB (byMat, name, lm) {
    const parts = []
    let len = 0
    const views = []
    const acc = []
    const put = (arr, type, mm) => {
      const f = new Float32Array(arr)
      const b = new Uint8Array(f.buffer)
      len += (4 - (len % 4)) % 4
      views.push({ buffer: 0, byteOffset: len, byteLength: b.length })
      parts.push([len, b])
      len += b.length
      const nc = type === 'VEC3' ? 3 : 2
      const a = { bufferView: views.length - 1, componentType: 5126, count: arr.length / nc, type }
      if (mm) {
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
      acc.push(a)
      return acc.length - 1
    }
    const prims = []
    const mats = []
    for (const [nm, r] of byMat) {
      if (!r.p.length) continue
      mats.push({ name: nm, pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1] } })
      const at = { POSITION: put(r.p, 'VEC3', true), NORMAL: put(r.n, 'VEC3'), TEXCOORD_0: put(r.u, 'VEC2') }
      if (lm) at.TEXCOORD_1 = put(r.l, 'VEC2')
      prims.push({ attributes: at, material: mats.length - 1 })
    }
    const bin = new Uint8Array(Math.ceil(len / 4) * 4)
    for (const [o, b] of parts) bin.set(b, o)
    const json = { asset: { version: '2.0', generator: 'Rune Engine (bsp)' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name, mesh: 0 }], meshes: [{ name, primitives: prims }], materials: mats, accessors: acc, bufferViews: views, buffers: [{ byteLength: bin.length }] }
    return R.R3D.GL.pack(json, bin)
  },
  async importBSP (file, files, used) {
    used.add(file)
    const nome = file.name.replace(/\.[^.]+$/, '')
    let B
    try {
      B = this.parseBSP(new Uint8Array(await file.arrayBuffer()))
    } catch (err) {
      toast(`“${file.name}” ${T('não é um mapa .bsp do Half-Life/CS 1.6 (versão 30).')}`, 'err', 6000)
      return []
    }
    const wadFiles = files.filter(f => /\.wad$/i.test(f.name))
    const wads = []
    for (const f of wadFiles) {
      used.add(f)
      wads.push(this.parseWAD(new Uint8Array(await f.arrayBuffer())))
    }
    const Q = this.prepBSP(B, wads)
    const { world, names, found, spawns, sz } = Q
    const kIn = h('input', { class: 'in', type: 'number', step: 'any', min: 0.0001, value: '0.0254', style: { width: '110px' } })
    const pIn = h('input', { type: 'checkbox', checked: spawns.length > 0 })
    const lIn = h('input', { type: 'checkbox', checked: !!(B.light && B.light.length) })
    const wadList = (world.wad || '').split(';').map(x => x.split(/[\\/]/).pop()).filter(Boolean)
    const corpo = h('div', { class: 'imp-mod' },
      h('p', null, `${T('Mapa do Half-Life / Counter-Strike 1.6')} · ${names.length} ${T('texturas')} · ${found}/${names.length} ${T('encontradas')} · ${spawns.length} ${T('pontos de nascer')}`),
      found < names.length ? h('p', { class: 'hint warn' }, `${T('Faltam texturas: junte os arquivos .wad do jogo (na pasta cstrike e valve) junto com o .bsp, ou num .zip.')}${wadList.length ? ' ' + T('Este mapa usa') + ': ' + wadList.join(', ') : ''}`) : null,
      h('div', { class: 'f' }, h('label', null, T('Escala')), kIn),
      h('p', { class: 'hint' }, `${T('Tamanho no arquivo')}: ${sz.map(x => Math.round(x).toLocaleString()).join(' × ')} · ${T('escala 0,0254 transforma polegadas em metros')}`),
      h('label', { class: 'chk' }, pIn, h('span', null, T('Colocar um jogador FPS no ponto de nascer'))),
      B.light && B.light.length ? h('label', { class: 'chk' }, lIn, h('span', null, T('Usar a luz pronta do mapa (lightmap), igual no jogo original'))) : null)
    const ok = await modal({ title: `${T('Importar mapa')}: ${nome}`, body: corpo, wide: true, acts: [{ label: T('Cancelar'), value: false }, { label: T('Importar'), value: true, kind: 'pri' }] })
    if (!ok) return []
    const k = Number(kIn.value) || 0.0254
    const r = await this.montarBSP(Q, nome, files, used, { k, jogador: pIn.checked, luz: lIn.checked })
    return r ? r.made : []
  },
  prepBSP (B, wads) {
    const world = B.ents.find(e => e.classname === 'worldspawn') || {}
    const vis = /^(func_wall|func_wall_toggle|func_door|func_door_rotating|func_breakable|func_pushable|func_rotating|func_train|func_tracktrain|func_conveyor|func_button|func_rot_button|func_plat|func_platrot|momentary_door|momentary_rot_button|func_guntarget|func_tank|func_recharge|func_healthcharger|func_vehicle)$/
    const soft = /^(func_illusionary|func_water)$/
    const solid = [0]
    const ghost = []
    for (const e of B.ents) {
      const mm = /^\*(\d+)$/.exec(e.model || '')
      if (!mm) continue
      const invisible = Number(e.rendermode || 0) !== 0 && Number(e.renderamt || 0) === 0
      if (invisible) continue
      if (vis.test(e.classname || '')) solid.push(Number(mm[1]))
      else if (soft.test(e.classname || '')) ghost.push(Number(mm[1]))
    }
    const raw = this.bspBuild(B, 1, [0, 0, 0], solid)
    const lo = [Infinity, Infinity, Infinity]
    const hi = [-Infinity, -Infinity, -Infinity]
    for (const r of raw.values()) {
      if (r.hidden) continue
      let i = 0
      while (i < r.p.length) {
        lo[i % 3] = Math.min(lo[i % 3], r.p[i])
        hi[i % 3] = Math.max(hi[i % 3], r.p[i])
        i++
      }
    }
    const sz = hi.map((x, j) => x - lo[j])
    const names = Array.from(raw.keys()).filter(n => !raw.get(n).hidden)
    const findTex = nm => {
      const t = B.tex.find(x => x.name && x.name.toLowerCase() === nm)
      if (t && t.rgba) return t
      for (const w of wads) {
        const d = w.get(nm)
        if (d) {
          const t2 = this.miptex(d)
          if (t2 && t2.rgba) return t2
        }
      }
      return null
    }
    const found = names.filter(n => findTex(n)).length
    const spawns = B.ents.filter(e => e.classname === 'info_player_start' || e.classname === 'info_player_deathmatch')
    return { B, wads, world, solid, ghost, raw, lo, hi, sz, names, findTex, found, spawns }
  },
  async montarBSP (Q, nome, files, used, op) {
    const { B, world, solid, ghost, lo, hi, findTex, spawns, names, found } = Q
    const k = op.k || 0.0254
    const r3 = p => [p[0] * k, p[2] * k, -p[1] * k]
    const a3 = lo.map(v => v * k)
    const b3 = hi.map(v => v * k)
    const off = [-(Math.min(a3[0], b3[0]) + Math.max(a3[0], b3[0])) / 2, -Math.min(a3[1], b3[1]), -(Math.min(a3[2], b3[2]) + Math.max(a3[2], b3[2])) / 2]
    const made = []
    const texIds = new Map()
    const texFor = async nm => {
      if (texIds.has(nm)) return texIds.get(nm)
      const t = findTex(nm)
      let id = ''
      if (t) {
        const a = { id: R.uid('a'), type: 'image', name: uniqueName(nm.replace(/^[{+~!\-0-9]+/, '') || nm, ED.P.assets.map(x => x.name)), frames: [this.texURL(t)], fps: 8 }
        ED.P.assets.push(a)
        await ED.A.add(a)
        made.push(a)
        id = a.id
      }
      texIds.set(nm, id)
      return id
    }
    const LM = op.luz ? this.bspLight(B, solid.concat(ghost)) : null
    let lmId = ''
    if (LM) {
      const cv = document.createElement('canvas')
      cv.width = LM.w
      cv.height = LM.h
      cv.getContext('2d').putImageData(new ImageData(LM.rgba, LM.w, LM.h), 0, 0)
      const a = { id: R.uid('a'), type: 'image', name: uniqueName(nome + ' (luz)', ED.P.assets.map(x => x.name)), frames: [cv.toDataURL('image/png')], fps: 8 }
      ED.P.assets.push(a)
      await ED.A.add(a)
      made.push(a)
      lmId = a.id
    }
    const mk = async (list, label, solidMap) => {
      const byMat = this.bspBuild(B, k, off, list, LM)
      if (!byMat.size) return null
      const mats = {}
      for (const [nm, r] of byMat) {
        if (!r.p.length) continue
        mats[nm] = r.hidden ? { tex: '', color: '', oculto: true } : { tex: await texFor(nm), color: '' }
      }
      const glb = this.bspGLB(byMat, label, !!LM)
      const a = { id: R.uid('a'), type: 'model', fmt: 'glb', name: uniqueName(label, ED.P.assets.map(x => x.name)), src: await this.b64(glb, 'model/gltf-binary'), mats, ajuste: { escala: 1, off: [0, 0, 0] } }
      if (lmId) {
        a.lm = lmId
        a.lmk = 2
      }
      ED.P.assets.push(a)
      await ED.A.add(a)
      made.push(a)
      const e = makeEnt('model', { x: 0, y: 0, z: 0 })
      e.name = label
      Object.assign(e, { x: 0, y: 0, z: 0, sx: 1, sy: 1, sz: 1 })
      Object.assign(e.c.mesh, { shape: 'model', model: a.id, tex: '', color: '#ffffff', toon: false, outline: 0, colisao: solidMap ? 'malha' : 'nenhuma' })
      if (solidMap) e.solido = true
      return e
    }
    if (scene().mode !== '3d') {
      toast(T('Mapas 3D só entram em cenas 3D.'), 'err')
      return null
    }
    mark()
    const mapEnt = await mk(solid, nome, true)
    if (ghost.length) await mk(ghost, nome + ' (enfeites)', false)
    assetsChanged()
    const sc = scene()
    if (op.jogador && spawns.length) {
      const sp = spawns.find(e => e.classname === 'info_player_start') || spawns[0]
      const o = (sp.origin || '0 0 0').split(/\s+/).map(Number)
      const c = r3(o)
      const ang = Number(sp.angle || ((sp.angles || '0 0 0').split(/\s+/).map(Number)[1]) || 0) * Math.PI / 180
      const ry = Math.atan2(-Math.cos(ang), Math.sin(ang)) * 180 / Math.PI
      let p = sc.ents.find(x => x.c.fps)
      if (!p) p = makeEnt('fps', { x: 0, y: 0, z: 0 })
      Object.assign(p, { x: c[0] + off[0], y: c[1] + off[1] + 0.2, z: c[2] + off[2], ry: Math.round(ry) })
    }
    if (mapEnt) this.place([mapEnt], [Math.abs(b3[0] - a3[0]), Math.abs(b3[1] - a3[1]), Math.abs(b3[2] - a3[2])])
    if (!sc.ceu || sc.ceu === 'cor' || sc.ceu === 'rune') {
      const sky = await this.bspSky(String(world.skyname || ''), files, used)
      if (sky) {
        sky.name = uniqueName(T('Céu') + ' ' + (world.skyname || nome), ED.P.assets.map(x => x.name))
        ED.P.assets.push(sky)
        await ED.A.add(sky)
        made.push(sky)
        sc.ceu = 'imagem'
        sc.ceuImg = sky.id
        sc.ceuGiro = 0
      } else {
        const sn = String(world.skyname || '').toLowerCase()
        sc.ceu = /night|space|xen|dark|black|neb/.test(sn) ? 'noite' : /dusk|dawn|morn|sunset|evening|2desert|train/.test(sn) ? 'tarde' : /cloud|storm|rain|gr[ae]y|fog|snow|cx|office/.test(sn) ? 'nublado' : 'dia'
        const pre = R.R3D.SKY[sc.ceu]
        sc.ceuTopo = pre.top
        sc.ceuHorizonte = pre.hor
      }
      assetsChanged()
    }
    toast(`${T('Mapa')} “${nome}” ${T('importado com')} ${made.filter(a => a.type === 'image').length} ${T('texturas')}.`, 'ok', 5000)
    logC(`Mapa .bsp: ${nome} (${names.length} texturas, ${found} encontradas, ${spawns.length} pontos de nascer)`, 'info')
    return { made, mapEnt, r3, off, k }
  },
  async pixels (f) {
    if (/\.tga$/i.test(f.name)) return this.decodeTGA(await f.arrayBuffer())
    const im = await loadImg(await readURL(f))
    if (!im) return null
    const cv = document.createElement('canvas')
    cv.width = im.naturalWidth
    cv.height = im.naturalHeight
    const g = cv.getContext('2d')
    g.drawImage(im, 0, 0)
    return { w: cv.width, h: cv.height, data: g.getImageData(0, 0, cv.width, cv.height).data }
  },
  async bspSky (skyname, files, used) {
    const nm = skyname.toLowerCase()
    if (!nm) return null
    const suf = ['rt', 'lf', 'bk', 'ft', 'up', 'dn']
    const pick = k => files.find(f => {
      const b = this.base(f.name)
      return b.startsWith(nm + k + '.') && /\.(tga|bmp|png|jpe?g)$/.test(b)
    })
    const fs = suf.map(pick)
    if (fs.some(f => !f)) return null
    const F = []
    for (const f of fs) {
      const px = await this.pixels(f)
      if (!px) return null
      F.push(px)
    }
    for (const f of fs) used.add(f)
    const W = 2048
    const H = 1024
    const cv = document.createElement('canvas')
    cv.width = W
    cv.height = H
    const g = cv.getContext('2d')
    const out = g.createImageData(W, H)
    const o8 = out.data
    const samp = (fi, s, t, dst) => {
      const im = F[fi]
      const fx = Math.max(0, Math.min(im.w - 1, (s + 1) / 2 * im.w - 0.5))
      const fy = Math.max(0, Math.min(im.h - 1, (1 - t) / 2 * im.h - 0.5))
      const x0 = Math.floor(fx)
      const y0 = Math.floor(fy)
      const x1 = Math.min(im.w - 1, x0 + 1)
      const y1 = Math.min(im.h - 1, y0 + 1)
      const ax = fx - x0
      const ay = fy - y0
      const d = im.data
      let c = 0
      while (c < 3) {
        const a = d[(y0 * im.w + x0) * 4 + c] * (1 - ax) + d[(y0 * im.w + x1) * 4 + c] * ax
        const b = d[(y1 * im.w + x0) * 4 + c] * (1 - ax) + d[(y1 * im.w + x1) * 4 + c] * ax
        o8[dst + c] = a * (1 - ay) + b * ay
        c++
      }
      o8[dst + 3] = 255
    }
    let y = 0
    while (y < H) {
      const th = (y + 0.5) / H * Math.PI
      const ry = Math.cos(th)
      const rr = Math.sin(th)
      let x = 0
      while (x < W) {
        const ph = ((x + 0.5) / W - 0.5) * Math.PI * 2
        const qx = Math.sin(ph) * rr
        const qy = Math.cos(ph) * rr
        const qz = ry
        const ax = Math.abs(qx)
        const ay = Math.abs(qy)
        const az = Math.abs(qz)
        const dst = (y * W + x) * 4
        if (ax >= ay && ax >= az) {
          if (qx > 0) samp(0, -qy / qx, qz / qx, dst)
          else samp(1, -qy / qx, -qz / qx, dst)
        } else if (ay >= az) {
          if (qy > 0) samp(2, qx / qy, qz / qy, dst)
          else samp(3, qx / qy, -qz / qy, dst)
        } else if (qz > 0) samp(4, -qy / qz, -qx / qz, dst)
        else samp(5, qy / qz, -qx / qz, dst)
        x++
      }
      y++
    }
    g.putImageData(out, 0, 0)
    return { id: R.uid('a'), type: 'image', name: 'ceu', frames: [cv.toDataURL('image/jpeg', 0.92)], fps: 8, filtro: 'suave' }
  },
  async inflate (u8) {
    const ds = new DecompressionStream('deflate-raw')
    const out = new Response(new Blob([u8]).stream().pipeThrough(ds))
    return new Uint8Array(await out.arrayBuffer())
  },
  async unzip (file) {
    const u8 = new Uint8Array(await file.arrayBuffer())
    const dv = new DataView(u8.buffer)
    let e = u8.length - 22
    const stop = Math.max(0, u8.length - 22 - 65535)
    while (e >= stop && dv.getUint32(e, true) !== 0x06054b50) e--
    if (e < stop) throw new Error('zip')
    const count = dv.getUint16(e + 10, true)
    let p = dv.getUint32(e + 16, true)
    const out = []
    const td = new TextDecoder()
    let i = 0
    while (i < count && p + 46 <= u8.length && dv.getUint32(p, true) === 0x02014b50) {
      const method = dv.getUint16(p + 10, true)
      const csize = dv.getUint32(p + 20, true)
      const nl = dv.getUint16(p + 28, true)
      const xl = dv.getUint16(p + 30, true)
      const cl = dv.getUint16(p + 32, true)
      const lo = dv.getUint32(p + 42, true)
      const name = td.decode(u8.subarray(p + 46, p + 46 + nl))
      p += 46 + nl + xl + cl
      i++
      if (/\/$/.test(name) || /(^|\/)(__MACOSX|\.DS_Store)/.test(name) || /\/\._/.test(name) || /^\._/.test(name)) continue
      if (dv.getUint32(lo, true) !== 0x04034b50) continue
      const start = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true)
      const raw = u8.subarray(start, start + csize)
      let data = null
      try {
        data = method === 0 ? raw.slice() : method === 8 ? await this.inflate(raw) : null
      } catch (err) {
        data = null
      }
      if (data) out.push({ name, data })
    }
    const seen = new Map()
    return out.map(x => {
      const parts = x.name.replace(/\\/g, '/').split('/')
      let base = parts.pop()
      const k = base.toLowerCase()
      if (seen.has(k)) base = (parts.pop() || 'pasta') + '_' + base
      seen.set(k, true)
      const f = new File([x.data], base)
      f.zipPath = x.name
      return f
    })
  },
  b64 (bytes, mime) {
    return readURL(new Blob([bytes], { type: mime || 'application/octet-stream' }))
  },
  ehTex (name) {
    return /\.(png|jpe?g|gif|webp|bmp|avif|tga|tiff?|dds|psd)$/i.test(String(name || ''))
  },
  papel (name) {
    const s = String(name || '').replace(/\\/g, '/').split('/').pop().replace(/\.[a-z0-9]{2,4}$/i, '').replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase()
    const tk = s.split(/[^a-z0-9]+/).filter(Boolean)
    const tem = re => tk.some(t => re.test(t))
    if (tem(/^(preview|previews|thumb|thumbnail|thumbnails|render|renders|screenshot|screenshots|icon|cover|capa|banner|promo|wireframe|uvs?|uvmap|layout)$/)) return 'previa'
    if (tem(/^(normal|normals|nrm|nor|norm|normalmap|nmap|ddna)$/) || /(^|_)n$/.test(s)) return 'normal'
    if (tem(/^(rough|roughness|metal|metallic|metalness|ao|occlusion|ambientocclusion|spec|specular|gloss|glossiness|height|disp|displacement|bump|emissive|emission|emit|opacity|alpha|mask|orm|arm|rma|mra|cavity|curvature|thickness|translucency|sss|refl|reflection|lightmap|lm|idmap)$/) || /(^|_)(r|m|h|s|e|o|g)$/.test(s)) return 'outro'
    return 'cor'
  },
  limpo (s) {
    return String(s || '').replace(/\\/g, '/').split('/').pop().replace(/\.[a-z0-9]{2,4}$/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '')
  },
  tronco (s) {
    const papel = /^(basecolor|base|color|colour|albedo|diffuse|diff|dif|col|normal|normals|nrm|nor|norm|normalmap|roughness|rough|metallic|metalness|metal|ao|occlusion|height|disp|displacement|spec|specular|gloss|glossiness|emissive|emission|opacity|alpha|mask|texture|textures|tex|map|maps|mat|material|d|c|n|s|r|m|h|e|o|a|g|t|sm|sk|mi|tx|gl|dx|ogl|\d+k|\d+px|v\d+|lod\d*|final)$/
    const base = String(s || '').replace(/\\/g, '/').split('/').pop().replace(/\.[a-z0-9]{2,4}$/i, '')
    const tk = base.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
    const fica = tk.filter(t => !papel.test(t))
    return (fica.length ? fica : tk).join('')
  },
  casa (a, b) {
    if (!a || !b) return false
    if (a === b) return true
    const c = a.length < b.length ? a : b
    const l = a.length < b.length ? b : a
    return c.length >= 4 && l.startsWith(c)
  },
  achar (files, ref) {
    let nome = String(ref || '').trim().replace(/^["']+|["']+$/g, '')
    try {
      nome = decodeURIComponent(nome)
    } catch (err) {
      nome = String(ref || '').trim()
    }
    const rel = nome.replace(/\\/g, '/').toLowerCase()
    const want = rel.split('/').pop()
    if (!want) return null
    const orig = f => this.base(f.zipPath || f.name)
    const exatos = files.filter(f => orig(f) === want || f.name.toLowerCase() === want)
    if (exatos.length) return exatos.find(f => f.zipPath && f.zipPath.replace(/\\/g, '/').toLowerCase().endsWith(rel)) || exatos[0]
    const sem = want.replace(/\.[a-z0-9]{2,4}$/, '')
    const alt = files.find(f => orig(f).replace(/\.[a-z0-9]{2,4}$/, '') === sem)
    if (alt) return alt
    const L = this.limpo(want)
    return files.find(f => this.limpo(orig(f)) === L) || files.find(f => f.name.toLowerCase().endsWith('-' + want) || f.name.toLowerCase().endsWith('_' + want)) || null
  },
  generico (n) {
    return /^(scene|cena|model|modelo|untitled|sem titulo|mesh|object|objeto|obj|export|exported|source|sketchfab|sketchfab_model|file|arquivo|base|gltf|glb|fbx|default|root|rootnode|\d+|material|mat|lambert\d*|phong\d*|blinn\d*|standard\w*|defaultmaterial|initialshadinggroup|none|wire_\w+|material[\s._-]*\d+|mat[\s._-]*\d+|material #\d+)$/i.test(String(n || '').trim())
  },
  nomeBom (f) {
    const base = f.name.replace(/\.[^.]+$/, '').replace(/^[0-9a-f]{8}-/, '')
    if (!this.generico(base)) return base
    const pastas = String(f.zipPath || '').replace(/\\/g, '/').split('/').slice(0, -1).filter(x => x && !/^(source|sources|model|models|modelo|modelos|obj|gltf|glb|fbx|export|exports|files|textures?|scene|.* format)$/i.test(x))
    if (pastas.length) return pastas[pastas.length - 1]
    if (f.zipNome) return f.zipNome.replace(/\.zip$/i, '')
    return base
  },
  valve (txt) {
    return /(^|[^a-z0-9])(cs|de|ar|aim|awp|fy|gg|dm|gm|rp|ttt|zm|ze|surf|kz|bhop|jb|mg|hns|ctf|cp|pl|koth|d1|d2|d3|ep1|ep2|c\d+m\d+)_[a-z0-9]/i.test(txt) || /cs[:\s_-]?go|cs2|cs\s?1\.6|counter[\s_-]?strike|half[\s_-]?life|hl2|left\s?4\s?dead|team\s?fortress|tf2|garry'?s?\s?mod|source\s?engine/i.test(txt)
  },
  nucleo (xs, ys, zs) {
    const n = xs.length
    if (n < 50) return null
    const passo = Math.max(1, Math.floor(n / 60000))
    const lo = []
    const hi = []
    for (const a0 of [xs, ys, zs]) {
      const a = []
      let i = 0
      while (i < n) {
        a.push(a0[i])
        i += passo
      }
      a.sort((x, y) => x - y)
      lo.push(a[Math.floor(a.length * 0.02)])
      hi.push(a[Math.min(a.length - 1, Math.floor(a.length * 0.98))])
    }
    return { lo, hi }
  },
  nucleoP (p) {
    const n = Math.floor(p.length / 3)
    const passo = Math.max(1, Math.floor(n / 60000))
    const xs = []
    const ys = []
    const zs = []
    let i = 0
    while (i < n) {
      xs.push(p[i * 3])
      ys.push(p[i * 3 + 1])
      zs.push(p[i * 3 + 2])
      i += passo
    }
    return this.nucleo(xs, ys, zs)
  },
  async pareceNormal (url) {
    const im = await loadImg(url)
    if (!im) return false
    const cv = document.createElement('canvas')
    cv.width = 16
    cv.height = 16
    const g = cv.getContext('2d')
    g.drawImage(im, 0, 0, 16, 16)
    const d = g.getImageData(0, 0, 16, 16).data
    let r = 0
    let gg = 0
    let b = 0
    let i = 0
    while (i < d.length) {
      r += d[i]
      gg += d[i + 1]
      b += d[i + 2]
      i += 4
    }
    return b / 256 > 165 && Math.abs(r / 256 - 128) < 48 && Math.abs(gg / 256 - 128) < 48
  },
  async comAlfa (url, fa) {
    const ua = await this.imageURL(fa)
    const a = await loadImg(url)
    const b = ua ? await loadImg(ua) : null
    if (!a || !b) return url
    const cv = document.createElement('canvas')
    cv.width = a.naturalWidth
    cv.height = a.naturalHeight
    const g = cv.getContext('2d')
    g.drawImage(b, 0, 0, cv.width, cv.height)
    const m = g.getImageData(0, 0, cv.width, cv.height)
    g.clearRect(0, 0, cv.width, cv.height)
    g.drawImage(a, 0, 0)
    const c = g.getImageData(0, 0, cv.width, cv.height)
    let i = 0
    while (i < c.data.length) {
      c.data[i + 3] = Math.min(c.data[i + 3], (m.data[i] + m.data[i + 1] + m.data[i + 2]) / 3)
      i += 4
    }
    g.putImageData(c, 0, 0)
    return cv.toDataURL('image/png')
  },
  async prepOBJ (f, files, used, total) {
    let txt = await f.text()
    used.add(f)
    const nome = this.nomeBom(f)
    const mtls = files.filter(x => /\.mtl$/i.test(x.name))
    const libs = Array.from(txt.matchAll(/^mtllib\s+(.+?)\s*$/gm)).map(m => m[1])
    let lst = libs.map(l => this.achar(mtls, l)).filter(Boolean)
    if (!lst.length) {
      const mesmo = mtls.find(x => this.limpo(x.name) === this.limpo(f.name))
      if (mesmo) lst = [mesmo]
      else if (mtls.length === 1 || total === 1) lst = mtls.slice(0, 4)
    }
    let mats = []
    for (const x of lst) {
      used.add(x)
      mats = mats.concat(this.parseMTL(await x.text()))
    }
    const fi = txt.search(/^f\s/m)
    const ui = txt.search(/^usemtl\s/m)
    if (fi >= 0 && (ui < 0 || ui > fi)) txt = 'usemtl ' + (mats.length === 1 ? mats[0].name : nome) + '\n' + txt
    const usos = []
    for (const m of txt.matchAll(/^usemtl\s+(.+?)\s*$/gm)) {
      const n = m[1].split(/\s+/).join(' ')
      if (!usos.includes(n)) usos.push(n)
    }
    const lista = usos.map(u => {
      const m = mats.find(x => x.name === u) || mats.find(x => x.name.toLowerCase() === u.toLowerCase()) || (mats.length === 1 ? mats[0] : null)
      return { nome: u, kd: m ? m.kd : null, map: m ? m.map : '', nrm: m ? m.nrm : '', bump: m ? m.bump : '', alfa: m ? m.alpha : '', orig: m ? m.orig : '' }
    })
    const B = this.bounds(txt)
    return { tipo: 'obj', f, nome, txt, mats: lista, B, nuc: this.nucleo(B.xs, B.ys, B.zs), uv: /^vt\s/m.test(txt), titulo: '' }
  },
  async prepFBX (f, files, used) {
    const glb = await FBX.ler(f)
    if (!glb) throw new Error('fbx')
    used.add(f)
    const g = new File([glb], f.name.replace(/\.fbx$/i, '.glb'))
    g.zipPath = f.zipPath ? f.zipPath.replace(/\.fbx$/i, '.glb') : ''
    g.zipNome = f.zipNome
    const j = await this.prepGLTF(g, files, used)
    j.fbx = true
    j.f = f
    return j
  },
  async prepMDL (f, files, used) {
    const M = await MDL.lerArquivo(f, files, used)
    const r = await MDL.glb(M, { seqs: MDL.filtro(M) })
    used.add(f)
    const g = new File([r.glb], f.name.replace(/\.mdl$/i, '.glb'))
    g.zipPath = f.zipPath ? f.zipPath.replace(/\.mdl$/i, '.glb') : ''
    g.zipNome = f.zipNome
    const j = await this.prepGLTF(g, files, used)
    j.mdl = r
    j.f = f
    return j
  },
  async prepGLTF (file, files, used) {
    used.add(file)
    const GLx = R.R3D.GL
    const src = GLx.read(new Uint8Array(await file.arrayBuffer()))
    const json = src.json
    const outros = files.filter(x => !this.ehTex(x.name))
    const imgs = files.filter(x => this.ehTex(x.name))
    const ext = new Map()
    for (const b of json.buffers || []) {
      if (!b.uri || /^data:/.test(b.uri) || ext.has(b.uri)) continue
      const x = this.achar(outros, b.uri)
      if (x) {
        used.add(x)
        ext.set(b.uri, x)
      }
    }
    for (const im of json.images || []) {
      if (!im.uri || /^data:/.test(im.uri) || ext.has(im.uri)) continue
      const x = this.achar(imgs, im.uri)
      if (x) {
        used.add(x)
        ext.set(im.uri, x)
      }
    }
    const bufData = new Map()
    for (const b of json.buffers || []) if (b.uri && ext.has(b.uri)) bufData.set(b.uri, new Uint8Array(await ext.get(b.uri).arrayBuffer()))
    const bufs = GLx.buffers(json, src.bin, uri => bufData.get(uri))
    const packed = this.repack(json, bufs)
    const g0 = await RUNE_TAREFAS.modelo('glb', packed, null)
    const nomes = R.R3D.matNames(json)
    const fonte = t => {
      const tx = t && json.textures ? json.textures[t.index] : null
      if (!tx) return -1
      if (tx.source !== undefined) return tx.source
      const e = tx.extensions || {}
      const w = e.EXT_texture_webp || e.EXT_texture_avif
      return w && w.source !== undefined ? w.source : -1
    }
    const mats = (json.materials || []).map((m, i) => {
      const pb = m.pbrMetallicRoughness || {}
      const sg = (m.extensions || {}).KHR_materials_pbrSpecularGlossiness
      const img = pb.baseColorTexture ? fonte(pb.baseColorTexture) : sg && sg.diffuseTexture ? fonte(sg.diffuseTexture) : -1
      return { nome: nomes[i], cor: pb.baseColorFactor || (sg && sg.diffuseFactor) || [1, 1, 1, 1], img, nimg: fonte(m.normalTexture), nk: m.normalTexture && m.normalTexture.scale !== undefined ? Number(m.normalTexture.scale) : 1, semLuz: !!(m.extensions && m.extensions.KHR_materials_unlit) }
    })
    const titulo = json.asset && json.asset.extras && json.asset.extras.title ? String(json.asset.extras.title) : ''
    return { tipo: 'gltf', f: file, nome: this.nomeBom(file), json, bufs, ext, packed, g0, mats, titulo, uv: true, B: { lo: g0.min, hi: g0.max, faces: Math.round(g0.count / 3) }, nuc: this.nucleoP(g0.p) }
  },
  planejar (jobs, imgs) {
    const usados = new Set()
    const emb = im => im && (im.bufferView !== undefined || (im.uri && /^data:/.test(im.uri)))
    for (const j of jobs) {
      for (const m of j.mats) {
        Object.assign(m, { corF: null, corE: -1, nrmF: null, nrmE: -1, alfaF: null, bumpF: null, falta: '', palpite: false })
        if (j.tipo === 'obj') {
          if (m.map) {
            m.corF = this.achar(imgs, m.map)
            if (!m.corF) m.falta = m.map
          }
          if (m.nrm) m.nrmF = this.achar(imgs, m.nrm)
          if (!m.nrmF && m.bump) m.bumpF = this.achar(imgs, m.bump)
          if (m.alfa) m.alfaF = this.achar(imgs, m.alfa)
        } else {
          const im = m.img >= 0 && j.json.images ? j.json.images[m.img] : null
          if (im) {
            if (emb(im)) m.corE = m.img
            else if (im.uri && j.ext.has(im.uri)) m.corF = j.ext.get(im.uri)
            else m.falta = im.uri || ''
          }
          const nm = m.nimg >= 0 && j.json.images ? j.json.images[m.nimg] : null
          if (nm) {
            if (emb(nm)) m.nrmE = m.nimg
            else if (nm.uri && j.ext.has(nm.uri)) m.nrmF = j.ext.get(nm.uri)
          }
        }
        for (const x of [m.corF, m.nrmF, m.bumpF, m.alfaF]) if (x) usados.add(x)
      }
    }
    const semCor = () => jobs.reduce((a, j) => a + (j.uv ? j.mats.filter(m => !m.corF && m.corE < 0).length : 0), 0)
    for (const j of jobs) {
      if (!j.uv) continue
      const tj = this.tronco(j.nome)
      for (const m of j.mats) {
        if (!m.corF && m.corE < 0) {
          const cores = imgs.filter(x => !usados.has(x) && this.papel(x.name) === 'cor')
          const tm = this.tronco(m.nome)
          const tf = m.falta ? this.tronco(m.falta) : ''
          const t = y => this.tronco(y.name)
          let x = (tf && cores.find(y => t(y) === tf)) || cores.find(y => t(y) === tm) || (tf && cores.find(y => this.casa(t(y), tf))) || (!this.generico(m.nome) ? cores.find(y => this.casa(t(y), tm)) : null) || cores.find(y => t(y) === tj) || cores.find(y => this.casa(t(y), tj)) || null
          if (!x && cores.length === 1 && semCor() === 1) x = cores[0]
          if (x) {
            m.corF = x
            m.palpite = true
          }
        }
        if (!m.nrmF && m.nrmE < 0 && !m.bumpF) {
          const nrs = imgs.filter(x => !usados.has(x) && this.papel(x.name) === 'normal')
          const base = m.corF ? this.tronco(m.corF.name) : this.tronco(m.nome)
          const y = nrs.find(z => this.tronco(z.name) === base) || nrs.find(z => this.casa(this.tronco(z.name), base)) || (nrs.length === 1 && jobs.length === 1 && j.mats.length === 1 ? nrs[0] : null)
          if (y) {
            m.nrmF = y
            usados.add(y)
          }
        }
      }
    }
    for (const j of jobs) for (const m of j.mats) if (m.corF) usados.add(m.corF)
    return usados
  },
  async importModelos (arqs, files, used) {
    const imgs = files.filter(x => this.ehTex(x.name))
    const espera = toast(arqs.length === 1 ? `${T('Lendo')} “${arqs[0].name}”…` : `${T('Lendo')} ${arqs.length} ${T('modelos')}…`, 'info', 120000)
    await new Promise(ok => setTimeout(ok, 40))
    const jobs = []
    for (const f of arqs) {
      try {
        jobs.push(/\.obj$/i.test(f.name) ? await this.prepOBJ(f, files, used, arqs.length) : /\.fbx$/i.test(f.name) ? await this.prepFBX(f, files, used) : /\.mdl$/i.test(f.name) ? await this.prepMDL(f, files, used) : await this.prepGLTF(f, files, used))
      } catch (err) {
        if (err && err.message === 'fbx-ascii') toast(`“${f.name}” ${T('é um FBX em texto (ASCII), que a Rune ainda não lê. Exporte de novo como FBX binário ou .glb.')}`, 'err', 8000)
        else if (err && err.message === 'mdl-versao') toast(`“${f.name}” ${T('é um .mdl de outra versão. A Rune lê os modelos do Half-Life e do CS 1.6 (versão 10).')}`, 'err', 8000)
        else toast(`${T('Não deu pra ler')} “${f.name}”.`, 'err')
      }
    }
    espera.remove()
    if (!jobs.length) return []
    this.planejar(jobs, imgs)
    const temObj = jobs.some(j => j.tipo === 'obj')
    const temGl = jobs.some(j => j.tipo === 'gltf')
    const tam = (lo, hi) => [0, 1, 2].map(i => hi[i] - lo[i])
    const uLo = [0, 1, 2].map(i => Math.min(...jobs.map(j => j.B.lo[i])))
    const uHi = [0, 1, 2].map(i => Math.max(...jobs.map(j => j.B.hi[i])))
    const uSz = tam(uLo, uHi)
    let modo = 'um'
    if (jobs.length > 1) {
      const cs = jobs.map(j => [0, 1, 2].map(i => (j.B.lo[i] + j.B.hi[i]) / 2))
      const tams = jobs.map(j => Math.max(...tam(j.B.lo, j.B.hi))).sort((a, b) => a - b)
      const med = tams[Math.floor(tams.length / 2)] || 1
      let longe = 0
      for (const c of cs) for (const d of cs) longe = Math.max(longe, Math.hypot(c[0] - d[0], c[2] - d[2]))
      modo = jobs.length > 40 ? 'recursos' : longe > med * 1.2 ? 'junto' : 'lado'
    }
    const sozinho = jobs.length === 1 ? jobs[0] : null
    const nuc = sozinho && sozinho.nuc && [0, 1, 2].some(i => (sozinho.B.hi[i] - sozinho.B.lo[i]) > 2.5 * (sozinho.nuc.hi[i] - sozinho.nuc.lo[i]) + 1e-6) ? sozinho.nuc : null
    const grande = modo === 'lado' || modo === 'recursos' ? Math.max(...jobs.map(j => Math.max(...tam(j.B.lo, j.B.hi)))) : Math.max(...(nuc ? tam(nuc.lo, nuc.hi) : uSz))
    const nomes = jobs.map(j => [j.nome, j.titulo, j.f.name, j.f.zipNome || '', j.f.zipPath || ''].join(' ')).join(' ')
    const ehValve = this.valve(nomes)
    const soFbx = jobs.every(j => j.fbx)
    const k0 = ehValve ? 0.0254 : soFbx ? (grande > 3000 ? 0.01 : 1) : temGl ? (grande > 300 ? 0.01 : grande > 40 ? 0.1 : 1) : (grande > 400 ? 0.0254 : grande > 40 ? 0.1 : 1)
    const zup0 = temObj && !temGl && grande > 40 && uSz[2] < Math.min(uSz[0], uSz[1]) * 0.5
    const sel = selEnt()
    const g1 = sozinho && sozinho.tipo === 'gltf' ? sozinho.g0 : null
    const nb = g1 && g1.bones ? g1.bones.length : 0
    const na = g1 && g1.anims ? g1.anims.length : 0
    const cand = sel && sel.c.esqueleto && (sel.c.esqueleto.ossos || []).length && nb && na ? sel : null
    const match = cand ? g1.bones.filter(b => cand.c.esqueleto.ossos.some(o => o.nome === b.nome)).length / nb : 0
    const alvo = match >= 0.5 ? cand : null
    const kIn = h('input', { class: 'in', type: 'number', step: 'any', min: 0.0001, value: String(k0), style: { width: '110px' } })
    const zIn = temObj && !temGl ? h('input', { type: 'checkbox', checked: zup0 }) : null
    const sIn = h('input', { type: 'checkbox', checked: grande * k0 > 25 })
    const aIn = alvo ? h('input', { type: 'checkbox', checked: match >= 0.6 }) : null
    const nPecas = sozinho && sozinho.tipo === 'gltf' && !nb ? this.nosComMalha(sozinho.json).length : 0
    const pIn = nPecas > 1 && scene().mode === '3d' ? h('input', { type: 'checkbox', checked: false }) : null
    const mIn = jobs.length > 1 ? h('select', { class: 'in' }, h('option', { value: 'lado', selected: modo === 'lado' }, T('Lado a lado (pacote de modelos)')), h('option', { value: 'junto', selected: modo === 'junto' }, T('Cada um no seu lugar (partes da mesma cena)')), h('option', { value: 'recursos', selected: modo === 'recursos' }, T('Só nos Recursos (arrasto depois)'))) : null
    const tamanho = h('span', { class: 'hint' })
    const upd = () => {
      const k = Number(kIn.value) || 1
      const base = jobs.length > 1 && mIn && mIn.value !== 'junto' ? jobs.map(j => tam(j.B.lo, j.B.hi)).reduce((a, s) => s[0] * s[1] * s[2] > a[0] * a[1] * a[2] ? s : a) : nuc ? tam(nuc.lo, nuc.hi) : uSz
      const s3 = zIn && zIn.checked ? [base[0], base[2], base[1]] : base
      tamanho.textContent = `${jobs.length > 1 && mIn && mIn.value !== 'junto' ? T('O maior vai ficar com') : T('Vai ficar com')} ${s3.map(x => (Math.round(x * k * 100) / 100).toLocaleString()).join(' × ')} ${T('metros')}${nuc ? ' (' + T('a parte principal') + ')' : ''}`
    }
    kIn.oninput = upd
    if (zIn) zIn.onchange = upd
    if (mIn) mIn.onchange = upd
    upd()
    const todas = jobs.flatMap(j => j.mats.map(m => [j, m]))
    const comTex = todas.filter(([j, m]) => m.corF || m.corE >= 0).length
    const faces = jobs.reduce((a, j) => a + (j.B.faces || 0), 0)
    const nb2 = nb ? ` · ${nb} ${T('ossos')}` : ''
    const na2 = na ? ` · ${na} ${T('animações')}` : ''
    const escolhas = []
    const opcoes = imgs.slice().sort((a, b) => (this.papel(a.name) === 'cor' ? 0 : 1) - (this.papel(b.name) === 'cor' ? 0 : 1))
    const linhas = []
    const mostrar = todas.length <= 10 ? todas : todas.filter(([j, m]) => !m.corF && m.corE < 0 && m.falta).slice(0, 8)
    for (const [j, m] of mostrar) {
      const rot = (jobs.length > 1 ? j.nome + ' · ' : '') + m.nome
      if (m.corF || m.corE >= 0) {
        linhas.push(h('li', null, h('b', null, rot), ' → ', m.corF ? (m.corF.zipPath || m.corF.name).split('/').pop() : T('textura dentro do modelo'), m.palpite ? h('span', { class: 'hint' }, ` (${T('achei pelo nome')})`) : null))
      } else if (opcoes.length) {
        const s = h('select', { class: 'in' }, h('option', { value: '' }, m.falta ? `${T('faltou')}: ${m.falta.replace(/\\/g, '/').split('/').pop()}` : T('sem textura')), ...opcoes.map((x, i) => h('option', { value: String(i) }, (x.zipPath || x.name).split('/').pop())))
        escolhas.push([m, s])
        linhas.push(h('li', null, h('b', null, rot), ' → ', s))
      } else if (m.falta) linhas.push(h('li', null, h('b', null, rot), ' → ', h('span', { class: 'warn' }, `${T('faltou')}: ${m.falta.replace(/\\/g, '/').split('/').pop()}`)))
    }
    const falt = todas.filter(([j, m]) => !m.corF && m.corE < 0 && m.falta).length
    const corpo = h('div', { class: 'imp-mod' },
      h('p', null, `${jobs.length > 1 ? jobs.length + ' ' + T('modelos') + ' · ' : ''}${faces.toLocaleString()} ${T('faces')} · ${todas.length} ${T('materiais')} · ${comTex} ${T('com textura')}${nb2}${na2}`),
      na ? h('p', { class: 'hint' }, (g1.anims || []).map(x => x.nome).slice(0, 12).join(', ') + (na > 12 ? '…' : '')) : null,
      alvo ? h('label', { class: 'chk' }, aIn, h('span', null, `${T('Só adicionar as animações em')} “${alvo.name}” (${Math.round(match * 100)}% ${T('dos ossos batem')})`)) : null,
      linhas.length ? h('ul', { class: 'imp-mats' }, ...linhas) : null,
      todas.length > 10 && mostrar.length < todas.length && falt ? h('p', { class: 'hint' }, `${falt} ${T('materiais sem a textura (o resto achei)')}`) : null,
      falt && !opcoes.length ? h('p', { class: 'hint warn' }, T('Algumas texturas não vieram junto. Arraste o .zip inteiro (ou a pasta com o modelo e as imagens) pra elas entrarem.')) : null,
      ehValve ? h('p', { class: 'hint' }, T('Parece um mapa de Counter-Strike ou Half-Life: eles usam polegadas, então a escala 0,0254 deixa tudo em metros.')) : null,
      jobs.some(j => j.fbx) ? h('p', { class: 'hint' }, T('Do .fbx a Rune pega a malha, os materiais e as texturas. Ossos e animações do .fbx ainda não vêm: pra isso, use .glb.')) : null,
      mIn ? h('div', { class: 'f' }, h('label', null, T('Na cena')), mIn) : null,
      zIn ? h('label', { class: 'chk' }, zIn, h('span', null, T('Está deitado (Z pra cima): virar pra Y pra cima'))) : null,
      h('div', { class: 'f' }, h('label', null, T('Escala')), kIn),
      tamanho,
      pIn ? h('label', { class: 'chk' }, pIn, h('span', null, `${T('Manter as peças separadas (cada uma gira no próprio eixo)')} · ${nPecas}`)) : null,
      h('label', { class: 'chk' }, sIn, h('span', null, T('Sólido pela malha (dá pra andar em cima, como num mapa)'))))
    const titulo = sozinho ? sozinho.nome : `${jobs.length} ${T('modelos')}`
    const ok = await modal({ title: `${T('Importar modelo 3D')}: ${titulo}`, body: corpo, wide: true, acts: [{ label: T('Cancelar'), value: false }, { label: T('Importar'), value: true, kind: 'pri' }] })
    if (!ok) return []
    for (const [m, s] of escolhas) {
      if (s.value !== '') {
        m.corF = opcoes[Number(s.value)]
        m.palpite = false
      }
    }
    const k = Number(kIn.value) || 1
    const zup = !!(zIn && zIn.checked)
    const modoF = mIn ? mIn.value : 'um'
    if (alvo && aIn && aIn.checked) return this.addAnims(alvo, sozinho.packed, k, sozinho.nome)
    const espera2 = toast(T('Importando…'), 'info', 120000)
    await new Promise(r => setTimeout(r, 30))
    const made = []
    const cache = new Map()
    const faltam = []
    const nomeTex = (f, alt) => {
      const b = (f ? (f.zipPath || f.name) : '').replace(/\\/g, '/').split('/').pop().replace(/\.[^.]+$/, '')
      return b && !this.generico(b) ? b : alt
    }
    const pend = []
    const novaImg = async (url, nome) => {
      const a = { id: R.uid('a'), type: 'image', name: uniqueName(nome, ED.P.assets.map(x => x.name)), frames: [url], fps: 8 }
      ED.P.assets.push(a)
      pend.push(ED.A.add(a))
      made.push(a)
      return a.id
    }
    const texArq = async (f, nome, alfa) => {
      const ck = 'f:' + (f.zipPath || f.name) + ':' + f.size + (alfa ? '|' + alfa.name : '')
      if (cache.has(ck)) return cache.get(ck)
      let id = ''
      try {
        let url = await this.imageURL(f)
        if (url && alfa) url = await this.comAlfa(url, alfa)
        if (url) id = await novaImg(url, nomeTex(f, nome))
        else faltam.push(f.name)
      } catch (err) {
        faltam.push(f.name)
      }
      used.add(f)
      if (alfa) used.add(alfa)
      cache.set(ck, id)
      return id
    }
    const texEmb = async (j, ix, nome) => {
      const ck = 'e:' + jobs.indexOf(j) + ':' + ix
      if (cache.has(ck)) return cache.get(ck)
      let id = ''
      const im = j.json.images[ix]
      try {
        let url = null
        if (im.bufferView !== undefined) url = await this.b64(R.R3D.GL.view(j.json, j.bufs, im.bufferView).u8.slice(), im.mimeType || 'image/png')
        else if (im.uri && /^data:/.test(im.uri)) url = im.uri
        if (url) id = await novaImg(url, im.name && !this.generico(im.name) ? im.name : nome)
      } catch (err) {
        id = ''
      }
      cache.set(ck, id)
      return id
    }
    const ents = []
    const tamanhos = []
    const bx = j => zup && j.tipo === 'obj' ? { lo: [j.B.lo[0], j.B.lo[2], -j.B.hi[1]], hi: [j.B.hi[0], j.B.hi[2], -j.B.lo[1]] } : { lo: j.B.lo, hi: j.B.hi }
    const uni = { lo: [0, 1, 2].map(i => Math.min(...jobs.map(j => bx(j).lo[i]))), hi: [0, 1, 2].map(i => Math.max(...jobs.map(j => bx(j).hi[i]))) }
    for (const j of jobs) {
      const tex = {}
      for (const m of j.mats) {
        const base = this.generico(m.nome) ? j.nome + (j.mats.length > 1 ? ' ' + (j.mats.indexOf(m) + 1) : '') : m.nome
        let tid = ''
        if (m.corF) tid = await texArq(m.corF, base, m.alfaF)
        else if (m.corE >= 0) tid = await texEmb(j, m.corE, base + ' textura')
        else if (m.falta) faltam.push(m.falta.replace(/\\/g, '/').split('/').pop())
        let nid = ''
        if (m.nrmF) nid = await texArq(m.nrmF, base + ' relevo')
        else if (m.nrmE >= 0) nid = await texEmb(j, m.nrmE, base + ' relevo')
        else if (m.bumpF) {
          const u = await this.imageURL(m.bumpF).catch(() => null)
          if (u && (this.papel(m.bumpF.name) === 'normal' || await this.pareceNormal(u))) nid = await novaImg(u, nomeTex(m.bumpF, base + ' relevo'))
          used.add(m.bumpF)
        }
        if (j.tipo === 'obj') tex[m.nome] = { tex: tid, color: !tid && m.kd && !(m.kd[0] === 1 && m.kd[1] === 1 && m.kd[2] === 1) ? this.hex(m.kd) : '' }
        else {
          const c = m.cor || [1, 1, 1, 1]
          tex[m.nome] = { tex: tid, color: c[0] === 1 && c[1] === 1 && c[2] === 1 ? '' : this.hex(c.slice(0, 3)) }
        }
        if (nid) {
          tex[m.nome].nrm = nid
          if (m.nk !== undefined && m.nk !== 1) tex[m.nome].nk = m.nk
        }
        if (m.semLuz) tex[m.nome].semLuz = true
      }
      const B = modoF === 'junto' ? uni : nuc && j === sozinho ? (zup && j.tipo === 'obj' ? { lo: [nuc.lo[0], nuc.lo[2], -nuc.hi[1]], hi: [nuc.hi[0], nuc.hi[2], -nuc.lo[1]] } : nuc) : bx(j)
      const off = [-(B.lo[0] + B.hi[0]) / 2 * k, -B.lo[1] * k, -(B.lo[2] + B.hi[2]) / 2 * k]
      if (pIn && pIn.checked) {
        await this.importPecas(j, tex, k, off, sIn.checked, made, ents)
        continue
      }
      const a = { id: R.uid('a'), type: 'model', name: uniqueName(j.nome, ED.P.assets.map(x => x.name)), mats: tex }
      if (j.mdl) Object.assign(a, { eventos: j.mdl.eventos, presos: j.mdl.presos, caixas: j.mdl.caixas })
      let pronto = null
      if (j.tipo === 'obj') Object.assign(a, { src: j.txt, ajuste: { escala: k, zup, off } })
      else {
        Object.assign(a, { fmt: 'glb', src: await this.b64(j.packed, 'model/gltf-binary'), ajuste: { escala: k, off } })
        const g = j.g0
        if (g && g.p && !(g.bones && g.bones.length)) {
          let q = 0
          while (q < g.p.length) {
            g.p[q] = g.p[q] * k + off[0]
            g.p[q + 1] = g.p[q + 1] * k + off[1]
            g.p[q + 2] = g.p[q + 2] * k + off[2]
            q += 3
          }
          g.min = g.min.map((v, i) => v * k + off[i])
          g.max = g.max.map((v, i) => v * k + off[i])
          pronto = g
        }
      }
      ED.P.assets.push(a)
      await ED.A.add(a, pronto)
      made.push(a)
      const s3 = tam(bx(j).lo, bx(j).hi).map(x => x * k)
      if (scene().mode === '3d' && modoF !== 'recursos') {
        if (!ents.length) mark()
        const e = makeEnt('model', { x: 0, y: 0, z: 0 })
        e.name = j.nome
        Object.assign(e, { x: 0, y: 0, z: 0, sx: 1, sy: 1, sz: 1 })
        Object.assign(e.c.mesh, { shape: 'model', model: a.id, tex: '', color: '#ffffff', toon: false, outline: 0, colisao: sIn.checked ? 'malha' : 'caixa' })
        if (sIn.checked) e.solido = true
        const g = ED.A.model[a.id]
        if (j.tipo === 'gltf' && g && g.bones && g.bones.length) e.c.esqueleto = Object.assign(R.newComp('esqueleto'), { ossos: JSON.parse(JSON.stringify(g.bones)), anims: JSON.parse(JSON.stringify(g.anims || [])), tocar: g.anims && g.anims.length ? g.anims[0].nome : '' })
        ents.push(e)
        tamanhos.push(s3)
      }
    }
    await Promise.all(pend)
    espera2.remove()
    assetsChanged()
    let caixa = (nuc ? tam(nuc.lo, nuc.hi) : tam(uni.lo, uni.hi)).map(x => x * k)
    if (ents.length > 1 && modoF === 'lado') {
      const n = ents.length
      const cols = n <= 6 ? n : Math.ceil(Math.sqrt(n))
      const gap = Math.max(0.4, tamanhos.reduce((a, s) => a + s[0], 0) / n * 0.35)
      let z = 0
      let largura = 0
      let r = 0
      while (r * cols < n) {
        const fila = ents.slice(r * cols, r * cols + cols)
        const ts = tamanhos.slice(r * cols, r * cols + cols)
        const w = ts.reduce((a, s) => a + s[0], 0) + gap * (fila.length - 1)
        let x = -w / 2
        fila.forEach((e, i) => {
          e.x = Math.round((x + ts[i][0] / 2) * 100) / 100
          e.z = Math.round(z * 100) / 100
          x += ts[i][0] + gap
        })
        largura = Math.max(largura, w)
        z += Math.max(...ts.map(s => s[2])) + gap
        r++
      }
      caixa = [largura, Math.max(...tamanhos.map(s => s[1])), z]
      for (const e of ents) e.z -= Math.round((z - gap) / 2 * 100) / 100
    }
    if (ents.length) this.place(ents, caixa)
    else if (modoF === 'recursos') refresh('assets')
    const texs = made.filter(a => a.type === 'image').length
    if (faltam.length) toast(`${T('Faltaram texturas')}: ${Array.from(new Set(faltam)).slice(0, 4).join(', ')}${faltam.length > 4 ? '…' : ''}`, 'err', 7000)
    else toast(jobs.length === 1 ? `“${titulo}” ${T('importado com')} ${texs} ${T('texturas')}.` : `${jobs.length} ${T('modelos importados com')} ${texs} ${T('texturas')}.`, 'ok')
    logC(`Modelo 3D: ${jobs.map(j => j.nome).join(', ')} (${todas.length} materiais, ${texs} texturas, escala ${k}${zup ? ', Z pra cima' : ''})`, 'info')
    return made
  },
  place (ents, size) {
    const span0 = Math.max(size[0], size[1], size[2])
    if (span0 > 25) {
      const sc = scene()
      const chao = sc.ents.find(x => !ents.includes(x) && x.name === 'Chão' && x.c.mesh && x.c.mesh.shape === 'plane' && Math.abs(x.y || 0) < 0.01)
      if (chao) chao.active = false
      if (['#3b3458', '#3a3550'].includes(String(sc.ambient || '').toLowerCase())) {
        sc.ambient = '#6f6658'
        sc.bg = '#9cc4e4'
        const sol = sc.ents.find(x => x.c.light && x.c.light.tipo === 'sol')
        if (sol) {
          sol.c.light.power = Math.max(1.15, Number(sol.c.light.power) || 0)
          sol.c.light.color = '#fff1d6'
        }
        toast(T('Luz da cena ajustada pra um mapa de dia (dá pra mudar na cena e no Sol).'), 'ok', 5000)
      }
    }
    select(ents[0].id)
    const c = VIEW.cam3()
    c.t = [0, Math.min(size[1] * 0.45, 3), 0]
    c.dist = Math.max(4, Math.min(300, span0 * 0.9 + 1.5))
    c.pitch = span0 > 25 ? 40 : 18
    touch()
    refresh('hier', 'insp')
    VIEW.dirty = true
  },
  nosComMalha (json) {
    const nos = json.nodes || []
    const vistos = new Set()
    const pilha = ((json.scenes || [])[json.scene || 0] || {}).nodes
    const fila = pilha ? pilha.slice() : nos.map((n, i) => i)
    while (fila.length) {
      const i = fila.shift()
      if (vistos.has(i) || !nos[i]) continue
      vistos.add(i)
      fila.push(...(nos[i].children || []))
    }
    return Array.from(vistos).filter(i => nos[i].mesh !== undefined && json.meshes && json.meshes[nos[i].mesh])
  },
  separarMatriz (m) {
    const eixo = c => [m[c * 4], m[c * 4 + 1], m[c * 4 + 2]]
    const v = [eixo(0), eixo(1), eixo(2)]
    const s = v.map(a => Math.hypot(a[0], a[1], a[2]) || 1)
    const det = v[0][0] * (v[1][1] * v[2][2] - v[1][2] * v[2][1]) - v[0][1] * (v[1][0] * v[2][2] - v[1][2] * v[2][0]) + v[0][2] * (v[1][0] * v[2][1] - v[1][1] * v[2][0])
    if (det < 0) s[0] = -s[0]
    const u = v.map((a, i) => a.map(x => x / s[i]))
    const g = 180 / Math.PI
    const sx = Math.max(-1, Math.min(1, -u[2][1]))
    const trava = Math.abs(sx) > 0.99999
    const rx = Math.asin(sx)
    const ry = trava ? Math.atan2(-u[0][2], u[0][0]) : Math.atan2(u[2][0], u[2][2])
    const rz = trava ? 0 : Math.atan2(u[0][1], u[1][1])
    return { p: [m[12], m[13], m[14]], r: [rx * g, ry * g, rz * g], s }
  },
  glbDaMalha (j, iMalha) {
    const json = j.json
    const troca = new Map()
    const acessos = []
    const usa = i => {
      if (!troca.has(i)) {
        troca.set(i, acessos.length)
        acessos.push(json.accessors[i])
      }
      return troca.get(i)
    }
    const prims = (json.meshes[iMalha].primitives || []).map(p => {
      const at = {}
      for (const c of Object.keys(p.attributes || {})) at[c] = usa(p.attributes[c])
      const o = { attributes: at }
      if (p.indices !== undefined) o.indices = usa(p.indices)
      if (p.material !== undefined) o.material = p.material
      if (p.mode !== undefined) o.mode = p.mode
      return o
    })
    return this.repack({ scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives: prims }], accessors: acessos, bufferViews: json.bufferViews, materials: json.materials }, j.bufs)
  },
  async importPecas (j, tex, k, off, solido, made, ents) {
    if (!ents.length) mark()
    const trava = UNDO.trava
    UNDO.trava = true
    try {
      await this.montarPecas(j, tex, k, off, solido, made, ents)
    } finally {
      UNDO.trava = trava
    }
  },
  async montarPecas (j, tex, k, off, solido, made, ents) {
    const GLx = R.R3D.GL
    const json = j.json
    const nos = json.nodes || []
    const mundo = GLx.globals(json, nos.map(GLx.local)).G
    const ids = this.nosComMalha(json)
    const usados = new Set()
    const porMalha = new Map()
    const r4 = x => Math.round(x * 1e4) / 1e4
    const raiz = makeEnt('empty', { x: 0, y: 0, z: 0 })
    Object.assign(raiz, { name: j.nome, x: 0, y: 0, z: 0, sx: 1, sy: 1, sz: 1, grupo: true })
    const topo = nos.find(n => n.extras && (((json.scenes || [])[json.scene || 0] || {}).nodes || []).includes(nos.indexOf(n)))
    raiz.extras = Object.assign({}, topo ? topo.extras : null, { origem: off.map(r4) })
    ents.push(raiz)
    for (const i of ids) {
      const n = nos[i]
      if (!porMalha.has(n.mesh)) {
        const meus = {}
        for (const p of json.meshes[n.mesh].primitives || []) {
          const m = p.material !== undefined ? j.mats[p.material] : null
          if (m && tex[m.nome]) meus[m.nome] = tex[m.nome]
        }
        const nome = uniqueName(`${j.nome} ${n.name || 'peça ' + (i + 1)}`, ED.P.assets.map(x => x.name))
        const a = { id: R.uid('a'), type: 'model', name: nome, mats: meus, fmt: 'glb', src: await this.b64(this.glbDaMalha(j, n.mesh), 'model/gltf-binary'), ajuste: { escala: 1, off: [0, 0, 0] } }
        ED.P.assets.push(a)
        await ED.A.add(a)
        made.push(a)
        porMalha.set(n.mesh, a)
      }
      const t = this.separarMatriz(mundo[i])
      const base = n.name || `${T('Peça')} ${i + 1}`
      let nome = base
      let q = 2
      while (usados.has(nome)) {
        nome = `${base} ${q}`
        q++
      }
      usados.add(nome)
      const e = makeEnt('model', { x: 0, y: 0, z: 0 })
      e.name = nome
      e.pai = raiz.id
      Object.assign(e, { x: r4(t.p[0] * k + off[0]), y: r4(t.p[1] * k + off[1]), z: r4(t.p[2] * k + off[2]), rx: r4(t.r[0]), ry: r4(t.r[1]), rz: r4(t.r[2]), sx: r4(t.s[0] * k), sy: r4(t.s[1] * k), sz: r4(t.s[2] * k) })
      if (n.extras) e.extras = n.extras
      Object.assign(e.c.mesh, { shape: 'model', model: porMalha.get(n.mesh).id, tex: '', color: '#ffffff', toon: false, outline: 0, colisao: solido ? 'malha' : 'caixa' })
      if (solido) e.solido = true
      ents.push(e)
    }
  },
  repack (json, bufs) {
    const views = json.bufferViews || []
    const used = new Set()
    for (const ac of json.accessors || []) {
      if (ac.bufferView !== undefined) used.add(ac.bufferView)
      if (ac.sparse) {
        used.add(ac.sparse.indices.bufferView)
        used.add(ac.sparse.values.bufferView)
      }
    }
    const remap = new Map()
    const nv = []
    const parts = []
    let off = 0
    views.forEach((v, i) => {
      if (!used.has(i)) return
      const b = bufs[v.buffer || 0]
      const data = b.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)
      off += (4 - (off % 4)) % 4
      parts.push([off, data])
      remap.set(i, nv.length)
      const o = { buffer: 0, byteOffset: off, byteLength: v.byteLength }
      if (v.byteStride) o.byteStride = v.byteStride
      nv.push(o)
      off += v.byteLength
    })
    const bin = new Uint8Array(Math.ceil(off / 4) * 4)
    for (const [o, d] of parts) bin.set(d, o)
    const acc = (json.accessors || []).map(ac => {
      const o = Object.assign({}, ac)
      if (o.bufferView !== undefined) o.bufferView = remap.get(o.bufferView)
      if (o.sparse) o.sparse = { count: o.sparse.count, indices: Object.assign({}, o.sparse.indices, { bufferView: remap.get(o.sparse.indices.bufferView) }), values: Object.assign({}, o.sparse.values, { bufferView: remap.get(o.sparse.values.bufferView) }) }
      return o
    })
    const j2 = { asset: { version: '2.0', generator: 'Rune Engine' }, scene: json.scene || 0, scenes: json.scenes, nodes: json.nodes, meshes: json.meshes, skins: json.skins, animations: json.animations, accessors: acc, bufferViews: nv, buffers: [{ byteLength: bin.length }], materials: (json.materials || []).map((m, i) => ({ name: m.name || 'material ' + (i + 1), pbrMetallicRoughness: { baseColorFactor: (m.pbrMetallicRoughness || {}).baseColorFactor || [1, 1, 1, 1] } })) }
    for (const key of Object.keys(j2)) if (j2[key] === undefined) delete j2[key]
    return R.R3D.GL.pack(j2, bin)
  },
  addAnims (alvo, packed, k, nome) {
    const g = R.R3D.parseGLB(packed, { escala: k })
    const sk = alvo.c.esqueleto
    const byName = new Map(sk.ossos.map(o => [o.nome, o.id]))
    const idMap = new Map(g.bones.map(b => [b.id, byName.get(b.nome)]))
    mark()
    const nomes = []
    for (const an of g.anims || []) {
      const ch = {}
      for (const id of Object.keys(an.chaves)) {
        const to = idMap.get(id)
        if (to) ch[to] = an.chaves[id]
      }
      let nm = an.nome
      if ((g.anims || []).length === 1 && /^(mixamo\.com|take 001|animation|anim|default)$/i.test(nm)) nm = nome
      nm = uniqueName(nm, sk.anims.map(x => x.nome))
      sk.anims.push({ id: R.uid('an'), nome: nm, dur: an.dur, loop: true, chaves: ch })
      nomes.push(nm)
    }
    touch()
    refresh('insp')
    VIEW.dirty = true
    toast(`${nomes.length === 1 ? T('1 animação adicionada em') : nomes.length + ' ' + T('animações adicionadas em')} “${alvo.name}”: ${nomes.join(', ')}`, 'ok', 6000)
    return []
  }
}

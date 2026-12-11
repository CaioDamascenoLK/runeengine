const TER = (() => {
  const RES = [33, 65, 129, 257]
  const CAMADAS = [
    { nome: 'Grama', cor: '#62a447', tex: '', tam: 4 },
    { nome: 'Terra', cor: '#8a6440', tex: '', tam: 4 },
    { nome: 'Pedra', cor: '#8d8a96', tex: '', tam: 6 },
    { nome: 'Areia', cor: '#dcc893', tex: '', tam: 4 }
  ]
  const VEG = {
    grama: { nome: 'Grama alta', cor: '#5aa344', cor2: '', tam: 0.55, sombra: false, max: 40000, esp: 0.35 },
    flores: { nome: 'Flores', cor: '#f4d24c', cor2: '#4f9a3c', tam: 0.5, sombra: false, max: 20000, esp: 0.6 },
    arbusto: { nome: 'Arbusto', cor: '#3f8d3c', cor2: '', tam: 1.1, sombra: true, max: 6000, esp: 1.6 },
    arvore: { nome: 'Árvore', cor: '#45a04c', cor2: '#6b4a2f', tam: 5, sombra: true, max: 3000, esp: 4 },
    pinheiro: { nome: 'Pinheiro', cor: '#2e7a4a', cor2: '#5e4029', tam: 6, sombra: true, max: 3000, esp: 3.5 },
    pedra: { nome: 'Pedra', cor: '#8b8893', cor2: '', tam: 0.9, sombra: true, max: 6000, esp: 1.8 }
  }
  const TIPOS = ['colinas', 'montanhas', 'dunas', 'ilha', 'planalto', 'plano']
  const cache = new WeakMap()
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v
  function b64e (u8) {
    let s = ''
    let i = 0
    while (i < u8.length) {
      s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000))
      i += 0x8000
    }
    return btoa(s)
  }
  function b64d (s) {
    const b = atob(s || '')
    const u = new Uint8Array(b.length)
    let i = 0
    while (i < b.length) {
      u[i] = b.charCodeAt(i)
      i++
    }
    return u
  }
  function resOk (n) {
    const v = Number(n) || 129
    let best = RES[0]
    for (const r of RES) if (Math.abs(r - v) < Math.abs(best - v)) best = r
    return best
  }
  function novo (n, tam) {
    const t = { n: resOk(n), tam: Math.max(4, Number(tam) || 64), h: '', w: '', cam: CAMADAS.map(c => Object.assign({}, c)), veg: [], ver: 1 }
    salvar(t)
    return t
  }
  function dados (t) {
    let c = cache.get(t)
    if (c && c.hs === t.h && c.ws === t.w && c.n === t.n) return c
    const n = resOk(t.n)
    t.n = n
    const N = n * n
    let h = new Float32Array(N)
    if (t.h) {
      const u = b64d(t.h)
      if (u.length === N * 4) h = new Float32Array(u.buffer)
    }
    let w = new Uint8Array(N * 3)
    if (t.w) {
      const u = b64d(t.w)
      if (u.length === N * 3) w = u
    }
    const vp = c ? c.vp : new Map()
    c = { hs: t.h, ws: t.w, n, h, w, wv: (c ? c.wv : 0) + 1, vp, lim: null }
    cache.set(t, c)
    return c
  }
  function salvar (t, so) {
    const c = dados(t)
    if (so !== 'w') {
      const u = new Uint8Array(c.h.length * 4)
      u.set(new Uint8Array(c.h.buffer, c.h.byteOffset, c.h.length * 4))
      t.h = b64e(u)
      c.hs = t.h
      c.lim = null
    }
    if (so !== 'h') {
      t.w = b64e(c.w)
      c.ws = t.w
    }
    t.ver = (t.ver || 0) + 1
  }
  function passo (t) {
    return t.tam / (resOk(t.n) - 1)
  }
  function hIdx (c, i, j) {
    const n = c.n
    return c.h[clamp(j, 0, n - 1) * n + clamp(i, 0, n - 1)]
  }
  function alt (t, x, z) {
    const c = dados(t)
    const n = c.n
    const fx = (x / t.tam + 0.5) * (n - 1)
    const fz = (z / t.tam + 0.5) * (n - 1)
    if (fx < 0 || fz < 0 || fx > n - 1 || fz > n - 1) return null
    const i = Math.min(n - 2, Math.floor(fx))
    const j = Math.min(n - 2, Math.floor(fz))
    const u = fx - i
    const v = fz - j
    const h00 = c.h[j * n + i]
    const h11 = c.h[(j + 1) * n + i + 1]
    if (u >= v) {
      const h10 = c.h[j * n + i + 1]
      return h00 + u * (h10 - h00) + v * (h11 - h10)
    }
    const h01 = c.h[(j + 1) * n + i]
    return h00 + v * (h01 - h00) + u * (h11 - h01)
  }
  function nrm (t, x, z) {
    const s = passo(t)
    const a = alt(t, x - s, z)
    const b = alt(t, x + s, z)
    const d = alt(t, x, z - s)
    const e = alt(t, x, z + s)
    const y0 = alt(t, x, z) || 0
    const gx = ((b === null ? y0 : b) - (a === null ? y0 : a)) / (2 * s)
    const gz = ((e === null ? y0 : e) - (d === null ? y0 : d)) / (2 * s)
    const l = Math.hypot(gx, 1, gz)
    return [-gx / l, 1 / l, -gz / l]
  }
  function limites (t) {
    const c = dados(t)
    if (c.lim && c.lim.ver === t.ver) return c.lim
    let mn = Infinity
    let mx = -Infinity
    for (const v of c.h) {
      if (v < mn) mn = v
      if (v > mx) mx = v
    }
    if (mn === Infinity) {
      mn = 0
      mx = 0
    }
    c.lim = { ver: t.ver, min: [-t.tam / 2, mn, -t.tam / 2], max: [t.tam / 2, mx, t.tam / 2] }
    return c.lim
  }
  function geo (t) {
    const c = dados(t)
    const n = c.n
    const s = t.tam / (n - 1)
    const h0 = -t.tam / 2
    const vn = new Float32Array(n * n * 3)
    let j = 0
    while (j < n) {
      let i = 0
      while (i < n) {
        const gx = (hIdx(c, i + 1, j) - hIdx(c, i - 1, j)) / ((i > 0 && i < n - 1 ? 2 : 1) * s)
        const gz = (hIdx(c, i, j + 1) - hIdx(c, i, j - 1)) / ((j > 0 && j < n - 1 ? 2 : 1) * s)
        const l = Math.hypot(gx, 1, gz)
        const o = (j * n + i) * 3
        vn[o] = -gx / l
        vn[o + 1] = 1 / l
        vn[o + 2] = -gz / l
        i++
      }
      j++
    }
    const tris = (n - 1) * (n - 1) * 2
    const p = new Float32Array(tris * 9)
    const nn = new Float32Array(tris * 9)
    const fn = new Float32Array(tris * 9)
    const uv = new Float32Array(tris * 6)
    let o3 = 0
    let o2 = 0
    const put = (i, jj, f) => {
      const k = jj * n + i
      p[o3] = h0 + i * s
      p[o3 + 1] = c.h[k]
      p[o3 + 2] = h0 + jj * s
      nn[o3] = vn[k * 3]
      nn[o3 + 1] = vn[k * 3 + 1]
      nn[o3 + 2] = vn[k * 3 + 2]
      fn[o3] = f[0]
      fn[o3 + 1] = f[1]
      fn[o3 + 2] = f[2]
      uv[o2] = i / (n - 1)
      uv[o2 + 1] = jj / (n - 1)
      o3 += 3
      o2 += 2
    }
    const face = (a, b, d) => {
      const ux = b[0] - a[0]
      const uy = b[1] - a[1]
      const uz = b[2] - a[2]
      const wx = d[0] - a[0]
      const wy = d[1] - a[1]
      const wz = d[2] - a[2]
      const x = uy * wz - uz * wy
      const y = uz * wx - ux * wz
      const z = ux * wy - uy * wx
      const l = Math.hypot(x, y, z) || 1
      return [x / l, y / l, z / l]
    }
    const P = (i, jj) => [h0 + i * s, c.h[jj * n + i], h0 + jj * s]
    let mn = Infinity
    let mx = -Infinity
    j = 0
    while (j < n - 1) {
      let i = 0
      while (i < n - 1) {
        const a = P(i, j)
        const b = P(i + 1, j)
        const cc = P(i + 1, j + 1)
        const d = P(i, j + 1)
        const f1 = face(a, cc, b)
        put(i, j, f1)
        put(i + 1, j + 1, f1)
        put(i + 1, j, f1)
        const f2 = face(a, d, cc)
        put(i, j, f2)
        put(i, j + 1, f2)
        put(i + 1, j + 1, f2)
        for (const q of [a[1], b[1], cc[1], d[1]]) {
          if (q < mn) mn = q
          if (q > mx) mx = q
        }
        i++
      }
      j++
    }
    return { p, n: nn, uv, sm: nn, fn, count: tris * 3, min: [h0, mn, h0], max: [-h0, mx, -h0] }
  }
  function tris (t) {
    const c = dados(t)
    const n = c.n
    const s = t.tam / (n - 1)
    const h0 = -t.tam / 2
    const out = new Float32Array((n - 1) * (n - 1) * 18)
    let o = 0
    const put = (i, j) => {
      out[o] = h0 + i * s
      out[o + 1] = c.h[j * n + i]
      out[o + 2] = h0 + j * s
      o += 3
    }
    let j = 0
    while (j < n - 1) {
      let i = 0
      while (i < n - 1) {
        put(i, j)
        put(i + 1, j + 1)
        put(i + 1, j)
        put(i, j)
        put(i, j + 1)
        put(i + 1, j + 1)
        i++
      }
      j++
    }
    return out
  }
  function ray (t, o, d) {
    const L = limites(t)
    let t0 = 0
    let t1 = Infinity
    for (const k of [0, 1, 2]) {
      const lo = L.min[k] - (k === 1 ? 0.01 : 0)
      const hi = L.max[k] + (k === 1 ? 0.01 : 0)
      if (Math.abs(d[k]) < 1e-12) {
        if (o[k] < lo || o[k] > hi) return null
      } else {
        let a = (lo - o[k]) / d[k]
        let b = (hi - o[k]) / d[k]
        if (a > b) {
          const tmp = a
          a = b
          b = tmp
        }
        t0 = Math.max(t0, a)
        t1 = Math.min(t1, b)
      }
    }
    if (t1 < t0) return null
    const dl = Math.hypot(d[0], d[1], d[2]) || 1
    const st = passo(t) * 0.5 / dl
    const f = q => {
      const x = o[0] + d[0] * q
      const z = o[2] + d[2] * q
      const y = alt(t, clamp(x, -t.tam / 2, t.tam / 2), clamp(z, -t.tam / 2, t.tam / 2))
      return o[1] + d[1] * q - (y === null ? -Infinity : y)
    }
    let a = t0
    let fa = f(a)
    if (fa <= 0) return a
    let guard = 0
    while (a < t1 && guard < 20000) {
      const b = Math.min(t1, a + st)
      const fb = f(b)
      if (fb <= 0) {
        let lo = a
        let hi = b
        let k = 0
        while (k < 24) {
          const m = (lo + hi) / 2
          if (f(m) > 0) lo = m
          else hi = m
          k++
        }
        return hi
      }
      if (b >= t1) break
      a = b
      fa = fb
      guard++
    }
    return null
  }
  function hash (x, y, s) {
    let hh = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)
    hh = Math.imul(hh ^ (hh >>> 13), 1274126177)
    hh ^= hh >>> 16
    return (hh >>> 0) / 4294967295
  }
  function vnoise (x, y, s) {
    const xi = Math.floor(x)
    const yi = Math.floor(y)
    const fx = x - xi
    const fy = y - yi
    const u = fx * fx * (3 - 2 * fx)
    const v = fy * fy * (3 - 2 * fy)
    const a = hash(xi, yi, s)
    const b = hash(xi + 1, yi, s)
    const c = hash(xi, yi + 1, s)
    const d = hash(xi + 1, yi + 1, s)
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
  }
  function fbm (x, y, s, oit, ridge) {
    let amp = 0.5
    let fr = 1
    let sum = 0
    let norm = 0
    let k = 0
    while (k < oit) {
      let nv = vnoise(x * fr, y * fr, s + k * 7919)
      if (ridge) {
        nv = 1 - Math.abs(nv * 2 - 1)
        nv *= nv
      }
      sum += nv * amp
      norm += amp
      amp *= 0.5
      fr *= 2.03
      k++
    }
    return sum / norm
  }
  function gerar (t, op) {
    const o = Object.assign({ tipo: 'colinas', altura: 8, escala: 24, semente: 1, oitavas: 5, somar: false }, op || {})
    const c = dados(t)
    const n = c.n
    const s = t.tam / (n - 1)
    const esc = Math.max(0.5, Number(o.escala) || 24)
    const A = Number(o.altura) || 0
    const sd = Math.round(Number(o.semente) || 0)
    const oit = clamp(Math.round(Number(o.oitavas) || 5), 1, 8)
    let j = 0
    while (j < n) {
      let i = 0
      while (i < n) {
        const x = -t.tam / 2 + i * s
        const z = -t.tam / 2 + j * s
        const u = x / esc
        const v = z / esc
        let y = 0
        if (o.tipo === 'colinas') y = (fbm(u, v, sd, oit) - 0.35) * A * 1.6
        else if (o.tipo === 'montanhas') {
          const r = fbm(u * 0.8, v * 0.8, sd, oit, true)
          y = Math.pow(r, 1.6) * A * 1.5
        } else if (o.tipo === 'dunas') {
          const wq = fbm(u * 0.5, v * 0.5, sd, 3) * 4
          const onda = Math.abs(Math.sin(u * 2.2 + wq))
          y = (onda * 0.65 + fbm(u, v, sd + 3, 3) * 0.35) * A * 0.7
        } else if (o.tipo === 'ilha') {
          const r = Math.hypot(x, z) / (t.tam / 2)
          const fall = 1 - clamp((r - 0.35) / 0.6, 0, 1)
          const fs = fall * fall * (3 - 2 * fall)
          y = ((fbm(u, v, sd, oit) * 0.7 + 0.45) * fs - 0.22) * A * 1.3
        } else if (o.tipo === 'planalto') {
          const b = fbm(u * 0.7, v * 0.7, sd, oit) * 4
          const deg = Math.floor(b)
          const fr = b - deg
          const sm = clamp((fr - 0.78) / 0.22, 0, 1)
          y = (deg + sm * sm * (3 - 2 * sm) - 1.2) * A * 0.4
        }
        const k = j * n + i
        c.h[k] = Math.round(((o.somar ? c.h[k] : 0) + y) * 1000) / 1000
        i++
      }
      j++
    }
    salvar(t, 'h')
  }
  function pintarAuto (t, op) {
    const o = Object.assign({ inclinacao: 0.55, praia: 0.4 }, op || {})
    const c = dados(t)
    const n = c.n
    const s = t.tam / (n - 1)
    const L = limites(t)
    const span = Math.max(0.001, L.max[1] - L.min[1])
    let j = 0
    while (j < n) {
      let i = 0
      while (i < n) {
        const gx = (hIdx(c, i + 1, j) - hIdx(c, i - 1, j)) / (2 * s)
        const gz = (hIdx(c, i, j + 1) - hIdx(c, i, j - 1)) / (2 * s)
        const ny = 1 / Math.hypot(gx, 1, gz)
        const y = c.h[j * n + i]
        const rel = (y - L.min[1]) / span
        const pedra = clamp((1 - ny - (1 - Number(o.inclinacao)) * 0.5) * 6, 0, 1)
        const areia = y < Number(o.praia) && L.min[1] < 0 ? clamp((Number(o.praia) - y) * 1.5, 0, 1) * (1 - pedra) : 0
        const terra = clamp((1 - ny) * 5 - 0.2, 0, 1) * (1 - pedra) * (1 - areia) * 0.8 + (rel > 0.85 ? (rel - 0.85) * 2 : 0)
        const k = (j * n + i) * 3
        const tot = terra + pedra + areia
        const f = tot > 1 ? 1 / tot : 1
        c.w[k] = Math.round(clamp(terra * f, 0, 1) * 255)
        c.w[k + 1] = Math.round(clamp(pedra * f, 0, 1) * 255)
        c.w[k + 2] = Math.round(clamp(areia * f, 0, 1) * 255)
        i++
      }
      j++
    }
    c.wv++
    salvar(t, 'w')
  }
  function redimensionar (t, n2) {
    const c = dados(t)
    const n = c.n
    const m = resOk(n2)
    if (m === n) return
    const h = new Float32Array(m * m)
    const w = new Uint8Array(m * m * 3)
    let j = 0
    while (j < m) {
      let i = 0
      while (i < m) {
        const fx = i / (m - 1) * (n - 1)
        const fz = j / (m - 1) * (n - 1)
        const x = -t.tam / 2 + i / (m - 1) * t.tam
        const z = -t.tam / 2 + j / (m - 1) * t.tam
        h[j * m + i] = alt(t, x, z) || 0
        const si = Math.round(fx)
        const sj = Math.round(fz)
        const so = (sj * n + si) * 3
        w[(j * m + i) * 3] = c.w[so]
        w[(j * m + i) * 3 + 1] = c.w[so + 1]
        w[(j * m + i) * 3 + 2] = c.w[so + 2]
        i++
      }
      j++
    }
    t.n = m
    const c2 = { hs: null, ws: null, n: m, h, w, wv: c.wv + 1, vp: c.vp, lim: null }
    cache.set(t, c2)
    salvar(t)
  }
  function vegPts (t, v) {
    const c = dados(t)
    let x = c.vp.get(v)
    if (x && x.s === v.p) return x.a
    let a = new Float32Array(0)
    if (v.p) {
      const u = b64d(v.p)
      if (u.length % 16 === 0) a = new Float32Array(u.buffer)
    }
    x = { s: v.p, a }
    c.vp.set(v, x)
    return a
  }
  function vegSalvar (t, v, a) {
    const c = dados(t)
    const u = new Uint8Array(a.length * 4)
    u.set(new Uint8Array(a.buffer, a.byteOffset, a.length * 4))
    v.p = b64e(u)
    c.vp.set(v, { s: v.p, a })
    v.ver = (v.ver || 0) + 1
  }
  function novaVeg (tipo) {
    const d = VEG[tipo] || VEG.grama
    return { id: 'v' + Math.random().toString(36).slice(2, 8), tipo: VEG[tipo] ? tipo : 'grama', cor: d.cor, cor2: d.cor2, tam: d.tam, sombra: d.sombra, balanco: 0.18, p: '', ver: 1 }
  }
  function esfera (sub) {
    const tt = (1 + Math.sqrt(5)) / 2
    let V = [[-1, tt, 0], [1, tt, 0], [-1, -tt, 0], [1, -tt, 0], [0, -1, tt], [0, 1, tt], [0, -1, -tt], [0, 1, -tt], [tt, 0, -1], [tt, 0, 1], [-tt, 0, -1], [-tt, 0, 1]].map(p => {
      const l = Math.hypot(p[0], p[1], p[2])
      return [p[0] / l, p[1] / l, p[2] / l]
    })
    let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]
    let k = 0
    while (k < sub) {
      const mid = new Map()
      const M = (a, b) => {
        const key = a < b ? a + ',' + b : b + ',' + a
        if (mid.has(key)) return mid.get(key)
        const p = V[a]
        const q = V[b]
        const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]
        const l = Math.hypot(m[0], m[1], m[2])
        V.push([m[0] / l, m[1] / l, m[2] / l])
        mid.set(key, V.length - 1)
        return V.length - 1
      }
      const F2 = []
      for (const f of F) {
        const a = M(f[0], f[1])
        const b = M(f[1], f[2])
        const c = M(f[2], f[0])
        F2.push([f[0], a, c], [f[1], b, a], [f[2], c, b], [a, b, c])
      }
      F = F2
      k++
    }
    V = V.slice()
    return { V, F }
  }
  function parte () {
    return { p: [], n: [] }
  }
  function tri (P, a, b, c, na, nb, nc) {
    P.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2])
    P.n.push(na[0], na[1], na[2], nb[0], nb[1], nb[2], nc[0], nc[1], nc[2])
  }
  function flatN (a, b, c) {
    const ux = b[0] - a[0]
    const uy = b[1] - a[1]
    const uz = b[2] - a[2]
    const wx = c[0] - a[0]
    const wy = c[1] - a[1]
    const wz = c[2] - a[2]
    const x = uy * wz - uz * wy
    const y = uz * wx - ux * wz
    const z = ux * wy - uy * wx
    const l = Math.hypot(x, y, z) || 1
    return [x / l, y / l, z / l]
  }
  function bola (P, cx, cy, cz, rx, ry, rz, sub, seed, jit, liso) {
    const S = esfera(sub)
    const V = S.V.map((p, i) => {
      const k = 1 + (hash(i, seed, 11) - 0.5) * jit
      return [cx + p[0] * rx * k, cy + p[1] * ry * k, cz + p[2] * rz * k]
    })
    for (const f of S.F) {
      const a = V[f[0]]
      const b = V[f[2]]
      const c = V[f[1]]
      if (liso) tri(P, a, b, c, S.V[f[0]], S.V[f[2]], S.V[f[1]])
      else {
        const fn = flatN(a, b, c)
        tri(P, a, b, c, fn, fn, fn)
      }
    }
  }
  function cone (P, cx, y0, cz, r, hgt, lados, y1) {
    const top = [cx, y0 + hgt, cz]
    let k = 0
    while (k < lados) {
      const a0 = k / lados * Math.PI * 2
      const a1 = (k + 1) / lados * Math.PI * 2
      const p = [cx + Math.cos(a0) * r, y0, cz + Math.sin(a0) * r]
      const q = [cx + Math.cos(a1) * r, y0, cz + Math.sin(a1) * r]
      const fn = flatN(p, top, q)
      tri(P, p, top, q, fn, fn, fn)
      if (y1 !== undefined) tri(P, p, q, [cx, y0, cz], [0, -1, 0], [0, -1, 0], [0, -1, 0])
      k++
    }
  }
  function tronco (P, r0, r1, hgt, lados) {
    let k = 0
    while (k < lados) {
      const a0 = k / lados * Math.PI * 2
      const a1 = (k + 1) / lados * Math.PI * 2
      const p0 = [Math.cos(a0) * r0, 0, Math.sin(a0) * r0]
      const q0 = [Math.cos(a1) * r0, 0, Math.sin(a1) * r0]
      const p1 = [Math.cos(a0) * r1, hgt, Math.sin(a0) * r1]
      const q1 = [Math.cos(a1) * r1, hgt, Math.sin(a1) * r1]
      const na = [Math.cos(a0), 0, Math.sin(a0)]
      const nb = [Math.cos(a1), 0, Math.sin(a1)]
      tri(P, p0, p1, q1, na, na, nb)
      tri(P, p0, q1, q0, na, nb, nb)
      k++
    }
  }
  function lamina (P, ang, lean, larg, alt0, cor) {
    const ca = Math.cos(ang)
    const sa = Math.sin(ang)
    const a = [-ca * larg, 0, -sa * larg]
    const b = [ca * larg, 0, sa * larg]
    const c = [-sa * lean, alt0, ca * lean]
    const up = [0, 1, 0]
    const fn = flatN(a, b, c)
    const nm = [fn[0] * 0.35, 0.94, fn[2] * 0.35]
    tri(P, a, b, c, cor ? up : nm, cor ? up : nm, up)
  }
  const MOLDES = {}
  function molde (tipo) {
    if (MOLDES[tipo]) return MOLDES[tipo]
    const A = parte()
    const B = parte()
    if (tipo === 'grama') {
      let k = 0
      while (k < 6) {
        const r = hash(k, 3, 5)
        lamina(A, k * 1.05 + r, 0.12 + r * 0.25, 0.05, 0.7 + r * 0.3)
        k++
      }
    } else if (tipo === 'flores') {
      let k = 0
      while (k < 3) {
        lamina(B, k * 2.1, 0.08, 0.035, 0.85)
        k++
      }
      bola(A, 0, 0.9, 0, 0.16, 0.07, 0.16, 0, 7, 0.1, false)
    } else if (tipo === 'arbusto') {
      bola(A, 0, 0.42, 0, 0.6, 0.45, 0.6, 1, 4, 0.35, true)
      bola(A, 0.3, 0.3, 0.15, 0.38, 0.32, 0.38, 1, 9, 0.3, true)
    } else if (tipo === 'arvore') {
      tronco(B, 0.07, 0.045, 0.5, 6)
      bola(A, 0, 0.62, 0, 0.3, 0.26, 0.3, 1, 2, 0.28, true)
      bola(A, 0.13, 0.55, 0.08, 0.2, 0.18, 0.2, 1, 6, 0.3, true)
      bola(A, -0.12, 0.72, -0.06, 0.18, 0.16, 0.18, 1, 8, 0.3, true)
    } else if (tipo === 'pinheiro') {
      tronco(B, 0.05, 0.035, 0.3, 6)
      cone(A, 0, 0.18, 0, 0.3, 0.38, 8, 0)
      cone(A, 0, 0.42, 0, 0.23, 0.33, 8, 0)
      cone(A, 0, 0.64, 0, 0.15, 0.36, 8, 0)
    } else bola(A, 0, 0.22, 0, 0.55, 0.38, 0.48, 1, 3, 0.45, false)
    MOLDES[tipo] = { A: { p: new Float32Array(A.p), n: new Float32Array(A.n) }, B: B.p.length ? { p: new Float32Array(B.p), n: new Float32Array(B.n) } : null }
    return MOLDES[tipo]
  }
  function vegGeo (t, v) {
    const pts = vegPts(t, v)
    const M = molde(v.tipo)
    const cnt = pts.length / 4
    const sz = Math.max(0.05, Number(v.tam) || 1)
    const out = []
    for (const m of [M.A, M.B]) {
      if (!m) {
        out.push(null)
        continue
      }
      const nv = m.p.length / 3
      const p = new Float32Array(cnt * nv * 3)
      const n = new Float32Array(cnt * nv * 3)
      const uv = new Float32Array(cnt * nv * 2)
      let k = 0
      let o = 0
      while (k < cnt) {
        const x = pts[k * 4]
        const z = pts[k * 4 + 1]
        const ry = pts[k * 4 + 2]
        const s = pts[k * 4 + 3] * sz
        const y = (alt(t, x, z) || 0) - 0.02 * s
        const ca = Math.cos(ry)
        const sa = Math.sin(ry)
        let q = 0
        while (q < nv) {
          const px = m.p[q * 3]
          const py = m.p[q * 3 + 1]
          const pz = m.p[q * 3 + 2]
          p[o] = x + (px * ca - pz * sa) * s
          p[o + 1] = y + py * s
          p[o + 2] = z + (px * sa + pz * ca) * s
          const nx = m.n[q * 3]
          const nz = m.n[q * 3 + 2]
          n[o] = nx * ca - nz * sa
          n[o + 1] = m.n[q * 3 + 1]
          n[o + 2] = nx * sa + nz * ca
          uv[(k * nv + q) * 2] = Math.max(0, Math.min(1, py))
          o += 3
          q++
        }
        k++
      }
      out.push({ p, n, uv })
    }
    return out
  }
  const EXTRA = new WeakMap()
  function extra (e) {
    const m = e.c.mesh
    const t = m && m.ter
    if (!t || !t.veg || !t.veg.length) return []
    let st = EXTRA.get(t)
    if (!st) {
      st = new Map()
      EXTRA.set(t, st)
    }
    const out = []
    const est = (m.estilo || 'cartoon') === 'cartoon' ? 'cartoon' : 'suave'
    for (const v of t.veg) {
      const key = (t.ver || 0) + ':' + (v.ver || 0) + ':' + v.tipo + ':' + v.tam
      let g = st.get(v.id)
      if (!g || g.key !== key) {
        const G = vegGeo(t, v)
        g = { key, parts: G.map((x, i) => x ? { raw: x, ver: key + ':' + i, v: [], f: [] } : null) }
        st.set(v.id, g)
      }
      g.parts.forEach((G, i) => {
        if (!G || !G.raw.p.length) return
        out.push({ id: e.id + ':veg:' + v.id + ':' + i, x: e.x || 0, y: e.y || 0, z: e.z || 0, rx: e.rx || 0, ry: e.ry || 0, rz: e.rz || 0, sx: e.sx === undefined ? 1 : e.sx, sy: e.sy === undefined ? 1 : e.sy, sz: e.sz === undefined ? 1 : e.sz, active: true, c: { mesh: { shape: 'editavel', geo: G, color: i ? v.cor2 || '#6b4a2f' : v.cor, toon: est === 'cartoon', estilo: est, outline: 0, alpha: 1, suave: 'tudo', sombra: v.sombra !== false, balanco: i && ['arvore', 'pinheiro'].includes(v.tipo) ? 0 : Number(v.balanco) || 0, ventoTerreno: true, rugoso: 0.8 } } })
      })
    }
    return out
  }
  function extras (ents) {
    const out = []
    for (const e of ents) {
      if (e.active === false || e.layer === 'ui' || !e.c || !e.c.mesh || e.c.mesh.shape !== 'terreno') continue
      for (const x of extra(e)) out.push(x)
    }
    return out
  }
  return { RES, CAMADAS, VEG, TIPOS, novo, dados, salvar, passo, alt, nrm, limites, geo, tris, ray, gerar, pintarAuto, redimensionar, vegPts, vegSalvar, novaVeg, vegGeo, extra, extras, hash, fbm, b64e, b64d, resOk }
})()

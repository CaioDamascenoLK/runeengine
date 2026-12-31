const R3D = (() => {
  const M = {
    ident () {
      return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])
    },
    mul (a, b) {
      const o = new Float32Array(16)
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
    ortho (l, r, b, t, n, f) {
      return new Float32Array([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1])
    },
    persp (fov, asp, n, f) {
      const t = 1 / Math.tan(fov / 2)
      return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0])
    },
    lookAt (e, c, u) {
      let zx = e[0] - c[0]
      let zy = e[1] - c[1]
      let zz = e[2] - c[2]
      let l = Math.hypot(zx, zy, zz) || 1
      zx /= l
      zy /= l
      zz /= l
      let xx = u[1] * zz - u[2] * zy
      let xy = u[2] * zx - u[0] * zz
      let xz = u[0] * zy - u[1] * zx
      l = Math.hypot(xx, xy, xz) || 1
      xx /= l
      xy /= l
      xz /= l
      const yx = zy * xz - zz * xy
      const yy = zz * xx - zx * xz
      const yz = zx * xy - zy * xx
      return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1])
    },
    trs (x, y, z, rx, ry, rz, kx, ky, kz) {
      const d = Math.PI / 180
      const cp = Math.cos(rx * d)
      const sp = Math.sin(rx * d)
      const cy = Math.cos(ry * d)
      const sy = Math.sin(ry * d)
      const cr = Math.cos(rz * d)
      const sr = Math.sin(rz * d)
      const r00 = cy * cr + sy * sp * sr
      const r01 = -cy * sr + sy * sp * cr
      const r02 = sy * cp
      const r10 = cp * sr
      const r11 = cp * cr
      const r12 = -sp
      const r20 = -sy * cr + cy * sp * sr
      const r21 = sy * sr + cy * sp * cr
      const r22 = cy * cp
      return new Float32Array([r00 * kx, r10 * kx, r20 * kx, 0, r01 * ky, r11 * ky, r21 * ky, 0, r02 * kz, r12 * kz, r22 * kz, 0, x, y, z, 1])
    },
    inv (m) {
      const o = new Float32Array(16)
      o[0] = m[5] * m[10] * m[15] - m[5] * m[11] * m[14] - m[9] * m[6] * m[15] + m[9] * m[7] * m[14] + m[13] * m[6] * m[11] - m[13] * m[7] * m[10]
      o[4] = -m[4] * m[10] * m[15] + m[4] * m[11] * m[14] + m[8] * m[6] * m[15] - m[8] * m[7] * m[14] - m[12] * m[6] * m[11] + m[12] * m[7] * m[10]
      o[8] = m[4] * m[9] * m[15] - m[4] * m[11] * m[13] - m[8] * m[5] * m[15] + m[8] * m[7] * m[13] + m[12] * m[5] * m[11] - m[12] * m[7] * m[9]
      o[12] = -m[4] * m[9] * m[14] + m[4] * m[10] * m[13] + m[8] * m[5] * m[14] - m[8] * m[6] * m[13] - m[12] * m[5] * m[10] + m[12] * m[6] * m[9]
      o[1] = -m[1] * m[10] * m[15] + m[1] * m[11] * m[14] + m[9] * m[2] * m[15] - m[9] * m[3] * m[14] - m[13] * m[2] * m[11] + m[13] * m[3] * m[10]
      o[5] = m[0] * m[10] * m[15] - m[0] * m[11] * m[14] - m[8] * m[2] * m[15] + m[8] * m[3] * m[14] + m[12] * m[2] * m[11] - m[12] * m[3] * m[10]
      o[9] = -m[0] * m[9] * m[15] + m[0] * m[11] * m[13] + m[8] * m[1] * m[15] - m[8] * m[3] * m[13] - m[12] * m[1] * m[11] + m[12] * m[3] * m[9]
      o[13] = m[0] * m[9] * m[14] - m[0] * m[10] * m[13] - m[8] * m[1] * m[14] + m[8] * m[2] * m[13] + m[12] * m[1] * m[10] - m[12] * m[2] * m[9]
      o[2] = m[1] * m[6] * m[15] - m[1] * m[7] * m[14] - m[5] * m[2] * m[15] + m[5] * m[3] * m[14] + m[13] * m[2] * m[7] - m[13] * m[3] * m[6]
      o[6] = -m[0] * m[6] * m[15] + m[0] * m[7] * m[14] + m[4] * m[2] * m[15] - m[4] * m[3] * m[14] - m[12] * m[2] * m[7] + m[12] * m[3] * m[6]
      o[10] = m[0] * m[5] * m[15] - m[0] * m[7] * m[13] - m[4] * m[1] * m[15] + m[4] * m[3] * m[13] + m[12] * m[1] * m[7] - m[12] * m[3] * m[5]
      o[14] = -m[0] * m[5] * m[14] + m[0] * m[6] * m[13] + m[4] * m[1] * m[14] - m[4] * m[2] * m[13] - m[12] * m[1] * m[6] + m[12] * m[2] * m[5]
      o[3] = -m[1] * m[6] * m[11] + m[1] * m[7] * m[10] + m[5] * m[2] * m[11] - m[5] * m[3] * m[10] - m[9] * m[2] * m[7] + m[9] * m[3] * m[6]
      o[7] = m[0] * m[6] * m[11] - m[0] * m[7] * m[10] - m[4] * m[2] * m[11] + m[4] * m[3] * m[10] + m[8] * m[2] * m[7] - m[8] * m[3] * m[6]
      o[11] = -m[0] * m[5] * m[11] + m[0] * m[7] * m[9] + m[4] * m[1] * m[11] - m[4] * m[3] * m[9] - m[8] * m[1] * m[7] + m[8] * m[3] * m[5]
      o[15] = m[0] * m[5] * m[10] - m[0] * m[6] * m[9] - m[4] * m[1] * m[10] + m[4] * m[2] * m[9] + m[8] * m[1] * m[6] - m[8] * m[2] * m[5]
      let det = m[0] * o[0] + m[1] * o[4] + m[2] * o[8] + m[3] * o[12]
      if (!det) return M.ident()
      det = 1 / det
      let i = 0
      while (i < 16) {
        o[i] *= det
        i++
      }
      return o
    },
    xf (m, x, y, z, w) {
      return [m[0] * x + m[4] * y + m[8] * z + m[12] * w, m[1] * x + m[5] * y + m[9] * z + m[13] * w, m[2] * x + m[6] * y + m[10] * z + m[14] * w, m[3] * x + m[7] * y + m[11] * z + m[15] * w]
    }
  }

  function build (P, N, U, I) {
    const n = I.length
    const p = new Float32Array(n * 3)
    const nn = new Float32Array(n * 3)
    const uv = new Float32Array(n * 2)
    let k = 0
    while (k < n) {
      const v = I[k]
      p[k * 3] = P[v * 3]
      p[k * 3 + 1] = P[v * 3 + 1]
      p[k * 3 + 2] = P[v * 3 + 2]
      nn[k * 3] = N[v * 3]
      nn[k * 3 + 1] = N[v * 3 + 1]
      nn[k * 3 + 2] = N[v * 3 + 2]
      uv[k * 2] = U[v * 2]
      uv[k * 2 + 1] = U[v * 2 + 1]
      k++
    }
    return finish(p, nn, uv)
  }
  function finishRapido (p, nn, uv) {
    const n = p.length / 3
    const mn = [Infinity, Infinity, Infinity]
    const mx = [-Infinity, -Infinity, -Infinity]
    let k = 0
    while (k < p.length) {
      const j = k % 3
      if (p[k] < mn[j]) mn[j] = p[k]
      if (p[k] > mx[j]) mx[j] = p[k]
      k++
    }
    return { p, n: nn, uv, sm: nn, count: n, min: mn, max: mx }
  }
  function finish (p, nn, uv) {
    const n = p.length / 3
    const sm = new Float32Array(n * 3)
    const acc = new Map()
    const key = k => `${Math.round(p[k * 3] * 1000)},${Math.round(p[k * 3 + 1] * 1000)},${Math.round(p[k * 3 + 2] * 1000)}`
    let k = 0
    while (k < n) {
      const id = key(k)
      const a = acc.get(id) || [0, 0, 0]
      a[0] += nn[k * 3]
      a[1] += nn[k * 3 + 1]
      a[2] += nn[k * 3 + 2]
      acc.set(id, a)
      k++
    }
    const mn = [Infinity, Infinity, Infinity]
    const mx = [-Infinity, -Infinity, -Infinity]
    k = 0
    while (k < n) {
      const a = acc.get(key(k))
      const l = Math.hypot(a[0], a[1], a[2]) || 1
      sm[k * 3] = a[0] / l
      sm[k * 3 + 1] = a[1] / l
      sm[k * 3 + 2] = a[2] / l
      for (const j of [0, 1, 2]) {
        mn[j] = Math.min(mn[j], p[k * 3 + j])
        mx[j] = Math.max(mx[j], p[k * 3 + j])
      }
      k++
    }
    return { p, n: nn, uv, sm, count: n, min: mn, max: mx }
  }
  function polyNormal (V, f) {
    const n = [0, 0, 0]
    f.forEach((a, i) => {
      const p = V[a]
      const q = V[f[(i + 1) % f.length]]
      if (!p || !q) return
      n[0] += (p[1] - q[1]) * (p[2] + q[2])
      n[1] += (p[2] - q[2]) * (p[0] + q[0])
      n[2] += (p[0] - q[0]) * (p[1] + q[1])
    })
    const l = Math.hypot(n[0], n[1], n[2]) || 1
    return [n[0] / l, n[1] / l, n[2] / l]
  }
  function polyGeoLiso (geo) {
    const V = geo.v || []
    const fu = geo.fu || []
    const acc = new Float32Array(V.length * 3)
    const FNs = []
    const Fs = []
    let fi = 0
    while (fi < geo.f.length) {
      const f = geo.f[fi]
      if (f && f.length >= 3) {
        const n = [0, 0, 0]
        let i = 0
        while (i < f.length) {
          const p = V[f[i]]
          const q = V[f[(i + 1) % f.length]]
          if (p && q) {
            n[0] += (p[1] - q[1]) * (p[2] + q[2])
            n[1] += (p[2] - q[2]) * (p[0] + q[0])
            n[2] += (p[0] - q[0]) * (p[1] + q[1])
          }
          i++
        }
        i = 0
        while (i < f.length) {
          const o = f[i] * 3
          acc[o] += n[0]
          acc[o + 1] += n[1]
          acc[o + 2] += n[2]
          i++
        }
        const l = Math.hypot(n[0], n[1], n[2]) || 1
        FNs.push([n[0] / l, n[1] / l, n[2] / l])
        Fs.push([f, fi])
      }
      fi++
    }
    let k = 0
    while (k < V.length) {
      const o = k * 3
      const l = Math.hypot(acc[o], acc[o + 1], acc[o + 2])
      if (l > 1e-12) {
        acc[o] /= l
        acc[o + 1] /= l
        acc[o + 2] /= l
      } else acc[o + 1] = 1
      k++
    }
    let tris = 0
    for (const x of Fs) tris += x[0].length - 2
    const pos = new Float32Array(Math.max(1, tris) * 9)
    const nor = new Float32Array(Math.max(1, tris) * 9)
    const flat = new Float32Array(Math.max(1, tris) * 9)
    const uv = new Float32Array(Math.max(1, tris) * 6)
    let o3 = 0
    let o2 = 0
    let j = 0
    while (j < Fs.length) {
      const f = Fs[j][0]
      const nn = FNs[j]
      const own = fu[Fs[j][1]] && fu[Fs[j][1]].length === f.length ? fu[Fs[j][1]] : null
      const a = Math.abs(nn[0]) >= Math.abs(nn[1]) && Math.abs(nn[0]) >= Math.abs(nn[2]) ? 0 : Math.abs(nn[1]) >= Math.abs(nn[2]) ? 1 : 2
      let t = 1
      while (t < f.length - 1) {
        let q = 0
        while (q < 3) {
          const c = q === 0 ? 0 : q === 1 ? t : t + 1
          const p = V[f[c]] || [0, 0, 0]
          const o = f[c] * 3
          pos[o3] = p[0]
          pos[o3 + 1] = p[1]
          pos[o3 + 2] = p[2]
          nor[o3] = acc[o]
          nor[o3 + 1] = acc[o + 1]
          nor[o3 + 2] = acc[o + 2]
          flat[o3] = nn[0]
          flat[o3 + 1] = nn[1]
          flat[o3 + 2] = nn[2]
          if (own) {
            uv[o2] = own[c][0]
            uv[o2 + 1] = own[c][1]
          } else if (a === 0) {
            uv[o2] = -p[2] * Math.sign(nn[0]) + 0.5
            uv[o2 + 1] = p[1] + 0.5
          } else if (a === 1) {
            uv[o2] = p[0] + 0.5
            uv[o2 + 1] = -p[2] * Math.sign(nn[1]) + 0.5
          } else {
            uv[o2] = p[0] * Math.sign(nn[2]) + 0.5
            uv[o2 + 1] = p[1] + 0.5
          }
          o3 += 3
          o2 += 2
          q++
        }
        t++
      }
      j++
    }
    if (!tris) {
      nor.set([0, 1, 0, 0, 1, 0, 0, 1, 0])
      flat.set([0, 1, 0, 0, 1, 0, 0, 1, 0])
    }
    const r = finishRapido(pos, nor, uv)
    r.fn = flat
    return r
  }
  function polyGeo (geo, mode) {
    if (geo.esc && mode === 'tudo') return polyGeoLiso(geo)
    const V = geo.v || []
    const fu = geo.fu || []
    const F = (geo.f || []).map((f, i) => [f, i]).filter(x => x[0] && x[0].length >= 3)
    const FN = F.map(x => polyNormal(V, x[0]))
    const lim = mode === 'facetado' ? 2 : mode === 'tudo' ? -2 : Math.cos(40 * Math.PI / 180)
    const at = k => V[k] || [0, 0, 0]
    const ang = F.map(x => x[0].map((k, i, f) => {
      const p = at(k)
      const a = at(f[(i + f.length - 1) % f.length])
      const b = at(f[(i + 1) % f.length])
      const u = [a[0] - p[0], a[1] - p[1], a[2] - p[2]]
      const w = [b[0] - p[0], b[1] - p[1], b[2] - p[2]]
      const l = (Math.hypot(u[0], u[1], u[2]) * Math.hypot(w[0], w[1], w[2])) || 1
      return Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / l)))
    }))
    const around = new Map()
    F.forEach((x, j) => x[0].forEach((k, i) => {
      const l = around.get(k) || []
      l.push([j, i])
      around.set(k, l)
    }))
    const cn = (j, k) => {
      const n0 = FN[j]
      if (lim > 1) return n0
      const s = [0, 0, 0]
      for (const [g, i] of around.get(k) || []) {
        const m = FN[g]
        if (m[0] * n0[0] + m[1] * n0[1] + m[2] * n0[2] < lim) continue
        const wt = ang[g][i] || 1e-4
        s[0] += m[0] * wt
        s[1] += m[1] * wt
        s[2] += m[2] * wt
      }
      const l = Math.hypot(s[0], s[1], s[2])
      return l > 1e-9 ? [s[0] / l, s[1] / l, s[2] / l] : n0
    }
    const pos = []
    const nor = []
    const flat = []
    const uv = []
    F.forEach(([f, fi], j) => {
      const nn = FN[j]
      const cns = f.map(k => cn(j, k))
      const own = fu[fi] && fu[fi].length === f.length ? fu[fi] : null
      const a = Math.abs(nn[0]) >= Math.abs(nn[1]) && Math.abs(nn[0]) >= Math.abs(nn[2]) ? 0 : Math.abs(nn[1]) >= Math.abs(nn[2]) ? 1 : 2
      f.slice(1, -1).forEach((b, i) => {
        for (const c of [0, i + 1, i + 2]) {
          const p = at(f[c])
          const n = cns[c]
          pos.push(p[0], p[1], p[2])
          nor.push(n[0], n[1], n[2])
          flat.push(nn[0], nn[1], nn[2])
          if (own) uv.push(own[c][0], own[c][1])
          else if (a === 0) uv.push(-p[2] * Math.sign(nn[0]) + 0.5, p[1] + 0.5)
          else if (a === 1) uv.push(p[0] + 0.5, -p[2] * Math.sign(nn[1]) + 0.5)
          else uv.push(p[0] * Math.sign(nn[2]) + 0.5, p[1] + 0.5)
        }
      })
    })
    if (!pos.length) {
      pos.push(0, 0, 0, 0, 0, 0, 0, 0, 0)
      nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0)
      flat.push(0, 1, 0, 0, 1, 0, 0, 1, 0)
      uv.push(0, 0, 0, 0, 0, 0)
    }
    const r = finish(new Float32Array(pos), new Float32Array(nor), new Float32Array(uv))
    r.fn = new Float32Array(flat)
    return r
  }
  const VX = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: a => Math.hypot(a[0], a[1], a[2]),
    unit: a => {
      const l = Math.hypot(a[0], a[1], a[2]) || 1
      return [a[0] / l, a[1] / l, a[2] / l]
    },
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
  const r4 = x => Math.round(x * 10000) / 10000
  const ekey = (a, b) => a < b ? a + ':' + b : b + ':' + a
  function primGeo (shape) {
    const v = []
    const f = []
    const ring = (n, y, r) => Array.from({ length: n }, (x, i) => {
      const a = i / n * Math.PI * 2
      v.push([r4(Math.cos(a) * r), r4(y), r4(Math.sin(a) * r)])
      return v.length - 1
    })
    if (shape === 'plane') {
      v.push([-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 0, 0.5], [-0.5, 0, 0.5])
      f.push([3, 2, 1, 0])
      return { v, f, ver: 1 }
    }
    if (shape === 'prisma' || shape === 'rampa' || shape === 'piramide') {
      v.push([-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, -0.5, 0.5], [-0.5, -0.5, 0.5])
      if (shape === 'piramide') {
        v.push([0, 0.5, 0])
        f.push([0, 1, 2, 3], [0, 4, 1], [1, 4, 2], [2, 4, 3], [3, 4, 0])
      } else {
        const z = shape === 'rampa' ? -0.5 : 0
        v.push([-0.5, 0.5, z], [0.5, 0.5, z])
        f.push([0, 1, 2, 3], [3, 2, 5, 4], [0, 4, 5, 1], [0, 3, 4], [1, 5, 2])
      }
      const c = VX.avg(v)
      return { v, f: f.map(fc => VX.dot(polyNormal(v, fc), VX.sub(VX.avg(fc.map(k => v[k])), c)) < 0 ? fc.slice().reverse() : fc), ver: 1 }
    }
    if (shape === 'cylinder' || shape === 'cone') {
      const n = 24
      const b = ring(n, -0.5, 0.5)
      if (shape === 'cylinder') {
        const t = ring(n, 0.5, 0.5)
        b.forEach((x, i) => f.push([b[i], b[(i + 1) % n], t[(i + 1) % n], t[i]]))
        f.push(t.slice())
      } else {
        v.push([0, 0.5, 0])
        const ap = v.length - 1
        b.forEach((x, i) => f.push([b[i], b[(i + 1) % n], ap]))
      }
      f.push(b.slice().reverse())
    } else if (shape === 'sphere') {
      const n = 24
      const rows = 12
      const rs = Array.from({ length: rows - 1 }, (x, j) => {
        const phi = (j + 1) / rows * Math.PI
        return ring(n, Math.cos(phi) * 0.5, Math.sin(phi) * 0.5)
      })
      v.push([0, 0.5, 0], [0, -0.5, 0])
      const top = v.length - 2
      const bot = v.length - 1
      rs[0].forEach((x, i) => f.push([rs[0][i], top, rs[0][(i + 1) % n]]))
      rs.slice(1).forEach((r, j) => r.forEach((x, i) => f.push([rs[j][i], rs[j][(i + 1) % n], r[(i + 1) % n], r[i]])))
      const last = rs[rs.length - 1]
      last.forEach((x, i) => f.push([last[(i + 1) % n], bot, last[i]]))
    } else if (shape === 'torus') {
      const n = 24
      const m = 10
      const RA = 0.35
      const RB = 0.15
      const id = Array.from({ length: n }, (x, i) => {
        const a = i / n * Math.PI * 2
        return Array.from({ length: m }, (y, j) => {
          const b = j / m * Math.PI * 2
          v.push([r4(Math.cos(a) * (RA + RB * Math.cos(b))), r4(RB * Math.sin(b)), r4(Math.sin(a) * (RA + RB * Math.cos(b)))])
          return v.length - 1
        })
      })
      id.forEach((col, i) => col.forEach((x, j) => {
        const fc = [id[i][j], id[(i + 1) % n][j], id[(i + 1) % n][(j + 1) % m], id[i][(j + 1) % m]]
        const a = i / n * Math.PI * 2
        const c = VX.avg(fc.map(k => v[k]))
        const tube = [Math.cos(a) * RA, 0, Math.sin(a) * RA]
        f.push(VX.dot(polyNormal(v, fc), VX.sub(c, tube)) < 0 ? fc.reverse() : fc)
      }))
      return { v, f, ver: 1 }
    } else {
      for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) v.push([x - 0.5, y - 0.5, z - 0.5])
      f.push([5, 4, 6, 7], [0, 1, 3, 2], [3, 7, 6, 2], [0, 4, 5, 1], [1, 5, 7, 3], [4, 0, 2, 6])
      return { v, f, ver: 1 }
    }
    return { v, f: f.map(fc => VX.dot(polyNormal(v, fc), VX.avg(fc.map(k => v[k]))) < 0 ? fc.slice().reverse() : fc), ver: 1 }
  }
  function sharpEdges (geo, deg) {
    const lim = Math.cos((deg === undefined ? 30 : deg) * Math.PI / 180)
    const FN = geo.f.map(f => polyNormal(geo.v, f))
    const m = new Map()
    geo.f.forEach((f, fi) => f.forEach((a, i) => {
      const k = ekey(a, f[(i + 1) % f.length])
      const l = m.get(k)
      if (l) l.push(fi)
      else m.set(k, [fi])
    }))
    const out = []
    for (const [k, l] of m) if (l.length === 2 && VX.dot(FN[l[0]], FN[l[1]]) < lim) out.push(k)
    return out
  }
  function cleanGeo (g) {
    const f1 = g.f.map(f => f.filter((k, i) => k !== f[(i + 1) % f.length])).filter(f => new Set(f).size >= 3)
    const used = new Set()
    for (const f of f1) for (const k of f) used.add(k)
    const map = new Map()
    const nv = []
    g.v.forEach((p, i) => {
      if (!used.has(i)) return
      map.set(i, nv.length)
      nv.push(p)
    })
    return { v: nv, f: f1.map(f => f.map(k => map.get(k))) }
  }
  function bevelGeo (geo, keys, width, segs, scale) {
    const S = scale || [1, 1, 1]
    const V = geo.v.map(p => [p[0] * S[0], p[1] * S[1], p[2] * S[2]])
    const F = geo.f.map(f => f.slice())
    const N = Math.max(1, Math.min(12, Math.round(segs || 1)))
    const w = Number(width) || 0
    const he = new Map()
    F.forEach((f, fi) => f.forEach((a, i) => he.set(a + '>' + f[(i + 1) % f.length], [fi, i])))
    const B = new Set()
    for (const k of keys || []) {
      const ab = String(k).split(':').map(Number)
      if (he.has(ab[0] + '>' + ab[1]) && he.has(ab[1] + '>' + ab[0])) B.add(ekey(ab[0], ab[1]))
    }
    if (!B.size || !(w > 0)) return { v: geo.v.map(p => p.slice()), f: geo.f.map(f => f.slice()), n: 0 }
    const out = V.map(p => p.slice())
    const add = p => {
      out.push(p)
      return out.length - 1
    }
    const rep = new Map()
    const prof = new Map()
    const caps = []
    const corners = new Map()
    F.forEach((f, fi) => f.forEach((a, i) => {
      const l = corners.get(a)
      if (l) l.push([fi, i])
      else corners.set(a, [[fi, i]])
    }))
    const ck = c => c[0] + ':' + c[1]
    const dirTo = (v, o) => VX.unit(VX.sub(V[o], V[v]))
    const lenE = (v, o) => VX.len(VX.sub(V[o], V[v]))
    const curve = (i0, i2, C) => {
      if (N <= 1) return []
      const P0 = out[i0]
      const P2 = out[i2]
      const a = VX.unit(VX.sub(P0, C))
      const b = VX.unit(VX.sub(P2, C))
      const al = Math.acos(Math.max(-1, Math.min(1, VX.dot(a, b))))
      const wt = Math.sin(al / 2)
      return Array.from({ length: N - 1 }, (x, s) => {
        const t = (s + 1) / N
        const b0 = (1 - t) * (1 - t)
        const b1 = 2 * t * (1 - t) * wt
        const b2 = t * t
        const d = b0 + b1 + b2
        return add([(P0[0] * b0 + C[0] * b1 + P2[0] * b2) / d, (P0[1] * b0 + C[1] * b1 + P2[1] * b2) / d, (P0[2] * b0 + C[2] * b1 + P2[2] * b2) / d])
      })
    }
    for (const [v, cs] of corners) {
      const ring = []
      let c = cs[0]
      let ok = true
      let guard = 0
      while (guard <= cs.length) {
        guard++
        ring.push(c)
        const f = F[c[0]]
        const prv = f[(c[1] + f.length - 1) % f.length]
        const nx = he.get(v + '>' + prv)
        if (!nx) {
          ok = false
          break
        }
        if (nx[0] === ring[0][0] && nx[1] === ring[0][1]) break
        c = nx
      }
      const k = ring.length
      if (!ok || k !== cs.length) continue
      const E = ring.map(([fi, i]) => F[fi][(i + F[fi].length - 1) % F[fi].length])
      const J = []
      E.forEach((o, j) => {
        if (B.has(ekey(v, o))) J.push(j)
      })
      const m = J.length
      if (!m) continue
      if (m === 1) {
        const j = J[0]
        const uE = dirTo(v, E[j])
        const slide = o => {
          const u = dirTo(v, o)
          const sn = VX.len(VX.cross(u, uE))
          return add(VX.add(V[v], VX.mul(u, Math.min(w / Math.max(sn, 0.08), lenE(v, o) * 0.49))))
        }
        const A = slide(E[(j + 1) % k])
        const Bv = slide(E[(j - 1 + k) % k])
        rep.set(ck(ring[(j + 1) % k]), [A])
        rep.set(ck(ring[j]), [Bv])
        const mid = curve(A, Bv, V[v])
        prof.set(v + '|' + ekey(v, E[j]), { a1: A, a2: Bv, mid })
        if (k === 3) rep.set(ck(ring[(j + 2) % k]), [Bv, ...mid.slice().reverse(), A])
        else {
          rep.set(ck(ring[(j + 2) % k]), [v, A])
          rep.set(ck(ring[(j - 1 + k) % k]), [Bv, v])
          caps.push([A, v, Bv, ...mid.slice().reverse()])
        }
        continue
      }
      const sec = new Map()
      const P = J.map((j0, t) => {
        const j1 = J[(t + 1) % m]
        const cl = []
        let q = (j0 + 1) % k
        let g2 = 0
        while (g2 <= k) {
          g2++
          cl.push(q)
          if (q === j1) break
          q = (q + 1) % k
        }
        const u1 = dirTo(v, E[j0])
        const u2 = dirTo(v, E[j1])
        let pos
        if (cl.length === 1) {
          let bis = VX.add(u1, u2)
          if (VX.len(bis) < 1e-4) {
            const fi = ring[cl[0]][0]
            bis = VX.cross(polyNormal(V, F[fi]), u1)
            if (VX.dot(bis, VX.sub(VX.avg(F[fi].map(x => V[x])), V[v])) < 0) bis = VX.mul(bis, -1)
          }
          bis = VX.unit(bis)
          const ch = Math.max(0, VX.dot(bis, u1))
          const sh = Math.sqrt(Math.max(0, 1 - ch * ch))
          const d = Math.min(w / Math.max(sh, 0.08), Math.min(lenE(v, E[j0]), lenE(v, E[j1])) * 0.49 / Math.max(ch, 0.08))
          pos = VX.add(V[v], VX.mul(bis, d))
        } else {
          const inner = cl.slice(0, -1).map(x => E[x])
          const mo = inner[Math.floor((inner.length - 1) / 2)]
          const um = dirTo(v, mo)
          const s1 = Math.max(0.08, VX.len(VX.cross(um, u1)))
          const s2 = Math.max(0.08, VX.len(VX.cross(um, u2)))
          pos = VX.add(V[v], VX.mul(um, Math.min((w / s1 + w / s2) / 2, lenE(v, mo) * 0.49)))
        }
        const id = add(pos)
        for (const x of cl) {
          rep.set(ck(ring[x]), [id])
          sec.set(x, id)
        }
        return id
      })
      const crossing = J.map(j => {
        const a1 = sec.get((j + 1) % k)
        const a2 = sec.get(j)
        return { j, a1, a2 }
      })
      if (m === 2) {
        const c0 = crossing[0]
        const mid = curve(c0.a1, c0.a2, V[v])
        prof.set(v + '|' + ekey(v, E[c0.j]), { a1: c0.a1, a2: c0.a2, mid })
        const c1 = crossing[1]
        prof.set(v + '|' + ekey(v, E[c1.j]), { a1: c1.a1, a2: c1.a2, mid: mid.slice().reverse() })
        continue
      }
      for (const cr of crossing) {
        const uE = dirTo(v, E[cr.j])
        const t = (VX.dot(VX.sub(out[cr.a1], V[v]), uE) + VX.dot(VX.sub(out[cr.a2], V[v]), uE)) / 2
        cr.mid = curve(cr.a1, cr.a2, VX.add(V[v], VX.mul(uE, t)))
        prof.set(v + '|' + ekey(v, E[cr.j]), { a1: cr.a1, a2: cr.a2, mid: cr.mid })
      }
      const cap = []
      P.forEach((id, t) => {
        cap.push(id)
        cap.push(...crossing[(t + 1) % m].mid.slice().reverse())
      })
      if (N <= 1) caps.push(cap)
      else {
        const Q = VX.avg(cap.map(x => out[x]))
        const ctr = add(VX.add(Q, VX.mul(VX.sub(V[v], Q), 0.29)))
        cap.forEach((x, i) => caps.push([ctr, x, cap[(i + 1) % cap.length]]))
      }
    }
    const faces = F.map((f, fi) => [].concat(...f.map((a, i) => rep.get(fi + ':' + i) || [a])))
    const fresh = []
    for (const kk of B) {
      const ab = kk.split(':').map(Number)
      const a = ab[0]
      const b = ab[1]
      const pa = prof.get(a + '|' + kk)
      const pb = prof.get(b + '|' + kk)
      const fa = he.get(a + '>' + b)
      const fb = he.get(b + '>' + a)
      const La = pa && F[fa[0]] ? [pa.a1, ...pa.mid, pa.a2] : Array(N + 1).fill(a)
      const Lb = pb ? [pb.a2, ...pb.mid.slice().reverse(), pb.a1] : Array(N + 1).fill(b)
      if (La.length !== N + 1 || Lb.length !== N + 1) continue
      Array.from({ length: N }).forEach((x, s) => fresh.push([Lb[s], La[s], La[s + 1], Lb[s + 1]]))
    }
    const res = cleanGeo({ v: out, f: faces.concat(fresh, caps) })
    res.v = res.v.map(p => [r4(p[0] / (S[0] || 1)), r4(p[1] / (S[1] || 1)), r4(p[2] / (S[2] || 1))])
    res.n = fresh.length
    return res
  }
  function quadGrid (P, N, U, I, nx, ny, fn, flip) {
    const base = P.length / 3
    let j = 0
    while (j <= ny) {
      let i = 0
      while (i <= nx) {
        const v = fn(i / nx, j / ny)
        P.push(v[0], v[1], v[2])
        N.push(v[3], v[4], v[5])
        U.push(i / nx, 1 - j / ny)
        i++
      }
      j++
    }
    j = 0
    while (j < ny) {
      let i = 0
      while (i < nx) {
        const a = base + j * (nx + 1) + i
        const b = a + 1
        const c = a + nx + 1
        const d = c + 1
        if (flip) I.push(a, b, c, b, d, c)
        else I.push(a, c, b, b, c, d)
        i++
      }
      j++
    }
  }
  const GEO = {
    cube () {
      const P = []
      const N = []
      const U = []
      const I = []
      const F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
      for (const f of F) {
        const u0 = U.length
        const ux = f[1] !== 0 ? [1, 0, 0] : [0, 1, 0]
        const ax = [f[1] * ux[2] - f[2] * ux[1], f[2] * ux[0] - f[0] * ux[2], f[0] * ux[1] - f[1] * ux[0]]
        quadGrid(P, N, U, I, 1, 1, (u, v) => {
          const a = u - 0.5
          const b = v - 0.5
          return [f[0] * 0.5 + ax[0] * a + ux[0] * b, f[1] * 0.5 + ax[1] * a + ux[1] * b, f[2] * 0.5 + ax[2] * a + ux[2] * b, f[0], f[1], f[2]]
        })
        U.slice(u0).forEach((v, k) => {
          U[u0 + k] = 1 - v
        })
      }
      return build(P, N, U, I)
    },
    plane () {
      const P = []
      const N = []
      const U = []
      const I = []
      quadGrid(P, N, U, I, 1, 1, (u, v) => [u - 0.5, 0, v - 0.5, 0, 1, 0])
      return build(P, N, U, I)
    },
    sphere (longitudes = 28, latitudes = 16) {
      const P = []
      const N = []
      const U = []
      const I = []
      quadGrid(P, N, U, I, longitudes, latitudes, (u, v) => {
        const th = u * Math.PI * 2
        const ph = v * Math.PI
        const x = Math.sin(ph) * Math.cos(th)
        const y = Math.cos(ph)
        const z = Math.sin(ph) * Math.sin(th)
        return [x * 0.5, y * 0.5, z * 0.5, x, y, z]
      }, true)
      return build(P, N, U, I)
    },
    cylinder () {
      const P = []
      const N = []
      const U = []
      const I = []
      quadGrid(P, N, U, I, 28, 1, (u, v) => {
        const th = u * Math.PI * 2
        return [Math.cos(th) * 0.5, 0.5 - v, Math.sin(th) * 0.5, Math.cos(th), 0, Math.sin(th)]
      }, true)
      cap(P, N, U, I, 0.5, 1, 28, 0.5)
      cap(P, N, U, I, -0.5, -1, 28, 0.5)
      return build(P, N, U, I)
    },
    cone () {
      const P = []
      const N = []
      const U = []
      const I = []
      const k = 1 / Math.hypot(1, 0.5)
      quadGrid(P, N, U, I, 28, 1, (u, v) => {
        const th = u * Math.PI * 2
        const r = 0.5 * v
        return [Math.cos(th) * r, 0.5 - v, Math.sin(th) * r, Math.cos(th) * k, 0.5 * k, Math.sin(th) * k]
      }, true)
      cap(P, N, U, I, -0.5, -1, 28, 0.5)
      return build(P, N, U, I)
    },
    torus () {
      const P = []
      const N = []
      const U = []
      const I = []
      quadGrid(P, N, U, I, 32, 14, (u, v) => {
        const a = u * Math.PI * 2
        const b = v * Math.PI * 2
        const R = 0.35
        const r = 0.15
        const nx = Math.cos(b) * Math.cos(a)
        const ny = Math.sin(b)
        const nz = Math.cos(b) * Math.sin(a)
        return [(R + r * Math.cos(b)) * Math.cos(a), r * ny, (R + r * Math.cos(b)) * Math.sin(a), nx, ny, nz]
      })
      return build(P, N, U, I)
    }
  }
  function cap (P, N, U, I, y, ny, seg, r) {
    const c = P.length / 3
    P.push(0, y, 0)
    N.push(0, ny, 0)
    U.push(0.5, 0.5)
    let i = 0
    while (i <= seg) {
      const th = i / seg * Math.PI * 2
      P.push(Math.cos(th) * r, y, Math.sin(th) * r)
      N.push(0, ny, 0)
      U.push(0.5 + Math.cos(th) * 0.5, 0.5 + Math.sin(th) * 0.5)
      i++
    }
    i = 0
    while (i < seg) {
      if (ny > 0) I.push(c, c + 2 + i, c + 1 + i)
      else I.push(c, c + 1 + i, c + 2 + i)
      i++
    }
  }
  function parseOBJ (txt, opts) {
    const o = opts || {}
    const real = !!o.real
    const k0 = Number(o.escala) || 1
    const off = o.off || [0, 0, 0]
    const tv = q => o.zup ? [q[0] * k0 + off[0], q[2] * k0 + off[1], -q[1] * k0 + off[2]] : [q[0] * k0 + off[0], q[1] * k0 + off[1], q[2] * k0 + off[2]]
    const tn0 = q => o.zup ? [q[0], q[2], -q[1]] : q
    const v = []
    const vt = []
    const vn = []
    const p = []
    const n = []
    const uv = []
    const own = []
    const mt = []
    let cur = ''
    let agree = 0
    for (const raw of String(txt || '').split('\n')) {
      const ln = raw.trim()
      if (!ln || ln[0] === '#') continue
      const t = ln.split(/\s+/)
      if (t[0] === 'v') v.push(tv([+t[1], +t[2], +t[3]]))
      else if (t[0] === 'vt') vt.push([+t[1], +t[2]])
      else if (t[0] === 'vn') vn.push(tn0([+t[1], +t[2], +t[3]]))
      else if (t[0] === 'usemtl') cur = t.slice(1).join(' ')
      else if (t[0] === 'f') {
        const f = t.slice(1).map(s => s.split('/').map(x => x ? parseInt(x, 10) : 0))
        let k = 1
        while (k < f.length - 1) {
          const tri = [f[0], f[k], f[k + 1]]
          const pts = tri.map(q => v[q[0] > 0 ? q[0] - 1 : v.length + q[0]] || [0, 0, 0])
          const ex = [pts[1][0] - pts[0][0], pts[1][1] - pts[0][1], pts[1][2] - pts[0][2]]
          const ey = [pts[2][0] - pts[0][0], pts[2][1] - pts[0][1], pts[2][2] - pts[0][2]]
          const fn = [ex[1] * ey[2] - ex[2] * ey[1], ex[2] * ey[0] - ex[0] * ey[2], ex[0] * ey[1] - ex[1] * ey[0]]
          const fl = Math.hypot(fn[0], fn[1], fn[2]) || 1
          tri.forEach((q, j) => {
            p.push(pts[j][0], pts[j][1], pts[j][2])
            const tn = q[2] ? vn[q[2] > 0 ? q[2] - 1 : vn.length + q[2]] : null
            if (tn) {
              n.push(tn[0], tn[1], tn[2])
              agree += Math.sign(tn[0] * fn[0] + tn[1] * fn[1] + tn[2] * fn[2])
            } else n.push(fn[0] / fl, fn[1] / fl, fn[2] / fl)
            own.push(!tn)
            const tt = q[1] ? vt[q[1] > 0 ? q[1] - 1 : vt.length + q[1]] : null
            uv.push(tt ? tt[0] : 0, tt ? tt[1] : 0)
          })
          mt.push(cur)
          k++
        }
      }
    }
    let flip = agree < 0
    if (!agree && p.length) {
      const lo = [Infinity, Infinity, Infinity]
      const hi = [-Infinity, -Infinity, -Infinity]
      let k = 0
      while (k < p.length) {
        lo[k % 3] = Math.min(lo[k % 3], p[k])
        hi[k % 3] = Math.max(hi[k % 3], p[k])
        k++
      }
      const c = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2]
      let vol = 0
      k = 0
      while (k + 8 < p.length) {
        const a = [p[k] - c[0], p[k + 1] - c[1], p[k + 2] - c[2]]
        const b = [p[k + 3] - c[0], p[k + 4] - c[1], p[k + 5] - c[2]]
        const d = [p[k + 6] - c[0], p[k + 7] - c[1], p[k + 8] - c[2]]
        vol += a[0] * (b[1] * d[2] - b[2] * d[1]) - a[1] * (b[0] * d[2] - b[2] * d[0]) + a[2] * (b[0] * d[1] - b[1] * d[0])
        k += 9
      }
      flip = vol < 0
    }
    if (flip) {
      const swap = (arr, w, i, j) => {
        let q = 0
        while (q < w) {
          const tmp = arr[i * w + q]
          arr[i * w + q] = arr[j * w + q]
          arr[j * w + q] = tmp
          q++
        }
      }
      let k = 0
      while (k < own.length) {
        swap(p, 3, k + 1, k + 2)
        swap(n, 3, k + 1, k + 2)
        swap(uv, 2, k + 1, k + 2)
        const o1 = own[k + 1]
        own[k + 1] = own[k + 2]
        own[k + 2] = o1
        k += 3
      }
      k = 0
      while (k < own.length) {
        if (own[k]) {
          n[k * 3] = -n[k * 3]
          n[k * 3 + 1] = -n[k * 3 + 1]
          n[k * 3 + 2] = -n[k * 3 + 2]
        }
        k++
      }
    }
    if (!p.length) return GEO.cube()
    const mats = Array.from(new Set(mt))
    let groups = null
    let P2 = p
    let N2 = n
    let U2 = uv
    if (mats.length > 1 || (mats.length === 1 && mats[0])) {
      P2 = []
      N2 = []
      U2 = []
      groups = []
      for (const name of mats) {
        const start = P2.length / 3
        mt.forEach((m, ti) => {
          if (m !== name) return
          P2.push(...p.slice(ti * 9, ti * 9 + 9))
          N2.push(...n.slice(ti * 9, ti * 9 + 9))
          U2.push(...uv.slice(ti * 6, ti * 6 + 6))
        })
        groups.push({ mat: name, start, count: P2.length / 3 - start })
      }
    }
    const g = finish(new Float32Array(P2), new Float32Array(N2), new Float32Array(U2))
    g.groups = groups
    g.real = real
    if (real) return g
    const size = Math.max(g.max[0] - g.min[0], g.max[1] - g.min[1], g.max[2] - g.min[2]) || 1
    const cx = (g.max[0] + g.min[0]) / 2
    const cy = (g.max[1] + g.min[1]) / 2
    const cz = (g.max[2] + g.min[2]) / 2
    let k = 0
    while (k < g.count) {
      g.p[k * 3] = (g.p[k * 3] - cx) / size
      g.p[k * 3 + 1] = (g.p[k * 3 + 1] - cy) / size
      g.p[k * 3 + 2] = (g.p[k * 3 + 2] - cz) / size
      k++
    }
    for (const j of [0, 1, 2]) {
      g.min[j] = (g.min[j] - [cx, cy, cz][j]) / size
      g.max[j] = (g.max[j] - [cx, cy, cz][j]) / size
    }
    return g
  }

  const VS = `attribute vec3 aP;
attribute vec3 aN;
attribute vec3 aS;
attribute vec2 aU;
attribute vec3 aF;
attribute vec2 aL;
attribute vec4 aI0;
attribute vec4 aI1;
attribute vec4 aI2;
attribute vec4 aI3;
attribute vec4 aIC;
attribute vec4 aVC;
uniform float uInst;
uniform vec4 uVen;
uniform vec4 uRetro;
varying vec3 vAf;
varying vec3 vIC;
varying vec2 vLM;
uniform mat4 uM;
uniform mat4 uV;
uniform mat4 uP;
uniform float uO;
uniform float uTM;
uniform vec3 uSc;
uniform float uTS;
uniform vec2 uRep;
uniform float uRot;
uniform vec4 uBal;
uniform vec2 uPeixe;
varying vec3 vN;
varying vec3 vW;
varying vec2 vU;
varying vec3 vG;
vec2 boxUV(vec3 p, vec3 n, vec3 s, float off) {
  vec3 a = abs(n);
  if (a.x >= a.y && a.x >= a.z) return vec2((off - p.z * sign(n.x)) * s.z, (p.y + off) * s.y);
  if (a.y >= a.z) return vec2((p.x + off) * s.x, (off - p.z * sign(n.y)) * s.z);
  return vec2((off + p.x * sign(n.z)) * s.x, (p.y + off) * s.y);
}
void main() {
  mat4 Mm = uM;
  float oo = uO;
  vIC = vec3(1.0);
  if (uInst > 0.5) {
    Mm = mat4(aI0, aI1, aI2, aI3);
    oo = aIC.w * uO;
    vIC = aIC.rgb;
  }
  vIC *= aVC.rgb;
  vec3 pos = aP;
  float cauda = clamp(pos.z + 0.08, 0.0, 0.6);
  pos.x += sin(uPeixe.y * 11.0 + dot(Mm[3].xz, vec2(1.7, 2.1)) - pos.z * 8.0) * cauda * cauda * uPeixe.x;
  vec4 w = Mm * vec4(pos, 1.0);
  vec3 sn = normalize(mat3(Mm) * aS);
  w.xyz += sn * oo;
  if (uBal.x > 0.0) {
    float hb = uBal.w < 0.0 ? aU.x : clamp((aP.y - uBal.z) * uBal.w, 0.0, 1.0);
    float kb = hb * hb * uBal.x * (1.0 + uVen.z * 1.4);
    vec3 o = uBal.w < 0.0 ? w.xyz : Mm[3].xyz;
    if (uBal.w < 0.0) kb *= min(uVen.z * 2.0, 1.0);
    float tv = uBal.y * (1.0 + uVen.z * 0.8);
    w.x += (sin(tv * 1.5 + o.x * 0.9 + o.z * 0.6 + hb * 1.7) * 0.8 + sin(tv * 2.7 + o.z * 1.3) * 0.2) * kb;
    w.z += (cos(tv * 1.2 + o.z * 0.8 + o.x * 0.5 + hb * 1.3) * 0.6 + cos(tv * 2.3 + o.x * 1.1) * 0.15) * kb;
    if (uVen.z > 0.001) {
      float gv = 0.6 + 0.3 * sin(uVen.w * 1.3 + o.x * 0.11 + o.z * 0.07) + 0.2 * sin(uVen.w * 3.1 + o.x * 0.5 + o.z * 0.3);
      w.xz += uVen.xy * uVen.z * gv * hb * hb * uBal.x * 2.2 * max(length(Mm[1].xyz), 0.5);
    }
  }
  vW = w.xyz;
  vN = normalize(mat3(Mm) * aN);
  vG = normalize(mat3(Mm) * aF);
  vLM = aL;
  if (uTM > 2.5) vU = aU * uRep;
  else if (uTM > 1.5) vU = boxUV(w.xyz, normalize(mat3(Mm) * aF), vec3(1.0), 0.0) / uTS;
  else if (uTM > 0.5) vU = boxUV(aP, aF, uSc, 0.5) / uTS;
  else vU = aU;
  if (uRot > 0.5) vU = vec2(vU.y, -vU.x);
  gl_Position = uP * uV * w;
  if (uRetro.x > 0.5 && gl_Position.w > 0.0001) {
    vec2 gr = vec2(uRetro.z * uRetro.w, uRetro.z) * 0.5;
    gl_Position.xy = floor(gl_Position.xy / gl_Position.w * gr + 0.5) / gr * gl_Position.w;
  }
  vAf = vec3(vU * gl_Position.w, gl_Position.w);
}`
  const R3F = {}
  const PVS = `attribute vec3 aP;
attribute vec2 aO;
attribute vec4 aC;
attribute vec2 aS;
attribute vec3 aGiro;
uniform mat4 uV;
uniform mat4 uP;
uniform vec3 uAmb;
uniform vec3 uSunCol;
uniform vec4 uPL[8];
uniform vec3 uPC[8];
uniform vec4 uPD[8];
uniform vec4 uPK[8];
uniform float uFogD;
varying vec2 vO;
varying vec4 vC;
varying float vFog;
varying float vForma;
vec3 litAt(vec3 P) {
  vec3 l = uAmb * 0.2 + uSunCol * 0.12;
  for (int i = 0; i < 8; i++) {
    float att = 0.12;
    if (uPD[i].w < 1.5) {
      vec3 L = uPL[i].xyz - P;
      float dd = length(L);
      att = clamp(1.0 - dd / max(uPL[i].w, 0.0001), 0.0, 1.0);
      att *= att;
      if (uPD[i].w > 0.5) att *= smoothstep(uPK[i].x, uPK[i].y, dot(-L / max(dd, 0.0001), uPD[i].xyz)) * 1.8;
    }
    l += uPC[i] * att;
  }
  return l;
}
void main() {
  vec4 v = uV * vec4(aP, 1.0);
  if (aGiro.x > 0.5) {
    vec2 p = vec2(aO.x * (aGiro.x > 1.5 ? 0.48 : 0.8), aO.y) * aS.x * 0.5;
    float c = cos(aGiro.y), s = sin(aGiro.y);
    float q = cos(aGiro.z), h = sin(aGiro.z);
    vec3 d = vec3(p.x * c - p.y * q * s, p.y * h, p.x * s + p.y * q * c);
    v = uV * vec4(aP + d, 1.0);
  } else v.xy += aO * aS.x * 0.5;
  vForma = aGiro.x;
  gl_Position = uP * v;
  vO = aO;
  vec3 col = aC.rgb;
  if (aS.y > 0.5) col *= litAt(aP) * 1.5;
  vC = vec4(col, aC.a);
  vFog = uFogD > 0.0 ? 1.0 - exp(-uFogD * length(v.xyz)) : 0.0;
}`
  const PFS = `precision mediump float;
uniform vec3 uFogC;
uniform float uAdd;
varying vec2 vO;
varying vec4 vC;
varying float vFog;
varying float vForma;
void main() {
  float r = length(vO);
  if (r > 1.0) discard;
  float a = 1.0 - r;
  a = vForma > 0.5 ? 1.0 - smoothstep(0.84, 0.95, r) : a * a * (3.0 - 2.0 * a);
  if (uAdd > 0.5) gl_FragColor = vec4(vC.rgb, vC.a * a * (1.0 - vFog));
  else gl_FragColor = vec4(mix(vC.rgb, uFogC, vFog), vC.a * a);
}`
  const QVS = `attribute vec3 aP;
attribute vec2 aO;
uniform mat4 uV;
uniform mat4 uP;
uniform float uR;
uniform vec3 uAmb;
uniform vec3 uSunCol;
uniform vec4 uPL[8];
uniform vec3 uPC[8];
uniform vec4 uPD[8];
uniform vec4 uPK[8];
uniform float uFogD;
varying vec2 vO;
varying vec3 vL;
varying float vFog;
vec3 litAt(vec3 P) {
  vec3 l = uAmb * 0.9 + uSunCol * 0.4;
  for (int i = 0; i < 8; i++) {
    float att = 0.55;
    if (uPD[i].w < 1.5) {
      vec3 L = uPL[i].xyz - P;
      float dd = length(L);
      att = clamp(1.0 - dd / max(uPL[i].w, 0.0001), 0.0, 1.0);
      att *= att;
      if (uPD[i].w > 0.5) att *= smoothstep(uPK[i].x, uPK[i].y, dot(-L / max(dd, 0.0001), uPD[i].xyz)) * 1.6;
    }
    l += uPC[i] * att;
  }
  return l;
}
void main() {
  vec4 v = uV * vec4(aP, 1.0);
  v.xy += aO * uR;
  gl_Position = uP * v;
  vO = aO;
  vL = litAt(aP);
  vFog = uFogD > 0.0 ? 1.0 - exp(-uFogD * length(v.xyz)) : 0.0;
}`
  const QFS = `precision mediump float;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uFogC;
uniform float uGlow;
uniform float uA;
varying vec2 vO;
varying vec3 vL;
varying float vFog;
void main() {
  float d2 = dot(vO, vO);
  if (d2 > 1.0) discard;
  vec3 n = vec3(vO.x, vO.y, sqrt(1.0 - d2));
  vec3 kl = normalize(vec3(-0.4, 0.7, 0.6));
  float dif = 0.55 + 0.45 * max(dot(n, kl), 0.0);
  float spec = pow(max(dot(reflect(-kl, n), vec3(0.0, 0.0, 1.0)), 0.0), 28.0);
  float fr = pow(1.0 - n.z, 2.5);
  vec3 c = mix(uC1, uC2, fr * 0.75) * dif * min(vL, vec3(1.6)) + spec * 0.55 + uC1 * uGlow;
  gl_FragColor = vec4(mix(c, uFogC, vFog), uA);
}`
  const FLUIDO_VS = `attribute vec3 aP;
attribute vec3 aN;
uniform mat4 uV;
uniform mat4 uP;
varying vec3 vP;
varying vec3 vN;
void main() {
  vP = aP;
  vN = aN;
  gl_Position = uP * uV * vec4(aP, 1.0);
}`
  const FLUIDO_FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec3 uCam;
uniform vec3 uTom;
uniform vec3 uBorda;
uniform vec3 uCeu;
uniform vec3 uSol;
uniform vec3 uLuz;
uniform vec3 uFog;
uniform vec4 uK;
uniform vec4 uLamp[2];
uniform vec3 uLampCor[2];
uniform vec4 uLampDir[2];
varying vec3 vP;
varying vec3 vN;
void main() {
  if (uK.w > 0.5) {
    gl_FragColor = vec4(0.0);
    return;
  }
  vec3 V = normalize(uCam - vP);
  vec3 N = normalize(vN + vec3(0.0, 0.00001, 0.0));
  if (dot(N, V) < 0.0) N = -N;
  float topo = smoothstep(0.58, 0.93, N.y);
  N = normalize(N + vec3(cos(vP.x * 14.0 + vP.z * 7.0 - uK.y * 4.2), 0.0,
    cos(vP.z * 17.0 - vP.x * 5.0 + uK.y * 3.1)) * topo * 0.044);
  float ndv = clamp(dot(V, N), 0.0, 1.0);
  float f = 0.025 + 0.975 * pow(1.0 - ndv, 5.0);
  vec3 R = reflect(-V, N);
  vec3 ambiente = mix(uCeu * 0.48 + uBorda * 0.25, mix(uCeu, uBorda, 0.62), smoothstep(-0.35, 0.88, R.y));
  vec3 cor = mix(uTom * 0.76, ambiente, 0.23 + 0.67 * f);
  vec3 H = normalize(uSol + V + vec3(0.0, 0.0001, 0.0));
  float s = pow(clamp(dot(N, H), 0.0, 1.0), mix(26.0, 88.0, topo));
  cor += uLuz * s * (0.42 + 0.4 * f);
  for (int i = 0; i < 2; i++) {
    if (uLamp[i].w <= 0.0) continue;
    vec3 d = uLamp[i].xyz - vP;
    float dist = length(d);
    vec3 dir = d / max(0.0001, dist);
    float at = clamp(1.0 - dist / uLamp[i].w, 0.0, 1.0);
    if (uLampDir[i].w < 1.0) at *= smoothstep(uLampDir[i].w, (1.0 + uLampDir[i].w) * 0.5, dot(-dir, uLampDir[i].xyz));
    float brilho = pow(max(dot(N, normalize(dir + V + vec3(0.0, 0.0001, 0.0))), 0.0), 44.0);
    cor += uLampCor[i] * at * at * (0.13 + brilho * (0.72 + f * 0.28));
  }
  float fog = 1.0 - exp(-uK.z * length(uCam - vP));
  float alpha = uK.x >= 0.999 ? 1.0 : clamp(uK.x * (0.38 + 0.58 * f) + 0.20 * s, 0.0, 0.96);
  gl_FragColor = vec4(mix(cor, uFog, fog), alpha);
}`
  const tetsFluido = [[0, 1, 3, 7], [0, 3, 2, 7], [0, 2, 6, 7], [0, 6, 4, 7], [0, 4, 5, 7], [0, 5, 1, 7]]
  function malhaFluido (e, st, cache, raio) {
    const P = st.p
    const c = e.c.liquido
    const n = st.n
    const h = raio * (1.12 + 0.25 * Math.max(0, n - 650) / 1350)
    const alcance = 2.1 * raio / h
    const invAlcance2 = 1 / (alcance * alcance)
    const nivel = 0.30
    let x0 = Infinity, y0 = Infinity, z0 = Infinity
    let x1 = -Infinity, y1 = -Infinity, z1 = -Infinity
    let i = 0
    while (i < n * 3) {
      x0 = Math.min(x0, P[i])
      y0 = Math.min(y0, P[i + 1])
      z0 = Math.min(z0, P[i + 2])
      x1 = Math.max(x1, P[i])
      y1 = Math.max(y1, P[i + 1])
      z1 = Math.max(z1, P[i + 2])
      i += 3
    }
    const ox = Math.floor(x0 / h) - 4
    const oy = Math.floor(y0 / h) - 4
    const oz = Math.floor(z0 / h) - 4
    const nx = Math.ceil(x1 / h) - ox + 5
    const ny = Math.ceil(y1 / h) - oy + 5
    const nz = Math.ceil(z1 / h) - oz + 5
    const plano = nx * ny
    if (!Number.isSafeInteger(plano * nz) || nx <= 0 || ny <= 0 || nz <= 0) return 0
    const campo = new Map()
    const soma = (x, y, z, peso) => {
      const px = x / h - ox, py = y / h - oy, pz = z / h - oz
      const maxX = Math.floor(px + alcance), maxY = Math.floor(py + alcance), maxZ = Math.floor(pz + alcance)
      let iz = Math.ceil(pz - alcance)
      while (iz <= maxZ) {
        const dz = (iz - pz) ** 2
        let iy = Math.ceil(py - alcance)
        while (iy <= maxY) {
          const dyz = (iy - py) ** 2 + dz
          const linha = iy * nx + iz * plano
          let ix = Math.ceil(px - alcance)
          while (ix <= maxX) {
            const f = 1 - ((ix - px) ** 2 + dyz) * invAlcance2
            if (f > 0) {
              const k = linha + ix
              campo.set(k, (campo.get(k) || 0) + f * f * peso)
            }
            ix++
          }
          iy++
        }
        iz++
      }
    }
    const gotas = c.modo !== 'bloco' && st.idGota && Number(c.vazao || 60) >= 35 ? new Map() : null
    i = 0
    while (i < n) {
      const p = i * 3
      soma(P[p], P[p + 1], P[p + 2], 1)
      if (gotas && st.idGota[i]) gotas.set(st.idGota[i], p)
      i++
    }
    if (gotas) for (const [id, a] of gotas) {
      const b = gotas.get(id + 1)
      if (b === undefined) continue
      const dx = P[a] - P[b], dy = P[a + 1] - P[b + 1], dz = P[a + 2] - P[b + 2]
      const d2 = dx * dx + dy * dy + dz * dz
      if (d2 <= (raio * 1.8) ** 2 || d2 >= (raio * 5.1) ** 2) continue
      if (d2 < (raio * 3.6) ** 2) soma(P[b] + dx / 2, P[b + 1] + dy / 2, P[b + 2] + dz / 2, 0.66)
      else {
        soma(P[b] + dx / 3, P[b + 1] + dy / 3, P[b + 2] + dz / 3, 0.55)
        soma(P[a] - dx / 3, P[a + 1] - dy / 3, P[a + 2] - dz / 3, 0.55)
      }
    }
    const cantos = [0, 1, nx, nx + 1, plano, plano + 1, plano + nx, plano + nx + 1]
    const cubos = new Set()
    for (const [k, d] of campo) if (d >= nivel) for (const canto of cantos) cubos.add(k - canto)
    const reg = k => campo.get(k) || 0
    const dens = new Float32Array(8)
    const arestas = new Array(64)
    const inT = [], outT = []
    let pos = 0
    let k = 0, ix = 0, iy = 0, iz = 0
    if (!cache.buf) cache.buf = new Float32Array(Math.max(512, n * 144))
    const v = (a, b) => {
      const chave = a * 8 + b
      if (arestas[chave]) return arestas[chave]
      const f = (nivel - dens[a]) / (dens[b] - dens[a])
      const ia = k + cantos[a], ib = k + cantos[b]
      const g = d => (reg(ia - d) - reg(ia + d)) * (1 - f) + (reg(ib - d) - reg(ib + d)) * f
      const out = [(ix + ox + (a & 1) + ((b & 1) - (a & 1)) * f) * h,
        (iy + oy + (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * f) * h,
        (iz + oz + (a >> 2) + ((b >> 2) - (a >> 2)) * f) * h,
        g(1), g(nx), g(plano)]
      arestas[chave] = out
      return out
    }
    const tri = (a, b, c) => {
      if (pos + 18 > cache.buf.length) {
        const dados = new Float32Array(cache.buf.length * 2)
        dados.set(cache.buf)
        cache.buf = dados
      }
      cache.buf.set(a, pos)
      cache.buf.set(b, pos + 6)
      cache.buf.set(c, pos + 12)
      pos += 18
    }
    for (const chave of cubos) {
      k = chave
      let dentro = 0, j = 0
      while (j < 8) {
        dens[j] = reg(k + cantos[j])
        if (dens[j] >= nivel) dentro++
        j++
      }
      if (!dentro || dentro === 8) continue
      iz = Math.floor(k / plano)
      iy = Math.floor((k - iz * plano) / nx)
      ix = k - iz * plano - iy * nx
      arestas.fill(null)
      for (const tet of tetsFluido) {
        inT.length = outT.length = 0
        for (const a of tet) (dens[a] >= nivel ? inT : outT).push(a)
        if (!inT.length || !outT.length) continue
        if (inT.length === 1) tri(v(inT[0], outT[0]), v(inT[0], outT[1]), v(inT[0], outT[2]))
        else if (outT.length === 1) tri(v(inT[0], outT[0]), v(inT[1], outT[0]), v(inT[2], outT[0]))
        else {
          const a = v(inT[0], outT[0]), b = v(inT[0], outT[1]), c = v(inT[1], outT[1]), d = v(inT[1], outT[0])
          tri(a, b, c)
          tri(a, c, d)
        }
      }
    }
    return pos
  }
  const BVS = `attribute vec3 aP;
attribute vec3 aN;
uniform mat4 uM;
uniform mat4 uV;
uniform mat4 uP;
varying float vT;
varying float vE;
void main() {
  vec4 v = uV * uM * vec4(aP, 1.0);
  vec3 n = normalize((uV * uM * vec4(aN, 0.0)).xyz);
  vE = abs(dot(n, normalize(-v.xyz)));
  vT = -aP.z;
  gl_Position = uP * v;
}`
  const BFS = `precision mediump float;
uniform vec3 uCol;
uniform float uK;
varying float vT;
varying float vE;
void main() {
  float a = uK * pow(max(1.0 - vT, 0.0), 1.5) * pow(vE, 1.4);
  gl_FragColor = vec4(uCol * a, a);
}`
  const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const norm3 = a => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1
    return [a[0] / l, a[1] / l, a[2] / l]
  }
  let SOL_OV = null
  function lightDir (e, ents) {
    if (SOL_OV && SOL_OV.e === e) return SOL_OV.dir
    const lt = e.c.light || {}
    if (lt.alvo) {
      const t = ents.find(x => x.name === lt.alvo && x !== e)
      if (t) {
        const d = [(t.x || 0) - (e.x || 0), (t.y || 0) - (e.y || 0), (t.z || 0) - (e.z || 0)]
        if (Math.hypot(d[0], d[1], d[2]) > 0.0001) return norm3(d)
      }
    }
    const rx = (e.rx || 0) * Math.PI / 180
    const ry = (e.ry || 0) * Math.PI / 180
    return [-Math.sin(ry) * Math.cos(rx), Math.sin(rx), -Math.cos(ry) * Math.cos(rx)]
  }
  function luzTemRaios (e, o) {
    const l = e.c.light
    return l && Number(l.raios) > 0 && e.active !== false && !e.hide &&
      (!l.raiosNeblina || Number(o.scene.fog) > 0.001) && (!l.acendeNoite || (o.noite ?? 1) > 0.02)
  }
  function raiosNaTela (o, C) {
    const dados = new Float32Array(32)
    if (o.transparent) return { dados, n: 0 }
    const vp = M.mul(C.P, C.V)
    let n = 0
    for (const e of o.ents) {
      if (!luzTemRaios(e, o)) continue
      const l = e.c.light
      const dir = lightDir(e, o.ents)
      const p = l.tipo === 'sol' ? C.eye.map((v, i) => v - dir[i] * 200) : [e.x || 0, (e.y || 0) + (Number(l.alto) || 0), e.z || 0]
      const q = M.xf(vp, p[0], p[1], p[2], 1)
      if (q[3] <= 0.05) continue
      const u = q[0] / q[3] * 0.5 + 0.5
      const v = q[1] / q[3] * 0.5 + 0.5
      if (u < -0.5 || u > 1.5 || v < -0.5 || v > 1.5) continue
      const z = l.tipo === 'sol' ? 0.9999 : Math.max(0, Math.min(0.9999, q[2] / q[3] * 0.5 + 0.5))
      const cor = hex(l.raiosCor || l.color || '#ffe6af')
      const dens = Math.max(0.1, Math.min(1.5, Number(l.raiosDensidade) || 0.7))
      const dec = Math.max(0.05, Math.min(1, Number(l.raiosDecaimento) || 0.85))
      const forca = Math.min(3, Number(l.raios))
      dados.set([u, v, z, forca * dens, ...cor.map(x => x * dec), dens], n * 8)
      n++
      if (n === 4) break
    }
    return { dados, n }
  }
  const SVS = `attribute vec3 aP;
attribute vec2 aU;
attribute vec4 aI0;
attribute vec4 aI1;
attribute vec4 aI2;
attribute vec4 aI3;
uniform float uInst;
uniform mat4 uM;
uniform mat4 uVP;
varying vec3 vW;
varying vec2 vU;
void main() {
  vec4 w = (uInst > 0.5 ? mat4(aI0, aI1, aI2, aI3) : uM) * vec4(aP, 1.0);
  vW = w.xyz;
  vU = aU;
  gl_Position = uVP * w;
}`
  const SFS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec4 uLP;
uniform sampler2D uTex;
uniform float uUseTex;
uniform float uTile;
varying vec3 vW;
varying vec2 vU;
void main() {
  if (uUseTex > 0.5 && texture2D(uTex, vU * uTile).a < 0.4) discard;
  float d = uLP.w > 0.0 ? length(vW - uLP.xyz) / uLP.w : gl_FragCoord.z;
  d = clamp(d, 0.0, 0.99999);
  vec4 e = fract(d * vec4(1.0, 255.0, 65025.0, 16581375.0));
  e -= e.yzww * vec4(1.0 / 255.0, 1.0 / 255.0, 1.0 / 255.0, 0.0);
  gl_FragColor = e;
}`
  const LAGO_VS = `attribute vec3 aP;
uniform mat4 uM;
uniform mat4 uV;
uniform mat4 uP;
varying vec3 vPos;
void main() {
  vec4 p = uM * vec4(aP, 1.0);
  vPos = p.xyz;
  gl_Position = uP * uV * p;
}`
  const LAGO_FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uFundo;
uniform sampler2D uRef;
uniform vec4 uArea;
uniform vec4 uTela;
uniform vec4 uK;
uniform vec3 uCor;
uniform vec3 uCam;
uniform vec3 uCeu;
uniform vec3 uSol;
uniform vec3 uLuz;
uniform vec3 uControles;
varying vec3 vPos;
vec2 onda(vec2 p, vec2 dir, float freq, float vel, float peso) {
  return dir * cos(dot(p, dir) * freq - uTela.z * vel) * peso;
}
float fundo(vec2 uv) {
  vec4 d = texture2D(uFundo, clamp(uv, vec2(0.0), vec2(1.0)));
  return dot(d.rgb, vec3(1.0, 1.0 / 255.0, 1.0 / 65025.0)) * 24.0;
}
vec2 anelChuva(vec2 p) {
  vec2 q = p * 3.0;
  vec2 cel = floor(q - 0.5);
  vec2 n = vec2(0.0);
  for (int i = 0; i < 2; i++) {
    for (int j = 0; j < 2; j++) {
      vec2 id = cel + vec2(float(i), float(j));
      float a = fract(sin(dot(id, vec2(31.7, 79.9))) * 43758.5);
      float b = fract(sin(dot(id, vec2(63.1, 57.7))) * 34657.3);
      vec2 v = q - id - (vec2(a, b) - 0.5) * 0.65 - 0.5;
      float f = fract(uTela.z * (0.88 + a * 0.42) + b);
      float frente = length(v) - 0.42 * f;
      float faixa = sin(frente * 52.0) * (1.0 - smoothstep(0.0, 0.075, abs(frente)));
      n += v * inversesqrt(max(dot(v, v), 0.0001)) * faixa * (1.0 - f) * 0.05;
    }
  }
  return n;
}
void main() {
  vec3 V = normalize(uCam - vPos);
  vec2 p = vPos.xz;
  float e = length(uCam - vPos);
  vec2 macro = onda(p, vec2(0.94, 0.34), 2.0, 1.4, 0.120)
    + onda(p, vec2(-0.30, 0.95), 3.35, 1.75, 0.095)
    + onda(p, vec2(0.66, -0.75), 5.2, 2.05, 0.053);
  vec2 micro = onda(p, vec2(0.98, -0.19), 11.8, 3.0, 0.043)
    + onda(p, vec2(0.45, 0.89), 17.2, 3.7, 0.024);
  vec2 ond = (macro + micro * (1.0 - smoothstep(9.0, 35.0, e))) * uK.x;
  if (uK.z > 0.01 && e < 18.0) ond += anelChuva(p) * uK.z * (1.0 - smoothstep(5.0, 18.0, e));
  vec3 N = normalize(vec3(-ond.x, 1.0, -ond.y));
  if (V.y < 0.0) N = -N;
  float fresnel = 0.025 + 0.975 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0);
  vec2 uv = (vec2(vPos.x, -vPos.z) - uArea.xy) / uArea.zw;
  float h = uControles.x > 0.5 ? fundo(uv) : 4.0;
  float caminho = h / max(0.30, abs(V.y));
  float d = 1.0 - exp(-caminho * 0.48);
  vec3 rasa = mix(uCor * 1.12, mix(uCor, vec3(0.36, 0.54, 0.51), 0.32), 0.7);
  vec3 funda = uCor * vec3(0.47, 0.70, 0.87);
  vec3 agua = mix(rasa, funda, d) * (0.94 + ond.x * 0.24);
  vec2 tela = gl_FragCoord.xy * uTela.xy;
  vec2 refletida = tela + ond * 0.16 * smoothstep(0.06, 0.55, h);
  vec3 ceu = mix(uCeu * 0.73, uCeu * 1.25, clamp(reflect(-V, N).y, 0.0, 1.0));
  vec3 ref = ceu;
  if (uTela.w > 0.5) {
    vec2 limite = min(refletida, 1.0 - refletida);
    float vis = smoothstep(0.0, 0.04, min(limite.x, limite.y));
    ref = mix(ceu, texture2D(uRef, clamp(refletida, vec2(0.002), vec2(0.998))).rgb, vis);
  }
  float borda = smoothstep(0.0, 0.045, h) * (1.0 - smoothstep(0.08, 0.45, h));
  float espuma = 0.0;
  if (uControles.x > 0.5 && uControles.y > 0.0 && borda > 0.001 && e < 35.0) {
    vec2 dUV = vec2(0.17) / uArea.zw;
    float declive = abs(fundo(uv + vec2(dUV.x, 0.0)) - fundo(uv - vec2(dUV.x, 0.0)))
      + abs(fundo(uv + vec2(0.0, dUV.y)) - fundo(uv - vec2(0.0, dUV.y)));
    float fiapos = sin(p.x * 14.0 + p.y * 8.0 - uTela.z * 1.6 + sin(p.y * 12.0 + uTela.z) * 1.8)
      + sin(p.y * 19.0 - p.x * 4.0 + uTela.z * 0.35) * 0.55;
    espuma = uControles.y * borda * smoothstep(0.012, 0.064, declive) * smoothstep(-0.40, 0.85, fiapos) * (1.0 - smoothstep(12.0, 35.0, e));
  }
  float refl = uK.y * fresnel;
  float sol = pow(max(dot(N, normalize(uSol + V)), 0.0), mix(140.0, 18.0, uControles.z));
  float alpha = clamp(uK.w * (0.20 + d * 0.79) + refl * 0.72 + espuma * 0.64, 0.0, 0.98);
  vec3 col = mix(agua, ref, clamp(refl / max(alpha, 0.01), 0.0, 1.0));
  col = mix(col, vec3(0.83, 0.90, 0.87), espuma * 0.68) + uLuz * sol * (0.2 + fresnel * 0.35) * uK.w;
  gl_FragColor = vec4(col, alpha);
}`

  function lagoMaterial (m) {
    return m.aguaSuperficie === true && m.shape === 'plane' && !m.tex && !m.texViva && !m.naCamera && (m.alpha === undefined || m.alpha > 0)
  }

  const AGUA_GLSL = `uniform vec4 uAg;
uniform vec3 uAgS;
uniform vec3 uAgL;
uniform vec3 uAgR;
uniform vec3 uAgF;
uniform vec4 uAgK;
uniform vec4 uAgO;
uniform vec3 uAgCam;
float agH(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float agRuido(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(agH(i), agH(i + vec2(1.0, 0.0)), f.x), mix(agH(i + vec2(0.0, 1.0)), agH(i + vec2(1.0, 1.0)), f.x), f.y);
}
float agVor(vec2 p, float t) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float d1 = 8.0;
  float d2 = 8.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      vec2 o = vec2(agH(i + g), agH(i + g + 19.19));
      o = 0.5 + 0.42 * sin(t + 6.2831853 * o);
      vec2 rr = g + o - f;
      float d = dot(rr, rr);
      if (d < d1) {
        d2 = d1;
        d1 = d;
      } else if (d < d2) d2 = d;
    }
  }
  return sqrt(d2) - sqrt(d1);
}
float agCausticas(vec2 q, float t) {
  vec2 p = q * uAgK.y;
  vec2 w = vec2(agRuido(p * 0.7 + t * 0.15), agRuido(p * 0.7 - t * 0.12 + 5.0)) * 0.6;
  float a = agVor(p + w, t * 0.9);
  float b = agVor(p * 1.63 + 3.1 - w * 0.5, t * 1.17 + 2.0);
  float ca = 1.0 - smoothstep(0.0, 0.2, a);
  float cb = 1.0 - smoothstep(0.0, 0.16, b);
  return ca * ca * 0.95 + cb * cb * 0.55;
}
float agFeixe(vec2 q, float t) {
  float a = agRuido(q * 0.24 + vec2(t * 0.05, t * 0.03));
  float b = agRuido(q * 0.58 - vec2(t * 0.04, -t * 0.06) + 7.3);
  float v = a * 0.62 + b * 0.38;
  return smoothstep(0.47, 0.82, v);
}
float agIGN(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}
vec3 agJoelho(vec3 c) {
  vec3 hi = max(c - 0.78, 0.0);
  return min(c, 0.78) + 0.22 * (1.0 - exp(-hi * 3.5));
}
float agOnda(vec2 p, float t) {
  float k = uAgO.x;
  return (sin(p.x * 0.55 + t * 0.9) * 0.16 + sin(p.y * 0.8 - t * 0.75) * 0.12 + sin((p.x * 0.7 + p.y) * 1.6 + t * 1.5) * 0.05 + (agRuido(p * 1.1 + vec2(t * 0.25, -t * 0.2)) - 0.5) * 0.05) * k;
}
vec3 agOndaN(vec2 p, float t) {
  float e = 0.08;
  float h0 = agOnda(p, t);
  float hx = agOnda(p + vec2(e, 0.0), t);
  float hz = agOnda(p + vec2(0.0, e), t);
  return normalize(vec3(-(hx - h0) / e, 1.0, -(hz - h0) / e));
}
vec3 agCor(vec3 rd, float hCam) {
  float up = clamp(rd.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 c = mix(uAgF, uAgR, smoothstep(0.15, 0.95, up));
  float s = max(dot(rd, uAgS), 0.0);
  c += uAgL * uAgR * pow(s, 6.0) * 0.35;
  return c * exp(-max(hCam, 0.0) * uAgK.w * 0.45);
}
vec3 agRaios(vec3 ro, vec3 rd, float dist, float dith) {
  float D = min(dist, 1.7 / max(uAg.w, 0.002));
  float passo = D / 24.0;
  float acc = 0.0;
  for (int i = 0; i < 24; i++) {
    float tt = passo * (float(i) + dith);
    vec3 p = ro + rd * tt;
    float h = uAg.y - p.y;
    if (h > 0.0) {
      vec2 q = p.xz + uAgS.xz / max(uAgS.y, 0.25) * h;
      acc += agFeixe(q, uAg.z) * exp(-h * uAgK.w) * exp(-tt * uAg.w * 0.85) * passo;
    }
  }
  float mu = dot(rd, uAgS);
  float g = 0.72;
  float hg = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5);
  return uAgL * acc * (0.02 + hg * 0.05) * uAgK.z;
}
float agCaminho(vec3 ro, vec3 p) {
  float n = uAg.y;
  vec3 d = p - ro;
  float L = length(d);
  bool ca = ro.y < n;
  bool cp = p.y < n;
  if (ca && cp) return L;
  if (!ca && !cp) return 0.0;
  float f = (n - ro.y) / (p.y - ro.y);
  return ca ? L * f : L * (1.0 - f);
}
vec3 agNevoa(vec3 c, vec3 ro, vec3 p, float dith) {
  float L = agCaminho(ro, p);
  if (L <= 0.0) return c;
  vec3 rd = normalize(p - ro);
  vec3 sg = vec3(1.9, 1.0, 0.72) * uAg.w;
  vec3 T = exp(-sg * L);
  c = c * T + agCor(rd, uAg.y - ro.y) * (1.0 - T);
  if (ro.y < uAg.y) c += agRaios(ro, rd, L, dith);
  return c;
}
`
  const FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec3 uCol;
uniform sampler2D uTex;
uniform float uUseTex;
uniform float uTile;
uniform float uBump;
uniform vec2 uTexel;
uniform sampler2D uNrm;
uniform float uNrmOn;
uniform float uToon;
uniform float uLine;
uniform vec3 uInk;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uAmb;
uniform vec4 uPL[8];
uniform vec3 uPC[8];
uniform vec4 uPD[8];
uniform vec4 uPK[8];
uniform float uGlow;
uniform float uSemLuz;
uniform float uAlpha;
uniform float uTexA;
uniform vec3 uFogC;
uniform float uFogD;
uniform vec3 uCam;
#ifdef SOMBRAHW
uniform highp sampler2DShadow uSS;
uniform highp sampler2DShadow uSS0;
#else
uniform sampler2D uSS;
uniform sampler2D uSS0;
#endif
uniform float uCob;
uniform mat4 uSM;
uniform mat4 uSM0;
uniform float uSI;
uniform vec4 uSK;
uniform float uSN;
uniform sampler2D uLMt;
uniform float uLMon;
uniform float uHDR;
uniform float uSQ;
uniform float uSZ[8];
uniform vec4 uPBR;
uniform vec3 uEnvTop;
uniform float uTer;
__TERU__
uniform vec3 uTC[4];
uniform vec4 uTU;
uniform vec4 uTT;
uniform float uTN;
uniform vec4 uMol;
uniform vec4 uRK;
uniform mat4 uRMM;
uniform sampler2D uRM;
uniform float uMolhaObj;
#ifdef LUZES
uniform highp sampler2DArray uCL;
uniform vec4 uCLP;
uniform float uCLY;
#endif
${AGUA_GLSL}
varying vec2 vLM;
__CUBOS__
uniform vec4 uSP[8];
uniform vec3 uLuzC;
uniform float uPlano;
uniform float uAfim;
varying vec3 vAf;
uniform sampler2D uRefT;
uniform vec4 uRefl;
uniform vec4 uRefRes;
uniform vec4 uClipP;
uniform float uClipOn;
uniform float uNFx;
varying vec3 vIC;
varying vec3 vN;
varying vec3 vW;
varying vec2 vU;
varying vec3 vG;
float band(float d) {
  return d > 0.62 ? 1.0 : d > 0.25 ? 0.62 : 0.3;
}
float ggx(float nh, float r) {
  float a = r * r;
  float a2 = a * a;
  float d = nh * nh * (a2 - 1.0) + 1.0;
  return a2 / max(3.14159 * d * d, 0.0001);
}
float smithG(float nv, float nl, float r) {
  float k = (r + 1.0) * (r + 1.0) / 8.0;
  return (nv / (nv * (1.0 - k) + k)) * (nl / (nl * (1.0 - k) + k));
}
vec3 fres(float c, vec3 f0) {
  return f0 + (1.0 - f0) * pow(1.0 - c, 5.0);
}
float unpackD(vec4 c) {
  return dot(c, vec4(1.0, 1.0 / 255.0, 1.0 / 65025.0, 1.0 / 16581375.0));
}
#ifdef SOMBRAHW
float sunTap(highp sampler2DShadow sm, vec3 c, float bias, float soft) {
  float r = uSK.x * (0.25 + soft * 2.15);
  float z = c.z - bias;
  if (uSQ < 0.5) {
    float p = texture(sm, vec3(c.xy + vec2(-r, -r) * 0.7, z)) + texture(sm, vec3(c.xy + vec2(r, -r) * 0.7, z));
    return (p + texture(sm, vec3(c.xy + vec2(-r, r) * 0.7, z)) + texture(sm, vec3(c.xy + vec2(r, r) * 0.7, z))) * 0.25;
  }
  float s = 0.0;
  for (int x = -1; x <= 1; x++) {
    for (int y = -1; y <= 1; y++) s += texture(sm, vec3(c.xy + vec2(float(x), float(y)) * r, z));
  }
  return s / 9.0;
}
#else
float sunBil(sampler2D sm, vec2 uv, float z) {
  vec2 t = uv / uSK.x - 0.5;
  vec2 f = fract(t);
  vec2 b = (floor(t) + 0.5) * uSK.x;
  float a = z > unpackD(texture2D(sm, b)) ? 0.0 : 1.0;
  float a1 = z > unpackD(texture2D(sm, b + vec2(uSK.x, 0.0))) ? 0.0 : 1.0;
  float a2 = z > unpackD(texture2D(sm, b + vec2(0.0, uSK.x))) ? 0.0 : 1.0;
  float a3 = z > unpackD(texture2D(sm, b + vec2(uSK.x))) ? 0.0 : 1.0;
  return mix(mix(a, a1, f.x), mix(a2, a3, f.x), f.y);
}
float sunTap(sampler2D sm, vec3 c, float bias, float soft) {
  float s = 0.0;
  float r = uSK.x * (0.25 + soft * 2.15);
  for (int x = -1; x <= 1; x++) {
    for (int y = -1; y <= 1; y++) {
      vec2 q = c.xy + vec2(float(x), float(y)) * r;
      if (uSQ > 1.5) s += sunBil(sm, q, c.z - bias);
      else s += c.z - bias > unpackD(texture2D(sm, q)) ? 0.0 : 1.0;
    }
  }
  return s / 9.0;
}
#endif
float sunShadow(vec3 w, vec3 G, float nl, float soft) {
  float off = (0.6 + 1.6 * (1.0 - nl)) * (0.6 + soft * 1.15);
  float perto = 1.0;
  float k = 1.0;
  if (uSN > 1.5) {
    vec4 q0 = uSM0 * vec4(w + G * uSK.z * off, 1.0);
    vec3 c0 = q0.xyz / q0.w * 0.5 + 0.5;
    float e0 = max(abs(c0.x * 2.0 - 1.0), abs(c0.y * 2.0 - 1.0));
    if (e0 < 1.0 && c0.z <= 1.0) {
      perto = sunTap(uSS0, c0, uSK.z * 1.2 * uSK.y, soft);
      k = smoothstep(0.8, 1.0, e0);
      if (k <= 0.0) return perto;
    }
  }
  vec4 q = uSM * vec4(w + G * uSK.w * off, 1.0);
  vec3 c = q.xyz / q.w * 0.5 + 0.5;
  float edge = max(abs(c.x * 2.0 - 1.0), abs(c.y * 2.0 - 1.0));
  float far = 1.0;
  if (edge <= 1.0 && c.z <= 1.0) far = mix(sunTap(uSS, c, uSK.w * 1.2 * uSK.y, soft), 1.0, smoothstep(0.85, 1.0, edge));
  return mix(perto, far, k);
}
float cubeShadow(samplerCube sm, vec4 lp, float sz, vec3 w, vec3 G, float nl, float soft) {
  float tx = 2.0 * length(w - lp.xyz) / sz;
  vec3 v = w + G * tx * (0.6 + 1.6 * (1.0 - nl)) * (0.6 + soft * 1.15) - lp.xyz;
  float len = length(v);
  float d = len / lp.w;
  if (d >= 1.0) return 1.0;
  float bias = (tx * 1.5 + 0.005) / lp.w;
  vec3 n = v / max(len, 0.0001);
  vec3 t = normalize(cross(n, abs(n.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
  vec3 b = cross(n, t);
  float k = 2.3 / sz * len * (0.25 + soft * 2.15);
  float s = 0.0;
  s += d - bias > unpackD(textureCube(sm, v)) ? 0.0 : 1.0;
  s += d - bias > unpackD(textureCube(sm, v + t * k)) ? 0.0 : 1.0;
  s += d - bias > unpackD(textureCube(sm, v - t * k)) ? 0.0 : 1.0;
  s += d - bias > unpackD(textureCube(sm, v + b * k)) ? 0.0 : 1.0;
  s += d - bias > unpackD(textureCube(sm, v - b * k)) ? 0.0 : 1.0;
  if (uSQ < 1.5) return s / 5.0;
  float k2 = k * 0.7071;
  s += d - bias > unpackD(textureCube(sm, v + (t + b) * k2)) ? 0.0 : 1.0;
  s += d - bias > unpackD(textureCube(sm, v + (t - b) * k2)) ? 0.0 : 1.0;
  s += d - bias > unpackD(textureCube(sm, v - (t + b) * k2)) ? 0.0 : 1.0;
  s += d - bias > unpackD(textureCube(sm, v - (t - b) * k2)) ? 0.0 : 1.0;
  if (uSQ < 2.5) return s / 9.0;
  float k3 = k * 0.5;
  s += d - bias > unpackD(textureCube(sm, v + t * k3)) ? 0.0 : 1.0;
  s += d - bias > unpackD(textureCube(sm, v - t * k3)) ? 0.0 : 1.0;
  s += d - bias > unpackD(textureCube(sm, v + b * k3)) ? 0.0 : 1.0;
  s += d - bias > unpackD(textureCube(sm, v - b * k3)) ? 0.0 : 1.0;
  return s / 13.0;
}
float lum(vec2 uv) {
  return dot(texture2D(uTex, uv).rgb, vec3(0.299, 0.587, 0.114));
}
float hashR(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float ruidoR(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hashR(i), hashR(i + vec2(1.0, 0.0)), f.x), mix(hashR(i + vec2(0.0, 1.0)), hashR(i + vec2(1.0, 1.0)), f.x), f.y);
}
float amostraChuva(vec2 uv, float profundidade) {
  return profundidade > unpackD(texture2D(uRM, uv)) ? 0.0 : 1.0;
}
float expostoChuva(vec3 w) {
  if (uMol.w < 0.5) return 1.0;
  vec4 q = uRMM * vec4(w + vec3(0.0, 0.05, 0.0), 1.0);
  vec3 c = q.xyz / q.w * 0.5 + 0.5;
  if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0) return 1.0;
  float profundidade = c.z - 0.08 / uRK.y;
  // Interpola a exposição depois de comparar as profundidades empacotadas.
  vec2 grade = c.xy / uRK.x - 0.5;
  vec2 centro = (floor(grade) + 0.5) * uRK.x;
  vec2 peso = fract(grade);
  vec2 dx = vec2(uRK.x, 0.0);
  vec2 dy = vec2(0.0, uRK.x);
  float linha0 = mix(amostraChuva(centro, profundidade), amostraChuva(centro + dx, profundidade), peso.x);
  float linha1 = mix(amostraChuva(centro + dy, profundidade), amostraChuva(centro + dx + dy, profundidade), peso.x);
  return mix(linha0, linha1, peso.y);
}
vec2 pingos(vec2 p, float t) {
  vec2 acc = vec2(0.0);
  for (int k = 0; k < 2; k++) {
    vec2 q = p * (2.4 + float(k) * 1.4) + float(k) * 7.31;
    vec2 cel = floor(q);
    vec2 f = fract(q);
    for (int i = -1; i <= 1; i++) {
      for (int j = -1; j <= 1; j++) {
        vec2 o = vec2(float(i), float(j));
        vec2 id = cel + o;
        float h1 = hashR(id);
        float h2 = hashR(id + 17.13);
        vec2 v = o + vec2(h1, h2) * 0.8 + 0.1 - f;
        float ph = fract(t * (0.7 + h1 * 0.6) + h2);
        float d = length(v);
        float rr = d - ph * 0.85;
        float env = (1.0 - ph) * (1.0 - smoothstep(0.0, 0.11, abs(rr)));
        acc += (d > 0.001 ? v / d : vec2(0.0)) * env * sin(rr * 55.0);
      }
    }
  }
  return acc;
}
vec3 bumpN(vec3 N, vec3 p, vec2 uv) {
#ifdef DERIV
  vec3 dp1 = dFdx(p);
  vec3 dp2 = dFdy(p);
  vec2 du1 = dFdx(uv);
  vec2 du2 = dFdy(uv);
  vec3 dp2p = cross(dp2, N);
  vec3 dp1p = cross(N, dp1);
  float sd = sign(dot(dp1, dp2p));
  vec3 T = (dp2p * du1.x + dp1p * du2.x) * sd;
  vec3 B = (dp2p * du1.y + dp1p * du2.y) * sd;
  float im = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20));
  if (uNrmOn > 0.0) {
    vec3 m = texture2D(uNrm, uv).xyz * 2.0 - 1.0;
    m.xy *= uNrmOn;
    return normalize(T * (im * m.x) + B * (im * m.y) + N * m.z);
  }
  float h0 = lum(uv);
  float gx = (h0 - lum(uv + vec2(uTexel.x, 0.0))) * uBump * 5.0;
  float gy = (h0 - lum(uv + vec2(0.0, uTexel.y))) * uBump * 5.0;
  return normalize(N + (T * gx + B * gy) * im);
#else
  return N;
#endif
}
void main() {
  if (uLine > 0.5) {
    gl_FragColor = vec4(uInk, uAlpha);
    return;
  }
  if (uClipOn > 0.5 && dot(vW, uClipP.xyz) + uClipP.w < 0.0) discard;
  vec3 base = uCol * vIC;
  float a = uAlpha;
  vec2 uvA = uAfim > 0.001 && abs(vAf.z) > 0.0001 ? mix(vU, vAf.xy / vAf.z, uAfim) : vU;
  vec2 tuv = uvA * uTile;
  float luzM = uTexA > 1.5 ? 0.0 : -1.0;
  if (uUseTex > 0.5) {
    vec4 t = texture2D(uTex, tuv);
    if (uTexA > 1.5) luzM = clamp((1.0 - t.a) * 2.5, 0.0, 1.0);
    else if (uTexA > 0.5) {
      a *= t.a;
      if (a < 0.004) discard;
    }
#ifdef DERIV
    else if (uCob > 0.5) {
      a = clamp((t.a - 0.4) / max(fwidth(t.a), 0.001) + 0.5, 0.0, 1.0);
      if (a < 0.02) discard;
    }
#endif
    else if (t.a < 0.4) discard;
    base *= t.rgb;
  }
  if (uTer > 0.5) {
    vec3 tw = texture2D(uLMt, (vU * (uTN - 1.0) + 0.5) / uTN).rgb;
    float s3 = tw.r + tw.g + tw.b;
    if (s3 > 1.0) tw = tw / s3;
    float w0 = max(0.0, 1.0 - tw.r - tw.g - tw.b);
    vec3 c0 = uTC[0];
    if (uTU.x > 0.5) c0 *= texture2D(uTex, vU * uTT.x).rgb;
    vec3 c1 = uTC[1];
    if (uTU.y > 0.5) c1 *= texture2D(uNrm, vU * uTT.y).rgb;
    vec3 c2 = uTC[2];
    vec3 c3 = uTC[3];
__TERS__
    base = uCol * (c0 * w0 + c1 * tw.r + c2 * tw.g + c3 * tw.b);
  }
  vec3 N = normalize(vN);
  if (!gl_FrontFacing && uNFx < 0.5) N = -N;
  if (uNrmOn > 0.0 || (uBump > 0.001 && uUseTex > 0.5)) N = bumpN(N, vW, tuv);
  float wet = 0.0;
  float poca = 0.0;
  if (uMol.x > 0.001 && uMolhaObj > 0.5) {
    float cima = smoothstep(0.3, 0.85, N.y);
    float ex = expostoChuva(vW);
    wet = uMol.x * ex * mix(0.3, 1.0, cima);
    if (wet > 0.001) {
      float pn = ruidoR(vW.xz * 0.42) * 0.65 + ruidoR(vW.xz * 1.6 + 3.1) * 0.35;
      float lim = 0.8 - uRK.z * 0.32 * uMol.x;
      poca = smoothstep(lim, lim + 0.06, pn) * smoothstep(0.9, 0.98, N.y) * ex * step(0.001, uRK.z) * uMol.x;
      base *= mix(1.0, 0.55, wet);
      base = mix(base, base * 0.62, poca);
      if (uMol.y > 0.001) {
        vec2 rp = pingos(vW.xz, uMol.z) * uMol.y * cima * ex;
        N = normalize(N + vec3(rp.x, 0.0, rp.y) * mix(0.03, 0.55, poca / max(uMol.x, 0.001)));
      }
    }
  }
  float d = uPlano > 0.5 ? 0.85 : max(dot(N, -uSunDir), 0.0);
  if (uToon > 0.5) d = band(d);
  vec3 light = uAmb + uSunCol * d;
  if (uLMon > 0.001) light = min(texture2D(uLMt, vLM).rgb * uLMon, vec3(1.0));
  vec3 GN = normalize(vG);
  if (dot(GN, N) < 0.0) GN = -GN;
  bool pbr = uPBR.x > 0.5;
  vec3 V = normalize(uCam - vW);
  float rough = clamp(uPBR.z, 0.045, 1.0);
  if (wet > 0.001) rough = mix(rough, 0.07, max(wet * 0.8, poca));
  float metal = clamp(uPBR.y, 0.0, 1.0);
  vec3 F0 = mix(vec3(0.04), base, metal);
  float nv = max(dot(N, V), 0.001);
  vec3 spec = vec3(0.0);
  vec3 specW = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    if (dot(abs(uPC[i]), vec3(1.0)) < 0.0001) continue;
    vec3 L = -uPD[i].xyz;
    float att = 1.0;
    if (uPD[i].w < 1.5) {
      L = uPL[i].xyz - vW;
      float dist = length(L);
      L = L / max(dist, 0.0001);
      att = clamp(1.0 - dist / max(uPL[i].w, 0.0001), 0.0, 1.0);
      att *= att;
      if (uPD[i].w > 0.5) att *= smoothstep(uPK[i].x, uPK[i].y, dot(-L, uPD[i].xyz));
    }
    if (uLMon > 0.001 && uPD[i].w > 1.5) att = 0.0;
    float nl = uPlano > 0.5 ? 0.85 : max(dot(N, L), 0.0);
    float sh = 1.0;
    if (att > 0.0) {
      float fi = float(i);
      if (fi == uSI) sh = sunShadow(vW, GN, nl, uPK[i].w);
__CADEIA__
      sh = mix(1.0, sh, uPK[i].z);
    }
    if (!pbr && wet > 0.01 && att > 0.0 && nl > 0.0) {
      vec3 Hw = normalize(L + V);
      float rw = mix(0.45, 0.11, max(wet, poca));
      specW += uPC[i] * att * sh * nl * ggx(max(dot(N, Hw), 0.0), rw) * smithG(nv, nl, rw) * fres(max(dot(V, Hw), 0.0), vec3(0.04)) / max(4.0 * nv * nl, 0.001) * 3.14159;
    }
    if (pbr && att > 0.0 && nl > 0.0) {
      vec3 H = normalize(L + V);
      float nh = max(dot(N, H), 0.0);
      spec += uPC[i] * att * sh * nl * ggx(nh, rough) * smithG(nv, nl, rough) * fres(max(dot(V, H), 0.0), F0) / max(4.0 * nv * nl, 0.001) * 3.14159 * 1.35;
    }
    if (uToon > 0.5) {
      float st = smoothstep(0.2, 0.8, sh);
      nl = 0.12 * mix(0.3, 1.0, st) + st * (0.43 * smoothstep(0.03, 0.12, nl) + 0.45 * smoothstep(0.28, 0.42, nl));
    } else nl *= sh;
    light += uPC[i] * nl * att * 1.35;
  }
#ifdef LUZES
  if (uCLP.w > 0.001) {
    vec2 zq = (vW.xz - uCLP.xy) * uCLP.z + 0.5;
    vec2 zb = abs(zq - 0.5);
    float zm = max(zb.x, zb.y);
    if (zm < 0.5) {
      vec4 z0 = texture(uCL, vec3(zq, 0.0));
      if (z0.a > 0.0004) {
        vec4 z1 = texture(uCL, vec3(zq, 1.0)) / z0.a;
        float zh = z1.z + uCLY - vW.y;
        vec3 Lz = vec3(z1.x, zh, z1.y);
        Lz /= max(length(Lz), 0.001);
        float zu = clamp(length(z1.xy) / max(z1.w, 0.01), 0.0, 1.0);
        float nz = uPlano > 0.5 ? 0.62 : mix(0.46, clamp(dot(N, Lz) * 0.74 + 0.26, 0.0, 1.0), zu * zu);
        vec3 cz = z0.rgb * uCLP.w * nz * smoothstep(-2.4, 0.5, zh) / (1.0 + zh * zh * 0.018) * smoothstep(0.5, 0.43, zm);
        if (pbr) {
          vec3 Hz = normalize(Lz + V);
          float nl = max(dot(N, Lz), 0.001);
          spec += cz * nl * ggx(max(dot(N, Hz), 0.0), max(rough, 0.2)) * smithG(nv, nl, rough) * fres(max(dot(V, Hz), 0.0), F0) / max(4.0 * nv * nl, 0.001) * 3.14159;
        }
        light += cz * 1.35;
      }
    }
  }
#endif
  float agD = 0.0;
  if (uAg.x > 0.5 && vW.y < uAg.y) {
    agD = uAg.y - vW.y;
    vec2 q = vW.xz + uAgS.xz / max(uAgS.y, 0.25) * agD;
    float cs = agCausticas(q, uAg.z) * smoothstep(0.0, 0.6, agD);
    float nd = max(dot(N, uAgS), 0.0);
    light = light * mix(1.0, exp(-agD * uAgK.w), 0.7) + uAgL * cs * nd * uAgK.x * exp(-agD * uAgK.w * 0.8) * 0.9;
  }
  vec3 glowC = luzM >= 0.0 ? uLuzC * luzM * uGlow * 0.95 : base * uGlow;
  vec3 c = base * light + glowC;
  if (wet > 0.001 && !pbr) {
    vec3 Rw = reflect(-V, N);
    vec3 envw = Rw.y >= 0.0 ? mix(uFogC, uEnvTop, sqrt(Rw.y)) : uFogC;
    float frw = 0.03 + 0.97 * pow(1.0 - nv, 5.0);
    c += envw * frw * 0.35 * wet + specW * 0.8;
  }
  if (pbr) {
    vec3 R = reflect(-V, N);
    vec3 env = R.y >= 0.0 ? mix(uFogC, uEnvTop, sqrt(R.y)) : mix(uFogC, uAmb, min(-R.y * 2.0, 1.0));
    env = mix(env, (uFogC + uEnvTop + uAmb) / 3.0, rough * rough);
    vec3 Fr = F0 + (max(vec3(1.0 - rough), F0) - F0) * pow(1.0 - nv, 5.0);
    c = base * light * (1.0 - metal) + spec + env * Fr * (1.0 - rough * 0.75) + glowC;
  }
  if (poca > 0.001) {
    vec3 Rp = reflect(-V, N);
    vec3 envp = Rp.y >= 0.0 ? mix(uFogC, uEnvTop, sqrt(Rp.y)) : uFogC;
    envp = max(envp, uAmb * 0.7 + uEnvTop * 0.35);
    float fp = 0.35 + 0.65 * pow(1.0 - nv, 4.0);
    c = mix(c, envp * fp + (specW + spec) * 2.6 + base * light * 0.4, clamp(poca * 0.62, 0.0, 1.0));
  }
  if (uRefl.w > 0.5) {
    float on = uRefl.y;
    float tt = uRefRes.z;
    vec2 ond = vec2(sin(vW.x * 0.9 + tt * 1.1) + sin(vW.z * 1.37 + tt * 0.83) * 0.6, cos(vW.z * 0.8 - tt * 0.9) + cos(vW.x * 1.73 + tt * 1.37) * 0.6) * on * 0.012;
    vec2 ruv = gl_FragCoord.xy * uRefRes.xy + (N.xz - GN.xz) * (0.06 + on * 0.2) + ond;
    vec3 Rc = texture2D(uRefT, clamp(ruv, vec2(0.002), vec2(0.998))).rgb;
    float frf = 0.04 + 0.96 * pow(1.0 - nv, 5.0);
    float kr = uRefl.x;
    float am = mix(frf, 1.0, kr) * kr;
    if (uRefl.z > 0.5) am = max(am, (poca * 0.85 + wet * 0.45) * mix(frf, 1.0, 0.35));
    c = mix(c, Rc + glowC * 0.5 + spec * 0.5, clamp(am, 0.0, 1.0));
  }
  if (uHDR < 0.5) {
    vec3 hi = max(c - 0.75, 0.0);
    c = min(c, 0.75) + 0.25 * (1.0 - exp(-hi * 4.0));
  }
  if (uSemLuz > 0.5) c = base + glowC;
  if (uAg.x > 0.5) c = agJoelho(agNevoa(c, uCam, vW, agIGN(gl_FragCoord.xy + floor(fract(uAg.z * 0.37) * 64.0) * 5.588)));
  else if (uFogD > 0.0) {
    float f = 1.0 - exp(-uFogD * length(vW - uCam));
    c = mix(c, uFogC, clamp(f, 0.0, 1.0));
  }
  gl_FragColor = vec4(c, a);
}`
  const LVS = `attribute vec3 aP;
attribute float aA;
uniform mat4 uV;
uniform mat4 uP;
uniform float uChuva;
varying mediump float vA;
void main() {
  vec4 p = uV * vec4(aP, 1.0);
  gl_Position = uP * p;
  vA = 1.0;
  if (uChuva > 0.5) {
    float d = -p.z;
    float faixa = smoothstep(0.20, 0.90, d) * (1.0 - 0.62 * smoothstep(4.0, 22.0, d));
    vA = aA * faixa;
  }
}`
  const LFS = `precision mediump float;
uniform vec4 uC;
varying mediump float vA;
void main() {
  gl_FragColor = vec4(uC.rgb, uC.a * vA);
}`
  const GRVS = `attribute vec2 aP;
uniform mat4 uV;
uniform mat4 uP;
uniform vec3 uCam;
uniform float uR;
varying vec3 vW;
void main() {
  vec3 w = vec3(floor(uCam.x) + aP.x * uR, 0.0, floor(uCam.z) + aP.y * uR);
  vW = w;
  gl_Position = uP * uV * vec4(w, 1.0);
}`
  const GRFS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec3 uCam;
uniform float uR;
varying vec3 vW;
float linha(float c, float passo, float larg) {
  float f = abs(fract(c / passo - 0.5) - 0.5) * passo;
  return 1.0 - smoothstep(larg * 0.5, larg, f);
}
void main() {
  float d = distance(vW, uCam);
  float larg = max(0.012, d * 0.0022);
  float alto = abs(uCam.y);
  float f1 = 1.0 - smoothstep(12.0 + alto * 2.0, 45.0 + alto * 4.0, d);
  float g1 = max(linha(vW.x, 1.0, larg), linha(vW.z, 1.0, larg)) * f1;
  float g10 = max(linha(vW.x, 10.0, larg * 1.4), linha(vW.z, 10.0, larg * 1.4));
  float hz = length(vW.xz - uCam.xz);
  float longe = 1.0 - smoothstep(uR * 0.45, uR * 0.95, hz);
  float ax = 1.0 - smoothstep(larg * 0.6, larg * 1.3, abs(vW.z));
  float az = 1.0 - smoothstep(larg * 0.6, larg * 1.3, abs(vW.x));
  vec3 cor = vec3(1.0);
  float a = max(g1 * 0.09, g10 * 0.2);
  if (ax > 0.01) {
    cor = mix(cor, vec3(1.0, 0.36, 0.36), ax);
    a = max(a, ax * 0.55);
  }
  if (az > 0.01) {
    cor = mix(cor, vec3(0.36, 0.58, 1.0), az);
    a = max(a, az * 0.55);
  }
  vec3 dir = normalize(vW - uCam);
  a *= longe * smoothstep(0.015, 0.12, abs(dir.y));
  if (a < 0.003) discard;
  gl_FragColor = vec4(cor, a);
}`
  const KVS = `attribute vec2 aP;
varying vec2 vP;
void main() {
  vP = aP;
  gl_Position = vec4(aP, 0.0, 1.0);
}`
  const KFS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vP;
uniform mat4 uIVP;
uniform float uMode;
uniform vec3 uTop;
uniform vec3 uHor;
uniform vec3 uBot;
uniform vec3 uSunD;
uniform vec3 uSunC;
uniform vec3 uK;
uniform sampler2D uImg;
uniform float uRot;
uniform vec4 uNuv;
uniform vec3 uNuvL;
uniform vec3 uNuvS;
${AGUA_GLSL}
float hash(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float nvH(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float nvR(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(nvH(i), nvH(i + vec2(1.0, 0.0)), f.x), mix(nvH(i + vec2(0.0, 1.0)), nvH(i + vec2(1.0, 1.0)), f.x), f.y);
}
float nvF(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * nvR(p);
    p = p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}
void main() {
  vec4 a = uIVP * vec4(vP, -1.0, 1.0);
  vec3 d = normalize(a.xyz / a.w);
  vec3 c;
  if (uMode > 2.5) {
    vec3 ro = uAgCam;
    float hc = uAg.y - ro.y;
    float dith = agIGN(gl_FragCoord.xy + floor(fract(uAg.z * 0.37) * 64.0) * 5.588);
    if (d.y > 0.002) {
      float tS = hc / d.y;
      vec3 ps = ro + d * tS;
      vec3 n = agOndaN(ps.xz * 0.5, uAg.z * uAgO.y);
      n = normalize(vec3(n.x * 0.6, 1.0, n.z * 0.6));
      float cn = dot(d, n);
      float tw = smoothstep(0.6, 0.78, cn);
      vec3 rf = refract(d, -n, 1.333);
      if (dot(rf, rf) < 0.0001) rf = vec3(0.0, 1.0, 0.0);
      vec3 ceu = mix(uHor, uTop, pow(max(rf.y, 0.0), 0.5)) * 1.55 + uAgR * 0.25;
      float s = max(dot(rf, uAgS), 0.0);
      ceu += uAgL * (pow(s, 600.0) * 7.0 + pow(s, 40.0) * 1.3 + pow(s, 5.0) * 0.35);
      float rede = agCausticas(ps.xz * 2.7 + n.xz * 1.5, uAg.z * 1.4);
      float longe = exp(-tS * 0.06);
      ceu *= 0.82 + 0.4 * rede * longe;
      vec3 esp = mix(agCor(d, hc), agCor(reflect(d, -n), hc), 0.45) * (0.95 + 0.12 * rede * longe);
      float borda = smoothstep(0.55, 0.62, cn) * (1.0 - smoothstep(0.62, 0.72, cn));
      vec3 col = mix(esp, ceu, tw) + uAgR * borda * 0.12;
      vec3 sg = vec3(1.9, 1.0, 0.72) * uAg.w;
      vec3 T = exp(-sg * tS * mix(1.0, 0.6, tw));
      c = col * T + agCor(d, hc) * (1.0 - T);
      c += agRaios(ro, d, tS, dith);
    } else {
      c = agCor(d, hc);
      c += agRaios(ro, d, 1000.0, dith);
    }
    gl_FragColor = vec4(agJoelho(c), 1.0);
    return;
  }
  if (uMode > 1.5) {
    float u = atan(d.x, -d.z) / 6.2831853 + 0.5 + uRot;
    float v = acos(clamp(d.y, -1.0, 1.0)) / 3.1415927;
    c = texture2D(uImg, vec2(u, 1.0 - v)).rgb;
  } else {
    float y = d.y;
    if (y >= 0.0) c = mix(uHor, uTop, pow(y, 0.5));
    else c = mix(uHor, uBot, pow(min(-y * 1.6, 1.0), 0.45));
    float s = max(dot(d, uSunD), 0.0);
    c += uSunC * (pow(s, 6.0) * 0.18 + pow(s, 48.0) * 0.35) * uK.x;
    c += uSunC * smoothstep(0.99935, 0.99965, s) * uK.y * 2.0;
    if (uK.z > 0.01) {
      vec3 q = d * 210.0;
      vec3 f = fract(q) - 0.5;
      float h = hash(floor(q));
      float st = step(0.9965, h) * smoothstep(0.32, 0.0, length(f)) * smoothstep(-0.02, 0.2, y);
      c += vec3(st) * (0.6 + 0.4 * fract(h * 91.7)) * min(uK.z, 1.0);
    }
    if (uNuv.x > 0.001 && y > -0.03) {
      vec2 q = d.xz / (max(y, 0.0) + 0.12) * 1.6 + uNuv.zw * 40.0;
      float n = nvF(q) * 0.78 + nvR(q * 0.23 + 3.7) * 0.22;
      float ns = nvF(q + uSunD.xz * 0.35) * 0.78 + nvR((q + uSunD.xz * 0.35) * 0.23 + 3.7) * 0.22;
      float th = mix(0.7, 0.1, clamp(uNuv.x, 0.0, 1.0));
      float dens = smoothstep(th, th + 0.16, n) * smoothstep(-0.03, 0.16, y);
      float lit = clamp(0.55 + (n - ns) * 4.0, 0.0, 1.0);
      vec3 col = mix(uNuvS, uNuvL, lit);
      col *= mix(1.0, 0.6, uNuv.y * smoothstep(th, th + 0.5, n));
      float s2 = max(dot(d, uSunD), 0.0);
      col += uSunC * pow(s2, 10.0) * (1.0 - dens) * 1.4 + uSunC * pow(s2, 3.0) * 0.12;
      c = mix(c, col, dens * 0.97);
    }
  }
  gl_FragColor = vec4(min(c, vec3(1.0)), 1.0);
}`
  const GVS = `attribute vec2 aP;
varying vec2 vU;
void main() {
  vU = aP * 0.5 + 0.5;
  gl_Position = vec4(aP, 0.0, 1.0);
}`
  const GFS = `precision mediump float;
varying vec2 vU;
uniform sampler2D uT;
uniform sampler2D uSrc;
uniform vec2 uPx;
uniform vec2 uDir;
uniform float uMode;
uniform float uThr;
uniform float uAmt;
uniform vec4 uGrade;
uniform float uAsp;
vec3 pick(vec3 c) {
  float l = max(dot(c, vec3(0.2126, 0.7152, 0.0722)), max(c.r, max(c.g, c.b)) * 0.8);
  return c * (max(l - uThr, 0.0) / max(l, 0.0001));
}
void main() {
  vec3 c;
  if (uMode < 0.5) {
    c = pick(texture2D(uT, vU + uPx * vec2(-1.0, -1.0)).rgb);
    c += pick(texture2D(uT, vU + uPx * vec2(1.0, -1.0)).rgb);
    c += pick(texture2D(uT, vU + uPx * vec2(-1.0, 1.0)).rgb);
    c += pick(texture2D(uT, vU + uPx * vec2(1.0, 1.0)).rgb);
    c *= 0.25;
  } else if (uMode < 1.5) {
    c = texture2D(uT, vU).rgb * 0.227027;
    c += texture2D(uT, vU + uDir * 1.384615).rgb * 0.316216;
    c += texture2D(uT, vU - uDir * 1.384615).rgb * 0.316216;
    c += texture2D(uT, vU + uDir * 3.230769).rgb * 0.070270;
    c += texture2D(uT, vU - uDir * 3.230769).rgb * 0.070270;
  } else if (uMode < 2.5) c = texture2D(uT, vU).rgb * uAmt;
  else {
    c = texture2D(uSrc, vU).rgb + texture2D(uT, vU).rgb * uAmt;
    c *= vec3(1.0 + uGrade.w * 0.12, 1.0 + uGrade.w * 0.02, 1.0 - uGrade.w * 0.12);
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(vec3(l), c, 1.0 + uGrade.z);
    c = (c - 0.5) * (1.0 + uGrade.y * 0.6) + 0.5;
    vec2 q = (vU - 0.5) * vec2(uAsp, 1.0);
    c *= 1.0 - uGrade.x * smoothstep(0.35, 1.05, length(q) * 1.25);
    c = clamp(c, 0.0, 1.0);
  }
  gl_FragColor = vec4(c, 1.0);
}`
  const SKY = {
    rune: { top: '#120d24', hor: '#3a2d66', bot: '#100c1a', sun: '#ffd9a8', k: [0.55, 0, 0] },
    dia: { top: '#2f6fd0', hor: '#b9d6f2', bot: '#7d848c', sun: '#fff4dc', k: [1, 1, 0] },
    tarde: { top: '#2a3566', hor: '#f2925c', bot: '#3a2c30', sun: '#ffb27a', k: [1.6, 1, 0] },
    noite: { top: '#03060f', hor: '#16203a', bot: '#05070c', sun: '#cdd8ff', k: [0.4, 0.6, 1] },
    nublado: { top: '#8794a2', hor: '#c6cdd4', bot: '#6a7076', sun: '#ffffff', k: [0.35, 0, 0] }
  }
  const hex = h => {
    const s = String(h || '#ffffff').replace('#', '')
    const v = s.length === 3 ? s.split('').map(c => c + c).join('') : s.padEnd(6, '0').slice(0, 6)
    const n = parseInt(v, 16) || 0
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]
  }
  const pot = n => {
    let p = 1
    while (p < n && p < 2048) p *= 2
    return p
  }

  const SK = {
    I: [0, 0, 0, 1],
    qa (ax, deg) {
      const h = deg * Math.PI / 360
      const sn = Math.sin(h)
      return [ax[0] * sn, ax[1] * sn, ax[2] * sn, Math.cos(h)]
    },
    qm (a, b) {
      return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]
    },
    qn (q) {
      const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1
      return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]
    },
    qi (q) {
      return [-q[0], -q[1], -q[2], q[3]]
    },
    qe (r) {
      const e = r || [0, 0, 0]
      return SK.qm(SK.qm(SK.qa([0, 1, 0], e[1] || 0), SK.qa([1, 0, 0], e[0] || 0)), SK.qa([0, 0, 1], e[2] || 0))
    },
    qs (a, b, t) {
      let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]
      let c = b
      if (d < 0) {
        d = -d
        c = [-b[0], -b[1], -b[2], -b[3]]
      }
      if (d > 0.9995) return SK.qn([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t, a[3] + (c[3] - a[3]) * t])
      const th = Math.acos(d)
      const sn = Math.sin(th)
      const wa = Math.sin((1 - t) * th) / sn
      const wb = Math.sin(t * th) / sn
      return [a[0] * wa + c[0] * wb, a[1] * wa + c[1] * wb, a[2] * wa + c[2] * wb, a[3] * wa + c[3] * wb]
    },
    qmat (q) {
      const x = q[0]
      const y = q[1]
      const z = q[2]
      const w = q[3]
      return [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]
    },
    mq (m) {
      const tr = m[0] + m[4] + m[8]
      let q
      if (tr > 0) {
        const s = Math.sqrt(tr + 1) * 2
        q = [(m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, s / 4]
      } else if (m[0] > m[4] && m[0] > m[8]) {
        const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2
        q = [s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s]
      } else if (m[4] > m[8]) {
        const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2
        q = [(m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s, (m[2] - m[6]) / s]
      } else {
        const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2
        q = [(m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4, (m[3] - m[1]) / s]
      }
      return SK.qn(q)
    },
    eul (q) {
      const m = SK.qmat(q)
      const d = 180 / Math.PI
      const sx = Math.max(-1, Math.min(1, -m[5]))
      if (Math.abs(sx) < 0.9999) return [Math.asin(sx) * d, Math.atan2(m[2], m[8]) * d, Math.atan2(m[3], m[4]) * d]
      return [Math.asin(sx) * d, Math.atan2(-m[6], m[0]) * d, 0]
    },
    order (ossos) {
      const idx = new Map()
      ossos.forEach((o, i) => idx.set(o.id, i))
      const par = ossos.map(o => idx.has(o.pai) && o.pai !== o.id ? idx.get(o.pai) : -1)
      const ord = []
      const seen = new Uint8Array(ossos.length)
      const visit = (i, depth) => {
        if (seen[i] || depth > ossos.length) return
        if (par[i] >= 0 && !seen[par[i]]) visit(par[i], depth + 1)
        if (seen[i]) return
        seen[i] = 1
        ord.push(i)
      }
      ossos.forEach((o, i) => visit(i, 0))
      return { idx, par, ord }
    },
    key (k) {
      return k.q ? SK.qn(k.q) : SK.qe(k.r)
    },
    sample (anim, t, loop) {
      const out = {}
      if (!anim || !anim.chaves) return out
      const dur = Math.max(0.001, Number(anim.dur) || 1)
      const tt = loop ? ((t % dur) + dur) % dur : Math.max(0, Math.min(dur, t))
      for (const id of Object.keys(anim.chaves)) {
        const ks = anim.chaves[id]
        if (!ks || !ks.length) continue
        let i = 0
        while (i < ks.length - 1 && ks[i + 1].t <= tt) i++
        const a = ks[i]
        const b = ks[Math.min(ks.length - 1, i + 1)]
        let f = 0
        if (b !== a && b.t > a.t && tt > a.t) f = (tt - a.t) / (b.t - a.t)
        if (a.passo) f = 0
        if (loop && i === ks.length - 1 && ks.length > 1 && ks[0].t <= 0.0001 && a.t < dur) {
          const w = dur - a.t
          f = w > 1e-6 ? (tt - a.t) / w : 0
          out[id] = { q: SK.qs(SK.key(a), SK.key(ks[0]), f), p: SK.lp(a.p, ks[0].p, f) }
          continue
        }
        out[id] = { q: SK.qs(SK.key(a), SK.key(b), f), p: SK.lp(a.p, b.p, f) }
      }
      return out
    },
    lp (a, b, f) {
      if (!a && !b) return null
      const x = a || [0, 0, 0]
      const y = b || [0, 0, 0]
      return [x[0] + (y[0] - x[0]) * f, x[1] + (y[1] - x[1]) * f, x[2] + (y[2] - x[2]) * f]
    },
    still (pose) {
      const out = {}
      for (const id of Object.keys(pose || {})) {
        const v = pose[id]
        if (v) out[id] = { q: v.q || SK.qe(v.r), p: v.p || null }
      }
      return out
    },
    mix (A, B, f) {
      const out = {}
      const ids = new Set(Object.keys(A).concat(Object.keys(B)))
      for (const id of ids) {
        const a = A[id] || { q: SK.I, p: null }
        const b = B[id] || { q: SK.I, p: null }
        out[id] = { q: SK.qs(a.q, b.q, f), p: SK.lp(a.p, b.p, f) }
      }
      return out
    },
    mats (ossos, pose, O) {
      const o2 = O || SK.order(ossos)
      const n = ossos.length
      const out = new Float32Array(n * 12)
      for (const i of o2.ord) {
        const o = ossos[i]
        const ps = pose[o.id]
        const R = ps && ps.q ? SK.qmat(ps.q) : [1, 0, 0, 0, 1, 0, 0, 0, 1]
        const a = o.a
        const d = ps && ps.p ? ps.p : [0, 0, 0]
        const L = [R[0], R[1], R[2], a[0] + d[0] - (R[0] * a[0] + R[1] * a[1] + R[2] * a[2]), R[3], R[4], R[5], a[1] + d[1] - (R[3] * a[0] + R[4] * a[1] + R[5] * a[2]), R[6], R[7], R[8], a[2] + d[2] - (R[6] * a[0] + R[7] * a[1] + R[8] * a[2])]
        const pi = o2.par[i]
        if (pi < 0) out.set(L, i * 12)
        else {
          const A = out.subarray(pi * 12, pi * 12 + 12)
          const C = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
          let r = 0
          while (r < 3) {
            let c = 0
            while (c < 4) {
              C[r * 4 + c] = A[r * 4] * L[c] + A[r * 4 + 1] * L[4 + c] + A[r * 4 + 2] * L[8 + c] + (c === 3 ? A[r * 4 + 3] : 0)
              c++
            }
            r++
          }
          out.set(C, i * 12)
        }
      }
      return out
    },
    xf (M, i, p) {
      const b = i * 12
      return [M[b] * p[0] + M[b + 1] * p[1] + M[b + 2] * p[2] + M[b + 3], M[b + 4] * p[0] + M[b + 5] * p[1] + M[b + 6] * p[2] + M[b + 7], M[b + 8] * p[0] + M[b + 9] * p[1] + M[b + 10] * p[2] + M[b + 11]]
    },
    sig (ossos) {
      return ossos.map(o => [o.id, o.pai || '', o.a.map(r4).join(','), o.b.map(r4).join(','), o.def === false ? 0 : 1].join(':')).join(';')
    },
    seg (p, a, b) {
      const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
      const l2 = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2]
      let t = l2 > 1e-12 ? ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / l2 : 0
      t = Math.max(0, Math.min(1, t))
      return [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t]
    },
    weights (g, ossos) {
      const n = g.count
      const P = g.p
      const bones = ossos.map((o, i) => [i, o]).filter(([i, o]) => o.def !== false)
      const J = new Uint8Array(n * 4)
      const W = new Float32Array(n * 4)
      if (!bones.length) return { J, W }
      const um = new Map()
      const ui = new Int32Array(n)
      const U = []
      let k = 0
      while (k < n) {
        const key = Math.round(P[k * 3] * 2000) + ',' + Math.round(P[k * 3 + 1] * 2000) + ',' + Math.round(P[k * 3 + 2] * 2000)
        let u = um.get(key)
        if (u === undefined) {
          u = U.length
          um.set(key, u)
          U.push([P[k * 3], P[k * 3 + 1], P[k * 3 + 2]])
        }
        ui[k] = u
        k++
      }
      const size = Math.max(g.max[0] - g.min[0], g.max[1] - g.min[1], g.max[2] - g.min[2], 1e-3)
      const cs = size / 24
      const grid = new Map()
      const nt = Math.floor(n / 3)
      let t = 0
      while (t < nt) {
        const lo = [0, 1, 2].map(j => Math.floor(Math.min(P[t * 9 + j], P[t * 9 + 3 + j], P[t * 9 + 6 + j]) / cs))
        const hi = [0, 1, 2].map(j => Math.floor(Math.max(P[t * 9 + j], P[t * 9 + 3 + j], P[t * 9 + 6 + j]) / cs))
        let x = lo[0]
        while (x <= hi[0]) {
          let y = lo[1]
          while (y <= hi[1]) {
            let z = lo[2]
            while (z <= hi[2]) {
              const key = x + ',' + y + ',' + z
              const l = grid.get(key)
              if (l) l.push(t)
              else grid.set(key, [t])
              z++
            }
            y++
          }
          x++
        }
        t++
      }
      const blocked = (u, a, b) => {
        const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
        const len = Math.hypot(d[0], d[1], d[2])
        if (len < 1e-6) return false
        const lo = [0, 1, 2].map(j => Math.floor(Math.min(a[j], b[j]) / cs))
        const hi = [0, 1, 2].map(j => Math.floor(Math.max(a[j], b[j]) / cs))
        if ((hi[0] - lo[0] + 1) * (hi[1] - lo[1] + 1) * (hi[2] - lo[2] + 1) > 4000) return false
        const seen = new Set()
        let x = lo[0]
        while (x <= hi[0]) {
          let y = lo[1]
          while (y <= hi[1]) {
            let z = lo[2]
            while (z <= hi[2]) {
              const l = grid.get(x + ',' + y + ',' + z)
              if (l) {
                for (const tr of l) {
                  if (seen.has(tr)) continue
                  seen.add(tr)
                  if (ui[tr * 3] === u || ui[tr * 3 + 1] === u || ui[tr * 3 + 2] === u) continue
                  const b0 = tr * 9
                  const e1 = [P[b0 + 3] - P[b0], P[b0 + 4] - P[b0 + 1], P[b0 + 5] - P[b0 + 2]]
                  const e2 = [P[b0 + 6] - P[b0], P[b0 + 7] - P[b0 + 1], P[b0 + 8] - P[b0 + 2]]
                  const pv = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]]
                  const det = e1[0] * pv[0] + e1[1] * pv[1] + e1[2] * pv[2]
                  if (Math.abs(det) < 1e-14) continue
                  const inv = 1 / det
                  const tv = [a[0] - P[b0], a[1] - P[b0 + 1], a[2] - P[b0 + 2]]
                  const uu = (tv[0] * pv[0] + tv[1] * pv[1] + tv[2] * pv[2]) * inv
                  if (uu < 0 || uu > 1) continue
                  const qv = [tv[1] * e1[2] - tv[2] * e1[1], tv[2] * e1[0] - tv[0] * e1[2], tv[0] * e1[1] - tv[1] * e1[0]]
                  const vv = (d[0] * qv[0] + d[1] * qv[1] + d[2] * qv[2]) * inv
                  if (vv < 0 || uu + vv > 1) continue
                  const tt = (e2[0] * qv[0] + e2[1] * qv[1] + e2[2] * qv[2]) * inv
                  if (tt > 0.002 && tt < 0.998) return true
                }
              }
              z++
            }
            y++
          }
          x++
        }
        return false
      }
      const raw = U.map((v, u) => {
        const ds = bones.map(([i, o]) => {
          const q = SK.seg(v, o.a, o.b)
          return [i, Math.hypot(v[0] - q[0], v[1] - q[1], v[2] - q[2]), q]
        })
        const dmin = Math.min(...ds.map(x => x[1]))
        const cand = ds.filter(x => x[1] <= dmin * 2.2 + size * 0.015)
        let vis = cand.filter(([i, d, q]) => d <= size * 0.004 || !blocked(u, [v[0] + (q[0] - v[0]) * 0.002, v[1] + (q[1] - v[1]) * 0.002, v[2] + (q[2] - v[2]) * 0.002], q))
        if (!vis.length) vis = [ds.reduce((a, b) => b[1] < a[1] ? b : a)]
        const m = new Map()
        for (const [i, d] of vis) {
          const w = 1 / Math.pow(d + size * 0.01, 4)
          m.set(i, w)
        }
        return m
      })
      const adj = U.map(() => new Set())
      t = 0
      while (t < nt) {
        const a = ui[t * 3]
        const b = ui[t * 3 + 1]
        const c = ui[t * 3 + 2]
        adj[a].add(b)
        adj[a].add(c)
        adj[b].add(a)
        adj[b].add(c)
        adj[c].add(a)
        adj[c].add(b)
        t++
      }
      const norm = m => {
        let s = 0
        for (const v of m.values()) s += v
        const o = new Map()
        for (const [i, v] of m) o.set(i, v / (s || 1))
        return o
      }
      let cur = raw.map(norm)
      let it = 0
      while (it < 2) {
        cur = cur.map((m, u) => {
          const o = new Map()
          for (const [i, v] of m) o.set(i, v * 0.5)
          const nb = adj[u]
          if (!nb.size) return m
          const f = 0.5 / nb.size
          for (const w of nb) {
            for (const [i, v] of cur[w]) {
              if (!raw[u].has(i) && !raw[w].has(i)) continue
              o.set(i, (o.get(i) || 0) + v * f)
            }
          }
          return norm(o)
        })
        it++
      }
      const top = cur.map(m => {
        const l = Array.from(m.entries()).sort((a, b) => b[1] - a[1]).slice(0, 4)
        const s = l.reduce((x, y) => x + y[1], 0) || 1
        return l.map(([i, v]) => [i, v / s])
      })
      k = 0
      while (k < n) {
        const l = top[ui[k]]
        let j = 0
        while (j < 4) {
          if (l[j]) {
            J[k * 4 + j] = l[j][0]
            W[k * 4 + j] = l[j][1]
          }
          j++
        }
        k++
      }
      return { J, W }
    },
    apply (g, J, W, M, out) {
      const n = g.count
      const P = g.p
      const N = g.n
      const S = g.sm
      let k = 0
      while (k < n) {
        let px = 0
        let py = 0
        let pz = 0
        let nx = 0
        let ny = 0
        let nz = 0
        let sx = 0
        let sy = 0
        let sz = 0
        const x = P[k * 3]
        const y = P[k * 3 + 1]
        const z = P[k * 3 + 2]
        let j = 0
        let tw = 0
        while (j < 4) {
          const w = W[k * 4 + j]
          if (w > 0) {
            const b = J[k * 4 + j] * 12
            tw += w
            px += w * (M[b] * x + M[b + 1] * y + M[b + 2] * z + M[b + 3])
            py += w * (M[b + 4] * x + M[b + 5] * y + M[b + 6] * z + M[b + 7])
            pz += w * (M[b + 8] * x + M[b + 9] * y + M[b + 10] * z + M[b + 11])
            nx += w * (M[b] * N[k * 3] + M[b + 1] * N[k * 3 + 1] + M[b + 2] * N[k * 3 + 2])
            ny += w * (M[b + 4] * N[k * 3] + M[b + 5] * N[k * 3 + 1] + M[b + 6] * N[k * 3 + 2])
            nz += w * (M[b + 8] * N[k * 3] + M[b + 9] * N[k * 3 + 1] + M[b + 10] * N[k * 3 + 2])
            sx += w * (M[b] * S[k * 3] + M[b + 1] * S[k * 3 + 1] + M[b + 2] * S[k * 3 + 2])
            sy += w * (M[b + 4] * S[k * 3] + M[b + 5] * S[k * 3 + 1] + M[b + 6] * S[k * 3 + 2])
            sz += w * (M[b + 8] * S[k * 3] + M[b + 9] * S[k * 3 + 1] + M[b + 10] * S[k * 3 + 2])
          }
          j++
        }
        if (tw < 1e-6) {
          px = x
          py = y
          pz = z
          nx = N[k * 3]
          ny = N[k * 3 + 1]
          nz = N[k * 3 + 2]
          sx = S[k * 3]
          sy = S[k * 3 + 1]
          sz = S[k * 3 + 2]
        } else if (tw < 0.999) {
          const r = 1 - tw
          px += r * x
          py += r * y
          pz += r * z
        }
        const nl = Math.hypot(nx, ny, nz) || 1
        const sl = Math.hypot(sx, sy, sz) || 1
        out.p[k * 3] = px
        out.p[k * 3 + 1] = py
        out.p[k * 3 + 2] = pz
        out.n[k * 3] = nx / nl
        out.n[k * 3 + 1] = ny / nl
        out.n[k * 3 + 2] = nz / nl
        out.sm[k * 3] = sx / sl
        out.sm[k * 3 + 1] = sy / sl
        out.sm[k * 3 + 2] = sz / sl
        k++
      }
    }
  }
  const GL = {
    comps: { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 },
    read (bytes) {
      const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
      const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength)
      if (u8.length >= 12 && dv.getUint32(0, true) === 0x46546C67) {
        let off = 12
        let json = null
        let bin = null
        while (off + 8 <= u8.length) {
          const len = dv.getUint32(off, true)
          const type = dv.getUint32(off + 4, true)
          const body = u8.subarray(off + 8, off + 8 + len)
          if (type === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(body))
          else if (type === 0x004E4942) bin = body
          off += 8 + len
        }
        return { json, bin }
      }
      return { json: JSON.parse(new TextDecoder().decode(u8)), bin: null }
    },
    pack (json, bin) {
      const enc = new TextEncoder().encode(JSON.stringify(json))
      const jl = Math.ceil(enc.length / 4) * 4
      const bl = bin ? Math.ceil(bin.length / 4) * 4 : 0
      const out = new Uint8Array(12 + 8 + jl + (bin ? 8 + bl : 0))
      const dv = new DataView(out.buffer)
      dv.setUint32(0, 0x46546C67, true)
      dv.setUint32(4, 2, true)
      dv.setUint32(8, out.length, true)
      dv.setUint32(12, jl, true)
      dv.setUint32(16, 0x4E4F534A, true)
      out.set(enc, 20)
      let k = 20 + enc.length
      while (k < 20 + jl) {
        out[k] = 32
        k++
      }
      if (bin) {
        dv.setUint32(20 + jl, bl, true)
        dv.setUint32(24 + jl, 0x004E4942, true)
        out.set(bin, 28 + jl)
      }
      return out
    },
    buffers (json, bin, ext) {
      return (json.buffers || []).map((b, i) => {
        if (b.uri && /^data:/.test(b.uri)) {
          const raw = atob(b.uri.split(',')[1] || '')
          const u = new Uint8Array(raw.length)
          let k = 0
          while (k < raw.length) {
            u[k] = raw.charCodeAt(k)
            k++
          }
          return u
        }
        if (b.uri && ext) return ext(b.uri) || new Uint8Array(b.byteLength || 0)
        return i === 0 && bin ? bin : new Uint8Array(b.byteLength || 0)
      })
    },
    view (json, bufs, vi) {
      const v = json.bufferViews[vi]
      const b = bufs[v.buffer || 0]
      return { u8: b.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength), stride: v.byteStride || 0 }
    },
    acc (json, bufs, ai) {
      const a = json.accessors[ai]
      const nc = GL.comps[a.type] || 1
      const out = new Float32Array(a.count * nc)
      if (a.bufferView === undefined) return out
      const V = GL.view(json, bufs, a.bufferView)
      const sz = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[a.componentType] || 4
      const stride = V.stride || sz * nc
      const dv = new DataView(V.u8.buffer, V.u8.byteOffset, V.u8.byteLength)
      const base = a.byteOffset || 0
      const rd = {
        5120: o => dv.getInt8(o),
        5121: o => dv.getUint8(o),
        5122: o => dv.getInt16(o, true),
        5123: o => dv.getUint16(o, true),
        5125: o => dv.getUint32(o, true),
        5126: o => dv.getFloat32(o, true)
      }[a.componentType]
      const nm = a.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] || 1 : 1
      let i = 0
      while (i < a.count) {
        let c = 0
        while (c < nc) {
          const v = rd(base + i * stride + c * sz)
          out[i * nc + c] = nm === 1 ? v : Math.max(-1, v / nm)
          c++
        }
        i++
      }
      return out
    },
    trs (t, r, sc) {
      const q = r || [0, 0, 0, 1]
      const R = SK.qmat(q)
      const k = sc || [1, 1, 1]
      const T = t || [0, 0, 0]
      return [R[0] * k[0], R[3] * k[0], R[6] * k[0], 0, R[1] * k[1], R[4] * k[1], R[7] * k[1], 0, R[2] * k[2], R[5] * k[2], R[8] * k[2], 0, T[0], T[1], T[2], 1]
    },
    local (n) {
      return n.matrix ? n.matrix.slice() : GL.trs(n.translation, n.rotation, n.scale)
    },
    globals (json, locals) {
      const nodes = json.nodes || []
      const par = new Int32Array(nodes.length).fill(-1)
      nodes.forEach((n, i) => (n.children || []).forEach(c => {
        par[c] = i
      }))
      const G = new Array(nodes.length)
      const get = (i, d) => {
        if (G[i]) return G[i]
        const L = locals[i]
        G[i] = par[i] >= 0 && d < 200 ? Array.from(M.mul(get(par[i], d + 1), L)) : L
        return G[i]
      }
      nodes.forEach((n, i) => get(i, 0))
      return { G, par }
    },
    r34 (C) {
      return [C[0], C[4], C[8], C[12], C[1], C[5], C[9], C[13], C[2], C[6], C[10], C[14]]
    },
    inv34 (A) {
      const R = [A[0], A[1], A[2], A[4], A[5], A[6], A[8], A[9], A[10]]
      const det = R[0] * (R[4] * R[8] - R[5] * R[7]) - R[1] * (R[3] * R[8] - R[5] * R[6]) + R[2] * (R[3] * R[7] - R[4] * R[6])
      const d = Math.abs(det) > 1e-20 ? 1 / det : 0
      const I = [(R[4] * R[8] - R[5] * R[7]) * d, (R[2] * R[7] - R[1] * R[8]) * d, (R[1] * R[5] - R[2] * R[4]) * d, (R[5] * R[6] - R[3] * R[8]) * d, (R[0] * R[8] - R[2] * R[6]) * d, (R[2] * R[3] - R[0] * R[5]) * d, (R[3] * R[7] - R[4] * R[6]) * d, (R[1] * R[6] - R[0] * R[7]) * d, (R[0] * R[4] - R[1] * R[3]) * d]
      const t = [A[3], A[7], A[11]]
      return [I[0], I[1], I[2], -(I[0] * t[0] + I[1] * t[1] + I[2] * t[2]), I[3], I[4], I[5], -(I[3] * t[0] + I[4] * t[1] + I[5] * t[2]), I[6], I[7], I[8], -(I[6] * t[0] + I[7] * t[1] + I[8] * t[2])]
    },
    mul34 (A, B) {
      const C = new Array(12)
      let r = 0
      while (r < 3) {
        let c = 0
        while (c < 4) {
          C[r * 4 + c] = A[r * 4] * B[c] + A[r * 4 + 1] * B[4 + c] + A[r * 4 + 2] * B[8 + c] + (c === 3 ? A[r * 4 + 3] : 0)
          c++
        }
        r++
      }
      return C
    },
    pt (A, p) {
      return [A[0] * p[0] + A[1] * p[1] + A[2] * p[2] + A[3], A[4] * p[0] + A[5] * p[1] + A[6] * p[2] + A[7], A[8] * p[0] + A[9] * p[1] + A[10] * p[2] + A[11]]
    },
    dir (A, p) {
      return [A[0] * p[0] + A[1] * p[1] + A[2] * p[2], A[4] * p[0] + A[5] * p[1] + A[6] * p[2], A[8] * p[0] + A[9] * p[1] + A[10] * p[2]]
    },
    rot (A) {
      const c = [[A[0], A[4], A[8]], [A[1], A[5], A[9]], [A[2], A[6], A[10]]].map(v => {
        const l = Math.hypot(v[0], v[1], v[2]) || 1
        return [v[0] / l, v[1] / l, v[2] / l]
      })
      return SK.mq([c[0][0], c[1][0], c[2][0], c[0][1], c[1][1], c[2][1], c[0][2], c[1][2], c[2][2]])
    }
  }
  function estica (m, assets) {
    if (!m || (!m.tex && !m.texViva)) return false
    const tm = m.texModo || 'auto'
    if (tm === 'esticar') return true
    if (tm !== 'auto') return false
    if (m.shape === 'model' || !m.tex) return true
    const a = assets && assets.meta ? assets.meta[m.tex] : null
    if (a && a.cobrir === 'esticar') return true
    if (a && a.cobrir === 'repetir') return false
    return !!(assets && assets.esticar && assets.esticar[m.tex])
  }
  function matNames (json) {
    const seen = new Map()
    return (json.materials || []).map((m, i) => {
      const base = m.name || 'material ' + (i + 1)
      const n = (seen.get(base) || 0) + 1
      seen.set(base, n)
      return n > 1 ? base + ' #' + n : base
    })
  }
  function parseGLB (src, opts) {
    const o = opts || {}
    const k = Number(o.escala) || 1
    const off = o.off || [0, 0, 0]
    const g0 = src && src.json ? src : GL.read(src)
    const json = g0.json
    const bufs = GL.buffers(json, g0.bin, o.ext)
    const nodes = json.nodes || []
    const locals = nodes.map(GL.local)
    const R0 = GL.globals(json, locals)
    const G34 = R0.G.map(GL.r34)
    const fix = p => [p[0] * k + off[0], p[1] * k + off[1], p[2] * k + off[2]]
    const skins = json.skins || []
    const jointSet = new Map()
    skins.forEach(sk => (sk.joints || []).forEach(j => {
      if (!jointSet.has(j)) jointSet.set(j, jointSet.size)
    }))
    const jointList = Array.from(jointSet.keys())
    const boneId = j => 'b' + j
    const P = []
    const N = []
    const U = []
    const U2 = []
    let hasL = false
    const JJ = []
    const WW = []
    const mt = []
    const mnames = matNames(json)
    const mats = (json.materials || []).map((m, i) => {
      const pb = m.pbrMetallicRoughness || {}
      const f = pb.baseColorFactor || [1, 1, 1, 1]
      const ti = pb.baseColorTexture ? pb.baseColorTexture.index : -1
      const tex = ti >= 0 && json.textures && json.textures[ti] ? json.textures[ti].source : -1
      return { name: mnames[i], color: f, image: tex === undefined ? -1 : tex, alpha: m.alphaMode || 'OPAQUE' }
    })
    const anc = i => {
      let c = R0.par[i]
      let guard = 0
      while (c >= 0 && guard < 300) {
        if (jointSet.has(c)) return c
        c = R0.par[c]
        guard++
      }
      return -1
    }
    nodes.forEach((n, ni) => {
      if (n.mesh === undefined || !json.meshes || !json.meshes[n.mesh]) return
      const mesh = json.meshes[n.mesh]
      const sk = n.skin !== undefined ? skins[n.skin] : null
      let IBM = null
      if (sk) {
        const ib = sk.inverseBindMatrices !== undefined ? GL.acc(json, bufs, sk.inverseBindMatrices) : null
        IBM = sk.joints.map((j, t) => ib ? GL.mul34(G34[j], GL.r34(Array.from(ib.subarray(t * 16, t * 16 + 16)))) : GL.mul34(G34[j], GL.inv34(G34[j])))
      }
      const rigid = sk ? -1 : anc(ni)
      const W0 = G34[ni]
      for (const pr of mesh.primitives || []) {
        if (pr.mode !== undefined && pr.mode !== 4) continue
        const at = pr.attributes || {}
        if (at.POSITION === undefined) continue
        const pos = GL.acc(json, bufs, at.POSITION)
        const nor = at.NORMAL !== undefined ? GL.acc(json, bufs, at.NORMAL) : null
        const uv = at.TEXCOORD_0 !== undefined ? GL.acc(json, bufs, at.TEXCOORD_0) : null
        const uv1 = at.TEXCOORD_1 !== undefined ? GL.acc(json, bufs, at.TEXCOORD_1) : null
        if (uv1) hasL = true
        const jo = sk && at.JOINTS_0 !== undefined ? GL.acc(json, bufs, at.JOINTS_0) : null
        const we = sk && at.WEIGHTS_0 !== undefined ? GL.acc(json, bufs, at.WEIGHTS_0) : null
        const nv = pos.length / 3
        const idx = pr.indices !== undefined ? GL.acc(json, bufs, pr.indices) : Float32Array.from({ length: nv }, (x, i) => i)
        const vp = new Array(nv)
        const vn = new Array(nv)
        let i = 0
        while (i < nv) {
          const p0 = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]
          const n0 = nor ? [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]] : [0, 1, 0]
          if (sk && jo && we) {
            const acc = [0, 0, 0]
            const an = [0, 0, 0]
            let tw = 0
            let c = 0
            while (c < 4) {
              const w = we[i * 4 + c]
              if (w > 0) {
                const S = IBM[jo[i * 4 + c]] || IBM[0]
                const q = GL.pt(S, p0)
                const d = GL.dir(S, n0)
                acc[0] += q[0] * w
                acc[1] += q[1] * w
                acc[2] += q[2] * w
                an[0] += d[0] * w
                an[1] += d[1] * w
                an[2] += d[2] * w
                tw += w
              }
              c++
            }
            vp[i] = tw > 0 ? [acc[0] / tw, acc[1] / tw, acc[2] / tw] : GL.pt(W0, p0)
            vn[i] = tw > 0 ? an : GL.dir(W0, n0)
          } else {
            vp[i] = GL.pt(W0, p0)
            vn[i] = GL.dir(W0, n0)
          }
          i++
        }
        const mname = pr.material !== undefined && mats[pr.material] ? mats[pr.material].name : ''
        let agree = 0
        if (nor) {
          let q = 0
          while (q + 2 < idx.length) {
            const a = vp[idx[q]]
            const b = vp[idx[q + 1]]
            const c = vp[idx[q + 2]]
            const nn = vn[idx[q]]
            const fx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1])
            const fy = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])
            const fz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
            agree += Math.sign(fx * nn[0] + fy * nn[1] + fz * nn[2])
            q += 3
          }
        } else {
          const A = W0
          agree = A[0] * (A[5] * A[10] - A[6] * A[9]) - A[1] * (A[4] * A[10] - A[6] * A[8]) + A[2] * (A[4] * A[9] - A[5] * A[8]) < 0 ? -1 : 1
        }
        const vira = agree < 0
        let t = 0
        while (t + 2 < idx.length) {
          const tri = vira ? [idx[t], idx[t + 2], idx[t + 1]] : [idx[t], idx[t + 1], idx[t + 2]]
          const a = vp[tri[0]]
          const b = vp[tri[1]]
          const c = vp[tri[2]]
          const fn = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])]
          for (const v of tri) {
            const q = fix(vp[v])
            P.push(q[0], q[1], q[2])
            const nn = nor ? vn[v] : fn
            const l = Math.hypot(nn[0], nn[1], nn[2]) || 1
            N.push(nn[0] / l, nn[1] / l, nn[2] / l)
            U.push(uv ? uv[v * 2] : 0, uv ? 1 - uv[v * 2 + 1] : 0)
            U2.push(uv1 ? uv1[v * 2] : 0, uv1 ? 1 - uv1[v * 2 + 1] : 0)
            if (sk && jo && we) {
              let c2 = 0
              while (c2 < 4) {
                JJ.push(jointSet.get(sk.joints[jo[v * 4 + c2]]) || 0)
                WW.push(we[v * 4 + c2])
                c2++
              }
            } else if (rigid >= 0) {
              JJ.push(jointSet.get(rigid), 0, 0, 0)
              WW.push(1, 0, 0, 0)
            } else {
              JJ.push(0, 0, 0, 0)
              WW.push(0, 0, 0, 0)
            }
          }
          mt.push(mname)
          t += 3
        }
      }
    })
    if (!P.length) return GEO.cube()
    const names = Array.from(new Set(mt))
    let order = null
    let groups = null
    if (names.length > 1 || (names.length === 1 && names[0])) {
      order = []
      groups = []
      for (const nm of names) {
        const start = order.length * 3
        mt.forEach((m, ti) => {
          if (m === nm) order.push(ti)
        })
        groups.push({ mat: nm, start, count: order.length * 3 - start })
      }
    }
    const pick = (src, w) => {
      if (!order) return src
      const out = new Array(src.length)
      let q = 0
      for (const ti of order) {
        let c = 0
        while (c < w * 3) {
          out[q] = src[ti * w * 3 + c]
          q++
          c++
        }
      }
      return out
    }
    const g = finish(new Float32Array(pick(P, 3)), new Float32Array(pick(N, 3)), new Float32Array(pick(U, 2)))
    g.groups = groups
    g.real = true
    g.mats = mats
    if (hasL) g.uv2 = new Float32Array(pick(U2, 2))
    if (jointList.length) {
      const J2 = pick(JJ, 4)
      const W2 = pick(WW, 4)
      g.skin = { ids: jointList.map(boneId), j: new Uint8Array(J2.map(x => Math.min(255, x))), w: new Float32Array(W2) }
      const jpar = j => {
        const a = anc(j)
        return a >= 0 ? boneId(a) : ''
      }
      const head = j => fix([G34[j][3], G34[j][7], G34[j][11]])
      g.bones = jointList.map(j => {
        const kids = (nodes[j].children || []).filter(c => jointSet.has(c))
        const a = head(j)
        let b
        if (kids.length) {
          const hs = kids.map(head)
          b = [0, 1, 2].map(c => hs.reduce((x, y) => x + y[c], 0) / hs.length)
          if (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) < 1e-4) b = null
        }
        if (!b) {
          const pj = anc(j)
          const pa = pj >= 0 ? head(pj) : null
          const len = pa ? Math.max(0.02 * k, Math.hypot(a[0] - pa[0], a[1] - pa[1], a[2] - pa[2]) * 0.5) : 0.1 * k
          const y = GL.dir(G34[j], [0, 1, 0])
          const yl = Math.hypot(y[0], y[1], y[2]) || 1
          b = [a[0] + y[0] / yl * len, a[1] + y[1] / yl * len, a[2] + y[2] / yl * len]
        }
        return { id: boneId(j), nome: nodes[j].name || 'osso ' + j, pai: jpar(j), a, b }
      })
      g.anims = (json.animations || []).map((an, ai) => GL.anim(json, bufs, an, ai, locals, jointList, anc, boneId, k))
    }
    return g
  }
  GL.anim = (json, bufs, an, ai, locals, jointList, anc, boneId, k) => {
    const nodes = json.nodes || []
    const chans = (an.channels || []).filter(c => c.target && c.target.node !== undefined && ['translation', 'rotation', 'scale'].includes(c.target.path)).map(c => {
      const sm = an.samplers[c.sampler]
      return { node: c.target.node, path: c.target.path, ip: sm.interpolation || 'LINEAR', t: GL.acc(json, bufs, sm.input), v: GL.acc(json, bufs, sm.output) }
    })
    let dur = 0
    const times = new Set([0])
    for (const c of chans) {
      if (c.t.length) dur = Math.max(dur, c.t[c.t.length - 1])
      if (c.t.length < 2000) for (const t of c.t) times.add(t)
    }
    const fps = 30
    const nf = Math.max(1, Math.min(3000, Math.ceil(dur * fps)))
    let f = 0
    while (f <= nf) {
      times.add(Math.min(dur, f / fps))
      f++
    }
    const TL = Array.from(times).sort((a, b) => a - b)
    const samp = (c, t) => {
      const w = c.path === 'rotation' ? 4 : 3
      const T = c.t
      const cub = c.ip === 'CUBICSPLINE'
      const val = i => {
        const b = cub ? (i * 3 + 1) * w : i * w
        return Array.from(c.v.subarray(b, b + w))
      }
      if (!T.length) return null
      if (t <= T[0]) return val(0)
      if (t >= T[T.length - 1]) return val(T.length - 1)
      let i = 0
      while (i < T.length - 2 && T[i + 1] <= t) i++
      const a = val(i)
      const b = val(i + 1)
      const u = c.ip === 'STEP' ? 0 : (t - T[i]) / Math.max(1e-9, T[i + 1] - T[i])
      if (w === 4) return SK.qs(SK.qn(a), SK.qn(b), u)
      return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
    }
    const base = nodes.map(n => ({ t: n.translation || [0, 0, 0], r: n.rotation || [0, 0, 0, 1], s: n.scale || [1, 1, 1], m: n.matrix }))
    const rest = GL.globals(json, locals).G.map(GL.r34)
    const restInv = rest.map(GL.inv34)
    const keys = {}
    jointList.forEach(j => {
      keys[boneId(j)] = []
    })
    for (const t of TL) {
      const L = base.map(b => ({ t: b.t, r: b.r, s: b.s, m: b.m }))
      for (const c of chans) {
        const v = samp(c, t)
        if (!v) continue
        const x = L[c.node]
        x.m = null
        if (c.path === 'translation') x.t = v
        else if (c.path === 'rotation') x.r = v
        else x.s = v
      }
      const G = GL.globals(json, L.map(x => x.m ? x.m.slice() : GL.trs(x.t, x.r, x.s))).G.map(GL.r34)
      const S = new Map()
      for (const j of jointList) S.set(j, GL.mul34(G[j], restInv[j]))
      for (const j of jointList) {
        const pj = anc(j)
        const Lm = pj >= 0 ? GL.mul34(GL.inv34(S.get(pj)), S.get(j)) : S.get(j)
        const q = GL.rot(Lm)
        const a = [rest[j][3], rest[j][7], rest[j][11]]
        const pa = GL.pt(Lm, a)
        const p = [(pa[0] - a[0]) * k, (pa[1] - a[1]) * k, (pa[2] - a[2]) * k]
        const key = { t: Math.round(t * 10000) / 10000, q: q.map(r4) }
        if (Math.hypot(p[0], p[1], p[2]) > 1e-5 * Math.max(1, k)) key.p = p.map(r4)
        keys[boneId(j)].push(key)
      }
    }
    for (const id of Object.keys(keys)) {
      const ks = keys[id]
      const near = (x, a2, b2) => {
        const f = (x.t - a2.t) / Math.max(1e-9, b2.t - a2.t)
        const qi = SK.qn(SK.qs(SK.qn(a2.q), SK.qn(b2.q), f))
        const xq = SK.qn(x.q)
        const dq = Math.abs(qi[0] * xq[0] + qi[1] * xq[1] + qi[2] * xq[2] + qi[3] * xq[3])
        const pi = SK.lp(a2.p, b2.p, f)
        const dp = pi || x.p ? Math.hypot((pi ? pi[0] : 0) - (x.p ? x.p[0] : 0), (pi ? pi[1] : 0) - (x.p ? x.p[1] : 0), (pi ? pi[2] : 0) - (x.p ? x.p[2] : 0)) : 0
        return dq >= 0.99998 && dp <= 0.001 * Math.max(1, k)
      }
      const out = ks.length ? [ks[0]] : []
      let ia = 0
      let i = 1
      while (i < ks.length) {
        if (i === ks.length - 1) {
          out.push(ks[i])
          break
        }
        let ok = true
        let j = ia + 1
        while (j <= i && ok) {
          ok = near(ks[j], ks[ia], ks[i + 1])
          j++
        }
        if (!ok) {
          out.push(ks[i])
          ia = i
        }
        i++
      }
      const still = out.every(x => Math.abs(x.q[3]) > 0.99999 && !x.p)
      if (still) delete keys[id]
      else keys[id] = out
    }
    return { id: 'a' + ai, nome: an.name || 'animação ' + (ai + 1), dur: Math.max(0.05, Math.round(dur * 1000) / 1000), loop: true, chaves: keys }
  }
  const cuboTam = (k, cs) => k < 3 ? cs : Math.max(128, cs / 2)
  const QUAL_SOMBRA = { baixa: [1024, 256, 128, 0], media: [2048, 512, 256, 1], alta: [2048, 1024, 512, 2], ultra: [4096, 1024, 1024, 3] }
  const cuboUnidade = k => k < 3 ? 2 + k : 5 + k
  function fsCubos (nc, cs, ter4) {
    const ks = Array.from({ length: nc }, (_, k) => k)
    const teru = ter4 ? 'uniform sampler2D uT2;\nuniform sampler2D uT3;' : ''
    const ters = ter4 ? '    if (uTU.z > 0.5) c2 *= texture2D(uT2, vU * uTT.z).rgb;\n    if (uTU.w > 0.5) c3 *= texture2D(uT3, vU * uTT.w).rgb;' : ''
    const cubos = ks.map(k => 'uniform samplerCube uSC' + k + ';').join('\n')
    const cadeia = ks.map(k => '      else if (i == ' + k + ') { if (uSP[' + k + '].w > 0.0) sh = cubeShadow(uSC' + k + ', uSP[' + k + '], uSZ[' + k + '], vW, GN, nl, uPK[' + k + '].w); }').join('\n')
    return FS.replace('__CUBOS__', cubos).replace('__CADEIA__', cadeia).replace('__TERU__', teru).replace('__TERS__', ters)
  }
  const fazSombra = e => e.c.light.sombra !== false && (e.c.light.power === undefined || e.c.light.power > 0) && (e.c.light.forcaSombra === undefined || Number(e.c.light.forcaSombra) > 0)
  function es3 (src, frag) {
    if (/^\s*#version/.test(src)) return src
    let t = src.replace(/^\s*#extension[^\n]*\n/gm, '').replace(/\btexture2D\s*\(/g, 'texture(').replace(/\btextureCube\s*\(/g, 'texture(')
    if (frag) {
      t = t.replace(/\bvarying\s/g, 'in ').replace(/\bgl_FragColor\b/g, 'fragCor')
      const i = t.search(/\bvoid\s+main\s*\(/)
      t = t.slice(0, i) + 'out vec4 fragCor;\n' + t.slice(i)
    } else t = t.replace(/\battribute\s/g, 'in ').replace(/\bvarying\s/g, 'out ')
    return '#version 300 es\n' + t
  }
  const LZVS = `#version 300 es
precision highp float;
in vec2 aP;
in vec4 aL0;
in vec4 aL1;
in vec4 aL2;
uniform vec4 uJ;
out vec2 vD;
flat out vec4 vA;
flat out vec4 vB;
void main() {
  vD = aP * aL0.w;
  vA = aL1;
  vB = vec4(aL0.w, aL0.y - uJ.w, aL2.xy);
  gl_Position = vec4((aL0.xz + vD - uJ.xy) * uJ.z, 0.0, 1.0);
}`
  const LZFS = `#version 300 es
precision highp float;
in vec2 vD;
flat in vec4 vA;
flat in vec4 vB;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
void main() {
  float d = length(vD);
  float k = clamp(1.0 - d / max(vB.x, 0.001), 0.0, 1.0);
  k *= k;
  if (vA.w > -1.5) k *= smoothstep(vA.w, mix(vA.w, 1.0, 0.5), dot(vD / max(d, 0.001), vB.zw));
  if (k <= 0.0) discard;
  float w = k * max(dot(vA.rgb, vec3(0.3, 0.59, 0.11)), 0.0001);
  o0 = vec4(vA.rgb * k, w);
  o1 = vec4(-vD, vB.y, d) * w;
}`
  const PPVS = `#version 300 es
in vec2 aP;
out vec2 vU;
void main() {
  vU = aP * 0.5 + 0.5;
  gl_Position = vec4(aP, 0.0, 1.0);
}`
  const PPBL = `#version 300 es
precision highp float;
in vec2 vU;
uniform sampler2D uT;
uniform vec2 uPx;
uniform vec2 uDir;
uniform float uMode;
uniform float uThr;
out vec4 o;
vec3 pick(vec3 c) {
  float l = max(c.r, max(c.g, c.b));
  float s = clamp(l - uThr + 0.3, 0.0, 0.6);
  s = s * s / 1.2;
  return c * max(s, l - uThr) / max(l, 0.0001);
}
void main() {
  vec3 c;
  if (uMode < 0.5) {
    c = pick(texture(uT, vU + uPx * vec2(-1.0, -1.0)).rgb);
    c += pick(texture(uT, vU + uPx * vec2(1.0, -1.0)).rgb);
    c += pick(texture(uT, vU + uPx * vec2(-1.0, 1.0)).rgb);
    c += pick(texture(uT, vU + uPx * vec2(1.0, 1.0)).rgb);
    c *= 0.25;
  } else if (uMode < 1.5) {
    c = texture(uT, vU).rgb * 0.227027;
    c += texture(uT, vU + uDir * 1.384615).rgb * 0.316216;
    c += texture(uT, vU - uDir * 1.384615).rgb * 0.316216;
    c += texture(uT, vU + uDir * 3.230769).rgb * 0.070270;
    c += texture(uT, vU - uDir * 3.230769).rgb * 0.070270;
  } else {
    c = texture(uT, vU + uPx * vec2(-1.0, -1.0)).rgb;
    c += texture(uT, vU + uPx * vec2(1.0, -1.0)).rgb;
    c += texture(uT, vU + uPx * vec2(-1.0, 1.0)).rgb;
    c += texture(uT, vU + uPx * vec2(1.0, 1.0)).rgb;
    c *= 0.25;
  }
  o = vec4(c, 1.0);
}`
  const PPRFS = `#version 300 es
precision highp float;
in vec2 vU;
uniform sampler2D profundidade;
uniform vec4 fontes[8];
uniform int quantidade;
out vec4 cor;
void main() {
  vec3 soma = vec3(0);
  for (int i = 0; i < 4; i++) {
    if (i >= quantidade) break;
    vec4 luz = fontes[i * 2];
    vec4 cfg = fontes[i * 2 + 1];
    vec2 d = luz.xy - vU;
    float r = length(d * vec2(1.25, 1.0));
    float anel = max(0.0, 1.0 - r / max(0.12, cfg.a));
    if (anel <= 0.0) continue;
    float acum = 0.0;
    for (int k = 0; k < 24; k++) {
      float t = (float(k) + 0.5) / 24.0;
      vec2 p = vU + d * t;
      float dentro = step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0);
      float visible = smoothstep(luz.z - 0.00025, luz.z + 0.00003, texture(profundidade, p).r);
      acum += visible * dentro * mix(0.55, 1.0, t);
    }
    soma += cfg.rgb * acum * (1.0 / 24.0) * anel * anel * luz.w;
  }
  cor = vec4(soma, 1);
}`
  const PPFS = `#version 300 es
precision highp float;
in vec2 vU;
uniform sampler2D uCor;
uniform sampler2D uB1;
uniform sampler2D uB2;
uniform sampler2D uProf;
uniform sampler2D uRaios;
uniform float uTemRaios;
uniform vec2 uRes;
uniform vec4 uTom;
uniform vec4 uGrade;
uniform vec4 uFx;
uniform vec4 uPix;
uniform vec3 uCorS;
uniform vec3 uCorL;
out vec4 o;
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
vec3 hable(vec3 x) {
  return ((x * (0.15 * x + 0.05) + 0.004) / (x * (0.15 * x + 0.5) + 0.06)) - 0.0667;
}
vec3 agxCurva(vec3 x) {
  vec3 x2 = x * x;
  vec3 x4 = x2 * x2;
  return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
}
vec3 agx(vec3 v) {
  mat3 m = mat3(0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104);
  v = m * max(v, vec3(0.00001));
  v = clamp(log2(v), -12.47393, 4.026069);
  v = (v + 12.47393) / 16.49999;
  return clamp(agxCurva(v), 0.0, 1.0);
}
vec3 tom(vec3 c) {
  float t = uTom.y;
  if (t < 0.5) {
    vec3 hi = max(c - 0.75, 0.0);
    return min(c, 0.75) + 0.25 * (1.0 - exp(-hi * 4.0));
  }
  vec3 lin = pow(max(c, vec3(0.0)), vec3(2.2));
  if (t < 1.5) return pow(aces(lin * 1.25), vec3(1.0 / 2.2));
  if (t < 2.5) return agx(lin * 1.6);
  if (t < 3.5) return pow(hable(lin * 3.2) / hable(vec3(11.2)), vec3(1.0 / 2.2));
  return clamp(c, 0.0, 1.0);
}
float bayer(vec2 p) {
  vec2 q = mod(floor(p), 4.0);
  float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  return m[int(q.y) * 4 + int(q.x)] / 16.0;
}
void main() {
  vec2 uv = vU;
  if (uPix.x > 1.0) {
    vec2 g = uRes / uPix.x;
    uv = (floor(uv * g) + 0.5) / g;
  }
  vec3 c;
  if (uFx.y > 0.0) {
    vec2 d = (uv - 0.5) * uFx.y * 0.014;
    c = vec3(texture(uCor, uv + d).r, texture(uCor, uv).g, texture(uCor, uv - d).b);
  } else c = texture(uCor, uv).rgb;
  if (uFx.w > 0.0) {
    vec2 px = 1.0 / uRes * max(uPix.x, 1.0);
    vec3 m = texture(uCor, uv + vec2(px.x, 0.0)).rgb + texture(uCor, uv - vec2(px.x, 0.0)).rgb + texture(uCor, uv + vec2(0.0, px.y)).rgb + texture(uCor, uv - vec2(0.0, px.y)).rgb;
    c = max(c + (c - m * 0.25) * uFx.w * 1.6, 0.0);
  }
  if (uTemRaios > 0.5) c += texture(uRaios, uv).rgb;
  c *= uTom.x;
  c += (texture(uB1, uv).rgb + texture(uB2, uv).rgb * uTom.w) * uTom.z;
  c = tom(c);
  c *= vec3(1.0 + uGrade.z * 0.12 + uGrade.w * 0.04, 1.0 + uGrade.z * 0.02 - uGrade.w * 0.08, 1.0 - uGrade.z * 0.12 + uGrade.w * 0.04);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, 1.0 + uGrade.y);
  c = (c - 0.5) * (1.0 + uGrade.x * 0.6) + 0.5;
  c = clamp(c, 0.0, 1.0);
  l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(c, c * uCorS * 2.0, (1.0 - smoothstep(0.0, 0.55, l)) * uPix.z * 0.5);
  c = mix(c, c * uCorL * 2.0, smoothstep(0.45, 1.0, l) * uPix.z * 0.35);
  vec2 q = (vU - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  c *= 1.0 - uFx.x * smoothstep(0.35, 1.05, length(q) * 1.25);
  if (uFx.z > 0.0) {
    float n = hash(vU * uRes + fract(uPix.w * 7.13) * 917.0) - 0.5;
    c += n * uFx.z * 0.16 * (1.0 - l * 0.6);
  }
  if (uPix.y > 1.0) {
    float lv = uPix.y - 1.0;
    vec2 pp = uPix.x > 1.0 ? floor(vU * uRes / uPix.x) : vU * uRes;
    c = floor(c * lv + bayer(pp) * 0.999) / lv;
  }
  o = vec4(clamp(c, 0.0, 1.0), 1.0);
  gl_FragDepth = texture(uProf, uv).r;
}`
  const PERFIS = {
    nenhum: { nome: 'Sem efeitos', amostra: ['#2e2a3a', '#77708a'], exposicao: 0, tonemap: 'rune', bloom: 0, limite: 1, largo: 0.4, contraste: 0, saturacao: 0, temperatura: 0, tinta: 0, vinheta: 0, aberracao: 0, grao: 0, nitidez: 0, pixel: 1, posterizar: 0, corSombras: '#808080', corLuzes: '#808080', divisao: 0 },
    rune: { nome: 'Padrão Rune', amostra: ['#4a1f8a', '#7ef3ff'], bloom: 0.35, limite: 0.95, largo: 0.5, contraste: 0.05, saturacao: 0.06, vinheta: 0.15, nitidez: 0.15 },
    cartoon: { nome: 'Cartoon vibrante', bloom: 0.45, limite: 1, largo: 0.35, contraste: 0.16, saturacao: 0.38, temperatura: 0.04, vinheta: 0.1, nitidez: 0.35, corSombras: '#5a3fa8', corLuzes: '#fff0c4', divisao: 0.55 },
    cinema: { nome: 'Cinema', tonemap: 'aces', exposicao: 0.25, bloom: 0.4, limite: 1.1, largo: 0.6, contraste: 0.08, saturacao: -0.04, temperatura: 0.08, vinheta: 0.38, aberracao: 0.3, grao: 0.12, corSombras: '#2a6a80', corLuzes: '#ffd29a', divisao: 0.7 },
    noite: { nome: 'Noite fria', tonemap: 'aces', exposicao: -0.55, bloom: 1, limite: 0.7, largo: 0.8, contraste: 0.18, saturacao: -0.1, temperatura: -0.7, tinta: 0.1, vinheta: 0.5, grao: 0.08, corSombras: '#1c2c66', corLuzes: '#c4dcff', divisao: 0.8 },
    sonho: { nome: 'Sonho', exposicao: 0.15, bloom: 1.4, limite: 0.6, largo: 0.9, contraste: -0.14, saturacao: 0.16, vinheta: 0.25, corSombras: '#5b3d8f', corLuzes: '#ffd6f2', divisao: 0.65 },
    terror: { nome: 'Terror', tonemap: 'agx', exposicao: -0.35, bloom: 0.3, limite: 0.9, contraste: 0.26, saturacao: -0.55, temperatura: -0.08, vinheta: 0.62, aberracao: 0.4, grao: 0.32, corSombras: '#3a4a3a', divisao: 0.5 },
    retro: { nome: 'Retrô 32 bits', amostra: ['#24305e', '#ff9a4a'], tonemap: 'nenhum', bloom: 0.15, limite: 1, contraste: 0.12, saturacao: 0.1, vinheta: 0.22, grao: 0.04, pixel: 3, posterizar: 33 },
    filme: { nome: 'Filme antigo', tonemap: 'filmico', exposicao: 0.1, bloom: 0.5, limite: 0.85, contraste: 0.18, saturacao: -0.35, temperatura: 0.3, vinheta: 0.55, aberracao: 0.15, grao: 0.45, corSombras: '#4a3a2a', corLuzes: '#ffe8c0', divisao: 0.6 }
  }
  const TONS = { rune: 0, aces: 1, agx: 2, filmico: 3, nenhum: 4 }
  const R3D_OPC = { webgl1: false, backend: 'auto' }
  function perfilDe (sc) {
    const v = sc && sc.visual
    if (!v || !v.perfil || !PERFIS[v.perfil]) return null
    const r = Object.assign({}, PERFIS.nenhum, PERFIS[v.perfil])
    for (const k of Object.keys(PERFIS.nenhum)) if (v[k] !== undefined && v[k] !== '' && k !== 'nome') r[k] = v[k]
    r.perfil = v.perfil
    return r
  }
  function metricasQuadros (values, comFPS = true) {
    if (!values.length) return null
    const a = [...values].sort((x, y) => x - y)
    const n = a.length
    const media = v => v.reduce((s, x) => s + x, 0) / v.length
    const p = q => a[Math.ceil(n * q) - 1]
    const avg = media(a)
    const fps = ms => ms > 0 ? 1000 / ms : null
    const dados = { n, media: avg, p50: p(0.5), p95: p(0.95), p99: p(0.99), p999: p(0.999) }
    if (comFPS) Object.assign(dados, { fps: fps(avg), fps1: n >= 100 ? fps(media(a.slice(-Math.ceil(n * 0.01)))) : null, fps01: n >= 1000 ? fps(media(a.slice(-Math.ceil(n * 0.001)))) : null })
    return dados
  }
  class PerfilQuadros {
    constructor (r) {
      this.r = r
      const gl = r.gl
      const ext = gl.getExtension(r.v2 ? 'EXT_disjoint_timer_query_webgl2' : 'EXT_disjoint_timer_query')
      this.gpu = ext && (r.v2 ? {
        begin: () => {
          const q = gl.createQuery()
          if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q)
          return q
        },
        end: () => gl.endQuery(ext.TIME_ELAPSED_EXT),
        ready: q => gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE),
        value: q => gl.getQueryParameter(q, gl.QUERY_RESULT),
        drop: q => gl.deleteQuery(q)
      } : {
        begin: () => {
          const q = ext.createQueryEXT()
          if (q) ext.beginQueryEXT(ext.TIME_ELAPSED_EXT, q)
          return q
        },
        end: () => ext.endQueryEXT(ext.TIME_ELAPSED_EXT),
        ready: q => ext.getQueryObjectEXT(q, ext.QUERY_RESULT_AVAILABLE_EXT),
        value: q => ext.getQueryObjectEXT(q, ext.QUERY_RESULT_EXT),
        drop: q => ext.deleteQueryEXT(q)
      })
      this.disjoint = () => ext && gl.getParameter(ext.GPU_DISJOINT_EXT)
      this.fila = []
      this.data = new Map()
      this.indices = new Map()
      this.anterior = null
      this.quadros = 0
      this.descartadas = 0
    }
    amostra (k, v) {
      if (!this.data.has(k)) this.data.set(k, [])
      const a = this.data.get(k)
      const pos = this.indices.get(k) || 0
      a[pos] = v
      this.indices.set(k, (pos + 1) % 2048)
    }
    lerGPU () {
      if (!this.gpu || !this.fila.length) return
      if (this.disjoint()) {
        this.descartadas += this.fila.length
        for (const [q] of this.fila) this.gpu.drop(q)
        this.fila.length = 0
        return
      }
      while (this.fila.length && this.gpu.ready(this.fila[0][0])) {
        const [q, k] = this.fila.shift()
        this.amostra('gpu.' + k, this.gpu.value(q) / 1e6)
        this.gpu.drop(q)
      }
    }
    abreGPU (k) {
      if (!this.gpu || this.fila.length >= 96) return
      const q = this.gpu.begin()
      if (q) this.query = [q, k]
    }
    fechaGPU () {
      if (!this.query) return
      this.gpu.end()
      this.fila.push(this.query)
      this.query = null
    }
    inicio () {
      this.lerGPU()
      this.quadros++
      this.porPasse = this.quadros % 2 === 0
      this.draws = this.tris = 0
      this.de = this.passeDe = performance.now()
      if (this.anterior !== null) this.amostra('intervalo', this.de - this.anterior)
      this.anterior = this.de
      this.passe = 'preparo'
      this.abreGPU(this.porPasse ? this.passe : 'quadro')
    }
    marca (k) {
      const agora = performance.now()
      this.amostra('cpu.' + this.passe, agora - this.passeDe)
      if (this.porPasse) this.fechaGPU()
      this.passe = k
      this.passeDe = agora
      if (this.porPasse && k) this.abreGPU(k)
    }
    fim () {
      this.marca(null)
      this.fechaGPU()
      this.amostra('cpu.quadro', performance.now() - this.de)
      this.amostra('draws', this.draws)
      this.amostra('triangulos', this.tris)
      this.amostra('visiveis', this.r.desenhados || 0)
      this.amostra('ocultados', this.r.ocultados || 0)
      this.amostra('lotes', this.r.instLotes || 0)
    }
    relatorio () {
      this.lerGPU()
      const metricas = Object.fromEntries([...this.data].map(([k, v]) => [k, metricasQuadros(v, k === 'intervalo')]))
      return { quadros: this.quadros, backend: this.r.backend, timerGPU: !!this.gpu, pendentesGPU: this.fila.length, descartadasGPU: this.descartadas, memoria: this.r.memoriaPerfil(), programas: this.r.programasCompilados || 0, compilacaoCPUms: this.r.compilacaoCPUms || 0, metricas }
    }
    liberar () {
      if (!this.ok) return
      this.fechaGPU()
      for (const [q] of this.fila) this.gpu.drop(q)
      this.fila.length = 0
    }
  }
  const ATRIBUTOS = ['aP', 'aN', 'aS', 'aU', 'aF', 'aL', 'aVC', 'aI0', 'aI1', 'aI2', 'aI3', 'aIC']
  const ATR_MALHA = ['aP', 'aN', 'aS', 'aU', 'aF', 'aL']
  const coresLidas = new Map()
  const corLida = c => {
    let v = coresLidas.get(c)
    if (!v) {
      if (coresLidas.size > 4096) coresLidas.clear()
      coresLidas.set(c, v = hex(c))
    }
    return v
  }
  const nomesNum = new Map()
  const numDe = t => {
    let i = nomesNum.get(t)
    if (i === undefined) nomesNum.set(t, i = nomesNum.size + 1)
    return i
  }
  const itemDe = e => {
    let i = e._it
    if (!i) {
      i = [e, null, null, 0, null, [0, 0, 0, 0], numDe(e.id), undefined, 0, null, undefined, -1]
      Object.defineProperty(e, '_it', { value: i, enumerable: false, writable: true, configurable: true })
    }
    i[1] = e.c.mesh
    i[2] = null
    return i
  }
  let geoVers = 0
  const comMemoria = new WeakSet()
  function memoriaGL (gl) {
    if (comMemoria.has(gl)) return
    comMemoria.add(gl)
    const c = {}
    for (const n of ['getUniformLocation', 'uniform1f', 'uniform2f', 'uniform3f', 'uniform4f', 'uniform1i', 'uniform1fv', 'uniform2fv', 'uniform3fv', 'uniform4fv', 'useProgram', 'enable', 'disable', 'activeTexture', 'bindTexture', 'deleteTexture', 'cullFace', 'bindBuffer', 'deleteBuffer', 'enableVertexAttribArray', 'disableVertexAttribArray', 'vertexAttribPointer', 'vertexAttribDivisor', 'bindVertexArray']) if (gl[n]) c[n] = gl[n].bind(gl)
    const locs = new WeakMap()
    gl.getUniformLocation = (p, n) => {
      let m = locs.get(p)
      if (!m) locs.set(p, m = new Map())
      if (!m.has(n)) {
        const l = c.getUniformLocation(p, n)
        if (l) l.val = [NaN, NaN, NaN, NaN]
        m.set(n, l)
      }
      return m.get(n)
    }
    gl.uniform1f = (l, x) => {
      if (!l) return
      const v = l.val
      if (v[0] === x) return
      v[0] = x
      c.uniform1f(l, x)
    }
    gl.uniform1i = (l, x) => {
      if (!l) return
      const v = l.val
      if (v[0] === x) return
      v[0] = x
      c.uniform1i(l, x)
    }
    gl.uniform2f = (l, x, y) => {
      if (!l) return
      const v = l.val
      if (v[0] === x && v[1] === y) return
      v[0] = x
      v[1] = y
      c.uniform2f(l, x, y)
    }
    gl.uniform3f = (l, x, y, z) => {
      if (!l) return
      const v = l.val
      if (v[0] === x && v[1] === y && v[2] === z) return
      v[0] = x
      v[1] = y
      v[2] = z
      c.uniform3f(l, x, y, z)
    }
    gl.uniform4f = (l, x, y, z, w) => {
      if (!l) return
      const v = l.val
      if (v[0] === x && v[1] === y && v[2] === z && v[3] === w) return
      v[0] = x
      v[1] = y
      v[2] = z
      v[3] = w
      c.uniform4f(l, x, y, z, w)
    }
    for (const n of ['uniform1fv', 'uniform2fv', 'uniform3fv', 'uniform4fv']) {
      gl[n] = (l, a) => {
        if (!l) return
        l.val[0] = NaN
        c[n](l, a)
      }
    }
    let prog
    const caps = new Map()
    gl.useProgram = p => {
      if (p === prog) return
      prog = p
      c.useProgram(p)
      if (caps.get(gl.SAMPLE_ALPHA_TO_COVERAGE)) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)
    }
    gl.enable = k => {
      if (caps.get(k) === true) return
      caps.set(k, true)
      c.enable(k)
    }
    gl.disable = k => {
      if (caps.get(k) === false) return
      caps.set(k, false)
      c.disable(k)
    }
    let face
    gl.cullFace = f => {
      if (f === face) return
      face = f
      c.cullFace(f)
    }
    let unidade = 0
    const presas = []
    gl.activeTexture = u => {
      const n = u - gl.TEXTURE0
      if (n === unidade) return
      unidade = n
      c.activeTexture(u)
    }
    gl.bindTexture = (tipo, t) => {
      const m = presas[unidade] || (presas[unidade] = new Map())
      if (m.get(tipo) === t) return
      m.set(tipo, t)
      c.bindTexture(tipo, t)
    }
    gl.deleteTexture = t => {
      for (const m of presas) if (m) for (const [k, v] of m) if (v === t) m.delete(k)
      c.deleteTexture(t)
    }
    let buf
    gl.bindBuffer = (tipo, b) => {
      if (tipo === gl.ARRAY_BUFFER) {
        if (b === buf) return
        buf = b
      }
      c.bindBuffer(tipo, b)
    }
    gl.deleteBuffer = b => {
      if (b === buf) buf = undefined
      c.deleteBuffer(b)
    }
    if (!c.bindVertexArray) return
    let leve = null
    const volta = () => {
      leve = null
      c.bindVertexArray(null)
    }
    gl.bindVertexArray = v => {
      leve = null
      c.bindVertexArray(v)
    }
    gl.vaoLeve = v => {
      if (v === leve) return
      leve = v
      c.bindVertexArray(v)
    }
    for (const n of ['enableVertexAttribArray', 'disableVertexAttribArray', 'vertexAttribPointer', 'vertexAttribDivisor']) {
      gl[n] = (...a) => {
        if (leve) volta()
        c[n](...a)
      }
    }
    gl.soltaVao = () => {
      if (leve) volta()
    }
  }
  class Renderer {
    liberar () {
      this.perfilAtivo?.liberar()
      this.perfilAtivo = null
      this.gpu?.liberar()
      this.gpu = null
      const ext = this.gl ? this.gl.getExtension('WEBGL_lose_context') : null
      if (ext) ext.loseContext()
      this.ok = false
      this.geos = {}
      this.texs = {}
    }
    constructor (canvas, opts) {
      this.cv = canvas
      const o = { antialias: true, alpha: !!(opts && opts.alpha), preserveDrawingBuffer: true }
      const so1 = (opts && opts.webgl1) || R3D_OPC.webgl1
      this.gl = (!so1 && canvas.getContext('webgl2', o)) || canvas.getContext('webgl', o) || canvas.getContext('experimental-webgl', o)
      this.ok = !!this.gl
      this.v2 = this.ok && typeof WebGL2RenderingContext !== 'undefined' && this.gl instanceof WebGL2RenderingContext
      this.backendGL = this.v2 ? 'webgl2' : this.ok ? 'webgl1' : 'nenhum'
      this.backend = this.backendGL
      this.geos = {}
      this.texs = {}
      if (!this.ok) return
      const gl = this.gl
      memoriaGL(gl)
      this.geoVer = ++geoVers
      this.der = this.v2 || !!gl.getExtension('OES_standard_derivatives')
      const unid = gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) || 8
      this.cs = Math.min(512, gl.getParameter(gl.MAX_CUBE_MAP_TEXTURE_SIZE) || 512)
      const tenta = []
      const nc0 = Math.max(3, Math.min(8, unid - 5))
      if (unid >= 5 + nc0 + 2) tenta.push([nc0, true])
      tenta.push([nc0, false])
      if (nc0 > 3) tenta.push([nc0 - 1, false], [3, false])
      this.prog = null
      let erro = null
      for (const [nc, t4] of tenta) {
        if (this.prog) break
        const fs = fsCubos(nc, this.cs, t4)
        try {
          this.fsMaterial = this.der ? '#extension GL_OES_standard_derivatives : enable\n#define DERIV 1\n' + (this.v2 ? '#define SOMBRAHW 1\n' : '') + fs : fs
          this.prog = this.program(VS, this.fsMaterial)
          this.nc = nc
          this.ter4 = t4
          this.tu2 = 5 + nc
          this.tuR = 5 + nc + (t4 ? 2 : 0) < unid ? 5 + nc + (t4 ? 2 : 0) : -1
        } catch (err) {
          erro = err
          console.warn('Rune 3D: shader recusado com ' + nc + ' sombras' + (t4 ? ' e 4 camadas de terreno' : '') + ', tentando mais leve. ' + (err && err.message ? err.message : ''))
        }
      }
      if (!this.prog) throw erro || new Error('shader')
      this.lprog = this.program(LVS, LFS)
      this.loc = {}
      for (const a of ['aP', 'aN', 'aS', 'aU', 'aF', 'aL', 'aVC', 'aI0', 'aI1', 'aI2', 'aI3', 'aIC']) this.loc[a] = gl.getAttribLocation(this.prog, a)
      this.loc.uInst = gl.getUniformLocation(this.prog, 'uInst')
      this.inst = null
      const ia = ['aI0', 'aI1', 'aI2', 'aI3', 'aIC'].map(a => this.loc[a])
      if (!R3D_OPC.semInstancias && this.loc.uInst && ia.every(x => x >= 0)) {
        const ext = this.v2 ? null : gl.getExtension('ANGLE_instanced_arrays')
        if (this.v2) this.inst = { div: (i, d) => gl.vertexAttribDivisor(i, d), draw: (a, b, c, n) => gl.drawArraysInstanced(a, b, c, n) }
        else if (ext) this.inst = { div: (i, d) => ext.vertexAttribDivisorANGLE(i, d), draw: (a, b, c, n) => ext.drawArraysInstancedANGLE(a, b, c, n) }
        if (this.inst) {
          this.inst.locs = ia
          this.inst.buf = gl.createBuffer()
          this.inst.dados = new Float32Array(20 * 256)
        }
      }
      for (const u of ['uM', 'uV', 'uP', 'uO', 'uNFx', 'uCol', 'uTex', 'uUseTex', 'uTile', 'uToon', 'uLine', 'uInk', 'uSunDir', 'uSunCol', 'uAmb', 'uPL', 'uPC', 'uPD', 'uPK', 'uGlow', 'uAlpha', 'uTexA', 'uCob', 'uFogC', 'uFogD', 'uCam', 'uTM', 'uSc', 'uTS', 'uRep', 'uRot', 'uSS', 'uSS0', 'uSM', 'uSM0', 'uSN', 'uSI', 'uSK', 'uSC0', 'uSC1', 'uSC2', 'uSC3', 'uSC4', 'uSC5', 'uSC6', 'uSC7', 'uSP', 'uLMt', 'uLMon', 'uBump', 'uTexel', 'uNrm', 'uNrmOn', 'uSemLuz', 'uHDR', 'uPBR', 'uEnvTop', 'uSQ', 'uSZ', 'uTer', 'uT2', 'uT3', 'uTC', 'uTU', 'uTT', 'uTN', 'uMol', 'uRK', 'uRMM', 'uRM', 'uMolhaObj', 'uAg', 'uAgS', 'uAgL', 'uAgR', 'uAgF', 'uAgK', 'uAgO', 'uAgCam', 'uBal', 'uVen', 'uLuzC', 'uRefT', 'uRefl', 'uRefRes', 'uClipP', 'uClipOn', 'uPlano', 'uPeixe', 'uRetro', 'uAfim', 'uCL', 'uCLP', 'uCLY']) this.loc[u] = gl.getUniformLocation(this.prog, u)
      this.lloc = { aP: gl.getAttribLocation(this.lprog, 'aP'), uV: gl.getUniformLocation(this.lprog, 'uV'), uP: gl.getUniformLocation(this.lprog, 'uP'), uC: gl.getUniformLocation(this.lprog, 'uC') }
      this.lloc.aA = gl.getAttribLocation(this.lprog, 'aA')
      this.lloc.uChuva = gl.getUniformLocation(this.lprog, 'uChuva')
      const g = []
      let i = -20
      while (i <= 20) {
        g.push(i, 0, -20, i, 0, 20, -20, 0, i, 20, 0, i)
        i++
      }
      this.gridBuf = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, this.gridBuf)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g), gl.STATIC_DRAW)
      this.gridN = g.length / 3
      try {
        this.gprog = this.program(GRVS, GRFS)
      } catch (err) {
        this.gprog = null
      }
      if (this.gprog) {
        this.gloc = { aP: gl.getAttribLocation(this.gprog, 'aP') }
        for (const u of ['uV', 'uP', 'uCam', 'uR']) this.gloc[u] = gl.getUniformLocation(this.gprog, u)
        this.gquad = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, this.gquad)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW)
      }
      this.baseMaterial = { prog: this.prog, loc: this.loc, inst: this.inst?.locs }
      this.materiais = new Map()
      this.white = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, this.white)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]))
    }
    program (vs, fs) {
      const gl = this.gl
      const inicio = performance.now()
      const shaders = this.shaders || (this.shaders = new Map())
      const mk = (t, s) => {
        const key = t + '\n' + s
        if (shaders.has(key)) return shaders.get(key)
        const sh = gl.createShader(t)
        gl.shaderSource(sh, this.v2 ? es3(s, t === gl.FRAGMENT_SHADER) : s)
        gl.compileShader(sh)
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
          const msg = gl.getShaderInfoLog(sh)
          gl.deleteShader(sh)
          throw new Error(msg)
        }
        shaders.set(key, sh)
        if (shaders.size > 48) {
          const [k, old] = shaders.entries().next().value
          shaders.delete(k)
          gl.deleteShader(old)
        }
        return sh
      }
      const vert = mk(gl.VERTEX_SHADER, vs)
      const p = gl.createProgram()
      gl.attachShader(p, vert)
      try {
        gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs))
      } catch (error) {
        gl.deleteProgram(p)
        throw error
      }
      ATRIBUTOS.forEach((a, i) => gl.bindAttribLocation(p, i, a))
      gl.linkProgram(p)
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        const msg = gl.getProgramInfoLog(p)
        gl.deleteProgram(p)
        throw new Error(msg)
      }
      this.programasCompilados = (this.programasCompilados || 0) + 1
      this.compilacaoCPUms = (this.compilacaoCPUms || 0) + performance.now() - inicio
      return p
    }
    iniciarPerfil () {
      if (!this.ok) return null
      this.perfilAtivo?.liberar()
      this.perfilAtivo = new PerfilQuadros(this)
      return this.perfilAtivo
    }
    encerrarPerfil () {
      if (!this.perfilAtivo) return null
      const relatorio = this.perfilAtivo.relatorio()
      this.perfilAtivo.liberar()
      this.perfilAtivo = null
      return relatorio
    }
    memoriaPerfil () {
      const geometrias = Object.values(this.geos).reduce((s, { g }) => s + [g.p, g.n, g.sm, g.uv, g.fn, g.uv2].reduce((n, a) => n + (a?.byteLength || 0), 0), 0)
      const sombras = this.sh ? [this.sh.sun, this.sh.sun0, this.sh.chuva, ...this.sh.cubes].reduce((s, t) => s + (t ? t.size ** 2 * (4 * t.faces.length + 2) : 0), 0) : 0
      const reflexos = (this.rfb || []).reduce((s, f) => s + (f ? f.w * f.h * 6 : 0), 0)
      const texturas = Object.values(this.texs).reduce((s, t) => s + (this.bytesTex?.get(t) || 0), 0)
      const p = this.pp
      const pos = p && !p.bad ? p.w * p.h * ((p.hdr ? 8 : 4) + 4) * (1 + p.amostras) : 0
      const agua = (this.lagosAlvos || []).reduce((s, t) => s + t.size ** 2 * 6, 0)
      return { heapJS: performance.memory?.usedJSHeapSize ?? null, gpuParcialBytes: geometrias + sombras + reflexos + texturas + pos + agua, geometrias, sombras, reflexos, texturas, pos, agua }
    }
    desenhaArrays (tipo, inicio, n, instancias) {
      const p = this.perfilAtivo
      if (p) {
        p.draws++
        if (tipo === this.gl.TRIANGLES) p.tris += n / 3 * (instancias || 1)
      }
      if (instancias) this.inst.draw(tipo, inicio, n, instancias)
      else this.gl.drawArrays(tipo, inicio, n)
    }
    upload (g) {
      const gl = this.gl
      const feitos = new Map()
      const buf = a => {
        if (feitos.has(a)) return feitos.get(a)
        const b = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, b)
        gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW)
        feitos.set(a, b)
        return b
      }
      return { g, p: buf(g.p), n: buf(g.n), s: buf(g.sm), u: buf(g.uv), f: g.fn ? buf(g.fn) : null, l: g.uv2 ? buf(g.uv2) : null, c: g.cor ? buf(g.cor) : null, count: g.count }
    }
    geo (key, make) {
      if (this.geos[key]) return this.geos[key]
      const r = this.upload(make())
      r.fixa = this.v2
      this.geos[key] = r
      return r
    }
    vaoDe (G, copias) {
      const nome = copias ? 'vi' : 'va'
      if (G[nome]) return G[nome]
      const va = this.montaVao(G, copias ? this.inst.buf : null)
      G[nome] = va
      return va
    }
    montaVao (G, bufCopias) {
      const gl = this.gl
      const va = gl.createVertexArray()
      gl.bindVertexArray(va)
      const bind = (loc, b, n, tipo, norm) => {
        if (!b) return
        gl.bindBuffer(gl.ARRAY_BUFFER, b)
        gl.enableVertexAttribArray(loc)
        gl.vertexAttribPointer(loc, n, tipo || gl.FLOAT, !!norm, 0, 0)
      }
      bind(0, G.p, 3)
      bind(1, G.n, 3)
      bind(2, G.s, 3)
      bind(3, G.u, 2)
      bind(4, G.f || G.n, 3)
      bind(6, G.c, 4, gl.UNSIGNED_BYTE, true)
      if (bufCopias) {
        gl.bindBuffer(gl.ARRAY_BUFFER, bufCopias)
        for (const j of [0, 1, 2, 3, 4]) {
          gl.enableVertexAttribArray(7 + j)
          gl.vertexAttribPointer(7 + j, 4, gl.FLOAT, false, 80, j * 16)
          gl.vertexAttribDivisor(7 + j, 1)
        }
      }
      gl.bindVertexArray(null)
      return va
    }
    copiasGPU (c) {
      const gl = this.gl
      const todas = this.copiasBuf || (this.copiasBuf = new Map())
      let q = c.gpu
      if (!q || q.dona !== this) {
        if (todas.size > 80) {
          for (const [k, x] of todas) {
            if (x.ref.deref()) continue
            todas.delete(k)
            gl.deleteBuffer(x.b)
            if (x.va) gl.deleteVertexArray(x.va)
          }
        }
        q = { dona: this, b: gl.createBuffer(), v: -1, tam: 0, va: null, G: null, ref: new WeakRef(c) }
        Object.defineProperty(c, 'gpu', { value: q, writable: true, configurable: true, enumerable: false })
        todas.set(q, q)
      }
      if (q.v !== c.v) {
        q.v = c.v
        const d = c.dados.length > c.n * 20 ? c.dados.subarray(0, c.n * 20) : c.dados
        gl.bindBuffer(gl.ARRAY_BUFFER, q.b)
        if (d.byteLength > q.tam || q.tam > d.byteLength * 4 + 65536) {
          gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW)
          q.tam = d.byteLength
        } else gl.bufferSubData(gl.ARRAY_BUFFER, 0, d)
      }
      return q
    }
    vaoCopias (G, c) {
      const q = this.copiasGPU(c)
      if (q.va && q.G === G) return q.va
      if (q.va) {
        this.gl.soltaVao()
        this.gl.deleteVertexArray(q.va)
      }
      q.G = G
      q.va = this.montaVao(G, q.b)
      return q.va
    }
    ligaAtr (loc, b, n) {
      if (!(loc >= 0)) return
      const gl = this.gl
      gl.bindBuffer(gl.ARRAY_BUFFER, b)
      gl.enableVertexAttribArray(loc)
      gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0)
    }
    corVertice (loc, b) {
      if (!(loc >= 0)) return
      const gl = this.gl
      if (b) {
        gl.bindBuffer(gl.ARRAY_BUFFER, b)
        gl.enableVertexAttribArray(loc)
        gl.vertexAttribPointer(loc, 4, gl.UNSIGNED_BYTE, true, 0, 0)
      } else {
        gl.disableVertexAttribArray(loc)
        gl.vertexAttrib4f(loc, 1, 1, 1, 1)
      }
    }
    malhaSombra (m, assets) {
      const id = m.shape === 'model' && m.modelSombra
      if (!id || !assets || !assets.model || !assets.model[id]) return m
      const c = this.proxSombra || (this.proxSombra = new Map())
      let p = c.get(id)
      if (!p) c.set(id, p = { shape: 'model', model: id })
      return p
    }
    geoFor (m, assets, e) {
      const G = this.geoBase(m, assets, e)
      const sk = e && this.skins ? this.skins.get(e) : null
      return sk && G && G.g ? this.skinned(e, G, sk) : G
    }
    geoVisivel (m, o, e, selecionado) {
      if (o.scene.lodAdaptativo === true && !selecionado && !this.passeReflexo && !m.naCamera && !m.geo && !m.arred && !m.gizmo && m.shape === 'sphere' && !this.skins?.has(e)) {
        const C = this.cam
        const z = -((e.x - C.eye[0]) * C.V[2] + (e.y - C.eye[1]) * C.V[6] + (e.z - C.eye[2]) * C.V[10])
        const raio = Math.max(Math.abs(e.sx), Math.abs(e.sy), Math.abs(e.sz)) / 2
        const px = C.P[5] * this.cv.height * raio / Math.max(0.01, z - raio)
        const niveis = this.niveisLOD || (this.niveisLOD = new WeakMap())
        const antes = niveis.get(e) || 0
        const nivel = px < (antes === 2 ? 12 : 9) ? 2 : px < (antes > 0 ? 30 : 24) ? 1 : 0
        niveis.set(e, nivel)
        if (nivel === 2) return this.geo('sphere:lod2', () => GEO.sphere(8, 5))
        if (nivel === 1) return this.geo('sphere:lod1', () => GEO.sphere(14, 8))
      }
      return this.geoFor(m, o.assets, e)
    }
    pesosEsqueleto (g, ossos, ws) {
      if (!this.skw) this.skw = new WeakMap()
      let wm = this.skw.get(g)
      if (!wm) {
        wm = new Map()
        this.skw.set(g, wm)
      }
      let W = wm.get(ws)
      if (!W) {
        if (g.skin && g.skin.ids) {
          const idx = new Map(ossos.map((o, i) => [o.id, i]))
          const J = new Uint8Array(g.count * 4)
          const Wt = new Float32Array(g.count * 4)
          let k = 0
          while (k < g.count * 4) {
            const bi = idx.get(g.skin.ids[g.skin.j[k]])
            if (bi !== undefined && g.skin.w[k] > 0) {
              J[k] = bi
              Wt[k] = g.skin.w[k]
            }
            k++
          }
          W = { J, W: Wt }
        } else W = SK.weights(g, ossos)
        if (wm.size > 6) wm.delete(wm.keys().next().value)
        wm.set(ws, W)
      }
      return W
    }
    skinned (e, G, sk) {
      if (!this.skc) this.skc = new WeakMap()
      const g = G.g
      const ws = SK.sig(sk.ossos)
      const W = this.pesosEsqueleto(g, sk.ossos, ws)
      const gl = this.gl
      let c = this.skc.get(e)
      if (!c || c.base !== g) {
        if (c) for (const b of [c.p, c.n, c.s]) gl.deleteBuffer(b)
        const out = { p: new Float32Array(g.count * 3), n: new Float32Array(g.count * 3), sm: new Float32Array(g.count * 3), uv: g.uv, count: g.count, min: g.min, max: g.max, groups: g.groups, real: g.real }
        c = { base: g, out, p: gl.createBuffer(), n: gl.createBuffer(), s: gl.createBuffer(), stamp: -1, ws: '' }
        this.skc.set(e, c)
      }
      if (c.stamp !== sk.stamp || c.ws !== ws) {
        SK.apply(g, W.J, W.W, sk.mats, c.out)
        for (const [b, a] of [[c.p, c.out.p], [c.n, c.out.n], [c.s, c.out.sm]]) {
          gl.bindBuffer(gl.ARRAY_BUFFER, b)
          gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW)
        }
        c.stamp = sk.stamp
        c.ws = ws
      }
      return { g: c.out, p: c.p, n: c.n, s: c.s, u: G.u, f: null, count: g.count }
    }
    geoBase (m, assets, e) {
      if (m.shape === 'model' && m.model) {
        const M_ = this.geosM || (this.geosM = new Map())
        let G = M_.get(m.model)
        if (G) return G
        if (assets && assets.model[m.model]) {
          G = this.geo('m:' + m.model, () => assets.model[m.model])
          M_.set(m.model, G)
          return G
        }
      }
      const bw = Number(m.arred) || 0
      if (m.shape === 'terreno') {
        if (!m.ter) m.ter = TER.novo(129, 64)
        if (!this.ters) this.ters = new WeakMap()
        const old = this.ters.get(m.ter)
        const ver = m.ter.ver || 0
        if (old && old.ver === ver) return old.r
        if (old) for (const b of [old.r.p, old.r.n, old.r.s, old.r.u, old.r.f]) if (b) this.gl.deleteBuffer(b)
        const r = this.upload(TER.geo(m.ter))
        this.ters.set(m.ter, { ver, r })
        return r
      }
      if (m.geo && m.geo.raw) {
        if (!this.raws) this.raws = new WeakMap()
        const old = this.raws.get(m.geo)
        if (old) return old
        const R0 = m.geo.raw
        const r = this.upload({ p: R0.p, n: R0.n, uv: R0.uv, sm: R0.n, fn: R0.n, count: R0.p.length / 3, min: [-1, -1, -1], max: [1, 1, 1] })
        this.raws.set(m.geo, r)
        if (!this.rawLista) this.rawLista = []
        this.rawLista.push([new WeakRef(m.geo), r])
        if (this.rawLista.length > 64) {
          const vivos = []
          for (const x of this.rawLista) {
            if (x[0].deref()) vivos.push(x)
            else for (const b of [x[1].p, x[1].n, x[1].s, x[1].u, x[1].f]) if (b) this.gl.deleteBuffer(b)
          }
          this.rawLista = vivos
        }
        return r
      }
      if (bw > 0 && m.shape !== 'model' && m.shape !== 'plane') {
        const sc = e ? [e.sx, e.sy, e.sz].map(x => Math.abs(x === undefined ? 1 : Number(x) || 1)) : [1, 1, 1]
        const ed = m.shape === 'editavel' && m.geo
        if (!this.bevs) this.bevs = new Map()
        if (!this.gid) this.gid = new WeakMap()
        let gk = ''
        if (ed) {
          if (!this.gid.has(m.geo)) {
            this.gidN = (this.gidN || 0) + 1
            this.gid.set(m.geo, this.gidN)
          }
          gk = this.gid.get(m.geo) + '.' + (m.geo.ver || 0)
        }
        const seg = Math.max(1, Math.min(8, Math.round(Number(m.arredSeg) || 3)))
        const key = [m.shape, gk, bw, seg, sc.map(x => Math.round(x * 1000)).join(','), m.suave || 'auto'].join('|')
        if (!this.bevs.has(key)) {
          if (!this.prims) this.prims = {}
          const base = ed ? m.geo : this.prims[m.shape] || (this.prims[m.shape] = primGeo(m.shape))
          const res = bevelGeo(base, sharpEdges(base, 30), bw, seg, sc)
          this.bevs.set(key, res.n ? this.upload(polyGeo(res, m.suave || 'auto')) : null)
          if (this.bevs.size > 48) {
            const first = this.bevs.entries().next().value
            if (first[1]) for (const b of [first[1].p, first[1].n, first[1].s, first[1].u, first[1].f]) if (b) this.gl.deleteBuffer(b)
            this.bevs.delete(first[0])
          }
        }
        const hit = this.bevs.get(key)
        if (hit) return hit
      }
      if (m.shape === 'editavel' && m.geo) {
        if (!this.polys) this.polys = new WeakMap()
        const old = this.polys.get(m.geo)
        const ver = m.geo.ver || 0
        const mode = m.suave || 'auto'
        if (old && old.ver === ver && old.mode === mode) return old.r
        if (old) for (const b of [old.r.p, old.r.n, old.r.s, old.r.u, old.r.f]) if (b) this.gl.deleteBuffer(b)
        const r = this.upload(polyGeo(m.geo, mode))
        this.polys.set(m.geo, { ver, mode, r })
        return r
      }
      if (m.shape === 'model' && m.model && assets && assets.model[m.model]) return this.geo('m:' + m.model, () => assets.model[m.model])
      if (m.shape === 'prisma' || m.shape === 'rampa' || m.shape === 'piramide') return this.geo(m.shape, () => polyGeo(primGeo(m.shape), 'facetado'))
      const k = GEO[m.shape] ? m.shape : 'cube'
      return this.geo(k, GEO[k])
    }
    tex (key, img, pixel, lm) {
      const id = key + (pixel ? ':px' : '') + (lm ? ':' + lm : '')
      if (this.texs[id]) return this.texs[id]
      const gl = this.gl
      const cv = document.createElement('canvas')
      cv.width = pot(img.naturalWidth || img.width || 1)
      cv.height = pot(img.naturalHeight || img.height || 1)
      const c = cv.getContext('2d')
      c.imageSmoothingEnabled = !pixel
      c.drawImage(img, 0, 0, cv.width, cv.height)
      const t = gl.createTexture()
      const bytes = this.bytesTex || (this.bytesTex = new WeakMap())
      let w = cv.width, h = cv.height, tamanho = w * h * 4
      while (!lm && (w > 1 || h > 1)) {
        w = Math.max(1, w >> 1)
        h = Math.max(1, h >> 1)
        tamanho += w * h * 4
      }
      if (t) bytes.set(t, tamanho)
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, pixel ? gl.NEAREST : gl.LINEAR)
      if (lm) {
        if (lm !== 'sky') gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        this.texs[id] = t
        return t
      }
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      const an = gl.getExtension('EXT_texture_filter_anisotropic') || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic')
      if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 1))
      this.texs[id] = t
      return t
    }
    forget (key) {
      for (const t of this.lagosAlvos || []) t.sig = null
      for (const k of Object.keys(this.texs)) {
        if (k === key || k.startsWith(key + ':')) {
          this.gl.deleteTexture(this.texs[k])
          delete this.texs[k]
        }
      }
      if (this.geosM?.delete(key)) this.geoVer = ++geoVers
      const g = this.geos['m:' + key]
      if (g) {
        for (const v of [g.va, g.vi]) {
          if (!v) continue
          this.gl.soltaVao()
          this.gl.deleteVertexArray(v)
        }
        for (const b of [g.p, g.n, g.s, g.u, g.f, g.l, g.c]) if (b) this.gl.deleteBuffer(b)
        delete this.geos['m:' + key]
      }
      if (this.alfaC) delete this.alfaC[key]
      if (this.sh) this.sh.sig = []
    }
    beams (o) {
      const D = this.lightData
      if (!D) return
      const list = D.lights.filter(e => e.c.light.tipo === 'cone' && Number(e.c.light.feixe) > 0)
      if (!list.length) return
      const gl = this.gl
      if (!this.bprog) {
        this.bprog = this.program(BVS, BFS)
        const p = this.bprog
        this.bloc = { aP: gl.getAttribLocation(p, 'aP'), aN: gl.getAttribLocation(p, 'aN'), uM: gl.getUniformLocation(p, 'uM'), uV: gl.getUniformLocation(p, 'uV'), uP: gl.getUniformLocation(p, 'uP'), uCol: gl.getUniformLocation(p, 'uCol'), uK: gl.getUniformLocation(p, 'uK') }
        const pos = []
        const nor = []
        const n = 28
        Array.from({ length: n }).forEach((x, i) => {
          const a0 = i / n * Math.PI * 2
          const a1 = (i + 1) / n * Math.PI * 2
          const r2 = Math.SQRT1_2
          pos.push(0, 0, 0, Math.cos(a0), Math.sin(a0), -1, Math.cos(a1), Math.sin(a1), -1)
          nor.push(Math.cos((a0 + a1) / 2) * r2, Math.sin((a0 + a1) / 2) * r2, r2, Math.cos(a0) * r2, Math.sin(a0) * r2, r2, Math.cos(a1) * r2, Math.sin(a1) * r2, r2)
        })
        this.beamP = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, this.beamP)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW)
        this.beamN = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, this.beamN)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(nor), gl.STATIC_DRAW)
        this.beamCount = pos.length / 3
      }
      const B = this.bloc
      gl.useProgram(this.bprog)
      gl.uniformMatrix4fv(B.uV, false, this.cam.V)
      gl.uniformMatrix4fv(B.uP, false, this.cam.P)
      gl.bindBuffer(gl.ARRAY_BUFFER, this.beamP)
      gl.enableVertexAttribArray(B.aP)
      gl.vertexAttribPointer(B.aP, 3, gl.FLOAT, false, 0, 0)
      gl.bindBuffer(gl.ARRAY_BUFFER, this.beamN)
      gl.enableVertexAttribArray(B.aN)
      gl.vertexAttribPointer(B.aN, 3, gl.FLOAT, false, 0, 0)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE)
      gl.depthMask(false)
      gl.disable(gl.CULL_FACE)
      for (const e of list) {
        const lt = e.c.light
        const i = D.lights.indexOf(e)
        const d = [D.pd[i * 4], D.pd[i * 4 + 1], D.pd[i * 4 + 2]]
        const len = Math.min(lt.range || 8, 16)
        const rad = Math.tan(Math.max(1, Math.min(80, lt.angulo === undefined ? 35 : lt.angulo)) * Math.PI / 180) * len
        const z = [-d[0], -d[1], -d[2]]
        const xa = norm3(cross3(Math.abs(z[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], z))
        const ya = cross3(z, xa)
        gl.uniformMatrix4fv(B.uM, false, new Float32Array([xa[0] * rad, xa[1] * rad, xa[2] * rad, 0, ya[0] * rad, ya[1] * rad, ya[2] * rad, 0, z[0] * len, z[1] * len, z[2] * len, 0, e.x || 0, (e.y || 0) + (Number(lt.alto) || 0), e.z || 0, 1]))
        gl.uniform3f(B.uCol, D.pc[i * 3], D.pc[i * 3 + 1], D.pc[i * 3 + 2])
        gl.uniform1f(B.uK, Number(lt.feixe) * 0.32)
        this.desenhaArrays(gl.TRIANGLES, 0, this.beamCount)
      }
      gl.disableVertexAttribArray(B.aP)
      gl.disableVertexAttribArray(B.aN)
      gl.depthMask(true)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      gl.useProgram(this.prog)
      if (this.loc.uSemLuz) gl.uniform1f(this.loc.uSemLuz, 0)
    }
    desenhaFluido (e, st, o) {
      const gl = this.gl
      const c = e.c.liquido
      const D = this.lightData
      const alpha = c.alpha === undefined ? 0.9 : Math.max(0, Math.min(1, Number(c.alpha) || 0))
      if (alpha === 0) return true
      const raio = Number(c.tamanho) > 0 ? Number(c.tamanho) : 0.05
      const estados = this.malhasFluido || (this.malhasFluido = new WeakMap())
      let cache = estados.get(st)
      if (!cache) {
        cache = { gpu: gl.createBuffer(), t: -Infinity, n: 0, vertices: 0 }
        estados.set(st, cache)
      }
      if (cache.raio !== raio || cache.particulas !== st.p || st.t < cache.t || st.t - cache.t >= 1 / 30 - 0.00001 || Math.abs(st.n - cache.n) > Math.max(12, st.n * 0.08)) {
        cache.vertices = malhaFluido(e, st, cache, raio) / 6
        cache.raio = raio
        cache.particulas = st.p
        cache.n = st.n
        cache.t = st.t
        if (cache.vertices && cache.gpu) {
          gl.bindBuffer(gl.ARRAY_BUFFER, cache.gpu)
          gl.bufferData(gl.ARRAY_BUFFER, cache.buf.subarray(0, cache.vertices * 6), gl.DYNAMIC_DRAW)
        }
      }
      if (!cache.vertices || !cache.gpu) return false
      if (!this.fluidoProg) {
        const prog = this.program(FLUIDO_VS, FLUIDO_FS)
        const F = { prog, aP: gl.getAttribLocation(prog, 'aP'), aN: gl.getAttribLocation(prog, 'aN') }
        for (const nome of ['uV', 'uP', 'uCam', 'uTom', 'uBorda', 'uCeu', 'uSol', 'uLuz', 'uFog', 'uK', 'uLamp[0]', 'uLampCor[0]', 'uLampDir[0]']) F[nome] = gl.getUniformLocation(prog, nome)
        F.lamp = new Float32Array(8)
        F.cores = new Float32Array(6)
        F.dirs = new Float32Array(8)
        this.fluidoProg = F
      }
      const F = this.fluidoProg
      const sol = D.lights.findIndex(e => e.c.light.tipo === 'sol')
      const luz = sol < 0 ? D.sun : D.pc.subarray(sol * 3, sol * 3 + 3)
      const tom = hex(c.c1 || '#2f8fff')
      const suave = 0.18 + (tom[0] + tom[1] + tom[2]) * 0.07
      const t = o.time === undefined ? st.t || 0 : o.time
      gl.useProgram(F.prog)
      gl.uniformMatrix4fv(F.uV, false, this.cam.V)
      gl.uniformMatrix4fv(F.uP, false, this.cam.P)
      gl.uniform3fv(F.uCam, this.cam.eye)
      gl.uniform3f(F.uTom, suave + tom[0] * 0.56, suave + tom[1] * 0.56, suave + tom[2] * 0.56)
      gl.uniform3fv(F.uBorda, hex(c.c2 || '#bfe6ff'))
      gl.uniform3fv(F.uCeu, this.envTop || D.fogC)
      gl.uniform3fv(F.uSol, this.aguaSol(o))
      gl.uniform3fv(F.uLuz, luz)
      gl.uniform3fv(F.uFog, D.fogC)
      F.lamp.fill(0)
      const locais = []
      D.lights.forEach((l, i) => {
        if (l.c.light.tipo === 'sol') return
        const k = i * 4
        const d2 = (D.pl[k] - e.x) ** 2 + (D.pl[k + 1] - e.y) ** 2 + (D.pl[k + 2] - e.z) ** 2
        locais.push({ i, d2 })
      })
      locais.sort((a, b) => a.d2 - b.d2).slice(0, 2).forEach(({ i }, j) => {
        F.lamp.set(D.pl.subarray(i * 4, i * 4 + 4), j * 4)
        F.cores.set(D.pc.subarray(i * 3, i * 3 + 3), j * 3)
        F.dirs.set(D.pd.subarray(i * 4, i * 4 + 3), j * 4)
        F.dirs[j * 4 + 3] = D.pd[i * 4 + 3] === 1 ? D.pk[i * 4] : 2
      })
      gl.uniform4fv(F['uLamp[0]'], F.lamp)
      gl.uniform3fv(F['uLampCor[0]'], F.cores)
      gl.uniform4fv(F['uLampDir[0]'], F.dirs)
      gl.bindBuffer(gl.ARRAY_BUFFER, cache.gpu)
      gl.enableVertexAttribArray(F.aP)
      gl.vertexAttribPointer(F.aP, 3, gl.FLOAT, false, 24, 0)
      gl.enableVertexAttribArray(F.aN)
      gl.vertexAttribPointer(F.aN, 3, gl.FLOAT, false, 24, 12)
      gl.disable(gl.CULL_FACE)
      gl.disable(gl.BLEND)
      gl.colorMask(false, false, false, false)
      gl.uniform4f(F.uK, alpha, t, D.fog, 1)
      this.desenhaArrays(gl.TRIANGLES, 0, cache.vertices)
      gl.colorMask(true, true, true, true)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      gl.depthMask(false)
      gl.depthFunc(gl.EQUAL)
      gl.uniform4f(F.uK, alpha, t, D.fog, 0)
      this.desenhaArrays(gl.TRIANGLES, 0, cache.vertices)
      gl.depthFunc(gl.LESS)
      gl.depthMask(true)
      gl.disable(gl.BLEND)
      gl.disableVertexAttribArray(F.aP)
      gl.disableVertexAttribArray(F.aN)
      gl.useProgram(this.prog)
      return true
    }
    liquids (o) {
      const D = this.lightData
      if (!D) return
      const list = []
      for (const item of o.liq || []) {
        const [e, st] = item
        if (!st?.n || !st.p) continue
        const c = e.c.liquido
        if (c.superficieContinua !== false && (!c.preset || c.preset === 'agua') && this.desenhaFluido(e, st, o)) continue
        list.push(item)
      }
      if (!list.length) return
      const gl = this.gl
      if (!this.qprog) {
        this.qprog = this.program(QVS, QFS)
        const p = this.qprog
        this.qloc = { aP: gl.getAttribLocation(p, 'aP'), aO: gl.getAttribLocation(p, 'aO') }
        for (const u of ['uV', 'uP', 'uR', 'uAmb', 'uSunCol', 'uPL', 'uPC', 'uPD', 'uPK', 'uFogD', 'uFogC', 'uC1', 'uC2', 'uGlow', 'uA']) this.qloc[u] = gl.getUniformLocation(p, u)
        this.qbuf = gl.createBuffer()
      }
      const Lc = this.qloc
      gl.useProgram(this.qprog)
      gl.uniformMatrix4fv(Lc.uV, false, this.cam.V)
      gl.uniformMatrix4fv(Lc.uP, false, this.cam.P)
      gl.uniform3f(Lc.uAmb, D.amb[0], D.amb[1], D.amb[2])
      gl.uniform3f(Lc.uSunCol, D.sun[0], D.sun[1], D.sun[2])
      gl.uniform4fv(Lc.uPL, D.pl)
      gl.uniform3fv(Lc.uPC, D.pc)
      gl.uniform4fv(Lc.uPD, D.pd)
      gl.uniform4fv(Lc.uPK, D.pk)
      gl.uniform1f(Lc.uFogD, D.fog)
      gl.uniform3f(Lc.uFogC, D.fogC[0], D.fogC[1], D.fogC[2])
      const C = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]
      for (const [e, st] of list) {
        const c = e.c.liquido
        const L = (o.liqs || {})[c.preset] || {}
        const n = st.n
        const buf = new Float32Array(n * 6 * 5)
        let k = 0
        let i = 0
        while (i < n) {
          const x = st.p[i * 3]
          const y = st.p[i * 3 + 1]
          const z = st.p[i * 3 + 2]
          for (const q of C) {
            buf[k] = x
            buf[k + 1] = y
            buf[k + 2] = z
            buf[k + 3] = q[0]
            buf[k + 4] = q[1]
            k += 5
          }
          i++
        }
        const c1 = hex(c.c1 || L.c1 || '#2f8fff')
        const c2 = hex(c.c2 || L.c2 || '#bfe6ff')
        gl.uniform3f(Lc.uC1, c1[0], c1[1], c1[2])
        gl.uniform3f(Lc.uC2, c2[0], c2[1], c2[2])
        gl.uniform1f(Lc.uGlow, L.glow || 0)
        const al = c.alpha === undefined ? 0.9 : Number(c.alpha)
        gl.uniform1f(Lc.uA, Math.max(0.1, Math.min(1, al)))
        gl.uniform1f(Lc.uR, (Number(c.tamanho) || 0.05) * 1.3)
        if (al < 0.99) {
          gl.enable(gl.BLEND)
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
        } else gl.disable(gl.BLEND)
        gl.bindBuffer(gl.ARRAY_BUFFER, this.qbuf)
        gl.bufferData(gl.ARRAY_BUFFER, buf, gl.DYNAMIC_DRAW)
        gl.enableVertexAttribArray(Lc.aP)
        gl.vertexAttribPointer(Lc.aP, 3, gl.FLOAT, false, 20, 0)
        gl.enableVertexAttribArray(Lc.aO)
        gl.vertexAttribPointer(Lc.aO, 2, gl.FLOAT, false, 20, 12)
        this.desenhaArrays(gl.TRIANGLES, 0, n * 6)
        gl.disableVertexAttribArray(Lc.aP)
        gl.disableVertexAttribArray(Lc.aO)
      }
      gl.disable(gl.BLEND)
      gl.useProgram(this.prog)
      if (this.loc.uSemLuz) gl.uniform1f(this.loc.uSemLuz, 0)
    }
    luzesVagalume (o, max) {
      if (!o.look) return []
      const candidatas = []
      for (const [e, st] of o.parts || []) {
        if (e.c.particles.preset !== 'vagalumes') continue
        for (const p of st.list) {
          const a = o.look(p, e.c.particles).a
          if (a > 0.7) candidatas.push({ p, a })
        }
      }
      candidatas.sort((a, b) => b.a - a.a)
      return candidatas.slice(0, Math.min(2, max)).map(({ p, a }) => ({
        x: p.x, y: p.y, z: p.z,
        c: { light: { tipo: 'ponto', color: '#e9ffaa', power: a * 0.35, range: 0.9, sombra: false } }
      }))
    }
    forcaFeixe (o, p) {
      let luz = 0
      const D = this.lightData
      D.lights.forEach((e, i) => {
        const l = e.c.light
        if (!luzTemRaios(e, o) && !(l.tipo === 'cone' && Number(l.feixe) > 0)) return
        if (l.tipo === 'sol') {
          luz = Math.max(luz, Math.min(1, Number(l.raios)))
          return
        }
        const j = i * 4
        const x = p.x - D.pl[j], y = p.y - D.pl[j + 1], z = p.z - D.pl[j + 2]
        const d = Math.hypot(x, y, z)
        const dot = (x * D.pd[j] + y * D.pd[j + 1] + z * D.pd[j + 2]) / Math.max(0.001, d)
        const f = l.tipo === 'cone' ? Math.max(0, Math.min(1, (dot - D.pk[j]) * 9)) : 1
        luz = Math.max(luz, f * Math.max(0, 1 - d / D.pl[j + 3]))
      })
      return luz
    }
    aneisPetalas (list) {
      const arr = []
      const op = []
      for (const [, st] of list) for (const a of st?.aneis || []) {
        const r = 0.04 + a.t * 0.65
        const k = Math.max(0, 1 - a.t / 0.75)
        for (const j of Array.from({ length: 20 }, (_, i) => i)) {
          const p = j * Math.PI / 10
          const q = p + Math.PI / 10
          arr.push(a.x + Math.cos(p) * r, a.y, a.z + Math.sin(p) * r, a.x + Math.cos(q) * r, a.y, a.z + Math.sin(q) * r)
          op.push(k, k)
        }
      }
      this.segs(arr, [0.62, 0.78, 1, 0.55], true, op)
    }
    parts (o) {
      const D = this.lightData
      const list = o.parts || []
      if (!D || !list.length || !o.look) return
      this.aneisPetalas(list)
      const V = this.cam.V
      const add = []
      const nor = []
      for (const [e, st] of list) {
        if (!st || !st.list.length) continue
        for (const p of st.list) {
          const v = o.look(p, e.c.particles)
          if (v.d.feixe) v.a *= this.forcaFeixe(o, p)
          if (v.a <= 0.003) continue
          const dz = V[2] * p.x + V[6] * p.y + V[10] * p.z + V[14]
          if (dz > -0.05) continue
          const tgt = v.d.glow ? add : nor
          tgt.push([p, v, dz])
        }
      }
      if (!add.length && !nor.length) return
      nor.sort((a, b) => a[2] - b[2])
      const gl = this.gl
      if (!this.pprog) {
        this.pprog = this.program(PVS, PFS)
        const p = this.pprog
        this.ploc = { aP: gl.getAttribLocation(p, 'aP'), aO: gl.getAttribLocation(p, 'aO'), aC: gl.getAttribLocation(p, 'aC'), aS: gl.getAttribLocation(p, 'aS'), aGiro: gl.getAttribLocation(p, 'aGiro') }
        for (const u of ['uV', 'uP', 'uAmb', 'uSunCol', 'uPL', 'uPC', 'uPD', 'uPK', 'uFogD', 'uFogC', 'uAdd']) this.ploc[u] = gl.getUniformLocation(p, u)
        this.pbuf = gl.createBuffer()
      }
      const Lc = this.ploc
      gl.useProgram(this.pprog)
      gl.uniformMatrix4fv(Lc.uV, false, V)
      gl.uniformMatrix4fv(Lc.uP, false, this.cam.P)
      gl.uniform3f(Lc.uAmb, D.amb[0], D.amb[1], D.amb[2])
      gl.uniform3f(Lc.uSunCol, D.sun[0], D.sun[1], D.sun[2])
      gl.uniform4fv(Lc.uPL, D.pl)
      gl.uniform3fv(Lc.uPC, D.pc)
      gl.uniform4fv(Lc.uPD, D.pd)
      gl.uniform4fv(Lc.uPK, D.pk)
      gl.uniform1f(Lc.uFogD, D.fog)
      gl.uniform3f(Lc.uFogC, D.fogC[0], D.fogC[1], D.fogC[2])
      gl.bindBuffer(gl.ARRAY_BUFFER, this.pbuf)
      const F = 14
      const S = F * 4
      for (const [k, ab] of [[0, 'aP'], [3, 'aO'], [5, 'aC'], [9, 'aS'], [11, 'aGiro']]) {
        gl.enableVertexAttribArray(Lc[ab])
        gl.vertexAttribPointer(Lc[ab], (ab === 'aP' || ab === 'aGiro') ? 3 : ab === 'aC' ? 4 : 2, gl.FLOAT, false, S, k * 4)
      }
      gl.enable(gl.BLEND)
      gl.depthMask(false)
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]
      for (const [arr, isAdd] of [[nor, false], [add, true]]) {
        if (!arr.length) continue
        const buf = new Float32Array(arr.length * 6 * F)
        let j = 0
        for (const [p, v] of arr) {
          const lit = v.d.lit ? 1 : 0
          const brilho = v.d.pisca ? 1.8 : 1
          for (const c of corners) {
            buf[j] = p.x
            buf[j + 1] = p.y
            buf[j + 2] = p.z
            buf[j + 3] = c[0]
            buf[j + 4] = c[1]
            buf[j + 5] = v.r * brilho / 255
            buf[j + 6] = v.g * brilho / 255
            buf[j + 7] = v.b * brilho / 255
            buf[j + 8] = Math.min(1, v.a)
            buf[j + 9] = v.s
            buf[j + 10] = lit
            buf[j + 11] = v.d.forma || 0
            buf[j + 12] = p.seed * 6.28 + p.age * (p.noChao ? 0.7 : 2.8)
            buf[j + 13] = p.noChao ? 0.05 : 0.5 + p.age * 3.2
            j += F
          }
        }
        gl.bufferData(gl.ARRAY_BUFFER, buf, gl.DYNAMIC_DRAW)
        gl.uniform1f(Lc.uAdd, isAdd ? 1 : 0)
        gl.blendFunc(gl.SRC_ALPHA, isAdd ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA)
        this.desenhaArrays(gl.TRIANGLES, 0, arr.length * 6)
      }
      for (const ab of ['aP', 'aO', 'aC', 'aS', 'aGiro']) gl.disableVertexAttribArray(Lc[ab])
      gl.depthMask(true)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      gl.useProgram(this.prog)
      if (this.loc.uSemLuz) gl.uniform1f(this.loc.uSemLuz, 0)
    }
    segs (arr, rgba, depth, opacidades) {
      if (!arr.length) return
      const gl = this.gl
      gl.useProgram(this.lprog)
      gl.uniformMatrix4fv(this.lloc.uV, false, this.cam.V)
      gl.uniformMatrix4fv(this.lloc.uP, false, this.cam.P)
      gl.uniform4f(this.lloc.uC, rgba[0], rgba[1], rgba[2], rgba[3])
      if (!this.segBuf) this.segBuf = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, this.segBuf)
      gl.bufferData(gl.ARRAY_BUFFER, ArrayBuffer.isView(arr) ? arr : new Float32Array(arr), gl.DYNAMIC_DRAW)
      gl.enableVertexAttribArray(this.lloc.aP)
      gl.vertexAttribPointer(this.lloc.aP, 3, gl.FLOAT, false, 0, 0)
      const graduado = opacidades && opacidades.length === arr.length / 3
      if (graduado) {
        if (!this.segLuzBuf) this.segLuzBuf = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, this.segLuzBuf)
        gl.bufferData(gl.ARRAY_BUFFER, opacidades, gl.DYNAMIC_DRAW)
        gl.enableVertexAttribArray(this.lloc.aA)
        gl.vertexAttribPointer(this.lloc.aA, 1, gl.FLOAT, false, 0, 0)
        gl.uniform1f(this.lloc.uChuva, 1)
      }
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      if (!depth) gl.disable(gl.DEPTH_TEST)
      this.desenhaArrays(gl.LINES, 0, arr.length / 3)
      gl.enable(gl.DEPTH_TEST)
      gl.disableVertexAttribArray(this.lloc.aP)
      if (graduado) {
        gl.disableVertexAttribArray(this.lloc.aA)
        gl.uniform1f(this.lloc.uChuva, 0)
      }
      gl.useProgram(this.prog)
      if (this.loc.uSemLuz) gl.uniform1f(this.loc.uSemLuz, 0)
    }
    guides (o) {
      const out = []
      const P = (a, b) => out.push(a[0], a[1], a[2], b[0], b[1], b[2])
      const add = (a, d, k) => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k]
      const ring = (c, d, r, n) => {
        const up = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]
        const u = norm3(cross3(d, up))
        const v = cross3(d, u)
        const pts = []
        for (const i of Array.from({ length: n + 1 }, (x, j) => j)) {
          const t = i / n * Math.PI * 2
          pts.push([c[0] + (u[0] * Math.cos(t) + v[0] * Math.sin(t)) * r, c[1] + (u[1] * Math.cos(t) + v[1] * Math.sin(t)) * r, c[2] + (u[2] * Math.cos(t) + v[2] * Math.sin(t)) * r])
        }
        pts.slice(1).forEach((p, i) => P(pts[i], p))
        return pts
      }
      const lightSegs = []
      const camSegs = []
      const aguaSegs = []
      for (const e of o.ents) {
        if (e.hide || e.active === false) continue
        const p = [e.x || 0, (e.y || 0) + (e.c.light ? Number(e.c.light.alto) || 0 : 0), e.z || 0]
        if (e.c.light) {
          const lt = e.c.light
          const d = lightDir(e, o.ents)
          const n0 = out.length
          if (lt.tipo === 'sol') {
            const r = ring(p, d, 0.35, 16)
            for (const q of r.filter((x, i) => i % 4 === 0)) P(q, add(q, d, 1.6))
            P(p, add(p, d, 2.2))
          } else if (lt.tipo === 'cone') {
            const len = Math.min(lt.range || 8, 6)
            const ang = (lt.angulo === undefined ? 35 : lt.angulo) * Math.PI / 180
            const r = ring(add(p, d, len), d, Math.tan(ang) * len, 24)
            for (const q of r.filter((x, i) => i % 6 === 0)) P(p, q)
            P(p, add(p, d, len))
          }
          lightSegs.push(...out.splice(n0))
        } else if (e.c.agua) {
          const n0 = out.length
          const y = e.y || 0
          const R = 20
          for (const k of [-1, -0.5, 0, 0.5, 1]) {
            P([p[0] - R, y, p[2] + k * R], [p[0] + R, y, p[2] + k * R])
            P([p[0] + k * R, y, p[2] - R], [p[0] + k * R, y, p[2] + R])
          }
          aguaSegs.push(...out.splice(n0))
        } else if (e.c.camera || e.c.vigia) {
          const W = M.trs(0, 0, 0, e.rx || 0, e.ry || 0, e.rz || 0, 1, 1, 1)
          const f = [-W[8], -W[9], -W[10]]
          const u = [W[4], W[5], W[6]]
          const rr = [W[0], W[1], W[2]]
          const fov = ((e.c.camera || e.c.vigia).fov || 60) * Math.PI / 180
          const asp = e.c.vigia && !e.c.camera ? (Number(e.c.vigia.largura) || 320) / Math.max(1, Number(e.c.vigia.altura) || 180) : (o.aspect || 16 / 9)
          const dist = 3
          const hh = Math.tan(fov / 2) * dist
          const ww = hh * asp
          const c = add(p, f, dist)
          const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [c[0] + rr[0] * ww * a + u[0] * hh * b, c[1] + rr[1] * ww * a + u[1] * hh * b, c[2] + rr[2] * ww * a + u[2] * hh * b])
          const n0 = out.length
          for (const q of cs) P(p, q)
          cs.forEach((q, i) => P(q, cs[(i + 1) % 4]))
          const tp = [c[0] + u[0] * hh * 1.35, c[1] + u[1] * hh * 1.35, c[2] + u[2] * hh * 1.35]
          P([c[0] + u[0] * hh + rr[0] * ww * 0.3, c[1] + u[1] * hh + rr[1] * ww * 0.3, c[2] + u[2] * hh + rr[2] * ww * 0.3], tp)
          P([c[0] + u[0] * hh - rr[0] * ww * 0.3, c[1] + u[1] * hh - rr[1] * ww * 0.3, c[2] + u[2] * hh - rr[2] * ww * 0.3], tp)
          camSegs.push(...out.splice(n0))
        }
      }
      const sndSegs = []
      for (const e of o.ents) {
        const au = e.c.audio
        if (!au || !au.espacial || e.id !== o.sel || e.hide) continue
        const far = Number(au.alcance) > 0 ? Number(au.alcance) : 15
        const near = Number(au.perto) > 0 ? Math.min(far * 0.95, Number(au.perto)) : far * 0.15
        const c = [e.x || 0, e.y || 0, e.z || 0]
        const n0 = out.length
        ring(c, [0, 1, 0], far, 48)
        ring(c, [1, 0, 0], far, 48)
        ring(c, [0, 0, 1], far, 48)
        ring(c, [0, 1, 0], near, 32)
        sndSegs.push(...out.splice(n0))
      }
      this.segs(lightSegs, [1, 0.85, 0.4, 0.75])
      this.segs(camSegs, [0.49, 0.95, 1, 0.8])
      this.segs(aguaSegs, [0.2, 0.7, 1, 0.45], true)
      this.segs(sndSegs, [0.45, 0.95, 0.75, 0.7])
      const hb = []
      const hs = []
      for (const e of o.ents) {
        if (e.hide || e.active === false || e.layer === 'ui') continue
        if (!(e.c.body || e.solido) || !(o.hitboxes || e.id === o.sel)) continue
        const t0 = e.id === o.sel ? hs : hb
        const fl = o.hitForma ? o.hitForma(e) : null
        if (fl) {
          for (const x of fl) t0.push(x)
          continue
        }
        const b = o.hitBox ? o.hitBox(e) : null
        if (!b) continue
        const xs = b.x
        const ys = b.y
        const zs = b.z
        const v = [[xs[0], ys[0], zs[0]], [xs[1], ys[0], zs[0]], [xs[1], ys[0], zs[1]], [xs[0], ys[0], zs[1]], [xs[0], ys[1], zs[0]], [xs[1], ys[1], zs[0]], [xs[1], ys[1], zs[1]], [xs[0], ys[1], zs[1]]]
        const t = e.id === o.sel ? hs : hb
        for (const [a, c] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) t.push(...v[a], ...v[c])
      }
      this.segs(hb, [0.48, 0.88, 0.56, 0.45])
      this.segs(hs, [0.48, 0.88, 0.56, 0.95])
    }
    profundidadeInit () {
      if (this.passProfundidade) return this.passProfundidade
      const gl = this.gl
      const prog = this.program(SVS, SFS)
      const S = { prog, aP: gl.getAttribLocation(prog, 'aP'), aU: gl.getAttribLocation(prog, 'aU'), uM: gl.getUniformLocation(prog, 'uM'), uVP: gl.getUniformLocation(prog, 'uVP'), uInst: gl.getUniformLocation(prog, 'uInst'), copias: ['aI0', 'aI1', 'aI2', 'aI3'].map(a => gl.getAttribLocation(prog, a)), uLP: gl.getUniformLocation(prog, 'uLP'), uTex: gl.getUniformLocation(prog, 'uTex'), uUseTex: gl.getUniformLocation(prog, 'uUseTex'), uTile: gl.getUniformLocation(prog, 'uTile') }
      const target = (size, cube) => {
        const tex = gl.createTexture()
        const kind = cube ? gl.TEXTURE_CUBE_MAP : gl.TEXTURE_2D
        gl.bindTexture(kind, tex)
        const faces = cube ? [0, 1, 2, 3, 4, 5].map(i => gl.TEXTURE_CUBE_MAP_POSITIVE_X + i) : [gl.TEXTURE_2D]
        for (const f of faces) gl.texImage2D(f, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
        gl.texParameteri(kind, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
        gl.texParameteri(kind, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
        gl.texParameteri(kind, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(kind, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        const fb = gl.createFramebuffer()
        const rb = gl.createRenderbuffer()
        gl.bindRenderbuffer(gl.RENDERBUFFER, rb)
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, size, size)
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb)
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        gl.bindTexture(kind, null)
        return { tex, fb, rb, size, faces }
      }
      S.target = target
      S.alvoSol = size => {
        if (!this.v2) return target(size, false)
        const tex = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, tex)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, size, size, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL)
        const fb = gl.createFramebuffer()
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0)
        gl.drawBuffers([gl.NONE])
        gl.readBuffer(gl.NONE)
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        gl.bindTexture(gl.TEXTURE_2D, null)
        return { tex, fb, rb: null, size, faces: [gl.TEXTURE_2D], so: true }
      }
      this.passProfundidade = S
      return S
    }
    shadowInit () {
      if (this.sh) return this.sh
      const gl = this.gl
      const S = { ...this.profundidadeInit(), cubes: [], sig: [] }
      const target = S.target
      S.q = 'media'
      S.tam = k => {
        const Q = QUAL_SOMBRA[S.q]
        return Math.min(k < 3 ? Q[1] : Q[2], gl.getParameter(gl.MAX_CUBE_MAP_TEXTURE_SIZE) || 512)
      }
      S.sun = S.alvoSol(Math.min(QUAL_SOMBRA.media[0], gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048))
      S.sun0 = S.alvoSol(S.sun.size)
      S.semSol = this.v2 ? S.alvoSol(1).tex : null
      S.cubo = k => S.cubes[k] || (S.cubes[k] = target(S.tam(k), true))
      S.dummy2 = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, S.dummy2)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]))
      S.dummyC = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, S.dummyC)
      for (const i of [0, 1, 2, 3, 4, 5]) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]))
      gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
      gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
      this.sh = S
      return S
    }
    sombraQual (S, q) {
      if (S.q === q) return
      const gl = this.gl
      const livre = T => {
        if (!T) return
        gl.deleteTexture(T.tex)
        gl.deleteFramebuffer(T.fb)
        gl.deleteRenderbuffer(T.rb)
      }
      livre(S.sun)
      livre(S.sun0)
      for (const c of S.cubes) livre(c)
      S.cubes = []
      S.sig = []
      S.q = q
      const big = Math.min(QUAL_SOMBRA[q][0], gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048)
      S.sun = S.alvoSol(big)
      S.sun0 = S.alvoSol(big)
    }
    castSig (list) {
      const skins = this.skins && this.skins.size ? this.skins : null
      let a = 2166136261
      let b = 5381
      for (const it of list) {
        const e = it[0]
        const m = it[1]
        const modelo = m.modelSombra || m.model || m.shape
        if (it[7] !== modelo) {
          it[7] = modelo
          it[8] = numDe(modelo)
        }
        a = Math.imul(a ^ it[6], 16777619)
        a = Math.imul(a ^ it[8], 16777619)
        a = Math.imul(a ^ (e.x * 512 | 0), 16777619)
        a = Math.imul(a ^ (e.y * 512 | 0), 16777619)
        a = Math.imul(a ^ (e.z * 512 | 0), 16777619)
        b = Math.imul(b, 33) + (e.rx * 64 | 0) | 0
        b = Math.imul(b, 33) + (e.ry * 64 | 0) | 0
        b = Math.imul(b, 33) + (e.rz * 64 | 0) | 0
        b = Math.imul(b, 33) + (e.sx * 256 | 0) ^ (e.sy * 256 | 0) << 9 ^ (e.sz * 256 | 0) << 18
        if (m.geo) b = Math.imul(b, 33) + (m.geo.ver | 0) + 1 | 0
        if (m.ter) b = Math.imul(b, 33) + (m.ter.ver | 0) + 7 | 0
        if (m.copias) b = Math.imul(b, 33) + m.copias.v + 3 | 0
        const sk = skins ? skins.get(e) : null
        if (sk) b = Math.imul(b, 33) + (Number(sk.stamp) * 1000 | 0) | 0
      }
      return list.length + ':' + a + ':' + b
    }
    alfa (id, im) {
      if (!this.alfaC) this.alfaC = {}
      if (this.alfaC[id] !== undefined) return this.alfaC[id]
      let tem = false
      try {
        const cv = document.createElement('canvas')
        cv.width = 32
        cv.height = 32
        const g = cv.getContext('2d')
        g.drawImage(im, 0, 0, 32, 32)
        const d = g.getImageData(0, 0, 32, 32).data
        let i = 3
        while (i < d.length && !tem) {
          if (d[i] < 200) tem = true
          i += 4
        }
      } catch (err) {
        tem = false
      }
      this.alfaC[id] = tem
      return tem
    }
    drawCasters (S, list, assets, VP, lp) {
      const gl = this.gl
      gl.uniformMatrix4fv(S.uVP, false, VP)
      gl.uniform4f(S.uLP, lp[0], lp[1], lp[2], lp[3])
      gl.uniform1i(S.uTex, 0)
      gl.activeTexture(gl.TEXTURE0)
      gl.enableVertexAttribArray(S.aP)
      const comU = S.aU >= 0
      if (comU) gl.enableVertexAttribArray(S.aU)
      const tAlfa = (id, q, nit) => {
        const frs = id && assets && assets.img && assets.img[id] ? assets.img[id].frames : null
        const qi = q && frs ? Math.max(0, Math.min(frs.length - 1, Math.floor(q))) : 0
        const im = frs ? frs[qi] : null
        const k = qi ? id + '#' + qi : id
        return im && this.alfa(k, im) ? this.tex(k, im, !!nit || !!(assets.meta && assets.meta[id] && assets.meta[id].filtro === 'nitido')) : null
      }
      const usa = (t, tile) => {
        gl.uniform1f(S.uUseTex, t ? 1 : 0)
        gl.uniform1f(S.uTile, tile || 1)
        if (t) gl.bindTexture(gl.TEXTURE_2D, t)
      }
      let anterior = null
      for (const [e, m] of this.recorta(list, null, { assets }, VP)) {
        const G = this.geoFor(this.malhaSombra(m, assets), assets, e)
        if (G !== anterior) {
          gl.bindBuffer(gl.ARRAY_BUFFER, G.p)
          gl.vertexAttribPointer(S.aP, 3, gl.FLOAT, false, 0, 0)
          if (comU) {
            gl.bindBuffer(gl.ARRAY_BUFFER, G.u)
            gl.vertexAttribPointer(S.aU, 2, gl.FLOAT, false, 0, 0)
          }
          anterior = G
        }
        if (m.copias) {
          this.copiasSombra(S, G, m.copias)
          anterior = null
          continue
        }
        gl.uniformMatrix4fv(S.uM, false, this.model(e, m))
        const meta = m.shape === 'model' && assets && assets.meta ? assets.meta[m.model] : null
        if (!m.tex && meta && meta.mats && G.g && G.g.groups) {
          for (const gr of G.g.groups) {
            const md = meta.mats[gr.mat] || {}
            if (md.oculto) continue
            usa(comU ? tAlfa(md.tex) : null, 1)
            this.desenhaArrays(gl.TRIANGLES, gr.start, gr.count)
          }
        } else {
          usa(comU && m.tex && (estica(m, assets) || m.texModo === 'pintura') ? tAlfa(m.tex, m.quadro, m.nitido) : null, m.texModo === 'pintura' ? 1 : m.tile || 1)
          this.desenhaArrays(gl.TRIANGLES, 0, G.count)
        }
      }
      usa(null, 1)
      gl.disableVertexAttribArray(S.aP)
      if (comU) gl.disableVertexAttribArray(S.aU)
    }
    copiasSombra (S, G, c) {
      const gl = this.gl
      if (!this.inst || !(c.n > 0) || !S.copias || S.copias.some(l => l < 0)) return
      gl.bindBuffer(gl.ARRAY_BUFFER, this.copiasGPU(c).b)
      S.copias.forEach((l, j) => {
        gl.enableVertexAttribArray(l)
        gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 80, j * 16)
        this.inst.div(l, 1)
      })
      gl.uniform1f(S.uInst, 1)
      gl.uniform1f(S.uUseTex, 0)
      this.desenhaArrays(gl.TRIANGLES, 0, G.count, c.n)
      gl.uniform1f(S.uInst, 0)
      for (const l of S.copias) {
        this.inst.div(l, 0)
        gl.disableVertexAttribArray(l)
      }
    }
    shadows (o, lights, C) {
      const gl = this.gl
      const L = this.loc
      const want = o.shadows !== false && o.scene.sombras !== false
      const pick = want ? lights.map((e, i) => [e, i]).filter(([e]) => fazSombra(e)) : []
      const sun = pick.find(([e]) => e.c.light.tipo === 'sol')
      const cubes = pick.filter(([e, i]) => e.c.light.tipo !== 'sol' && i < this.nc)
      const S = sun || cubes.length ? this.shadowInit() : this.sh
      const unit = (u, kind, tex) => {
        gl.activeTexture(gl.TEXTURE0 + u)
        gl.bindTexture(kind, tex)
      }
      gl.useProgram(this.prog)
      if (this.loc.uSemLuz) gl.uniform1f(this.loc.uSemLuz, 0)
      gl.uniform1i(L.uSS, 1)
      gl.uniform1i(L.uSS0, 5)
      gl.uniform1i(L.uLMt, 6)
      if (L.uRefT) gl.uniform1i(L.uRefT, 6)
      gl.uniform1i(L.uNrm, 7)
      if (L.uT2) gl.uniform1i(L.uT2, this.tu2)
      if (L.uT3) gl.uniform1i(L.uT3, this.tu2 + 1)
      if (L.uTer) gl.uniform1f(L.uTer, 0)
      const ks = Array.from({ length: this.nc }, (_, k) => k)
      for (const k of ks) gl.uniform1i(L['uSC' + k], cuboUnidade(k))
      const sp = new Float32Array(32)
      const q = QUAL_SOMBRA[o.scene.sombraQualidade] ? o.scene.sombraQualidade : 'media'
      if (S) this.sombraQual(S, q)
      gl.uniform1f(L.uSQ, QUAL_SOMBRA[q][3])
      gl.uniform1fv(L.uSZ, new Float32Array(ks.map(k => S ? S.tam(k) : 512)))
      if (!S) {
        gl.uniform1f(L.uSI, -1)
        gl.uniform4fv(L.uSP, sp)
        gl.activeTexture(gl.TEXTURE0)
        return
      }
      const casters = []
      for (const l of [o.extra, o.ents]) {
        if (!l) continue
        for (const e of l) {
          const m = e.c.mesh
          if (m && !e.hide && e.active !== false && m.sombra !== false && !m.naCamera && (m.alpha === undefined ? 1 : m.alpha) >= 0.5) casters.push(itemDe(e))
        }
      }
      gl.useProgram(S.prog)
      gl.disable(gl.CULL_FACE)
      gl.disable(gl.BLEND)
      gl.enable(gl.DEPTH_TEST)
      gl.clearColor(1, 1, 1, 1)
      let sunIdx = -1
      if (sun) {
        const e = sun[0]
        const d = lightDir(e, o.ents)
        const longe = Number(e.c.light.sombraLonge) || 0
        const R = longe > 0 ? Math.max(8, Math.min(3000, longe)) : Math.max(8, Math.min(80, Number(e.c.light.range) > 8 ? Number(e.c.light.range) : 24))
        const fw = C.fw || [0, 0, -1]
        const up = Math.abs(d[1]) > 0.99 ? [0, 0, 1] : [0, 1, 0]
        const rt = norm3([d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]])
        const uv = [rt[1] * d[2] - rt[2] * d[1], rt[2] * d[0] - rt[0] * d[2], rt[0] * d[1] - rt[1] * d[0]]
        const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
        const far = longe > 0 ? Math.max(200, longe * 5) : 200
        const cs = this.castSig(casters)
        const fit = (Rk, T, key, base) => {
          const tx = 2 * Rk / T.size
          const cx = Math.round(dot(base, rt) / tx) * tx
          const cy = Math.round(dot(base, uv) / tx) * tx
          const cz = dot(base, d)
          const c = [0, 1, 2].map(j => rt[j] * cx + uv[j] * cy + d[j] * cz)
          const eye = [c[0] - d[0] * far / 2, c[1] - d[1] * far / 2, c[2] - d[2] * far / 2]
          const VP = M.mul(M.ortho(-Rk, Rk, -Rk, Rk, 0, far), M.lookAt(eye, c, up))
          const sig = key + '|' + VP.join(',') + '|' + cs
          if (S.sig[key] !== sig) {
            S.sig[key] = sig
            gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb)
            if (!T.so) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.tex, 0)
            gl.viewport(0, 0, T.size, T.size)
            gl.clear(T.so ? gl.DEPTH_BUFFER_BIT : gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
            this.drawCasters(S, casters, o.assets, VP, [0, 0, 0, -1])
          }
          return VP
        }
        const foco = Number(o.cam.foco) || 0
        const at = (kp) => {
          const k = foco > 0 ? foco : kp
          return o.cam.target || [C.eye[0] + fw[0] * k, C.eye[1] + fw[1] * k, C.eye[2] + fw[2] * k]
        }
        const R0 = longe > 0 ? Math.max(4, R * 0.3) : Math.min(8, R * 0.4)
        S.sunN = R > R0 * 1.5 ? 2 : 1
        const bs = at(R * 0.6)
        const u = S.longe
        const espera = S.sunN > 1 && longe > 0 && !o.editor && u && u.R === R && u.tam === S.sun.size && this.quadro > u.q && this.quadro - u.q < 4 && Math.hypot(bs[0] - u.b[0], bs[1] - u.b[1], bs[2] - u.b[2]) < R * 0.06 && dot(d, u.d) > 0.9995
        if (!espera) {
          S.sunVP = fit(R, S.sun, 'sun', bs)
          S.longe = { R, tam: S.sun.size, q: this.quadro, b: bs, d }
        }
        if (S.sunN > 1) S.sunVP0 = fit(R0, S.sun0, 'sun0', at(R0 * 0.55))
        sunIdx = sun[1]
        S.sunK = [1 / S.sun.size, 1 / far, 2 * R0 / S.sun0.size, 2 * R / S.sun.size]
      }
      const CUBE = [[[1, 0, 0], [0, -1, 0]], [[-1, 0, 0], [0, -1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, -1]], [[0, 0, 1], [0, -1, 0]], [[0, 0, -1], [0, -1, 0]]]
      cubes.forEach(([e, li]) => {
        const lt = e.c.light
        const p = [e.x || 0, (e.y || 0) + (Number(lt.alto) || 0), e.z || 0]
        const far = Math.max(0.5, Number(lt.range) || 8)
        const near = casters.filter(([x]) => {
          if (x === e) return false
          if (x.c.mesh.shape === 'terreno' || (x.c.mesh.geo && x.c.mesh.geo.raw)) return true
          const r = Math.max(Math.abs(x.sx === undefined ? 1 : x.sx), Math.abs(x.sy === undefined ? 1 : x.sy), Math.abs(x.sz === undefined ? 1 : x.sz)) * (x.c.mesh.shape === 'model' || x.c.mesh.shape === 'editavel' ? 2.5 : 0.9)
          return Math.hypot((x.x || 0) - p[0], (x.y || 0) - p[1], (x.z || 0) - p[2]) < far + r
        })
        const sig = p.join(',') + '|' + far + '|' + this.castSig(near)
        const T = S.cubo(li)
        sp.set([p[0], p[1], p[2], far], li * 4)
        if (S.sig[li] === sig) return
        S.sig[li] = sig
        const P = M.persp(Math.PI / 2, 1, 0.05, far)
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb)
        gl.viewport(0, 0, T.size, T.size)
        CUBE.forEach(([dir, up], i) => {
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T.faces[i], T.tex, 0)
          gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
          const V = M.lookAt(p, [p[0] + dir[0], p[1] + dir[1], p[2] + dir[2]], up)
          this.drawCasters(S, near, o.assets, M.mul(P, V), [p[0], p[1], p[2], far])
        })
      })
      this.alvo()
      gl.useProgram(this.prog)
      if (this.loc.uSemLuz) gl.uniform1f(this.loc.uSemLuz, 0)
      gl.uniform1f(L.uSI, sunIdx)
      if (sunIdx >= 0) {
        gl.uniformMatrix4fv(L.uSM, false, S.sunVP)
        gl.uniformMatrix4fv(L.uSM0, false, S.sunN > 1 ? S.sunVP0 : S.sunVP)
        gl.uniform4f(L.uSK, S.sunK[0], S.sunK[1], S.sunK[2], S.sunK[3])
      }
      gl.uniform1f(L.uSN, sunIdx >= 0 ? S.sunN : 0)
      gl.uniform4fv(L.uSP, sp)
      unit(1, gl.TEXTURE_2D, sunIdx >= 0 ? S.sun.tex : S.semSol || S.dummy2)
      unit(5, gl.TEXTURE_2D, sunIdx >= 0 && S.sunN > 1 ? S.sun0.tex : S.semSol || S.dummy2)
      for (const k of ks) unit(cuboUnidade(k), gl.TEXTURE_CUBE_MAP, sp[k * 4 + 3] > 0 ? S.cubes[k].tex : S.dummyC)
      gl.activeTexture(gl.TEXTURE0)
    }
    camera (cam, w, h) {
      const P = M.persp((cam.fov || 60) * Math.PI / 180, w / Math.max(1, h), Number(cam.perto) > 0 ? Number(cam.perto) : 0.05, Number(cam.longe) > 0 ? Number(cam.longe) : 500)
      let V
      let eye
      if (cam.eye) {
        V = M.lookAt(cam.eye, cam.target, [0, 1, 0])
        eye = cam.eye
      } else {
        const W = M.trs(cam.x || 0, cam.y || 0, cam.z || 0, cam.rx || 0, cam.ry || 0, cam.rz || 0, 1, 1, 1)
        V = M.inv(W)
        eye = [cam.x || 0, cam.y || 0, cam.z || 0]
      }
      return { P, V, eye, fw: [-V[2], -V[6], -V[10]] }
    }
    renderGPU (o) {
      if (R3D_OPC.backend === 'webgl2' || this.gpuFalhou || !RuneRendererGPU.compativel(this, o)) return false
      SOL_OV = null
      const estado = RUNE_WEBGPU.estado
      if (!estado) {
        RUNE_WEBGPU.iniciar()
        if (this.gpu) {
          this.gpu.liberar()
          this.gpu = null
        }
        return false
      }
      try {
        if (!this.gpu) this.gpu = new RuneRendererGPU(this, estado)
        if (!this.gpu.render(o)) return false
        this.backend = 'webgpu'
        return true
      } catch (err) {
        this.gpuFalhou = true
        this.gpu?.liberar()
        this.gpu = null
        console.warn('Rune WebGPU:', err, err.stack)
        return false
      }
    }
    render (o) {
      if (!this.ok) return
      this.backend = this.backendGL
      if (!this.perfilAtivo && this.renderGPU(o)) return
      const p = this.perfilAtivo
      if (!p) return this.renderCena(o)
      p.inicio()
      try {
        return this.renderCena(o)
      } finally {
        p.fim()
      }
    }
    compilarMaterial (lista) {
      return this.program(VS, shaderGLSL(this.fsMaterial, lista))
    }
    validarMaterial (codigo) {
      if (!codigo) return ''
      if (codigo.length > 8192) return 'O trecho precisa ter até 8192 caracteres.'
      try {
        const p = this.compilarMaterial(new Map([[codigo, 1]]))
        this.gl.deleteProgram(p)
        return ''
      } catch (err) {
        return err.message || 'Erro GLSL'
      }
    }
    programasMaterial (o) {
      const crua = shaderLista(o, 'glsl')
      if (!crua.size) return null
      const lista = crua.size < 2 ? crua : new Map(Array.from(crua.keys()).sort().map((c, i) => [c, i + 1]))
      const chave = lista.size < 2 ? lista.keys().next().value : JSON.stringify(Array.from(lista.keys()))
      if (this.materiais.has(chave)) return this.materiais.get(chave)
      const boas = new Map()
      for (const codigo of lista.keys()) {
        if (!this.validarMaterial(codigo)) boas.set(codigo, boas.size + 1)
      }
      let dados = null
      if (boas.size) {
        try {
          const prog = this.compilarMaterial(boas)
          const gl = this.gl
          const nomes = Object.keys(this.baseMaterial.loc).concat('uShaderMaterial', 'uShaderTempo')
          const loc = Object.fromEntries(nomes.map(n => [n, n[0] === 'a' ? gl.getAttribLocation(prog, n) : gl.getUniformLocation(prog, n)]))
          const inst = ['aI0', 'aI1', 'aI2', 'aI3', 'aIC'].map(n => loc[n])
          dados = { prog, loc, lista: boas, inst }
        } catch (err) {
          console.warn('Rune Shader: ' + err.message)
        }
      }
      this.materiais.set(chave, dados)
      if (this.materiais.size > 8) {
        const [id, antigo] = this.materiais.entries().next().value
        if (antigo) this.gl.deleteProgram(antigo.prog)
        this.materiais.delete(id)
      }
      return dados
    }
    renderCena (o) {
      if (o.luzes) this.ligaLuzes()
      const mat = this.programasMaterial(o)
      if (!mat) return this.renderCenaBase(o)
      this.prog = mat.prog
      this.loc = mat.loc
      this.shaderMateriais = mat.lista
      if (this.inst) this.inst.locs = mat.inst
      try {
        return this.renderCenaBase(o)
      } finally {
        this.prog = this.baseMaterial.prog
        this.loc = this.baseMaterial.loc
        this.shaderMateriais = null
        if (this.inst) this.inst.locs = this.baseMaterial.inst
      }
    }
    renderCenaBase (o) {
      if (o.clima && !o.transparent) {
        const cl = o.clima
        const cena = Object.assign({}, o.scene, cl.cena)
        cena.fog = (Number(o.scene.fog) || 0) + (Number(cl.neblina) || 0)
        o = Object.assign({}, o, { scene: cena })
        const solE = o.ents.find(e => e.c.light && e.c.light.tipo === 'sol' && !e.hide && e.active !== false)
        SOL_OV = solE ? { e: solE, dir: cl.sol.dir, cor: cl.sol.cor, forca: cl.sol.forca, sombra: cl.sol.sombra } : null
      } else if (SOL_OV && !o.transparent) SOL_OV = null
      this.quadro = (this.quadro || 0) + 1
      this.skins = o.skins || null
      const gl = this.gl
      const w = this.cv.width
      const h = this.cv.height
      const podeRaios = !o.transparent && o.ents.some(e => luzTemRaios(e, o))
      const pf = o.transparent ? null : perfilDe(o.scene) || (podeRaios ? PERFIS.nenhum : null)
      const usaPost = !!pf && this.v2 && o.post !== false && this.postAlvos(w, h)
      this.fbAlvo = usaPost ? (this.pp.ms || this.pp.rf) : null
      this.perfil = pf
      this.alvo()
      const bg = hex(o.scene.bg)
      gl.clearColor(bg[0], bg[1], bg[2], o.transparent ? 0 : 1)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.enable(gl.DEPTH_TEST)
      const C = this.camera(o.cam, o.vw || w, o.vh || h)
      this.last = { P: C.P, V: C.V, w, h }
      this.perfilAtivo?.marca('ceu')
      const skyHor = this.sky(o, C)
      if (o.grid && !this.gprog) {
        gl.useProgram(this.lprog)
        gl.uniformMatrix4fv(this.lloc.uV, false, C.V)
        gl.uniformMatrix4fv(this.lloc.uP, false, C.P)
        gl.uniform4f(this.lloc.uC, 1, 1, 1, 0.08)
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
        gl.bindBuffer(gl.ARRAY_BUFFER, this.gridBuf)
        gl.enableVertexAttribArray(this.lloc.aP)
        gl.vertexAttribPointer(this.lloc.aP, 3, gl.FLOAT, false, 0, 0)
        this.desenhaArrays(gl.LINES, 0, this.gridN)
        gl.disableVertexAttribArray(this.lloc.aP)
      }
      this.perfilAtivo?.marca('luzes')
      gl.useProgram(this.prog)
      if (this.loc.uSemLuz) gl.uniform1f(this.loc.uSemLuz, 0)
      const L = this.loc
      gl.vertexAttrib4f(6, 1, 1, 1, 1)
      gl.vertexAttrib2f(5, 0, 0)
      gl.uniform1f(L.uHDR, usaPost && this.pp.hdr ? 1 : 0)
      if (L.uRetro) {
        const rt = o.retro && !o.transparent ? o.retro : null
        const vr = rt ? Number(rt.vertice) || 0 : 0
        const base = rt && Number(rt.pixels) > 0 ? Number(rt.pixels) : 240
        gl.uniform4f(L.uRetro, vr > 0.001 ? 1 : 0, 0, Math.max(24, base / (0.35 + vr * 1.6)), w / Math.max(1, h))
        gl.uniform1f(L.uAfim, rt ? Math.max(0, Math.min(1, Number(rt.afim) || 0)) : 0)
      }
      if (L.uVen) {
        const vt = o.clima && o.clima.vento ? o.clima.vento : null
        gl.uniform4f(L.uVen, vt ? vt[0] : 0, vt ? vt[1] : 0, vt ? vt[2] : 0, vt ? vt[3] : 0)
      }
      gl.uniformMatrix4fv(L.uV, false, C.V)
      gl.uniformMatrix4fv(L.uP, false, C.P)
      const sun = o.scene.sun || {}
      const yaw = (sun.yaw === undefined ? 35 : sun.yaw) * Math.PI / 180
      const pit = (sun.pitch === undefined ? 55 : sun.pitch) * Math.PI / 180
      gl.uniform3f(L.uSunDir, -Math.cos(pit) * Math.sin(yaw), -Math.sin(pit), -Math.cos(pit) * Math.cos(yaw))
      const sc = hex(sun.color || '#fff4e0')
      const sp = sun.power === undefined ? 1 : sun.power
      gl.uniform3f(L.uSunCol, sc[0] * sp, sc[1] * sp, sc[2] * sp)
      this.cam = C
      const am = hex(o.scene.ambient || '#3a3550')
      gl.uniform3f(L.uAmb, am[0], am[1], am[2])
      const fc = o.scene.fogColor ? hex(o.scene.fogColor) : skyHor || hex(o.scene.bg)
      gl.uniform3f(L.uFogC, fc[0], fc[1], fc[2])
      const et = this.envTop || [Math.min(1, fc[0] * 1.15), Math.min(1, fc[1] * 1.15), Math.min(1, fc[2] * 1.2)]
      gl.uniform3f(L.uEnvTop, et[0], et[1], et[2])
      gl.uniform1f(L.uFogD, o.scene.fog || 0)
      gl.uniform3f(L.uCam, C.eye[0], C.eye[1], C.eye[2])
      const ce = C.eye
      const dist2 = e => ((e.x || 0) - ce[0]) ** 2 + ((e.y || 0) - ce[1]) ** 2 + ((e.z || 0) - ce[2]) ** 2
      const noiteK = o.noite === undefined ? 1 : Number(o.noite) || 0
      const todas = o.ents.filter(e => e.c.light && !e.hide && e.active !== false && !(e.c.light.acendeNoite && noiteK < 0.02) && !(SOL_OV && SOL_OV.e === e && SOL_OV.forca < 0.003)).sort((a, b) => ((b.c.light.tipo === 'sol') - (a.c.light.tipo === 'sol')) || dist2(a) - dist2(b)).slice(0, 8)
      if (todas.length < 8) todas.push(...this.luzesVagalume(o, 8 - todas.length))
      const lamp = e => e.c.light.tipo !== 'sol' && fazSombra(e)
      const lights = todas.filter(lamp).concat(todas.filter(e => !lamp(e)))
      const pl = new Float32Array(32)
      const pc = new Float32Array(24)
      const pd = new Float32Array(32)
      const pk = new Float32Array(32)
      const now = o.time === undefined ? performance.now() / 1000 : o.time
      lights.forEach((e, i) => {
        const lt = e.c.light
        const ty = lt.tipo === 'sol' ? 2 : lt.tipo === 'cone' ? 1 : 0
        const d = lightDir(e, o.ents)
        pl.set([e.x || 0, (e.y || 0) + (Number(lt.alto) || 0), e.z || 0, lt.range || 8], i * 4)
        pd.set([d[0], d[1], d[2], ty], i * 4)
        const ang = Math.max(1, Math.min(89, lt.angulo === undefined ? 35 : lt.angulo)) * Math.PI / 180
        const so = Math.max(0.001, Math.min(1, lt.suave === undefined ? 0.3 : lt.suave))
        const ov = SOL_OV && SOL_OV.e === e ? SOL_OV : null
        const fs = (lt.forcaSombra === undefined || lt.forcaSombra === '' ? 1 : Math.max(0, Math.min(1, Number(lt.forcaSombra) || 0))) * (ov ? ov.sombra : 1)
        const bs = lt.bordaSombra === undefined || lt.bordaSombra === '' ? 0.35 : Math.max(0, Math.min(1, Number(lt.bordaSombra) || 0))
        pk.set([Math.cos(ang), Math.cos(ang * (1 - so)), fs, bs], i * 4)
        const c = ov ? ov.cor : hex(lt.color)
        const fl = Number(lt.chama) > 0 && R3F.flick ? R3F.flick(now, R3F.seedOf(e.id), Number(lt.chama)) : 1
        const k = (lt.power === undefined ? 1 : lt.power) * fl * (ov ? ov.forca : 1) * (lt.acendeNoite ? noiteK : 1)
        pc.set([c[0] * k, c[1] * (k * (0.94 + 0.06 * fl)), c[2] * (k * (0.85 + 0.15 * fl))], i * 3)
      })
      this.lightData = { pl, pc, pd, pk, lights, amb: hex(o.scene.ambient || '#3a3550'), sun: [sc[0] * sp, sc[1] * sp, sc[2] * sp], fog: o.scene.fog || 0, fogC: fc }
      gl.uniform4fv(L.uPL, pl)
      gl.uniform3fv(L.uPC, pc)
      gl.uniform4fv(L.uPD, pd)
      gl.uniform4fv(L.uPK, pk)
      gl.uniform1i(L.uTex, 0)
      this.perfilAtivo?.marca('sombras')
      this.shadows(o, lights, C)
      this.mapaLuzes(o, C)
      this.perfilAtivo?.marca('chuva')
      this.chuvaUniforms(o, C)
      this.perfilAtivo?.marca('visibilidade')
      this.tAgua = now
      gl.useProgram(this.prog)
      this.aguaUni(this.loc, o, C, now)
      gl.useProgram(this.prog)
      if (this.loc.uSemLuz) gl.uniform1f(this.loc.uSemLuz, 0)
      gl.activeTexture(gl.TEXTURE0)
      const ink = hex(o.ink || '#05030a')
      gl.uniform3f(L.uInk, ink[0], ink[1], ink[2])
      if (!this.sprProxy) this.sprProxy = new WeakMap()
      for (const x of o.extra || []) if (x.dono) this.sprProxy.set(x.dono, x)
      const list = []
      const vista = []
      const camE = o.editor ? o.ents.find(x => x.c.camera && x.c.camera.main) || o.ents.find(x => x.c.camera) : null
      for (const e of (o.extra || []).concat(o.ents)) {
        if (e.hide || e.active === false) continue
        if (e.c.mesh && e.c.mesh.naCamera) {
          if (!o.editor) vista.push([e, e.c.mesh])
          else {
            if (!this.camMs) this.camMs = new WeakMap()
            if (camE) this.camMs.set(e, M.mul(M.trs(camE.x || 0, camE.y || 0, camE.z || 0, camE.rx || 0, camE.ry || 0, camE.rz || 0, 1, 1, 1), M.trs(e.x || 0, e.y || 0, e.z || 0, e.rx || 0, e.ry || 0, e.rz || 0, e.sx, e.sy, e.sz)))
            else this.camMs.delete(e)
            list.push([e, e.c.mesh])
          }
          continue
        }
        if (e.c.mesh) list.push(itemDe(e))
        else if (o.editor && Math.hypot((e.x || 0) - C.eye[0], (e.y || 0) - C.eye[1], (e.z || 0) - C.eye[2]) > 0.6) {
          if (e.c.light) list.push([e, { shape: 'sphere', color: e.c.light.color, glow: 1, toon: false, outline: 0, alpha: 1, gizmo: 0.25 }])
          else if (e.c.camera) list.push([e, { shape: 'cone', color: '#7ef3ff', glow: 0.4, toon: true, outline: 0.02, alpha: 1, gizmo: 0.45, cam: true }])
          else if (e.c.vigia) list.push([e, { shape: 'cone', color: '#ff8f6b', glow: 0.4, toon: true, outline: 0.02, alpha: 1, gizmo: 0.4, cam: true }])
          else if (!e.c.text && !e.c.sprite && !e.c.shape && !e.grupo && !e.pasta && !e.c.sprite3d) list.push([e, { shape: 'cube', color: '#8a80b0', toon: true, outline: 0.02, alpha: 0.9, gizmo: 0.3 }])
        }
      }
      const misturada = m => lagoMaterial(m) || (m.alpha === undefined ? 1 : m.alpha) < 1 || m.texAlfa === 'suave' || m.texAlfa === 'somar'
      const vis = this.recorta(list, C, o)
      this.desenhados = vis.length
      const opaque = this.ordena(vis.filter(x => !misturada(x[1])), C)
      const trans = vis.filter(x => misturada(x[1]))
      if (trans.length > 1) {
        const ex = C.eye[0]
        const ey = C.eye[1]
        const ez = C.eye[2]
        const dist = e => {
          const dx = (e.x || 0) - ex
          const dy = (e.y || 0) - ey
          const dz = (e.z || 0) - ez
          return dx * dx + dy * dy + dz * dz
        }
        for (const x of trans) x[2] = dist(x[0])
        trans.sort((a, b) => b[2] - a[2])
      }
      gl.disable(gl.BLEND)
      this.perfilAtivo?.marca('agua')
      this.preparaLagos(o, C, trans, list, misturada)
      this.perfilAtivo?.marca('reflexos')
      this.reflexos(o, C, opaque.concat(trans), list, misturada)
      this.perfilAtivo?.marca('opacos')
      const opacosVisiveis = o.scene.oclusao === true && !o.retro ? this.oclusaoOpaca(opaque, C) : opaque
      this.ocultados = opaque.length - opacosVisiveis.length
      this.desenhaOpacos(opacosVisiveis, o)
      this.perfilAtivo?.marca('transparencias')
      gl.enable(gl.BLEND)
      gl.depthMask(false)
      for (const x of trans) {
        if (x[1].texAlfa === 'somar') gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
        else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
        if (this.lagosVisiveis?.has(x[0])) this.desenhaLago(x[0], x[1], o, C, now)
        else this.drawMesh(x[0], x[1], o, false, x[1].copias)
      }
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      gl.depthMask(true)
      this.perfilAtivo?.marca('efeitos')
      this.liquids(o)
      this.beams(o)
      this.parts(o)
      if (o.chuva && o.chuva.linhas && o.chuva.linhas.length) {
        gl.depthMask(false)
        this.segs(o.chuva.linhas, o.chuva.cor || [0.75, 0.82, 0.95, 0.35], true, o.chuva.opacidades)
        gl.depthMask(true)
      }
      if (o.grid && this.gprog) this.gradeInfinita(C)
      if (vista.length) {
        gl.clear(gl.DEPTH_BUFFER_BIT)
        gl.disable(gl.BLEND)
        gl.useProgram(this.prog)
        const CW = M.inv(C.V)
        gl.uniformMatrix4fv(L.uP, false, M.persp((o.cam.fovArma || o.cam.fov || 60) * Math.PI / 180, (o.vw || w) / Math.max(1, o.vh || h), 0.01, 50))
        for (const x of vista) {
          const e = x[0]
          if (!this.camMs) this.camMs = new WeakMap()
          this.camMs.set(e, M.mul(CW, M.trs(e.x || 0, e.y || 0, e.z || 0, e.rx || 0, e.ry || 0, e.rz || 0, e.sx, e.sy, e.sz)))
          this.drawMesh(e, x[1], o, false)
          this.camMs.delete(e)
        }
        gl.uniformMatrix4fv(L.uP, false, C.P)
      }
      this.perfilAtivo?.marca('pos')
      if (usaPost) this.post(o, pf, podeRaios ? raiosNaTela(o, C) : null)
      else this.bloom(o, pf)
      this.fbAlvo = null
      this.perfilAtivo?.marca('guias')
      if (o.editor) this.guides(o)
      if (o.sel) {
        const ids = new Set(Array.isArray(o.sel) ? o.sel : [o.sel])
        const sels = list.filter(x => ids.has(x[0].id))
        if (sels.length) {
          gl.uniform3f(L.uInk, 0.494, 0.953, 1)
          for (const s of sels) this.drawMesh(s[0], s[1], o, true)
          gl.uniform3f(L.uInk, ink[0], ink[1], ink[2])
        }
      }
      gl.disable(gl.BLEND)
    }
    texVivo (cv, nitido) {
      const gl = this.gl
      if (!this.vivos) this.vivos = new WeakMap()
      let v = this.vivos.get(cv)
      if (!v) {
        v = { t: gl.createTexture(), n: -1 }
        this.vivos.set(cv, v)
        gl.bindTexture(gl.TEXTURE_2D, v.t)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, nitido ? gl.NEAREST : gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, nitido ? gl.NEAREST : gl.LINEAR)
      }
      gl.bindTexture(gl.TEXTURE_2D, v.t)
      const ver = cv.runeVersao
      if (v.n !== this.quadro && (ver === undefined || ver !== v.ver)) {
        v.n = this.quadro
        v.ver = ver
        try {
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv)
        } catch (err) {
          v.n = this.quadro
        }
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      }
      return v.t
    }
    gradeInfinita (C) {
      const gl = this.gl
      const G = this.gloc
      const eye = C.eye || [0, 0, 0]
      gl.useProgram(this.gprog)
      gl.uniformMatrix4fv(G.uV, false, C.V)
      gl.uniformMatrix4fv(G.uP, false, C.P)
      gl.uniform3f(G.uCam, eye[0], eye[1], eye[2])
      gl.uniform1f(G.uR, Math.min(480, 120 + Math.abs(eye[1]) * 30))
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      gl.depthMask(false)
      const cull = gl.isEnabled(gl.CULL_FACE)
      gl.disable(gl.CULL_FACE)
      gl.enable(gl.POLYGON_OFFSET_FILL)
      gl.polygonOffset(-1, -4)
      gl.bindBuffer(gl.ARRAY_BUFFER, this.gquad)
      gl.enableVertexAttribArray(G.aP)
      gl.vertexAttribPointer(G.aP, 2, gl.FLOAT, false, 0, 0)
      this.desenhaArrays(gl.TRIANGLES, 0, 6)
      gl.disableVertexAttribArray(G.aP)
      gl.disable(gl.POLYGON_OFFSET_FILL)
      if (cull) gl.enable(gl.CULL_FACE)
      gl.depthMask(true)
      gl.disable(gl.BLEND)
      gl.useProgram(this.prog)
    }
    preparaLagos (o, C, trans, list, misturada) {
      this.lagosVisiveis = null
      if (!trans.length || o.retro?.vertice > 0) return
      const candidatos = trans.filter(([e, m]) => lagoMaterial(m) && !e.rx && !e.rz && !this.skins?.has(e))
      if (!candidatos.length) return
      const gl = this.gl
      const alvos = this.lagosAlvos || (this.lagosAlvos = [])
      const visiveis = this.lagosVisiveis = new Map(candidatos.map(([e]) => [e, null]))
      const casters = list.filter(([, m]) => !misturada(m) && !m.gizmo && !m.naCamera)
      const perto = ([e]) => (e.x - C.eye[0]) ** 2 + (e.y - C.eye[1]) ** 2 + (e.z - C.eye[2]) ** 2
      candidatos.sort((a, b) => perto(a) - perto(b))
      const S = this.profundidadeInit()
      for (const [i, [e]] of candidatos.slice(0, 2).entries()) {
        const a = (Number(e.ry) || 0) * Math.PI / 180
        const sx = Math.abs(e.sx), sz = Math.abs(e.sz)
        const x = Math.abs(Math.cos(a)) * sx + Math.abs(Math.sin(a)) * sz + 0.2
        const z = Math.abs(Math.sin(a)) * sx + Math.abs(Math.cos(a)) * sz + 0.2
        const altura = e.y + 0.004
        const VP = M.mul(M.ortho(-x / 2, x / 2, -z / 2, z / 2, 0, 24), M.lookAt([e.x, altura, e.z], [e.x, altura - 1, e.z], [0, 0, -1]))
        const local = this.recorta(casters, null, { assets: o.assets }, VP)
        const sig = VP.join(',') + '|' + this.castSig(local) + '|' + local.map(([, m]) => [m.arred, m.arredSeg, m.tex, m.quadro, m.tile, m.nitido, m.suave].join(',')).join(';')
        if (!alvos[i]) {
          alvos[i] = S.target(256, false)
          gl.bindTexture(gl.TEXTURE_2D, alvos[i].tex)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        }
        const T = alvos[i]
        if (T.sig !== sig || T.assets?.deref() !== (o.assets || undefined)) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb)
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.tex, 0)
          if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) continue
          gl.useProgram(S.prog)
          gl.disable(gl.CULL_FACE)
          gl.enable(gl.DEPTH_TEST)
          gl.viewport(0, 0, T.size, T.size)
          gl.clearColor(1, 1, 1, 1)
          gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
          gl.activeTexture(gl.TEXTURE0)
          gl.bindTexture(gl.TEXTURE_2D, this.white)
          this.drawCasters(S, local, o.assets, VP, [0, 0, 0, -1])
          T.sig = sig
          T.assets = o.assets ? new WeakRef(o.assets) : null
          T.area = [e.x - x / 2, -e.z - z / 2, x, z]
        }
        visiveis.set(e, T)
      }
      this.alvo()
      const bg = hex(o.scene.bg)
      gl.clearColor(bg[0], bg[1], bg[2], o.transparent ? 0 : 1)
      gl.activeTexture(gl.TEXTURE0)
      gl.useProgram(this.prog)
    }
    desenhaLago (e, m, o, C, tempo) {
      const gl = this.gl
      if (!this.lagoProg) {
        const prog = this.program(LAGO_VS, LAGO_FS)
        const L = { prog, aP: gl.getAttribLocation(prog, 'aP') }
        for (const u of ['uM', 'uV', 'uP', 'uFundo', 'uRef', 'uArea', 'uTela', 'uK', 'uCor', 'uCam', 'uCeu', 'uSol', 'uLuz', 'uControles']) L[u] = gl.getUniformLocation(prog, u)
        this.lagoProg = L
      }
      const L = this.lagoProg
      const T = this.lagosVisiveis.get(e)
      const ref = this.reflPl?.[this.reflDe?.get(e)]?.fb
      const G = this.geoFor(m, o.assets, e)
      const unidade = v => Math.min(1, Math.max(0, Number(v) || 0))
      const ondas = m.reflexoOnda === undefined ? 0.55 : unidade(m.reflexoOnda)
      const sol = this.lightData.lights.findIndex(e => e.c.light.tipo === 'sol')
      const luz = sol < 0 ? this.lightData.sun : this.lightData.pc.subarray(sol * 3, sol * 3 + 3)
      gl.useProgram(L.prog)
      gl.disable(gl.CULL_FACE)
      gl.uniformMatrix4fv(L.uM, false, this.model(e, m))
      gl.uniformMatrix4fv(L.uV, false, C.V)
      gl.uniformMatrix4fv(L.uP, false, C.P)
      gl.uniform4fv(L.uArea, T ? T.area : [0, 0, 1, 1])
      gl.uniform4f(L.uTela, 1 / this.cv.width, 1 / this.cv.height, tempo, ref?.ok ? 1 : 0)
      gl.uniform4f(L.uK, ondas * 1.65, m.reflexo === undefined ? 0.75 : unidade(m.reflexo), unidade(o.chuva?.pingos), m.alpha === undefined ? 0.82 : unidade(m.alpha))
      gl.uniform3fv(L.uCor, hex(m.color || '#238388'))
      gl.uniform3fv(L.uCam, C.eye)
      gl.uniform3fv(L.uCeu, this.envTop || this.lightData.fogC)
      gl.uniform3fv(L.uSol, this.aguaSol(o))
      gl.uniform3fv(L.uLuz, luz)
      gl.uniform3f(L.uControles, T ? 1 : 0, m.espumaAgua === undefined ? 0.72 : unidade(m.espumaAgua), m.rugoso === undefined ? 0.16 : unidade(m.rugoso))
      gl.uniform1i(L.uFundo, 0)
      gl.uniform1i(L.uRef, 6)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, T ? T.tex : this.white)
      gl.activeTexture(gl.TEXTURE6)
      gl.bindTexture(gl.TEXTURE_2D, ref?.ok ? ref.tex : this.white)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindBuffer(gl.ARRAY_BUFFER, G.p)
      gl.enableVertexAttribArray(L.aP)
      gl.vertexAttribPointer(L.aP, 3, gl.FLOAT, false, 0, 0)
      this.desenhaArrays(gl.TRIANGLES, 0, G.count)
      gl.disableVertexAttribArray(L.aP)
      gl.useProgram(this.prog)
    }
    aguaSol (o) {
      const sol = o.ents.find(e => e.c.light && e.c.light.tipo === 'sol' && !e.hide && e.active !== false)
      if (sol) {
        const d = lightDir(sol, o.ents)
        return norm3([-d[0], -d[1], -d[2]])
      }
      const sun = o.scene.sun || {}
      const yaw = (sun.yaw === undefined ? 35 : sun.yaw) * Math.PI / 180
      const pit = (sun.pitch === undefined ? 55 : sun.pitch) * Math.PI / 180
      return [Math.cos(pit) * Math.sin(yaw), Math.sin(pit), Math.cos(pit) * Math.cos(yaw)]
    }
    aguaUni (L, o, C, t) {
      const gl = this.gl
      const a = o.agua
      if (!L.uAg) return
      if (!a || a.on === false) {
        gl.uniform4f(L.uAg, 0, 0, 0, 0)
        return
      }
      const sd = this.aguaSol(o)
      const lc = hex(a.luz || '#fff2d6')
      const lp = a.luzForca === undefined ? 1 : Number(a.luzForca)
      const r = hex(a.corRasa || '#3cc4d0')
      const f = hex(a.corFunda || '#052a4c')
      gl.uniform4f(L.uAg, 1, Number(a.nivel) || 0, (t || 0) * (a.velocidade === undefined ? 1 : Number(a.velocidade)), 1 / Math.max(2, Number(a.visibilidade) || 30))
      gl.uniform3f(L.uAgS, sd[0], Math.max(0.05, sd[1]), sd[2])
      gl.uniform3f(L.uAgL, lc[0] * lp, lc[1] * lp, lc[2] * lp)
      gl.uniform3f(L.uAgR, r[0], r[1], r[2])
      gl.uniform3f(L.uAgF, f[0], f[1], f[2])
      gl.uniform4f(L.uAgK, a.causticas === undefined ? 1 : Number(a.causticas), 1 / Math.max(0.3, Number(a.causticaTam) || 2.5), a.raios === undefined ? 1 : Number(a.raios), Math.max(0, Number(a.escurece) || 0))
      gl.uniform4f(L.uAgO, a.ondas === undefined ? 1 : Number(a.ondas), 1, 0, 0)
      if (L.uAgCam) gl.uniform3f(L.uAgCam, C.eye[0], C.eye[1], C.eye[2])
    }
    chuvaUniforms (o, C) {
      const gl = this.gl
      const L = this.loc
      gl.useProgram(this.prog)
      const ch = o.chuva
      if (!L.uMol) return
      if (!ch || !(ch.molhado > 0.001)) {
        gl.uniform4f(L.uMol, 0, 0, 0, 0)
        return
      }
      const mapa = ch.mapa === false ? null : this.mapaChuvaGL(o, C, ch)
      gl.useProgram(this.prog)
      gl.uniform4f(L.uMol, ch.molhado, ch.pingos || 0, ch.t || 0, mapa ? 1 : 0)
      gl.uniform4f(L.uRK, mapa ? 1 / mapa.size : 0, mapa ? mapa.far : 1, ch.pocas === undefined ? 0.5 : ch.pocas, 0)
      if (mapa) {
        gl.uniformMatrix4fv(L.uRMM, false, mapa.VP)
        gl.uniform1i(L.uRM, this.tuR)
        gl.activeTexture(gl.TEXTURE0 + this.tuR)
        gl.bindTexture(gl.TEXTURE_2D, mapa.tex)
        gl.activeTexture(gl.TEXTURE0)
      }
    }
    mapaChuvaGL (o, C, ch) {
      if (!(this.tuR >= 0)) return null
      const gl = this.gl
      const S = this.shadowInit()
      if (!S.chuva) S.chuva = S.target(512, false)
      const T = S.chuva
      const R = Math.max(6, Math.min(60, Number(ch.raioMapa) || 24))
      const far = 140
      const passo = 2 * R / T.size * 32
      const cx = Math.round(C.eye[0] / passo) * passo
      const cz = Math.round(C.eye[2] / passo) * passo
      const topo = Math.round((C.eye[1] + 70) / 8) * 8
      const VP = M.mul(M.ortho(-R, R, -R, R, 0, far), M.lookAt([cx, topo, cz], [cx, topo - 1, cz], [0, 0, -1]))
      const casters = (o.extra || []).concat(o.ents).filter(e => e.c.mesh && !e.hide && e.active !== false && !e.c.mesh.naCamera && !e.c.chuva && e.c.mesh.cobreChuva !== false && (e.c.mesh.alpha === undefined ? 1 : e.c.mesh.alpha) >= 0.2).map(e => [e, e.c.mesh])
      const sig = VP.join(',') + '|' + this.castSig(casters)
      if (S.sigChuva !== sig) {
        S.sigChuva = sig
        gl.useProgram(S.prog)
        gl.disable(gl.CULL_FACE)
        gl.disable(gl.BLEND)
        gl.enable(gl.DEPTH_TEST)
        gl.clearColor(1, 1, 1, 1)
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.tex, 0)
        gl.viewport(0, 0, T.size, T.size)
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
        this.drawCasters(S, casters, o.assets, VP, [0, 0, 0, -1])
        const n = T.size
        const px = new Uint8Array(n * n * 4)
        gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, px)
        const alt = new Float32Array(n * n)
        let i = 0
        while (i < n * n) {
          const j = i * 4
          const dd = px[j] / 255 + px[j + 1] / 65025 + px[j + 2] / 16581375 + px[j + 3] / 4228250625
          alt[i] = dd >= 0.9999 ? -1e9 : topo - dd * far
          i++
        }
        this.mapaChuva = { cx, cz, R, n, alt, quadro: this.quadro }
        const bg = hex(o.scene.bg)
        gl.clearColor(bg[0], bg[1], bg[2], o.transparent ? 0 : 1)
        this.alvo()
      }
      return { VP, tex: T.tex, size: T.size, far }
    }
    ligaLuzes () {
      if (this.luzesOk !== undefined) return this.luzesOk
      const gl = this.gl
      this.luzesOk = false
      if (!this.v2 || !gl.getExtension('EXT_color_buffer_float')) return false
      try {
        const nc = this.nc - 1
        const fs = '#extension GL_OES_standard_derivatives : enable\n#define DERIV 1\n#define SOMBRAHW 1\n#define LUZES 1\n' + fsCubos(nc, this.cs, this.ter4)
        const prog = this.program(VS, fs)
        const N = 512
        const tex = gl.createTexture()
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex)
        gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA16F, N, N, 2)
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v)
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, null)
        const fb = gl.createFramebuffer()
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
        gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex, 0, 0)
        gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, tex, 0, 1)
        gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
        const pronto = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        if (!pronto) throw new Error('alvo')
        const p = this.program(LZVS, LZFS)
        const quad = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, quad)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW)
        this.lz = { N, tex, fb, p, quad, uJ: gl.getUniformLocation(p, 'uJ'), aP: gl.getAttribLocation(p, 'aP'), at: ['aL0', 'aL1', 'aL2'].map(a => gl.getAttribLocation(p, a)), grupos: new Map(), sig: '', un: cuboUnidade(nc) }
        for (const u of Object.keys(this.loc)) this.loc[u] = /^a[A-Z]/.test(u) ? gl.getAttribLocation(prog, u) : gl.getUniformLocation(prog, u)
        if (this.inst) this.inst.locs = ['aI0', 'aI1', 'aI2', 'aI3', 'aIC'].map(a => this.loc[a])
        for (const m of this.materiais.values()) if (m) gl.deleteProgram(m.prog)
        this.materiais.clear()
        gl.deleteProgram(this.prog)
        this.prog = prog
        this.nc = nc
        this.fsMaterial = fs
        this.baseMaterial = { prog, loc: this.loc, inst: this.inst?.locs }
        this.luzesOk = true
      } catch (err) {
        console.warn('Rune 3D: sem luzes em massa. ' + (err && err.message ? err.message : ''))
      }
      return this.luzesOk
    }
    mapaLuzes (o, C) {
      const L = this.loc
      if (!L.uCLP) return
      const gl = this.gl
      const z = o.luzes
      const T = this.lz
      const perto = z && z.n > 0 && z.forca > 0.001 && !o.transparent
      if (!perto) {
        gl.uniform1i(L.uCL, T.un)
        gl.uniform4f(L.uCLP, 0, 0, 0, 0)
        return
      }
      const R = Math.max(10, Math.min(4000, Number(z.alcance) || 120))
      const px = 2 * R / T.N
      const h = Math.hypot(C.fw[0], C.fw[2])
      const k = z.centro ? 0 : R * 0.6 * Math.min(1, h * 1.4) / Math.max(h, 0.001)
      const cx = Math.round((z.centro ? z.centro[0] : C.eye[0] + C.fw[0] * k) / px) * px
      const cz = Math.round((z.centro ? z.centro[1] : C.eye[2] + C.fw[2] * k) / px) * px
      const base = Math.round(C.eye[1] / 16) * 16
      let sig = cx + ',' + cz + ',' + R + ',' + base
      for (const [id, g] of z.grupos) sig += ';' + id + g.v
      if (sig !== T.sig) {
        T.sig = sig
        for (const id of T.grupos.keys()) {
          if (z.grupos.has(id)) continue
          const q = T.grupos.get(id)
          gl.deleteBuffer(q.b)
          gl.deleteVertexArray(q.va)
          T.grupos.delete(id)
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb)
        gl.viewport(0, 0, T.N, T.N)
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT)
        gl.disable(gl.DEPTH_TEST)
        gl.disable(gl.CULL_FACE)
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.ONE, gl.ONE)
        gl.useProgram(T.p)
        gl.uniform4f(T.uJ, cx, cz, 1 / R, base)
        for (const [id, g] of z.grupos) {
          if (!(g.n > 0)) continue
          let q = T.grupos.get(id)
          if (!q) {
            q = { b: gl.createBuffer(), va: gl.createVertexArray(), v: -1, tam: 0 }
            T.grupos.set(id, q)
            gl.bindVertexArray(q.va)
            gl.bindBuffer(gl.ARRAY_BUFFER, T.quad)
            gl.enableVertexAttribArray(T.aP)
            gl.vertexAttribPointer(T.aP, 2, gl.FLOAT, false, 0, 0)
            gl.bindBuffer(gl.ARRAY_BUFFER, q.b)
            T.at.forEach((a, i) => {
              gl.enableVertexAttribArray(a)
              gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 48, i * 16)
              gl.vertexAttribDivisor(a, 1)
            })
          } else gl.bindVertexArray(q.va)
          if (q.v !== g.v) {
            q.v = g.v
            const d = g.dados.subarray(0, g.n * 12)
            gl.bindBuffer(gl.ARRAY_BUFFER, q.b)
            if (d.byteLength > q.tam) {
              gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW)
              q.tam = d.byteLength
            } else gl.bufferSubData(gl.ARRAY_BUFFER, 0, d)
          }
          gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, g.n)
        }
        gl.bindVertexArray(null)
        gl.disable(gl.BLEND)
        gl.enable(gl.DEPTH_TEST)
        const bg = hex(o.scene.bg)
        gl.clearColor(bg[0], bg[1], bg[2], o.transparent ? 0 : 1)
        this.alvo()
        gl.useProgram(this.prog)
      }
      gl.activeTexture(gl.TEXTURE0 + T.un)
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, T.tex)
      gl.activeTexture(gl.TEXTURE0)
      gl.uniform1i(L.uCL, T.un)
      gl.uniform4f(L.uCLP, cx, cz, 1 / (2 * R), Math.min(4, z.forca))
      gl.uniform1f(L.uCLY, base)
    }
    alvo () {
      const gl = this.gl
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbAlvo || null)
      gl.viewport(0, 0, this.cv.width, this.cv.height)
    }
    postLivre () {
      const P = this.pp
      if (!P) return
      const gl = this.gl
      for (const t of P.texs) gl.deleteTexture(t)
      for (const f of P.fbs) gl.deleteFramebuffer(f)
      for (const r of P.rbs) gl.deleteRenderbuffer(r)
      this.pp = null
    }
    postAlvos (w, h) {
      const gl = this.gl
      if (this.pp && this.pp.w === w && this.pp.h === h) return !this.pp.bad
      this.postLivre()
      if (w < 8 || h < 8) return false
      const hdr = !!gl.getExtension('EXT_color_buffer_float')
      const fmt = hdr ? gl.RGBA16F : gl.RGBA8
      const tipo = hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE
      const P = { w, h, hdr, texs: [], fbs: [], rbs: [], amostras: Math.min(4, gl.getParameter(gl.MAX_SAMPLES) || 0) }
      const tex = (tw, th, interno, formato, tp, filtro) => {
        const t = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, t)
        gl.texImage2D(gl.TEXTURE_2D, 0, interno, tw, th, 0, formato, tp, null)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtro)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtro)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        P.texs.push(t)
        return t
      }
      const fb = (cor, prof) => {
        const f = gl.createFramebuffer()
        gl.bindFramebuffer(gl.FRAMEBUFFER, f)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, cor, 0)
        if (prof) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, prof, 0)
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) P.bad = true
        P.fbs.push(f)
        return f
      }
      gl.activeTexture(gl.TEXTURE0)
      P.cor = tex(w, h, fmt, gl.RGBA, tipo, gl.LINEAR)
      P.prof = tex(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST)
      P.rf = fb(P.cor, P.prof)
      if (P.amostras > 0) {
        const rb = interno => {
          const r = gl.createRenderbuffer()
          gl.bindRenderbuffer(gl.RENDERBUFFER, r)
          gl.renderbufferStorageMultisample(gl.RENDERBUFFER, P.amostras, interno, w, h)
          P.rbs.push(r)
          return r
        }
        P.ms = gl.createFramebuffer()
        P.fbs.push(P.ms)
        gl.bindFramebuffer(gl.FRAMEBUFFER, P.ms)
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb(fmt))
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb(gl.DEPTH_COMPONENT24))
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) P.bad = true
      }
      const bw = Math.max(2, Math.ceil(w / 4))
      const bh = Math.max(2, Math.ceil(h / 4))
      const cw = Math.max(2, Math.ceil(w / 16))
      const ch = Math.max(2, Math.ceil(h / 16))
      P.b = [tex(bw, bh, fmt, gl.RGBA, tipo, gl.LINEAR), tex(bw, bh, fmt, gl.RGBA, tipo, gl.LINEAR)]
      P.c = [tex(cw, ch, fmt, gl.RGBA, tipo, gl.LINEAR), tex(cw, ch, fmt, gl.RGBA, tipo, gl.LINEAR)]
      P.bf = P.b.map(t => fb(t))
      P.cf = P.c.map(t => fb(t))
      P.raios = tex(bw, bh, fmt, gl.RGBA, tipo, gl.LINEAR)
      P.raiosFB = fb(P.raios)
      P.bw = bw
      P.bh = bh
      P.cw = cw
      P.ch = ch
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.bindRenderbuffer(gl.RENDERBUFFER, null)
      this.pp = P
      if (P.bad) {
        this.postLivre()
        this.pp = { w, h, bad: true, texs: [], fbs: [], rbs: [] }
        return false
      }
      if (!this.ppB) {
        this.ppB = this.program(PPVS, PPBL)
        this.ppC = this.program(PPVS, PPFS)
        this.ppL = { aPb: gl.getAttribLocation(this.ppB, 'aP'), aPc: gl.getAttribLocation(this.ppC, 'aP') }
        for (const u of ['uT', 'uPx', 'uDir', 'uMode', 'uThr']) this.ppL['b' + u] = gl.getUniformLocation(this.ppB, u)
        for (const u of ['uCor', 'uB1', 'uB2', 'uProf', 'uRaios', 'uTemRaios', 'uRes', 'uTom', 'uGrade', 'uFx', 'uPix', 'uCorS', 'uCorL']) this.ppL[u] = gl.getUniformLocation(this.ppC, u)
        if (!this.skyB) {
          this.skyB = gl.createBuffer()
          gl.bindBuffer(gl.ARRAY_BUFFER, this.skyB)
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
        }
      }
      return true
    }
    postRaios (P, dados) {
      const gl = this.gl
      if (!this.ppRaios) {
        const prog = this.program(PPVS, PPRFS)
        this.ppRaios = {
          prog, pos: gl.getAttribLocation(prog, 'aP'), prof: gl.getUniformLocation(prog, 'profundidade'),
          fontes: gl.getUniformLocation(prog, 'fontes[0]'), qtd: gl.getUniformLocation(prog, 'quantidade')
        }
      }
      const R = this.ppRaios
      gl.bindFramebuffer(gl.FRAMEBUFFER, P.raiosFB)
      gl.viewport(0, 0, P.bw, P.bh)
      gl.useProgram(R.prog)
      gl.enableVertexAttribArray(R.pos)
      gl.vertexAttribPointer(R.pos, 2, gl.FLOAT, false, 0, 0)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, P.prof)
      gl.uniform1i(R.prof, 0)
      gl.uniform4fv(R.fontes, dados.dados)
      gl.uniform1i(R.qtd, dados.n)
      this.desenhaArrays(gl.TRIANGLES, 0, 3)
      gl.disableVertexAttribArray(R.pos)
    }
    post (o, pf, raios) {
      const gl = this.gl
      const P = this.pp
      const Q = this.ppL
      const w = P.w
      const h = P.h
      if (P.ms) {
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, P.ms)
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, P.rf)
        gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST)
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null)
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null)
      }
      const cl = (v, a, b, d) => {
        const n = Number(v)
        return Math.max(a, Math.min(b, Number.isFinite(n) ? n : d))
      }
      gl.disable(gl.DEPTH_TEST)
      gl.depthMask(false)
      gl.disable(gl.BLEND)
      gl.bindBuffer(gl.ARRAY_BUFFER, this.skyB)
      if (raios?.n) this.postRaios(P, raios)
      const amt = cl(pf.bloom, 0, 4, 0)
      gl.activeTexture(gl.TEXTURE0)
      if (amt > 0) {
        gl.useProgram(this.ppB)
        gl.enableVertexAttribArray(Q.aPb)
        gl.vertexAttribPointer(Q.aPb, 2, gl.FLOAT, false, 0, 0)
        gl.uniform1i(Q.buT, 0)
        gl.uniform1f(Q.buThr, cl(pf.limite, 0, 8, 1))
        const passo = (f, t, modo, px, py, dx, dy, vw, vh) => {
          gl.bindFramebuffer(gl.FRAMEBUFFER, f)
          gl.viewport(0, 0, vw, vh)
          gl.bindTexture(gl.TEXTURE_2D, t)
          gl.uniform1f(Q.buMode, modo)
          gl.uniform2f(Q.buPx, px, py)
          gl.uniform2f(Q.buDir, dx, dy)
          this.desenhaArrays(gl.TRIANGLES, 0, 3)
        }
        passo(P.bf[0], P.cor, 0, 1 / w, 1 / h, 0, 0, P.bw, P.bh)
        for (const k of [1, 2]) {
          passo(P.bf[1], P.b[0], 1, 0, 0, k / P.bw, 0, P.bw, P.bh)
          passo(P.bf[0], P.b[1], 1, 0, 0, 0, k / P.bh, P.bw, P.bh)
        }
        passo(P.cf[0], P.b[0], 2, 1 / P.bw, 1 / P.bh, 0, 0, P.cw, P.ch)
        for (const k of [1, 2]) {
          passo(P.cf[1], P.c[0], 1, 0, 0, k / P.cw, 0, P.cw, P.ch)
          passo(P.cf[0], P.c[1], 1, 0, 0, 0, k / P.ch, P.cw, P.ch)
        }
        gl.disableVertexAttribArray(Q.aPb)
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, w, h)
      gl.useProgram(this.ppC)
      gl.enableVertexAttribArray(Q.aPc)
      gl.vertexAttribPointer(Q.aPc, 2, gl.FLOAT, false, 0, 0)
      const un = (u, t, n) => {
        gl.activeTexture(gl.TEXTURE0 + n)
        gl.bindTexture(gl.TEXTURE_2D, t)
        gl.uniform1i(u, n)
      }
      un(Q.uCor, P.cor, 0)
      un(Q.uB1, P.b[0], 1)
      un(Q.uB2, P.c[0], 2)
      un(Q.uProf, P.prof, 3)
      un(Q.uRaios, P.raios, 4)
      gl.uniform1f(Q.uTemRaios, raios?.n ? 1 : 0)
      const cs = hex(pf.corSombras || '#808080')
      const cL = hex(pf.corLuzes || '#808080')
      gl.uniform2f(Q.uRes, w, h)
      gl.uniform4f(Q.uTom, Math.pow(2, cl(pf.exposicao, -4, 4, 0)), TONS[pf.tonemap] === undefined ? 0 : TONS[pf.tonemap], amt > 0 ? amt : 0, cl(pf.largo, 0, 2, 0.4))
      gl.uniform4f(Q.uGrade, cl(pf.contraste, -1, 1, 0), cl(pf.saturacao, -1, 1, 0), cl(pf.temperatura, -1, 1, 0), cl(pf.tinta, -1, 1, 0))
      gl.uniform4f(Q.uFx, cl(pf.vinheta, 0, 1, 0), cl(pf.aberracao, 0, 1, 0), cl(pf.grao, 0, 1, 0), cl(pf.nitidez, 0, 1, 0))
      gl.uniform4f(Q.uPix, Math.round(cl(pf.pixel, 1, 16, 1)), Math.round(cl(pf.posterizar, 0, 64, 0)), cl(pf.divisao, 0, 1, 0), (o.time === undefined ? performance.now() / 1000 : o.time) % 100)
      gl.uniform3f(Q.uCorS, cs[0], cs[1], cs[2])
      gl.uniform3f(Q.uCorL, cL[0], cL[1], cL[2])
      gl.enable(gl.DEPTH_TEST)
      gl.depthFunc(gl.ALWAYS)
      gl.depthMask(true)
      this.desenhaArrays(gl.TRIANGLES, 0, 3)
      gl.depthFunc(gl.LESS)
      gl.disableVertexAttribArray(Q.aPc)
      for (const n of [3, 2, 1, 0]) {
        gl.activeTexture(gl.TEXTURE0 + n)
        gl.bindTexture(gl.TEXTURE_2D, null)
      }
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      gl.useProgram(this.prog)
      if (this.loc.uSemLuz) gl.uniform1f(this.loc.uSemLuz, 0)
    }
    bloom (o, pf) {
      const sc = pf ? { brilho: pf.bloom, vinheta: pf.vinheta, contraste: pf.contraste, saturacao: pf.saturacao, temperatura: pf.temperatura, brilhoLimite: Math.min(0.95, pf.limite * 0.75) } : o.scene
      const cl = (v, a, b) => Math.max(a, Math.min(b, Number(v) || 0))
      const amt = cl(sc.brilho, 0, 3)
      const gr = [cl(sc.vinheta, 0, 1), cl(sc.contraste, -1, 1), cl(sc.saturacao, -1, 1), cl(sc.temperatura, -1, 1)]
      const grade = gr.some(v => v !== 0)
      if ((amt <= 0 && !grade) || o.transparent) return
      const gl = this.gl
      const w = this.cv.width
      const h = this.cv.height
      if (w < 8 || h < 8) return
      const bw = Math.max(2, Math.ceil(w / 4))
      const bh = Math.max(2, Math.ceil(h / 4))
      const mkT = (tw, th, fm) => {
        const t = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, t)
        gl.texImage2D(gl.TEXTURE_2D, 0, fm || gl.RGBA, tw, th, 0, fm || gl.RGBA, gl.UNSIGNED_BYTE, null)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        return t
      }
      const mkF = t => {
        const f = gl.createFramebuffer()
        gl.bindFramebuffer(gl.FRAMEBUFFER, f)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
        return f
      }
      gl.activeTexture(gl.TEXTURE0)
      if (!this.bl || this.bl.w !== w || this.bl.h !== h) {
        if (this.bl) {
          for (const t of [this.bl.src, this.bl.ta, this.bl.tb]) gl.deleteTexture(t)
          for (const f of [this.bl.fa, this.bl.fb]) gl.deleteFramebuffer(f)
        }
        if (!this.gp) {
          this.gp = this.program(GVS, GFS)
          this.gl2 = { aP: gl.getAttribLocation(this.gp, 'aP') }
          for (const u of ['uT', 'uSrc', 'uPx', 'uDir', 'uMode', 'uThr', 'uAmt', 'uGrade', 'uAsp']) this.gl2[u] = gl.getUniformLocation(this.gp, u)
          if (!this.skyB) {
            this.skyB = gl.createBuffer()
            gl.bindBuffer(gl.ARRAY_BUFFER, this.skyB)
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
          }
        }
        const src = mkT(w, h, gl.RGB)
        const ta = mkT(bw, bh)
        const tb = mkT(bw, bh)
        this.bl = { w, h, src, ta, tb, fa: mkF(ta), fb: mkF(tb) }
        const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        if (!ok) {
          this.bl.bad = true
          return
        }
      }
      const B = this.bl
      if (B.bad) return
      const G = this.gl2
      gl.bindTexture(gl.TEXTURE_2D, B.src)
      gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h)
      gl.useProgram(this.gp)
      gl.disable(gl.DEPTH_TEST)
      gl.depthMask(false)
      gl.disable(gl.BLEND)
      gl.bindBuffer(gl.ARRAY_BUFFER, this.skyB)
      gl.enableVertexAttribArray(G.aP)
      gl.vertexAttribPointer(G.aP, 2, gl.FLOAT, false, 0, 0)
      gl.uniform1i(G.uT, 0)
      gl.uniform1f(G.uThr, Math.max(0, Math.min(0.95, sc.brilhoLimite === undefined ? 0.7 : Number(sc.brilhoLimite))))
      const pass = (fb, tex, mode, dx, dy) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
        gl.bindTexture(gl.TEXTURE_2D, tex)
        gl.uniform1f(G.uMode, mode)
        gl.uniform2f(G.uDir, dx, dy)
        this.desenhaArrays(gl.TRIANGLES, 0, 3)
      }
      if (amt > 0) {
        gl.viewport(0, 0, bw, bh)
        gl.uniform2f(G.uPx, 1 / w, 1 / h)
        pass(B.fa, B.src, 0, 0, 0)
        for (const k of [1, 2]) {
          pass(B.fb, B.ta, 1, k / bw, 0)
          pass(B.fa, B.tb, 1, 0, k / bh)
        }
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, w, h)
      gl.uniform1f(G.uAmt, amt)
      if (grade) {
        gl.activeTexture(gl.TEXTURE1)
        gl.bindTexture(gl.TEXTURE_2D, B.src)
        gl.activeTexture(gl.TEXTURE0)
        gl.uniform1i(G.uSrc, 1)
        gl.uniform4f(G.uGrade, gr[0], gr[1], gr[2], gr[3])
        gl.uniform1f(G.uAsp, w / h)
        pass(null, B.ta, 3, 0, 0)
      } else {
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.ONE, gl.ONE)
        pass(null, B.ta, 2, 0, 0)
      }
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      gl.disableVertexAttribArray(G.aP)
      gl.depthMask(true)
      gl.enable(gl.DEPTH_TEST)
      gl.useProgram(this.prog)
      if (this.loc.uSemLuz) gl.uniform1f(this.loc.uSemLuz, 0)
    }
    sky (o, C) {
      const sc = o.scene
      const mode = sc.ceu || 'cor'
      this.envTop = null
      const ag = !!(o.agua && o.agua.on !== false && C.eye[1] < (Number(o.agua.nivel) || 0) && !o.transparent)
      if ((mode === 'cor' || o.transparent) && !ag) return null
      const gl = this.gl
      const img = mode === 'imagem' && sc.ceuImg && o.assets && o.assets.img[sc.ceuImg] ? o.assets.img[sc.ceuImg].frames[0] : null
      const pre = SKY[mode] || SKY.dia
      if (mode === 'imagem' && !img && !ag) return null
      if (!this.skyP) {
        this.skyP = this.program(KVS, KFS)
        this.skyL = { aP: gl.getAttribLocation(this.skyP, 'aP') }
        for (const u of ['uIVP', 'uMode', 'uTop', 'uHor', 'uBot', 'uSunD', 'uSunC', 'uK', 'uImg', 'uRot', 'uNuv', 'uNuvL', 'uNuvS', 'uAg', 'uAgS', 'uAgL', 'uAgR', 'uAgF', 'uAgK', 'uAgO', 'uAgCam']) this.skyL[u] = gl.getUniformLocation(this.skyP, u)
        this.skyB = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, this.skyB)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
      }
      const K = this.skyL
      const V = Array.from(C.V)
      V[12] = 0
      V[13] = 0
      V[14] = 0
      gl.useProgram(this.skyP)
      gl.uniformMatrix4fv(K.uIVP, false, M.inv(M.mul(C.P, V)))
      gl.uniform1f(K.uMode, ag ? 3 : img ? 2 : 1)
      if (ag) this.aguaUni(K, o, C, o.time === undefined ? performance.now() / 1000 : o.time)
      const sol = o.ents.find(e => e.c.light && e.c.light.tipo === 'sol' && !e.hide && e.active !== false)
      let sd = [0.42, 0.55, -0.72]
      let scol = hex(pre.sun)
      const cl = o.clima && !img ? o.clima : null
      if (cl) sd = [-cl.sol.dir[0], -cl.sol.dir[1], -cl.sol.dir[2]]
      else if (sol) {
        const d = lightDir(sol, o.ents)
        sd = [-d[0], -d[1], -d[2]]
        const lc = hex(sol.c.light.color || '#ffffff')
        scol = [Math.min(1, lc[0] * 0.5 + scol[0] * 0.5), Math.min(1, lc[1] * 0.5 + scol[1] * 0.5), Math.min(1, lc[2] * 0.5 + scol[2] * 0.5)]
      }
      const ln = Math.hypot(sd[0], sd[1], sd[2]) || 1
      gl.uniform3f(K.uSunD, sd[0] / ln, sd[1] / ln, sd[2] / ln)
      gl.uniform3f(K.uSunC, scol[0], scol[1], scol[2])
      const top = cl ? cl.ceu.top : hex(sc.ceuTopo || pre.top)
      const hor = cl ? cl.ceu.hor : hex(sc.ceuHorizonte || pre.hor)
      this.envTop = img ? null : top
      const bot = cl ? cl.ceu.bot : hex(pre.bot)
      if (cl) gl.uniform3f(K.uSunC, cl.ceu.sunC[0], cl.ceu.sunC[1], cl.ceu.sunC[2])
      gl.uniform3f(K.uTop, top[0], top[1], top[2])
      gl.uniform3f(K.uHor, hor[0], hor[1], hor[2])
      gl.uniform3f(K.uBot, bot[0], bot[1], bot[2])
      if (cl) gl.uniform3f(K.uK, cl.ceu.k[0], sd[1] > -0.05 ? cl.ceu.k[1] : 0, cl.ceu.k[2])
      else gl.uniform3f(K.uK, pre.k[0], sd[1] > -0.05 ? pre.k[1] : 0, pre.k[2])
      const nv = cl ? cl.ceu.nuv : [0, 0, 0, 0]
      gl.uniform4f(K.uNuv, nv[0], nv[1], nv[2], nv[3])
      const nl = cl ? cl.ceu.nuvL : [1, 1, 1]
      const ns = cl ? cl.ceu.nuvS : [0.6, 0.6, 0.6]
      gl.uniform3f(K.uNuvL, nl[0], nl[1], nl[2])
      gl.uniform3f(K.uNuvS, ns[0], ns[1], ns[2])
      gl.uniform1f(K.uRot, (Number(sc.ceuGiro) || 0) / 360)
      if (img) {
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, this.tex(sc.ceuImg, img, false, 'sky'))
        gl.uniform1i(K.uImg, 0)
      }
      gl.disable(gl.DEPTH_TEST)
      gl.depthMask(false)
      gl.disable(gl.BLEND)
      gl.bindBuffer(gl.ARRAY_BUFFER, this.skyB)
      gl.enableVertexAttribArray(K.aP)
      gl.vertexAttribPointer(K.aP, 2, gl.FLOAT, false, 0, 0)
      this.desenhaArrays(gl.TRIANGLES, 0, 3)
      gl.disableVertexAttribArray(K.aP)
      gl.depthMask(true)
      gl.enable(gl.DEPTH_TEST)
      gl.useProgram(this.prog)
      if (this.loc.uSemLuz) gl.uniform1f(this.loc.uSemLuz, 0)
      if (img) return null
      return hor
    }
    model (e, m) {
      if (e._W && !m.gizmo) return e._W
      const cm = this.camMs ? this.camMs.get(e) : null
      if (cm) return cm
      const k = m.gizmo || 1
      const x = e.x || 0, y = e.y || 0, z = e.z || 0
      const rx = (e.rx || 0) + (m.cam ? -90 : 0), ry = e.ry || 0, rz = e.rz || 0
      const sx = m.gizmo ? k : e.sx, sy = m.gizmo ? k : e.sy, sz = m.gizmo ? k : e.sz
      if (!this.mats) this.mats = new WeakMap()
      const c = this.mats.get(e)
      if (c && c.x === x && c.y === y && c.z === z && c.rx === rx && c.ry === ry && c.rz === rz && c.sx === sx && c.sy === sy && c.sz === sz) return c.W
      const W = M.trs(x, y, z, rx, ry, rz, sx, sy, sz)
      this.mats.set(e, { x, y, z, rx, ry, rz, sx, sy, sz, W })
      return W
    }
    chaveInst (e, m, o) {
      if (m.gizmo || m.naCamera || m.texViva || m.shape === 'terreno' || m.cam) return null
      if (this.skins && this.skins.get(e)) return null
      if (this.camMs && this.camMs.get(e)) return null
      if (!this.passeReflexo && this.reflDe && this.reflDe.has(e)) return null
      if (m.shape === 'model') {
        const meta = o.assets && o.assets.meta ? o.assets.meta[m.model] : null
        if (meta && (meta.lm || (meta.mats && !m.tex))) return null
      }
      const usaTex = m.tex && o.assets && o.assets.img[m.tex]
      const sc = usaTex ? [e.sx, e.sy, e.sz].map(v => Math.round(Math.abs(v === undefined ? 1 : v) * 1000)).join(',') : ''
      return [m.shape, usaTex ? m.tex : '', m.texModo || '', m.texTam || '', m.tile || '', m.texGiro ? 1 : 0, m.texAlfa || '', m.relevo || 0, m.estilo || (m.toon === false ? 's' : 'c'), m.metal || 0, m.rugoso === undefined ? '' : m.rugoso, m.glow || 0, m.molha === false ? 0 : 1, m.balanco || 0, m.ventoTerreno ? 1 : 0, this.shaderMateriais?.get(shaderFonte(e.c.shader, 'glsl')) || 0, m.ondulaPeixe ? 1 : 0, m.semLuz ? 1 : 0, (m.outline || 0) > 0 ? 1 : 0, m.brilhoNoite ? 1 : 0, m.plano ? 1 : 0, m.quadro || 0, m.nitido ? 1 : 0, m.texAlfa === 'luz' ? m.luzCor || '' : '', sc].join('|')
    }
    dadosInst (arr) {
      const I = this.inst
      const n = arr.length
      if (I.dados.length < n * 20) I.dados = new Float32Array(Math.ceil(n * 1.5) * 20)
      const d = I.dados
      const cores = I.cores || (I.cores = new Map())
      let i = 0
      while (i < n) {
        const e = arr[i][0]
        const m = arr[i][1]
        d.set(this.model(e, m), i * 20)
        let c = cores.get(m.color)
        if (!c) {
          c = hex(m.color)
          if (cores.size >= 256) cores.clear()
          cores.set(m.color, c)
        }
        const bf = m.brilhoFator === undefined ? 1 : m.brilhoFator
        const sc = Math.max(Math.abs(e.sx || 1), Math.abs(e.sy || 1), Math.abs(e.sz || 1))
        d[i * 20 + 16] = c[0] * bf
        d[i * 20 + 17] = c[1] * bf
        d[i * 20 + 18] = c[2] * bf
        d[i * 20 + 19] = (m.outline || 0) * Math.min(3, sc)
        i++
      }
      return { n, dados: d.subarray(0, n * 20) }
    }
    temAmostras () {
      if (this.fbAlvo) return !!(this.pp && this.pp.ms && this.fbAlvo === this.pp.ms)
      if (this.amostrasTela === undefined) this.amostrasTela = this.gl.getParameter(this.gl.SAMPLES) > 1
      return this.amostrasTela
    }
    ordena (list, C) {
      if (list.length < 12) return list
      const [x, y, z] = C.eye
      for (const it of list) {
        const e = it[0]
        const l = it[2]
        const a = l ? l[0] - x : (e.x || 0) - x
        const b = l ? l[1] - y : (e.y || 0) - y
        const c = l ? l[2] - z : (e.z || 0) - z
        it[3] = Math.max(0, Math.sqrt(a * a + b * b + c * c) - (l ? l[3] : 0))
      }
      return list.sort((a, b) => (Number(a[1].ordem) || 0) - (Number(b[1].ordem) || 0) || a[3] - b[3])
    }
    desenhaOpacos (opaque, o) {
      this.instLotes = 0
      if (!this.inst || opaque.length < 6) {
        for (const x of opaque) this.drawMesh(x[0], x[1], o, false, x[1].copias)
        return
      }
      const grupos = new Map()
      const quantos = this.quantasGeo || (this.quantasGeo = new Map())
      quantos.clear()
      for (const x of opaque) {
        const G = x[1].copias ? null : x.length > 8 ? this.geoItem(x, o) : this.geoVisivel(x[1], o, x[0], false)
        x[4] = G
        if (G) quantos.set(G, (quantos.get(G) || 0) + 1)
      }
      for (const x of opaque) {
        if (x[1].copias) {
          this.drawMesh(x[0], x[1], o, false, x[1].copias)
          continue
        }
        const G = x[4]
        x[4] = null
        const k = quantos.get(G) < 3 ? null : this.chaveInst(x[0], x[1], o)
        if (k === null) {
          this.drawMesh(x[0], x[1], o, false, null, G)
          continue
        }
        let porG = grupos.get(G)
        if (!porG) {
          porG = new Map()
          grupos.set(G, porG)
        }
        const arr = porG.get(k)
        if (arr) arr.push(x)
        else porG.set(k, [x])
      }
      for (const porG of grupos.values()) {
        for (const arr of porG.values()) {
          if (arr.length < 3) {
            for (const x of arr) this.drawMesh(x[0], x[1], o, false)
            continue
          }
          this.instLotes++
          this.drawMesh(arr[0][0], arr[0][1], o, false, this.dadosInst(arr))
        }
      }
    }
    reflFB (i, w, h) {
      const gl = this.gl
      if (!this.rfb) this.rfb = []
      let f = this.rfb[i]
      if (f && f.w === w && f.h === h) return f
      if (!f) {
        f = { f: gl.createFramebuffer(), tex: gl.createTexture(), rb: gl.createRenderbuffer() }
        this.rfb[i] = f
      }
      f.w = w
      f.h = h
      gl.bindTexture(gl.TEXTURE_2D, f.tex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.bindRenderbuffer(gl.RENDERBUFFER, f.rb)
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h)
      gl.bindFramebuffer(gl.FRAMEBUFFER, f.f)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, f.tex, 0)
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, f.rb)
      f.ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE
      gl.bindTexture(gl.TEXTURE_2D, null)
      return f
    }
    planoDe (e, m, o, eye) {
      const G = this.geoFor(m, o.assets, e)
      const g = G && G.g
      if (!g || !g.min || !g.max) return null
      const W = this.model(e, m)
      if (m.shape === 'plane') {
        const l = Math.hypot(W[4], W[5], W[6]) || 1
        let n = [W[4] / l, W[5] / l, W[6] / l]
        let d = -(n[0] * W[12] + n[1] * W[13] + n[2] * W[14])
        if (n[0] * eye[0] + n[1] * eye[1] + n[2] * eye[2] + d < 0) {
          n = [-n[0], -n[1], -n[2]]
          d = -d
        }
        const ax = Math.hypot(W[0], W[1], W[2]) * (g.max[0] - g.min[0])
        const az = Math.hypot(W[8], W[9], W[10]) * (g.max[2] - g.min[2])
        return { n, d, area: ax * az }
      }
      if (Math.abs(W[1]) > 0.001 || Math.abs(W[9]) > 0.001 || W[5] <= 0) return null
      const cx = (g.min[0] + g.max[0]) / 2
      const cz = (g.min[2] + g.max[2]) / 2
      const top = W[1] * cx + W[5] * g.max[1] + W[9] * cz + W[13]
      if (eye[1] < top + 0.05) return null
      const ax = Math.hypot(W[0], W[2]) * (g.max[0] - g.min[0])
      const az = Math.hypot(W[8], W[10]) * (g.max[2] - g.min[2])
      return { n: [0, 1, 0], d: -top, area: ax * az }
    }
    reflexos (o, C, vis, todos, misturada) {
      this.reflDe = null
      this.reflPl = []
      if (o.transparent || o.semReflexo || R3D_OPC.semReflexo) return
      const mol = o.chuva ? Number(o.chuva.molhado) || 0 : 0
      const eye = C.eye
      const planos = []
      const molhados = []
      for (const x of vis) {
        const e = x[0]
        const m = x[1]
        if (m !== e.c.mesh || m.gizmo || m.naCamera || m.shape === 'terreno') continue
        const k = Number(m.reflexo) || 0
        const molha = mol > 0.05 && m.molha !== false
        if (k <= 0 && !molha) continue
        const pl = this.planoDe(e, m, o, eye)
        if (!pl) continue
        if (k > 0) {
          let p = planos.find(q => Math.abs(q.n[0] - pl.n[0]) + Math.abs(q.n[1] - pl.n[1]) + Math.abs(q.n[2] - pl.n[2]) < 0.02 && Math.abs(q.d - pl.d) < 0.15)
          if (!p) {
            p = { n: pl.n, d: pl.d, area: 0, ents: [], molhado: false }
            planos.push(p)
          }
          p.area += pl.area * (0.5 + k)
          p.ents.push(e)
        } else if (pl.n[1] > 0.95) molhados.push([e, -pl.d, pl.area])
      }
      if (molhados.length) {
        const alturas = new Map()
        for (const [, h, a] of molhados) {
          const kk = Math.round(h * 2) / 2
          alturas.set(kk, (alturas.get(kk) || 0) + a)
        }
        let melhor = null
        for (const [h, a] of alturas) if (!melhor || a > melhor[1]) melhor = [h, a]
        const base = molhados.filter(x => Math.abs(x[1] - melhor[0]) <= 0.25).reduce((s, x) => Math.min(s, x[1]), 1e9)
        let p = planos.find(q => q.n[1] > 0.99 && Math.abs(-q.d - base) < 0.15)
        if (!p) {
          p = { n: [0, 1, 0], d: -base, area: 0, ents: [], molhado: true }
          planos.push(p)
        }
        p.molhado = true
        p.area += melhor[1] * mol
        const incluidos = new Set(p.ents)
        for (const [e, h] of molhados) if (Math.abs(h - base) < 0.6 && !incluidos.has(e)) {
          incluidos.add(e)
          p.ents.push(e)
        }
      }
      if (!planos.length) return
      planos.sort((a, b) => b.area - a.area)
      const usa = planos.slice(0, 2)
      const gl = this.gl
      const L = this.loc
      const w = Math.max(16, Math.round(this.cv.width * 0.5))
      const h = Math.max(16, Math.round(this.cv.height * 0.5))
      const de = new Map()
      const longe = new Set()
      usa.forEach((p, i) => {
        const fb = this.reflFB(i, w, h)
        if (!fb.ok) return
        p.fb = fb
        for (const e of p.ents) {
          de.set(e, i)
          longe.add(e)
        }
      })
      const bg = hex(o.scene.bg)
      const solidos = todos.filter(x => !misturada(x[1]) && !x[1].naCamera)
      gl.activeTexture(gl.TEXTURE6)
      gl.bindTexture(gl.TEXTURE_2D, this.white)
      gl.activeTexture(gl.TEXTURE0)
      usa.forEach((p, i) => {
        if (!p.fb) return
        const n = p.n
        const d = p.d
        const Rm = [1 - 2 * n[0] * n[0], -2 * n[0] * n[1], -2 * n[0] * n[2], 0, -2 * n[0] * n[1], 1 - 2 * n[1] * n[1], -2 * n[1] * n[2], 0, -2 * n[0] * n[2], -2 * n[1] * n[2], 1 - 2 * n[2] * n[2], 0, -2 * d * n[0], -2 * d * n[1], -2 * d * n[2], 1]
        const V2 = M.mul(C.V, Rm)
        const sd = n[0] * eye[0] + n[1] * eye[1] + n[2] * eye[2] + d
        const eye2 = [eye[0] - 2 * sd * n[0], eye[1] - 2 * sd * n[1], eye[2] - 2 * sd * n[2]]
        const C2 = Object.assign({}, C, { V: V2, eye: eye2 })
        gl.bindFramebuffer(gl.FRAMEBUFFER, p.fb.f)
        gl.viewport(0, 0, w, h)
        gl.clearColor(bg[0], bg[1], bg[2], 1)
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
        gl.enable(gl.DEPTH_TEST)
        this.sky(o, C2)
        gl.useProgram(this.prog)
        gl.uniformMatrix4fv(L.uV, false, V2)
        gl.uniform3f(L.uCam, eye2[0], eye2[1], eye2[2])
        gl.uniform1f(L.uHDR, 0)
        gl.uniform4f(L.uClipP, n[0], n[1], n[2], d - 0.02)
        gl.uniform1f(L.uClipOn, 1)
        gl.frontFace(gl.CW)
        gl.disable(gl.BLEND)
        this.passeReflexo = true
        const lista = this.recorta(solidos.filter(x => !longe.has(x[0]) || de.get(x[0]) !== i), C2, o)
        this.desenhaOpacos(lista, o)
        this.passeReflexo = false
        gl.frontFace(gl.CCW)
        gl.uniform1f(L.uClipOn, 0)
      })
      this.alvo()
      gl.useProgram(this.prog)
      gl.uniformMatrix4fv(L.uV, false, C.V)
      gl.uniform3f(L.uCam, eye[0], eye[1], eye[2])
      gl.uniform1f(L.uHDR, this.fbAlvo && this.pp && this.pp.hdr ? 1 : 0)
      if (L.uRefRes) gl.uniform4f(L.uRefRes, 1 / this.cv.width, 1 / this.cv.height, this.tAgua || 0, 0)
      gl.disable(gl.BLEND)
      this.reflPl = usa
      this.reflDe = de
    }
    planos (VP) {
      const m = VP
      const pl = []
      for (const [r, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
        const a = m[3] + s * m[r]
        const b = m[7] + s * m[4 + r]
        const c = m[11] + s * m[8 + r]
        const d = m[15] + s * m[12 + r]
        const l = Math.hypot(a, b, c) || 1
        pl.push([a / l, b / l, c / l, d / l])
      }
      return pl
    }
    geoItem (it, o) {
      const m = it[1]
      if (m.shape !== 'model' || (this.skins && this.skins.size)) return this.geoVisivel(m, o, it[0], false)
      if (it[10] === m.model && it[11] === this.geoVer) return it[9]
      it[9] = this.geoFor(m, o.assets, it[0])
      it[10] = m.model
      it[11] = this.geoVer
      return it[9]
    }
    recorta (list, C, o, VP) {
      if (list.length < 40 || o.semFrustum) return list
      const pl = this.planosF || (this.planosF = new Float64Array(24))
      this.planos(VP || M.mul(C.P, C.V)).forEach((p, i) => pl.set(p, i * 4))
      const limites = this.limitesGeos || (this.limitesGeos = new WeakMap())
      const formas = Object.create(null)
      const vis = []
      const skins = this.skins && this.skins.size ? this.skins : null
      const dentro = (x, y, z, r) => {
        let i = 0
        while (i < 24) {
          if (pl[i] * x + pl[i + 1] * y + pl[i + 2] * z + pl[i + 3] < -r) return false
          i += 4
        }
        return true
      }
      for (const item of list) {
        const e = item[0]
        const m = item[1]
        if (m !== e.c.mesh || m.naCamera || m.cam || m.gizmo || m.geo?.raw || this.camMs?.has(e) || skins?.has(e)) {
          vis.push(item)
          continue
        }
        const v = m.copias
        if (v) {
          if (v.n > 0 && (!(v.raio > 0) || dentro(v.x, v.y, v.z, v.raio))) {
            item[2] = v.raio > 0 ? [v.x, v.y, v.z, v.raio] : null
            vis.push(item)
          }
          continue
        }
        const simples = !m.arred && m.shape !== 'model' && m.shape !== 'editavel' && m.shape !== 'terreno'
        let b = simples ? formas[m.shape] : null
        if (!b) {
          const g = (item.length > 8 && !skins && m.shape === 'model' ? this.geoItem(item, o) : this.geoFor(m, o.assets, e))?.g
          if (!g?.min || !g?.max) {
            vis.push(item)
            continue
          }
          b = limites.get(g)
          if (!b) {
            const { min, max } = g
            b = { x: (min[0] + max[0]) / 2, y: (min[1] + max[1]) / 2, z: (min[2] + max[2]) / 2, r: Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2 }
            limites.set(g, b)
          }
          if (simples) formas[m.shape] = b
        }
        const sx = e.sx, sy = e.sy, sz = e.sz
        const r = b.r * Math.max(Math.abs(sx), Math.abs(sy), Math.abs(sz)) + (m.outline > 0 ? Number(m.outline) * 3 : 0) + (m.balanco > 0 ? Number(m.balanco) * 1.5 : 0) + 0.05
        let wx = (e.x || 0) + sx * b.x, wy = (e.y || 0) + sy * b.y, wz = (e.z || 0) + sz * b.z
        if (e._W || ((b.x || b.y || b.z) && (e.rx || e.ry || e.rz))) {
          const W = this.model(e, m)
          wx = W[0] * b.x + W[4] * b.y + W[8] * b.z + W[12]
          wy = W[1] * b.x + W[5] * b.y + W[9] * b.z + W[13]
          wz = W[2] * b.x + W[6] * b.y + W[10] * b.z + W[14]
        }
        if (dentro(wx, wy, wz, r)) {
          const q = item[5] || (item[5] = [0, 0, 0, 0])
          q[0] = wx
          q[1] = wy
          q[2] = wz
          q[3] = r
          item[2] = q
          vis.push(item)
        }
      }
      return vis
    }
    oclusaoOpaca (list, C) {
      if (list.length < 2) return list
      const VP = M.mul(C.P, C.V)
      const elegivel = ([e, m]) => m.shape === 'cube' && !m.geo && !m.arred && !m.tex && !m.texViva && !m.naCamera && !m.gizmo && !m.balanco && !m.outline && !m.plano && !e.rx && !e.ry && !e.rz && e.sx > 0 && e.sy > 0 && e.sz > 0 && !this.skins?.has(e)
      const extremos = e => [[e.x - e.sx / 2, e.x + e.sx / 2], [e.y - e.sy / 2, e.y + e.sy / 2], [e.z - e.sz / 2, e.z + e.sz / 2]]
      const proj = p => {
        const [x, y, z, w] = M.xf(VP, p[0], p[1], p[2], 1)
        return w > 0 && z > -w && z < w ? [x / w, y / w, z / w] : null
      }
      const oclusores = []
      for (const item of list) {
        const [e] = item
        if (Math.max(e.sx * e.sy, e.sx * e.sz, e.sy * e.sz) < 12 || !elegivel(item)) continue
        const box = extremos(e)
        const dist = box.map(([lo, hi], i) => Math.max(lo - C.eye[i], C.eye[i] - hi))
        const eixo = dist.indexOf(Math.max(...dist))
        if (dist[eixo] <= 0) continue
        const face = [...box]
        const lado = box[eixo][C.eye[eixo] < box[eixo][0] ? 0 : 1]
        face[eixo] = [lado, lado]
        const [u, v] = [0, 1, 2].filter(i => i !== eixo)
        const quad = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => {
          const p = face.map(d => d[0])
          p[u] = face[u][a]
          p[v] = face[v][b]
          return proj(p)
        })
        if (quad.some(p => !p)) continue
        if ((quad[1][0] - quad[0][0]) * (quad[2][1] - quad[0][1]) < (quad[1][1] - quad[0][1]) * (quad[2][0] - quad[0][0])) quad.reverse()
        oclusores.push({ e, quad, z: Math.max(...quad.map(p => p[2])) })
        if (oclusores.length === 16) break
      }
      if (!oclusores.length) return list
      return list.filter(item => {
        if (!elegivel(item)) return true
        const [e] = item
        const pontos = []
        const [xs, ys, zs] = extremos(e)
        for (const x of xs) for (const y of ys) for (const z of zs) pontos.push(proj([x, y, z]))
        if (pontos.some(p => !p)) return true
        return !oclusores.some(({ e: parede, quad, z }) => e !== parede && pontos.every(p => p[2] > z + 0.00001 && quad.every((a, i) => {
          const b = quad[(i + 1) % 4]
          const dx = b[0] - a[0], dy = b[1] - a[1]
          return dx * (p[1] - a[1]) - dy * (p[0] - a[0]) > 0.002 * Math.hypot(dx, dy)
        })))
      })
    }
    drawMesh (e, m, o, selected, inst, G) {
      if (inst && (!(inst.n > 0) || !this.inst)) return
      const gl = this.gl
      const L = this.loc
      if (!G) G = this.geoVisivel(m, o, e, selected)
      if (L.uShaderMaterial) gl.uniform1i(L.uShaderMaterial, this.shaderMateriais?.get(shaderFonte(e.c.shader, 'glsl')) || 0)
      if (L.uShaderTempo) gl.uniform1f(L.uShaderTempo, this.tAgua || 0)
      const meta = m.shape === 'model' && o.assets && o.assets.meta ? o.assets.meta[m.model] : null
      const lmImg = G.l && meta && meta.lm && m.luzPronta !== false && o.assets.img[meta.lm] ? o.assets.img[meta.lm].frames[0] : null
      const va = !G.fixa || lmImg || L.aL !== 5 ? null : !inst ? this.vaoDe(G) : L.aIC !== 11 ? null : inst === m.copias ? this.vaoCopias(G, inst) : this.vaoDe(G, true)
      if (va) gl.vaoLeve(va)
      else {
        this.ligaAtr(L.aP, G.p, 3)
        this.ligaAtr(L.aN, G.n, 3)
        this.ligaAtr(L.aS, G.s, 3)
        this.ligaAtr(L.aU, G.u, 2)
        this.ligaAtr(L.aF, G.f || G.n, 3)
        this.corVertice(L.aVC, G.c)
      }
      if (lmImg) {
        this.ligaAtr(L.aL, G.l, 2)
        gl.activeTexture(gl.TEXTURE6)
        gl.bindTexture(gl.TEXTURE_2D, this.tex(meta.lm, lmImg, false, 'lm'))
        gl.activeTexture(gl.TEXTURE0)
        gl.uniform1f(L.uLMon, (Number(meta.lmk) || 2) * Math.max(0.05, m.luzForca === undefined ? 1 : Number(m.luzForca) || 0))
        if (L.uRefl) gl.uniform4f(L.uRefl, 0, 0, 0, 0)
      } else {
        const ri = !this.passeReflexo && this.reflDe ? this.reflDe.get(e) : undefined
        if (L.uRefl) {
          if (ri !== undefined && this.reflPl[ri] && m.shape !== 'terreno') {
            const pl = this.reflPl[ri]
            gl.activeTexture(gl.TEXTURE6)
            gl.bindTexture(gl.TEXTURE_2D, pl.fb.tex)
            gl.activeTexture(gl.TEXTURE0)
            gl.uniform4f(L.uRefl, Number(m.reflexo) || 0, Number(m.reflexoOnda) || 0, pl.molhado && m.molha !== false ? 1 : 0, 1)
          } else gl.uniform4f(L.uRefl, 0, 0, 0, 0)
        }
        if (!va && L.aL >= 0) {
          gl.disableVertexAttribArray(L.aL)
          gl.vertexAttrib2f(L.aL, 0, 0)
        }
        gl.uniform1f(L.uLMon, 0)
      }
      gl.uniformMatrix4fv(L.uM, false, this.model(e, m))
      const col = corLida(m.color)
      const bf = m.brilhoFator === undefined ? 1 : m.brilhoFator
      if (inst && inst !== m.copias) gl.uniform3f(L.uCol, 1, 1, 1)
      else gl.uniform3f(L.uCol, col[0] * bf, col[1] * bf, col[2] * bf)
      if (inst) {
        const I = this.inst
        if (!va || inst !== m.copias) {
          gl.bindBuffer(gl.ARRAY_BUFFER, I.buf)
          gl.bufferData(gl.ARRAY_BUFFER, inst.dados.length > inst.n * 20 ? inst.dados.subarray(0, inst.n * 20) : inst.dados, gl.STREAM_DRAW)
        }
        if (!va) {
          I.locs.forEach((loc, j) => {
            gl.enableVertexAttribArray(loc)
            gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 80, j * 16)
            I.div(loc, 1)
          })
        }
        gl.uniform1f(L.uInst, 1)
      } else gl.uniform1f(L.uInst, 0)
      const multi = !m.tex && meta && meta.mats && G.g && G.g.groups
      let useTex = 0
      const viva = m.texViva && o.viva ? o.viva(m.texViva) : null
      if (viva && viva.width > 0 && viva.height > 0) {
        gl.bindTexture(gl.TEXTURE_2D, this.texVivo(viva, !m.texVivaSuave))
        useTex = 1
        gl.uniform2f(L.uTexel, 1 / viva.width, 1 / viva.height)
      } else if (m.tex && o.assets && o.assets.img[m.tex]) {
        const frs = o.assets.img[m.tex].frames
        const qi = m.quadro && frs ? Math.max(0, Math.min(frs.length - 1, Math.floor(m.quadro))) : 0
        const im = frs[qi]
        if (im) {
          const meta = o.assets.meta ? o.assets.meta[m.tex] : null
          const fil = meta && meta.filtro
          const crisp = m.nitido === true || fil === 'nitido' || (fil !== 'suave' && (o.pixel || Math.max(im.naturalWidth || im.width || 0, im.naturalHeight || im.height || 0) <= 128))
          gl.bindTexture(gl.TEXTURE_2D, this.tex(qi ? m.tex + '#' + qi : m.tex, im, crisp))
          useTex = 1
          gl.uniform2f(L.uTexel, 1 / pot(im.naturalWidth || im.width || 1), 1 / pot(im.naturalHeight || im.height || 1))
        }
      }
      if (!useTex) gl.bindTexture(gl.TEXTURE_2D, this.white)
      gl.uniform1f(L.uUseTex, useTex)
      const bump = Math.max(0, Math.min(1, Number(m.relevo) || 0))
      gl.uniform1f(L.uBump, this.der ? bump : 0)
      gl.uniform1f(L.uNrmOn, 0)
      const terr = m.shape === 'terreno' && m.ter
      if (L.uTer) gl.uniform1f(L.uTer, terr ? 1 : 0)
      if (terr) this.terUnis(m, o)
      const tm = m.texModo || 'auto'
      const flat = m.shape === 'cube' || m.shape === 'plane' || m.shape === 'editavel' || !m.shape
      const mode = !useTex ? 0 : tm === 'mundo' ? 2 : tm === 'pintura' || estica(m, o.assets) ? 0 : flat ? 1 : 3
      const ax = Math.abs(e.sx === undefined ? 1 : e.sx)
      const ay = Math.abs(e.sy === undefined ? 1 : e.sy)
      const az = Math.abs(e.sz === undefined ? 1 : e.sz)
      const ts = Math.max(0.01, Number(m.texTam) || 1)
      gl.uniform1f(L.uTM, mode)
      gl.uniform3f(L.uSc, ax, ay, az)
      gl.uniform1f(L.uTS, ts)
      const per = Math.PI * Math.max(ax, az)
      gl.uniform2f(L.uRep, Math.max(1, Math.round(per / ts)), Math.max(1, Math.round((m.shape === 'sphere' ? per / 2 : ay) / ts)))
      gl.uniform1f(L.uRot, m.texGiro ? 1 : 0)
      gl.uniform1f(L.uTile, mode === 0 && tm !== 'pintura' ? m.tile || 1 : 1)
      const est = m.estilo || (m.toon === false ? 'suave' : 'cartoon')
      gl.uniform1f(L.uToon, est === 'cartoon' ? 1 : 0)
      gl.uniform4f(L.uPBR, est === 'realista' && !selected ? 1 : 0, Math.max(0, Math.min(1, Number(m.metal) || 0)), m.rugoso === undefined || m.rugoso === '' ? 0.5 : Math.max(0, Math.min(1, Number(m.rugoso))), 0)
      gl.uniform1f(L.uGlow, (m.glow || 0) * (m.brilhoNoite ? (o.noite === undefined ? 1 : o.noite) : 1))
      if (L.uMolhaObj) gl.uniform1f(L.uMolhaObj, m.molha === false || (Number(m.glow) || 0) > 0.6 || m.naCamera ? 0 : 1)
      if (L.uBal) gl.uniform4f(L.uBal, Number(m.balanco) || (e.c.shader?.on !== false ? SHADER_PRESETS[e.c.shader?.preset]?.[4] : 0) || 0, this.tAgua || 0, -0.5, m.ventoTerreno ? -1 : 1)
      if (L.uPeixe) gl.uniform2f(L.uPeixe, m.ondulaPeixe ? 0.55 : 0, this.tAgua || 0)
      gl.uniform1f(L.uSemLuz, m.semLuz ? 1 : 0)
      if (L.uNFx) gl.uniform1f(L.uNFx, m.normalFixa ? 1 : 0)
      gl.uniform1f(L.uAlpha, m.alpha === undefined ? 1 : m.alpha)
      if (L.uPlano) gl.uniform1f(L.uPlano, m.plano ? 1 : 0)
      if (L.uTexA) gl.uniform1f(L.uTexA, m.texAlfa === 'luz' ? 2 : m.texAlfa === 'suave' || m.texAlfa === 'somar' ? 1 : 0)
      const cob = m.texAlfa === 'recorte' && useTex && !(m.alpha < 1) && !selected && !this.passeReflexo && this.der && this.temAmostras()
      if (L.uCob) gl.uniform1f(L.uCob, cob ? 1 : 0)
      if (cob) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE)
      else gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)
      if (L.uLuzC && m.texAlfa === 'luz') {
        const lc = hex(m.luzCor || '#ffd08a')
        gl.uniform3f(L.uLuzC, lc[0], lc[1], lc[2])
      }
      const ol = selected ? Math.max(0.035, (m.outline || 0) + 0.03) : (m.outline || 0)
      if (!selected) {
        gl.uniform1f(L.uLine, 0)
        gl.uniform1f(L.uO, 0)
        gl.cullFace(gl.BACK)
        if (m.shape === 'plane' || m.shape === 'editavel' || m.shape === 'model') gl.disable(gl.CULL_FACE)
        else gl.enable(gl.CULL_FACE)
        if (multi) {
          const base = hex(m.color)
          for (const gr of G.g.groups) {
            const md = meta.mats[gr.mat] || {}
            if (md.oculto) continue
            gl.uniform1f(L.uSemLuz, md.semLuz || m.semLuz ? 1 : 0)
            const tid = md.tex
            const im = tid && o.assets.img[tid] ? o.assets.img[tid].frames[0] : null
            const kd = md.color ? hex(md.color) : [1, 1, 1]
            gl.uniform3f(L.uCol, base[0] * kd[0], base[1] * kd[1], base[2] * kd[2])
            if (im) {
              const tm2 = o.assets.meta ? o.assets.meta[tid] : null
              const crisp2 = tm2 && tm2.filtro === 'nitido'
              gl.bindTexture(gl.TEXTURE_2D, this.tex(tid, im, crisp2))
              gl.uniform1f(L.uUseTex, 1)
              gl.uniform2f(L.uTexel, 1 / pot(im.naturalWidth || im.width || 1), 1 / pot(im.naturalHeight || im.height || 1))
            } else {
              gl.bindTexture(gl.TEXTURE_2D, this.white)
              gl.uniform1f(L.uUseTex, 0)
            }
            const nim = this.der && md.nrm && o.assets.img[md.nrm] ? o.assets.img[md.nrm].frames[0] : null
            if (nim) {
              gl.activeTexture(gl.TEXTURE7)
              gl.bindTexture(gl.TEXTURE_2D, this.tex(md.nrm, nim, false))
              gl.activeTexture(gl.TEXTURE0)
              gl.uniform1f(L.uNrmOn, md.nk === undefined ? 1 : Math.max(0.01, Number(md.nk) || 0))
            } else gl.uniform1f(L.uNrmOn, 0)
            if (im) {
              gl.uniform1f(L.uTM, 0)
              gl.uniform1f(L.uTile, 1)
            }
            this.desenhaArrays(gl.TRIANGLES, gr.start, gr.count)
          }
        } else if (inst) this.desenhaArrays(gl.TRIANGLES, 0, G.count, inst.n)
        else this.desenhaArrays(gl.TRIANGLES, 0, G.count)
      }
      if (ol > 0 && !this.passeReflexo && m.shape !== 'plane' && m.shape !== 'terreno' && (selected || (m.alpha === undefined ? 1 : m.alpha) >= 1)) {
        const sc = Math.max(Math.abs(e.sx || 1), Math.abs(e.sy || 1), Math.abs(e.sz || 1)) * (m.gizmo || 1)
        gl.uniform1f(L.uLine, 1)
        gl.uniform1f(L.uO, inst ? 1 : ol * (m.gizmo ? 1 : Math.min(3, sc)))
        gl.enable(gl.CULL_FACE)
        gl.cullFace(gl.FRONT)
        if (inst) this.desenhaArrays(gl.TRIANGLES, 0, G.count, inst.n)
        else this.desenhaArrays(gl.TRIANGLES, 0, G.count)
        gl.cullFace(gl.BACK)
        gl.uniform1f(L.uO, 0)
        gl.uniform1f(L.uLine, 0)
      }
      gl.disable(gl.CULL_FACE)
      if (va) return
      for (const a of ATR_MALHA) if (L[a] >= 0) gl.disableVertexAttribArray(L[a])
      if (G.c) this.corVertice(L.aVC, null)
      if (inst) {
        for (const loc of this.inst.locs) {
          this.inst.div(loc, 0)
          gl.disableVertexAttribArray(loc)
        }
        gl.uniform1f(L.uInst, 0)
      }
    }
    ray (px, py) {
      if (!this.last) return null
      const { P, V, w, h } = this.last
      const inv = M.inv(M.mul(P, V))
      const nx = px / w * 2 - 1
      const ny = 1 - py / h * 2
      const a = M.xf(inv, nx, ny, -1, 1)
      const b = M.xf(inv, nx, ny, 1, 1)
      const o = [a[0] / a[3], a[1] / a[3], a[2] / a[3]]
      const f = [b[0] / b[3], b[1] / b[3], b[2] / b[3]]
      const d = [f[0] - o[0], f[1] - o[1], f[2] - o[2]]
      const l = Math.hypot(d[0], d[1], d[2]) || 1
      return { o, d: [d[0] / l, d[1] / l, d[2] / l] }
    }
    terTex (t) {
      const gl = this.gl
      const c = TER.dados(t)
      if (!this.terW) this.terW = new WeakMap()
      let x = this.terW.get(t)
      if (x && x.c === c && x.wv === c.wv && x.n === c.n) return x.tex
      const tex = x && x.n === c.n ? x.tex : gl.createTexture()
      if (x && x.n !== c.n) gl.deleteTexture(x.tex)
      const n = c.n
      const d = new Uint8Array(n * n * 4)
      let i = 0
      while (i < n * n) {
        d[i * 4] = c.w[i * 3]
        d[i * 4 + 1] = c.w[i * 3 + 1]
        d[i * 4 + 2] = c.w[i * 3 + 2]
        d[i * 4 + 3] = 255
        i++
      }
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      this.terW.set(t, { c, wv: c.wv, n: c.n, tex })
      return tex
    }
    terUnis (m, o) {
      const gl = this.gl
      const L = this.loc
      const t = m.ter
      const cam = (t.cam || []).slice(0, 4)
      while (cam.length < 4) cam.push(TER.CAMADAS[cam.length])
      const cores = new Float32Array(12)
      const usa = [0, 0, 0, 0]
      const tt = [1, 1, 1, 1]
      const unidades = [0, 7, this.tu2, this.tu2 + 1]
      cam.forEach((c, k) => {
        const h = hex(c.cor || '#ffffff')
        cores.set(h, k * 3)
        tt[k] = t.tam / Math.max(0.05, Number(c.tam) || 4)
        const im = c.tex && o.assets && o.assets.img[c.tex] ? o.assets.img[c.tex].frames[0] : null
        const ok = im && (k < 2 || this.ter4)
        if (k > 0 && (k < 2 || this.ter4)) {
          gl.activeTexture(gl.TEXTURE0 + unidades[k])
          gl.bindTexture(gl.TEXTURE_2D, ok ? this.tex(c.tex, im, o.pixel) : this.white)
        }
        if (k === 0) gl.bindTexture(gl.TEXTURE_2D, ok ? this.tex(c.tex, im, o.pixel) : this.white)
        usa[k] = ok ? 1 : 0
      })
      gl.activeTexture(gl.TEXTURE6)
      gl.bindTexture(gl.TEXTURE_2D, this.terTex(t))
      gl.activeTexture(gl.TEXTURE0)
      gl.uniform3fv(L.uTC, cores)
      gl.uniform4f(L.uTU, usa[0], usa[1], usa[2], usa[3])
      gl.uniform4f(L.uTT, tt[0], tt[1], tt[2], tt[3])
      gl.uniform1f(L.uTN, TER.dados(t).n)
    }
    pick (ents, assets, px, py, editor) {
      const r = this.ray(px, py)
      if (!r) return null
      let best = null
      let bt = Infinity
      for (const e0 of ents) {
        if (e0.hide || e0.active === false) continue
        const px3 = !e0.c.mesh && e0.c.sprite3d && this.sprProxy ? this.sprProxy.get(e0) : null
        const e = px3 || e0
        let m = e.c.mesh
        if (!m && editor) m = e.c.light ? { shape: 'sphere', gizmo: 0.35 } : e.c.camera || e.c.vigia ? { shape: 'cone', gizmo: 0.5, cam: true } : (!e.c.text && !e.c.sprite && !e.c.shape) ? { shape: 'cube', gizmo: 0.35 } : null
        if (!m) continue
        const G = this.geoFor(m, assets, e).g
        const inv = M.inv(this.model(e, m))
        const o = M.xf(inv, r.o[0], r.o[1], r.o[2], 1)
        const d = M.xf(inv, r.d[0], r.d[1], r.d[2], 0)
        if (m.shape === 'terreno' && m.ter) {
          const tt = TER.ray(m.ter, [o[0], o[1], o[2]], [d[0], d[1], d[2]])
          if (tt === null) continue
          const wp = M.xf(this.model(e, m), o[0] + d[0] * tt, o[1] + d[1] * tt, o[2] + d[2] * tt, 1)
          const dist = Math.hypot(wp[0] - r.o[0], wp[1] - r.o[1], wp[2] - r.o[2])
          if (dist < bt) {
            bt = dist
            best = e0
          }
          continue
        }
        let t0 = -Infinity
        let t1 = Infinity
        let hit = true
        for (const j of [0, 1, 2]) {
          const lo = Math.min(G.min[j], -0.02)
          const hi = Math.max(G.max[j], 0.02)
          if (Math.abs(d[j]) < 1e-9) {
            if (o[j] < lo || o[j] > hi) hit = false
          } else {
            let a = (lo - o[j]) / d[j]
            let b = (hi - o[j]) / d[j]
            if (a > b) {
              const tmp = a
              a = b
              b = tmp
            }
            t0 = Math.max(t0, a)
            t1 = Math.min(t1, b)
          }
        }
        if (!hit || t1 < Math.max(t0, 0)) continue
        const lp = [o[0] + d[0] * t0, o[1] + d[1] * t0, o[2] + d[2] * t0]
        const W = this.model(e, m)
        const wp = M.xf(W, lp[0], lp[1], lp[2], 1)
        const dist = Math.hypot(wp[0] - r.o[0], wp[1] - r.o[1], wp[2] - r.o[2])
        if (dist < bt) {
          bt = dist
          best = e0
        }
      }
      return best
    }
    groundPoint (px, py, y) {
      const r = this.ray(px, py)
      if (!r || Math.abs(r.d[1]) < 1e-6) return null
      const t = ((y || 0) - r.o[1]) / r.d[1]
      if (t < 0) return null
      return [r.o[0] + r.d[0] * t, y || 0, r.o[2] + r.d[2] * t]
    }
    project (x, y, z) {
      if (!this.last) return null
      const { P, V, w, h } = this.last
      const c = M.xf(M.mul(P, V), x, y, z, 1)
      if (c[3] <= 0) return null
      return [(c[0] / c[3] * 0.5 + 0.5) * w, (1 - (c[1] / c[3] * 0.5 + 0.5)) * h]
    }
  }
  return { PERFIS, perfilDe, metricasQuadros, opc: R3D_OPC, M, GEO, SK, GL, SKY, parseGLB, matNames, estica, parseOBJ, Renderer, hex, lightDir, fazSombra, lagoMaterial, luzTemRaios, raiosNaTela, R3F, polyNormal, primGeo, sharpEdges, bevelGeo, cleanGeo, polyGeo }
})()

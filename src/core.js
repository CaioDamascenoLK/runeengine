const Rune = (() => {
  const VERSION = '1.34.2'
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v
  const lerp = (a, b, t) => a + (b - a) * t
  let uidN = 0
  const uid = p => `${p}${Date.now().toString(36).slice(-5)}${(uidN++).toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`
  const clone = o => o === undefined ? undefined : JSON.parse(JSON.stringify(o, (k, v) => k && k[0] === '_' ? undefined : v))
  const bounceOut = t => {
    const n = 7.5625
    const d = 2.75
    if (t < 1 / d) return n * t * t
    if (t < 2 / d) return n * (t - 1.5 / d) * (t - 1.5 / d) + 0.75
    if (t < 2.5 / d) return n * (t - 2.25 / d) * (t - 2.25 / d) + 0.9375
    return n * (t - 2.625 / d) * (t - 2.625 / d) + 0.984375
  }
  const EASE = {
    suave: t => t * t * (3 - 2 * t),
    linear: t => t,
    entrar: t => t * t * t,
    sair: t => 1 - Math.pow(1 - t, 3),
    quicar: bounceOut,
    elastico: t => t <= 0 || t >= 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1,
    voltar: t => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2)
  }
  const EASE_N = [['suave', 'Suave'], ['linear', 'Linear'], ['entrar', 'Acelerando'], ['sair', 'Freando'], ['quicar', 'Quicando'], ['elastico', 'Elástico'], ['voltar', 'Com recuo']]
  const KEYS = [['*', 'Qualquer tecla'], ['Space', 'Espaço'], ['Enter', 'Enter'], ['Escape', 'Esc'], ['ArrowUp', 'Seta ↑'], ['ArrowDown', 'Seta ↓'], ['ArrowLeft', 'Seta ←'], ['ArrowRight', 'Seta →'], ['Shift', 'Shift'], ['Control', 'Ctrl'], ['Tab', 'Tab'], ['Backspace', 'Apagar']]
  for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') KEYS.push([ch, ch])
  const normKey = k => k === ' ' || k === 'Spacebar' ? 'Space' : k && k.length === 1 ? k.toUpperCase() : k
  const keyOf = ev => {
    const c = ev.code || ''
    if (/^Key[A-Z]$/.test(c)) return c.slice(3)
    if (/^Digit[0-9]$/.test(c)) return c.slice(5)
    if (/^Numpad[0-9]$/.test(c)) return c.slice(6)
    return normKey(ev.key)
  }
  const keyLabel = k => (KEYS.find(x => x[0] === k) || [k, k])[1]
  const PAD = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Select', 'Start', 'L3', 'R3', 'Cima', 'Baixo', 'Esquerda', 'Direita', 'Home']
  const PADS = [['*', 'Qualquer botão'], ['A', 'A · ✕ · B no Switch (baixo)'], ['B', 'B · ○ · A no Switch (direita)'], ['X', 'X · □ · Y no Switch (esquerda)'], ['Y', 'Y · △ · X no Switch (cima)'], ['LB', 'LB · L1 · L'], ['RB', 'RB · R1 · R'], ['LT', 'LT · L2 · ZL'], ['RT', 'RT · R2 · ZR'], ['Select', 'View · Share · −'], ['Start', 'Menu · Options · +'], ['L3', 'Apertar analógico esquerdo'], ['R3', 'Apertar analógico direito'], ['Cima', 'Direcional ↑'], ['Baixo', 'Direcional ↓'], ['Esquerda', 'Direcional ←'], ['Direita', 'Direcional →'], ['Home', 'Xbox · PS · Home']]
  const PAD_KEYS = { Cima: 'ArrowUp', Baixo: 'ArrowDown', Esquerda: 'ArrowLeft', Direita: 'ArrowRight', A: 'Enter', B: 'Escape', X: ' ', Y: 'e', Start: 'p', Select: 'm' }
  const padFilter = (n, b) => {
    const want = (n.p && n.p.btn) || 'A'
    return want === '*' || want === b
  }
  const keyCode = k => k === ' ' ? 'Space' : k.length === 1 ? (/[0-9]/.test(k) ? 'Digit' + k : 'Key' + k.toUpperCase()) : k
  const CMP = [['>', 'maior que'], ['<', 'menor que'], ['=', 'igual a'], ['≥', 'maior ou igual'], ['≤', 'menor ou igual'], ['≠', 'diferente de']]
  const GB = new WeakMap()
  function geoBounds (geo) {
    const old = GB.get(geo)
    if (old && old.ver === (geo.ver || 0)) return old.b
    const mn = [Infinity, Infinity, Infinity]
    const mx = [-Infinity, -Infinity, -Infinity]
    for (const p of geo.v || []) {
      for (const j of [0, 1, 2]) {
        mn[j] = Math.min(mn[j], p[j])
        mx[j] = Math.max(mx[j], p[j])
      }
    }
    const b = mn[0] === Infinity ? { s: [1, 1, 1], c: [0, 0, 0] } : { s: [0, 1, 2].map(j => Math.max(0.02, mx[j] - mn[j])), c: [0, 1, 2].map(j => (mx[j] + mn[j]) / 2) }
    GB.set(geo, { ver: geo.ver || 0, b })
    return b
  }
  function caixaLocal3D (e, assets) {
    const b = e.c.body || {}
    const m = e.c.mesh
    const mg = m && m.shape === 'model' && assets?.model?.[m.model]
    const tl = m && m.shape === 'terreno' && m.ter ? TER.limites(m.ter) : null
    const g = tl || (mg?.min ? mg : null)
    const gb = g ? { s: [0, 1, 2].map(j => Math.max(0.02, g.max[j] - g.min[j])), c: [0, 1, 2].map(j => (g.max[j] + g.min[j]) / 2) } : m?.shape === 'editavel' && m.geo ? geoBounds(m.geo) : null
    const tamanho = [b.w || gb?.s[0] || 1, b.h || (m?.shape === 'plane' ? 0.02 : gb?.s[1] || 1), b.d || gb?.s[2] || 1]
    const centro = [(b.ox || 0) + (!b.w && gb ? gb.c[0] : 0), (b.oy || 0) + (!b.h && gb ? gb.c[1] : 0), (b.oz || 0) + (!b.d && gb ? gb.c[2] : 0)]
    return { tamanho, centro }
  }
  const temRotacao3D = e => !!((e.rx || 0) % 360 || (e.ry || 0) % 360 || (e.rz || 0) % 360)
  const matrizEntCol = e => R3D.M.trs(e.x || 0, e.y || 0, e.z || 0, e.rx || 0, e.ry || 0, e.rz || 0, e.sx ?? 1, e.sy ?? 1, e.sz ?? 1)
  function matrizCaixaCol (e, assets) {
    const { tamanho, centro } = caixaLocal3D(e, assets)
    return R3D.M.mul(matrizEntCol(e), R3D.M.trs(centro[0], centro[1], centro[2], 0, 0, 0, tamanho[0], tamanho[1], tamanho[2]))
  }
  function hitBox (e, three, assets, globals) {
    const b = e.c.body || {}
    const sx = e.sx === undefined ? 1 : e.sx
    const sy = e.sy === undefined ? 1 : e.sy
    if (three) {
      const sz = e.sz === undefined ? 1 : e.sz
      if (temRotacao3D(e)) {
        const M = matrizCaixaCol(e, assets)
        const faixa = j => {
          const raio = (Math.abs(M[j]) + Math.abs(M[j + 4]) + Math.abs(M[j + 8])) / 2
          return [M[j + 12] - raio, M[j + 12] + raio]
        }
        return { x: faixa(0), y: faixa(1), z: faixa(2) }
      }
      const { tamanho, centro } = caixaLocal3D(e, assets)
      const faixa = (j, p, sc) => {
        const meio = (p || 0) + centro[j] * sc
        const raio = tamanho[j] * Math.abs(sc) / 2
        return [meio - raio, meio + raio]
      }
      return { x: faixa(0, e.x, sx), y: faixa(1, e.y, sy), z: faixa(2, e.z, sz) }
    }
    const v = vis2D(e, assets, globals)
    const w = (b.w || v.w || 32) * Math.abs(sx)
    const hh = (b.h || v.h || 32) * Math.abs(sy)
    const cx = (e.x || 0) + (pivot2D(e, v.w) + (b.ox || 0)) * sx
    const cy = (e.y || 0) + (b.oy || 0) * sy
    return { x: [cx - w / 2, cx + w / 2], y: [cy - hh / 2, cy + hh / 2], z: [-0.5, 0.5] }
  }
  const MCOL = new WeakMap()
  const FORMA_COL = ['sphere', 'cylinder', 'cone', 'torus', 'prisma', 'rampa', 'piramide']
  const caixaRotacionada = e => temRotacao3D(e) && (e.c.mesh.colisao === 'bloco' || (e.c.mesh.colisao !== 'malha' && e.c.mesh.shape !== 'terreno' && !FORMA_COL.includes(e.c.mesh.shape)))
  const isMeshCol = e => {
    const m = e && e.c.mesh
    if (!m || (e.c.body && e.c.body.kind === 'dyn')) return false
    if (m.colisao === 'nenhuma') return false
    if (caixaRotacionada(e)) return true
    if (m.shape === 'terreno') return m.colisao !== 'bloco'
    if (m.colisao === 'malha') return m.shape === 'model' || m.shape === 'editavel' || m.shape === 'plane' || m.shape === 'cube' || FORMA_COL.includes(m.shape)
    return m.colisao !== 'bloco' && FORMA_COL.includes(m.shape)
  }
  const LINHAS = {}
  function formaLinhas (shape) {
    if (LINHAS[shape]) return LINHAS[shape]
    const out = []
    const roda = (y, r, n, eixo) => {
      let i = 0
      while (i < n) {
        const a = i / n * Math.PI * 2
        const b = (i + 1) / n * Math.PI * 2
        const p = eixo === 'x' ? [[y, Math.cos(a) * r, Math.sin(a) * r], [y, Math.cos(b) * r, Math.sin(b) * r]] : eixo === 'z' ? [[Math.cos(a) * r, Math.sin(a) * r, y], [Math.cos(b) * r, Math.sin(b) * r, y]] : [[Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(b) * r, y, Math.sin(b) * r]]
        out.push(p[0], p[1])
        i++
      }
    }
    if (shape === 'cylinder' || shape === 'cone') {
      roda(-0.5, 0.5, 24)
      if (shape === 'cylinder') roda(0.5, 0.5, 24)
      let i = 0
      while (i < 8) {
        const a = i / 8 * Math.PI * 2
        out.push([Math.cos(a) * 0.5, -0.5, Math.sin(a) * 0.5], shape === 'cylinder' ? [Math.cos(a) * 0.5, 0.5, Math.sin(a) * 0.5] : [0, 0.5, 0])
        i++
      }
    } else if (shape === 'sphere') {
      roda(0, 0.5, 32)
      roda(0, 0.5, 32, 'x')
      roda(0, 0.5, 32, 'z')
    } else if (shape === 'torus') {
      roda(0, 0.5, 32)
      roda(0, 0.2, 24)
      roda(0.15, 0.35, 32)
      roda(-0.15, 0.35, 32)
    } else {
      const g = R3D.primGeo(shape)
      const vis = new Set()
      for (const f of g.f) {
        f.forEach((k, i) => {
          const j = f[(i + 1) % f.length]
          const id = Math.min(k, j) + ':' + Math.max(k, j)
          if (vis.has(id)) return
          vis.add(id)
          out.push(g.v[k], g.v[j])
        })
      }
    }
    LINHAS[shape] = out
    return out
  }
  function hitForma (e, assets) {
    if (!isMeshCol(e)) return null
    const caixa = caixaRotacionada(e)
    const shape = caixa ? 'cube' : e.c.mesh.shape
    if (!caixa && !FORMA_COL.includes(shape) && shape !== 'cube' && shape !== 'plane') return null
    const M = caixa ? matrizCaixaCol(e, assets) : matrizEntCol(e)
    const out = []
    for (const p of formaLinhas(shape)) {
      const q = R3D.M.xf(M, p[0], p[1], p[2], 1)
      out.push(q[0], q[1], q[2])
    }
    return out
  }
  function meshTris (e, assets) {
    const m = e.c.mesh
    const caixa = caixaRotacionada(e)
    if (!caixa && m.shape === 'model') {
      const g = assets && assets.model[m.model]
      return g ? g.p : null
    }
    if (!caixa && m.shape === 'terreno') return m.ter ? TER.tris(m.ter) : null
    const geo = !caixa && m.shape === 'editavel' && m.geo ? m.geo : R3D.primGeo(caixa ? 'cube' : m.shape)
    const out = []
    for (const f of geo.f) {
      f.slice(1, -1).forEach((x, i) => {
        for (const k of [f[0], f[i + 1], f[i + 2]]) out.push(geo.v[k][0], geo.v[k][1], geo.v[k][2])
      })
    }
    return out
  }
  const CELL_K = (x, y, z) => (x + 32768) + 65536 * ((y + 32768) + 65536 * (z + 32768))
  const TRIC = new WeakMap()
  function meshKey (e) {
    const m = e.c.mesh
    return [m.shape, m.model, m.geo ? m.geo.ver : '', m.ter ? m.ter.ver : '', e.x, e.y, e.z, e.rx, e.ry, e.rz, e.sx, e.sy, e.sz].join(',')
  }
  function colPronto (e, assets) {
    const key = caixaRotacionada(e) ? meshKey(e) + '|' + matrizCaixaCol(e, assets).join(',') : meshKey(e)
    const old = MCOL.get(e)
    if (old && old.key === key) return old
    const src = meshTris(e, assets)
    if (!src) return null
    const hit = TRIC.get(src)
    if (hit && hit.key === key) {
      MCOL.set(e, hit)
      return hit
    }
    return { src, key, falta: true, nt: Math.floor(src.length / 9) }
  }
  function colGuarda (e, src, C) {
    MCOL.set(e, C)
    if (src && typeof src === 'object') TRIC.set(src, C)
    return C
  }
  function meshCollider (e, assets) {
    const P = colPronto(e, assets)
    if (!P || !P.falta) return P
    const M = caixaRotacionada(e) ? matrizCaixaCol(e, assets) : matrizEntCol(e)
    return colGuarda(e, P.src, colisorPronto(P.src, M, P.key))
  }
  function colisorPronto (src, M, key) {
    const it = colBuild(src, M, key)
    let r = it.next()
    while (!r.done) r = it.next()
    return r.value
  }
  async function meshColliderAsync (e, assets, prog) {
    const P = colPronto(e, assets)
    if (!P || !P.falta) return P
    const M = caixaRotacionada(e) ? matrizCaixaCol(e, assets) : matrizEntCol(e)
    const fallback = async () => {
      const it = colBuild(P.src, M, P.key)
      let r = it.next()
      let t0 = performance.now()
      while (!r.done) {
        if (performance.now() - t0 > 24) {
          if (prog) prog(r.value || 0)
          await new Promise(ok => setTimeout(ok, 0))
          t0 = performance.now()
        }
        r = it.next()
      }
      return r.value
    }
    const dados = await RUNE_TAREFAS.executar('colisor', [P.src, M, P.key], fallback)
    if (prog) prog(1)
    return colGuarda(e, P.src, dados)
  }
  function * colBuild (src, M, key) {
    const all = Math.floor(src.length / 9)
    const T = new Float32Array(all * 9)
    const N = new Float32Array(all * 3)
    let nt = 0
    let i = 0
    while (i < all) {
      const s = i * 9
      const b = nt * 9
      let j = 0
      while (j < 3) {
        const x = src[s + j * 3]
        const y = src[s + j * 3 + 1]
        const z = src[s + j * 3 + 2]
        T[b + j * 3] = M[0] * x + M[4] * y + M[8] * z + M[12]
        T[b + j * 3 + 1] = M[1] * x + M[5] * y + M[9] * z + M[13]
        T[b + j * 3 + 2] = M[2] * x + M[6] * y + M[10] * z + M[14]
        j++
      }
      i++
      if ((i & 16383) === 0) yield i / all * 0.15
      const ux = T[b + 3] - T[b]
      const uy = T[b + 4] - T[b + 1]
      const uz = T[b + 5] - T[b + 2]
      const vx = T[b + 6] - T[b]
      const vy = T[b + 7] - T[b + 1]
      const vz = T[b + 8] - T[b + 2]
      const nx = uy * vz - uz * vy
      const ny = uz * vx - ux * vz
      const nz = ux * vy - uy * vx
      const nl = Math.hypot(nx, ny, nz)
      const big = Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, 1e-12)
      if (!(nl > big * 1e-5)) continue
      N[nt * 3] = nx / nl
      N[nt * 3 + 1] = ny / nl
      N[nt * 3 + 2] = nz / nl
      nt++
    }
    const nh = nt * 3
    let cap = 1
    while (cap < nh * 2) cap *= 2
    let mask = cap - 1
    let slot = new Int32Array(cap).fill(-1)
    let QX = new Int32Array(nh)
    let QY = new Int32Array(nh)
    let QZ = new Int32Array(nh)
    const V = new Int32Array(nh)
    let nv = 0
    i = 0
    while (i < nh) {
      const qx = Math.round(T[i * 3] * 500)
      const qy = Math.round(T[i * 3 + 1] * 500)
      const qz = Math.round(T[i * 3 + 2] * 500)
      let h = (Math.imul(qx, 73856093) ^ Math.imul(qy, 19349663) ^ Math.imul(qz, 83492791)) & mask
      let v = -1
      while (v < 0) {
        const s = slot[h]
        if (s < 0) {
          v = nv
          slot[h] = nv
          QX[nv] = qx
          QY[nv] = qy
          QZ[nv] = qz
          nv++
        } else if (QX[s] === qx && QY[s] === qy && QZ[s] === qz) v = s
        else h = (h + 1) & mask
      }
      V[i] = v
      i++
      if ((i & 65535) === 0) yield 0.15 + i / nh * 0.1
    }
    slot = null
    QX = null
    QY = null
    QZ = null
    cap = 1
    while (cap < nh * 1.5) cap *= 2
    mask = cap - 1
    const EA = new Int32Array(cap).fill(-1)
    const EB = new Int32Array(cap)
    const EH = new Int32Array(cap).fill(-1)
    const NX = new Int32Array(nh)
    i = 0
    while (i < nh) {
      const t = (i / 3) | 0
      const va = V[i]
      const vb = V[t * 3 + (i % 3 + 1) % 3]
      const a = va < vb ? va : vb
      const c = va < vb ? vb : va
      let h = (Math.imul(a, -1640531535) ^ Math.imul(c, -2048144777)) & mask
      while (EA[h] >= 0 && !(EA[h] === a && EB[h] === c)) h = (h + 1) & mask
      EA[h] = a
      EB[h] = c
      NX[i] = EH[h]
      EH[h] = i
      i++
      if ((i & 65535) === 0) yield 0.25 + i / nh * 0.1
    }
    const F = new Uint8Array(nh)
    const SH = new Uint8Array(nh)
    const lado = (t, s, px, py, pz) => {
      const a = t * 9 + s * 3
      const c = t * 9 + (s + 1) % 3 * 3
      const ex = T[c] - T[a]
      const ey = T[c + 1] - T[a + 1]
      const ez = T[c + 2] - T[a + 2]
      const wx = N[t * 3 + 1] * ez - N[t * 3 + 2] * ey
      const wy = N[t * 3 + 2] * ex - N[t * 3] * ez
      const wz = N[t * 3] * ey - N[t * 3 + 1] * ex
      return (px - T[a]) * wx + (py - T[a + 1]) * wy + (pz - T[a + 2]) * wz
    }
    let h = 0
    while (h < cap) {
      const x0 = EH[h]
      if (x0 >= 0 && NX[x0] >= 0) {
        let x = x0
        while (x >= 0) {
          SH[x] = 1
          const t = (x / 3) | 0
          const s = x % 3
          const q = t * 9 + (s + 2) % 3 * 3
          const mine = lado(t, s, T[q], T[q + 1], T[q + 2])
          let y = x0
          while (y >= 0) {
            const u = (y / 3) | 0
            if (u !== t) {
              const dn = N[t * 3] * N[u * 3] + N[t * 3 + 1] * N[u * 3 + 1] + N[t * 3 + 2] * N[u * 3 + 2]
              if (Math.abs(dn) >= 0.996) {
                const o = u * 9 + (y % 3 + 2) % 3 * 3
                const off = (T[o] - T[t * 9]) * N[t * 3] + (T[o + 1] - T[t * 9 + 1]) * N[t * 3 + 1] + (T[o + 2] - T[t * 9 + 2]) * N[t * 3 + 2]
                if (Math.abs(off) <= 2e-3 && lado(t, s, T[o], T[o + 1], T[o + 2]) * mine < 0) F[x] = 1
              }
            }
            y = NX[y]
          }
          x = NX[x]
        }
      }
      h++
      if ((h & 262143) === 0) yield 0.35 + h / cap * 0.1
    }
    const cs = 1.5
    const grid = new Map()
    let t = 0
    while (t < nt) {
      const b = t * 9
      const x0 = Math.floor(Math.min(T[b], T[b + 3], T[b + 6]) / cs)
      const y0 = Math.floor(Math.min(T[b + 1], T[b + 4], T[b + 7]) / cs)
      const z0 = Math.floor(Math.min(T[b + 2], T[b + 5], T[b + 8]) / cs)
      const x1 = Math.floor(Math.max(T[b], T[b + 3], T[b + 6]) / cs)
      const y1 = Math.floor(Math.max(T[b + 1], T[b + 4], T[b + 7]) / cs)
      const z1 = Math.floor(Math.max(T[b + 2], T[b + 5], T[b + 8]) / cs)
      let x = x0
      while (x <= x1) {
        let y = y0
        while (y <= y1) {
          let z = z0
          while (z <= z1) {
            const k = CELL_K(x, y, z)
            const l = grid.get(k)
            if (l) l.push(t)
            else grid.set(k, [t])
            z++
          }
          y++
        }
        x++
      }
      t++
      if ((t & 16383) === 0) yield 0.45 + t / nt * 0.15
    }
    const dentro = (u, mx, my, mz) => {
      let j = 0
      while (j < 3) {
        const a = u * 9 + j * 3
        const c = u * 9 + (j + 1) % 3 * 3
        const ex = T[c] - T[a]
        const ey = T[c + 1] - T[a + 1]
        const ez = T[c + 2] - T[a + 2]
        const px = mx - T[a]
        const py = my - T[a + 1]
        const pz = mz - T[a + 2]
        const k = (ey * pz - ez * py) * N[u * 3] + (ez * px - ex * pz) * N[u * 3 + 1] + (ex * py - ey * px) * N[u * 3 + 2]
        if (k < -1e-7) return false
        j++
      }
      return true
    }
    i = 0
    while (i < nh) {
      if (!F[i] && !SH[i]) {
        const tt = (i / 3) | 0
        const sl = i % 3
        const a = tt * 9 + sl * 3
        const c = tt * 9 + (sl + 1) % 3 * 3
        const o = tt * 9 + (sl + 2) % 3 * 3
        const ex = T[c] - T[a]
        const ey = T[c + 1] - T[a + 1]
        const ez = T[c + 2] - T[a + 2]
        const n0 = N[tt * 3]
        const n1 = N[tt * 3 + 1]
        const n2 = N[tt * 3 + 2]
        let wx = n1 * ez - n2 * ey
        let wy = n2 * ex - n0 * ez
        let wz = n0 * ey - n1 * ex
        const wl = Math.hypot(wx, wy, wz) || 1
        const sg = ((T[o] - T[a]) * wx + (T[o + 1] - T[a + 1]) * wy + (T[o + 2] - T[a + 2]) * wz) > 0 ? -1 : 1
        wx *= sg / wl
        wy *= sg / wl
        wz *= sg / wl
        const mx = (T[a] + T[c]) / 2 + wx * 0.004
        const my = (T[a + 1] + T[c + 1]) / 2 + wy * 0.004
        const mz = (T[a + 2] + T[c + 2]) / 2 + wz * 0.004
        const l = grid.get(CELL_K(Math.floor(mx / cs), Math.floor(my / cs), Math.floor(mz / cs)))
        if (l) {
          const lim = l.length
          let k = 0
          while (k < lim) {
            const u = l[k]
            k++
            if (u === tt) continue
            if (Math.abs(n0 * N[u * 3] + n1 * N[u * 3 + 1] + n2 * N[u * 3 + 2]) < 0.996) continue
            const off = (mx - T[u * 9]) * N[u * 3] + (my - T[u * 9 + 1]) * N[u * 3 + 1] + (mz - T[u * 9 + 2]) * N[u * 3 + 2]
            if (Math.abs(off) > 2e-3 || !dentro(u, mx, my, mz)) continue
            F[i] = 1
            break
          }
        }
      }
      i++
      if ((i & 8191) === 0) yield 0.6 + i / nh * 0.38
    }
    const VF = new Uint8Array(nv + 1).fill(1)
    i = 0
    while (i < nh) {
      if (!F[i]) {
        VF[V[i]] = 0
        VF[V[((i / 3) | 0) * 3 + (i % 3 + 1) % 3]] = 0
      }
      i++
    }
    const VS = new Uint8Array(nh)
    i = 0
    while (i < nh) {
      VS[i] = VF[V[i]]
      i++
    }
    return { key, T, N, F, VS, nt, grid, cs, mark: new Int32Array(nt), q: 0 }
  }
  function closestTri (T, b, p) {
    const ax = T[b]
    const ay = T[b + 1]
    const az = T[b + 2]
    const abx = T[b + 3] - ax
    const aby = T[b + 4] - ay
    const abz = T[b + 5] - az
    const acx = T[b + 6] - ax
    const acy = T[b + 7] - ay
    const acz = T[b + 8] - az
    const apx = p[0] - ax
    const apy = p[1] - ay
    const apz = p[2] - az
    const d1 = abx * apx + aby * apy + abz * apz
    const d2 = acx * apx + acy * apy + acz * apz
    if (d1 <= 0 && d2 <= 0) return [ax, ay, az, 1]
    const bpx = p[0] - T[b + 3]
    const bpy = p[1] - T[b + 4]
    const bpz = p[2] - T[b + 5]
    const d3 = abx * bpx + aby * bpy + abz * bpz
    const d4 = acx * bpx + acy * bpy + acz * bpz
    if (d3 >= 0 && d4 <= d3) return [T[b + 3], T[b + 4], T[b + 5], 2]
    const vc = d1 * d4 - d3 * d2
    if (vc <= 0 && d1 >= 0 && d3 <= 0) {
      const v = d1 / (d1 - d3)
      return [ax + abx * v, ay + aby * v, az + abz * v, 4]
    }
    const cpx = p[0] - T[b + 6]
    const cpy = p[1] - T[b + 7]
    const cpz = p[2] - T[b + 8]
    const d5 = abx * cpx + aby * cpy + abz * cpz
    const d6 = acx * cpx + acy * cpy + acz * cpz
    if (d6 >= 0 && d5 <= d6) return [T[b + 6], T[b + 7], T[b + 8], 3]
    const vb = d5 * d2 - d1 * d6
    if (vb <= 0 && d2 >= 0 && d6 <= 0) {
      const w = d2 / (d2 - d6)
      return [ax + acx * w, ay + acy * w, az + acz * w, 5]
    }
    const va = d3 * d6 - d5 * d4
    if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
      const w = (d4 - d3) / ((d4 - d3) + (d5 - d6))
      return [T[b + 3] + (T[b + 6] - T[b + 3]) * w, T[b + 4] + (T[b + 7] - T[b + 4]) * w, T[b + 5] + (T[b + 8] - T[b + 5]) * w, 6]
    }
    const den = 1 / (va + vb + vc)
    const v = vb * den
    const w = vc * den
    return [ax + abx * v + acx * w, ay + aby * v + acy * w, az + abz * v + acz * w, 0]
  }
  function nearTris (C, lo, hi) {
    const out = new Set()
    const x0 = Math.floor(lo[0] / C.cs)
    const y0 = Math.floor(lo[1] / C.cs)
    const z0 = Math.floor(lo[2] / C.cs)
    const x1 = Math.floor(hi[0] / C.cs)
    const y1 = Math.floor(hi[1] / C.cs)
    const z1 = Math.floor(hi[2] / C.cs)
    let x = x0
    while (x <= x1) {
      let y = y0
      while (y <= y1) {
        let z = z0
        while (z <= z1) {
          const l = C.grid.get(CELL_K(x, y, z))
          if (l) for (const t of l) out.add(t)
          z++
        }
        y++
      }
      x++
    }
    return out
  }
  function rayTris (C, o, d, far) {
    const T = C.T
    const cs = C.cs
    if (!C.mark) C.mark = new Int32Array(C.nt)
    C.q = (C.q || 0) + 1
    const q = C.q
    const mark = C.mark
    let best = null
    const teste = u => {
      if (mark[u] === q) return
      mark[u] = q
      const b = u * 9
      const e1x = T[b + 3] - T[b]
      const e1y = T[b + 4] - T[b + 1]
      const e1z = T[b + 5] - T[b + 2]
      const e2x = T[b + 6] - T[b]
      const e2y = T[b + 7] - T[b + 1]
      const e2z = T[b + 8] - T[b + 2]
      const px = d[1] * e2z - d[2] * e2y
      const py = d[2] * e2x - d[0] * e2z
      const pz = d[0] * e2y - d[1] * e2x
      const det = e1x * px + e1y * py + e1z * pz
      if (Math.abs(det) < 1e-12) return
      const inv = 1 / det
      const tx = o[0] - T[b]
      const ty = o[1] - T[b + 1]
      const tz = o[2] - T[b + 2]
      const u0 = (tx * px + ty * py + tz * pz) * inv
      if (u0 < 0 || u0 > 1) return
      const qx = ty * e1z - tz * e1y
      const qy = tz * e1x - tx * e1z
      const qz = tx * e1y - ty * e1x
      const v0 = (d[0] * qx + d[1] * qy + d[2] * qz) * inv
      if (v0 < 0 || u0 + v0 > 1) return
      const dist = (e2x * qx + e2y * qy + e2z * qz) * inv
      if (dist <= 1e-5 || dist > far || (best && dist >= best.dist)) return
      const nx = e1y * e2z - e1z * e2y
      const ny = e1z * e2x - e1x * e2z
      const nz = e1x * e2y - e1y * e2x
      const nl = Math.hypot(nx, ny, nz) || 1
      const sg = nx * d[0] + ny * d[1] + nz * d[2] > 0 ? -1 : 1
      best = { dist, normal: [nx / nl * sg, ny / nl * sg, nz / nl * sg] }
    }
    let cx = Math.floor(o[0] / cs)
    let cy = Math.floor(o[1] / cs)
    let cz = Math.floor(o[2] / cs)
    const sx = d[0] > 0 ? 1 : d[0] < 0 ? -1 : 0
    const sy = d[1] > 0 ? 1 : d[1] < 0 ? -1 : 0
    const sz = d[2] > 0 ? 1 : d[2] < 0 ? -1 : 0
    const dx = sx ? Math.abs(cs / d[0]) : Infinity
    const dy = sy ? Math.abs(cs / d[1]) : Infinity
    const dz = sz ? Math.abs(cs / d[2]) : Infinity
    let tx = sx > 0 ? ((cx + 1) * cs - o[0]) / d[0] : sx < 0 ? (cx * cs - o[0]) / d[0] : Infinity
    let ty = sy > 0 ? ((cy + 1) * cs - o[1]) / d[1] : sy < 0 ? (cy * cs - o[1]) / d[1] : Infinity
    let tz = sz > 0 ? ((cz + 1) * cs - o[2]) / d[2] : sz < 0 ? (cz * cs - o[2]) / d[2] : Infinity
    let t = 0
    let guard = 0
    while (t <= far && guard < 100000) {
      const l = C.grid.get(CELL_K(cx, cy, cz))
      if (l) for (const u of l) teste(u)
      const tn = Math.min(tx, ty, tz)
      if (best && best.dist <= tn) break
      if (tx <= ty && tx <= tz) {
        cx += sx
        t = tx
        tx += dx
      } else if (ty <= tz) {
        cy += sy
        t = ty
        ty += dy
      } else {
        cz += sz
        t = tz
        tz += dz
      }
      guard++
    }
    return best
  }
  const PATS = new WeakMap()
  function crispOf (g, assets, id, im, k) {
    const m = assets && assets.meta ? assets.meta[id] : null
    const f = m && m.filtro
    if (f === 'nitido') return true
    if (f === 'suave') return false
    if (Math.max(im.w || 0, im.h || 0) > 256 || !g.getTransform) return null
    const t = g.getTransform()
    return Math.hypot(t.a, t.b) * k >= 1.5 ? true : null
  }
  function softInit (e) {
    const c = e.c.mole
    const w = Math.max(8, Number(c.w) || 120)
    const hh = Math.max(8, Number(c.h) || 120)
    const seg = Math.max(2, Math.min(16, Math.round(Number(c.seg) || 6)))
    const pts = []
    const cons = []
    const add = (i, j) => cons.push([i, j, Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y)])
    const P = (x, y, pin) => pts.push({ x: e.x + x, y: e.y + y, px: e.x + x, py: e.y + y, rx: x, ry: y, pin: !!pin })
    let nx = 1
    let ny = seg
    if (c.tipo === 'corda') {
      Array.from({ length: seg * 2 + 1 }).forEach((a, i) => P(0, hh * i / (seg * 2), i === 0 && c.preso !== 'nada'))
      ny = seg * 2
      pts.slice(1).forEach((a, i) => add(i, i + 1))
    } else {
      nx = seg
      ny = Math.max(2, Math.round(seg * hh / w))
      const top = c.tipo === 'pano'
      Array.from({ length: ny + 1 }).forEach((a, j) => {
        Array.from({ length: nx + 1 }).forEach((b, i) => {
          const pin = top && j === 0 && (c.preso === 'cantos' ? i === 0 || i === nx : c.preso !== 'nada')
          P(w * (i / nx - 0.5), top ? hh * j / ny : hh * (j / ny - 0.5), pin)
        })
      })
      const id = (i, j) => j * (nx + 1) + i
      Array.from({ length: ny + 1 }).forEach((a, j) => {
        Array.from({ length: nx + 1 }).forEach((b, i) => {
          if (i < nx) add(id(i, j), id(i + 1, j))
          if (j < ny) add(id(i, j), id(i, j + 1))
          if (i < nx && j < ny && !top) {
            add(id(i, j), id(i + 1, j + 1))
            add(id(i + 1, j), id(i, j + 1))
          }
        })
      })
    }
    return { pts, cons, nx, ny, tipo: c.tipo || 'gelatina', sig: softSig(e), ex: e.x, ey: e.y }
  }
  const softSig = e => {
    const c = e.c.mole
    return [c.tipo, c.w, c.h, c.seg, c.preso, c.vertices, c.dobra].join('|')
  }
  function softStep (e, st, dt, grav, boxes, t, target) {
    const c = e.c.mole
    const k = Math.max(0.05, Math.min(1, c.rigidez === undefined ? 0.5 : Number(c.rigidez)))
    const wind = Number(c.vento) || 0
    const mx = e.x - st.ex
    const my = e.y - st.ey
    const free = st.tipo === 'gelatina'
    for (const p of st.pts) {
      if (p.pin) {
        p.x += mx
        p.y += my
        p.px = p.x
        p.py = p.y
        continue
      }
      if (free && (mx || my)) {
        p.x += mx
        p.y += my
        p.px += mx
        p.py += my
      }
      const vx = (p.x - p.px) * 0.992
      const vy = (p.y - p.py) * 0.992
      p.px = p.x
      p.py = p.y
      p.x += vx + wind * (0.55 + 0.45 * Math.sin(t * 2.3 + p.ry * 0.03 + p.rx * 0.02)) * (st.tipo === 'pano' ? 0.4 + (p.ry / (Number(c.h) || 120)) * 0.6 : 1) * dt * dt
      p.y += vy + grav * dt * dt
    }
    const last = st.pts[st.pts.length - 1]
    const it = st.tipo === 'corda' ? 14 : 5
    Array.from({ length: it }).forEach(() => {
      for (const [i, j, len] of st.cons) {
        const a = st.pts[i]
        const b = st.pts[j]
        const dx = b.x - a.x
        const dy = b.y - a.y
        const d = Math.hypot(dx, dy) || 0.0001
        if (st.tipo !== 'gelatina' && d <= len) continue
        const f = (d - len) / d * (st.tipo === 'gelatina' ? 0.25 + k * 0.25 : 0.5)
        const wa = a.pin ? 0 : b.pin ? 2 : 1
        const wb = b.pin ? 0 : a.pin ? 2 : 1
        a.x += dx * f * wa
        a.y += dy * f * wa
        b.x -= dx * f * wb
        b.y -= dy * f * wb
      }
      if (target && st.tipo === 'corda') {
        last.x = target.x
        last.y = target.y
      }
    })
    if (free) {
      let cx = 0
      let cy = 0
      for (const p of st.pts) {
        cx += p.x
        cy += p.y
      }
      cx /= st.pts.length
      cy /= st.pts.length
      let sa = 0
      let sb = 0
      for (const p of st.pts) {
        sa += p.rx * (p.x - cx) + p.ry * (p.y - cy)
        sb += p.rx * (p.y - cy) - p.ry * (p.x - cx)
      }
      const ang = Math.atan2(sb, sa)
      const co = Math.cos(ang)
      const si = Math.sin(ang)
      const pull = 0.03 + k * k * 0.5
      for (const p of st.pts) {
        p.x += (cx + p.rx * co - p.ry * si - p.x) * pull
        p.y += (cy + p.rx * si + p.ry * co - p.y) * pull
      }
      e.x = cx
      e.y = cy
      e.rz = st.giro === false ? e.rz : ang * 180 / Math.PI
    }
    for (const p of st.pts) {
      if (p.pin) continue
      for (const B of boxes) {
        if (p.x <= B.x[0] || p.x >= B.x[1] || p.y <= B.y[0] || p.y >= B.y[1]) continue
        const dl = p.x - B.x[0]
        const dr = B.x[1] - p.x
        const dt2 = p.y - B.y[0]
        const db = B.y[1] - p.y
        const side = p.py <= B.y[0] + 0.5 ? 't' : p.py >= B.y[1] - 0.5 ? 'b' : p.px <= B.x[0] + 0.5 ? 'l' : p.px >= B.x[1] - 0.5 ? 'r' : ['t', 'b', 'l', 'r'][[dt2, db, dl, dr].indexOf(Math.min(dt2, db, dl, dr))]
        if (side === 't') {
          p.y = B.y[0]
          p.px += (p.x - p.px) * 0.35
        } else if (side === 'b') p.y = B.y[1]
        else if (side === 'l') p.x = B.x[0]
        else p.x = B.x[1]
      }
    }
    st.ex = e.x
    st.ey = e.y
  }
  function cloth3Init (e) {
    const c = e.c.mole
    const corda = c.tipo === 'corda'
    const W = Math.max(0.05, Number(c.w) > 0 && Number(c.w) < 60 ? Number(c.w) : 2)
    const H = Math.max(0.1, Number(c.h) > 0 && Number(c.h) < 60 ? Number(c.h) : 2.4)
    const seg = Math.max(2, Math.min(24, Math.round(Number(c.seg) || 8)))
    const vt = Number(c.vertices) > 0 ? Math.round(Number(c.vertices)) : 0
    const nx = corda ? 0 : Math.max(3, Math.min(80, vt ? vt - 1 : seg * 3))
    const ny = corda ? Math.max(3, Math.min(120, vt ? vt - 1 : seg * 3)) : Math.max(2, Math.min(100, Math.round(nx * H / W)))
    const bend = c.dobra === undefined || c.dobra === '' ? 0.25 : Math.max(0, Math.min(1, Number(c.dobra)))
    const M = R3D.M.trs(e.x || 0, e.y || 0, e.z || 0, e.rx || 0, e.ry || 0, e.rz || 0, 1, 1, 1)
    const pts = []
    const loc = []
    let j = 0
    while (j <= ny) {
      let i = 0
      while (i <= nx) {
        const lx = corda ? 0 : W * (i / nx - 0.5)
        const ly = -H * j / ny
        const w = R3D.M.xf(M, lx, ly, 0, 1)
        const pin = c.preso === 'lado' && !corda ? i === 0 : j === 0 && (corda ? c.preso !== 'nada' : c.preso === 'cantos' ? i === 0 || i === nx : c.preso !== 'nada')
        pts.push({ p: [w[0], w[1], w[2]], q: [w[0], w[1], w[2]], pin })
        loc.push([lx, ly])
        i++
      }
      j++
    }
    const id = (i, k) => k * (nx + 1) + i
    const cons = []
    const add = (a, b, k) => cons.push([a, b, Math.hypot(pts[a].p[0] - pts[b].p[0], pts[a].p[1] - pts[b].p[1], pts[a].p[2] - pts[b].p[2]), k])
    j = 0
    while (j <= ny) {
      let i = 0
      while (i <= nx) {
        if (i < nx) add(id(i, j), id(i + 1, j), 1)
        if (j < ny) add(id(i, j), id(i, j + 1), 1)
        if (i < nx && j < ny) {
          add(id(i, j), id(i + 1, j + 1), 0.6)
          add(id(i + 1, j), id(i, j + 1), 0.6)
        }
        if (i + 2 <= nx && bend > 0) add(id(i, j), id(i + 2, j), bend)
        if (j + 2 <= ny && (!corda || bend > 0.3) && bend > 0) add(id(i, j), id(i, j + 2), corda ? bend - 0.3 : bend)
        i++
      }
      j++
    }
    const f = []
    if (!corda) {
      j = 0
      while (j < ny) {
        let i = 0
        while (i < nx) {
          f.push([id(i, j), id(i, j + 1), id(i + 1, j + 1), id(i + 1, j)])
          i++
        }
        j++
      }
    }
    return { pts, loc, cons, nx, ny, corda, f, sp: corda ? H / ny : Math.min(W / nx, H / ny), sig: softSig(e), geo: { v: pts.map(x => x.p.slice()), f, ver: 1 }, M: Array.from(M), t: 0 }
  }
  function cloth3Mesh (e, st) {
    const c = e.c.mole
    const g = st.geo
    if (!st.corda) {
      g.v = st.pts.map(x => x.p.slice())
    } else {
      const r = Math.max(0.01, Number(c.grossura) || 0.04)
      const N = 6
      const P = st.pts.map(x => x.p)
      const v = []
      const f = []
      P.forEach((p, i) => {
        const a = P[Math.max(0, i - 1)]
        const b = P[Math.min(P.length - 1, i + 1)]
        let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
        const l = Math.hypot(t[0], t[1], t[2]) || 1
        t = [t[0] / l, t[1] / l, t[2] / l]
        const up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]
        let u = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]]
        const lu = Math.hypot(u[0], u[1], u[2]) || 1
        u = [u[0] / lu, u[1] / lu, u[2] / lu]
        const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]]
        Array.from({ length: N }).forEach((x, k) => {
          const an = k / N * Math.PI * 2
          const co = Math.cos(an) * r
          const si = Math.sin(an) * r
          v.push([p[0] + u[0] * co + w[0] * si, p[1] + u[1] * co + w[1] * si, p[2] + u[2] * co + w[2] * si])
        })
        if (i) Array.from({ length: N }).forEach((x, k) => f.push([(i - 1) * N + k, (i - 1) * N + (k + 1) % N, i * N + (k + 1) % N, i * N + k]))
      })
      g.v = v
      g.f = f
    }
    g.ver = (g.ver || 0) + 1
  }
  function clothCols (list, assets) {
    const out = { boxes: [], balls: [], meshes: [] }
    for (const x of list) {
      const m = x.c.mesh
      if (m && m.shape === 'sphere' && (m.colisao || 'caixa') === 'caixa' && !(Number(m.arred) > 0)) {
        const B = hitBox(x, true, assets)
        const w = [B.x[1] - B.x[0], B.y[1] - B.y[0], B.z[1] - B.z[0]]
        if (Math.max(w[0], w[1], w[2]) - Math.min(w[0], w[1], w[2]) < 0.04 * Math.max(w[0], w[1], w[2])) {
          out.balls.push({ c: [(B.x[0] + B.x[1]) / 2, (B.y[0] + B.y[1]) / 2, (B.z[0] + B.z[1]) / 2], r: w[0] / 2 })
          continue
        }
      }
      if (isMeshCol(x)) {
        const C = meshCollider(x, assets)
        if (C) out.meshes.push(C)
        continue
      }
      out.boxes.push(hitBox(x, true, assets))
    }
    return out
  }
  function cloth3Step (e, st, dt, grav, cols, t, target) {
    const boxes = Array.isArray(cols) ? cols : (cols && cols.boxes) || []
    const balls = cols && !Array.isArray(cols) ? cols.balls || [] : []
    const meshes = cols && !Array.isArray(cols) ? cols.meshes || [] : []
    const c = e.c.mole
    const M = R3D.M.trs(e.x || 0, e.y || 0, e.z || 0, e.rx || 0, e.ry || 0, e.rz || 0, 1, 1, 1)
    const wind = (Number(c.vento) || 0) / (Math.abs(Number(c.vento)) > 60 ? 400 : 1)
    const side = c.preso === 'lado' && !st.corda
    const fw = R3D.M.xf(M, side ? 1 : 0, 0, side ? 0 : 1, 0)
    const fz = R3D.M.xf(M, 0, 0, 1, 0)
    const k = Math.max(0.05, Math.min(1, c.rigidez === undefined ? 0.5 : Number(c.rigidez)))
    const num = (v, d, a, b) => v === undefined || v === '' || isNaN(Number(v)) ? d : Math.max(a, Math.min(b, Number(v)))
    const damp = 1 - num(c.ar, 0.015, 0, 0.5)
    const P = st.pts
    const N = P.length
    st.t += dt
    const dt2 = dt * dt
    const gy = -grav * (side ? 0.35 : 1) * num(c.peso, 1, 0, 5)
    let n = 0
    while (n < N) {
      const x = P[n]
      const p = x.p
      const q = x.q
      if (x.pin) {
        const l = st.loc[n]
        p[0] = q[0] = M[0] * l[0] + M[4] * l[1] + M[12]
        p[1] = q[1] = M[1] * l[0] + M[5] * l[1] + M[13]
        p[2] = q[2] = M[2] * l[0] + M[6] * l[1] + M[14]
      } else {
        const gust = wind ? wind * (0.55 + 0.45 * Math.sin(st.t * 2.1 + n * 0.37)) * (st.corda ? 0.3 : 1) : 0
        const flap = side && wind ? wind * 0.6 * Math.sin(st.t * 7.3 + (st.loc[n][0] || 0) * 3.1) : 0
        const vx = (p[0] - q[0]) * damp
        const vy = (p[1] - q[1]) * damp
        const vz = (p[2] - q[2]) * damp
        q[0] = p[0]
        q[1] = p[1]
        q[2] = p[2]
        p[0] += vx + (fw[0] * gust + fz[0] * flap) * dt2
        p[1] += vy + (fw[1] * gust + gy) * dt2
        p[2] += vz + (fw[2] * gust + fz[2] * flap) * dt2
      }
      n++
    }
    if (!st.ci || st.ci.length !== st.cons.length) {
      st.ci = new Int32Array(st.cons.map(x => x[0]))
      st.cj = new Int32Array(st.cons.map(x => x[1]))
      st.cl = new Float64Array(st.cons.map(x => x[2]))
      st.cw = new Float64Array(st.cons.map(x => x[3]))
      st.X = new Float64Array(N * 3)
      st.W = new Float64Array(N)
    }
    const X = st.X
    const WP = st.W
    n = 0
    while (n < N) {
      X[n * 3] = P[n].p[0]
      X[n * 3 + 1] = P[n].p[1]
      X[n * 3 + 2] = P[n].p[2]
      WP[n] = P[n].pin ? 0 : 1
      n++
    }
    const CI = st.ci
    const CJ = st.cj
    const CL = st.cl
    const CW = st.cw
    const nc = CI.length
    const kk = 0.5 * (0.4 + k * 0.6)
    const it = Math.round(num(c.precisao, st.corda ? 16 : 12, 2, 60))
    const li = (N - 1) * 3
    let r = 0
    while (r < it) {
      r++
      let m = 0
      while (m < nc) {
        const i = CI[m] * 3
        const j = CJ[m] * 3
        const dx = X[j] - X[i]
        const dy = X[j + 1] - X[i + 1]
        const dz = X[j + 2] - X[i + 2]
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6
        const f = (d - CL[m]) / d * kk * CW[m]
        const pa = WP[CI[m]]
        const pb = WP[CJ[m]]
        const wa = pa ? (pb ? 1 : 2) : 0
        const wb = pb ? (pa ? 1 : 2) : 0
        X[i] += dx * f * wa
        X[i + 1] += dy * f * wa
        X[i + 2] += dz * f * wa
        X[j] -= dx * f * wb
        X[j + 1] -= dy * f * wb
        X[j + 2] -= dz * f * wb
        m++
      }
      if (target && st.corda) {
        X[li] = target.x || 0
        X[li + 1] = target.y || 0
        X[li + 2] = target.z || 0
      }
    }
    n = 0
    while (n < N) {
      P[n].p[0] = X[n * 3]
      P[n].p[1] = X[n * 3 + 1]
      P[n].p[2] = X[n * 3 + 2]
      n++
    }
    const pad = Number(c.espessura) > 0 ? Math.min(1, Number(c.espessura)) : Math.max(0.02, Math.min(0.08, (st.sp || 0.1) * 0.45))
    const fr = num(c.atrito, 0.5, 0, 1)
    const rub = (x, ax) => {
      let a = 0
      while (a < 3) {
        if (a !== ax) x.q[a] += (x.p[a] - x.q[a]) * fr
        a++
      }
    }
    for (const x of P) {
      if (x.pin) continue
      const p = x.p
      const q = x.q
      for (const B of boxes) {
        const l0 = B.x[0] - pad
        const l1 = B.y[0] - pad
        const l2 = B.z[0] - pad
        const h0 = B.x[1] + pad
        const h1 = B.y[1] + pad
        const h2 = B.z[1] + pad
        if (Math.max(p[0], q[0]) <= l0 || Math.min(p[0], q[0]) >= h0 || Math.max(p[1], q[1]) <= l1 || Math.min(p[1], q[1]) >= h1 || Math.max(p[2], q[2]) <= l2 || Math.min(p[2], q[2]) >= h2) continue
        let t0 = 0
        let t1 = 1
        let ax = -1
        let ok = true
        let a = 0
        while (a < 3) {
          const lo = a === 0 ? l0 : a === 1 ? l1 : l2
          const hi = a === 0 ? h0 : a === 1 ? h1 : h2
          const da = p[a] - q[a]
          if (Math.abs(da) < 1e-9) {
            if (q[a] < lo || q[a] > hi) ok = false
          } else {
            let ta = (lo - q[a]) / da
            let tb = (hi - q[a]) / da
            if (ta > tb) {
              const tmp = ta
              ta = tb
              tb = tmp
            }
            if (ta > t0) {
              t0 = ta
              ax = a
            }
            t1 = Math.min(t1, tb)
          }
          a++
        }
        if (ok && ax >= 0 && t0 <= t1 && t0 > 0 && t0 <= 1) {
          p[ax] = q[ax] + (p[ax] - q[ax]) * t0 - Math.sign(p[ax] - q[ax]) * 1e-4
          rub(x, ax)
          continue
        }
        if (p[0] <= l0 || p[0] >= h0 || p[1] <= l1 || p[1] >= h1 || p[2] <= l2 || p[2] >= h2) continue
        if (B.y[1] - B.y[0] < pad * 2 && q[1] >= B.y[0] - pad * 0.5) {
          p[1] = h1
          rub(x, 1)
          continue
        }
        let best = -1
        let bd = Infinity
        let lim = 0
        const tryAx = (d, axis, at, was) => {
          const w = was ? 0 : 1e9
          if (d + w < bd) {
            bd = d + w
            best = axis
            lim = at
          }
        }
        tryAx(h1 - p[1], 1, h1, q[1] >= h1 - 1e-6)
        tryAx(p[1] - l1, 1, l1, q[1] <= l1 + 1e-6)
        tryAx(p[0] - l0, 0, l0, q[0] <= l0 + 1e-6)
        tryAx(h0 - p[0], 0, h0, q[0] >= h0 - 1e-6)
        tryAx(p[2] - l2, 2, l2, q[2] <= l2 + 1e-6)
        tryAx(h2 - p[2], 2, h2, q[2] >= h2 - 1e-6)
        p[best] = lim
        rub(x, best)
      }
      for (const S of balls) {
        const p = x.p
        const dx = p[0] - S.c[0]
        const dy = p[1] - S.c[1]
        const dz = p[2] - S.c[2]
        const dd = Math.hypot(dx, dy, dz)
        const R = S.r + pad
        if (dd >= R) continue
        const k = dd > 1e-6 ? R / dd : 0
        x.p = dd > 1e-6 ? [S.c[0] + dx * k, S.c[1] + dy * k, S.c[2] + dz * k] : [S.c[0], S.c[1] + R, S.c[2]]
        x.q = [x.q[0] + (x.p[0] - x.q[0]) * fr, x.q[1] + (x.p[1] - x.q[1]) * fr, x.q[2] + (x.p[2] - x.q[2]) * fr]
      }
      for (const C of meshes) {
        const p = x.p
        const cand = nearTris(C, [p[0] - pad, p[1] - pad, p[2] - pad], [p[0] + pad, p[1] + pad, p[2] + pad])
        for (const tr of cand) {
          const b = tr * 9
          const T = C.T
          const nx = C.N[tr * 3]
          const ny = C.N[tr * 3 + 1]
          const nz = C.N[tr * 3 + 2]
          const s0 = (x.q[0] - T[b]) * nx + (x.q[1] - T[b + 1]) * ny + (x.q[2] - T[b + 2]) * nz
          const s1 = (x.p[0] - T[b]) * nx + (x.p[1] - T[b + 1]) * ny + (x.p[2] - T[b + 2]) * nz
          const q = closestTri(T, b, x.p)
          let ex = x.p[0] - q[0]
          let ey = x.p[1] - q[1]
          let ez = x.p[2] - q[2]
          let dd = Math.hypot(ex, ey, ez)
          const crossed = s0 * s1 < 0 && !q[3]
          if (dd >= pad && !crossed) continue
          if (crossed || dd < 1e-7) {
            const sg = s0 >= 0 ? 1 : -1
            ex = nx * sg
            ey = ny * sg
            ez = nz * sg
            dd = 0
          } else {
            ex /= dd
            ey /= dd
            ez /= dd
          }
          x.p = [q[0] + ex * pad, q[1] + ey * pad, q[2] + ez * pad]
          x.q = [x.q[0] + (x.p[0] - x.q[0]) * fr, x.q[1] + (x.p[1] - x.q[1]) * fr, x.q[2] + (x.p[2] - x.q[2]) * fr]
        }
      }
    }
    cloth3Mesh(e, st)
  }
  function clothEnt (e, st) {
    const c = e.c.mole
    return { id: e.id + ':mole', x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1, c: { mesh: { shape: 'editavel', geo: st.geo, color: c.color || '#e0483d', toon: true, outline: 0, alpha: 1, suave: 'tudo', sombra: true } } }
  }
  function softDraw (g, e, st) {
    const c = e.c.mole
    const col = c.color || '#7ef3c5'
    const rgb = rgb255(col)
    const ink = '#05030a'
    const P = st.pts
    g.save()
    g.lineJoin = 'round'
    g.lineCap = 'round'
    if (st.tipo === 'corda') {
      for (const [w, s] of [[9, ink], [5, col]]) {
        g.lineWidth = w
        g.strokeStyle = s
        g.beginPath()
        P.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))
        g.stroke()
      }
    } else {
      const nx = st.nx
      const ny = st.ny
      const id = (i, j) => P[j * (nx + 1) + i]
      if (st.tipo === 'pano') {
        Array.from({ length: ny }).forEach((a, j) => {
          Array.from({ length: nx }).forEach((b, i) => {
            const p0 = id(i, j)
            const p1 = id(i + 1, j)
            const p2 = id(i + 1, j + 1)
            const p3 = id(i, j + 1)
            const sh = Math.max(-0.35, Math.min(0.35, ((p1.x - p0.x) / (Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1) - 1) * 2.2 + (p1.y - p0.y) * 0.02))
            g.fillStyle = `rgb(${rgb.map(v => Math.round(Math.max(0, Math.min(255, v * (1 + sh))))).join(',')})`
            g.beginPath()
            g.moveTo(p0.x, p0.y)
            g.lineTo(p1.x, p1.y)
            g.lineTo(p2.x, p2.y)
            g.lineTo(p3.x, p3.y)
            g.closePath()
            g.fill()
            g.strokeStyle = g.fillStyle
            g.lineWidth = 1
            g.stroke()
          })
        })
      }
      const ring = []
      Array.from({ length: nx + 1 }).forEach((a, i) => ring.push(id(i, 0)))
      Array.from({ length: ny }).forEach((a, j) => ring.push(id(nx, j + 1)))
      Array.from({ length: nx }).forEach((a, i) => ring.push(id(nx - 1 - i, ny)))
      Array.from({ length: ny - 1 }).forEach((a, j) => ring.push(id(0, ny - 1 - j)))
      g.beginPath()
      if (st.tipo === 'gelatina') {
        const n = ring.length
        const mid = (a, b) => [(a.x + b.x) / 2, (a.y + b.y) / 2]
        const m0 = mid(ring[n - 1], ring[0])
        g.moveTo(m0[0], m0[1])
        ring.forEach((p, i) => {
          const m = mid(p, ring[(i + 1) % n])
          g.quadraticCurveTo(p.x, p.y, m[0], m[1])
        })
        g.closePath()
        g.fillStyle = `rgba(${rgb.join(',')},0.82)`
        g.fill()
        g.save()
        g.clip()
        const hp = id(Math.max(0, Math.round(nx * 0.3)), Math.max(0, Math.round(ny * 0.25)))
        const gr = g.createRadialGradient(hp.x, hp.y, 2, hp.x, hp.y, Math.max(Number(c.w) || 120, Number(c.h) || 120) * 0.45)
        gr.addColorStop(0, 'rgba(255,255,255,0.55)')
        gr.addColorStop(1, 'rgba(255,255,255,0)')
        g.fillStyle = gr
        g.fill()
        g.restore()
      } else {
        ring.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))
        g.closePath()
      }
      g.lineWidth = 3
      g.strokeStyle = ink
      g.stroke()
    }
    g.restore()
  }
  const PARTS = {
    fogo: { rate: 70, life: 0.85, size: [26, 0.34], end: 0.15, speed: [95, 1.25], spread: 0.35, area: [16, 0.2], lift: [60, 0.6], drag: 0.9, sway: 1, c1: '#ffe28a', c2: '#ff3a14', alpha: 0.9, glow: true },
    chama: { rate: 36, life: 0.5, size: [10, 0.12], end: 0.1, speed: [36, 0.4], spread: 0.12, area: [2, 0.02], lift: [24, 0.25], drag: 0.8, sway: 0.4, c1: '#fff3c0', c2: '#ff7a1a', alpha: 0.95, glow: true },
    brasas: { rate: 9, life: 2.4, size: [4, 0.05], end: 0.5, speed: [70, 0.9], spread: 0.6, area: [18, 0.25], lift: [20, 0.2], drag: 0.6, sway: 2, c1: '#ffcf6a', c2: '#ff4a1c', alpha: 1, glow: true },
    faiscas: { rate: 30, life: 0.7, size: [3.5, 0.045], end: 0.3, speed: [260, 3.2], spread: 1.2, area: [6, 0.08], lift: [-600, -7], drag: 0.2, sway: 0, c1: '#fff4b0', c2: '#ff8a1c', alpha: 1, glow: true },
    fumaca: { rate: 9, life: 3.6, size: [36, 0.5], end: 3, speed: [38, 0.45], spread: 0.35, area: [14, 0.2], lift: [6, 0.06], drag: 0.5, sway: 1.5, c1: '#8a8296', c2: '#3a3442', alpha: 0.32, glow: false, lit: true },
    poeira: { rate: 14, life: 7, size: [2.6, 0.035], end: 1, speed: [6, 0.06], spread: 3.2, area: [420, 6], lift: [0, 0], drag: 0.3, sway: 3, c1: '#fff1d0', c2: '#ffe6b0', alpha: 0.85, glow: true, lit: true, vol: true },
    gas: { rate: 5, life: 6, size: [110, 1.9], end: 1.6, speed: [12, 0.15], spread: 3.2, area: [140, 2], lift: [0, 0], drag: 0.4, sway: 2, c1: '#c9d6ff', c2: '#9aa6d6', alpha: 0.22, glow: true, lit: true, vol: true },
    neve: { rate: 45, life: 9, size: [4, 0.06], end: 1, speed: [55, 0.7], spread: 0.25, area: [900, 14], lift: [0, 0], drag: 0, sway: 2.5, c1: '#ffffff', c2: '#dfe8ff', alpha: 0.95, glow: false, down: true, lit: true },
    chuva: { rate: 160, life: 1.1, size: [2.2, 0.03], end: 1, speed: [900, 11], spread: 0.05, area: [1000, 14], lift: [0, 0], drag: 0, sway: 0, c1: '#9fb8ff', c2: '#9fb8ff', alpha: 0.6, glow: false, down: true, streak: true, lit: true },
    bolhas: { rate: 7, life: 7, size: [5, 0.07], end: 0.85, speed: [40, 0.25], spread: 0.35, area: [16, 0.25], lift: [40, 0.55], drag: 0.25, sway: 2.2, c1: '#eafcff', c2: '#bfeeff', alpha: 0.8, glow: true },
    plancton: { rate: 30, life: 9, size: [2, 0.03], end: 1, speed: [4, 0.04], spread: 3.2, area: [420, 9], lift: [0, -0.012], drag: 0.4, sway: 2.5, c1: '#e9f7ff', c2: '#cfeaff', alpha: 0.7, glow: true, lit: true, vol: true },
    vagalumes: { rate: 13, life: 8, size: [3.8, 0.075], end: 0.9, speed: [12, 0.15], spread: 3.1, area: [400, 7], lift: [0, 0], drag: 0.32, sway: 2.2, c1: '#e9ffaa', c2: '#f5cf64', alpha: 1.4, glow: true, vol: true, pisca: true },
    petalas: { rate: 14, life: 10, size: [9, 0.12], end: 0.9, speed: [40, 0.45], spread: 0.35, area: [220, 4], lift: [-3, -0.18], drag: 0.18, sway: 1.8, c1: '#ffcce1', c2: '#c7609d', alpha: 0.9, glow: false, down: true, lit: true, forma: 1, vento: 0.7 },
    folhas: { rate: 12, life: 9, size: [12, 0.23], end: 0.9, speed: [48, 0.6], spread: 0.55, area: [250, 5], lift: [-6, -0.23], drag: 0.2, sway: 2.8, c1: '#dca950', c2: '#995633', alpha: 0.95, glow: false, down: true, lit: true, forma: 2, vento: 1.5 },
    poeiraFeixe: { rate: 28, life: 7, size: [2.8, 0.035], end: 1, speed: [6, 0.07], spread: 3.1, area: [300, 5], lift: [0, 0], drag: 0.3, sway: 2, c1: '#fff3d5', c2: '#ffe6b0', alpha: 0.85, glow: true, vol: true, feixe: true },
    magia: { rate: 40, life: 1.4, size: [8, 0.1], end: 0, speed: [50, 0.6], spread: 3.2, area: [30, 0.4], lift: [30, 0.3], drag: 0.7, sway: 3, c1: '#7ef3ff', c2: '#c86bff', alpha: 1, glow: true },
    fogueira: { sub: [{ p: 'fogo' }, { p: 'brasas' }, { p: 'fumaca', r: 0.7, up: [46, 0.6] }] },
    vela: { sub: [{ p: 'chama' }] },
    tocha: { sub: [{ p: 'fogo', k: 0.55, r: 0.7 }, { p: 'brasas', k: 0.6, r: 0.5 }, { p: 'fumaca', k: 0.5, r: 0.45, up: [26, 0.35] }] }
  }
  const PART_OPTS = [['fogo', 'Fogo'], ['fogueira', 'Fogueira (fogo, brasas e fumaça)'], ['vela', 'Chama de vela'], ['tocha', 'Tocha'], ['brasas', 'Brasas'], ['faiscas', 'Faíscas'], ['fumaca', 'Fumaça'], ['poeira', 'Poeira no ar (brilha na luz)'], ['gas', 'Gás ou névoa (brilha na luz)'], ['neve', 'Neve'], ['chuva', 'Chuva'], ['bolhas', 'Bolhas (água)'], ['plancton', 'Plâncton no mar (pontinhos boiando)'], ['magia', 'Magia'], ['vagalumes', 'Vaga-lumes'], ['petalas', 'Pétalas caindo'], ['folhas', 'Folhas voando'], ['poeiraFeixe', 'Poeira na luz']]
  const RGB = new Map()
  function rgb255 (hx) {
    const k = String(hx || '#ffffff')
    if (RGB.has(k)) return RGB.get(k)
    let s = k.replace('#', '')
    if (s.length === 3) s = s.split('').map(ch => ch + ch).join('')
    const n = parseInt(s.slice(0, 6), 16)
    const v = Number.isFinite(n) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [255, 255, 255]
    RGB.set(k, v)
    return v
  }
  const seedOf = id => Array.from(String(id || '')).reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 9973, 7)
  const flick = (t, s, k) => k > 0 ? 1 - k * 0.55 * (0.5 + 0.5 * (0.55 * Math.sin(t * 9.7 + s) + 0.3 * Math.sin(t * 23.3 + s * 2.1) + 0.15 * Math.sin(t * 47.1 + s * 3.7))) : 1
  if (typeof R3D !== 'undefined' && R3D.R3F) Object.assign(R3D.R3F, { flick, seedOf })
  const partState = () => ({ list: [], acc: [], burst: 0, aneis: [] })
  function seguirRaiz (el, sel) {
    if (sel) {
      try {
        const r = el.parentElement ? el.parentElement.closest(sel) : null
        if (r) return r
      } catch (err) {
        return null
      }
    }
    let raiz = null
    let n = el.parentElement
    while (n && n.nodeType === 1) {
      if (getComputedStyle(n).transformStyle === 'preserve-3d') raiz = n
      n = n.parentElement
    }
    return raiz || el.offsetParent || el.parentElement
  }
  function seguirMat (el, stop) {
    let M = new DOMMatrix()
    const chain = []
    let q = el
    while (q && q !== stop) {
      chain.push(q)
      q = q.parentElement
    }
    for (const n of chain.reverse()) {
      const cs = getComputedStyle(n)
      const o = cs.transformOrigin.split(' ').map(parseFloat)
      const par = n.parentElement
      const op = n.offsetParent
      const off = par && op === par ? [n.offsetLeft, n.offsetTop] : op ? [n.offsetLeft - (par && par.offsetParent === op ? par.offsetLeft : 0), n.offsetTop - (par && par.offsetParent === op ? par.offsetTop : 0)] : [0, 0]
      let T = new DOMMatrix()
      if (cs.translate && cs.translate !== 'none') {
        const p = cs.translate.split(' ').map(parseFloat)
        T = T.translate(p[0] || 0, p[1] || 0, p[2] || 0)
      }
      if (cs.rotate && cs.rotate !== 'none' && /deg$/.test(cs.rotate)) T = T.rotate(0, 0, parseFloat(cs.rotate) || 0)
      if (cs.scale && cs.scale !== 'none') {
        const s = cs.scale.split(' ').map(parseFloat)
        T = T.scale(s[0], s.length > 1 ? s[1] : s[0])
      }
      if (cs.transform && cs.transform !== 'none') T = T.multiply(new DOMMatrix(cs.transform))
      M = M.translate(off[0], off[1]).translate(o[0] || 0, o[1] || 0, o[2] || 0).multiply(T).translate(-(o[0] || 0), -(o[1] || 0), -(o[2] || 0))
    }
    return M
  }
  function seguirOpac (el, stop) {
    let o = 1
    let n = el
    while (n && n !== stop) {
      const cs = getComputedStyle(n)
      if (cs.display === 'none' || cs.visibility === 'hidden') return 0
      o *= parseFloat(cs.opacity)
      if (!(o > 0.005)) return 0
      n = n.parentElement
    }
    return o
  }
  function planoNoQuad (e, A, B, D, k) {
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
    const len = a => Math.hypot(a[0], a[1], a[2])
    const nor = a => {
      const l = len(a) || 1
      return [a[0] / l, a[1] / l, a[2] / l]
    }
    const vx = sub(B, A)
    const vz = sub(D, A)
    const ex = nor(vx)
    const ez = nor(vz)
    const ey = [ez[1] * ex[2] - ez[2] * ex[1], ez[2] * ex[0] - ez[0] * ex[2], ez[0] * ex[1] - ez[1] * ex[0]]
    const trava = Math.abs(ez[1]) > 0.9999
    const g = 180 / Math.PI
    e.x = A[0] + vx[0] / 2 + vz[0] / 2 + ey[0] * (k || 0)
    e.y = A[1] + vx[1] / 2 + vz[1] / 2 + ey[1] * (k || 0)
    e.z = A[2] + vx[2] / 2 + vz[2] / 2 + ey[2] * (k || 0)
    e.rx = Math.asin(clamp(-ez[1], -1, 1)) * g
    e.ry = (trava ? Math.atan2(-ex[2], ex[0]) : Math.atan2(ez[0], ez[2])) * g
    e.rz = trava ? 0 : Math.atan2(ex[1], ey[1]) * g
    e.sx = len(vx)
    e.sy = 1
    e.sz = len(vz)
  }
  function seguirStep (G, e) {
    const c = e.c.seguirHTML
    if (!c.seletor || !G.uiGlobal) return
    let el = null
    try {
      el = G.uiGlobal.querySelector(c.seletor)
    } catch (err) {
      el = null
    }
    if (!e.c.mesh) e.c.mesh = Object.assign(newComp('mesh'), { shape: 'plane', color: '#ffffff', glow: 1, outline: 0, toon: false, estilo: 'suave', luzPronta: false, sombra: false, texAlfa: 'suave', texVivaSuave: true, texModo: 'esticar' })
    const m = e.c.mesh
    if (!el || !el.isConnected) {
      e.hide = true
      return
    }
    const raiz = seguirRaiz(el, c.raiz)
    const op = c.opacidade === false ? 1 : seguirOpac(el, raiz)
    let pronto = true
    if (c.copiar !== false) {
      const nome = 'seg:' + e.id
      if (!e._seg || e._seg.alvo !== el) e._seg = G.texturaHTML(nome, el, { fps: Number(c.fps) || 10, escala: Number(c.escala) || 1.5, margem: Number(c.margem) || 0 })
      e._seg.pausada = !!c.pausado || op < 0.01
      if (!m.texViva) m.texViva = nome
      pronto = e._seg.versao > 0
    }
    const W = el.offsetWidth !== undefined ? el.offsetWidth : el.clientWidth
    const H = el.offsetHeight !== undefined ? el.offsetHeight : el.clientHeight
    if (!(W > 0 && H > 0) || op < 0.01 || !pronto) {
      e.hide = true
      return
    }
    if (!c.parado || !e._segFeito) {
      const M = seguirMat(el, raiz)
      const k = Number(c.pxPorUnidade) || 200
      const mg = c.copiar !== false ? Number(c.margem) || 0 : 0
      const pt = (x, y) => {
        const p = M.transformPoint(new DOMPoint(x, y, 0))
        return [(p.x - (Number(c.origemX) || 0)) / k, -(p.y - (Number(c.origemY) || 0)) / k, (p.z - (Number(c.origemZ) || 0)) / k]
      }
      planoNoQuad(e, pt(-mg, -mg), pt(W + mg, -mg), pt(-mg, H + mg), Number(c.afastar) || 0)
      e._segFeito = true
    }
    if (c.opacidade !== false) m.alpha = Math.min(1, op)
    e.hide = false
  }
  function brilhoVarStep (G, e, cache) {
    const m = e.c.mesh
    const chave = (m.brilhoVarEl || '') + '|' + m.brilhoVar
    let v = cache.get(chave)
    if (v === undefined) {
      let el = null
      try {
        el = m.brilhoVarEl ? (G.uiGlobal ? G.uiGlobal.querySelector(m.brilhoVarEl) : null) : (G.uiGlobal || document.documentElement)
      } catch (err) {
        el = null
      }
      v = el ? parseFloat(getComputedStyle(el).getPropertyValue(m.brilhoVar)) : NaN
      cache.set(chave, v)
    }
    if (isNaN(v)) return
    const k = m.brilhoVarK === undefined ? 1 : Number(m.brilhoVarK)
    m.brilhoFator = Math.max(0, 1 - (1 - v) * k)
  }
  const chuvaState = () => ({ gotas: [], resp: [], w: 0, h: 0, fl: 0, flT: -1, flK: 0, prox: 4 + Math.random() * 6, trovao: -1, cv: null, nome: '' })
  function chuvaGotas (st, c, w, h) {
    const n = Math.max(0, Math.round((Number(c.intensidade) || 0) * w * h / 1800))
    if (st.w !== w || st.h !== h) {
      for (const g of st.gotas) {
        g.x = g.x / Math.max(1, st.w) * w
        g.y = g.y / Math.max(1, st.h) * h
      }
      st.w = w
      st.h = h
    }
    while (st.gotas.length < n) st.gotas.push({ x: Math.random() * w, y: Math.random() * h, d: 0.35 + Math.random() * 0.65, chao: h * (0.72 + Math.random() * 0.28) })
    if (st.gotas.length > n) st.gotas.length = n
  }
  function vigiaState () {
    return { cv: null, t: 0, troca: 0, ultimo: undefined, uso: undefined, ruido: null, faixa: Math.random() }
  }
  function vigiaNome (e) {
    return String((e.c.vigia && e.c.vigia.nome) || e.name || 'Câmera').trim()
  }
  function vigiaPan (c, t) {
    const a = Number(c.giro) || 0
    if (!a) return 0
    const T = Math.max(0.5, Number(c.giroTempo) || 6)
    const f = (t % (2 * T)) / T
    const u = f < 1 ? f : 2 - f
    const s = clamp((u - 0.2) / 0.6, 0, 1)
    return (s * s * (3 - 2 * s) - 0.5) * a
  }
  function vigiaCam (e, t) {
    const c = e.c.vigia || {}
    return { x: e.x || 0, y: e.y || 0, z: e.z || 0, rx: e.rx || 0, ry: (e.ry || 0) + vigiaPan(c, t), rz: e.rz || 0, fov: Number(c.fov) || 60 }
  }
  function vigiaVe (e, alvo, t) {
    if (!e || !alvo || !e.c.vigia) return false
    const c = e.c.vigia
    const cam = vigiaCam(e, t || 0)
    const V = R3D.M.inv(R3D.M.trs(cam.x, cam.y, cam.z, cam.rx, cam.ry, cam.rz, 1, 1, 1))
    const x = alvo.x || 0
    const y = alvo.y || 0
    const z = alvo.z || 0
    const vx = V[0] * x + V[4] * y + V[8] * z + V[12]
    const vy = V[1] * x + V[5] * y + V[9] * z + V[13]
    const vz = V[2] * x + V[6] * y + V[10] * z + V[14]
    if (vz > -0.05) return false
    const th = Math.tan(cam.fov * Math.PI / 360)
    const asp = (Number(c.largura) || 320) / Math.max(1, Number(c.altura) || 180)
    return Math.abs(vx / -vz) <= th * asp * 1.02 && Math.abs(vy / -vz) <= th * 1.02
  }
  function vigiaRuido (st) {
    if (st.ruido) return st.ruido
    st.ruido = []
    let i = 0
    while (i < 3) {
      const cv = document.createElement('canvas')
      cv.width = 160
      cv.height = 120
      const g = cv.getContext('2d')
      const im = g.createImageData(160, 120)
      let p = 0
      while (p < im.data.length) {
        const v = Math.random() * 255
        im.data[p] = v
        im.data[p + 1] = v
        im.data[p + 2] = v
        im.data[p + 3] = 255
        p += 4
      }
      g.putImageData(im, 0, 0)
      st.ruido.push(cv)
      i++
    }
    return st.ruido
  }
  function vigiaFiltro (g, src, c, st, t, w, h, nome, ingles) {
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalAlpha = 1
    g.globalCompositeOperation = 'source-over'
    g.imageSmoothingEnabled = false
    g.fillStyle = '#000000'
    g.fillRect(0, 0, w, h)
    const semSinal = !src
    const des = clamp(Number(c.desbotar) || 0, 0, 1)
    const bri = c.brilho === undefined || c.brilho === '' ? 1 : clamp(Number(c.brilho) || 0, 0, 5)
    if (src) {
      const fl = (des > 0 ? 'saturate(' + (1 - des * 0.9).toFixed(3) + ') contrast(' + (1 + des * 0.15).toFixed(3) + ') ' : '') + (bri !== 1 ? 'brightness(' + bri.toFixed(3) + ')' : '')
      g.filter = fl.trim() || 'none'
      g.drawImage(src, 0, 0, w, h)
      g.filter = 'none'
      const tr = clamp(Number(c.tremer) || 0, 0, 1)
      if (tr > 0) {
        let n = Math.random() < tr ? 1 + Math.floor(Math.random() * 3) : 0
        while (n-- > 0) {
          const bh = Math.max(1, Math.round(h * (0.01 + Math.random() * 0.06)))
          const by = Math.floor(Math.random() * (h - bh))
          const dx = Math.round((Math.random() * 2 - 1) * w * 0.03 * tr)
          g.drawImage(src, 0, by * src.height / h, src.width, bh * src.height / h, dx, by, w, bh)
        }
      }
      const tom = c.tom && c.tom !== '#ffffff' && c.tom !== '#fff' ? c.tom : ''
      if (tom) {
        g.globalCompositeOperation = 'multiply'
        g.fillStyle = tom
        g.fillRect(0, 0, w, h)
        g.globalCompositeOperation = 'source-over'
      }
    }
    const ru = vigiaRuido(st)
    const est = semSinal ? 0.85 : clamp((Number(c.estatica) || 0) + st.troca * 2.4, 0, 1)
    if (est > 0) {
      g.globalAlpha = est
      const r = ru[Math.floor(Math.random() * ru.length)]
      const ox = Math.floor(Math.random() * 160)
      const oy = Math.floor(Math.random() * 120)
      const k = Math.max(1, Math.round(Math.min(w, h) / 180))
      g.save()
      g.translate(-ox * k, -oy * k)
      g.scale(k, k)
      g.fillStyle = g.createPattern(r, 'repeat')
      g.fillRect(0, 0, (w + ox * k) / k + 160, (h + oy * k) / k + 120)
      g.restore()
      g.globalAlpha = 1
    }
    const li = clamp(Number(c.linhas) || 0, 0, 1)
    if (li > 0) {
      g.fillStyle = 'rgba(0,0,0,' + (li * 0.55).toFixed(3) + ')'
      const passo = Math.max(2, Math.round(h / 120))
      let y = 0
      while (y < h) {
        g.fillRect(0, y, w, Math.max(1, passo / 2))
        y += passo
      }
      const fy = ((t * 0.12 + st.faixa) % 1.3 - 0.15) * h
      const gr = g.createLinearGradient(0, fy - h * 0.08, 0, fy + h * 0.08)
      gr.addColorStop(0, 'rgba(255,255,255,0)')
      gr.addColorStop(0.5, 'rgba(255,255,255,' + (li * 0.1).toFixed(3) + ')')
      gr.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = gr
      g.fillRect(0, fy - h * 0.08, w, h * 0.16)
    }
    const vi = clamp(Number(c.vinheta) || 0, 0, 1)
    if (vi > 0) {
      const gr = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.55)
      gr.addColorStop(0, 'rgba(0,0,0,0)')
      gr.addColorStop(1, 'rgba(0,0,0,' + (vi * 0.9).toFixed(3) + ')')
      g.fillStyle = gr
      g.fillRect(0, 0, w, h)
    }
    const fs = Math.max(7, Math.round(h / 14))
    g.font = '700 ' + fs + 'px "JetBrains Mono", Consolas, monospace'
    g.textBaseline = 'top'
    g.shadowColor = 'rgba(0,0,0,0.8)'
    g.shadowBlur = 0
    g.shadowOffsetX = 1
    g.shadowOffsetY = 1
    if (c.carimbo !== false) {
      g.fillStyle = '#ffffff'
      g.textAlign = 'left'
      g.fillText(nome, Math.round(fs * 0.7), Math.round(fs * 0.6))
      if (!semSinal && t % 1.2 < 0.75) {
        g.textAlign = 'right'
        g.fillStyle = '#ff3b3b'
        g.fillText('● REC', w - Math.round(fs * 0.7), Math.round(fs * 0.6))
      }
      const s = Math.floor(st.t)
      const hh = String(Math.floor(s / 3600)).padStart(2, '0')
      const mm = String(Math.floor(s / 60) % 60).padStart(2, '0')
      const ss = String(s % 60).padStart(2, '0')
      g.textAlign = 'left'
      g.textBaseline = 'bottom'
      g.fillStyle = '#ffffff'
      g.fillText(hh + ':' + mm + ':' + ss, Math.round(fs * 0.7), h - Math.round(fs * 0.5))
    }
    if (semSinal) {
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillStyle = '#000000aa'
      const tx = ingles ? 'NO SIGNAL' : 'SEM SINAL'
      const tw = g.measureText(tx).width
      g.fillRect(w / 2 - tw / 2 - fs * 0.6, h / 2 - fs * 0.9, tw + fs * 1.2, fs * 1.8)
      g.fillStyle = '#ffffff'
      g.fillText(tx, w / 2, h / 2)
    }
    g.shadowColor = 'transparent'
    g.shadowOffsetX = 0
    g.shadowOffsetY = 0
    g.textAlign = 'left'
    g.textBaseline = 'alphabetic'
  }
  function rondaRota (txt) {
    return String(txt || '').split(/\n|>/).map(l => l.split('|').map(x => x.trim()).filter(Boolean)).filter(l => l.length)
  }
  function rondaTabela (txt) {
    const out = []
    for (const p of String(txt || '').split(/[,;\n]/)) {
      const m = p.match(/^\s*(\d+)\s*[:=]\s*(-?[\d.]+)\s*$/)
      if (m) out.push([Number(m[1]), Number(m[2])])
    }
    return out.sort((a, b) => a[0] - b[0])
  }
  function rondaNivelDe (c, vars) {
    const fixo = Number(c.nivelFixo)
    if (c.nivelFixo !== '' && c.nivelFixo !== undefined && fixo >= 0) return clamp(fixo, 0, 20)
    const tab = rondaTabela(c.niveis)
    const v = vars || {}
    const noite = Number(v[c.varNoite || 'noite']) || 1
    let base = tab.length ? tab[0][1] : 0
    for (const [n, k] of tab) if (n <= noite) base = k
    const hora = Number(v[c.varHora || 'hora']) || 0
    return clamp(base + (Number(c.porHora) || 0) * hora, 0, 20)
  }
  function rondaBloqueado (c, vars) {
    const s = String(c.bloqueio || '').trim()
    if (!s) return false
    const neg = s[0] === '!'
    const nome = (neg ? s.slice(1) : s).trim()
    const v = !!(vars || {})[nome]
    return neg ? !v : v
  }
  function rondaSaida (r) {
    return { ponto: r.ponto || '', passo: r.passo || 0, nivel: r.nivel || 0, porta: !!r.naPorta, atacou: !!r.atacou }
  }
  function rondaState () {
    return { i: -1, t: 0, porta: 0, anda: null, fim: false, ponto: '', passos: 0 }
  }
  const FILTROS = {
    vhs: { curva: 0, croma: 2.6, linhas: 0.22, ruido: 0.12, tremer: 0.6, sat: 0.72, borrao: 0.65, faixa: 0.6, mascara: 0, pisca: 0.2, vinheta: 0.35, contraste: 1.06, brilho: 1.06, tom: '#fff3e6' },
    crt: { curva: 0.6, croma: 1.1, linhas: 0.55, ruido: 0.04, tremer: 0.05, sat: 1.05, borrao: 0.12, faixa: 0.2, mascara: 0.35, pisca: 0.15, vinheta: 0.5, contraste: 1.1, brilho: 1.18, tom: '#ffffff' },
    camera: { curva: 0.15, croma: 1, linhas: 0.4, ruido: 0.2, tremer: 0.3, sat: 0.35, borrao: 0.3, faixa: 0.4, mascara: 0, pisca: 0.3, vinheta: 0.55, contraste: 1.15, brilho: 1.1, tom: '#dcffe4' },
    velho: { curva: 0, croma: 0, linhas: 0, ruido: 0.26, tremer: 0.15, sat: 0, borrao: 0, faixa: 0, mascara: 0, pisca: 0.8, vinheta: 0.7, contraste: 1.12, brilho: 1.04, tom: '#ffdcaa' },
    ps1: { curva: 0, croma: 0.3, linhas: 0, ruido: 0.03, tremer: 0, sat: 1.05, borrao: 0, faixa: 0, mascara: 0, pisca: 0, vinheta: 0.2, contraste: 1.05, brilho: 1.02, tom: '#ffffff', pixels: 240, cores: 32, pontilhado: 0.55, paleta: 'livre', vertice: 0.55, afim: 0.8 },
    '8bit': { curva: 0, croma: 0, linhas: 0, ruido: 0, tremer: 0, sat: 1.1, borrao: 0, faixa: 0, mascara: 0, pisca: 0, vinheta: 0, contraste: 1.08, brilho: 1.04, tom: '#ffffff', pixels: 160, cores: 4, pontilhado: 0.75, paleta: 'livre', vertice: 0, afim: 0 },
    gameboy: { curva: 0, croma: 0, linhas: 0, ruido: 0, tremer: 0, sat: 1, borrao: 0, faixa: 0, mascara: 0, pisca: 0, vinheta: 0, contraste: 1.12, brilho: 1.05, tom: '#ffffff', pixels: 144, cores: 4, pontilhado: 0.6, paleta: 'gameboy', vertice: 0, afim: 0 },
    pixel: { curva: 0, croma: 0, linhas: 0, ruido: 0, tremer: 0, sat: 1, borrao: 0, faixa: 0, mascara: 0, pisca: 0, vinheta: 0, contraste: 1, brilho: 1, tom: '#ffffff', pixels: 270, cores: 0, pontilhado: 0, paleta: 'livre', vertice: 0, afim: 0 }
  }
  const FILTRO_PALETAS = { livre: 0, gameboy: 1, cinza: 2, ambar: 3 }
  const FILTRO_CAMPOS = ['curva', 'croma', 'linhas', 'ruido', 'tremer', 'sat', 'borrao', 'faixa', 'mascara', 'pisca', 'vinheta', 'contraste', 'brilho', 'tom', 'pixels', 'cores', 'pontilhado', 'paleta', 'vertice', 'afim']
  function filtroBase (c) {
    const est = (c && c.estilo) || 'vhs'
    if (FILTROS[est]) return FILTROS[est]
    const o = {}
    for (const k of FILTRO_CAMPOS) o[k] = c[k] === undefined ? FILTROS.vhs[k] : c[k]
    return o
  }
  function filtroParams (c, surto, t) {
    const on = !!c && c.on !== false
    const f = on ? clamp(c.forca === undefined ? 1 : Number(c.forca), 0, 1) : 0
    const b = on ? filtroBase(c) : FILTROS.vhs
    const num = (k, n) => Number(b[k]) === 0 ? 0 : Number(b[k]) || n
    const tom = hexRgb(b.tom || '#ffffff')
    const s = surto || 0
    return {
      curva: num('curva', 0) * f,
      croma: num('croma', 0) * f + s * 7,
      linhas: num('linhas', 0) * f,
      nLinhas: Number(c && c.qtdLinhas) > 0 ? Number(c.qtdLinhas) : 0,
      ruido: num('ruido', 0) * f + s * 0.45,
      tremer: num('tremer', 0) * f + s * 3,
      sat: 1 + (num('sat', 1) - 1) * f,
      borrao: num('borrao', 0) * f,
      faixa: num('faixa', 0) * f + s,
      mascara: num('mascara', 0) * f,
      pisca: num('pisca', 0) * f + s * 0.6,
      vinheta: num('vinheta', 0) * f,
      contraste: 1 + (num('contraste', 1) - 1) * f,
      brilho: 1 + (num('brilho', 1) - 1) * f,
      tom: [1 + (tom[0] - 1) * f, 1 + (tom[1] - 1) * f, 1 + (tom[2] - 1) * f],
      pixels: f > 0 ? Math.max(0, Number(b.pixels) || 0) : 0,
      niveis: f > 0 ? Math.max(0, Number(b.cores) || 0) : 0,
      pontilhado: num('pontilhado', 0) * f,
      paleta: f > 0 ? FILTRO_PALETAS[b.paleta] || 0 : 0,
      vertice: num('vertice', 0) * f,
      afim: num('afim', 0) * f,
      t: t || 0
    }
  }
  function hexRgb (h) {
    const s = String(h || '#ffffff').replace('#', '')
    const n = s.length === 3 ? s.split('').map(x => x + x).join('') : s.slice(0, 6)
    const v = parseInt(n, 16)
    if (!isFinite(v)) return [1, 1, 1]
    return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]
  }
  const FILTRO_VS = 'attribute vec2 aP;varying vec2 vUv;void main(){vUv=aP*0.5+0.5;gl_Position=vec4(aP,0.0,1.0);}'
  const FILTRO_FS = [
    'precision mediump float;',
    'uniform sampler2D u3;uniform sampler2D u2;uniform float uTem3;uniform float uTem2;uniform vec4 uCorte;uniform vec2 uRes;uniform float uT;',
    'uniform float uPix;uniform float uNiv;uniform float uPont;uniform float uPal;',
    'uniform float uCurva;uniform float uCroma;uniform float uLinhas;uniform float uNL;uniform float uRuido;uniform float uTremer;uniform float uSat;uniform float uBorrao;uniform float uFaixa;uniform float uMascara;uniform float uPisca;uniform float uVinheta;uniform float uContraste;uniform float uBrilho;uniform vec3 uTom;',
    'varying vec2 vUv;',
    'float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}',
    'float b2(vec2 a){a=floor(a);return fract(a.x*0.5+a.y*a.y*0.75);}',
    'float bay(vec2 a){return b2(0.5*a)*0.25+b2(a);}',
    'vec3 pega(vec2 uv){vec2 q=uCorte.xy+clamp(uv,0.0,1.0)*uCorte.zw;vec3 a=uTem3>0.5?texture2D(u3,q).rgb:vec3(0.0);if(uTem2<0.5)return a;vec4 b=texture2D(u2,q);return mix(a,b.rgb,b.a);}',
    'void main(){',
    'vec2 uv=vUv;vec2 cc=uv*2.0-1.0;cc*=1.0+uCurva*0.14*dot(cc.yx,cc.yx);uv=cc*0.5+0.5;',
    'vec2 pxg=vec2(1.0);if(uPix>0.5){float asp=(uCorte.z*uRes.x)/max(uCorte.w*uRes.y,1.0);pxg=vec2(floor(uPix*asp+0.5),uPix);uv=(floor(uv*pxg)+0.5)/pxg;}',
    'float ln=floor(uv.y*uNL);float j=(h(vec2(ln,floor(uT*24.0)))-0.5)*0.003*uTremer;',
    'float bd=1.0-fract(uT*0.07);float nb=1.0-smoothstep(0.0,0.035,abs(uv.y-bd));j+=nb*0.018*uTremer*(h(vec2(floor(uT*30.0),ln))-0.35);',
    'uv.x+=j;float co=uCroma/uRes.x;',
    'vec3 col=vec3(pega(uv+vec2(co,0.0)).r,pega(uv).g,pega(uv-vec2(co,0.0)).b);',
    'if(uBorrao>0.001){vec3 bl=vec3(0.0);for(int i=-3;i<=3;i++){bl+=pega(uv+vec2(float(i)*3.0/uRes.x,0.0));}bl/=7.0;float l0=dot(col,vec3(0.299,0.587,0.114));float lb=dot(bl,vec3(0.299,0.587,0.114));col=mix(col,vec3(l0)+(bl-vec3(lb)),uBorrao);}',
    'float lu=dot(col,vec3(0.299,0.587,0.114));col=mix(vec3(lu),col,uSat);col*=uTom;col=(col-0.5)*uContraste+0.5;col*=uBrilho;',
    'float sl=0.5+0.5*cos(uv.y*uNL*6.2831853);col*=1.0-uLinhas*0.65*(1.0-sl);',
    'if(uMascara>0.001){float m=mod(gl_FragCoord.x,3.0);vec3 mk=m<1.0?vec3(1.0,0.72,0.72):m<2.0?vec3(0.72,1.0,0.72):vec3(0.72,0.72,1.0);col*=mix(vec3(1.0),mk*1.18,uMascara);}',
    'float rb=fract(uT*0.11);col+=uFaixa*0.07*(1.0-smoothstep(0.0,0.09,abs(uv.y-rb)));col+=nb*uTremer*0.05;',
    'col+=(h(gl_FragCoord.xy*0.731+vec2(fract(uT*7.0)*91.0,fract(uT*3.0)*37.0))-0.5)*uRuido*0.55;',
    'col*=1.0-uPisca*0.08*h(vec2(floor(uT*18.0),3.7));',
    'vec2 vv=uv*(1.0-uv.yx);float vg=pow(clamp(vv.x*vv.y*16.0,0.0,1.0),0.3);col*=mix(1.0,vg,uVinheta);',
    'if(uNiv>1.5||uPal>0.5){vec2 dp=uPix>0.5?floor(uv*pxg):floor(gl_FragCoord.xy);float bd2=(bay(dp)-0.47)*uPont;',
    'if(uPal>0.5){float l=clamp(dot(col,vec3(0.299,0.587,0.114)),0.0,1.0);float n=uPal<1.5?4.0:max(uNiv,2.0);float q=clamp(floor(l*(n-1.0)+0.5+bd2),0.0,n-1.0)/(n-1.0);',
    'if(uPal<1.5){col=q<0.17?vec3(0.06,0.22,0.06):q<0.5?vec3(0.19,0.38,0.19):q<0.84?vec3(0.55,0.67,0.06):vec3(0.61,0.74,0.06);}else if(uPal<2.5){col=vec3(q);}else{col=vec3(1.0,0.69,0.0)*q;}',
    '}else{float n=uNiv;col=clamp(floor(clamp(col,0.0,1.0)*(n-1.0)+0.5+bd2),0.0,n-1.0)/(n-1.0);}}',
    'if(uv.x<0.0||uv.x>1.0||uv.y<0.0||uv.y>1.0)col=vec3(0.0);',
    'gl_FragColor=vec4(clamp(col,0.0,1.0),1.0);}'
  ].join('\n')
  class FiltroGL {
    constructor (cv) {
      this.cv = cv
      const gl = cv.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false })
      this.gl = gl
      this.ok = false
      if (!gl) return
      const sh = (tipo, src) => {
        const s = gl.createShader(tipo)
        gl.shaderSource(s, src)
        gl.compileShader(s)
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
        return s
      }
      try {
        const p = gl.createProgram()
        gl.attachShader(p, sh(gl.VERTEX_SHADER, FILTRO_VS))
        gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FILTRO_FS))
        gl.linkProgram(p)
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p))
        this.p = p
      } catch (err) {
        this.erro = err.message
        return
      }
      this.buf = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buf)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
      const tex = () => {
        const t = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, t)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        return t
      }
      this.t3 = tex()
      this.t2 = tex()
      this.loc = {}
      for (const n of ['u3', 'u2', 'uTem3', 'uTem2', 'uCorte', 'uRes', 'uT', 'uPix', 'uNiv', 'uPont', 'uPal', 'uCurva', 'uCroma', 'uLinhas', 'uNL', 'uRuido', 'uTremer', 'uSat', 'uBorrao', 'uFaixa', 'uMascara', 'uPisca', 'uVinheta', 'uContraste', 'uBrilho', 'uTom']) this.loc[n] = gl.getUniformLocation(this.p, n)
      this.aP = gl.getAttribLocation(this.p, 'aP')
      this.ok = true
    }
    desenha (f3, f2, p, corte, alturaJogo) {
      if (!this.ok) return false
      const gl = this.gl
      const w = this.cv.width
      const h = this.cv.height
      gl.viewport(0, 0, w, h)
      gl.useProgram(this.p)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
      const sobe = (un, tx, fonte, uso) => {
        gl.activeTexture(un)
        gl.bindTexture(gl.TEXTURE_2D, tx)
        if (!fonte || !fonte.width || !fonte.height) {
          gl.uniform1f(uso, 0)
          return
        }
        try {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte)
          gl.uniform1f(uso, 1)
        } catch (err) {
          gl.uniform1f(uso, 0)
        }
      }
      sobe(gl.TEXTURE0, this.t3, f3, this.loc.uTem3)
      sobe(gl.TEXTURE1, this.t2, f2, this.loc.uTem2)
      gl.uniform1i(this.loc.u3, 0)
      gl.uniform1i(this.loc.u2, 1)
      const c = corte || [0, 0, 1, 1]
      gl.uniform4f(this.loc.uCorte, c[0], 1 - c[1] - c[3], c[2], c[3])
      gl.uniform2f(this.loc.uRes, w, h)
      gl.uniform1f(this.loc.uT, p.t)
      gl.uniform1f(this.loc.uNL, p.nLinhas > 0 ? p.nLinhas : Math.max(60, Math.round((alturaJogo || h) / 3)))
      const U = { uCurva: 'curva', uCroma: 'croma', uLinhas: 'linhas', uRuido: 'ruido', uTremer: 'tremer', uSat: 'sat', uBorrao: 'borrao', uFaixa: 'faixa', uMascara: 'mascara', uPisca: 'pisca', uVinheta: 'vinheta', uContraste: 'contraste', uBrilho: 'brilho' }
      for (const k of Object.keys(U)) gl.uniform1f(this.loc[k], Number(p[U[k]]) || 0)
      gl.uniform3f(this.loc.uTom, p.tom[0], p.tom[1], p.tom[2])
      gl.uniform1f(this.loc.uPix, Number(p.pixels) || 0)
      gl.uniform1f(this.loc.uNiv, Number(p.niveis) || 0)
      gl.uniform1f(this.loc.uPont, Number(p.pontilhado) || 0)
      gl.uniform1f(this.loc.uPal, Number(p.paleta) || 0)
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buf)
      gl.enableVertexAttribArray(this.aP)
      gl.vertexAttribPointer(this.aP, 2, gl.FLOAT, false, 0, 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      return true
    }
  }
  const PEIXE_GEO = {
    v: [[0, 0, -0.5], [0, 0.22, -0.12], [0.09, 0.01, -0.12], [0, -0.19, -0.12], [-0.09, 0.01, -0.12], [0, 0.15, 0.17], [0.065, 0.01, 0.17], [0, -0.12, 0.17], [-0.065, 0.01, 0.17], [0, 0.01, 0.31], [0, 0.21, 0.5], [0, -0.17, 0.5], [0, 0.02, 0.43], [0, 0.33, 0.04]],
    f: [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 8, 4], [4, 8, 5, 1], [5, 9, 6], [6, 9, 7], [7, 9, 8], [8, 9, 5], [9, 10, 12], [9, 12, 11], [1, 13, 5]],
    ver: 1
  }
  function cardumeState () {
    return { peixes: [], t: 0, ext: [], susto: null, comida: null }
  }
  function cardumeStep (e, st, dt, meio, limite = 200) {
    const c = e.c.cardume
    if (!c) return
    st.t += dt
    const n = Math.max(0, Math.min(limite, Math.round(Number(c.quantidade) || 0)))
    const R = Math.max(0.5, Number(c.raio) || 6)
    const V = Math.max(0.05, Number(c.velocidade) || 1.4)
    const cx = e.x || 0
    const nivel = meio && meio.nivel
    const temAgua = Number.isFinite(nivel)
    const fundo = temAgua ? nivel - Math.max(0.4, Number(c.profundidade) || R * 0.55) : -Infinity
    const teto = temAgua ? nivel - Math.max(0.08, (Number(c.tamanho) || 0.35) * 0.29) : Infinity
    const cy = clamp(e.y || 0, fundo + 0.1, teto - 0.1)
    const cz = e.z || 0
    const P = st.peixes
    while (P.length < n) {
      const a = Math.random() * Math.PI * 2
      const r = R * 0.5 * Math.sqrt(Math.random())
      P.push({ x: cx + Math.cos(a) * r, y: cy + (Math.random() - 0.5) * R * 0.3, z: cz + Math.sin(a) * r, vx: Math.cos(a + 1.6) * V, vy: 0, vz: Math.sin(a + 1.6) * V, fase: Math.random() * 6.28, k: 0.75 + Math.random() * 0.5, cor: Math.random() })
    }
    if (P.length > n) P.length = n
    if (c.on === false || !dt) return
    if (st.susto && st.susto.ate <= st.t) st.susto = null
    if (st.comida && st.comida.ate <= st.t) st.comida = null
    const alarme = st.susto || (meio && meio.jogador)
    const comida = c.seguirComida && st.comida
    const fuga = c.fugir !== false ? Math.max(0, Number(c.distanciaFuga ?? 3)) : 0
    const obstaculos = meio && meio.obstaculos ? meio.obstaculos : []
    const passos = []
    const t = st.t
    const w = 0.13 * V / Math.max(1, R * 0.3)
    const ax = cx + Math.cos(t * w) * R * 0.55
    const ay = cy + Math.sin(t * w * 1.7) * R * 0.12
    const az = cz + Math.sin(t * w) * R * 0.55
    const viz = Math.max(0.8, R * 0.25)
    const cel = p => [Math.floor(p.x / viz), Math.floor(p.y / viz), Math.floor(p.z / viz)]
    const grade = new Map()
    for (const p of P) {
      const k = cel(p).join(',')
      const grupo = grade.get(k)
      if (grupo) grupo.push(p)
      else grade.set(k, [p])
    }
    const sep = Math.max(0.25, (Number(c.tamanho) || 0.35) * 1.4)
    for (const p of P) {
      let sx = 0
      let sy = 0
      let sz = 0
      let ax2 = 0
      let ay2 = 0
      let az2 = 0
      let mx = 0
      let my = 0
      let mz = 0
      let k = 0
      const [gx, gy, gz] = cel(p)
      const vizinhos = []
      for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) {
        const grupo = grade.get([gx + x, gy + y, gz + z].join(','))
        if (grupo) vizinhos.push(...grupo)
      }
      for (const q of vizinhos) {
        if (q === p) continue
        const dx = q.x - p.x
        const dy = q.y - p.y
        const dz = q.z - p.z
        const d2 = dx * dx + dy * dy + dz * dz
        if (d2 > viz * viz) continue
        k++
        mx += q.x
        my += q.y
        mz += q.z
        ax2 += q.vx
        ay2 += q.vy
        az2 += q.vz
        if (d2 < sep * sep) {
          const f = 1 / Math.max(0.05, d2)
          sx -= dx * f
          sy -= dy * f
          sz -= dz * f
        }
      }
      let fx = (ax - p.x) * 0.35
      let fy = (ay - p.y) * 0.5
      let fz = (az - p.z) * 0.35
      if (k) {
        fx += (mx / k - p.x) * 0.6 + (ax2 / k - p.vx) * 0.9 + sx * 0.35
        fy += (my / k - p.y) * 0.6 + (ay2 / k - p.vy) * 0.9 + sy * 0.35
        fz += (mz / k - p.z) * 0.6 + (az2 / k - p.vz) * 0.9 + sz * 0.35
      }
      const dc = Math.hypot(p.x - cx, p.z - cz)
      const borda = R * 0.78
      if (dc > borda) {
        fx += (cx - p.x) / dc * (dc - borda) * 3
        fz += (cz - p.z) / dc * (dc - borda) * 3
      }
      if (temAgua) fy += (clamp(p.y + p.vy * 0.7, fundo + 0.1, teto - 0.1) - p.y) * 2
      let corre = false
      if (alarme && fuga > 0) {
        const dx = p.x - alarme.x
        const dy = p.y - alarme.y
        const dz = p.z - alarme.z
        const d = Math.hypot(dx, dy, dz)
        if (d < fuga) {
          const kf = 8 * V * (1 - d / fuga) / Math.max(0.15, d)
          fx += dx * kf
          fy += dy * kf
          fz += dz * kf
          corre = true
        }
      }
      if (comida && !corre) {
        const dx = comida.x - p.x, dy = comida.y - p.y, dz = comida.z - p.z
        const fc = 4 * V / Math.max(0.6, Math.hypot(dx, dy, dz))
        fx += dx * fc
        fy += dy * fc
        fz += dz * fc
      }
      for (const b of obstaculos) {
        const x = p.x + p.vx * 0.5, y = p.y + p.vy * 0.5, z = p.z + p.vz * 0.5
        let dx = x - clamp(x, b.x[0], b.x[1]), dy = y - clamp(y, b.y[0], b.y[1]), dz = z - clamp(z, b.z[0], b.z[1])
        if (dx === 0 && dy === 0 && dz === 0) {
          const eixos = [[Math.min(x - b.x[0], b.x[1] - x), x < (b.x[0] + b.x[1]) * 0.5 ? -1 : 1],
            [Math.min(y - b.y[0], b.y[1] - y), y < (b.y[0] + b.y[1]) * 0.5 ? -1 : 1],
            [Math.min(z - b.z[0], b.z[1] - z), z < (b.z[0] + b.z[1]) * 0.5 ? -1 : 1]]
          const perto = Math.min(...eixos.map(a => a[0]))
          const eixo = eixos.findIndex(a => a[0] === perto)
          dx = eixo === 0 ? eixos[0][1] * 0.1 : 0
          dy = eixo === 1 ? eixos[1][1] * 0.1 : 0
          dz = eixo === 2 ? eixos[2][1] * 0.1 : 0
        }
        const d = Math.hypot(dx, dy, dz)
        if (d >= viz || d < 0.001) continue
        const fo = 6 * V * (1 - d / viz) / d
        fx += dx * fo
        fy += dy * fo
        fz += dz * fo
      }
      fy += Math.sin(t * 0.7 + p.fase) * 0.3
      let vx = p.vx + fx * dt
      let vy = (p.vy + fy * dt) * Math.max(0, 1 - dt * 1.5)
      let vz = p.vz + fz * dt
      const sp = Math.hypot(vx, vy, vz) || 1
      const cruzeiro = V * p.k * (1 + Math.sin(t * 1.1 + p.fase) * 0.1)
      const alvo = Math.min(cruzeiro * (corre ? 2.4 : 1.35), Math.max(cruzeiro * 0.55, sp))
      vx *= alvo / sp
      vy *= alvo / sp
      vz *= alvo / sp
      let x = p.x + vx * dt
      const y = clamp(p.y + vy * dt, fundo, teto)
      let z = p.z + vz * dt
      const dr = Math.hypot(x - cx, z - cz)
      if (dr > R) {
        const nx = (x - cx) / dr
        const nz = (z - cz) / dr
        const sai = Math.max(0, vx * nx + vz * nz)
        x = cx + nx * R
        z = cz + nz * R
        vx -= nx * sai
        vz -= nz * sai
      }
      if (temAgua && ((y === teto && vy > 0) || (y === fundo && vy < 0))) vy = 0
      passos.push({ x, y, z, vx, vy, vz })
    }
    P.forEach((p, i) => Object.assign(p, passos[i]))
  }
  function cardumeMeio (e, ents, assets) {
    const vivos = ents.filter(a => a !== e && a.active !== false && a._alive !== false && !a.hide && a._L === e._L)
    const nivel = vivos.find(a => a.c.agua && a.c.agua.on !== false)?.y
    const jogador = vivos.find(a => a.c.fps)
    const alcance = Math.max(0.5, Number(e.c.cardume.raio) || 6)
    const obstaculos = vivos.filter(a => a !== jogador && a.solido && a.layer !== 'ui' &&
      (!a.c.mesh || !['plane', 'terreno'].includes(a.c.mesh.shape))).map(a => hitBox(a, true, assets)).filter(b => b &&
      (e.x || 0) >= b.x[0] - alcance && (e.x || 0) <= b.x[1] + alcance &&
      (e.z || 0) >= b.z[0] - alcance && (e.z || 0) <= b.z[1] + alcance)
    return { nivel, jogador, obstaculos }
  }
  function cardumeExtras (e, st) {
    const c = e.c.cardume
    if (!c || !st || c.on === false || e.active === false || e.hide) return []
    const tam = Math.max(0.05, Number(c.tamanho) || 0.35)
    const c1 = c.cor1 || '#ffb347'
    const c2 = c.cor2 || '#7fd4ff'
    const out = st.ext
    st.peixes.forEach((p, i) => {
      let x = out[i]
      if (!x) {
        x = { id: (e.id || 'c') + '#' + i, name: 'peixe', c: { mesh: { shape: c.modelo ? 'model' : 'editavel', model: c.modelo || '', geo: PEIXE_GEO, suave: 'auto', color: c1, estilo: 'suave', toon: false, outline: 0.012, glow: 0.12, sombra: true, molha: false } } }
        out[i] = x
      }
      const m = x.c.mesh
      m.color = p.cor < 0.5 ? c1 : c2
      m.glow = Number(c.brilho) || 0.12
      m.shape = c.modelo ? 'model' : 'editavel'
      m.model = c.modelo || ''
      m.ondulaPeixe = !c.modelo && c.ondular !== false
      const sp = Math.hypot(p.vx, p.vz) || 0.001
      x.x = p.x
      x.y = p.y
      x.z = p.z
      x.ry = Math.atan2(-p.vx, -p.vz) * 180 / Math.PI + Math.sin(st.t * 9 * p.k + p.fase) * 7
      x.rx = Math.atan2(p.vy, sp) * 180 / Math.PI
      x.rz = 0
      x.sx = x.sy = x.sz = tam * 2 * p.k
    })
    out.length = st.peixes.length
    return out
  }
  const CLIMA_TEMPOS = {
    limpo: { nuvens: 0.12, escuro: 0, chuva: 0, raio: 0, neblina: 0, sol: 1, vento: 1 },
    nuvens: { nuvens: 0.38, escuro: 0.1, chuva: 0, raio: 0, neblina: 0.003, sol: 0.9, vento: 1.25 },
    nublado: { nuvens: 0.88, escuro: 0.48, chuva: 0, raio: 0, neblina: 0.009, sol: 0.36, vento: 1.5 },
    chuva: { nuvens: 0.97, escuro: 0.66, chuva: 0.55, raio: 0, neblina: 0.015, sol: 0.2, vento: 1.8 },
    tempestade: { nuvens: 1, escuro: 0.88, chuva: 1, raio: 1, neblina: 0.02, sol: 0.08, vento: 2.7 },
    neblina: { nuvens: 0.6, escuro: 0.25, chuva: 0, raio: 0, neblina: 0.065, sol: 0.45, vento: 0.35 }
  }
  const CLIMA_CHAVES = ['nuvens', 'escuro', 'chuva', 'raio', 'neblina', 'sol', 'vento']
  const CLIMA_PROX = {
    limpo: [['nuvens', 6], ['nublado', 2], ['neblina', 1.5]],
    nuvens: [['limpo', 4], ['nublado', 4], ['chuva', 2]],
    nublado: [['nuvens', 3], ['chuva', 4.5], ['tempestade', 2]],
    chuva: [['nublado', 4.5], ['tempestade', 3], ['nuvens', 2.5]],
    tempestade: [['chuva', 7], ['nublado', 3]],
    neblina: [['limpo', 5], ['nuvens', 5]]
  }
  const CLIMA_CEU = [
    [-0.3, '#02040b', '#0a1020'],
    [-0.1, '#0c1433', '#2a2c52'],
    [-0.02, '#1d2a5c', '#a5566a'],
    [0.03, '#2d417e', '#f0874f'],
    [0.12, '#3a64b2', '#f3bf88'],
    [0.32, '#2f6fd0', '#b9d6f2'],
    [1, '#2a68cc', '#b4d3f2']
  ]
  function climaPermitidos (c) {
    const l = String(c.permitidos || '').split(/[\s,;]+/).map(s => s.trim().toLowerCase()).filter(s => CLIMA_TEMPOS[s])
    return l.length ? l : Object.keys(CLIMA_TEMPOS)
  }
  function climaState () {
    return { h: undefined, tempo: '', mix: null, prox: 0, ch: chuvaState(), pe: null, t: 0, nx: 0, nz: 0, raj: 0, noite: -1, cHora: undefined, cTempo: undefined }
  }
  function climaMix (a, b, k) {
    const o = {}
    for (const n of CLIMA_CHAVES) o[n] = a[n] + (b[n] - a[n]) * k
    return o
  }
  function climaEspera (c) {
    const m = Math.max(0.1, Number(c.mudaCada) || 3) * 60
    return m * (0.55 + Math.random() * 0.9)
  }
  function climaSorteia (atual, c) {
    const ok = climaPermitidos(c)
    const lista = (CLIMA_PROX[atual] || []).filter(x => ok.includes(x[0]) && x[0] !== atual)
    const usa = lista.length ? lista : ok.filter(x => x !== atual).map(x => [x, 1])
    if (!usa.length) return atual
    const tot = usa.reduce((s, x) => s + x[1], 0)
    let r = Math.random() * tot
    for (const x of usa) {
      r -= x[1]
      if (r <= 0) return x[0]
    }
    return usa[usa.length - 1][0]
  }
  function climaNoiteHora (c, h) {
    const ac = c.acende === undefined || c.acende === '' ? 18.5 : Number(c.acende)
    const ap = c.apaga === undefined || c.apaga === '' ? 6 : Number(c.apaga)
    const dentro = ac > ap ? (h >= ac || h < ap) : (h >= ac && h < ap)
    const dist = x => {
      const d = Math.abs(h - x) % 24
      return Math.min(d, 24 - d)
    }
    const borda = Math.min(dist(ac), dist(ap))
    const f = Math.min(1, borda / 0.35)
    return dentro ? 0.5 + 0.5 * f : 0.5 - 0.5 * f
  }
  function climaSol (c, h) {
    const alt = Math.max(5, Math.min(90, Number(c.altura) || 62)) * Math.PI / 180
    const az0 = (c.nascente === undefined ? 90 : Number(c.nascente)) * Math.PI / 180
    const f = (h - 6) / 12
    const el = Math.sin(f * Math.PI) * alt
    const az = az0 + f * Math.PI
    const elL = Math.sin(((h - 18 + 24) % 24) / 12 * Math.PI) * alt * 0.78
    const azL = az0 + ((h - 18 + 24) % 24) / 12 * Math.PI + 0.35
    const vet = (e, a) => [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)]
    return { s: vet(el, az), l: vet(elL, azL), sinS: Math.sin(el), sinL: Math.sin(elL) }
  }
  function climaCor (a, b, k) {
    const x = hexRgb(a)
    const y = hexRgb(b)
    return [x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k, x[2] + (y[2] - x[2]) * k]
  }
  function climaHex (v) {
    const b = n => Math.max(0, Math.min(255, Math.round(n * 255))).toString(16).padStart(2, '0')
    return '#' + b(v[0]) + b(v[1]) + b(v[2])
  }
  function climaCeuBase (s) {
    const K = CLIMA_CEU
    if (s <= K[0][0]) return [hexRgb(K[0][1]), hexRgb(K[0][2])]
    let i = 1
    while (i < K.length) {
      if (s <= K[i][0]) {
        const k = (s - K[i - 1][0]) / (K[i][0] - K[i - 1][0])
        return [climaCor(K[i - 1][1], K[i][1], k), climaCor(K[i - 1][2], K[i][2], k)]
      }
      i++
    }
    return [hexRgb(K[K.length - 1][1]), hexRgb(K[K.length - 1][2])]
  }
  function climaStep (G, e, st, dt) {
    const c = e.c.clima
    if (!c) return
    if (st.h === undefined || st.cHora !== c.hora) {
      st.h = ((Number(c.hora) || 0) % 24 + 24) % 24
      st.cHora = c.hora
    }
    if (!st.mix || st.cTempo !== c.tempo) {
      const t = CLIMA_TEMPOS[c.tempo] ? c.tempo : 'limpo'
      if (!st.mix || st.fixo) st.mix = Object.assign({}, CLIMA_TEMPOS[t])
      st.tempo = t
      st.cTempo = c.tempo
      st.prox = climaEspera(c)
    }
    if (c.on === false) return
    st.t += dt
    const dur = Number(c.duracao) || 0
    if (dur > 0 && !st.parado) st.h = (st.h + dt * 24 / (dur * 60)) % 24
    if (c.muda && !st.fixo) {
      st.prox -= dt
      if (st.prox <= 0) {
        st.tempo = climaSorteia(st.tempo, c)
        st.prox = climaEspera(c)
        if (G && G.emit) G.emit('climaMudou')
      }
    }
    const alvo = CLIMA_TEMPOS[st.tempo] || CLIMA_TEMPOS.limpo
    const tr = Math.max(0.2, c.transicao === undefined || c.transicao === '' ? 25 : Number(c.transicao) || 0.2)
    st.mix = climaMix(st.mix, alvo, Math.min(1, dt * 3 / tr))
    const M = st.mix
    const base = c.vento === undefined ? 0.3 : Number(c.vento) || 0
    const raj = c.rajadas === undefined ? 0.4 : Number(c.rajadas) || 0
    const ondula = Math.sin(st.t * 0.37) * 0.5 + Math.sin(st.t * 0.91 + 1.7) * 0.3 + Math.sin(st.t * 2.3 + 0.4) * 0.2
    st.raj = Math.max(0, Math.min(1.6, base * M.vento * (1 + raj * ondula * 0.9)))
    const dir = ((c.ventoDir === undefined ? 60 : Number(c.ventoDir)) + Math.sin(st.t * 0.13) * 12) * Math.PI / 180
    st.vx = Math.sin(dir)
    st.vz = Math.cos(dir)
    const vn = 0.002 + st.raj * 0.012
    st.nx += st.vx * vn * dt
    st.nz += st.vz * vn * dt
    const n = climaNoiteHora(c, st.h)
    const noite = Math.max(n, Math.max(0, Math.min(1, (M.escuro - 0.55) * 2.2)))
    if (st.noite >= 0 && G && G.emit) {
      if (st.noite < 0.5 && noite >= 0.5) {
        G.emit('anoiteceu')
        if (c.aoAnoitecer) G.emit(String(c.aoAnoitecer))
      }
      if (st.noite >= 0.5 && noite < 0.5) {
        G.emit('amanheceu')
        if (c.aoAmanhecer) G.emit(String(c.aoAmanhecer))
      }
    }
    st.noite = noite
    if (c.chuva === false) {
      st.cfg = null
      return
    }
    const cfg = st.cfg || (st.cfg = { modo: 'mundo', velocidade: 1, tamanho: 1, cor: '#c8dcff', opacidade: 0.5, respingos: true, relampagoForca: 0.85, relampagoCor: '#dfe8ff', molhar: 0.85, pocas: 0.55, secar: 60, raio: 14, comecaMolhado: (CLIMA_TEMPOS[st.tempo] || {}).chuva > 0.3 })
    cfg.on = M.chuva > 0.03
    cfg.intensidade = Math.min(1, M.chuva)
    cfg.vento = Math.max(-40, Math.min(40, st.vx * st.raj * 30))
    cfg.relampago = M.raio > 0.5
    cfg.relampagoCada = Math.max(1, Number(c.raios) || 7)
    cfg.trovao = c.trovao || ''
    const pe = st.pe || (st.pe = { id: (e.id || 'clima') + '#chuva', name: 'Chuva do clima', c: { chuva: cfg }, active: true })
    pe._L = e._L
    pe.c.chuva = cfg
    if (st.fixo) {
      st.ch.molhado = cfg.on ? 1 : 0
      st.ch.pingos = cfg.on ? Math.min(1, 0.35 + 0.65 * cfg.intensidade) : 0
    }
    chuvaStep(G, pe, st.ch, dt)
  }
  function climaOp (e, st, t) {
    const c = e && e.c.clima
    if (!c || !st || !st.mix || c.on === false || e.active === false) return null
    const M = st.mix
    const S = climaSol(c, st.h)
    const dia = Math.max(0, Math.min(1, (S.sinS + 0.05) / 0.2))
    const ceu = climaCeuBase(S.sinS)
    let top = ceu[0]
    let hor = ceu[1]
    const cob = Math.max(0, Math.min(1, M.nuvens * (c.nuvens === undefined ? 1 : Number(c.nuvens))))
    const cinza = 0.06 + 0.94 * dia
    const esc = 1 - 0.62 * M.escuro
    const gT = [0.47 * cinza * esc, 0.52 * cinza * esc, 0.58 * cinza * esc]
    const gH = [0.66 * cinza * esc, 0.69 * cinza * esc, 0.73 * cinza * esc]
    const ov = Math.max(0, Math.min(0.92, (cob - 0.35) * 1.5)) * Math.max(0.4, M.escuro + 0.3)
    top = top.map((v, i) => v + (gT[i] - v) * ov)
    hor = hor.map((v, i) => v + (gH[i] - v) * ov)
    const fl = st.ch && st.ch.fl > 0 ? st.ch.fl : 0
    const solK = Math.max(0, Math.min(1, (S.sinS + 0.02) / 0.22)) * M.sol
    const quente = Math.max(0, Math.min(1, (S.sinS - 0.02) / 0.3))
    const solCor = climaCor('#ff9a55', '#fff2df', quente)
    const lua = c.estrelas !== false
    const luaK = lua ? Math.max(0, Math.min(1, (S.sinL + 0.02) / 0.15)) * (1 - dia) * (1 - 0.8 * M.escuro) : 0
    const usaSol = S.sinS > -0.03 || luaK <= 0.001
    let v = usaSol ? S.s : S.l
    if (v[1] < 0.11) {
      const hv = Math.hypot(v[0], v[2]) || 1
      const yy = 0.11
      const k2 = Math.sqrt(1 - yy * yy) / hv
      v = [v[0] * k2, yy, v[2] * k2]
    }
    const luzN = c.luzNoite === undefined ? 0.22 : Number(c.luzNoite) || 0
    const sol = usaSol ? { dir: [-v[0], -v[1], -v[2]], cor: solCor, forca: solK } : { dir: [-v[0], -v[1], -v[2]], cor: hexRgb('#9db2ff'), forca: luzN * 1.6 * luaK }
    const ambD = [hor[0] * 0.46 + top[0] * 0.2, hor[1] * 0.46 + top[1] * 0.2, hor[2] * 0.46 + top[2] * 0.22]
    const ambN = [0.035 + luzN * 0.07, 0.045 + luzN * 0.08, 0.08 + luzN * 0.13]
    const diaA = Math.max(0, Math.min(1, (S.sinS + 0.12) / 0.3))
    let amb = ambN.map((x, i) => x + (ambD[i] - x) * diaA).map(x => x * (1 - 0.35 * M.escuro))
    const ak = c.ambiente === undefined || c.ambiente === '' ? 1 : Math.max(0, Number(c.ambiente) || 0)
    const at = c.ambienteCor && c.ambienteCor !== '#ffffff' ? hexRgb(c.ambienteCor) : [1, 1, 1]
    amb = amb.map((x, i) => x * ak * at[i] + [0.55, 0.6, 0.75][i] * fl * 0.9)
    const neb = (c.neblina === undefined ? 1 : Number(c.neblina)) * M.neblina
    const hz = hor.map(x => x + fl * 0.35)
    const vis = S.sinS > -0.03 ? Math.max(0, 1 - cob * 0.92) : Math.max(0, 1 - cob * 0.85)
    const sunC = usaSol ? solCor.map(x => x * Math.max(0.15, M.sol) * Math.min(1, dia * 1.4)) : [0.78, 0.82, 0.95].map(x => x * luaK)
    const est = lua ? (1 - dia) * Math.max(0, 1 - cob * 1.15) : 0
    const nL = usaSol ? [0.72 + 0.28 * quente, 0.68 + 0.3 * quente, 0.66 + 0.32 * quente].map(x => x * (0.1 + 0.9 * dia) * (1 - 0.55 * M.escuro)) : [0.16, 0.18, 0.26].map(x => x * (0.4 + luzN))
    const nS = nL.map((x, i) => x * (0.8 - 0.45 * M.escuro) + [0.02, 0.025, 0.04][i])
    const nLf = nL.map(x => x + fl * 0.9)
    const nSf = nS.map(x => x + fl * 0.5)
    const sombra = Math.max(0, Math.min(1, 1 - M.escuro * 0.9)) * (S.sinS > -0.03 ? 1 : 0.6)
    return {
      sol: Object.assign(sol, { sombra }),
      cena: { ceu: 'clima', ambient: climaHex(amb), fogColor: climaHex(hz), bg: climaHex(hz) },
      neblina: neb,
      ceu: { top: top.map(x => x + fl * 0.25), hor: hz, bot: hor.map(x => x * 0.55), sunC, k: [1.1 * vis + 0.15, vis > 0.15 ? Math.min(1, vis * 1.2) : 0, est], nuv: [cob, M.escuro, st.nx, st.nz], nuvL: nLf, nuvS: nSf },
      noite: st.noite < 0 ? climaNoiteHora(c, st.h) : st.noite,
      vento: [st.vx || 0, st.vz || 0, st.raj || 0, st.t],
      fl,
      hora: st.h,
      tempo: st.tempo
    }
  }
  function climaHoraTxt (h) {
    const hh = Math.floor(((h % 24) + 24) % 24)
    const mm = Math.floor((h - Math.floor(h)) * 60)
    return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0')
  }
  function geraRnd (semente) {
    let a = (Math.floor(Math.abs(Number(semente) || 0)) * 2654435761 + 1013904223) >>> 0
    return () => {
      a = (a + 0x6D2B79F5) >>> 0
      let t = a
      t = Math.imul(t ^ (t >>> 15), t | 1)
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }
  const GERA_FACHADA = {
    moderna: { parede: [150, 152, 156], vidro: [[38, 48, 60], [70, 88, 108]], borda: 5, topo: 12, base: 16, faixa: [118, 120, 126], baias: 12, andares: 8 },
    vidro: { parede: [54, 70, 88], vidro: [[30, 50, 74], [92, 128, 160]], borda: 1, topo: 4, base: 6, faixa: [40, 52, 64], baias: 12, andares: 8 },
    tijolo: { parede: [146, 78, 58], vidro: [[34, 38, 44], [66, 74, 84]], borda: 10, topo: 14, base: 20, faixa: [210, 200, 186], baias: 10, andares: 8 }
  }
  function geraFachada (estilo, variante, acesas) {
    const F = GERA_FACHADA[estilo] || GERA_FACHADA.moderna
    const N = 512
    const cv = document.createElement('canvas')
    cv.width = N
    cv.height = N
    const g = cv.getContext('2d')
    const im = g.createImageData(N, N)
    const d = im.data
    const rnd = geraRnd(variante * 977 + estilo.length * 31 + 5)
    const bw = N / F.baias
    const bh = N / F.andares
    const acesa = []
    let j = 0
    while (j < F.andares) {
      let i = 0
      while (i < F.baias) {
        acesa.push(rnd() < acesas ? 0.55 + rnd() * 0.45 : 0)
        i++
      }
      j++
    }
    const tom = acesa.map(() => rnd())
    let k = 0
    while (k < N * N) {
      const x = k % N
      const y = Math.floor(k / N)
      const bi = Math.floor(x / bw)
      const bj = Math.floor(y / bh)
      const lx = x - bi * bw
      const ly = y - bj * bh
      const id = bj * F.baias + bi
      const ruido = (rnd() - 0.5) * 10
      let r = F.parede[0] + ruido
      let gg = F.parede[1] + ruido
      let b = F.parede[2] + ruido
      let a = 255
      if (estilo === 'tijolo') {
        const fila = Math.floor(y / 6)
        const ox = fila % 2 ? 6 : 0
        if (y % 6 === 0 || (x + ox) % 12 === 0) {
          r = 178 + ruido
          gg = 168 + ruido
          b = 156 + ruido
        }
      }
      const naJanela = lx >= F.borda && lx < bw - F.borda && ly >= F.topo && ly < bh - F.base
      if (ly >= bh - F.base && ly < bh - F.base + 3 && estilo !== 'vidro') {
        r = F.faixa[0]
        gg = F.faixa[1]
        b = F.faixa[2]
      }
      if (naJanela) {
        const v = (ly - F.topo) / (bh - F.topo - F.base)
        const c0 = F.vidro[0]
        const c1 = F.vidro[1]
        const ref = Math.max(0, Math.min(1, 1 - v * 1.1 + tom[id] * 0.25))
        r = c0[0] + (c1[0] - c0[0]) * ref
        gg = c0[1] + (c1[1] - c0[1]) * ref
        b = c0[2] + (c1[2] - c0[2]) * ref
        const mx = Math.floor(bw / 2)
        if (estilo === 'tijolo' && Math.abs(lx - mx) < 1.5) {
          r = F.faixa[0] * 0.7
          gg = F.faixa[1] * 0.7
          b = F.faixa[2] * 0.7
        } else if (acesa[id] > 0) {
          const cx = Math.abs((lx - F.borda) / (bw - F.borda * 2) - 0.5) * 2
          const forma = 0.72 + 0.28 * (1 - cx * cx) * (0.6 + 0.4 * v)
          a = Math.round(255 * (1 - 0.4 * acesa[id] * forma))
        }
        if (estilo === 'tijolo' && (lx === F.borda || lx === bw - F.borda - 1 || ly === F.topo)) {
          r = 232
          gg = 226
          b = 214
          a = 255
        }
      }
      d[k * 4] = Math.max(0, Math.min(255, r))
      d[k * 4 + 1] = Math.max(0, Math.min(255, gg))
      d[k * 4 + 2] = Math.max(0, Math.min(255, b))
      d[k * 4 + 3] = a
      k++
    }
    g.putImageData(im, 0, 0)
    return cv
  }
  function geraPiso (tipo) {
    const N = 256
    const cv = document.createElement('canvas')
    cv.width = N
    cv.height = N
    const g = cv.getContext('2d')
    const im = g.createImageData(N, N)
    const d = im.data
    const rnd = geraRnd(tipo === 'asfalto' ? 11 : tipo === 'grama' ? 23 : 17)
    let k = 0
    while (k < N * N) {
      const x = k % N
      const y = Math.floor(k / N)
      const n = rnd()
      let c
      if (tipo === 'asfalto') {
        const v = 44 + (n - 0.5) * 22 + (n > 0.985 ? 30 : 0)
        c = [v, v + 1, v + 4]
      } else if (tipo === 'grama') {
        const v = (n - 0.5) * 34
        c = [70 + v * 0.6, 112 + v, 52 + v * 0.4]
      } else {
        const junta = x % 64 < 2 || y % 64 < 2
        const v = 150 + (n - 0.5) * 16 - (junta ? 38 : 0)
        c = [v, v - 3, v - 8]
      }
      d[k * 4] = c[0]
      d[k * 4 + 1] = c[1]
      d[k * 4 + 2] = c[2]
      d[k * 4 + 3] = 255
      k++
    }
    g.putImageData(im, 0, 0)
    return cv
  }
  function geraPedraGeo (rnd, achata) {
    const v = []
    const f = []
    const NA = 9
    const NB = 12
    const bumps = [0, 1, 2, 3, 4, 5].map(() => [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1, 0.1 + rnd() * 0.22])
    let a = 0
    while (a <= NA) {
      let b = 0
      while (b < NB) {
        const th = a / NA * Math.PI
        const ph = b / NB * Math.PI * 2
        const dd = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]
        let r = 0.5
        for (const bp of bumps) r += Math.max(0, dd[0] * bp[0] + dd[1] * bp[1] + dd[2] * bp[2]) * bp[3] * 0.5
        r += (rnd() - 0.5) * 0.05
        v.push([dd[0] * r, Math.max(dd[1] * r * achata, -0.12), dd[2] * r])
        b++
      }
      a++
    }
    a = 0
    while (a < NA) {
      let b = 0
      while (b < NB) {
        const i0 = a * NB + b
        const i1 = a * NB + (b + 1) % NB
        const i2 = (a + 1) * NB + (b + 1) % NB
        const i3 = (a + 1) * NB + b
        f.push([i0, i1, i2, i3])
        b++
      }
      a++
    }
    return { v, f, ver: 1 }
  }
  function geraQuad (v, f, x0, z0, x1, z1, y) {
    const n = v.length
    v.push([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0])
    f.push([n, n + 1, n + 2, n + 3])
  }
  const GERA_CORES = {
    folhas: ['#3f6b35', '#4f7d3a', '#36603a', '#5b8a40', '#2f5a36'],
    pinheiro: ['#2a5233', '#2f5d38', '#24492f', '#33603c'],
    outono: ['#c9792f', '#d9a441', '#a8452c', '#b86a2a', '#8f6a2a'],
    carros: ['#b3202a', '#1f4f9c', '#e8e8e8', '#1b1b1d', '#c2c5ca', '#2f7d4f', '#d9a520', '#5a2a7a', '#7a8088'],
    tronco: '#5a3d28'
  }
  function geraMalha (shape, color, o) {
    return Object.assign(newComp('mesh'), { shape, color, estilo: 'suave', toon: false, outline: 0 }, o || {})
  }
  function geraArvore (H, rnd, x, y, z, s, especie, bal, pai, solidos) {
    const sp = especie === 'mista' ? (rnd() < 0.45 ? 'pinheiro' : 'folhosa') : especie
    const t = H.ent('Árvore', { x, y: y + 1.3 * s, z, sx: 0.32 * s, sy: 2.6 * s, sz: 0.32 * s, ry: rnd() * 360, solido: !!solidos }, { mesh: geraMalha('cylinder', GERA_CORES.tronco, { estilo: 'realista', rugoso: 0.9 }) }, pai)
    if (sp === 'pinheiro') {
      const cor = GERA_CORES.pinheiro[Math.floor(rnd() * GERA_CORES.pinheiro.length)]
      H.ent('Copa', { x, y: y + 4.4 * s, z, sx: 3.2 * s, sy: 5.6 * s, sz: 3.2 * s, ry: rnd() * 360 }, { mesh: geraMalha('cone', cor, { balanco: bal, estilo: 'realista', rugoso: 0.85 }) }, t)
    } else {
      const lista = sp === 'seca' ? GERA_CORES.outono : GERA_CORES.folhas
      const cor = lista[Math.floor(rnd() * lista.length)]
      const k = 0.85 + rnd() * 0.3
      H.ent('Copa', { x, y: y + 4.1 * s, z, sx: 3.6 * s * k, sy: 3.3 * s, sz: 3.6 * s * (1.15 - k * 0.3), ry: rnd() * 360 }, { mesh: geraMalha('sphere', cor, { balanco: bal, estilo: 'realista', rugoso: 0.85 }) }, t)
    }
    return t
  }
  function geraPedra (H, rnd, c, x, y, z, s, pai) {
    const base = hexRgb(c.cor || '#7d7870')
    const k = 0.85 + rnd() * 0.3
    const cor = climaHex(base.map(v => v * k))
    const geo = geraPedraGeo(rnd, Number(c.achatar) || 0.65)
    return H.ent('Pedra', { x, y: y + s * 0.18, z, sx: s * (0.8 + rnd() * 0.5), sy: s, sz: s * (0.8 + rnd() * 0.5), ry: rnd() * 360, rx: (rnd() - 0.5) * 10, solido: c.solidos !== false }, { mesh: geraMalha('editavel', cor, { geo, suave: 'tudo', estilo: 'realista', rugoso: 0.92, colisao: 'bloco' }) }, pai)
  }
  function geraEspalha (rnd, n, R, minD, tenta) {
    const pts = []
    let t = 0
    const lim = n * (tenta || 30)
    while (pts.length < n && t < lim) {
      t++
      const a = rnd() * Math.PI * 2
      const r = R * Math.sqrt(rnd())
      const p = [Math.cos(a) * r, Math.sin(a) * r]
      if (pts.every(q => (q[0] - p[0]) * (q[0] - p[0]) + (q[1] - p[1]) * (q[1] - p[1]) >= minD * minD)) pts.push(p)
    }
    return pts
  }
  function geraFloresta (c, H, o) {
    const rnd = geraRnd(c.semente)
    const n = Math.max(1, Math.min(2000, Math.round(Number(c.quantidade) || 90)))
    const R = Math.max(2, Number(c.raio) || 40)
    const mn = Math.max(0.1, Number(c.tamMin) || 0.8)
    const mx = Math.max(mn, Number(c.tamMax) || 1.7)
    const pts = geraEspalha(rnd, n, R, Math.max(0.5, Number(c.espaco) || 3))
    const bal = c.balanco === undefined ? 0.14 : Number(c.balanco) || 0
    const pasta = H.pasta('Árvores', o.pai)
    for (const p of pts) geraArvore(H, rnd, o.x + p[0], o.y, o.z + p[1], mn + (mx - mn) * Math.pow(rnd(), 1.3), c.especie || 'mista', bal, pasta, c.solidos !== false)
    if (c.pedras !== false) {
      const pp = H.pasta('Pedras', o.pai)
      for (const p of geraEspalha(rnd, Math.max(2, Math.round(pts.length * 0.12)), R, 2)) geraPedra(H, rnd, c, o.x + p[0], o.y, o.z + p[1], 0.6 + rnd() * 1.6, pp)
    }
    return pts.length
  }
  function geraRochas (c, H, o) {
    const rnd = geraRnd(c.semente)
    const n = Math.max(1, Math.min(600, Math.round(Number(c.quantidade) || 30)))
    const R = Math.max(1, Number(c.raio) || 20)
    const mn = Math.max(0.1, Number(c.tamMin) || 0.8)
    const mx = Math.max(mn, Number(c.tamMax) || 1.7)
    const pts = geraEspalha(rnd, n, R, Math.max(0.3, Number(c.espaco) || 1.5))
    for (const p of pts) geraPedra(H, rnd, c, o.x + p[0], o.y, o.z + p[1], (mn + (mx - mn) * Math.pow(rnd(), 1.8)) * 1.6, o.pai)
    return pts.length
  }
  function geraCidade (c, H, o) {
    const rnd = geraRnd(c.semente)
    const N = Math.max(1, Math.min(12, Math.round(Number(c.quarteiroes) || 5)))
    const Q = Math.max(10, Number(c.quadra) || 28)
    const RW = Math.max(4, Number(c.rua) || 10)
    const T = N * Q + (N + 1) * RW
    const h0 = -T / 2
    const hMin = Math.max(3, Number(c.alturaMin) || 8)
    const hMax = Math.max(hMin, Number(c.alturaMax) || 70)
    const centro = c.centro === undefined ? 0.7 : Number(c.centro) || 0
    const dens = c.densidade === undefined ? 0.85 : Number(c.densidade) || 0
    const parques = c.parques === undefined ? 0.12 : Number(c.parques) || 0
    const acesas = c.janelasAcesas === undefined ? 0.4 : Number(c.janelasAcesas) || 0
    const bal = c.balanco === undefined ? 0.14 : Number(c.balanco) || 0
    const sol = c.solidos !== false
    const CAL = 0.25
    const PASSEIO = 3
    const ANDAR = 3.2
    const X = o.x
    const Y = o.y
    const Z = o.z
    const tAsf = H.tex('asfalto', 'Asfalto (cidade)', () => geraPiso('asfalto'))
    const tCal = H.tex('calcada', 'Calçada (cidade)', () => geraPiso('calcada'))
    const tGra = H.tex('grama', 'Grama (cidade)', () => geraPiso('grama'))
    const fach = {}
    const fachada = (est, v) => {
      const k = est + v + ':' + Math.round(acesas * 20)
      if (!fach[k]) fach[k] = H.tex('fachada:' + k, 'Fachada ' + est + ' ' + (v + 1) + ' (cidade)', () => geraFachada(est, v, acesas))
      return fach[k]
    }
    const pRuas = H.pasta('Ruas', o.pai)
    const pPred = H.pasta('Prédios', o.pai)
    const pPost = c.postes !== false ? H.pasta('Postes', o.pai) : null
    const pArv = c.arvores !== false ? H.pasta('Árvores', o.pai) : null
    const pCar = c.carros !== false ? H.pasta('Carros', o.pai) : null
    H.ent('Asfalto', { x: X, y: Y - 0.07, z: Z, sx: T + RW * 2, sy: 0.2, sz: T + RW * 2, solido: sol }, { mesh: geraMalha('cube', '#ffffff', { tex: tAsf, texModo: 'mundo', texTam: 7, estilo: 'realista', rugoso: 0.82, colisao: 'bloco' }) }, pRuas)
    const lv = []
    const lf = []
    const faixa = (x0, z0, x1, z1) => geraQuad(lv, lf, x0 - X, z0 - Z, x1 - X, z1 - Z, 0.045)
    const passo = Q + RW
    const rc = m => h0 + RW / 2 + m * passo
    let m = 0
    while (m <= N) {
      let n = 0
      while (n < N) {
        const a = rc(n) + RW / 2
        const b = rc(n + 1) - RW / 2
        let t = a + 3.6
        while (t + 2.6 <= b - 3.6) {
          faixa(X + rc(m) - 0.09, Z + t, X + rc(m) + 0.09, Z + t + 2.6)
          faixa(X + t, Z + rc(m) - 0.09, X + t + 2.6, Z + rc(m) + 0.09)
          t += 5.2
        }
        let s = 0
        while (s < 6) {
          const off = rc(m) - RW * 0.42 + s * RW * 0.155
          faixa(X + off, Z + a + 0.4, X + off + RW * 0.075, Z + a + 2.8)
          faixa(X + off, Z + b - 2.8, X + off + RW * 0.075, Z + b - 0.4)
          faixa(X + a + 0.4, Z + off, X + a + 2.8, Z + off + RW * 0.075)
          faixa(X + b - 2.8, Z + off, X + b - 0.4, Z + off + RW * 0.075)
          s++
        }
        n++
      }
      m++
    }
    H.ent('Faixas', { x: X, y: Y, z: Z }, { mesh: geraMalha('editavel', '#e9e7df', { geo: { v: lv, f: lf, ver: 1 }, suave: 'facetado', estilo: 'realista', rugoso: 0.7, sombra: false }) }, pRuas)
    const maxD = Math.hypot(T / 2, T / 2) || 1
    const estilos = ['moderna', 'moderna', 'vidro', 'tijolo']
    let predios = 0
    let bj = 0
    while (bj < N) {
      let bi = 0
      while (bi < N) {
        const x0 = X + h0 + RW + bi * (Q + RW)
        const z0 = Z + h0 + RW + bj * (Q + RW)
        const cx = x0 + Q / 2
        const cz = z0 + Q / 2
        H.ent('Calçada', { x: cx, y: Y + CAL / 2, z: cz, sx: Q, sy: CAL, sz: Q, solido: sol }, { mesh: geraMalha('cube', '#ffffff', { tex: tCal, texModo: 'mundo', texTam: 4, estilo: 'realista', rugoso: 0.85, colisao: 'bloco' }) }, pRuas)
        const cf = 1 - Math.hypot(cx - X, cz - Z) / maxD
        const praca = rnd() < parques
        if (praca) {
          H.ent('Praça', { x: cx, y: Y + CAL + 0.08, z: cz, sx: Q - PASSEIO * 2, sy: 0.16, sz: Q - PASSEIO * 2 }, { mesh: geraMalha('cube', '#ffffff', { tex: tGra, texModo: 'mundo', texTam: 5, estilo: 'realista', rugoso: 0.95, colisao: 'bloco' }) }, pRuas)
          if (pArv) {
            for (const p of geraEspalha(rnd, 7, Q / 2 - PASSEIO - 2, 4.5)) geraArvore(H, rnd, cx + p[0], Y + CAL + 0.16, cz + p[1], 0.9 + rnd() * 0.5, 'folhosa', bal, pArv, sol)
          }
        } else {
          const nx = rnd() < 0.5 ? 2 : 3
          const nz = rnd() < 0.5 ? 2 : 3
          const lw = (Q - PASSEIO * 2) / nx
          const ld = (Q - PASSEIO * 2) / nz
          let li = 0
          while (li < nx) {
            let lj = 0
            while (lj < nz) {
              if (rnd() < dens) {
                const est = c.estilo && c.estilo !== 'mista' ? c.estilo : estilos[Math.floor(rnd() * estilos.length)]
                const mg = 0.35 + rnd() * 0.9
                const w = lw - mg * 2
                const d = ld - (0.35 + rnd() * 0.9) * 2
                const px = x0 + PASSEIO + lw * (li + 0.5) + (rnd() - 0.5) * mg * 0.5
                const pz = z0 + PASSEIO + ld * (lj + 0.5) + (rnd() - 0.5) * mg * 0.5
                const alvo = (1 - centro) + centro * Math.min(1, cf * 1.35)
                let h = hMin + (hMax - hMin) * Math.pow(rnd(), 1.5) * alvo
                if (est === 'tijolo') h = Math.min(h, Math.max(hMin, 26))
                h = Math.max(ANDAR * 2, Math.round(h / ANDAR) * ANDAR)
                const v = Math.floor(rnd() * 2)
                const tons = ['#ffffff', '#f3eee6', '#e8edf3', '#f6ece2', '#eef0f2']
                const tom = tons[Math.floor(rnd() * tons.length)]
                const b = H.ent('Prédio', { x: px, y: Y + CAL + h / 2, z: pz, sx: w, sy: h, sz: d, solido: sol }, { mesh: geraMalha('cube', tom, { tex: fachada(est, v), texAlfa: 'luz', texModo: 'mundo', texTam: ANDAR * 8, estilo: 'realista', rugoso: est === 'vidro' ? 0.22 : 0.6, metal: est === 'vidro' ? 0.25 : 0.05, glow: 1, brilhoNoite: true, luzCor: rnd() < 0.75 ? '#ffcf86' : '#b8cde6', colisao: 'bloco' }) }, pPred)
                predios++
                const topo = Y + CAL + h
                H.ent('Telhado', { x: px, y: topo + 0.25, z: pz, sx: w + 0.5, sy: 0.5, sz: d + 0.5 }, { mesh: geraMalha('cube', est === 'tijolo' ? '#5d4038' : '#55585e', { estilo: 'realista', rugoso: 0.8 }) }, b)
                if (h > 34 && rnd() < 0.55) {
                  const th = Math.round(h * (0.18 + rnd() * 0.2) / ANDAR) * ANDAR
                  const tw = b.c.mesh
                  const tor = H.ent('Torre', { x: px, y: topo + 0.5 + th / 2, z: pz, sx: w * 0.6, sy: th, sz: d * 0.6, solido: sol }, { mesh: geraMalha('cube', tom, { tex: tw.tex, texAlfa: 'luz', texModo: 'mundo', texTam: ANDAR * 8, estilo: 'realista', rugoso: tw.rugoso, metal: tw.metal, glow: 1, brilhoNoite: true, luzCor: tw.luzCor, colisao: 'bloco' }) }, b)
                  H.ent('Telhado', { x: px, y: topo + 0.5 + th + 0.2, z: pz, sx: w * 0.6 + 0.4, sy: 0.4, sz: d * 0.6 + 0.4 }, { mesh: geraMalha('cube', '#55585e', { estilo: 'realista', rugoso: 0.8 }) }, tor)
                  if (rnd() < 0.7) {
                    const at = topo + 0.5 + th + 0.4
                    const an = H.ent('Antena', { x: px, y: at + 3, z: pz, sx: 0.16, sy: 6, sz: 0.16 }, { mesh: geraMalha('cylinder', '#8a8e94', { estilo: 'realista', metal: 0.7, rugoso: 0.4 }) }, tor)
                    H.ent('Luz da antena', { x: px, y: at + 6.1, z: pz, sx: 0.45, sy: 0.45, sz: 0.45 }, { mesh: geraMalha('sphere', '#ff3b30', { glow: 1, brilhoNoite: true, sombra: false, molha: false }) }, an)
                  }
                } else if (est === 'tijolo' && rnd() < 0.5) {
                  H.ent('Caixa d\'água', { x: px + w * 0.2, y: topo + 1.7, z: pz - d * 0.2, sx: 2.2, sy: 2.4, sz: 2.2 }, { mesh: geraMalha('cylinder', '#6b4a35', { estilo: 'realista', rugoso: 0.85 }) }, b)
                }
              }
              lj++
            }
            li++
          }
          if (pArv) {
            for (const [ax, az, dx, dz] of [[x0 + 1.2, z0 + 6, 0, 1], [x0 + Q - 1.2, z0 + 6, 0, 1], [x0 + 6, z0 + 1.2, 1, 0], [x0 + 6, z0 + Q - 1.2, 1, 0]]) {
              let t = 0
              while (t <= Q - 12) {
                if (rnd() < 0.55) geraArvore(H, rnd, ax + dx * t, Y + CAL, az + dz * t, 0.55 + rnd() * 0.3, rnd() < 0.15 ? 'seca' : 'folhosa', bal, pArv, sol)
                t += 9 + rnd() * 4
              }
            }
          }
        }
        if (pPost) {
          for (const [lx, lz] of [[x0 + 0.7, z0 + 0.7], [x0 + Q - 0.7, z0 + 0.7], [x0 + 0.7, z0 + Q - 0.7], [x0 + Q - 0.7, z0 + Q - 0.7]]) {
            const po = H.ent('Poste', { x: lx, y: Y + CAL + 3.2, z: lz, sx: 0.2, sy: 6.4, sz: 0.2 }, { mesh: geraMalha('cylinder', '#3b3f45', { estilo: 'realista', metal: 0.6, rugoso: 0.45 }), light: Object.assign(newComp('light'), { tipo: 'ponto', color: '#ffc982', power: 2.4, range: 15, alto: 3.1, sombra: false, acendeNoite: true }) }, pPost)
            H.ent('Lâmpada', { x: lx, y: Y + CAL + 6.5, z: lz, sx: 0.8, sy: 0.32, sz: 0.8 }, { mesh: geraMalha('sphere', '#fff2cf', { glow: 1, brilhoNoite: true, sombra: false, molha: false }) }, po)
          }
        }
        if (pCar) {
          for (const [ax, az, dx, dz, ry] of [[x0 - 1.4, z0 + 4, 0, 1, 0], [x0 + Q + 1.4, z0 + 4, 0, 1, 180], [x0 + 4, z0 - 1.4, 1, 0, 90], [x0 + 4, z0 + Q + 1.4, 1, 0, 270]]) {
            let t = 0
            while (t <= Q - 8) {
              if (rnd() < 0.28) {
                const cor = GERA_CORES.carros[Math.floor(rnd() * GERA_CORES.carros.length)]
                const cxr = ax + dx * t
                const czr = az + dz * t
                const car = H.ent('Carro', { x: cxr, y: Y + 0.62, z: czr, sx: 1.9, sy: 0.75, sz: 4.3, ry: ry + (rnd() - 0.5) * 4, solido: sol }, { mesh: geraMalha('cube', cor, { arred: 0.18, estilo: 'realista', metal: 0.55, rugoso: 0.32, colisao: 'bloco' }) }, pCar)
                const rr = (ry + 0) * Math.PI / 180
                const ox = -Math.sin(rr) * 0.25
                const oz = -Math.cos(rr) * 0.25
                H.ent('Cabine', { x: cxr + ox, y: Y + 1.22, z: czr + oz, sx: 1.68, sy: 0.6, sz: 2.2, ry: car.ry }, { mesh: geraMalha('cube', '#1c2430', { arred: 0.14, estilo: 'realista', metal: 0.2, rugoso: 0.08 }) }, car)
                for (const s of [-1, 1]) H.ent('Rodas', { x: cxr + Math.sin(rr) * 1.35 * s, y: Y + 0.36, z: czr + Math.cos(rr) * 1.35 * s, sx: 0.66, sy: 2.02, sz: 0.66, ry: car.ry, rz: 90 }, { mesh: geraMalha('cylinder', '#141414', { estilo: 'realista', rugoso: 0.9 }) }, car)
              }
              t += 6
            }
          }
        }
        bi++
      }
      bj++
    }
    return predios
  }
  function geraRodar (c, H, o) {
    if (c.tipo === 'floresta') return geraFloresta(c, H, o)
    if (c.tipo === 'rochas') return geraRochas(c, H, o)
    return geraCidade(c, H, o)
  }
  function navCaixa (e, assets) {
    const hb = hitBox(e, true, assets)
    const cx = (hb.x[0] + hb.x[1]) / 2
    const cz = (hb.z[0] + hb.z[1]) / 2
    const hw = (hb.x[1] - hb.x[0]) / 2
    const hd = (hb.z[1] - hb.z[0]) / 2
    const a = (e.ry || 0) * Math.PI / 180
    const ca = Math.abs(Math.cos(a))
    const sa = Math.abs(Math.sin(a))
    const rw = ca * hw + sa * hd
    const rd = sa * hw + ca * hd
    return { x0: cx - rw, x1: cx + rw, z0: cz - rd, z1: cz + rd, y0: hb.y[0], y1: hb.y[1] }
  }
  function navObstaculo (e) {
    if (e.active === false || e._alive === false || e.layer === 'ui') return false
    const m = e.c.mesh
    if (m && m.colisao === 'nenhuma') return false
    if (m && m.shape === 'terreno') return false
    if (e.c.navegar || e.c.fps) return false
    const b = e.c.body
    if (b && b.kind === 'dyn') return false
    if (b && b.kind === 'trigger') return false
    return e.solido === true || (!!b && b.kind === 'static')
  }
  function navPes (e, assets) {
    if (e.c.mesh || e.c.body) return hitBox(e, true, assets).y[0]
    return e.y || 0
  }
  const NAV_WORKER_MIN = 16384
  function navGrade (ents, assets, y0, raio, cel, extra) {
    const obs = []
    for (const e of ents) {
      if (!navObstaculo(e)) continue
      const b = navCaixa(e, assets)
      if (b.y1 < y0 + 0.4 || b.y0 > y0 + 1.75) continue
      obs.push(b)
    }
    let x0 = Infinity
    let x1 = -Infinity
    let z0 = Infinity
    let z1 = -Infinity
    for (const b of obs) {
      x0 = Math.min(x0, b.x0)
      x1 = Math.max(x1, b.x1)
      z0 = Math.min(z0, b.z0)
      z1 = Math.max(z1, b.z1)
    }
    for (const p of extra || []) {
      x0 = Math.min(x0, p[0])
      x1 = Math.max(x1, p[0])
      z0 = Math.min(z0, p[1])
      z1 = Math.max(z1, p[1])
    }
    if (!isFinite(x0)) {
      x0 = -10
      x1 = 10
      z0 = -10
      z1 = 10
    }
    const mg = 6
    x0 -= mg
    z0 -= mg
    x1 += mg
    z1 += mg
    let c = Math.max(0.2, cel || 0.5)
    while ((x1 - x0) / c * ((z1 - z0) / c) > 1200000) c *= 1.25
    const nx = Math.max(2, Math.ceil((x1 - x0) / c))
    const nz = Math.max(2, Math.ceil((z1 - z0) / c))
    const n = nx * nz
    const compartilha = n >= NAV_WORKER_MIN && globalThis.crossOriginIsolated && typeof SharedArrayBuffer !== 'undefined'
    const bl = new Uint8Array(compartilha ? new SharedArrayBuffer(n) : n)
    const r = Math.max(0, raio || 0)
    for (const b of obs) {
      const i0 = Math.max(0, Math.floor((b.x0 - r - x0) / c))
      const i1 = Math.min(nx - 1, Math.floor((b.x1 + r - x0) / c))
      const j0 = Math.max(0, Math.floor((b.z0 - r - z0) / c))
      const j1 = Math.min(nz - 1, Math.floor((b.z1 + r - z0) / c))
      let j = j0
      while (j <= j1) {
        bl.fill(1, j * nx + i0, j * nx + i1 + 1)
        j++
      }
    }
    return { x0, z0, c, nx, nz, bl, y0, raio: r, obs: obs.length }
  }
  function navCel (g, x, z) {
    return [Math.max(0, Math.min(g.nx - 1, Math.floor((x - g.x0) / g.c))), Math.max(0, Math.min(g.nz - 1, Math.floor((z - g.z0) / g.c)))]
  }
  function navLivre (g, i, j) {
    return i >= 0 && j >= 0 && i < g.nx && j < g.nz && !g.bl[j * g.nx + i]
  }
  function navPerto (g, i, j, lim) {
    if (navLivre(g, i, j)) return [i, j]
    let r = 1
    while (r <= (lim || 12)) {
      let melhor = null
      let md = Infinity
      let a = -r
      while (a <= r) {
        for (const [di, dj] of [[a, -r], [a, r], [-r, a], [r, a]]) {
          if (navLivre(g, i + di, j + dj)) {
            const d = di * di + dj * dj
            if (d < md) {
              md = d
              melhor = [i + di, j + dj]
            }
          }
        }
        a++
      }
      if (melhor) return melhor
      r++
    }
    return null
  }
  function navVe (g, a, b) {
    let x = a[0]
    let z = a[1]
    const dx = b[0] - a[0]
    const dz = b[1] - a[1]
    const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / (g.c * 0.5)) + 1
    let k = 0
    while (k <= n) {
      const t = k / n
      x = a[0] + dx * t
      z = a[1] + dz * t
      const ci = Math.floor((x - g.x0) / g.c)
      const cj = Math.floor((z - g.z0) / g.c)
      if (!navLivre(g, ci, cj)) return false
      k++
    }
    return true
  }
  function navAchar (g, de, ate, max) {
    const s0 = navCel(g, de[0], de[1])
    const t0 = navCel(g, ate[0], ate[1])
    const s = navPerto(g, s0[0], s0[1], 8)
    const t = navPerto(g, t0[0], t0[1], 16)
    if (!s || !t) return null
    const nx = g.nx
    const N = nx * g.nz
    const gs = new Float32Array(N).fill(Infinity)
    const de2 = new Int32Array(N).fill(-1)
    const fechado = new Uint8Array(N)
    const heap = []
    const hf = []
    const push = (n, f) => {
      heap.push(n)
      hf.push(f)
      let i = heap.length - 1
      while (i > 0) {
        const p = (i - 1) >> 1
        if (hf[p] <= hf[i]) break
        const tn = heap[p]
        heap[p] = heap[i]
        heap[i] = tn
        const tf = hf[p]
        hf[p] = hf[i]
        hf[i] = tf
        i = p
      }
    }
    const pop = () => {
      const top = heap[0]
      const ln = heap.pop()
      const lf = hf.pop()
      if (heap.length) {
        heap[0] = ln
        hf[0] = lf
        let i = 0
        while (true) {
          const l = i * 2 + 1
          const r = l + 1
          let m = i
          if (l < heap.length && hf[l] < hf[m]) m = l
          if (r < heap.length && hf[r] < hf[m]) m = r
          if (m === i) break
          const tn = heap[m]
          heap[m] = heap[i]
          heap[i] = tn
          const tf = hf[m]
          hf[m] = hf[i]
          hf[i] = tf
          i = m
        }
      }
      return top
    }
    const H = (i, j) => {
      const dx = Math.abs(i - t[0])
      const dz = Math.abs(j - t[1])
      return Math.max(dx, dz) + 0.41421356 * Math.min(dx, dz)
    }
    const si = s[1] * nx + s[0]
    const ti = t[1] * nx + t[0]
    gs[si] = 0
    push(si, H(s[0], s[1]))
    const lim = max || 250000
    let it = 0
    let achou = false
    const viz = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.41421356], [1, -1, 1.41421356], [-1, 1, 1.41421356], [-1, -1, 1.41421356]]
    while (heap.length && it < lim) {
      it++
      const n = pop()
      if (fechado[n]) continue
      fechado[n] = 1
      if (n === ti) {
        achou = true
        break
      }
      const i = n % nx
      const j = (n - i) / nx
      for (const [di, dj, cu] of viz) {
        const a = i + di
        const b = j + dj
        if (!navLivre(g, a, b)) continue
        if (di && dj && (!navLivre(g, i + di, j) || !navLivre(g, i, j + dj))) continue
        const m = b * nx + a
        if (fechado[m]) continue
        const ng = gs[n] + cu
        if (ng < gs[m]) {
          gs[m] = ng
          de2[m] = n
          push(m, ng + H(a, b))
        }
      }
    }
    if (!achou) return null
    const cel = []
    let n = ti
    while (n >= 0) {
      cel.push(n)
      if (n === si) break
      n = de2[n]
    }
    cel.reverse()
    const pts = cel.map(k => {
      const i = k % nx
      const j = (k - i) / nx
      return [g.x0 + (i + 0.5) * g.c, g.z0 + (j + 0.5) * g.c]
    })
    pts[0] = navVe(g, [de[0], de[1]], pts.length > 1 ? pts[1] : pts[0]) ? [de[0], de[1]] : pts[0]
    const fim = navLivre(g, navCel(g, ate[0], ate[1])[0], navCel(g, ate[0], ate[1])[1]) ? [ate[0], ate[1]] : pts[pts.length - 1]
    pts[pts.length - 1] = fim
    const out = [pts[0]]
    let k = 0
    while (k < pts.length - 1) {
      let m = pts.length - 1
      while (m > k + 1 && !navVe(g, pts[k], pts[m])) m--
      out.push(pts[m])
      k = m
    }
    return out
  }
  function navState () {
    return { path: null, i: 0, t: 0, alvo: null, chegou: false, visto: null, espera: 0, vendo: false, dist: Infinity, sem: false }
  }
  const S3_PROXY = new WeakMap()
  function sprite3dExtras (lista, eye, t, assets) {
    const out = []
    if (!eye) return out
    for (const e of lista) {
      const c = e.c.sprite3d
      if (!c || c.on === false || e.active === false || e.hide || e._alive === false) continue
      const a = c.img && assets && assets.img ? assets.img[c.img] : null
      const fr = a && a.frames ? a.frames : null
      const n = fr ? fr.length : 1
      const dirs = [1, 4, 8].includes(Number(c.direcoes)) ? Number(c.direcoes) : 1
      const por = Math.max(1, Math.floor(n / dirs))
      const ex = (e.x || 0)
      const ez = (e.z || 0)
      const dx = eye[0] - ex
      const dz = eye[2] - ez
      const ry = (e.ry || 0) * Math.PI / 180
      const f = [-Math.sin(ry), -Math.cos(ry)]
      const rt = [Math.cos(ry), -Math.sin(ry)]
      const ang = Math.atan2(dx * rt[0] + dz * rt[1], dx * f[0] + dz * f[1])
      const dir = dirs > 1 ? ((Math.round(ang / (Math.PI * 2 / dirs)) % dirs) + dirs) % dirs : 0
      const fps = Number(c.fps) || 8
      const k = c.play === false ? ((Math.floor(Number(c.quadro) || 0) % por) + por) % por : Math.floor(t * fps) % por
      const q = Math.min(n - 1, dir * por + k)
      const im = fr ? fr[q] || fr[0] : null
      const iw = im ? im.naturalWidth || im.width || 1 : 1
      const ih = im ? im.naturalHeight || im.height || 1 : 1
      const h = Math.max(0.01, Number(c.altura) || 2) * Math.abs(e.sy === undefined ? 1 : e.sy)
      const w = h * iw / ih * Math.abs(e.sx === undefined ? 1 : e.sx)
      const enc = c.encarar || 'girar'
      const yaw = enc === 'nao' ? (e.ry || 0) + 180 : Math.atan2(dx, dz) * 180 / Math.PI
      const pit = enc === 'tudo' ? Math.atan2(eye[1] - (e.y || 0) - h / 2, Math.hypot(dx, dz)) * 180 / Math.PI : 0
      let x = S3_PROXY.get(e)
      if (!x) {
        x = { id: (e.id || 's') + '#s3', name: e.name, dono: e, c: { mesh: { shape: 'plane', texModo: 'esticar', estilo: 'suave', toon: false, outline: 0, molha: false } } }
        S3_PROXY.set(e, x)
      }
      const m = x.c.mesh
      m.tex = c.img || ''
      m.quadro = q
      m.texAlfa = c.alfa === 'suave' ? 'suave' : 'recorte'
      m.color = c.cor || '#ffffff'
      m.semLuz = c.luz === 'sem'
      m.sombra = c.sombra !== false
      m.nitido = c.nitido !== false
      m.glow = Number(c.brilho) || 0
      m.plano = true
      x.x = ex
      x.y = (e.y || 0) + (c.pivo === 'centro' ? 0 : h / 2)
      x.z = ez
      x.rx = 90 - pit
      x.ry = yaw
      x.rz = 0
      x.sx = w * (c.espelhar ? -1 : 1)
      x.sy = 1
      x.sz = h
      out.push(x)
    }
    return out
  }
  function aguaOp (e) {
    const c = e && e.c.agua
    if (!c || c.on === false || e.active === false) return null
    return Object.assign({}, c, { nivel: Number(e.y) || 0 })
  }
  function chuvaClarao (st, k) {
    st.flT = 0
    st.flK = Math.max(0.05, Math.min(1, k === undefined ? 1 : k))
  }
  function chuvaMolha (st, c, dt) {
    if (st.molhado === undefined) st.molhado = c.comecaMolhado === false ? 0 : 1
    if (st.pingos === undefined) st.pingos = c.on === false ? 0 : 1
    const chove = c.on !== false && (Number(c.intensidade) || 0) > 0
    if (chove) st.molhado = Math.min(1, st.molhado + dt * (0.02 + 0.08 * (Number(c.intensidade) || 0)))
    else {
      const sec = Number(c.secar)
      if (sec > 0) st.molhado = Math.max(0, st.molhado - dt / sec)
    }
    const alvo = chove ? Math.min(1, 0.35 + 0.65 * (Number(c.intensidade) || 0)) : 0
    st.pingos += (alvo - st.pingos) * Math.min(1, dt * 1.5)
  }
  function chuvaChao (mapa, x, z) {
    if (!mapa) return -1e9
    const tx = 2 * mapa.R / mapa.n
    const ix = Math.floor((x - (mapa.cx - mapa.R)) / tx)
    const iy = Math.floor((mapa.cz + mapa.R - z) / tx)
    if (ix < 0 || iy < 0 || ix >= mapa.n || iy >= mapa.n) return -1e9
    return mapa.alt[iy * mapa.n + ix]
  }
  function chuva3Step (st, c, dt, cam, mapa) {
    const R = Math.max(3, Math.min(40, Number(c.raio) || 14))
    const n = Math.min(5000, Math.round((Number(c.intensidade) || 0) * 1900 * (R / 14) * (R / 14)))
    const vel = 8.5 * (Number(c.velocidade) || 1)
    const tg = Math.tan((Number(c.vento) || 0) * Math.PI / 180)
    const tam = 0.42 * (Number(c.tamanho) || 1)
    const cx = cam ? cam.x || 0 : 0
    const cy = cam ? cam.y || 0 : 2
    const cz = cam ? cam.z || 0 : 0
    const G3 = st.g3 || (st.g3 = [])
    const nasce = (g, topo) => {
      const a = Math.random() * Math.PI * 2
      const rr = R * Math.sqrt(Math.random())
      const classe = Math.random()
      g.v = 0.58 + classe * 0.78
      g.tam = 0.38 + classe * classe * 0.95 + Math.random() * 0.22
      g.luz = 0.38 + Math.random() * 0.62
      g.vento = 0.72 + Math.random() * 0.55
      g.deriva = (Math.random() - 0.5) * 0.09
      g.y = topo ? cy + 9 + Math.random() * 3 : cy - 3 + Math.random() * 15
      g.x = cx + Math.cos(a) * rr - tg * (g.y - cy) * 0.5
      g.z = cz + Math.sin(a) * rr
    }
    while (G3.length < n) {
      const g = {}
      nasce(g, false)
      G3.push(g)
    }
    if (G3.length > n) G3.length = n
    const resp = st.r3 || (st.r3 = [])
    for (const g of G3) {
      const v = vel * g.v
      const y0 = g.y
      g.y -= v * dt
      g.x += v * tg * g.vento * dt
      g.z += v * g.deriva * dt
      const h = chuvaChao(mapa, g.x, g.z)
      const chao = h > -1e8 ? h : mapa ? cy - 20 : 0
      if (g.y <= chao) {
        if (y0 >= chao && c.respingos !== false && h > -1e8 && resp.length < 400 && Math.hypot(g.x - cx, g.z - cz) < R * 0.8) {
          const excesso = (chao - g.y) / v
          const k = 0.6 + Math.random() * 0.7
          resp.push({ x: g.x - v * tg * g.vento * excesso, y: chao + 0.008, z: g.z - v * g.deriva * excesso, t: -dt + excesso, k, dur: 0.11 + k * 0.09, fase: Math.random() * Math.PI * 2, jatos: 2 + Math.floor(Math.random() * 3) })
        }
        nasce(g, true)
        continue
      }
      if ((g.x - cx) * (g.x - cx) + (g.z - cz) * (g.z - cz) > R * R * 1.1) nasce(g, true)
    }
    let vivos = 0
    let segmentos = G3.length
    for (const p of resp) {
      p.t += dt
      if (p.t >= p.dur) continue
      segmentos += p.jatos
      resp[vivos++] = p
    }
    resp.length = vivos
    const nl = segmentos * 6
    if (!st.linhas || st.linhas.length !== nl) {
      if (!st.linhaBuf || st.linhaBuf.length < nl) {
        const capacidade = Math.max(nl, (st.linhaBuf?.length || 0) * 2)
        st.linhaBuf = new Float32Array(capacidade)
        st.luzBuf = new Float32Array(capacidade / 3)
      }
      st.linhas = st.linhaBuf.subarray(0, nl)
      st.opacidades = st.luzBuf.subarray(0, segmentos * 2)
    }
    const L = st.linhas
    const A = st.opacidades
    let i = 0
    let j = 0
    for (const g of G3) {
      const inclinacao = tg * g.vento
      const l = tam * g.tam / Math.hypot(1, inclinacao, g.deriva)
      L[i] = g.x
      L[i + 1] = g.y
      L[i + 2] = g.z
      L[i + 3] = g.x - inclinacao * l
      L[i + 4] = g.y + l
      L[i + 5] = g.z - g.deriva * l
      A[j++] = g.luz
      A[j++] = g.luz * 0.06
      i += 6
    }
    for (const p of resp) {
      const f = p.t / p.dur
      let k = 0
      while (k < p.jatos) {
        const a = p.fase + k * 2.39996
        const r = (0.065 + k * 0.031) * p.k
        const h = (0.085 - k * 0.014) * p.k
        const ca = Math.cos(a) * r
        const sa = Math.sin(a) * r
        const cauda = Math.max(0, f - 0.28)
        L[i] = p.x + ca * cauda
        L[i + 1] = p.y + h * 4 * cauda * (1 - cauda)
        L[i + 2] = p.z + sa * cauda
        L[i + 3] = p.x + ca * f
        L[i + 4] = p.y + h * 4 * f * (1 - f)
        L[i + 5] = p.z + sa * f
        A[j++] = (1 - f) * 0.13
        A[j++] = (1 - f) * 0.64
        i += 6
        k++
      }
    }
  }
  function chuvaOp (c, st, t) {
    if (!c || !st || c.modo !== 'mundo') return null
    const mol = (st.molhado === undefined ? (c.comecaMolhado === false ? 0 : 1) : st.molhado) * (c.molhar === undefined ? 0.85 : Number(c.molhar) || 0)
    const cor = hexRgb(c.cor || '#c8dcff')
    const op = c.opacidade === undefined ? 0.5 : Number(c.opacidade)
    return { molhado: mol, pingos: st.pingos === undefined ? (c.on === false ? 0 : 1) : st.pingos, t: t || 0, pocas: c.pocas === undefined ? 0.5 : Number(c.pocas), linhas: c.on === false ? null : st.linhas, opacidades: c.on === false ? null : st.opacidades, cor: [cor[0], cor[1], cor[2], Math.min(1, op * 0.85)] }
  }
  function chuvaStep (G, e, st, dt) {
    const c = e.c.chuva
    const mundo = c.modo === 'mundo' && !!(G.chuvaEm3D ? G.chuvaEm3D(e) : false)
    if (mundo) chuvaMolha(st, c, dt)
    if (c.on === false) {
      st.fl = 0
      if (mundo) {
        st.g3 = []
        st.r3 = []
        st.linhas = null
        st.opacidades = null
      }
      return
    }
    if (mundo) chuva3Step(st, c, dt, G.chuvaCam ? G.chuvaCam() : null, G.chuvaMapa ? G.chuvaMapa() : null)
    const w = st.w || 640
    const h = st.h || 360
    const vel = 600 * (Number(c.velocidade) || 1)
    const tg = Math.tan((Number(c.vento) || 0) * Math.PI / 180)
    const tam = 14 * (Number(c.tamanho) || 1)
    for (const g of mundo ? [] : st.gotas) {
      const v = vel * (0.5 + 0.5 * g.d)
      g.y += v * dt
      g.x += v * tg * dt
      const fim = c.respingos ? g.chao : h + tam
      if (g.y > fim) {
        if (c.respingos && st.resp.length < 160 && Math.random() < 0.7) st.resp.push({ x: g.x, y: g.chao, t: 0, d: g.d })
        g.y -= fim + tam + Math.random() * h * 0.1
        g.x = Math.random() * (w + Math.abs(tg) * h) - (tg > 0 ? tg * h : 0)
        g.chao = h * (0.72 + Math.random() * 0.28)
      }
    }
    for (const r of st.resp) r.t += dt
    st.resp = st.resp.filter(r => r.t < 0.28)
    if (c.relampago) {
      st.prox -= dt
      if (st.prox <= 0) {
        const cada = Math.max(1, Number(c.relampagoCada) || 12)
        st.prox = cada * (0.4 + Math.random() * 1.2)
        chuvaClarao(st, 0.6 + Math.random() * 0.4)
        G.fire(e, 'relampago', {})
      }
    }
    if (st.flT >= 0) {
      if (st.flT === 0 && c.trovao) st.trovao = 0.4 + Math.random() * 2.2
      st.flT += dt
      const t = st.flT
      st.fl = (t < 0.07 ? 1 : t < 0.15 ? 0.18 : t < 0.24 ? 0.8 : 0.8 * Math.exp(-(t - 0.24) * 6)) * st.flK
      if (t > 1.4) {
        st.flT = -1
        st.fl = 0
      }
    }
    if (st.trovao >= 0) {
      st.trovao -= dt
      if (st.trovao < 0) {
        st.trovao = -1
        const id = G.assetId(c.trovao, 'audio')
        if (id) G.sound(id, Math.max(0.2, st.flK))
      }
    }
    if ((c.modo || 'tela') === 'malha') {
      if (!st.cv) {
        st.cv = document.createElement('canvas')
        st.cv.width = Math.max(16, Math.round(Number(c.largura) || 256))
        st.cv.height = Math.max(16, Math.round(Number(c.altura) || 256))
        st.nome = 'chuva:' + e.id
        if (!G.vivas) G.vivas = new Map()
        G.vivas.set(st.nome, st.cv)
      }
      if (e.c.mesh) {
        if (!e.c.mesh.texViva) e.c.mesh.texViva = st.nome
        if (!e.c.mesh.texAlfa || e.c.mesh.texAlfa === 'recorte') e.c.mesh.texAlfa = 'suave'
        if (e.c.mesh.texViva === st.nome) e.c.mesh.texVivaSuave = true
      }
      const g = st.cv.getContext('2d')
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.clearRect(0, 0, st.cv.width, st.cv.height)
      const vd = Number(c.vidro) || 0
      if (vd > 0) {
        g.globalAlpha = Math.min(1, vd)
        g.fillStyle = c.vidroCor || '#1a2638'
        g.fillRect(0, 0, st.cv.width, st.cv.height)
        g.globalAlpha = 1
      }
      chuvaDesenha(g, c, st, st.cv.width, st.cv.height)
      st.cv.runeVersao = (st.cv.runeVersao || 0) + 1
    }
  }
  function chuvaDesenha (g, c, st, w, h, soClarao) {
    if (c.on === false) return
    if (soClarao) {
      if (st.fl > 0.003) {
        g.save()
        g.globalAlpha = Math.min(1, st.fl * (Number(c.relampagoForca === undefined ? 0.8 : c.relampagoForca)) * 0.6)
        g.fillStyle = c.relampagoCor || '#dfe8ff'
        g.fillRect(0, 0, w, h)
        g.restore()
      }
      return
    }
    chuvaGotas(st, c, w, h)
    const tg = Math.tan((Number(c.vento) || 0) * Math.PI / 180)
    const tam = 14 * (Number(c.tamanho) || 1)
    const op = Number(c.opacidade === undefined ? 0.5 : c.opacidade)
    const cam = Math.max(1, Math.min(4, Math.round(Number(c.camadas) || 3)))
    const pix = c.estilo === 'pixel'
    const cos = 1 / Math.sqrt(1 + tg * tg)
    g.save()
    g.strokeStyle = g.fillStyle = c.cor || '#c8dcff'
    g.lineWidth = Math.max(1, (Number(c.tamanho) || 1) * 0.9)
    g.lineCap = 'round'
    for (const k of Array.from({ length: cam }, (_, i) => i)) {
      const d0 = 0.35 + 0.65 * k / cam
      const d1 = 0.35 + 0.65 * (k + 1) / cam
      g.globalAlpha = op * (0.3 + 0.7 * (d0 + d1) / 2)
      if (!pix) g.beginPath()
      for (const p of st.gotas) {
        if (p.d < d0 || p.d > d1) continue
        const L = tam * (0.45 + 0.55 * p.d)
        if (pix) g.fillRect(Math.round(p.x), Math.round(p.y - L), 1, Math.max(2, Math.round(L * 0.5)))
        else {
          g.moveTo(p.x, p.y)
          g.lineTo(p.x - tg * L * cos, p.y - L * cos)
        }
      }
      if (!pix) g.stroke()
    }
    if (st.resp.length) {
      g.lineWidth = 1
      for (const r of st.resp) {
        const k = r.t / 0.28
        g.globalAlpha = op * (1 - k) * 0.9
        g.beginPath()
        g.ellipse(r.x, r.y, 1 + k * 7 * r.d, 0.5 + k * 2 * r.d, 0, 0, Math.PI * 2)
        g.stroke()
      }
    }
    if (st.fl > 0.003) {
      g.globalAlpha = Math.min(1, st.fl * (Number(c.relampagoForca === undefined ? 0.8 : c.relampagoForca)) * 0.6)
      g.fillStyle = c.relampagoCor || '#dfe8ff'
      g.fillRect(0, 0, w, h)
    }
    g.restore()
  }
  function partMeio (e, ents, vento) {
    if (!PARTS[e.c.particles.preset]?.forma) return null
    const perto = ents.filter(o => !o.hide && o.active !== false && o._alive !== false && o._L === e._L)
    const agua = perto.find(o => o.c.agua && o.c.agua.on !== false)
    const lagos = perto.filter(o => o.c.mesh?.aguaSuperficie)
    const chao = perto.filter(o => o.solido && o.c.mesh?.shape === 'plane')
    return {
      vento: vento || [0, 0, 0],
      superficie (x, z) {
        const cabe = o => Math.abs(x - (o.x || 0)) <= Math.abs(o.sx || 1) * 0.5 && Math.abs(z - (o.z || 0)) <= Math.abs(o.sz || 1) * 0.5
        const lago = lagos.find(cabe)
        if (lago) return [lago.y || 0, true]
        if (agua && !lagos.length) return [agua.y || 0, true]
        const base = chao.filter(cabe).reduce((y, o) => Math.max(y, o.y || 0), -Infinity)
        return [base, false]
      }
    }
  }
  function partStep (e, st, dt, three, t, meio) {
    const c = e.c.particles
    if (!c || !st) return
    const m = three ? 1 : 0
    const L = st.list
    if (st.aneis.length) st.aneis = st.aneis.filter(a => (a.t += dt) < 0.75)
    let i = 0
    while (i < L.length) {
      const p = L[i]
      p.age += dt
      if (p.age >= p.life) {
        L[i] = L[L.length - 1]
        L.pop()
        continue
      }
      const d = PARTS[p.k]
      const dr = Math.max(0, 1 - d.drag * dt)
      p.vx *= dr
      p.vz *= dr
      p.vy = p.vy * dr + (three ? d.lift[1] : -d.lift[0]) * dt
      const yAntes = p.y
      if (meio && d.vento) {
        const [vx, vz, rajada] = meio.vento
        const k = dt * d.vento * rajada
        p.vx += vx * k
        p.vz += vz * k
      }
      const sw = d.sway ? Math.sin(p.age * 2.7 + p.seed * 6.28) * d.sway * (three ? 0.18 : 14) : 0
      p.x += (p.vx + sw) * dt
      p.y += p.vy * dt
      if (three) p.z += (p.vz + (d.sway ? Math.cos(p.age * 2.1 + p.seed * 9) * d.sway * 0.18 : 0)) * dt
      if (meio && d.forma) {
        const [piso, agua] = meio.superficie(p.x, p.z)
        if ((p.y <= piso && yAntes >= piso) || (p.noChao && p.y <= piso + 0.01)) {
          p.y = piso + 0.005
          p.vy = 0
          p.vx *= Math.max(0, 1 - dt * (d.forma === 2 ? 2 : 7))
          p.vz *= Math.max(0, 1 - dt * (d.forma === 2 ? 2 : 7))
          if (!p.noChao && agua) {
            if (st.aneis.length >= 40) st.aneis.shift()
            st.aneis.push({ x: p.x, y: p.y, z: p.z, t: 0 })
          }
          p.noChao = true
        } else p.noChao = false
      }
      i++
    }
    if (c.on === false && !st.burst) return
    const pr = PARTS[c.preset] || PARTS.fogo
    const subs = pr.sub || [{ p: PARTS[c.preset] ? c.preset : 'fogo' }]
    const num = (v, d) => v === undefined || v === null || v === '' ? d : Number(v)
    const rz = three ? 0 : (e.rz || 0) * Math.PI / 180
    subs.forEach((s, j) => {
      const d = PARTS[s.p]
      const kk = s.k || 1
      const n = (c.on === false ? 0 : d.rate * (s.r || 1) * num(c.qtd, 1) * dt) + (st.acc[j] || 0)
      const many = Math.floor(n) + (st.burst ? Math.round(st.burst * (s.r || 1)) : 0)
      st.acc[j] = n - Math.floor(n)
      const ar = d.area[m] * kk * num(c.area, 1)
      const up = (s.up ? s.up[m] : 0) + num(c.alto, 0)
      Array.from({ length: Math.min(many, 900 - L.length) }).forEach(() => {
        const sp = d.speed[m] * num(c.vel, 1) * (0.6 + Math.random() * 0.8)
        const p = { k: s.p, age: 0, life: d.life * num(c.vida, 1) * (0.7 + Math.random() * 0.6), seed: Math.random(), s: d.size[m] * kk * num(c.tam, 1) * (0.7 + Math.random() * 0.6), x: e.x || 0, y: e.y || 0, z: e.z || 0, vx: 0, vy: 0, vz: 0 }
        const dir = d.down ? -1 : 1
        if (three) {
          const a = Math.random() * Math.PI * 2
          const r = Math.sqrt(Math.random()) * ar
          p.x += d.down ? (Math.random() * 2 - 1) * ar : Math.cos(a) * r
          p.z += d.down ? (Math.random() * 2 - 1) * ar : Math.sin(a) * r
          p.y += up + (d.vol ? (Math.random() * 2 - 1) * ar * 0.5 : 0)
          const th = Math.random() * d.spread
          const ph = Math.random() * Math.PI * 2
          p.vx = Math.sin(th) * Math.cos(ph) * sp
          p.vz = Math.sin(th) * Math.sin(ph) * sp
          p.vy = Math.cos(th) * sp * dir
        } else {
          const ux = Math.sin(rz)
          const uy = -Math.cos(rz)
          const lat = (Math.random() * 2 - 1) * ar
          const lon = (d.down ? 0 : (Math.random() * 2 - 1) * ar * (d.vol ? 0.6 : 0.3)) + up
          p.x += Math.cos(rz) * lat + ux * lon
          p.y += Math.sin(rz) * lat + uy * lon
          const a = (Math.random() * 2 - 1) * d.spread
          const vx0 = ux * dir
          const vy0 = uy * dir
          p.vx = (vx0 * Math.cos(a) - vy0 * Math.sin(a)) * sp
          p.vy = (vx0 * Math.sin(a) + vy0 * Math.cos(a)) * sp
        }
        L.push(p)
      })
    })
    st.burst = 0
  }
  function partLook (p, c) {
    const d = PARTS[p.k]
    const q = Math.min(1, p.age / p.life)
    const own = !(PARTS[c.preset] && PARTS[c.preset].sub)
    const a1 = rgb255(own && c.c1 ? c.c1 : d.c1)
    const a2 = rgb255(own && c.c2 ? c.c2 : d.c2)
    const qq = Math.round(q * 10) / 10
    const fi = Math.min(1, q / 0.08)
    const fo = Math.min(1, (1 - q) / 0.45)
    const pulso = d.pisca ? 0.025 + 0.975 * Math.pow(Math.max(0, Math.sin(p.age * (2.5 + p.seed * 3) + p.seed * 31)), 6) : 1
    return { d, s: p.s * (1 + (d.end - 1) * q), a: d.alpha * fi * fo * pulso * (c.alpha === undefined ? 1 : Number(c.alpha)), r: Math.round(a1[0] + (a2[0] - a1[0]) * qq), g: Math.round(a1[1] + (a2[1] - a1[1]) * qq), b: Math.round(a1[2] + (a2[2] - a1[2]) * qq) }
  }
  const SPR = new Map()
  function softDot (r, g, b) {
    const key = r + ',' + g + ',' + b
    const old = SPR.get(key)
    if (old) return old
    if (SPR.size > 600) SPR.clear()
    const cv = document.createElement('canvas')
    cv.width = 64
    cv.height = 64
    const x = cv.getContext('2d')
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32)
    gr.addColorStop(0, `rgba(${key},1)`)
    gr.addColorStop(0.35, `rgba(${key},0.7)`)
    gr.addColorStop(1, `rgba(${key},0)`)
    x.fillStyle = gr
    x.fillRect(0, 0, 64, 64)
    SPR.set(key, cv)
    return cv
  }
  const LIQS = {
    agua: { c1: '#2f8fff', c2: '#bfe6ff', visc: 0.08, kp: 0.08, kn: 0.12, glow: 0 },
    lava: { c1: '#ff4a12', c2: '#ffd36b', visc: 0.55, kp: 0.07, kn: 0.11, glow: 0.85 },
    gosma: { c1: '#5bd65b', c2: '#d8ffb8', visc: 0.4, kp: 0.09, kn: 0.13, glow: 0.12 },
    oleo: { c1: '#2a2038', c2: '#8a78b8', visc: 0.25, kp: 0.08, kn: 0.12, glow: 0 },
    mel: { c1: '#e8a021', c2: '#ffe7a0', visc: 0.8, kp: 0.07, kn: 0.11, glow: 0.05 }
  }
  const LIQ_OPTS = [['agua', 'Água'], ['lava', 'Lava'], ['gosma', 'Gosma'], ['oleo', 'Óleo'], ['mel', 'Mel']]
  function liqSig (e, three) {
    const c = e.c.liquido
    return [three ? 3 : 2, c.modo, c.quantidade, c.tamanho, c.w, c.h, c.preset].join('|')
  }
  function liqRad (c, three) {
    const r = Number(c.tamanho) || 0
    return r > 0 ? r : three ? 0.05 : 4.5
  }
  function liqState () {
    return { n: 0, p: null, v: null, q: null, age: null, acc: 0, sig: '', head: 0, t: 0 }
  }
  function liqInit (e, st, three) {
    const c = e.c.liquido
    const max = Math.max(10, Math.min(2000, Math.round(Number(c.quantidade) || 500)))
    st.max = max
    st.p = new Float64Array(max * 3)
    st.v = new Float64Array(max * 3)
    st.q = new Float64Array(max * 3)
    st.idGota = three ? new Uint32Array(max) : null
    st.emissao = 0
    st.n = 0
    st.head = 0
    st.acc = 0
    st.sig = liqSig(e, three)
    if (c.modo === 'bloco') {
      const r = liqRad(c, three)
      const sp = r * 1.15
      const w = Number(c.w) > 0 ? Number(c.w) : sp * Math.ceil(Math.sqrt(max) * (three ? 0.6 : 1))
      const hh = Number(c.h) > 0 ? Number(c.h) : w
      const nx = Math.max(1, Math.floor(w / sp))
      const ny = Math.max(1, Math.floor(hh / sp))
      const nz = three ? Math.max(1, Math.floor(w / sp)) : 1
      let i = 0
      let z = 0
      while (z < nz && i < max) {
        let y = 0
        while (y < ny && i < max) {
          let x = 0
          while (x < nx && i < max) {
            const j = Math.random() * r * 0.1
            const px = (e.x || 0) + (x - (nx - 1) / 2) * sp + j
            const py = (e.y || 0) + (three ? y * sp : (y - (ny - 1) / 2) * sp)
            const pz = three ? (e.z || 0) + (z - (nz - 1) / 2) * sp : 0
            st.p.set([px, py, pz], i * 3)
            st.v.set([0, 0, 0], i * 3)
            i++
            x++
          }
          y++
        }
        z++
      }
      st.n = i
    }
  }
  function liqDir (e, three) {
    if (!three) {
      const a = ((e.rz || 0) + 90) * Math.PI / 180
      return [Math.cos(a), Math.sin(a), 0]
    }
    const M = R3D.M.trs(0, 0, 0, e.rx || 0, e.ry || 0, e.rz || 0, 1, 1, 1)
    const d = R3D.M.xf(M, 0, -1, 0, 0)
    return [d[0], d[1], d[2]]
  }
  function liqStep (e, st, dt, three, grav, boxes) {
    const c = e.c.liquido
    if (!st.p || st.sig !== liqSig(e, three)) liqInit(e, st, three)
    const L = LIQS[c.preset] || LIQS.agua
    const r = liqRad(c, three)
    const h = r * 2.2
    const max = st.max
    const D = three ? 3 : 2
    const P = st.p
    const V = st.v
    const Q = st.q
    if (c.modo !== 'bloco' && c.on !== false) {
      st.acc += (Number(c.vazao) || 60) * dt
      const dir = liqDir(e, three)
      const f = Number(c.forca) || 0
      let guard = 0
      while (st.acc >= 1 && guard < 200) {
        guard++
        st.acc -= 1
        let i
        if (st.n < max) {
          i = st.n
          st.n++
        } else if (c.repetir !== false) {
          i = st.head
          st.head = (st.head + 1) % max
        } else break
        if (st.idGota) st.idGota[i] = ++st.emissao
        const j = () => (Math.random() - 0.5) * r * 1.2
        P.set([(e.x || 0) + j(), (e.y || 0) + j(), three ? (e.z || 0) + j() : 0], i * 3)
        const sp = 1 + (Math.random() - 0.5) * 0.12
        V.set([dir[0] * f * sp + j() * 0.5, dir[1] * f * sp + j() * 0.5, three ? dir[2] * f * sp + j() * 0.5 : 0], i * 3)
      }
    }
    const n = st.n
    if (!n) return
    const gy = three ? -grav : grav
    const steps = 2
    const h2 = h * h
    const kp = L.kp * (three ? 0.75 : 1)
    const kn = L.kn * (three ? 1.25 : 1)
    const rho0 = (L.rho || 1) * (three ? 2.6 : 1.25)
    const visc = Number(c.viscosidade) >= 0 && c.viscosidade !== '' && c.viscosidade !== undefined ? Number(c.viscosidade) : L.visc
    const hs = dt / steps
    const key = (x, y, z) => x * 92837111 ^ y * 689287499 ^ z * 283923481
    let s = 0
    while (s < steps) {
      s++
      let i = 0
      while (i < n) {
        V[i * 3 + 1] += gy * hs
        Q[i * 3] = P[i * 3]
        Q[i * 3 + 1] = P[i * 3 + 1]
        Q[i * 3 + 2] = P[i * 3 + 2]
        P[i * 3] += V[i * 3] * hs
        P[i * 3 + 1] += V[i * 3 + 1] * hs
        if (three) P[i * 3 + 2] += V[i * 3 + 2] * hs
        i++
      }
      const grid = new Map()
      const cell = new Int32Array(n * 3)
      i = 0
      while (i < n) {
        const cx = Math.floor(P[i * 3] / h)
        const cy = Math.floor(P[i * 3 + 1] / h)
        const cz = three ? Math.floor(P[i * 3 + 2] / h) : 0
        cell[i * 3] = cx
        cell[i * 3 + 1] = cy
        cell[i * 3 + 2] = cz
        const k = key(cx, cy, cz)
        const l = grid.get(k)
        if (l) l.push(i)
        else grid.set(k, [i])
        i++
      }
      const zs = three ? [-1, 0, 1] : [0]
      i = 0
      while (i < n) {
        const nb = []
        const nq = []
        let rho = 0
        let rhoN = 0
        for (const dx of [-1, 0, 1]) {
          for (const dy of [-1, 0, 1]) {
            for (const dz of zs) {
              const l = grid.get(key(cell[i * 3] + dx, cell[i * 3 + 1] + dy, cell[i * 3 + 2] + dz))
              if (!l) continue
              for (const j of l) {
                if (j === i) continue
                const rx = P[j * 3] - P[i * 3]
                const ry = P[j * 3 + 1] - P[i * 3 + 1]
                const rz = P[j * 3 + 2] - P[i * 3 + 2]
                const d2 = rx * rx + ry * ry + rz * rz
                if (d2 >= h2 || d2 < 1e-12) continue
                const q = 1 - Math.sqrt(d2) / h
                rho += q * q
                rhoN += q * q * q
                nb.push(j)
                nq.push(q)
              }
            }
          }
        }
        const pr = kp * (rho - rho0)
        const pn = kn * rhoN
        let ax = 0
        let ay = 0
        let az = 0
        nb.forEach((j, t) => {
          const q = nq[t]
          const rx = P[j * 3] - P[i * 3]
          const ry = P[j * 3 + 1] - P[i * 3 + 1]
          const rz = P[j * 3 + 2] - P[i * 3 + 2]
          const d = Math.sqrt(rx * rx + ry * ry + rz * rz) || 1
          const ux = rx / d
          const uy = ry / d
          const uz = rz / d
          const m = Math.max(-0.08, Math.min(0.12, (pr * q + pn * q * q) * 0.5)) * h
          P[j * 3] += ux * m
          P[j * 3 + 1] += uy * m
          P[j * 3 + 2] += uz * m
          ax -= ux * m
          ay -= uy * m
          az -= uz * m
          if (visc > 0) {
            const u = (V[i * 3] - V[j * 3]) * ux + (V[i * 3 + 1] - V[j * 3 + 1]) * uy + (V[i * 3 + 2] - V[j * 3 + 2]) * uz
            if (u > 0) {
              const I = Math.min(u, u * visc * q) * 0.5
              V[i * 3] -= ux * I
              V[i * 3 + 1] -= uy * I
              V[i * 3 + 2] -= uz * I
              V[j * 3] += ux * I
              V[j * 3 + 1] += uy * I
              V[j * 3 + 2] += uz * I
            }
          }
        })
        const al = Math.hypot(ax, ay, az)
        const cap = h * 0.25
        const sc = al > cap ? cap / al : 1
        P[i * 3] += ax * sc
        P[i * 3 + 1] += ay * sc
        P[i * 3 + 2] += az * sc
        i++
      }
      i = 0
      while (i < n) {
        const ex = P[i * 3] - Q[i * 3] - V[i * 3] * hs
        const ey = P[i * 3 + 1] - Q[i * 3 + 1] - V[i * 3 + 1] * hs
        const ez = P[i * 3 + 2] - Q[i * 3 + 2] - V[i * 3 + 2] * hs
        const el = Math.hypot(ex, ey, ez)
        const lim = h * 0.4
        if (el > lim) {
          const k = lim / el - 1
          P[i * 3] += ex * k
          P[i * 3 + 1] += ey * k
          P[i * 3 + 2] += ez * k
        }
        i++
      }
      i = 0
      while (i < n) {
        for (const B of boxes) {
          const x0 = B.x[0] - r * 0.5
          const x1 = B.x[1] + r * 0.5
          const y0 = B.y[0] - r * 0.5
          const y1 = B.y[1] + r * 0.5
          const z0 = three ? B.z[0] - r * 0.5 : -1
          const z1 = three ? B.z[1] + r * 0.5 : 1
          let px = P[i * 3]
          let py = P[i * 3 + 1]
          let pz = P[i * 3 + 2]
          if (px <= x0 || px >= x1 || py <= y0 || py >= y1 || (three && (pz <= z0 || pz >= z1))) {
            const a = [Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]]
            const d = [px - a[0], py - a[1], pz - a[2]]
            const lo = [x0, y0, z0]
            const hi = [x1, y1, z1]
            let t0 = 0
            let t1 = 1
            let hit = true
            let ax = 0
            while (ax < (three ? 3 : 2)) {
              if (Math.abs(d[ax]) < 1e-12) {
                if (a[ax] <= lo[ax] || a[ax] >= hi[ax]) hit = false
              } else {
                let ta = (lo[ax] - a[ax]) / d[ax]
                let tb = (hi[ax] - a[ax]) / d[ax]
                if (ta > tb) {
                  const tmp = ta
                  ta = tb
                  tb = tmp
                }
                t0 = Math.max(t0, ta)
                t1 = Math.min(t1, tb)
              }
              ax++
            }
            if (!hit || t0 > t1 || t0 <= 0) continue
            const tt = Math.max(0, t0 - 1e-4)
            px = a[0] + d[0] * tt
            py = a[1] + d[1] * tt
            pz = a[2] + d[2] * tt
            P[i * 3] = px
            P[i * 3 + 1] = py
            P[i * 3 + 2] = pz
            continue
          }
          const ox = Q[i * 3]
          const oy = Q[i * 3 + 1]
          const oz = Q[i * 3 + 2]
          const pen = [[px - x0, 0, -1], [x1 - px, 0, 1], [py - y0, 1, -1], [y1 - py, 1, 1]]
          if (three) pen.push([pz - z0, 2, -1], [z1 - pz, 2, 1])
          const was = pen.filter(([d, ax, sg]) => {
            const o = ax === 0 ? ox : ax === 1 ? oy : oz
            const lo = ax === 0 ? x0 : ax === 1 ? y0 : z0
            const hi = ax === 0 ? x1 : ax === 1 ? y1 : z1
            return sg < 0 ? o <= lo : o >= hi
          })
          const pick = (was.length ? was : pen).reduce((a, b) => b[0] < a[0] ? b : a)
          const ax = pick[1]
          const lim = pick[2] < 0 ? (ax === 0 ? x0 : ax === 1 ? y0 : z0) : (ax === 0 ? x1 : ax === 1 ? y1 : z1)
          P[i * 3 + ax] = lim
          Q[i * 3 + ax] = lim
          const vt = 0.82
          i3(V, i, ax, vt)
        }
        i++
      }
      i = 0
      while (i < n) {
        V[i * 3] = (P[i * 3] - Q[i * 3]) / hs
        V[i * 3 + 1] = (P[i * 3 + 1] - Q[i * 3 + 1]) / hs
        V[i * 3 + 2] = three ? (P[i * 3 + 2] - Q[i * 3 + 2]) / hs : 0
        const lim = three ? 40 : 3000
        const sp = Math.hypot(V[i * 3], V[i * 3 + 1], V[i * 3 + 2])
        if (sp > lim) {
          V[i * 3] *= lim / sp
          V[i * 3 + 1] *= lim / sp
          V[i * 3 + 2] *= lim / sp
        }
        i++
      }
    }
    const floorY = three ? (e.y || 0) - 60 : (e.y || 0) + 6000
    let i = 0
    while (i < st.n) {
      const y = P[i * 3 + 1]
      const out = three ? y < floorY : y > floorY
      if (out) {
        const last = st.n - 1
        P.copyWithin(i * 3, last * 3, last * 3 + 3)
        V.copyWithin(i * 3, last * 3, last * 3 + 3)
        if (st.idGota) st.idGota[i] = st.idGota[last]
        st.n--
        if (st.head > st.n) st.head = 0
        continue
      }
      i++
    }
    st.t += dt
    st.D = D
  }
  function i3 (V, i, ax, vt) {
    V[i * 3 + ax] = 0
    const o = [0, 1, 2].filter(a => a !== ax)
    V[i * 3 + o[0]] *= vt
    V[i * 3 + o[1]] *= vt
  }
  let LQC = null
  function liqDraw2D (g, e, st) {
    if (!st || !st.n) return
    const c = e.c.liquido
    const L = LIQS[c.preset] || LIQS.agua
    const r = liqRad(c, false)
    const T = g.getTransform()
    const k = Math.hypot(T.a, T.b) || 1
    let x0 = Infinity
    let y0 = Infinity
    let x1 = -Infinity
    let y1 = -Infinity
    const S = []
    let i = 0
    while (i < st.n) {
      const wx = st.p[i * 3]
      const wy = st.p[i * 3 + 1]
      const sx = T.a * wx + T.c * wy + T.e
      const sy = T.b * wx + T.d * wy + T.f
      S.push(sx, sy)
      x0 = Math.min(x0, sx)
      y0 = Math.min(y0, sy)
      x1 = Math.max(x1, sx)
      y1 = Math.max(y1, sy)
      i++
    }
    const R = r * 2.1 * k
    const cw = g.canvas.width
    const ch = g.canvas.height
    x0 = Math.max(0, Math.floor(x0 - R - 2))
    y0 = Math.max(0, Math.floor(y0 - R - 2))
    x1 = Math.min(cw, Math.ceil(x1 + R + 2))
    y1 = Math.min(ch, Math.ceil(y1 + R + 2))
    if (x1 <= x0 || y1 <= y0) return
    const ds = Math.max(1, Math.min(4, R / 5))
    const w = Math.max(1, Math.ceil((x1 - x0) / ds))
    const hh = Math.max(1, Math.ceil((y1 - y0) / ds))
    if (!LQC) LQC = document.createElement('canvas')
    if (LQC.width < w || LQC.height < hh) {
      LQC.width = Math.max(w, LQC.width)
      LQC.height = Math.max(hh, LQC.height)
    }
    const x = LQC.getContext('2d', { willReadFrequently: true })
    x.setTransform(1, 0, 0, 1, 0, 0)
    x.clearRect(0, 0, w, hh)
    const rr = R / ds
    const spr = liqSprite(Math.max(4, Math.round(rr)))
    i = 0
    while (i < st.n) {
      x.drawImage(spr, (S[i * 2] - x0) / ds - rr, (S[i * 2 + 1] - y0) / ds - rr, rr * 2, rr * 2)
      i++
    }
    const img = x.getImageData(0, 0, w, hh)
    const d = img.data
    const c1 = rgb255(c.c1 || L.c1)
    const c2 = rgb255(c.c2 || L.c2)
    const al = Math.round(255 * Math.max(0.1, Math.min(1, c.alpha === undefined ? 0.9 : Number(c.alpha))))
    let p = 0
    while (p < d.length) {
      const a = d[p + 3]
      if (a < 120) {
        d[p + 3] = 0
      } else {
        const rim = a < 150
        const col = rim ? c2 : c1
        d[p] = col[0]
        d[p + 1] = col[1]
        d[p + 2] = col[2]
        d[p + 3] = rim ? Math.min(255, al + 30) : al
      }
      p += 4
    }
    x.putImageData(img, 0, 0)
    g.save()
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.imageSmoothingEnabled = true
    if (L.glow > 0) {
      g.shadowColor = c.c1 || L.c1
      g.shadowBlur = 18 * L.glow * k
    }
    g.drawImage(LQC, 0, 0, w, hh, x0, y0, w * ds, hh * ds)
    g.restore()
  }
  const LQSPR = new Map()
  function liqSprite (r) {
    if (LQSPR.has(r)) return LQSPR.get(r)
    const cv = document.createElement('canvas')
    cv.width = r * 2
    cv.height = r * 2
    const x = cv.getContext('2d')
    const gr = x.createRadialGradient(r, r, 0, r, r, r)
    gr.addColorStop(0, 'rgba(255,255,255,1)')
    gr.addColorStop(0.45, 'rgba(255,255,255,0.75)')
    gr.addColorStop(1, 'rgba(255,255,255,0)')
    x.fillStyle = gr
    x.fillRect(0, 0, r * 2, r * 2)
    LQSPR.set(r, cv)
    return cv
  }
  function partDraw2D (g, e, st, pass) {
    if (!st || !st.list.length || !e.c.particles) return
    const c = e.c.particles
    const op = g.globalCompositeOperation
    const ga = g.globalAlpha
    for (const p of st.list) {
      const d = PARTS[p.k]
      if ((pass === 'late') !== (d.glow && !d.lit)) continue
      const v = partLook(p, c)
      if (v.a <= 0.003) continue
      g.globalCompositeOperation = d.glow ? 'lighter' : 'source-over'
      g.globalAlpha = ga * Math.min(1, v.a)
      if (d.streak) {
        g.strokeStyle = `rgb(${v.r},${v.g},${v.b})`
        g.lineWidth = v.s
        g.beginPath()
        g.moveTo(p.x, p.y)
        g.lineTo(p.x - p.vx * 0.025, p.y - p.vy * 0.025)
        g.stroke()
      } else g.drawImage(softDot(v.r, v.g, v.b), p.x - v.s / 2, p.y - v.s / 2, v.s, v.s)
    }
    g.globalCompositeOperation = op
    g.globalAlpha = ga
  }
  let LC = null
  let LT = null
  function shade2D (x, sx, sy, r, boxes, paint, forca) {
    const near = boxes.filter(B => B.x1 > sx - r && B.x0 < sx + r && B.y1 > sy - r && B.y0 < sy + r && !(sx > B.x0 && sx < B.x1 && sy > B.y0 && sy < B.y1))
    if (!near.length) {
      paint(x, 0, 0)
      return
    }
    if (!LT) LT = document.createElement('canvas')
    const size = Math.min(2048, Math.ceil(r * 2) + 2)
    if (LT.width !== size || LT.height !== size) {
      LT.width = size
      LT.height = size
    }
    const k = size / (r * 2 + 2)
    const y = LT.getContext('2d')
    y.setTransform(1, 0, 0, 1, 0, 0)
    y.globalCompositeOperation = 'source-over'
    y.globalAlpha = 1
    y.clearRect(0, 0, size, size)
    const ox = sx - r - 1
    const oy = sy - r - 1
    y.setTransform(k, 0, 0, k, -ox * k, -oy * k)
    paint(y, 0, 0)
    y.globalCompositeOperation = 'destination-out'
    y.fillStyle = '#000'
    y.beginPath()
    for (const B of near) {
      const P = [[B.x0, B.y0], [B.x1, B.y0], [B.x1, B.y1], [B.x0, B.y1]]
      const cx = (B.x0 + B.x1) / 2
      const cy = (B.y0 + B.y1) / 2
      P.forEach((p, i) => {
        const q = P[(i + 1) % 4]
        const mx = (p[0] + q[0]) / 2
        const my = (p[1] + q[1]) / 2
        let nx = -(q[1] - p[1])
        let ny = q[0] - p[0]
        if (nx * (mx - cx) + ny * (my - cy) < 0) {
          nx = -nx
          ny = -ny
        }
        if (nx * (sx - mx) + ny * (sy - my) >= 0) return
        const far = (a, b) => {
          const dx = a - sx
          const dy = b - sy
          const l = Math.hypot(dx, dy) || 1
          return [a + dx / l * r * 3, b + dy / l * r * 3]
        }
        const fp = far(p[0], p[1])
        const fq = far(q[0], q[1])
        y.moveTo(p[0], p[1])
        y.lineTo(q[0], q[1])
        y.lineTo(fq[0], fq[1])
        y.lineTo(fp[0], fp[1])
        y.closePath()
      })
    }
    y.globalAlpha = forca === undefined ? 1 : forca
    y.fill('nonzero')
    y.globalAlpha = 1
    x.save()
    x.setTransform(1, 0, 0, 1, 0, 0)
    x.drawImage(LT, ox, oy, size / k, size / k)
    x.restore()
  }
  function light2D (g, ents, scene, t, assets, globals) {
    const esc = Math.max(0, Math.min(1, Number(scene.escuro) || 0))
    if (esc <= 0) return
    const cv = g.canvas
    if (!LC) LC = document.createElement('canvas')
    if (LC.width !== cv.width || LC.height !== cv.height) {
      LC.width = cv.width
      LC.height = cv.height
    }
    const x = LC.getContext('2d')
    const T = g.getTransform()
    const k = Math.hypot(T.a, T.b) || 1
    const dk = rgb255(scene.escuroCor || '#0b0818')
    x.setTransform(1, 0, 0, 1, 0, 0)
    x.globalCompositeOperation = 'source-over'
    x.globalAlpha = 1
    x.fillStyle = `rgb(${dk.map(v => Math.round(255 + (v - 255) * esc)).join(',')})`
    x.fillRect(0, 0, LC.width, LC.height)
    x.globalCompositeOperation = 'lighter'
    const glow = []
    const boxes = ents.filter(o => (o.solido || (o.c.body && o.c.body.kind === 'static')) && !o.c.light && o.active !== false && !o.hide && o.layer !== 'ui' && o._alive !== false).map(o => {
      const b = hitBox(o, false, assets, globals)
      const P = [[b.x[0], b.y[0]], [b.x[1], b.y[1]]].map(([wx, wy]) => [T.a * wx + T.c * wy + T.e, T.b * wx + T.d * wy + T.f])
      return { x0: Math.min(P[0][0], P[1][0]), x1: Math.max(P[0][0], P[1][0]), y0: Math.min(P[0][1], P[1][1]), y1: Math.max(P[0][1], P[1][1]) }
    })
    for (const e of ents) {
      const L = e.c.light
      if (!L || e.active === false || e.hide || e.layer === 'ui' || e._alive === false) continue
      const col = rgb255(L.color || '#ffd9a0').join(',')
      const pw = (L.power === undefined ? 1 : Number(L.power)) * flick(t, seedOf(e.id), Number(L.chama) || 0)
      if (L.tipo === 'sol') {
        x.fillStyle = `rgba(${col},${Math.min(1, pw * 0.5)})`
        x.fillRect(0, 0, LC.width, LC.height)
        continue
      }
      const ly = (e.y || 0) - (Number(L.alto) || 0)
      const sx = T.a * (e.x || 0) + T.c * ly + T.e
      const sy = T.b * (e.x || 0) + T.d * ly + T.f
      const R0 = Number(L.range) || 8
      const r = Math.max(4, (R0 > 30 ? R0 : R0 * 40) * k)
      const gr = x.createRadialGradient(sx, sy, 0, sx, sy, r)
      gr.addColorStop(0, `rgba(${col},${Math.min(1, pw)})`)
      gr.addColorStop(0.4, `rgba(${col},${Math.min(1, pw) * 0.5})`)
      gr.addColorStop(1, `rgba(${col},0)`)
      const cone = L.tipo === 'cone'
      const paint = y => {
        y.fillStyle = gr
        if (cone) {
          const dir = (e.rz || 0) * Math.PI / 180
          const ang = (L.angulo === undefined ? 35 : Number(L.angulo)) * Math.PI / 180
          const so = L.suave === undefined ? 0.3 : Number(L.suave)
          y.globalAlpha = 0.25
          for (const f of [1 - so, 1 - so * 0.66, 1 - so * 0.33, 1]) {
            y.save()
            y.beginPath()
            y.moveTo(sx, sy)
            y.arc(sx, sy, r, dir - ang * f, dir + ang * f)
            y.closePath()
            y.clip()
            y.fillRect(sx - r, sy - r, r * 2, r * 2)
            y.restore()
          }
          y.globalAlpha = 1
        } else y.fillRect(sx - r, sy - r, r * 2, r * 2)
      }
      const forca = L.forcaSombra === undefined || L.forcaSombra === '' ? 1 : Math.max(0, Math.min(1, Number(L.forcaSombra) || 0))
      if (L.sombra !== false && scene.sombras !== false && boxes.length && forca > 0) shade2D(x, sx, sy, r, boxes, paint, forca)
      else paint(x)
      if (!cone) glow.push([sx, sy, r, col, pw])
    }
    g.save()
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalAlpha = 1
    g.globalCompositeOperation = 'multiply'
    g.drawImage(LC, 0, 0)
    g.globalCompositeOperation = 'lighter'
    for (const [sx, sy, r, col, pw] of glow) {
      const rr = r * 0.5
      const gr = g.createRadialGradient(sx, sy, 0, sx, sy, rr)
      gr.addColorStop(0, `rgba(${col},${Math.min(0.45, pw * 0.2)})`)
      gr.addColorStop(1, `rgba(${col},0)`)
      g.fillStyle = gr
      g.fillRect(sx - rr, sy - rr, rr * 2, rr * 2)
    }
    g.restore()
  }
  const is3 = (G, e) => !!(e && e._L ? e._L : G).is3D
  const newLayer = (s, idx) => ({ idx, id: s.id, name: s.name, scene: s, is3D: s.mode === '3d', cam: { x: 0, y: 0, zoom: 1, shake: 0, shakeT: 0, shakeD: 1 }, r3: null, cv: null })
  const uiCss = P => String(P.css || '') + (Array.isArray(P.estilos) ? P.estilos.map(s => '\n' + String(s.css || '')).join('') : '')
  function bindImgs (root, assets) {
    if (!root || !root.querySelectorAll || !assets) return
    const all = Object.values(assets.meta || {})
    for (const el of root.querySelectorAll('[data-img]')) {
      const want = el.dataset.img
      const a = all.find(x => x.type === 'image' && (x.name === want || x.id === want))
      const src = a && a.frames ? a.frames[0] : ''
      if (el.tagName === 'IMG') {
        if (src) el.src = src
      } else el.style.backgroundImage = src ? `url("${src}")` : ''
    }
  }
  const PROPS = [['x', 'Posição X'], ['y', 'Posição Y'], ['z', 'Posição Z'], ['rz', 'Rotação'], ['rx', 'Rotação X (3D)'], ['ry', 'Rotação Y (3D)'], ['sx', 'Escala X'], ['sy', 'Escala Y'], ['sz', 'Escala Z'], ['alpha', 'Opacidade']]
  const FONTS = [['', 'Padrão do sistema'], ['serif', 'Serifada'], ['monospace', 'Monoespaçada'], ['cursive', 'Cursiva']]
  const DEFAULT_SCRIPT = `function aoIniciar (e) {
  rune.imprimir('Olá de ' + e.name)
}

function aCadaQuadro (e, dt) {
}

function aoClicar (e) {
}
`
  const COMP = {
    sprite: { label: 'Sprite', fields: [['img', 'image', '', 'Imagem'], ['w', 'num', 0, 'Largura (0 = original)'], ['h', 'num', 0, 'Altura (0 = original)'], ['fps', 'num', 0, 'Quadros por segundo (0 = do recurso)'], ['frame', 'int', 0, 'Quadro inicial'], ['play', 'bool', true, 'Animar'], ['flipX', 'bool', false, 'Espelhar'], ['repetir', 'bool', false, 'Repetir a imagem (não esticar)'], ['parallax', 'range', 0, 'Parallax (fundo que anda mais devagar)', [0, 1, 0.05]], ['alpha', 'range', 1, 'Opacidade', [0, 1, 0.05]]] },
    shape: { label: 'Forma', fields: [['kind', 'select', 'round', 'Tipo', [['rect', 'Retângulo'], ['round', 'Arredondado'], ['circle', 'Círculo'], ['tri', 'Triângulo'], ['star', 'Estrela'], ['hex', 'Hexágono']]], ['w', 'num', 120, 'Largura'], ['h', 'num', 120, 'Altura'], ['fill', 'color', '#7a3cff', 'Preenchimento'], ['stroke', 'color', '#05030a', 'Contorno'], ['line', 'num', 5, 'Espessura do contorno'], ['radius', 'num', 22, 'Raio dos cantos'], ['alpha', 'range', 1, 'Opacidade', [0, 1, 0.05]]] },
    html: { label: 'Interface HTML', fields: [['html', 'html', '<div class="caixa">\n  <h1>Meu jogo</h1>\n  <button data-acao="jogar">Jogar</button>\n</div>\n', 'HTML'], ['css', 'css', '.caixa {\n  position: absolute;\n  left: 50%;\n  top: 50%;\n  transform: translate(-50%, -50%);\n  padding: 24px 36px;\n  border-radius: 18px;\n  background: #1b1530e6;\n  color: #fff;\n  text-align: center;\n  font: 600 22px system-ui, sans-serif;\n}\n.caixa h1 {\n  margin: 0 0 14px;\n}\n.caixa button {\n  padding: 12px 28px;\n  border: 0;\n  border-radius: 12px;\n  background: #7a3cff;\n  color: #fff;\n  font: inherit;\n  cursor: pointer;\n}\n', 'CSS']] },
    text: { label: 'Texto', fields: [['text', 'text', 'Olá, Rune!', 'Texto'], ['font', 'font', '', 'Fonte'], ['size', 'num', 48, 'Tamanho'], ['color', 'color', '#ffffff', 'Cor'], ['bold', 'bool', true, 'Negrito'], ['align', 'select', 'center', 'Alinhamento', [['left', 'Esquerda'], ['center', 'Centro'], ['right', 'Direita']]], ['stroke', 'color', '#05030a', 'Contorno'], ['line', 'num', 0, 'Espessura do contorno'], ['wrap', 'num', 0, 'Quebrar linha em (0 = não)'], ['alpha', 'range', 1, 'Opacidade', [0, 1, 0.05]]] },
    mesh: { label: 'Malha 3D', only: '3d', fields: [['shape', 'select', 'cube', 'Forma', [['cube', 'Cubo'], ['sphere', 'Esfera'], ['plane', 'Plano'], ['cylinder', 'Cilindro'], ['cone', 'Cone'], ['torus', 'Rosca'], ['prisma', 'Telhado (prisma)'], ['rampa', 'Rampa'], ['piramide', 'Pirâmide'], ['editavel', 'Malha editável (modelada aqui)'], ['terreno', 'Terreno (relevo)'], ['model', 'Modelo OBJ']]], ['model', 'model', '', 'Modelo'], ['color', 'color', '#b48cff', 'Cor'], ['arred', 'num', 0, 'Arredondar cantos'], ['arredSeg', 'range', 3, 'Curva do arredondado', [1, 8, 1]], ['suave', 'select', 'auto', 'Suavizar', [['auto', 'Nas curvas (automático)'], ['facetado', 'Não (facetado)'], ['tudo', 'Tudo']]], ['tex', 'image', '', 'Textura'], ['texViva', 'str', '', 'Textura viva (câmera de vigilância: cam:Nome; canvas da página: #id; qualquer elemento: html:#id; ou nome de rune.texturaViva)'], ['texVivaSuave', 'bool', false, 'Textura viva suave (filtro linear, melhor quando a imagem é maior que o objeto na tela)'], ['brilhoVar', 'str', '', 'Brilho segue variável CSS (ex.: --lamp)'], ['brilhoVarEl', 'str', '', 'Elemento da variável (seletor; vazio = página)'], ['brilhoVarK', 'num', 1, 'Quanto escurece quando a variável cai'], ['molha', 'bool', true, 'Molha na chuva'], ['cobreChuva', 'bool', true, 'Bloqueia chuva'], ['reflexo', 'range', 0, 'Reflexo de verdade (espelho, água, piso polido)', [0, 1, 0.05]], ['reflexoOnda', 'range', 0, 'Ondular o reflexo (água)', [0, 1, 0.05]], ['aguaSuperficie', 'bool', false, 'Superfície de água'], ['espumaAgua', 'range', 0.72, 'Espuma nas margens', [0, 1, 0.05]], ['brilhoNoite', 'bool', false, 'Brilho só de noite (janela, poste, letreiro; precisa do Clima)'], ['luzCor', 'color', '#ffd08a', 'Cor da luz das janelas'], ['balanco', 'range', 0, 'Balançar (alga, grama, bandeira)', [0, 1.5, 0.05]], ['texAlfa', 'select', 'recorte', 'Partes transparentes da textura', [['recorte', 'Recortar (grade, folhagem, sprite pixelado)'], ['suave', 'Suave (vidro, brilho, fumaça, chuva, bordas macias)'], ['somar', 'Somar luz (brilho, fogo, holograma)'], ['luz', 'Luz (janelas acesas: o transparente da textura acende)']]], ['texModo', 'select', 'auto', 'Como a textura cobre', [['auto', 'Automático (repete, ou estica caixote, poça, placa…)'], ['tamanho', 'Repetir pelo tamanho do objeto'], ['mundo', 'Alinhar com o mundo (blocos emendam)'], ['esticar', 'Esticar uma vez em cada face'], ['pintura', 'Pintura (mapa do próprio modelo)']]], ['texTam', 'num', 1, 'Tamanho da textura (em unidades)'], ['texGiro', 'bool', false, 'Girar textura 90°'], ['tile', 'num', 1, 'Repetir textura'], ['relevo', 'range', 0, 'Relevo da textura', [0, 1, 0.05]], ['estilo', 'select', 'cartoon', 'Material', [['cartoon', 'Cartoon (faixas de luz)'], ['suave', 'Suave'], ['realista', 'Realista (PBR: metal e brilho)']]], ['metal', 'range', 0, 'Metálico', [0, 1, 0.05]], ['rugoso', 'range', 0.5, 'Rugosidade', [0, 1, 0.05]], ['toon', 'bool', true, 'Sombreamento cartoon'], ['sombra', 'bool', true, 'Faz sombra'], ['luzPronta', 'bool', true, 'Usar a luz pronta do mapa'], ['luzForca', 'range', 1, 'Força da luz pronta', [0.2, 3, 0.05]], ['naCamera', 'bool', false, 'Preso na câmera (arma na mão)'], ['colisao', 'select', 'caixa', 'Colisão (quando Sólido)', [['caixa', 'Automática (cilindro e esfera ficam redondos)'], ['bloco', 'Caixa (mais rápida)'], ['malha', 'Malha exata (mapas, rampas, escadas)'], ['nenhuma', 'Nenhuma (tiros e objetos atravessam)']]], ['outline', 'num', 0.04, 'Contorno'], ['glow', 'range', 0, 'Brilho próprio', [0, 1, 0.05]], ['alpha', 'range', 1, 'Opacidade', [0, 1, 0.05]]] },
    shader: { label: 'Shader', only: '3d', fields: [['on', 'bool', true, 'Ligado'], ['preset', 'select', 'holograma', 'Preset do shader', [['livre', 'Personalizado'], ...Object.entries(SHADER_PRESETS).map(([id, p]) => [id, p[0]])]], ['glsl', 'shadercode', '', 'GLSL (WebGL2)'], ['wgsl', 'shadercode', '', 'WGSL (WebGPU)']] },
    light: { label: 'Luz', fields: [['tipo', 'select', 'ponto', 'Tipo', [['ponto', 'Ponto (lâmpada)'], ['cone', 'Cone (lanterna, holofote)'], ['sol', 'Sol (direcional)']]], ['color', 'color', '#ffd9a0', 'Cor'], ['power', 'num', 1.5, 'Intensidade'], ['range', 'num', 8, 'Alcance'], ['angulo', 'range', 35, 'Abertura do cone', [3, 85, 1]], ['suave', 'range', 0.3, 'Borda suave', [0, 1, 0.01]], ['alvo', 'entity', '', 'Apontar para'], ['chama', 'range', 0, 'Tremular como fogo', [0, 1, 0.01]], ['feixe', 'range', 0, 'Feixe visível no ar', [0, 1, 0.01]], ['raios', 'range', 0, 'Raios de luz', [0, 3, 0.05]], ['raiosCor', 'color', '#ffe6af', 'Cor dos raios'], ['raiosDensidade', 'range', 0.7, 'Densidade dos raios', [0.1, 1.5, 0.05]], ['raiosDecaimento', 'range', 0.85, 'Decaimento dos raios', [0.05, 1, 0.05]], ['raiosNeblina', 'bool', false, 'Raios só com neblina'], ['alto', 'num', 0, 'Altura da luz'], ['sombra', 'bool', true, 'Sombras (objetos bloqueiam a luz)'], ['acendeNoite', 'bool', false, 'Acende só de noite (precisa do Clima)'], ['forcaSombra', 'range', 1, 'Força da sombra', [0, 1, 0.05]], ['bordaSombra', 'range', 0.35, 'Borda da sombra (dura ↔ suave)', [0, 1, 0.05]], ['sombraLonge', 'num', 0, 'Sol: sombra até quantos metros em volta (0 = automático)']] },
    mole: { label: 'Corpo mole', fields: [['tipo', 'select', 'gelatina', 'Tipo', [['gelatina', 'Gelatina'], ['pano', 'Pano'], ['corda', 'Corda']]], ['w', 'num', 120, 'Largura'], ['h', 'num', 120, 'Altura ou comprimento'], ['seg', 'range', 6, 'Detalhe', [3, 14, 1]], ['vertices', 'range', 0, 'Vértices na largura (0 = pelo Detalhe)', [0, 80, 1]], ['rigidez', 'range', 0.5, 'Firmeza (não estica)', [0.05, 1, 0.01]], ['dobra', 'range', 0.25, 'Dureza pra dobrar (seda ↔ couro)', [0, 1, 0.01]], ['peso', 'range', 1, 'Peso', [0.1, 3, 0.05]], ['atrito', 'range', 0.5, 'Atrito (escorrega ↔ gruda)', [0, 1, 0.01]], ['ar', 'range', 0.015, 'Resistência do ar', [0, 0.3, 0.005]], ['precisao', 'range', 12, 'Precisão (mais = menos elástico, mais pesado)', [2, 40, 1]], ['espessura', 'num', 0, 'Espessura na colisão (0 = automática)'], ['color', 'color', '#7ef3c5', 'Cor'], ['preso', 'select', 'topo', 'Preso em', [['topo', 'Em cima'], ['cantos', 'Nos cantos de cima'], ['lado', 'Num lado (bandeira)'], ['nada', 'Solto']]], ['vento', 'num', 0, 'Vento'], ['alvo', 'entity', '', 'Ponta amarrada em'], ['grossura', 'num', 0.04, 'Grossura da corda (3D)']] },
    fps: { label: 'Jogador FPS', only: '3d', fields: [['estilo', 'select', 'rune', 'Jeito de andar', [['rune', 'Normal (Shift corre)'], ['classico', 'Clássico, igual CS (embalo no ar, bhop, Shift anda devagar)'], ['nadar', 'Nadar (anda pra onde olha, Espaço sobe, Ctrl desce)']]], ['agachar', 'bool', true, 'Agachar com Ctrl'], ['speed', 'num', 5, 'Velocidade'], ['run', 'num', 9, 'Correndo (Shift)'], ['jump', 'num', 7, 'Força do pulo'], ['sens', 'range', 0.12, 'Sensibilidade do mouse', [0.02, 0.5, 0.01]], ['alto', 'num', 0.7, 'Altura dos olhos'], ['mira', 'bool', true, 'Mira na tela'], ['tiro', 'bool', true, 'Atirar com clique'], ['alcance', 'num', 60, 'Alcance do tiro'], ['cadencia', 'num', 0.15, 'Tempo entre tiros (s)']] },
    particles: { label: 'Partículas', fields: [['preset', 'select', 'fogo', 'Tipo', PART_OPTS], ['on', 'bool', true, 'Emitindo'], ['qtd', 'range', 1, 'Quantidade', [0, 4, 0.05]], ['tam', 'range', 1, 'Tamanho', [0.1, 5, 0.05]], ['vel', 'range', 1, 'Velocidade', [0, 4, 0.05]], ['vida', 'range', 1, 'Duração', [0.2, 4, 0.05]], ['area', 'range', 1, 'Área', [0, 12, 0.05]], ['alto', 'num', 0, 'Altura da saída'], ['c1', 'color', '#ffe28a', 'Cor inicial'], ['c2', 'color', '#ff3a14', 'Cor final'], ['alpha', 'range', 1, 'Opacidade', [0, 1, 0.05]]] },
    seguirHTML: { label: 'Seguir elemento da página', only: '3d', fields: [['seletor', 'str', '', 'Elemento da página (seletor CSS, ex.: #painel)'], ['copiar', 'bool', true, 'Copiar a aparência do elemento (ao vivo)'], ['opacidade', 'bool', true, 'Sumir quando o elemento some (opacidade)'], ['fps', 'num', 10, 'Cópias por segundo'], ['escala', 'num', 1.5, 'Resolução da cópia'], ['margem', 'num', 0, 'Margem da cópia (px, pega brilho que vaza)'], ['raiz', 'str', '', 'Mundo 3D do CSS (seletor; vazio = o pai 3D mais de fora)'], ['pxPorUnidade', 'num', 200, 'Pixels do CSS por unidade da Rune'], ['origemX', 'num', 0, 'Origem X (px do CSS)'], ['origemY', 'num', 0, 'Origem Y (px do CSS)'], ['origemZ', 'num', 0, 'Origem Z (px do CSS)'], ['afastar', 'num', 0.004, 'Afastar pra frente (unidades)'], ['parado', 'bool', false, 'O elemento não se mexe (calcula o lugar uma vez só)'], ['pausado', 'bool', false, 'Pausar a cópia (por código, pra poupar)']] },
    chuva: { label: 'Chuva', fields: [['on', 'bool', true, 'Chovendo'], ['modo', 'select', 'tela', 'Onde chove', [['tela', 'Na tela toda (por cima do jogo)'], ['mundo', 'No mundo 3D (gotas caem no mundo e molham o chão)'], ['malha', 'Na textura deste objeto 3D (janela, vidro, TV)']]], ['intensidade', 'range', 0.6, 'Quantidade de gotas', [0, 1, 0.05]], ['vento', 'range', 8, 'Vento (inclinação, graus)', [-45, 45, 1]], ['velocidade', 'range', 1, 'Velocidade', [0.2, 3, 0.05]], ['tamanho', 'range', 1, 'Tamanho das gotas', [0.3, 3, 0.05]], ['cor', 'color', '#c8dcff', 'Cor das gotas'], ['opacidade', 'range', 0.5, 'Opacidade', [0, 1, 0.05]], ['camadas', 'range', 3, 'Profundidade (camadas de gotas)', [1, 4, 1]], ['estilo', 'select', 'riscos', 'Desenho', [['riscos', 'Riscos finos'], ['pixel', 'Pixel (retrô)']]], ['respingos', 'bool', false, 'Respingos no chão'], ['relampago', 'bool', false, 'Relâmpagos'], ['relampagoCada', 'num', 12, 'Relâmpago a cada (segundos, em média)'], ['relampagoForca', 'range', 0.8, 'Força do clarão', [0, 1, 0.05]], ['relampagoCor', 'color', '#dfe8ff', 'Cor do clarão'], ['trovao', 'audio', '', 'Som do trovão'], ['molhar', 'range', 0.85, 'Quanto molha o chão (modo mundo)', [0, 1, 0.05]], ['pocas', 'range', 0.5, 'Poças (modo mundo)', [0, 1, 0.05]], ['secar', 'num', 40, 'Segundos pra secar quando a chuva para (0 = não seca)'], ['comecaMolhado', 'bool', true, 'Já começa molhado (modo mundo)'], ['raio', 'num', 14, 'Raio das gotas em volta da câmera (modo mundo)'], ['largura', 'num', 256, 'Largura da textura (modo objeto 3D)'], ['altura', 'num', 256, 'Altura da textura (modo objeto 3D)'], ['vidro', 'range', 0, 'Vidro atrás das gotas (modo objeto 3D)', [0, 1, 0.05]], ['vidroCor', 'color', '#1a2638', 'Cor do vidro']] },
    liquido: { label: 'Líquido', fields: [['preset', 'select', 'agua', 'Tipo', LIQ_OPTS], ['superficieContinua', 'bool', true, 'Superfície contínua da água'], ['modo', 'select', 'jato', 'Como sai', [['jato', 'Jato (torneira, cachoeira)'], ['bloco', 'Bloco que cai (balde)']]], ['on', 'bool', true, 'Saindo'], ['quantidade', 'range', 500, 'Quantidade de gotas', [20, 2000, 10]], ['vazao', 'range', 110, 'Gotas por segundo', [5, 600, 5]], ['forca', 'num', 0, 'Força do jato'], ['tamanho', 'num', 0, 'Tamanho da gota (0 = automático)'], ['w', 'num', 0, 'Largura do bloco'], ['h', 'num', 0, 'Altura do bloco'], ['viscosidade', 'range', -1, 'Grossura (-1 = do tipo)', [-1, 1, 0.01]], ['c1', 'color', '#2f8fff', 'Cor'], ['c2', 'color', '#bfe6ff', 'Cor da borda'], ['alpha', 'range', 0.9, 'Opacidade', [0.1, 1, 0.05]], ['repetir', 'bool', true, 'Repetir (gotas velhas voltam pra torneira)']] },
    camera: { label: 'Câmera', fields: [['main', 'bool', true, 'Câmera principal'], ['zoom', 'num', 1, 'Zoom (2D)'], ['fov', 'num', 60, 'Campo de visão (3D)'], ['longe', 'num', 0, 'Enxerga até (metros no 3D; 0 = 500)'], ['perto', 'num', 0, 'Corta mais perto que (metros no 3D; 0 = 0,05)'], ['follow', 'entity', '', 'Seguir objeto'], ['smooth', 'range', 0.15, 'Suavidade', [0, 0.95, 0.01]]] },
    ronda: { label: 'IA de ronda', fields: [['on', 'bool', true, 'Ligada'], ['rota', 'text', 'Palco\nCorredor\nPorta', 'Rota (nome de um objeto por linha; "A | B" sorteia; a última linha é a porta)'], ['modo', 'select', 'pular', 'Como anda', [['pular', 'Pula de ponto em ponto (some e aparece)'], ['andar', 'Anda até o próximo ponto']]], ['velocidade', 'num', 1.5, 'Velocidade andando (unidades por segundo)'], ['desviar', 'bool', false, 'Desviar das paredes (acha o caminho; modo Andar)'], ['girar', 'bool', true, 'Virar pra onde o ponto aponta'], ['intervalo', 'num', 5, 'Chance de andar a cada (segundos)'], ['niveis', 'str', '1:2, 2:5, 3:8, 4:12, 5:16, 6:20', 'Nível de IA por noite (noite:nível, de 0 a 20)'], ['porHora', 'num', 1, 'Nível a mais por hora'], ['varNoite', 'str', 'noite', 'Variável da noite'], ['varHora', 'str', 'hora', 'Variável da hora'], ['nivelFixo', 'num', -1, 'Nível fixo (-1 usa a tabela)'], ['espera', 'num', 4, 'Tempo na porta antes de atacar (segundos)'], ['bloqueio', 'str', '', 'Porta fechada quando esta variável for verdadeira (! inverte)'], ['aoBloquear', 'select', 'voltar', 'Se a porta estiver fechada', [['voltar', 'Volta pro começo da rota'], ['recuar', 'Volta um ponto'], ['esperar', 'Fica esperando na porta']]], ['congelaVisto', 'bool', false, 'Não anda enquanto aparece na câmera da tela'], ['estatica', 'num', 0.5, 'Estática na câmera quando ele some ou aparece (segundos)'], ['somPasso', 'audio', '', 'Som ao mudar de ponto'], ['aoMudar', 'str', '', 'Evento ao mudar de ponto'], ['aoBarrar', 'str', '', 'Evento quando a porta segura'], ['ataque', 'str', 'ataque', 'Evento do ataque']] },
    agua: { label: "Embaixo d'água", only: '3d', fields: [['on', 'bool', true, 'Ligado'], ['corRasa', 'color', '#3cc4d0', 'Cor da água rasa (olhando pra cima)'], ['corFunda', 'color', '#052a4c', 'Cor da água funda (olhando pra baixo)'], ['visibilidade', 'num', 32, 'Até onde dá pra ver (metros)'], ['escurece', 'range', 0.03, 'Escurece com a profundidade', [0, 0.4, 0.005]], ['causticas', 'range', 1, 'Luz dançando no fundo (cáusticas)', [0, 3, 0.05]], ['causticaTam', 'num', 2.2, 'Tamanho do desenho das cáusticas (metros)'], ['raios', 'range', 1, 'Raios de sol na água', [0, 4, 0.05]], ['ondas', 'range', 1, 'Ondas da superfície', [0, 3, 0.05]], ['velocidade', 'range', 1, 'Velocidade da água', [0, 3, 0.05]], ['luz', 'color', '#fff2d6', 'Cor da luz do sol na água'], ['luzForca', 'range', 1, 'Força da luz do sol na água', [0, 3, 0.05]]] },
    navegar: { label: 'Navegação', only: '3d', fields: [['on', 'bool', true, 'Ligado'], ['modo', 'select', 'seguir', 'O que fazer', [['seguir', 'Perseguir o alvo'], ['fugir', 'Fugir do alvo'], ['ir', 'Ir até o alvo e parar'], ['vagar', 'Andar à toa por perto'], ['parado', 'Parado']]], ['alvo', 'entity', '', 'Alvo'], ['velocidade', 'num', 3, 'Velocidade'], ['correndo', 'num', 4.5, 'Velocidade quando vê o alvo'], ['alcance', 'num', 0, 'Só persegue de perto (distância; 0 = sempre)'], ['precisaVer', 'bool', false, 'Precisa enxergar o alvo (parede esconde)'], ['perdeu', 'select', 'vagar', 'Quando perde o alvo', [['vagar', 'Anda à toa'], ['parar', 'Para'], ['voltar', 'Volta pro lugar do começo']]], ['vagarRaio', 'num', 10, 'Raio pra andar à toa'], ['parar', 'num', 1.2, 'Para a esta distância do alvo'], ['raio', 'num', 0.4, 'Largura do corpo (raio)'], ['girar', 'bool', true, 'Virar pra onde anda'], ['recalcular', 'num', 0.4, 'Refaz o caminho a cada (segundos)'], ['aoAlcancar', 'str', '', 'Evento ao alcançar o alvo'], ['aoChegar', 'str', '', 'Evento ao chegar (modo Ir)'], ['aoVer', 'str', '', 'Evento ao ver o alvo'], ['aoPerder', 'str', '', 'Evento ao perder o alvo de vista']] },
    sprite3d: { label: 'Sprite 3D', only: '3d', fields: [['on', 'bool', true, 'Ligado'], ['img', 'image', '', 'Imagem (os quadros de uma direção, depois da outra)'], ['altura', 'num', 2, 'Altura (unidades)'], ['direcoes', 'select', '1', 'Direções', [['1', 'Uma (igual de todo lado)'], ['4', '4 (frente, direita, costas, esquerda)'], ['8', '8 (de 45 em 45 graus)']]], ['fps', 'num', 8, 'Quadros por segundo'], ['play', 'bool', true, 'Animar'], ['quadro', 'int', 0, 'Quadro (quando não anima)'], ['encarar', 'select', 'girar', 'Encarar a câmera', [['girar', 'Girando em pé (personagem)'], ['tudo', 'Inclinando junto (partícula, item)'], ['nao', 'Não (placa fixa)']]], ['pivo', 'select', 'pes', 'Apoio', [['pes', 'Pés no chão'], ['centro', 'Centro']]], ['luz', 'select', 'cena', 'Luz', [['cena', 'Recebe a luz da cena'], ['sem', 'Sem luz (sempre claro)']]], ['sombra', 'bool', true, 'Faz sombra'], ['nitido', 'bool', true, 'Pixel nítido (pixel art)'], ['alfa', 'select', 'recorte', 'Transparência', [['recorte', 'Recortar (pixel art)'], ['suave', 'Suave (bordas macias)']]], ['espelhar', 'bool', false, 'Espelhar'], ['cor', 'color', '#ffffff', 'Cor (tinta)'], ['brilho', 'range', 0, 'Brilho próprio', [0, 1, 0.05]]] },
    clima: { label: 'Clima e hora do dia', only: '3d', fields: [['on', 'bool', true, 'Ligado'], ['hora', 'range', 10, 'Hora do dia', [0, 24, 0.25]], ['duracao', 'num', 10, 'Um dia dura (minutos reais; 0 = hora parada)'], ['nascente', 'range', 90, 'Lado onde o sol nasce (graus)', [0, 360, 5]], ['altura', 'range', 62, 'Altura máxima do sol (graus)', [10, 90, 1]], ['tempo', 'select', 'limpo', 'Tempo agora', [['limpo', 'Limpo'], ['nuvens', 'Algumas nuvens'], ['nublado', 'Nublado'], ['chuva', 'Chuva'], ['tempestade', 'Tempestade (raios e trovões)'], ['neblina', 'Neblina']]], ['muda', 'bool', false, 'O tempo muda sozinho'], ['mudaCada', 'num', 3, 'Muda a cada (minutos, em média)'], ['permitidos', 'str', 'limpo, nuvens, nublado, chuva, tempestade, neblina', 'Tempos que podem aparecer'], ['transicao', 'num', 25, 'Transição de um tempo pro outro (segundos)'], ['vento', 'range', 0.3, 'Vento', [0, 1, 0.05]], ['ventoDir', 'range', 60, 'Direção do vento (graus)', [0, 360, 5]], ['rajadas', 'range', 0.4, 'Rajadas', [0, 1, 0.05]], ['nuvens', 'range', 1, 'Quantidade de nuvens', [0, 2, 0.05]], ['neblina', 'range', 1, 'Neblina', [0, 3, 0.05]], ['estrelas', 'bool', true, 'Estrelas e lua à noite'], ['luzNoite', 'range', 0.22, 'Luz da lua', [0, 1, 0.02]], ['ambiente', 'range', 1, 'Força da luz ambiente', [0, 3, 0.05]], ['ambienteCor', 'color', '#ffffff', 'Tom da luz ambiente'], ['chuva', 'bool', true, 'Chove quando o tempo pede (gotas, chão molhado e relâmpagos)'], ['raios', 'num', 7, 'Relâmpago a cada (segundos, na tempestade)'], ['trovao', 'audio', '', 'Som do trovão'], ['acende', 'range', 18.5, 'Luzes da cidade acendem às', [0, 24, 0.25]], ['apaga', 'range', 6, 'Luzes da cidade apagam às', [0, 24, 0.25]], ['aoAnoitecer', 'str', '', 'Evento ao anoitecer'], ['aoAmanhecer', 'str', '', 'Evento ao amanhecer']] },
    gerador: { label: 'Gerador', only: '3d', fields: [['tipo', 'select', 'cidade', 'O que gerar', [['cidade', 'Cidade (ruas, prédios, postes, árvores, carros)'], ['floresta', 'Floresta'], ['rochas', 'Pedras e rochas']]], ['semente', 'num', 1, 'Semente (mesmo número, mesmo resultado)'], ['quarteiroes', 'range', 5, 'Quarteirões por lado', [1, 12, 1]], ['quadra', 'num', 28, 'Tamanho do quarteirão'], ['rua', 'num', 10, 'Largura da rua'], ['alturaMin', 'num', 8, 'Altura mínima dos prédios'], ['alturaMax', 'num', 70, 'Altura máxima dos prédios'], ['centro', 'range', 0.7, 'Prédios mais altos no centro', [0, 1, 0.05]], ['densidade', 'range', 0.85, 'Lotes com prédio', [0.2, 1, 0.05]], ['parques', 'range', 0.12, 'Praças', [0, 0.5, 0.02]], ['estilo', 'select', 'mista', 'Estilo dos prédios', [['mista', 'Misturado'], ['moderna', 'Moderno (concreto e janelas)'], ['vidro', 'Escritórios de vidro'], ['tijolo', 'Antigo (tijolo)']]], ['janelasAcesas', 'range', 0.4, 'Janelas acesas à noite', [0, 1, 0.05]], ['postes', 'bool', true, 'Postes de luz'], ['arvores', 'bool', true, 'Árvores'], ['carros', 'bool', true, 'Carros estacionados'], ['solidos', 'bool', true, 'Sólidos (colisão)'], ['quantidade', 'num', 90, 'Quantidade'], ['raio', 'num', 40, 'Raio da área'], ['especie', 'select', 'mista', 'Árvores', [['mista', 'Misturadas'], ['pinheiro', 'Pinheiros'], ['folhosa', 'Copa redonda'], ['seca', 'Outono']]], ['tamMin', 'num', 0.8, 'Tamanho mínimo'], ['tamMax', 'num', 1.7, 'Tamanho máximo'], ['espaco', 'num', 3, 'Espaço mínimo entre um e outro'], ['pedras', 'bool', true, 'Pedras no meio da floresta'], ['achatar', 'range', 0.65, 'Achatar as pedras', [0.2, 1.2, 0.05]], ['cor', 'color', '#7d7870', 'Cor das pedras'], ['balanco', 'range', 0.14, 'Árvores balançam no vento', [0, 0.6, 0.02]]] },
    cardume: { label: 'Cardume', only: '3d', fields: [['on', 'bool', true, 'Nadando'], ['quantidade', 'num', 30, 'Quantos'], ['raio', 'num', 6, 'Raio onde eles nadam'], ['velocidade', 'num', 1.4, 'Velocidade'], ['tamanho', 'num', 0.35, 'Tamanho'], ['cor1', 'color', '#ffb347', 'Cor 1'], ['cor2', 'color', '#7fd4ff', 'Cor 2'], ['brilho', 'range', 0.12, 'Brilho próprio', [0, 1, 0.02]], ['modelo', 'model', '', 'Modelo (vazio = peixe pronto)'], ['profundidade', 'num', 3, 'Profundidade máxima'], ['fugir', 'bool', true, 'Fugir do jogador'], ['distanciaFuga', 'num', 3, 'Distância para fugir'], ['seguirComida', 'bool', false, 'Seguir comida'], ['ondular', 'bool', true, 'Ondular o corpo']] },
    filtroTela: { label: 'Filtro de tela', fields: [['on', 'bool', true, 'Ligado'], ['estilo', 'select', 'vhs', 'Estilo', [['vhs', 'Fita VHS'], ['crt', 'TV de tubo (CRT)'], ['camera', 'Câmera de segurança'], ['velho', 'Filme velho'], ['ps1', 'PS1 (pixels, 15 bits, vértice tremendo)'], ['8bit', '8 bits (poucas cores, pontilhado)'], ['gameboy', 'Game Boy (4 verdes)'], ['pixel', 'Pixelado'], ['personalizado', 'Personalizado']]], ['forca', 'range', 1, 'Força', [0, 1, 0.05]], ['curva', 'range', 0, 'Curvatura da tela', [0, 1.5, 0.05]], ['croma', 'range', 2.6, 'Cores separadas (px)', [0, 10, 0.1]], ['linhas', 'range', 0.22, 'Linhas', [0, 1, 0.01]], ['qtdLinhas', 'num', 0, 'Quantas linhas (0 = automático)'], ['mascara', 'range', 0, 'Grade de fósforo (RGB)', [0, 1, 0.05]], ['ruido', 'range', 0.12, 'Ruído', [0, 1, 0.01]], ['tremer', 'range', 0.6, 'Tremida e faixa de tracking', [0, 3, 0.05]], ['faixa', 'range', 0.6, 'Faixa clara rolando', [0, 2, 0.05]], ['borrao', 'range', 0.65, 'Cor borrada (VHS)', [0, 1, 0.05]], ['sat', 'range', 0.72, 'Cor (0 = preto e branco)', [0, 2, 0.05]], ['tom', 'color', '#fff3e6', 'Tom'], ['contraste', 'range', 1.06, 'Contraste', [0.5, 2, 0.01]], ['brilho', 'range', 1.06, 'Brilho da imagem', [0.3, 2.5, 0.01]], ['vinheta', 'range', 0.35, 'Cantos escuros', [0, 1, 0.05]], ['pisca', 'range', 0.2, 'Piscar', [0, 2, 0.05]], ['pixels', 'num', 0, 'Pixels (altura da imagem em pixels; 0 = normal)'], ['cores', 'num', 0, 'Tons por cor (0 = todos; 32 = PS1; 4 = 8 bits)'], ['paleta', 'select', 'livre', 'Paleta', [['livre', 'Livre'], ['gameboy', 'Game Boy (4 verdes)'], ['cinza', 'Tons de cinza'], ['ambar', 'Monitor âmbar']]], ['pontilhado', 'range', 0, 'Pontilhado (dithering)', [0, 1, 0.05]], ['vertice', 'range', 0, 'Vértices tremendo (PS1, 3D)', [0, 1, 0.05]], ['afim', 'range', 0, 'Textura deformando (PS1, 3D)', [0, 1, 0.05]]] },
    vigia: { label: 'Câmera de vigilância', fields: [['on', 'bool', true, 'Ligada'], ['nome', 'str', '', 'Nome da câmera (vazio usa o nome do objeto)'], ['fov', 'num', 60, 'Campo de visão'], ['largura', 'num', 320, 'Largura do vídeo (px)'], ['altura', 'num', 180, 'Altura do vídeo (px)'], ['fps', 'range', 12, 'Quadros por segundo', [1, 30, 1]], ['giro', 'range', 0, 'Giro automático (graus, 0 = parada)', [0, 180, 1]], ['giroTempo', 'num', 6, 'Tempo de cada ida do giro (segundos)'], ['estatica', 'range', 0.12, 'Estática', [0, 1, 0.01]], ['linhas', 'range', 0.3, 'Linhas de TV', [0, 1, 0.01]], ['tremer', 'range', 0.15, 'Imagem tremendo (VHS)', [0, 1, 0.01]], ['desbotar', 'range', 0.35, 'Cor desbotada', [0, 1, 0.01]], ['brilho', 'range', 1, 'Brilho da imagem', [0.3, 3, 0.05]], ['tom', 'color', '#ffffff', 'Tom da imagem (branco = sem tom)'], ['vinheta', 'range', 0.45, 'Cantos escuros', [0, 1, 0.01]], ['carimbo', 'bool', true, 'Mostrar nome, REC e relógio'], ['apagada', 'bool', false, 'Sem sinal (só estática)']] },
    rigido3d: { label: 'Corpo rígido 3D', only: '3d', fields: [['on', 'bool', true, 'Ligado'], ['tipo', 'select', 'dinamico', 'Tipo', [['dinamico', 'Dinâmico (cai e colide)'], ['fixo', 'Fixo']]], ['forma', 'select', 'caixa', 'Colisor', [['caixa', 'Caixa'], ['esfera', 'Esfera'], ['capsula', 'Cápsula']]], ['massa', 'num', 1, 'Massa'], ['atrito', 'range', 0.6, 'Atrito', [0, 1, 0.05]], ['quique', 'range', 0.05, 'Quique', [0, 1, 0.05]], ['junta', 'select', '', 'Junta', [['', 'Nenhuma'], ['fixa', 'Junta fixa'], ['bola', 'Junta esférica'], ['dobradica', 'Dobradiça']]], ['alvoJunta', 'entity', '', 'Objeto da junta'], ['ancoraX', 'num', 0, 'Âncora X'], ['ancoraY', 'num', 0, 'Âncora Y'], ['ancoraZ', 'num', 0, 'Âncora Z']] },
    body: { label: 'Física', fields: [['kind', 'select', 'dyn', 'Tipo', [['dyn', 'Dinâmico (cai e colide)'], ['static', 'Estático (parede, chão)'], ['trigger', 'Gatilho (só detecta)']]], ['gravity', 'bool', true, 'Gravidade'], ['w', 'num', 0, 'Largura da colisão (0 = auto)'], ['h', 'num', 0, 'Altura da colisão (0 = auto)'], ['d', 'num', 0, 'Profundidade (3D, 0 = auto)'], ['ox', 'num', 0, 'Hitbox: deslocar X'], ['oy', 'num', 0, 'Hitbox: deslocar Y'], ['oz', 'num', 0, 'Hitbox: deslocar Z (3D)'], ['bounce', 'range', 0, 'Quique', [0, 1, 0.05]], ['vx', 'num', 0, 'Velocidade X'], ['vy', 'num', 0, 'Velocidade Y'], ['vz', 'num', 0, 'Velocidade Z']] },
    audio: { label: 'Áudio', fields: [['clip', 'audio', '', 'Som'], ['autoplay', 'bool', true, 'Tocar ao iniciar'], ['loop', 'bool', false, 'Repetir'], ['music', 'bool', false, 'É música (troca suave)'], ['volume', 'range', 1, 'Volume', [0, 1, 0.05]], ['espacial', 'bool', false, 'Só perto da fonte (som no lugar)'], ['alcance', 'num', 0, 'Alcance (0 = automático)'], ['perto', 'num', 0, 'Volume cheio até (0 = automático)']] },
    nave: { label: 'Nave (jogador de tiro)', only: '2d', fields: [['vel', 'num', 126, 'Velocidade'], ['velFoco', 'num', 57, 'Velocidade no foco (Shift)'], ['raio', 'num', 2, 'Raio do ponto que leva dano'], ['tiro', 'select', 'leque', 'Tiro', [['leque', 'Leque (abre com o poder)'], ['reto', 'Reto duplo'], ['nenhum', 'Nenhum (eu faço no script)']]], ['poder', 'num', 1, 'Poder do tiro (1 a 4)'], ['cadencia', 'num', 0.083, 'Tempo entre tiros (s)'], ['velTiro', 'num', 480, 'Velocidade do tiro'], ['dano', 'num', 0.8, 'Dano do tiro'], ['corTiro', 'color', '#ffe066', 'Cor do tiro'], ['imgTiro', 'image', '', 'Imagem do tiro'], ['somTiro', 'audio', '', 'Som do tiro'], ['alfaTiro', 'range', 1, 'Opacidade do tiro', [0.1, 1, 0.05]], ['autoTiro', 'bool', false, 'Atira sozinho (tiro automático)'], ['misseis', 'bool', false, 'Mísseis teleguiados junto do tiro'], ['imgMissil', 'image', '', 'Imagem do míssil'], ['somMissil', 'audio', '', 'Som do míssil'], ['danoMissil', 'num', 2.4, 'Dano do míssil'], ['ponto', 'select', 'foco', 'Mostrar o ponto que leva dano', [['foco', 'Só no foco (Shift)'], ['sempre', 'Sempre'], ['nunca', 'Nunca']]], ['controle', 'bool', true, 'O jogador controla (desligue pra cenas)'], ['topo', 'num', 0, 'Espaço livre no topo (faixa do HUD)'], ['dash', 'bool', true, 'Dash no Espaço'], ['invencivel', 'num', 2.5, 'Invencível depois de levar dano (s)'], ['raspar', 'num', 12, 'Distância que conta como raspar na bala'], ['tela', 'bool', true, 'Não deixa sair da tela']] },
    inimigo: { label: 'Inimigo (de tiro)', only: '2d', fields: [['vida', 'num', 4, 'Vida'], ['raio', 'num', 7, 'Raio de colisão'], ['pontos', 'num', 100, 'Pontos'], ['mov', 'select', 'reto', 'Movimento', [['reto', 'Reto'], ['seno', 'Onda'], ['parar', 'Entra, para e vai embora'], ['deriva', 'À deriva, girando'], ['persegue', 'Persegue a nave'], ['nenhum', 'Nenhum (eu faço no script)']]], ['vx', 'num', -72, 'Velocidade X'], ['vy', 'num', 0, 'Velocidade Y'], ['amp', 'num', 30, 'Altura da onda'], ['freq', 'num', 3, 'Rapidez da onda'], ['paraX', 'num', 360, 'Para em X'], ['paraY', 'num', 0, 'Para em Y (0 = onde está)'], ['fica', 'num', 4, 'Fica parado (s)'], ['giro', 'num', 0, 'Gira (graus por segundo)'], ['padrao', 'select', 'mirado', 'Tiro', [['nenhum', 'Nenhum'], ['mirado', 'Mirado na nave'], ['leque', 'Leque mirado na nave'], ['anel', 'Anel'], ['espiral', 'Espiral']]], ['intervalo', 'num', 1.8, 'Tempo entre tiros (s)'], ['qtd', 'num', 1, 'Balas por tiro'], ['velBala', 'num', 114, 'Velocidade da bala'], ['abertura', 'num', 30, 'Abertura do leque (graus)'], ['corBala', 'color', '#ff4060', 'Cor da bala'], ['forma', 'select', 'o', 'Forma da bala', [['o', 'Bolinha'], ['m', 'Bola média'], ['x', 'Estrela'], ['a', 'Agulha']]], ['somTiro', 'audio', '', 'Som do tiro'], ['somAcerto', 'audio', '', 'Som quando leva tiro'], ['somMorte', 'audio', '', 'Som quando morre'], ['corExplosao', 'color', '#ffb040', 'Cor da explosão'], ['explosao', 'bool', true, 'Solta faíscas ao morrer'], ['some', 'bool', true, 'Some quando sai da tela']] },
    escada: { label: 'Escada (de subir)', only: '3d', fields: [['vel', 'num', 5, 'Velocidade de subida']] },
    esqueleto: { label: 'Esqueleto e animação', only: '3d', fields: [['tocar', 'anim', '', 'Animação ao começar'], ['repetir', 'bool', true, 'Repetir a animação inicial'], ['vel', 'num', 1, 'Velocidade das animações']] },
    movimento: { label: 'Movimento pronto', fields: [['tipo', 'select', 'oscilar', 'Tipo', [['oscilar', 'Oscilar (vai e volta)'], ['flutuar', 'Flutuar (sobe e desce)'], ['girar', 'Girar sem parar'], ['bala', 'Bala (anda reto pra frente)'], ['seguir', 'Seguir um objeto'], ['orbitar', 'Orbitar (dar voltas)'], ['piscar', 'Piscar'], ['sumir', 'Sumir aos poucos']]], ['eixo', 'select', 'x', 'Direção', [['x', 'X'], ['y', 'Y'], ['z', 'Z']]], ['dist', 'num', 0, 'Distância (0 = automática)'], ['vel', 'num', 0, 'Velocidade (0 = automática)'], ['alvo', 'str', '', 'Alvo (nome do objeto)'], ['vida', 'num', 0, 'Some depois de (segundos, 0 = nunca)'], ['on', 'bool', true, 'Ligado']] },
    animador: { label: 'Animador', fields: [['virar', 'select', 'nao', 'Virar o sprite pro lado que anda', [['nao', 'Não'], ['direita', 'Sim (o desenho olha pra direita)'], ['esquerda', 'Sim (o desenho olha pra esquerda)']]]] },
    runas: { label: 'Runas', graph: true, fields: [] },
    script: { label: 'Script JS', fields: [['code', 'code', DEFAULT_SCRIPT, 'Código']] }
  }
  const COMP_ORDER = ['sprite', 'shape', 'text', 'html', 'mesh', 'shader', 'esqueleto', 'animador', 'light', 'particles', 'chuva', 'liquido', 'mole', 'seguirHTML', 'fps', 'camera', 'vigia', 'ronda', 'sprite3d', 'navegar', 'filtroTela', 'agua', 'cardume', 'clima', 'gerador', 'rigido3d', 'body', 'movimento', 'audio', 'runas', 'script']
  function newComp (type) {
    const o = {}
    for (const f of COMP[type].fields) o[f[0]] = f[2]
    if (type === 'runas') Object.assign(o, { nodes: [], links: [], vars: [] })
    if (type === 'esqueleto') Object.assign(o, { ossos: [], anims: [], pose: {} })
    if (type === 'animador') Object.assign(o, { params: [], estados: [], trans: [], entrada: '' })
    return o
  }
  function newEntity (name, mode) {
    return { id: uid('e'), name: name || 'Objeto', active: true, layer: 'world', tag: '', x: 0, y: mode === '3d' ? 0.5 : 0, z: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1, c: {} }
  }
  function newScene (name, mode) {
    const s = { id: uid('s'), name: name || 'Cena', mode: mode || '2d', bg: mode === '3d' ? '#1b1633' : '#120e1c', gravity: mode === '3d' ? 20 : 1600, ambient: '#3b3458', sun: { color: '#fff1dc', power: mode === '3d' ? 0 : 1.05, yaw: 35, pitch: 55 }, fog: 0, ents: [] }
    if (mode === '3d') Object.assign(s, { ceu: 'rune', ceuTopo: '#120d24', ceuHorizonte: '#3a2d66', brilho: 0.3 })
    const cam = newEntity('Câmera', s.mode)
    cam.c.camera = newComp('camera')
    if (s.mode === '3d') {
      Object.assign(cam, { x: 0, y: 5, z: 10, rx: -24 })
      const sol = newEntity('Chão', '3d')
      Object.assign(sol, { y: 0, sx: 20, sz: 20 })
      sol.c.mesh = Object.assign(newComp('mesh'), { shape: 'plane', color: '#3c2f66', outline: 0 })
      sol.solido = true
      const sun = newEntity('Sol', '3d')
      Object.assign(sun, { x: -3, y: 8, z: 4, rx: -55, ry: 35 })
      sun.c.light = Object.assign(newComp('light'), { tipo: 'sol', color: '#fff1dc', power: 1.05 })
      const luz = newEntity('Luz', '3d')
      Object.assign(luz, { x: 2.5, y: 3, z: 2 })
      luz.c.light = newComp('light')
      s.ents.push(cam, sol, sun, luz)
    } else s.ents.push(cam)
    return s
  }
  const inlineFix = v => String(v).replace(/(?<![\w$.])(?:(?:window|self|top|parent|document)\.)?location\s*=(?!=)/g, '__runeLocation.href =').replace(/(?<![\w$.])(?:(?:window|self|top|parent|document)\.)?location(?=\s*\.)/g, '__runeLocation').replace(/(?<![\w$.])(?:(?:window|self|top|parent)\.)?close\(\)/g, '__runeClose()')
  function newProject (name, mode) {
    const s = newScene('Cena 1', mode)
    return { format: 'rune', version: 2, id: uid('p'), name: name || 'Meu Jogo', w: 1280, h: 720, pixel: false, expand: false, responsivo: false, start: s.id, scenes: [s], assets: [], globals: [], modules: [], html: '', css: '', webfonts: '' }
  }

  const loadImage = src => new Promise(res => {
    const im = new Image()
    im.onload = () => res(im)
    im.onerror = () => res(null)
    im.src = src
  })
  function dataBytes64 (url) {
    const raw = atob(String(url || '').split(',')[1] || '')
    const u = new Uint8Array(raw.length)
    let k = 0
    while (k < raw.length) {
      u[k] = raw.charCodeAt(k)
      k++
    }
    return u
  }
  const ESTICA_N = ['caix', 'crate', 'box', 'poca', 'puddle', 'placa', 'sign', 'porta', 'door', 'janela', 'window', 'quadro', 'painting', 'poster', 'cartaz', 'logo', 'decal', 'adesivo', 'mancha', 'stain', 'tapete', 'rug', 'tela', 'screen', 'monitor', 'rosto', 'face', 'alvo', 'target', 'moeda', 'coin', 'botao', 'button', 'icone', 'icon', 'emblema', 'bandeira', 'flag', 'foto', 'photo', 'retrato', 'portrait', 'livro', 'book', 'capa', 'cover', 'carta', 'card', 'dado', 'dice', 'tampa', 'bueiro', 'manhole', 'ralo', 'drain', 'buraco', 'hole', 'sangue', 'blood', 'pegada', 'footprint', 'seta', 'arrow', 'letreiro', 'sinal', 'barril', 'barrel', 'lixeira', 'garrafa', 'bottle', 'bau', 'chest', 'tv', 'mapa', 'relogio', 'clock', 'espelho', 'mirror', 'grafite', 'graffiti', 'pichacao', 'cofre', 'safe', 'presente', 'gift']
  class Assets {
    constructor () {
      this.img = {}
      this.esticar = {}
      this.font = {}
      this.pfont = {}
      this.audio = {}
      this.model = {}
      this.meta = {}
    }
    estAuto (nome, im) {
      const tk = String(nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
      if (tk.some(t => ESTICA_N.some(k => t.startsWith(k)))) return true
      if (!im || typeof document === 'undefined') return false
      try {
        const cv = document.createElement('canvas')
        cv.width = 24
        cv.height = 24
        const g = cv.getContext('2d')
        g.drawImage(im, 0, 0, 24, 24)
        const d = g.getImageData(0, 0, 24, 24).data
        let n = 0
        let i = 0
        while (i < 24) {
          for (const [x, y] of [[i, 0], [i, 23], [0, i], [23, i]]) if (d[(y * 24 + x) * 4 + 3] < 128) n++
          i++
        }
        return n / 96 > 0.35
      } catch (err) {
        return false
      }
    }
    async add (a, pronto) {
      this.meta[a.id] = a
      if (pronto && a.type === 'model') {
        this.model[a.id] = pronto
        return
      }
      try {
        if (a.type === 'image') {
          const frames = (await Promise.all((a.frames || []).map(loadImage))).filter(Boolean)
          this.img[a.id] = { frames, fps: a.fps || 8, w: frames[0] ? frames[0].naturalWidth : 1, h: frames[0] ? frames[0].naturalHeight : 1 }
          this.esticar[a.id] = this.estAuto(a.name, frames[0])
        } else if (a.type === 'font' && a.pixel) {
          const im = await loadImage(a.pixel.img)
          if (im) this.pfont[a.id] = Object.assign({ adv: 6, espaco: 4, topo: 0 }, a.pixel, { img: im, tintas: {}, idx: null })
          this.font[a.id] = 'monospace'
        } else if (a.type === 'font') {
          const fam = a.family || 'rf_' + a.id.replace(/[^a-z0-9]/gi, '')
          if (typeof FontFace !== 'undefined') {
            const ff = new FontFace(fam, `url(${a.src})`, { weight: String(a.weight || 'normal'), style: a.style || 'normal' })
            await ff.load()
            document.fonts.add(ff)
          }
          this.font[a.id] = fam
        } else if (a.type === 'audio') this.audio[a.id] = a.src
        else if (a.type === 'model' && a.fmt === 'glb') {
          let dados
          if (a.src.startsWith('data:')) dados = dataBytes64(a.src)
          else {
            const r = await fetch(a.src)
            if (!r.ok) throw new Error(r.statusText)
            dados = new Uint8Array(await r.arrayBuffer())
          }
          this.model[a.id] = await RUNE_TAREFAS.modelo('glb', dados, a.ajuste || null)
        }
        else if (a.type === 'model') this.model[a.id] = await RUNE_TAREFAS.modelo('obj', a.src, a.ajuste ? Object.assign({ real: true }, a.ajuste) : null)
      } catch (err) {
        console.warn('Rune: não deu pra carregar', a.name, err)
      }
    }
    async load (list) {
      await Promise.all((list || []).map(a => this.add(a)))
    }
    remove (id) {
      for (const k of ['img', 'font', 'pfont', 'audio', 'model', 'meta', 'esticar']) delete this[k][id]
    }
    family (id) {
      if (this.font[id]) return `"${this.font[id]}", system-ui, sans-serif`
      if (id === 'serif') return 'Georgia, "Times New Roman", serif'
      if (id === 'monospace') return '"JetBrains Mono", Consolas, monospace'
      if (id === 'cursive') return '"Comic Sans MS", cursive'
      return 'system-ui, -apple-system, "Segoe UI", sans-serif'
    }
  }

  let MEAS = null
  const measCtx = () => {
    if (!MEAS) MEAS = document.createElement('canvas').getContext('2d')
    return MEAS
  }
  const toStr = v => {
    if (v === null || v === undefined) return ''
    if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Math.round(v * 1000) / 1000)
    if (typeof v === 'object') return v.name !== undefined ? String(v.name) : JSON.stringify(v)
    return String(v)
  }
  const fillText = (s, e, globals) => toStr(s).replace(/\{([\wÀ-ÿ.]+)\}/g, (m, k) => {
    if (e && e.vars && k in e.vars) return toStr(e.vars[k])
    if (globals && k in globals) return toStr(globals[k])
    return m
  })
  function textLines (g, t, assets, e, globals) {
    const fam = assets ? assets.family(t.font) : 'system-ui'
    g.font = `${t.bold ? '800 ' : ''}${t.size || 32}px ${fam}`
    const out = []
    for (const para of fillText(t.text, e, globals).split('\n')) {
      if (!t.wrap || t.wrap <= 0) {
        out.push(para)
        continue
      }
      let line = ''
      for (const w of para.split(' ')) {
        const test = line ? line + ' ' + w : w
        if (g.measureText(test).width > t.wrap && line) {
          out.push(line)
          line = w
        } else line = test
      }
      out.push(line)
    }
    return out
  }
  function vis2D (e, assets, globals) {
    const c = e.c
    let w = 0
    let h = 0
    if (c.sprite) {
      const im = assets && assets.img[c.sprite.img]
      const iw = im ? im.w : 64
      const ih = im ? im.h : 64
      w = c.sprite.w || (c.sprite.h ? c.sprite.h * iw / ih : iw)
      h = c.sprite.h || (c.sprite.w ? c.sprite.w * ih / iw : ih)
    }
    if (c.shape) {
      w = Math.max(w, c.shape.w)
      h = Math.max(h, c.shape.h)
    }
    if (c.text) {
      const g = measCtx()
      const lines = textLines(g, c.text, assets, e, globals)
      const tw = Math.max(...lines.map(l => g.measureText(l).width), 4)
      w = Math.max(w, tw)
      h = Math.max(h, lines.length * (c.text.size || 32) * 1.2)
    }
    return { w, h }
  }
  function pivot2D (e, w) {
    const t = e.c.text
    if (!t || e.c.shape || e.c.sprite) return 0
    return t.align === 'left' ? w / 2 : t.align === 'right' ? -w / 2 : 0
  }
  function drawShape (g, s) {
    const w = s.w
    const h = s.h
    g.beginPath()
    if (s.kind === 'rect') g.rect(-w / 2, -h / 2, w, h)
    else if (s.kind === 'circle') g.ellipse(0, 0, Math.abs(w / 2), Math.abs(h / 2), 0, 0, Math.PI * 2)
    else if (s.kind === 'tri') {
      g.moveTo(0, -h / 2)
      g.lineTo(w / 2, h / 2)
      g.lineTo(-w / 2, h / 2)
      g.closePath()
    } else if (s.kind === 'star' || s.kind === 'hex') {
      const n = s.kind === 'star' ? 10 : 6
      let i = 0
      while (i < n) {
        const a = -Math.PI / 2 + i * Math.PI * 2 / n
        const k = s.kind === 'star' && i % 2 ? 0.45 : 1
        const px = Math.cos(a) * w / 2 * k
        const py = Math.sin(a) * h / 2 * k
        if (i) g.lineTo(px, py)
        else g.moveTo(px, py)
        i++
      }
      g.closePath()
    } else {
      const r = Math.max(0, Math.min(s.radius || 0, Math.abs(w) / 2, Math.abs(h) / 2))
      g.moveTo(-w / 2 + r, -h / 2)
      g.arcTo(w / 2, -h / 2, w / 2, h / 2, r)
      g.arcTo(w / 2, h / 2, -w / 2, h / 2, r)
      g.arcTo(-w / 2, h / 2, -w / 2, -h / 2, r)
      g.arcTo(-w / 2, -h / 2, w / 2, -h / 2, r)
      g.closePath()
    }
    if (s.fill) {
      g.fillStyle = s.fill
      g.fill()
    }
    if (s.line > 0 && s.stroke) {
      g.lineJoin = 'round'
      g.lineWidth = s.line
      g.strokeStyle = s.stroke
      g.stroke()
    }
  }
  let PARA = null
  const PLANOS = ['Fundo', 'Jogo', 'Frente', 'Efeitos']
  function planoIdx (P, e) {
    const l = P && Array.isArray(P.planos) && P.planos.length ? P.planos : PLANOS
    const i = l.indexOf(e.plano || 'Jogo')
    return i < 0 ? Math.max(0, l.indexOf('Jogo')) : i
  }
  const arred6 = v => Math.round(v * 1e6) / 1e6
  const H2 = {
    de (e) {
      const a = (Number(e.rz) || 0) * Math.PI / 180
      const c = Math.cos(a)
      const s = Math.sin(a)
      const sx = e.sx === undefined ? 1 : Number(e.sx)
      const sy = e.sy === undefined ? 1 : Number(e.sy)
      return [c * sx, s * sx, -s * sy, c * sy, Number(e.x) || 0, Number(e.y) || 0]
    },
    mul: (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]],
    inv (A) {
      const d = A[0] * A[3] - A[1] * A[2] || 1e-9
      return [A[3] / d, -A[1] / d, -A[2] / d, A[0] / d, (A[2] * A[5] - A[3] * A[4]) / d, (A[1] * A[4] - A[0] * A[5]) / d]
    },
    poe (e, m) {
      const sx = Math.hypot(m[0], m[1])
      e.x = arred6(m[4])
      e.y = arred6(m[5])
      e.rz = arred6(Math.atan2(m[1], m[0]) * 180 / Math.PI)
      e.sx = arred6(sx)
      e.sy = arred6(sx ? (m[0] * m[3] - m[1] * m[2]) / sx : 1)
    },
    trs: e => [Number(e.x) || 0, Number(e.y) || 0, Number(e.rz) || 0, e.sx === undefined ? 1 : Number(e.sx), e.sy === undefined ? 1 : Number(e.sy)]
  }
  const H3 = {
    de: e => R3D.M.trs(Number(e.x) || 0, Number(e.y) || 0, Number(e.z) || 0, Number(e.rx) || 0, Number(e.ry) || 0, Number(e.rz) || 0, e.sx === undefined ? 1 : Number(e.sx), e.sy === undefined ? 1 : Number(e.sy), e.sz === undefined ? 1 : Number(e.sz)),
    mul: (A, B) => R3D.M.mul(A, B),
    inv: A => R3D.M.inv(A),
    poe (e, m) {
      let kx = Math.hypot(m[0], m[1], m[2])
      const ky = Math.hypot(m[4], m[5], m[6]) || 1e-9
      const kz = Math.hypot(m[8], m[9], m[10]) || 1e-9
      const det = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5])
      if (det < 0) kx = -kx
      kx = kx || 1e-9
      const r00 = m[0] / kx
      const r10 = m[1] / kx
      const r20 = m[2] / kx
      const r11 = m[5] / ky
      const r02 = m[8] / kz
      const r12 = m[9] / kz
      const r22 = m[10] / kz
      const rx = Math.asin(clamp(-r12, -1, 1))
      const livre = Math.abs(Math.cos(rx)) > 1e-6
      const ry = livre ? Math.atan2(r02, r22) : Math.atan2(-r20, r00)
      const rz = livre ? Math.atan2(r10, r11) : 0
      const g = 180 / Math.PI
      e.x = arred6(m[12])
      e.y = arred6(m[13])
      e.z = arred6(m[14])
      e.rx = arred6(rx * g)
      e.ry = arred6(ry * g)
      e.rz = arred6(rz * g)
      e.sx = arred6(kx)
      e.sy = arred6(ky)
      e.sz = arred6(kz)
    },
    trs: e => [Number(e.x) || 0, Number(e.y) || 0, Number(e.z) || 0, Number(e.rx) || 0, Number(e.ry) || 0, Number(e.rz) || 0, e.sx === undefined ? 1 : Number(e.sx), e.sy === undefined ? 1 : Number(e.sy), e.sz === undefined ? 1 : Number(e.sz)]
  }
  const hierIgual = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-5)
  function hierCiclo (ents, filho, pai) {
    const ids = new Map(ents.map(e => [e.id, e]))
    let p = pai
    let n = 0
    while (p && n++ < 500) {
      if (p === filho) return true
      p = p.pai ? ids.get(p.pai) : null
    }
    return false
  }
  function hierDesc (ents, raiz) {
    const out = []
    const fila = [raiz.id]
    const vivos = ents.filter(e => e._alive !== false)
    while (fila.length) {
      const id = fila.shift()
      for (const e of vivos) {
        if (e.pai === id && e !== raiz && !out.includes(e)) {
          out.push(e)
          fila.push(e.id)
        }
      }
    }
    return out
  }
  function hierPassa (ents, tresDe, ossoMat) {
    const ids = new Map()
    for (const e of ents) if (e._alive !== false) ids.set(e.id, e)
    let mudou = false
    const feito = new Set()
    const passa = (e, pilha) => {
      if (feito.has(e)) return
      feito.add(e)
      const p = e.pai ? ids.get(e.pai) : null
      if (!p || pilha.has(p)) {
        if (e._hp) delete e._hp
        return
      }
      pilha.add(e)
      passa(p, pilha)
      const tres = tresDe(e)
      if (tresDe(p) !== tres) {
        if (e._hp) delete e._hp
        return
      }
      const H = tres ? H3 : H2
      let P = H.de(p)
      const osso = tres && e.paiOsso ? String(e.paiOsso) : ''
      if (osso && ossoMat) {
        const B = ossoMat(p, osso)
        if (B) P = H3.mul(P, B)
      }
      const ag = H.trs(e)
      const st = e._hp
      if (!st || st.pai !== p.id || st.osso !== osso || st.tres !== tres) {
        e._hp = { pai: p.id, osso, tres, loc: H.mul(H.inv(P), H.de(e)), pm: P, ult: ag }
        return
      }
      if (!hierIgual(ag, st.ult)) st.loc = H.mul(H.inv(st.pm), H.de(e))
      H.poe(e, H.mul(P, st.loc))
      const novo = H.trs(e)
      if (!hierIgual(novo, ag)) mudou = true
      st.pm = P
      st.ult = novo
    }
    for (const e of ids.values()) passa(e, new Set())
    return mudou
  }
  function hierRelativos (raiz, filhos, tres) {
    const H = tres ? H3 : H2
    const I = H.inv(H.de(raiz))
    return filhos.map(f => {
      const d = clone(f)
      H.poe(d, H.mul(I, H.de(f)))
      return d
    })
  }
  function hierCopia (raiz, velhoId, velhaM, filhos, tres) {
    const H = tres ? H3 : H2
    const T = velhaM ? H.mul(H.de(raiz), H.inv(velhaM)) : H.de(raiz)
    const mapa = new Map([[velhoId, raiz.id]])
    for (const f of filhos) mapa.set(f.id, uid('e'))
    return filhos.map(f => {
      const d = clone(f)
      d.id = mapa.get(f.id)
      d.pai = mapa.get(f.pai) || raiz.id
      H.poe(d, H.mul(T, H.de(f)))
      return d
    })
  }
  const BALA_SPR = new Map()
  function balaSprite (forma, cor, r) {
    const k = forma + '|' + cor + '|' + r
    const ja = BALA_SPR.get(k)
    if (ja) return ja
    const c = document.createElement('canvas')
    const x = c.getContext('2d')
    const T2 = Math.PI * 2
    if (forma === 'a') {
      c.width = 14
      c.height = 8
      x.globalAlpha = 0.55
      x.fillStyle = cor
      x.beginPath()
      x.ellipse(7, 4, 6.5, 3.6, 0, 0, T2)
      x.fill()
      x.globalAlpha = 1
      x.beginPath()
      x.ellipse(7, 4, 5, 2, 0, 0, T2)
      x.fill()
      x.fillStyle = '#ffffff'
      x.beginPath()
      x.ellipse(7.5, 4, 3, 1, 0, 0, T2)
      x.fill()
    } else if (forma === 'x') {
      c.width = 12
      c.height = 12
      x.fillStyle = cor
      x.globalAlpha = 0.5
      x.beginPath()
      x.moveTo(6, 0)
      x.lineTo(12, 6)
      x.lineTo(6, 12)
      x.lineTo(0, 6)
      x.fill()
      x.globalAlpha = 1
      x.beginPath()
      x.moveTo(6, 2)
      x.lineTo(10, 6)
      x.lineTo(6, 10)
      x.lineTo(2, 6)
      x.fill()
      x.fillStyle = '#ffffff'
      x.fillRect(5, 5, 2, 2)
    } else {
      const rr = Math.max(1.5, Number(r) || 3)
      const s = Math.ceil(rr * 2 + 6)
      const h = s / 2
      c.width = s
      c.height = s
      const gr = x.createRadialGradient(h, h, 0, h, h, h)
      gr.addColorStop(0, cor)
      gr.addColorStop(1, 'rgba(0,0,0,0)')
      x.globalAlpha = 0.6
      x.fillStyle = gr
      x.fillRect(0, 0, s, s)
      x.globalAlpha = 1
      x.fillStyle = cor
      x.beginPath()
      x.arc(h, h, rr, 0, T2)
      x.fill()
      x.fillStyle = '#ffffff'
      x.beginPath()
      x.arc(h, h, rr * 0.5, 0, T2)
      x.fill()
    }
    if (BALA_SPR.size > 300) BALA_SPR.clear()
    BALA_SPR.set(k, c)
    return c
  }
  const HUD_ANC = { tl: [0, 0], t: [0.5, 0], tr: [1, 0], l: [0, 0.5], c: [0.5, 0.5], r: [1, 0.5], bl: [0, 1], b: [0.5, 1], br: [1, 1] }
  const HUD_TIPOS = { texto: 'Texto', menu: 'Menu (lista de opções)', icones: 'Ícones repetidos', barra: 'Barra', imagem: 'Imagem', painel: 'Painel', grupo: 'Grupo' }
  const hudEspacos = new WeakMap()
  function hudItemNovo (tipo) {
    const it = { id: uid('h'), tipo, nome: HUD_TIPOS[tipo] || tipo, ancora: 'tl', x: 8, y: 8, alpha: 1, mostrar: '', anim: 'nenhuma' }
    if (tipo === 'texto') Object.assign(it, { texto: 'PONTOS {pontos:6}', fonte: '', tam: 12, negrito: true, cor: '#ffffff', contorno: '#000000', grossura: 0, sombra: true, alinhar: '', nitido: false })
    if (tipo === 'menu') Object.assign(it, { ancora: 't', x: 0, y: 100, itens: 'JOGAR\nOPÇÕES\nSAIR', valor: 'sel', travados: '', fonte: '', tam: 12, negrito: true, cor: '#8a9ac8', corSel: '#ffe14a', corTrava: '#3a4060', contorno: '#000000', grossura: 0, sombra: true, corSombra: '', espaco: 18, alinhar: 'center', setas: 'lados', nitido: false })
    if (tipo === 'icones') Object.assign(it, { img: '', vazio: '', valor: 'vidas', max: '3', espaco: 2, direcao: 'h', escala: 1 })
    if (tipo === 'barra') Object.assign(it, { valor: 'vida', max: '100', w: 120, h: 8, cor: '#ff4060', cor2: '', fundo: '#00000099', borda: '#ffffff', segmentos: 0, gap: 1, direcao: 'dir', suave: true })
    if (tipo === 'imagem') Object.assign(it, { img: '', escala: 1, viva: '' })
    if (tipo === 'painel') Object.assign(it, { w: 160, h: 20, cor: '#000000aa', borda: '', raio: 0 })
    if (tipo === 'grupo') Object.assign(it, { x: 0, y: 0, valor: '', aberto: true })
    return it
  }
  function hudVal (vars, nome) {
    const s = String(nome === undefined || nome === null ? '' : nome).trim()
    if (!s) return undefined
    if (s[0] === '@') {
      if (vars && typeof vars.__texto === 'function') return vars.__texto(s.slice(1).trim())
      return vars ? vars[s] : undefined
    }
    if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s)
    let v = vars
    for (const p of s.split('.')) {
      if (v === null || v === undefined) return undefined
      v = v[p]
    }
    return v
  }
  function hudCond (expr, vars) {
    const s = String(expr || '').trim()
    if (!s) return true
    if (s.includes('||')) return s.split('||').some(p => hudCond(p, vars))
    if (s.includes('&&')) return s.split('&&').every(p => hudCond(p, vars))
    const pg = /^(!?)\s*@(.+)$/.exec(s)
    if (pg && !/(>=|<=|==|!=)\s*[^\]]*$/.test(pg[2])) {
      const sel = pg[2].trim()
      const v = vars && typeof vars.__existe === 'function' ? vars.__existe(sel) : !!(vars && vars['@' + sel])
      return pg[1] ? !v : v
    }
    const m = /^(!?)\s*([\wÀ-ÿ.]+)\s*(?:(>=|<=|==|!=|>|<)\s*(.+))?$/.exec(s)
    if (!m) return true
    const v = hudVal(vars, m[2])
    if (!m[3]) return m[1] ? !v : !!v
    const t = m[4].trim()
    const b = /^(['"]).*\1$/.test(t) ? t.slice(1, -1) : isNaN(Number(t)) ? hudVal(vars, t) : Number(t)
    const op = m[3]
    const r = op === '==' ? String(v) === String(b) : op === '!=' ? String(v) !== String(b) : op === '>' ? v > b : op === '<' ? v < b : op === '>=' ? v >= b : v <= b
    return m[1] ? !r : r
  }
  function hudFmt (s, vars) {
    return String(s || '').replace(/\{@([^}]+)\}/g, (m, k) => toStr(hudVal(vars, '@' + k.trim()) || '')).replace(/\{([\wÀ-ÿ.]+)(?::([^}]*))?\}/g, (m, k, f) => {
      const v = hudVal(vars, k)
      const n = Number(v) || 0
      if (f && /^\d+$/.test(f)) return (n < 0 ? '-' : '') + String(Math.floor(Math.abs(n))).padStart(Number(f), '0')
      if (v === undefined) return ''
      if (f === ',') return Math.floor(n).toLocaleString('pt-BR')
      if (f === 'mm:ss') {
        const t = Math.max(0, Math.floor(n))
        return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0')
      }
      if (f && /^\.\d$/.test(f)) return n.toFixed(Number(f[1]))
      return toStr(v)
    })
  }
  function hudVars (hd) {
    const out = new Set()
    const pega = s => {
      for (const m of String(s || '').matchAll(/\{@([^}]+)\}/g)) out.add('@' + m[1].trim())
      for (const m of String(s || '').matchAll(/\{([\wÀ-ÿ.]+)/g)) out.add(m[1])
    }
    const nome = s => {
      for (const p of String(s || '').split(/&&|\|\|/)) {
        const t = p.trim()
        if (t && !/^-?\d+(\.\d+)?$/.test(t)) out.add(t.replace(/^!\s*/, '').split(t.includes('@') ? /\s*(?:>=|<=|==|!=)\s*/ : /\s*(?:>=|<=|==|!=|>|<)\s*/)[0].trim())
      }
    }
    for (const it of hd.itens || []) {
      if (it.tipo === 'texto') pega(it.texto)
      if (it.tipo === 'menu') {
        pega(it.itens)
        nome(it.valor)
        nome(it.travados)
      }
      if (it.tipo === 'icones' || it.tipo === 'barra') {
        nome(it.valor)
        nome(it.max)
        if (it.marcas && !/^[\d.,\s]+$/.test(String(it.marcas))) nome(it.marcas)
      }
      for (const k of HUD_NUMS) if (typeof it[k] === 'string' && isNaN(Number(it[k]))) nome(it[k])
      for (const k of HUD_CORES) if (typeof it[k] === 'string') pega(it[k])
      if (it.mostrar) nome(it.mostrar)
    }
    out.delete('')
    return Array.from(out)
  }
  function pixelTinta (pf, cor) {
    if (pf.tintas[cor]) return pf.tintas[cor]
    const c = document.createElement('canvas')
    c.width = pf.img.naturalWidth || pf.img.width
    c.height = pf.img.naturalHeight || pf.img.height
    const x = c.getContext('2d')
    x.drawImage(pf.img, 0, 0)
    x.globalCompositeOperation = 'source-in'
    x.fillStyle = cor
    x.fillRect(0, 0, c.width, c.height)
    pf.tintas[cor] = c
    return c
  }
  function pixelLargura (pf, s) {
    let w = 0
    for (const ch of s) w += ch === ' ' ? pf.espaco : pf.adv
    return Math.max(0, w - Math.max(0, pf.adv - (pf.glifo || pf.adv - 1)))
  }
  function pixelDesenha (g, pf, s, x, y, esc, cor) {
    const at = pixelTinta(pf, cor)
    if (!pf.idx) pf.idx = new Map(Array.from(pf.chars || '').map((c, i) => [c, i]))
    const cols = Math.max(1, Math.floor((pf.img.naturalWidth || pf.img.width) / pf.cw))
    let px = x
    for (const ch of s) {
      if (ch === ' ') {
        px += pf.espaco * esc
        continue
      }
      let i = pf.idx.get(ch)
      if (i === undefined) i = pf.idx.get(ch.toUpperCase())
      if (i === undefined) i = pf.idx.get(ch.toLowerCase())
      if (i === undefined) i = pf.idx.get('?')
      if (i !== undefined) g.drawImage(at, (i % cols) * pf.cw, Math.floor(i / cols) * pf.ch, pf.cw, pf.ch, px, y - pf.topo * esc, pf.cw * esc, pf.ch * esc)
      px += pf.adv * esc
    }
  }
  function pixelTextoCanvas (s, it, pf) {
    const alto = pf.alto || pf.ch
    const esc = Math.max(1, Math.round((Number(it.tam) || alto) / alto))
    const gr = Math.max(0, Math.round(Number(it.grossura) || 0)) * esc
    const w = pixelLargura(pf, s) * esc
    const pad = gr + esc
    const c = document.createElement('canvas')
    c.width = Math.max(1, w + pad * 2)
    c.height = Math.max(1, pf.ch * esc + pad * 2)
    const x = c.getContext('2d')
    x.imageSmoothingEnabled = false
    const y0 = pad + pf.topo * esc
    if (it.sombra) pixelDesenha(x, pf, s, pad + esc, y0 + esc, esc, it.corSombra || '#000000')
    if (gr) {
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) pixelDesenha(x, pf, s, pad + dx * gr, y0 + dy * gr, esc, it.contorno || '#000000')
    }
    pixelDesenha(x, pf, s, pad, y0, esc, it.cor || '#ffffff')
    return { c, ox: pad, oy: y0, w, h: alto * esc, px: true }
  }
  const HUD_TXT = new Map()
  function hudTextoCanvas (s, it, fam, pf) {
    const chave = [s, fam, it.tam, it.negrito, it.cor, it.contorno, it.grossura, it.sombra, it.nitido, it.corSombra, it.espLetra, it.brilho, it.corBrilho, it.larg, it.alinhar, pf ? 'p' : ''].join('|')
    const ja = HUD_TXT.get(chave)
    if (ja) return ja
    if (pf) {
      const r = pixelTextoCanvas(s, it, pf)
      if (HUD_TXT.size > 400) HUD_TXT.clear()
      HUD_TXT.set(chave, r)
      return r
    }
    const tam = Math.max(4, Number(it.tam) || 12)
    const gr = Math.max(0, Math.round(Number(it.grossura) || 0))
    const fonte = `${it.negrito ? '700 ' : ''}${tam}px ${fam}`
    const esp = Number(it.espLetra) || 0
    const bri = Math.max(0, Number(it.brilho) || 0)
    const m = measCtx()
    m.font = fonte
    m.letterSpacing = esp + 'px'
    const maxL = Math.max(0, Number(it.larg) || 0)
    const mede = t => Math.max(0, Math.ceil(m.measureText(t).width) - (esp > 0 ? esp : 0))
    let linhas = [s]
    if (maxL > 0) {
      linhas = []
      for (const par of s.split('\n')) {
        let atual = ''
        for (const pal of par.split(' ')) {
          const teste = atual ? atual + ' ' + pal : pal
          if (atual && mede(teste) > maxL) {
            linhas.push(atual)
            atual = pal
          } else atual = teste
        }
        linhas.push(atual)
      }
    }
    const largs = linhas.map(mede)
    const larg = maxL > 0 ? Math.min(maxL, Math.max(...largs)) : mede(s)
    m.letterSpacing = '0px'
    const altL = Math.round(tam * 1.35)
    const pad = 2 + gr + Math.ceil(bri * 1.5)
    const c = document.createElement('canvas')
    c.width = Math.max(1, larg + pad * 2 + 1)
    c.height = Math.max(1, Math.ceil(tam * 1.25) + (linhas.length - 1) * altL + pad * 2 + 1)
    const x = c.getContext('2d')
    x.font = fonte
    x.letterSpacing = esp + 'px'
    x.textBaseline = 'top'
    const pinta = (cor, dx, dy) => {
      x.fillStyle = cor
      linhas.forEach((l, i) => {
        const lx = it.alinhar === 'right' ? larg - largs[i] : it.alinhar === 'center' ? (larg - largs[i]) / 2 : 0
        x.fillText(l, pad + dx + lx, pad + dy + i * altL)
      })
    }
    if (bri) {
      x.save()
      x.shadowColor = it.corBrilho || it.cor || '#ffffff'
      x.shadowBlur = bri
      pinta(it.cor || '#ffffff', 0, 0)
      x.restore()
    }
    if (it.sombra) pinta(it.corSombra || 'rgba(0,0,0,0.85)', 1, 1)
    if (gr) {
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) pinta(it.contorno || '#000000', dx * gr, dy * gr)
    }
    pinta(it.cor || '#ffffff', 0, 0)
    if (it.nitido) {
      const d = x.getImageData(0, 0, c.width, c.height)
      let i = 3
      while (i < d.data.length) {
        d.data[i] = d.data[i] > 110 ? 255 : 0
        i += 4
      }
      x.putImageData(d, 0, 0)
    }
    const r = { c, ox: pad, oy: pad, w: larg, h: tam + (linhas.length - 1) * altL, px: !!it.nitido }
    if (HUD_TXT.size > 400) HUD_TXT.clear()
    HUD_TXT.set(chave, r)
    return r
  }
  function hudQuadro (assets, id, t) {
    const im = id && assets.img ? assets.img[id] : null
    if (!im || !im.frames.length) return null
    const f = im.frames[Math.floor(t * (im.fps || 8)) % im.frames.length]
    return { f, w: im.w, h: im.h }
  }
  function noveFatias (g, im, x, y, w, h, b, k) {
    const iw = im.naturalWidth || im.width
    const ih = im.naturalHeight || im.height
    const bb = Math.max(0, Math.min(Number(b) || 0, iw / 2, ih / 2))
    const d = bb * (Number(k) || 1)
    const sx = [0, bb, iw - bb, iw]
    const sy = [0, bb, ih - bb, ih]
    const dx = [x, x + d, x + w - d, x + w]
    const dy = [y, y + d, y + h - d, y + h]
    let i = 0
    while (i < 3) {
      let j = 0
      while (j < 3) {
        const sw = sx[i + 1] - sx[i]
        const sh = sy[j + 1] - sy[j]
        const ww = dx[i + 1] - dx[i]
        const hh = dy[j + 1] - dy[j]
        if (sw > 0 && sh > 0 && ww > 0 && hh > 0) g.drawImage(im, sx[i], sy[j], sw, sh, dx[i], dy[j], ww, hh)
        j++
      }
      i++
    }
  }
  function hudAnim (it, st, alpha, t, editor) {
    let a2 = alpha
    let sc = 1
    let dx = 0
    let dy = 0
    let rot = 0
    if (it.anim === 'piscando' && !editor) a2 *= Math.floor(t * 3.75) % 2 ? 0 : 1
    if (it.anim === 'flutuar') {
      const f = Number(it.forcaTremer) || 1
      dy = Math.sin(t * 2.4) * 4 * f
      rot = Math.sin(t * 1.2) * 0.04 * f
    }
    const a = st.a
    if (a !== undefined) {
      if (it.anim === 'pulo' && a < 0.25) sc = 1 + 0.35 * (1 - a / 0.25)
      if (it.anim === 'piscar' && a < 0.6) a2 *= Math.floor(a * 16) % 2 ? 0.15 : 1
      if (it.anim === 'tremer' && a < 0.35) dx = Math.sin(a * 90) * 3 * (1 - a / 0.35) * (Number(it.forcaTremer) || 1)
    }
    return { alpha: a2, sc, dx, dy, rot }
  }
  function hudVisivel (it, st, vars, dt, editor) {
    const mostra = (editor && editor.sel === it.id) || !((!editor || editor.conds) && !hudCond(it.mostrar, vars))
    const fade = Number(it.fade) || 0
    if (fade > 0 && !editor) {
      if (st.v === undefined) st.v = mostra ? 1 : 0
      st.v = clamp(st.v + (mostra ? 1 : -1) * dt / fade, 0, 1)
    } else st.v = mostra ? 1 : 0
    return st.v > 0
  }
  function hudGrupos (hd, vars, estado, dt, t, editor) {
    const G = new Map()
    for (const it of hd.itens) if (it.tipo === 'grupo') G.set(it.id, it)
    const res = new Map()
    const calc = (gid, n) => {
      if (res.has(gid)) return res.get(gid)
      const gr = G.get(gid)
      if (!gr || n > 20) return null
      const st = estado.get(gr.id) || {}
      estado.set(gr.id, st)
      let vis = !gr.oculto && hudVisivel(gr, st, vars, dt, editor)
      const chave = gr.valor ? String(hudVal(vars, gr.valor)) : ''
      if (st.ult !== undefined && st.ult !== chave && gr.anim && gr.anim !== 'nenhuma') st.a = 0
      st.ult = chave
      if (st.a !== undefined) st.a += dt
      const an = hudAnim(gr, st, (gr.alpha === undefined ? 1 : Number(gr.alpha)) * st.v, t, editor)
      let dx = (Number(gr.x) || 0) + an.dx
      let dy = (Number(gr.y) || 0) + an.dy
      let alpha = an.alpha
      const pai = gr.grupo ? calc(gr.grupo, n + 1) : null
      if (pai) {
        dx += pai.dx
        dy += pai.dy
        alpha *= pai.alpha
        vis = vis && pai.vis
      }
      const r = { dx, dy, alpha, vis }
      res.set(gid, r)
      return r
    }
    for (const id of G.keys()) calc(id, 0)
    return res
  }
  const HUD_NUMS = ['x', 'y', 'w', 'h']
  const HUD_CORES = ['cor', 'cor2', 'fundo', 'borda', 'vazio', 'corSel', 'corTrava', 'contorno', 'corSombra', 'marcaCor']
  function hudResolve (it, vars) {
    let o = it
    for (const k of HUD_NUMS) {
      const v = it[k]
      if (typeof v === 'string' && v.trim() && isNaN(Number(v))) {
        if (o === it) o = Object.assign({}, it)
        o[k] = Number(hudVal(vars, v)) || 0
      }
    }
    for (const k of HUD_CORES) {
      const v = it[k]
      if (typeof v === 'string' && v.indexOf('{') >= 0) {
        if (o === it) o = Object.assign({}, it)
        o[k] = hudFmt(v, vars)
      }
    }
    return o
  }
  function hudDraw (g, hd, vars, assets, W, H, estado, dt, t, editor, fx) {
    const caixas = []
    if (!hd || !hd.itens) return caixas
    const grupos = hudGrupos(hd, vars, estado, dt, t, editor)
    const offX = fx ? Number(fx.dx) || 0 : 0
    const offY = fx ? Number(fx.dy) || 0 : 0
    for (const it0 of hd.itens) {
      if (it0.oculto || it0.tipo === 'grupo') continue
      const it = hudResolve(it0, vars)
      const gp = it.grupo ? grupos.get(it.grupo) : null
      if (it.grupo && gp && !gp.vis) continue
      const st = estado.get(it.id) || {}
      estado.set(it.id, st)
      if (!hudVisivel(it, st, vars, dt, editor)) continue
      let w = 0
      let h = 0
      let chave = ''
      let txt = null
      let fam = ''
      let ic = null
      let vazio = null
      let n = 0
      let mx = 0
      let r = 0
      const esc = Number(it.escala) || 1
      if (it.tipo === 'texto') {
        const s = hudFmt(it.texto, vars)
        chave = s
        fam = assets.family ? assets.family(it.fonte || '') : 'system-ui, sans-serif'
        txt = hudTextoCanvas(s, it, fam, assets.pfont ? assets.pfont[it.fonte] : null)
        w = txt.w
        h = txt.h
      } else if (it.tipo === 'menu') {
        fam = assets.family ? assets.family(it.fonte || '') : 'system-ui, sans-serif'
        const pf = assets.pfont ? assets.pfont[it.fonte] : null
        const sel = Math.round(Number(hudVal(vars, it.valor)) || 0)
        const tv = hudVal(vars, it.travados)
        const trav = new Set((Array.isArray(tv) ? tv : tv === undefined || tv === null || tv === '' || tv === false ? [] : String(tv).split(',')).map(x => Number(x)))
        const gap = Number(it.espaco) || 16
        const linhas = hudFmt(String(it.itens || ''), vars).split('\n').map((l, i) => {
          const cor = trav.has(i) ? it.corTrava || '#3a4060' : i === sel ? it.corSel || '#ffe14a' : it.cor || '#8a9ac8'
          return { i, cor, c: hudTextoCanvas(l, Object.assign({}, it, { cor }), fam, pf) }
        })
        const seta = (ch, cor) => hudTextoCanvas(ch, Object.assign({}, it, { cor }), fam, pf)
        w = linhas.reduce((m, l) => Math.max(m, l.c.w), 0)
        h = linhas.length ? (linhas.length - 1) * gap + linhas[0].c.h : 0
        txt = { linhas, sel, gap, seta }
        chave = sel
      } else if (it.tipo === 'icones') {
        ic = hudQuadro(assets, it.img, t)
        vazio = hudQuadro(assets, it.vazio, t)
        n = clamp(Math.round(Number(hudVal(vars, it.valor)) || 0), 0, 60)
        mx = clamp(Math.round(Number(hudVal(vars, it.max)) || 0), 0, 60)
        const tot = Math.max(n, vazio ? mx : 0)
        const iw = (ic || vazio || { w: 8 }).w * esc
        const ih = (ic || vazio || { h: 8 }).h * esc
        const sp = Number(it.espaco) || 0
        w = it.direcao === 'v' ? iw : Math.max(iw, tot * iw + Math.max(0, tot - 1) * sp)
        h = it.direcao === 'v' ? Math.max(ih, tot * ih + Math.max(0, tot - 1) * sp) : ih
        chave = n
      } else if (it.tipo === 'barra') {
        const v = Number(hudVal(vars, it.valor)) || 0
        const m = Number(hudVal(vars, it.max)) || 0
        const alvo = m > 0 ? clamp(v / m, 0, 1) : 0
        if (st.r === undefined || !it.suave || editor) st.r = alvo
        else st.r += (alvo - st.r) * Math.min(1, dt * 10)
        r = st.r
        w = Number(it.w) || 0
        h = Number(it.h) || 0
        chave = v
      } else if (it.tipo === 'imagem') {
        const vv = it.viva && fx && fx.viva ? fx.viva(it.viva) : null
        ic = vv ? { f: vv, w: vv.width, h: vv.height } : hudQuadro(assets, it.img, t)
        w = vv && Number(it.w) > 0 ? Number(it.w) : ic ? ic.w * esc : 16
        h = vv && Number(it.h) > 0 ? Number(it.h) : ic ? ic.h * esc : 16
      } else {
        w = Number(it.w) || 0
        h = Number(it.h) || 0
      }
      if (st.ult !== undefined && st.ult !== chave && it.anim && it.anim !== 'nenhuma') st.a = 0
      st.ult = chave
      if (st.a !== undefined) st.a += dt
      const [ax, ay] = HUD_ANC[it.ancora] || HUD_ANC.tl
      const ox = Number(it.x) || 0
      const oy = Number(it.y) || 0
      const px = ax === 0 ? ox : ax === 1 ? W - ox : W / 2 + ox
      const py = ay === 0 ? oy : ay === 1 ? H - oy : H / 2 + oy
      const pvx = it.tipo === 'texto' && it.alinhar ? ({ left: 0, center: 0.5, right: 1 })[it.alinhar] : ax
      const x0 = Math.round(px - w * (pvx === undefined ? ax : pvx) + offX + (gp ? gp.dx : 0))
      const y0 = Math.round(py - h * ay + offY + (gp ? gp.dy : 0))
      caixas.push({ id: it.id, x: x0, y: y0, w, h, grupo: it.grupo || '' })
      const an = hudAnim(it, st, (it.alpha === undefined ? 1 : Number(it.alpha)) * st.v * (gp ? gp.alpha : 1), t, editor)
      const alpha = an.alpha
      const sc = an.sc
      const dx = an.dx
      const dy = an.dy || 0
      const rot = an.rot || 0
      const mold = it.moldura ? hudQuadro(assets, it.moldura, t) : null
      const mPad = Number(it.mPad) || 0
      const moldura = () => {
        if (!mold) return
        const lisa = g.imageSmoothingEnabled
        g.imageSmoothingEnabled = false
        noveFatias(g, mold.f, x0 - mPad, y0 - mPad, w + mPad * 2, h + mPad * 2, it.mBorda === undefined ? 4 : it.mBorda, it.mEscala || 1)
        g.imageSmoothingEnabled = lisa
      }
      g.save()
      g.globalAlpha = clamp(alpha, 0, 1)
      if (sc !== 1) {
        const cx = x0 + w / 2
        const cy = y0 + h / 2
        g.translate(cx, cy)
        g.scale(sc, sc)
        g.translate(-cx, -cy)
      }
      g.translate(dx, dy)
      if (rot) {
        const cx = x0 + w / 2
        const cy = y0 + h / 2
        g.translate(cx, cy)
        g.rotate(rot)
        g.translate(-cx, -cy)
      }
      const incl = it.tipo === 'barra' ? Number(it.incl) || 0 : 0
      if (incl && h) {
        g.translate(x0, y0 + h)
        g.transform(1, 0, -incl / h, 1, 0, 0)
        g.translate(-x0, -(y0 + h))
      }
      if (it.mAtras) moldura()
      if (it.tipo === 'texto') {
        const lisa = g.imageSmoothingEnabled
        if (txt.px) g.imageSmoothingEnabled = false
        g.drawImage(txt.c, x0 - txt.ox, y0 - txt.oy)
        g.imageSmoothingEnabled = lisa
      } else if (it.tipo === 'menu') {
        const lisa = g.imageSmoothingEnabled
        g.imageSmoothingEnabled = false
        const al = it.alinhar || 'center'
        const bob = editor ? 0 : Math.floor(t * 60 / 8) % 2
        for (const l of txt.linhas) {
          const lx = Math.round(al === 'left' ? x0 : al === 'right' ? x0 + w - l.c.w : x0 + (w - l.c.w) / 2)
          const ly = y0 + l.i * txt.gap
          g.drawImage(l.c.c, lx - l.c.ox, ly - l.c.oy)
          if (l.i === txt.sel && it.setas !== 'nenhuma') {
            const a = txt.seta('►', l.cor)
            if (it.setas === 'esquerda') g.drawImage(a.c, lx - a.w - 9 - a.ox, ly - a.oy)
            else {
              const b = txt.seta('◄', l.cor)
              g.drawImage(a.c, lx - a.w - 5 - bob - a.ox, ly - a.oy)
              g.drawImage(b.c, lx + l.c.w + 5 + bob - b.ox, ly - b.oy)
            }
          }
        }
        g.imageSmoothingEnabled = lisa
      } else if (it.tipo === 'icones') {
        const iw = (ic || vazio || { w: 8 }).w * esc
        const ih = (ic || vazio || { h: 8 }).h * esc
        const sp = Number(it.espaco) || 0
        const tot = Math.max(n, vazio ? mx : 0)
        let i = 0
        while (i < tot) {
          const q = i < n ? ic : vazio
          const qx = it.direcao === 'v' ? x0 : x0 + i * (iw + sp)
          const qy = it.direcao === 'v' ? y0 + i * (ih + sp) : y0
          if (q) g.drawImage(q.f, qx, qy, iw, ih)
          else if (i < n) {
            g.fillStyle = '#ff4060'
            g.fillRect(qx, qy, iw, ih)
          }
          i++
        }
      } else if (it.tipo === 'barra') {
        const imC = hudQuadro(assets, it.imgCheia, t)
        const imV = hudQuadro(assets, it.imgFundo, t)
        if (imV && !(Number(it.segmentos) > 1)) g.drawImage(imV.f, x0, y0, w, h)
        else if (it.fundo && !(Number(it.segmentos) > 1)) {
          g.fillStyle = it.fundo
          g.fillRect(x0, y0, w, h)
        }
        const enche = (bx, by, bw, bh) => {
          if (bw <= 0 || bh <= 0) return
          if (it.cor2) {
            const gr = it.direcao === 'cima' ? g.createLinearGradient(x0, y0 + h, x0, y0) : g.createLinearGradient(x0, y0, x0, y0 + h)
            gr.addColorStop(0, it.cor || '#ff4060')
            gr.addColorStop(1, it.cor2)
            g.fillStyle = gr
          } else g.fillStyle = it.cor || '#ff4060'
          g.fillRect(bx, by, bw, bh)
        }
        const seg = Math.max(0, Math.round(Number(it.segmentos) || 0))
        if (seg > 1) {
          const cheios = Math.ceil(r * seg - 0.001)
          const gp = it.gap === undefined ? 1 : Math.max(0, Number(it.gap) || 0)
          const vert = it.direcao === 'cima'
          const tam = ((vert ? h : w) - (seg - 1) * gp) / seg
          let i = 0
          while (i < seg) {
            const k = it.direcao === 'esq' ? seg - 1 - i : i
            const bx = vert ? x0 : x0 + k * (tam + gp)
            const by = vert ? y0 + h - (i + 1) * tam - i * gp : y0
            if (i < cheios) enche(bx, by, vert ? w : tam, vert ? tam : h)
            else if (it.vazio) {
              g.fillStyle = it.vazio
              g.fillRect(bx, by, vert ? w : tam, vert ? tam : h)
            }
            i++
          }
        } else if (imC) {
          const iw = imC.f.naturalWidth || imC.f.width
          const ih = imC.f.naturalHeight || imC.f.height
          if (r > 0 && it.direcao === 'cima') g.drawImage(imC.f, 0, ih * (1 - r), iw, ih * r, x0, y0 + h * (1 - r), w, h * r)
          else if (r > 0 && it.direcao === 'esq') g.drawImage(imC.f, iw * (1 - r), 0, iw * r, ih, x0 + w * (1 - r), y0, w * r, h)
          else if (r > 0) g.drawImage(imC.f, 0, 0, iw * r, ih, x0, y0, w * r, h)
        } else if (it.direcao === 'cima') enche(x0, y0 + h * (1 - r), w, h * r)
        else if (it.direcao === 'esq') enche(x0 + w * (1 - r), y0, w * r, h)
        else enche(x0, y0, w * r, h)
        if (it.borda) {
          g.strokeStyle = it.borda
          g.lineWidth = 1
          g.strokeRect(x0 - 0.5, y0 - 0.5, w + 1, h + 1)
        }
        if (it.marcas) {
          const mv = /^[\d.,\s]+$/.test(String(it.marcas)) ? String(it.marcas) : hudVal(vars, it.marcas)
          const lista = Array.isArray(mv) ? mv : String(mv === undefined || mv === null ? '' : mv).split(',')
          g.fillStyle = it.marcaCor || '#ffffff'
          for (const m of lista) {
            const f = Number(m)
            if (!(f > 0 && f < 1)) continue
            if (it.direcao === 'cima') g.fillRect(x0 - 1, Math.round(y0 + h * (1 - f)), w + 2, 1)
            else g.fillRect(Math.round(it.direcao === 'esq' ? x0 + w * (1 - f) : x0 + w * f), y0 - 1, 1, h + 2)
          }
        }
      } else if (it.tipo === 'imagem') {
        if (ic) g.drawImage(ic.f, x0, y0, w, h)
        else if (editor) {
          g.strokeStyle = '#ffffff55'
          g.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1)
        }
      } else {
        g.fillStyle = it.cor || '#000000aa'
        const rr = Math.max(0, Number(it.raio) || 0)
        g.beginPath()
        if (rr && g.roundRect) g.roundRect(x0, y0, w, h, rr)
        else g.rect(x0, y0, w, h)
        g.fill()
        if (it.borda && rr) {
          g.strokeStyle = it.borda
          g.lineWidth = 1
          g.stroke()
        } else if (it.borda) {
          const bl = Math.max(1, Number(it.bordaLarg) || 1)
          g.fillStyle = it.borda
          g.fillRect(x0, y0, w, bl)
          g.fillRect(x0, y0 + h - bl, w, bl)
          g.fillRect(x0, y0, bl, h)
          g.fillRect(x0 + w - bl, y0, bl, h)
        }
        if (it.bordaEsq) {
          g.fillStyle = it.bordaEsq
          g.fillRect(x0, y0, Math.max(1, Number(it.bordaEsqLarg) || 3), h)
        }
      }
      if (!it.mAtras) moldura()
      g.restore()
    }
    return caixas
  }
  const SILH = new WeakMap()
  function silhueta (fr) {
    const ja = SILH.get(fr)
    if (ja) return ja
    const c = document.createElement('canvas')
    c.width = fr.naturalWidth || fr.width || 1
    c.height = fr.naturalHeight || fr.height || 1
    const x = c.getContext('2d')
    x.drawImage(fr, 0, 0)
    x.globalCompositeOperation = 'source-in'
    x.fillStyle = '#ffffff'
    x.fillRect(0, 0, c.width, c.height)
    SILH.set(fr, c)
    return c
  }
  function drawEnt2D (g, e, assets, editor, globals) {
    const c = e.c
    g.save()
    const pk = !editor && PARA && c.sprite && Number(c.sprite.parallax) > 0 ? Math.min(1, Number(c.sprite.parallax)) : 0
    g.translate((e.x || 0) + (pk ? PARA[0] * pk : 0), (e.y || 0) + (pk ? PARA[1] * pk : 0))
    if (e.rz) g.rotate(e.rz * Math.PI / 180)
    g.scale(e.sx === undefined ? 1 : e.sx, e.sy === undefined ? 1 : e.sy)
    const base = g.globalAlpha
    if (c.shape) {
      g.globalAlpha = base * (c.shape.alpha === undefined ? 1 : c.shape.alpha)
      drawShape(g, c.shape)
    }
    if (c.sprite) {
      const s = c.sprite
      const im = assets && assets.img[s.img]
      const v = vis2D({ c: { sprite: s } }, assets)
      g.globalAlpha = base * (s.alpha === undefined ? 1 : s.alpha)
      if (im && im.frames.length) {
        const fps = s.fps || im.fps || 8
        const n = im.frames.length
        const f = s.play && n > 1 ? (Math.floor((s.frame || 0) + (e._t || 0) * fps) % n + n) % n : clamp(Math.floor(s.frame || 0), 0, n - 1)
        if (s.flipX) g.scale(-1, 1)
        const cr = crispOf(g, assets, s.img, im, s.repetir ? 1 : v.w / Math.max(1, im.w || 1))
        const sm = g.imageSmoothingEnabled
        if (cr !== null) g.imageSmoothingEnabled = !cr
        const fr = im.frames[f]
        if (s.repetir && fr) {
          let pc = PATS.get(fr)
          if (!pc || pc.g !== g) {
            pc = { g, p: g.createPattern(fr, 'repeat') }
            PATS.set(fr, pc)
          }
          if (pc.p) {
            const iw = im.w || fr.width || 1
            const ih = im.h || fr.height || 1
            const fw = fr.naturalWidth || fr.width || iw
            const fh = fr.naturalHeight || fr.height || ih
            if (pc.p.setTransform && typeof DOMMatrix === 'function') pc.p.setTransform(new DOMMatrix([iw / fw, 0, 0, ih / fh, -v.w / 2, -v.h / 2]))
            g.fillStyle = pc.p
            g.fillRect(-v.w / 2, -v.h / 2, v.w, v.h)
          }
        } else {
          g.drawImage(fr, -v.w / 2, -v.h / 2, v.w, v.h)
          if (!editor && e._pisca > 0) {
            const a0 = g.globalAlpha
            g.globalAlpha = a0 * 0.55
            g.drawImage(silhueta(fr), -v.w / 2, -v.h / 2, v.w, v.h)
            g.globalAlpha = a0
          }
        }
        g.imageSmoothingEnabled = sm
        if (s.flipX) g.scale(-1, 1)
      } else if (editor) {
        g.fillStyle = 'rgba(126,243,255,0.12)'
        g.fillRect(-v.w / 2, -v.h / 2, v.w, v.h)
        g.strokeStyle = 'rgba(126,243,255,0.6)'
        g.setLineDash([6, 4])
        g.lineWidth = 2
        g.strokeRect(-v.w / 2, -v.h / 2, v.w, v.h)
        g.setLineDash([])
      }
    }
    if (c.text) {
      const t = c.text
      g.globalAlpha = base * (t.alpha === undefined ? 1 : t.alpha)
      const lines = textLines(g, t, assets, e, globals)
      const lh = (t.size || 32) * 1.2
      g.textAlign = t.align || 'center'
      g.textBaseline = 'middle'
      const v = vis2D({ c: { text: t }, vars: e.vars }, assets, globals)
      const ox = pivot2D(e, v.w) + (t.align === 'left' ? -v.w / 2 : t.align === 'right' ? v.w / 2 : 0)
      lines.forEach((ln, i) => {
        const y = (i - (lines.length - 1) / 2) * lh
        if (t.line > 0) {
          g.lineJoin = 'round'
          g.lineWidth = t.line * 2
          g.strokeStyle = t.stroke || '#000'
          g.strokeText(ln, ox, y)
        }
        g.fillStyle = t.color || '#fff'
        g.fillText(ln, ox, y)
      })
    }
    g.globalAlpha = base
    if (editor && !c.shape && !c.sprite && !c.text && !e.grupo) {
      g.strokeStyle = 'rgba(178,140,255,0.8)'
      g.fillStyle = 'rgba(178,140,255,0.12)'
      g.lineWidth = 2
      g.setLineDash([5, 4])
      g.beginPath()
      g.rect(-22, -22, 44, 44)
      g.fill()
      g.stroke()
      g.setLineDash([])
      g.fillStyle = 'rgba(236,232,255,0.9)'
      g.font = '700 18px system-ui, sans-serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(c.camera ? '🎥' : c.audio ? '♪' : c.runas || c.script ? 'ᚱ' : '◇', 0, 1)
    }
    g.restore()
  }

  const NODES = {}
  const CATS = [['Eventos', '#d6455a'], ['Fluxo', '#8d88a8'], ['Objeto', '#3d7fe0'], ['Visual', '#25b39e'], ['Física', '#e0882e'], ['Áudio', '#d651a8'], ['Cena', '#8b55e0'], ['Entrada', '#d8b43a'], ['Variáveis', '#4cb85a'], ['Matemática', '#8cc63f'], ['Texto', '#ea74a6'], ['Código', '#33c7e6'], ['Depuração', '#b9b5c9']]
  const def = (id, cat, title, o) => {
    NODES[id] = Object.assign({ id, cat, title, ins: [], outs: [], props: [] }, o)
  }
  const X = ['in', 'exec', null, '']
  const THEN = ['then', 'exec', null, '']
  const O = ['o', 'obj', '', 'Objeto']
  const keyFilter = (n, k) => {
    const want = (n.p && n.p.key) || 'Space'
    return want === '*' || want === k
  }
  def('ev_start', 'Eventos', 'Ao Iniciar', { ev: 'start', outs: [THEN], help: 'Roda uma vez quando o objeto entra na cena.' })
  def('ev_tick', 'Eventos', 'A Cada Quadro', { ev: 'tick', outs: [THEN, ['dt', 'num', 0, 'Δ tempo (s)']], help: 'Roda todo quadro, umas 60 vezes por segundo.' })
  def('ev_key', 'Eventos', 'Ao Apertar Tecla', { ev: 'keydown', props: [['key', 'key', 'Space', 'Tecla']], outs: [THEN, ['key', 'str', '', 'Tecla']] })
  def('ev_keyup', 'Eventos', 'Ao Soltar Tecla', { ev: 'keyup', props: [['key', 'key', 'Space', 'Tecla']], outs: [THEN] })
  def('ev_click', 'Eventos', 'Ao Clicar Neste', { ev: 'click', outs: [THEN] })
  def('ev_tap', 'Eventos', 'Ao Clicar na Tela', { ev: 'tap', outs: [THEN, ['x', 'num', 0, 'X'], ['y', 'num', 0, 'Y']] })
  def('ev_collide', 'Eventos', 'Ao Colidir', { ev: 'collide', props: [['tag', 'str', '', 'Só com a tag']], outs: [THEN, ['other', 'obj', null, 'Outro']] })
  def('ev_every', 'Eventos', 'A Cada X Segundos', { ev: 'every', props: [['secs', 'num', 1, 'Segundos']], outs: [THEN] })
  def('ev_custom', 'Eventos', 'Evento Personalizado', { ev: 'custom', props: [['name', 'str', 'MeuEvento', 'Nome']], outs: [THEN] })
  def('ev_pad', 'Eventos', 'Ao Apertar Botão do Controle', { ev: 'padown', props: [['btn', 'pad', 'A', 'Botão']], outs: [THEN, ['btn', 'str', '', 'Botão']], help: 'Controle de Xbox, PlayStation, Switch ou genérico. Os botões têm o nome pela posição: A é o de baixo.' })
  def('ev_padup', 'Eventos', 'Ao Soltar Botão do Controle', { ev: 'padup', props: [['btn', 'pad', 'A', 'Botão']], outs: [THEN, ['btn', 'str', '', 'Botão']] })
  def('ev_tiro', 'Eventos', 'Ao Atirar', { ev: 'tiro', outs: [THEN, ['alvo', 'obj', null, 'Acertou em']] })
  def('ev_baleado', 'Eventos', 'Ao Levar Tiro', { ev: 'baleado', outs: [THEN, ['de', 'obj', null, 'Quem atirou']] })
  def('ev_acao', 'Eventos', 'Ao Clicar em Ação', { ev: 'acao', props: [['name', 'str', '', 'Ação (data-acao)']], outs: [THEN, ['name', 'str', '', 'Ação']] })

  def('if', 'Fluxo', 'Se', { ins: [X, ['cond', 'bool', true, 'Condição']], outs: [['yes', 'exec', null, 'Verdadeiro'], ['no', 'exec', null, 'Falso']], run: (G, e, i) => i.cond ? 'yes' : 'no' })
  def('seq', 'Fluxo', 'Sequência', {
    ins: [X],
    outs: [['a', 'exec', null, 'Primeiro'], ['b', 'exec', null, 'Depois'], ['c', 'exec', null, 'Por último']],
    run (G, e, i, n) {
      G.flow(e, n.id, 'a')
      G.flow(e, n.id, 'b')
      return 'c'
    }
  })
  def('loop', 'Fluxo', 'Repetir', {
    ins: [X, ['n', 'num', 3, 'Vezes']],
    outs: [['body', 'exec', null, 'Corpo'], ['idx', 'num', 0, 'Índice'], ['done', 'exec', null, 'Ao terminar']],
    run (G, e, i, n) {
      const max = clamp(Math.floor(i.n), 0, 10000)
      let k = 0
      while (k < max && e._alive) {
        e._vm.cache[n.id] = { idx: k }
        G.flow(e, n.id, 'body')
        k++
      }
      return 'done'
    }
  })
  def('wait', 'Fluxo', 'Esperar', { ins: [X, ['s', 'num', 1, 'Segundos']], outs: [THEN], run: (G, e, i) => ({ wait: Math.max(0, i.s), pin: 'then' }) })
  def('once', 'Fluxo', 'Uma Vez Só', {
    ins: [X],
    outs: [THEN],
    run (G, e, i, n) {
      if (e._vm.once[n.id]) return null
      e._vm.once[n.id] = true
      return 'then'
    }
  })
  def('flip', 'Fluxo', 'Alternar', {
    ins: [X],
    outs: [['a', 'exec', null, 'A'], ['b', 'exec', null, 'B']],
    run (G, e, i, n) {
      const f = !e._vm.flip[n.id]
      e._vm.flip[n.id] = f
      return f ? 'a' : 'b'
    }
  })
  def('chance', 'Fluxo', 'Sorte', { ins: [X, ['p', 'num', 50, 'Chance (%)']], outs: [['yes', 'exec', null, 'Deu'], ['no', 'exec', null, 'Não deu']], run: (G, e, i) => Math.random() * 100 < i.p ? 'yes' : 'no' })
  def('call', 'Fluxo', 'Chamar Evento', {
    ins: [X, ['target', 'obj', '', 'Alvo (vazio = este)'], ['name', 'str', 'MeuEvento', 'Evento']],
    outs: [THEN],
    run (G, e, i) {
      G.emit(i.name, i.target || e)
      return 'then'
    }
  })
  def('broadcast', 'Fluxo', 'Avisar Todos', {
    ins: [X, ['name', 'str', 'MeuEvento', 'Evento']],
    outs: [THEN],
    run (G, e, i) {
      G.emit(i.name)
      return 'then'
    }
  })
  def('time', 'Fluxo', 'Tempo de Jogo', { pure: true, outs: [['t', 'num', 0, 'Segundos']], eval: G => ({ t: G.t }) })
  def('screen', 'Cena', 'Tamanho da Tela', { pure: true, outs: [['w', 'num', 1280, 'Largura'], ['h', 'num', 720, 'Altura']], help: 'A largura e a altura da tela do jogo agora (mudam se a tela preencher a janela).', eval: G => ({ w: G.W, h: G.H }) })

  def('self', 'Objeto', 'Este Objeto', { pure: true, outs: [['o', 'obj', null, 'Objeto']], eval: (G, e) => ({ o: e }) })
  def('find', 'Objeto', 'Achar Objeto', { pure: true, ins: [['name', 'str', '', 'Nome']], outs: [['o', 'obj', null, 'Objeto']], eval: (G, e, i) => ({ o: G.find(i.name) }) })
  def('exists', 'Objeto', 'Existe?', {
    pure: true,
    ins: [['name', 'str', '', 'Nome']],
    outs: [['r', 'bool', false, 'Existe?'], ['o', 'obj', null, 'Objeto']],
    eval (G, e, i) {
      const o = G.find(i.name)
      return { r: !!o, o }
    }
  })
  def('pos', 'Objeto', 'Posição', { pure: true, ins: [O], outs: [['x', 'num', 0, 'X'], ['y', 'num', 0, 'Y'], ['z', 'num', 0, 'Z']], eval: (G, e, i) => i.o ? { x: i.o.x, y: i.o.y, z: i.o.z } : { x: 0, y: 0, z: 0 } })
  def('setpos', 'Objeto', 'Definir Posição', {
    ins: [X, O, ['x', 'num', 0, 'X'], ['y', 'num', 0, 'Y'], ['z', 'num', 0, 'Z']],
    outs: [THEN],
    run (G, e, i) {
      if (i.o) {
        i.o.x = i.x
        i.o.y = i.y
        if (is3(G, i.o)) i.o.z = i.z
      }
      return 'then'
    }
  })
  def('move', 'Objeto', 'Mover Por', {
    ins: [X, O, ['dx', 'num', 0, 'X'], ['dy', 'num', 0, 'Y'], ['dz', 'num', 0, 'Z']],
    outs: [THEN],
    run (G, e, i) {
      if (i.o) {
        i.o.x += i.dx
        i.o.y += i.dy
        if (is3(G, i.o)) i.o.z += i.dz
      }
      return 'then'
    }
  })
  def('rot', 'Objeto', 'Girar Por', {
    ins: [X, O, ['rz', 'num', 15, 'Graus'], ['rx', 'num', 0, 'Em X (3D)'], ['ry', 'num', 0, 'Em Y (3D)']],
    outs: [THEN],
    run (G, e, i) {
      if (i.o) {
        i.o.rz += i.rz
        i.o.rx += i.rx
        i.o.ry += i.ry
      }
      return 'then'
    }
  })
  def('setrot', 'Objeto', 'Definir Rotação', {
    ins: [X, O, ['rz', 'num', 0, 'Graus'], ['rx', 'num', 0, 'Em X (3D)'], ['ry', 'num', 0, 'Em Y (3D)']],
    outs: [THEN],
    run (G, e, i) {
      if (i.o) Object.assign(i.o, { rz: i.rz, rx: i.rx, ry: i.ry })
      return 'then'
    }
  })
  def('scale', 'Objeto', 'Definir Escala', {
    ins: [X, O, ['sx', 'num', 1, 'X'], ['sy', 'num', 1, 'Y'], ['sz', 'num', 1, 'Z']],
    outs: [THEN],
    run (G, e, i) {
      if (i.o) Object.assign(i.o, { sx: i.sx, sy: i.sy, sz: i.sz })
      return 'then'
    }
  })
  def('show', 'Objeto', 'Mostrar ou Esconder', {
    ins: [X, O, ['v', 'bool', true, 'Visível']],
    outs: [THEN],
    run (G, e, i) {
      if (i.o) i.o.hide = !i.v
      return 'then'
    }
  })
  def('destroy', 'Objeto', 'Destruir', {
    ins: [X, O],
    outs: [THEN],
    run (G, e, i) {
      G.destroy(i.o)
      return 'then'
    }
  })
  def('clone', 'Objeto', 'Clonar', { ins: [X, ['o', 'obj', '', 'Modelo'], ['x', 'num', 0, 'X'], ['y', 'num', 0, 'Y'], ['z', 'num', 0, 'Z']], outs: [THEN, ['n', 'obj', null, 'Novo']], run: (G, e, i) => ({ out: { n: G.spawn(i.o, i.x, i.y, i.z) }, pin: 'then' }) })
  def('dist', 'Objeto', 'Distância', { pure: true, ins: [['a', 'obj', '', 'A'], ['b', 'obj', '', 'B']], outs: [['d', 'num', 0, 'Distância']], eval: (G, e, i) => ({ d: i.a && i.b ? Math.hypot(i.a.x - i.b.x, i.a.y - i.b.y, is3(G, i.a) ? i.a.z - i.b.z : 0) : 0 }) })
  def('touching', 'Objeto', 'Está Tocando?', { pure: true, ins: [['a', 'obj', '', 'A'], ['b', 'obj', '', 'B']], outs: [['r', 'bool', false, 'Tocando?']], eval: (G, e, i) => ({ r: !!(i.a && i.b && i.a !== i.b && G.overlap(i.a, i.b, is3(G, i.a) ? 0.02 : 1)) }) })
  def('name', 'Objeto', 'Nome', { pure: true, ins: [O], outs: [['s', 'str', '', 'Nome']], eval: (G, e, i) => ({ s: i.o ? i.o.name : '' }) })
  def('ovar', 'Objeto', 'Variável de Outro', { pure: true, ins: [O, ['name', 'str', 'pontos', 'Variável']], outs: [['v', 'any', null, 'Valor']], eval: (G, e, i) => ({ v: i.o && i.o.vars ? i.o.vars[i.name] : undefined }) })
  def('setovar', 'Objeto', 'Definir Variável de Outro', {
    ins: [X, O, ['name', 'str', 'pontos', 'Variável'], ['v', 'any', 0, 'Valor']],
    outs: [THEN],
    run (G, e, i) {
      if (i.o) {
        if (!i.o.vars) i.o.vars = {}
        i.o.vars[i.name] = i.v
      }
      return 'then'
    }
  })

  def('settext', 'Visual', 'Mudar Texto', {
    ins: [X, O, ['s', 'any', 'Olá!', 'Texto']],
    outs: [THEN],
    run (G, e, i) {
      if (i.o && i.o.c.text) i.o.c.text.text = toStr(i.s)
      return 'then'
    }
  })
  def('setcolor', 'Visual', 'Mudar Cor', {
    ins: [X, O, ['c', 'color', '#ffffff', 'Cor']],
    outs: [THEN],
    run (G, e, i) {
      if (i.o) {
        if (i.o.c.shape) i.o.c.shape.fill = i.c
        if (i.o.c.text) i.o.c.text.color = i.c
        if (i.o.c.mesh) i.o.c.mesh.color = i.c
      }
      return 'then'
    }
  })
  def('setimg', 'Visual', 'Mudar Imagem', {
    ins: [X, O],
    props: [['img', 'image', '', 'Imagem']],
    outs: [THEN],
    run (G, e, i) {
      if (i.o) {
        if (i.o.c.sprite) i.o.c.sprite.img = i.img
        if (i.o.c.mesh) i.o.c.mesh.tex = i.img
      }
      return 'then'
    }
  })
  def('anim', 'Visual', 'Animação', {
    ins: [X, O, ['play', 'bool', true, 'Tocar'], ['fps', 'num', 8, 'Quadros/s']],
    outs: [THEN],
    run (G, e, i) {
      if (i.o && i.o.c.sprite) Object.assign(i.o.c.sprite, { play: i.play, fps: i.fps })
      return 'then'
    }
  })
  def('frame', 'Visual', 'Mudar Quadro', {
    ins: [X, O, ['f', 'num', 0, 'Quadro']],
    outs: [THEN],
    run (G, e, i) {
      if (i.o && i.o.c.sprite) {
        i.o.c.sprite.frame = Math.floor(i.f)
        i.o._t = 0
      }
      return 'then'
    }
  })
  def('flipx', 'Visual', 'Espelhar', {
    ins: [X, O, ['v', 'bool', true, 'Espelhado']],
    outs: [THEN],
    run (G, e, i) {
      if (i.o && i.o.c.sprite) i.o.c.sprite.flipX = i.v
      return 'then'
    }
  })
  def('alpha', 'Visual', 'Opacidade', {
    ins: [X, O, ['a', 'num', 1, 'Opacidade']],
    outs: [THEN],
    run (G, e, i) {
      if (i.o) setAlpha(i.o, i.a)
      return 'then'
    }
  })
  def('tween', 'Visual', 'Animar', {
    ins: [X, O, ['to', 'num', 100, 'Para'], ['s', 'num', 0.5, 'Segundos']],
    props: [['prop', 'prop', 'x', 'Propriedade'], ['ease', 'ease', 'suave', 'Curva']],
    outs: [THEN, ['done', 'exec', null, 'Ao terminar']],
    run (G, e, i, n) {
      if (i.o) G.tween(i.o, { [i.prop || 'x']: i.to }, i.s, i.ease, () => G.flow(e, n.id, 'done'))
      return 'then'
    }
  })
  def('dialogo', 'Texto', 'Diálogo', {
    ins: [X],
    props: [['falas', 'code', 'Sans: ei, você aí!\nSans: quer uma dica?\n> Sim | Não', 'Falas (uma por linha; "Nome: texto"; "> A | B" faz escolhas)'], ['vel', 'num', 40, 'Letras por segundo'], ['som', 'bool', true, 'Som das letras']],
    outs: [['done', 'exec', null, 'Ao terminar'], ['n', 'num', null, 'Escolha (1, 2…)'], ['t', 'str', null, 'Texto escolhido']],
    run (G, e, i, n) {
      const pr = G.dialogo(String(i.falas || ''), { velocidade: i.vel, som: i.som })
      pr.then(r => {
        if (!e._alive || !e._vm) return
        e._vm.cache[n.id] = { n: r.escolha, t: r.texto }
        G.flow(e, n.id, 'done')
      })
      return null
    }
  })
  def('anim_play', 'Visual', 'Tocar Animação', {
    ins: [X, O, ['nome', 'str', 'andar', 'Animação'], ['vel', 'num', 1, 'Velocidade']],
    props: [['loop', 'select', 'auto', 'Repetir', [['auto', 'Como a animação manda'], ['sim', 'Sim'], ['nao', 'Não']]], ['mix', 'num', 0.2, 'Mistura (s)']],
    outs: [THEN, ['done', 'exec', null, 'Ao terminar']],
    run (G, e, i, n) {
      if (i.o) {
        const pr = G.playAnim(i.o, i.nome, { vel: i.vel, repetir: i.loop === 'sim' ? true : i.loop === 'nao' ? false : undefined, mistura: i.mix })
        if (pr && pr.then) pr.then(ok => ok && G.flow(e, n.id, 'done'))
      }
      return 'then'
    }
  })
  def('anim_stop', 'Visual', 'Parar Animação', {
    ins: [X, O, ['mix', 'num', 0.2, 'Mistura (s)']],
    outs: [THEN],
    run (G, e, i) {
      if (i.o) G.stopAnim(i.o, i.mix)
      return 'then'
    }
  })
  def('tweenpos', 'Visual', 'Mover Suave Até', {
    ins: [X, O, ['x', 'num', 0, 'X'], ['y', 'num', 0, 'Y'], ['z', 'num', 0, 'Z'], ['s', 'num', 0.5, 'Segundos']],
    props: [['ease', 'ease', 'suave', 'Curva']],
    outs: [THEN, ['done', 'exec', null, 'Ao chegar']],
    run (G, e, i, n) {
      if (i.o) G.tween(i.o, is3(G, i.o) ? { x: i.x, y: i.y, z: i.z } : { x: i.x, y: i.y }, i.s, i.ease, () => G.flow(e, n.id, 'done'))
      return 'then'
    }
  })

  def('setvel', 'Física', 'Definir Velocidade', {
    ins: [X, O, ['vx', 'num', 0, 'X'], ['vy', 'num', 0, 'Y'], ['vz', 'num', 0, 'Z']],
    props: [['axes', 'select', 'xyz', 'Eixos', [['xyz', 'Todos'], ['x', 'Só X'], ['y', 'Só Y'], ['z', 'Só Z'], ['xz', 'X e Z']]]],
    outs: [THEN],
    run (G, e, i) {
      const b = i.o && i.o.c.body
      if (b) for (const a of (i.axes || 'xyz').split('')) b['v' + a] = i['v' + a]
      return 'then'
    }
  })
  def('push', 'Física', 'Empurrar', {
    ins: [X, O, ['vx', 'num', 0, 'X'], ['vy', 'num', -600, 'Y'], ['vz', 'num', 0, 'Z']],
    outs: [THEN],
    run (G, e, i) {
      const b = i.o && i.o.c.body
      if (b) {
        b.vx = (b.vx || 0) + i.vx
        b.vy = (b.vy || 0) + i.vy
        b.vz = (b.vz || 0) + i.vz
      }
      return 'then'
    }
  })
  def('solid', 'Física', 'Deixar Sólido', {
    ins: [X, O, ['v', 'bool', true, 'Sólido']],
    outs: [THEN],
    run (G, e, i) {
      if (i.o) i.o.solido = !!i.v
      return 'then'
    }
  })
  def('parts', 'Visual', 'Partículas', {
    ins: [X, O, ['on', 'bool', true, 'Emitindo'], ['n', 'num', 0, 'Rajada (quantas agora)']],
    outs: [THEN],
    run (G, e, i) {
      const t = i.o
      if (t && t.c.particles) {
        t.c.particles.on = !!i.on
        if (Number(i.n) > 0) {
          const st = t._pt || (t._pt = partState())
          st.burst += Number(i.n)
        }
      }
      return 'then'
    }
  })
  def('quitgame', 'Cena', 'Fechar o Jogo', {
    ins: [X],
    outs: [],
    run (G) {
      G.quitGame()
      return null
    }
  })
  def('ground', 'Física', 'Está no Chão?', { pure: true, ins: [O], outs: [['r', 'bool', false, 'No chão?']], eval: (G, e, i) => ({ r: !!(i.o && i.o._ground) }) })
  def('vel', 'Física', 'Velocidade', { pure: true, ins: [O], outs: [['vx', 'num', 0, 'X'], ['vy', 'num', 0, 'Y'], ['vz', 'num', 0, 'Z']], eval: (G, e, i) => i.o && i.o.c.body ? { vx: i.o.c.body.vx, vy: i.o.c.body.vy, vz: i.o.c.body.vz } : { vx: 0, vy: 0, vz: 0 } })

  def('sound', 'Áudio', 'Tocar Som', {
    ins: [X, ['vol', 'num', 1, 'Volume'], ['loop', 'bool', false, 'Repetir']],
    props: [['clip', 'audio', '', 'Som']],
    outs: [THEN],
    run (G, e, i) {
      G.sound(i.clip, i.vol, i.loop)
      return 'then'
    }
  })
  def('music', 'Áudio', 'Tocar Música', {
    ins: [X, ['vol', 'num', 0.8, 'Volume']],
    props: [['clip', 'audio', '', 'Música']],
    outs: [THEN],
    run (G, e, i) {
      G.playMusic(i.clip, i.vol)
      return 'then'
    }
  })
  def('stopsnd', 'Áudio', 'Parar Sons', {
    ins: [X],
    outs: [THEN],
    run (G) {
      G.stopAll()
      return 'then'
    }
  })

  def('layer_add', 'Cena', 'Pôr Cena por Cima', {
    ins: [X],
    props: [['scene', 'scene', '', 'Cena']],
    outs: [THEN],
    run (G, e, i) {
      G.addLayer(i.scene)
      return 'then'
    }
  })
  def('layer_del', 'Cena', 'Tirar Cena de Cima', {
    ins: [X],
    props: [['scene', 'scene', '', 'Cena']],
    outs: [THEN],
    run (G, e, i) {
      G.removeLayer(i.scene)
      return 'then'
    }
  })
  def('goto', 'Cena', 'Trocar Cena', {
    ins: [X],
    props: [['scene', 'scene', '', 'Cena']],
    outs: [],
    run (G, e, i) {
      G.goto(i.scene)
      return null
    }
  })
  def('restart', 'Cena', 'Reiniciar Cena', {
    ins: [X],
    outs: [],
    run (G) {
      G.goto(G.scene.id)
      return null
    }
  })
  def('follow', 'Cena', 'Câmera Seguir', {
    ins: [X, O],
    outs: [THEN],
    run (G, e, i) {
      const c = G.camEnt()
      if (c && i.o) {
        c.c.camera.follow = i.o.name
        c._off = null
      }
      return 'then'
    }
  })
  def('shake', 'Cena', 'Tremer Tela', {
    ins: [X, ['p', 'num', 12, 'Força'], ['s', 'num', 0.35, 'Segundos']],
    outs: [THEN],
    run (G, e, i) {
      G.shake(i.p, i.s)
      return 'then'
    }
  })
  def('filtrotela', 'Visual', 'Filtro de Tela', {
    ins: [X, ['estilo', 'str', 'vhs', 'Estilo (vhs, crt, camera, velho; vazio desliga)'], ['forca', 'num', 1, 'Força (0 a 1)']],
    outs: [THEN],
    help: 'Liga um filtro na tela toda: fita VHS, TV de tubo, câmera de segurança ou filme velho. Estilo vazio desliga.',
    run (G, e, i) {
      const est = String(i.estilo || '').trim()
      if (!est) G.api.filtro(false)
      else G.api.filtro(est, { forca: Number(i.forca) })
      return 'then'
    }
  })
  def('falhatela', 'Visual', 'Falha na Tela', {
    ins: [X, ['s', 'num', 0.4, 'Segundos'], ['k', 'num', 1, 'Força']],
    outs: [THEN],
    help: 'Um chiado forte na tela (cores separadas, tremida, ruído) que some sozinho. Bom pra susto. Funciona mesmo sem Filtro de tela.',
    run (G, e, i) {
      G.api.falhaTela(i.s, i.k)
      return 'then'
    }
  })
  def('vercam', 'Cena', 'Ver Câmera de Vigilância', {
    ins: [X, ['nome', 'str', 'Cam 1', 'Câmera (vazio volta pro jogo)']],
    outs: [THEN],
    help: 'Mostra o vídeo de uma Câmera de vigilância na tela toda (o HUD continua por cima). Deixe o nome vazio pra voltar pra visão normal.',
    run (G, e, i) {
      G.api.verCamera(i.nome)
      return 'then'
    }
  })
  def('sinalcam', 'Cena', 'Sinal da Câmera', {
    ins: [X, ['nome', 'str', 'Cam 1', 'Câmera'], ['on', 'bool', true, 'Com sinal']],
    outs: [THEN],
    help: 'Sem sinal, a câmera mostra só estática e "SEM SINAL".',
    run (G, e, i) {
      G.api.sinalCamera(i.nome, i.on !== false)
      return 'then'
    }
  })
  def('vistocam', 'Cena', 'Visto na Câmera', { pure: true, ins: [O, ['nome', 'str', '', 'Câmera (vazio = a que está na tela)']], outs: [['r', 'bool', null, 'Aparece'], ['c', 'str', null, 'Câmera na tela']], help: 'Diz se o objeto está dentro do quadro de uma Câmera de vigilância (não olha paredes no caminho).', eval: (G, e, i) => ({ r: G.api.vistoNaCamera(i.o, i.nome || undefined), c: G.vigiaTela || '' }) })
  def('clima_mudar', 'Visual', 'Mudar o Clima', {
    ins: [X, ['tempo', 'str', 'chuva', 'Tempo (limpo, nuvens, nublado, chuva, tempestade, neblina; vazio não muda)'], ['hora', 'num', -1, 'Hora (-1 não muda)'], ['imediato', 'bool', false, 'Na hora (sem transição)']],
    outs: [THEN],
    help: 'Muda o tempo e a hora do dia do Clima da cena.',
    run (G, e, i) {
      const op = { imediato: !!i.imediato }
      if (i.tempo) op.tempo = String(i.tempo).trim().toLowerCase()
      if (Number(i.hora) >= 0) op.hora = Number(i.hora)
      G.api.clima(op)
      return 'then'
    }
  })
  def('nav_seguir', 'Objeto', 'Perseguir', {
    ins: [X, O, ['alvo', 'str', 'Jogador', 'Alvo (nome)']],
    outs: [THEN],
    help: 'O objeto persegue o alvo achando o caminho e desviando das paredes.',
    run (G, e, i) {
      G.api.navegar(i.o || e, { modo: 'seguir', on: true, alvo: String(i.alvo || '') })
      return 'then'
    }
  })
  def('nav_ir', 'Objeto', 'Ir Até', {
    ins: [X, O, ['alvo', 'str', '', 'Alvo (nome)']],
    outs: [THEN],
    help: 'O objeto anda até o alvo desviando das paredes e para lá (manda o evento "Ao chegar" da Navegação).',
    run (G, e, i) {
      G.api.navegar(i.o || e, { modo: 'ir', on: true, alvo: String(i.alvo || '') })
      return 'then'
    }
  })
  def('nav_parar', 'Objeto', 'Parar de Andar', {
    ins: [X, O],
    outs: [THEN],
    run (G, e, i) {
      G.api.navegar(i.o || e, { modo: 'parado' })
      return 'then'
    }
  })
  def('nav_info', 'Objeto', 'Navegação: Como Está', { pure: true, ins: [O], outs: [['andando', 'bool', null, 'Andando'], ['chegou', 'bool', null, 'Chegou'], ['vendo', 'bool', null, 'Vendo o alvo'], ['distancia', 'num', null, 'Distância do alvo']], help: 'Lê a navegação do objeto.', eval: (G, e, i) => G.api.navegar(i.o || e) || { andando: false, chegou: false, vendo: false, distancia: 0 } })
  def('gerar', 'Objeto', 'Gerar de Novo', {
    ins: [X, O, ['semente', 'num', -1, 'Semente (-1 sorteia uma nova)']],
    outs: [THEN],
    help: 'Refaz a cidade, floresta ou pedras de um Gerador durante o jogo, com outra semente.',
    run (G, e, i) {
      G.api.gerar(i.o || undefined, { semente: Number(i.semente) })
      return 'then'
    }
  })
  def('clima_info', 'Visual', 'Clima Agora', { pure: true, ins: [], outs: [['hora', 'num', null, 'Hora (0 a 24)'], ['texto', 'str', null, 'Hora (hh:mm)'], ['tempo', 'str', null, 'Tempo agora'], ['noite', 'bool', null, 'É noite'], ['chovendo', 'bool', null, 'Chovendo'], ['vento', 'num', null, 'Vento']], help: 'Lê a hora do dia e o tempo do Clima.', eval: G => G.api.clima() || { hora: 0, texto: '', tempo: '', noite: false, chovendo: false, vento: 0 } })
  def('ronda_info', 'Objeto', 'Ronda: Onde Está', { pure: true, ins: [O], outs: [['ponto', 'str', null, 'Ponto'], ['passo', 'num', null, 'Passo (0 = começo)'], ['nivel', 'num', null, 'Nível de IA'], ['porta', 'bool', null, 'Na porta'], ['atacou', 'bool', null, 'Atacou']], help: 'Lê a IA de ronda do objeto.', eval: (G, e, i) => rondaSaida(G.api.ronda(i.o || e) || {}) })
  def('ronda_nivel', 'Objeto', 'Ronda: Mudar Nível', {
    ins: [X, O, ['nivel', 'num', 10, 'Nível (0 a 20; -1 volta pra tabela)']],
    outs: [THEN],
    run (G, e, i) {
      G.api.ronda(i.o || e, { nivel: Number(i.nivel) < 0 ? null : i.nivel })
      return 'then'
    }
  })
  def('ronda_ir', 'Objeto', 'Ronda: Mandar pro Ponto', {
    ins: [X, O, ['ponto', 'str', '', 'Ponto (vazio volta pro começo)']],
    outs: [THEN],
    run (G, e, i) {
      G.api.ronda(i.o || e, i.ponto ? { ponto: i.ponto } : { reiniciar: true })
      return 'then'
    }
  })
  def('bg', 'Cena', 'Cor de Fundo', {
    ins: [X, ['c', 'color', '#000000', 'Cor']],
    outs: [THEN],
    run (G, e, i) {
      G.scene.bg = i.c
      return 'then'
    }
  })
  def('save', 'Cena', 'Salvar Jogo', {
    ins: [X],
    outs: [THEN],
    run (G) {
      G.save()
      return 'then'
    }
  })
  def('load', 'Cena', 'Carregar Jogo', { ins: [X], outs: [['ok', 'exec', null, 'Carregou'], ['no', 'exec', null, 'Sem save']], run: G => G.load() ? 'ok' : 'no' })

  def('held', 'Entrada', 'Tecla Segurada?', { pure: true, props: [['key', 'key', 'Space', 'Tecla']], outs: [['r', 'bool', false, 'Segurada?']], eval: (G, e, i) => ({ r: i.key === '*' ? Object.values(G.keys).some(Boolean) : !!G.keys[i.key] }) })
  def('axis', 'Entrada', 'Direcionais', {
    pure: true,
    outs: [['x', 'num', 0, 'X (−1 a 1)'], ['y', 'num', 0, 'Y (−1 a 1)']],
    help: 'Setas, WASD, o direcional e o analógico esquerdo do controle, tudo junto.',
    eval (G) {
      const k = G.keys
      const p = G.pad.now
      const a = G.pad.axes
      const x = (k.ArrowRight || k.D || p.Direita ? 1 : 0) - (k.ArrowLeft || k.A || p.Esquerda ? 1 : 0) + a[0]
      const y = (k.ArrowDown || k.S || p.Baixo ? 1 : 0) - (k.ArrowUp || k.W || p.Cima ? 1 : 0) + a[1]
      return { x: clamp(x, -1, 1), y: clamp(y, -1, 1) }
    }
  })
  def('pad_held', 'Entrada', 'Botão Segurado?', { pure: true, props: [['btn', 'pad', 'A', 'Botão']], outs: [['r', 'bool', false, 'Segurado?']], eval: (G, e, i) => ({ r: i.btn === '*' ? Object.values(G.pad.now).some(Boolean) : !!G.pad.now[i.btn] }) })
  def('pad_stick', 'Entrada', 'Analógico', { pure: true, props: [['side', 'select', 'esq', 'Lado', [['esq', 'Esquerdo'], ['dir', 'Direito']]]], outs: [['x', 'num', 0, 'X (−1 a 1)'], ['y', 'num', 0, 'Y (−1 a 1)']], help: 'Quanto o analógico do controle está inclinado.', eval: (G, e, i) => i.side === 'dir' ? { x: G.pad.axes[2], y: G.pad.axes[3] } : { x: G.pad.axes[0], y: G.pad.axes[1] } })
  def('mouse', 'Entrada', 'Mouse', { pure: true, outs: [['x', 'num', 0, 'X'], ['y', 'num', 0, 'Y'], ['down', 'bool', false, 'Apertado?']], eval: G => ({ x: G.mouse.x, y: G.mouse.y, down: G.mouse.down }) })

  def('get', 'Variáveis', 'Obter Variável', { pure: true, props: [['name', 'var', '', 'Variável']], outs: [['v', 'any', null, 'Valor']], eval: (G, e, i) => ({ v: e.vars ? e.vars[i.name] : undefined }) })
  def('set', 'Variáveis', 'Definir Variável', {
    ins: [X, ['v', 'any', 0, 'Valor']],
    props: [['name', 'var', '', 'Variável']],
    outs: [THEN],
    run (G, e, i) {
      e.vars[i.name] = i.v
      return 'then'
    }
  })
  def('add', 'Variáveis', 'Somar na Variável', {
    ins: [X, ['v', 'num', 1, 'Quanto']],
    props: [['name', 'var', '', 'Variável']],
    outs: [THEN, ['r', 'num', 0, 'Novo valor']],
    run (G, e, i) {
      const r = (Number(e.vars[i.name]) || 0) + i.v
      e.vars[i.name] = r
      return { out: { r }, pin: 'then' }
    }
  })
  def('gget', 'Variáveis', 'Obter Global', { pure: true, props: [['name', 'gvar', '', 'Global']], outs: [['v', 'any', null, 'Valor']], eval: (G, e, i) => ({ v: G.globals[i.name] }) })
  def('gset', 'Variáveis', 'Definir Global', {
    ins: [X, ['v', 'any', 0, 'Valor']],
    props: [['name', 'gvar', '', 'Global']],
    outs: [THEN],
    run (G, e, i) {
      G.globals[i.name] = i.v
      return 'then'
    }
  })
  def('gadd', 'Variáveis', 'Somar na Global', {
    ins: [X, ['v', 'num', 1, 'Quanto']],
    props: [['name', 'gvar', '', 'Global']],
    outs: [THEN, ['r', 'num', 0, 'Novo valor']],
    run (G, e, i) {
      const r = (Number(G.globals[i.name]) || 0) + i.v
      G.globals[i.name] = r
      return { out: { r }, pin: 'then' }
    }
  })

  const op2 = (id, title, f, t) => def(id, 'Matemática', title, { pure: true, ins: [['a', 'num', 0, 'A'], ['b', 'num', 0, 'B']], outs: [['r', t || 'num', 0, 'Resultado']], eval: (G, e, i) => ({ r: f(i.a, i.b) }) })
  def('m_num', 'Matemática', 'Número', { pure: true, ins: [['v', 'num', 0, 'Valor']], outs: [['r', 'num', 0, 'Número']], eval: (G, e, i) => ({ r: i.v }) })
  op2('m_add', 'Somar', (a, b) => a + b)
  op2('m_sub', 'Subtrair', (a, b) => a - b)
  op2('m_mul', 'Multiplicar', (a, b) => a * b)
  op2('m_div', 'Dividir', (a, b) => b ? a / b : 0)
  op2('m_mod', 'Resto', (a, b) => b ? ((a % b) + b) % b : 0)
  op2('m_min', 'Menor', Math.min)
  op2('m_max', 'Maior', Math.max)
  op2('m_pow', 'Potência', Math.pow)
  def('m_rand', 'Matemática', 'Aleatório', {
    pure: true,
    ins: [['a', 'num', 0, 'De'], ['b', 'num', 10, 'Até']],
    props: [['int', 'bool', true, 'Só inteiros']],
    outs: [['r', 'num', 0, 'Número']],
    eval (G, e, i) {
      const r = i.a + Math.random() * (i.b - i.a + (i.int ? 1 : 0))
      return { r: i.int ? Math.min(Math.floor(r), Math.max(i.a, i.b)) : r }
    }
  })
  def('m_round', 'Matemática', 'Arredondar', { pure: true, ins: [['v', 'num', 0, 'Valor']], outs: [['r', 'num', 0, 'Resultado']], eval: (G, e, i) => ({ r: Math.round(i.v) }) })
  def('m_abs', 'Matemática', 'Valor Absoluto', { pure: true, ins: [['v', 'num', 0, 'Valor']], outs: [['r', 'num', 0, 'Resultado']], eval: (G, e, i) => ({ r: Math.abs(i.v) }) })
  def('m_clamp', 'Matemática', 'Limitar', { pure: true, ins: [['v', 'num', 0, 'Valor'], ['a', 'num', 0, 'Mínimo'], ['b', 'num', 100, 'Máximo']], outs: [['r', 'num', 0, 'Resultado']], eval: (G, e, i) => ({ r: clamp(i.v, Math.min(i.a, i.b), Math.max(i.a, i.b)) }) })
  def('m_lerp', 'Matemática', 'Misturar', { pure: true, ins: [['a', 'num', 0, 'A'], ['b', 'num', 100, 'B'], ['t', 'num', 0.5, 'Quanto (0 a 1)']], outs: [['r', 'num', 0, 'Resultado']], eval: (G, e, i) => ({ r: lerp(i.a, i.b, i.t) }) })
  def('m_sin', 'Matemática', 'Seno', { pure: true, ins: [['v', 'num', 0, 'Graus']], outs: [['r', 'num', 0, 'Resultado']], eval: (G, e, i) => ({ r: Math.sin(i.v * Math.PI / 180) }) })
  def('m_cos', 'Matemática', 'Cosseno', { pure: true, ins: [['v', 'num', 0, 'Graus']], outs: [['r', 'num', 0, 'Resultado']], eval: (G, e, i) => ({ r: Math.cos(i.v * Math.PI / 180) }) })
  def('cmp', 'Matemática', 'Comparar', {
    pure: true,
    ins: [['a', 'any', 0, 'A'], ['b', 'any', 0, 'B']],
    props: [['op', 'cmp', '>', 'Operação']],
    outs: [['r', 'bool', false, 'Resultado']],
    eval (G, e, i) {
      const na = Number(i.a)
      const nb = Number(i.b)
      const num = !isNaN(na) && !isNaN(nb) && i.a !== '' && i.b !== ''
      const a = num ? na : toStr(i.a)
      const b = num ? nb : toStr(i.b)
      const op = i.op || '>'
      const r = op === '>' ? a > b : op === '<' ? a < b : op === '≥' ? a >= b : op === '≤' ? a <= b : op === '≠' ? a !== b : a === b
      return { r }
    }
  })
  def('and', 'Matemática', 'E', { pure: true, ins: [['a', 'bool', true, 'A'], ['b', 'bool', true, 'B']], outs: [['r', 'bool', false, 'Os dois?']], eval: (G, e, i) => ({ r: i.a && i.b }) })
  def('or', 'Matemática', 'Ou', { pure: true, ins: [['a', 'bool', false, 'A'], ['b', 'bool', false, 'B']], outs: [['r', 'bool', false, 'Algum?']], eval: (G, e, i) => ({ r: i.a || i.b }) })
  def('not', 'Matemática', 'Não', { pure: true, ins: [['a', 'bool', false, 'Valor']], outs: [['r', 'bool', true, 'Contrário']], eval: (G, e, i) => ({ r: !i.a }) })

  def('t_str', 'Texto', 'Texto', { pure: true, ins: [['v', 'str', '', 'Valor']], outs: [['r', 'str', '', 'Texto']], eval: (G, e, i) => ({ r: i.v }) })
  def('t_join', 'Texto', 'Juntar Textos', { pure: true, ins: [['a', 'any', 'Pontos: ', 'A'], ['b', 'any', '', 'B'], ['c', 'any', '', 'C']], outs: [['r', 'str', '', 'Texto']], eval: (G, e, i) => ({ r: toStr(i.a) + toStr(i.b) + toStr(i.c) }) })
  def('t_num', 'Texto', 'Número em Texto', { pure: true, ins: [['v', 'num', 0, 'Número'], ['d', 'num', 0, 'Casas decimais']], outs: [['r', 'str', '', 'Texto']], eval: (G, e, i) => ({ r: Number(i.v).toFixed(clamp(Math.floor(i.d), 0, 6)) }) })
  def('t_time', 'Texto', 'Relógio', {
    pure: true,
    ins: [['v', 'num', 0, 'Segundos']],
    outs: [['r', 'str', '', 'mm:ss']],
    eval (G, e, i) {
      const s = Math.max(0, Math.ceil(i.v))
      return { r: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
    }
  })

  def('print', 'Depuração', 'Imprimir', {
    ins: [X, ['s', 'any', 'Olá!', 'Mensagem']],
    props: [['color', 'color', '#7ef3ff', 'Cor']],
    outs: [THEN],
    run (G, e, i) {
      G.print(i.s, i.color)
      return 'then'
    }
  })
  def('js', 'Código', 'JavaScript', {
    ins: [X, ['a', 'any', 0, 'a'], ['b', 'any', 0, 'b'], ['c', 'any', 0, 'c']],
    props: [['code', 'code', 'rune.imprimir(a)\nreturn a', 'Código']],
    outs: [THEN, ['r', 'any', null, 'Resultado']],
    run: (G, e, i, n) => ({ out: { r: G.runJS(n, e, i, false) }, pin: 'then' })
  })
  def('callfn', 'Código', 'Chamar Função', {
    ins: [X, ['a', 'any', 0, 'a'], ['b', 'any', 0, 'b'], ['c', 'any', 0, 'c']],
    props: [['fn', 'str', 'minhaFuncao', 'Função dos módulos']],
    outs: [THEN, ['r', 'any', null, 'Resultado']],
    run: (G, e, i) => ({ out: { r: G.callFn(String(i.fn || '').trim(), [i.a, i.b, i.c], e) }, pin: 'then' })
  })
  def('jsx', 'Código', 'Expressão JS', { pure: true, ins: [['a', 'any', 0, 'a'], ['b', 'any', 0, 'b'], ['c', 'any', 0, 'c']], props: [['code', 'code', 'a + b', 'Expressão']], outs: [['r', 'any', null, 'Resultado']], eval: (G, e, i, n) => ({ r: G.runJS(n, e, i, true) }) })

  function getAlpha (e) {
    for (const k of ['sprite', 'shape', 'text', 'mesh']) if (e.c[k]) return e.c[k].alpha === undefined ? 1 : e.c[k].alpha
    return 1
  }
  function setAlpha (e, a) {
    for (const k of ['sprite', 'shape', 'text', 'mesh']) if (e.c[k]) e.c[k].alpha = clamp(a, 0, 1)
  }
  function compileGraph (gr) {
    const nodes = {}
    for (const n of gr.nodes || []) nodes[n.id] = n
    const out = {}
    const inn = {}
    for (const l of gr.links || []) {
      if (!nodes[l.a] || !nodes[l.b]) continue
      const k = l.a + ':' + l.ap
      if (!out[k]) out[k] = []
      out[k].push(l)
      inn[l.b + ':' + l.bp] = l
    }
    const ev = {}
    for (const n of gr.nodes || []) {
      const d = NODES[n.t]
      if (!d || !d.ev) continue
      if (!ev[d.ev]) ev[d.ev] = []
      ev[d.ev].push(n)
    }
    return { nodes, out, inn, ev }
  }
  const HOOKS = { start: ['aoIniciar', 'onStart'], tick: ['aCadaQuadro', 'onUpdate'], click: ['aoClicar', 'onClick'], collide: ['aoColidir', 'onCollide'], keydown: ['aoApertar', 'onKeyDown'], keyup: ['aoSoltar', 'onKeyUp'], custom: ['aoEvento', 'onEvent'], tap: ['aoTocarTela', 'onTap'], draw: ['aoDesenhar', 'onDraw'], acao: ['aoAcao', 'onAction'], tiro: ['aoAtirar', 'onShoot'], baleado: ['aoLevarTiro', 'onShot'], mousedown: ['aoApertarMouse', 'onMouseDown'], mousemove: ['aoMoverMouse', 'onMouseMove'], mouseup: ['aoSoltarMouse', 'onMouseUp'], wheel: ['aoRodinha', 'onWheel'], sair: ['aoSair', 'onExit'], padown: ['aoApertarBotao', 'onButtonDown'], padup: ['aoSoltarBotao', 'onButtonUp'] }
  const HOOK_ARGS = { tick: d => [d.dt], collide: d => [d.other], keydown: d => [d.key, d.ev], keyup: d => [d.key, d.ev], custom: d => [d.name], tap: d => [d.x, d.y], acao: d => [d.name, d.el, d.ev], tiro: d => [d.alvo, d.ponto], baleado: d => [d.de, d.ponto], mousedown: d => [d.x, d.y, d.b, d.ev], mousemove: d => [d.x, d.y, d.ev], mouseup: d => [d.x, d.y, d.b, d.ev], wheel: d => [d.dy, d.x, d.y, d.ev], padown: d => [d.btn], padup: d => [d.btn] }
  const MOD_HOOKS = { start: 'aoComecarJogo', tick: 'aCadaQuadroDoJogo', scene: 'aoTrocarCena', draw: 'aoDesenharDoJogo', acao: 'aoAcaoDoJogo' }
  const SCOPE_TAIL = '\nreturn function (args, body) {\n  return eval("(function (" + args + ") {\\n" + body + "\\n})")\n}'
  const TIMERS = ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame']
  function scriptSource (code) {
    const has = n => new RegExp('(^|[^\\w$])' + n + '([^\\w$]|$)').test(code)
    const names = Object.keys(HOOKS).map(k => `${k}: ${HOOKS[k].filter(has).map(n => `typeof ${n} === 'function' ? ${n} : `).join('')}null`).join(', ')
    return ['rune, e', `${code}\nreturn { ${names} }`]
  }
  const TIPO = {
    numero: (padrao, rotulo) => ({ __tipo: 'num', padrao: Number(padrao) || 0, rotulo }),
    inteiro: (padrao, rotulo) => ({ __tipo: 'int', padrao: Math.round(Number(padrao) || 0), rotulo }),
    faixa: (padrao, min, max, rotulo) => ({ __tipo: 'range', padrao: Number(padrao) || 0, min: Number(min) || 0, max: max === undefined ? 1 : Number(max), rotulo }),
    texto: (padrao, rotulo) => ({ __tipo: 'str', padrao: padrao === undefined ? '' : String(padrao), rotulo }),
    cor: (padrao, rotulo) => ({ __tipo: 'color', padrao: padrao || '#ffffff', rotulo }),
    simNao: (padrao, rotulo) => ({ __tipo: 'bool', padrao: !!padrao, rotulo }),
    lista: (padrao, opcoes, rotulo) => ({ __tipo: 'select', padrao: padrao === undefined ? '' : padrao, opcoes: Array.isArray(opcoes) ? opcoes : [], rotulo }),
    objeto: rotulo => ({ __tipo: 'entity', padrao: '', rotulo }),
    imagem: rotulo => ({ __tipo: 'image', padrao: '', rotulo }),
    som: rotulo => ({ __tipo: 'audio', padrao: '', rotulo }),
    molde: rotulo => ({ __tipo: 'molde', padrao: '', rotulo })
  }
  Object.assign(TIPO, { number: TIPO.numero, int: TIPO.inteiro, range: TIPO.faixa, text: TIPO.texto, color: TIPO.cor, bool: TIPO.simNao, list: TIPO.lista, object: TIPO.objeto, image: TIPO.imagem, sound: TIPO.som, prefab: TIPO.molde })
  function fimTexto (s, i) {
    const q = s[i]
    let j = i + 1
    while (j < s.length) {
      if (s[j] === '\\') j += 2
      else if (s[j] === q) return j
      else j++
    }
    return s.length
  }
  function trechoCampos (code) {
    const m = /(^|\n)[ \t]*(?:const|let|var)[ \t]+campos[ \t]*=[ \t]*\{/.exec(code)
    if (!m) return null
    const abre = m.index + m[0].length - 1
    let i = abre
    let fundo = 0
    while (i < code.length) {
      const ch = code[i]
      if (ch === '"' || ch === "'" || ch === '`') i = fimTexto(code, i)
      else if (ch === '/' && code[i + 1] === '/') {
        const n = code.indexOf('\n', i)
        i = n < 0 ? code.length : n
      } else if (ch === '/' && code[i + 1] === '*') {
        const n = code.indexOf('*/', i + 2)
        i = n < 0 ? code.length : n + 1
      } else if (ch === '{') fundo++
      else if (ch === '}') {
        fundo--
        if (!fundo) return { abre, fecha: i, texto: code.slice(abre, i + 1) }
      }
      i++
    }
    return null
  }
  const nomeBonito = k => {
    const s = String(k).replace(/_/g, ' ').replace(/([a-z0-9à-ú])([A-ZÀ-Ú])/g, '$1 $2').toLowerCase()
    return s.charAt(0).toUpperCase() + s.slice(1)
  }
  function campoDe (k, v) {
    const rotulo = nomeBonito(k)
    if (v && typeof v === 'object' && v.__tipo) {
      const c = Object.assign({ k }, v, { rotulo: v.rotulo || rotulo })
      if (c.__tipo === 'select') {
        c.opcoes = (c.opcoes || []).map(o => Array.isArray(o) ? [String(o[0]), String(o[1] === undefined ? o[0] : o[1])] : [String(o), String(o)])
        if ((c.padrao === '' || c.padrao === undefined) && c.opcoes.length) c.padrao = c.opcoes[0][0]
      }
      return c
    }
    if (typeof v === 'number') return { k, __tipo: 'num', padrao: v, rotulo }
    if (typeof v === 'boolean') return { k, __tipo: 'bool', padrao: v, rotulo }
    if (typeof v === 'string') return { k, __tipo: /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v) ? 'color' : 'str', padrao: v, rotulo }
    return { k, __tipo: 'fixo', padrao: v, rotulo }
  }
  const CAMPOS_CACHE = new Map()
  function lerCampos (code) {
    const src = String(code || '')
    const ja = CAMPOS_CACHE.get(src)
    if (ja) return ja
    let r = { lista: [], erro: '' }
    const t = trechoCampos(src)
    if (t) {
      try {
        const obj = new Function('tipo', 'rune', 'return (' + t.texto + ')')(TIPO, { tipo: TIPO })
        r = { lista: Object.keys(obj || {}).map(k => campoDe(k, obj[k])), erro: '' }
      } catch (err) {
        r = { lista: [], erro: err.message }
      }
    }
    if (CAMPOS_CACHE.size > 200) CAMPOS_CACHE.clear()
    CAMPOS_CACHE.set(src, r)
    return r
  }
  function compSource (code) {
    const src = String(code || '')
    const t = trechoCampos(src)
    const corpo = t ? src.slice(0, t.abre) + '__campos(' + t.texto + ')' + src.slice(t.fecha + 1) : src
    const has = n => new RegExp('(^|[^\\w$])' + n + '([^\\w$]|$)').test(src)
    const ganchos = Object.keys(HOOKS).map(k => `${k}: ${HOOKS[k].filter(has).map(n => `typeof ${n} === 'function' ? ${n} : `).join('')}null`).join(', ')
    const nomes = Array.from(new Set(Array.from(src.matchAll(/^(?:async[ \t]+)?function[ \t]*\*?[ \t]*([A-Za-z_$][\w$]*)/gm), m => m[1])))
    const fns = nomes.map(n => `${n}: typeof ${n} === 'function' ? ${n} : null`).join(', ')
    return ['rune, e, __campos, tipo', `${corpo}\nreturn { ganchos: { ${ganchos} }, fns: { ${fns} }, campos: typeof campos === 'undefined' ? null : campos }`]
  }
  function compPub (inst, e) {
    const o = {}
    Object.defineProperty(o, 'objeto', { value: e })
    Object.defineProperty(o, 'nome', { value: inst.nome })
    for (const k of Object.keys(inst.campos)) {
      Object.defineProperty(o, k, {
        enumerable: true,
        get: () => inst.campos[k],
        set: x => {
          inst.campos[k] = x
        }
      })
    }
    for (const [k, f] of Object.entries(inst.fns)) if (f && !Object.prototype.hasOwnProperty.call(o, k)) o[k] = f
    return o
  }
  function nodeSource (code, expr) {
    return ['rune, e, a, b, c', expr ? `return (${code || 'undefined'})` : code]
  }
  function srcKey (args, body) {
    const s = args + '\u0000' + body
    let h = 2166136261
    let i = 0
    while (i < s.length) {
      h ^= s.charCodeAt(i)
      h = Math.imul(h, 16777619)
      i++
    }
    return (h >>> 0).toString(16) + ':' + s.length
  }
  const modBody = mods => mods.map(m => m.code).join('\n' + ';' + '\n')
  const HTML_PROPS = ['display', 'position', 'top', 'right', 'bottom', 'left', 'width', 'height', 'min-width', 'min-height', 'max-width', 'max-height', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'box-sizing', 'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width', 'border-top-style', 'border-right-style', 'border-bottom-style', 'border-left-style', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius', 'outline-width', 'outline-style', 'outline-color', 'outline-offset', 'background-color', 'background-image', 'background-size', 'background-position', 'background-repeat', 'background-clip', 'background-origin', 'background-blend-mode', 'opacity', 'overflow-x', 'overflow-y', 'z-index', 'transform', 'transform-origin', 'translate', 'rotate', 'scale', 'filter', 'box-shadow', 'mix-blend-mode', 'clip-path', 'mask-image', 'text-decoration-line', 'text-decoration-color', 'vertical-align', 'flex-direction', 'flex-wrap', 'flex-grow', 'flex-shrink', 'flex-basis', 'justify-content', 'align-items', 'align-self', 'align-content', 'order', 'row-gap', 'column-gap', 'grid-template-columns', 'grid-template-rows', 'grid-column-start', 'grid-column-end', 'grid-row-start', 'grid-row-end', 'object-fit', 'float', 'clear', 'isolation', 'aspect-ratio']
  const HTML_HERDA = ['color', 'visibility', 'font-family', 'font-size', 'font-weight', 'font-style', 'font-variant', 'line-height', 'letter-spacing', 'word-spacing', 'text-align', 'text-transform', 'text-indent', 'text-shadow', 'white-space', 'direction', 'writing-mode', 'image-rendering', 'list-style-type', '-webkit-text-stroke-width', '-webkit-text-stroke-color']
  const htmlEsc = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  const htmlPadrao = new Map()
  function htmlBase (tag) {
    if (htmlPadrao.has(tag)) return htmlPadrao.get(tag)
    let box = document.getElementById('rune-html-base')
    if (!box) {
      box = document.createElement('div')
      box.id = 'rune-html-base'
      box.style.cssText = 'position:absolute;left:-99999px;top:0;width:10px;height:10px;overflow:hidden;visibility:hidden'
      document.body.append(box)
    }
    const el = document.createElement(tag)
    box.append(el)
    const cs = getComputedStyle(el)
    const o = {}
    for (const p of HTML_PROPS) o[p] = cs.getPropertyValue(p)
    el.remove()
    htmlPadrao.set(tag, o)
    return o
  }
  function htmlEstilo (cs, tag, raiz) {
    const base = htmlBase(tag)
    let s = ''
    for (const p of HTML_PROPS) {
      const v = cs.getPropertyValue(p)
      if (!v || (v === base[p] && p !== 'display' && p !== 'position' && p !== 'width' && p !== 'height')) continue
      s += p + ':' + v + ';'
    }
    for (const p of HTML_HERDA) {
      const v = cs.getPropertyValue(p)
      if (v) s += p + ':' + v + ';'
    }
    if (raiz) s += 'position:relative;left:0;top:0;right:auto;bottom:auto;margin:0;transform:none;translate:none;scale:none;rotate:none;opacity:1;visibility:visible;'
    return s
  }
  const htmlUrls = (css, ctx) => css.replace(/url\("([^"]*)"\)/g, (x, u) => /^data:/i.test(u) ? x : 'url("' + ctx.url(u) + '")')
  function htmlConteudo (v) {
    if (!v || v === 'none' || v === 'normal') return null
    const m = v.match(/^"((?:[^"\\]|\\.)*)"$/)
    if (m) return m[1].replace(/\\([0-9a-f]{1,6})\s?/gi, (x, h) => String.fromCodePoint(parseInt(h, 16))).replace(/\\(.)/g, '$1')
    return ''
  }
  function htmlSerial (el, raiz, ctx) {
    const cs = getComputedStyle(el)
    if (cs.display === 'none') return ''
    const tag = el.tagName.toLowerCase()
    for (const f of String(cs.fontFamily || '').split(',')) ctx.familias.add(f.trim().replace(/^['"]|['"]$/g, ''))
    if (tag === 'svg') {
      const c = el.cloneNode(true)
      c.setAttribute('style', htmlEstilo(cs, 'div', raiz).replace(/(^|;)display:[^;]*;/, '$1') + 'display:block;')
      const orig = el.querySelectorAll('*')
      const copia = c.querySelectorAll('*')
      orig.forEach((o, i) => {
        if (!copia[i]) return
        const ci = getComputedStyle(o)
        if (ci.display === 'none') copia[i].setAttribute('display', 'none')
        if (ci.opacity !== '1') copia[i].setAttribute('opacity', ci.opacity)
      })
      return new XMLSerializer().serializeToString(c)
    }
    if (tag === 'canvas') {
      let url = ''
      try {
        url = el.width && el.height ? el.toDataURL() : ''
      } catch (err) {
        url = ''
      }
      return url ? '<img src="' + url + '" style="' + htmlEsc(htmlEstilo(cs, 'img', raiz) + 'display:block;') + '" />' : ''
    }
    if (tag === 'img') {
      const src = ctx.url(el.currentSrc || el.src)
      return src ? '<img src="' + htmlEsc(src) + '" style="' + htmlEsc(htmlEstilo(cs, 'img', raiz)) + '" />' : ''
    }
    if (tag === 'script' || tag === 'style' || tag === 'audio' || tag === 'video' || tag === 'iframe') return ''
    const t = /^[a-z][a-z0-9-]*$/.test(tag) && tag !== 'input' && tag !== 'textarea' && tag !== 'select' && tag !== 'button' ? tag : 'div'
    const st = htmlUrls(htmlEstilo(cs, t, raiz), ctx)
    let h = '<' + t + ' style="' + htmlEsc(st) + '">'
    for (const ps of ['::before', '::after']) {
      const pc = getComputedStyle(el, ps)
      const ct = htmlConteudo(pc.content)
      if (ct === null) continue
      const pst = htmlUrls(htmlEstilo(pc, 'span', false), ctx)
      const sp = '<span style="' + htmlEsc(pst) + '">' + htmlEsc(ct) + '</span>'
      if (ps === '::before') h += sp
      else ctx.depois = sp
      if (ps === '::after') break
    }
    const depois = ctx.depois || ''
    ctx.depois = ''
    for (const n of el.childNodes) {
      if (n.nodeType === 3) h += htmlEsc(n.nodeValue)
      else if (n.nodeType === 1) h += htmlSerial(n, false, ctx)
    }
    if (tag === 'input' || tag === 'button' || tag === 'textarea') h += htmlEsc(el.value || '')
    return h + depois + '</' + t + '>'
  }
  const COMPAT = ['document', 'window', 'localStorage', 'sessionStorage', 'fetch', 'Audio', 'AudioContext', 'webkitAudioContext', 'Image', 'location', 'close']
  const scopeNames = P => TIMERS.concat(P && P.compat ? COMPAT : [])
  const normPath = p => {
    const out = []
    for (const s of String(p || '').split('?')[0].split('#')[0].replace(/\\/g, '/').split('/')) {
      if (!s || s === '.') continue
      if (s === '..') out.pop()
      else out.push(s)
    }
    return out.join('/')
  }
  const LIBS = new Set()
  function loadLib (u) {
    if (typeof document === 'undefined' || LIBS.has(u)) return Promise.resolve()
    LIBS.add(u)
    if (Array.from(document.scripts).some(s => s.getAttribute('src') === u)) return Promise.resolve()
    return new Promise(res => {
      const s = document.createElement('script')
      s.src = u
      s.onload = () => res()
      s.onerror = () => res()
      document.head.append(s)
    })
  }
  const UI_CSS = `:host { all: initial }
.rune-ui { position: absolute; left: 0; top: 0; overflow: hidden; pointer-events: none; transform-origin: 0 0; container-type: size; font: 16px system-ui, -apple-system, "Segoe UI", sans-serif; color: #fff; -webkit-user-select: none; user-select: none; -webkit-tap-highlight-color: transparent }
.rune-c { position: absolute; inset: 0; pointer-events: none }
.rune-c > * { pointer-events: auto }
.rune-dlg { position: absolute; left: 50%; bottom: 4%; transform: translateX(-50%); width: min(92%, 980px); pointer-events: auto; font: 22px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; color: #fff; z-index: 50; cursor: pointer }
.rune-dlg .rd-box { position: relative; display: flex; gap: 18px; align-items: flex-start; background: rgba(12, 9, 24, .93); border: 3px solid #fff; border-radius: 12px; padding: 16px 22px 22px; box-shadow: 0 10px 40px rgba(0, 0, 0, .45); min-height: 112px }
.rune-dlg .rd-ret { width: 104px; height: 104px; object-fit: contain; image-rendering: pixelated; flex: none; border-radius: 8px }
.rune-dlg .rd-col { flex: 1; min-width: 0 }
.rune-dlg .rd-nome { font-weight: 700; color: #ffd36b; margin-bottom: 4px; font-size: .88em; letter-spacing: .02em }
.rune-dlg .rd-txt { white-space: pre-wrap; min-height: 2.9em }
.rune-dlg .rd-esc { display: flex; flex-wrap: wrap; gap: 6px 26px; margin-top: 10px }
.rune-dlg .rd-op { padding: 2px 4px 2px 22px; opacity: .78; position: relative }
.rune-dlg .rd-op.on { opacity: 1; color: #ffd36b }
.rune-dlg .rd-op.on::before { content: "▶"; position: absolute; left: 0; font-size: .7em; top: .35em }
.rune-dlg .rd-seta { position: absolute; right: 18px; bottom: 8px; font-size: 13px; opacity: .85; animation: rdpisca .9s steps(2) infinite }
@keyframes rdpisca { 50% { opacity: 0 } }
.rune-dbg { position: absolute; left: 8px; top: 8px; padding: 5px 9px; background: rgba(0, 0, 0, .62); color: #7ef3ff; font: 13px/1.3 ui-monospace, Consolas, monospace; border-radius: 6px; pointer-events: none; z-index: 60; white-space: nowrap }
[hidden] { display: none !important }`
  const WEBFONTS = new Set()
  function webfonts (url) {
    if (typeof document === 'undefined') return
    for (const u of String(url || '').split(/\s+/).filter(Boolean)) {
      if (WEBFONTS.has(u)) continue
      WEBFONTS.add(u)
      const l = document.createElement('link')
      l.rel = 'stylesheet'
      l.href = u
      document.head.append(l)
    }
  }

  function makeApi (G) {
    const find = n => G.find(n)
    const api = {
      get dt () { return G.dt },
      get tempo () { return G.t },
      get time () { return G.t },
      get largura () { return G.W },
      get altura () { return G.H },
      get mouse () { return G.mouse },
      get teclas () { return G.keys },
      get cenaAtual () { return G.scene ? G.scene.name : '' },
      get globais () { return G.globals },
      get vars () { return G.globals },
      get canvas () { return G.c2 },
      get ctx () { return G.g2 },
      get escala () { return G.k },
      get ui () { return G.ui },
      get uiRaiz () { return G.uiRoot },
      get projeto () { return G.P },
      get musicaAtual () {
        const a = G.music.id && G.assets.meta[G.music.id]
        return a ? a.name : ''
      },
      ouvir: (alvo, tipo, fn, o) => G.listen(alvo, tipo, fn, o),
      aoParar: fn => {
        if (typeof fn === 'function') G.cleanups.push(fn)
      },
      retanguloUI: el => G.uiRect(el),
      estiloUI: css => G.addStyle(css),
      alimentarCardume: (alvo, x, y, z, segundos) => G.alimentarCardume(alvo, x, y, z, segundos),
      guardar: (k, v) => G.store(k, v),
      ler: (k, d) => G.fetchSave(k, d),
      apagar: k => G.store(k, undefined),
      imagem: (n, f) => G.image(n, f),
      recurso: n => G.assets.meta[G.assetId(n)] || null,
      fonte: n => G.assets.family(G.assetId(n, 'font')),
      arquivo: p => G.fileURL(p),
      chamar: (nome, ...a) => G.callFn(nome, a),
      pegar: (e, nome) => G.pegarComp(e, nome),
      componentes: e => {
        const t = G.find(e)
        return t && t._cs ? t._cs.map(c => c.nome) : []
      },
      todosCom: nome => G.ents.filter(x => x._alive && x._cs && x._cs.some(c => c.nome === nome)),
      tipo: TIPO,
      hud: (nome, mostrar) => G.hudMostrar(nome, mostrar),
      pai: e => {
        const t = G.find(e)
        return t && t.pai ? G.ents.find(x => x._alive && x.id === t.pai) || null : null
      },
      filhos: e => {
        const t = G.find(e)
        return t ? G.ents.filter(x => x._alive && x.pai === t.id) : []
      },
      prender: (filho, pai, osso) => G.prender(filho, pai, osso),
      soltar: filho => G.prender(filho, null),
      local: (e, v) => G.local(e, v),
      malha: (nome, dados) => G.malha(nome, dados),
      textura: (nome, tela, op) => G.textura(nome, tela, op),
      novo: (nome, props, comps) => G.novo(nome, props, comps),
      matriz: (e, m) => G.matriz(e, m),
      projetar: (x, y, z) => G.projetar(x, y, z),
      raioDaTela: (x, y) => G.raioDaTela(x, y),
      escala3D: v => G.escala3D(v),
      versao: VERSION,
      sombraQualidade: q => {
        const sc = G.scene
        if (!sc) return null
        if (q !== undefined && ['baixa', 'media', 'alta', 'ultra'].includes(q)) sc.sombraQualidade = q
        return sc.sombraQualidade || 'media'
      },
      copias: (obj, n, dados, op) => G.copias(obj, n, dados, op),
      luzes: (nome, lista, n) => G.luzes(nome, lista, n),
      pararMusica: f => G.stopMusic(f),
      volumeMusica: v => {
        G.musicVol = clamp(Number(v) || 0, 0, 1)
      },
      achar: find,
      find,
      todos: tag => G.ents.filter(e => e._alive && (!tag || e.tag === tag || e.name === tag)),
      criar: (n, x, y, z) => G.spawn(n, x, y, z),
      dialogo: (f, o) => G.dialogo(f, o),
      emDialogo: () => !!G.dlg,
      fecharDialogo: () => G.dlgClose(0, ''),
      depurar: on => G.dbgToggle(on === undefined ? true : !!on),
      destruir: e => G.destroy(G.find(e)),
      tocar: (n, vol, loop, gap) => G.sound(G.assetId(n, 'audio'), vol, loop, gap),
      volume: (tipo, v) => {
        const k = /^(m|music)/i.test(String(tipo)) ? 'volMusica' : 'volEfeitos'
        if (v === undefined) return G[k] === undefined ? 1 : G[k]
        G[k] = clamp(Number(v) || 0, 0, 1)
        if (k === 'volEfeitos' && G.sfxOut) G.sfxOut.gain.value = G[k]
        if (k === 'volMusica' && G.music && G.music.el) G.music.el._target = (G.music.el._base === undefined ? 0.8 : G.music.el._base) * G[k]
        return G[k]
      },
      tocarEm: (n, alvo, vol, o) => G.som3d(n, alvo, vol, o),
      marca: (p, n, img, tam) => G.marca(p, n, img, tam),
      bala: (x, y, ang, vel, o) => G.bala(x, y, ang, vel, o),
      anel: (x, y, n, vel, o, giro) => G.anel(x, y, n, vel, o, giro),
      leque: (x, y, ang, n, abertura, vel, o) => G.leque(x, y, ang, n, abertura, vel, o),
      mirado: (x, y, vel, o, n, abertura) => G.mirado(x, y, vel, o, n, abertura),
      limparBalas: de => G.limparBalas(de),
      laser: o => G.laser(o),
      lasers: () => G.lasers || [],
      menu: (nome, n, o) => G.menuNav(nome, n, o),
      pausar: v => {
        G.congelado = v === undefined ? !G.congelado : !!v
        return G.congelado
      },
      pausado: () => !!G.congelado,
      invencivel: (o, s) => {
        const t = G.find(o)
        if (t) t._inv = Math.max(0, Number(s) || 0)
      },
      balas: de => (G.balas || []).filter(b => !de || b.de === de),
      faiscas: (x, y, cor, n, vel) => G.faiscas(x, y, cor, n || 16, vel),
      nave: () => G.naveDe(),
      ferir: (e, dano) => {
        const t = G.find(e)
        if (t && t.c.inimigo) G.ferirInimigo(t, dano)
        else if (t && t.c.nave) G.ferirNave(t)
      },
      vidaDe: e => {
        const t = G.find(e)
        return t && t.c.inimigo ? (t._vida === undefined ? Number(t.c.inimigo.vida) || 0 : t._vida) : 0
      },
      musica: (n, o) => G.playMusic(G.assetId(n, 'audio'), o),
      pararSons: () => G.stopAll(),
      imprimir: (m, c) => G.print(m, c),
      tecla: k => !!G.keys[normKey(k)],
      apertou: k => !!G.pressedNow[normKey(k)],
      cena: n => G.goto(n),
      empurrar: (o, fx, fy) => {
        const t = G.find(o)
        if (!t || !t._sb) return
        for (const p of t._sb.pts) {
          if (p.pin) continue
          p.px -= (Number(fx) || 0) / 60
          p.py -= (Number(fy) || 0) / 60
        }
      },
      travarMouse: v => G.lockMouse(v !== false),
      mouseTravado: () => G.locked(),
      raio: (o, d, max, skip) => G.raycast(o, d, max, skip ? G.find(skip) : null),
      alturaTerreno: (x, z) => G.alturaTerreno(Number(x) || 0, Number(z) || 0),
      mira: (max, skip) => {
        const r = G.camDir()
        return G.raycast(r.o, r.d, max, skip ? G.find(skip) : null)
      },
      atirar: o => {
        const t = G.find(o)
        return t && t.c.fps ? G.shoot(t) : null
      },
      camada: n => !!G.addLayer(n),
      texturaHTML: (nome, alvo, op) => G.texturaHTML(nome, alvo, op),
      texturaViva: (nome, cv) => {
        if (!G.vivas) G.vivas = new Map()
        if (cv) G.vivas.set(String(nome), cv)
        else G.vivas.delete(String(nome))
        return cv || null
      },
      tirarCamada: n => G.removeLayer(n),
      verCamera: (nome, op) => {
        if (nome === undefined || nome === null || nome === '' || nome === false) {
          G.vigiaTela = null
          return true
        }
        const e = G.vigiaAcha(nome)
        if (!e) return false
        const st = e._vg || (e._vg = vigiaState())
        const n = vigiaNome(e)
        const troca = !G.vigiaTela || String(G.vigiaTela).toLowerCase() !== n.toLowerCase()
        G.vigiaTela = n
        if (op && op.estatica !== undefined) st.troca = Math.max(0, Number(op.estatica) || 0)
        else if (troca) st.troca = 0.3
        st.ultimo = undefined
        return true
      },
      cameraVista: () => G.vigiaTela || null,
      clima: op => {
        const e = G.ents.find(x => x._alive && x.c.clima)
        if (!e) return null
        const st = e._cl || (e._cl = climaState())
        if (!st.mix) climaStep(G, e, st, 0)
        const c = e.c.clima
        if (op === false || op === true) c.on = op
        else if (typeof op === 'string') op = { tempo: op }
        if (op && typeof op === 'object') {
          if (op.hora !== undefined && op.hora !== null && op.hora !== '') {
            st.h = ((Number(op.hora) || 0) % 24 + 24) % 24
          }
          if (op.tempo && CLIMA_TEMPOS[op.tempo]) {
            st.tempo = op.tempo
            st.prox = climaEspera(c)
            if (op.imediato) {
              st.mix = Object.assign({}, CLIMA_TEMPOS[op.tempo])
              if (st.ch) {
                st.ch.molhado = CLIMA_TEMPOS[op.tempo].chuva > 0.03 ? 1 : 0
                st.ch.pingos = CLIMA_TEMPOS[op.tempo].chuva > 0.03 ? 1 : 0
              }
            }
          }
          for (const k of ['vento', 'ventoDir', 'rajadas', 'duracao', 'muda', 'mudaCada', 'transicao', 'nuvens', 'neblina', 'luzNoite', 'ambiente', 'ambienteCor', 'raios', 'chuva', 'estrelas']) if (op[k] !== undefined) c[k] = op[k]
          if (op.parar !== undefined) st.parado = !!op.parar
          if (op.fixo !== undefined) st.fixo = !!op.fixo
        }
        return { hora: st.h, texto: climaHoraTxt(st.h), tempo: st.tempo, noite: st.noite >= 0.5, escuro: st.noite, vento: st.raj || 0, chovendo: !!(st.cfg && st.cfg.on) }
      },
      hora: h => {
        const r = G.api.clima(h === undefined ? undefined : { hora: h })
        return r ? r.hora : null
      },
      navegar: (obj, op) => {
        const e = G.find(obj)
        if (!e || !is3(G, e)) return null
        if (!e.c.navegar) e.c.navegar = newComp('navegar')
        const c = e.c.navegar
        const st = e._nv || (e._nv = navState())
        if (op === false || op === true) c.on = op
        else if (op && typeof op === 'object') {
          for (const k of Object.keys(op)) if (k !== 'ponto') c[k] = op[k]
          if (op.alvo && typeof op.alvo === 'object') {
            const p = Array.isArray(op.alvo) ? op.alvo : [op.alvo.x || 0, op.alvo.z || 0]
            c.alvo = ''
            st.ponto = [Number(p[0]) || 0, Number(p[p.length > 2 ? 2 : 1]) || 0]
          } else if (op.alvo) c.alvo = typeof op.alvo === 'string' ? op.alvo : op.alvo.name
          st.path = null
          st.chegou = false
          st.t = 0
        }
        return { modo: c.modo, andando: !!st.path, chegou: !!st.chegou, vendo: !!st.vendo, distancia: isFinite(st.dist) ? st.dist : null, semCaminho: !!st.sem }
      },
      irAte: (obj, alvo) => {
        const r = G.api.navegar(obj, { modo: 'ir', on: true, alvo })
        return !!r
      },
      caminho: (de, ate) => {
        const a = G.find(de)
        const pa = a ? [a.x || 0, a.z || 0] : Array.isArray(de) ? [de[0], de[de.length > 2 ? 2 : 1]] : de ? [de.x || 0, de.z || 0] : null
        const b = typeof ate === 'string' || (ate && ate.c) ? G.find(ate) : null
        const pb = b ? [b.x || 0, b.z || 0] : Array.isArray(ate) ? [ate[0], ate[ate.length > 2 ? 2 : 1]] : ate ? [ate.x || 0, ate.z || 0] : null
        if (!pa || !pb) return null
        const y0 = a ? navPes(a, G.assets) : 0
        const g = G.navGradeDe(y0, a && a.c.navegar ? Number(a.c.navegar.raio) || 0.4 : 0.4, [pa, pb])
        const p = navAchar(g, pa, pb)
        return p ? p.map(q => ({ x: q[0], y: y0, z: q[1] })) : null
      },
      gerar: (obj, op) => {
        const g = obj === undefined ? G.ents.find(x => x._alive && x.c.gerador) : G.find(obj)
        if (!g || !g.c.gerador || !is3(G, g)) return 0
        if (typeof op === 'number') op = { semente: op }
        if (op && typeof op === 'object') Object.assign(g.c.gerador, op)
        if (g.c.gerador.semente === -1 || (op && op.semente === 'aleatoria')) g.c.gerador.semente = Math.floor(Math.random() * 99999) + 1
        for (const e of G.ents.slice()) if (e._alive && e.ger === g.id && e.pai === g.id) G.destroy(e)
        for (const e of G.ents.slice()) if (e._alive && e.ger === g.id) G.destroy(e)
        const novos = []
        const H = {
          ent: (nome, props, comps, pai) => {
            const d = newEntity(nome, '3d')
            Object.assign(d, props || {})
            Object.assign(d.c, comps || {})
            d.pai = (pai || g).id
            d.ger = g.id
            d.active = true
            d._L = g._L || G.layers[0]
            const e = G.make(d)
            e._src = e.id
            G.ents.push(e)
            novos.push(e)
            return e
          },
          pasta: (nome, pai) => {
            const e = H.ent(nome, { x: g.x || 0, y: g.y || 0, z: g.z || 0 }, {}, pai)
            e.pasta = true
            return e
          },
          tex: (chave, nome, fazer) => {
            const ex = (G.P.assets || []).find(a => a.type === 'image' && a.geraChave === chave)
            if (ex) return ex.id
            const a = { id: uid('a'), type: 'image', name: nome, frames: [fazer().toDataURL('image/png')], fps: 8, geraChave: chave }
            G.P.assets.push(a)
            G.assets.add(a)
            return a.id
          }
        }
        geraRodar(g.c.gerador, H, { x: g.x || 0, y: g.y || 0, z: g.z || 0, pai: g })
        G.temHier = true
        hierPassa(novos, x => G.tresDe(x), (p, nome) => G.ossoMat(p, nome))
        for (const e of novos) G.begin(e)
        return novos.length
      },
      agua: op => {
        const e = G.ents.find(x => x._alive && x.c.agua)
        if (!e) return null
        if (op === false || op === true) e.c.agua.on = op
        else if (op && typeof op === 'object') {
          if (op.nivel !== undefined) e.y = Number(op.nivel) || 0
          Object.assign(e.c.agua, op)
          delete e.c.agua.nivel
        }
        return Object.assign({ nivel: e.y }, e.c.agua)
      },
      debaixoDagua: obj => {
        const e = G.ents.find(x => x._alive && x.c.agua && x.c.agua.on !== false && x.active !== false)
        if (!e) return false
        const t = obj === undefined ? G.camEnt(G.layers.find(L => L.is3D)) : G.find(obj)
        return !!t && (t.y || 0) < (e.y || 0)
      },
      filtro: (estilo, op) => {
        const desliga = estilo === false || estilo === null || estilo === 'nenhum'
        let lista = G.ents.filter(e => e._alive && e.c.filtroTela)
        if (!lista.length && !desliga) {
          const d = newEntity('Filtro de tela', G.layers[0] && G.layers[0].is3D ? '3d' : '2d')
          d.c = { filtroTela: newComp('filtroTela') }
          d._L = G.layers[0]
          const ent = G.make(d)
          G.ents.push(ent)
          lista = [ent]
        }
        for (const e of lista) {
          const c = e.c.filtroTela
          if (desliga) {
            c.on = false
            continue
          }
          c.on = true
          if (typeof estilo === 'string') c.estilo = estilo
          const o = estilo && typeof estilo === 'object' ? estilo : op
          if (o && typeof o === 'object') {
            if (Object.keys(o).some(k => FILTRO_CAMPOS.includes(k)) && FILTROS[o.estilo || c.estilo]) {
              Object.assign(c, FILTROS[o.estilo || c.estilo])
              c.estilo = 'personalizado'
              o.estilo = 'personalizado'
            }
            Object.assign(c, o)
          }
        }
        return lista.length
      },
      falhaTela: (seg, k) => {
        G.surto = { t0: G.t, dur: Math.max(0.05, Number(seg) || 0.4), k: k === undefined ? 1 : Math.max(0, Number(k) || 0) }
        return true
      },
      ronda: (obj, op) => {
        const e = G.find(obj)
        if (!e || !e.c.ronda) return null
        const c = e.c.ronda
        const st = e._rd || (e._rd = rondaState())
        const rota = rondaRota(c.rota)
        if (op && typeof op === 'object') {
          if (op.nivel !== undefined) c.nivelFixo = op.nivel === null ? -1 : Number(op.nivel)
          if (op.on !== undefined) c.on = op.on !== false
          if (op.reiniciar) {
            Object.assign(st, rondaState())
            if (rota.length) G.rondaIr(e, st, 0, rota[0][Math.floor(Math.random() * rota[0].length)])
          }
          if (op.ponto !== undefined) {
            const alvo = String(op.ponto).toLowerCase()
            const i = rota.findIndex(l => l.some(n => n.toLowerCase() === alvo))
            if (i >= 0) {
              st.fim = false
              G.rondaIr(e, st, i, rota[i].find(n => n.toLowerCase() === alvo))
            }
          }
        }
        return { ponto: st.ponto, passo: Math.max(0, st.i), total: rota.length, nivel: rondaNivelDe(c, G.globals), naPorta: rota.length > 0 && st.i === rota.length - 1, atacou: !!st.fim, andando: !!st.anda }
      },
      listaCameras: () => G.ents.filter(e => e._alive && e.c.vigia).map(vigiaNome),
      sinalCamera: (nome, on) => {
        const e = G.vigiaAcha(nome)
        if (!e) return false
        e.c.vigia.apagada = on === false
        if (e._vg) e._vg.ultimo = undefined
        return true
      },
      vistoNaCamera: (obj, nome) => {
        const t = G.find(obj)
        const n = nome === undefined ? G.vigiaTela : nome
        if (!t || !n) return false
        const e = G.vigiaAcha(n)
        return !!e && e.c.vigia.on !== false && !e.c.vigia.apagada && e.active !== false && vigiaVe(e, t, G.t)
      },
      chuva: (on, op) => {
        let lista = G.ents.filter(e => e._alive && e.c.chuva)
        if (!lista.length && on !== false) {
          const d = newEntity('Chuva', G.layers[0] && G.layers[0].is3D ? '3d' : '2d')
          d.c = { chuva: newComp('chuva') }
          d._L = G.layers[0]
          const ent = G.make(d)
          G.ents.push(ent)
          lista = [ent]
        }
        for (const e of lista) {
          if (op && typeof op === 'object') Object.assign(e.c.chuva, op)
          e.c.chuva.on = on !== false
        }
        return lista.length
      },
      relampago: k => {
        let n = 0
        for (const e of G.ents) {
          if (!e._alive || !e.c.chuva) continue
          chuvaClarao(e._ch || (e._ch = chuvaState()), k)
          G.fire(e, 'relampago', {})
          n++
        }
        return n
      },
      clarao: () => G.ents.reduce((m, e) => e._alive && e._ch ? Math.max(m, e._ch.fl || 0) : m, 0),
      anim: (o, nome, valor) => G.animApi(o, nome, valor),
      estadoAnim: o => G.animApi(o),
      visual: (p, o) => {
        const sc = G.scene
        if (!sc) return null
        if (p === undefined) return sc.visual ? Object.assign({}, sc.visual) : null
        if (p === null || p === false || p === '') {
          delete sc.visual
          return null
        }
        if (typeof p === 'string') {
          if (!R3D.PERFIS[p]) throw new Error('Perfil visual não existe: ' + p + '. Use: ' + Object.keys(R3D.PERFIS).join(', '))
          sc.visual = Object.assign({ perfil: p }, o || {})
        } else sc.visual = Object.assign({}, sc.visual || { perfil: 'rune' }, p)
        return Object.assign({}, sc.visual)
      },
      camadas: () => G.layers.slice(1).map(L => L.name),
      reiniciar: () => G.goto(G.scene.id),
      reiniciarJogo: () => setTimeout(() => {
        if (G.alive) G.restartGame()
      }, 0),
      animar: (e, props, dur, ease) => new Promise(res => G.tween(G.find(e), props, dur === undefined ? 0.5 : dur, ease, res)),
      tocarAnimacao: (e, nome, o) => G.playAnim(e, nome, o),
      pararAnimacao: (e, mistura, camada) => G.stopAnim(e, mistura, camada),
      trocarModelo: (e, nome) => G.trocaModelo(e, nome),
      animacaoAtual: e => {
        const t = G.find(e)
        return t && t._an && t._an.cur ? t._an.cur.anim.nome : ''
      },
      animacoes: e => {
        const t = G.find(e)
        return t && t.c.esqueleto ? (t.c.esqueleto.anims || []).map(a => a.nome) : []
      },
      osso: (e, nome) => G.bone(e, nome),
      esperar: s => new Promise(res => G.after(s, res)),
      salvar: () => G.save(),
      carregar: () => G.load(),
      tremer: (p, d) => G.shake(p, d),
      enviar: (nome, alvo) => G.emit(nome, alvo),
      aleatorio: (a, b) => a + Math.random() * (b - a),
      sortear: arr => arr[Math.floor(Math.random() * arr.length)],
      limitar: clamp,
      misturar: lerp,
      camera: () => G.camEnt(),
      mudo: m => G.setMuted(m),
      texto: toStr,
      botao: b => b === '*' ? Object.values(G.pad.now).some(Boolean) : !!G.pad.now[b],
      apertouBotao: b => b === '*' ? Object.values(G.padPressed).some(Boolean) : !!G.padPressed[b],
      analogico: lado => /^(dir|right|r)/i.test(String(lado || '')) ? { x: G.pad.axes[2], y: G.pad.axes[3] } : { x: G.pad.axes[0], y: G.pad.axes[1] },
      controles: () => (typeof navigator !== 'undefined' && navigator.getGamepads ? Array.from(navigator.getGamepads() || []) : []).filter(Boolean).map(g => g.id),
      noChao: o => {
        const t = G.find(o)
        return !!(t && t._ground)
      },
      solido: (o, v) => {
        const t = G.find(o)
        if (!t) return false
        if (v !== undefined) t.solido = !!v
        return !!(t.solido || (t.c.body && t.c.body.kind === 'static'))
      },
      fecharJogo: () => G.quitGame(),
      particulas: (o, on) => {
        const t = G.find(o)
        if (t && t.c.particles) t.c.particles.on = on !== false
      },
      rajada: (o, n) => {
        const t = G.find(o)
        if (!t || !t.c.particles) return
        const st = t._pt || (t._pt = partState())
        st.burst += Math.max(1, Number(n) || 24)
      },
      escrever: (o, s) => {
        const t = G.find(o)
        if (t && t.c.text) t.c.text.text = toStr(s)
      }
    }
    Object.assign(api, { button: api.botao, buttonPressed: api.apertouBotao, stick: api.analogico, gamepads: api.controles, listen: api.ouvir, onStop: api.aoParar, uiRect: api.retanguloUI, store: api.guardar, read: api.ler, image: api.imagem, asset: api.recurso, call: api.chamar, stopMusic: api.pararMusica, musicVolume: api.volumeMusica, onGround: api.noChao, solid: api.solido, quit: api.fecharJogo, particles: api.particulas, burst: api.rajada, push: api.empurrar, lockMouse: api.travarMouse, ray: api.raio, terrainHeight: api.alturaTerreno, aim: api.mira, shoot: api.atirar, layer: api.camada, removeLayer: api.tirarCamada, liveTexture: api.texturaViva, htmlTexture: api.texturaHTML, rain: api.chuva, viewCamera: api.verCamera, water: api.agua, weather: api.clima, timeOfDay: api.hora, generate: api.gerar, navigate: api.navegar, goTo: api.irAte, findPath: api.caminho, underwater: api.debaixoDagua, screenFilter: api.filtro, screenGlitch: api.falhaTela, patrol: api.ronda, currentCamera: api.cameraVista, cameraList: api.listaCameras, cameraSignal: api.sinalCamera, seenOnCamera: api.vistoNaCamera, lightning: api.relampago, flashLevel: api.clarao, look: api.visual, animState: api.estadoAnim, layers: api.camadas, setText: api.escrever, spawn: api.criar, dialog: api.dialogo, inDialog: api.emDialogo, closeDialog: api.fecharDialogo, debug: api.depurar, destroy: api.destruir, play: api.tocar, music: api.musica, stopAll: api.pararSons, print: api.imprimir, key: api.tecla, pressed: api.apertou, scene: api.cena, restart: api.reiniciar, tween: api.animar, playAnimation: api.tocarAnimacao, playAt: api.tocarEm, decal: api.marca, swapModel: api.trocarModelo, bullet: api.bala, ring: api.anel, fan: api.leque, aimed: api.mirado, clearBullets: api.limparBalas, laser: api.laser, lasers: api.lasers, menuNav: api.menu, pause: api.pausar, isPaused: api.pausado, invincible: api.invencivel, bullets: api.balas, sparks: api.faiscas, ship: api.nave, hurt: api.ferir, healthOf: api.vidaDe, stopAnimation: api.pararAnimacao, currentAnimation: api.animacaoAtual, animations: api.animacoes, bone: api.osso, wait: api.esperar, save: api.salvar, load: api.carregar, shake: api.tremer, emit: api.enviar, random: api.aleatorio, getComponent: api.pegar, components: api.componentes, allWith: api.todosCom, type: api.tipo, showHud: api.hud, setVolume: api.volume, parentOf: api.pai, childrenOf: api.filhos, attach: api.prender, detach: api.soltar })
    return api
  }

  class Game {
    constructor (P, o) {
      this.P = P
      this.o = o || {}
      this.W = P.w || 1280
      this.H = P.h || 720
      this.globals = {}
      for (const g of P.globals || []) this.globals[g.name] = g.value
      this.keys = {}
      this.pressedNow = {}
      this.mouse = { x: 0, y: 0, sx: 0, sy: 0, down: false }
      this.pad = { now: {}, axes: [0, 0, 0, 0], kb: {}, any: false }
      this.padPressed = {}
      this.timers = []
      this.tweens = []
      this.prints = []
      this.sounds = []
      this.compatMedia = new Set()
      this.compatCtxs = new Set()
      this.music = { el: null, id: null, old: [], keep: new Map() }
      this.ents = []
      this.dead = []
      this.t = 0
      this.dt = 0
      this.k = 1
      this.cam = { x: 0, y: 0, zoom: 1, shake: 0, shakeT: 0, shakeD: 1 }
      this.layers = []
      this.contacts = new Set()
      this.jsCache = new Map()
      this.api = makeApi(this)
      this.alive = true
      this.muted = false
      this.cleanups = []
      this.timeouts = new Set()
      this.intervals = new Set()
      this.rafs = new Set()
      this.musicVol = 1
      this.musicVolNow = 1
      this.modHooks = {}
      this.fnCache = new Map()
      this.scope = null
    }
    log (msg, kind) {
      if (this.o.onLog) this.o.onLog(toStr(msg), kind || 'info')
      else if (kind === 'erro') console.error(msg)
      else console.log(msg)
    }
    err (msg, e) {
      this.log((e ? e.name + ': ' : '') + msg, 'erro')
    }
    async start () {
      const root = document.createElement('div')
      root.className = 'rune-stage'
      root.tabIndex = 0
      root.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:#000;outline:none;touch-action:none;user-select:none;-webkit-user-select:none'
      this.root = root
      this.c3 = document.createElement('canvas')
      this.c2 = document.createElement('canvas')
      this.uiHost = document.createElement('div')
      this.uiHost.className = 'rune-ui-host'
      this.uiHost.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;overflow:hidden;z-index:2'
      this.c4 = document.createElement('canvas')
      this.c4.className = 'rune-hud-topo'
      this.c4.style.cssText = 'position:absolute;pointer-events:none;z-index:3'
      root.append(this.c3, this.c2, this.uiHost, this.c4)
      this.ui = this.uiHost.attachShadow({ mode: 'open' })
      const base = document.createElement('style')
      base.textContent = UI_CSS
      this.uiStyle = document.createElement('style')
      this.uiStyle.textContent = uiCss(this.P)
      this.uiRoot = document.createElement('div')
      this.uiRoot.className = 'rune-ui'
      this.ui.append(base, this.uiStyle, this.uiRoot)
      if (this.P.html) {
        const box = document.createElement('div')
        box.className = 'rune-c rune-global'
        const tpl = document.createElement('template')
        tpl.innerHTML = this.P.html
        box.append(tpl.content)
        this.uiRoot.append(box)
        bindImgs(box, this.assets)
        this.uiGlobal = box
      }
      this.o.mount.appendChild(root)
      if (this.o.onQuit && typeof window.close === 'function' && !window.__runeRealClose) {
        const prev = window.close
        const q = () => this.quitGame()
        window.__runeRealClose = prev
        window.close = q
        this.cleanups.push(() => {
          if (window.close === q) window.close = prev
          if (window.__runeRealClose === prev) delete window.__runeRealClose
        })
      }
      webfonts(this.P.webfonts)
      this.g2 = this.c2.getContext('2d')
      this.g4 = this.c4.getContext('2d')
      this.hudMouseLiga()
      this.bind()
      this.fit()
      this.assets = this.o.assets || new Assets()
      if (!this.o.assets) await this.assets.load(this.P.assets || [])
      if (this.P.scenes.some(s => s.ents.some(e => e.c.rigido3d))) await RIGIDEZ_RUNE.carregar()
      if (!this.alive) return
      for (const u of this.P.libs || []) await loadLib(u)
      if (!this.alive) return
      this.buildScope()
      this.compatStart()
      this.telasStart()
      this.modCall('start')
      this.loadScene(this.o.scene || this.P.start || (this.P.scenes[0] && this.P.scenes[0].id))
      root.focus({ preventScroll: true })
      this.last = performance.now()
      this.raf = requestAnimationFrame(t => this.frame(t))
    }
    stop () {
      if (!this.alive) return
      for (const e of this.ents) if (e._alive) this.fire(e, 'sair', {})
      this.alive = false
      this.liberarRigidez()
      this.liberarCardumesGPU()
      cancelAnimationFrame(this.raf)
      if (this.actx) this.actx.close().catch(() => {})
      this.actx = null
      if (this.guardaSair && typeof window !== 'undefined') window.removeEventListener('beforeunload', this.guardaSair)
      for (const id of this.timeouts) clearTimeout(id)
      for (const id of this.intervals) clearInterval(id)
      for (const id of this.rafs) cancelAnimationFrame(id)
      for (const f of this.cleanups.splice(0)) {
        try {
          f()
        } catch (err) {
          console.warn(err)
        }
      }
      for (const s of this.sounds) s.pause()
      this.compatCalar()
      if (this.music.el) this.music.el.pause()
      for (const a of this.music.old) a.pause()
      for (const a of this.music.keep.values()) a.pause()
      if (this.actx && this.actx.close) this.actx.close().catch(() => {})
      this.actx = null
      for (const u of this.unbind || []) u()
      if (this.root) this.root.remove()
      this.loadingUI(-1)
      const rs = [this.r3].concat(this.layers.map(L => L.r3))
      for (const r of rs) if (r && r.liberar) r.liberar()
      this.r3 = null
    }
    compatCalar () {
      const midias = new Set(this.compatMedia || [])
      for (const raiz of [this.ui, this.uiRoot, this.root]) {
        if (raiz && raiz.querySelectorAll) for (const m of raiz.querySelectorAll('audio, video')) midias.add(m)
      }
      for (const m of midias) {
        try {
          m.pause()
        } catch (err) {
          continue
        }
      }
      for (const c of this.compatCtxs || []) {
        try {
          if (c.state !== 'closed') c.close().catch(() => {})
        } catch (err) {
          continue
        }
      }
      if (this.compatMedia) this.compatMedia.clear()
      if (this.compatCtxs) this.compatCtxs.clear()
    }
    bind () {
      const on = (t, ev, fn, opt) => {
        t.addEventListener(ev, fn, opt)
        this.unbind.push(() => t.removeEventListener(ev, fn, opt))
      }
      this.unbind = []
      on(window, 'keydown', ev => this.onKey(ev, true))
      on(window, 'keyup', ev => this.onKey(ev, false))
      on(window, 'blur', () => {
        this.keys = {}
      })
      on(this.c2, 'pointerdown', ev => this.onDown(ev))
      on(window, 'pointerup', ev => this.onUp(ev))
      on(this.c2, 'pointermove', ev => this.onMove(ev))
      on(this.c2, 'wheel', ev => this.onWheel(ev), { passive: false })
      on(this.root, 'contextmenu', ev => {
        const t = ev.composedPath()[0]
        if (t && t.closest && t.closest('input, textarea, [contenteditable]')) return
        ev.preventDefault()
      })
      on(this.ui, 'click', ev => this.onUIClick(ev))
      on(document, 'visibilitychange', () => this.onVis())
      if (window.ResizeObserver) {
        const ro = new ResizeObserver(() => this.fit())
        ro.observe(this.root)
        this.unbind.push(() => ro.disconnect())
      } else on(window, 'resize', () => this.fit())
    }
    fit () {
      const r = this.root.getBoundingClientRect()
      if (r.width < 2 || r.height < 2) return
      const bw = this.P.w || 1280
      const bh = this.P.h || 720
      const resp = !!this.P.responsivo
      const k = resp ? 1 : Math.min(r.width / bw, r.height / bh)
      this.W = resp ? Math.max(1, Math.round(r.width)) : this.P.expand ? Math.max(bw, Math.round(r.width / k)) : bw
      this.H = resp ? Math.max(1, Math.round(r.height)) : this.P.expand ? Math.max(bh, Math.round(r.height / k)) : bh
      const cw = Math.max(1, Math.round(this.W * k))
      const ch = Math.max(1, Math.round(this.H * k))
      const left = Math.round((r.width - cw) / 2)
      const top = Math.round((r.height - ch) / 2)
      const dpr = this.P.pixel ? 1 : Math.min(2, window.devicePixelRatio || 1)
      const iw = this.P.pixel ? this.W : Math.round(cw * dpr)
      const ih = this.P.pixel ? this.H : Math.round(ch * dpr)
      const e3 = this.P.pixel ? 1 : this.escala3 || 1
      for (const c of [this.c3, this.c2, this.c4]) {
        if (!c) continue
        c.style.position = 'absolute'
        c.style.left = left + 'px'
        c.style.top = top + 'px'
        c.style.width = cw + 'px'
        c.style.height = ch + 'px'
        c.style.imageRendering = this.P.pixel ? 'pixelated' : 'auto'
        const kw = c === this.c3 ? Math.max(1, Math.round(iw * e3)) : iw
        const kh = c === this.c3 ? Math.max(1, Math.round(ih * e3)) : ih
        if (c.width !== kw) c.width = kw
        if (c.height !== kh) c.height = kh
      }
      this.k = iw / this.W
      this.k3 = this.k * e3
      this.cssK = cw / this.W
      if (this.uiHost) {
        Object.assign(this.uiHost.style, { left: left + 'px', top: top + 'px', width: cw + 'px', height: ch + 'px' })
        Object.assign(this.uiRoot.style, { width: this.W + 'px', height: this.H + 'px', transform: `scale(${this.cssK})` })
      }
    }
    toDesign (ev) {
      const r = this.c2.getBoundingClientRect()
      return [(ev.clientX - r.left) / r.width * this.W, (ev.clientY - r.top) / r.height * this.H]
    }
    updMouse (sx, sy) {
      this.mouse.sx = sx
      this.mouse.sy = sy
      if (this.is3D) {
        const p = this.r3 && this.r3.groundPoint(sx * this.k3, sy * this.k3, 0)
        this.mouse.x = p ? p[0] : 0
        this.mouse.y = p ? p[2] : 0
      } else {
        this.mouse.x = (sx - this.W / 2) / this.cam.zoom + this.cam.x
        this.mouse.y = (sy - this.H / 2) / this.cam.zoom + this.cam.y
      }
    }
    onKey (ev, down) {
      if (!this.alive) return
      const t = ev.composedPath ? ev.composedPath()[0] : ev.target
      if (t && t !== this.root && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return
      if (this.o.focusOnly && document.activeElement !== this.root) return
      const k = keyOf(ev)
      if (k === 'F3' && (this.o.debug || this.dbgEl)) {
        ev.preventDefault()
        if (down && !ev.repeat) this.dbgToggle()
        return
      }
      if (this.dlg && this.dlg.lock) {
        if (['Space', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Z', 'X', 'E'].includes(k)) ev.preventDefault()
        if (down) {
          if (!ev.repeat && !this.dlg.keys[k]) {
            this.dlg.keys[k] = true
            this.dlgKey(k)
          }
        } else if (this.dlg) this.dlg.keys[k] = false
        return
      }
      if (this.dlg && down && !ev.repeat && (k === 'Enter' || k === 'NumpadEnter')) this.dlgKey(k)
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) ev.preventDefault()
      if (this.locked() && (ev.ctrlKey || k === 'Tab' || k === 'Alt')) ev.preventDefault()
      if (down) {
        const rep = !!this.keys[k]
        this.keys[k] = true
        if (!rep) this.pressedNow[k] = true
        this.each(e => this.fire(e, 'keydown', { key: k, ev }, n => !rep && keyFilter(n, k)))
      } else {
        this.keys[k] = false
        this.each(e => this.fire(e, 'keyup', { key: k, ev }, n => keyFilter(n, k)))
      }
    }
    alimentarCardume (alvo, x, y, z, segundos) {
      const e = typeof alvo === 'object' ? alvo : this.find(alvo)
      if (!e?._alive || e.active === false || !e.c.cardume?.seguirComida || ![x, y, z].every(Number.isFinite)) return false
      const st = e._cd || (e._cd = cardumeState())
      st.comida = { x, y, z, ate: st.t + clamp(Number(segundos) || 5, 0.2, 30) }
      return true
    }
    assustarCardume (p) {
      if (!this.is3D || !this.r3) return
      const nivel = this.ents.find(e => e._alive && e.active !== false && e._L === this.layers[0] && e.c.agua && e.c.agua.on !== false)?.y
      if (!Number.isFinite(nivel)) return
      const ponto = this.r3.groundPoint(p[0] * this.k3, p[1] * this.k3, nivel)
      if (!ponto) return
      for (const e of this.ents) {
        const c = e.c.cardume
        if (!c || !e._alive || e.active === false || e.hide || c.on === false || c.fugir === false || e._L !== this.layers[0]) continue
        if (Math.hypot(ponto[0] - e.x, ponto[2] - e.z) > (Number(c.raio) || 6)) continue
        const st = e._cd || (e._cd = cardumeState())
        const prof = Math.min(0.8, Math.max(0.2, (Number(c.profundidade) || 3) * 0.35))
        st.susto = { x: ponto[0], y: nivel - prof, z: ponto[2], ate: st.t + 1.2 }
      }
    }
    onDown (ev) {
      this.root.focus({ preventScroll: true })
      if (this.dlg && this.dlg.lock) {
        this.dlgNext()
        return
      }
      try {
        this.c2.setPointerCapture(ev.pointerId)
      } catch (err) {
        this.capture = false
      }
      const fp = this.ents.find(e => e._alive && e.active !== false && e.c.fps)
      if (ev.button === 0) this.assustarCardume(this.locked() ? [this.W / 2, this.H / 2] : this.toDesign(ev))
      if (fp && !this.locked()) {
        this.lockMouse(true)
        this.mouse.down = true
        return
      }
      const p = this.locked() ? [this.W / 2, this.H / 2] : this.toDesign(ev)
      if (fp && ev.button === 0 && fp.c.fps.tiro !== false) this.shoot(fp)
      this.mouse.down = true
      this.mouse.b = ev.button
      this.updMouse(p[0], p[1])
      if (ev.button === 0) {
        const hit = this.hitTest(p[0], p[1])
        if (hit) this.fire(hit, 'click', {})
        this.each(e => this.fire(e, 'tap', { x: this.mouse.x, y: this.mouse.y }))
      }
      this.each(e => this.fire(e, 'mousedown', { x: p[0], y: p[1], b: ev.button, ev }))
    }
    onMove (ev) {
      this.mouse.dx = (this.mouse.dx || 0) + (ev.movementX || 0)
      this.mouse.dy = (this.mouse.dy || 0) + (ev.movementY || 0)
      const p = this.locked() ? [this.W / 2, this.H / 2] : this.toDesign(ev)
      this.updMouse(p[0], p[1])
      this.each(e => this.fire(e, 'mousemove', { x: p[0], y: p[1], ev }))
    }
    onUp (ev) {
      if (!this.mouse.down) return
      this.mouse.down = false
      const p = this.toDesign(ev)
      this.updMouse(p[0], p[1])
      this.each(e => this.fire(e, 'mouseup', { x: p[0], y: p[1], b: ev.button, ev }))
    }
    onWheel (ev) {
      const p = this.toDesign(ev)
      const dy = ev.deltaY * (ev.deltaMode === 1 ? 32 : ev.deltaMode === 2 ? 600 : 1)
      let used = false
      this.each(e => {
        if (this.temGancho(e, 'wheel') && e.active !== false) used = true
        this.fire(e, 'wheel', { dy, x: p[0], y: p[1], ev })
      })
      if (dy && this.locked() && this.ents.some(e => e._alive && e.c.fps && e.c.fps.estilo === 'classico')) {
        this.pressedNow.Rodinha = true
        used = true
      }
      if (used) ev.preventDefault()
    }
    onUIClick (ev) {
      const path = ev.composedPath()
      const el = path.find(n => n && n.dataset && n.dataset.acao !== undefined)
      if (!el) return
      const box = path.find(n => n && n.classList && n.classList.contains('rune-c'))
      const nome = el.dataset.acao
      const ent = box ? this.ents.find(x => x._alive && x._ui === box) : null
      if (ent) this.fire(ent, 'acao', { name: nome, el, ev }, n => !(n.p && n.p.name) || n.p.name === nome)
      else {
        for (const x of this.ents.slice()) {
          if (x._alive && x.active !== false) this.fire(x, 'acao', { name: nome, el, ev }, n => !!(n.p && n.p.name) && n.p.name === nome)
        }
      }
      this.modCall('acao', nome, el, ev)
    }
    onVis () {
      if (document.hidden) {
        this.hiddenAudio = [this.music.el].concat(this.sounds).filter(a => a && !a.paused)
        for (const a of this.hiddenAudio) a.pause()
      } else {
        for (const a of this.hiddenAudio || []) {
          const p = a.play()
          if (p && p.catch) p.catch(() => {})
        }
        this.hiddenAudio = null
        this.last = performance.now()
      }
    }
    mountUI (e) {
      const hc = e.c.html
      const box = document.createElement('div')
      box.className = 'rune-c'
      box.dataset.ent = e.name
      box.style.zIndex = String((e._L ? e._L.idx : 0) * 10000 + Math.round(Number(e.z) || 0))
      if (hc.css) {
        const st = document.createElement('style')
        st.textContent = hc.css
        box.append(st)
      }
      const tpl = document.createElement('template')
      tpl.innerHTML = hc.html || ''
      box.append(tpl.content)
      box.hidden = e.active === false || !!e.hide
      bindImgs(box, this.assets)
      this.uiRoot.append(box)
      e._ui = box
    }
    unmountUI (e) {
      if (!e._ui) return
      e._ui.remove()
      e._ui = null
    }
    uiRect (el) {
      if (!el || !el.getBoundingClientRect) return { x: 0, y: 0, w: 0, h: 0 }
      const r = el.getBoundingClientRect()
      const b = this.uiRoot.getBoundingClientRect()
      const s = this.cssK || 1
      return { x: (r.left - b.left) / s, y: (r.top - b.top) / s, w: r.width / s, h: r.height / s }
    }
    addStyle (css) {
      const st = document.createElement('style')
      st.textContent = String(css || '')
      this.ui.insertBefore(st, this.uiRoot)
      return st
    }
    listen (target, type, fn, opts) {
      if (!target || !target.addEventListener) return () => {}
      target.addEventListener(type, fn, opts)
      const off = () => target.removeEventListener(type, fn, opts)
      this.cleanups.push(off)
      return off
    }
    skey (k) {
      return 'rune:' + this.P.id + ':' + k
    }
    store (k, v) {
      try {
        if (v === undefined) localStorage.removeItem(this.skey(k))
        else localStorage.setItem(this.skey(k), JSON.stringify(v))
        return true
      } catch (err) {
        return false
      }
    }
    fetchSave (k, d) {
      try {
        const s = localStorage.getItem(this.skey(k))
        return s === null ? d : JSON.parse(s)
      } catch (err) {
        return d
      }
    }
    fileURL (p) {
      const map = this.P.arquivos || {}
      const s = String(p || '')
      if (/^(data:|blob:|https?:|\/\/)/i.test(s)) return null
      const id = map[normPath(s)]
      const a = id && this.assets.meta[id]
      if (!a) return null
      return a.src || (a.frames && a.frames[0]) || null
    }
    fixSrc (el) {
      const G = this
      const proto = el instanceof HTMLMediaElement ? HTMLMediaElement.prototype : el instanceof HTMLImageElement ? HTMLImageElement.prototype : typeof HTMLSourceElement !== 'undefined' && el instanceof HTMLSourceElement ? HTMLSourceElement.prototype : null
      const d = proto && Object.getOwnPropertyDescriptor(proto, 'src')
      if (!d || !d.set) return el
      Object.defineProperty(el, 'src', {
        configurable: true,
        get () { return d.get.call(this) },
        set (v) { d.set.call(this, G.fileURL(v) || v) }
      })
      return el
    }
    compatScope () {
      const G = this
      const doc = document
      const ui = this.ui
      const loads = this.compatLoads = []
      const wraps = new WeakMap()
      const body = () => ui.querySelector('.rune-body') || this.uiRoot
      const wrapFn = fn => {
        if (typeof fn !== 'function') return fn
        if (!wraps.has(fn)) {
          wraps.set(fn, function (ev) {
            const t = ev && ev.composedPath ? ev.composedPath()[0] : null
            const e2 = t && t !== ev.target ? new Proxy(ev, { get: (o, k) => k === 'target' ? t : (typeof o[k] === 'function' ? o[k].bind(o) : o[k]) }) : ev
            return fn.call(this, e2)
          })
        }
        return wraps.get(fn)
      }
      const listen = (target, type, fn, o) => {
        if ((type === 'load' || type === 'DOMContentLoaded') && typeof fn === 'function') {
          loads.push(fn)
          return
        }
        G.listen(target, type, wrapFn(fn), o)
      }
      const unlisten = (target, type, fn, o) => {
        if (wraps.has(fn)) target.removeEventListener(type, wraps.get(fn), o)
      }
      const page = () => ui.querySelector('.rune-page') || this.uiRoot
      const fix = s => String(s).replace(/(^|[\s>+~,(])(body|html|:root)(?=[\s.#:[>+~,)]|$)/gi, (m, a, b) => a + (/body/i.test(b) ? '.rune-body' : '.rune-page'))
      const q = s => /^\s*(body|html|:root)\s*$/i.test(s) ? (/body/i.test(s) ? body() : page()) : ui.querySelector(fix(s))
      const qa = s => Array.from(ui.querySelectorAll(fix(s)))
      const media = el => {
        const t = el && el.tagName
        return t === 'AUDIO' || t === 'VIDEO' || t === 'IMG' || t === 'SOURCE' ? G.fixSrc(el) : el
      }
      const docOver = {
        getElementById: id => ui.getElementById(id),
        querySelector: q,
        querySelectorAll: qa,
        getElementsByClassName: c => qa('.' + String(c).trim().split(/\s+/).join('.')),
        getElementsByTagName: t => qa(t),
        getElementsByName: n => qa(`[name="${n}"]`),
        createElement: (t, o) => media(doc.createElement(t, o)),
        addEventListener: (t, fn, o) => listen(doc, t, fn, o),
        removeEventListener: (t, fn, o) => unlisten(doc, t, fn, o),
        write: () => {},
        writeln: () => {}
      }
      const docGet = {
        body: body,
        documentElement: page,
        head: () => ui,
        activeElement: () => ui.activeElement || doc.activeElement,
        readyState: () => 'complete'
      }
      const dp = new Proxy(doc, {
        get: (o, k) => {
          if (k in docOver) return docOver[k]
          if (k in docGet) return docGet[k]()
          const v = o[k]
          return typeof v === 'function' ? v.bind(o) : v
        },
        set: (o, k, v) => {
          o[k] = v
          return true
        }
      })
      const pre = 'rune:' + this.P.id + ':ls:'
      const store = real => ({
        getItem: k => { try { return real.getItem(pre + k) } catch (err) { return null } },
        setItem: (k, v) => { try { real.setItem(pre + k, String(v)) } catch (err) { return undefined } },
        removeItem: k => { try { real.removeItem(pre + k) } catch (err) { return undefined } },
        clear: () => {
          try {
            for (const k of Object.keys(real)) if (k.startsWith(pre)) real.removeItem(k)
          } catch (err) {
            return undefined
          }
        },
        key: i => { try { return Object.keys(real).filter(k => k.startsWith(pre))[i].slice(pre.length) } catch (err) { return null } },
        get length () { try { return Object.keys(real).filter(k => k.startsWith(pre)).length } catch (err) { return 0 } }
      })
      const ls = store(window.localStorage)
      const ss = store(window.sessionStorage)
      const fetchC = (u, o) => {
        const f = typeof u === 'string' ? G.fileURL(u) : null
        return window.fetch(f || u, o)
      }
      const AudioC = function (src) {
        const a = G.fixSrc(new window.Audio())
        if (src !== undefined) a.src = src
        G.compatMedia.add(a)
        return a
      }
      const ACtx = window.AudioContext || window.webkitAudioContext
      const AudioCtxC = ACtx ? new Proxy(ACtx, {
        construct: (Alvo, args) => {
          const c = new Alvo(...args)
          G.compatCtxs.add(c)
          return c
        }
      }) : undefined
      const ImageC = function (w, hh) {
        return G.fixSrc(new window.Image(w, hh))
      }
      const T = this.compatT || {}
      const quit = () => G.quitGame()
      const over = {}
      const realLoc = window.location
      const loc = new Proxy({}, {
        get: (x, k) => {
          const o = realLoc
          if (k in over) return over[k]
          if (k === 'reload') return () => setTimeout(() => G.restartGame(), 0)
          if (k === 'assign' || k === 'replace') return u => {
            if (/^about:blank/i.test(String(u))) quit()
          }
          const v = o[k]
          return typeof v === 'function' ? v.bind(o) : v
        },
        set: (x, k, v) => {
          if (k === 'href' && /^about:blank/i.test(String(v))) quit()
          else if (k === 'reload') over.reload = v
          else if (k !== 'href') over[k] = v
          return true
        }
      })
      window.__runeLocation = loc
      window.__runeClose = quit
      this.cleanups.push(() => {
        if (window.__runeLocation === loc) {
          window.__runeLocation = new Proxy({}, { get: (x, k) => typeof realLoc[k] === 'function' ? () => {} : realLoc[k], set: () => true })
          window.__runeClose = () => {}
        }
      })
      const winOver = {
        location: loc,
        close: quit,
        document: dp,
        localStorage: ls,
        sessionStorage: ss,
        fetch: fetchC,
        Audio: AudioC,
        AudioContext: AudioCtxC,
        webkitAudioContext: AudioCtxC,
        Image: ImageC,
        addEventListener: (t, fn, o) => listen(window, t, fn, o),
        removeEventListener: (t, fn, o) => unlisten(window, t, fn, o)
      }
      const winGet = {
        innerWidth: () => G.W,
        innerHeight: () => G.H,
        outerWidth: () => G.W,
        outerHeight: () => G.H
      }
      const wp = new Proxy(window, {
        get: (o, k) => {
          if (k in winOver) return winOver[k]
          if (k in winGet) return winGet[k]()
          if (k in T) return T[k]
          const v = o[k]
          return typeof v === 'function' && !/^[A-Z]/.test(String(k)) ? v.bind(o) : v
        },
        set: (o, k, v) => {
          if (k === 'onload' && typeof v === 'function') {
            loads.push(v)
            return true
          }
          if (k === 'onresize' || k === 'onkeydown' || k === 'onkeyup' || k === 'onmousedown' || k === 'onmouseup' || k === 'onmousemove' || k === 'onclick' || k === 'onblur' || k === 'onfocus') {
            if (typeof v === 'function') listen(window, k.slice(2), v)
            return true
          }
          o[k] = v
          return true
        }
      })
      return { document: dp, window: wp, localStorage: ls, sessionStorage: ss, fetch: fetchC, Audio: AudioC, AudioContext: AudioCtxC, webkitAudioContext: AudioCtxC, Image: ImageC, location: loc, close: quit }
    }
    compatStart () {
      if (!this.P.compat) return
      const names = new Set()
      for (const m of this.P.modules || []) {
        for (const x of String(m.code || '').matchAll(/^[ \t]*(?:async\s+)?(?:function\s*\*?\s*|class\s+|(?:var|let|const)\s+)([A-Za-z_$][\w$]*)/gm)) names.add(x[1])
      }
      const added = []
      for (const n of names) {
        if (n in window || !this.has(n)) continue
        try {
          Object.defineProperty(window, n, { configurable: true, get: () => this.peek(n), set: v => this.poke(n, v) })
          added.push(n)
        } catch (err) {
          continue
        }
      }
      this.cleanups.push(() => {
        for (const n of added) delete window[n]
      })
      const fix = el => {
        for (const a of Array.from(el.attributes || [])) {
          if (!/^on/i.test(a.name)) continue
          const v = inlineFix(a.value)
          if (v !== a.value) el.setAttribute(a.name, v)
        }
      }
      const walk = n => {
        if (!n || n.nodeType !== 1) return
        fix(n)
        for (const c of n.querySelectorAll('*')) fix(c)
      }
      walk(this.uiRoot)
      if (typeof MutationObserver === 'function') {
        const mo = new MutationObserver(list => {
          for (const m of list) {
            if (m.type === 'attributes') {
              if (/^on/i.test(m.attributeName || '')) fix(m.target)
            } else for (const n of m.addedNodes) walk(n)
          }
        })
        mo.observe(this.uiRoot, { subtree: true, childList: true, attributes: true })
        this.cleanups.push(() => mo.disconnect())
      }
      const ev = typeof Event === 'function' ? new Event('load') : {}
      for (const f of this.compatLoads || []) {
        try {
          f.call(window, ev)
        } catch (err) {
          this.err('ao carregar a página: ' + err.message)
        }
      }
    }
    image (n, f) {
      const im = this.assets.img[this.assetId(n, 'image')]
      if (!im || !im.frames.length) return null
      return im.frames[clamp(Math.floor(f || 0), 0, im.frames.length - 1)]
    }
    buildScope () {
      const G = this
      const T = {
        setTimeout (fn, ms, ...a) {
          const id = setTimeout(() => {
            G.timeouts.delete(id)
            if (G.alive && typeof fn === 'function') fn(...a)
          }, ms)
          G.timeouts.add(id)
          return id
        },
        clearTimeout (id) {
          clearTimeout(id)
          G.timeouts.delete(id)
        },
        setInterval (fn, ms, ...a) {
          const id = setInterval(() => {
            if (G.alive && typeof fn === 'function') fn(...a)
          }, ms)
          G.intervals.add(id)
          return id
        },
        clearInterval (id) {
          clearInterval(id)
          G.intervals.delete(id)
        },
        requestAnimationFrame (fn) {
          const id = requestAnimationFrame(t => {
            G.rafs.delete(id)
            if (G.alive) fn(t)
          })
          G.rafs.add(id)
          return id
        },
        cancelAnimationFrame (id) {
          cancelAnimationFrame(id)
          G.rafs.delete(id)
        }
      }
      const names = scopeNames(this.P)
      if (this.P.compat) {
        this.compatT = T
        Object.assign(T, this.compatScope())
      }
      const aot = typeof window !== 'undefined' && window.RUNE_AOT
      if (aot && aot.scope) {
        try {
          this.aot = aot.scope(this.api, ...names.map(n => T[n])) || {}
        } catch (err) {
          this.err('os módulos pararam num erro: ' + err.message)
          this.aot = {}
        }
        this.aot.fns = this.aot.fns || {}
        this.aot.code = this.aot.code || {}
        this.scope = null
        this.modHooks = {}
        for (const k of Object.keys(MOD_HOOKS)) this.modHooks[k] = this.lookup(MOD_HOOKS[k])
        return
      }
      const mods = []
      for (const m of this.P.modules || []) {
        if (!m.code || !m.code.trim()) continue
        try {
          Function(m.code)
          mods.push(m)
        } catch (err) {
          this.err(`o módulo “${m.name}” tem um erro: ${err.message}`)
        }
      }
      const body = modBody(mods) + SCOPE_TAIL
      try {
        this.scope = new Function('rune', ...names, body)(this.api, ...names.map(n => T[n]))
      } catch (err) {
        this.err('os módulos pararam num erro: ' + err.message)
        try {
          this.scope = new Function('rune', ...names, SCOPE_TAIL)(this.api, ...names.map(n => T[n]))
        } catch (err2) {
          this.scope = null
        }
      }
      this.modHooks = {}
      for (const k of Object.keys(MOD_HOOKS)) this.modHooks[k] = this.lookup(MOD_HOOKS[k])
    }
    lookup (name) {
      if (this.aot) return typeof this.aot.fns[name] === 'function' ? this.aot.fns[name] : null
      if (!this.scope || !/^[A-Za-z_$À-ÿ][\w$À-ÿ]*$/.test(name)) return null
      try {
        return this.scope('', `return typeof ${name} === 'function' ? ${name} : null`)()
      } catch (err) {
        return null
      }
    }
    has (name) {
      if (!/^[A-Za-z_$][\w$]*$/.test(name)) return false
      if (this.aot) return !!(this.aot.vals && this.aot.vals[name])
      if (!this.scope) return false
      try {
        return this.scope('', `try { ${name}\n return true } catch (e) { return false }`)()
      } catch (err) {
        return false
      }
    }
    peek (name) {
      try {
        if (this.aot) return this.aot.vals[name] ? this.aot.vals[name][0]() : undefined
        return this.scope('', `return ${name}`)()
      } catch (err) {
        return undefined
      }
    }
    poke (name, v) {
      try {
        if (this.aot) {
          if (this.aot.vals[name]) this.aot.vals[name][1](v)
          return
        }
        this.scope('v', `${name} = v`)(v)
      } catch (err) {
        return undefined
      }
    }
    quitGame () {
      setTimeout(() => {
        if (!this.alive) return
        if (this.o.onQuit) this.o.onQuit()
        else if (this.o.mount === document.body || document.getElementById('rune-game') === this.o.mount) (window.__runeRealClose || window.close).call(window)
        else this.stop()
      }, 0)
    }
    restartGame () {
      if (this.o.onRestart) {
        this.o.onRestart()
        return
      }
      const P = this.P
      const o = this.o
      this.stop()
      const g = new Game(P, o)
      if (typeof window !== 'undefined' && window.runeGame === this) window.runeGame = g
      g.start()
    }
    compileIn (args, body) {
      if (this.aot) {
        const f = this.aot.code[srcKey(args, body)]
        if (f) return f
      }
      if (this.scope) return this.scope(args, body)
      return new Function(...args.split(',').map(x => x.trim()).filter(Boolean), body)
    }
    modCall (k, ...a) {
      const f = this.modHooks[k]
      if (!f) return
      try {
        f(...a)
      } catch (err) {
        const often = k === 'tick' || k === 'draw'
        if (!often || !this.modErr) this.err(`${MOD_HOOKS[k]}: ${err.message}`)
        if (often) this.modErr = true
      }
    }
    callFn (name, args, e) {
      let f = this.fnCache.get(name)
      if (f === undefined) {
        f = this.lookup(name)
        this.fnCache.set(name, f)
      }
      if (!f) {
        this.err(`não achei a função “${name}” nos módulos`, e)
        return undefined
      }
      try {
        return f(...(args || []))
      } catch (err) {
        this.err(`${name}: ${err.message}`, e)
        return undefined
      }
    }
    drawHook (g, e) {
      g.save()
      g.translate(e.x || 0, e.y || 0)
      if (e.rz) g.rotate(e.rz * Math.PI / 180)
      g.scale(e.sx === undefined ? 1 : e.sx, e.sy === undefined ? 1 : e.sy)
      const fs = []
      if (e._sc && e._sc.draw) fs.push(e._sc.draw)
      if (e._cs) for (const c of e._cs) if (c.ganchos.draw) fs.push(c.ganchos.draw)
      for (const f of fs) {
        try {
          f(e, g, this.dt)
        } catch (err) {
          if (!e._drawErr) this.err('aoDesenhar: ' + err.message, e)
          e._drawErr = true
        }
      }
      g.restore()
    }
    hitTest (sx, sy) {
      const test = (list, px, py) => {
        for (const e of list.slice().reverse()) {
          if (!e.c.sprite && !e.c.shape && !e.c.text) continue
          const v = vis2D(e, this.assets, this.globals)
          let dx = px - e.x
          let dy = py - e.y
          if (e.rz) {
            const a = -e.rz * Math.PI / 180
            const rx = dx * Math.cos(a) - dy * Math.sin(a)
            dy = dx * Math.sin(a) + dy * Math.cos(a)
            dx = rx
          }
          dx /= e.sx || 1
          dy /= e.sy || 1
          if (Math.abs(dx - pivot2D(e, v.w)) <= v.w / 2 && Math.abs(dy) <= v.h / 2) return e
        }
        return null
      }
      for (const L of this.layers.slice().reverse()) {
        const ui = test(this.sorted(true, L), sx, sy)
        if (ui) return ui
        if (L.is3D) {
          const r3 = L.idx ? L.r3 : this.r3
          const h3 = r3 ? r3.pick(this.ents.filter(e => e._alive && e.layer !== 'ui' && e._L === L), this.assets, sx * this.k3, sy * this.k3, false) : null
          if (h3) return h3
        } else {
          const w = test(this.sorted(false, L), (sx - this.W / 2) / L.cam.zoom + L.cam.x, (sy - this.H / 2) / L.cam.zoom + L.cam.y)
          if (w) return w
        }
      }
      return null
    }
    sorted (ui, L) {
      const list = this.ents.filter(e => e._alive && e.active !== false && !e.hide && (ui ? e.layer === 'ui' : e.layer !== 'ui') && (!L || e._L === L))
      if (ui || !(L || this).is3D) list.sort((a, b) => planoIdx(this.P, a) - planoIdx(this.P, b) || (a.z || 0) - (b.z || 0))
      return list
    }
    fill (L) {
      const made = (L.scene.ents || []).map(d => {
        d._L = L
        return this.make(d)
      })
      L.scene.ents = null
      this.ents.push(...made)
      const c = this.camEnt(L)
      if (c && !L.is3D) {
        L.cam.x = c.x
        L.cam.y = c.y
        L.cam.zoom = c.c.camera.zoom || 1
      }
      return made
    }
    findScene (id) {
      return this.P.scenes.find(s => s.id === id || s.name === id) || null
    }
    addLayer (id) {
      const sc = this.findScene(id)
      if (!sc) {
        this.err(`não achei a cena "${id}" pra pôr por cima`)
        return null
      }
      const old = this.layers.find(L => L.id === sc.id)
      if (old) return old
      const L = newLayer(clone(sc), this.layers.length)
      this.layers.push(L)
      for (const e of this.fill(L)) if (e._alive) this.begin(e)
      return L
    }
    removeLayer (id) {
      const sc = this.findScene(id)
      const L = this.layers.find(x => x.idx > 0 && (sc ? x.id === sc.id : x.name === id))
      if (!L) return false
      for (const e of this.ents) {
        if (e._L !== L || !e._alive) continue
        this.fire(e, 'sair', {})
        this.unmountUI(e)
        e._alive = false
        if (e._snd) e._snd.pause()
        this.dead.push(e)
      }
      this.dropLayer(L)
      this.layers = this.layers.filter(x => x !== L)
      this.layers.forEach((x, i) => {
        x.idx = i
      })
      return true
    }
    dropLayer (L) {
      if (L.cv && L.cv.parentNode) L.cv.remove()
      if (L.r3 && L.r3.gl) {
        const ext = L.r3.gl.getExtension('WEBGL_lose_context')
        if (ext) ext.loseContext()
      }
      L.r3 = null
      L.cv = null
    }
    loadScene (id) {
      const sc = this.P.scenes.find(s => s.id === id || s.name === id) || this.P.scenes[0]
      this.telaPagina = !!this.cenaDaPagina
      this.cenaDaPagina = false
      this.marcas = new Map()
      this.liberarRigidez()
      this.liberarCardumesGPU()
      if (this.dlg) this.dlgClose(0, '')
      for (const e of this.ents) {
        if (e._alive) this.fire(e, 'sair', {})
        this.unmountUI(e)
      }
      if (!this.telaPagina) for (const s of this.sounds) s.pause()
      this.sounds = this.telaPagina ? this.sounds : []
      this.timers = []
      this.tweens = []
      this.contacts = new Set()
      for (const L of this.layers) this.dropLayer(L)
      this.scene = clone(sc)
      this.luzesG = null
      this.hudEstado = new Map()
      this.hudForca = {}
      this.balas = []
      this.lasers = []
      this.congelado = false
      this.vigiaTela = null
      this.layers = [newLayer(this.scene, 0)]
      this.desembutir()
      this.is3D = this.scene.mode === '3d'
      this.c3.style.display = this.is3D ? '' : 'none'
      if (this.is3D && !this.r3) {
        this.r3 = new R3D.Renderer(this.c3)
        if (!this.r3.ok) this.err('Este navegador não tem WebGL, então o 3D não aparece.')
      }
      this.cam = this.layers[0].cam
      this.ents = []
      this.fill(this.layers[0])
      for (const lid of sc.camadas || []) {
        const ls = this.findScene(lid)
        if (!ls || ls.id === sc.id || this.layers.some(L => L.id === ls.id)) continue
        const L = newLayer(clone(ls), this.layers.length)
        this.layers.push(L)
        this.fill(L)
      }
      const pesados = this.ents.filter(e => e._alive && e.active !== false && e.solido && isMeshCol(e)).map(e => [e, colPronto(e, this.assets)]).filter(x => x[1] && x[1].falta && x[1].nt > 30000)
      if (pesados.length) {
        this.cenaTok = (this.cenaTok || 0) + 1
        const tok = this.cenaTok
        this.loading = true
        const total = pesados.reduce((a, x) => a + x[1].nt, 0)
        let feito = 0
        this.loadingUI(0)
        const job = async () => {
          for (const [e, P] of pesados) {
            await meshColliderAsync(e, this.assets, f => {
              if (this.alive && this.cenaTok === tok) this.loadingUI((feito + P.nt * f) / total)
            })
            feito += P.nt
            if (!this.alive || this.cenaTok !== tok) return
          }
          this.loading = false
          this.loadingUI(-1)
          this.last = performance.now()
          this.sceneRest(sc)
        }
        job()
        return
      }
      this.cenaTok = (this.cenaTok || 0) + 1
      this.sceneRest(sc)
    }
    telasStart () {
      this.telasOn = false
      if (!this.uiGlobal || !this.P.scenes.some(s => (s.telas || []).length)) return
      this.telasOn = true
      this.telasSujo = true
      this.telasUlt = 0
      if (typeof MutationObserver !== 'function') return
      const mo = new MutationObserver(() => {
        this.telasSujo = true
      })
      mo.observe(this.uiGlobal, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] })
      this.cleanups.push(() => mo.disconnect())
    }
    telaEls (sel) {
      try {
        return Array.from(this.uiGlobal.querySelectorAll(sel))
      } catch (err) {
        return []
      }
    }
    telaVisivel (el) {
      if (!el.isConnected || !el.getClientRects().length) return false
      const cs = getComputedStyle(el)
      return cs.visibility !== 'hidden' && cs.display !== 'none'
    }
    telaDaPagina (sobre) {
      let melhor = null
      let chave = null
      for (const sc of this.P.scenes) {
        if (sobre !== undefined && !!sc.telaSobre !== sobre) continue
        for (const sel of sc.telas || []) {
          for (const el of this.telaEls(sel)) {
            if (!this.telaVisivel(el)) continue
            const z = parseInt(getComputedStyle(el).zIndex, 10) || 0
            const k = [Number(sc.telaPrio) || 0, z, el]
            const depois = chave && k[2] !== chave[2] && !!(chave[2].compareDocumentPosition(k[2]) & 4)
            const ganha = !chave || k[0] > chave[0] || k[0] === chave[0] && (k[1] > chave[1] || k[1] === chave[1] && depois)
            if (ganha) {
              chave = k
              melhor = sc
            }
          }
        }
      }
      return melhor
    }
    telasTick (now) {
      if (!this.telasSujo || now - this.telasUlt < 60 || this.nextScene || this.loading) return
      this.telasSujo = false
      this.telasUlt = now
      this.telasCamadas()
      const sc = this.telaDaPagina(false)
      if (!sc || !this.scene || sc.id === this.scene.id) return
      this.cenaDaPagina = true
      this.nextScene = sc.id
    }
    telasCamadas () {
      if (!this.scene || this.scene.telaSobre) return
      const vis = new Set()
      for (const sc of this.P.scenes) {
        if (!sc.telaSobre) continue
        if ((sc.telas || []).some(sel => this.telaEls(sel).some(el => this.telaVisivel(el)))) vis.add(sc.id)
      }
      for (const L of this.layers.slice()) {
        if (L.idx > 0 && L.telaCamada && !vis.has(L.id)) this.removeLayer(L.id)
      }
      for (const id of vis) {
        if (this.layers.some(L => L.id === id)) continue
        const L = this.addLayer(id)
        if (L) L.telaCamada = true
      }
    }
    telasMostra (sc) {
      if (!(sc.telas || []).length) return
      const atual = this.telaDaPagina()
      if (atual && atual.id === sc.id) return
      const oculta = this.P.telaOculta || 'hidden'
      const meus = new Set(this.telaEls(sc.telas[0]))
      for (const o of this.P.scenes) {
        if (o.id !== sc.id && sc.telaSobre) continue
        for (const sel of o.telas || []) for (const el of this.telaEls(sel)) if (!meus.has(el)) el.classList.add(oculta)
      }
      for (const el of meus) el.classList.remove(oculta)
      if (sc.entrada && String(sc.entrada).trim()) {
        try {
          this.compileIn('', sc.entrada)()
        } catch (err) {
          this.err(`cena “${sc.name}”, código de entrada: ${err.message}`)
        }
      }
      this.telasSujo = true
    }
    loadingUI (f) {
      if (f < 0) {
        if (this.loadEl) this.loadEl.remove()
        this.loadEl = null
        return
      }
      if (!this.loadEl) {
        this.loadEl = document.createElement('div')
        this.loadEl.className = 'rune-carregando'
        this.loadEl.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(12,9,24,.86);color:#fff;font:600 16px system-ui,sans-serif;z-index:9;pointer-events:none'
        this.loadEl.innerHTML = '<span></span><span style="display:block;width:260px;max-width:70%;height:6px;border-radius:3px;background:rgba(255,255,255,.18);overflow:hidden"><span style="display:block;height:100%;width:0;background:#7ef3ff;border-radius:3px"></span></span>'
        this.root.append(this.loadEl)
      }
      const pc = Math.round(Math.max(0, Math.min(1, f)) * 100)
      this.loadEl.firstChild.textContent = (this.P.lang === 'en' ? 'Preparing the map… ' : 'Preparando o mapa… ') + pc + '%'
      this.loadEl.lastChild.firstChild.style.width = pc + '%'
    }
    sceneRest (sc) {
      if (this.o.aqui && !this._aqui && this.o.aqui.cena === sc.id) {
        this._aqui = true
        this.playHere(this.o.aqui)
      }
      if (this.uiRoot) this.uiRoot.dataset.cena = this.scene.name
      if (this.telasOn && !this.telaPagina) this.telasMostra(this.scene)
      this.hierAll()
      this.modCall('scene', this.scene.name)
      for (const e of this.ents.slice()) if (e._alive) this.begin(e)
      if (this.o.onScene) this.o.onScene(this.scene)
    }
    heroOf () {
      const live = this.ents.filter(e => e._alive && e._L === this.layers[0] && e.layer !== 'ui')
      const nm = /^(jogador|player|her[oó]i|hero|personagem)/i
      return live.find(e => e.c.fps) || live.find(e => nm.test(e.tag || '')) || live.find(e => nm.test(e.name || '')) || live.find(e => e.c.body && e.c.body.kind === 'dyn' && e.c.runas && (e.c.runas.nodes || []).some(n => n.type === 'axis' || n.type === 'ev_key')) || null
    }
    playHere (a) {
      const p = this.heroOf()
      if (!p) {
        this.log('Jogar daqui: não achei o jogador (dê o nome ou a etiqueta “Jogador”).', 'info')
        return false
      }
      if (this.is3D) {
        let y = a.y
        const hb = hitBox(p, true, this.assets)
        const half = hb ? (hb.y[1] - hb.y[0]) / 2 : 0.9
        const hit = this.raycast([a.x, a.y + 3, a.z], [0, -1, 0], 60, p, p._L)
        if (hit) y = hit.ponto[1]
        Object.assign(p, { x: a.x, y: y + half + 0.05, z: a.z })
        if (a.ry !== undefined) p.ry = a.ry
        if (p.c.body) {
          p.vx = 0
          p.vy = 0
          p.vz = 0
        }
      } else Object.assign(p, { x: a.x, y: a.y })
      this.log('▶ Jogando daqui', 'info')
      return true
    }
    make (d) {
      const e = d
      if (!e._L) e._L = this.layers[0]
      e._alive = true
      e._t = 0
      e.vars = {}
      Object.defineProperty(e, 'ui', { get: () => e._ui || null, configurable: true })
      if (e.c.html && this.uiRoot) this.mountUI(e)
      if (e.c.runas) {
        for (const v of e.c.runas.vars || []) e.vars[v.name] = v.type === 'num' ? Number(v.value) || 0 : v.type === 'bool' ? !!v.value : v.value
        e._vm = { g: compileGraph(e.c.runas), cache: {}, once: {}, flip: {}, every: {} }
      }
      if (e.c.script && e.c.script.code) e._sc = this.compileScript(e.c.script.code, e)
      if (e.comps && e.comps.length) e._cs = this.compsDe(e)
      if (e.pai) this.temHier = true
      return e
    }
    ossoMat (p, nome) {
      if (!p._skin || !p._skin.mats || !p.c.esqueleto) return null
      const os = p.c.esqueleto.ossos || []
      const i = os.findIndex(o => o.nome === nome || o.id === nome)
      if (i < 0) return null
      const M = p._skin.mats
      const b = i * 12
      return new Float32Array([M[b], M[b + 4], M[b + 8], 0, M[b + 1], M[b + 5], M[b + 9], 0, M[b + 2], M[b + 6], M[b + 10], 0, M[b + 3], M[b + 7], M[b + 11], 1])
    }
    tresDe (e) {
      return e.layer !== 'ui' && is3(this, e)
    }
    hierAll () {
      if (this.temHier) hierPassa(this.ents, e => this.tresDe(e), (p, nome) => this.ossoMat(p, nome))
    }
    esquece3 (id) {
      for (const r of [this.r3, ...this.layers.map(L => L.r3), ...(this.r3v ? this.r3v.values() : [])]) if (r && r.ok) r.forget(id)
    }
    malha (nome, d) {
      const id = 'malha:' + nome
      this.esquece3(id)
      if (!d) {
        this.assets.remove(id)
        return ''
      }
      const f32 = a => a instanceof Float32Array ? a : Float32Array.from(a || [])
      const p = f32(d.p)
      const count = Math.floor(p.length / 3)
      let n = d.n ? f32(d.n) : null
      if (!n || n.length !== p.length) {
        n = new Float32Array(p.length)
        let i = 0
        while (i + 8 < p.length) {
          const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2]
          const vx = p[i + 6] - p[i], vy = p[i + 7] - p[i + 1], vz = p[i + 8] - p[i + 2]
          const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx
          const l = Math.hypot(x, y, z) || 1
          for (const k of [0, 3, 6]) {
            n[i + k] = x / l
            n[i + k + 1] = y / l
            n[i + k + 2] = z / l
          }
          i += 9
        }
      }
      const uv = d.uv && d.uv.length === count * 2 ? f32(d.uv) : new Float32Array(count * 2)
      let cor = null
      if (d.cor && d.cor.length === count * 3) {
        const byte = d.cor instanceof Uint8Array || d.cor instanceof Uint8ClampedArray
        cor = new Uint8Array(count * 4)
        let v = 0
        while (v < count) {
          for (const c of [0, 1, 2]) {
            const q = d.cor[v * 3 + c]
            cor[v * 4 + c] = byte ? q : Math.max(0, Math.min(255, Math.round(q * 255)))
          }
          cor[v * 4 + 3] = 255
          v++
        }
      }
      const min = [Infinity, Infinity, Infinity]
      const max = [-Infinity, -Infinity, -Infinity]
      let i = 0
      while (i < p.length) {
        const c = i % 3
        if (p[i] < min[c]) min[c] = p[i]
        if (p[i] > max[c]) max[c] = p[i]
        i++
      }
      if (!count) {
        min.fill(0)
        max.fill(0)
      }
      this.assets.meta[id] = { id, type: 'model', name: String(nome) }
      this.assets.model[id] = { p, n, sm: n, fn: n, uv, cor, count, min, max }
      return id
    }
    textura (nome, cv, op) {
      const id = 'textura:' + nome
      this.esquece3(id)
      if (!cv) {
        this.assets.remove(id)
        return ''
      }
      this.assets.meta[id] = { id, type: 'image', name: String(nome), filtro: op && op.nitido ? 'nitido' : 'suave' }
      this.assets.img[id] = { frames: [cv], fps: 8, w: cv.width, h: cv.height }
      return id
    }
    novo (nome, props, comps) {
      const L = this.layers[0]
      const d = Object.assign(newEntity(nome, L.is3D ? '3d' : '2d'), props || {})
      for (const k of Object.keys(comps || {})) d.c[k] = Object.assign(COMP[k] ? newComp(k) : {}, comps[k])
      d._L = L
      const e = this.make(d)
      e._src = e.id
      this.ents.push(e)
      this.begin(e)
      return e
    }
    matriz (alvo, m) {
      const e = this.find(alvo)
      if (!e) return null
      if (!m) {
        delete e._W
        return e
      }
      e._W = m
      e.x = m[12]
      e.y = m[13]
      e.z = m[14]
      return e
    }
    projetar (x, y, z) {
      const q = this.r3 && this.r3.project(x, y, z)
      return q ? { x: q[0] / this.k3, y: q[1] / this.k3 } : null
    }
    copias (obj, n, dados, op) {
      const e = this.find(obj)
      if (!e?.c.mesh) return null
      if (!dados) {
        delete e.c.mesh.copias
        return null
      }
      const k = e.c.mesh.copias || (e.c.mesh.copias = { v: 0, x: 0, y: 0, z: 0, raio: 0 })
      k.dados = dados instanceof Float32Array ? dados : new Float32Array(dados)
      k.n = Math.max(0, Math.min(Math.floor(Number(n) || 0), Math.floor(k.dados.length / 20)))
      k.v++
      if (op) for (const c of ['x', 'y', 'z', 'raio']) if (Number.isFinite(Number(op[c]))) k[c] = Number(op[c])
      return k
    }
    luzes (nome, lista, n) {
      const z = this.luzesG || (this.luzesG = { grupos: new Map(), n: 0, forca: 1, alcance: 120, centro: null })
      if (nome && typeof nome === 'object') {
        for (const k of ['forca', 'alcance']) if (Number.isFinite(Number(nome[k]))) z[k] = Math.max(0, Number(nome[k]))
        if (nome.centro !== undefined) z.centro = Array.isArray(nome.centro) && nome.centro.every(v => Number.isFinite(v)) ? nome.centro.slice(0, 2) : null
        return z
      }
      const id = String(nome)
      const ant = z.grupos.get(id)
      if (!lista) z.grupos.delete(id)
      else {
        let d = lista
        if (!(d instanceof Float32Array)) {
          d = new Float32Array(lista.length * 12)
          lista.forEach((l, i) => {
            const c = hexRgb(l.cor || '#ffd9a0')
            const f = l.forca === undefined ? 1 : Number(l.forca) || 0
            const g = l.dir || [0, 0, 0]
            const m = Math.hypot(g[0], g[2]) || 1
            d.set([Number(l.x) || 0, Number(l.y) || 0, Number(l.z) || 0, Number(l.raio) || 8, c[0] * f, c[1] * f, c[2] * f, l.dir ? Math.cos((Number(l.angulo) || 30) * Math.PI / 180) : -2, g[0] / m, g[2] / m, 0, 0], i * 12)
          })
        }
        const max = Math.floor(d.length / 12)
        z.grupos.set(id, { dados: d, n: n === undefined ? max : Math.max(0, Math.min(max, Math.floor(Number(n) || 0))), v: (ant ? ant.v : 0) + 1 })
      }
      z.n = 0
      for (const g of z.grupos.values()) z.n += g.n
      return z.grupos.get(id) || null
    }
    escala3D (v) {
      if (v !== undefined) {
        const e = Math.max(0.3, Math.min(1, Number(v) || 1))
        if (e !== (this.escala3 || 1)) {
          this.escala3 = e
          this.fit()
        }
      }
      return this.escala3 || 1
    }
    raioDaTela (x, y) {
      return (this.r3 && this.r3.ray(x * this.k3, y * this.k3)) || null
    }
    local (alvo, v) {
      const e = this.find(alvo)
      if (!e) return null
      const p = e.pai ? this.ents.find(x => x._alive && x.id === e.pai) : null
      const nomes = ['x', 'y', 'z', 'rx', 'ry', 'rz', 'sx', 'sy', 'sz']
      const tres = this.tresDe(e)
      if (!p || this.tresDe(p) !== tres) {
        for (const n of nomes) if (v && v[n] !== undefined) e[n] = Number(v[n]) || 0
        return Object.fromEntries(nomes.map(n => [n, Number(e[n]) || 0]))
      }
      const H = tres ? H3 : H2
      const st = e._hp
      const osso = tres && e.paiOsso ? String(e.paiOsso) : ''
      if (!st || st.pai !== p.id || st.osso !== osso || st.tres !== tres || !hierIgual(H.trs(e), st.ult)) hierPassa(this.ents, x => this.tresDe(x), (q, nome) => this.ossoMat(q, nome))
      const o = {}
      H.poe(o, e._hp.loc)
      if (v) {
        for (const n of nomes) if (v[n] !== undefined) o[n] = Number(v[n]) || 0
        e._hp.loc = H.de(o)
      }
      return o
    }
    prender (f, p, osso) {
      const a = this.find(f)
      const b = p ? this.find(p) : null
      if (!a) return false
      if (!b) {
        delete a.pai
        delete a.paiOsso
        delete a._hp
        return true
      }
      if (a === b || hierCiclo(this.ents, a, b)) return false
      a.pai = b.id
      if (osso) a.paiOsso = String(osso)
      else delete a.paiOsso
      delete a._hp
      this.temHier = true
      hierPassa([b, a], e => this.tresDe(e), (p, nome) => this.ossoMat(p, nome))
      return true
    }
    compsDe (e) {
      const out = []
      for (const cp of e.comps) {
        if (!cp || cp.off) continue
        const inst = this.instComp(cp, e)
        if (inst) out.push(inst)
      }
      return out.length ? out : null
    }
    instComp (cp, e) {
      const lista = this.P.assets || []
      const a = lista.find(x => x.id === cp.ref && x.type === 'componente')
      if (!a) return null
      const G = this
      const v = cp.v || {}
      const mesclar = def => {
        const out = {}
        for (const k of Object.keys(def || {})) {
          const c = campoDe(k, def[k])
          const val = Object.prototype.hasOwnProperty.call(v, k) ? v[k] : c.padrao
          if (c.__tipo === 'entity') {
            let alvo = val
            Object.defineProperty(out, k, {
              enumerable: true,
              get: () => typeof alvo === 'string' ? (alvo ? G.find(alvo) : null) : alvo,
              set: x => {
                alvo = x
              }
            })
          } else if (c.__tipo === 'image' || c.__tipo === 'audio' || c.__tipo === 'molde') {
            const m = val ? lista.find(x => x.id === val) : null
            out[k] = m ? m.name : (val || '')
          } else out[k] = c.__tipo === 'fixo' ? def[k] : val
        }
        return out
      }
      try {
        const src = compSource(a.code)
        const r = this.compileIn(src[0], src[1])(this.api, e, mesclar, TIPO)
        const inst = { nome: a.name, ref: a.id, ganchos: r.ganchos || {}, fns: r.fns || {}, campos: r.campos || {} }
        inst.pub = compPub(inst, e)
        return inst
      } catch (err) {
        this.err(`${a.name}: ${err.message}`, e)
        return null
      }
    }
    pegarComp (x, nome) {
      const t = this.find(x)
      if (!t || !t._cs) return null
      const n = String(nome || '').toLowerCase()
      const c = t._cs.find(i => i.nome === nome) || t._cs.find(i => i.nome.toLowerCase() === n)
      return c ? c.pub : null
    }
    hudsAtivos () {
      const lista = this.P.huds
      if (!lista || !lista.length || !this.scene) return []
      const id = this.scene.id
      const forca = this.hudForca || {}
      return lista.filter(hd => forca[hd.id] !== undefined ? forca[hd.id] : hd.cenas === 'todas' || (Array.isArray(hd.cenas) && hd.cenas.includes(id)))
    }
    hudBalanco (dt) {
      const L = this.layers[0]
      const c = L ? this.camEnt(L) : null
      const b = this.hudBal || (this.hudBal = { x: 0, y: 0, u: null })
      if (!c || !dt) return b
      const tres = L.is3D
      const agora = tres ? [Number(c.ry) || 0, Number(c.rx) || 0, Number(c.y) || 0] : [Number(c.x) || 0, Number(c.y) || 0, 0]
      let ax = 0
      let ay = 0
      if (b.u) {
        let dx = agora[0] - b.u[0]
        if (tres) dx = ((dx + 540) % 360) - 180
        const dy = agora[1] - b.u[1]
        const vy = agora[2] - b.u[2]
        ax = clamp(tres ? dx * 1.6 : -dx * 0.6, -16, 16)
        ay = clamp(tres ? dy * 1.6 + vy * 40 : -dy * 0.6, -16, 16)
      }
      b.x += (ax - b.x) * Math.min(1, dt * 9)
      b.y += (ay - b.y) * Math.min(1, dt * 9)
      b.u = agora
      return b
    }
    hudMostrar (nome, on) {
      const hd = (this.P.huds || []).find(x => x.id === nome || x.nome === nome)
      if (!hd) return false
      if (!this.hudForca) this.hudForca = {}
      this.hudForca[hd.id] = on !== false
      return true
    }
    temGancho (e, k) {
      if (e._sc && e._sc[k]) return true
      return !!(e._cs && e._cs.some(c => c.ganchos[k]))
    }
    begin (e) {
      const a = e.c.audio
      if (a && a.autoplay && a.clip) {
        if (a.music && !a.espacial) this.playMusic(a.clip, a.volume)
        else {
          e._snd = this.sound(a.clip, a.espacial ? 0 : a.volume, a.loop || (a.music && a.espacial))
          if (e._snd && a.espacial) this.spatial(e)
        }
      }
      this.fire(e, 'start', {})
    }
    compileScript (code, e) {
      const src = scriptSource(code)
      try {
        const f = this.compileIn(src[0], src[1])
        return f(this.api, e)
      } catch (err) {
        this.err('o script tem um erro: ' + err.message, e)
        return null
      }
    }
    runJS (n, e, i, expr) {
      const code = (n.p && n.p.code) || ''
      const key = (expr ? 'x:' : 's:') + code
      let f = this.jsCache.get(key)
      if (f === undefined) {
        try {
          const src = nodeSource(code, expr)
          f = this.compileIn(src[0], src[1])
        } catch (err) {
          this.err('JavaScript: ' + err.message, e)
          f = null
        }
        this.jsCache.set(key, f)
      }
      if (!f) return undefined
      try {
        return f.call(e, this.api, e, i.a, i.b, i.c)
      } catch (err) {
        this.err('JavaScript: ' + err.message, e)
        return undefined
      }
    }
    each (fn) {
      for (const e of this.ents.slice()) if (e._alive) fn(e)
    }
    fire (e, kind, data, filter) {
      if (!e._alive || e.active === false) return
      const vm = e._vm
      if (vm) {
        const list = vm.g.ev[kind]
        if (list) {
          for (const n of list) {
            if (filter && !filter(n)) continue
            vm.cache[n.id] = data || {}
            if (this.o.trace && this.o.trace.id === e.id) this.o.trace.outputs(e, n, vm.cache[n.id])
            this.flow(e, n.id, 'then')
          }
        }
      }
      const sc = e._sc
      const cs = e._cs
      if (!(sc && sc[kind]) && !cs) return
      if (kind === 'custom' && filter && !filter({ p: { name: data.name } })) return
      if (sc && sc[kind]) {
        try {
          sc[kind](e, ...(HOOK_ARGS[kind] ? HOOK_ARGS[kind](data) : []))
        } catch (err) {
          this.err('script: ' + err.message, e)
        }
      }
      if (!cs) return
      for (const inst of cs) {
        const f = inst.ganchos[kind]
        if (!f || !e._alive) continue
        try {
          f(e, ...(HOOK_ARGS[kind] ? HOOK_ARGS[kind](data) : []))
        } catch (err) {
          this.err(inst.nome + ': ' + err.message, e)
        }
      }
    }
    flow (e, nodeId, pin) {
      if (!e._vm || !e._alive) return
      const links = e._vm.g.out[nodeId + ':' + pin]
      if (!links) return
      for (const l of links) {
        if (this.o.trace && this.o.trace.id === e.id) this.o.trace.wire(e, l)
        this.exec(e, l.b)
      }
    }
    exec (e, nodeId) {
      const vm = e._vm
      let id = nodeId
      let guard = 0
      while (id && e._alive) {
        guard++
        if (guard > 5000) {
          this.err('as Runas entraram num ciclo sem fim e foram paradas.', e)
          return
        }
        const n = vm.g.nodes[id]
        const d = n && NODES[n.t]
        if (!d || !d.run) return
        const i = this.inputs(e, n, d, 0)
        if (this.o.onNode) this.o.onNode(e, n.id)
        let r
        try {
          r = d.run(this, e, i, n)
        } catch (err) {
          this.err(`${d.title}: ${err.message}`, e)
          return
        }
        if (r && typeof r === 'object') {
          if (r.out) {
            vm.cache[n.id] = r.out
            if (this.o.trace && this.o.trace.id === e.id) this.o.trace.outputs(e, n, r.out)
          }
          if (r.wait !== undefined) {
            const pin = r.pin
            const nid = n.id
            this.after(r.wait, () => this.flow(e, nid, pin))
            return
          }
          r = r.pin
        }
        if (!r) return
        const links = vm.g.out[n.id + ':' + r]
        if (!links || !links.length) return
        if (links.length > 1) {
          for (const l of links) {
            if (this.o.trace && this.o.trace.id === e.id) this.o.trace.wire(e, l)
            this.exec(e, l.b)
          }
          return
        }
        if (this.o.trace && this.o.trace.id === e.id) this.o.trace.wire(e, links[0])
        id = links[0].b
      }
    }
    inputs (e, n, d, depth) {
      const v = {}
      const vm = e._vm
      for (const pin of d.ins) {
        if (pin[1] === 'exec') continue
        const l = vm.g.inn[n.id + ':' + pin[0]]
        let x
        if (l) x = this.pull(e, l.a, l.ap, depth)
        else x = n.p && n.p[pin[0]] !== undefined ? n.p[pin[0]] : pin[2]
        v[pin[0]] = this.cast(e, pin[1], x, !!l)
        const trace = this.o.trace
        if (trace && trace.id === e.id) {
          trace.pin(e, n.id, 'i', pin[0], v[pin[0]])
          if (l) {
            trace.pin(e, l.a, 'o', l.ap, x)
            trace.wire(e, l)
          }
        }
      }
      for (const p of d.props) v[p[0]] = n.p && n.p[p[0]] !== undefined ? n.p[p[0]] : p[2]
      return v
    }
    pull (e, nodeId, pin, depth) {
      const vm = e._vm
      const n = vm.g.nodes[nodeId]
      const d = n && NODES[n.t]
      if (!d) return undefined
      if (d.pure) {
        if (depth > 60) return undefined
        try {
          const o = d.eval(this, e, this.inputs(e, n, d, depth + 1), n)
          if (o && this.o.trace && this.o.trace.id === e.id) this.o.trace.outputs(e, n, o)
          return o ? o[pin] : undefined
        } catch (err) {
          this.err(`${d.title}: ${err.message}`, e)
          return undefined
        }
      }
      const c = vm.cache[nodeId]
      return c ? c[pin] : undefined
    }
    cast (e, t, x, linked) {
      if (t === 'num') {
        const v = Number(x)
        return isNaN(v) ? 0 : v
      }
      if (t === 'bool') return x === 'false' || x === '0' ? false : !!x
      if (t === 'str' || t === 'color') return toStr(x)
      if (t === 'obj') {
        if (x && typeof x === 'object' && x.c) return x
        if (!linked && (x === '' || x === undefined || x === null || x === 'Este')) return e
        return this.find(x)
      }
      return x
    }
    find (x) {
      if (!x) return null
      if (typeof x === 'object') return x._alive ? x : null
      const s = String(x)
      return this.ents.find(e => e._alive && e.name === s) || this.ents.find(e => e._alive && e.id === s) || null
    }
    assetId (x, type) {
      if (!x) return ''
      const m = this.assets.meta
      if (m[x]) return x
      const a = Object.values(m).find(a => a.name === x && (!type || a.type === type))
      return a ? a.id : ''
    }
    liqAll (dt) {
      for (const e of this.ents) {
        if (!e._alive || e.active === false || !e.c.liquido) continue
        const three = is3(this, e)
        const boxes = this.ents.filter(x => x._alive && x !== e && x._L === e._L && x.active !== false && !isMeshCol(x) && (x.solido === true || (x.c.body && (x.c.body.kind === 'static' || x.c.body.kind === 'dyn')))).map(x => this.box(x))
        const g = e._L.scene.gravity === undefined ? (three ? 20 : 1600) : Number(e._L.scene.gravity)
        liqStep(e, e._lq || (e._lq = liqState()), dt, three, g, boxes)
      }
    }
    animAll (dt) {
      for (const e of this.ents) {
        if (!e._alive || e.active === false || !e.c.animador) continue
        const A = e.c.animador
        const ests = A.estados || []
        if (!ests.length) continue
        const tres = is3(this, e)
        const S = e._am || (e._am = { est: null, t: 0, px: e.x || 0, py: e.y || 0, pz: e.z || 0, vx: 0, vy: 0, vz: 0, p: {}, gat: new Set() })
        if (dt > 0) {
          const k = Math.min(1, dt * 18)
          S.vx += (((e.x || 0) - S.px) / dt - S.vx) * k
          S.vy += (((e.y || 0) - S.py) / dt - S.vy) * k
          S.vz += (((e.z || 0) - S.pz) / dt - S.vz) * k
        }
        S.px = e.x || 0
        S.py = e.y || 0
        S.pz = e.z || 0
        if (!S.est || !ests.includes(S.est)) this.animEntrar(e, S, ests.find(x => x.id === A.entrada) || ests[0], 0)
        S.t += dt
        if (A.virar && A.virar !== 'nao' && e.c.sprite && !tres && Math.abs(S.vx) > 4) e.c.sprite.flipX = (S.vx < 0) === (A.virar === 'direita')
        const est = S.est
        if (e.c.sprite && !tres && est.img && est.repetir === false && e.c.sprite.play !== false && S.t >= this.animDur(e, est)) {
          const im = this.assets.img[est.img]
          e.c.sprite.play = false
          e.c.sprite.frame = im ? im.frames.length - 1 : 0
        }
        for (const tr of A.trans || []) {
          if (tr.de !== est.id && !(tr.de === '*' && tr.para !== est.id)) continue
          if (tr.fim && S.t < this.animDur(e, est)) continue
          const cs = tr.cond || []
          if (!cs.every(c => this.animCond(e, S, A, c))) continue
          const para = ests.find(x => x.id === tr.para)
          if (!para) continue
          for (const c of cs) if (S.gat.has(c.p)) S.gat.delete(c.p)
          this.animEntrar(e, S, para, tr.mistura === undefined || tr.mistura === '' ? 0.2 : Number(tr.mistura) || 0)
          break
        }
      }
    }
    animDur (e, est) {
      const vel = Math.max(0.01, Number(est.vel) || 1)
      if (e.c.esqueleto && est.anim) {
        const an = (e.c.esqueleto.anims || []).find(a => a.nome === est.anim)
        return an ? (Number(an.dur) || 1) / vel : 0
      }
      if (est.img) {
        const im = this.assets.img[est.img]
        if (!im) return 0
        return im.frames.length / Math.max(0.1, (Number(est.fps) || im.fps || 8) * vel)
      }
      return Number(est.dur) || 0
    }
    animVal (e, S, A, nome) {
      if (nome === 'velocidade') return Math.hypot(S.vx, is3(this, e) ? S.vz : 0)
      if (nome === 'vx') return S.vx
      if (nome === 'vy') return S.vy
      if (nome === 'vz') return S.vz
      if (nome === 'noChao') return !!e._ground
      if (nome === 'tempo') return S.t
      if (nome === 'acabou') return S.est ? S.t >= this.animDur(e, S.est) : false
      const pr = (A.params || []).find(x => x.nome === nome)
      if (pr && pr.tipo === 'gatilho') return S.gat.has(nome)
      if (Object.prototype.hasOwnProperty.call(S.p, nome)) return S.p[nome]
      if (pr) return pr.tipo === 'bool' ? !!pr.valor : Number(pr.valor) || 0
      const gv = this.globals ? this.globals[nome] : undefined
      return gv === undefined ? 0 : gv
    }
    animCond (e, S, A, c) {
      const v = this.animVal(e, S, A, c.p)
      const op = c.op || '>'
      if (op === 'sim') return !!v
      if (op === 'nao') return !v
      const n = Number(c.v) || 0
      const x = typeof v === 'boolean' ? (v ? 1 : 0) : Number(v) || 0
      if (op === '>') return x > n
      if (op === '<') return x < n
      if (op === '>=') return x >= n
      if (op === '<=') return x <= n
      if (op === '==') return Math.abs(x - n) < 1e-6
      if (op === '!=') return Math.abs(x - n) >= 1e-6
      return false
    }
    animEntrar (e, S, est, mix) {
      S.est = est
      S.t = 0
      if (!est) return
      const vel = Number(est.vel) || 1
      if (e.c.esqueleto && e.c.mesh) {
        if (est.anim) this.playAnim(e, est.anim, { mistura: mix, repetir: est.repetir !== false, vel, reiniciar: true })
        else if (e._an && e._an.cur) this.stopAnim(e, mix)
      }
      if (e.c.sprite && est.img) {
        const sp = e.c.sprite
        const im = this.assets.img[est.img]
        const fps = (Number(est.fps) || (im && im.fps) || 8) * vel
        sp.img = est.img
        sp.fps = fps
        sp.play = true
        sp.frame = -((e._t || 0) * fps)
      }
    }
    animApi (o, nome, valor) {
      const t = this.find(o)
      if (!t || !t.c.animador) return undefined
      const S = t._am || (t._am = { est: null, t: 0, px: t.x || 0, py: t.y || 0, pz: t.z || 0, vx: 0, vy: 0, vz: 0, p: {}, gat: new Set() })
      if (nome === undefined) return S.est ? S.est.nome : ''
      const pr = (t.c.animador.params || []).find(x => x.nome === nome)
      if (valor === undefined) {
        if (pr && pr.tipo === 'gatilho') {
          S.gat.add(nome)
          return true
        }
        return this.animVal(t, S, t.c.animador, nome)
      }
      S.p[nome] = pr && pr.tipo === 'bool' ? !!valor : valor
      return S.p[nome]
    }
    skelAll (dt) {
      const SK = R3D.SK
      const done = []
      for (const e of this.ents) {
        if (!e._alive || e.active === false || !e.c.esqueleto || !e.c.mesh) continue
        const sk = e.c.esqueleto
        const os = sk.ossos || []
        if (!os.length) {
          e._skin = null
          continue
        }
        let A = e._an
        if (!A) {
          A = e._an = { cur: null, prev: null, fade: 1, fd: 0.2, stamp: 0 }
          if (sk.tocar && !(e.c.animador && (e.c.animador.estados || []).length)) this.playAnim(e, sk.tocar, { repetir: sk.repetir !== false, mistura: 0 })
        }
        const sp = sk.vel === undefined || sk.vel === '' ? 1 : Number(sk.vel) || 0
        let pose
        if (A.cur) {
          A.cur.t += dt * sp * A.cur.vel
          const dur = Math.max(0.001, Number(A.cur.anim.dur) || 1)
          if (!A.cur.loop && A.cur.t >= dur) {
            A.cur.t = dur
            if (!A.cur.fired) {
              A.cur.fired = true
              done.push(A.cur.done)
            }
          }
          pose = SK.sample(A.cur.anim, A.cur.t, A.cur.loop)
        } else pose = SK.still(sk.pose)
        if (A.prev && A.fade < 1) {
          A.fade = Math.min(1, A.fade + dt / Math.max(0.001, A.fd))
          let pp = A.prev.pose
          if (A.prev.anim) {
            A.prev.t += dt * sp * A.prev.vel
            pp = SK.sample(A.prev.anim, A.prev.t, A.prev.loop)
          }
          pose = SK.mix(pp, pose, A.fade)
          if (A.fade >= 1) A.prev = null
        }
        if (A.lay) {
          const Ly = A.lay
          Ly.t += dt * sp * Ly.vel
          const ld = Math.max(0.001, Number(Ly.anim.dur) || 1)
          if (!Ly.loop && Ly.t >= ld) {
            Ly.t = ld
            if (!Ly.fired) {
              Ly.fired = true
              done.push(Ly.done)
            }
            if (Ly.volta) {
              A.lay = Ly.volta
              A.lay.w = 1
              A.lay.saindo = false
            } else Ly.saindo = true
          }
          const Lz = A.lay
          const passo = dt / Math.max(0.001, Lz.fd || 0.001)
          Lz.w = Lz.saindo ? Lz.w - passo : Math.min(1, Lz.w + passo)
          if (Lz.saindo && Lz.w <= 0) A.lay = null
          else {
            const lp = SK.sample(Lz.anim, Lz.t, Lz.loop)
            const out = Object.assign({}, pose)
            for (const id of Lz.set) {
              const a = pose[id] || { q: SK.I, p: null }
              const b = lp[id] || { q: SK.I, p: null }
              out[id] = Lz.w >= 1 ? b : { q: SK.qs(a.q, b.q, Lz.w), p: SK.lp(a.p, b.p, Lz.w) }
            }
            pose = out
          }
        }
        if (!A.O || A.os !== os || A.on !== os.length) {
          A.O = SK.order(os)
          A.os = os
          A.on = os.length
        }
        A.stamp++
        e._skin = { ossos: os, mats: SK.mats(os, pose, A.O), stamp: A.stamp, O: A.O }
      }
      for (const f of done) f(true)
    }
    playAnim (e, nome, o) {
      const t = this.find(e)
      if (!t || !t.c.esqueleto) return Promise.resolve(false)
      const sk = t.c.esqueleto
      const list = sk.anims || []
      const an = list.find(a => a.nome === nome) || list.find(a => String(a.nome).toLowerCase() === String(nome).toLowerCase())
      if (!an) {
        this.log(`Animação “${nome}” não existe em ${t.name}.`, 'erro')
        return Promise.resolve(false)
      }
      const A = t._an || (t._an = { cur: null, prev: null, fade: 1, fd: 0.2, stamp: 0 })
      const op = o || {}
      if (op.camada) return this.layAnim(t, A, an, op)
      const loop = op.repetir === undefined ? an.loop !== false : !!op.repetir
      if (A.cur && A.cur.anim === an && !op.reiniciar && (A.cur.loop || !A.cur.fired)) {
        A.cur.vel = op.vel === undefined ? A.cur.vel : Number(op.vel) || 1
        return A.cur.promise
      }
      const mix = op.mistura === undefined ? 0.2 : Math.max(0, Number(op.mistura) || 0)
      if (A.cur && !A.cur.fired) A.cur.done(false)
      if (mix > 0) {
        A.prev = A.cur ? A.cur : { anim: null, pose: R3D.SK.still(sk.pose), t: 0, vel: 0, loop: false }
        A.fade = 0
        A.fd = mix
      } else {
        A.prev = null
        A.fade = 1
      }
      let res = null
      const promise = new Promise(r => {
        res = r
      })
      A.cur = { anim: an, t: 0, vel: op.vel === undefined ? 1 : Number(op.vel) || 1, loop, done: res, promise, fired: false }
      if (loop) {
        A.cur.fired = true
        res(true)
      }
      return promise
    }
    layAnim (t, A, an, op) {
      const os = t.c.esqueleto.ossos || []
      const nome = String(op.camada)
      const raiz = os.find(x => x.nome === nome) || os.find(x => String(x.nome).toLowerCase() === nome.toLowerCase())
      if (!raiz) {
        this.log(`Osso “${nome}” não existe em ${t.name}.`, 'erro')
        return Promise.resolve(false)
      }
      const set = new Set([raiz.id])
      let mudou = true
      while (mudou) {
        mudou = false
        for (const x of os) {
          if (!set.has(x.id) && set.has(x.pai)) {
            set.add(x.id)
            mudou = true
          }
        }
      }
      const loop = !!op.repetir
      const L0 = A.lay
      if (L0 && L0.anim === an && !op.reiniciar && !L0.saindo && (L0.loop || !L0.fired)) {
        L0.vel = op.vel === undefined ? L0.vel : Number(op.vel) || 1
        return L0.promise
      }
      if (L0 && !L0.fired) L0.done(false)
      let res = null
      const promise = new Promise(r => {
        res = r
      })
      const volta = loop ? null : L0 && L0.loop ? L0 : L0 ? L0.volta : null
      A.lay = { anim: an, t: 0, vel: op.vel === undefined ? 1 : Number(op.vel) || 1, loop, done: res, promise, fired: false, set, w: L0 ? L0.w : 0, fd: op.mistura === undefined ? 0.1 : Math.max(0, Number(op.mistura) || 0), saindo: false, volta }
      if (loop) {
        A.lay.fired = true
        res(true)
      }
      return promise
    }
    stopAnim (e, mix, camada) {
      const t = this.find(e)
      if (camada) {
        const Ly = t && t._an ? t._an.lay : null
        if (Ly) {
          if (!Ly.fired) Ly.done(false)
          Ly.volta = null
          Ly.saindo = true
          Ly.fd = mix === undefined ? 0.2 : Math.max(0.001, Number(mix) || 0.001)
        }
        return
      }
      if (!t || !t._an || !t._an.cur) return
      const A = t._an
      if (!A.cur.fired) A.cur.done(false)
      const m = mix === undefined ? 0.2 : Math.max(0, Number(mix) || 0)
      if (m > 0) {
        A.prev = A.cur
        A.fade = 0
        A.fd = m
      } else A.prev = null
      A.cur = null
    }
    bone (e, nome) {
      const t = this.find(e)
      if (!t || !t.c.esqueleto) return null
      const os = t.c.esqueleto.ossos || []
      const i = os.findIndex(o => o.nome === nome || o.id === nome)
      if (i < 0) return null
      const o = os[i]
      const W = R3D.M.trs(t.x || 0, t.y || 0, t.z || 0, t.rx || 0, t.ry || 0, t.rz || 0, t.sx === undefined ? 1 : t.sx, t.sy === undefined ? 1 : t.sy, t.sz === undefined ? 1 : t.sz)
      const M = t._skin ? t._skin.mats : null
      const loc = p => M ? R3D.SK.xf(M, i, p) : p
      const a = R3D.M.xf(W, ...loc(o.a), 1)
      const b = R3D.M.xf(W, ...loc(o.b), 1)
      return { x: a[0], y: a[1], z: a[2], ponta: { x: b[0], y: b[1], z: b[2] } }
    }
    softAll (dt) {
      const list = this.ents.filter(e => e._alive && e.active !== false && e.c.mole)
      if (!list.length) return
      for (const e of list) {
        if (is3(this, e)) {
          if (!e._c3 || e._c3.sig !== softSig(e)) e._c3 = cloth3Init(e)
          const bx = clothCols(this.ents.filter(x => x._alive && x !== e && x._L === e._L && x.active !== false && (x.solido === true || (x.c.body && x.c.body.kind !== 'trigger'))), this.assets)
          const tg3 = e.c.mole.alvo ? this.find(e.c.mole.alvo) : null
          const g3 = e._L.scene.gravity === undefined ? 20 : Number(e._L.scene.gravity)
          cloth3Step(e, e._c3, dt / 2, g3, bx, this.t, tg3)
          cloth3Step(e, e._c3, dt / 2, g3, bx, this.t, tg3)
          continue
        }
        if (!e._sb || e._sb.sig !== softSig(e)) e._sb = softInit(e)
        const boxes = this.ents.filter(x => x._alive && x !== e && x._L === e._L && x.active !== false && (x.solido === true || (x.c.body && x.c.body.kind === 'static'))).map(x => this.box(x))
        const tg = e.c.mole.alvo ? this.find(e.c.mole.alvo) : null
        const g = e._L.scene.gravity === undefined ? 1600 : e._L.scene.gravity
        softStep(e, e._sb, dt / 2, g, boxes, this.t, tg)
        softStep(e, e._sb, dt / 2, g, boxes, this.t, tg)
      }
    }
    locked () {
      return !!this.c2 && (document.pointerLockElement === this.c2)
    }
    lockMouse (on) {
      if (on && !this.guardaSair && typeof window !== 'undefined' && this.ents.some(e => e._alive && e.c.fps && e.c.fps.agachar !== false && e.c.fps.estilo === 'classico')) {
        this.guardaSair = ev => {
          if (!this.alive || !this.locked()) return
          ev.preventDefault()
          ev.returnValue = ''
        }
        window.addEventListener('beforeunload', this.guardaSair)
      }
      try {
        if (on && this.c2.requestPointerLock) {
          const p = this.c2.requestPointerLock()
          if (p && p.catch) p.catch(() => {})
        } else if (!on && document.exitPointerLock && this.locked()) document.exitPointerLock()
      } catch (err) {
        this.capture = false
      }
    }
    camDir (L) {
      const c = this.camEnt(L)
      if (!c) return { o: [0, 6, 12], d: [0, -0.45, -0.89] }
      const rx = (c.rx || 0) * Math.PI / 180
      const ry = (c.ry || 0) * Math.PI / 180
      return { o: [c.x || 0, c.y || 0, c.z || 0], d: [-Math.sin(ry) * Math.cos(rx), Math.sin(rx), -Math.cos(ry) * Math.cos(rx)] }
    }
    alturaTerreno (x, z) {
      let best = null
      for (const e of this.ents) {
        if (!e._alive || e.active === false || !e.c.mesh || e.c.mesh.shape !== 'terreno' || !e.c.mesh.ter) continue
        const W = R3D.M.trs(e.x || 0, e.y || 0, e.z || 0, e.rx || 0, e.ry || 0, e.rz || 0, e.sx === undefined ? 1 : e.sx, e.sy === undefined ? 1 : e.sy, e.sz === undefined ? 1 : e.sz)
        const iv = R3D.M.inv(W)
        const l = R3D.M.xf(iv, x, 0, z, 1)
        const h = TER.alt(e.c.mesh.ter, l[0], l[2])
        if (h === null) continue
        const w = R3D.M.xf(W, l[0], h, l[2], 1)
        if (best === null || w[1] > best) best = w[1]
      }
      return best
    }
    raycast (o, d, max, skip, L) {
      const LL = L || this.layers[0]
      const len = Math.hypot(d[0], d[1], d[2]) || 1
      const dir = [d[0] / len, d[1] / len, d[2] / len]
      const far = max === undefined || max === null ? 1000 : Number(max)
      let best = null
      for (const e of this.ents) {
        if (!e._alive || e.active === false || e.hide || e.layer === 'ui' || e._L !== LL || e === skip) continue
        if (e.c.mesh && (e.c.mesh.naCamera || e.c.mesh.colisao === 'nenhuma') && !e.c.body) continue
        if (e.c.body && e.c.body.kind === 'trigger' && !e.solido) continue
        if (!e.c.body && !e.solido && !e.c.mesh && !e.c.sprite && !e.c.shape) continue
        const B = this.box(e)
        let t0 = 0
        let t1 = far
        let ax = -1
        let ok = true
        const axs = ['x', 'y', 'z']
        axs.forEach((k, i) => {
          if (!ok) return
          if (!LL.is3D && i === 2) return
          if (Math.abs(dir[i]) < 1e-9) {
            if (o[i] < B[k][0] || o[i] > B[k][1]) ok = false
            return
          }
          let a = (B[k][0] - o[i]) / dir[i]
          let b = (B[k][1] - o[i]) / dir[i]
          if (a > b) {
            const tmp = a
            a = b
            b = tmp
          }
          if (a > t0) {
            t0 = a
            ax = i
          }
          if (b < t1) t1 = b
          if (t0 > t1) ok = false
        })
        if (!ok || (best && t0 >= best.dist)) continue
        if (LL.is3D && isMeshCol(e) && e.solido) {
          const C = meshCollider(e, this.assets)
          const hit = C ? rayTris(C, o, dir, best ? best.dist : far) : null
          if (hit) best = { objeto: e, dist: hit.dist, ponto: [o[0] + dir[0] * hit.dist, o[1] + dir[1] * hit.dist, o[2] + dir[2] * hit.dist], normal: hit.normal }
          continue
        }
        const n = [0, 0, 0]
        if (ax >= 0) n[ax] = dir[ax] > 0 ? -1 : 1
        best = { objeto: e, dist: t0, ponto: [o[0] + dir[0] * t0, o[1] + dir[1] * t0, o[2] + dir[2] * t0], normal: n }
      }
      return best
    }
    shoot (e) {
      const f = e.c.fps
      if (this.t < (e._nextShot || 0)) return null
      e._nextShot = this.t + Math.max(0.02, Number(f.cadencia) || 0.15)
      const r = this.camDir(e._L)
      const hit = this.raycast(r.o, r.d, Number(f.alcance) || 60, e, e._L)
      e._kick = 1
      e._hitT = hit ? 0.18 : 0
      this.fire(e, 'tiro', { alvo: hit ? hit.objeto : null, ponto: hit ? hit.ponto : null })
      if (hit) this.fire(hit.objeto, 'baleado', { de: e, ponto: hit.ponto })
      return hit
    }
    fpsStep (dt) {
      const mdx = this.mouse.dx || 0
      const mdy = this.mouse.dy || 0
      this.mouse.mx = mdx
      this.mouse.my = mdy
      this.mouse.dx = 0
      this.mouse.dy = 0
      for (const e of this.ents) {
        if (!e._alive || e.active === false || !e.c.fps || !is3(this, e)) continue
        const f = e.c.fps
        const lk = this.locked()
        if (lk) {
          const s = f.sens === undefined ? 0.12 : Number(f.sens)
          e.ry = (e.ry || 0) - mdx * s
          e._pitch = clamp((e._pitch || 0) - mdy * s, -88, 88)
        }
        const K = this.keys
        const fw = (K.W || K.ArrowUp ? 1 : 0) - (K.S || K.ArrowDown ? 1 : 0) - (this.pad.axes[1] || 0)
        const sd = (K.D || K.ArrowRight ? 1 : 0) - (K.A || K.ArrowLeft ? 1 : 0) + (this.pad.axes[0] || 0)
        const ry = (e.ry || 0) * Math.PI / 180
        const sp = K.Shift ? Number(f.run) || 9 : Number(f.speed) || 5
        const l = Math.hypot(fw, sd) || 1
        const vx = (-Math.sin(ry) * fw + Math.cos(ry) * sd) / Math.max(1, l) * sp
        const vz = (-Math.cos(ry) * fw - Math.sin(ry) * sd) / Math.max(1, l) * sp
        const b = e.c.body
        const lad = b && b.kind === 'dyn' ? this.escadaDe(e) : null
        e._escada = !!lad
        if (f.estilo === 'nadar') {
          const pit = (e._pitch || 0) * Math.PI / 180
          const up = (K.Space ? 1 : 0) - (K.Control || K.C ? 1 : 0)
          const ll = Math.hypot(fw, sd, up) || 1
          const tx = ((-Math.sin(ry) * Math.cos(pit)) * fw + Math.cos(ry) * sd) / Math.max(1, ll) * sp
          const ty = (Math.sin(pit) * fw + up * 0.8) / Math.max(1, ll) * sp
          const tz = ((-Math.cos(ry) * Math.cos(pit)) * fw - Math.sin(ry) * sd) / Math.max(1, ll) * sp
          const nv = e._nada || (e._nada = [0, 0, 0])
          const k = Math.min(1, dt * 2.2)
          nv[0] += (tx - nv[0]) * k
          nv[1] += (ty - nv[1]) * k
          nv[2] += (tz - nv[2]) * k
          if (b && b.kind === 'dyn') {
            b.vx = nv[0]
            b.vy = nv[1] + Math.sin((this.t || 0) * 1.3) * 0.05
            b.vz = nv[2]
            if (b.gravity !== false) b.gravity = false
          } else {
            e.x += nv[0] * dt
            e.y += (nv[1] + Math.sin((this.t || 0) * 1.3) * 0.05) * dt
            e.z += nv[2] * dt
          }
        } else if (lad) this.fpsEscada(e, f, b, lad, fw, sd)
        else if (b && b.kind === 'dyn' && f.estilo === 'classico') this.fpsClassico(e, f, b, dt, fw, sd)
        else if (b && b.kind === 'dyn') {
          const ag = f.agachar === true ? this.fpsAgacha(e, f, b, !!K.Control) : false
          b.vx = ag ? vx * 0.4 : vx
          b.vz = ag ? vz * 0.4 : vz
          if (this.pressedNow.Space && e._ground) b.vy = Number(f.jump) || 7
        } else {
          e.x += vx * dt
          e.z += vz * dt
        }
        if (e._kick) e._kick = Math.max(0, e._kick - dt * 8)
        if (e._hitT) e._hitT = Math.max(0, e._hitT - dt)
        const c = this.camEnt(e._L)
        if (e._eyeOff) {
          e._eyeOff *= Math.max(0, 1 - dt * 12)
          if (Math.abs(e._eyeOff) < 0.002) e._eyeOff = 0
        }
        if (c && c !== e) {
          c.x = e.x
          c.y = e.y + (f.alto === undefined ? 0.7 : Number(f.alto)) + (e._eyeOff || 0)
          c.z = e.z
          c.ry = e.ry || 0
          c.rx = (e._pitch || 0) + (e._kick || 0) * 1.2
          c.rz = 0
        }
      }
    }
    trocaModelo (e, nome) {
      const t = this.find(e)
      const id = this.assetId(nome, 'model')
      const g = id ? this.assets.model[id] : null
      if (!t || !t.c.mesh || !g) return false
      if (t.c.mesh.model === id && (!g.bones || !g.bones.length || (t.c.esqueleto && (t.c.esqueleto.ossos || []).length))) return true
      t.c.mesh.model = id
      if (g.bones && g.bones.length) {
        if (!t.c.esqueleto) t.c.esqueleto = newComp('esqueleto')
        t.c.esqueleto.ossos = g.bones
        t.c.esqueleto.anims = g.anims || []
        t.c.esqueleto.tocar = ''
        t._an = null
        t._skin = null
      }
      return true
    }
    naveDe () {
      return this.ents.find(e => e._alive && e.active !== false && e.c.nave) || null
    }
    bala (x, y, ang, vel, o) {
      const op = o || {}
      if (!this.balas) this.balas = []
      if (this.balas.length > 2500) return null
      const forma = op.forma || 'o'
      const r = op.raio !== undefined ? Number(op.raio) : forma === 'm' ? 4.5 : forma === 'x' ? 3.5 : forma === 'a' ? 2.5 : forma === 'g' ? 6.5 : 3
      const hr = op.colisao !== undefined ? Number(op.colisao) : r * ({ o: 0.8, m: 0.756, g: 0.83, a: 0.88, x: 0.743 }[forma] || 0.8)
      const b = { x: Number(x) || 0, y: Number(y) || 0, ang: Number(ang) || 0, vel: Number(vel) || 0, acel: Number(op.acel) || 0, max: op.max, giro: Number(op.giro) || 0, grav: Number(op.grav) || 0, gv: 0, forma, cor: op.cor || '#ff4060', r, hr, t: 0, vida: op.vida ? Number(op.vida) : 15, de: op.de || 'inimigo', dano: op.dano === undefined ? 1 : Number(op.dano), fn: typeof op.fn === 'function' ? op.fn : null, img: op.img ? this.assetId(op.img, 'image') : '', raspou: false, morta: false, alfa: op.alfa === undefined ? 1 : clamp(Number(op.alfa) || 0, 0, 1), guiado: !!op.guiado }
      this.balas.push(b)
      return b
    }
    anel (x, y, n, vel, o, giro0) {
      const out = []
      const q = Math.max(1, Math.round(Number(n) || 1))
      let i = 0
      while (i < q) {
        out.push(this.bala(x, y, (Number(giro0) || 0) + i * Math.PI * 2 / q, vel, o))
        i++
      }
      return out
    }
    leque (x, y, ang, n, abertura, vel, o) {
      const out = []
      const q = Math.max(1, Math.round(Number(n) || 1))
      const ab = Number(abertura) || 0
      let i = 0
      while (i < q) {
        out.push(this.bala(x, y, q === 1 ? ang : ang - ab / 2 + ab * i / (q - 1), vel, o))
        i++
      }
      return out
    }
    mirado (x, y, vel, o, n, abertura) {
      const nv = this.naveDe()
      const a = nv ? Math.atan2(nv.y - y, nv.x - x) : Math.PI
      return this.leque(x, y, a, n || 1, abertura || 0, vel, o)
    }
    limparBalas (de) {
      if (this.lasers && (!de || de === 'inimigo')) for (const l of this.lasers) l.cancelado = true
      if (!this.balas) return 0
      const quem = de || 'inimigo'
      const antes = this.balas.length
      this.balas = this.balas.filter(b => b.de !== quem && b.de !== 'fx')
      return antes - this.balas.length
    }
    faiscas (x, y, cor, n, vel) {
      let i = 0
      while (i < n) {
        const b = this.bala(x, y, Math.random() * Math.PI * 2, (vel || 90) * (0.4 + Math.random() * 0.8), { de: 'fx', cor, raio: 1 + Math.random() * 1.6, vida: 0.25 + Math.random() * 0.35 })
        if (b) b.acel = -b.vel * 1.5
        i++
      }
    }
    laser (o) {
      const op = o || {}
      if (!this.lasers) this.lasers = []
      const l = { x: Number(op.x) || 0, y: Number(op.y) || 0, ang: Number(op.ang) || 0, len: Number(op.comp !== undefined ? op.comp : op.len) || 700, w: Number(op.largura !== undefined ? op.largura : op.w) || 10, aviso: op.aviso === undefined ? 0.8 : Number(op.aviso) || 0, ligado: op.ligado === undefined ? 0.5 : Number(op.ligado) || 0, cor: op.cor || '#ff4040', estilo: op.estilo || 'feixe', fn: typeof op.fn === 'function' ? op.fn : null, aoLigar: typeof op.aoLigar === 'function' ? op.aoLigar : null, som: op.som ? this.assetId(op.som, 'audio') : '', t: 0, cancelado: false, ligou: false }
      this.lasers.push(l)
      return l
    }
    lasersTick (dt, nv) {
      if (!this.lasers || !this.lasers.length) return
      const livre = nv && !(nv._inv > 0) && !(nv._dash > 0)
      const raio = nv ? Number(nv.c.nave.raio) || 2 : 0
      this.lasers = this.lasers.filter(l => {
        l.t += dt
        if (l.fn) {
          try {
            l.fn(l, dt)
          } catch (err) {
            l.fn = null
          }
        }
        if (!l.ligou && l.ligado > 0 && l.t > l.aviso) {
          l.ligou = true
          if (!l.cancelado) {
            if (l.som) this.sound(l.som, 0.8, false, 40)
            if (l.aoLigar) {
              try {
                l.aoLigar(l)
              } catch (err) {
                l.aoLigar = null
              }
            }
          }
        }
        const ativo = l.ligado > 0 && l.t > l.aviso && l.t <= l.aviso + l.ligado
        if (ativo && !l.cancelado && livre) {
          const vx = Math.cos(l.ang) * l.len
          const vy = Math.sin(l.ang) * l.len
          const k = clamp(((nv.x - l.x) * vx + (nv.y - l.y) * vy) / (vx * vx + vy * vy || 1), 0, 1)
          if (Math.hypot(nv.x - (l.x + vx * k), nv.y - (l.y + vy * k)) < l.w / 2 + raio - 0.5) this.ferirNave(nv)
        }
        return !l.morto && l.t < l.aviso + l.ligado + 0.2
      })
    }
    lasersDraw (g) {
      for (const l of this.lasers) {
        const ex = l.x + Math.cos(l.ang) * l.len
        const ey = l.y + Math.sin(l.ang) * l.len
        const ca = l.cancelado ? 0.3 : 1
        const f = l.t * 60
        if (l.t <= l.aviso) {
          g.globalAlpha = (0.25 + 0.5 * (Math.floor(f / 4) % 2)) * ca
          g.strokeStyle = l.cor
          g.lineWidth = 1
          g.setLineDash([4, 3])
          g.beginPath()
          g.moveTo(l.x, l.y)
          g.lineTo(ex, ey)
          g.stroke()
          g.setLineDash([])
          const falta = (l.aviso - l.t) * 60
          if (falta < 14 && l.ligado > 0) {
            g.globalAlpha = 0.35 * ca
            g.lineWidth = l.w * (1 - falta / 14)
            g.beginPath()
            g.moveTo(l.x, l.y)
            g.lineTo(ex, ey)
            g.stroke()
          }
        } else if (l.ligado > 0) {
          const k = (l.t - l.aviso) * 60
          const fim = l.ligado * 60
          const a = k <= fim ? 1 : Math.max(0, 1 - (k - fim) / 12)
          g.globalAlpha = a * ca
          if (l.estilo === 'raio') {
            g.strokeStyle = l.cor
            g.lineWidth = 3
            g.beginPath()
            const passos = 14
            const dx = (ex - l.x) / passos
            const dy = (ey - l.y) / passos
            g.moveTo(l.x, l.y)
            let i = 1
            while (i <= passos) {
              g.lineTo(l.x + dx * i + (Math.random() * 14 - 7), l.y + dy * i + (Math.random() * 4 - 2))
              i++
            }
            g.stroke()
            g.strokeStyle = '#ffffff'
            g.lineWidth = 1
            g.stroke()
            g.globalAlpha *= 0.25
            g.fillStyle = l.cor
            g.fillRect(Math.min(l.x, ex) - l.w / 2, Math.min(l.y, ey), l.w, Math.abs(ey - l.y) + 1)
          } else {
            g.lineCap = 'round'
            g.strokeStyle = l.cor
            g.lineWidth = Math.max(1, l.w + 4 * Math.sin(this.t * 36))
            g.globalAlpha *= 0.55
            g.beginPath()
            g.moveTo(l.x, l.y)
            g.lineTo(ex, ey)
            g.stroke()
            g.globalAlpha = a * ca
            g.lineWidth = l.w * 0.7
            g.stroke()
            g.strokeStyle = '#ffffff'
            g.lineWidth = Math.max(2, l.w * 0.3)
            g.stroke()
            g.lineCap = 'butt'
          }
        }
      }
      g.globalAlpha = 1
    }
    pontoDraw (g, nv) {
      const modo = nv.c.nave.ponto || 'foco'
      if (modo === 'nunca' || !(nv.foco || modo === 'sempre')) return
      const x = Math.round(nv.x)
      const y = Math.round(nv.y)
      if (nv.foco) {
        g.fillStyle = 'rgba(180,220,255,0.6)'
        let i = 0
        while (i < 8) {
          const a = this.t * 3 + i * Math.PI / 4
          g.fillRect(Math.round(nv.x + Math.cos(a) * 15), Math.round(nv.y + Math.sin(a) * 15), 1, 1)
          i++
        }
      }
      g.fillStyle = '#ff2050'
      g.fillRect(x - 2, y - 2, 5, 5)
      g.fillStyle = '#ffffff'
      g.fillRect(x - 1, y - 1, 3, 3)
    }
    tiroDraw (g) {
      const tem = this.balas && this.balas.length
      if (tem) this.balasDraw(g, b => b.de === 'jogador')
      const nv = this.naveDe()
      if (nv) this.pontoDraw(g, nv)
      if (tem) this.balasDraw(g, b => b.de !== 'jogador')
      if (this.lasers && this.lasers.length) this.lasersDraw(g)
    }
    hudMouseLiga () {
      const pos = ev => {
        const r = this.c2.getBoundingClientRect()
        if (!r.width) return null
        return [(ev.clientX - r.left) / r.width * this.W, (ev.clientY - r.top) / r.height * this.H]
      }
      const achar = p0 => {
        if (!p0 || !this.hudCaixas) return null
        for (const { hd, cx, rs, rox, roy } of this.hudCaixas.slice().reverse()) {
          const q = [(p0[0] - (rox || 0)) / (rs || 1), (p0[1] - (roy || 0)) / (rs || 1)]
          const p = q
          for (const c of cx.slice().reverse()) {
            const it = hd.itens.find(x => x.id === c.id)
            if (!it) continue
            const temAcao = it.tipo === 'menu' ? !!String(it.acoes || '').trim() : !!String(it.acao || '').trim()
            if (!temAcao) continue
            if (p[0] < c.x - 4 || p[0] > c.x + c.w + 4 || p[1] < c.y - 4 || p[1] > c.y + c.h + 4) continue
            if (it.tipo === 'menu') {
              const gap = Number(it.espaco) || 16
              const n = String(it.itens || '').split('\n').length
              const i = clamp(Math.floor((p[1] - c.y + gap * 0.25) / gap), 0, n - 1)
              return { hd, it, i }
            }
            return { hd, it, i: -1 }
          }
        }
        return null
      }
      const travada = (it, i) => {
        const tv = hudVal(this.globals, it.travados)
        const l = Array.isArray(tv) ? tv : tv === undefined || tv === null || tv === '' || tv === false ? [] : String(tv).split(',')
        return l.map(Number).includes(i)
      }
      const mover = ev => {
        const a = achar(pos(ev))
        const chave = a ? a.it.id + ':' + a.i : ''
        this.root.style.cursor = a ? 'pointer' : ''
        if (chave === this.hudPasso) return
        this.hudPasso = chave
        if (!a) return
        if (a.it.tipo === 'menu') {
          if (a.it.valor) this.globals[a.it.valor] = a.i
          this.hudAcao(String(a.it.acoes || '').split('\n')[a.i], 'passar')
        } else this.hudAcao(a.it.acao, 'passar')
      }
      const clicar = ev => {
        const a = achar(pos(ev))
        if (!a) return
        ev.preventDefault()
        ev.stopPropagation()
        if (a.it.tipo === 'menu') {
          if (travada(a.it, a.i)) return
          if (a.it.valor) this.globals[a.it.valor] = a.i
          this.hudAcao(String(a.it.acoes || '').split('\n')[a.i], 'clicar')
        } else this.hudAcao(a.it.acao, 'clicar')
      }
      this.root.addEventListener('pointermove', mover, true)
      this.root.addEventListener('pointerdown', clicar, true)
    }
    hudAcao (acao, modo) {
      const s = String(acao || '').trim()
      if (!s) return
      const m = /^(\w+)\s*:\s*([\s\S]*)$/.exec(s)
      const tipo = m ? m[1].toLowerCase() : 'clicar'
      const arg = m ? m[2].trim() : s
      const el = () => {
        try {
          return this.uiGlobal ? this.uiGlobal.querySelector(arg) : null
        } catch (err) {
          return null
        }
      }
      if (modo === 'passar') {
        if (tipo !== 'clicar') return
        const e = el()
        if (e && !e.disabled) for (const t of ['pointerover', 'pointerenter', 'mouseover', 'mouseenter']) e.dispatchEvent(new MouseEvent(t, { bubbles: t.endsWith('over') }))
        return
      }
      if (tipo === 'clicar') {
        const e = el()
        if (e) e.click()
      } else if (tipo === 'cena') this.api.cena(arg)
      else if (tipo === 'evento') this.api.enviar(arg)
      else if (tipo === 'var') {
        const v = /^([\wÀ-ÿ.]+)\s*=\s*(.*)$/.exec(arg)
        if (v) {
          const t = v[2].trim()
          this.globals[v[1]] = /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : t === 'true' ? true : t === 'false' ? false : t.replace(/^['"]|['"]$/g, '')
        }
      } else if (tipo === 'js') {
        try {
          new Function('rune', arg)(this.api)
        } catch (err) {
          this.err(err.message, err)
        }
      }
    }
    menuNav (nome, n, o) {
      const op = o || {}
      const q = Math.max(1, Math.round(Number(n) || 1))
      const P = this.pressedNow
      const som = k => {
        if (op[k]) this.sound(this.assetId(op[k], 'audio'), 0.8)
      }
      const trav = new Set([].concat(op.travados === undefined || op.travados === null || op.travados === '' ? [] : Array.isArray(op.travados) ? op.travados : String(op.travados).split(',')).map(x => Number(x)).filter(x => !isNaN(x)))
      let sel = clamp(Math.round(Number(this.globals[nome]) || 0), 0, q - 1)
      const cima = P.ArrowUp || P.W
      const baixo = P.ArrowDown || P.S
      const esq = P.ArrowLeft || P.A
      const dir = P.ArrowRight || P.D
      let r = ''
      const d = (baixo ? 1 : 0) - (cima ? 1 : 0) + (op.lados ? (dir ? 1 : 0) - (esq ? 1 : 0) : 0)
      if (d) {
        const novo = op.parar || op.lados ? clamp(sel + d, 0, q - 1) : (sel + d + q) % q
        if (novo !== sel) {
          sel = novo
          som('somMover')
          r = 'mudou'
        }
      }
      this.globals[nome] = sel
      if (!op.lados && (esq || dir)) r = esq ? 'esquerda' : 'direita'
      if (P.Enter || P.Space || P.Z || P.J) {
        if (trav.has(sel)) {
          som('somNegado')
          r = 'travado'
        } else {
          som('somOk')
          r = 'ok'
        }
      } else if (P.Escape || P.Backspace || P.X || P.K) {
        som('somVoltar')
        r = 'voltar'
      }
      return r
    }
    vista () {
      const L = this.layers.find(x => !x.is3D) || this.layers[0]
      const z = L && L.cam ? L.cam.zoom || 1 : 1
      const cx = L && L.cam ? L.cam.x : this.W / 2
      const cy = L && L.cam ? L.cam.y : this.H / 2
      return { x0: cx - this.W / 2 / z, y0: cy - this.H / 2 / z, x1: cx + this.W / 2 / z, y1: cy + this.H / 2 / z }
    }
    ferirNave (nv) {
      const n = nv.c.nave
      if ((nv._inv || 0) > 0 || (nv._dash || 0) > 0) return false
      nv._inv = Math.max(0.2, Number(n.invencivel) || 0)
      this.faiscas(nv.x, nv.y, '#ffd060', 22, 160)
      this.fire(nv, 'custom', { name: 'dano' }, x => !(x.p && x.p.name) || x.p.name === 'dano')
      return true
    }
    ferirInimigo (e, dano) {
      const m = e.c.inimigo
      if (!m || e._morto) return
      e._vida = (e._vida === undefined ? Number(m.vida) || 1 : e._vida) - (Number(dano) || 0)
      e._pisca = 0.06
      if (e._vida > 0) {
        if (m.somAcerto) this.sound(m.somAcerto, 0.6, false, 45)
        return
      }
      e._morto = true
      if (m.somMorte) this.sound(m.somMorte, 0.9, false, 35)
      if (m.explosao !== false) this.faiscas(e.x, e.y, m.corExplosao || '#ffb040', 16 + Math.round((Number(m.raio) || 7) * 1.2), 140)
      this.globals.pontos = (Number(this.globals.pontos) || 0) + (Number(m.pontos) || 0)
      this.fire(e, 'custom', { name: 'morreu' }, x => !(x.p && x.p.name) || x.p.name === 'morreu')
      this.destroy(e)
    }
    tiroAll (dt) {
      if (!(dt > 0)) return
      const V = this.vista()
      const K = this.keys
      const nv = this.naveDe()
      if (nv) {
        const n = nv.c.nave
        nv._inv = Math.max(0, (nv._inv || 0) - dt)
        nv._dash = Math.max(0, (nv._dash || 0) - dt)
        nv._dashCD = Math.max(0, (nv._dashCD || 0) - dt)
        nv._tiro = Math.max(0, (nv._tiro || 0) - dt)
        nv._missil = Math.max(0, (nv._missil || 0) - dt)
        const ctl = n.controle !== false
        nv.foco = ctl && !!K.Shift
        let ix = ctl ? (K.D || K.ArrowRight ? 1 : 0) - (K.A || K.ArrowLeft ? 1 : 0) + (this.pad.axes[0] || 0) : 0
        let iy = ctl ? (K.S || K.ArrowDown ? 1 : 0) - (K.W || K.ArrowUp ? 1 : 0) + (this.pad.axes[1] || 0) : 0
        const il = Math.hypot(ix, iy)
        if (il > 1) {
          ix /= il
          iy /= il
        }
        if (ctl && n.dash !== false && this.pressedNow.Space && nv._dashCD <= 0) {
          const dl = Math.hypot(ix, iy) || 1
          nv._dx = il ? ix / dl : 1
          nv._dy = il ? iy / dl : 0
          nv._dash = 0.18
          nv._dashCD = 0.7
          this.fire(nv, 'custom', { name: 'dash' }, x => !(x.p && x.p.name) || x.p.name === 'dash')
        }
        if (nv._dash > 0) {
          nv.x += nv._dx * 372 * dt
          nv.y += nv._dy * 372 * dt
        } else if (ctl) {
          const sp = nv.foco ? Number(n.velFoco) || 57 : Number(n.vel) || 126
          nv._vx = lerp(nv._vx || 0, ix * sp, Math.min(1, dt * 30))
          nv._vy = lerp(nv._vy || 0, iy * sp, Math.min(1, dt * 30))
          nv.x += nv._vx * dt
          nv.y += nv._vy * dt
        } else {
          nv._vx = 0
          nv._vy = 0
        }
        if (ctl && n.tela !== false) {
          nv.x = clamp(nv.x, V.x0 + 8, V.x1 - 10)
          nv.y = clamp(nv.y, V.y0 + 7 + (Number(n.topo) || 0), V.y1 - 7)
        }
        if (ctl && (this.pressedNow.X || this.pressedNow.K)) this.fire(nv, 'custom', { name: 'bomba' }, x => !(x.p && x.p.name) || x.p.name === 'bomba')
        const atira = ctl && (K.Z || K.J || !!(this.pad.now && this.pad.now.A) || !!n.autoTiro)
        const lv = clamp(Math.round(Number(n.poder) || 1), 1, 4)
        const alfaTiro = n.alfaTiro === undefined ? 1 : Number(n.alfaTiro)
        if (atira && n.misseis && nv._missil <= 0) {
          nv._missil = nv.foco ? 0.25 : 0.433
          const qm = [1, 2, 2, 3][lv - 1]
          let i = 0
          while (i < qm) {
            const vy = (i % 2 ? 1 : -1) * (1.4 + i * 0.35)
            this.bala(nv.x, nv.y, Math.atan2(vy, 1), Math.hypot(1, vy) * 60, { de: 'jogador', dano: Number(n.danoMissil) || 2.4, cor: '#ff4a70', raio: 3.5, forma: 'a', vida: 130 / 60, img: n.imgMissil || '', guiado: true, alfa: alfaTiro })
            i++
          }
          if (n.somMissil) this.sound(n.somMissil, 0.7, false, 90)
        }
        if (atira && n.tiro !== 'nenhum' && nv._tiro <= 0) {
          nv._tiro = Math.max(0.03, Number(n.cadencia) || 0.083)
          const o = { de: 'jogador', dano: Number(n.dano) || 0.8, cor: n.corTiro || '#ffe066', raio: 3, forma: 'a', vida: 1.4, img: n.imgTiro || '', alfa: alfaTiro }
          const vt = Number(n.velTiro) || 480
          if (n.tiro === 'reto') {
            for (const oy of lv >= 3 ? [-6, -2, 2, 6] : [-2, 2]) this.bala(nv.x + 7, nv.y + oy, 0, vt * 1.1, o)
          } else {
            const q = [3, 5, 7, 7][lv - 1]
            this.leque(nv.x + 7, nv.y, 0, q, (nv.foco ? 0.035 : 0.13) * (q - 1), vt, o)
            if (lv === 4) for (const oy of [-4, 4]) this.bala(nv.x + 7, nv.y + oy, 0, vt * 1.06, o)
          }
          if (n.somTiro) this.sound(n.somTiro, 0.7, false, 75)
          this.fire(nv, 'custom', { name: 'tiro' }, x => !(x.p && x.p.name) || x.p.name === 'tiro')
        }
        nv.dashando = nv._dash > 0
        nv.invencivel = nv._inv
        if (nv._inv > 0) {
          if (nv._alfa0 === undefined) nv._alfa0 = getAlpha(nv)
          setAlpha(nv, Math.floor(this.t * 20) % 2 ? 0.3 : nv._alfa0)
        } else if (nv._alfa0 !== undefined) {
          setAlpha(nv, nv._alfa0)
          nv._alfa0 = undefined
        }
      }
      for (const e of this.ents) {
        if (!e._alive || e.active === false || !e.c.inimigo || e._morto) continue
        const m = e.c.inimigo
        e._ti = (e._ti || 0) + dt
        if (e._pisca > 0) e._pisca -= dt
        if (e._y0 === undefined) {
          e._y0 = e.y
          e._x0 = e.x
          e._fase = Math.random() * Math.PI * 2
          e._prox = Number(m.intervalo) > 0 ? Number(m.intervalo) * (0.4 + Math.random() * 0.7) : 0
        }
        const vx = Number(m.vx) || 0
        const vy = Number(m.vy) || 0
        if (m.mov === 'reto') {
          e.x += vx * dt
          e.y += vy * dt
        } else if (m.mov === 'seno') {
          e.x += vx * dt
          e.y = e._y0 + Math.sin(e._ti * (Number(m.freq) || 3) + e._fase) * (Number(m.amp) || 0)
        } else if (m.mov === 'parar') {
          const tx = Number(m.paraX) || e.x
          const ty = Number(m.paraY) || e._y0
          if (e._ti < (Number(m.fica) || 4)) {
            const f = 1 - Math.pow(0.12, dt)
            e.x += (tx - e.x) * f
            e.y += (ty - e.y) * f
          } else {
            e._sai = (e._sai || 0) + 126 * dt
            e.x -= e._sai * dt
          }
        } else if (m.mov === 'deriva') {
          e.x += vx * dt
          e.y += vy * dt
          e.rz = (e.rz || 0) + (Number(m.giro) || 60) * dt
        } else if (m.mov === 'persegue' && nv) {
          const a = Math.atan2(nv.y - e.y, nv.x - e.x)
          if (e._a === undefined) e._a = a
          let d = a - e._a
          while (d > Math.PI) d -= Math.PI * 2
          while (d < -Math.PI) d += Math.PI * 2
          e._a += clamp(d, -2 * dt, 2 * dt)
          const sp = Math.hypot(vx, vy) || 90
          e.x += Math.cos(e._a) * sp * dt
          e.y += Math.sin(e._a) * sp * dt
        }
        if (m.giro && m.mov !== 'deriva') e.rz = (e.rz || 0) + Number(m.giro) * dt
        const dentro = e.x > V.x0 + 6 && e.x < V.x1 - 6 && e.y > V.y0 + 2 && e.y < V.y1 - 2
        if (dentro) e._entrou = true
        if (m.padrao && m.padrao !== 'nenhum' && dentro && nv) {
          e._prox -= dt
          if (e._prox <= 0) {
            e._prox = Math.max(0.05, Number(m.intervalo) || 1.8)
            const o = { cor: m.corBala || '#ff4060', forma: m.forma || 'o' }
            const vb = Number(m.velBala) || 114
            const q = Math.max(1, Math.round(Number(m.qtd) || 1))
            const ab = (Number(m.abertura) || 0) * Math.PI / 180
            if (m.padrao === 'mirado') this.mirado(e.x - 6, e.y, vb, o, q, q > 1 ? ab : 0)
            else if (m.padrao === 'leque') this.mirado(e.x - 6, e.y, vb, o, Math.max(2, q), ab || 0.6)
            else if (m.padrao === 'anel') this.anel(e.x, e.y, Math.max(3, q), vb, o, Math.random() * Math.PI * 2)
            else if (m.padrao === 'espiral') {
              e._esp = (e._esp || 0) + 0.45
              this.anel(e.x, e.y, Math.max(1, q), vb, o, e._esp)
            }
            if (m.somTiro) this.sound(m.somTiro, 0.5, false, 55)
          }
        }
        if (nv && !e.intocavel && !(nv._inv > 0) && !(nv._dash > 0)) {
          const rr = (Number(m.raio) || 7) * 0.8 + (Number(nv.c.nave.raio) || 2)
          if ((e.x - nv.x) * (e.x - nv.x) + (e.y - nv.y) * (e.y - nv.y) < rr * rr) this.ferirNave(nv)
        }
        if (m.some !== false && e._entrou && (e.x < V.x0 - 60 || e.x > V.x1 + 120 || e.y < V.y0 - 80 || e.y > V.y1 + 80)) this.destroy(e)
        else if (m.some !== false && e._ti > 40 && !e._entrou) this.destroy(e)
      }
      this.lasersTick(dt, nv)
      if (!this.balas || !this.balas.length) return
      const alvos = this.ents.filter(e => e._alive && e.active !== false && e.c.inimigo && !e._morto && !e.intocavel)
      const vivas = []
      for (const b of this.balas) {
        b.t += dt
        if (b.fn) {
          try {
            b.fn(b, dt)
          } catch (err) {
            b.fn = null
          }
        }
        if (b.guiado) {
          let alvo = null
          let bd = 1e9
          for (const e of alvos) {
            if (e._morto || e.x > V.x1 || e.x < V.x0 || e.y < V.y0 + 14 || e.c.inimigo.alvo === false) continue
            const d2 = (e.x - b.x) * (e.x - b.x) + (e.y - b.y) * (e.y - b.y)
            if (d2 < bd) {
              bd = d2
              alvo = e
            }
          }
          const vira = (de, para) => {
            let d = (para - de) % (Math.PI * 2)
            if (d > Math.PI) d -= Math.PI * 2
            else if (d < -Math.PI) d += Math.PI * 2
            return d
          }
          if (alvo && b.t > 5 / 60) b.ang += clamp(vira(b.ang, Math.atan2(alvo.y - b.y, alvo.x - b.x)), -9 * dt, 9 * dt)
          else if (b.t > 10 / 60) b.ang += vira(b.ang, 0) * Math.min(1, 4.8 * dt)
          b.vel = Math.min(450, b.vel + 1008 * dt)
          b._rastro = (b._rastro || 0) + dt
          if (b._rastro > 1 / 30) {
            b._rastro = 0
            const fx = this.bala(b.x - 2, b.y, 0, 0, { de: 'fx', cor: '#ff9ab0', raio: 2, vida: 10 / 60 })
            if (fx) fx.alfa = 1
          }
        }
        if (b.acel) {
          b.vel += b.acel * dt
          if (b.max !== undefined && b.vel > b.max) b.vel = b.max
          if (b.vel < 0) b.vel = 0
        }
        if (b.giro) b.ang += b.giro * dt
        b.x += Math.cos(b.ang) * b.vel * dt
        b.y += Math.sin(b.ang) * b.vel * dt
        if (b.grav) {
          b.gv += b.grav * dt
          b.y += b.gv * dt
        }
        let fica = !b.morta && b.t < b.vida && b.x > V.x0 - 40 && b.x < V.x1 + 60 && b.y > V.y0 - 40 && b.y < V.y1 + 40
        if (fica && b.de === 'inimigo' && nv) {
          const dx = b.x - nv.x
          const dy = b.y - nv.y
          const d2 = dx * dx + dy * dy
          const hr = b.hr === undefined ? b.r : b.hr
          const rr = hr + (Number(nv.c.nave.raio) || 2)
          const livre = !(nv._inv > 0) && !(nv._dash > 0)
          if (d2 < rr * rr && livre) {
            fica = false
            this.ferirNave(nv)
          } else if (!b.raspou && livre) {
            const rg = hr + (Number(nv.c.nave.raspar) || 12)
            if (d2 < rg * rg) {
              b.raspou = true
              this.fire(nv, 'custom', { name: 'raspou' }, x => !(x.p && x.p.name) || x.p.name === 'raspou')
            }
          }
        } else if (fica && b.de === 'jogador') {
          for (const e of alvos) {
            if (e._morto) continue
            const rr = b.r + (Number(e.c.inimigo.raio) || 7)
            const dx = b.x - e.x
            const dy = b.y - e.y
            if (dx * dx + dy * dy < rr * rr) {
              fica = false
              this.ferirInimigo(e, b.dano)
              break
            }
          }
        }
        if (b.de === 'fx') b.alfa = Math.max(0, 1 - b.t / b.vida)
        if (fica) vivas.push(b)
      }
      this.balas = vivas
    }
    balasDraw (g, filtro) {
      for (const b of this.balas) {
        if (filtro && !filtro(b)) continue
        g.globalAlpha = b.alfa
        if (b.img && this.assets.img[b.img]) {
          const im = this.assets.img[b.img].frames[0]
          g.save()
          g.translate(b.x, b.y)
          g.rotate(b.ang)
          g.drawImage(im, -im.width / 2, -im.height / 2)
          g.restore()
          continue
        }
        if (b.de === 'fx') {
          g.fillStyle = b.cor
          g.fillRect(b.x - b.r / 2, b.y - b.r / 2, b.r, b.r)
          continue
        }
        if (b.de !== 'jogador') {
          const spr = balaSprite(b.forma, b.cor, b.r)
          if (b.forma === 'a' || b.forma === 'x') {
            g.save()
            g.translate(b.x, b.y)
            g.rotate(b.forma === 'x' ? b.t * 7.2 : b.ang)
            g.drawImage(spr, -spr.width / 2, -spr.height / 2)
            g.restore()
          } else g.drawImage(spr, Math.round(b.x - spr.width / 2), Math.round(b.y - spr.height / 2))
          continue
        }
        if (b.forma === 'a') {
          const c = Math.cos(b.ang)
          const s = Math.sin(b.ang)
          g.strokeStyle = b.cor
          g.lineWidth = b.de === 'jogador' ? 2.4 : 2
          g.lineCap = 'round'
          g.beginPath()
          g.moveTo(b.x - c * b.r * 2.2, b.y - s * b.r * 2.2)
          g.lineTo(b.x + c * b.r * 2.2, b.y + s * b.r * 2.2)
          g.stroke()
          if (b.de === 'jogador') {
            g.strokeStyle = '#ffffff'
            g.lineWidth = 1
            g.beginPath()
            g.moveTo(b.x - c * b.r, b.y - s * b.r)
            g.lineTo(b.x + c * b.r * 1.6, b.y + s * b.r * 1.6)
            g.stroke()
          }
          continue
        }
        if (b.forma === 'x') {
          g.fillStyle = b.cor
          g.save()
          g.translate(b.x, b.y)
          g.rotate(b.t * 6)
          g.fillRect(-b.r, -b.r * 0.35, b.r * 2, b.r * 0.7)
          g.fillRect(-b.r * 0.35, -b.r, b.r * 0.7, b.r * 2)
          g.restore()
          continue
        }
        g.fillStyle = b.cor
        g.beginPath()
        g.arc(b.x, b.y, b.r, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = '#ffffff'
        g.beginPath()
        g.arc(b.x, b.y, Math.max(0.8, b.r * 0.45), 0, Math.PI * 2)
        g.fill()
      }
      g.globalAlpha = 1
    }
    escadaDe (e) {
      for (const x of this.ents) {
        if (x._alive && x.active !== false && x.c.escada && x !== e && this.overlap(e, x, 0.05)) return x
      }
      return null
    }
    fpsEscada (e, f, b, lad, fw, sd) {
      const sp = Number(lad.c.escada.vel) || 5
      const ry = (e.ry || 0) * Math.PI / 180
      const pit = e._pitch || 0
      if (this.pressedNow.Space) {
        b.vx = Math.sin(ry) * sp * 0.6
        b.vz = Math.cos(ry) * sp * 0.6
        b.vy = sp * 0.4
        e._escada = false
        return
      }
      b.vy = fw * (pit > -30 ? 1 : -1) * sp
      b.vx = (-Math.sin(ry) * fw * 0.35 + Math.cos(ry) * sd * 0.5) * sp
      b.vz = (-Math.cos(ry) * fw * 0.35 - Math.sin(ry) * sd * 0.5) * sp
      e._ground = false
    }
    fpsAgacha (e, f, b, quer) {
      if (e._hAlto === undefined) e._hAlto = Number(b.h) || 1.8
      const H = e._hAlto
      const h = H * 0.5
      const d = (H - h) / 2
      if (quer && !e._agachado) {
        e._agachado = true
        b.h = h
        if (e._ground) {
          e.y -= d
          e._eyeOff = (e._eyeOff || 0) + d
        }
        return true
      }
      if (!quer && e._agachado) {
        const B = this.box(e)
        const cx = (B.x[0] + B.x[1]) / 2
        const cz = (B.z[0] + B.z[1]) / 2
        const r = Math.max(0.05, (B.x[1] - B.x[0]) / 2 - 0.02)
        const chao = !!e._ground
        const ys = chao ? B.y[1] - 0.01 : B.y[0] + 0.01
        const dir = chao ? [0, 1, 0] : [0, -1, 0]
        for (const o of [[0, 0], [r, r], [-r, r], [r, -r], [-r, -r]]) {
          if (this.raycast([cx + o[0], ys, cz + o[1]], dir, H - h + 0.03, e, e._L)) return true
        }
        e._agachado = false
        b.h = H
        if (chao) {
          e.y += d
          e._eyeOff = (e._eyeOff || 0) - d
        } else e.y -= d
        return false
      }
      return !!e._agachado
    }
    fpsClassico (e, f, b, dt, fw, sd) {
      const K = this.keys
      const U = 0.0254
      const ry = (e.ry || 0) * Math.PI / 180
      let wx = -Math.sin(ry) * fw + Math.cos(ry) * sd
      let wz = -Math.cos(ry) * fw - Math.sin(ry) * sd
      const wl = Math.hypot(wx, wz)
      if (wl > 1e-6) {
        wx /= wl
        wz /= wl
      }
      const ag = this.fpsAgacha(e, f, b, f.agachar !== false && !!K.Control)
      let vel = f.speed === undefined || f.speed === '' ? 6.35 : Number(f.speed) || 0
      if (ag) vel *= 0.34
      else if (K.Shift) vel *= 0.52
      const ws = wl > 1e-6 ? vel : 0
      let vx = b.vx || 0
      let vz = b.vz || 0
      const chao = !!e._ground
      if (chao) {
        const sp = Math.hypot(vx, vz)
        if (sp > 0.0025) {
          const ns = Math.max(0, sp - Math.max(sp, 75 * U) * 4 * dt)
          vx *= ns / sp
          vz *= ns / sp
        } else {
          vx = 0
          vz = 0
        }
        if (e._stam > 0) {
          const r = Math.pow(Math.max(0, 1 - e._stam * 0.00019), dt * 100)
          vx *= r
          vz *= r
        }
        const add = ws - (vx * wx + vz * wz)
        if (ws > 0 && add > 0) {
          const a = Math.min(add, 5 * dt * ws)
          vx += a * wx
          vz += a * wz
        }
      } else if (ws > 0) {
        const add = Math.min(ws, 30 * U) - (vx * wx + vz * wz)
        if (add > 0) {
          const a = Math.min(add, 10 * ws * dt)
          vx += a * wx
          vz += a * wz
        }
      }
      const top = 2000 * U
      const hs = Math.hypot(vx, vz)
      if (hs > top) {
        vx *= top / hs
        vz *= top / hs
      }
      if (e._stam > 0) e._stam = Math.max(0, e._stam - dt * 1000)
      if ((this.pressedNow.Space || this.pressedNow.Rodinha) && chao && !(f.jump !== undefined && Number(f.jump) === 0)) {
        let vy = f.jump === undefined || f.jump === '' ? 6.82 : Number(f.jump) || 0
        if (e._stam > 0) vy *= Math.max(0.3, 1 - e._stam * 0.00019)
        b.vy = vy
        e._ground = false
        e._stam = 1315.79
        this.fire(e, 'custom', { name: 'pulou' }, n => !(n.p && n.p.name) || n.p.name === 'pulou')
      }
      b.vx = vx
      b.vz = vz
    }
    som3d (n, alvo, vol, o) {
      const id = this.assetId(n, 'audio')
      const src = this.assets.audio[id]
      if (!src || this.muted) return null
      if (!this.actx && typeof AudioContext !== 'undefined') {
        try {
          this.actx = new AudioContext()
        } catch (err) {
          this.actx = null
        }
      }
      const AC = this.actx
      if (!AC) return this.sound(id, vol)
      if (AC.state === 'suspended') AC.resume().catch(() => {})
      if (!this.abuf) this.abuf = new Map()
      let b = this.abuf.get(id)
      if (!b) {
        b = fetch(src).then(r => r.arrayBuffer()).then(x => AC.decodeAudioData(x)).catch(() => null)
        this.abuf.set(id, b)
      }
      let p = null
      if (Array.isArray(alvo)) p = alvo
      else if (alvo) {
        const e = this.find(alvo)
        if (e) p = [e.x || 0, e.y || 0, e.z || 0]
      }
      const base = clamp(vol === undefined || vol === null ? 1 : Number(vol), 0, 1)
      const far = o && Number(o.alcance) > 0 ? Number(o.alcance) : 45
      const L = this.layers.find(x => x.is3D) || this.layers[0]
      b.then(B => {
        if (!B || !this.alive || AC.state === 'closed') return
        let v = base
        let pan = 0
        const lis = p ? this.listener(L) : null
        if (lis) {
          const d = [p[0] - lis.p[0], p[1] - lis.p[1], p[2] - lis.p[2]]
          const dist = Math.hypot(d[0], d[1], d[2])
          const near = far * 0.06
          const f = dist <= near ? 1 : dist >= far ? 0 : 1 - (dist - near) / (far - near)
          v = base * f * f
          pan = dist > 0.05 ? clamp((d[0] * lis.right[0] + d[2] * lis.right[2]) / dist, -1, 1) * 0.75 : 0
        }
        if (v <= 0.002) return
        const s = AC.createBufferSource()
        s.buffer = B
        if (o && o.vel) s.playbackRate.value = Number(o.vel) || 1
        const g = AC.createGain()
        g.gain.value = v
        s.connect(g)
        if (pan && AC.createStereoPanner) {
          const P = AC.createStereoPanner()
          P.pan.value = pan
          g.connect(P)
          P.connect(AC.destination)
        } else g.connect(AC.destination)
        s.start()
      })
      return true
    }
    marca (p, n, img, tam) {
      const id = this.assetId(img, 'image')
      if (!id || !p || !n) return false
      if (!this.marcas) this.marcas = new Map()
      let M = this.marcas.get(id)
      if (!M) {
        M = { id: uid('e'), name: 'marcas', x: 0, y: 0, z: 0, active: true, _alive: true, c: { mesh: Object.assign(newComp('mesh'), { shape: 'editavel', geo: { v: [], f: [], ver: 1 }, tex: id, texModo: 'esticar', color: '#ffffff', toon: false, outline: 0, sombra: false, suave: 'facetado' }) }, quads: [] }
        this.marcas.set(id, M)
      }
      const l = Math.hypot(n[0], n[1], n[2]) || 1
      const N = [n[0] / l, n[1] / l, n[2] / l]
      const up = Math.abs(N[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]
      let t1 = [up[1] * N[2] - up[2] * N[1], up[2] * N[0] - up[0] * N[2], up[0] * N[1] - up[1] * N[0]]
      const tl = Math.hypot(t1[0], t1[1], t1[2]) || 1
      t1 = t1.map(x => x / tl)
      const t2 = [N[1] * t1[2] - N[2] * t1[1], N[2] * t1[0] - N[0] * t1[2], N[0] * t1[1] - N[1] * t1[0]]
      const a = Math.random() * Math.PI * 2
      const r = (Number(tam) || 0.1) / 2
      const u = t1.map((x, i) => (x * Math.cos(a) + t2[i] * Math.sin(a)) * r)
      const w = t2.map((x, i) => (x * Math.cos(a) - t1[i] * Math.sin(a)) * r)
      const c = [p[0] + N[0] * 0.008, p[1] + N[1] * 0.008, p[2] + N[2] * 0.008]
      M.quads.push([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [c[0] + u[0] * i + w[0] * j, c[1] + u[1] * i + w[1] * j, c[2] + u[2] * i + w[2] * j]))
      if (M.quads.length > 80) M.quads.shift()
      const v = []
      const f = []
      for (const q of M.quads) {
        f.push([v.length, v.length + 1, v.length + 2, v.length + 3])
        v.push(...q)
      }
      M.c.mesh.geo = { v, f, ver: (M.c.mesh.geo.ver || 0) + 1 }
      return true
    }
    camEnt (L) {
      const LL = L || this.layers[0]
      return this.ents.find(e => e._alive && e._L === LL && e.c.camera && e.c.camera.main) || this.ents.find(e => e._alive && e._L === LL && e.c.camera) || null
    }
    after (s, fn) {
      this.timers.push({ at: this.t + Math.max(0, s), fn })
    }
    emit (name, target) {
      const f = n => !name || (n.p && n.p.name) === name
      if (target) {
        const t = this.find(target)
        if (t) this.fire(t, 'custom', { name }, f)
      } else this.each(e => this.fire(e, 'custom', { name }, f))
    }
    spawn (src, x, y, z) {
      let s = this.find(src)
      let molde = null
      if (!s && typeof src === 'string') {
        const a = (this.P.assets || []).find(m => m.type === 'molde' && (m.id === src || m.name === src)) || (this.P.assets || []).find(m => m.type === 'molde' && String(m.name).toLowerCase() === src.toLowerCase())
        if (a) {
          s = Object.assign(clone(a.ent), { id: a.id, name: a.name, x: 0, y: 0, z: 0, _L: this.layers[0], molde: a.id })
          molde = a
        }
      }
      if (!s) return null
      const d = clone(s)
      d.id = uid('e')
      d.active = true
      d.hide = false
      delete d.pai
      delete d.paiOsso
      if (x !== undefined && x !== null && x !== '') d.x = Number(x)
      if (y !== undefined && y !== null && y !== '') d.y = Number(y)
      if (is3(this, s) && z !== undefined && z !== null && z !== '') d.z = Number(z)
      d._L = s._L || this.layers[0]
      const e = this.make(d)
      e._src = s._src || s.id
      this.ents.push(e)
      const novos = [e]
      const tres = this.tresDe(e)
      const filhos = molde ? (molde.filhos || []) : (this.temHier ? hierDesc(this.ents, s) : [])
      if (filhos.length) {
        const H = tres ? H3 : H2
        for (const f of hierCopia(e, molde ? (molde.raizId || '') : s.id, molde ? null : H.de(s), filhos, tres)) {
          f.active = f.active !== false
          f._L = e._L
          const c = this.make(f)
          c._src = c.id
          this.ents.push(c)
          novos.push(c)
        }
        this.temHier = true
        hierPassa(novos, x => this.tresDe(x), (p, nome) => this.ossoMat(p, nome))
      }
      for (const c of novos) this.begin(c)
      return e
    }
    destroy (e) {
      if (!e || !e._alive) return
      this.fire(e, 'sair', {})
      e._alive = false
      if (e._snd) e._snd.pause()
      this.dead.push(e)
      if (this.temHier) for (const x of this.ents) if (x._alive && x.pai === e.id) this.destroy(x)
    }
    goto (id) {
      const sc = this.P.scenes.find(s => s.id === id || s.name === id)
      if (sc) this.nextScene = sc.id
      else this.err(`não achei a cena "${id}"`)
    }
    print (m, c) {
      const s = toStr(m)
      this.prints.unshift({ s, c: c || '#7ef3ff', t: 4 })
      if (this.prints.length > 12) this.prints.length = 12
      this.log(s, 'print')
    }
    shake (p, d) {
      this.cam.shake = p
      this.cam.shakeT = d
      this.cam.shakeD = Math.max(0.01, d)
    }
    setMuted (m) {
      this.muted = !!m
      for (const s of this.sounds) s.muted = this.muted
      if (this.music.el) this.music.el.muted = this.muted
      for (const a of this.music.old) a.muted = this.muted
    }
    listener (L) {
      const c = this.camEnt(L)
      if (L && L.is3D) {
        if (!c) return null
        const ry = (c.ry || 0) * Math.PI / 180
        return { p: [c.x || 0, c.y || 0, c.z || 0], right: [Math.cos(ry), 0, -Math.sin(ry)], three: true }
      }
      const cam = (L && L.cam) || this.cam
      return { p: [cam.x || 0, cam.y || 0, 0], right: [1, 0, 0], three: false }
    }
    spatial (e) {
      const a = e.c.audio
      const el = e._snd
      if (!a || !el) return
      const L = e._L || this.layers[0]
      const lis = this.listener(L)
      const three = !!(L && L.is3D)
      const far = Number(a.alcance) > 0 ? Number(a.alcance) : three ? 15 : 700
      const near = Number(a.perto) > 0 ? Math.min(far * 0.95, Number(a.perto)) : far * 0.15
      const base = clamp(a.volume === undefined ? 1 : Number(a.volume), 0, 1)
      let v = 0
      let pan = 0
      if (lis && e.active !== false) {
        const d = [(e.x || 0) - lis.p[0], (e.y || 0) - lis.p[1], three ? (e.z || 0) - lis.p[2] : 0]
        const dist = Math.hypot(d[0], d[1], d[2])
        const f = dist <= near ? 1 : dist >= far ? 0 : 1 - (dist - near) / (far - near)
        v = base * f * f
        if (dist > 1e-6) pan = clamp((d[0] * lis.right[0] + d[2] * lis.right[2]) / dist, -1, 1) * Math.min(1, dist / Math.max(near, 1e-6)) * 0.8
      }
      el.volume = clamp(v, 0, 1)
      this.audioCtx()
      if (this.actx && !el._pan && this.actx.createStereoPanner) {
        try {
          const src = this.actx.createMediaElementSource(el)
          el._pan = this.actx.createStereoPanner()
          src.connect(el._pan).connect(this.actx.destination)
          if (this.actx.state === 'suspended') this.actx.resume().catch(() => {})
        } catch (err) {
          el._pan = false
        }
      }
      if (el._pan) el._pan.pan.value = pan
    }
    audioCtx () {
      if (this.actx === undefined) {
        try {
          this.actx = window.AudioContext ? new AudioContext() : null
        } catch (err) {
          this.actx = null
        }
        if (this.actx) {
          const wake = () => {
            if (this.actx && this.actx.state === 'suspended') this.actx.resume().catch(() => {})
          }
          const evs = ['pointerdown', 'keydown', 'touchstart']
          for (const ev of evs) window.addEventListener(ev, wake, true)
          this.cleanups.push(() => {
            for (const ev of evs) window.removeEventListener(ev, wake, true)
          })
        }
      }
      return this.actx
    }
    blip (who) {
      const ac = this.audioCtx()
      if (!ac || this.muted) return
      if (ac.state === 'suspended') ac.resume().catch(() => {})
      let hs = 0
      for (const ch of String(who || '')) hs = (hs * 31 + ch.charCodeAt(0)) % 9973
      const f = who ? 240 + (hs % 13) * 26 : 520
      const t = ac.currentTime
      const o = ac.createOscillator()
      const gn = ac.createGain()
      o.type = 'square'
      o.frequency.value = f
      gn.gain.setValueAtTime(0.0001, t)
      gn.gain.exponentialRampToValueAtTime(0.045, t + 0.006)
      gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.06)
      o.connect(gn).connect(ac.destination)
      o.start(t)
      o.stop(t + 0.07)
    }
    imgSrc (x) {
      const id = this.assetId(x, 'image')
      const a = id ? this.assets.meta[id] : null
      return a && a.frames && a.frames[0] ? a.frames[0] : ''
    }
    dialogo (falas, o) {
      const op = o && typeof o === 'object' ? o : {}
      const raw = Array.isArray(falas) ? falas : String(falas === undefined || falas === null ? '' : falas).split('\n')
      const list = []
      for (const f of raw) {
        if (f && typeof f === 'object') {
          list.push({ quem: String(f.quem || f.nome || f.who || ''), txt: String(f.texto || f.text || ''), ret: f.retrato || f.imagem || '', esc: Array.isArray(f.escolhas || f.choices) ? (f.escolhas || f.choices).map(String) : null })
          continue
        }
        const ln = String(f === undefined || f === null ? '' : f).trim()
        if (!ln) continue
        if ((ln[0] === '>' || ln[0] === '?') && list.length) {
          list[list.length - 1].esc = ln.slice(1).split('|').map(x => x.trim()).filter(Boolean)
          continue
        }
        const m = /^([^:\n]{1,24}):\s+(.+)$/.exec(ln)
        if (m && !/^(https?|www)$/i.test(m[1].trim())) list.push({ quem: m[1].trim(), txt: m[2], ret: '', esc: null })
        else list.push({ quem: '', txt: ln, ret: '', esc: null })
      }
      const esc = op.escolhas || op.choices
      if (Array.isArray(esc) && list.length) list[list.length - 1].esc = esc.map(String)
      if (this.dlg) this.dlgClose(0, '')
      if (!list.length || !this.uiRoot) return Promise.resolve({ escolha: 0, texto: '' })
      return new Promise(res => {
        this.dlg = { list, i: 0, op, res, lock: op.travar !== false && op.lock !== false, keys: Object.assign({}, this.keys) }
        if (this.dlg.lock) {
          this.keys = {}
          this.pressedNow = {}
          if (this.locked()) this.lockMouse(false)
        }
        this.dlgShow()
      })
    }
    dlgShow () {
      const D = this.dlg
      if (!D) return
      const L = D.list[D.i]
      if (!D.el) {
        const el = document.createElement('div')
        el.className = 'rune-dlg' + (D.op.classe ? ' ' + String(D.op.classe) : '')
        el.innerHTML = '<div class="rd-box"><img class="rd-ret" alt=""><div class="rd-col"><div class="rd-nome"></div><div class="rd-txt"></div><div class="rd-esc"></div></div><div class="rd-seta">▼</div></div>'
        el.addEventListener('pointerdown', ev => {
          ev.stopPropagation()
          const b = ev.target && ev.target.closest ? ev.target.closest('.rd-op') : null
          if (b && this.dlg && this.dlg.done) {
            this.dlg.sel = Number(b.dataset.i) || 0
            this.dlgPaint()
          }
          this.dlgNext()
        })
        this.uiRoot.append(el)
        D.el = el
        D.ret = el.querySelector('.rd-ret')
        D.nome = el.querySelector('.rd-nome')
        D.txt = el.querySelector('.rd-txt')
        D.escEl = el.querySelector('.rd-esc')
        D.seta = el.querySelector('.rd-seta')
      }
      D.nome.textContent = L.quem
      D.nome.hidden = !L.quem
      const rid = L.ret || (D.op.retratos !== false && L.quem ? L.quem : '')
      const src = rid ? this.imgSrc(rid) : ''
      D.ret.hidden = !src
      if (src) D.ret.src = src
      D.txt.textContent = ''
      D.escEl.innerHTML = ''
      D.escEl.hidden = true
      D.seta.hidden = true
      D.shown = 0
      D.acc = 0
      D.sel = 0
      D.done = false
      D.wait = 0
    }
    dlgStep (dt) {
      const D = this.dlg
      if (!D) return
      if (D.done) {
        const au = Number(D.op.auto) || 0
        if (au > 0 && !(D.list[D.i].esc && D.list[D.i].esc.length)) {
          D.wait += dt
          if (D.wait >= au) this.dlgNext()
        }
        return
      }
      const L = D.list[D.i]
      const vel = Number(D.op.velocidade || D.op.speed) || 40
      D.acc += dt * vel
      const n = Math.min(L.txt.length, Math.floor(D.acc))
      if (n <= D.shown) return
      const novo = L.txt.slice(D.shown, n)
      D.shown = n
      D.txt.textContent = L.txt.slice(0, n)
      if (D.op.som !== false && /\S/.test(novo) && this.t - (D.blipT === undefined ? -1 : D.blipT) > 0.055) {
        D.blipT = this.t
        if (typeof D.op.som === 'string') this.sound(D.op.som, 0.5)
        else this.blip(L.quem)
      }
      if (n >= L.txt.length) this.dlgDone()
    }
    dlgDone () {
      const D = this.dlg
      if (!D) return
      const L = D.list[D.i]
      D.done = true
      D.shown = L.txt.length
      D.txt.textContent = L.txt
      if (L.esc && L.esc.length) {
        D.escEl.hidden = false
        D.escEl.innerHTML = ''
        L.esc.forEach((t, i) => {
          const b = document.createElement('div')
          b.className = 'rd-op'
          b.dataset.i = String(i)
          b.textContent = t
          D.escEl.append(b)
        })
        this.dlgPaint()
      } else D.seta.hidden = false
    }
    dlgPaint () {
      const D = this.dlg
      if (!D || !D.escEl) return
      Array.from(D.escEl.children).forEach((b, i) => b.classList.toggle('on', i === D.sel))
    }
    dlgNext () {
      const D = this.dlg
      if (!D) return
      if (!D.done) {
        this.dlgDone()
        return
      }
      const L = D.list[D.i]
      if (L.esc && L.esc.length) {
        this.dlgClose(D.sel + 1, L.esc[D.sel])
        return
      }
      D.i++
      if (D.i >= D.list.length) this.dlgClose(0, '')
      else this.dlgShow()
    }
    dlgClose (n, t) {
      const D = this.dlg
      if (!D) return
      this.dlg = null
      if (D.el) D.el.remove()
      if (D.lock) {
        this.keys = {}
        this.pressedNow = {}
      }
      D.res({ escolha: n || 0, texto: t || '' })
    }
    dlgKey (k) {
      const D = this.dlg
      if (!D) return
      const L = D.list[D.i]
      const m = L.esc ? L.esc.length : 0
      if (D.done && m) {
        if (['ArrowUp', 'ArrowLeft', 'W', 'A'].includes(k)) {
          D.sel = (D.sel + m - 1) % m
          this.dlgPaint()
          if (D.op.som !== false) this.blip('')
          return
        }
        if (['ArrowDown', 'ArrowRight', 'S', 'D'].includes(k)) {
          D.sel = (D.sel + 1) % m
          this.dlgPaint()
          if (D.op.som !== false) this.blip('')
          return
        }
      }
      if (k === 'X' && !D.done) this.dlgDone()
      else if (['Space', 'Enter', 'NumpadEnter', 'Z', 'E'].includes(k)) this.dlgNext()
    }
    dbgToggle (on) {
      const v = on === undefined ? !this.dbgEl : !!on
      if (!v) {
        if (this.dbgEl) this.dbgEl.remove()
        this.dbgEl = null
        return
      }
      if (this.dbgEl || !this.uiRoot) return
      const el = document.createElement('div')
      el.className = 'rune-dbg'
      el.textContent = 'FPS …'
      this.uiRoot.append(el)
      this.dbgEl = el
      this.dbgAcc = { n: 0, t: 0 }
    }
    dbgTick () {
      const A = this.dbgAcc
      A.n++
      A.t += this.rdt || 0
      if (A.t < 0.5) return
      const fps = A.n / A.t
      A.n = 0
      A.t = 0
      const live = this.ents.filter(e => e._alive)
      const fis = live.filter(e => e.c.body && e.active !== false).length
      const pts = live.reduce((q, e) => q + (e._pt && e._pt.list ? e._pt.list.length : 0), 0)
      const sons = this.sounds.filter(x => !x.paused && !x.ended).length
      this.dbgEl.textContent = `FPS ${Math.round(fps)} · objetos ${live.length} · física ${fis} · partículas ${pts} · sons ${sons} · ${this.scene.name} · ${this.t.toFixed(1)}s`
    }
    moveAll (dt) {
      for (const e of this.ents) {
        const m = e.c.movimento
        if (!m || !e._alive || e.active === false || m.on === false) continue
        const three = is3(this, e)
        const st = e._mvt || (e._mvt = { t: 0, off: 0, a0: getAlpha(e), x0: e.x || 0, y0: e.y || 0, z0: e.z || 0, ang: 0 })
        st.t += dt
        const v = Number(m.vel) || 0
        const d = Number(m.dist) || 0
        const u = three ? 1 : 60
        const tipo = m.tipo || 'oscilar'
        if (tipo === 'oscilar' || tipo === 'flutuar') {
          const ax = tipo === 'flutuar' ? 'y' : m.eixo || 'x'
          const amp = d > 0 ? d : tipo === 'flutuar' ? 0.25 * u : u
          const hz = v > 0 ? v : tipo === 'flutuar' ? 0.35 : 0.5
          const off = Math.sin(st.t * hz * Math.PI * 2) * amp
          e[ax] = (e[ax] || 0) + off - st.off
          st.off = off
          if (tipo === 'flutuar' && three) e.ry = ((e.ry || 0) + dt * 30) % 360
        } else if (tipo === 'girar') {
          const ax = three ? 'r' + (m.eixo || 'y') : 'rz'
          e[ax] = ((e[ax] || 0) + (v > 0 ? v : 0.5) * 360 * dt) % 360
        } else if (tipo === 'bala') {
          const sp = v > 0 ? v : three ? 10 : 500
          if (three) {
            const ry = (e.ry || 0) * Math.PI / 180
            const rx = (e.rx || 0) * Math.PI / 180
            e.x = (e.x || 0) - Math.sin(ry) * Math.cos(rx) * sp * dt
            e.y = (e.y || 0) + Math.sin(rx) * sp * dt
            e.z = (e.z || 0) - Math.cos(ry) * Math.cos(rx) * sp * dt
          } else {
            const a = (e.rz || 0) * Math.PI / 180
            e.x = (e.x || 0) + Math.cos(a) * sp * dt
            e.y = (e.y || 0) + Math.sin(a) * sp * dt
          }
        } else if (tipo === 'seguir') {
          const alvo = m.alvo ? this.find(m.alvo) : null
          if (alvo && alvo !== e) {
            const dx = (alvo.x || 0) - (e.x || 0)
            const dy = (alvo.y || 0) - (e.y || 0)
            const dz = three ? (alvo.z || 0) - (e.z || 0) : 0
            const ln = Math.hypot(dx, three ? 0 : dy, dz)
            const stop = d > 0 ? d : three ? 1.2 : 50
            const step = Math.min((v > 0 ? v : three ? 3 : 180) * dt, Math.max(0, ln - stop))
            if (ln > 1e-6 && step > 0) {
              e.x = (e.x || 0) + dx / ln * step
              if (three) e.z = (e.z || 0) + dz / ln * step
              else e.y = (e.y || 0) + dy / ln * step
            }
            if (three && ln > 1e-6) e.ry = Math.atan2(-dx, -dz) * 180 / Math.PI
          }
        } else if (tipo === 'orbitar') {
          const alvo = m.alvo ? this.find(m.alvo) : null
          const cx = alvo ? alvo.x || 0 : st.x0
          const cy = alvo ? alvo.y || 0 : st.y0
          const cz = alvo ? alvo.z || 0 : st.z0
          const r = d > 0 ? d : three ? 2 : 120
          st.ang += (v > 0 ? v : 0.25) * Math.PI * 2 * dt
          e.x = cx + Math.cos(st.ang) * r
          if (three) e.z = cz + Math.sin(st.ang) * r
          else e.y = cy + Math.sin(st.ang) * r
        } else if (tipo === 'piscar') {
          setAlpha(e, Math.sin(st.t * (v > 0 ? v : 4) * Math.PI * 2) >= 0 ? st.a0 : st.a0 * 0.15)
        } else if (tipo === 'sumir') {
          const dur = v > 0 ? v : 1
          setAlpha(e, st.a0 * Math.max(0, 1 - st.t / dur))
          if (st.t >= dur) this.destroy(e)
        }
        const vida = Number(m.vida) || 0
        if (vida > 0 && st.t >= vida && e._alive) this.destroy(e)
      }
    }
    audioAll () {
      for (const e of this.ents) {
        if (!e._snd || !e.c.audio || !e.c.audio.espacial) continue
        if (!e._alive || e._snd.ended) {
          if (!e._alive && e._snd) e._snd.pause()
          continue
        }
        this.spatial(e)
      }
    }
    sfxCtx () {
      if (!this.actx && typeof AudioContext !== 'undefined') {
        try {
          this.actx = new AudioContext()
        } catch (err) {
          this.actx = null
        }
      }
      const A = this.actx
      if (A && (!this.sfxOut || this.sfxOut.context !== A)) {
        this.sfxOut = A.createGain()
        this.sfxOut.gain.value = this.volEfeitos === undefined ? 1 : this.volEfeitos
        this.sfxOut.connect(A.destination)
        this.sfxBuf = new Map()
      }
      if (A && A.state === 'suspended') A.resume().catch(() => {})
      return A
    }
    sfxPrepara (id) {
      const A = this.sfxCtx()
      const src = this.assets.audio[id]
      if (!A || !src || this.sfxBuf.has(id)) return
      this.sfxBuf.set(id, null)
      let bytes = null
      try {
        const i = src.indexOf(',')
        if (src.startsWith('data:') && i > 0) {
          const b = atob(src.slice(i + 1))
          bytes = new Uint8Array(b.length)
          let k = 0
          while (k < b.length) {
            bytes[k] = b.charCodeAt(k)
            k++
          }
        }
      } catch (err) {
        bytes = null
      }
      const usa = buf => A.decodeAudioData(buf).then(d => {
        if (this.sfxBuf) this.sfxBuf.set(id, d)
      }).catch(() => {})
      if (bytes) usa(bytes.buffer)
      else if (typeof fetch !== 'undefined') fetch(src).then(r => r.arrayBuffer()).then(usa).catch(() => {})
    }
    sound (id, vol, loop, gap) {
      const aid = this.assets.audio[id] ? id : this.assetId(id, 'audio')
      const src = this.assets.audio[aid]
      if (!src) return null
      const agora = typeof performance !== 'undefined' ? performance.now() : Date.now()
      if (!this.ultSom) this.ultSom = new Map()
      const minimo = gap === undefined ? 30 : Number(gap) || 0
      if (!loop && minimo > 0 && agora - (this.ultSom.get(aid) || -1e9) < minimo) return null
      this.ultSom.set(aid, agora)
      if (!loop && !this.muted) {
        const A = this.sfxCtx()
        const buf = A && this.sfxBuf ? this.sfxBuf.get(aid) : null
        if (buf) {
          const s = A.createBufferSource()
          const gn = A.createGain()
          gn.gain.value = clamp(vol === undefined ? 1 : vol, 0, 4)
          s.buffer = buf
          s.connect(gn)
          gn.connect(this.sfxOut)
          s.start()
          const h = {
            ended: false,
            pause: () => {
              try {
                s.stop()
              } catch (err) {
                h.ended = true
              }
            }
          }
          s.onended = () => {
            h.ended = true
          }
          return h
        }
        if (A) this.sfxPrepara(aid)
      }
      const a = new Audio(src)
      a.volume = clamp((vol === undefined ? 1 : vol) * (loop ? 1 : (this.volEfeitos === undefined ? 1 : this.volEfeitos)), 0, 1)
      a.loop = !!loop
      a.muted = this.muted
      const p = a.play()
      if (p && p.catch) p.catch(() => {})
      this.sounds = this.sounds.filter(s => !s.ended)
      this.sounds.push(a)
      return a
    }
    playMusic (id, o) {
      const opt = o && typeof o === 'object' ? o : { volume: o }
      const aid = this.assets.audio[id] ? id : this.assetId(id, 'audio')
      const src = this.assets.audio[aid]
      if (!src) return false
      const base = clamp(opt.volume === undefined || opt.volume === null ? 0.8 : Number(opt.volume) || 0, 0, 1)
      const vol = base * (this.volMusica === undefined ? 1 : this.volMusica)
      const fade = Math.max(0.01, opt.fade === undefined ? 1 : Number(opt.fade) || 0.01)
      const restart = !!(opt.reiniciar || opt.restart)
      const resume = !!(opt.continuar || opt.resume)
      const m = this.music
      if (m.id === aid && m.el && !restart) {
        m.el._target = vol
        m.el._base = base
        m.el._fade = fade
        return true
      }
      if (m.el) this.fadeOut(m.el, fade)
      let a = resume && !restart ? m.keep.get(aid) : null
      if (a && a.ended) a = null
      if (a) {
        m.old = m.old.filter(x => x !== a)
        a._target = vol
        a._fade = fade
        a.muted = this.muted
        const p = a.play()
        if (p && p.catch) p.catch(() => {})
        m.el = a
        m.id = aid
        return true
      }
      a = new Audio(src)
      const loopAt = opt.voltarEm !== undefined ? opt.voltarEm : opt.loopFrom
      const then = opt.aoTerminar || opt.onEnd
      a.preload = 'auto'
      a.loop = opt.loop !== false && loopAt === undefined && !then
      a.volume = 0
      a.muted = this.muted
      a._target = vol
      a._fade = fade
      const st = Number(opt.inicio || opt.from || 0)
      if (st > 0) {
        const seek = () => {
          try {
            a.currentTime = st
          } catch (err) {
            a._seekErr = true
          }
        }
        a.addEventListener('loadedmetadata', seek, { once: true })
        seek()
      }
      a.addEventListener('ended', () => {
        if (this.music.el !== a || !this.alive) return
        if (loopAt !== undefined) {
          a.currentTime = Number(loopAt) || 0
          const p = a.play()
          if (p && p.catch) p.catch(() => {})
        } else if (then) {
          try {
            then()
          } catch (err) {
            this.err('música: ' + err.message)
          }
        }
      })
      const p = a.play()
      if (p && p.catch) p.catch(() => {})
      if (resume) m.keep.set(aid, a)
      else m.keep.delete(aid)
      m.el = a
      m.id = aid
      return true
    }
    fadeOut (a, fade) {
      a._fade = Math.max(0.01, fade === undefined ? 1 : Number(fade) || 0.01)
      a._v0 = Math.max(0.01, a.volume)
      if (!this.music.old.includes(a)) this.music.old.push(a)
    }
    stopMusic (fade) {
      const m = this.music
      if (m.el) this.fadeOut(m.el, fade)
      m.el = null
      m.id = null
    }
    stopAll () {
      for (const s of this.sounds) s.pause()
      this.sounds = []
      this.stopMusic(1)
    }
    save () {
      try {
        localStorage.setItem('rune:' + this.P.id, JSON.stringify(this.globals))
      } catch (err) {
        this.err('não deu pra salvar o jogo')
      }
    }
    load () {
      try {
        const s = localStorage.getItem('rune:' + this.P.id)
        if (!s) return false
        Object.assign(this.globals, JSON.parse(s))
        return true
      } catch (err) {
        return false
      }
    }
    tween (e, props, dur, ease, done) {
      if (!e) return
      const from = {}
      for (const k of Object.keys(props)) from[k] = k === 'alpha' ? getAlpha(e) : Number(e[k]) || 0
      this.tweens = this.tweens.filter(t => !(t.e === e && Object.keys(props).some(k => k in t.to)))
      this.tweens.push({ e, from, to: props, dur: Math.max(0.0001, Number(dur) || 0), t: 0, ease: EASE[ease] || EASE.suave, done })
    }
    box (e) {
      const B = hitBox(e, is3(this, e), this.assets, this.globals)
      B._ex = e.x || 0
      B._ey = e.y || 0
      B._ez = e.z || 0
      return B
    }
    overlap (a, b, eps) {
      const A = this.box(a)
      const B = this.box(b)
      const k = eps || 0
      if (a._L !== b._L) return false
      for (const ax of is3(this, a) ? ['x', 'y', 'z'] : ['x', 'y']) if (A[ax][1] + k <= B[ax][0] || B[ax][1] + k <= A[ax][0]) return false
      return true
    }
    liberarRigidez () {
      for (const mundo of this.mundosRigidos?.values() || []) mundo.liberar()
      this.mundosRigidos = null
    }
    liberarCardumesGPU () {
      for (const cardume of this.cardumesGPU?.values() || []) cardume.liberar()
      this.cardumesGPU = null
    }
    passoCardume (e, dt) {
      const c = e.c.cardume
      const st = e._cd || (e._cd = cardumeState())
      const meio = cardumeMeio(e, this.ents, this.assets)
      let gpu = this.cardumesGPU?.get(e)
      const estado = RUNE_WEBGPU.estado
      const usarGPU = this.r3?.backend === 'webgpu' && estado && c.on !== false && !c.modelo && Number(c.quantidade) > 200
      if (!usarGPU) {
        gpu?.liberar()
        this.cardumesGPU?.delete(e)
        return cardumeStep(e, st, dt, meio)
      }
      if (gpu?.encerrado) return cardumeStep(e, st, dt, meio)
      cardumeStep(e, st, 0, meio, RUNE_CARDUME_MAX)
      st.t += dt
      if (st.susto && st.susto.ate <= st.t) st.susto = null
      if (st.comida && st.comida.ate <= st.t) st.comida = null
      try {
        if (!gpu) {
          if (!this.cardumesGPU) this.cardumesGPU = new Map()
          gpu = new RuneCardumeGPU(estado.device)
          this.cardumesGPU.set(e, gpu)
        }
        gpu.passo(e, st, dt, meio)
      } catch (err) {
        gpu?.liberar()
        st.t -= dt
        cardumeStep(e, st, dt, meio)
      }
    }
    passoRigidez (dt) {
      const tem = e => e._alive && e.active !== false && e.c.rigido3d && e.c.rigido3d.on !== false
      if (!this.mundosRigidos && !this.ents.some(tem)) return
      const api = RIGIDEZ_RUNE.api
      if (!api) {
        RIGIDEZ_RUNE.carregar()
        return
      }
      if (!this.mundosRigidos) this.mundosRigidos = new Map()
      for (const [L, mundo] of this.mundosRigidos) {
        if (!this.layers.includes(L)) {
          mundo.liberar()
          this.mundosRigidos.delete(L)
        }
      }
      for (const L of this.layers) {
        if (!L.is3D) continue
        const ents = this.ents.filter(e => e._L === L)
        let mundo = this.mundosRigidos.get(L)
        if (!mundo && ents.some(tem)) {
          mundo = new FisicaRigida3D(api, Number(L.scene.gravity ?? 20))
          this.mundosRigidos.set(L, mundo)
        }
        if (mundo) mundo.atualizar(ents, dt)
      }
    }
    physics (dt) {
      const now = new Set()
      for (const L of this.layers) this.physicsL(L, dt, now)
      this.contacts = now
    }
    meshHit (C, t, c, r, k) {
      const T = C.T
      const bb = t * 9
      const q = closestTri(T, bb, c)
      const dx = c[0] - q[0]
      const dy = c[1] - q[1]
      const dz = c[2] - q[2]
      const dist = Math.hypot(dx, dy, dz)
      if (!(dist < r)) return null
      let fx = C.N[t * 3]
      let fy = C.N[t * 3 + 1]
      let fz = C.N[t * 3 + 2]
      let sd = (c[0] - T[bb]) * fx + (c[1] - T[bb + 1]) * fy + (c[2] - T[bb + 2]) * fz
      if (sd < 0) {
        fx = -fx
        fy = -fy
        fz = -fz
        sd = -sd
      }
      const g = q[3]
      const F = C.F
      const f = t * 3
      if (g && (g === 4 ? F[f] : g === 6 ? F[f + 1] : g === 5 ? F[f + 2] : C.VS[f + g - 1])) return null
      const flat = !g || dist < 1e-6
      let n = flat ? [fx, fy, fz] : [dx / dist, dy / dist, dz / dist]
      const pen = flat ? r - sd : r - dist
      if (!(pen > 0)) return null
      if (k > 0 && n[1] > 0.55) {
        const hl = Math.hypot(n[0], n[2])
        if (hl < 0.3) return null
        n = [n[0] / hl, 0, n[2] / hl]
      }
      return [n, pen, fy]
    }
    meshOffs (e, A, r) {
      const cx = (A.x[0] + A.x[1]) / 2 - (A._ex === undefined ? e.x || 0 : A._ex)
      const cz = (A.z[0] + A.z[1]) / 2 - (A._ez === undefined ? e.z || 0 : A._ez)
      const ey = A._ey === undefined ? e.y || 0 : A._ey
      const y0 = A.y[0] + r - ey
      const y1 = Math.max(y0, A.y[1] - r - ey)
      return [[cx, y0, cz], [cx, (y0 + y1) / 2, cz], [cx, y1, cz]]
    }
    meshCross (meshes, p0, p1, offs) {
      if (Math.abs(p1[0] - p0[0]) + Math.abs(p1[1] - p0[1]) + Math.abs(p1[2] - p0[2]) < 1e-9) return false
      for (const s of meshes) {
        const C = meshCollider(s, this.assets)
        if (!C) continue
        const T = C.T
        for (const o of offs) {
          const a = [p0[0] + o[0], p0[1] + o[1], p0[2] + o[2]]
          const d = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]]
          const cand = nearTris(C, [Math.min(a[0], a[0] + d[0]), Math.min(a[1], a[1] + d[1]), Math.min(a[2], a[2] + d[2])], [Math.max(a[0], a[0] + d[0]), Math.max(a[1], a[1] + d[1]), Math.max(a[2], a[2] + d[2])])
          for (const t of cand) {
            const b = t * 9
            const e1 = [T[b + 3] - T[b], T[b + 4] - T[b + 1], T[b + 5] - T[b + 2]]
            const e2 = [T[b + 6] - T[b], T[b + 7] - T[b + 1], T[b + 8] - T[b + 2]]
            const pv = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]]
            const det = e1[0] * pv[0] + e1[1] * pv[1] + e1[2] * pv[2]
            if (Math.abs(det) < 1e-14) continue
            const inv = 1 / det
            const tv = [a[0] - T[b], a[1] - T[b + 1], a[2] - T[b + 2]]
            const u = (tv[0] * pv[0] + tv[1] * pv[1] + tv[2] * pv[2]) * inv
            if (u < -1e-7 || u > 1 + 1e-7) continue
            const qv = [tv[1] * e1[2] - tv[2] * e1[1], tv[2] * e1[0] - tv[0] * e1[2], tv[0] * e1[1] - tv[1] * e1[0]]
            const v = (d[0] * qv[0] + d[1] * qv[1] + d[2] * qv[2]) * inv
            if (v < -1e-7 || u + v > 1 + 1e-7) continue
            const tt = (e2[0] * qv[0] + e2[1] * qv[1] + e2[2] * qv[2]) * inv
            if (tt > 1e-7 && tt < 1 - 1e-7) return true
          }
        }
      }
      return false
    }
    meshFree (C, cand, c, r) {
      for (const t of cand) {
        const h = this.meshHit(C, t, c, r, 0)
        if (h && h[0][1] <= 0.55 && h[1] > 0.02) return false
      }
      return true
    }
    meshPush (e, b, C, wasG) {
      const stepH = 0.45
      let stepped = false
      let it = 0
      while (it < 4) {
        it++
        const A = this.box(e)
        const cx = (A.x[0] + A.x[1]) / 2
        const cz = (A.z[0] + A.z[1]) / 2
        const r = Math.max(0.05, Math.min(A.x[1] - A.x[0], A.z[1] - A.z[0]) / 2)
        const y0 = A.y[0] + r
        const y1 = Math.max(y0, A.y[1] - r)
        const ns = Math.max(2, Math.ceil((y1 - y0) / r) + 1)
        const cand = nearTris(C, [cx - r, A.y[0] - 0.05, cz - r], [cx + r, A.y[1] + 0.05, cz + r])
        if (!cand.size) return
        let moved = false
        let k = 0
        while (k < ns) {
          const cy = y0 + (y1 - y0) * k / (ns - 1)
          const c = [cx + (e.x - A._ex), cy + (e.y - A._ey), cz + (e.z - A._ez)]
          for (const t of cand) {
            const h = this.meshHit(C, t, c, r, k)
            if (!h) continue
            const n = h[0]
            const pen = h[1]
            if (n[1] > 0.55) {
              const lift = pen / n[1]
              e.y += lift
              c[1] += lift
              e._ground = true
              if (b && b.vy < 0) b.vy = 0
            } else if (n[1] < -0.55) {
              e.y += n[1] * pen
              c[1] += n[1] * pen
              if (b && b.vy > 0) b.vy = 0
            } else {
              const T = C.T
              const bb = t * 9
              const top = Math.max(T[bb + 1], T[bb + 4], T[bb + 7])
              const feet = A.y[0] + (e.y - A._ey)
              const up = top - feet
              if (k === 0 && !stepped && Math.abs(h[2]) <= 0.55 && up > 0.01 && up <= stepH && (wasG || e._ground) && this.meshFree(C, cand, [c[0], c[1] + up + 0.01, c[2]], r * 0.92)) {
                e.y += up + 0.01
                c[1] += up + 0.01
                e._eyeOff = clamp((e._eyeOff || 0) - up - 0.01, -0.6, 0.6)
                stepped = true
                e._ground = true
                if (b && b.vy < 0) b.vy = 0
              } else {
                const hl = Math.hypot(n[0], n[2])
                if (hl < 1e-6) continue
                const hx = n[0] / hl
                const hz = n[2] / hl
                e.x += hx * pen
                e.z += hz * pen
                c[0] += hx * pen
                c[2] += hz * pen
                if (b) {
                  const vn = (b.vx || 0) * hx + (b.vz || 0) * hz
                  if (vn < 0) {
                    b.vx -= vn * hx
                    b.vz -= vn * hz
                  }
                }
              }
            }
            moved = true
          }
          k++
        }
        if (!moved) return
      }
     }
    physicsL (L, dt, now) {
      const bodies = this.ents.filter(e => e._alive && e._L === L && e.active !== false && (e.c.body || e.solido === true))
      if (!bodies.length) return
      const g = L.scene.gravity || 0
      const solidsAll = bodies.filter(e => (e.solido === true || (e.c.body && e.c.body.kind === 'static')) && !(e.c.mesh && e.c.mesh.colisao === 'nenhuma'))
      const meshes = L.is3D ? solidsAll.filter(isMeshCol) : []
      const solids = meshes.length ? solidsAll.filter(e => !meshes.includes(e)) : solidsAll
      const axes = L.is3D ? ['x', 'y', 'z'] : ['x', 'y']
      const stopV = L.is3D ? 0.6 : 40
      const tol = L.is3D ? 1e-4 : 0.01
      const deep = (A, B) => axes.map(ax => Math.min(A[ax][1] - B[ax][0], B[ax][1] - A[ax][0]))
      const push = (e, ax, v, b, d) => {
        for (const s of solids) {
          if (s === e || !this.overlap(e, s)) continue
          const A = this.box(e)
          const B = this.box(s)
          const pen = v > 0 ? A[ax][1] - B[ax][0] : B[ax][1] - A[ax][0]
          if (pen > Math.abs(d) + tol) continue
          if (deep(A, B).some((x, k) => axes[k] !== ax && x <= tol)) continue
          if (v > 0) e[ax] -= pen
          else e[ax] += pen
          if (ax === 'y' && (L.is3D ? v < 0 : v > 0)) e._ground = true
          if (b) b['v' + ax] = Math.abs(v) < stopV ? 0 : -v * (b.bounce || 0)
        }
      }
      const unstick = (e, b) => {
        for (const s of solids) {
          if (s === e || !this.overlap(e, s)) continue
          const A = this.box(e)
          const B = this.box(s)
          const dp = deep(A, B)
          let k = 0
          dp.forEach((x, i) => {
            if (x < dp[k]) k = i
          })
          if (dp[k] <= 0) continue
          const ax = axes[k]
          const up = A[ax][1] - B[ax][0] > B[ax][1] - A[ax][0]
          e[ax] += up ? B[ax][1] - A[ax][0] : -(A[ax][1] - B[ax][0])
          if (ax === 'y' && (L.is3D ? up : !up)) {
            e._ground = true
            if (b && (L.is3D ? b.vy < 0 : b.vy > 0)) b.vy = 0
          }
        }
      }
      for (const e of bodies) {
        if (L.is3D && e.c.rigido3d && e.c.rigido3d.on !== false) continue
        const b = e.c.body
        if (b && b.kind === 'dyn') {
          if (b.gravity && !e._escada) b.vy = (b.vy || 0) + (L.is3D ? -g : g) * dt
          const wasG = e._ground
          e._ground = false
          unstick(e, b)
          if (meshes.length) {
            const A0 = this.box(e)
            const r0 = Math.max(0.05, Math.min(A0.x[1] - A0.x[0], A0.z[1] - A0.z[0]) / 2)
            const offs = this.meshOffs(e, A0, r0)
            const mv = Math.max(Math.abs(b.vx || 0), Math.abs(b.vy || 0), Math.abs(b.vz || 0)) * dt
            const steps = Math.max(1, Math.min(12, Math.ceil(mv / (r0 * 0.7))))
            let k = 0
            while (k < steps) {
              k++
              const ox = e.x || 0
              const oy = e.y || 0
              const oz = e.z || 0
              const want = Math.hypot(b.vx || 0, b.vz || 0) * dt / steps
              const rise = Math.max(0, (b.vy || 0) * dt / steps)
              for (const ax of axes) {
                const v = b['v' + ax] || 0
                if (!v) continue
                e[ax] = (e[ax] || 0) + v * dt / steps
                push(e, ax, v, b, v * dt / steps)
              }
              for (const s of meshes) {
                const C = meshCollider(s, this.assets)
                if (C) this.meshPush(e, b, C, wasG)
              }
              const bad = !isFinite(e.x + e.y + e.z) || Math.hypot(e.x - ox, e.z - oz) > want + r0 + 0.02 || e.y - oy > rise + 0.55
              if (bad || this.meshCross(meshes, [ox, oy, oz], [e.x, e.y, e.z], offs)) {
                const ny = e.y
                e.x = ox
                e.z = oz
                b.vx = 0
                b.vz = 0
                if (bad || !isFinite(ny) || this.meshCross(meshes, [ox, oy, oz], [ox, ny, oz], offs)) e.y = oy
                else e.y = ny
              }
            }
          } else {
            for (const ax of axes) {
              const v = b['v' + ax] || 0
              if (!v) continue
              e[ax] = (e[ax] || 0) + v * dt
              push(e, ax, v, b, v * dt)
            }
          }
          if (L.is3D && wasG && !e._ground && (b.vy || 0) <= 0 && b.gravity) {
            const A1 = this.box(e)
            const r1 = Math.max(0.05, Math.min(A1.x[1] - A1.x[0], A1.z[1] - A1.z[0]) / 2)
            const D = 0.45 + Math.hypot(b.vx || 0, b.vz || 0) * dt * 1.5
            const n = Math.max(1, Math.ceil(D / (r1 * 0.6)))
            const sx = e.x
            const sy = e.y
            const sz = e.z
            const svx = b.vx
            const svz = b.vz
            let j = 0
            while (j < n && !e._ground) {
              j++
              e.y -= D / n
              push(e, 'y', -0.01, b, -D / n)
              for (const s of meshes) {
                const C = meshCollider(s, this.assets)
                if (C) this.meshPush(e, b, C, true)
              }
            }
            if (!e._ground || !isFinite(e.x + e.y + e.z) || Math.hypot(e.x - sx, e.z - sz) > Math.min(0.1, r1 * 0.3) || this.meshCross(meshes, [sx, sy, sz], [e.x, e.y, e.z], this.meshOffs(e, A1, r1))) {
              e.x = sx
              e.y = sy
              e.z = sz
              b.vx = svx
              b.vz = svz
              e._ground = false
            } else {
              if (b.vy < 0) b.vy = 0
              e._eyeOff = clamp((e._eyeOff || 0) + sy - e.y, -0.6, 0.6)
            }
          }
        } else if (e.solido === true && e._pp) {
          const dl = axes.map((ax, k) => (e[ax] || 0) - e._pp[k])
          if (dl.some(x => x !== 0)) {
            e._mv = true
            e._ground = false
            axes.forEach((ax, k) => {
              e[ax] = e._pp[k]
            })
            axes.forEach((ax, k) => {
              if (!dl[k]) return
              e[ax] = e._pp[k] + dl[k]
              push(e, ax, dl[k], null, dl[k])
            })
          }
        }
      }
      for (const e of bodies) if (e.solido === true) e._pp = axes.map(ax => e[ax] || 0)
      const inert = e => !e._mv && (!e.c.body || e.c.body.kind === 'static')
      const eps = L.is3D ? 0.02 : 1
      let i = 0
      while (i < bodies.length) {
        let j = i + 1
        while (j < bodies.length) {
          const a = bodies[i]
          const b = bodies[j]
          if (!(inert(a) && inert(b)) && this.overlap(a, b, eps)) {
            const key = a.id < b.id ? a.id + '|' + b.id : b.id + '|' + a.id
            now.add(key)
            if (!this.contacts.has(key)) {
              this.fire(a, 'collide', { other: b }, n => !(n.p && n.p.tag) || n.p.tag === b.tag || n.p.tag === b.name)
              this.fire(b, 'collide', { other: a }, n => !(n.p && n.p.tag) || n.p.tag === a.tag || n.p.tag === a.name)
            }
          }
          j++
        }
        i++
      }
    }
    frame (now) {
      if (!this.alive) return
      this.raf = requestAnimationFrame(t => this.frame(t))
      if (this.loading) {
        this.last = now
        return
      }
      const perfilQuadro = this.r3?.perfilAtivo
      const perfilInicio = perfilQuadro ? performance.now() : 0
      let dt = (now - this.last) / 1000
      this.last = now
      if (!(dt > 0)) dt = 0
      this.rdt = dt
      if (this.dbgEl) this.dbgTick()
      if (this.telasOn) this.telasTick(now)
      if (this.htmlTex && this.htmlTex.size) for (const t of this.htmlTex.values()) this.htmlTexTick(t, now)
      dt = Math.min(dt, 0.05)
      if (this.paused) dt = 0
      this.dt = dt
      this.t += dt
      if (dt > 0 && this.congelado) {
        this.pollPads(dt)
        this.modCall('tick', dt)
        this.musicVolNow += (this.musicVol - this.musicVolNow) * Math.min(1, dt * 4)
      } else if (dt > 0) {
        this.pollPads(dt)
        const due = this.timers.filter(t => t.at <= this.t)
        if (due.length) {
          this.timers = this.timers.filter(t => t.at > this.t)
          for (const t of due) t.fn()
        }
        for (const e of this.ents.slice()) {
          if (!e._alive || e.active === false) continue
          e._t += dt
          if (e._vm || e._sc || e._cs) this.fire(e, 'tick', { dt })
          if (e._vm && e._vm.g.ev.every) {
            for (const n of e._vm.g.ev.every) {
              const st = e._vm.every[n.id] || (e._vm.every[n.id] = { t: 0 })
              st.t += dt
              const iv = Math.max(0.02, Number(n.p && n.p.secs) || 1)
              let guard = 0
              while (st.t >= iv && guard < 4 && e._alive) {
                st.t -= iv
                guard++
                e._vm.cache[n.id] = {}
                this.flow(e, n.id, 'then')
              }
            }
          }
        }
        this.modCall('tick', dt)
        this.fpsStep(dt)
        this.physics(dt)
        this.passoRigidez(dt)
        this.softAll(dt)
        this.liqAll(dt)
        this.animAll(dt)
        this.skelAll(dt)
        this.moveAll(dt)
        this.tiroAll(dt)
        this.audioAll()
        this.dlgStep(dt)
        this.rondaAll(dt)
        this.navAll(dt)
        for (const e of this.ents) {
          if (e._alive && e.active !== false && e.c.particles) {
            const three = is3(this, e)
            const temVento = three && PARTS[e.c.particles.preset]?.forma
            const vento = temVento ? this.ents.find(o => o._L === e._L && o._alive && o.active !== false && o.c.clima?.on !== false && o._cl)?._cl : null
            const meio = temVento ? partMeio(e, this.ents, vento ? [vento.vx, vento.vz, vento.raj] : null) : null
            partStep(e, e._pt || (e._pt = partState()), dt, three, this.t, meio)
          }
          if (e._alive && e.active !== false && e.c.chuva) chuvaStep(this, e, e._ch || (e._ch = chuvaState()), dt)
          if (e._alive && e.active !== false && e.c.cardume) this.passoCardume(e, dt)
          if (e._alive && e.active !== false && e.c.clima && is3(this, e)) climaStep(this, e, e._cl || (e._cl = climaState()), dt)
        }
        for (const tw of this.tweens.slice()) {
          tw.t += dt
          const k = clamp(tw.t / tw.dur, 0, 1)
          const v = tw.ease(k)
          for (const p of Object.keys(tw.to)) {
            const val = lerp(tw.from[p], Number(tw.to[p]) || 0, v)
            if (p === 'alpha') setAlpha(tw.e, val)
            else tw.e[p] = val
          }
          if (k >= 1) {
            this.tweens = this.tweens.filter(x => x !== tw)
            if (tw.done) tw.done()
          }
        }
        this.hierAll()
        this.camera(dt)
        this.musicVolNow += (this.musicVol - this.musicVolNow) * Math.min(1, dt * 4)
        const m = this.music
        if (m.el) {
          const tgt = clamp(m.el._target * this.musicVolNow, 0, 1)
          const stp = dt * Math.max(0.05, m.el._target) / (m.el._fade || 1)
          m.el.volume = m.el.volume < tgt ? Math.min(tgt, m.el.volume + stp) : Math.max(tgt, m.el.volume - stp)
        }
        m.old = m.old.filter(a => {
          a.volume = Math.max(0, a.volume - dt * (a._v0 || 1) / (a._fade || 1))
          if (a.volume > 0) return true
          a.pause()
          return false
        })
        for (const p of this.prints) p.t -= dt
        this.prints = this.prints.filter(p => p.t > 0)
      }
      this.portaStep()
      this.vigiaRender()
      if (perfilQuadro) perfilQuadro.amostra('cpu.simulacao', performance.now() - perfilInicio)
      this.render()
      this.filtroDesenha()
      for (const e of this.ents) {
        if (!e._ui) continue
        const hid = e.active === false || !!e.hide
        if (e._ui.hidden !== hid) e._ui.hidden = hid
      }
      this.pressedNow = {}
      if (perfilQuadro) perfilQuadro.amostra('cpu.jogo', performance.now() - perfilInicio)
      this.padPressed = {}
      if (this.dead.length) {
        const d = new Set(this.dead)
        for (const e of this.dead) {
          this.cardumesGPU?.get(e)?.liberar()
          this.cardumesGPU?.delete(e)
          this.unmountUI(e)
        }
        this.ents = this.ents.filter(e => !d.has(e))
        this.dead = []
      }
      if (this.nextScene) {
        const s = this.nextScene
        this.nextScene = null
        this.loadScene(s)
      }
    }
    pollPads (dt) {
      const pad = this.pad
      let list = []
      try {
        list = typeof navigator !== 'undefined' && navigator.getGamepads ? Array.from(navigator.getGamepads() || []).filter(Boolean) : []
      } catch (err) {
        list = []
      }
      if (!list.length && !pad.any) return
      pad.any = list.length > 0
      const now = {}
      const ax = [0, 0, 0, 0]
      for (const g of list) {
        g.buttons.forEach((b, i) => {
          if (PAD[i] && (b.pressed || b.value > 0.5)) now[PAD[i]] = true
        })
        for (const i of [0, 1, 2, 3]) {
          const v = Number(g.axes[i]) || 0
          if (Math.abs(v) > Math.abs(ax[i])) ax[i] = v
        }
      }
      for (const i of [0, 1, 2, 3]) if (Math.abs(ax[i]) < 0.2) ax[i] = 0
      pad.axes = ax
      for (const b of PAD) {
        const was = !!pad.now[b]
        const is = !!now[b]
        if (is && !was && this.dlg && this.dlg.lock) {
          if (!this.P.padTeclado) this.dlgKey(b === 'A' ? 'Enter' : b === 'B' ? 'X' : b === 'Cima' || b === 'Esquerda' ? 'ArrowUp' : b === 'Baixo' || b === 'Direita' ? 'ArrowDown' : '')
        } else if (is && !was) {
          this.padPressed[b] = true
          this.each(e => this.fire(e, 'padown', { btn: b }, n => padFilter(n, b)))
        } else if (!is && was) this.each(e => this.fire(e, 'padup', { btn: b }, n => padFilter(n, b)))
      }
      pad.now = now
      if (!this.P.padTeclado) return
      const st = Object.assign({}, now)
      if (ax[1] < -0.5) st.Cima = true
      if (ax[1] > 0.5) st.Baixo = true
      if (ax[0] < -0.5) st.Esquerda = true
      if (ax[0] > 0.5) st.Direita = true
      const map = Object.assign({}, PAD_KEYS, this.P.padMapa || {})
      for (const b of Object.keys(map)) {
        const k = map[b]
        if (!k) continue
        if (st[b] && !(b in pad.kb)) {
          pad.kb[b] = 0.42
          this.synthKey(k, true, b === 'A', false)
        } else if (st[b] && /^Arrow/.test(k)) {
          pad.kb[b] -= dt
          if (pad.kb[b] <= 0) {
            pad.kb[b] = 0.11
            this.synthKey(k, true, false, true)
          }
        } else if (!st[b] && b in pad.kb) {
          delete pad.kb[b]
          this.synthKey(k, false, false, false)
        }
      }
    }
    synthKey (key, down, activate, repeat) {
      let t = document.activeElement
      while (t && t.shadowRoot && t.shadowRoot.activeElement) t = t.shadowRoot.activeElement
      if (!t || t === document.body || !this.root.contains(t.getRootNode().host || t)) t = this.root
      const ev = new KeyboardEvent(down ? 'keydown' : 'keyup', { key, code: keyCode(key), bubbles: true, composed: true, cancelable: true, repeat: !!repeat })
      const ok = t.dispatchEvent(ev)
      if (!down || !activate || !ok || t === this.root) return
      const tag = t.tagName
      if (tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY' || (t.getAttribute && t.getAttribute('role') === 'button') || (tag === 'INPUT' && /^(checkbox|radio|button|submit)$/.test(t.type))) t.click()
    }
    camera (dt) {
      for (const L of this.layers) {
        const c = this.camEnt(L)
        if (c) {
          const cc = c.c.camera
          const tgt = cc.follow ? this.find(cc.follow) : null
          if (tgt && tgt !== c) {
            const a = 1 - Math.pow(clamp(cc.smooth || 0, 0, 0.98), dt * 10)
            if (L.is3D) {
              if (!c._off) c._off = [c.x - tgt.x, c.y - tgt.y, c.z - tgt.z]
              c.x = lerp(c.x, tgt.x + c._off[0], a)
              c.y = lerp(c.y, tgt.y + c._off[1], a)
              c.z = lerp(c.z, tgt.z + c._off[2], a)
            } else {
              c.x = lerp(c.x, tgt.x, a)
              c.y = lerp(c.y, tgt.y, a)
            }
          }
          if (!L.is3D) {
            L.cam.x = c.x
            L.cam.y = c.y
            L.cam.zoom = cc.zoom || 1
          }
        }
      }
      if (this.cam.shakeT > 0) this.cam.shakeT = Math.max(0, this.cam.shakeT - dt)
    }
    shakeOff () {
      if (this.cam.shakeT <= 0) return [0, 0]
      const k = this.cam.shake * (this.cam.shakeT / this.cam.shakeD)
      return [(Math.random() * 2 - 1) * k, (Math.random() * 2 - 1) * k]
    }
    embutir (cv, sc) {
      if (!cv || !sc || !sc.canvasEm || !this.uiGlobal) return false
      let alvo = null
      try {
        alvo = this.uiGlobal.querySelector(sc.canvasEm)
      } catch (err) {
        alvo = null
      }
      if (!alvo) return false
      let antes = null
      if (sc.canvasAntes) {
        try {
          antes = alvo.querySelector(':scope > ' + sc.canvasAntes)
        } catch (err) {
          antes = null
        }
      }
      if (cv.parentNode !== alvo || (antes && cv.nextSibling !== antes)) {
        if (cv === this.c3 && !this.c3Lugar) this.c3Lugar = { pai: cv.parentNode, prox: cv.nextSibling, css: cv.getAttribute('style') || '' }
        alvo.insertBefore(cv, antes)
      }
      if (!cv.classList.contains('rune-embutido') || cv.style.getPropertyPriority('width') !== 'important') {
        cv.classList.add('rune-embutido')
        for (const [k, v] of [['position', 'absolute'], ['left', '0'], ['top', '0'], ['width', '100%'], ['height', '100%'], ['pointer-events', 'none'], ['display', 'block'], ['transform', 'none']]) cv.style.setProperty(k, v, 'important')
      }
      const px = Math.max(1, Math.min(8, Number(sc.canvasPixel) || 1))
      cv.style.setProperty('image-rendering', px > 1 ? 'pixelated' : 'auto', 'important')
      if (cv === this.c3) {
        const r = alvo.getBoundingClientRect()
        const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1
        const w = Math.max(1, Math.min(4096, Math.round(r.width * dpr / px)))
        const h = Math.max(1, Math.min(4096, Math.round(r.height * dpr / px)))
        if (cv.width !== w || cv.height !== h) {
          cv.width = w
          cv.height = h
        }
      }
      return true
    }
    desembutir () {
      if (!this.c3Lugar) return
      const l = this.c3Lugar
      this.c3Lugar = null
      this.c3.classList.remove('rune-embutido')
      this.c3.setAttribute('style', l.css)
      if (l.pai) l.pai.insertBefore(this.c3, l.prox && l.prox.parentNode === l.pai ? l.prox : null)
      this.fit()
    }
    texturaHTML (nome, alvo, op) {
      if (!this.htmlTex) this.htmlTex = new Map()
      if (!this.vivas) this.vivas = new Map()
      const k = String(nome)
      if (!alvo) {
        this.htmlTex.delete(k)
        this.vivas.delete(k)
        return null
      }
      let t = this.htmlTex.get(k)
      if (!t) {
        t = { nome: k, cv: document.createElement('canvas'), ult: -1e9, ocupada: false, versao: 0, pausada: false }
        t.cv.width = 2
        t.cv.height = 2
        this.htmlTex.set(k, t)
      }
      Object.assign(t, { alvo, fps: 10, escala: 1, margem: 0 }, op || {})
      if (op && op.margin !== undefined && op.margem === undefined) t.margem = op.margin
      this.vivas.set(k, t.cv)
      return t
    }
    htmlTexUrl (u) {
      if (!u || /^data:/i.test(u)) return u
      if (!this.htmlUrls) this.htmlUrls = new Map()
      const c = this.htmlUrls.get(u)
      if (c !== undefined) return c || u
      this.htmlUrls.set(u, '')
      fetch(u).then(r => r.blob()).then(b => new Promise(res => {
        const fr = new FileReader()
        fr.onload = () => res(fr.result)
        fr.readAsDataURL(b)
      })).then(d => this.htmlUrls.set(u, d)).catch(() => this.htmlUrls.set(u, ''))
      return u
    }
    htmlTexTick (t, now) {
      if (t.pausada || t.ocupada || now - t.ult < 1000 / Math.max(1, t.fps)) return
      let el = t.alvo
      if (typeof el === 'string') {
        try {
          el = this.uiGlobal ? this.uiGlobal.querySelector(el) : null
        } catch (err) {
          el = null
        }
      }
      if (!el || !el.isConnected) return
      const W = el.offsetWidth !== undefined ? el.offsetWidth : Math.round(el.clientWidth || 0)
      const H = el.offsetHeight !== undefined ? el.offsetHeight : Math.round(el.clientHeight || 0)
      if (!(W > 0 && H > 0)) return
      t.ult = now
      const ctx = { familias: new Set(), depois: '', url: u => this.htmlTexUrl(u) }
      let corpo = ''
      try {
        corpo = htmlSerial(el, true, ctx)
      } catch (err) {
        return
      }
      let fontes = ''
      for (const a of this.P.assets || []) {
        if (a.type === 'font' && a.family && a.src && ctx.familias.has(a.family)) fontes += '@font-face{font-family:"' + a.family + '";src:url(' + a.src + ');font-weight:' + (a.weight || 'normal') + ';font-style:' + (a.style || 'normal') + '}'
      }
      const k = Math.max(0.25, Math.min(4, Number(t.escala) || 1))
      const m = Math.max(0, Math.round(Number(t.margem) || 0))
      const W2 = W + m * 2
      const H2 = H + m * 2
      const dentro = m ? '<div style="position:absolute;left:' + m + 'px;top:' + m + 'px;width:' + W + 'px;height:' + H + 'px">' + corpo + '</div>' : corpo
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + Math.round(W2 * k) + '" height="' + Math.round(H2 * k) + '" viewBox="0 0 ' + W2 + ' ' + H2 + '"><foreignObject x="0" y="0" width="' + W2 + '" height="' + H2 + '"><div xmlns="http://www.w3.org/1999/xhtml" style="position:relative;width:' + W2 + 'px;height:' + H2 + 'px;overflow:hidden">' + (fontes ? '<style>' + fontes + '</style>' : '') + dentro + '</div></foreignObject></svg>'
      const img = new Image()
      t.ocupada = true
      t.svg = svg
      img.onload = () => {
        t.ocupada = false
        const w = Math.round(W2 * k)
        const h = Math.round(H2 * k)
        t.w = W
        t.h = H
        if (t.cv.width !== w || t.cv.height !== h) {
          t.cv.width = w
          t.cv.height = h
        }
        const g = t.cv.getContext('2d')
        g.clearRect(0, 0, w, h)
        g.drawImage(img, 0, 0, w, h)
        t.versao++
        t.cv.runeVersao = t.versao
      }
      img.onerror = () => {
        t.ocupada = false
        t.erros = (t.erros || 0) + 1
      }
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    }
    portaStep () {
      if (!this.uiGlobal) return
      const cache = new Map()
      for (const e of this.ents) {
        if (!e._alive || e.active === false) continue
        if (e.c.seguirHTML) seguirStep(this, e)
        if (e.c.mesh && e.c.mesh.brilhoVar) brilhoVarStep(this, e, cache)
      }
    }
    texViva (k) {
      if (!k) return null
      if (/^cam:/.test(k)) return this.vigiaTex(k.slice(4))
      const r = this.vivas && this.vivas.get(k)
      if (r) return r
      if (/^html:/.test(k) && this.uiGlobal) {
        const t = this.texturaHTML(k, k.slice(5).trim(), { fps: 10, escala: 1.5 })
        return t ? t.cv : null
      }
      if (!this.uiGlobal || !/^[#.[]/.test(k)) return null
      let el = null
      try {
        el = this.uiGlobal.querySelector(k)
      } catch (err) {
        return null
      }
      if (el && el.tagName !== 'CANVAS') el = el.querySelector('canvas')
      return el
    }
    cam3 (L, so) {
      const c = this.camEnt(L)
      const sh = L.idx ? [0, 0] : so.map(v => v * 0.01)
      return c ? { x: c.x + sh[0], y: c.y + sh[1], z: c.z, rx: c.rx, ry: c.ry, rz: c.rz, fov: c.c.camera.fov, longe: c.c.camera.longe, perto: c.c.camera.perto, foco: c.c.camera.foco } : { x: sh[0], y: 6 + sh[1], z: 12, rx: -26.6, ry: 0, rz: 0, fov: 60 }
    }
    chuvaEm3D (e) {
      const L = e._L || this.layers[0]
      return !!(L && L.is3D)
    }
    chuvaCam () {
      const L = this.layers.find(x => x.is3D)
      return L ? this.cam3(L, [0, 0]) : null
    }
    chuvaMapa () {
      return this.r3 ? this.r3.mapaChuva || null : null
    }
    opcoes3 (L, world, cam, base) {
      const ce = world.find(x => x.c.chuva && x.c.chuva.modo === 'mundo' && x._ch && x.active !== false)
      const ae = world.find(x => x.c.agua && x.active !== false && x.c.agua.on !== false)
      const peixes = []
      for (const x of world) if (x.c.cardume && x._cd) for (const p of cardumeExtras(x, x._cd)) peixes.push(p)
      const s3 = world.some(x => x.c.sprite3d) ? sprite3dExtras(world, [cam.x || 0, cam.y || 0, cam.z || 0], this.t, this.assets) : []
      const fte = world.find(x => x.c.filtroTela && x.active !== false && x.c.filtroTela.on !== false)
      const fpr = fte ? filtroParams(fte.c.filtroTela, 0, this.t) : null
      const retro = fpr && (fpr.vertice > 0.001 || fpr.afim > 0.001) ? { vertice: fpr.vertice, afim: fpr.afim, pixels: fpr.pixels } : null
      const cle = world.find(x => x.c.clima && x._cl && x.active !== false && x.c.clima.on !== false)
      const clo = cle ? climaOp(cle, cle._cl, this.t) : null
      const chc = !ce && cle && cle._cl.cfg ? chuvaOp(cle._cl.cfg, cle._cl.ch, this.t) : null
      return { retro, luzes: this.luzesG || null, clima: clo, noite: clo ? clo.noite : undefined, agua: ae ? aguaOp(ae) : null, peixes, chuva: ce ? chuvaOp(ce.c.chuva, ce._ch, this.t) : chc, viva: this.vivaFn || (this.vivaFn = k => this.texViva(k)), ents: world, assets: this.assets, cam, scene: L.scene, pixel: this.P.pixel, time: this.t, transparent: !base, look: partLook, parts: world.filter(e => e._pt && e.c.particles && e.active !== false).map(e => [e, e._pt]), liq: world.filter(e => e._lq && e.c.liquido && e.active !== false).map(e => [e, e._lq]), liqs: LIQS, extra: world.filter(e => e._c3 && e.c.mole && e.active !== false).map(e => clothEnt(e, e._c3)).concat(TER.extras(world)).concat(this.marcas && L === (this.layers.find(x => x.is3D) || null) ? Array.from(this.marcas.values()) : []).concat(peixes).concat(s3), skins: new Map(world.filter(e => e._skin && e.c.esqueleto && e.active !== false).map(e => [e, e._skin])) }
    }
    navSig () {
      if (this._navSigT !== undefined && this.t - this._navSigT < 0.5) return this._navSigV
      let n = 0
      let sm = 0
      for (const e of this.ents) {
        if (!e._alive || !navObstaculo(e)) continue
        n++
        sm += (e.x || 0) * 1.31 + (e.z || 0) * 1.73 + (e.y || 0) * 0.37 + (e.ry || 0) * 0.011 + (e.sx || 1) * 0.5 + (e.sz || 1) * 0.7
      }
      this._navSigT = this.t
      this._navSigV = n + ':' + Math.round(sm * 10)
      return this._navSigV
    }
    navGradeDe (y0, raio, pontos) {
      if (!this._nav) this._nav = new Map()
      const k = Math.round(y0 * 2) + ':' + Math.round(raio * 10)
      const sig = this.navSig()
      let g = this._nav.get(k)
      const fora = g && (pontos || []).some(p => p[0] < g.x0 + 2 || p[1] < g.z0 + 2 || p[0] > g.x0 + g.nx * g.c - 2 || p[1] > g.z0 + g.nz * g.c - 2)
      if (!g || g.sig !== sig || fora) {
        const pts = []
        for (const e of this.ents) {
          if (!e._alive || !e.c.navegar) continue
          pts.push([e.x || 0, e.z || 0])
          const a = e.c.navegar.alvo ? this.find(e.c.navegar.alvo) : null
          if (a) pts.push([a.x || 0, a.z || 0])
        }
        for (const p of pontos || []) pts.push(p)
        g = navGrade(this.ents.filter(e => e._alive), this.assets, y0, raio, 0.5, pts)
        g.sig = sig
        this._nav.set(k, g)
      }
      return g
    }
    navAnda (e, pts, st, vel, dt, girar) {
      if (!pts || !pts.length) return true
      let alvo = pts[Math.min(st.i, pts.length - 1)]
      let dx = alvo[0] - (e.x || 0)
      let dz = alvo[1] - (e.z || 0)
      let d = Math.hypot(dx, dz)
      while (d < 0.12 && st.i < pts.length - 1) {
        st.i++
        alvo = pts[st.i]
        dx = alvo[0] - (e.x || 0)
        dz = alvo[1] - (e.z || 0)
        d = Math.hypot(dx, dz)
      }
      const b = e.c.body
      if (d < 0.12) {
        if (b && b.kind === 'dyn') {
          b.vx = 0
          b.vz = 0
        }
        return true
      }
      const passo = Math.min(d, vel * dt)
      if (b && b.kind === 'dyn') {
        b.vx = dx / d * vel
        b.vz = dz / d * vel
      } else {
        e.x = (e.x || 0) + dx / d * passo
        e.z = (e.z || 0) + dz / d * passo
      }
      if (girar !== false) {
        const alvoR = Math.atan2(-dx, -dz) * 180 / Math.PI
        let dif = ((alvoR - (e.ry || 0)) % 360 + 540) % 360 - 180
        const mx = 540 * dt
        dif = Math.max(-mx, Math.min(mx, dif))
        e.ry = (e.ry || 0) + dif
      }
      return false
    }
    navPara (e) {
      const b = e.c.body
      if (b && b.kind === 'dyn') {
        b.vx = 0
        b.vz = 0
      }
    }
    navTrajeto (e, st, g, destino) {
      const origem = [e.x || 0, e.z || 0]
      const p = st.pedido
      if (p && !p.pronto) return
      const recente = p && p.grade === g && Math.hypot(p.destino[0] - destino[0], p.destino[1] - destino[1]) <= 1 && Math.hypot(p.origem[0] - origem[0], p.origem[1] - origem[1]) <= 1
      if (!recente && g.bl.length >= NAV_WORKER_MIN && RUNE_TAREFAS.iniciar()) {
        const pedido = { grade: g, origem, destino: destino.slice(), pronto: false, path: null }
        st.pedido = pedido
        RUNE_TAREFAS.executar('navegacao', [g, origem, pedido.destino]).catch(() => navAchar(g, origem, pedido.destino)).then(path => {
          pedido.path = path
          pedido.pronto = true
        })
        return
      }
      st.pedido = null
      st.grade = g
      st.path = recente ? p.path : navAchar(g, origem, destino)
      st.i = 1
      st.sem = !st.path
    }
    navStep (e, dt) {
      const c = e.c.navegar
      const st = e._nv || (e._nv = navState())
      if (!st.origem) st.origem = [e.x || 0, e.z || 0]
      if (c.on === false || (c.modo || 'seguir') === 'parado') {
        st.pedido = null
        this.navPara(e)
        return
      }
      const modo = c.modo || 'seguir'
      const raio = Math.max(0, Number(c.raio) === 0 ? 0 : Number(c.raio) || 0.4)
      const y0 = navPes(e, this.assets)
      const alvoE = c.alvo ? this.find(c.alvo) : null
      const g = this.navGradeDe(y0, raio, [[e.x || 0, e.z || 0]].concat(alvoE ? [[alvoE.x || 0, alvoE.z || 0]] : []))
      let destino = null
      let vel = Math.max(0.05, Number(c.velocidade) || 3)
      let parar = 0.15
      const viu = st.vendo
      st.vendo = false
      if ((modo === 'seguir' || modo === 'fugir') && alvoE && alvoE._alive !== false && alvoE.active !== false) {
        const d = Math.hypot((alvoE.x || 0) - (e.x || 0), (alvoE.z || 0) - (e.z || 0))
        st.dist = d
        const alc = Number(c.alcance) || 0
        let ve = alc <= 0 || d <= alc
        if (ve && c.precisaVer) ve = navVe(g, [e.x || 0, e.z || 0], [alvoE.x || 0, alvoE.z || 0])
        st.vendo = ve
        if (ve) {
          st.visto = [alvoE.x || 0, alvoE.z || 0]
          vel = Math.max(0.05, Number(c.correndo) || vel)
          if (modo === 'seguir') {
            destino = st.visto
            parar = Math.max(0.15, Number(c.parar) || 1.2)
          } else {
            const ax = (e.x || 0) - (alvoE.x || 0)
            const az = (e.z || 0) - (alvoE.z || 0)
            const base = Math.atan2(az, ax)
            for (const da of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) {
              const p = [(e.x || 0) + Math.cos(base + da) * 8, (e.z || 0) + Math.sin(base + da) * 8]
              const cc = navCel(g, p[0], p[1])
              if (navLivre(g, cc[0], cc[1])) {
                destino = p
                break
              }
            }
            if (d > 14) destino = null
          }
        } else if (modo === 'seguir' && st.visto) {
          destino = st.visto
          if (Math.hypot(st.visto[0] - (e.x || 0), st.visto[1] - (e.z || 0)) < 0.6) st.visto = null
        }
        if (ve && !viu && c.aoVer) this.emit(String(c.aoVer))
        if (!ve && viu && c.aoPerder) this.emit(String(c.aoPerder))
        if (modo === 'seguir' && ve && d <= parar + 0.05) {
          if (!st.alcancou && c.aoAlcancar) this.emit(String(c.aoAlcancar))
          st.alcancou = true
        } else if (d > parar * 1.5 + 0.3) st.alcancou = false
        if (!destino && !(ve && modo === 'seguir')) {
          const pd = c.perdeu || 'vagar'
          if (pd === 'voltar') destino = st.origem
          else if (pd === 'parar') destino = null
          else destino = this.navVaga(e, st, g, c, dt)
          vel = Math.max(0.05, Number(c.velocidade) || 3)
        }
      } else if (modo === 'ir') {
        destino = alvoE ? [alvoE.x || 0, alvoE.z || 0] : st.ponto || null
        parar = alvoE ? Math.max(0.15, Number(c.parar) || 1.2) : 0.15
      } else if (modo === 'vagar') destino = this.navVaga(e, st, g, c, dt)
      if (!destino) {
        st.pedido = null
        st.path = null
        this.navPara(e)
        return
      }
      const dd = Math.hypot(destino[0] - (e.x || 0), destino[1] - (e.z || 0))
      if (dd <= parar) {
        st.pedido = null
        this.navPara(e)
        if (modo === 'ir' && !st.chegou) {
          st.chegou = true
          if (c.aoChegar) this.emit(String(c.aoChegar))
        }
        return
      }
      if (modo === 'ir') st.chegou = false
      st.t -= dt
      const fim = st.path && st.path.length ? st.path[st.path.length - 1] : null
      if (st.grade !== g) st.path = null
      if (st.pedido || st.grade !== g || (!st.path && g.bl.length < NAV_WORKER_MIN) || st.t <= 0 || (fim && Math.hypot(fim[0] - destino[0], fim[1] - destino[1]) > 1)) {
        this.navTrajeto(e, st, g, destino)
        if (!st.pedido) st.t = Math.max(0.1, Number(c.recalcular) || 0.4)
      }
      if (!st.path) {
        this.navPara(e)
        return
      }
      if (this.navAnda(e, st.path, st, vel, dt, c.girar)) st.path = null
    }
    navVaga (e, st, g, c, dt) {
      const R = Math.max(1, Number(c.vagarRaio) || 10)
      if (st.espera > 0) {
        st.espera -= dt
        return null
      }
      if (st.vaga && Math.hypot(st.vaga[0] - (e.x || 0), st.vaga[1] - (e.z || 0)) < 0.5) {
        st.vaga = null
        st.espera = 0.6 + Math.random() * 1.6
        return null
      }
      if (!st.vaga) {
        let k = 0
        while (k < 12 && !st.vaga) {
          const a = Math.random() * Math.PI * 2
          const r = R * Math.sqrt(Math.random())
          const p = [st.origem[0] + Math.cos(a) * r, st.origem[1] + Math.sin(a) * r]
          const cc = navCel(g, p[0], p[1])
          if (navLivre(g, cc[0], cc[1])) st.vaga = p
          k++
        }
      }
      return st.vaga
    }
    navAll (dt) {
      for (const e of this.ents) if (e._alive && e.active !== false && e.c.navegar && is3(this, e)) this.navStep(e, dt)
    }
    rondaAll (dt) {
      for (const e of this.ents) if (e._alive && e.active !== false && e.c.ronda) this.rondaStep(e, dt)
    }
    rondaIr (e, st, i, nome) {
      const c = e.c.ronda
      const no = this.find(nome)
      const de = { x: e.x || 0, y: e.y || 0, z: e.z || 0 }
      const inicio = st.i < 0
      st.i = i
      st.ponto = nome
      st.porta = 0
      st.anda = null
      if (!no) return
      if (c.modo === 'andar' && !inicio) st.anda = { x: no.x || 0, y: no.y || 0, z: no.z || 0, ry: no.ry || 0 }
      else {
        e.x = no.x || 0
        e.y = no.y || 0
        e.z = no.z || 0
        if (c.girar !== false) e.ry = no.ry || 0
      }
      if (inicio) return
      st.passos++
      const cam = this.vigiaTela ? this.vigiaAcha(this.vigiaTela) : null
      const est = Number(c.estatica) || 0
      if (cam && est > 0 && (vigiaVe(cam, de, this.t) || vigiaVe(cam, no, this.t))) {
        const vs = cam._vg || (cam._vg = vigiaState())
        vs.troca = Math.max(vs.troca, est)
        vs.ultimo = undefined
      }
      if (c.somPasso) this.api.tocar(c.somPasso)
      if (c.aoMudar) this.emit(String(c.aoMudar))
    }
    rondaStep (e, dt) {
      const c = e.c.ronda
      const st = e._rd || (e._rd = rondaState())
      const rota = rondaRota(c.rota)
      if (!rota.length || c.on === false || st.fim) return
      if (st.i < 0 || st.i >= rota.length) this.rondaIr(e, st, 0, rota[0][Math.floor(Math.random() * rota[0].length)])
      if (st.anda && c.desviar && is3(this, e)) {
        const a = st.anda
        if (st.navA !== a) {
          const g = this.navGradeDe(navPes(e, this.assets), 0.35, [[e.x || 0, e.z || 0], [a.x, a.z]])
          st.navP = navAchar(g, [e.x || 0, e.z || 0], [a.x, a.z]) || [[e.x || 0, e.z || 0], [a.x, a.z]]
          st.navA = a
          st.i2 = { i: 1 }
        }
        const vel = Math.max(0.01, Number(c.velocidade) || 1.5)
        if (this.navAnda(e, st.navP, st.i2, vel, dt, c.girar)) {
          e.x = a.x
          e.y = a.y
          e.z = a.z
          if (c.girar !== false) e.ry = a.ry
          st.anda = null
          st.navA = null
        }
        return
      }
      if (st.anda) {
        const a = st.anda
        const dx = a.x - (e.x || 0)
        const dy = a.y - (e.y || 0)
        const dz = a.z - (e.z || 0)
        const d = Math.hypot(dx, dy, dz)
        const passo = Math.max(0.01, Number(c.velocidade) || 1.5) * dt
        if (d <= passo) {
          e.x = a.x
          e.y = a.y
          e.z = a.z
          if (c.girar !== false) e.ry = a.ry
          st.anda = null
        } else {
          e.x += dx / d * passo
          e.y += dy / d * passo
          e.z += dz / d * passo
          if (c.girar !== false && Math.hypot(dx, dz) > 0.01) e.ry = Math.atan2(-dx, -dz) * 180 / Math.PI
        }
        return
      }
      const vars = this.globals
      if (st.i === rota.length - 1) {
        st.porta += dt
        if (st.porta < Math.max(0, Number(c.espera) || 0)) return
        if (rondaBloqueado(c, vars)) {
          if (c.aoBarrar) this.emit(String(c.aoBarrar))
          const modo = c.aoBloquear || 'voltar'
          if (modo === 'esperar') st.porta = 0
          else {
            const i = modo === 'recuar' ? Math.max(0, st.i - 1) : 0
            this.rondaIr(e, st, i, rota[i][Math.floor(Math.random() * rota[i].length)])
          }
          return
        }
        st.fim = true
        this.emit(String(c.ataque || 'ataque'))
        return
      }
      st.t += dt
      const iv = Math.max(0.1, Number(c.intervalo) || 5)
      if (st.t < iv) return
      st.t -= iv
      if (c.congelaVisto && this.vigiaTela) {
        const cam = this.vigiaAcha(this.vigiaTela)
        if (cam && cam.c.vigia.on !== false && !cam.c.vigia.apagada && vigiaVe(cam, e, this.t)) return
      }
      const nivel = rondaNivelDe(c, vars)
      if (nivel <= 0 || 1 + Math.floor(Math.random() * 20) > nivel) return
      const i = st.i + 1
      this.rondaIr(e, st, i, rota[i][Math.floor(Math.random() * rota[i].length)])
    }
    vigiaAcha (nome) {
      const n = String(nome === undefined || nome === null ? '' : nome).trim().toLowerCase()
      if (!n) return null
      const m = this.vigiaMapa
      const e = m ? m.get(n) : null
      if (e && e._alive) return e
      return this.ents.find(x => x._alive && x.c.vigia && vigiaNome(x).toLowerCase() === n) || null
    }
    vigiaCanvas (e, st) {
      const c = e.c.vigia
      const w = clamp(Math.round(Number(c.largura) || 320), 16, 1920)
      const h = clamp(Math.round(Number(c.altura) || 180), 16, 1080)
      if (st.cv && st.cv.width === w && st.cv.height === h) return st.cv
      if (!st.cv) st.cv = document.createElement('canvas')
      st.cv.width = w
      st.cv.height = h
      st.ultimo = undefined
      st.cv.runeVersao = (st.cv.runeVersao || 0) + 1
      return st.cv
    }
    vigiaTex (nome) {
      const e = this.vigiaAcha(nome)
      if (!e) return null
      const st = e._vg || (e._vg = vigiaState())
      st.uso = this.t
      return this.vigiaCanvas(e, st)
    }
    vigiaFoto (e, w, h) {
      const L = e._L || this.layers[0]
      if (!L || !L.is3D) return null
      if (!this.r3v) this.r3v = new Map()
      const k = w + 'x' + h
      let r = this.r3v.get(k)
      if (!r) {
        const cv = document.createElement('canvas')
        cv.width = w
        cv.height = h
        r = new R3D.Renderer(cv)
        this.r3v.set(k, r)
      }
      if (!r.ok) return null
      const fora = new Set([e.id])
      let mudou = true
      while (mudou) {
        mudou = false
        for (const x of this.ents) {
          if (x.pai && fora.has(x.pai) && !fora.has(x.id)) {
            fora.add(x.id)
            mudou = true
          }
        }
      }
      const world = this.ents.filter(x => x._alive && x.layer !== 'ui' && x._L === L && !fora.has(x.id))
      r.render(this.opcoes3(L, world, vigiaCam(e, this.t), true))
      return r.cv
    }
    vigiaRender () {
      const lista = this.ents.filter(e => e._alive && e.c.vigia)
      this.vigiaMapa = new Map(lista.map(e => [vigiaNome(e).toLowerCase(), e]))
      if (!lista.length) return
      const ingles = this.P.lang === 'en'
      const tela = this.vigiaTela ? String(this.vigiaTela).toLowerCase() : ''
      for (const e of lista) {
        const c = e.c.vigia
        const st = e._vg || (e._vg = vigiaState())
        const dtt = st.tAnt === undefined ? 0 : Math.max(0, this.t - st.tAnt)
        st.tAnt = this.t
        st.t += dtt
        st.troca = Math.max(0, st.troca - dtt)
        const nome = vigiaNome(e)
        if (nome.toLowerCase() !== tela && (st.uso === undefined || this.t - st.uso > 1 || this.t < st.uso)) continue
        this.vigiaCanvas(e, st)
        const q = 1 / clamp(Number(c.fps) || 12, 1, 60)
        if (st.ultimo !== undefined && this.t >= st.ultimo && this.t - st.ultimo < q && st.troca <= 0) continue
        st.ultimo = this.t
        const src = c.on !== false && !c.apagada && e.active !== false ? this.vigiaFoto(e, st.cv.width, st.cv.height) : null
        vigiaFiltro(st.cv.getContext('2d'), src, c, st, this.t, st.cv.width, st.cv.height, nome, ingles)
        st.cv.runeVersao = (st.cv.runeVersao || 0) + 1
      }
    }
    filtroDesenha () {
      const e = this.ents.find(x => x._alive && x.active !== false && x.c.filtroTela && x.c.filtroTela.on !== false)
      let s = 0
      if (this.surto) {
        s = this.surto.k * (1 - (this.t - this.surto.t0) / this.surto.dur)
        if (s <= 0 || this.t < this.surto.t0) {
          this.surto = null
          s = 0
        }
      }
      if (!e && s <= 0) {
        if (this.cf && this.cf.style.display !== 'none') {
          this.cf.style.display = 'none'
          this.c2.style.opacity = ''
          this.c3.style.opacity = ''
        }
        return
      }
      if (!this.cf) {
        this.cf = document.createElement('canvas')
        this.cf.className = 'rune-filtro'
        this.cf.style.cssText = 'position:absolute;pointer-events:none;z-index:1'
        this.c2.after(this.cf)
        this.filtroGL = new FiltroGL(this.cf)
        if (!this.filtroGL.ok) this.err('Filtro de tela: ' + (this.filtroGL.erro || 'este navegador não tem WebGL'))
      }
      if (!this.filtroGL.ok) return
      const a = this.c2.style
      const b = this.cf.style
      for (const k of ['left', 'top', 'width', 'height', 'imageRendering']) if (b[k] !== a[k]) b[k] = a[k]
      if (this.cf.width !== this.c2.width) this.cf.width = this.c2.width
      if (this.cf.height !== this.c2.height) this.cf.height = this.c2.height
      b.display = ''
      if (this.c2.style.opacity !== '0') this.c2.style.opacity = '0'
      if (this.c3.style.opacity !== '0') this.c3.style.opacity = '0'
      const tela = this.vigiaTela && this.vigiaTelaCv()
      this.filtroGL.desenha(this.is3D && this.r3 && !tela ? this.c3 : null, this.c2, filtroParams(e ? e.c.filtroTela : null, s, this.t), null, this.H)
    }
    vigiaTelaCv () {
      return this.vigiaTela ? this.texViva('cam:' + this.vigiaTela) : null
    }
    vigiaTelaDesenha (g, cv) {
      const W2 = this.c2.width
      const H2 = this.c2.height
      const e = Math.max(W2 / cv.width, H2 / cv.height)
      const w = cv.width * e
      const h = cv.height * e
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.fillStyle = '#000000'
      g.fillRect(0, 0, W2, H2)
      g.drawImage(cv, (W2 - w) / 2, (H2 - h) / 2, w, h)
    }
    render () {
      const g = this.g2
      const k = this.k
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.imageSmoothingEnabled = !this.P.pixel
      const so = this.shakeOff()
      const telaCam = this.vigiaTelaCv()
      for (const L of this.layers) {
        const base = L.idx === 0
        const world = this.ents.filter(e => e._alive && e.layer !== 'ui' && e._L === L)
        g.setTransform(1, 0, 0, 1, 0, 0)
        if (L.is3D) {
          if (base) g.clearRect(0, 0, this.c2.width, this.c2.height)
          let r3 = this.r3
          if (!base) {
            if (!L.r3) {
              L.cv = document.createElement('canvas')
              L.r3 = new R3D.Renderer(L.cv, { alpha: true })
            }
            if (L.cv.width !== this.c3.width || L.cv.height !== this.c3.height) {
              L.cv.width = this.c3.width
              L.cv.height = this.c3.height
            }
            r3 = L.r3
          }
          const emb = this.embutir(base ? this.c3 : L.cv, L.scene)
          if (r3 && r3.ok && !(base && telaCam)) {
            r3.render(this.opcoes3(L, world, this.cam3(L, so), base))
            if (!base && !emb) g.drawImage(L.cv, 0, 0, this.c2.width, this.c2.height)
          }
        } else {
          if (base) {
            g.fillStyle = L.scene.bg || '#000'
            g.fillRect(0, 0, this.c2.width, this.c2.height)
          }
          const z = L.cam.zoom
          const sh = base ? so : [0, 0]
          g.setTransform(k * z, 0, 0, k * z, k * (this.W / 2 - (L.cam.x + sh[0]) * z), k * (this.H / 2 - (L.cam.y + sh[1]) * z))
          const list = this.sorted(false, L)
          if (!L.cam0) L.cam0 = [L.cam.x, L.cam.y]
          PARA = [L.cam.x + sh[0] - L.cam0[0], L.cam.y + sh[1] - L.cam0[1]]
          for (const e of list) {
            drawEnt2D(g, e, this.assets, false, this.globals)
            if (e._sb) softDraw(g, e, e._sb)
            if (e._lq && e.c.liquido) liqDraw2D(g, e, e._lq)
            if (e._pt) partDraw2D(g, e, e._pt, 'early')
            if (this.temGancho(e, 'draw')) this.drawHook(g, e)
          }
          PARA = null
          light2D(g, list, L.scene, this.t, this.assets, this.globals)
          for (const e of list) if (e._pt) partDraw2D(g, e, e._pt, 'late')
          if (base) this.tiroDraw(g)
        }
        if (base && telaCam) {
          this.vigiaTelaDesenha(g, telaCam)
          g.imageSmoothingEnabled = !this.P.pixel
        }
        g.setTransform(k, 0, 0, k, 0, 0)
        for (const e of this.sorted(true, L)) {
          drawEnt2D(g, e, this.assets, false, this.globals)
          if (this.temGancho(e, 'draw')) this.drawHook(g, e)
        }
      }
      g.setTransform(k, 0, 0, k, 0, 0)
      const huds = this.hudsAtivos()
      const g4 = this.g4
      if (g4) {
        if (this.c4.width !== this.c2.width || this.c4.height !== this.c2.height) {
          this.c4.width = this.c2.width
          this.c4.height = this.c2.height
        }
        if (this.c4Sujo || huds.some(hd => hd.porCima)) {
          g4.setTransform(1, 0, 0, 1, 0, 0)
          g4.clearRect(0, 0, this.c4.width, this.c4.height)
          this.c4Sujo = huds.some(hd => hd.porCima)
        }
      }
      this.hudCaixas = []
      if (huds.length && !this.globals.__texto) {
        const pega = sel => {
          try {
            return this.uiGlobal ? this.uiGlobal.querySelector(sel) : null
          } catch (err) {
            return null
          }
        }
        Object.defineProperty(this.globals, '__texto', { value: sel => {
          const i = sel.lastIndexOf('|')
          const el = pega(i > 0 ? sel.slice(0, i).trim() : sel)
          if (!el) return ''
          if (i > 0) return String(el.getAttribute(sel.slice(i + 1).trim()) || '')
          let ws = hudEspacos.get(el)
          if (ws === undefined) {
            ws = /^pre/.test((el.ownerDocument.defaultView || window).getComputedStyle(el).whiteSpace)
            hudEspacos.set(el, ws)
          }
          return ws ? String(el.textContent || '').replace(/^\n+|\n+$/g, '') : String(el.textContent || '').replace(/\s+/g, ' ').trim()
        }, enumerable: false, configurable: true })
        Object.defineProperty(this.globals, '__existe', { value: sel => !!pega(sel), enumerable: false, configurable: true })
      }
      if (huds.length) {
        const lisa = g.imageSmoothingEnabled
        if (!this.hudEstado) this.hudEstado = new Map()
        const bal = huds.some(hd => Number(hd.balanco) > 0) ? this.hudBalanco(this.dt || 0) : null
        for (const hd of huds) {
          const gh = hd.porCima && g4 ? g4 : g
          const rw = Number(hd.refW) || 0
          const rh = Number(hd.refH) || 0
          const rs = rw > 0 && rh > 0 ? Math.min(this.W / rw, this.H / rh) : 1
          const rox = rw > 0 && rh > 0 ? (this.W - rw * rs) / 2 : 0
          const roy = rw > 0 && rh > 0 ? (this.H - rh * rs) / 2 : 0
          gh.setTransform(k * rs, 0, 0, k * rs, k * rox, k * roy)
          if (gh === g4) g4.imageSmoothingEnabled = g.imageSmoothingEnabled
          const fx = { dx: 0, dy: 0, viva: this.vivaFn || (this.vivaFn = k => this.texViva(k)) }
          if (hd.tremeTela) {
            fx.dx += so[0] * (Number(hd.forcaTela) || 1)
            fx.dy += so[1] * (Number(hd.forcaTela) || 1)
          }
          if (bal && Number(hd.balanco) > 0) {
            fx.dx += bal.x * Number(hd.balanco)
            fx.dy += bal.y * Number(hd.balanco)
          }
          const cx = hudDraw(gh, hd, this.globals, this.assets, rw > 0 && rh > 0 ? rw : this.W, rw > 0 && rh > 0 ? rh : this.H, this.hudEstado, this.dt || 0, this.t || 0, false, fx)
          this.hudCaixas.push({ hd, cx, rs, rox, roy })
          gh.setTransform(k, 0, 0, k, 0, 0)
        }
        g.imageSmoothingEnabled = lisa
        g.setTransform(k, 0, 0, k, 0, 0)
      }
      const fp = this.ents.find(e => e._alive && e.active !== false && e.c.fps && e.c.fps.mira !== false)
      if (fp) {
        const cx = this.W / 2
        const cy = this.H / 2
        const gap = 5 + (fp._kick || 0) * 7
        g.lineWidth = 2
        for (const [col, off] of [['rgba(0,0,0,0.7)', 1], ['#ffffff', 0]]) {
          g.strokeStyle = col
          g.beginPath()
          for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            g.moveTo(cx + ax * gap + off, cy + ay * gap + off)
            g.lineTo(cx + ax * (gap + 9) + off, cy + ay * (gap + 9) + off)
          }
          g.stroke()
        }
        if (fp._hitT > 0) {
          g.strokeStyle = '#ff5a5a'
          g.beginPath()
          for (const [ax, ay] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
            g.moveTo(cx + ax * 6, cy + ay * 6)
            g.lineTo(cx + ax * 13, cy + ay * 13)
          }
          g.stroke()
        }
        if (!this.locked()) {
          g.font = '600 16px system-ui, sans-serif'
          g.textAlign = 'center'
          g.textBaseline = 'top'
          g.fillStyle = 'rgba(0,0,0,0.6)'
          g.fillRect(cx - 170, cy + 40, 340, 30)
          g.fillStyle = '#ffffff'
          g.fillText(this.P.lang === 'en' ? 'Click to aim with the mouse (Esc releases)' : 'Clique pra mirar com o mouse (Esc solta)', cx, cy + 46)
        }
      }
      for (const e of this.ents) {
        if (!e._alive || e.active === false || !e.c.chuva || !e._ch || e.c.chuva.modo === 'malha') continue
        g.setTransform(k, 0, 0, k, 0, 0)
        chuvaDesenha(g, e.c.chuva, e._ch, this.W, this.H, e.c.chuva.modo === 'mundo' && this.chuvaEm3D(e))
      }
      for (const e of this.ents) {
        if (!e._alive || e.active === false || !e.c.clima || !e._cl || !e._cl.cfg) continue
        g.setTransform(k, 0, 0, k, 0, 0)
        chuvaDesenha(g, e._cl.cfg, e._cl.ch, this.W, this.H, true)
      }
      g.setTransform(k, 0, 0, k, 0, 0)
      if (this.modHooks.draw) {
        g.save()
        this.modCall('draw', g, this.dt)
        g.restore()
        g.setTransform(k, 0, 0, k, 0, 0)
      }
      if (this.prints.length) {
        g.font = '700 18px "JetBrains Mono", Consolas, monospace'
        g.textAlign = 'left'
        g.textBaseline = 'top'
        this.prints.forEach((p, i) => {
          g.globalAlpha = clamp(p.t, 0, 1)
          g.fillStyle = 'rgba(0,0,0,0.55)'
          const w = g.measureText(p.s).width
          g.fillRect(10, 10 + i * 26, w + 16, 24)
          g.fillStyle = p.c
          g.fillText(p.s, 18, 13 + i * 26)
        })
        g.globalAlpha = 1
      }
    }
  }

  async function boot () {
    const el = document.getElementById('rune-project')
    const P = JSON.parse(el.textContent)
    const mount = document.getElementById('rune-game') || document.body
    const gate = document.getElementById('rune-gate')
    if (gate) {
      await new Promise(res => {
        const go = () => {
          gate.removeEventListener('pointerdown', go)
          window.removeEventListener('keydown', go)
          res()
        }
        gate.addEventListener('pointerdown', go)
        window.addEventListener('keydown', go)
      })
      gate.remove()
    }
    const g = new Game(P, { mount })
    window.runeGame = g
    await g.start()
  }

  return { PLANOS, planoIdx, H2, H3, hierPassa, hierDesc, hierCiclo, hierRelativos, hierCopia, TIPO, lerCampos, compSource, trechoCampos, HUD_ANC, HUD_TIPOS, hudItemNovo, hudDraw, pixelDesenha, pixelLargura, hudVars, hudFmt, hudCond, hudVal, clothCols, meshCollider, meshColliderAsync, colisorPronto, isMeshCol, hitForma, cloth3Init, cloth3Mesh, cloth3Step, clothEnt, LIQS, LIQ_OPTS, liqState, liqStep, liqDraw2D, softInit, softSig, softStep, softDraw, uiCss, bindImgs, PARTS, PART_OPTS, partState, partMeio, partStep, partLook, partDraw2D, seguirMat, seguirRaiz, planoNoQuad, chuvaState, chuvaStep, chuvaDesenha, chuvaClarao, PEIXE_GEO, cardumeState, cardumeMeio, cardumeStep, cardumeExtras, aguaOp, sprite3dExtras, navGrade, navAchar, navPes, navObstaculo, chuvaOp, chuvaChao, hexRgb, CLIMA_TEMPOS, climaState, climaStep, climaOp, climaHoraTxt, geraRnd, geraFachada, geraPiso, geraPedraGeo, geraRodar, FILTROS, FILTRO_CAMPOS, filtroBase, filtroParams, FiltroGL, vigiaState, vigiaNome, vigiaPan, vigiaCam, vigiaVe, vigiaFiltro, rondaRota, rondaTabela, rondaNivelDe, rondaBloqueado, rondaState, light2D, flick, seedOf, hitBox, crispOf, inlineFix, COMPAT, scopeNames, normPath, PAD, PADS, TIMERS, scriptSource, nodeSource, srcKey, modBody, webfonts, UI_CSS, HOOKS, MOD_HOOKS, pivot2D, keyOf, fillText, VERSION, COMP, COMP_ORDER, NODES, CATS, KEYS, CMP, PROPS, FONTS, EASE_N, DEFAULT_SCRIPT, newComp, newEntity, newScene, newProject, Assets, Game, R3D, drawEnt2D, vis2D, clone, uid, toStr, keyLabel, normKey, compileGraph, boot, clamp, lerp }
})()

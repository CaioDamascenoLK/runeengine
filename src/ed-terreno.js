const TR_ABAS = [
  { id: 'relevo', nome: 'Relevo', ic: 'ter_relevo', k: 'R', dica: 'Sobe, desce, alisa e nivela o chão' },
  { id: 'pintar', nome: 'Pintar', ic: 'pencil', k: 'P', dica: 'Pinta as camadas do chão (grama, terra, pedra, areia)' },
  { id: 'veg', nome: 'Vegetação', ic: 'ter_arvore', k: 'V', dica: 'Espalha grama, flores, arbustos, árvores e pedras' },
  { id: 'obj', nome: 'Objetos', ic: 'molde', k: 'O', dica: 'Espalha cópias de um molde (casas, inimigos, baús…)' }
]
const TR_FERR = [
  { id: 'levantar', nome: 'Levantar', ic: 'sc_push', k: '1', dica: 'Sobe o chão. Segure parado pra subir mais. Ctrl abaixa.' },
  { id: 'suavizar', nome: 'Suavizar', ic: 'sc_smooth', k: '2', dica: 'Alisa morros, buracos e quinas. Shift suaviza com qualquer pincel.' },
  { id: 'aplainar', nome: 'Aplainar', ic: 'sc_flat', k: '3', dica: 'Nivela na altura de onde você clicou: bom pra estradas e bases de casas. Ctrl nivela na altura de onde o pincel está.' },
  { id: 'ruido', nome: 'Ruído', ic: 'ter_ruido', k: '4', dica: 'Deixa o chão irregular, com calombos naturais. Ctrl alisa.' },
  { id: 'degraus', nome: 'Degraus', ic: 'ter_degraus', k: '5', dica: 'Faz terraços em degraus, como plantações num morro.' }
]
const TERR = {
  on: false,
  id: null,
  aba: 'relevo',
  tool: 'levantar',
  raio: 6,
  forca: 0.5,
  dureza: 0.35,
  degrau: 1.5,
  camada: 1,
  vegSel: 0,
  vegNovo: 'grama',
  dens: 1,
  varia: 0.3,
  molde: '',
  objEsp: 5,
  objGira: true,
  inv: false,
  hover: null,
  stroke: null,
  ger: { tipo: 'colinas', altura: 8, escala: 24, semente: 1 },
  geracoes: new WeakMap(),
  ent () {
    const e = this.id ? ent(this.id) : null
    return e && e.c.mesh && e.c.mesh.shape === 'terreno' ? e : null
  },
  ter (e) {
    const x = e || this.ent()
    if (!x) return null
    if (!x.c.mesh.ter) x.c.mesh.ter = TER.novo(129, 64)
    return x.c.mesh.ter
  },
  eh (e) {
    return !!(e && e.c && e.c.mesh && e.c.mesh.shape === 'terreno' && scene().mode === '3d')
  },
  W (e) {
    const x = e || this.ent()
    return R.R3D.M.trs(x.x || 0, x.y || 0, x.z || 0, x.rx || 0, x.ry || 0, x.rz || 0, x.sx === undefined ? 1 : x.sx, x.sy === undefined ? 1 : x.sy, x.sz === undefined ? 1 : x.sz)
  },
  escala (e) {
    const x = e || this.ent()
    return Math.max(0.001, (Math.abs(x.sx === undefined ? 1 : x.sx) + Math.abs(x.sz === undefined ? 1 : x.sz)) / 2)
  },
  rLocal () {
    return this.raio / this.escala()
  },
  hit (sx, sy) {
    const e = this.ent()
    const t = this.ter()
    if (!e || !t) return null
    const r = VIEW.r3.ray(sx * VIEW.dpr, sy * VIEW.dpr)
    if (!r) return null
    const iv = R.R3D.M.inv(this.W(e))
    const o = R.R3D.M.xf(iv, r.o[0], r.o[1], r.o[2], 1)
    const d = R.R3D.M.xf(iv, r.d[0], r.d[1], r.d[2], 0)
    const k = TER.ray(t, [o[0], o[1], o[2]], [d[0], d[1], d[2]])
    if (k === null) return null
    const p = [o[0] + d[0] * k, o[1] + d[1] * k, o[2] + d[2] * k]
    const y = TER.alt(t, p[0], p[2])
    if (y === null) return null
    p[1] = y
    return { p }
  },
  fall (tn) {
    const dur = this.dureza * 0.85
    if (tn <= dur) return 1
    const u = (1 - tn) / Math.max(1e-6, 1 - dur)
    return u * u * (3 - 2 * u)
  },
  cada (t, cx, cz, R0, fn) {
    const c = TER.dados(t)
    const n = c.n
    const s = t.tam / (n - 1)
    const i0 = Math.max(0, Math.floor((cx - R0 + t.tam / 2) / s))
    const i1 = Math.min(n - 1, Math.ceil((cx + R0 + t.tam / 2) / s))
    const j0 = Math.max(0, Math.floor((cz - R0 + t.tam / 2) / s))
    const j1 = Math.min(n - 1, Math.ceil((cz + R0 + t.tam / 2) / s))
    let j = j0
    while (j <= j1) {
      let i = i0
      while (i <= i1) {
        const x = -t.tam / 2 + i * s
        const z = -t.tam / 2 + j * s
        const d = Math.hypot(x - cx, z - cz)
        if (d < R0) fn(j * n + i, this.fall(d / R0), i, j, x, z)
        i++
      }
      j++
    }
  },
  relevo (S, p, dt) {
    const t = S.t
    const c = TER.dados(t)
    const R0 = this.rLocal()
    const f0 = this.forca * S.pres
    const tool = S.tool
    const sg = S.inv ? -1 : 1
    if (tool === 'levantar') this.cada(t, p[0], p[2], R0, (k, f) => {
      c.h[k] = Math.max(-500, Math.min(500, c.h[k] + sg * f0 * R0 * 0.55 * dt * f))
    })
    else if (tool === 'suavizar' || (tool === 'ruido' && S.inv)) {
      const n = c.n
      const novo = []
      const a = Math.min(1, f0 * dt * 10)
      this.cada(t, p[0], p[2], R0, (k, f, i, j) => {
        let sum = 0
        let cnt = 0
        for (const dj of [-1, 0, 1]) {
          for (const di of [-1, 0, 1]) {
            const ii = i + di
            const jj = j + dj
            if (ii < 0 || jj < 0 || ii >= n || jj >= n) continue
            sum += c.h[jj * n + ii]
            cnt++
          }
        }
        novo.push([k, c.h[k] + (sum / cnt - c.h[k]) * a * f])
      })
      for (const [k, v] of novo) c.h[k] = v
    } else if (tool === 'aplainar') {
      const alvo = S.inv ? p[1] : S.alvo
      const a = Math.min(1, f0 * dt * 8)
      this.cada(t, p[0], p[2], R0, (k, f) => {
        c.h[k] += (alvo - c.h[k]) * a * f
      })
    } else if (tool === 'ruido') {
      const esc = Math.max(0.4, R0 * 0.3)
      this.cada(t, p[0], p[2], R0, (k, f, i, j, x, z) => {
        const nv = TER.fbm(x / esc, z / esc, S.seed, 3) - 0.5
        c.h[k] += nv * f0 * R0 * 0.5 * dt * f
      })
    } else if (tool === 'degraus') {
      const deg = Math.max(0.1, Number(this.degrau) || 1.5)
      const a = Math.min(1, f0 * dt * 6)
      this.cada(t, p[0], p[2], R0, (k, f) => {
        const alvo = Math.round(c.h[k] / deg) * deg
        c.h[k] += (alvo - c.h[k]) * a * f
      })
    }
    c.lim = null
    t.ver = (t.ver || 0) + 1
  },
  pinta (S, p, dt) {
    const t = S.t
    const c = TER.dados(t)
    const L = S.inv ? 0 : this.camada
    const a0 = Math.min(1, this.forca * S.pres * dt * 6)
    this.cada(t, p[0], p[2], this.rLocal(), (k, f) => {
      const o = k * 3
      const w = [0, c.w[o] / 255, c.w[o + 1] / 255, c.w[o + 2] / 255]
      w[0] = Math.max(0, 1 - w[1] - w[2] - w[3])
      const a = a0 * f
      let q = 1
      while (q < 4) {
        const alvo = q === L ? 1 : 0
        c.w[o + q - 1] = Math.round(Math.max(0, Math.min(1, w[q] + (alvo - w[q]) * a)) * 255)
        q++
      }
    })
    c.wv++
    VIEW.dirty = true
  },
  vegAtual (criar) {
    const t = this.ter()
    if (!t) return null
    if (!t.veg) t.veg = []
    if (t.veg[this.vegSel]) return t.veg[this.vegSel]
    if (!criar) return null
    const v = TER.novaVeg(this.vegNovo)
    t.veg.push(v)
    this.vegSel = t.veg.length - 1
    return v
  },
  veg (S, p, dt) {
    const t = S.t
    const v = S.v
    const d = TER.VEG[v.tipo] || TER.VEG.grama
    const R0 = this.rLocal()
    const esp = d.esp * Math.max(0.3, Number(v.tam) / d.tam) / Math.sqrt(Math.max(0.05, this.dens))
    const P = S.pts
    const perto = []
    let i = 0
    while (i < P.length) {
      const dx = P[i] - p[0]
      const dz = P[i + 1] - p[2]
      if (dx * dx + dz * dz < R0 * R0) perto.push(i)
      i += 4
    }
    if (S.inv) {
      const pr = Math.min(1, this.forca * S.pres * dt * 6)
      const fora = new Set(perto.filter(k => Math.random() < pr * this.fall(Math.hypot(P[k] - p[0], P[k + 1] - p[2]) / R0)))
      if (fora.size) {
        const nv = []
        let k = 0
        while (k < P.length) {
          if (!fora.has(k)) nv.push(P[k], P[k + 1], P[k + 2], P[k + 3])
          k += 4
        }
        S.pts = nv
        S.mudou = true
      }
      return
    }
    const alvo = Math.PI * R0 * R0 / (esp * esp)
    const falta = alvo - perto.length
    if (falta <= 0) return
    if (P.length / 4 >= d.max) {
      if (!S.cheio) toast(T('Essa camada de vegetação chegou no limite') + ' (' + d.max + '). ' + T('Crie outra camada ou aumente o tamanho das plantas.'), 'err', 4500)
      S.cheio = true
      return
    }
    S.acc = (S.acc || 0) + falta * Math.min(1, this.forca * S.pres * dt * 5)
    let tenta = Math.min(60, Math.floor(S.acc))
    S.acc -= tenta
    const half = t.tam / 2
    const min2 = (esp * 0.55) * (esp * 0.55)
    while (tenta > 0) {
      tenta--
      const ang = Math.random() * Math.PI * 2
      const rr = Math.sqrt(Math.random()) * R0
      const x = p[0] + Math.cos(ang) * rr
      const z = p[2] + Math.sin(ang) * rr
      if (Math.abs(x) > half || Math.abs(z) > half) continue
      if (Math.random() > this.fall(rr / R0)) continue
      let ok = true
      for (const k of perto) {
        const dx = P[k] - x
        const dz = P[k + 1] - z
        if (dx * dx + dz * dz < min2) {
          ok = false
          break
        }
      }
      if (!ok) continue
      const nn = TER.nrm(t, x, z)
      if ((v.tipo === 'arvore' || v.tipo === 'pinheiro') && nn[1] < 0.72) continue
      const sc = 1 + (Math.random() * 2 - 1) * this.varia
      P.push(Math.round(x * 100) / 100, Math.round(z * 100) / 100, Math.round(Math.random() * 628) / 100, Math.round(sc * 100) / 100)
      perto.push(P.length - 4)
      S.mudou = true
    }
  },
  vegPreview (S, fim) {
    if (!S.mudou) return
    const agora = performance.now()
    if (!fim && agora - (S.prev || 0) < 120) return
    S.prev = agora
    S.mudou = false
    const a = new Float32Array(S.pts)
    if (fim) TER.vegSalvar(S.t, S.v, a)
    else {
      TER.dados(S.t).vp.set(S.v, { s: S.v.p, a })
      S.v.ver = (S.v.ver || 0) + 1
    }
    VIEW.dirty = true
  },
  objs (e) {
    return scene().ents.filter(x => x.terObj === e.id)
  },
  obj (S, p) {
    const e = S.e
    const s = scene()
    const Wm = this.W(e)
    const wp = R.R3D.M.xf(Wm, p[0], p[1], p[2], 1)
    const R0 = this.raio
    const lista = this.objs(e)
    if (S.inv) {
      const fora = lista.filter(x => Math.hypot((x.x || 0) - wp[0], (x.z || 0) - wp[2]) < R0)
      if (!fora.length) return
      const tudo = new Set()
      for (const x of fora) {
        tudo.add(x)
        for (const d of R.hierDesc(s.ents, x)) tudo.add(d)
      }
      s.ents = s.ents.filter(x => !tudo.has(x))
      S.mudou = true
      return
    }
    const a = ED.P.assets.find(x => x.id === this.molde && x.type === 'molde')
    if (!a) return
    const esp = Math.max(0.3, Number(this.objEsp) || 5)
    if (S.ultimo && Math.hypot(S.ultimo[0] - wp[0], S.ultimo[2] - wp[2]) < esp * 0.5) return
    const t = S.t
    let k = 0
    while (k < 3) {
      k++
      const ang = Math.random() * Math.PI * 2
      const rr = k === 1 ? 0 : Math.sqrt(Math.random()) * this.rLocal()
      const lx = p[0] + Math.cos(ang) * rr
      const lz = p[2] + Math.sin(ang) * rr
      const ly = TER.alt(t, lx, lz)
      if (ly === null) continue
      const q = R.R3D.M.xf(Wm, lx, ly, lz, 1)
      if (lista.some(x => Math.hypot((x.x || 0) - q[0], (x.z || 0) - q[2]) < esp)) continue
      const x = Object.assign(R.clone(a.ent), { id: R.uid('e'), name: uniqueName(a.name, s.ents.map(y => y.name)), molde: a.id, active: true, terObj: e.id, pai: e.id })
      delete x.paiOsso
      delete x._hp
      x.x = q[0]
      x.z = q[2]
      x.y = q[1]
      if (this.objGira) x.ry = Math.round(Math.random() * 360)
      const B = R.hitBox(x, true, ED.A)
      if (B && isFinite(B.y[0])) x.y = Math.round((q[1] + (q[1] - B.y[0])) * 1000) / 1000
      x.x = Math.round(x.x * 1000) / 1000
      x.z = Math.round(x.z * 1000) / 1000
      s.ents.push(x)
      if (a.filhos && a.filhos.length) {
        const novos = R.hierCopia(x, a.raizId || '', null, a.filhos, true)
        for (const d of novos) d.deMolde = a.id
        s.ents.push(...novos)
      }
      lista.push(x)
      S.ultimo = q
      S.mudou = true
    }
  },
  aplica (S, p, dt) {
    if (S.aba === 'relevo') this.relevo(S, p, dt)
    else if (S.aba === 'pintar') this.pinta(S, p, dt)
    else if (S.aba === 'veg') {
      this.veg(S, p, dt)
      this.vegPreview(S)
    } else if (S.aba === 'obj') this.obj(S, p)
    VIEW.dirty = true
  },
  loop () {
    const S = this.stroke
    if (!S || S.fimLoop) return
    const agora = performance.now()
    const dt = Math.min(0.1, Math.max(0.001, (agora - S.t0) / 1000))
    S.t0 = agora
    const h0 = this.hover
    if (h0 && S.aba !== 'obj') {
      const a = S.ult || h0.p
      const dd = Math.hypot(h0.p[0] - a[0], h0.p[2] - a[2])
      const passo = Math.max(0.05, this.rLocal() * 0.35)
      const n = Math.min(12, Math.max(1, Math.ceil(dd / passo)))
      let k = 1
      while (k <= n) {
        const f = k / n
        const q = [a[0] + (h0.p[0] - a[0]) * f, 0, a[2] + (h0.p[2] - a[2]) * f]
        q[1] = TER.alt(S.t, q[0], q[2]) || 0
        this.aplica(S, q, dt / n)
        k++
      }
      S.ult = h0.p
    }
    requestAnimationFrame(() => this.loop())
  },
  down (ev, sx, sy) {
    if (ev.button !== 0 || ev.altKey) return false
    const e = this.ent()
    if (!e) return true
    const h0 = this.hit(sx, sy)
    if (!h0) return true
    if (this.aba === 'obj' && !(ev.ctrlKey || ev.metaKey) && !ED.P.assets.some(x => x.id === this.molde && x.type === 'molde')) {
      toast(T('Escolha um molde no Inspetor primeiro (botão direito num objeto > Virar molde).'), 'err', 5000)
      return true
    }
    mark()
    const t = this.ter(e)
    const inv = (ev.ctrlKey || ev.metaKey) !== this.inv
    const pres = ev.pointerType === 'pen' && ev.pressure > 0 ? Math.min(1, ev.pressure * 1.4) : 1
    const tool = this.aba === 'relevo' && ev.shiftKey ? 'suavizar' : this.tool
    const S = { aba: this.aba, tool, inv, pres, t, e, alvo: h0.p[1], seed: Math.floor(Math.random() * 9999), t0: performance.now() - 16, ult: null }
    if (S.aba === 'veg') {
      S.v = this.vegAtual(true)
      S.pts = Array.from(TER.vegPts(t, S.v))
    }
    this.stroke = S
    this.hover = h0
    if (S.aba === 'obj') this.obj(S, h0.p)
    requestAnimationFrame(() => this.loop())
    return true
  },
  move (sx, sy, ev) {
    const S = this.stroke
    if (S && ev && ev.pointerType === 'pen' && ev.pressure > 0) S.pres = Math.min(1, ev.pressure * 1.4)
    this.hover = this.hit(sx, sy)
    VIEW.dirty = true
    if (S && S.aba === 'obj' && this.hover) this.obj(S, this.hover.p)
    return !!S || !!this.hover
  },
  up () {
    const S = this.stroke
    if (!S) return false
    S.fimLoop = true
    this.stroke = null
    if (S.aba === 'relevo') TER.salvar(S.t, 'h')
    else if (S.aba === 'pintar') TER.salvar(S.t, 'w')
    else if (S.aba === 'veg') {
      S.mudou = true
      this.vegPreview(S, true)
    }
    if (S.aba === 'obj' && S.mudou) refresh('hier')
    VIEW.dirty = true
    touch()
    refresh('insp')
    return true
  },
  wheel (ev) {
    if (!ev.shiftKey) return false
    this.setRaio(this.raio * (ev.deltaY < 0 ? 1.1 : 0.9))
    return true
  },
  enter (e, aba) {
    if (!this.eh(e)) {
      toast(T('Escolha um terreno (Adicionar > Terreno).'), 'err')
      return
    }
    if (MESHED.on) MESHED.exit()
    if (SCULPT.on) SCULPT.exit()
    if (PAINT.on) PAINT.exit()
    if (OSSO.on) OSSO.exit()
    this.ter(e)
    this.id = e.id
    if (aba) this.setAba(aba, true)
    this.on = true
    this.stroke = null
    this.hover = null
    this.bar(true)
    VIEW.dirty = true
    refresh('insp')
  },
  exit () {
    if (!this.on) return
    if (this.stroke) this.up()
    this.on = false
    this.id = null
    this.hover = null
    this.bar(false)
    VIEW.dirty = true
    refresh('insp')
  },
  setAba (a, quieto) {
    if (!TR_ABAS.some(x => x.id === a)) return
    this.aba = a
    if (!quieto) {
      this.bar(true)
      refresh('insp')
      VIEW.dirty = true
    }
  },
  setTool (t) {
    if (!TR_FERR.some(x => x.id === t)) return
    this.tool = t
    this.aba = 'relevo'
    this.bar(true)
    refresh('insp')
    VIEW.dirty = true
  },
  setCamada (k) {
    this.camada = Math.max(0, Math.min(3, Math.round(k)))
    this.aba = 'pintar'
    this.bar(true)
    refresh('insp')
  },
  setRaio (v) {
    this.raio = Math.max(0.25, Math.min(200, Math.round(v * 100) / 100))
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
    for (const el of document.querySelectorAll('[data-tr]')) {
      const k = el.getAttribute('data-tr')
      const v = this[k]
      if (v !== undefined && Number(el.value) !== v) {
        el.value = String(v)
        rangeFill(el)
      }
    }
    for (const el of document.querySelectorAll('[data-trv]')) {
      const k = el.getAttribute('data-trv')
      el.textContent = k === 'raio' ? fmt(this.raio) + ' m' : Math.round(this[k] * 100) + '%'
    }
  },
  key (ev) {
    const k = ev.key
    const lk = k.length === 1 ? k.toLowerCase() : k
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return false
    if (k === 'Tab' || k === 'Escape') this.exit()
    else if (k === '[') this.setRaio(this.raio / 1.15)
    else if (k === ']') this.setRaio(this.raio * 1.15)
    else if (k === '{') this.setForca(this.forca - 0.1)
    else if (k === '}') this.setForca(this.forca + 0.1)
    else if (lk === 'r') this.setAba('relevo')
    else if (lk === 'p') this.setAba('pintar')
    else if (lk === 'v') this.setAba('veg')
    else if (lk === 'o') this.setAba('obj')
    else if (lk === 'i') {
      this.inv = !this.inv
      this.bar(true)
      refresh('insp')
    } else if (lk === 'f') VIEW.focus()
    else if (/^[1-9]$/.test(k)) {
      const n = Number(k)
      if (this.aba === 'relevo' && TR_FERR[n - 1]) this.setTool(TR_FERR[n - 1].id)
      else if (this.aba === 'pintar' && n <= 4) this.setCamada(n - 1)
      else if (this.aba === 'veg') {
        const t = this.ter()
        if (t && t.veg && t.veg[n - 1]) {
          this.vegSel = n - 1
          this.bar(true)
          refresh('insp')
        }
      } else return false
    } else return false
    return true
  },
  scr (p, Wm) {
    const w = R.R3D.M.xf(Wm, p[0], p[1], p[2], 1)
    return VIEW.proj(w[0], w[1], w[2])
  },
  anel (g, t, Wm, c, R0, cor, larg, tracos) {
    const pts = []
    let k = 0
    while (k <= 56) {
      const a = k / 56 * Math.PI * 2
      const x = c[0] + Math.cos(a) * R0
      const z = c[2] + Math.sin(a) * R0
      const y = TER.alt(t, Math.max(-t.tam / 2, Math.min(t.tam / 2, x)), Math.max(-t.tam / 2, Math.min(t.tam / 2, z)))
      pts.push(this.scr([x, (y === null ? c[1] : y) + 0.05, z], Wm))
      k++
    }
    const desenha = (cc, ll) => {
      g.strokeStyle = cc
      g.lineWidth = ll
      g.setLineDash(tracos || [])
      g.beginPath()
      let ini = false
      for (const s of pts) {
        if (!s) {
          ini = false
          continue
        }
        if (!ini) g.moveTo(s[0], s[1])
        else g.lineTo(s[0], s[1])
        ini = true
      }
      g.stroke()
      g.setLineDash([])
    }
    desenha('rgba(10,8,20,0.7)', larg + 2)
    desenha(cor, larg)
  },
  draw (g) {
    const e = this.ent()
    if (!e || ED.sel !== this.id || scene().mode !== '3d') {
      if (this.on) this.exit()
      return
    }
    const t = this.ter(e)
    const Wm = this.W(e)
    const h0 = this.hover
    const S0 = this.stroke
    const inv = S0 ? S0.inv : this.inv
    const cores = { relevo: inv ? '#6fd6ff' : '#ff9a3c', pintar: inv ? '#6fd6ff' : (t.cam[this.camada] || {}).cor || '#7be08f', veg: inv ? '#ff6b6b' : '#7be08f', obj: inv ? '#ff6b6b' : '#c79bff' }
    if (h0) {
      const R0 = this.rLocal()
      this.anel(g, t, Wm, h0.p, R0, cores[this.aba], 1.6)
      if (this.aba !== 'obj') this.anel(g, t, Wm, h0.p, R0 * this.dureza * 0.85, 'rgba(255,255,255,0.45)', 1, [4, 4])
      const s = this.scr(h0.p, Wm)
      if (s) {
        g.fillStyle = cores[this.aba]
        g.beginPath()
        g.arc(s[0], s[1], 2.5, 0, Math.PI * 2)
        g.fill()
      }
    }
    const ab = TR_ABAS.find(x => x.id === this.aba)
    let det = ''
    if (this.aba === 'relevo') det = T((TR_FERR.find(x => x.id === (S0 ? S0.tool : this.tool)) || TR_FERR[0]).nome)
    else if (this.aba === 'pintar') det = (inv ? T('apagando') : T((t.cam[this.camada] || {}).nome || 'Camada'))
    else if (this.aba === 'veg') {
      const v = (t.veg || [])[this.vegSel]
      det = v ? T((TER.VEG[v.tipo] || {}).nome || v.tipo) + ' · ' + (TER.vegPts(t, v).length / 4) : T('nova camada') + ': ' + T((TER.VEG[this.vegNovo] || {}).nome || '')
    } else {
      const a = ED.P.assets.find(x => x.id === this.molde)
      det = (a ? a.name : T('escolha um molde')) + ' · ' + this.objs(e).length
    }
    const txt = `${T('Terreno')} · ${T(ab.nome)}: ${det}${inv ? ' (' + T('invertido') + ')' : ''} · ${T('tamanho')} ${fmt(this.raio)} m · ${T('força')} ${Math.round(this.forca * 100)}% · ${T('[ ] tamanho · Ctrl inverte · R P V O trocam · Tab sai')}`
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
    const r = h('input', { type: 'range', class: 'prng', min, max, step, value: val, title: T(title), 'data-tr': attr })
    r.oninput = () => fn(Number(r.value))
    return r
  },
  bar (show) {
    let b = $('#terBar')
    if (!show) {
      if (b) b.remove()
      return
    }
    if (!b) {
      b = h('div', { id: 'terBar', class: 'mesh-bar sculpt-bar ter-bar' })
      $('#c2').parentElement.append(b)
    }
    b.innerHTML = ''
    const btn = (icon, label, key, fn, on, dica, attr) => h('button', Object.assign({ class: 'bsm' + (on ? ' on' : ''), title: (dica ? T(dica) + ' ' : '') + (key ? `(${key})` : ''), onclick: fn }, attr || {}), ic(icon), h('span', null, T(label)))
    const t = this.ter()
    const itens = []
    if (this.aba === 'relevo') for (const f of TR_FERR) itens.push(btn(f.ic, f.nome, f.k, () => this.setTool(f.id), this.tool === f.id, f.dica, { 'data-tt': f.id }))
    else if (this.aba === 'pintar' && t) t.cam.slice(0, 4).forEach((c, k) => itens.push(h('button', { class: 'bsm' + (this.camada === k ? ' on' : ''), title: T('Pintar com') + ' ' + c.nome + ' (' + (k + 1) + ')', onclick: () => this.setCamada(k), 'data-tc': k }, h('i', { class: 'ter-sw', style: { background: c.cor } }), h('span', null, c.nome))))
    else if (this.aba === 'veg' && t) (t.veg || []).forEach((v, k) => itens.push(h('button', { class: 'bsm' + (this.vegSel === k ? ' on' : ''), onclick: () => {
      this.vegSel = k
      this.bar(true)
      refresh('insp')
    }, title: '(' + (k + 1) + ')' }, h('i', { class: 'ter-sw', style: { background: v.cor } }), h('span', null, T((TER.VEG[v.tipo] || {}).nome || v.tipo)))))
    b.append(
      h('b', { class: 'mb-t' }, T('Terreno')),
      ...TR_ABAS.map(a => btn(a.ic, a.nome, a.k, () => this.setAba(a.id), this.aba === a.id, a.dica, { 'data-ta': a.id })),
      h('i', { class: 'sep' }),
      ...itens,
      itens.length ? h('i', { class: 'sep' }) : '',
      h('label', { class: 'plbl' }, T('Tamanho')),
      this.rng('raio', 0.5, 60, 0.25, this.raio, v => this.setRaio(v), 'Tamanho do pincel em metros ([ e ])'),
      h('label', { class: 'plbl' }, T('Força')),
      this.rng('forca', 0.05, 1, 0.05, this.forca, v => this.setForca(v), 'Força do pincel ({ e })'),
      h('i', { class: 'sep' }),
      btn('x', 'Sair', 'Tab', () => this.exit(), false, 'Sair da edição do terreno')
    )
  },
  chip (label, on, fn, title, attr) {
    return h('button', Object.assign({ class: 'chip' + (on ? ' on' : ''), title: title ? T(title) : '', onclick: fn }, attr || {}), T(label))
  },
  async gerar (e, somar) {
    const t = this.ter(e)
    const opcoes = Object.assign({}, this.ger, { somar })
    const { n, tam, h } = t
    const pedido = {}
    this.geracoes.set(t, pedido)
    try {
      const relevo = await RUNE_TAREFAS.executar('relevo', [{ n, tam, h }, opcoes])
      if (this.geracoes.get(t) !== pedido || ED.playing || ent(e.id) !== e || e.c.mesh?.ter !== t || t.n !== n || t.tam !== tam || t.h !== h || this.stroke) return
      mark()
      t.h = relevo
      t.ver = (t.ver || 0) + 1
      touch()
      VIEW.dirty = true
      refresh('insp')
    } catch (err) {
      toast(err.message, 'err')
    } finally {
      if (this.geracoes.get(t) === pedido) this.geracoes.delete(t)
    }
  },
  pintarAuto (e) {
    const t = this.ter(e)
    mark()
    TER.pintarAuto(t)
    touch()
    VIEW.dirty = true
    refresh('insp')
  },
  zerar (e) {
    const t = this.ter(e)
    mark()
    TER.dados(t).h.fill(0)
    TER.salvar(t, 'h')
    touch()
    VIEW.dirty = true
    refresh('insp')
  },
  limparVeg (e) {
    const t = this.ter(e)
    const v = (t.veg || [])[this.vegSel]
    if (!v) return
    mark()
    t.veg.splice(this.vegSel, 1)
    this.vegSel = Math.max(0, this.vegSel - 1)
    touch()
    VIEW.dirty = true
    this.bar(this.on)
    refresh('insp')
  },
  novaCamadaVeg (e, tipo) {
    const t = this.ter(e)
    mark()
    if (!t.veg) t.veg = []
    t.veg.push(TER.novaVeg(tipo || this.vegNovo))
    this.vegSel = t.veg.length - 1
    touch()
    if (this.on) this.bar(true)
    refresh('insp')
  },
  setTam (e, v) {
    const t = this.ter(e)
    const nv = Math.max(4, Math.min(4000, Number(v) || t.tam))
    if (nv === t.tam) return
    mark()
    const k = nv / t.tam
    for (const x of t.veg || []) {
      const a = TER.vegPts(t, x).slice()
      let i = 0
      while (i < a.length) {
        a[i] *= k
        a[i + 1] *= k
        i += 4
      }
      TER.vegSalvar(t, x, a)
    }
    t.tam = nv
    TER.salvar(t)
    touch()
    VIEW.dirty = true
    refresh('insp')
  },
  setRes (e, n) {
    const t = this.ter(e)
    if (TER.resOk(n) === t.n) return
    mark()
    TER.redimensionar(t, n)
    touch()
    VIEW.dirty = true
    refresh('insp')
  },
  secao (box, e) {
    const t = this.ter(e)
    const on = this.on && this.id === e.id
    const L = TER.limites(t)
    const rows = []
    rows.push(h('div', { class: 'ter-abas' }, TR_ABAS.map(a => h('button', { class: 'sc-t' + (on && this.aba === a.id ? ' on' : ''), title: T(a.dica), 'data-ter-aba': a.id, onclick: () => {
      if (on && this.aba === a.id) this.exit()
      else this.enter(e, a.id)
    } }, ic(a.ic), h('span', null, T(a.nome)), h('kbd', null, a.id === 'relevo' ? 'B' : a.id === 'pintar' ? 'P' : a.k)))))
    if (on) this.corpoModo(rows, e, t)
    else rows.push(h('div', { class: 'hint' }, T('Escolha o que fazer acima. Na cena: arraste com o botão esquerdo pra pintar, o direito gira a vista e Shift + roda muda o tamanho do pincel.')))
    const tam = h('input', { class: 'in', type: 'number', min: 4, max: 4000, step: 1, value: t.tam, 'data-ter-tam': '' })
    tam.onchange = () => this.setTam(e, tam.value)
    const res = h('select', { class: 'sel2', 'data-ter-res': '' }, TER.RES.map(n => h('option', { value: n }, n + ' × ' + n + (n === 33 ? ' (' + T('leve') + ')' : n === 129 ? ' (' + T('padrão') + ')' : n === 257 ? ' (' + T('detalhado') + ')' : ''))))
    res.value = String(t.n)
    res.onchange = () => this.setRes(e, Number(res.value))
    rows.push(INSP.row(T('Tamanho (metros)'), tam))
    rows.push(INSP.row(T('Detalhe'), res))
    rows.push(h('div', { class: 'hint', 'data-ter-info': '' }, `${t.n} × ${t.n} ${T('pontos')} · ${T('um a cada')} ${fmt(TER.passo(t))} m · ${T('altura de')} ${fmt(L.min[1])} ${T('a')} ${fmt(L.max[1])} m`))
    box.append(INSP.sec('ter', T('Terreno') + ': ' + e.name, 'ter_relevo', '#5fae4a', rows))
    this.secGerar(box, e, t)
    this.secCamadas(box, e, t)
  },
  corpoModo (rows, e, t) {
    if (this.aba === 'relevo') {
      const f0 = TR_FERR.find(x => x.id === this.tool) || TR_FERR[0]
      rows.push(h('div', { class: 'sc-tools' }, TR_FERR.map(f => h('button', { class: 'sc-t' + (this.tool === f.id ? ' on' : ''), title: T(f.dica), onclick: () => this.setTool(f.id), 'data-tt': f.id }, ic(f.ic), h('span', null, T(f.nome)), h('kbd', null, f.k)))))
      rows.push(h('div', { class: 'hint' }, T(f0.dica)))
      if (this.tool === 'degraus') {
        const d = h('input', { class: 'in', type: 'number', min: 0.1, step: 0.1, value: this.degrau })
        d.onchange = () => {
          this.degrau = Math.max(0.1, Number(d.value) || 1.5)
        }
        rows.push(INSP.row(T('Altura do degrau (m)'), d))
      }
    } else if (this.aba === 'pintar') {
      rows.push(h('div', { class: 'sc-tools' }, t.cam.slice(0, 4).map((c, k) => h('button', { class: 'sc-t' + (this.camada === k ? ' on' : ''), onclick: () => this.setCamada(k), 'data-tc': k }, h('i', { class: 'ter-sw', style: { background: c.cor } }), h('span', null, c.nome), h('kbd', null, String(k + 1))))))
      rows.push(h('div', { class: 'hint' }, T('Pinta a camada escolhida por cima das outras. Ctrl apaga (volta pra primeira camada). Edite cores e texturas em “Camadas do chão”.')))
    } else if (this.aba === 'veg') this.corpoVeg(rows, e, t)
    else this.corpoObj(rows, e)
    const brilho = (lbl, attr, min, max, step, fn, dica, val) => INSP.row(T(lbl), h('div', { class: 'rng' }, this.rng(attr, min, max, step, this[attr], fn, dica), h('output', { 'data-trv': attr }, val)))
    rows.push(brilho('Tamanho do pincel', 'raio', 0.5, 60, 0.25, v => this.setRaio(v), 'Em metros ([ e ])', fmt(this.raio) + ' m'))
    rows.push(brilho('Força', 'forca', 0.05, 1, 0.05, v => this.setForca(v), 'Força do pincel ({ e })', Math.round(this.forca * 100) + '%'))
    if (this.aba !== 'obj') rows.push(brilho('Dureza da borda', 'dureza', 0, 1, 0.05, v => this.setDureza(v), 'Baixa deixa a borda do pincel macia', Math.round(this.dureza * 100) + '%'))
    rows.push(INSP.row(T('Pincel'), h('div', { class: 'chips' }, this.chip('Inverter', this.inv, () => {
      this.inv = !this.inv
      this.bar(true)
      refresh('insp')
    }, 'Faz o contrário (abaixa, apaga, tira). Ctrl faz o mesmo na hora. (I)'))))
    rows.push(h('button', { class: 'bsm', style: { marginTop: '6px' }, onclick: () => this.exit() }, ic('x'), h('span', null, T('Sair da edição do terreno (Tab)'))))
  },
  corpoVeg (rows, e, t) {
    const lista = t.veg || []
    if (lista.length) rows.push(h('div', { class: 'ter-veg' }, lista.map((v, k) => h('button', { class: 'sc-t' + (this.vegSel === k ? ' on' : ''), 'data-tv': k, onclick: () => {
      this.vegSel = k
      this.bar(true)
      refresh('insp')
    } }, h('i', { class: 'ter-sw', style: { background: v.cor } }), h('span', null, T((TER.VEG[v.tipo] || {}).nome || v.tipo)), h('small', null, String(TER.vegPts(t, v).length / 4)), h('kbd', null, String(k + 1))))))
    const tipo = h('select', { class: 'sel2', 'data-ter-vegtipo': '' }, Object.keys(TER.VEG).map(k => h('option', { value: k }, T(TER.VEG[k].nome))))
    tipo.value = this.vegNovo
    tipo.onchange = () => {
      this.vegNovo = tipo.value
    }
    rows.push(INSP.row(T('Nova camada'), h('div', { class: 'colr' }, tipo, h('button', { class: 'bsm pri', 'data-ter-vegadd': '', onclick: () => this.novaCamadaVeg(e, tipo.value) }, ic('plus'), h('span', null, T('Criar'))))))
    const v = lista[this.vegSel]
    if (!v) {
      rows.push(h('div', { class: 'hint' }, T('Crie uma camada de vegetação, ou só pinte: a primeira pincelada cria uma do tipo escolhido.')))
      return
    }
    const r = () => {
      VIEW.dirty = true
      this.bar(true)
    }
    rows.push(INSP.row(T('Cor'), INSP.color(v, 'cor', r)))
    if (v.tipo === 'arvore' || v.tipo === 'pinheiro' || v.tipo === 'flores') rows.push(INSP.row(v.tipo === 'flores' ? T('Cor do caule') : T('Cor do tronco'), INSP.color(v, 'cor2', r)))
    rows.push(INSP.row(T('Tamanho (m)'), INSP.num(v, 'tam', { on: r })))
    rows.push(INSP.row(T('Faz sombra'), INSP.toggle(v, 'sombra', r)))
    rows.push(INSP.row(T('Balanço no vento'), INSP.num(v, 'balanco', { min: 0, max: 1.5, step: 0.05, on: r })))
    const dens = h('div', { class: 'rng' }, this.rng('dens', 0.1, 3, 0.05, this.dens, x => {
      this.dens = x
      this.syncNum()
    }, 'Quantas plantas por área'), h('output', null, ''))
    rows.push(INSP.row(T('Densidade'), dens))
    const vr = h('div', { class: 'rng' }, this.rng('varia', 0, 0.8, 0.05, this.varia, x => {
      this.varia = x
    }, 'Quanto o tamanho de cada planta varia'), h('output', null, ''))
    rows.push(INSP.row(T('Variação de tamanho'), vr))
    rows.push(h('div', { class: 'sc-acts' }, h('button', { class: 'bsm', 'data-ter-vegdel': '', onclick: () => this.limparVeg(e) }, ic('trash'), h('span', null, T('Apagar esta camada')))))
    rows.push(h('div', { class: 'hint' }, T('Arraste pra plantar. Ctrl tira. Cada camada vira uma malha só, então dá pra ter milhares de plantas sem pesar.')))
  },
  corpoObj (rows, e) {
    const o = { molde: this.molde }
    rows.push(INSP.row(T('Molde'), INSP.asset(o, 'molde', 'molde', () => {
      this.molde = o.molde
      this.bar(true)
    })))
    const esp = h('input', { class: 'in', type: 'number', min: 0.3, step: 0.5, value: this.objEsp })
    esp.onchange = () => {
      this.objEsp = Math.max(0.3, Number(esp.value) || 5)
    }
    rows.push(INSP.row(T('Distância entre eles (m)'), esp))
    rows.push(INSP.row(T('Girar sozinho'), h('div', { class: 'chips' }, this.chip('Sim', this.objGira, () => {
      this.objGira = true
      refresh('insp')
    }), this.chip('Não', !this.objGira, () => {
      this.objGira = false
      refresh('insp')
    }))))
    rows.push(h('div', { class: 'hint' }, `${this.objs(e).length} ${T('objetos espalhados neste terreno')}. ${T('Eles viram filhos do terreno e cópias do molde (Aplicar no molde muda todos). Ctrl tira.')}`))
  },
  secGerar (box, e, t) {
    const G = this.ger
    const rows = []
    rows.push(INSP.row(T('Tipo'), INSP.select(G, 'tipo', TER.TIPOS.map(k => [k, T({ colinas: 'Colinas', montanhas: 'Montanhas', dunas: 'Dunas', ilha: 'Ilha', planalto: 'Planaltos em degraus', plano: 'Plano' }[k])]), () => refresh('insp'))))
    if (G.tipo !== 'plano') {
      rows.push(INSP.row(T('Altura (m)'), INSP.num(G, 'altura', {})))
      rows.push(INSP.row(T('Tamanho das formas (m)'), INSP.num(G, 'escala', {})))
      const sem = INSP.num(G, 'semente', { int: true })
      rows.push(INSP.row(T('Semente'), h('div', { class: 'colr' }, sem, h('button', { class: 'bsm', title: T('Outra semente aleatória'), 'data-ter-dado': '', onclick: () => {
        G.semente = Math.floor(Math.random() * 99999)
        this.gerar(e, false)
      } }, ic('dice')))))
    }
    rows.push(h('div', { class: 'sc-acts' },
      h('button', { class: 'bsm pri', 'data-ter-gerar': '', onclick: () => this.gerar(e, false) }, ic('ter_relevo'), h('span', null, T('Gerar relevo'))),
      h('button', { class: 'bsm', title: T('Soma esse relevo ao que já existe'), onclick: () => this.gerar(e, true) }, ic('plus'), h('span', null, T('Somar')))))
    rows.push(h('div', { class: 'sc-acts' },
      h('button', { class: 'bsm', 'data-ter-auto': '', title: T('Pedra nas encostas, terra nos barrancos, areia na beira da água'), onclick: () => this.pintarAuto(e) }, ic('pencil'), h('span', null, T('Pintar pela inclinação'))),
      h('button', { class: 'bsm', onclick: () => this.zerar(e) }, ic('sc_flat'), h('span', null, T('Aplainar tudo')))))
    rows.push(h('div', { class: 'hint' }, T('A mesma semente sempre gera o mesmo relevo. Ctrl+Z desfaz.')))
    box.append(INSP.sec('ter:gerar', T('Gerar relevo'), 'dice', '#5f8fd6', rows))
  },
  secCamadas (box, e, t) {
    const rows = []
    const r = () => {
      VIEW.dirty = true
      if (this.on) this.bar(true)
    }
    t.cam.slice(0, 4).forEach((c, k) => {
      rows.push(h('div', { class: 'ter-camh' }, h('i', { class: 'ter-sw', style: { background: c.cor } }), INSP.text(c, 'nome', { on: r })))
      rows.push(INSP.row(T('Cor'), INSP.color(c, 'cor', r)))
      rows.push(INSP.row(T('Textura'), INSP.asset(c, 'tex', 'image', r)))
      if (c.tex) rows.push(INSP.row(T('Tamanho da textura (m)'), INSP.num(c, 'tam', { on: r })))
      if (k >= 2 && c.tex && VIEW.r3 && VIEW.r3.ok && !VIEW.r3.ter4) rows.push(h('div', { class: 'hint' }, T('Este computador só mostra textura nas 2 primeiras camadas; esta aparece só com a cor.')))
    })
    rows.push(h('div', { class: 'hint' }, T('A primeira camada cobre tudo; as outras são pintadas por cima. A cor multiplica a textura.')))
    box.append(INSP.sec('ter:cam', T('Camadas do chão'), 'image', '#c9a25a', rows))
  }
}

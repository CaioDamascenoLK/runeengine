const VIEW = {
  dirty: true,
  tool: 'move',
  snap: false,
  cams2: {},
  cams3: {},
  keys3: new Set(),
  ptm: new WeakMap(),
  sbm: new WeakMap(),
  lqm: new WeakMap(),
  c3m: new WeakMap(),
  flySpeed: 6,
  drag: null,
  hover: null,
  w: 1,
  h: 1,
  dpr: 1,
  init () {
    this.host = $('#sceneHost')
    this.cv2 = $('#c2')
    this.cv3 = $('#c3')
    this.g = this.cv2.getContext('2d')
    const ro = new ResizeObserver(() => {
      this.size()
      this.draw()
    })
    ro.observe(this.host)
    this.bar()
    const c = this.cv2
    c.addEventListener('pointerdown', ev => this.down(ev))
    c.addEventListener('pointermove', ev => this.move(ev))
    c.addEventListener('pointerup', ev => this.up(ev))
    c.addEventListener('pointercancel', ev => this.up(ev))
    c.addEventListener('lostpointercapture', () => {
      if (this.drag) this.up({})
    })
    c.addEventListener('wheel', ev => this.wheel(ev), { passive: false })
    c.addEventListener('contextmenu', ev => ev.preventDefault())
    c.addEventListener('dblclick', ev => this.dbl(ev))
    c.addEventListener('dragover', ev => {
      if (ev.dataTransfer.types.includes('rune/asset') || ev.dataTransfer.types.includes('Files')) {
        ev.preventDefault()
        ev.dataTransfer.dropEffect = 'copy'
      }
    })
    c.addEventListener('drop', ev => this.drop(ev))
    window.addEventListener('blur', () => this.keys3.clear())
    const loop = t => {
      requestAnimationFrame(loop)
      const ft = this.flyT || t
      this.flyT = t
      if (!ED.P || ED.tab !== 'scene') return
      if (this.keys3.size && this.drag && this.drag.mode === 'look' && is3D()) this.fly(Math.min(0.05, (t - ft) / 1000))
      const sc = scene()
      if (!ED.playing && sc.ents.some(e => e.pai) && R.hierPassa(sc.ents, e => sc.mode === '3d' && e.layer !== 'ui', null)) {
        this.dirty = true
        if (!this.drag) INSP.sync()
      }
      const fx = !ED.playing && (OSSO.playing || sc.ents.some(e => e.active !== false && (e.c.particles || e.c.chuva || e.c.cardume || e.c.agua || e.c.clima || (e.c.navegar && e.id === ED.sel) || (e.c.sprite3d && e.c.sprite3d.play !== false) || (e.c.mesh && Number(e.c.mesh.balanco) > 0) || e.c.liquido || (e.c.mole && sc.mode === '3d') || (e.c.light && Number(e.c.light.chama) > 0))))
      if (fx) {
        const dt = Math.min(0.05, Math.max(0, (t - (this.fxT || t)) / 1000))
        if (OSSO.tick(dt)) this.dirty = true
        const three = sc.mode === '3d'
        const vento = three && sc.ents.some(e => e.c.particles && R.PARTS[e.c.particles.preset]?.forma) ? this.climaOpEd(sc)?.vento : null
        for (const e of sc.ents) if (e.c.particles && e.active !== false) R.partStep(e, this.pst(e), dt, three, t / 1000, three ? R.partMeio(e, sc.ents, vento) : null)
        for (const e of sc.ents) if (e.c.chuva && e.active !== false) R.chuvaStep(this.chuvaG(), e, this.chs(e), dt)
        for (const e of sc.ents) if (e.c.cardume && e.active !== false) R.cardumeStep(e, this.cds(e), dt, R.cardumeMeio(e, sc.ents, ED.A))
        if (sc.mode === '3d') {
          for (const e of sc.ents) {
            if (!e.c.clima || e.active === false) continue
            const st = this.cls(e)
            st.parado = !this.climaPassa
            st.fixo = !this.climaPassa
            R.climaStep(this.chuvaG(), e, st, dt)
          }
        }
        if (three) {
          const soft = sc.ents.filter(e => e.c.mole && e.active !== false && e.layer !== 'ui')
          if (soft.length) {
            const bx = R.clothCols(sc.ents.filter(x => x.active !== false && x.layer !== 'ui' && !x.c.mole && (x.solido === true || (x.c.body && x.c.body.kind !== 'trigger'))), ED.A)
            const g3 = sc.gravity === undefined ? 20 : Number(sc.gravity)
            for (const e of soft) {
              const st = this.c3s(e)
              const tg = e.c.mole.alvo ? sc.ents.find(x => x.name === e.c.mole.alvo) : null
              R.cloth3Step(e, st, dt / 2, g3, bx, 0, tg)
              R.cloth3Step(e, st, dt / 2, g3, bx, 0, tg)
            }
          }
        }
        const liq = sc.ents.filter(e => e.c.liquido && e.active !== false && e.layer !== 'ui')
        if (liq.length) {
          const boxes = sc.ents.filter(x => x.active !== false && x.layer !== 'ui' && (x.solido === true || (x.c.body && (x.c.body.kind === 'static' || x.c.body.kind === 'dyn')))).map(x => R.hitBox(x, three, ED.A))
          const grav = sc.gravity === undefined ? (three ? 20 : 1600) : Number(sc.gravity)
          for (const e of liq) {
            const st = this.lqs(e)
            const sig = e.x + '|' + e.y + '|' + (e.z || 0) + '|' + JSON.stringify(e.c.liquido)
            if (st.esig !== sig) {
              Object.assign(st, R.liqState())
              st.esig = sig
            }
            R.liqStep(e, st, dt, three, grav, boxes)
          }
        }
      }
      this.fxT = t
      if (!ED.playing && t - (this.ftT || 0) > 90) {
        const se = selEnt()
        if (se && se.c.filtroTela) {
          this.ftT = t
          this.dirty = true
        }
      }
      if (!ED.playing && sc.mode === '3d' && t - (this.camT || 0) > 125) {
        const se = selEnt()
        if ((se && se.c.vigia) || sc.ents.some(x => x.c.mesh && /^cam:/.test(x.c.mesh.texViva || ''))) {
          this.camT = t
          this.dirty = true
        }
      }
      const anim = fx || (!is3D() && sc.ents.some(e => e.c.sprite && e.c.sprite.play && ED.A.img[e.c.sprite.img] && ED.A.img[e.c.sprite.img].frames.length > 1))
      if (this.dirty || (anim && t - (this.lastT || 0) > 30)) {
        this.lastT = t
        this.draw()
      }
    }
    requestAnimationFrame(loop)
  },
  gradeVisivel () {
    if (this.grade3d === undefined) {
      try {
        this.grade3d = localStorage.getItem('rune:grade3d') !== '0'
      } catch (err) {
        this.grade3d = true
      }
    }
    return this.grade3d
  },
  trocarGrade (v) {
    this.grade3d = v === undefined ? !this.gradeVisivel() : !!v
    try {
      localStorage.setItem('rune:grade3d', this.grade3d ? '1' : '0')
    } catch (err) {
      this.grade3d = !!this.grade3d
    }
    const bt = $('#bGrade3d')
    if (bt) bt.classList.toggle('on', this.grade3d)
    this.dirty = true
    return this.grade3d
  },
  bar () {
    const b = $('#sceneBar')
    b.innerHTML = ''
    const tool = (id, icon, label, key) => h('button', {
      class: 'bsm' + (this.tool === id ? ' on' : ''),
      'data-tool': id,
      title: `${label} (${key})`,
      onclick: () => this.setTool(id)
    }, ic(icon), h('span', null, label))
    b.append(tool('move', 'cursor', 'Mover', 'V / W'), tool('rotate', 'rotate', 'Girar', 'E'), tool('scale', 'scale', 'Escalar', 'R'), tool('text', 'text', 'Texto', 'T'), tool('hitbox', 'hitbox', 'Hitbox', 'H'))
    b.append(h('i', { class: 'sep' }))
    b.append(h('button', {
      class: 'bsm' + (this.snap ? ' on' : ''),
      id: 'bSnap',
      title: 'Encaixar na grade (segure Ctrl pra inverter)',
      onclick: () => {
        this.snap = !this.snap
        $('#bSnap').classList.toggle('on', this.snap)
      }
    }, ic('grid'), h('span', null, 'Grade')))
    b.append(h('button', { class: 'bsm only3' + (this.gradeVisivel() ? ' on' : ''), id: 'bGrade3d', title: T('Mostrar a grade infinita do chão no 3D (Shift + G)'), onclick: () => this.trocarGrade() }, ic('grid'), h('span', null, T('Chão'))))
    b.append(h('button', { class: 'bsm', title: 'Focar no objeto selecionado (F)', onclick: () => this.focus() }, ic('focus'), h('span', null, 'Focar')))
    b.append(h('button', { class: 'bsm', title: 'Mostrar a tela do jogo inteira', onclick: () => this.home() }, ic('home'), h('span', null, 'Tela do jogo')))
    b.append(h('button', { class: 'bsm only3', id: 'bCamView', title: 'Olhar pelos olhos da câmera do jogo (Num 0)', onclick: () => this.camView() }, ic('eye'), h('span', null, 'Ver pela câmera')))
    b.append(h('button', { class: 'bsm only3', id: 'bCamHere', title: 'Leva a câmera do jogo pra onde você está olhando agora', onclick: () => this.camHere() }, ic('cam'), h('span', null, 'Câmera aqui')))
    b.append(h('button', { class: 'bsm on', id: 'bLayers', title: 'Mostrar as cenas que ficam por cima desta', onclick: ev => {
      this.showLayers = this.showLayers === false
      ev.currentTarget.classList.toggle('on', this.showLayers !== false)
      this.htmlDirty = true
      this.dirty = true
    } }, ic('layers')))
    b.append(h('button', { class: 'bsm', title: 'Atalhos do teclado (?)', onclick: () => shortcutsHelp() }, ic('keyboard')))
    b.append(h('i', { class: 'grow' }))
    b.append(h('span', { class: 'lbl', id: 'sceneLbl' }))
    b.append(h('i', { class: 'sep' }))
    b.append(h('button', { class: 'bsm', 'data-undo': '', title: 'Desfazer (Ctrl+Z)', onclick: undo }, ic('undo')))
    b.append(h('button', { class: 'bsm', 'data-redo': '', title: 'Refazer (Ctrl+Y)', onclick: redo }, ic('redo')))
    updUndo()
  },
  setTool (t) {
    this.tool = t
    for (const b of $$('#sceneBar [data-tool]')) b.classList.toggle('on', b.dataset.tool === t)
    this.dirty = true
  },
  size () {
    const r = this.host.getBoundingClientRect()
    this.w = Math.max(1, r.width)
    this.h = Math.max(1, r.height)
    this.dpr = Math.min(2, window.devicePixelRatio || 1)
    for (const c of [this.cv2, this.cv3]) {
      const w = Math.round(this.w * this.dpr)
      const hh = Math.round(this.h * this.dpr)
      if (c.width !== w) c.width = w
      if (c.height !== hh) c.height = hh
    }
    this.dirty = true
  },
  cam2 () {
    const id = ED.sceneId
    if (!this.cams2[id]) {
      const P = ED.P
      const z = Math.min((this.w - 60) / P.w, (this.h - 60) / P.h, 1)
      const c = this.gameCam()
      this.cams2[id] = { x: c.x, y: c.y, z: Math.max(0.05, z) }
    }
    return this.cams2[id]
  },
  cam3 () {
    const id = ED.sceneId
    if (!this.cams3[id]) {
      const ce = scene() && scene().camEditor
      this.cams3[id] = ce ? { yaw: Number(ce.yaw) || 0, pitch: Number(ce.pitch) || 0, dist: Number(ce.dist) || 5, t: Array.isArray(ce.t) ? ce.t.slice(0, 3).map(Number) : [0, 0.5, 0] } : { yaw: 32, pitch: 30, dist: 15, t: [0, 0.5, 0] }
    }
    return this.cams3[id]
  },
  vizinhas3 (s) {
    if (this.showLayers === false || !s || s.mode !== '3d') return []
    const cenas = layersOf(s).filter(x => x.mode === '3d').concat(ED.P.scenes.filter(x => x !== s && x.mode === '3d' && Array.isArray(x.camadas) && x.camadas.includes(s.id)))
    const out = []
    for (const c of cenas) for (const e of c.ents) if (e.layer !== 'ui' && e.active !== false && !e.hide && !e.c.light && !e.c.camera) out.push(e)
    return out
  },
  gameCam () {
    const s = scene()
    const c = s.ents.find(e => e.c.camera && e.c.camera.main) || s.ents.find(e => e.c.camera)
    return c ? { x: c.x || 0, y: c.y || 0, z: c.c.camera.zoom || 1 } : { x: 0, y: 0, z: 1 }
  },
  frame2 () {
    const P = ED.P
    const c = this.gameCam()
    return { x: c.x - P.w / 2 / c.z, y: c.y - P.h / 2 / c.z, w: P.w / c.z, h: P.h / c.z, z: c.z }
  },
  frame3 () {
    const P = ED.P
    const k = Math.min((this.w - 40) / P.w, (this.h - 40) / P.h)
    const kk = Math.max(0.05, k)
    return { x: (this.w - P.w * kk) / 2, y: (this.h - P.h * kk) / 2, w: P.w * kk, h: P.h * kk, k: kk }
  },
  xf (e) {
    if (is3D()) {
      const f = this.frame3()
      return { s: f.k, ox: f.x, oy: f.y }
    }
    const c = this.cam2()
    if (e.layer === 'ui') {
      const f = this.frame2()
      return { s: c.z / f.z, ox: (f.x - c.x) * c.z + this.w / 2, oy: (f.y - c.y) * c.z + this.h / 2 }
    }
    return { s: c.z, ox: this.w / 2 - c.x * c.z, oy: this.h / 2 - c.y * c.z }
  },
  toWorld (sx, sy) {
    const c = this.cam2()
    return [(sx - this.w / 2) / c.z + c.x, (sy - this.h / 2) / c.z + c.y]
  },
  gvals (e) {
    const o = {}
    for (const g of ED.P.globals) o[g.name] = g.value
    if (e && e.c.runas) for (const v of e.c.runas.vars || []) o[v.name] = v.value
    return o
  },
  box (e) {
    if (e.grupo) {
      const b = this.caixaGrupo(e)
      if (b) return b
    }
    const v = R.vis2D(e, ED.A, this.gvals(e))
    const empty = !e.c.sprite && !e.c.shape && !e.c.text
    return { w: empty ? 44 : Math.max(4, v.w), h: empty ? 44 : Math.max(4, v.h) }
  },
  corners (e) {
    const X = this.xf(e)
    const b = this.box(e)
    const a = (e.rz || 0) * Math.PI / 180
    const cs = Math.cos(a)
    const sn = Math.sin(a)
    const sx = e.sx === undefined ? 1 : e.sx
    const sy = e.sy === undefined ? 1 : e.sy
    const pv = R.pivot2D(e, b.w)
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => {
      const lx = (pv + u * b.w / 2) * sx
      const ly = v * b.h / 2 * sy
      const wx = (e.x || 0) + lx * cs - ly * sn
      const wy = (e.y || 0) + lx * sn + ly * cs
      return [wx * X.s + X.ox, wy * X.s + X.oy]
    })
  },
  caixaGrupo (g) {
    const X = this.xf(g)
    const a = -(g.rz || 0) * Math.PI / 180
    const cs = Math.cos(a)
    const sn = Math.sin(a)
    const kx = g.sx || 1
    const ky = g.sy || 1
    let mx = 0
    let my = 0
    let n = 0
    for (const f of GRUPO.filhos(g)) {
      if (f.grupo) continue
      for (const q of this.corners(f)) {
        const wx = (q[0] - X.ox) / X.s - (g.x || 0)
        const wy = (q[1] - X.oy) / X.s - (g.y || 0)
        mx = Math.max(mx, Math.abs((wx * cs - wy * sn) / kx))
        my = Math.max(my, Math.abs((wx * sn + wy * cs) / ky))
        n++
      }
    }
    return n ? { w: Math.max(4, mx * 2), h: Math.max(4, my * 2) } : null
  },
  center (e) {
    const X = this.xf(e)
    return [(e.x || 0) * X.s + X.ox, (e.y || 0) * X.s + X.oy]
  },
  local (e, sx, sy) {
    const X = this.xf(e)
    const wx = (sx - X.ox) / X.s - (e.x || 0)
    const wy = (sy - X.oy) / X.s - (e.y || 0)
    const a = -(e.rz || 0) * Math.PI / 180
    const pv = R.pivot2D(e, this.box(e).w)
    return [(wx * Math.cos(a) - wy * Math.sin(a)) / (e.sx || 1) - pv, (wx * Math.sin(a) + wy * Math.cos(a)) / (e.sy || 1)]
  },
  list2 (ui) {
    const s = scene()
    return s.ents.filter(e => ui ? e.layer === 'ui' : e.layer !== 'ui').map((e, i) => [e, i]).sort((a, b) => R.planoIdx(ED.P, a[0]) - R.planoIdx(ED.P, b[0]) || (a[0].z || 0) - (b[0].z || 0) || a[1] - b[1]).map(x => x[0])
  },
  hit2 (sx, sy) {
    const lists = is3D() ? [this.list2(true)] : [this.list2(true), this.list2(false)]
    for (const list of lists) {
      for (const e of list.slice().reverse()) {
        if (is3D() && e.layer !== 'ui') continue
        if (e.grupo || GRUPO.trancado(e)) continue
        const b = this.box(e)
        const l = this.local(e, sx, sy)
        if (Math.abs(l[0]) <= b.w / 2 && Math.abs(l[1]) <= b.h / 2) return e
      }
    }
    return null
  },
  draw () {
    this.dirty = false
    if (!ED.P) return
    const s = scene()
    $('#sceneBar').classList.toggle('is3d', s.mode === '3d')
    const hint = OSSO.on ? (OSSO.mode === 'ossos' ? 'Esqueleto: arraste as juntas · B cria osso · Humano monta um esqueleto inteiro · 2 vai pra Pose · K sai' : 'Pose: clique num osso · R gira · G move · I grava chave · M espelha · Espaço toca · K sai') : TERR.on ? 'Terreno: arraste no chão · [ e ] mudam o tamanho · Ctrl inverte · R relevo · P pintar · V vegetação · O objetos · Tab sai' : SCULPT.on ? 'Escultura: arraste no barro · [ e ] mudam o tamanho · Ctrl inverte · Shift suaviza · 1 a 8 trocam de pincel · X Y Z espelham · Tab sai' : PAINT.on ? 'Pintura: clique e arraste no modelo · [ e ] mudam o tamanho · botão direito gira a vista · Tab sai' : MESHED.on ? 'Modelagem: clique escolhe (Shift soma) · E extruda · G move · R gira · S escala · X apaga · Tab sai' : s.mode === '3d' ? 'Botão direito + W A S D anda pela cena · Alt + esquerdo gira em volta · meio arrasta · roda dá zoom' : this.tool === 'hitbox' ? 'Hitbox: arraste os quadradinhos verdes pra mudar o tamanho, ou o meio pra deslocar' : this.tool === 'text' ? 'Clique onde o texto vai ficar' : 'Arraste objetos pra mover · botão direito arrasta a vista · roda dá zoom'
    if (this.hintT !== hint) {
      this.hintT = hint
      $('#vHint').textContent = hint
    }
    const lbl = $('#sceneLbl')
    if (lbl) lbl.textContent = `${s.mode === '3d' ? '3D' : '2D'} · ${s.name}`
    if (s.mode === '3d') this.draw3()
    else this.draw2()
    this.cursorVirtual()
  },
  draw2 () {
    this.cv3.style.display = 'none'
    this.r3?.sincronizarCanvas()
    const g = this.g
    const d = this.dpr
    const s = scene()
    const c = this.cam2()
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.fillStyle = '#0a0812'
    g.fillRect(0, 0, this.cv2.width, this.cv2.height)
    const f = this.frame2()
    const fs = [(f.x - c.x) * c.z + this.w / 2, (f.y - c.y) * c.z + this.h / 2, f.w * c.z, f.h * c.z]
    g.setTransform(d, 0, 0, d, 0, 0)
    g.fillStyle = s.bg || '#000'
    g.fillRect(fs[0], fs[1], fs[2], fs[3])
    this.grid2(g, c)
    const now = performance.now() / 1000
    const drawList = list => {
      for (const e of list) {
        const X = this.xf(e)
        g.setTransform(d * X.s, 0, 0, d * X.s, d * X.ox, d * X.oy)
        g.globalAlpha = e.active === false ? 0.35 : 1
        e._t = now
        R.drawEnt2D(g, e, ED.A, true, this.gvals(e))
        if (e.c.mole && e.layer !== 'ui') {
          let sb = this.sbm.get(e)
          const sig = R.softSig(e) + '|' + e.x + '|' + e.y
          if (!sb || sb.esig !== sig) {
            sb = R.softInit(e)
            sb.esig = sig
            this.sbm.set(e, sb)
          }
          g.setTransform(d * X.s, 0, 0, d * X.s, d * X.ox, d * X.oy)
          R.softDraw(g, e, sb)
        }
        if (e.c.liquido && e.active !== false && e.layer !== 'ui') {
          g.setTransform(d * X.s, 0, 0, d * X.s, d * X.ox, d * X.oy)
          R.liqDraw2D(g, e, this.lqs(e))
        }
        if (e.c.particles && e.active !== false && e.layer !== 'ui') R.partDraw2D(g, e, this.pst(e), 'early')
      }
      g.globalAlpha = 1
    }
    const world = this.list2(false)
    drawList(world)
    const XW = this.xf({ layer: 'world' })
    g.setTransform(d * XW.s, 0, 0, d * XW.s, d * XW.ox, d * XW.oy)
    const lit = world.filter(e => e.active !== false && !e.hide)
    R.light2D(g, lit, s, now, ED.A, this.gvals())
    for (const e of lit) if (e.c.particles) R.partDraw2D(g, e, this.pst(e), 'late')
    this.fx2(g, world, XW)
    g.save()
    g.setTransform(d, 0, 0, d, 0, 0)
    g.beginPath()
    g.rect(fs[0], fs[1], fs[2], fs[3])
    g.clip()
    drawList(this.list2(true))
    g.restore()
    const fse = selEnt()
    if (fse && fse.c.filtroTela && !ED.playing) {
      if (!this.fpBase) this.fpBase = document.createElement('canvas')
      if (this.fpBase.width !== g.canvas.width || this.fpBase.height !== g.canvas.height) {
        this.fpBase.width = g.canvas.width
        this.fpBase.height = g.canvas.height
      }
      const gb = this.fpBase.getContext('2d')
      gb.setTransform(1, 0, 0, 1, 0, 0)
      gb.clearRect(0, 0, this.fpBase.width, this.fpBase.height)
      gb.drawImage(g.canvas, 0, 0)
    }
    g.setTransform(d, 0, 0, d, 0, 0)
    g.strokeStyle = 'rgba(126,243,255,0.7)'
    g.lineWidth = 1.5
    g.setLineDash([8, 6])
    g.strokeRect(fs[0], fs[1], fs[2], fs[3])
    g.setLineDash([])
    g.fillStyle = 'rgba(126,243,255,0.8)'
    g.font = '600 11px Inter, system-ui, sans-serif'
    g.textAlign = 'left'
    g.textBaseline = 'bottom'
    g.fillText(T(`Tela do jogo · ${ED.P.w}×${ED.P.h}`), fs[0] + 2, fs[1] - 5)
    this.layers2(g, { x: fs[0], y: fs[1], w: fs[2], h: fs[3], k: fs[2] / ED.P.w })
    this.htmlPrev({ x: fs[0], y: fs[1], w: fs[2], h: fs[3] })
    this.chuvaPrev(g)
    this.overlay2(g)
    this.rondaLinhas(g)
    this.filtroPip(g, null, this.fpBase)
    this.hitOverlay(g)
    $('#vInfo').textContent = `zoom ${Math.round(c.z * 100)}%`
  },
  grid2 (g, c) {
    const steps = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000]
    const st = steps.find(x => x * c.z >= 22) || 5000
    const big = st * 5
    const [x0, y0] = this.toWorld(0, 0)
    const [x1, y1] = this.toWorld(this.w, this.h)
    g.lineWidth = 1
    let x = Math.floor(x0 / st) * st
    while (x <= x1) {
      const sx = Math.round((x - c.x) * c.z + this.w / 2) + 0.5
      g.strokeStyle = x === 0 ? 'rgba(255,107,125,0.35)' : x % big === 0 ? 'rgba(255,255,255,0.075)' : 'rgba(255,255,255,0.03)'
      g.beginPath()
      g.moveTo(sx, 0)
      g.lineTo(sx, this.h)
      g.stroke()
      x += st
    }
    let y = Math.floor(y0 / st) * st
    while (y <= y1) {
      const sy = Math.round((y - c.y) * c.z + this.h / 2) + 0.5
      g.strokeStyle = y === 0 ? 'rgba(123,224,143,0.35)' : y % big === 0 ? 'rgba(255,255,255,0.075)' : 'rgba(255,255,255,0.03)'
      g.beginPath()
      g.moveTo(0, sy)
      g.lineTo(this.w, sy)
      g.stroke()
      y += st
    }
  },
  overlay2 (g) {
    const d = this.dpr
    g.setTransform(d, 0, 0, d, 0, 0)
    const hv = this.hover && this.hover !== ED.sel ? ent(this.hover) : null
    if (hv) {
      const p = this.corners(hv)
      g.strokeStyle = 'rgba(178,140,255,0.7)'
      g.lineWidth = 1
      g.beginPath()
      p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))
      g.closePath()
      g.stroke()
    }
    const D0 = this.drag
    if (D0 && D0.mode === 'caixa' && D0.moved) {
      g.fillStyle = 'rgba(126,243,255,0.08)'
      g.strokeStyle = 'rgba(126,243,255,0.9)'
      g.lineWidth = 1
      g.setLineDash([5, 4])
      const x = Math.min(D0.sx, D0.x1)
      const y = Math.min(D0.sy, D0.y1)
      g.fillRect(x, y, Math.abs(D0.x1 - D0.sx), Math.abs(D0.y1 - D0.sy))
      g.strokeRect(x, y, Math.abs(D0.x1 - D0.sx), Math.abs(D0.y1 - D0.sy))
      g.setLineDash([])
    }
    GUIAS.desenha(g, D0)
    const e = selEnt()
    if (SEL.varios()) {
      for (const o of SEL.ents()) {
        if (is3D() && o.layer !== 'ui') continue
        const q = this.corners(o)
        g.strokeStyle = '#7ef3ff'
        g.lineWidth = o === e ? 2 : 1.5
        if (o.grupo) g.setLineDash([6, 4])
        g.beginPath()
        q.forEach((v, i) => i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]))
        g.closePath()
        g.stroke()
        g.setLineDash([])
        if (o === e) {
          const c = this.center(o)
          g.beginPath()
          g.arc(c[0], c[1], 3, 0, Math.PI * 2)
          g.fillStyle = '#7ef3ff'
          g.fill()
        }
      }
      return
    }
    if (!e || (is3D() && e.layer !== 'ui')) return
    const p = this.corners(e)
    if (e.grupo) g.setLineDash([6, 4])
    g.strokeStyle = '#7ef3ff'
    g.lineWidth = 1.5
    g.beginPath()
    p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))
    g.closePath()
    g.stroke()
    g.setLineDash([])
    if (this.tool === 'hitbox') return
    const hs = this.handles(e)
    if (this.tool !== 'rotate') {
      for (const q of hs.corners) {
        g.fillStyle = '#0c0915'
        g.fillRect(q[0] - 4.5, q[1] - 4.5, 9, 9)
        g.strokeStyle = '#7ef3ff'
        g.strokeRect(q[0] - 4.5, q[1] - 4.5, 9, 9)
      }
    }
    g.beginPath()
    g.moveTo(hs.top[0], hs.top[1])
    g.lineTo(hs.rot[0], hs.rot[1])
    g.stroke()
    g.beginPath()
    g.arc(hs.rot[0], hs.rot[1], this.tool === 'rotate' ? 7 : 5.5, 0, Math.PI * 2)
    g.fillStyle = this.tool === 'rotate' ? '#7ef3ff' : '#0c0915'
    g.fill()
    g.stroke()
    const c = this.center(e)
    g.beginPath()
    g.arc(c[0], c[1], 3, 0, Math.PI * 2)
    g.fillStyle = '#7ef3ff'
    g.fill()
  },
  htmlPrev (rect) {
    const lays = this.showLayers === false ? [] : layersOf(scene())
    const comps = scene().ents.filter(e => e.c.html && e.active !== false).map((e, i) => [e, i]).sort((a, b) => R.planoIdx(ED.P, a[0]) - R.planoIdx(ED.P, b[0]) || (a[0].z || 0) - (b[0].z || 0) || a[1] - b[1]).map(x => x[0]).concat(...lays.map(ls => ls.ents.filter(e => e.c.html && e.active !== false)))
    const sc = scene()
    const previa = sc && sc.previa ? ED.P.assets.find(a => a.id === sc.previa && a.type === 'image') || null : null
    const glob = previa || (sc && sc.mode === '3d' && sc.canvasEm) ? '' : String(ED.P.html || '')
    if (!comps.length && !glob.trim() && !previa) {
      if (this.hp) this.hp.host.hidden = true
      return
    }
    if (!this.hp) {
      const host = h('div', { class: 'html-prev', style: { position: 'absolute', pointerEvents: 'none', overflow: 'hidden', zIndex: 1 } })
      this.host.append(host)
      const root = host.attachShadow({ mode: 'open' })
      const base = document.createElement('style')
      base.textContent = R.UI_CSS
      const gst = document.createElement('style')
      const box = document.createElement('div')
      box.className = 'rune-ui rune-editor'
      root.append(base, gst, box)
      this.hp = { host, gst, box, sig: '' }
    }
    const hp = this.hp
    hp.host.hidden = false
    const W = ED.P.w
    const H = ED.P.h
    Object.assign(hp.host.style, { left: rect.x + 'px', top: rect.y + 'px', width: rect.w + 'px', height: rect.h + 'px' })
    Object.assign(hp.box.style, { width: W + 'px', height: H + 'px', transform: `scale(${rect.w / W})` })
    hp.box.dataset.cena = scene().name
    const sig = scene().id + (previa ? previa.id : '') + JSON.stringify(ED.P.scenes.map(x => x.telas || 0)) + R.uiCss(ED.P) + '\u0001' + glob + '\u0001' + comps.map(e => e.id + ':' + (e.z || 0) + (e.c.html.html || '') + '\u0002' + (e.c.html.css || '')).join('\u0001')
    if (sig === hp.sig && !this.htmlDirty) return
    hp.sig = sig
    this.htmlDirty = false
    hp.gst.textContent = R.uiCss(ED.P)
    hp.box.innerHTML = ''
    if (previa && previa.frames && previa.frames[0]) {
      const im = document.createElement('img')
      im.src = previa.frames[0]
      Object.assign(im.style, { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%', objectFit: 'contain', imageRendering: 'auto' })
      hp.box.append(im)
    }
    if (glob.trim()) {
      const c = document.createElement('div')
      c.className = 'rune-c rune-global'
      const tpl = document.createElement('template')
      tpl.innerHTML = glob
      c.append(tpl.content)
      TELAS.aplicar(c, scene())
      hp.box.append(c)
    }
    for (const e of comps) {
      const c = document.createElement('div')
      c.className = 'rune-c'
      c.style.zIndex = String(Math.round(Number(e.z) || 0))
      if (e.c.html.css) {
        const st = document.createElement('style')
        st.textContent = e.c.html.css
        c.append(st)
      }
      const tpl = document.createElement('template')
      tpl.innerHTML = e.c.html.html || ''
      c.append(tpl.content)
      hp.box.append(c)
    }
    R.bindImgs(hp.box, ED.A)
  },
  handles (e) {
    const p = this.corners(e)
    const top = [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2]
    const c = this.center(e)
    let dx = top[0] - c[0]
    let dy = top[1] - c[1]
    const l = Math.hypot(dx, dy) || 1
    dx /= l
    dy /= l
    return { corners: p, top, rot: [top[0] + dx * 26, top[1] + dy * 26] }
  },
  draw3 () {
    if (!this.r3) {
      this.r3 = new R.R3D.Renderer(this.cv3, { continuo: () => { this.dirty = true } })
      if (!this.r3.ok) toast('Este navegador não tem WebGL, então a vista 3D não aparece.', 'err', 6000)
    }
    this.cv3.style.display = ''
    const s = scene()
    const c = this.cam3()
    const eye = this.eye()
    const ents = s.ents.filter(e => e.layer !== 'ui').map(e => {
      if (e.active !== false || !e.c.mesh) return e
      return Object.assign({}, e, { active: true, c: Object.assign({}, e.c, { mesh: Object.assign({}, e.c.mesh, { alpha: Math.min(0.35, e.c.mesh.alpha === undefined ? 1 : e.c.mesh.alpha) }) }) })
    })
    this.ents3 = ents
    const parts = s.ents.filter(e => e.c.particles && e.active !== false && e.layer !== 'ui').map(e => [e, this.pst(e)])
    const viz = this.vizinhas3(s)
    const cl3 = this.climaOpEd(s)
    const op = { scene: s, cam: { eye, target: c.t, fov: c.fov || 55 }, ents: viz.length ? ents.concat(viz) : ents, viva: k => this.vivaEd(k), chuva: this.chuvaOpEd(s), clima: cl3, noite: cl3 ? cl3.noite : undefined, agua: R.aguaOp(s.ents.find(e => e.c.agua && e.active !== false) || null), assets: ED.A, grid: this.gradeVisivel(), editor: true, sel: GRUPO.contorno3(), pixel: ED.P.pixel, aspect: ED.P.w / ED.P.h, hitboxes: this.tool === 'hitbox', hitBox: e => R.hitBox(e, true, ED.A), hitForma: e => R.hitForma(e, ED.A), parts, look: R.partLook, liq: s.ents.filter(e => e.c.liquido && e.active !== false && e.layer !== 'ui').map(e => [e, this.lqs(e)]), liqs: R.LIQS, extra: s.ents.filter(e => e.c.mole && e.active !== false && e.layer !== 'ui').map(e => R.clothEnt(e, this.c3s(e))).concat(TER.extras(s.ents)).concat(this.peixesEd(s)).concat(s.ents.some(e => e.c.sprite3d) ? R.sprite3dExtras(s.ents.filter(e => e.layer !== 'ui'), eye, performance.now() / 1000, ED.A) : []), skins: OSSO.skins(ents), time: performance.now() / 1000 }
    if (this.r3.ok) this.r3.render(op)
    const g = this.g
    const d = this.dpr
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, this.cv2.width, this.cv2.height)
    g.setTransform(d, 0, 0, d, 0, 0)
    const f = this.frame3()
    const ui = this.list2(true)
    if (ui.length) {
      g.strokeStyle = 'rgba(126,243,255,0.35)'
      g.setLineDash([6, 6])
      g.lineWidth = 1
      g.strokeRect(f.x, f.y, f.w, f.h)
      g.setLineDash([])
      g.fillStyle = 'rgba(126,243,255,0.55)'
      g.font = '600 11px Inter, system-ui, sans-serif'
      g.textAlign = 'left'
      g.textBaseline = 'bottom'
      g.fillText(T('Interface (tela do jogo)'), f.x + 2, f.y - 4)
      const now = performance.now() / 1000
      for (const e of ui) {
        g.setTransform(d * f.k, 0, 0, d * f.k, d * f.x, d * f.y)
        g.globalAlpha = e.active === false ? 0.35 : 1
        e._t = now
        R.drawEnt2D(g, e, ED.A, true, this.gvals(e))
      }
      g.globalAlpha = 1
    }
    this.layers2(g, f)
    this.htmlPrev(f)
    this.chuvaPrev(g)
    this.overlay2(g)
    this.rondaLinhas(g)
    this.navLinhas(g)
    if (selEnt()?.c.filtroTela && !ED.playing) {
      this.filtroPip(g, this.fonteFiltro3(op), null)
    }
    this.vigiaPip(g)
    const e = selEnt()
    if (PAINT.on) PAINT.draw(g)
    else if (TERR.on) TERR.draw(g)
    else if (SCULPT.on) SCULPT.draw(g)
    else if (MESHED.on) MESHED.draw(g)
    else if (OSSO.on) OSSO.draw(g)
    else if (e && e.layer !== 'ui' && Math.hypot((e.x || 0) - eye[0], (e.y || 0) - eye[1], (e.z || 0) - eye[2]) > 0.6) this.gizmo(g, e)
    $('#vInfo').textContent = this.drag && this.drag.mode === 'look' ? T('voando') + ` · ${T('velocidade')} ${Math.round(this.flySpeed * 10) / 10} (${T('roda muda')})` : `câmera ${Math.round(c.yaw)}° · ${Math.round(c.pitch)}°`
  },
  eye () {
    const c = this.cam3()
    const y = c.yaw * Math.PI / 180
    const p = c.pitch * Math.PI / 180
    return [c.t[0] + c.dist * Math.cos(p) * Math.sin(y), c.t[1] + c.dist * Math.sin(p), c.t[2] + c.dist * Math.cos(p) * Math.cos(y)]
  },
  proj (x, y, z) {
    const p = this.r3 && this.r3.ok ? this.r3.project(x, y, z) : null
    return p ? [p[0] / this.dpr, p[1] / this.dpr] : null
  },
  gz (e) {
    const o = this.proj(e.x || 0, e.y || 0, e.z || 0)
    if (!o) return null
    const eye = this.eye()
    const L = Math.max(0.2, Math.hypot(eye[0] - e.x, eye[1] - e.y, eye[2] - e.z) * 0.16)
    const axes = [[1, 0, 0, '#ff5c7a', 'x'], [0, 1, 0, '#6be38a', 'y'], [0, 0, 1, '#5c9dff', 'z']].map(a => {
      const p = this.proj(e.x + a[0] * L, e.y + a[1] * L, e.z + a[2] * L)
      return { dir: a.slice(0, 3), col: a[3], ax: a[4], p }
    }).filter(a => a.p)
    return { o, L, axes }
  },
  gizmo (g, e) {
    const G = this.gz(e)
    if (!G) return
    const act = this.drag && this.drag.axis
    for (const a of G.axes) {
      const hot = act === a.ax || (this.hoverAxis === a.ax && !this.drag)
      g.strokeStyle = hot ? '#ffffff' : a.col
      g.fillStyle = hot ? '#ffffff' : a.col
      g.lineWidth = hot ? 3.5 : 2.5
      g.beginPath()
      g.moveTo(G.o[0], G.o[1])
      g.lineTo(a.p[0], a.p[1])
      g.stroke()
      const ang = Math.atan2(a.p[1] - G.o[1], a.p[0] - G.o[0])
      if (this.tool === 'move') {
        g.beginPath()
        g.moveTo(a.p[0] + Math.cos(ang) * 10, a.p[1] + Math.sin(ang) * 10)
        g.lineTo(a.p[0] + Math.cos(ang + 2.5) * 8, a.p[1] + Math.sin(ang + 2.5) * 8)
        g.lineTo(a.p[0] + Math.cos(ang - 2.5) * 8, a.p[1] + Math.sin(ang - 2.5) * 8)
        g.closePath()
        g.fill()
      } else if (this.tool === 'scale') g.fillRect(a.p[0] - 5, a.p[1] - 5, 10, 10)
      else {
        g.beginPath()
        g.arc(a.p[0], a.p[1], 6, 0, Math.PI * 2)
        g.fill()
      }
    }
    g.beginPath()
    g.arc(G.o[0], G.o[1], 7, 0, Math.PI * 2)
    g.fillStyle = act === 'free' || (this.hoverAxis === 'free' && !this.drag) ? '#ffffff' : 'rgba(126,243,255,0.9)'
    g.fill()
    g.strokeStyle = '#0c0915'
    g.lineWidth = 2
    g.stroke()
  },
  hitGizmo (sx, sy) {
    const e = selEnt()
    if (!e || !is3D() || e.layer === 'ui' || MESHED.on || PAINT.on || OSSO.on || SCULPT.on || TERR.on) return null
    const G = this.gz(e)
    if (!G) return null
    if (Math.hypot(sx - G.o[0], sy - G.o[1]) < 10) return { ax: 'free', G }
    for (const a of G.axes) {
      const vx = a.p[0] - G.o[0]
      const vy = a.p[1] - G.o[1]
      const l2 = vx * vx + vy * vy || 1
      const t = Math.max(0, Math.min(1.15, ((sx - G.o[0]) * vx + (sy - G.o[1]) * vy) / l2))
      const px = G.o[0] + vx * t
      const py = G.o[1] + vy * t
      if (t > 0.2 && Math.hypot(sx - px, sy - py) < 8) return { ax: a.ax, a, G }
    }
    return null
  },
  pos (ev) {
    if (document.pointerLockElement === this.cv2 && this.vm) return this.vm.slice()
    const r = this.cv2.getBoundingClientRect()
    return [ev.clientX - r.left, ev.clientY - r.top]
  },
  modal () {
    return !!((MESHED.on && MESHED.op && MESHED.op.kind !== 'loopcut') || (OSSO.on && OSSO.op && (OSSO.op.kind === 'mover' || OSSO.op.kind === 'girar')))
  },
  trava (ev) {
    const lk = document.pointerLockElement === this.cv2
    if (!this.modal()) {
      if (lk) document.exitPointerLock()
      return
    }
    if (lk && this.vm) {
      this.vm[0] += ev.movementX || 0
      this.vm[1] += ev.movementY || 0
      return
    }
    if (this.pedindo || ev.pointerType === 'touch') return
    const r = this.cv2.getBoundingClientRect()
    this.vm = [ev.clientX - r.left, ev.clientY - r.top]
    this.pedindo = true
    setTimeout(() => {
      this.pedindo = false
    }, 400)
    try {
      const pr = this.cv2.requestPointerLock()
      if (pr && pr.catch) pr.catch(() => {})
    } catch (err) {
      this.pedindo = false
    }
    const vigia = () => {
      if (document.pointerLockElement !== this.cv2 && !this.pedindo) return
      if (!this.modal()) {
        if (document.pointerLockElement === this.cv2) document.exitPointerLock()
        this.dirty = true
        return
      }
      requestAnimationFrame(vigia)
    }
    requestAnimationFrame(vigia)
  },
  cursorVirtual () {
    if (document.pointerLockElement !== this.cv2 || !this.vm) return
    const g = this.g
    const d = this.dpr || 1
    const w = this.cv2.width / d
    const h = this.cv2.height / d
    const x = ((this.vm[0] % w) + w) % w
    const y = ((this.vm[1] % h) + h) % h
    g.setTransform(d, 0, 0, d, 0, 0)
    g.strokeStyle = '#ffffff'
    g.lineWidth = 1.5
    g.beginPath()
    g.moveTo(x - 9, y)
    g.lineTo(x - 3, y)
    g.moveTo(x + 3, y)
    g.lineTo(x + 9, y)
    g.moveTo(x, y - 9)
    g.lineTo(x, y - 3)
    g.moveTo(x, y + 3)
    g.lineTo(x, y + 9)
    g.stroke()
  },
  snapOn (ev) {
    return ev && ev.ctrlKey ? !this.snap : this.snap
  },
  down (ev) {
    if (!ED.P || ED.playing) return
    this.cv2.focus({ preventScroll: true })
    closePop()
    const [sx, sy] = this.pos(ev)
    if (document.pointerLockElement !== this.cv2) {
      try {
        this.cv2.setPointerCapture(ev.pointerId)
      } catch (err) {
        this.cv2.focus({ preventScroll: true })
      }
    }
    const three = is3D()
    if (PAINT.on && PAINT.down(ev, sx, sy)) return
    if (SCULPT.on && SCULPT.down(ev, sx, sy)) return
    if (TERR.on && TERR.down(ev, sx, sy)) return
    if (MESHED.on && MESHED.down(ev, sx, sy)) return
    if (OSSO.on && OSSO.down(ev, sx, sy)) return
    if (ev.button === 1 || ev.button === 2 || (ev.button === 0 && ev.altKey)) {
      if (three && ev.button === 2 && !ev.shiftKey) this.drag = { mode: 'look', sx, sy, c: Object.assign({}, this.cam3()), eye: this.eye() }
      else if (three && ev.button !== 1 && !ev.shiftKey) this.drag = { mode: 'orbit', sx, sy, c: Object.assign({}, this.cam3()) }
      else this.drag = { mode: 'pan', sx, sy, c: three ? { t: this.cam3().t.slice() } : Object.assign({}, this.cam2()) }
      this.drag.btn = ev.button
      this.drag.moved = false
      return
    }
    if (ev.button !== 0) return
    const e = selEnt()
    if (this.tool === 'text') {
      const ht = this.hit2(sx, sy)
      if (ht && ht.c.text) {
        select(ht.id)
        this.setTool('move')
        setTimeout(() => INSP.focusText(), 40)
        return
      }
      this.makeText(sx, sy)
      return
    }
    if (this.tool === 'hitbox' && !three && e && e.layer !== 'ui') {
      const r = this.hbRect(e)
      const hi = this.hbHandles(r).findIndex(q => Math.hypot(sx - q[0], sy - q[1]) < 9)
      if (hi >= 0 || (sx >= r.x && sx <= r.x + r.w && sy >= r.y && sy <= r.y + r.h)) {
        this.drag = { mode: 'hb', e, h: hi, sx, sy, r0: r, moved: false }
        return
      }
    }
    if (e && this.tool !== 'hitbox' && (!three || e.layer === 'ui') && !SEL.varios()) {
      const hs = this.handles(e)
      if (Math.hypot(sx - hs.rot[0], sy - hs.rot[1]) < 10) {
        const c = this.center(e)
        this.drag = { mode: 'rot', e, sx, sy, a0: Math.atan2(sy - c[1], sx - c[0]), rz: e.rz || 0 }
        return
      }
      if (this.tool !== 'rotate') {
        const i = hs.corners.findIndex(q => Math.hypot(sx - q[0], sy - q[1]) < 9)
        if (i >= 0) {
          const l = this.local(e, sx, sy)
          this.drag = { mode: 'scale', e, sx, sy, l0: l, s0: [e.sx || 1, e.sy || 1] }
          return
        }
      }
    }
    if (three && this.tool !== 'hitbox') {
      const gh = this.hitGizmo(sx, sy)
      if (gh) {
        this.drag = { mode: 'gizmo', axis: gh.ax, a: gh.a, G: gh.G, e, sx, sy, p0: [e.x, e.y, e.z], r0: [e.rx || 0, e.ry || 0, e.rz || 0], s0: [e.sx || 1, e.sy || 1, e.sz || 1], gp0: this.r3.groundPoint(sx * this.dpr, sy * this.dpr, e.y), outros: this.outros(e) }
        return
      }
    }
    let hit = this.hit2(sx, sy)
    if (!hit && three && this.r3 && this.r3.ok) {
      const p = this.r3.pick(this.escolhiveis3(), ED.A, sx * this.dpr, sy * this.dpr, true)
      hit = p ? ent(p.id) : null
    }
    if (hit) hit = GRUPO.alvo(hit)
    const soma = ev.shiftKey || ev.ctrlKey || ev.metaKey
    if (hit) {
      let soClique = false
      if (soma) {
        SEL.alternar(hit.id)
        if (!SEL.tem(hit.id)) return
      } else if (SEL.varios() && SEL.tem(hit.id)) {
        ED.sel = hit.id
        refresh('hier', 'insp', 'tabs')
        soClique = true
      } else if (ED.sel !== hit.id || SEL.varios()) select(hit.id)
      if (this.tool === 'hitbox') return
      if (hit.layer === 'ui' || !three) this.drag = { mode: 'move', e: hit, sx, sy, p0: [hit.x || 0, hit.y || 0], X: this.xf(hit) }
      else this.drag = { mode: 'gizmo', axis: 'free', e: hit, sx, sy, p0: [hit.x, hit.y, hit.z], r0: [hit.rx || 0, hit.ry || 0, hit.rz || 0], s0: [hit.sx || 1, hit.sy || 1, hit.sz || 1], gp0: this.r3.groundPoint(sx * this.dpr, sy * this.dpr, hit.y) }
      this.drag.outros = this.outros(hit)
      this.drag.soClique = soClique
      this.drag.moved = false
    } else if (soma) {
      this.drag = { mode: 'caixa', sx, sy, x1: sx, y1: sy, moved: false }
    } else {
      if (ED.sel) select(null)
      if (three) this.drag = { mode: 'orbit', sx, sy, c: Object.assign({}, this.cam3()), btn: 0, moved: false }
      else this.drag = { mode: 'pan', sx, sy, c: Object.assign({}, this.cam2()), btn: 0, moved: false }
    }
  },
  escolhiveis3 () {
    return (this.ents3 || []).filter(e => !GRUPO.trancado(e))
  },
  outros (e) {
    if (!SEL.varios()) return []
    return SEL.topo(SEL.ents()).filter(o => o !== e && !R.hierDesc(scene().ents, e).includes(o)).map(o => ({ o, p: [o.x || 0, o.y || 0, o.z || 0], r: [o.rx || 0, o.ry || 0, o.rz || 0], s: [o.sx || 1, o.sy || 1, o.sz || 1] }))
  },
  acompanha (D) {
    if (!D.outros || !D.outros.length) return
    const e = D.e
    const ui = e.layer === 'ui' || !is3D()
    const dp = [(e.x || 0) - D.p0[0], (e.y || 0) - D.p0[1], ui ? 0 : (e.z || 0) - D.p0[2]]
    for (const t of D.outros) {
      const o = t.o
      if (D.mode === 'move' || this.tool === 'move' || D.axis === 'free') {
        o.x = Math.round((t.p[0] + dp[0]) * 1000) / 1000
        o.y = Math.round((t.p[1] + dp[1]) * 1000) / 1000
        if (!ui && o.layer !== 'ui') o.z = Math.round((t.p[2] + dp[2]) * 1000) / 1000
      }
      if (D.mode === 'gizmo' && D.r0 && this.tool === 'rotate') {
        const ax = D.axis === 'free' ? 'y' : D.axis
        const i = 'xyz'.indexOf(ax)
        o['r' + ax] = this.rnd(t.r[i] + ((e['r' + ax] || 0) - D.r0[i]), 0.1)
      }
      if (D.mode === 'gizmo' && D.s0 && this.tool === 'scale') {
        for (const [i, k] of [[0, 'sx'], [1, 'sy'], [2, 'sz']]) {
          const base = D.s0[i] || 1
          o[k] = this.rnd(t.s[i] * ((e[k] || 1) / base), 0.001)
        }
      }
    }
  },
  caixaFim (D) {
    const x0 = Math.min(D.sx, D.x1)
    const x1 = Math.max(D.sx, D.x1)
    const y0 = Math.min(D.sy, D.y1)
    const y1 = Math.max(D.sy, D.y1)
    const s = scene()
    const achados = new Set()
    for (const e of s.ents) {
      if (e.c.camera || e.grupo || GRUPO.trancado(e) || (e.active === false && !e.c.mesh)) continue
      let c = null
      if (is3D() && e.layer !== 'ui') c = this.proj(e.x || 0, e.y || 0, e.z || 0)
      else c = this.center(e)
      if (!c || c[0] < x0 || c[0] > x1 || c[1] < y0 || c[1] > y1) continue
      achados.add(GRUPO.alvo(e).id)
    }
    if (achados.size) SEL.somar(Array.from(achados))
  },
  begin () {
    if (this.drag && !this.drag.marked && this.drag.e) {
      mark()
      this.drag.marked = true
    }
  },
  move (ev) {
    if (!ED.P) return
    this.trava(ev)
    const [sx, sy] = this.pos(ev)
    if (PAINT.on && !this.drag && PAINT.move(sx, sy)) {
      this.cv2.style.cursor = 'crosshair'
      this.dirty = true
      return
    }
    if (SCULPT.on && !this.drag && SCULPT.move(sx, sy, ev)) {
      this.cv2.style.cursor = 'none'
      this.dirty = true
      return
    }
    if (TERR.on && !this.drag && TERR.move(sx, sy, ev)) {
      this.cv2.style.cursor = 'none'
      this.dirty = true
      return
    }
    if (MESHED.on && MESHED.move(sx, sy)) {
      this.cv2.style.cursor = 'crosshair'
      this.dirty = true
      return
    }
    if (OSSO.on && !this.drag && OSSO.move(sx, sy)) {
      this.cv2.style.cursor = 'crosshair'
      this.dirty = true
      return
    }
    const D = this.drag
    if (!D) {
      if (ED.playing) return
      const hit = this.hit2(sx, sy)
      const id = hit ? GRUPO.alvo(hit).id : null
      const ga = is3D() ? this.hitGizmo(sx, sy) : null
      const gax = ga ? ga.ax : null
      if (id !== this.hover || gax !== this.hoverAxis) {
        this.hover = id
        this.hoverAxis = gax
        this.dirty = true
      }
      const e = selEnt()
      let cur = hit || ga ? 'move' : 'default'
      if (e && (!is3D() || e.layer === 'ui')) {
        const hs = this.handles(e)
        if (Math.hypot(sx - hs.rot[0], sy - hs.rot[1]) < 10) cur = 'grab'
        else if (this.tool !== 'rotate' && hs.corners.some(q => Math.hypot(sx - q[0], sy - q[1]) < 9)) cur = 'nwse-resize'
      }
      if (this.tool === 'text') cur = 'text'
      if (MESHED.on || PAINT.on) cur = 'crosshair'
      if (SCULPT.on || TERR.on) cur = 'none'
      if (this.tool === 'hitbox' && e && !is3D() && e.layer !== 'ui') {
        const r = this.hbRect(e)
        const hi = this.hbHandles(r).findIndex(q => Math.hypot(sx - q[0], sy - q[1]) < 9)
        if (hi >= 0) cur = ['nwse-resize', 'ns-resize', 'nesw-resize', 'ew-resize'][hi % 4]
        else if (sx >= r.x && sx <= r.x + r.w && sy >= r.y && sy <= r.y + r.h) cur = 'move'
      }
      this.cv2.style.cursor = cur
      if (!is3D()) {
        const w = this.toWorld(sx, sy)
        $('#vInfo').textContent = `x ${Math.round(w[0])}  y ${Math.round(w[1])} · zoom ${Math.round(this.cam2().z * 100)}%`
      }
      return
    }
    const dx = sx - D.sx
    const dy = sy - D.sy
    if (!D.moved && Math.hypot(dx, dy) < 3) return
    D.moved = true
    const snap = this.snapOn(ev)
    if (D.mode === 'caixa') {
      D.x1 = sx
      D.y1 = sy
      this.cv2.style.cursor = 'crosshair'
      this.dirty = true
      return
    }
    if (D.mode === 'pan') {
      if (is3D()) {
        const c = this.cam3()
        const y = c.yaw * Math.PI / 180
        const k = c.dist * 0.0018
        const p = c.pitch * Math.PI / 180
        c.t[1] = D.c.t[1] + Math.cos(p) * dy * k
        c.t[0] = D.c.t[0] - Math.cos(y) * dx * k - Math.sin(y) * Math.sin(p) * dy * k
        c.t[2] = D.c.t[2] + Math.sin(y) * dx * k - Math.cos(y) * Math.sin(p) * dy * k
      } else {
        const c = this.cam2()
        c.x = D.c.x - dx / c.z
        c.y = D.c.y - dy / c.z
      }
      this.cv2.style.cursor = 'grabbing'
    } else if (D.mode === 'orbit') {
      const c = this.cam3()
      c.yaw = D.c.yaw - dx * 0.4
      c.pitch = Math.max(-85, Math.min(85, D.c.pitch + dy * 0.35))
      this.cv2.style.cursor = 'grabbing'
    } else if (D.mode === 'look') {
      const c = this.cam3()
      c.yaw = D.c.yaw - dx * 0.25
      c.pitch = Math.max(-89, Math.min(89, D.c.pitch + dy * 0.25))
      this.keepEye(D.eye)
      this.cv2.style.cursor = 'none'
    } else if (D.mode === 'hb') {
      this.begin()
      const r = D.r0
      let x0 = r.x
      let y0 = r.y
      let x1 = r.x + r.w
      let y1 = r.y + r.h
      if (D.h < 0) {
        x0 += dx
        x1 += dx
        y0 += dy
        y1 += dy
      } else {
        const hx = [0, 1, 2, 2, 2, 1, 0, 0][D.h]
        const hy = [0, 0, 0, 1, 2, 2, 2, 1][D.h]
        if (hx === 0) x0 = Math.min(x1 - 2, x0 + dx)
        if (hx === 2) x1 = Math.max(x0 + 2, x1 + dx)
        if (hy === 0) y0 = Math.min(y1 - 2, y0 + dy)
        if (hy === 2) y1 = Math.max(y0 + 2, y1 + dy)
      }
      this.setHit(D.e, x0, y0, x1, y1, r.X, snap)
    } else if (D.mode === 'move') {
      this.begin()
      const e = D.e
      let nx = D.p0[0] + dx / D.X.s
      let ny = D.p0[1] + dy / D.X.s
      if (ev.shiftKey) {
        if (Math.abs(dx) > Math.abs(dy)) ny = D.p0[1]
        else nx = D.p0[0]
      }
      if (snap) {
        nx = Math.round(nx / 10) * 10
        ny = Math.round(ny / 10) * 10
      } else {
        if (D.cx0 === undefined) {
          D.cx0 = null
          GUIAS.inicio(D)
        }
        const aj = GUIAS.ajusta(D, nx, ny)
        nx = aj[0]
        ny = aj[1]
      }
      e.x = Math.round(nx * 100) / 100
      e.y = Math.round(ny * 100) / 100
      this.acompanha(D)
      INSP.sync()
    } else if (D.mode === 'scale') {
      this.begin()
      const e = D.e
      const l = this.local(Object.assign({}, e, { sx: 1, sy: 1 }), sx, sy)
      let kx = Math.abs(D.l0[0]) > 0.5 ? l[0] / (D.l0[0] * D.s0[0]) : 1
      let ky = Math.abs(D.l0[1]) > 0.5 ? l[1] / (D.l0[1] * D.s0[1]) : 1
      if (ev.shiftKey) {
        const k = Math.max(kx, ky)
        kx = k
        ky = k
      }
      let nsx = D.s0[0] * kx
      let nsy = D.s0[1] * ky
      if (snap) {
        nsx = Math.round(nsx * 10) / 10
        nsy = Math.round(nsy * 10) / 10
      }
      e.sx = Math.round(nsx * 1000) / 1000 || 0.001
      e.sy = Math.round(nsy * 1000) / 1000 || 0.001
      INSP.sync()
    } else if (D.mode === 'rot') {
      this.begin()
      const e = D.e
      const c = this.center(e)
      const a = Math.atan2(sy - c[1], sx - c[0])
      let r = D.rz + (a - D.a0) * 180 / Math.PI
      if (snap || ev.shiftKey) r = Math.round(r / 15) * 15
      e.rz = Math.round(r * 10) / 10
      INSP.sync()
    } else if (D.mode === 'gizmo') {
      this.begin()
      const e = D.e
      if (D.axis === 'free') {
        if (this.tool === 'scale') {
          const k = Math.max(0.01, 1 + (dx - dy) / 120)
          e.sx = this.rnd(D.s0[0] * k, snap ? 0.1 : 0.001)
          e.sy = this.rnd(D.s0[1] * k, snap ? 0.1 : 0.001)
          e.sz = this.rnd(D.s0[2] * k, snap ? 0.1 : 0.001)
        } else if (this.tool === 'rotate') {
          e.ry = this.rnd(D.r0[1] + dx * 0.6, snap ? 15 : 0.1)
        } else {
          const gp = this.r3.groundPoint(sx * this.dpr, sy * this.dpr, D.p0[1])
          if (gp && D.gp0) {
            e.x = this.rnd(D.p0[0] + gp[0] - D.gp0[0], snap ? 0.5 : 0.01)
            e.z = this.rnd(D.p0[2] + gp[2] - D.gp0[2], snap ? 0.5 : 0.01)
          }
        }
      } else {
        const v = [D.a.p[0] - D.G.o[0], D.a.p[1] - D.G.o[1]]
        const l2 = v[0] * v[0] + v[1] * v[1] || 1
        const t = (dx * v[0] + dy * v[1]) / l2
        const i = 'xyz'.indexOf(D.axis)
        if (this.tool === 'move') {
          e[D.axis] = this.rnd(D.p0[i] + t * D.G.L, snap ? 0.5 : 0.01)
        } else if (this.tool === 'scale') {
          e['s' + D.axis] = this.rnd(Math.max(0.01, D.s0[i] * (1 + t)), snap ? 0.1 : 0.001)
        } else {
          e['r' + D.axis] = this.rnd(D.r0[i] + (dx - dy) * 0.6, snap ? 15 : 0.1)
        }
      }
      this.acompanha(D)
      INSP.sync()
    }
    this.dirty = true
  },
  rnd (v, st) {
    return Math.round(Math.round(v / st) * st * 1000) / 1000
  },
  up (ev) {
    if (PAINT.on && PAINT.up()) return
    if (SCULPT.on && SCULPT.up()) return
    if (TERR.on && TERR.up()) return
    if (OSSO.on && OSSO.up()) return
    const D = this.drag
    this.drag = null
    if (!D) return
    if (D.mode === 'caixa') {
      if (D.moved) this.caixaFim(D)
      else if (!SEL.ids().length) select(null)
      this.cv2.style.cursor = 'default'
      this.dirty = true
      return
    }
    if (D.soClique && !D.moved && D.e) select(D.e.id)
    if (D.mode === 'look') this.keys3.clear()
    if (!D.moved && D.mode === 'look' && D.btn === 2) this.ctx(ev)
    if (D.marked) {
      touch()
      INSP.sync()
      refresh('hier')
    }
    if (!D.moved && D.mode === 'pan' && D.btn === 2 && !is3D()) this.ctx(ev)
    if (!D.moved && D.mode === 'orbit' && D.btn === 2) this.ctx(ev)
    this.cv2.style.cursor = 'default'
    this.dirty = true
  },
  ctx (ev) {
    if (!ev || ev.clientX === undefined) return
    const at = { x: ev.clientX, y: ev.clientY }
    if (PAINT.on || OSSO.on || SCULPT.on || TERR.on) return
    if (MESHED.on) {
      menu(at, MESHED.menuItems())
      return
    }
    const e = selEnt()
    const items = [{ head: 'Criar aqui' }].concat(addEntItems(this.posAt(ev)))
    if (e) items.unshift({ head: e.name }, { label: 'Duplicar', icon: 'copy', kbd: 'Ctrl+D', act: () => dupEnt() }, { label: 'Apagar', icon: 'trash', kbd: 'Del', act: () => delEnt() }, '-')
    menu(at, items)
  },
  posAt (ev) {
    if (!ev || ev.clientX === undefined) return null
    const r = this.cv2.getBoundingClientRect()
    const sx = ev.clientX - r.left
    const sy = ev.clientY - r.top
    if (is3D()) {
      const p = this.r3 && this.r3.ok ? this.r3.groundPoint(sx * this.dpr, sy * this.dpr, 0) : null
      return p ? { x: Math.round(p[0] * 2) / 2, y: 0.5, z: Math.round(p[2] * 2) / 2 } : null
    }
    const w = this.toWorld(sx, sy)
    return { x: Math.round(w[0]), y: Math.round(w[1]) }
  },
  wheel (ev) {
    ev.preventDefault()
    if (!ED.P) return
    if (TERR.on && TERR.wheel(ev)) {
      this.dirty = true
      return
    }
    if (SCULPT.on && SCULPT.wheel(ev)) {
      this.dirty = true
      return
    }
    if (MESHED.on && MESHED.wheel(ev)) {
      this.dirty = true
      return
    }
    if (this.drag && this.drag.mode === 'look') {
      this.flySpeed = Math.max(0.5, Math.min(120, this.flySpeed * (ev.deltaY < 0 ? 1.25 : 0.8)))
      this.dirty = true
      return
    }
    const k = Math.pow(1.0015, ev.deltaY * (ev.deltaMode === 1 ? 30 : 1))
    if (is3D()) {
      const c = this.cam3()
      c.dist = Math.max(1, Math.min(300, c.dist * k))
    } else {
      const c = this.cam2()
      const [sx, sy] = this.pos(ev)
      const before = this.toWorld(sx, sy)
      c.z = Math.max(0.05, Math.min(12, c.z / k))
      const after = this.toWorld(sx, sy)
      c.x += before[0] - after[0]
      c.y += before[1] - after[1]
    }
    this.dirty = true
  },
  dbl (ev) {
    const [sx, sy] = this.pos(ev)
    if (MESHED.on) {
      MESHED.dbl(sx, sy, ev.shiftKey || ev.ctrlKey)
      return
    }
    let e = this.hit2(sx, sy)
    if (!e && is3D() && this.r3 && this.r3.ok) {
      const p = this.r3.pick(this.escolhiveis3(), ED.A, sx * this.dpr, sy * this.dpr, true)
      e = p ? ent(p.id) : null
    }
    if (e && GRUPO.alvo(e) !== e && GRUPO.entrar(e)) return
    if (e && e.c.text) INSP.focusText()
    else if (e && (e.c.runas || e.c.script)) setTab(e.c.runas ? 'runas' : 'code')
  },
  focus () {
    const e = selEnt()
    if (!e) {
      this.home()
      return
    }
    if (is3D() && e.layer !== 'ui') {
      const c = this.cam3()
      c.t = [e.x || 0, e.y || 0, e.z || 0]
      c.dist = Math.max(3, Math.max(e.sx || 1, e.sy || 1, e.sz || 1) * 3.5)
    } else if (!is3D()) {
      const c = this.cam2()
      const X = this.xf(e)
      const ct = this.center(e)
      const w = this.toWorld(ct[0], ct[1])
      c.x = w[0]
      c.y = w[1]
      const b = this.box(e)
      c.z = Math.max(0.1, Math.min(4, Math.min(this.w / (b.w * (e.sx || 1) * X.s / c.z * 3), this.h / (b.h * (e.sy || 1) * X.s / c.z * 3))))
    }
    this.dirty = true
  },
  home () {
    if (is3D()) {
      this.cams3[ED.sceneId] = null
      this.cam3()
    } else {
      const c = this.cam2()
      const g = this.gameCam()
      c.x = g.x
      c.y = g.y
      c.z = Math.max(0.05, Math.min((this.w - 60) / (ED.P.w / g.z), (this.h - 60) / (ED.P.h / g.z)))
    }
    this.dirty = true
  },
  layers2 (g, f) {
    const lays = this.showLayers === false ? [] : layersOf(scene())
    if (!lays.length) return
    const d = this.dpr
    const W = ED.P.w
    const H = ED.P.h
    const now = performance.now() / 1000
    g.save()
    g.setTransform(d, 0, 0, d, 0, 0)
    g.beginPath()
    g.rect(f.x, f.y, f.w, f.h)
    g.clip()
    for (const ls of lays) {
      const ents = ls.ents.filter(e => !e.hide && e.active !== false).map((e, i) => [e, i]).sort((a, b) => R.planoIdx(ED.P, a[0]) - R.planoIdx(ED.P, b[0]) || (a[0].z || 0) - (b[0].z || 0) || a[1] - b[1]).map(x => x[0])
      if (ls.mode !== '3d') {
        const cam = ls.ents.find(e => e.c.camera && e.c.camera.main) || ls.ents.find(e => e.c.camera)
        const z = cam ? cam.c.camera.zoom || 1 : 1
        const cx = cam ? cam.x || 0 : 0
        const cy = cam ? cam.y || 0 : 0
        for (const e of ents.filter(x => x.layer !== 'ui')) {
          g.setTransform(d * f.k * z, 0, 0, d * f.k * z, d * (f.x + (W / 2 - cx * z) * f.k), d * (f.y + (H / 2 - cy * z) * f.k))
          e._t = now
          R.drawEnt2D(g, e, ED.A, true, this.gvals(e))
        }
      }
      for (const e of ents.filter(x => x.layer === 'ui')) {
        g.setTransform(d * f.k, 0, 0, d * f.k, d * f.x, d * f.y)
        e._t = now
        R.drawEnt2D(g, e, ED.A, true, this.gvals(e))
      }
    }
    g.restore()
    g.setTransform(d, 0, 0, d, 0, 0)
    g.fillStyle = 'rgba(63,167,214,0.9)'
    g.font = '600 11px Inter, system-ui, sans-serif'
    g.textAlign = 'right'
    g.textBaseline = 'bottom'
    g.fillText(T('por cima') + ': ' + lays.map(x => x.name).join(' · '), f.x + f.w - 2, f.y - 5)
  },
  c3s (e) {
    let st = this.c3m.get(e)
    const sig = R.softSig(e) + '|' + [e.x, e.y, e.z, e.rx, e.ry, e.rz].join(',')
    if (!st || st.esig !== sig) {
      st = R.cloth3Init(e)
      st.esig = sig
      this.c3m.set(e, st)
    }
    return st
  },
  lqs (e) {
    let st = this.lqm.get(e)
    if (!st) {
      st = R.liqState()
      this.lqm.set(e, st)
    }
    return st
  },
  chs (e) {
    if (!this.chm) this.chm = new WeakMap()
    let st = this.chm.get(e)
    if (!st) {
      st = R.chuvaState()
      this.chm.set(e, st)
    }
    return st
  },
  chuvaG () {
    if (!this.chG) {
      this.chG = { vivas: new Map(), fire () {}, assetId: () => null, sound () {}, chuvaEm3D: () => is3D(), chuvaMapa: () => this.r3 ? this.r3.mapaChuva || null : null }
      this.chG.chuvaCam = () => {
        const p = this.eye()
        return { x: p[0], y: p[1], z: p[2] }
      }
    }
    return this.chG
  },
  navLinhas (g) {
    const se = selEnt()
    if (!se || ED.playing || !se.c.navegar || scene().mode !== '3d') return
    const c = se.c.navegar
    const sc = scene()
    const alvo = c.alvo ? sc.ents.find(x => x.name === c.alvo) : null
    const ents = sc.ents.filter(x => x.layer !== 'ui')
    const y0 = R.navPes(se, ED.A)
    const raio = Number(c.raio) === 0 ? 0 : Number(c.raio) || 0.4
    const pts = [[se.x || 0, se.z || 0]].concat(alvo ? [[alvo.x || 0, alvo.z || 0]] : [])
    const chave = JSON.stringify([y0, raio, pts]) + ':' + sc.ents.filter(x => R.navObstaculo(x)).map(x => [x.x, x.z, x.ry, x.sx, x.sz, x.active].join(',')).join(';')
    if (!this.navCache || this.navCache.k !== chave) {
      const grade = R.navGrade(ents, ED.A, y0, raio, 0.5, pts)
      this.navCache = { k: chave, grade, path: alvo ? R.navAchar(grade, pts[0], pts[1]) : null }
    }
    const { grade, path } = this.navCache
    g.save()
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    const y = y0 + 0.05
    const R2 = Math.min(30, Number(c.vagarRaio) || 10)
    g.fillStyle = 'rgba(255,90,80,0.28)'
    const c0 = Math.max(0, Math.floor(((se.x || 0) - R2 - grade.x0) / grade.c))
    const c1 = Math.min(grade.nx - 1, Math.floor(((se.x || 0) + R2 - grade.x0) / grade.c))
    const r0 = Math.max(0, Math.floor(((se.z || 0) - R2 - grade.z0) / grade.c))
    const r1 = Math.min(grade.nz - 1, Math.floor(((se.z || 0) + R2 - grade.z0) / grade.c))
    let j = r0
    while (j <= r1) {
      let i = c0
      while (i <= c1) {
        if (grade.bl[j * grade.nx + i]) {
          const p = this.proj(grade.x0 + (i + 0.5) * grade.c, y, grade.z0 + (j + 0.5) * grade.c)
          if (p) g.fillRect(p[0] - 1.5, p[1] - 1.5, 3, 3)
        }
        i++
      }
      j++
    }
    if (alvo) {
      g.lineWidth = 3
      g.strokeStyle = path ? 'rgba(63,214,160,0.95)' : 'rgba(255,90,80,0.95)'
      g.setLineDash(path ? [] : [6, 5])
      const lst = path || pts
      g.beginPath()
      lst.forEach((q, k) => {
        const p = this.proj(q[0], y, q[1])
        if (!p) return
        if (k) g.lineTo(p[0], p[1])
        else g.moveTo(p[0], p[1])
      })
      g.stroke()
      g.setLineDash([])
      const pa = this.proj(pts[1][0], y + 0.4, pts[1][1])
      if (pa) {
        g.font = '700 11px Inter, system-ui, sans-serif'
        g.fillStyle = path ? '#3fd6a0' : '#ff8f6b'
        g.textAlign = 'center'
        g.fillText(path ? T('caminho até') + ' ' + alvo.name : T('sem caminho até') + ' ' + alvo.name, pa[0], pa[1] - 10)
      }
    }
    g.restore()
  },
  rondaLinhas (g) {
    const se = selEnt()
    if (!se || ED.playing) return
    const sc = scene()
    const three = sc.mode === '3d'
    const nm = String(se.name || '').toLowerCase()
    const donos = sc.ents.filter(x => x.c.ronda && (x === se || R.rondaRota(x.c.ronda.rota).some(l => l.some(n => n.toLowerCase() === nm))))
    if (!donos.length) return
    const tela = o => {
      if (three) return this.proj(o.x || 0, o.y || 0, o.z || 0)
      const X = this.xf(o)
      return [X.ox + (o.x || 0) * X.s, X.oy + (o.y || 0) * X.s]
    }
    const acha = n => sc.ents.find(x => String(x.name || '').toLowerCase() === n.toLowerCase())
    g.save()
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    g.font = '700 11px Inter, system-ui, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    for (const dono of donos) {
      const rota = R.rondaRota(dono.c.ronda.rota).map(l => l.map(n => ({ n, e: acha(n) })))
      const pts = rota.map(l => l.map(x => x.e ? tela(x.e) : null))
      g.lineWidth = 2
      g.strokeStyle = 'rgba(255,210,63,0.9)'
      pts.forEach((l, i) => {
        if (!i) return
        for (const a of pts[i - 1]) {
          for (const b of l) {
            if (!a || !b) continue
            g.setLineDash(l.length > 1 || pts[i - 1].length > 1 ? [6, 5] : [])
            g.beginPath()
            g.moveTo(a[0], a[1])
            g.lineTo(b[0], b[1])
            g.stroke()
            const ang = Math.atan2(b[1] - a[1], b[0] - a[0])
            const mx = (a[0] + b[0]) / 2
            const my = (a[1] + b[1]) / 2
            g.setLineDash([])
            g.beginPath()
            g.moveTo(mx + Math.cos(ang) * 7, my + Math.sin(ang) * 7)
            g.lineTo(mx + Math.cos(ang + 2.5) * 7, my + Math.sin(ang + 2.5) * 7)
            g.lineTo(mx + Math.cos(ang - 2.5) * 7, my + Math.sin(ang - 2.5) * 7)
            g.closePath()
            g.fillStyle = 'rgba(255,210,63,0.9)'
            g.fill()
          }
        }
      })
      g.setLineDash([])
      pts.forEach((l, i) => l.forEach((p, j) => {
        if (!p) return
        const porta = i === pts.length - 1
        g.fillStyle = porta ? '#ff5050' : '#ffd23f'
        g.beginPath()
        g.arc(p[0], p[1], 9, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = '#1a1206'
        g.fillText(porta ? '!' : String(i + 1) + (l.length > 1 ? 'abcdefgh'[j] || '' : ''), p[0], p[1] + 0.5)
        g.fillStyle = '#ffffff'
        g.strokeStyle = 'rgba(0,0,0,0.75)'
        g.lineWidth = 3
        g.strokeText(rota[i][j].n, p[0], p[1] - 17)
        g.fillText(rota[i][j].n, p[0], p[1] - 17)
      }))
    }
    g.restore()
  },
  fonteFiltro3 (op) {
    if (this.r3.backend !== 'webgpu') return this.cv3
    if (!this.fp3) this.fp3 = new R.R3D.Renderer(document.createElement('canvas'), { webgl: true })
    if (!this.fp3.ok) return null
    const cv = this.fp3.cv
    const w = Math.min(this.cv3.width, Math.round(400 * this.dpr))
    const h = Math.max(1, Math.round(w * this.cv3.height / Math.max(1, this.cv3.width)))
    if (cv.width !== w) cv.width = w
    if (cv.height !== h) cv.height = h
    this.fp3.render({ ...op, vw: this.cv3.width, vh: this.cv3.height })
    return cv
  },
  filtroPip (g, f3, f2) {
    const e = selEnt()
    if (!e || !e.c.filtroTela || ED.playing) return
    if (!this.fpCv) {
      this.fpCv = document.createElement('canvas')
      this.fpGL = new R.FiltroGL(this.fpCv)
    }
    if (!this.fpGL.ok) return
    const d = this.dpr
    const W = g.canvas.width
    const H = g.canvas.height
    const X = this.xf({ layer: 'ui' })
    const fonte = f3 ? this.cv3 : f2
    if (!fonte) return
    const corte = [X.ox * d / fonte.width, X.oy * d / fonte.height, ED.P.w * X.s * d / fonte.width, ED.P.h * X.s * d / fonte.height].map(v => Math.max(0, Math.min(1, v)))
    const w = Math.round(Math.min(W * 0.36, 400 * d))
    const h = Math.round(w * ED.P.h / ED.P.w)
    if (this.fpCv.width !== w) this.fpCv.width = w
    if (this.fpCv.height !== h) this.fpCv.height = h
    this.fpGL.desenha(f3, f2, R.filtroParams(e.c.filtroTela, 0, performance.now() / 1000), corte, ED.P.h)
    const x = 14 * d
    const y = H - h - 14 * d
    g.save()
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.fillStyle = '#000000'
    g.fillRect(x - 3 * d, y - 3 * d, w + 6 * d, h + 6 * d)
    g.drawImage(this.fpCv, x, y, w, h)
    g.strokeStyle = '#9fd8ff'
    g.lineWidth = 2 * d
    g.strokeRect(x - 2 * d, y - 2 * d, w + 4 * d, h + 4 * d)
    g.font = '700 ' + 11 * d + 'px Inter, system-ui, sans-serif'
    g.fillStyle = '#9fd8ff'
    g.textBaseline = 'bottom'
    g.fillText(T('Prévia do filtro'), x, y - 6 * d)
    g.restore()
  },
  vivaEd (k) {
    if (/^cam:/.test(k)) return this.vigiaEd(k.slice(4))
    return this.chG ? this.chG.vivas.get(k) || null : null
  },
  vigiaEd (nome) {
    const n = String(nome || '').trim().toLowerCase()
    const e = scene().ents.find(x => x.c.vigia && R.vigiaNome(x).toLowerCase() === n)
    return e ? this.vigiaEdFoto(e) : null
  },
  vigiaEdFoto (e) {
    if (!this.vgm) this.vgm = new WeakMap()
    let st = this.vgm.get(e)
    if (!st) {
      st = R.vigiaState()
      this.vgm.set(e, st)
    }
    const c = e.c.vigia
    const w = Math.max(16, Math.min(1920, Math.round(Number(c.largura) || 320)))
    const h = Math.max(16, Math.min(1080, Math.round(Number(c.altura) || 180)))
    if (!st.cv) st.cv = document.createElement('canvas')
    if (st.cv.width !== w || st.cv.height !== h) {
      st.cv.width = w
      st.cv.height = h
      st.ultimo = undefined
    }
    const agora = performance.now() / 1000
    if (this.vgRender || (st.ultimo !== undefined && agora - st.ultimo < 0.12)) return st.cv
    st.t += st.ultimo === undefined ? 0 : agora - st.ultimo
    st.ultimo = agora
    let src = null
    if (c.on !== false && !c.apagada && e.active !== false) {
      if (!this.vgR) this.vgR = new Map()
      const k = w + 'x' + h
      let r = this.vgR.get(k)
      if (!r) {
        const cv = document.createElement('canvas')
        cv.width = w
        cv.height = h
        r = new R.R3D.Renderer(cv, { webgl: true })
        this.vgR.set(k, r)
      }
      if (r.ok) {
        const sc = scene()
        const ents = sc.ents.filter(x => x.layer !== 'ui' && x !== e && x.pai !== e.id && x.active !== false)
        this.vgRender = true
        try {
          r.render({ scene: sc, cam: R.vigiaCam(e, agora), ents, assets: ED.A, pixel: ED.P.pixel, time: agora, look: R.partLook, viva: k2 => this.vivaEd(k2), skins: OSSO.skins(ents), extra: TER.extras(sc.ents) })
        } finally {
          this.vgRender = false
        }
        src = r.cv
      }
    }
    R.vigiaFiltro(st.cv.getContext('2d'), src, c, st, agora, w, h, R.vigiaNome(e), ED.P.lang === 'en')
    st.cv.runeVersao = (st.cv.runeVersao || 0) + 1
    return st.cv
  },
  vigiaPip (g) {
    const e = selEnt()
    if (!e || !e.c.vigia || ED.playing) return
    const cv = this.vigiaEdFoto(e)
    if (!cv) return
    const d = this.dpr
    const W = g.canvas.width
    const H = g.canvas.height
    const w = Math.round(Math.min(W * 0.32, 340 * d))
    const h = Math.round(w * cv.height / cv.width)
    const x = W - w - 14 * d
    const y = H - h - 14 * d
    g.save()
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.fillStyle = '#000000'
    g.fillRect(x - 3 * d, y - 3 * d, w + 6 * d, h + 6 * d)
    g.imageSmoothingEnabled = !ED.P.pixel
    g.drawImage(cv, x, y, w, h)
    g.strokeStyle = '#ff8f6b'
    g.lineWidth = 2 * d
    g.strokeRect(x - 2 * d, y - 2 * d, w + 4 * d, h + 4 * d)
    g.restore()
  },
  cls (e) {
    if (!this.clm) this.clm = new WeakMap()
    let st = this.clm.get(e)
    if (!st) {
      st = R.climaState()
      st.parado = true
      st.fixo = true
      this.clm.set(e, st)
      R.climaStep(this.chuvaG(), e, st, 0)
    }
    return st
  },
  climaOpEd (s) {
    if (ED.playing || s.mode !== '3d') return null
    const e = s.ents.find(x => x.c.clima && x.active !== false && x.c.clima.on !== false)
    return e ? R.climaOp(e, this.cls(e), performance.now() / 1000) : null
  },
  cds (e) {
    if (!this.cdm) this.cdm = new WeakMap()
    let st = this.cdm.get(e)
    if (!st) {
      st = R.cardumeState()
      this.cdm.set(e, st)
      R.cardumeStep(e, st, 0, R.cardumeMeio(e, scene().ents, ED.A))
    }
    return st
  },
  peixesEd (s) {
    const out = []
    for (const e of s.ents) if (e.c.cardume && e.active !== false) for (const p of R.cardumeExtras(e, this.cds(e))) out.push(p)
    return out
  },
  chuvaOpEd (s) {
    if (ED.playing) return null
    const ce = s.ents.find(e => e.c.chuva && e.c.chuva.modo === 'mundo' && e.active !== false)
    if (ce) return R.chuvaOp(ce.c.chuva, this.chs(ce), performance.now() / 1000)
    const cle = s.mode === '3d' ? s.ents.find(e => e.c.clima && e.active !== false && e.c.clima.on !== false) : null
    const st = cle ? this.cls(cle) : null
    return st && st.cfg ? R.chuvaOp(st.cfg, st.ch, performance.now() / 1000) : null
  },
  chuvaPrev (g) {
    const sc = scene()
    const lista = sc.ents.filter(e => e.c.chuva && e.active !== false && (e.c.chuva.modo || 'tela') === 'tela')
    if (!lista.length || ED.playing) return
    const d = this.dpr
    const P = ED.P
    const X = this.xf({ layer: 'ui' })
    g.save()
    g.setTransform(d * X.s, 0, 0, d * X.s, d * X.ox, d * X.oy)
    g.beginPath()
    g.rect(0, 0, P.w, P.h)
    g.clip()
    for (const e of lista) R.chuvaDesenha(g, e.c.chuva, this.chs(e), P.w, P.h)
    g.restore()
  },
  pst (e) {
    let st = this.ptm.get(e)
    if (!st) {
      st = R.partState()
      this.ptm.set(e, st)
    }
    return st
  },
  fx2 (g, world, X) {
    const d = this.dpr
    g.setTransform(d, 0, 0, d, 0, 0)
    for (const e of world) {
      if (!e.c.light && !e.c.particles) continue
      const sx = (e.x || 0) * X.s + X.ox
      const sy = (e.y || 0) * X.s + X.oy
      const on = e.id === ED.sel
      if (e.c.light) {
        const L = e.c.light
        const ly = sy - (Number(L.alto) || 0) * X.s
        g.fillStyle = L.color || '#ffd9a0'
        g.globalAlpha = e.active === false ? 0.35 : 0.95
        g.beginPath()
        g.arc(sx, ly, 5, 0, Math.PI * 2)
        g.fill()
        g.strokeStyle = '#05030a'
        g.lineWidth = 1.5
        g.stroke()
        if (on && L.tipo !== 'sol') {
          const R0 = Number(L.range) || 8
          const r = (R0 > 30 ? R0 : R0 * 40) * X.s
          g.strokeStyle = 'rgba(255,209,102,0.7)'
          g.setLineDash([6, 5])
          g.beginPath()
          if (L.tipo === 'cone') {
            const dir = (e.rz || 0) * Math.PI / 180
            const ang = (L.angulo === undefined ? 35 : Number(L.angulo)) * Math.PI / 180
            g.moveTo(sx, ly)
            g.arc(sx, ly, r, dir - ang, dir + ang)
            g.closePath()
          } else g.arc(sx, ly, r, 0, Math.PI * 2)
          g.stroke()
          g.setLineDash([])
        }
      }
      if (e.c.particles && !e.c.sprite && !e.c.shape && !e.c.text) {
        g.globalAlpha = 0.8
        g.strokeStyle = '#ff9a3c'
        g.lineWidth = 1.5
        g.beginPath()
        g.arc(sx, sy, 9, 0, Math.PI * 2)
        g.stroke()
      }
      g.globalAlpha = 1
    }
  },
  keepEye (eye) {
    const c = this.cam3()
    const y = c.yaw * Math.PI / 180
    const p = c.pitch * Math.PI / 180
    c.t = [eye[0] - c.dist * Math.cos(p) * Math.sin(y), eye[1] - c.dist * Math.sin(p), eye[2] - c.dist * Math.cos(p) * Math.cos(y)]
  },
  flyKey (ev, down) {
    const k = ev.code
    if (!['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ShiftLeft', 'ShiftRight', 'Space', 'ControlLeft'].includes(k)) return false
    if (!down) return this.keys3.delete(k)
    if (!(this.drag && this.drag.mode === 'look' && is3D())) return false
    this.keys3.add(k)
    this.drag.moved = true
    return true
  },
  fly (dt) {
    const c = this.cam3()
    const K = this.keys3
    const y = c.yaw * Math.PI / 180
    const p = c.pitch * Math.PI / 180
    const f = [-Math.cos(p) * Math.sin(y), -Math.sin(p), -Math.cos(p) * Math.cos(y)]
    const r = [Math.cos(y), 0, -Math.sin(y)]
    const mv = [0, 0, 0]
    const add = (v, k) => {
      mv[0] += v[0] * k
      mv[1] += v[1] * k
      mv[2] += v[2] * k
    }
    if (K.has('KeyW')) add(f, 1)
    if (K.has('KeyS')) add(f, -1)
    if (K.has('KeyD')) add(r, 1)
    if (K.has('KeyA')) add(r, -1)
    if (K.has('KeyE') || K.has('Space')) add([0, 1, 0], 1)
    if (K.has('KeyQ') || K.has('ControlLeft')) add([0, 1, 0], -1)
    const sp = this.flySpeed * (K.has('ShiftLeft') || K.has('ShiftRight') ? 3 : 1) * dt
    c.t = c.t.map((v, i) => v + mv[i] * sp)
    if (this.drag && this.drag.eye) this.drag.eye = this.drag.eye.map((v, i) => v + mv[i] * sp)
    this.dirty = true
  },
  mainCam () {
    const s = scene()
    const e = selEnt()
    if (e && e.c.camera) return e
    return s.ents.find(x => x.c.camera && x.c.camera.main) || s.ents.find(x => x.c.camera) || null
  },
  camView () {
    if (!is3D()) return
    const cam = this.mainCam()
    if (!cam) {
      toast(T('Essa cena não tem câmera.'), 'err')
      return
    }
    const rx = (cam.rx || 0) * Math.PI / 180
    const ry = (cam.ry || 0) * Math.PI / 180
    const f = [-Math.sin(ry) * Math.cos(rx), Math.sin(rx), -Math.cos(ry) * Math.cos(rx)]
    const c = this.cam3()
    c.dist = 4
    c.pitch = Math.asin(Math.max(-1, Math.min(1, -f[1]))) * 180 / Math.PI
    c.yaw = Math.atan2(-f[0], -f[2]) * 180 / Math.PI
    c.t = [(cam.x || 0) + f[0] * c.dist, (cam.y || 0) + f[1] * c.dist, (cam.z || 0) + f[2] * c.dist]
    c.fov = cam.c.camera.fov || 60
    this.dirty = true
  },
  camHere () {
    if (!is3D()) return
    const cam = this.mainCam()
    if (!cam) {
      toast(T('Essa cena não tem câmera.'), 'err')
      return
    }
    const c = this.cam3()
    const eye = this.eye()
    mark()
    cam.x = this.rnd(eye[0], 0.01)
    cam.y = this.rnd(eye[1], 0.01)
    cam.z = this.rnd(eye[2], 0.01)
    cam.rx = this.rnd(-c.pitch, 0.1)
    cam.ry = this.rnd(c.yaw, 0.1)
    cam.rz = 0
    touch()
    INSP.sync()
    refresh('insp')
    toast(T('A câmera do jogo agora olha daqui.'), 'ok')
    this.dirty = true
  },
  makeText (sx, sy) {
    let at
    if (is3D()) {
      const f = this.frame3()
      at = { x: Math.round((sx - f.x) / f.k), y: Math.round((sy - f.y) / f.k) }
    } else {
      const w = this.toWorld(sx, sy)
      at = { x: Math.round(w[0]), y: Math.round(w[1]) }
    }
    const e = makeEnt('text', at)
    if (is3D()) {
      e.x = at.x
      e.y = at.y
    }
    e.c.text.text = T('Texto')
    this.setTool('move')
    refresh('insp')
    setTimeout(() => INSP.focusText(), 40)
  },
  hbRect (e) {
    const b = R.hitBox(e, false, ED.A, this.gvals(e))
    const X = this.xf(e)
    return { x: b.x[0] * X.s + X.ox, y: b.y[0] * X.s + X.oy, w: (b.x[1] - b.x[0]) * X.s, h: (b.y[1] - b.y[0]) * X.s, X }
  },
  hbHandles (r) {
    return [[r.x, r.y], [r.x + r.w / 2, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h / 2], [r.x + r.w, r.y + r.h], [r.x + r.w / 2, r.y + r.h], [r.x, r.y + r.h], [r.x, r.y + r.h / 2]]
  },
  setHit (e, x0, y0, x1, y1, X, snap) {
    if (!e.c.body) {
      e.c.body = Object.assign(R.newComp('body'), { kind: e.solido ? 'static' : 'trigger', gravity: false })
      refresh('insp')
    }
    const b = e.c.body
    const st = snap ? 4 : 1
    const sx = e.sx === undefined ? 1 : e.sx || 1
    const sy = e.sy === undefined ? 1 : e.sy || 1
    const v = R.vis2D(e, ED.A, this.gvals(e))
    const w0 = (x0 - X.ox) / X.s
    const w1 = (x1 - X.ox) / X.s
    const h0 = (y0 - X.oy) / X.s
    const h1 = (y1 - X.oy) / X.s
    b.w = Math.max(1, Math.round((w1 - w0) / Math.abs(sx) / st) * st)
    b.h = Math.max(1, Math.round((h1 - h0) / Math.abs(sy) / st) * st)
    b.ox = Math.round(((w0 + w1) / 2 - (e.x || 0)) / sx - R.pivot2D(e, v.w))
    b.oy = Math.round(((h0 + h1) / 2 - (e.y || 0)) / sy)
    INSP.sync()
  },
  hitOverlay (g) {
    const d = this.dpr
    const show = this.tool === 'hitbox'
    const sel = selEnt()
    const list = scene().ents.filter(e => e.layer !== 'ui' && e.active !== false && (show ? (e.c.body || e.solido || e === sel) : (e === sel && (e.c.body || e.solido))))
    g.setTransform(d, 0, 0, d, 0, 0)
    for (const e of list) {
      const r = this.hbRect(e)
      const trig = e.c.body && e.c.body.kind === 'trigger' && !e.solido
      const col = trig ? '255,209,102' : '123,224,143'
      const on = e === sel
      g.fillStyle = `rgba(${col},${on ? 0.16 : 0.07})`
      g.fillRect(r.x, r.y, r.w, r.h)
      g.strokeStyle = `rgba(${col},${on ? 0.95 : 0.55})`
      g.lineWidth = on ? 1.5 : 1
      g.setLineDash(trig ? [5, 4] : [])
      g.strokeRect(r.x, r.y, r.w, r.h)
      g.setLineDash([])
      if (show && on) {
        for (const q of this.hbHandles(r)) {
          g.fillStyle = '#0c0915'
          g.fillRect(q[0] - 4.5, q[1] - 4.5, 9, 9)
          g.strokeStyle = `rgb(${col})`
          g.strokeRect(q[0] - 4.5, q[1] - 4.5, 9, 9)
        }
        g.fillStyle = `rgb(${col})`
        g.font = '600 11px Inter, system-ui, sans-serif'
        g.textAlign = 'left'
        g.textBaseline = 'bottom'
        g.fillText(`${T('Hitbox')} ${Math.round(r.w / r.X.s)}×${Math.round(r.h / r.X.s)}${trig ? ' · ' + T('gatilho') : e.solido || (e.c.body && e.c.body.kind !== 'trigger') ? ' · ' + T('sólido') : ''}`, r.x, r.y - 4)
      }
    }
  },
  nudge (dx, dy) {
    const e = selEnt()
    if (!e) return
    mark('nudge:' + SEL.ids().join(','))
    for (const o of SEL.topo(SEL.ents())) {
      if (is3D() && o.layer !== 'ui') {
        o.x = this.rnd((o.x || 0) + dx * 0.1, 0.01)
        o.z = this.rnd((o.z || 0) + dy * 0.1, 0.01)
      } else {
        o.x = (o.x || 0) + dx
        o.y = (o.y || 0) + dy
      }
    }
    touch()
    INSP.sync()
  },
  async drop (ev) {
    ev.preventDefault()
    if (ED.playing) return
    const at = this.posAt(ev)
    let list = []
    if (ev.dataTransfer.files && ev.dataTransfer.files.length) list = await importFiles(ev.dataTransfer.files)
    else {
      const a = assetById(ev.dataTransfer.getData('rune/asset'))
      if (a) list = [a]
    }
    for (const a of list) entFromAsset(a, at, a.type === 'componente' ? this.entNoPonto(ev) : null)
  },
  entNoPonto (ev) {
    const [sx, sy] = this.pos(ev)
    let hit = this.hit2(sx, sy)
    if (!hit && is3D() && this.r3 && this.r3.ok) {
      const p = this.r3.pick(this.ents3 || [], ED.A, sx * this.dpr, sy * this.dpr, true)
      hit = p ? ent(p.id) : null
    }
    return hit
  }
}

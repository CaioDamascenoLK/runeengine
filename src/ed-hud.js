const HUD_IC = { texto: 'text', menu: 'menu', icones: 'heart', barra: 'hud', imagem: 'image', painel: 'ui', grupo: 'folder' }
const HUDED = {
  id: null,
  sel: null,
  drag: null,
  conds: true,
  estado: new Map(),
  caixas: [],
  vista: { k: 1, ox: 0, oy: 0 },
  init () {
    const v = $('#vHud')
    v.innerHTML = ''
    this.bar = h('div', { class: 'vbar', id: 'hudBar' })
    this.lista = h('div', { class: 'ui-tree' })
    this.cv = h('canvas', { class: 'hud-cv' })
    this.stage = h('div', { class: 'ui-stage hud-stage', tabindex: '0' }, this.cv, h('div', { class: 'vhint ui-hint', id: 'hudHint' }))
    const side = h('div', { class: 'ui-side' }, h('div', { class: 'ph' }, h('h2', null, 'Peças do HUD'), h('button', { class: 'bsm', title: T('Nova peça'), onclick: ev => this.addMenu(ev.currentTarget) }, ic('plus'))), this.lista)
    v.append(this.bar, h('div', { class: 'ui-body' }, side, this.stage))
    this.cv.addEventListener('pointerdown', ev => this.down(ev))
    this.cv.addEventListener('pointermove', ev => this.move(ev))
    this.cv.addEventListener('pointerup', ev => this.up(ev))
    this.cv.addEventListener('pointercancel', ev => this.up(ev))
    this.stage.addEventListener('keydown', ev => this.tecla(ev))
    this.pronto = true
  },
  huds () {
    if (!ED.P.huds) ED.P.huds = []
    return ED.P.huds
  },
  hud () {
    if (!ED.P) return null
    const l = this.huds()
    let hd = l.find(x => x.id === this.id)
    if (!hd && l.length) {
      hd = l[0]
      this.id = hd.id
    }
    return hd || null
  },
  item () {
    const hd = this.hud()
    return hd && this.sel ? hd.itens.find(i => i.id === this.sel) || null : null
  },
  show () {
    if (!this.pronto) this.init()
    this.renderBar()
    this.renderLista()
    this.ciclo()
  },
  mudou (lista) {
    touch()
    if (lista) this.renderLista()
    INSP.render()
    renderTabs()
  },
  novoHud () {
    mark()
    const l = this.huds()
    const s = scene()
    const hd = { id: R.uid('u'), nome: uniqueName(T('HUD'), l.map(x => x.nome)), cenas: s ? [s.id] : [], itens: [], teste: { pontos: 1234, vidas: 3, bombas: 2, vida: 70 } }
    l.push(hd)
    this.id = hd.id
    this.sel = null
    this.estado = new Map()
    this.renderBar()
    this.mudou(true)
    return hd
  },
  addItem (tipo) {
    const hd = this.hud() || this.novoHud()
    mark()
    const it = R.hudItemNovo(tipo)
    it.nome = uniqueName(T(R.HUD_TIPOS[tipo]), hd.itens.map(x => x.nome))
    const n = hd.itens.length
    if (tipo !== 'grupo') it.y = 8 + (n % 8) * 14
    if (tipo === 'icones' || tipo === 'imagem') {
      const im = assetsOf('image')[0]
      if (im) it.img = im.id
    }
    const atual = this.item()
    const alvo = atual ? (atual.tipo === 'grupo' ? atual : atual.grupo ? hd.itens.find(i => i.id === atual.grupo) : null) : null
    if (alvo && tipo !== 'grupo') {
      it.grupo = alvo.id
      const b = this.bloco(hd, alvo)
      hd.itens.splice(hd.itens.indexOf(b[b.length - 1]) + 1, 0, it)
    } else hd.itens.push(it)
    this.sel = it.id
    this.mudou(true)
    this.stage.focus({ preventScroll: true })
    return it
  },
  addMenu (at) {
    menu(at, Object.entries(R.HUD_TIPOS).map(([k, l]) => ({ label: l, icon: HUD_IC[k], sub: { texto: 'Pontos, tempo, nome da fase', menu: 'Jogar, opções, sair, com setas', icones: 'Corações pelas vidas, bombas', barra: 'Vida do chefe, poder, energia', imagem: 'Retrato, moldura, logo', painel: 'Faixa de fundo atrás do HUD' }[k], act: () => this.addItem(k) })))
  },
  renderBar () {
    const b = this.bar
    if (!b) return
    b.innerHTML = ''
    const hd = this.hud()
    const pick = h('button', { class: 'bsm hud-pick', style: { fontWeight: 600, color: 'var(--tx)' } }, ic('hud'), h('span', null, hd ? hd.nome : T('Nenhum HUD')), ic('chev'))
    pick.onclick = () => menu(pick, this.huds().map(x => ({ label: x.nome, icon: x.id === this.id ? 'check' : 'hud', sub: this.cenasTexto(x), act: () => {
      this.id = x.id
      this.sel = null
      this.estado = new Map()
      this.show()
      INSP.render()
      renderTabs()
    } })).concat(['-', { label: 'Novo HUD', icon: 'plus', act: () => this.novoHud() }]))
    b.append(pick, h('button', { class: 'bsm', title: T('Criar outro HUD'), onclick: () => this.novoHud() }, ic('plus'), h('span', null, T('Novo HUD'))), h('i', { class: 'sep' }))
    for (const [k, l] of Object.entries(R.HUD_TIPOS)) b.append(h('button', { class: 'bsm', title: T('Adicionar') + ' ' + T(l).toLowerCase(), onclick: () => this.addItem(k) }, ic(HUD_IC[k]), h('span', null, l)))
    b.append(h('i', { class: 'grow' }))
    const cd = h('label', { class: 'lbl', title: T('Esconde as peças cujo “Mostrar quando” não bate com os valores de teste') }, h('input', { type: 'checkbox', checked: this.conds, onchange: ev => {
      this.conds = ev.target.checked
    } }), ' ', T('Usar “mostrar quando”'))
    b.append(cd)
  },
  cenasTexto (hd) {
    if (hd.cenas === 'todas') return T('Todas as cenas')
    const n = (ED.P.scenes || []).filter(s => (hd.cenas || []).includes(s.id)).map(s => s.name)
    return n.length ? n.join(', ') : T('Em nenhuma cena ainda')
  },
  grupos (hd) {
    return new Set(hd.itens.filter(i => i.tipo === 'grupo').map(i => i.id))
  },
  desc (hd, gid) {
    const ids = new Set([gid])
    const out = []
    let mudou = true
    while (mudou) {
      mudou = false
      for (const x of hd.itens) {
        if (x.grupo && ids.has(x.grupo) && !out.includes(x)) {
          out.push(x)
          if (x.tipo === 'grupo') ids.add(x.id)
          mudou = true
        }
      }
    }
    return hd.itens.filter(x => out.includes(x))
  },
  bloco (hd, it) {
    return it.tipo === 'grupo' ? [it].concat(this.desc(hd, it.id)) : [it]
  },
  mover (x, alvo, onde) {
    const hd = this.hud()
    if (!hd || alvo === x) return
    if (alvo && x.tipo === 'grupo' && this.desc(hd, x.id).includes(alvo)) return
    mark()
    const blk = this.bloco(hd, x)
    hd.itens = hd.itens.filter(i => !blk.includes(i))
    let idx
    if (!alvo) {
      delete x.grupo
      idx = hd.itens.length
    } else if (onde === 'dentro') {
      x.grupo = alvo.id
      alvo.aberto = true
      const b = this.bloco(hd, alvo)
      idx = hd.itens.indexOf(b[b.length - 1]) + 1
    } else {
      if (alvo.grupo) x.grupo = alvo.grupo
      else delete x.grupo
      const b = this.bloco(hd, alvo)
      idx = onde === 'acima' ? hd.itens.indexOf(b[b.length - 1]) + 1 : hd.itens.indexOf(alvo)
    }
    hd.itens.splice(idx, 0, ...blk)
    this.mudou(true)
  },
  renderLista () {
    const L = this.lista
    if (!L) return
    L.innerHTML = ''
    const hd = this.hud()
    if (!hd) {
      L.append(h('div', { class: 'hint', style: { padding: '10px 12px' } }, T('Nenhum HUD ainda.')), h('div', { style: { padding: '0 12px' } }, h('button', { class: 'bsm pri', onclick: () => this.novoHud() }, ic('plus'), T('Criar HUD'))))
      return
    }
    const gids = this.grupos(hd)
    const chave = i => i.grupo && gids.has(i.grupo) ? i.grupo : ''
    const limpa = () => {
      for (const r of L.querySelectorAll('.ui-row')) r.classList.remove('dropb', 'dropa', 'dropin')
      L.classList.remove('dropfora')
    }
    L.ondragover = ev => {
      if (!this.arrasto || ev.target !== L) return
      ev.preventDefault()
      L.classList.add('dropfora')
    }
    L.ondragleave = ev => {
      if (ev.target === L) L.classList.remove('dropfora')
    }
    L.ondrop = ev => {
      if (!this.arrasto || ev.target !== L) return
      ev.preventDefault()
      limpa()
      const x = hd.itens.find(i => i.id === this.arrasto)
      if (x) this.mover(x, null, 'fim')
    }
    const linha = (it, nivel) => {
      const grupo = it.tipo === 'grupo'
      const eye = h('button', { class: 'eye', title: it.oculto ? T('Mostrar') : T('Esconder') }, ic(it.oculto ? 'eyeoff' : 'eye'))
      eye.onclick = ev => {
        ev.stopPropagation()
        mark()
        it.oculto = !it.oculto
        this.mudou(true)
      }
      const car = h('button', { class: 'car' + (grupo ? '' : ' none') }, it.aberto === false ? '▸' : '▾')
      car.onclick = ev => {
        ev.stopPropagation()
        it.aberto = it.aberto === false
        this.renderLista()
      }
      const extra = grupo ? `${this.desc(hd, it.id).length} ${T('peças')}` : this.resumo(it)
      const row = h('div', { class: 'ui-row' + (it.id === this.sel ? ' on' : '') + (it.oculto ? ' hid' : ''), draggable: 'true', 'data-hud-item': it.id, style: { paddingLeft: (4 + nivel * 14) + 'px' } }, car, ic(HUD_IC[it.tipo]), h('span', { class: 'nm' }, it.nome), h('span', { class: 'tx' }, extra), eye)
      row.onclick = () => this.escolher(it.id)
      row.ondragstart = ev => {
        this.arrasto = it.id
        ev.dataTransfer.effectAllowed = 'move'
        ev.dataTransfer.setData('rune/hud', it.id)
      }
      row.ondragend = () => {
        this.arrasto = null
        limpa()
      }
      row.ondragover = ev => {
        if (!this.arrasto || this.arrasto === it.id) return
        ev.preventDefault()
        const r = row.getBoundingClientRect()
        const y = (ev.clientY - r.top) / r.height
        const dentro = grupo && y > 0.28 && y < 0.72
        row.classList.toggle('dropin', dentro)
        row.classList.toggle('dropb', !dentro && y < 0.5)
        row.classList.toggle('dropa', !dentro && y >= 0.5)
      }
      row.ondragleave = () => row.classList.remove('dropb', 'dropa', 'dropin')
      row.ondrop = ev => {
        ev.preventDefault()
        const onde = row.classList.contains('dropin') ? 'dentro' : row.classList.contains('dropb') ? 'acima' : 'abaixo'
        limpa()
        const x = hd.itens.find(i => i.id === this.arrasto)
        if (x) this.mover(x, it, onde)
      }
      return row
    }
    const anda = (gid, nivel) => {
      for (const it of hd.itens.filter(i => chave(i) === gid).reverse()) {
        L.append(linha(it, nivel))
        if (it.tipo === 'grupo' && it.aberto !== false) anda(it.id, nivel + 1)
      }
    }
    anda('', 0)
  },
  resumo (it) {
    if (it.tipo === 'texto') return it.texto
    if (it.tipo === 'menu') return String(it.itens || '').split('\n').join(' · ')
    if (it.tipo === 'icones' || it.tipo === 'barra') return `${it.valor} / ${it.max}`
    if (it.tipo === 'imagem') {
      if (it.viva) return String(it.viva)
      const a = assetById(it.img)
      return a ? a.name : ''
    }
    return ''
  },
  escolher (id) {
    this.sel = id
    this.renderLista()
    INSP.render()
  },
  cenaPrevia () {
    const hd = this.hud()
    const s = scene()
    if (!hd || hd.cenas === 'todas' || (hd.cenas || []).includes(s.id)) return s
    return ED.P.scenes.find(x => (hd.cenas || []).includes(x.id)) || s
  },
  vivaTeste (k) {
    if (!/^cam:/.test(k)) return null
    if (!this.vivas) this.vivas = new Map()
    let v = this.vivas.get(k)
    if (!v) {
      const cv = document.createElement('canvas')
      cv.width = 320
      cv.height = 180
      v = { cv, st: R.vigiaState(), t: -1 }
      this.vivas.set(k, v)
    }
    const agora = performance.now() / 1000
    if (agora - v.t > 0.12) {
      v.st.t += v.t < 0 ? 0 : agora - v.t
      v.t = agora
      R.vigiaFiltro(v.cv.getContext('2d'), null, { estatica: 0.5, linhas: 0.3, vinheta: 0.4, carimbo: true }, v.st, agora, 320, 180, k.slice(4).trim() + ' · ' + T('vídeo de teste'), ED.P.lang === 'en')
    }
    return v.cv
  },
  varsTeste (hd) {
    const out = {}
    for (const v of ED.P.globals || []) out[v.name] = v.value
    for (const k of hd ? R.hudVars(hd) : []) if (out[k] === undefined) out[k] = 0
    return Object.assign(out, (hd && hd.teste) || {})
  },
  ciclo () {
    if (this.raf) return
    let t0 = performance.now()
    const passo = agora => {
      this.raf = 0
      if (ED.tab !== 'hud' || !ED.P) return
      const dt = Math.min(0.1, (agora - t0) / 1000)
      t0 = agora
      this.t = (this.t || 0) + dt
      this.desenhar(dt)
      this.raf = requestAnimationFrame(passo)
    }
    this.raf = requestAnimationFrame(passo)
  },
  desenhar (dt) {
    const c = this.cv
    const r = this.stage.getBoundingClientRect()
    if (!r.width || !r.height) return
    const dpr = window.devicePixelRatio || 1
    const cw = Math.round(r.width * dpr)
    const ch = Math.round(r.height * dpr)
    if (c.width !== cw || c.height !== ch) {
      c.width = cw
      c.height = ch
      c.style.width = r.width + 'px'
      c.style.height = r.height + 'px'
    }
    const hdr = this.hud()
    const temRef = hdr && Number(hdr.refW) > 0 && Number(hdr.refH) > 0
    const W = temRef ? Number(hdr.refW) : ED.P.w || 960
    const H = temRef ? Number(hdr.refH) : ED.P.h || 540
    let k = Math.min((r.width - 40) / W, (r.height - 40) / H)
    if (ED.P.pixel && k >= 2) k = Math.floor(k)
    k = Math.max(0.1, k)
    const ox = Math.round((r.width - W * k) / 2)
    const oy = Math.round((r.height - H * k) / 2)
    this.vista = { k, ox, oy, W, H }
    const g = c.getContext('2d')
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, cw, ch)
    g.setTransform(dpr * k, 0, 0, dpr * k, dpr * ox, dpr * oy)
    g.save()
    g.beginPath()
    g.rect(0, 0, W, H)
    g.clip()
    g.imageSmoothingEnabled = !ED.P.pixel
    this.fundo(g, W, H)
    const hd = this.hud()
    const fx = { dx: 0, dy: 0, viva: k => this.vivaTeste(k) }
    if (this.tremT > 0) {
      this.tremT -= dt
      const k = 5 * Math.max(0, this.tremT) / 0.6
      fx.dx = (Math.random() * 2 - 1) * k
      fx.dy = (Math.random() * 2 - 1) * k
    }
    this.caixas = hd ? R.hudDraw(g, hd, this.varsTeste(hd), ED.A, W, H, this.estado, dt, this.t || 0, { conds: this.conds, sel: this.sel }, fx) : []
    g.restore()
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.strokeStyle = '#7ef3ff66'
    g.lineWidth = 1
    g.strokeRect(ox - 0.5, oy - 0.5, W * k + 1, H * k + 1)
    const it = this.item()
    const bx = it ? this.caixaDe(hd, it) : null
    if (bx) {
      const [ax, ay] = it.tipo === 'grupo' ? [0.5, 0.5] : R.HUD_ANC[it.ancora] || [0, 0]
      g.strokeStyle = '#7ef3ff'
      g.lineWidth = 1.5
      g.strokeRect(ox + bx.x * k - 1, oy + bx.y * k - 1, bx.w * k + 2, bx.h * k + 2)
      const px = ox + ax * W * k
      const py = oy + ay * H * k
      g.setLineDash([4, 4])
      g.strokeStyle = '#ffcf5a99'
      g.beginPath()
      g.moveTo(px, py)
      g.lineTo(ox + (bx.x + bx.w * ax) * k, oy + (bx.y + bx.h * ay) * k)
      g.stroke()
      g.setLineDash([])
      g.fillStyle = '#ffcf5a'
      g.beginPath()
      g.arc(px, py, 4, 0, Math.PI * 2)
      g.fill()
      if (this.redimensiona(it)) {
        g.fillStyle = '#0c0915'
        g.strokeStyle = '#7ef3ff'
        g.fillRect(ox + (bx.x + bx.w) * k - 4, oy + (bx.y + bx.h) * k - 4, 9, 9)
        g.strokeRect(ox + (bx.x + bx.w) * k - 4, oy + (bx.y + bx.h) * k - 4, 9, 9)
      }
    }
    const dica = $('#hudHint')
    if (dica) dica.textContent = hd ? (hd.itens.length ? T('Arraste as peças. Setas movem 1 pixel (Shift: 10). Delete apaga, Ctrl+D duplica.') : T('Adicione peças lá em cima: texto, ícones, barra, imagem ou painel.')) : T('Crie um HUD pra começar.')
  },
  fundo (g, W, H) {
    const s = this.cenaPrevia()
    g.fillStyle = (s && s.bg) || '#000000'
    g.fillRect(0, 0, W, H)
    if (!s || s.mode === '3d') return
    const cam = s.ents.find(e => e.c.camera && e.c.camera.main) || s.ents.find(e => e.c.camera)
    const z = cam && cam.c.camera.zoom ? cam.c.camera.zoom : 1
    g.save()
    g.transform(z, 0, 0, z, W / 2 - (cam ? cam.x || 0 : 0) * z, H / 2 - (cam ? cam.y || 0 : 0) * z)
    const lista = s.ents.filter(e => e.active !== false && !e.hide && e.layer !== 'ui').sort((a, b) => (a.z || 0) - (b.z || 0))
    for (const e of lista) {
      try {
        R.drawEnt2D(g, e, ED.A, false, this.varsTeste(this.hud()))
      } catch (err) {
        e._hudErr = true
      }
    }
    g.restore()
  },
  caixaDe (hd, it) {
    if (it.tipo !== 'grupo') return this.caixas.find(x => x.id === it.id) || null
    const ids = new Set(this.desc(hd, it.id).map(x => x.id))
    const bs = this.caixas.filter(c => ids.has(c.id))
    if (!bs.length) return null
    const x0 = Math.min(...bs.map(b => b.x))
    const y0 = Math.min(...bs.map(b => b.y))
    const x1 = Math.max(...bs.map(b => b.x + b.w))
    const y1 = Math.max(...bs.map(b => b.y + b.h))
    return { id: it.id, x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
  },
  redimensiona (it) {
    return it && (it.tipo === 'barra' || it.tipo === 'painel')
  },
  ponto (ev) {
    const r = this.cv.getBoundingClientRect()
    const v = this.vista
    return [(ev.clientX - r.left - v.ox) / v.k, (ev.clientY - r.top - v.oy) / v.k]
  },
  down (ev) {
    const hd = this.hud()
    this.stage.focus({ preventScroll: true })
    if (!hd) return
    const [x, y] = this.ponto(ev)
    const it = this.item()
    const bx = it ? this.caixas.find(c => c.id === it.id) : null
    if (bx && this.redimensiona(it) && Math.abs(x - (bx.x + bx.w)) * this.vista.k < 8 && Math.abs(y - (bx.y + bx.h)) * this.vista.k < 8) {
      this.drag = { modo: 'tam', it, x, y, w0: Number(it.w) || 0, h0: Number(it.h) || 0, marcou: false }
      this.cv.setPointerCapture(ev.pointerId)
      return
    }
    const hit = this.caixas.slice().reverse().find(c => x >= c.x - 2 && x <= c.x + c.w + 2 && y >= c.y - 2 && y <= c.y + c.h + 2)
    if (!hit) {
      if (this.sel) this.escolher(null)
      return
    }
    const atual = this.item()
    if (atual && atual.tipo === 'grupo' && this.desc(hd, atual.id).some(i => i.id === hit.id)) {
      this.drag = { modo: 'mover', it: atual, x, y, x0: Number(atual.x) || 0, y0: Number(atual.y) || 0, marcou: false }
      this.cv.setPointerCapture(ev.pointerId)
      return
    }
    if (hit.id !== this.sel) this.escolher(hit.id)
    const alvo = hd.itens.find(i => i.id === hit.id)
    this.drag = { modo: 'mover', it: alvo, x, y, x0: Number(alvo.x) || 0, y0: Number(alvo.y) || 0, marcou: false }
    this.cv.setPointerCapture(ev.pointerId)
  },
  move (ev) {
    const d = this.drag
    if (!d) {
      const [x, y] = this.ponto(ev)
      const it = this.item()
      const bx = it ? this.caixas.find(c => c.id === it.id) : null
      const canto = bx && this.redimensiona(it) && Math.abs(x - (bx.x + bx.w)) * this.vista.k < 8 && Math.abs(y - (bx.y + bx.h)) * this.vista.k < 8
      const sobre = this.caixas.some(c => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h)
      this.cv.style.cursor = canto ? 'nwse-resize' : sobre ? 'move' : 'default'
      return
    }
    const [x, y] = this.ponto(ev)
    const dx = Math.round(x - d.x)
    const dy = Math.round(y - d.y)
    if (!dx && !dy && !d.marcou) return
    if (!d.marcou) {
      mark()
      d.marcou = true
    }
    const it = d.it
    if (d.modo === 'tam') {
      it.w = Math.max(1, d.w0 + dx)
      it.h = Math.max(1, d.h0 + dy)
    } else {
      const [ax, ay] = it.tipo === 'grupo' ? [0, 0] : R.HUD_ANC[it.ancora] || [0, 0]
      it.x = d.x0 + (ax === 1 ? -dx : dx)
      it.y = d.y0 + (ay === 1 ? -dy : dy)
    }
    touch()
  },
  up () {
    if (this.drag && this.drag.marcou) INSP.render()
    this.drag = null
  },
  tecla (ev) {
    const it = this.item()
    if (!it || isTyping(ev.target)) return
    const mod = ev.ctrlKey || ev.metaKey
    const passo = ev.shiftKey ? 10 : 1
    const setas = { ArrowLeft: [-passo, 0], ArrowRight: [passo, 0], ArrowUp: [0, -passo], ArrowDown: [0, passo] }
    if (setas[ev.key]) {
      ev.preventDefault()
      const [dx, dy] = setas[ev.key]
      const [ax, ay] = it.tipo === 'grupo' ? [0, 0] : R.HUD_ANC[it.ancora] || [0, 0]
      mark('hud:seta:' + it.id)
      it.x = (Number(it.x) || 0) + (ax === 1 ? -dx : dx)
      it.y = (Number(it.y) || 0) + (ay === 1 ? -dy : dy)
      touch()
      INSP.render()
    } else if (ev.key === 'Delete' || ev.key === 'Backspace') {
      ev.preventDefault()
      this.apagar(it)
    } else if (mod && ev.key.toLowerCase() === 'd') {
      ev.preventDefault()
      this.duplicar(it)
    }
  },
  apagar (it) {
    const hd = this.hud()
    mark()
    const blk = this.bloco(hd, it)
    hd.itens = hd.itens.filter(x => !blk.includes(x))
    this.sel = null
    this.mudou(true)
  },
  desagrupar (gr) {
    const hd = this.hud()
    mark()
    for (const x of hd.itens) {
      if (x.grupo !== gr.id) continue
      const [ax, ay] = x.tipo === 'grupo' ? [0, 0] : R.HUD_ANC[x.ancora] || [0, 0]
      x.x = (Number(x.x) || 0) + (ax === 1 ? -1 : 1) * (Number(gr.x) || 0)
      x.y = (Number(x.y) || 0) + (ay === 1 ? -1 : 1) * (Number(gr.y) || 0)
      if (gr.grupo) x.grupo = gr.grupo
      else delete x.grupo
    }
    hd.itens = hd.itens.filter(x => x !== gr)
    this.sel = null
    this.mudou(true)
  },
  duplicar (it) {
    const hd = this.hud()
    mark()
    const blk = this.bloco(hd, it)
    const mapa = new Map(blk.map(x => [x.id, R.uid('h')]))
    const copias = blk.map(x => {
      const c = Object.assign(R.clone(x), { id: mapa.get(x.id) })
      if (c.grupo && mapa.has(c.grupo)) c.grupo = mapa.get(c.grupo)
      return c
    })
    copias[0].nome = uniqueName(it.nome, hd.itens.map(x => x.nome))
    copias[0].y = (Number(copias[0].y) || 0) + 12
    hd.itens.splice(hd.itens.indexOf(blk[blk.length - 1]) + 1, 0, ...copias)
    this.sel = copias[0].id
    this.mudou(true)
  },
  irmaos (hd, it) {
    const gids = this.grupos(hd)
    const k = i => i.grupo && gids.has(i.grupo) ? i.grupo : ''
    return hd.itens.filter(i => k(i) === k(it))
  },
  ordem (it, d) {
    const hd = this.hud()
    const ir = this.irmaos(hd, it)
    const j = ir.indexOf(it) + d
    if (j < 0 || j >= ir.length) return
    this.mover(it, ir[j], d > 0 ? 'acima' : 'abaixo')
  },
  ancorar (it, nova) {
    const bx = this.caixas.find(c => c.id === it.id)
    mark()
    if (bx) {
      const { W, H } = this.vista
      const [ax, ay] = R.HUD_ANC[nova]
      const px = bx.x + bx.w * ax
      const py = bx.y + bx.h * ay
      it.x = Math.round(ax === 0 ? px : ax === 1 ? W - px : px - W / 2)
      it.y = Math.round(ay === 0 ? py : ay === 1 ? H - py : py - H / 2)
    }
    it.ancora = nova
    this.mudou(false)
  },
  grade (it) {
    const g = h('div', { class: 'hud-anc' })
    for (const k of ['tl', 't', 'tr', 'l', 'c', 'r', 'bl', 'b', 'br']) {
      g.append(h('button', { class: 'bsm' + (it.ancora === k ? ' on' : ''), title: { tl: 'Canto de cima à esquerda', t: 'Em cima, no meio', tr: 'Canto de cima à direita', l: 'Esquerda, no meio', c: 'Centro da tela', r: 'Direita, no meio', bl: 'Canto de baixo à esquerda', b: 'Embaixo, no meio', br: 'Canto de baixo à direita' }[k], onclick: () => this.ancorar(it, k) }, h('i')))
    }
    return g
  },
  fontes () {
    return R.FONTS.map(x => [x[0], x[1]]).concat(assetsOf('font').map(a => [a.id, '★ ' + a.name]))
  },
  inspector (box) {
    $('#inspTitle').textContent = 'HUD'
    const I = INSP
    const hd = this.hud()
    const re = () => {
      VIEW.dirty = true
      this.renderLista()
    }
    if (!hd) {
      box.append(h('div', { class: 'ibody' }, h('div', { class: 'hint' }, T('O HUD é o que fica na tela por cima do jogo: pontos, vidas, barra do chefe. Ele lê as variáveis do jogo sozinho, sem código.')), h('button', { class: 'bsm pri', style: { marginTop: '8px' }, onclick: () => this.novoHud() }, ic('plus'), T('Criar HUD'))))
      return
    }
    const it = this.item()
    if (!it) {
      const cenas = h('div', { class: 'hud-cenas' })
      const todas = hd.cenas === 'todas'
      cenas.append(h('label', { class: 'colr' }, h('input', { type: 'checkbox', checked: todas, onchange: ev => {
        mark()
        hd.cenas = ev.target.checked ? 'todas' : [scene().id]
        this.mudou(false)
        this.renderBar()
      } }), ' ', T('Todas as cenas')))
      if (!todas) {
        for (const s of ED.P.scenes) {
          cenas.append(h('label', { class: 'colr' }, h('input', { type: 'checkbox', checked: (hd.cenas || []).includes(s.id), onchange: ev => {
            mark()
            const l = Array.isArray(hd.cenas) ? hd.cenas : []
            hd.cenas = ev.target.checked ? l.concat([s.id]) : l.filter(x => x !== s.id)
            this.mudou(false)
            this.renderBar()
          } }), ' ', s.name))
        }
      }
      const vars = R.hudVars(hd)
      hd.teste = hd.teste || {}
      const testes = vars.map(k => {
        const num = typeof hd.teste[k] !== 'string'
        return num ? I.row(k, I.num(hd.teste, k, { id: 'hudt' + k }), I.scrub(k, hd.teste, k, 1, {})) : I.row(k, I.text(hd.teste, k, {}))
      })
      box.append(I.sec('hud:geral', T('HUD'), 'hud', '#3a6fd8', [
        I.row('Nome', I.text(hd, 'nome', { on: () => {
          this.renderBar()
          renderTabs()
        } })),
        h('div', { class: 'f wide' }, h('label', null, T('Aparece nas cenas')), cenas),
        I.row('Por cima da página HTML', I.toggle(hd, 'porCima')),
        h('div', { class: 'f' }, h('label', null, T('Tamanho de referência')), h('div', { class: 'duo' }, I.num(hd, 'refW', { id: 'hudrw', int: true, on: () => { VIEW.dirty = true } }), I.num(hd, 'refH', { id: 'hudrh', int: true, on: () => { VIEW.dirty = true } }))),
        h('div', { class: 'hint' }, T('Com tamanho de referência (ex.: 1600 × 900), o HUD é montado nesse tamanho e cresce ou encolhe junto com a janela, centralizado. Vazio usa a tela do jogo.')),
        h('div', { class: 'hint' }, T('Ligado, o HUD fica na frente da página do jogo (bom pra trocar um menu ou aviso em HTML por um HUD da Rune). Peças com “Ao clicar” respondem ao mouse.')),
        h('div', { class: 'hint' }, T('Escolha uma peça na tela ou na lista pra mudar. As peças leem as variáveis do jogo (rune.vars.pontos = 10 no código, ou Mudar variável nas Runas).'))
      ]))
      box.append(I.sec('hud:fx', T('Tremor e balanço'), 'sparkle', '#c0503a', [
        I.row('Treme junto com a tela', I.toggle(hd, 'tremeTela')),
        I.row('Força do tremor', I.num(hd, 'forcaTela', { id: 'hudf', def: 1 }), I.scrub('Força do tremor', hd, 'forcaTela', 0.05, {})),
        I.row('Balança com a câmera', I.num(hd, 'balanco', { id: 'hudb' }), I.scrub('Balança com a câmera', hd, 'balanco', 0.05, {})),
        h('div', { class: 'hint' }, T('Treme junto com a tela: o HUD inteiro acompanha o rune.tremer(). Balança com a câmera: o HUD fica um pouquinho pra trás quando a câmera vira ou pula (0 desliga, 1 é o normal).')),
        h('button', { class: 'bsm', onclick: () => {
          this.tremT = 0.6
        } }, ic('sparkle'), T('Testar tremor'))
      ]))
      box.append(I.sec('hud:teste', T('Valores de teste'), 'play', '#2c7a64', testes.length ? testes.concat([h('div', { class: 'hint' }, T('Só pra ver o HUD cheio aqui no editor. No jogo valem as variáveis de verdade.'))]) : [h('div', { class: 'hint' }, T('Quando as peças usarem variáveis, elas aparecem aqui pra você testar.'))]))
      const apagar = h('button', { class: 'bsm danger', onclick: async () => {
        if (!await ask(T('Apagar HUD?'), `“${hd.nome}” ${T('e todas as peças dele vão sair do projeto. Ctrl+Z desfaz.')}`, T('Apagar'), true)) return
        mark()
        ED.P.huds = this.huds().filter(x => x !== hd)
        this.id = null
        this.sel = null
        this.renderBar()
        this.mudou(true)
      } }, ic('trash'), T('Apagar HUD'))
      box.append(h('div', { class: 'ibody' }, apagar))
      return
    }
    if (it.tipo === 'grupo') {
      box.append(I.sec('hud:peca', `${T('Grupo')} · ${it.nome}`, 'folder', '#3a6fd8', [
        I.row('Nome', I.text(it, 'nome', { on: re })),
        I.row('Deslocar X', I.num(it, 'x', { id: it.id, int: true }), I.scrub('Deslocar X', it, 'x', 1, { int: true })),
        I.row('Deslocar Y', I.num(it, 'y', { id: it.id, int: true }), I.scrub('Deslocar Y', it, 'y', 1, { int: true })),
        I.row('Opacidade', I.range(it, 'alpha', [0, 1, 0.05])),
        I.row('Mostrar quando', I.text(it, 'mostrar', { ph: T('sempre (ex.: chefe ou vidas > 0)'), on: re })),
        I.row('Aparecer suave (s)', I.num(it, 'fade', { id: it.id }), I.scrub('Aparecer suave (s)', it, 'fade', 0.05, {})),
        I.row('Animar quando muda', I.select(it, 'anim', [['nenhuma', T('Não anima')], ['tremer', T('Tremer')], ['piscar', T('Piscar')], ['piscando', T('Piscando sempre')], ['flutuar', T('Flutuar sempre')]])),
        I.row('Variável que anima', I.text(it, 'valor', { ph: 'vidas', on: re })),
        I.row('Força do tremor', I.num(it, 'forcaTremer', { id: it.id, def: 1 })),
        h('div', { class: 'hint' }, T('Arraste peças pra dentro do grupo na lista. Elas andam, aparecem, somem e tremem juntas. Com o grupo escolhido, arrastar qualquer peça dele na tela move o grupo todo.'))
      ]))
      const ir = this.irmaos(hd, it)
      box.append(h('div', { class: 'ibody colr', style: { flexWrap: 'wrap', gap: '6px' } },
        h('button', { class: 'bsm', disabled: ir.indexOf(it) === ir.length - 1, onclick: () => this.ordem(it, 1) }, ic('chev'), T('Pra frente')),
        h('button', { class: 'bsm', disabled: ir.indexOf(it) === 0, onclick: () => this.ordem(it, -1) }, ic('chev'), T('Pra trás')),
        h('button', { class: 'bsm', onclick: () => this.duplicar(it) }, ic('copy'), T('Duplicar')),
        h('button', { class: 'bsm', onclick: () => this.desagrupar(it) }, ic('folder'), T('Desagrupar')),
        h('button', { class: 'bsm danger', onclick: () => this.apagar(it) }, ic('trash'), T('Apagar grupo'))))
      return
    }
    const porVar = k => typeof it[k] === 'string' && it[k].trim() !== '' && isNaN(Number(it[k]))
    const campo = (rot, k) => porVar(k) ? I.row(T(rot) + ' (' + T('variável') + ')', I.text(it, k, { on: re })) : I.row(rot, I.num(it, k, { id: it.id, int: true }), I.scrub(rot, it, k, 1, { int: true }))
    const top = [
      I.row('Nome', I.text(it, 'nome', { on: re })),
      h('div', { class: 'f' }, h('label', null, T('Âncora')), this.grade(it)),
      campo('X', 'x'),
      campo('Y', 'y'),
      I.row('Opacidade', I.range(it, 'alpha', [0, 1, 0.05])),
      I.row('Mostrar quando', I.text(it, 'mostrar', { ph: T('sempre (ex.: chefe ou vidas > 0)'), on: re })),
      I.row('Animar quando muda', I.select(it, 'anim', [['nenhuma', T('Não anima')], ['pulo', T('Pulinho')], ['piscar', T('Piscar')], ['tremer', T('Tremer')], ['piscando', T('Piscando sempre')], ['flutuar', T('Flutuar sempre')]], () => INSP.render())),
      I.row('Aparecer suave (s)', I.num(it, 'fade', { id: it.id }), I.scrub('Aparecer suave (s)', it, 'fade', 0.05, {})),
      it.anim === 'tremer' || it.anim === 'flutuar' ? I.row(it.anim === 'flutuar' ? 'Força do balanço' : 'Força do tremor', I.num(it, 'forcaTremer', { id: it.id, def: 1 })) : null,
      it.tipo !== 'menu' ? I.row('Ao clicar', I.text(it, 'acao', { ph: 'clicar: #botao · cena: Menu', on: re })) : null,
      it.tipo !== 'menu' ? h('div', { class: 'hint' }, T('Ao clicar: “clicar: #id” aperta um botão da página, “cena: Nome” troca de cena, “evento: nome” avisa os scripts e Runas, “var: nome = valor” muda uma variável, “js: código” roda código.')) : null
    ].filter(Boolean)
    box.append(I.sec('hud:peca', `${T(R.HUD_TIPOS[it.tipo])} · ${it.nome}`, HUD_IC[it.tipo], '#3a6fd8', top))
    const corpo = []
    if (it.tipo === 'texto') {
      const ta = h('textarea', { class: 'ta', rows: 2, spellcheck: 'false', value: it.texto || '' })
      ta.addEventListener('input', () => {
        mark('hud:tx:' + it.id)
        it.texto = ta.value
        touch()
        this.renderLista()
      })
      corpo.push(h('div', { class: 'f wide' }, h('label', null, T('Texto')), ta, h('div', { class: 'hint' }, T('Use {pontos} pra mostrar uma variável. {pontos:6} completa com zeros, {tempo:mm:ss} vira relógio, {dinheiro:,} separa os milhares.'))))
      corpo.push(I.row('Fonte', I.select(it, 'fonte', this.fontes())))
      corpo.push(I.row('Tamanho', I.num(it, 'tam', { id: it.id }), I.scrub('Tamanho', it, 'tam', 1, {})))
      corpo.push(I.row('Negrito', I.toggle(it, 'negrito')))
      corpo.push(I.row('Cor', I.color(it, 'cor')))
      corpo.push(I.row('Contorno', I.color(it, 'contorno')))
      corpo.push(I.row('Grossura do contorno', I.num(it, 'grossura', { id: it.id, int: true })))
      corpo.push(I.row('Sombra', I.toggle(it, 'sombra')))
      corpo.push(I.row('Cor da sombra', I.color(it, 'corSombra', null, true)))
      corpo.push(I.row('Alinhar', I.select(it, 'alinhar', [['', T('Pela âncora')], ['left', T('Esquerda')], ['center', T('Centro')], ['right', T('Direita')]])))
      corpo.push(I.row('Espaço entre letras', I.num(it, 'espLetra', { id: it.id }), I.scrub('Espaço entre letras', it, 'espLetra', 0.5, {})))
      corpo.push(I.row('Quebrar linha em (px)', I.num(it, 'larg', { id: it.id, int: true }), I.scrub('Quebrar linha em (px)', it, 'larg', 1, { int: true, min: 0 })))
      corpo.push(I.row('Brilho (px)', I.num(it, 'brilho', { id: it.id }), I.scrub('Brilho (px)', it, 'brilho', 0.5, { min: 0 })))
      corpo.push(I.row('Cor do brilho', I.color(it, 'corBrilho', null, true)))
      corpo.push(I.row('Pixel nítido', I.toggle(it, 'nitido')))
      corpo.push(h('div', { class: 'hint' }, T('Texto da página: {@.titulo} mostra o texto do elemento .titulo da página do jogo (segue o idioma do jogo). Em “Mostrar quando”, @.botao.on vale quando o elemento existe.')))
      corpo.push(h('div', { class: 'hint' }, T('Pixel nítido deixa fontes de pixel art sem borrão. Pra usar letras desenhadas por você, clique com o botão direito numa imagem nos Recursos e escolha Virar fonte de pixel.')))
    } else if (it.tipo === 'menu') {
      const ta = h('textarea', { class: 'ta', rows: 4, spellcheck: 'false', value: it.itens || '' })
      ta.addEventListener('input', () => {
        mark('hud:mn:' + it.id)
        it.itens = ta.value
        touch()
        this.renderLista()
      })
      corpo.push(h('div', { class: 'f wide' }, h('label', null, T('Opções (uma por linha)')), ta))
      const tac = h('textarea', { class: 'ta', rows: 4, spellcheck: 'false', value: it.acoes || '', placeholder: 'clicar: #btn-jogar\ncena: Opções\njs: rune.fecharJogo()' })
      tac.addEventListener('input', () => {
        mark('hud:ac:' + it.id)
        it.acoes = tac.value
        touch()
      })
      corpo.push(h('div', { class: 'f wide' }, h('label', null, T('Ação de cada opção (uma por linha, com o mouse)')), tac, h('div', { class: 'hint' }, T('Com ações, passar o mouse escolhe a opção e clicar faz a ação dela. “clicar: #id” também passa o mouse no botão da página, pra ela reagir igual.'))))
      corpo.push(I.row('Escolhida (variável)', I.text(it, 'valor', { ph: 'sel', on: re })))
      corpo.push(I.row('Travadas (variável)', I.text(it, 'travados', { ph: T('ex.: travadas'), on: re })))
      corpo.push(I.row('Fonte', I.select(it, 'fonte', this.fontes())))
      corpo.push(I.row('Tamanho', I.num(it, 'tam', { id: it.id }), I.scrub('Tamanho', it, 'tam', 1, {})))
      corpo.push(I.row('Espaço entre linhas', I.num(it, 'espaco', { id: it.id }), I.scrub('Espaço entre linhas', it, 'espaco', 1, {})))
      corpo.push(I.row('Cor', I.color(it, 'cor')))
      corpo.push(I.row('Cor da escolhida', I.color(it, 'corSel')))
      corpo.push(I.row('Cor da travada', I.color(it, 'corTrava')))
      corpo.push(I.row('Setas', I.select(it, 'setas', [['lados', T('► nos dois lados ◄')], ['esquerda', T('► só na esquerda')], ['nenhuma', T('Sem setas')]])))
      corpo.push(I.row('Alinhar', I.select(it, 'alinhar', [['center', T('Centro')], ['left', T('Esquerda')], ['right', T('Direita')]])))
      corpo.push(I.row('Negrito', I.toggle(it, 'negrito')))
      corpo.push(I.row('Sombra', I.toggle(it, 'sombra')))
      corpo.push(I.row('Cor da sombra', I.color(it, 'corSombra', null, true)))
      corpo.push(I.row('Contorno', I.color(it, 'contorno')))
      corpo.push(I.row('Grossura do contorno', I.num(it, 'grossura', { id: it.id, int: true })))
      corpo.push(I.row('Espaço entre letras', I.num(it, 'espLetra', { id: it.id }), I.scrub('Espaço entre letras', it, 'espLetra', 0.5, {})))
      corpo.push(I.row('Brilho (px)', I.num(it, 'brilho', { id: it.id }), I.scrub('Brilho (px)', it, 'brilho', 0.5, { min: 0 })))
      corpo.push(I.row('Cor do brilho', I.color(it, 'corBrilho', null, true)))
      corpo.push(h('div', { class: 'hint' }, T('No código, rune.menu("sel", 4) anda pelas opções com as setas e devolve "ok" no Enter. Travadas aceita uma lista de números, tipo 1 ou 1,3.')))
    } else if (it.tipo === 'icones') {
      corpo.push(I.row('Ícone', I.asset(it, 'img', 'image', re)))
      corpo.push(I.row('Ícone vazio', I.asset(it, 'vazio', 'image', re)))
      corpo.push(I.row('Quantos (variável)', I.text(it, 'valor', { ph: 'vidas', on: re })))
      corpo.push(I.row('Máximo', I.text(it, 'max', { ph: T('número ou variável'), on: re })))
      corpo.push(I.row('Espaço', I.num(it, 'espaco', { id: it.id }), I.scrub('Espaço', it, 'espaco', 1, {})))
      corpo.push(I.row('Escala', I.num(it, 'escala', { id: it.id }), I.scrub('Escala', it, 'escala', 0.05, {})))
      corpo.push(I.row('Direção', I.select(it, 'direcao', [['h', T('Deitado')], ['v', T('Em pé')]])))
      corpo.push(h('div', { class: 'hint' }, T('O ícone vazio aparece no lugar do que falta até o máximo (coração vazio, por exemplo).')))
    } else if (it.tipo === 'barra') {
      corpo.push(I.row('Valor (variável)', I.text(it, 'valor', { ph: 'vida', on: re })))
      corpo.push(I.row('Máximo', I.text(it, 'max', { ph: T('número ou variável'), on: re })))
      corpo.push(porVar('w') ? I.row(T('Largura') + ' (' + T('variável') + ')', I.text(it, 'w', { on: re })) : I.row('Largura', I.num(it, 'w', { id: it.id }), I.scrub('Largura', it, 'w', 1, {})))
      corpo.push(I.row('Altura', I.num(it, 'h', { id: it.id }), I.scrub('Altura', it, 'h', 1, {})))
      corpo.push(I.row('Cor', I.color(it, 'cor')))
      corpo.push(I.row('Cor de baixo', I.color(it, 'cor2', null, true)))
      corpo.push(I.row('Fundo', I.color(it, 'fundo', null, true)))
      corpo.push(I.row('Borda', I.color(it, 'borda', null, true)))
      corpo.push(I.row('Gomos', I.num(it, 'segmentos', { id: it.id, int: true })))
      corpo.push(I.row('Espaço entre gomos', I.num(it, 'gap', { id: it.id, int: true })))
      corpo.push(I.row('Cor do gomo vazio', I.color(it, 'vazio', null, true)))
      corpo.push(I.row('Enche pra', I.select(it, 'direcao', [['dir', T('Direita')], ['esq', T('Esquerda')], ['cima', T('Cima')]])))
      corpo.push(I.row('Desce suave', I.toggle(it, 'suave')))
      corpo.push(I.row('Imagem cheia', I.asset(it, 'imgCheia', 'image', re)))
      corpo.push(I.row('Imagem de fundo', I.asset(it, 'imgFundo', 'image', re)))
      corpo.push(I.row('Inclinação', I.num(it, 'incl', { id: it.id }), I.scrub('Inclinação', it, 'incl', 1, {})))
      corpo.push(I.row('Marcas', I.text(it, 'marcas', { ph: T('ex.: 0.5 ou fasesDoChefe'), on: re })))
      corpo.push(I.row('Cor das marcas', I.color(it, 'marcaCor', null, true)))
      corpo.push(h('div', { class: 'hint' }, T('Gomos divide a barra em pedaços, tipo P■■■ do poder. Cor de baixo faz um degradê. Cores aceitam transparência (#00000080).')))
    } else if (it.tipo === 'imagem') {
      corpo.push(I.row('Imagem', I.asset(it, 'img', 'image', re)))
      const cams = []
      for (const sc of ED.P.scenes) for (const e of sc.ents) if (e.c.vigia && !cams.includes(R.vigiaNome(e))) cams.push(R.vigiaNome(e))
      if (it.viva && !cams.includes(String(it.viva).replace(/^cam:/, ''))) cams.push(String(it.viva).replace(/^cam:/, ''))
      corpo.push(I.row('Vídeo ao vivo', I.select(it, 'viva', [['', T('Nenhum (usa a imagem)')]].concat(cams.map(n => ['cam:' + n, T('Câmera') + ': ' + n])), re)))
      corpo.push(I.row('Escala', I.num(it, 'escala', { id: it.id }), I.scrub('Escala', it, 'escala', 0.05, {})))
      if (it.viva) {
        corpo.push(I.row('Largura', I.num(it, 'w', { id: it.id }), I.scrub('Largura', it, 'w', 1, {})))
        corpo.push(I.row('Altura', I.num(it, 'h', { id: it.id }), I.scrub('Altura', it, 'h', 1, {})))
        corpo.push(h('div', { class: 'hint' }, T('Mostra o vídeo de uma Câmera de vigilância (Largura e Altura 0 usam o tamanho do vídeo vezes a Escala). Aqui no editor aparece um vídeo de teste; o de verdade aparece no jogo.')))
      }
    } else {
      corpo.push(I.row('Largura', I.num(it, 'w', { id: it.id }), I.scrub('Largura', it, 'w', 1, {})))
      corpo.push(I.row('Altura', I.num(it, 'h', { id: it.id }), I.scrub('Altura', it, 'h', 1, {})))
      corpo.push(I.row('Cor', I.color(it, 'cor')))
      corpo.push(I.row('Borda', I.color(it, 'borda', null, true)))
      corpo.push(I.row('Largura da borda', I.num(it, 'bordaLarg', { id: it.id, int: true, def: 1 })))
      corpo.push(I.row('Faixa da esquerda', I.color(it, 'bordaEsq', null, true)))
      corpo.push(I.row('Largura da faixa', I.num(it, 'bordaEsqLarg', { id: it.id, int: true, def: 3 })))
      corpo.push(I.row('Cantos redondos', I.num(it, 'raio', { id: it.id })))
    }
    box.append(I.sec('hud:tipo', T('Aparência'), 'pencil', '#8a4fd8', corpo))
    box.append(I.sec('hud:moldura', T('Moldura'), 'rect', '#b0702c', [
      I.row('Imagem da moldura', I.asset(it, 'moldura', 'image', re)),
      I.row('Canto (px)', I.num(it, 'mBorda', { id: it.id, int: true, def: 4 })),
      I.row('Afastar (px)', I.num(it, 'mPad', { id: it.id, int: true }), I.scrub('Afastar (px)', it, 'mPad', 1, { int: true })),
      I.row('Escala do canto', I.num(it, 'mEscala', { id: it.id, def: 1 })),
      I.row('Atrás da peça', I.toggle(it, 'mAtras')),
      h('div', { class: 'hint' }, T('Desenhe a moldura no Ateliê. Os cantos não esticam: só as bordas e o meio. Canto é o tamanho do canto na sua imagem.'))
    ]))
    const ir = this.irmaos(hd, it)
    box.append(h('div', { class: 'ibody colr', style: { flexWrap: 'wrap', gap: '6px' } },
      h('button', { class: 'bsm', disabled: ir.indexOf(it) === ir.length - 1, title: T('Desenha por cima das outras'), onclick: () => this.ordem(it, 1) }, ic('chev'), T('Pra frente')),
      h('button', { class: 'bsm', disabled: ir.indexOf(it) === 0, onclick: () => this.ordem(it, -1) }, ic('chev'), T('Pra trás')),
      h('button', { class: 'bsm', onclick: () => this.duplicar(it) }, ic('copy'), T('Duplicar')),
      h('button', { class: 'bsm danger', onclick: () => this.apagar(it) }, ic('trash'), T('Apagar'))))
  }
}
REFRESH.hud = () => {
  if (ED.tab !== 'hud' || !HUDED.pronto) return
  HUDED.renderBar()
  HUDED.renderLista()
}
async function fontePixel (a) {
  const im = await loadImg(a.frames[0])
  if (!im) return
  const W0 = im.naturalWidth
  const H0 = im.naturalHeight
  const campo = (v, min) => h('input', { class: 'in', type: 'number', min: min === undefined ? 0 : min, value: v })
  const letras = h('input', { class: 'in', spellcheck: 'false', value: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:!?-+/()' })
  const cw = campo(Math.max(1, Math.floor(W0 / 46)), 1)
  const ch = campo(H0, 1)
  const adv = campo(Math.max(1, Math.floor(W0 / 46)), 1)
  const esp = campo(4)
  const topo = campo(0)
  const alto = campo(H0, 1)
  const prev = h('canvas', { width: 360, height: 60, style: { width: '360px', height: '60px', background: '#0c0915', borderRadius: '6px', imageRendering: 'pixelated' } })
  const info = h('p', { class: 'hint' })
  const pf = () => ({ img: im, chars: letras.value, cw: Number(cw.value) || 1, ch: Number(ch.value) || 1, adv: Number(adv.value) || 1, espaco: Number(esp.value) || 0, topo: Number(topo.value) || 0, alto: Number(alto.value) || 1, tintas: {}, idx: null })
  const upd = () => {
    const f = pf()
    const cols = Math.max(1, Math.floor(W0 / f.cw))
    const linhas = Math.max(1, Math.floor(H0 / f.ch))
    info.textContent = `${Array.from(letras.value).length} ${T('letras')} · ${T('a imagem cabe')} ${cols} × ${linhas} ${T('quadradinhos de')} ${f.cw}×${f.ch}`
    const g = prev.getContext('2d')
    g.clearRect(0, 0, prev.width, prev.height)
    g.imageSmoothingEnabled = false
    const amostra = Array.from(letras.value).slice(0, 14).join('')
    R.pixelDesenha(g, f, amostra, 8, 8 + f.topo * 2, 2, '#ffffff')
  }
  for (const x of [letras, cw, ch, adv, esp, topo, alto]) x.oninput = upd
  upd()
  const par = (l, x) => h('label', { class: 'hint' }, T(l), x)
  const body = h('div', { style: { display: 'grid', gap: '10px' } }, par('Letras, na ordem da imagem', letras), h('div', { class: 'duo' }, par('Largura do quadradinho', cw), par('Altura do quadradinho', ch)), h('div', { class: 'duo' }, par('Avanço por letra', adv), par('Largura do espaço', esp)), h('div', { class: 'duo' }, par('Linhas acima da letra (acentos)', topo), par('Altura da letra', alto)), info, prev)
  const ok = await modal({ title: `${T('Fonte de pixel com')} “${a.name}”`, text: T('A imagem tem as letras em quadradinhos do mesmo tamanho, da esquerda pra direita e de cima pra baixo, na mesma ordem do campo Letras. Desenhe as letras em branco: a cor vem do texto.'), body, acts: [{ label: 'Cancelar', value: false }, { label: 'Criar fonte', value: true, kind: 'pri' }] })
  if (!ok) return
  const f = pf()
  mark()
  const fonte = { id: R.uid('a'), type: 'font', name: uniqueName(a.name + ' ' + T('(fonte)'), ED.P.assets.map(x => x.name)), pixel: { img: a.frames[0], chars: f.chars, cw: f.cw, ch: f.ch, adv: f.adv, espaco: f.espaco, topo: f.topo, alto: f.alto } }
  ED.P.assets.push(fonte)
  await ED.A.add(fonte)
  assetsChanged()
  touch()
  refresh('assets', 'insp')
  toast(`${T('Fonte de pixel')} “${fonte.name}” ${T('criada. Escolha ela num texto do HUD.')}`, 'ok', 5000)
}

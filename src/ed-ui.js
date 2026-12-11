const UI_EDIT_CSS = `
.rune-uied, .rune-uied * { pointer-events: auto !important }
.rune-uied .rune-show { display: revert !important; visibility: visible !important; opacity: 1 !important }
.rune-uied [contenteditable] { outline: 2px dashed #7ef3ff; outline-offset: 2px; cursor: text; -webkit-user-select: text; user-select: text }
.rune-uied a, .rune-uied button, .rune-uied input, .rune-uied select, .rune-uied textarea { cursor: default }
`
const UI_KINDS = {
  texto: ['Texto', 'text', 'T'],
  botao: ['Botão', 'btn', 'B'],
  painel: ['Painel', 'ui', 'P'],
  imagem: ['Imagem', 'image', 'I']
}
const UI_PROPS = [
  ['pos', 'Posição e tamanho', [['left', 'X', 'px'], ['top', 'Y', 'px'], ['width', 'Largura', 'px'], ['height', 'Altura', 'px'], ['z-index', 'Camada', 'int']]],
  ['txt', 'Texto', [['font-family', 'Fonte', 'font'], ['font-size', 'Tamanho', 'px'], ['font-weight', 'Peso', 'weight'], ['color', 'Cor', 'color'], ['text-align', 'Alinhar', 'align'], ['line-height', 'Altura da linha', 'num'], ['letter-spacing', 'Espaço entre letras', 'px'], ['text-transform', 'Maiúsculas', 'case'], ['text-shadow', 'Sombra do texto', 'tshadow']]],
  ['box', 'Fundo e borda', [['background', 'Fundo', 'bg'], ['border-width', 'Borda', 'px'], ['border-color', 'Cor da borda', 'color'], ['border-style', 'Estilo da borda', 'bstyle'], ['border-radius', 'Cantos', 'px'], ['padding', 'Espaço interno', 'px'], ['box-shadow', 'Sombra', 'shadow'], ['opacity', 'Opacidade', 'num']]],
  ['fx', 'Movimento', [['transform', 'Transformar', 'text'], ['transition', 'Transição', 'trans'], ['cursor', 'Cursor', 'cursor']]]
]
const UIED = {
  key: 'global',
  sel: null,
  tool: 'select',
  state: 'base',
  opened: new Set(),
  shown: new Set(),
  init () {
    const v = $('#vUI')
    this.bar = h('div', { class: 'vbar', id: 'uiBar' })
    this.tree = h('div', { class: 'ui-tree' })
    this.stage = h('div', { class: 'ui-stage', tabindex: '0' })
    this.frame = h('div', { class: 'ui-frame' })
    this.host = h('div', { class: 'ui-host' })
    this.over = h('div', { class: 'ui-over' })
    this.hov = h('div', { class: 'ui-hov' })
    this.selb = h('div', { class: 'ui-sel' })
    this.tag = h('div', { class: 'ui-tag' })
    this.frame.append(this.host)
    this.over.append(this.hov, this.selb, this.tag)
    this.stage.append(this.frame, this.over)
    this.info = h('div', { class: 'vhint ui-hint' })
    this.stage.append(this.info)
    v.append(this.bar, h('div', { class: 'ui-body' }, h('div', { class: 'ui-side' }, h('div', { class: 'ph' }, h('h2', null, 'Elementos'), h('button', { class: 'bsm', title: 'Criar elemento', onclick: ev => this.addMenu(ev.currentTarget) }, ic('plus'))), this.tree), this.stage))
    this.root = this.host.attachShadow({ mode: 'open' })
    this.st0 = document.createElement('style')
    this.st1 = document.createElement('style')
    this.st2 = document.createElement('style')
    this.box = document.createElement('div')
    this.box.className = 'rune-ui rune-editor rune-uied'
    this.cbox = document.createElement('div')
    this.cbox.className = 'rune-c'
    this.box.append(this.cbox)
    this.root.append(this.st0, this.st1, this.st2, this.box)
    this.st0.textContent = R.UI_CSS + UI_EDIT_CSS
    this.handles = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map(k => {
      const d = h('div', { class: 'ui-h ui-h-' + k })
      d.dataset.h = k
      this.selb.append(d)
      return d
    })
    const st = this.stage
    st.addEventListener('pointerdown', ev => this.down(ev))
    st.addEventListener('pointermove', ev => this.move(ev))
    st.addEventListener('pointerup', ev => this.up(ev))
    st.addEventListener('pointercancel', ev => this.up(ev))
    st.addEventListener('dblclick', ev => this.dbl(ev))
    st.addEventListener('contextmenu', ev => {
      ev.preventDefault()
      const el = this.pick(ev)
      if (el) this.select(el)
      this.ctx({ x: ev.clientX, y: ev.clientY })
    })
    this.root.addEventListener('click', ev => {
      if (!ev.target.isContentEditable) ev.preventDefault()
    }, true)
    this.root.addEventListener('submit', ev => ev.preventDefault(), true)
    new ResizeObserver(() => this.fit()).observe(st)
    this.renderBar()
  },
  docs () {
    const list = [{ key: 'global', name: 'Interface global (todas as cenas)' }]
    for (const e of scene().ents) if (e.c.html) list.push({ key: e.id, name: 'Objeto: ' + e.name })
    return list
  },
  doc () {
    const P = ED.P
    const e = this.key !== 'global' ? ent(this.key) : null
    if (!e || !e.c.html) {
      this.key = 'global'
      return { key: 'global', name: 'Interface global', get html () { return P.html || '' }, set html (v) { P.html = v } }
    }
    return { key: e.id, e, name: e.name, get html () { return e.c.html.html || '' }, set html (v) { e.c.html.html = v } }
  },
  sheet () {
    const P = ED.P
    if (this.key !== 'global') {
      const e = ent(this.key)
      return { get css () { return e.c.html.css || '' }, set css (v) { e.c.html.css = v } }
    }
    if (!Array.isArray(P.estilos)) P.estilos = []
    let s = P.estilos.find(x => x.visual)
    return {
      get css () { return s ? s.css || '' : '' },
      set css (v) {
        if (!s) {
          s = { id: R.uid('k'), name: 'Interface visual', visual: true, css: '' }
          P.estilos.push(s)
        }
        s.css = v
      }
    }
  },
  show () {
    if (!this.root) this.init()
    if (!ED.P) return
    this.load()
  },
  prevCss (css) {
    return String(css || '').replace(/:hover\b/g, ':is(:hover, .rune-hov)').replace(/:active\b/g, ':is(:active, .rune-act)')
  },
  paintCss () {
    const P = ED.P
    this.st1.textContent = this.prevCss(R.uiCss(P))
    this.st2.textContent = this.key === 'global' ? '' : this.prevCss(this.sheet().css)
  },
  load () {
    if (!this.root || !ED.P) return
    const keep = this.sel ? this.pathOf(this.sel) : null
    const d = this.doc()
    this.paintCss()
    const tpl = document.createElement('template')
    tpl.innerHTML = d.html
    this.cbox.innerHTML = ''
    this.cbox.append(tpl.content)
    this.inl = new WeakSet()
    for (const el of this.cbox.querySelectorAll('[style]')) this.inl.add(el)
    this.imgs()
    for (const p of this.shown) {
      const el = this.byPath(p)
      if (el) el.classList.add('rune-show')
    }
    this.box.dataset.cena = scene().name
    this.sel = keep ? this.byPath(keep) : null
    this.renderBar()
    this.fit()
    this.renderTree()
    this.drawSel()
    if (ED.tab === 'ui') INSP.render()
  },
  imgs () {
    for (const el of this.cbox.querySelectorAll('[data-img]')) {
      const a = ED.P.assets.find(x => x.type === 'image' && (x.name === el.dataset.img || x.id === el.dataset.img))
      const src = a && a.frames ? a.frames[0] : ''
      if (el.tagName === 'IMG') el.src = src
      else el.style.backgroundImage = src ? `url("${src}")` : ''
    }
  },
  serialize () {
    const c = this.cbox.cloneNode(true)
    for (const el of c.querySelectorAll('.rune-show, .rune-hov, .rune-act')) {
      el.classList.remove('rune-show', 'rune-hov', 'rune-act')
      if (!el.getAttribute('class')) el.removeAttribute('class')
    }
    for (const el of c.querySelectorAll('[contenteditable]')) el.removeAttribute('contenteditable')
    for (const el of c.querySelectorAll('[data-img]')) {
      if (el.tagName === 'IMG') el.removeAttribute('src')
      else el.style.removeProperty('background-image')
      if (el.getAttribute('style') === '') el.removeAttribute('style')
    }
    return c.innerHTML
  },
  commit (noMark) {
    if (!noMark) mark()
    this.doc().html = this.serialize()
    touch()
    VIEW.htmlDirty = true
    this.renderTree()
    this.drawSel()
  },
  fit () {
    if (!this.stage || !ED.P) return
    const r = this.stage.getBoundingClientRect()
    const W = ED.P.w
    const H = ED.P.h
    const k = Math.max(0.05, Math.min((r.width - 48) / W, (r.height - 48) / H))
    this.k = k
    const x = Math.round((r.width - W * k) / 2)
    const y = Math.round((r.height - H * k) / 2)
    Object.assign(this.frame.style, { left: x + 'px', top: y + 'px', width: W * k + 'px', height: H * k + 'px', background: scene().mode === '3d' ? '#1b1633' : scene().bg || '#120e1c' })
    Object.assign(this.box.style, { width: W + 'px', height: H + 'px', transform: `scale(${k})` })
    this.drawSel()
  },
  pathOf (el) {
    const p = []
    let n = el
    while (n && n !== this.cbox) {
      const par = n.parentElement
      if (!par) return null
      p.unshift(Array.prototype.indexOf.call(par.children, n))
      n = par
    }
    return n === this.cbox ? p.join('/') : null
  },
  byPath (p) {
    if (p === null || p === undefined) return null
    let n = this.cbox
    for (const i of String(p).split('/').filter(x => x !== '')) {
      n = n.children[Number(i)]
      if (!n) return null
    }
    return n === this.cbox ? null : n
  },
  pick (ev) {
    const path = ev.composedPath ? ev.composedPath() : []
    for (const n of path) {
      if (n === this.cbox || n === this.box) return null
      if (n.nodeType === 1 && this.cbox.contains(n) && n !== this.cbox) return n
    }
    return null
  },
  rectOf (el) {
    const s = this.stage.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height }
  },
  drawSel () {
    if (!this.selb) return
    const el = this.sel && this.sel.isConnected ? this.sel : null
    this.selb.hidden = !el
    this.tag.hidden = !el
    if (!el) return
    const r = this.rectOf(el)
    Object.assign(this.selb.style, { left: r.x + 'px', top: r.y + 'px', width: Math.max(1, r.w) + 'px', height: Math.max(1, r.h) + 'px' })
    this.tag.textContent = this.label(el) + `  ${Math.round(el.offsetWidth)}×${Math.round(el.offsetHeight)}`
    Object.assign(this.tag.style, { left: r.x + 'px', top: Math.max(0, r.y - 22) + 'px' })
  },
  label (el) {
    const t = el.tagName.toLowerCase()
    if (el.id) return t + '#' + el.id
    const c = (el.getAttribute('class') || '').split(/\s+/).filter(x => x && !x.startsWith('rune-'))[0]
    return c ? t + '.' + c : t
  },
  text (el) {
    const own = Array.from(el.childNodes).filter(n => n.nodeType === 3).map(n => n.textContent).join(' ').replace(/\s+/g, ' ').trim()
    return own.length > 28 ? own.slice(0, 26) + '…' : own
  },
  isText (el) {
    return !!el && el.children.length === 0 && !['IMG', 'INPUT', 'SELECT', 'TEXTAREA', 'CANVAS', 'VIDEO', 'SVG', 'svg', 'IFRAME', 'HR', 'BR'].includes(el.tagName)
  },
  hidden (el) {
    if (el.classList.contains('rune-show')) return false
    const cs = getComputedStyle(el)
    return cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0
  },
  select (el) {
    if (this.editing && this.editing !== el) this.endEdit(true)
    for (const x of this.cbox.querySelectorAll('.rune-hov, .rune-act')) x.classList.remove('rune-hov', 'rune-act')
    this.sel = el
    if (el && this.state === 'hover') el.classList.add('rune-hov')
    if (el && this.state === 'active') el.classList.add('rune-act')
    if (el) {
      let p = el.parentElement
      while (p && p !== this.cbox) {
        this.opened.add(this.pathOf(p))
        p = p.parentElement
      }
    }
    this.drawSel()
    this.renderTree()
    INSP.render()
  },
  renderBar () {
    const b = this.bar
    if (!b) return
    b.innerHTML = ''
    const ds = this.docs()
    const sel = h('select', { class: 'in', style: { width: 'auto', maxWidth: '260px' }, title: 'Qual interface editar' }, ds.map(d => h('option', { value: d.key, selected: d.key === this.key }, d.name)))
    sel.onchange = () => {
      this.key = sel.value
      this.sel = null
      this.shown.clear()
      this.opened.clear()
      this.load()
    }
    b.append(sel, h('i', { class: 'sep' }))
    const tool = (id, icon, label, key) => h('button', { class: 'bsm' + (this.tool === id ? ' on' : ''), 'data-uitool': id, title: `${label} (${key})`, onclick: () => this.setTool(id) }, ic(icon), h('span', null, label))
    b.append(tool('select', 'cursor', 'Selecionar', 'V'))
    for (const [k, v] of Object.entries(UI_KINDS)) b.append(tool(k, v[1], v[0], v[2]))
    b.append(h('i', { class: 'sep' }))
    const seg = h('div', { class: 'seg', title: 'Estado que você está editando' })
    for (const [k, l] of [['base', 'Normal'], ['hover', 'Mouse em cima'], ['active', 'Apertado']]) {
      seg.append(h('button', { class: 'bsm' + (this.state === k ? ' on' : ''), onclick: () => this.setState(k) }, l))
    }
    b.append(seg)
    b.append(h('i', { class: 'grow' }))
    b.append(h('button', { class: 'bsm', title: 'Ver o HTML e o CSS gerados', onclick: () => this.showCode() }, ic('code'), h('span', null, 'Ver código')))
    b.append(h('i', { class: 'sep' }))
    b.append(h('button', { class: 'bsm', 'data-undo': '', title: 'Desfazer (Ctrl+Z)', onclick: undo }, ic('undo')))
    b.append(h('button', { class: 'bsm', 'data-redo': '', title: 'Refazer (Ctrl+Y)', onclick: redo }, ic('redo')))
    updUndo()
    this.hint()
  },
  hint () {
    if (!this.info) return
    this.info.textContent = this.tool === 'select' ? T('Clique pra escolher · arraste pra mover · quadradinhos mudam o tamanho · dois cliques editam o texto') : T('Clique na tela onde o elemento vai ficar (Esc cancela)')
  },
  setTool (t) {
    this.tool = t
    for (const x of $$('#uiBar [data-uitool]')) x.classList.toggle('on', x.dataset.uitool === t)
    this.stage.style.cursor = t === 'select' ? '' : 'crosshair'
    this.hint()
  },
  setState (s) {
    this.state = s
    this.renderBar()
    this.select(this.sel)
  },
  renderTree () {
    const t = this.tree
    if (!t) return
    const keep = t.scrollTop
    t.innerHTML = ''
    const walk = (el, depth) => {
      for (const c of Array.from(el.children)) {
        if (['STYLE', 'SCRIPT', 'BR', 'TEMPLATE', 'AUDIO', 'SOURCE', 'TRACK', 'LINK', 'META', 'NOSCRIPT'].includes(c.tagName)) continue
        if (c.classList.contains('rune-page') || c.classList.contains('rune-body')) {
          walk(c, depth)
          continue
        }
        const p = this.pathOf(c)
        const kids = Array.from(c.children).some(x => !['STYLE', 'SCRIPT', 'BR', 'TEMPLATE', 'AUDIO', 'SOURCE', 'TRACK', 'LINK', 'META', 'NOSCRIPT'].includes(x.tagName))
        const open = this.opened.has(p) || depth < 1
        const hid = this.hidden(c)
        const row = h('div', { class: 'ui-row' + (c === this.sel ? ' on' : '') + (hid ? ' hid' : ''), style: { paddingLeft: 6 + depth * 14 + 'px' } })
        const car = h('button', { class: 'car' + (kids ? '' : ' none') }, kids ? (open ? '▾' : '▸') : '')
        car.onclick = ev => {
          ev.stopPropagation()
          if (open && depth >= 1) this.opened.delete(p)
          else if (open) this.opened.add('x' + p)
          else this.opened.add(p)
          if (depth < 1 && open) this.opened.delete(p)
          this.renderTree()
        }
        const tx = this.text(c)
        row.append(car, ic(c.tagName === 'BUTTON' || c.dataset.acao !== undefined ? 'btn' : c.tagName === 'IMG' ? 'image' : this.isText(c) && c.textContent.trim() ? 'text' : 'ui'), h('span', { class: 'nm' }, this.label(c)))
        if (tx) row.append(h('span', { class: 'tx' }, tx))
        if (hid || c.classList.contains('rune-show')) {
          const eye = h('button', { class: 'eye', title: c.classList.contains('rune-show') ? 'Esconder de novo (só no editor)' : 'Mostrar enquanto edito (o jogo continua igual)' }, ic(c.classList.contains('rune-show') ? 'eye' : 'eyeoff'))
          eye.onclick = ev => {
            ev.stopPropagation()
            c.classList.toggle('rune-show')
            if (c.classList.contains('rune-show')) this.shown.add(p)
            else this.shown.delete(p)
            this.renderTree()
            this.drawSel()
          }
          row.append(eye)
        }
        row.onclick = () => this.select(c)
        row.oncontextmenu = ev => {
          ev.preventDefault()
          this.select(c)
          this.ctx({ x: ev.clientX, y: ev.clientY })
        }
        t.append(row)
        if (kids && open && !(depth < 1 && this.opened.has('x' + p))) walk(c, depth + 1)
      }
    }
    walk(this.cbox, 0)
    if (!t.children.length) t.append(h('div', { class: 'hint', style: { padding: '12px' } }, 'Nada aqui ainda. Escolha Texto, Botão, Painel ou Imagem lá em cima e clique na tela.'))
    t.scrollTop = keep
  },
  gamePos (ev) {
    const r = this.frame.getBoundingClientRect()
    return [(ev.clientX - r.left) / this.k, (ev.clientY - r.top) / this.k]
  },
  down (ev) {
    if (ev.button !== 0 || !ED.P) return
    if (this.editing) {
      const inside = ev.composedPath().includes(this.editing)
      if (inside) return
      this.endEdit(true)
    }
    this.stage.focus({ preventScroll: true })
    const hk = ev.target && ev.target.dataset ? ev.target.dataset.h : null
    if (hk && this.sel) {
      this.stage.setPointerCapture(ev.pointerId)
      this.drag = { mode: 'size', h: hk, sx: ev.clientX, sy: ev.clientY, g: this.geom(this.sel), moved: false }
      return
    }
    if (this.tool !== 'select') {
      this.create(this.tool, this.gamePos(ev), this.pick(ev))
      this.setTool('select')
      return
    }
    const el = this.pick(ev)
    if (el !== this.sel) this.select(el)
    if (!el) return
    this.stage.setPointerCapture(ev.pointerId)
    this.drag = { mode: 'move', sx: ev.clientX, sy: ev.clientY, g: this.geom(el), moved: false }
  },
  geom (el) {
    const cs = getComputedStyle(el)
    const pos = cs.position
    const abs = pos === 'absolute' || pos === 'fixed'
    const num = v => {
      const n = parseFloat(v)
      return Number.isFinite(n) ? n : 0
    }
    return { abs, pos, left: abs ? (cs.left === 'auto' ? el.offsetLeft : num(cs.left)) : num(cs.left), top: abs ? (cs.top === 'auto' ? el.offsetTop : num(cs.top)) : num(cs.top), w: el.offsetWidth, h: el.offsetHeight, tf: cs.transform }
  },
  move (ev) {
    const D = this.drag
    if (!D) {
      const el = this.tool === 'select' ? this.pick(ev) : null
      if (el && el !== this.sel) {
        const r = this.rectOf(el)
        Object.assign(this.hov.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' })
        this.hov.hidden = false
      } else this.hov.hidden = true
      return
    }
    const dx = (ev.clientX - D.sx) / this.k
    const dy = (ev.clientY - D.sy) / this.k
    if (!D.moved && Math.hypot(ev.clientX - D.sx, ev.clientY - D.sy) < 3) return
    D.moved = true
    const el = this.sel
    const snap = v => ev.ctrlKey ? Math.round(v / 8) * 8 : Math.round(v)
    const g = D.g
    if (D.mode === 'move') {
      let nx = g.left + dx
      let ny = g.top + dy
      if (ev.shiftKey) {
        if (Math.abs(dx) > Math.abs(dy)) ny = g.top
        else nx = g.left
      }
      const W = ED.P.w
      const H = ED.P.h
      if (g.abs && el.parentElement === this.cbox && g.tf === 'none') {
        if (Math.abs(nx + g.w / 2 - W / 2) < 6 / this.k) nx = W / 2 - g.w / 2
        if (Math.abs(ny + g.h / 2 - H / 2) < 6 / this.k) ny = H / 2 - g.h / 2
      }
      if (!g.abs) el.style.position = 'relative'
      el.style.left = snap(nx) + 'px'
      el.style.top = snap(ny) + 'px'
    } else {
      const k = D.h
      let x = g.left
      let y = g.top
      let w = g.w
      let hh = g.h
      if (k.includes('e')) w = g.w + dx
      if (k.includes('s')) hh = g.h + dy
      if (k.includes('w')) {
        w = g.w - dx
        x = g.left + dx
      }
      if (k.includes('n')) {
        hh = g.h - dy
        y = g.top + dy
      }
      if (ev.shiftKey && g.h > 0) {
        const ar = g.w / g.h
        if (k === 'n' || k === 's') w = hh * ar
        else hh = w / ar
      }
      w = Math.max(4, snap(w))
      hh = Math.max(4, snap(hh))
      el.style.width = w + 'px'
      el.style.height = hh + 'px'
      if (k.includes('w') || k.includes('n')) {
        if (!g.abs) el.style.position = 'relative'
        if (k.includes('w')) el.style.left = snap(x) + 'px'
        if (k.includes('n')) el.style.top = snap(y) + 'px'
      }
    }
    this.drawSel()
  },
  up () {
    const D = this.drag
    this.drag = null
    if (!D || !D.moved || !this.sel) return
    const el = this.sel
    const props = {}
    for (const p of ['position', 'left', 'top', 'width', 'height']) {
      const v = el.style.getPropertyValue(p)
      if (v) props[p] = v
    }
    this.apply(el, props, 'base', true)
  },
  idOf (el, base) {
    if (el.id) return el.id
    const root = (base || (el.tagName === 'BUTTON' ? 'botao' : this.isText(el) ? 'texto' : el.tagName.toLowerCase())).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'el'
    let n = 1
    while (this.cbox.querySelector('#' + CSS.escape(root + '-' + n))) n++
    el.id = root + '-' + n
    return el.id
  },
  blocks (css) {
    const out = {}
    const re = /\/\* rune:([\w-]+) \*\/\n?([\s\S]*?)\/\* \/rune:\1 \*\/\n?/g
    for (const m of String(css || '').matchAll(re)) {
      const b = { base: {}, hover: {}, active: {} }
      for (const r of m[2].matchAll(/#([\w-]+)(:hover|:active)?\s*\{([^}]*)\}/g)) Object.assign(b[r[2] ? r[2].slice(1) : 'base'], this.decls(r[3]))
      out[m[1]] = b
    }
    return out
  },
  decls (txt) {
    const out = {}
    let cur = ''
    let depth = 0
    let q = ''
    const push = () => {
      const i = cur.indexOf(':')
      if (i > 0) {
        const k = cur.slice(0, i).trim().toLowerCase()
        const v = cur.slice(i + 1).trim()
        if (k && v) out[k] = v
      }
      cur = ''
    }
    for (const ch of String(txt)) {
      if (q) {
        if (ch === q) q = ''
        cur += ch
      } else if (ch === '"' || ch === "'") {
        q = ch
        cur += ch
      } else if (ch === '(') {
        depth++
        cur += ch
      } else if (ch === ')') {
        depth = Math.max(0, depth - 1)
        cur += ch
      } else if (ch === ';' && depth === 0) push()
      else cur += ch
    }
    push()
    return out
  },
  blockText (id, b) {
    const rule = (sel, o) => {
      const ks = Object.keys(o).filter(k => o[k] !== '' && o[k] !== null && o[k] !== undefined)
      return ks.length ? `${sel} {\n${ks.map(k => `  ${k}: ${o[k]};`).join('\n')}\n}\n` : ''
    }
    const body = rule('#' + id, b.base) + rule('#' + id + ':hover', b.hover) + rule('#' + id + ':active', b.active)
    return body ? `/* rune:${id} */\n${body}/* /rune:${id} */\n` : ''
  },
  writeBlock (id, b) {
    const sh = this.sheet()
    const css = sh.css
    const re = new RegExp(`/\\* rune:${id} \\*/\\n?[\\s\\S]*?/\\* /rune:${id} \\*/\\n?`)
    const txt = this.blockText(id, b)
    sh.css = re.test(css) ? css.replace(re, txt) : (css && !css.endsWith('\n') ? css + '\n' : css) + txt
  },
  model (el) {
    if (!el || !el.id) return { base: {}, hover: {}, active: {} }
    return this.blocks(this.sheet().css)[el.id] || { base: {}, hover: {}, active: {} }
  },
  inline (el) {
    return this.inl && this.inl.has(el)
  },
  apply (el, props, state, live) {
    const st = state || this.state
    const useInline = st === 'base' && this.inline(el)
    if (!live) mark()
    else mark()
    if (useInline) {
      for (const [k, v] of Object.entries(props)) {
        if (v === '' || v === null) el.style.removeProperty(k)
        else el.style.setProperty(k, v)
      }
      this.doc().html = this.serialize()
    } else {
      const id = this.idOf(el)
      const b = this.model(el)
      for (const [k, v] of Object.entries(props)) {
        if (v === '' || v === null) delete b[st][k]
        else b[st][k] = v
        el.style.removeProperty(k)
      }
      if (!this.inline(el) && el.getAttribute('style') === '') el.removeAttribute('style')
      this.writeBlock(id, b)
      this.doc().html = this.serialize()
      this.paintCss()
    }
    touch()
    VIEW.htmlDirty = true
    this.renderTree()
    this.drawSel()
    INSP.render()
  },
  create (kind, at, inside) {
    const doc = document
    let par = this.cbox
    let x = at[0]
    let y = at[1]
    const panel = inside && inside.closest ? inside.closest('.r-painel') : null
    if (panel && this.cbox.contains(panel)) {
      par = panel
      const r = panel.getBoundingClientRect()
      const f = this.frame.getBoundingClientRect()
      x -= (r.left - f.left) / this.k
      y -= (r.top - f.top) / this.k
    }
    let el
    const base = { position: 'absolute' }
    let hover = {}
    let active = {}
    if (kind === 'texto') {
      el = doc.createElement('div')
      el.className = 'r-texto'
      el.textContent = T('Texto novo')
      Object.assign(base, { left: Math.round(x) + 'px', top: Math.round(y - 22) + 'px', color: '#ffffff', 'font-size': '36px', 'font-weight': '700', 'white-space': 'nowrap', 'text-shadow': '0 3px 0 #05030a' })
    } else if (kind === 'botao') {
      el = doc.createElement('button')
      el.className = 'r-botao'
      el.textContent = T('Jogar')
      Object.assign(base, { left: Math.round(x - 120) + 'px', top: Math.round(y - 34) + 'px', width: '240px', height: '68px', display: 'flex', 'align-items': 'center', 'justify-content': 'center', background: '#7a3cff', color: '#ffffff', border: '0', 'border-radius': '16px', font: '700 26px system-ui, sans-serif', cursor: 'pointer', 'box-shadow': '0 6px 0 #4a1fa0', transition: 'transform .15s, background .15s, box-shadow .15s' })
      hover = { background: '#9257ff', transform: 'translateY(-2px) scale(1.04)' }
      active = { transform: 'translateY(4px)', 'box-shadow': '0 2px 0 #4a1fa0' }
    } else if (kind === 'painel') {
      el = doc.createElement('div')
      el.className = 'r-painel'
      Object.assign(base, { left: Math.round(x - 210) + 'px', top: Math.round(y - 150) + 'px', width: '420px', height: '300px', background: 'rgba(16, 10, 32, 0.88)', border: '2px solid #7a3cff', 'border-radius': '20px', 'box-shadow': '0 18px 50px rgba(0, 0, 0, 0.45)' })
    } else {
      const imgs = ED.P.assets.filter(a => a.type === 'image')
      el = doc.createElement('img')
      el.className = 'r-imagem'
      el.alt = ''
      if (imgs[0]) el.dataset.img = imgs[0].name
      Object.assign(base, { left: Math.round(x - 80) + 'px', top: Math.round(y - 80) + 'px', width: '160px', height: 'auto' })
      if (!imgs.length) toast(T('Importe uma imagem nos Recursos e escolha ela no Inspetor.'), 'ok', 4500)
    }
    par.append(el)
    const id = this.idOf(el, kind)
    if (kind === 'botao') el.dataset.acao = id
    mark()
    this.writeBlock(id, { base, hover, active })
    this.paintCss()
    this.imgs()
    this.commit(true)
    this.select(el)
    if (kind === 'texto' || kind === 'botao') setTimeout(() => this.editText(el), 30)
  },
  dbl (ev) {
    const el = this.pick(ev)
    if (el && this.isText(el)) this.editText(el)
  },
  editText (el) {
    if (!this.isText(el)) return
    this.select(el)
    this.editing = el
    this.oldText = el.textContent
    el.setAttribute('contenteditable', 'plaintext-only')
    el.focus()
    const r = document.createRange()
    r.selectNodeContents(el)
    const s = this.root.getSelection ? this.root.getSelection() : window.getSelection()
    if (s) {
      s.removeAllRanges()
      s.addRange(r)
    }
    el.onkeydown = ev => {
      ev.stopPropagation()
      if (ev.key === 'Enter' && !ev.shiftKey) {
        ev.preventDefault()
        this.endEdit(true)
      } else if (ev.key === 'Escape') {
        ev.preventDefault()
        this.endEdit(false)
      }
    }
    el.onblur = () => {
      if (this.editing === el) this.endEdit(true)
    }
  },
  endEdit (save) {
    const el = this.editing
    if (!el) return
    this.editing = null
    el.removeAttribute('contenteditable')
    el.onkeydown = null
    el.onblur = null
    if (!save) el.textContent = this.oldText
    else if (el.textContent !== this.oldText) this.commit()
    this.drawSel()
    INSP.render()
  },
  remove () {
    const el = this.sel
    if (!el) return
    mark()
    const id = el.id
    el.remove()
    if (id) {
      const b = this.blocks(this.sheet().css)[id]
      if (b) this.writeBlock(id, { base: {}, hover: {}, active: {} })
    }
    this.sel = null
    this.paintCss()
    this.commit(true)
    INSP.render()
  },
  duplicate () {
    const el = this.sel
    if (!el) return
    const c = el.cloneNode(true)
    c.classList.remove('rune-hov', 'rune-act')
    c.removeAttribute('id')
    for (const x of c.querySelectorAll('[id]')) x.removeAttribute('id')
    el.after(c)
    mark()
    if (el.id) {
      const b = JSON.parse(JSON.stringify(this.model(el)))
      const id = this.idOf(c, el.id.replace(/-\d+$/, ''))
      for (const k of ['left', 'top']) {
        const n = parseFloat(b.base[k])
        if (Number.isFinite(n)) b.base[k] = n + 24 + 'px'
      }
      if (c.dataset.acao !== undefined) c.dataset.acao = id
      this.writeBlock(id, b)
      this.paintCss()
    }
    this.imgs()
    this.commit(true)
    this.select(c)
  },
  order (dir) {
    const el = this.sel
    if (!el) return
    if (dir < 0 && el.previousElementSibling) el.previousElementSibling.before(el)
    else if (dir > 0 && el.nextElementSibling) el.nextElementSibling.after(el)
    else return
    this.commit()
  },
  nudge (dx, dy) {
    const el = this.sel
    if (!el) return
    const g = this.geom(el)
    const p = { left: Math.round(g.left + dx) + 'px', top: Math.round(g.top + dy) + 'px' }
    if (!g.abs) p.position = 'relative'
    this.apply(el, p, 'base')
  },
  ctx (at) {
    const el = this.sel
    const items = [{ head: el ? this.label(el) : T('Interface') }]
    if (el) {
      if (this.isText(el)) items.push({ label: 'Editar texto', icon: 'text', kbd: 'Enter', act: () => this.editText(el) })
      items.push({ label: 'Duplicar', icon: 'copy', kbd: 'Ctrl+D', act: () => this.duplicate() })
      items.push({ label: 'Subir na lista (fica atrás)', icon: 'chev', act: () => this.order(-1) })
      items.push({ label: 'Descer na lista (fica na frente)', icon: 'chev', act: () => this.order(1) })
      if (el.parentElement && el.parentElement !== this.cbox) items.push({ label: 'Selecionar o pai', icon: 'focus', act: () => this.select(el.parentElement) })
      items.push({ label: 'Apagar', icon: 'trash', kbd: 'Del', act: () => this.remove() })
      items.push('-')
    }
    items.push(...Object.entries(UI_KINDS).map(([k, v]) => ({ label: T('Criar') + ' ' + T(v[0]).toLowerCase(), icon: v[1], act: () => this.create(k, [ED.P.w / 2, ED.P.h / 2], el) })))
    menu(at, items)
  },
  addMenu (at) {
    menu(at, Object.entries(UI_KINDS).map(([k, v]) => ({ label: v[0], icon: v[1], kbd: v[2], act: () => this.setTool(k) })))
  },
  onKey (ev) {
    const k = ev.key
    const lk = k.length === 1 ? k.toLowerCase() : k
    const mod = ev.ctrlKey || ev.metaKey
    if (this.editing) return
    if (k === 'Delete' || k === 'Backspace') {
      ev.preventDefault()
      this.remove()
    } else if (mod && lk === 'd') {
      ev.preventDefault()
      this.duplicate()
    } else if (k === 'Enter' && this.sel) {
      ev.preventDefault()
      this.editText(this.sel)
    } else if (k === 'Escape') {
      if (this.tool !== 'select') this.setTool('select')
      else this.select(null)
    } else if (!mod && lk === 'v') this.setTool('select')
    else if (!mod && lk === 't') this.setTool('texto')
    else if (!mod && lk === 'b') this.setTool('botao')
    else if (!mod && lk === 'p') this.setTool('painel')
    else if (!mod && lk === 'i') this.setTool('imagem')
    else if (k.startsWith('Arrow') && this.sel) {
      ev.preventDefault()
      const st = ev.shiftKey ? 10 : 1
      this.nudge(k === 'ArrowLeft' ? -st : k === 'ArrowRight' ? st : 0, k === 'ArrowUp' ? -st : k === 'ArrowDown' ? st : 0)
    }
  },
  showCode () {
    const el = this.sel
    const id = el && el.id
    const b = id ? this.blocks(this.sheet().css)[id] : null
    const html = el ? el.outerHTML.replace(/\s?class="(?:rune-[\w-]+\s?)+"/g, '').replace(/ contenteditable="[^"]*"/g, '') : this.serialize()
    const css = b ? this.blockText(id, b) : this.sheet().css
    const pre = (t, v) => h('div', { class: 'f wide' }, h('label', null, t), h('pre', { class: 'ui-code' }, v || '—'))
    modal({ title: el ? T('Código de') + ' ' + this.label(el) : T('Código da interface'), wide: true, body: h('div', null, pre('HTML', html), pre('CSS', css)), acts: [{ label: 'Abrir no editor de código', value: 'code' }, { label: 'Fechar', value: null, kind: 'pri' }] }).then(v => {
      if (v !== 'code') return
      if (this.key === 'global') CODE.open({ k: 'ghtml' })
      else CODE.open({ k: 'html', id: this.key })
    })
  },
  inspector (box) {
    $('#inspTitle').textContent = 'Interface'
    const el = this.sel && this.sel.isConnected ? this.sel : null
    if (!el) {
      box.append(h('div', { class: 'ibody' }, h('div', { class: 'hint' }, 'Escolha um elemento na tela ou na lista, ou crie um novo com as ferramentas lá em cima (T texto, B botão, P painel, I imagem).'),
        h('div', { class: 'colr', style: { flexWrap: 'wrap', gap: '6px', marginTop: '8px' } }, Object.entries(UI_KINDS).map(([k, v]) => h('button', { class: 'bsm', onclick: () => this.setTool(k) }, ic(v[1]), h('span', null, v[0]))))))
      return
    }
    const md = this.model(el)
    const st = this.state
    const cs = getComputedStyle(el)
    const valOf = p => {
      if (st === 'base' && this.inline(el)) return el.style.getPropertyValue(p)
      return md[st][p] || ''
    }
    const set = (p, v) => this.apply(el, { [p]: v })
    const top = []
    const idIn = h('input', { class: 'in', value: el.id || '', spellcheck: 'false', placeholder: T('sem id') })
    idIn.onchange = () => this.rename(el, idIn.value)
    top.push(INSP.row('Elemento', h('div', { class: 'colr' }, h('code', null, el.tagName.toLowerCase()), idIn)))
    if (this.isText(el)) {
      const ta = h('textarea', { class: 'ta', rows: 2, spellcheck: 'false', value: el.textContent })
      ta.onchange = () => {
        el.textContent = ta.value
        this.commit()
      }
      top.push(h('div', { class: 'f wide' }, h('label', null, 'Texto'), ta))
    }
    if (el.tagName === 'IMG' || el.dataset.img !== undefined) {
      const opts = [['', '— nenhuma —']].concat(ED.P.assets.filter(a => a.type === 'image').map(a => [a.name, a.name]))
      const s = h('select', { class: 'in' }, opts.map(([v, l]) => h('option', { value: v, selected: (el.dataset.img || '') === v }, l)))
      s.onchange = () => {
        if (s.value) el.dataset.img = s.value
        else delete el.dataset.img
        this.imgs()
        this.commit()
      }
      top.push(INSP.row('Imagem', s))
    }
    const ac = h('input', { class: 'in', value: el.dataset.acao || '', spellcheck: 'false', placeholder: T('ex.: jogar, opcoes, sair') })
    ac.onchange = () => {
      if (ac.value.trim()) el.dataset.acao = ac.value.trim()
      else delete el.dataset.acao
      this.commit()
    }
    top.push(INSP.row('Ação ao clicar', ac))
    top.push(h('div', { class: 'hint' }, 'No código: aoAcaoDoJogo(nome) num módulo ou aoAcao(e, nome) no script de um objeto. Nas Runas: “Ao Clicar em Ação”.'))
    const hid = el.hasAttribute('hidden')
    top.push(INSP.row('Escondido', h('div', { class: 'colr' }, (() => {
      const t = h('input', { type: 'checkbox', class: 'tg', checked: hid })
      t.onchange = () => {
        if (t.checked) el.setAttribute('hidden', '')
        else el.removeAttribute('hidden')
        this.commit()
      }
      return t
    })(), h('span', { class: 'hint' }, 'o jogo mostra com código'))))
    const tools = h('div', { class: 'colr', style: { flexWrap: 'wrap', gap: '6px' } },
      h('button', { class: 'bsm', title: 'Centralizar na tela (horizontal)', onclick: () => this.center('x') }, ic('move'), h('span', null, 'Centro ↔')),
      h('button', { class: 'bsm', title: 'Centralizar na tela (vertical)', onclick: () => this.center('y') }, ic('move'), h('span', null, 'Centro ↕')),
      h('button', { class: 'bsm', onclick: () => this.duplicate() }, ic('copy'), h('span', null, 'Duplicar')),
      h('button', { class: 'bsm', onclick: () => this.remove() }, ic('trash'), h('span', null, 'Apagar')))
    top.push(tools)
    box.append(INSP.sec('ui:el', this.label(el), 'ui', '#e0732e', top))
    if (st !== 'base') box.append(h('div', { class: 'notice' }, st === 'hover' ? 'Editando o estado “mouse em cima”. Só o que você mudar aqui vale nesse estado.' : 'Editando o estado “apertado” (enquanto o botão do mouse está apertado).'))
    for (const [sk, title, fields] of UI_PROPS) {
      if (st !== 'base' && sk === 'pos') continue
      const rows = fields.map(([p, l, kind]) => this.field(el, p, l, kind, valOf(p), cs, v => set(p, v)))
      box.append(INSP.sec('ui:' + sk, title, sk === 'pos' ? 'move' : sk === 'txt' ? 'text' : sk === 'box' ? 'shape' : 'sparkle', sk === 'pos' ? '#4a3d7a' : '#3d7fe0', rows))
    }
    const b = el.id ? this.blocks(this.sheet().css)[el.id] : null
    if (b) box.append(INSP.sec('ui:css', 'CSS gerado', 'code', '#33c7e6', [h('pre', { class: 'ui-code' }, this.blockText(el.id, b))]))
  },
  field (el, p, label, kind, val, cs, set) {
    const comp = cs.getPropertyValue(p)
    const ph = String(comp || '').slice(0, 40)
    const txt = (v, opts) => {
      const i = h('input', { class: 'in', value: v, spellcheck: 'false', placeholder: ph })
      i.onchange = () => {
        let x = i.value.trim()
        if (opts && opts.px && /^-?\d+(\.\d+)?$/.test(x)) x += 'px'
        set(x)
      }
      return i
    }
    const sel = (opts) => {
      const s = h('select', { class: 'in' }, [['', T('— do CSS —')]].concat(opts).map(([v, l]) => h('option', { value: v, selected: val === v }, l)))
      s.onchange = () => set(s.value)
      return s
    }
    const color = () => {
      const hex = toHex(val || comp)
      const c = h('input', { type: 'color', value: hex || '#ffffff' })
      const t = txt(val)
      c.oninput = () => {
        t.value = c.value
      }
      c.onchange = () => set(c.value)
      return h('div', { class: 'colr' }, c, t)
    }
    const scrubbable = (i, unit) => {
      const lab = h('label', { class: 'scrub', title: T('Arraste pra mudar') }, label)
      lab.onpointerdown = ev => {
        const n0 = parseFloat(i.value || i.placeholder) || 0
        const x0 = ev.clientX
        lab.setPointerCapture(ev.pointerId)
        lab.onpointermove = e2 => {
          const step = unit === 'num' ? 0.05 : 1
          const n = Math.round((n0 + (e2.clientX - x0) * step) * 100) / 100
          i.value = unit === 'num' || unit === 'int' ? String(unit === 'int' ? Math.round(n) : n) : n + 'px'
        }
        lab.onpointerup = () => {
          lab.onpointermove = null
          lab.onpointerup = null
          if (i.value !== String(val)) set(i.value)
        }
      }
      return h('div', { class: 'f' }, lab, i)
    }
    if (kind === 'px' || kind === 'num' || kind === 'int') return scrubbable(txt(val, { px: kind === 'px' }), kind)
    let input
    if (kind === 'color') input = color()
    else if (kind === 'bg') {
      const g = h('button', { class: 'bsm', title: T('Gradiente') }, ic('fill'))
      g.onclick = () => {
        const a = toHex(comp) || '#7a3cff'
        set(`linear-gradient(180deg, ${a}, #2a1450)`)
      }
      input = h('div', { class: 'colr' }, color(), g)
    } else if (kind === 'font') {
      input = sel([['system-ui, sans-serif', 'Sistema'], ['Inter, system-ui, sans-serif', 'Inter'], ['Georgia, serif', 'Serifada'], ['"Courier New", monospace', 'Máquina de escrever'], ['"JetBrains Mono", monospace', 'Monoespaçada'], ['Impact, sans-serif', 'Impacto'], ['cursive', 'Cursiva']].concat(assetsOf('font').map(a => [`"${a.family || 'rf_' + a.id.replace(/[^a-z0-9]/gi, '')}"`, '★ ' + a.name]), opcoesFonteExtra()))
      const normal = input.onchange
      const s = input
      input.onchange = async () => {
        if (s.value === '__arquivo' || s.value === '__instalada') {
          const v = s.value
          s.value = val || ''
          const a = v === '__arquivo' ? await fonteArquivo() : await fonteInstalada()
          if (a) set(`"${a.family || 'rf_' + a.id.replace(/[^a-z0-9]/gi, '')}"`)
          return
        }
        normal()
      }
    }
    else if (kind === 'weight') input = sel([['400', 'Normal'], ['600', 'Seminegrito'], ['700', 'Negrito'], ['900', 'Pesado']])
    else if (kind === 'align') input = sel([['left', 'Esquerda'], ['center', 'Centro'], ['right', 'Direita']])
    else if (kind === 'case') input = sel([['none', 'Normal'], ['uppercase', 'MAIÚSCULAS'], ['lowercase', 'minúsculas'], ['capitalize', 'Primeira Maiúscula']])
    else if (kind === 'bstyle') input = sel([['solid', 'Linha'], ['dashed', 'Tracejada'], ['dotted', 'Pontilhada'], ['double', 'Dupla'], ['none', 'Nenhuma']])
    else if (kind === 'shadow') input = sel([['none', 'Nenhuma'], ['0 6px 18px rgba(0, 0, 0, 0.35)', 'Suave'], ['0 14px 40px rgba(0, 0, 0, 0.55)', 'Forte'], ['0 6px 0 #4a1fa0', 'Botão 3D'], ['0 0 18px #7ef3ff, 0 0 4px #7ef3ff', 'Brilho neon'], ['inset 0 0 0 2px rgba(255, 255, 255, 0.2)', 'Contorno de dentro']])
    else if (kind === 'tshadow') input = sel([['none', 'Nenhuma'], ['0 3px 0 #05030a', 'Contorno embaixo'], ['0 2px 8px rgba(0, 0, 0, 0.6)', 'Suave'], ['0 0 12px #7ef3ff', 'Brilho'], ['-2px -2px 0 #05030a, 2px -2px 0 #05030a, -2px 2px 0 #05030a, 2px 2px 0 #05030a', 'Contorno grosso']])
    else if (kind === 'trans') input = sel([['none', 'Sem animação'], ['all 0.12s', 'Rápida'], ['all 0.25s ease', 'Média'], ['all 0.45s ease', 'Lenta'], ['all 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)', 'Com pulinho']])
    else if (kind === 'cursor') input = sel([['default', 'Seta'], ['pointer', 'Mãozinha'], ['text', 'Texto'], ['grab', 'Agarrar'], ['crosshair', 'Mira'], ['none', 'Sem cursor']])
    else input = txt(val)
    if (kind === 'text' && p === 'transform') {
      const quick = h('select', { class: 'in', style: { width: '96px', flex: 'none' } }, [['', T('Atalho…')], ['scale(1.08)', T('Crescer')], ['scale(0.94)', T('Encolher')], ['translateY(-4px)', T('Subir')], ['rotate(-3deg)', T('Inclinar')], ['none', T('Nenhum')]].map(([v, l]) => h('option', { value: v }, l)))
      quick.onchange = () => {
        if (quick.value) set(quick.value)
      }
      input = h('div', { class: 'colr' }, input, quick)
    }
    return INSP.row(label, input)
  },
  center (ax) {
    const el = this.sel
    if (!el) return
    const g = this.geom(el)
    const par = el.parentElement === this.cbox ? { w: ED.P.w, h: ED.P.h } : { w: el.parentElement.clientWidth, h: el.parentElement.clientHeight }
    const p = {}
    if (!g.abs) p.position = 'relative'
    if (ax === 'x') p.left = Math.round((par.w - g.w) / 2) + 'px'
    else p.top = Math.round((par.h - g.h) / 2) + 'px'
    this.apply(el, p, 'base')
  },
  rename (el, v) {
    const nid = String(v || '').trim().replace(/[^\w-]+/g, '-')
    if (!nid || nid === el.id) return
    if (this.cbox.querySelector('#' + CSS.escape(nid))) {
      toast(T('Já existe um elemento com esse id.'), 'err')
      INSP.render()
      return
    }
    mark()
    const old = el.id
    if (old) {
      const b = this.blocks(this.sheet().css)[old]
      if (b) {
        this.writeBlock(old, { base: {}, hover: {}, active: {} })
        this.writeBlock(nid, b)
      }
      if (el.dataset.acao === old) el.dataset.acao = nid
    }
    el.id = nid
    this.paintCss()
    this.commit(true)
    INSP.render()
  }
}
function toHex (v) {
  const s = String(v || '').trim()
  if (/^#[0-9a-f]{6}$/i.test(s)) return s.toLowerCase()
  if (/^#[0-9a-f]{3}$/i.test(s)) return '#' + s.slice(1).split('').map(c => c + c).join('').toLowerCase()
  const m = /rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i.exec(s)
  if (m) return '#' + [m[1], m[2], m[3]].map(x => Math.max(0, Math.min(255, Number(x))).toString(16).padStart(2, '0')).join('')
  return ''
}

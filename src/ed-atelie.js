const PAL = ['#05030a', '#1b1530', '#3a2e5c', '#6b5a9e', '#a99be0', '#ece8ff', '#ffffff', '#7ef3ff', '#1d3ec0', '#2f7de1', '#4fc3f7', '#b3f0ff', '#990fbc', '#b23cf0', '#e07af7', '#ffb3f5', '#5c1a1a', '#a8323e', '#e8484d', '#ff8a6b', '#ffcf9e', '#f4d27a', '#ffd23f', '#fff3b0', '#1e4d2b', '#2e8b47', '#5ee39b', '#b8f5a1', '#4a3020', '#8a5a2b', '#c08a4b', '#e8c39e']
const hexRGB = hx => {
  const n = parseInt(String(hx).replace('#', '').padEnd(6, '0').slice(0, 6), 16) || 0
  return [n >> 16 & 255, n >> 8 & 255, n & 255]
}
const rgbHex = c => '#' + c.slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join('')
const ATELIE = {
  assetId: null,
  name: '',
  w: 32,
  h: 32,
  frames: [],
  cur: 0,
  tool: 'pencil',
  color: [255, 255, 255, 255],
  size: 1,
  mirror: false,
  onion: false,
  fillShapes: false,
  zoom: 12,
  ox: 0,
  oy: 0,
  fps: 8,
  dirty: false,
  ust: [],
  rst: [],
  recent: [],
  init () {
    const v = $('#vAtelie')
    v.innerHTML = ''
    this.bar = h('div', { class: 'vbar' })
    this.tools = h('div', { class: 'at-tools' })
    this.stage = h('div', { class: 'at-stage', tabindex: '0' })
    this.cv = h('canvas')
    this.stage.append(this.cv)
    this.side = h('div', { class: 'at-side' })
    this.strip = h('div', { class: 'at-frames' })
    this.blank = h('div', { class: 'blank', hidden: true })
    this.off = document.createElement('canvas')
    v.append(this.bar, h('div', { style: { position: 'relative', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' } }, h('div', { class: 'at-main' }, this.tools, this.stage, this.side), this.strip, this.blank))
    const s = this.stage
    s.addEventListener('pointerdown', ev => this.down(ev))
    s.addEventListener('pointermove', ev => this.move(ev))
    s.addEventListener('pointerup', ev => this.up(ev))
    s.addEventListener('pointercancel', ev => this.up(ev))
    s.addEventListener('pointerleave', () => {
      this.hoverP = null
      this.draw()
    })
    s.addEventListener('wheel', ev => {
      ev.preventDefault()
      const r = s.getBoundingClientRect()
      this.zoomAt(ev.deltaY < 0 ? 1.25 : 0.8, ev.clientX - r.left, ev.clientY - r.top)
    }, { passive: false })
    s.addEventListener('contextmenu', ev => ev.preventDefault())
    new ResizeObserver(() => this.fit()).observe(s)
    this.renderTools()
    let last = 0
    let fi = 0
    const loop = t => {
      requestAnimationFrame(loop)
      if (ED.tab !== 'atelie' || !this.frames.length || !this.prevCv) return
      if (t - last < 1000 / Math.max(1, this.fps)) return
      last = t
      fi = (fi + 1) % this.frames.length
      this.paintPrev(this.frames.length > 1 ? fi : this.cur)
    }
    requestAnimationFrame(loop)
  },
  reset () {
    this.assetId = null
    this.name = ''
    this.frames = []
    this.ust = []
    this.rst = []
    this.dirty = false
    this.onSave = null
    if (ED.tab === 'atelie') this.show()
  },
  show () {
    if (!this.bar) return
    this.renderBar()
    this.blank.hidden = !!this.frames.length
    if (!this.frames.length) {
      this.blank.innerHTML = ''
      const imgs = assetsOf('image')
      const open = h('button', { class: 'bsm', style: { height: '34px', padding: '0 16px' }, disabled: !imgs.length }, ic('folder'), 'Editar uma imagem')
      open.onclick = () => this.openMenu(open)
      this.blank.append(h('div', null, h('div', { class: 'runeglyph' }, '▦'), h('h3', null, 'Ateliê de pixel art'), h('p', null, 'Desenhe sprites e animações quadro a quadro. Tudo que você salvar aqui vira um recurso de imagem do projeto.'), h('div', { style: { display: 'flex', gap: '8px' } }, h('button', { class: 'bsm pri', style: { height: '34px', padding: '0 16px' }, onclick: () => this.newArt() }, ic('pencil'), 'Nova arte'), open)))
      return
    }
    this.renderSide()
    this.renderStrip()
    this.fit()
  },
  renderBar () {
    const b = this.bar
    b.innerHTML = ''
    if (!this.frames.length) {
      b.append(h('span', { class: 'lbl' }, 'Ateliê'))
      return
    }
    const nm = h('input', { class: 'in', value: this.name, style: { width: '170px', height: '28px' }, spellcheck: 'false', title: 'Nome da arte' })
    nm.oninput = () => {
      this.name = nm.value
      this.dirty = true
      renderTabs()
    }
    b.append(nm, h('span', { class: 'lbl' }, `${this.w}×${this.h} · ${this.frames.length} quadro${this.frames.length === 1 ? '' : 's'}`))
    b.append(h('i', { class: 'sep' }))
    b.append(h('button', { class: 'bsm', onclick: () => this.newArt() }, ic('new'), 'Nova'))
    const op = h('button', { class: 'bsm' }, ic('folder'), 'Abrir')
    op.onclick = () => this.openMenu(op)
    b.append(op)
    b.append(h('button', { class: 'bsm', onclick: () => this.resize() }, ic('resize'), 'Tamanho'))
    b.append(h('i', { class: 'sep' }))
    b.append(h('button', { class: 'bsm', title: 'Desfazer (Ctrl+Z)', onclick: () => this.undo() }, ic('undo')))
    b.append(h('button', { class: 'bsm', title: 'Refazer (Ctrl+Y)', onclick: () => this.redo() }, ic('redo')))
    b.append(h('i', { class: 'grow' }))
    b.append(h('button', { class: 'bsm', title: 'Afastar (-)', onclick: () => this.zoomAt(0.8) }, ic('minus')))
    this.zTxt = h('span', { class: 'lbl', style: { minWidth: '44px', textAlign: 'center' } }, Math.round(this.zoom * 100) + '%')
    b.append(this.zTxt)
    b.append(h('button', { class: 'bsm', title: 'Aproximar (+)', onclick: () => this.zoomAt(1.25) }, ic('plus')))
    b.append(h('i', { class: 'sep' }))
    if (this.assetId) b.append(h('button', { class: 'bsm', title: 'Colocar esta arte na cena', onclick: () => entFromAsset(assetById(this.assetId)) }, ic('plus'), 'Pôr na cena'))
    b.append(h('button', { class: 'bsm pri', title: 'Salvar arte (Ctrl+S)', onclick: () => this.save() }, ic('save'), this.dirty ? 'Salvar •' : 'Salvar'))
  },
  renderTools () {
    const t = this.tools
    t.innerHTML = ''
    const tl = [['pencil', 'pencil', 'Lápis (B)'], ['eraser', 'eraser', 'Borracha (E)'], ['bucket', 'bucket', 'Balde (G)'], ['line', 'line', 'Linha (L)'], ['rect', 'rect', 'Retângulo (U)'], ['ellipse', 'ellipse', 'Elipse (O)'], ['picker', 'picker', 'Conta-gotas (I) — ou Alt + clique'], ['move', 'move', 'Mover desenho (V)']]
    for (const [id, icon, label] of tl) {
      t.append(h('button', {
        class: 'bicon' + (this.tool === id ? ' on' : ''),
        title: label,
        onclick: () => {
          this.tool = id
          this.renderTools()
        }
      }, ic(icon)))
    }
    t.append(h('hr'))
    const sz = h('input', { class: 'in', type: 'number', min: 1, max: 32, value: this.size, title: 'Tamanho do pincel ([ e ])' })
    sz.oninput = () => {
      this.size = Math.max(1, Math.min(32, parseInt(sz.value, 10) || 1))
    }
    sz.addEventListener('keydown', ev => {
      if (ev.key === 'Enter') sz.blur()
    })
    t.append(h('label', { class: 'at-size' }, 'pincel', sz))
    t.append(h('button', {
      class: 'bicon' + (this.mirror ? ' on' : ''),
      title: 'Espelho: desenha dos dois lados (M)',
      onclick: () => {
        this.mirror = !this.mirror
        this.renderTools()
        this.draw()
      }
    }, ic('mirror')))
    t.append(h('button', {
      class: 'bicon' + (this.fillShapes ? ' on' : ''),
      title: 'Retângulo e elipse preenchidos',
      onclick: () => {
        this.fillShapes = !this.fillShapes
        this.renderTools()
      }
    }, ic('fill')))
    t.append(h('button', {
      class: 'bicon' + (this.grid !== false ? ' on' : ''),
      title: 'Mostrar grade',
      onclick: () => {
        this.grid = this.grid === false
        this.renderTools()
        this.draw()
      }
    }, ic('grid')))
  },
  renderSide () {
    const s = this.side
    s.innerHTML = ''
    const sw = h('div', { class: 'sw' }, h('i', { style: { background: `rgba(${this.color.join(',').replace(/,(\d+)$/, (m, a) => ',' + (a / 255).toFixed(3))})` } }))
    const ci = h('input', { type: 'color', value: rgbHex(this.color) })
    sw.append(ci)
    const hx = h('input', { class: 'in', value: rgbHex(this.color), spellcheck: 'false' })
    const al = h('input', { type: 'range', min: 0, max: 255, value: this.color[3], style: { accentColor: 'var(--mg)', width: '100%' }, title: 'Transparência' })
    const setC = c => {
      this.color = c
      this.pushRecent()
      this.renderSide()
    }
    ci.oninput = () => {
      this.color = hexRGB(ci.value).concat(this.color[3])
      hx.value = ci.value
      sw.firstChild.style.background = ci.value
    }
    ci.onchange = () => setC(hexRGB(ci.value).concat(this.color[3]))
    hx.onchange = () => {
      if (/^#?[0-9a-f]{6}$/i.test(hx.value.trim())) setC(hexRGB(hx.value.trim()).concat(this.color[3]))
    }
    al.oninput = () => {
      this.color[3] = parseInt(al.value, 10)
    }
    al.onchange = () => this.renderSide()
    s.append(h('div', null, h('h4', null, 'Cor'), h('div', { class: 'curc' }, sw, h('div', { class: 'hx' }, hx, al))))
    const pal = h('div', { class: 'pal' })
    for (const c of PAL) {
      pal.append(h('button', {
        class: rgbHex(this.color) === c && this.color[3] === 255 ? 'on' : '',
        style: { background: c },
        title: c,
        onclick: () => setC(hexRGB(c).concat(255))
      }))
    }
    s.append(h('div', null, h('h4', null, 'Paleta'), pal))
    if (this.recent.length) {
      const rc = h('div', { class: 'pal' })
      for (const c of this.recent) rc.append(h('button', { style: { background: c }, title: c, onclick: () => setC(hexRGB(c).concat(255)) }))
      s.append(h('div', null, h('h4', null, 'Usadas'), rc))
    }
    this.prevCv = h('canvas', { width: this.w, height: this.h })
    const fps = h('input', { class: 'in', type: 'number', min: 1, max: 60, value: this.fps, style: { width: '64px' } })
    fps.oninput = () => {
      this.fps = Math.max(1, Math.min(60, parseInt(fps.value, 10) || 8))
      this.dirty = true
    }
    s.append(h('div', null, h('h4', null, 'Prévia'), h('div', { class: 'at-prev' }, this.prevCv), h('div', { class: 'f', style: { marginTop: '8px' } }, h('label', null, 'Quadros/s'), fps)))
    this.paintPrev(this.cur)
    s.append(h('div', { class: 'hint' }, 'Atalhos: B lápis · E borracha · G balde · L linha · U retângulo · O elipse · I conta-gotas · [ ] pincel · , . quadros · Alt + clique pega a cor.'))
  },
  pushRecent () {
    const c = rgbHex(this.color)
    this.recent = [c].concat(this.recent.filter(x => x !== c)).slice(0, 16)
  },
  renderStrip () {
    const s = this.strip
    s.innerHTML = ''
    this.frames.forEach((f, i) => {
      const cv = h('canvas', { width: this.w, height: this.h })
      cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(f), this.w, this.h), 0, 0)
      const b = h('button', { class: 'fr' + (i === this.cur ? ' on' : ''), title: `Quadro ${i + 1}` }, cv, h('b', null, String(i + 1)))
      b.onclick = () => {
        this.cur = i
        this.renderStrip()
        this.draw()
        this.paintPrev(i)
      }
      s.append(b)
    })
    const btn = (icon, t, fn, dis) => h('button', { class: 'bsm', title: t, onclick: fn, disabled: !!dis }, ic(icon))
    s.append(h('div', { class: 'frbtns' },
      btn('plus', 'Quadro novo vazio', () => this.addFrame(false)),
      btn('copy', 'Duplicar quadro', () => this.addFrame(true)),
      btn('chev', 'Mover pra esquerda', () => this.moveFrame(-1), this.cur === 0),
      btn('trash', 'Apagar quadro', () => this.delFrame(), this.frames.length < 2)))
    s.append(h('button', {
      class: 'bsm' + (this.onion ? ' on' : ''),
      title: 'Papel vegetal: mostra o quadro anterior clarinho',
      onclick: () => {
        this.onion = !this.onion
        this.renderStrip()
        this.draw()
      }
    }, ic('onion'), 'Vegetal'))
    const left = s.querySelector('.frbtns .bsm:nth-child(3) svg')
    if (left) left.style.transform = 'rotate(90deg)'
  },
  paintPrev (i) {
    if (!this.prevCv || !this.frames[i]) return
    const g = this.prevCv.getContext('2d')
    g.clearRect(0, 0, this.w, this.h)
    g.putImageData(new ImageData(new Uint8ClampedArray(this.frames[i]), this.w, this.h), 0, 0)
  },
  async newArt (cb) {
    if (this.dirty && !await ask('Descartar a arte aberta?', `“${this.name}” tem mudanças não salvas no Ateliê.`, 'Descartar', true)) return
    const nm = h('input', { class: 'in', value: uniqueName('Arte', ED.P.assets.map(a => a.name)), spellcheck: 'false' })
    const sizes = [16, 24, 32, 48, 64, 96, 128, 256]
    const wv = h('select', { class: 'sel2' })
    const hv = h('select', { class: 'sel2' })
    for (const s of sizes) {
      wv.append(h('option', { value: s }, s + ' px'))
      hv.append(h('option', { value: s }, s + ' px'))
    }
    wv.value = '32'
    hv.value = '32'
    const body = h('div', { style: { display: 'grid', gap: '10px' } }, h('label', { class: 'hint' }, 'Nome', nm), h('div', { class: 'duo' }, h('label', { class: 'hint' }, 'Largura', wv), h('label', { class: 'hint' }, 'Altura', hv)), h('p', { class: 'hint' }, '32×32 é um bom tamanho pra personagens. Dá pra mudar depois.'))
    const ok = await modal({ title: 'Nova arte', body, acts: [{ label: 'Cancelar', value: false }, { label: 'Criar', value: true, kind: 'pri' }] })
    if (!ok) return
    this.assetId = null
    this.name = uniqueName(nm.value.trim() || 'Arte', ED.P.assets.map(a => a.name))
    this.w = parseInt(wv.value, 10)
    this.h = parseInt(hv.value, 10)
    this.frames = [new Uint8ClampedArray(this.w * this.h * 4)]
    this.cur = 0
    this.fps = 8
    this.ust = []
    this.rst = []
    this.dirty = true
    this.onSave = typeof cb === 'function' ? cb : null
    this.zoom = 0
    if (ED.tab !== 'atelie') setTab('atelie')
    else this.show()
    renderTabs()
  },
  openMenu (at) {
    const imgs = assetsOf('image')
    menu(at, [{ head: 'Editar imagem' }].concat(imgs.map(a => ({ label: a.name, icon: 'image', act: () => this.open(a.id) }))))
  },
  async open (id) {
    const a = assetById(id)
    if (!a || !a.frames || !a.frames.length) return
    if (this.dirty && this.assetId !== id && !await ask('Descartar a arte aberta?', `“${this.name}” tem mudanças não salvas no Ateliê.`, 'Descartar', true)) return
    const ims = (await Promise.all(a.frames.map(loadImg))).filter(Boolean)
    if (!ims.length) return
    const w = ims[0].naturalWidth
    const hh = ims[0].naturalHeight
    if (w > 1024 || hh > 1024) {
      toast('Essa imagem é grande demais pro Ateliê (máximo 1024×1024).', 'err')
      return
    }
    const cv = document.createElement('canvas')
    cv.width = w
    cv.height = hh
    const g = cv.getContext('2d')
    this.frames = ims.map(im => {
      g.clearRect(0, 0, w, hh)
      g.drawImage(im, 0, 0, w, hh)
      return new Uint8ClampedArray(g.getImageData(0, 0, w, hh).data)
    })
    this.assetId = a.id
    this.name = a.name
    this.w = w
    this.h = hh
    this.cur = 0
    this.fps = a.fps || 8
    this.ust = []
    this.rst = []
    this.dirty = false
    this.onSave = null
    this.zoom = 0
    if (ED.tab !== 'atelie') setTab('atelie')
    else this.show()
    renderTabs()
  },
  async save () {
    if (!this.frames.length) return
    const cv = document.createElement('canvas')
    cv.width = this.w
    cv.height = this.h
    const g = cv.getContext('2d')
    const urls = this.frames.map(f => {
      g.clearRect(0, 0, this.w, this.h)
      g.putImageData(new ImageData(new Uint8ClampedArray(f), this.w, this.h), 0, 0)
      return cv.toDataURL('image/png')
    })
    let a = assetById(this.assetId)
    const fresh = !a
    if (!a) {
      a = { id: R.uid('a'), type: 'image', name: uniqueName(this.name || 'Arte', ED.P.assets.map(x => x.name)), frames: urls, fps: this.fps }
      ED.P.assets.push(a)
      this.assetId = a.id
      this.name = a.name
    } else {
      a.frames = urls
      a.fps = this.fps
      if (this.name && this.name !== a.name) a.name = uniqueName(this.name, ED.P.assets.filter(x => x !== a).map(x => x.name))
    }
    assetsChanged()
    await ED.A.add(a)
    if (VIEW.r3) VIEW.r3.forget(a.id)
    this.dirty = false
    touch()
    refresh('assets', 'insp', 'tabs')
    this.renderBar()
    VIEW.dirty = true
    toast(fresh ? `“${a.name}” salva nos Recursos.` : `“${a.name}” atualizada.`, 'ok')
    if (fresh && this.onSave) {
      const cb = this.onSave
      this.onSave = null
      cb(a.id)
    }
  },
  async resize () {
    const wv = h('input', { class: 'in', type: 'number', min: 1, max: 1024, value: this.w })
    const hv = h('input', { class: 'in', type: 'number', min: 1, max: 1024, value: this.h })
    const md = h('select', { class: 'sel2' }, h('option', { value: 'canvas' }, 'Só mudar a tela (desenho no centro)'), h('option', { value: 'scale' }, 'Esticar o desenho'))
    const body = h('div', { style: { display: 'grid', gap: '10px' } }, h('div', { class: 'duo' }, h('label', { class: 'hint' }, 'Largura', wv), h('label', { class: 'hint' }, 'Altura', hv)), h('label', { class: 'hint' }, 'Como', md))
    const ok = await modal({ title: 'Tamanho da arte', body, acts: [{ label: 'Cancelar', value: false }, { label: 'Mudar', value: true, kind: 'pri' }] })
    if (!ok) return
    const nw = Math.max(1, Math.min(1024, parseInt(wv.value, 10) || this.w))
    const nh = Math.max(1, Math.min(1024, parseInt(hv.value, 10) || this.h))
    if (nw === this.w && nh === this.h) return
    this.pushAll()
    const src = document.createElement('canvas')
    src.width = this.w
    src.height = this.h
    const dst = document.createElement('canvas')
    dst.width = nw
    dst.height = nh
    const gs = src.getContext('2d')
    const gd = dst.getContext('2d')
    gd.imageSmoothingEnabled = false
    this.frames = this.frames.map(f => {
      gs.clearRect(0, 0, this.w, this.h)
      gs.putImageData(new ImageData(new Uint8ClampedArray(f), this.w, this.h), 0, 0)
      gd.clearRect(0, 0, nw, nh)
      if (md.value === 'scale') gd.drawImage(src, 0, 0, nw, nh)
      else gd.drawImage(src, Math.floor((nw - this.w) / 2), Math.floor((nh - this.h) / 2))
      return new Uint8ClampedArray(gd.getImageData(0, 0, nw, nh).data)
    })
    this.w = nw
    this.h = nh
    this.dirty = true
    this.zoom = 0
    this.show()
  },
  pushPix () {
    this.ust.push({ i: this.cur, d: new Uint8ClampedArray(this.frames[this.cur]) })
    if (this.ust.length > 60) this.ust.shift()
    this.rst = []
  },
  pushAll () {
    this.ust.push({ all: this.frames.map(f => new Uint8ClampedArray(f)), w: this.w, h: this.h, cur: this.cur })
    if (this.ust.length > 60) this.ust.shift()
    this.rst = []
  },
  swapState (from, to) {
    const s = from.pop()
    if (!s) return
    if (s.all) {
      to.push({ all: this.frames.map(f => new Uint8ClampedArray(f)), w: this.w, h: this.h, cur: this.cur })
      this.frames = s.all
      this.w = s.w
      this.h = s.h
      this.cur = Math.min(s.cur, this.frames.length - 1)
      this.show()
    } else {
      to.push({ i: s.i, d: new Uint8ClampedArray(this.frames[s.i]) })
      this.frames[s.i] = s.d
      this.cur = s.i
      this.renderStrip()
      this.draw()
      this.paintPrev(this.cur)
    }
    this.dirty = true
    this.renderBar()
  },
  undo () {
    this.swapState(this.ust, this.rst)
  },
  redo () {
    this.swapState(this.rst, this.ust)
  },
  addFrame (dup) {
    this.pushAll()
    const f = dup ? new Uint8ClampedArray(this.frames[this.cur]) : new Uint8ClampedArray(this.w * this.h * 4)
    this.frames.splice(this.cur + 1, 0, f)
    this.cur++
    this.dirty = true
    this.renderStrip()
    this.renderBar()
    this.draw()
  },
  delFrame () {
    if (this.frames.length < 2) return
    this.pushAll()
    this.frames.splice(this.cur, 1)
    this.cur = Math.min(this.cur, this.frames.length - 1)
    this.dirty = true
    this.renderStrip()
    this.renderBar()
    this.draw()
  },
  moveFrame (d) {
    const j = this.cur + d
    if (j < 0 || j >= this.frames.length) return
    this.pushAll()
    const f = this.frames.splice(this.cur, 1)[0]
    this.frames.splice(j, 0, f)
    this.cur = j
    this.dirty = true
    this.renderStrip()
    this.draw()
  },
  fit () {
    if (!this.stage || !this.frames.length) return
    const r = this.stage.getBoundingClientRect()
    if (r.width < 2) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    this.cv.width = Math.round(r.width * dpr)
    this.cv.height = Math.round(r.height * dpr)
    this.cv.style.width = r.width + 'px'
    this.cv.style.height = r.height + 'px'
    this.dpr = dpr
    this.sw = r.width
    this.sh = r.height
    if (!this.zoom) {
      this.zoom = Math.max(1, Math.floor(Math.min((r.width - 60) / this.w, (r.height - 60) / this.h)))
      this.ox = Math.round((r.width - this.w * this.zoom) / 2)
      this.oy = Math.round((r.height - this.h * this.zoom) / 2)
    }
    this.draw()
  },
  zoomAt (k, cx, cy) {
    const px = cx === undefined ? this.sw / 2 : cx
    const py = cy === undefined ? this.sh / 2 : cy
    const nz = Math.max(1, Math.min(64, this.zoom * k))
    const z = nz > this.zoom ? Math.max(this.zoom + 1, Math.round(nz)) : Math.min(this.zoom - 1, Math.round(nz))
    const zz = Math.max(1, Math.min(64, z))
    this.ox = px - (px - this.ox) * zz / this.zoom
    this.oy = py - (py - this.oy) * zz / this.zoom
    this.zoom = zz
    if (this.zTxt) this.zTxt.textContent = Math.round(this.zoom * 100) + '%'
    this.draw()
  },
  draw () {
    if (!this.cv || !this.frames.length || !this.dpr) return
    const g = this.cv.getContext('2d')
    const d = this.dpr
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.fillStyle = '#0a0812'
    g.fillRect(0, 0, this.cv.width, this.cv.height)
    g.setTransform(d, 0, 0, d, 0, 0)
    const z = this.zoom
    const W = this.w * z
    const H = this.h * z
    const ck = Math.max(4, Math.min(16, z * 2))
    g.save()
    g.beginPath()
    g.rect(this.ox, this.oy, W, H)
    g.clip()
    g.fillStyle = '#2a2440'
    g.fillRect(this.ox, this.oy, W, H)
    g.fillStyle = '#1f1a33'
    let y = 0
    while (y * ck < H) {
      let x = y % 2
      while (x * ck < W) {
        g.fillRect(this.ox + x * ck, this.oy + y * ck, ck, ck)
        x += 2
      }
      y++
    }
    g.restore()
    this.off.width = this.w
    this.off.height = this.h
    const og = this.off.getContext('2d')
    g.imageSmoothingEnabled = false
    if (this.onion && this.cur > 0) {
      og.putImageData(new ImageData(new Uint8ClampedArray(this.frames[this.cur - 1]), this.w, this.h), 0, 0)
      g.globalAlpha = 0.28
      g.drawImage(this.off, this.ox, this.oy, W, H)
      g.globalAlpha = 1
    }
    og.putImageData(new ImageData(this.view || this.frames[this.cur], this.w, this.h), 0, 0)
    g.drawImage(this.off, this.ox, this.oy, W, H)
    if (this.grid !== false && z >= 6) {
      g.strokeStyle = 'rgba(255,255,255,0.07)'
      g.lineWidth = 1
      g.beginPath()
      let i = 1
      while (i < this.w) {
        g.moveTo(Math.round(this.ox + i * z) + 0.5, this.oy)
        g.lineTo(Math.round(this.ox + i * z) + 0.5, this.oy + H)
        i++
      }
      i = 1
      while (i < this.h) {
        g.moveTo(this.ox, Math.round(this.oy + i * z) + 0.5)
        g.lineTo(this.ox + W, Math.round(this.oy + i * z) + 0.5)
        i++
      }
      g.stroke()
    }
    if (this.mirror) {
      g.strokeStyle = 'rgba(126,243,255,0.5)'
      g.setLineDash([4, 4])
      g.beginPath()
      g.moveTo(this.ox + W / 2, this.oy - 6)
      g.lineTo(this.ox + W / 2, this.oy + H + 6)
      g.stroke()
      g.setLineDash([])
    }
    g.strokeStyle = 'rgba(126,243,255,0.35)'
    g.strokeRect(this.ox - 0.5, this.oy - 0.5, W + 1, H + 1)
    if (this.hoverP && ['pencil', 'eraser', 'line', 'rect', 'ellipse'].includes(this.tool)) {
      const o = Math.floor((this.size - 1) / 2)
      g.strokeStyle = 'rgba(255,255,255,0.8)'
      g.strokeRect(this.ox + (this.hoverP[0] - o) * z + 0.5, this.oy + (this.hoverP[1] - o) * z + 0.5, this.size * z - 1, this.size * z - 1)
    }
  },
  px (ev) {
    const r = this.stage.getBoundingClientRect()
    return [Math.floor((ev.clientX - r.left - this.ox) / this.zoom), Math.floor((ev.clientY - r.top - this.oy) / this.zoom)]
  },
  put (buf, x, y, c) {
    const o = Math.floor((this.size - 1) / 2)
    const pts = this.mirror ? [x, this.w - 1 - x] : [x]
    for (const cx of pts) {
      let j = 0
      while (j < this.size) {
        let i = 0
        while (i < this.size) {
          const px = cx - o + i
          const py = y - o + j
          if (px >= 0 && py >= 0 && px < this.w && py < this.h) {
            const k = (py * this.w + px) * 4
            if (c[3] === 255 || c[3] === 0) {
              buf[k] = c[0]
              buf[k + 1] = c[1]
              buf[k + 2] = c[2]
              buf[k + 3] = c[3]
            } else {
              const a = c[3] / 255
              const b = buf[k + 3] / 255
              const out = a + b * (1 - a)
              buf[k] = Math.round((c[0] * a + buf[k] * b * (1 - a)) / (out || 1))
              buf[k + 1] = Math.round((c[1] * a + buf[k + 1] * b * (1 - a)) / (out || 1))
              buf[k + 2] = Math.round((c[2] * a + buf[k + 2] * b * (1 - a)) / (out || 1))
              buf[k + 3] = Math.round(out * 255)
            }
          }
          i++
        }
        j++
      }
    }
  },
  line (buf, x0, y0, x1, y1, c) {
    let x = x0
    let y = y0
    const dx = Math.abs(x1 - x0)
    const dy = -Math.abs(y1 - y0)
    const sx = x0 < x1 ? 1 : -1
    const sy = y0 < y1 ? 1 : -1
    let err = dx + dy
    let guard = 0
    while (guard < 5000) {
      guard++
      this.put(buf, x, y, c)
      if (x === x1 && y === y1) break
      const e2 = 2 * err
      if (e2 >= dy) {
        err += dy
        x += sx
      }
      if (e2 <= dx) {
        err += dx
        y += sy
      }
    }
  },
  shape (buf, a, b, c) {
    const x0 = Math.min(a[0], b[0])
    const x1 = Math.max(a[0], b[0])
    const y0 = Math.min(a[1], b[1])
    const y1 = Math.max(a[1], b[1])
    if (this.tool === 'rect') {
      let y = y0
      while (y <= y1) {
        let x = x0
        while (x <= x1) {
          if (this.fillShapes || x === x0 || x === x1 || y === y0 || y === y1) this.put(buf, x, y, c)
          x++
        }
        y++
      }
      return
    }
    const cx = (x0 + x1 + 1) / 2
    const cy = (y0 + y1 + 1) / 2
    const rx = (x1 - x0 + 1) / 2
    const ry = (y1 - y0 + 1) / 2
    const inside = (x, y) => {
      const u = (x + 0.5 - cx) / rx
      const v = (y + 0.5 - cy) / ry
      return u * u + v * v <= 1.0001
    }
    let y = y0
    while (y <= y1) {
      let x = x0
      while (x <= x1) {
        if (inside(x, y) && (this.fillShapes || !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1))) this.put(buf, x, y, c)
        x++
      }
      y++
    }
  },
  fill (buf, x, y, c) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return
    const k0 = (y * this.w + x) * 4
    const t = [buf[k0], buf[k0 + 1], buf[k0 + 2], buf[k0 + 3]]
    if (t[0] === c[0] && t[1] === c[1] && t[2] === c[2] && t[3] === c[3]) return
    const same = k => buf[k] === t[0] && buf[k + 1] === t[1] && buf[k + 2] === t[2] && buf[k + 3] === t[3]
    const st = [x, y]
    const seen = new Uint8Array(this.w * this.h)
    while (st.length) {
      const py = st.pop()
      const px = st.pop()
      if (px < 0 || py < 0 || px >= this.w || py >= this.h) continue
      const i = py * this.w + px
      if (seen[i] || !same(i * 4)) continue
      seen[i] = 1
      buf[i * 4] = c[0]
      buf[i * 4 + 1] = c[1]
      buf[i * 4 + 2] = c[2]
      buf[i * 4 + 3] = c[3]
      st.push(px + 1, py, px - 1, py, px, py + 1, px, py - 1)
    }
  },
  pick (x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return
    const f = this.frames[this.cur]
    const k = (y * this.w + x) * 4
    if (f[k + 3] === 0) return
    this.color = [f[k], f[k + 1], f[k + 2], f[k + 3]]
    this.pushRecent()
    this.renderSide()
  },
  down (ev) {
    if (!this.frames.length) return
    this.stage.focus({ preventScroll: true })
    this.stage.setPointerCapture(ev.pointerId)
    if (ev.button === 1 || ev.button === 2 || this.spaceDown) {
      this.pan = { sx: ev.clientX, sy: ev.clientY, ox: this.ox, oy: this.oy }
      return
    }
    if (ev.button !== 0) return
    const p = this.px(ev)
    const tool = ev.altKey ? 'picker' : this.tool
    if (tool === 'picker') {
      this.pick(p[0], p[1])
      return
    }
    this.pushPix()
    const buf = this.frames[this.cur]
    this.st = { tool, p0: p, last: p, base: new Uint8ClampedArray(buf) }
    if (tool === 'pencil' || tool === 'eraser') this.put(buf, p[0], p[1], tool === 'eraser' ? [0, 0, 0, 0] : this.color)
    else if (tool === 'bucket') {
      this.fill(buf, p[0], p[1], this.color)
      this.st = null
      this.done()
      return
    }
    this.draw()
  },
  move (ev) {
    if (!this.frames.length) return
    if (this.pan) {
      this.ox = this.pan.ox + ev.clientX - this.pan.sx
      this.oy = this.pan.oy + ev.clientY - this.pan.sy
      this.draw()
      return
    }
    const p = this.px(ev)
    this.hoverP = p
    const S = this.st
    if (!S) {
      this.draw()
      return
    }
    const buf = this.frames[this.cur]
    if (S.tool === 'pencil' || S.tool === 'eraser') {
      this.line(buf, S.last[0], S.last[1], p[0], p[1], S.tool === 'eraser' ? [0, 0, 0, 0] : this.color)
      S.last = p
    } else if (S.tool === 'line' || S.tool === 'rect' || S.tool === 'ellipse') {
      buf.set(S.base)
      if (S.tool === 'line') this.line(buf, S.p0[0], S.p0[1], p[0], p[1], this.color)
      else this.shape(buf, S.p0, ev.shiftKey ? [S.p0[0] + Math.sign(p[0] - S.p0[0] || 1) * Math.max(Math.abs(p[0] - S.p0[0]), Math.abs(p[1] - S.p0[1])), S.p0[1] + Math.sign(p[1] - S.p0[1] || 1) * Math.max(Math.abs(p[0] - S.p0[0]), Math.abs(p[1] - S.p0[1]))] : p, this.color)
    } else if (S.tool === 'move') {
      const dx = p[0] - S.p0[0]
      const dy = p[1] - S.p0[1]
      buf.fill(0)
      let y = 0
      while (y < this.h) {
        const sy = y - dy
        if (sy >= 0 && sy < this.h) {
          let x = 0
          while (x < this.w) {
            const sx = x - dx
            if (sx >= 0 && sx < this.w) {
              const a = (y * this.w + x) * 4
              const b = (sy * this.w + sx) * 4
              buf[a] = S.base[b]
              buf[a + 1] = S.base[b + 1]
              buf[a + 2] = S.base[b + 2]
              buf[a + 3] = S.base[b + 3]
            }
            x++
          }
        }
        y++
      }
    }
    this.draw()
  },
  up () {
    if (this.pan) {
      this.pan = null
      return
    }
    if (!this.st) return
    this.st = null
    this.done()
  },
  done () {
    this.dirty = true
    this.renderBar()
    this.draw()
    this.paintPrev(this.cur)
    const fr = this.strip.querySelectorAll('.fr canvas')[this.cur]
    if (fr) fr.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(this.frames[this.cur]), this.w, this.h), 0, 0)
  },
  key (ev) {
    if (!this.frames.length) return
    const k = ev.key.toLowerCase()
    const map = { b: 'pencil', e: 'eraser', g: 'bucket', l: 'line', u: 'rect', o: 'ellipse', i: 'picker', v: 'move' }
    if (ev.ctrlKey || ev.metaKey) return
    if (map[k]) {
      this.tool = map[k]
      this.renderTools()
    } else if (k === '[' || k === ']') {
      this.size = Math.max(1, Math.min(32, this.size + (k === ']' ? 1 : -1)))
      this.renderTools()
      this.draw()
    } else if (k === 'm') {
      this.mirror = !this.mirror
      this.renderTools()
      this.draw()
    } else if (k === '+' || k === '=') this.zoomAt(1.25)
    else if (k === '-') this.zoomAt(0.8)
    else if (k === ',' || k === '.') {
      this.cur = (this.cur + (k === '.' ? 1 : -1) + this.frames.length) % this.frames.length
      this.renderStrip()
      this.draw()
      this.paintPrev(this.cur)
    } else if (k === 'delete') {
      this.pushPix()
      this.frames[this.cur].fill(0)
      this.done()
    }
  }
}

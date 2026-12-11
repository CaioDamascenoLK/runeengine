const PIN_C = { exec: '#ffffff', num: '#8cc63f', str: '#ea74a6', bool: '#e0485e', obj: '#4a8ef0', color: '#e0b23e', any: '#b9b5c9' }
const CAT_C = Object.fromEntries(R.CATS)
const NODE_HELP = {
  ev_start: 'Roda uma vez quando o objeto aparece na cena.',
  ev_tick: 'Roda o tempo todo, uns 60 quadros por segundo. Δ tempo é quanto tempo passou desde o último quadro.',
  ev_key: 'Roda quando a tecla escolhida é apertada.',
  ev_keyup: 'Roda quando a tecla escolhida é solta.',
  ev_click: 'Roda quando clicam (ou tocam) neste objeto.',
  ev_tap: 'Roda em qualquer clique na tela, e diz onde foi.',
  ev_collide: 'Roda quando este objeto encosta em outro. Precisa do componente Física nos dois.',
  ev_every: 'Roda de tantos em tantos segundos, como um relógio.',
  ev_custom: 'Roda quando alguém chama um evento com esse nome (Chamar Evento ou Avisar Todos).',
  ev_acao: 'Roda quando clicam num elemento da Interface HTML com data-acao igual a esse nome (vazio = qualquer um).',
  callfn: 'Chama uma função escrita nos módulos de código, passando a, b e c.',
  if: 'Segue por Verdadeiro ou por Falso, dependendo da condição.',
  seq: 'Roda as três saídas, uma depois da outra.',
  loop: 'Roda o Corpo várias vezes. Índice conta 0, 1, 2…',
  wait: 'Espera uns segundos e depois continua.',
  once: 'Só deixa passar na primeira vez.',
  flip: 'Alterna: uma vez sai por A, na outra por B.',
  chance: 'Sorteio: segue por “Deu” com a chance escolhida.',
  call: 'Dispara um Evento Personalizado num objeto.',
  broadcast: 'Dispara um Evento Personalizado em todos os objetos.',
  time: 'Quantos segundos o jogo já rodou.',
  self: 'O próprio objeto dono destas Runas.',
  find: 'Acha um objeto da cena pelo nome.',
  exists: 'Diz se ainda existe um objeto com esse nome.',
  pos: 'Lê a posição de um objeto.',
  setpos: 'Coloca o objeto numa posição.',
  move: 'Anda um pouco a partir de onde está.',
  rot: 'Gira um pouco a partir do ângulo atual.',
  setrot: 'Define o ângulo.',
  scale: 'Muda o tamanho (1 = normal).',
  show: 'Mostra ou esconde um objeto.',
  destroy: 'Tira o objeto do jogo.',
  clone: 'Cria uma cópia de um objeto (pode ser um modelo desligado).',
  dist: 'Distância entre dois objetos.',
  touching: 'Diz se dois objetos estão encostando.',
  name: 'O nome de um objeto.',
  ovar: 'Lê uma variável das Runas de outro objeto.',
  setovar: 'Muda uma variável das Runas de outro objeto.',
  settext: 'Troca o que um Texto escreve.',
  setcolor: 'Troca a cor de uma forma, texto ou malha 3D.',
  setimg: 'Troca a imagem de um sprite (ou a textura no 3D).',
  anim: 'Liga, desliga ou muda a velocidade da animação.',
  frame: 'Vai pra um quadro da animação.',
  flipx: 'Espelha o sprite (olhar pro outro lado).',
  alpha: 'Deixa transparente (0) ou opaco (1).',
  tween: 'Anima uma propriedade até um valor, com uma curva suave.',
  tweenpos: 'Anda suave até uma posição.',
  setvel: 'Define a velocidade da Física. Dá pra mudar só um eixo.',
  push: 'Soma velocidade, como um empurrão ou pulo.',
  ground: 'Diz se o objeto está apoiado em cima de algo.',
  vel: 'Lê a velocidade atual.',
  sound: 'Toca um efeito sonoro.',
  music: 'Troca a música com uma transição suave.',
  stopsnd: 'Para todos os sons e a música.',
  goto: 'Troca de cena.',
  layer_add: 'Mostra outra cena por cima desta, como uma camada: um menu de pausa, um HUD, um mapa.',
  layer_del: 'Tira uma cena que estava por cima.',
  restart: 'Começa a cena de novo.',
  quitgame: 'Fecha o jogo. Testando na Rune, só para o teste.',
  parts: 'Liga ou desliga as partículas de um objeto, ou solta uma rajada de uma vez.',
  solid: 'Liga ou desliga o “Sólido”: objetos sólidos não atravessam uns aos outros.',
  follow: 'Faz a câmera seguir um objeto.',
  shake: 'Treme a tela.',
  bg: 'Troca a cor de fundo.',
  save: 'Guarda as variáveis globais no navegador.',
  load: 'Recupera as variáveis globais guardadas.',
  held: 'Diz se uma tecla está apertada agora.',
  axis: 'Setas, WASD, o direcional e o analógico do controle viram números de −1 a 1. Ótimo pra andar.',
  ev_pad: 'Roda quando um botão do controle é apertado. Funciona com Xbox, PlayStation, Switch e genéricos.',
  ev_padup: 'Roda quando um botão do controle é solto.',
  pad_held: 'Diz se um botão do controle está apertado agora.',
  pad_stick: 'Quanto o analógico do controle está inclinado, de −1 a 1.',
  mouse: 'Onde está o mouse, e se está apertado.',
  get: 'Lê uma variável deste objeto.',
  set: 'Muda uma variável deste objeto.',
  add: 'Soma um valor numa variável deste objeto.',
  gget: 'Lê uma variável global (vale pro jogo todo).',
  gset: 'Muda uma variável global.',
  gadd: 'Soma num valor global, tipo pontos ou ouro.',
  cmp: 'Compara dois valores.',
  m_rand: 'Sorteia um número.',
  t_join: 'Junta pedaços de texto.',
  t_time: 'Transforma segundos em relógio, tipo 1:05.',
  print: 'Mostra uma mensagem na tela e no Console. Ótimo pra testar.',
  js: 'Roda um pedaço de JavaScript. As entradas viram a, b e c. O return vai pra saída.',
  jsx: 'Uma expressão JavaScript com a, b e c. Ex.: a * 2 + b'
}
const fold = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

const RUNE_TRACE = {
  enabled: false,
  id: '',
  owner: null,
  pins: new Map(),
  wires: new Map(),
  clear () {
    this.owner = null
    this.pins.clear()
    this.wires.clear()
  },
  use (e) {
    if (this.owner === e) return
    this.clear()
    this.owner = e
  },
  wire (e, l) {
    this.use(e)
    this.wires.set(JSON.stringify([l.a, l.ap, l.b, l.bp]), performance.now())
  },
  pin (e, node, io, pin, value) {
    this.use(e)
    let text
    try {
      text = value && typeof value === 'object' ? (value.name || value.id || (Array.isArray(value) ? '[' + value.length + ']' : '{…}')) : value
      text = String(text).slice(0, 200)
    } catch (err) {
      text = '{…}'
    }
    this.pins.set(JSON.stringify([node, io, pin]), text)
  },
  outputs (e, n, values) {
    for (const pin of R.NODES[n.t].outs) {
      if (pin[1] !== 'exec' && Object.hasOwn(values, pin[0])) this.pin(e, n.id, 'o', pin[0], values[pin[0]])
    }
  },
  target (id) {
    this.clear()
    this.id = id || ''
    GRAPH.cool()
  }
}

const GRAPH = {
  e: null,
  g: null,
  views: {},
  sel: new Set(),
  link: null,
  els: {},
  clip: null,
  hotT: new Map(),
  side: false,
  init () {
    const v = $('#vRunas')
    v.innerHTML = ''
    this.bar = h('div', { class: 'vbar' })
    this.wrap = h('div', { class: 'rn-wrap', tabindex: '0' })
    this.world = h('div', { class: 'rn-world' })
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    this.svg.setAttribute('class', 'rn-links')
    this.world.append(this.svg)
    this.box = h('div', { class: 'rn-box', hidden: true })
    this.sideEl = h('div', { class: 'rn-side', hidden: true })
    this.zoomEl = h('div', { class: 'rn-zoom' })
    this.help = h('div', { class: 'rn-help' }, 'Botão direito ou Espaço: nova runa · arraste dos pinos pra ligar · Alt + clique solta um fio')
    this.blank = h('div', { class: 'blank', hidden: true })
    this.dl = h('datalist', { id: 'rnEnts' })
    this.wrap.append(this.world, this.box, this.sideEl, this.zoomEl, this.help, this.dl)
    v.append(this.bar, h('div', { style: { position: 'relative', flex: 1, minHeight: 0, display: 'flex' } }, this.wrap, this.blank))
    this.wrap.addEventListener('pointerdown', ev => this.down(ev))
    this.wrap.addEventListener('pointermove', ev => this.move(ev))
    this.wrap.addEventListener('pointerup', ev => this.up(ev))
    this.wrap.addEventListener('pointercancel', ev => this.up(ev))
    this.wrap.addEventListener('wheel', ev => this.wheel(ev), { passive: false })
    this.wrap.addEventListener('contextmenu', ev => ev.preventDefault())
    this.wrap.addEventListener('dblclick', ev => {
      if (ev.target === this.wrap || ev.target === this.world) this.palette(ev.clientX, ev.clientY)
    })
    const zb = (icon, t, fn) => h('button', { class: 'bsm', title: t, onclick: fn }, ic(icon))
    this.zoomTxt = h('span', null, '100%')
    this.zoomEl.append(zb('minus', 'Afastar', () => this.zoomBy(1 / 1.2)), this.zoomTxt, zb('plus', 'Aproximar', () => this.zoomBy(1.2)), zb('focus', 'Enquadrar tudo (F)', () => this.frameAll()))
    const loop = () => {
      requestAnimationFrame(loop)
      if (RUNE_TRACE.enabled && ED.tab === 'runas' && this.g && FRASES.mode() !== 'frases') this.paintTrace()
      if (!this.hotT.size) return
      const now = performance.now()
      for (const [id, t] of this.hotT) {
        if (now - t > 200) {
          const el = this.els[id]
          if (el) el.classList.remove('hot')
          this.hotT.delete(id)
        }
      }
    }
    requestAnimationFrame(loop)
  },
  reset () {
    RUNE_TRACE.target(null)
    this.views = {}
    this.sel.clear()
    this.link = null
    this.e = null
    this.g = null
  },
  vw () {
    const id = this.e ? this.e.id : '_'
    if (!this.views[id]) this.views[id] = { x: 40, y: 40, z: 1 }
    return this.views[id]
  },
  load () {
    if (!this.wrap) return
    const e = selEnt()
    if (e !== this.e) {
      this.sel.clear()
      this.link = null
      RUNE_TRACE.target(e && e.id)
    }
    this.e = e
    this.g = e && e.c.runas ? e.c.runas : null
    this.renderBar()
    this.blank.hidden = !!this.g
    this.blank.innerHTML = ''
    if (FRASES.el) FRASES.el.hidden = true
    this.wrap.style.display = ''
    if (!e) {
      this.blank.append(h('div', null, h('div', { class: 'runeglyph' }, 'ᚱ'), h('h3', null, 'Escolha um objeto'), h('p', null, 'As Runas moram dentro de cada objeto. Selecione um na lista de Objetos ou clicando na cena.')))
      return
    }
    if (!this.g) {
      const b = h('button', { class: 'bsm pri', style: { height: '34px', padding: '0 16px' }, onclick: () => addComp(e, 'runas') }, ic('rune'), 'Adicionar Runas')
      this.blank.append(h('div', null, h('div', { class: 'runeglyph' }, 'ᚱ'), h('h3', null, `“${e.name}” ainda não tem Runas`), h('p', null, 'Com Runas você programa ligando blocos: “quando apertar Espaço → pular”, “a cada segundo → somar ponto”.'), b))
      return
    }
    this.dl.innerHTML = ''
    for (const x of scene().ents) this.dl.append(h('option', { value: x.name }))
    FRASES.ensure()
    const fr = FRASES.mode() === 'frases'
    this.wrap.style.display = fr ? 'none' : ''
    FRASES.el.hidden = !fr
    if (fr) {
      FRASES.render()
      if (this.side) this.renderSide()
      return
    }
    const fresh = !this.views[e.id]
    this.render()
    if (fresh && this.g.nodes.length) {
      this.frameAll()
      const v = this.vw()
      if (v.z > 1) this.zoomBy(1 / v.z)
    }
    if (this.side) this.renderSide()
  },
  renderBar () {
    const b = this.bar
    b.innerHTML = ''
    const e = this.e
    b.append(h('span', { class: 'lbl', style: { color: 'var(--tx)', fontWeight: 600 } }, e ? e.name : 'Runas'))
    if (!this.g) return
    const fr = FRASES.mode() === 'frases'
    const W = FRASES.L().w
    const seg = h('div', { class: 'seg' })
    seg.append(h('button', { class: 'bsm' + (fr ? ' on' : ''), onclick: () => FRASES.setMode('frases') }, ic('text'), W.frases), h('button', { class: 'bsm' + (fr ? '' : ' on'), onclick: () => FRASES.setMode('diagrama') }, ic('rune'), W.diagrama))
    b.append(h('i', { class: 'sep' }), seg, h('i', { class: 'sep' }))
    if (fr) {
      b.append(h('button', {
        class: 'bsm' + (this.side ? ' on' : ''),
        title: 'Variáveis deste objeto',
        onclick: () => {
          this.side = !this.side
          this.renderBar()
          this.renderSide()
        }
      }, ic('vars'), 'Variáveis'))
      b.append(h('i', { class: 'grow' }))
      b.append(h('span', { class: 'lbl' }, `${this.g.nodes.length} runas`))
      b.append(h('button', { class: 'bsm', 'data-undo': '', title: 'Desfazer (Ctrl+Z)', onclick: undo }, ic('undo')))
      b.append(h('button', { class: 'bsm', 'data-redo': '', title: 'Refazer (Ctrl+Y)', onclick: redo }, ic('redo')))
      updUndo()
      return
    }
    b.append(h('button', { class: 'bsm' + (RUNE_TRACE.enabled ? ' on' : ''), 'aria-pressed': String(RUNE_TRACE.enabled), onclick: () => {
      RUNE_TRACE.enabled = !RUNE_TRACE.enabled
      RUNE_TRACE.target(e.id)
      if (ED.game) ED.game.o.trace = RUNE_TRACE.enabled ? RUNE_TRACE : null
      this.render()
    } }, T('Depurar fios')))
    this.instance = null
    if (RUNE_TRACE.enabled) {
      this.instance = h('select', { class: 'sel2', 'aria-label': T('Instância em execução'), onchange: ev => {
        RUNE_TRACE.target(ev.target.value)
        ev.target.blur()
      } })
      b.append(this.instance)
      this.traceNext = 0
    }
    b.append(h('button', {
      class: 'bsm pri',
      onclick: () => {
        const r = this.wrap.getBoundingClientRect()
        this.palette(r.left + r.width / 2 - 100, r.top + 60)
      }
    }, ic('plus'), 'Runa'))
    b.append(h('button', {
      class: 'bsm' + (this.side ? ' on' : ''),
      title: 'Variáveis deste objeto',
      onclick: () => {
        this.side = !this.side
        this.renderBar()
        this.renderSide()
      }
    }, ic('vars'), 'Variáveis'))
    b.append(h('button', { class: 'bsm', title: 'Enquadrar tudo (F)', onclick: () => this.frameAll() }, ic('focus'), 'Enquadrar'))
    b.append(h('i', { class: 'grow' }))
    b.append(h('span', { class: 'lbl' }, `${this.g.nodes.length} runas`))
    b.append(h('button', { class: 'bsm', 'data-undo': '', title: 'Desfazer (Ctrl+Z)', onclick: undo }, ic('undo')))
    b.append(h('button', { class: 'bsm', 'data-redo': '', title: 'Refazer (Ctrl+Y)', onclick: redo }, ic('redo')))
    b.append(h('button', { class: 'bsm', title: 'Como funcionam as Runas', onclick: showRunasHelp }, ic('help')))
    updUndo()
  },
  apply () {
    const v = this.vw()
    this.world.style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.z})`
    const s1 = 24 * v.z
    const s2 = 120 * v.z
    this.wrap.style.backgroundImage = 'linear-gradient(#ffffff09 1px, transparent 1px), linear-gradient(90deg, #ffffff09 1px, transparent 1px), linear-gradient(#ffffff12 1px, transparent 1px), linear-gradient(90deg, #ffffff12 1px, transparent 1px)'
    this.wrap.style.backgroundSize = `${s1}px ${s1}px, ${s1}px ${s1}px, ${s2}px ${s2}px, ${s2}px ${s2}px`
    this.wrap.style.backgroundPosition = `${v.x}px ${v.y}px, ${v.x}px ${v.y}px, ${v.x}px ${v.y}px, ${v.x}px ${v.y}px`
    this.zoomTxt.textContent = Math.round(v.z * 100) + '%'
  },
  render () {
    for (const el of Object.values(this.els)) el.remove()
    this.els = {}
    this.apply()
    if (!this.g) return
    for (const n of this.g.nodes) {
      const el = this.nodeEl(n)
      this.els[n.id] = el
      this.world.append(el)
    }
    this.lines()
    this.renderBar()
    if (FRASES.el && !FRASES.el.hidden) FRASES.render()
  },
  pinType (nid, pin, io) {
    const n = this.g.nodes.find(x => x.id === nid)
    const d = n && R.NODES[n.t]
    if (!d) return 'any'
    const p = (io === 'o' ? d.outs : d.ins).find(x => x[0] === pin)
    return p ? p[1] : 'any'
  },
  linked (nid, pin, io) {
    return this.g.links.some(l => io === 'o' ? l.a === nid && l.ap === pin : l.b === nid && l.bp === pin)
  },
  propCtl (n, pr) {
    const [key, type, def, label, ext] = pr
    const v = n.p[key] === undefined ? def : n.p[key]
    const set = val => {
      mark('rp:' + n.id + key)
      n.p[key] = val
      touch()
    }
    let el
    const sel = (opts, extra) => {
      const s = h('select', { class: 'sel2' })
      for (const [a, b] of opts) s.append(h('option', { value: a }, b))
      if (extra) s.append(h('option', { value: '__new' }, extra))
      s.value = v
      if (s.value !== String(v) && v) {
        s.append(h('option', { value: v }, v + ' (?)'))
        s.value = v
      }
      s.onchange = async () => {
        if (s.value === '__new') {
          const nm = await promptText(type === 'gvar' ? 'Nova variável global' : 'Nova variável', 'Nome (sem espaços)', '')
          const clean = nm ? nm.replace(/[^\wÀ-ÿ]/g, '') : ''
          if (!clean) {
            s.value = v
            return
          }
          mark()
          if (type === 'gvar') ensureGlobal(clean, 0)
          else if (!(this.g.vars || []).find(x => x.name === clean)) this.g.vars.push({ name: clean, type: 'num', value: 0 })
          n.p[key] = clean
          touch()
          this.render()
          if (this.side) this.renderSide()
          return
        }
        set(s.value)
        if (type === 'var' || type === 'gvar') this.retitle(n)
      }
      return s
    }
    if (type === 'key') el = sel(R.KEYS)
    else if (type === 'pad') el = sel(R.PADS)
    else if (type === 'var') el = sel([['', '— escolha —']].concat((this.g.vars || []).map(x => [x.name, x.name])), '＋ Nova variável…')
    else if (type === 'gvar') el = sel([['', '— escolha —']].concat(ED.P.globals.map(x => [x.name, x.name])), '＋ Nova global…')
    else if (type === 'image' || type === 'audio') el = sel([['', '— nenhum —']].concat(assetsOf(type).map(a => [a.id, a.name])))
    else if (type === 'scene') el = sel([['', '— escolha —']].concat(ED.P.scenes.map(s => [s.id, s.name])))
    else if (type === 'prop') el = sel(R.PROPS)
    else if (type === 'ease') el = sel(R.EASE_N)
    else if (type === 'cmp') el = sel(R.CMP)
    else if (type === 'select') el = sel(ext)
    else if (type === 'bool') {
      el = h('input', { type: 'checkbox', checked: !!v })
      el.onchange = () => set(el.checked)
    } else if (type === 'color') {
      el = h('input', { type: 'color', value: v || '#ffffff' })
      el.oninput = () => set(el.value)
    } else if (type === 'code') {
      el = h('textarea', { spellcheck: 'false', value: v })
      el.oninput = () => set(el.value)
      el.onkeydown = ev => {
        ev.stopPropagation()
        if (ev.key === 'Tab') {
          ev.preventDefault()
          el.setRangeText('  ', el.selectionStart, el.selectionEnd, 'end')
          set(el.value)
        }
      }
    } else if (type === 'num') {
      el = h('input', { class: 'in', type: 'number', step: 'any', value: v })
      el.oninput = () => set(parseFloat(el.value) || 0)
    } else {
      el = h('input', { class: 'in', type: 'text', value: v, spellcheck: 'false' })
      el.oninput = () => set(el.value)
    }
    return h('label', null, label, el)
  },
  inCtl (n, pin) {
    const [key, type, def] = pin
    const v = n.p[key] === undefined ? def : n.p[key]
    const set = val => {
      mark('rp:' + n.id + key)
      n.p[key] = val
      touch()
    }
    let el
    if (type === 'num') {
      el = h('input', { class: 'in', type: 'number', step: 'any', value: v })
      el.oninput = () => set(parseFloat(el.value) || 0)
    } else if (type === 'bool') {
      el = h('input', { type: 'checkbox', checked: !!v })
      el.onchange = () => set(el.checked)
    } else if (type === 'color') {
      el = h('input', { type: 'color', value: v || '#ffffff' })
      el.oninput = () => set(el.value)
    } else if (type === 'obj') {
      el = h('input', { class: 'in', type: 'text', value: v || '', placeholder: 'Este', list: 'rnEnts', spellcheck: 'false' })
      el.oninput = () => set(el.value)
    } else {
      el = h('input', { class: 'in', type: 'text', value: v === null || v === undefined ? '' : v, spellcheck: 'false' })
      el.oninput = () => set(el.value)
    }
    return el
  },
  title (n, d) {
    if (['get', 'set', 'add', 'gget', 'gset', 'gadd'].includes(n.t) && n.p.name) return `${d.title} · ${n.p.name}`
    if ((n.t === 'ev_key' || n.t === 'ev_keyup' || n.t === 'held') && n.p.key) return `${d.title} · ${R.keyLabel(n.p.key)}`
    if (n.t === 'ev_custom' && n.p.name) return `${d.title} · ${n.p.name}`
    return d.title
  },
  retitle (n) {
    const el = this.els[n.id]
    const d = R.NODES[n.t]
    if (el && d) el.querySelector('.rn-title').textContent = this.title(n, d)
  },
  nodeEl (n) {
    const d = R.NODES[n.t]
    if (!n.p) n.p = {}
    const el = h('div', { class: 'rn-node' + (this.sel.has(n.id) ? ' sel' : ''), 'data-id': n.id })
    el.style.left = n.x + 'px'
    el.style.top = n.y + 'px'
    if (!d) {
      el.style.setProperty('--cc', '#555')
      el.append(h('div', { class: 'rn-head' }, h('span', { class: 'rn-title' }, `Runa desconhecida (${n.t})`)))
      return el
    }
    el.style.setProperty('--cc', CAT_C[d.cat] || '#666')
    if (d.pure) el.classList.add('pure')
    const head = h('div', { class: 'rn-head', title: NODE_HELP[n.t] || d.title }, d.ev ? h('i', { class: 'evi' }) : null, h('span', { class: 'rn-title' }, this.title(n, d)))
    el.append(head)
    const body = h('div', { class: 'rn-body' })
    if (d.props.length) {
      const pr = h('div', { class: 'rn-props' })
      for (const p of d.props) pr.append(this.propCtl(n, p))
      for (const s of pr.querySelectorAll('select')) s.addEventListener('change', () => this.retitle(n))
      body.append(pr)
    }
    const ins = h('div', { class: 'rn-col rn-ins' })
    const outs = h('div', { class: 'rn-col rn-outs' })
    for (const p of d.ins) {
      const on = this.linked(n.id, p[0], 'i')
      const dot = h('span', { class: 'rn-dot' + (p[1] === 'exec' ? ' exec' : '') + (on ? ' on' : ''), 'data-n': n.id, 'data-p': p[0], 'data-io': 'i', 'data-t': p[1], title: p[3] || '' })
      dot.style.setProperty('--pc', PIN_C[p[1]] || '#aaa')
      const row = h('div', { class: 'rn-pin' }, dot)
      if (p[3]) row.append(h('span', null, p[3]))
      if (p[1] !== 'exec' && !on) row.append(this.inCtl(n, p))
      if (RUNE_TRACE.enabled && p[1] !== 'exec') row.append(this.traceBadge(n.id, 'i', p[0]))
      ins.append(row)
    }
    for (const p of d.outs) {
      const on = this.linked(n.id, p[0], 'o')
      const dot = h('span', { class: 'rn-dot' + (p[1] === 'exec' ? ' exec' : '') + (on ? ' on' : ''), 'data-n': n.id, 'data-p': p[0], 'data-io': 'o', 'data-t': p[1], title: p[3] || '' })
      dot.style.setProperty('--pc', PIN_C[p[1]] || '#aaa')
      const row = h('div', { class: 'rn-pin' })
      if (p[3]) row.append(h('span', null, p[3]))
      if (RUNE_TRACE.enabled && p[1] !== 'exec') row.append(this.traceBadge(n.id, 'o', p[0]))
      row.append(dot)
      outs.append(row)
    }
    if (d.ins.length || d.outs.length) body.append(h('div', { class: 'rn-pins' }, ins, outs))
    el.append(body)
    for (const inp of el.querySelectorAll('input, select, textarea')) {
      inp.addEventListener('pointerdown', ev => ev.stopPropagation())
      inp.addEventListener('keydown', ev => {
        if (ev.key === 'Enter' && inp.tagName === 'INPUT') inp.blur()
      })
    }
    return el
  },
  dotOf (nid, pin, io) {
    const el = this.els[nid]
    return el ? el.querySelector(`.rn-dot[data-p="${pin}"][data-io="${io}"]`) : null
  },
  pinXY (dot) {
    const v = this.vw()
    const wr = this.world.getBoundingClientRect()
    const r = dot.getBoundingClientRect()
    return [(r.left + r.width / 2 - wr.left) / v.z, (r.top + r.height / 2 - wr.top) / v.z]
  },
  curve (a, b) {
    const dx = Math.max(40, Math.abs(b[0] - a[0]) * 0.5)
    return `M ${a[0]} ${a[1]} C ${a[0] + dx} ${a[1]} ${b[0] - dx} ${b[1]} ${b[0]} ${b[1]}`
  },
  lines () {
    if (!this.g || !this.svg || ED.tab !== 'runas') return
    for (const p of Array.from(this.svg.querySelectorAll('path:not(.tmp)'))) p.remove()
    for (const l of this.g.links) {
      const da = this.dotOf(l.a, l.ap, 'o')
      const db = this.dotOf(l.b, l.bp, 'i')
      if (!da || !db) continue
      const t = da.dataset.t
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      p.setAttribute('d', this.curve(this.pinXY(da), this.pinXY(db)))
      p.setAttribute('class', (t === 'exec' ? 'exec' : '') + (this.link === l ? ' sel' : ''))
      if (t !== 'exec') p.style.stroke = PIN_C[t] || '#aaa'
      p._traceKey = JSON.stringify([l.a, l.ap, l.b, l.bp])
      p._l = l
      p.addEventListener('pointerdown', ev => {
        ev.stopPropagation()
        this.link = l
        this.sel.clear()
        this.paintSel()
        this.lines()
        if (ev.button === 2) {
          menu({ x: ev.clientX, y: ev.clientY }, [{ label: 'Apagar ligação', icon: 'trash', act: () => this.delLink(l) }])
        }
      })
      this.svg.append(p)
    }
  },
  paintSel () {
    for (const [id, el] of Object.entries(this.els)) el.classList.toggle('sel', this.sel.has(id))
  },
  local (ev) {
    const r = this.wrap.getBoundingClientRect()
    const v = this.vw()
    return [(ev.clientX - r.left - v.x) / v.z, (ev.clientY - r.top - v.y) / v.z]
  },
  down (ev) {
    if (!this.g) return
    this.wrap.focus({ preventScroll: true })
    closePop()
    const dot = ev.target.closest('.rn-dot')
    const node = ev.target.closest('.rn-node')
    this.wrap.setPointerCapture(ev.pointerId)
    this.lastM = this.local(ev)
    if (dot && ev.button === 0) {
      const nid = dot.dataset.n
      const pin = dot.dataset.p
      const io = dot.dataset.io
      if (ev.altKey) {
        this.breakPin(nid, pin, io)
        return
      }
      if (io === 'i' && dot.dataset.t !== 'exec') {
        const l = this.g.links.find(x => x.b === nid && x.bp === pin)
        if (l) {
          mark()
          this.g.links = this.g.links.filter(x => x !== l)
          this.relink = true
          this.ld = { nid: l.a, pin: l.ap, io: 'o', t: this.pinType(l.a, l.ap, 'o'), marked: true }
          this.refreshNode(nid)
          this.startTmp()
          this.moveTmp(ev)
          return
        }
      }
      this.ld = { nid, pin, io, t: dot.dataset.t }
      this.startTmp()
      this.moveTmp(ev)
      return
    }
    if (node && ev.button === 0) {
      const id = node.dataset.id
      if (ev.shiftKey || ev.ctrlKey) {
        if (this.sel.has(id)) this.sel.delete(id)
        else this.sel.add(id)
      } else if (!this.sel.has(id)) {
        this.sel.clear()
        this.sel.add(id)
      }
      this.link = null
      this.paintSel()
      this.lines()
      if (this.sel.has(id)) {
        const st = {}
        for (const sid of this.sel) {
          const n = this.g.nodes.find(x => x.id === sid)
          if (n) st[sid] = [n.x, n.y]
        }
        this.nd = { st, sx: ev.clientX, sy: ev.clientY, moved: false }
      }
      return
    }
    if (ev.button === 1 || ev.button === 2 || (ev.button === 0 && this.space)) {
      const v = this.vw()
      this.pan = { sx: ev.clientX, sy: ev.clientY, x: v.x, y: v.y, moved: false, btn: ev.button }
      return
    }
    if (ev.button === 0) {
      const r = this.wrap.getBoundingClientRect()
      this.bs = { x: ev.clientX - r.left, y: ev.clientY - r.top, add: ev.shiftKey, base: new Set(this.sel) }
      if (!ev.shiftKey) this.sel.clear()
      this.link = null
      this.paintSel()
      this.lines()
    }
  },
  startTmp () {
    this.tmp = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    this.tmp.setAttribute('class', 'tmp' + (this.ld.t === 'exec' ? ' exec' : ''))
    if (this.ld.t !== 'exec') this.tmp.style.stroke = PIN_C[this.ld.t] || '#aaa'
    this.svg.append(this.tmp)
  },
  moveTmp (ev) {
    const dot = this.dotOf(this.ld.nid, this.ld.pin, this.ld.io)
    if (!dot || !this.tmp) return
    const a = this.pinXY(dot)
    const b = this.local(ev)
    this.tmp.setAttribute('d', this.ld.io === 'o' ? this.curve(a, b) : this.curve(b, a))
  },
  move (ev) {
    if (!this.g) return
    this.lastM = this.local(ev)
    this.lastC = [ev.clientX, ev.clientY]
    if (this.ld) {
      this.moveTmp(ev)
      return
    }
    if (this.nd) {
      const v = this.vw()
      const dx = (ev.clientX - this.nd.sx) / v.z
      const dy = (ev.clientY - this.nd.sy) / v.z
      if (!this.nd.moved && Math.hypot(dx, dy) < 3) return
      if (!this.nd.moved) {
        mark()
        this.nd.moved = true
      }
      for (const [id, p] of Object.entries(this.nd.st)) {
        const n = this.g.nodes.find(x => x.id === id)
        if (!n) continue
        n.x = Math.round((p[0] + dx) / 4) * 4
        n.y = Math.round((p[1] + dy) / 4) * 4
        const el = this.els[id]
        el.style.left = n.x + 'px'
        el.style.top = n.y + 'px'
      }
      this.lines()
      return
    }
    if (this.pan) {
      const dx = ev.clientX - this.pan.sx
      const dy = ev.clientY - this.pan.sy
      if (Math.hypot(dx, dy) > 3) this.pan.moved = true
      const v = this.vw()
      v.x = this.pan.x + dx
      v.y = this.pan.y + dy
      this.apply()
      this.wrap.classList.add('panning')
      return
    }
    if (this.bs) {
      const r = this.wrap.getBoundingClientRect()
      const x = ev.clientX - r.left
      const y = ev.clientY - r.top
      const x0 = Math.min(x, this.bs.x)
      const y0 = Math.min(y, this.bs.y)
      const w = Math.abs(x - this.bs.x)
      const hh = Math.abs(y - this.bs.y)
      Object.assign(this.box.style, { left: x0 + 'px', top: y0 + 'px', width: w + 'px', height: hh + 'px' })
      this.box.hidden = w < 3 && hh < 3
      const sel = new Set(this.bs.add ? this.bs.base : [])
      for (const [id, el] of Object.entries(this.els)) {
        const er = el.getBoundingClientRect()
        const ex = er.left - r.left
        const ey = er.top - r.top
        if (ex < x0 + w && ex + er.width > x0 && ey < y0 + hh && ey + er.height > y0) sel.add(id)
      }
      this.sel = sel
      this.paintSel()
    }
  },
  up (ev) {
    if (this.ld) {
      const ld = this.ld
      this.ld = null
      if (this.tmp) this.tmp.remove()
      this.tmp = null
      const t = document.elementFromPoint(ev.clientX, ev.clientY)
      const dot = t && t.closest ? t.closest('.rn-dot') : null
      if (dot && dot.dataset.io !== ld.io && dot.dataset.n !== ld.nid) {
        const out = ld.io === 'o' ? ld : { nid: dot.dataset.n, pin: dot.dataset.p, t: dot.dataset.t }
        const inn = ld.io === 'i' ? ld : { nid: dot.dataset.n, pin: dot.dataset.p, t: dot.dataset.t }
        if ((out.t === 'exec') === (inn.t === 'exec')) {
          this.connect(out.nid, out.pin, inn.nid, inn.pin, ld.marked)
          return
        }
        toast('Fio branco (ordem) só liga em pino branco; fio colorido (valor) só em pino colorido.', 'err')
      } else if (!dot && ev.clientX !== undefined) {
        this.palette(ev.clientX, ev.clientY, ld)
      }
      if (ld.marked) {
        touch()
        this.render()
      }
      return
    }
    if (this.nd) {
      if (this.nd.moved) touch()
      this.nd = null
      return
    }
    if (this.pan) {
      const p = this.pan
      this.pan = null
      this.wrap.classList.remove('panning')
      if (!p.moved && p.btn === 2 && ev.clientX !== undefined) {
        const node = ev.target.closest && ev.target.closest('.rn-node')
        if (node) this.nodeMenu(node.dataset.id, ev.clientX, ev.clientY)
        else this.palette(ev.clientX, ev.clientY)
      }
      return
    }
    if (this.bs) {
      this.bs = null
      this.box.hidden = true
    }
  },
  wheel (ev) {
    ev.preventDefault()
    if (!this.g) return
    const k = Math.pow(1.0015, -ev.deltaY * (ev.deltaMode === 1 ? 30 : 1))
    const r = this.wrap.getBoundingClientRect()
    this.zoomBy(k, ev.clientX - r.left, ev.clientY - r.top)
  },
  zoomBy (k, cx, cy) {
    const v = this.vw()
    const r = this.wrap.getBoundingClientRect()
    const px = cx === undefined ? r.width / 2 : cx
    const py = cy === undefined ? r.height / 2 : cy
    const nz = Math.max(0.3, Math.min(1.8, v.z * k))
    v.x = px - (px - v.x) * nz / v.z
    v.y = py - (py - v.y) * nz / v.z
    v.z = nz
    this.apply()
  },
  frameAll () {
    if (!this.g || !this.g.nodes.length) return
    const r = this.wrap.getBoundingClientRect()
    let x0 = Infinity
    let y0 = Infinity
    let x1 = -Infinity
    let y1 = -Infinity
    const v = this.vw()
    for (const n of this.g.nodes) {
      const el = this.els[n.id]
      const w = el ? el.offsetWidth : 180
      const hh = el ? el.offsetHeight : 80
      x0 = Math.min(x0, n.x)
      y0 = Math.min(y0, n.y)
      x1 = Math.max(x1, n.x + w)
      y1 = Math.max(y1, n.y + hh)
    }
    const z = Math.max(0.3, Math.min(1.2, Math.min((r.width - 80) / (x1 - x0), (r.height - 80) / (y1 - y0))))
    v.z = z
    v.x = (r.width - (x1 - x0) * z) / 2 - x0 * z
    v.y = (r.height - (y1 - y0) * z) / 2 - y0 * z
    this.apply()
    this.lines()
  },
  connect (an, ap, bn, bp, marked) {
    if (!marked) mark()
    const ta = this.pinType(an, ap, 'o')
    this.g.links = this.g.links.filter(l => !(l.b === bn && l.bp === bp && ta !== 'exec') && !(ta === 'exec' && l.a === an && l.ap === ap))
    this.g.links.push({ a: an, ap, b: bn, bp })
    touch()
    this.render()
  },
  refreshNode (nid) {
    const n = this.g.nodes.find(x => x.id === nid)
    if (!n || !this.els[nid]) return
    const el = this.nodeEl(n)
    this.els[nid].replaceWith(el)
    this.els[nid] = el
    this.lines()
  },
  breakPin (nid, pin, io) {
    const before = this.g.links.length
    const keep = this.g.links.filter(l => !(io === 'o' ? l.a === nid && l.ap === pin : l.b === nid && l.bp === pin))
    if (keep.length === before) return
    mark()
    this.g.links = keep
    touch()
    this.render()
  },
  delLink (l) {
    mark()
    this.g.links = this.g.links.filter(x => x !== l)
    this.link = null
    touch()
    this.render()
  },
  delSel () {
    if (this.link) {
      this.delLink(this.link)
      return
    }
    if (!this.sel.size) return
    mark()
    this.g.nodes = this.g.nodes.filter(n => !this.sel.has(n.id))
    this.g.links = this.g.links.filter(l => !this.sel.has(l.a) && !this.sel.has(l.b))
    this.sel.clear()
    touch()
    this.render()
  },
  copy () {
    if (!this.sel.size) return
    const nodes = this.g.nodes.filter(n => this.sel.has(n.id))
    const links = this.g.links.filter(l => this.sel.has(l.a) && this.sel.has(l.b))
    this.clip = JSON.parse(JSON.stringify({ nodes, links }))
    toast(`${nodes.length} runa${nodes.length === 1 ? '' : 's'} copiada${nodes.length === 1 ? '' : 's'}.`)
  },
  paste (at) {
    if (!this.clip || !this.g) return
    mark()
    const map = {}
    const x0 = Math.min(...this.clip.nodes.map(n => n.x))
    const y0 = Math.min(...this.clip.nodes.map(n => n.y))
    const p = at || [x0 + 40, y0 + 40]
    this.sel.clear()
    for (const n of this.clip.nodes) {
      const c = JSON.parse(JSON.stringify(n))
      c.id = R.uid('n')
      map[n.id] = c.id
      c.x = Math.round(p[0] + n.x - x0)
      c.y = Math.round(p[1] + n.y - y0)
      this.g.nodes.push(c)
      this.sel.add(c.id)
    }
    for (const l of this.clip.links) this.g.links.push({ a: map[l.a], ap: l.ap, b: map[l.b], bp: l.bp })
    touch()
    this.render()
  },
  nodeMenu (id, x, y) {
    if (!this.sel.has(id)) {
      this.sel.clear()
      this.sel.add(id)
      this.paintSel()
    }
    const n = this.g.nodes.find(q => q.id === id)
    const d = n && R.NODES[n.t]
    menu({ x, y }, [
      { head: d ? d.title : 'Runa' },
      d && NODE_HELP[n.t] ? { label: NODE_HELP[n.t], disabled: true, act: () => {} } : null,
      { label: 'Duplicar', icon: 'copy', kbd: 'Ctrl+D', act: () => {
        this.copy()
        this.paste()
      } },
      { label: 'Copiar', icon: 'copy', kbd: 'Ctrl+C', act: () => this.copy() },
      { label: 'Soltar todos os fios', icon: 'link', act: () => {
        mark()
        this.g.links = this.g.links.filter(l => !this.sel.has(l.a) && !this.sel.has(l.b))
        touch()
        this.render()
      } },
      '-',
      { label: 'Apagar', icon: 'trash', kbd: 'Del', act: () => this.delSel() }
    ])
  },
  items (from) {
    const out = []
    const fits = d => {
      if (!from) return true
      if (from.io === 'o') return from.t === 'exec' ? d.ins.some(p => p[1] === 'exec') : d.ins.some(p => p[1] !== 'exec')
      return from.t === 'exec' ? d.outs.some(p => p[1] === 'exec') : d.outs.some(p => p[1] !== 'exec')
    }
    for (const d of Object.values(R.NODES)) {
      if (!fits(d)) continue
      if (from && from.io === 'o' && d.ev) continue
      out.push({ t: d.id, title: d.title, cat: d.cat, help: NODE_HELP[d.id] || '' })
    }
    for (const v of (this.g.vars || [])) {
      if (fits(R.NODES.get)) out.push({ t: 'get', title: `Obter ${v.name}`, cat: 'Variáveis', p: { name: v.name }, help: 'Variável deste objeto' })
      if (fits(R.NODES.set)) out.push({ t: 'set', title: `Definir ${v.name}`, cat: 'Variáveis', p: { name: v.name }, help: 'Variável deste objeto' })
    }
    for (const v of ED.P.globals) {
      if (fits(R.NODES.gget)) out.push({ t: 'gget', title: `Obter global ${v.name}`, cat: 'Variáveis', p: { name: v.name }, help: 'Variável global' })
      if (fits(R.NODES.gset)) out.push({ t: 'gset', title: `Definir global ${v.name}`, cat: 'Variáveis', p: { name: v.name }, help: 'Variável global' })
      if (fits(R.NODES.gadd)) out.push({ t: 'gadd', title: `Somar na global ${v.name}`, cat: 'Variáveis', p: { name: v.name }, help: 'Variável global' })
    }
    const order = R.CATS.map(c => c[0])
    return out.sort((a, b) => order.indexOf(a.cat) - order.indexOf(b.cat))
  },
  palette (cx, cy, from) {
    if (!this.g) return
    const r = this.wrap.getBoundingClientRect()
    const v = this.vw()
    const wx = (cx - r.left - v.x) / v.z
    const wy = (cy - r.top - v.y) / v.z
    const el = h('div', { class: 'pop', style: { width: '300px' } })
    const q = h('input', { class: 'search', placeholder: 'Procurar runa…', spellcheck: 'false', style: { width: '100%', marginBottom: '4px' } })
    const list = h('div')
    el.append(q, list)
    const all = this.items(from)
    let shown = []
    let hl = 0
    const make = it => {
      closePop()
      this.create(it, wx, wy, from)
    }
    const draw = () => {
      list.innerHTML = ''
      const f = fold(q.value.trim())
      shown = all.filter(it => !f || fold(it.title).includes(f) || fold(it.cat).includes(f) || fold(it.help).includes(f))
      hl = Math.min(hl, Math.max(0, shown.length - 1))
      let cat = null
      shown.forEach((it, i) => {
        if (it.cat !== cat && !f) {
          cat = it.cat
          list.append(h('div', { class: 'mh' }, cat))
        }
        const b = h('button', { class: 'mi' + (i === hl ? ' hl' : ''), title: it.help || null, onclick: () => make(it) }, h('i', { class: 'dot', style: { background: CAT_C[it.cat] || '#888' } }), h('span', { class: 'tx' }, h('span', null, it.title), f && it.help ? h('span', { class: 'msub' }, it.help) : null))
        b.onmouseenter = () => {
          hl = i
          for (const x of list.querySelectorAll('.mi')) x.classList.remove('hl')
          b.classList.add('hl')
        }
        list.append(b)
      })
      if (!shown.length) list.append(h('div', { class: 'empty-note' }, 'Nenhuma runa com esse nome.'))
    }
    q.oninput = () => {
      hl = 0
      draw()
    }
    q.onkeydown = ev => {
      ev.stopPropagation()
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
        ev.preventDefault()
        hl = Math.max(0, Math.min(shown.length - 1, hl + (ev.key === 'ArrowDown' ? 1 : -1)))
        const btns = list.querySelectorAll('.mi')
        btns.forEach((b, i) => b.classList.toggle('hl', i === hl))
        if (btns[hl]) btns[hl].scrollIntoView({ block: 'nearest' })
      } else if (ev.key === 'Enter') {
        ev.preventDefault()
        if (shown[hl]) make(shown[hl])
      } else if (ev.key === 'Escape') closePop()
    }
    draw()
    openPop(el, { x: cx, y: cy })
    setTimeout(() => q.focus(), 0)
  },
  create (it, x, y, from) {
    mark()
    const n = { id: R.uid('n'), t: it.t, x: Math.round(x / 4) * 4, y: Math.round(y / 4) * 4, p: Object.assign(defaultsOf(it.t), it.p || {}) }
    this.g.nodes.push(n)
    if (from) {
      const d = R.NODES[it.t]
      if (from.io === 'o') {
        const cands = d.ins.filter(p => (p[1] === 'exec') === (from.t === 'exec'))
        const pin = cands.find(p => p[1] === from.t) || cands[0]
        if (pin) {
          if (from.t !== 'exec') this.g.links = this.g.links.filter(l => !(l.b === n.id && l.bp === pin[0]))
          else this.g.links = this.g.links.filter(l => !(l.a === from.nid && l.ap === from.pin))
          this.g.links.push({ a: from.nid, ap: from.pin, b: n.id, bp: pin[0] })
        }
      } else {
        const cands = d.outs.filter(p => (p[1] === 'exec') === (from.t === 'exec'))
        const pin = cands.find(p => p[1] === from.t) || cands[0]
        if (pin) {
          this.g.links = this.g.links.filter(l => !(l.b === from.nid && l.bp === from.pin && from.t !== 'exec'))
          this.g.links.push({ a: n.id, ap: pin[0], b: from.nid, bp: from.pin })
          n.x -= 220
        }
      }
    }
    this.sel.clear()
    this.sel.add(n.id)
    touch()
    this.render()
    refresh('insp')
  },
  key (ev) {
    const k = ev.key
    const mod = ev.ctrlKey || ev.metaKey
    if (!this.g) return
    if (k === 'Delete' || k === 'Backspace') {
      ev.preventDefault()
      this.delSel()
    } else if (mod && k.toLowerCase() === 'c') {
      ev.preventDefault()
      this.copy()
    } else if (mod && k.toLowerCase() === 'v') {
      ev.preventDefault()
      this.paste(this.lastM)
    } else if (mod && k.toLowerCase() === 'd') {
      ev.preventDefault()
      this.copy()
      this.paste()
    } else if (mod && k.toLowerCase() === 'a') {
      ev.preventDefault()
      this.sel = new Set(this.g.nodes.map(n => n.id))
      this.paintSel()
    } else if (k === ' ' && !mod) {
      ev.preventDefault()
      const c = this.lastC || [window.innerWidth / 2, window.innerHeight / 2]
      this.palette(c[0], c[1])
    } else if (k.toLowerCase() === 'f' && !mod) this.frameAll()
    else if (k === 'Escape') {
      this.sel.clear()
      this.link = null
      this.paintSel()
      this.lines()
    }
  },
  traceBadge (id, io, pin) {
    return h('output', { class: 'rn-value', 'data-trace': JSON.stringify([id, io, pin]) }, '—')
  },
  paintTrace () {
    const now = performance.now()
    if (!this.instance || now < this.traceNext) return
    this.traceNext = now + 80
    const trace = RUNE_TRACE
    const game = ED.game
    const base = this.e
    const live = game ? game.ents.filter(e => e._alive && e._vm && (e.id === base.id || e._src === base.id || (base.molde && e._src === base.molde))) : []
    const selected = live.find(e => e.id === trace.id)
    if (trace.owner && trace.owner !== selected) trace.clear()
    const ids = JSON.stringify(live.map(e => [e.id, e.name]))
    if (this.instance.dataset.ids !== ids || this.instance.dataset.play !== String(!!game)) {
      this.instance.dataset.ids = ids
      this.instance.dataset.play = String(!!game)
      this.instance.replaceChildren()
      if (!live.some(e => e.id === base.id)) this.instance.append(h('option', { value: base.id }, game ? T('Objeto fora da cena') : T('Inicie o jogo (F5)')))
      for (const e of live) this.instance.append(h('option', { value: e.id }, e.name + ' · ' + e.id))
      if (!selected && trace.id !== base.id) trace.target(base.id)
      this.instance.value = trace.id
    }
    for (const badge of this.world.querySelectorAll('.rn-value')) {
      const value = trace.pins.get(badge.dataset.trace)
      const text = value === undefined ? '—' : value === '' ? '""' : value
      if (badge.textContent !== text) {
        badge.textContent = text
        badge.title = text
      }
    }
    for (const path of this.svg.children) {
      const t = trace.wires.get(path._traceKey)
      path.classList.toggle('traced', t !== undefined && (now - t < 900 || (game && game.paused && t >= this.pauseTime - 900)))
    }
  },
  hot (e, nid) {
    if (RUNE_TRACE.enabled && e.id !== RUNE_TRACE.id) return
    if (!this.e || ED.tab !== 'runas') return
    if (!RUNE_TRACE.enabled && (e._src || e.id) !== this.e.id) return
    if (FRASES.el && !FRASES.el.hidden) {
      const fe = FRASES.el.querySelector(`[data-id="${nid}"] > .fr-line, [data-id="${nid}"] > .fr-evline`)
      if (fe) {
        fe.classList.add('hot')
        clearTimeout(fe._t)
        fe._t = setTimeout(() => fe.classList.remove('hot'), 220)
      }
    }
    const el = this.els[nid]
    if (!el) return
    el.classList.add('hot')
    this.hotT.set(nid, performance.now())
  },
  cool () {
    for (const id of this.hotT.keys()) {
      const el = this.els[id]
      if (el) el.classList.remove('hot')
    }
    this.hotT.clear()
  },
  renderSide () {
    if (FRASES.el && !FRASES.el.hidden && this.sideEl.parentElement !== FRASES.el.parentElement) FRASES.el.parentElement.append(this.sideEl)
    else if (FRASES.el && FRASES.el.hidden && this.sideEl.parentElement !== this.wrap) this.wrap.append(this.sideEl)
    const s = this.sideEl
    s.hidden = !this.side || !this.g
    s.innerHTML = ''
    if (s.hidden) return
    const g = this.g
    const add = h('button', { class: 'bsm', title: 'Nova variável' }, ic('plus'))
    add.onclick = () => {
      mark()
      g.vars.push({ name: uniqueName('vida', g.vars.map(x => x.name)), type: 'num', value: 0 })
      touch()
      this.renderSide()
    }
    s.append(h('h4', null, 'Variáveis do objeto', add))
    if (!g.vars.length) s.append(h('div', { class: 'hint' }, 'Cada cópia do objeto tem as suas (vida, velocidade…). Use “Obter” e “Definir”.'))
    for (const v of g.vars) {
      const nm = h('input', { class: 'in', value: v.name, spellcheck: 'false' })
      nm.onchange = () => {
        const clean = nm.value.trim().replace(/[^\wÀ-ÿ]/g, '')
        if (!clean) {
          nm.value = v.name
          return
        }
        mark()
        const old = v.name
        v.name = uniqueName(clean, g.vars.filter(x => x !== v).map(x => x.name))
        for (const n of g.nodes) if (['get', 'set', 'add'].includes(n.t) && n.p.name === old) n.p.name = v.name
        touch()
        this.render()
        this.renderSide()
      }
      const ty = h('select', { class: 'sel2' }, h('option', { value: 'num' }, 'Número'), h('option', { value: 'str' }, 'Texto'), h('option', { value: 'bool' }, 'Sim/Não'))
      ty.value = v.type || 'num'
      ty.onchange = () => {
        mark()
        v.type = ty.value
        v.value = v.type === 'num' ? Number(v.value) || 0 : v.type === 'bool' ? !!v.value : String(v.value === undefined ? '' : v.value)
        touch()
        this.renderSide()
      }
      const val = h('input', { class: 'in', value: String(v.value === undefined ? '' : v.value), type: v.type === 'num' ? 'number' : 'text', title: 'Valor inicial' })
      val.onchange = () => {
        mark()
        v.value = v.type === 'num' ? Number(val.value) || 0 : v.type === 'bool' ? val.value === 'true' || val.value === 'sim' : val.value
        touch()
      }
      const del = h('button', { class: 'bsm', title: 'Apagar' }, ic('x'))
      del.onclick = () => {
        mark()
        g.vars = g.vars.filter(x => x !== v)
        touch()
        this.renderSide()
      }
      s.append(h('div', { class: 'rn-var' }, nm, ty, val, del))
    }
    const gadd = h('button', { class: 'bsm', title: 'Nova global' }, ic('plus'))
    gadd.onclick = () => {
      mark()
      ensureGlobal(uniqueName('pontos', ED.P.globals.map(x => x.name)), 0)
      touch()
      this.renderSide()
    }
    s.append(h('h4', { style: { marginTop: '6px' } }, 'Globais do jogo', gadd))
    if (!ED.P.globals.length) s.append(h('div', { class: 'hint' }, 'Valem pro jogo todo: pontos, ouro, vidas…'))
    for (const v of ED.P.globals) s.append(h('div', { class: 'hint', style: { display: 'flex', justifyContent: 'space-between' } }, h('span', null, v.name), h('code', null, String(v.value))))
    for (const inp of s.querySelectorAll('input, select')) inp.addEventListener('pointerdown', ev => ev.stopPropagation())
    s.addEventListener('pointerdown', ev => ev.stopPropagation())
    s.addEventListener('wheel', ev => ev.stopPropagation())
  }
}

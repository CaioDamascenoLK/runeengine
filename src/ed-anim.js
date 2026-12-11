const ANIM_AUTO = [['velocidade', 'num', 'Rapidez do objeto (sozinho)'], ['vx', 'num', 'Velocidade pro lado'], ['vy', 'num', 'Velocidade pra cima/baixo'], ['vz', 'num', 'Velocidade pra frente (3D)'], ['noChao', 'bool', 'Está no chão'], ['tempo', 'num', 'Segundos neste estado'], ['acabou', 'bool', 'A animação deste estado acabou']]
const ANIM_OPS = { num: [['>', '>'], ['<', '<'], ['>=', '≥'], ['<=', '≤'], ['==', '='], ['!=', '≠']], bool: [['sim', 'é sim'], ['nao', 'é não']], gatilho: [['sim', 'disparou']] }
const ANIM_PADROES = [
  ['Parado', /parad|idle|stand|respir|repous|espera/i],
  ['Andando', /andar|andando|walk|caminh/i],
  ['Correndo', /corr|run|sprint/i],
  ['Pulando', /pul|jump|salt/i],
  ['Caindo', /cai|fall|queda/i]
]
const ANIM = {
  sel: null,
  vista: { x: 60, y: 60, k: 1 },
  pronto: false,
  init () {
    const v = $('#vAnim')
    v.innerHTML = ''
    this.bar = h('div', { class: 'vbar', id: 'animBar' })
    this.lista = h('div', { class: 'anim-params' })
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    this.svg.setAttribute('class', 'anim-fios')
    this.mundo = h('div', { class: 'anim-mundo' }, this.svg)
    this.stage = h('div', { class: 'anim-stage', tabindex: '0' }, this.mundo, h('div', { class: 'vhint anim-dica' }, T('Arraste da bolinha de um estado até outro pra ligar · dois cliques no vazio cria um estado · Del apaga')))
    const side = h('div', { class: 'ui-side' }, h('div', { class: 'ph' }, h('h2', null, T('Parâmetros')), h('button', { class: 'bsm', title: T('Novo parâmetro'), onclick: ev => this.novoParamMenu(ev.currentTarget) }, ic('plus'))), this.lista)
    v.append(this.bar, h('div', { class: 'ui-body' }, side, this.stage))
    this.stage.addEventListener('pointerdown', ev => this.down(ev))
    this.stage.addEventListener('pointermove', ev => this.move(ev))
    this.stage.addEventListener('pointerup', ev => this.up(ev))
    this.stage.addEventListener('dblclick', ev => {
      if (ev.target.closest('.anim-no') || !this.dados()) return
      const p = this.pt(ev)
      this.novoEstado(p.x - 80, p.y - 24)
    })
    this.stage.addEventListener('wheel', ev => {
      ev.preventDefault()
      const r = this.stage.getBoundingClientRect()
      const mx = ev.clientX - r.left
      const my = ev.clientY - r.top
      const k = Math.max(0.35, Math.min(2, this.vista.k * (ev.deltaY < 0 ? 1.1 : 1 / 1.1)))
      this.vista.x = mx - (mx - this.vista.x) * k / this.vista.k
      this.vista.y = my - (my - this.vista.y) * k / this.vista.k
      this.vista.k = k
      this.aplicarVista()
    }, { passive: false })
    this.stage.addEventListener('keydown', ev => this.tecla(ev))
    this.pronto = true
  },
  ent () {
    const e = selEnt()
    return e && e.c.animador ? e : null
  },
  dados () {
    const e = this.ent()
    return e ? e.c.animador : null
  },
  tres () {
    const e = this.ent()
    return !!(e && e.c.mesh && e.c.esqueleto)
  },
  show () {
    if (!this.pronto) this.init()
    this.render()
    this.ciclo()
  },
  render () {
    if (!this.pronto) return
    this.renderBar()
    this.renderParams()
    this.renderGrafo()
  },
  mudou (tudo) {
    touch()
    if (tudo) this.render()
    else this.renderGrafo()
    INSP.render()
  },
  renderBar () {
    const b = this.bar
    b.innerHTML = ''
    const e = selEnt()
    const A = this.dados()
    b.append(h('span', { class: 'lbl', style: { fontWeight: 600, color: 'var(--tx)' } }, e ? e.name : T('Nenhum objeto')))
    if (!A) return
    b.append(h('i', { class: 'sep' }),
      h('button', { class: 'bsm', title: T('Novo estado (ou dois cliques no vazio)'), onclick: () => this.novoEstado() }, ic('plus'), h('span', null, T('Estado'))),
      h('button', { class: 'bsm', title: T('Cria Parado, Andando, Correndo e Pulando com as animações que tiverem esses nomes, já ligados'), onclick: () => this.basico() }, ic('sparkle'), h('span', null, T('Montar o básico'))),
      h('button', { class: 'bsm', title: T('Enquadrar tudo'), onclick: () => this.enquadrar() }, ic('focus'), h('span', null, T('Enquadrar'))),
      h('i', { style: { flex: 1 } }),
      h('span', { class: 'hint', style: { whiteSpace: 'nowrap' } }, `${A.estados.length} ${T('estados')} · ${A.trans.length} ${T('transições')}`))
  },
  vazio (msg, acao) {
    this.lista.innerHTML = ''
    this.mundo.querySelectorAll('.anim-no').forEach(n => n.remove())
    while (this.svg.firstChild) this.svg.firstChild.remove()
    let av = this.stage.querySelector('.anim-vazio')
    if (av) av.remove()
    av = h('div', { class: 'anim-vazio' }, h('div', null, ic('estados'), h('b', null, msg), acao || null))
    this.stage.append(av)
  },
  renderParams () {
    const A = this.dados()
    const box = this.lista
    box.innerHTML = ''
    if (!A) return
    const vivo = this.vivo()
    box.append(h('div', { class: 'anim-ph' }, T('Seus')))
    if (!A.params.length) box.append(h('div', { class: 'hint', style: { padding: '0 10px' } }, T('Nenhum ainda. Use o + pra criar, e no código: rune.anim(este, "nome", valor).')))
    for (const p of A.params) {
      const nome = h('input', { class: 'in', value: p.nome, spellcheck: 'false' })
      nome.onchange = () => {
        const v = nome.value.trim().replace(/\s+/g, '_')
        if (!v || A.params.some(x => x !== p && x.nome === v) || ANIM_AUTO.some(x => x[0] === v)) {
          nome.value = p.nome
          return
        }
        mark()
        for (const t of A.trans) for (const c of t.cond || []) if (c.p === p.nome) c.p = v
        p.nome = v
        this.mudou(true)
      }
      let val
      if (p.tipo === 'gatilho') val = vivo ? h('button', { class: 'bsm', title: T('Disparar agora no jogo'), onclick: () => vivo.G.animApi(vivo.e, p.nome) }, ic('play')) : h('span', { class: 'hint' }, '—')
      else if (p.tipo === 'bool') val = INSP.toggle(p, 'valor', () => touch())
      else val = INSP.num(p, 'valor', { on: () => touch() })
      const tag = h('span', { class: 'anim-tipo t-' + p.tipo, title: { num: T('Número'), bool: T('Sim/não'), gatilho: T('Gatilho') }[p.tipo] }, { num: '#', bool: '✓', gatilho: '⚡' }[p.tipo])
      const del = h('button', { class: 'bsm', title: T('Apagar parâmetro'), onclick: () => {
        mark()
        A.params = A.params.filter(x => x !== p)
        for (const t of A.trans) t.cond = (t.cond || []).filter(c => c.p !== p.nome)
        this.mudou(true)
      } }, ic('x'))
      const viv = h('span', { class: 'anim-vivo', 'data-p': p.nome })
      box.append(h('div', { class: 'anim-param' }, tag, nome, val, viv, del))
    }
    box.append(h('div', { class: 'anim-ph' }, T('Automáticos')))
    for (const [n, tp, d] of ANIM_AUTO) {
      if (n === 'vz' && !this.tres()) continue
      box.append(h('div', { class: 'anim-param auto', title: T(d) }, h('span', { class: 'anim-tipo t-' + tp }, tp === 'bool' ? '✓' : '#'), h('span', { class: 'nm' }, n), h('span', { class: 'anim-vivo', 'data-p': n })))
    }
  },
  novoParamMenu (at) {
    const A = this.dados()
    if (!A) return
    const novo = tipo => {
      mark()
      const base = { num: 'numero', bool: 'ligado', gatilho: 'disparo' }[tipo]
      A.params.push({ nome: uniqueName(base, A.params.map(x => x.nome).concat(ANIM_AUTO.map(x => x[0]))).replace(/\s+/g, '_'), tipo, valor: tipo === 'bool' ? false : 0 })
      this.mudou(true)
    }
    menu(at, [{ label: T('Número'), sub: T('Vida, velocidade, arma…'), icon: 'sparkle', act: () => novo('num') }, { label: T('Sim/não'), sub: T('Agachado, mirando, morto…'), icon: 'check', act: () => novo('bool') }, { label: T('Gatilho'), sub: T('Dispara uma vez: atacar, levar dano…'), icon: 'play', act: () => novo('gatilho') }])
  },
  pt (ev) {
    const r = this.stage.getBoundingClientRect()
    return { x: (ev.clientX - r.left - this.vista.x) / this.vista.k, y: (ev.clientY - r.top - this.vista.y) / this.vista.k }
  },
  aplicarVista () {
    this.mundo.style.transform = `translate(${this.vista.x}px, ${this.vista.y}px) scale(${this.vista.k})`
  },
  noRect (id) {
    const A = this.dados()
    if (id === '*') {
      const q = A.qualquer || (A.qualquer = { x: -40, y: -90 })
      return { x: q.x, y: q.y, w: 150, h: 40 }
    }
    const s = A.estados.find(x => x.id === id)
    return s ? { x: s.x || 0, y: s.y || 0, w: 170, h: 58 } : null
  },
  subtitulo (s) {
    const e = this.ent()
    if (this.tres()) return s.anim || T('sem animação')
    const a = s.img && ED.P.assets.find(x => x.id === s.img)
    return a ? a.name : e && e.c.mesh ? T('sem animação') : T('sem imagem')
  },
  renderGrafo () {
    const old = this.stage.querySelector('.anim-vazio')
    if (old) old.remove()
    const e = selEnt()
    const A = this.dados()
    if (!e) return this.vazio(T('Escolha um objeto pra ver o Animador dele.'))
    if (!A) return this.vazio(`“${e.name}” ${T('não tem Animador.')}`, h('button', { class: 'bsm pri', onclick: () => {
      addComp(e, 'animador')
      setTab('anim')
    } }, ic('plus'), T('Pôr um Animador')))
    this.aplicarVista()
    this.mundo.querySelectorAll('.anim-no').forEach(n => n.remove())
    const qq = this.noRect('*')
    const nq = h('div', { class: 'anim-no qualquer' + (this.sel && this.sel.id === '*' ? ' sel' : ''), 'data-id': '*', style: { left: qq.x + 'px', top: qq.y + 'px', width: qq.w + 'px', height: qq.h + 'px' } }, h('b', null, T('Qualquer estado')), h('i', { class: 'anim-alca', 'data-de': '*', title: T('Arraste até um estado: troca pra ele de qualquer lugar') }))
    this.mundo.append(nq)
    for (const s of A.estados) {
      const r = this.noRect(s.id)
      const th = !this.tres() && s.img ? thumbOf(ED.P.assets.find(x => x.id === s.img)) : null
      const no = h('div', { class: 'anim-no' + (A.entrada === s.id || (!A.entrada && A.estados[0] === s) ? ' entrada' : '') + (this.sel && this.sel.id === s.id ? ' sel' : ''), 'data-id': s.id, style: { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' } },
        th ? h('span', { class: 'anim-th' }, th) : h('span', { class: 'anim-th ic' }, ic(this.tres() ? 'bone' : 'sprite')),
        h('div', { class: 'tx' }, h('b', null, s.nome), h('span', null, this.subtitulo(s) + (s.repetir === false ? ' · 1x' : ''))),
        h('i', { class: 'anim-alca', 'data-de': s.id, title: T('Arraste até outro estado pra criar uma transição') }),
        h('i', { class: 'anim-barra' }))
      this.mundo.append(no)
    }
    this.fios()
  },
  borda (r, tx, ty) {
    const cx = r.x + r.w / 2
    const cy = r.y + r.h / 2
    const dx = tx - cx
    const dy = ty - cy
    if (!dx && !dy) return [cx, cy]
    const k = Math.min(Math.abs((r.w / 2) / (dx || 1e-9)), Math.abs((r.h / 2) / (dy || 1e-9)))
    return [cx + dx * k, cy + dy * k]
  },
  fios () {
    const A = this.dados()
    const svg = this.svg
    while (svg.firstChild) svg.firstChild.remove()
    const ns = 'http://www.w3.org/2000/svg'
    const el = (t, at) => {
      const x = document.createElementNS(ns, t)
      for (const k of Object.keys(at)) x.setAttribute(k, at[k])
      return x
    }
    for (const t of A.trans) {
      const a = this.noRect(t.de)
      const b = this.noRect(t.para)
      if (!a || !b) continue
      const par = A.trans.some(x => x !== t && x.de === t.para && x.para === t.de)
      let ax = a.x + a.w / 2
      let ay = a.y + a.h / 2
      let bx = b.x + b.w / 2
      let by = b.y + b.h / 2
      const len = Math.hypot(bx - ax, by - ay) || 1
      const nx = -(by - ay) / len * (par ? 9 : 0)
      const ny = (bx - ax) / len * (par ? 9 : 0)
      const p1 = this.borda(a, bx + nx, by + ny)
      const p2 = this.borda(b, ax + nx, ay + ny)
      ax = p1[0] + nx
      ay = p1[1] + ny
      bx = p2[0] + nx
      by = p2[1] + ny
      const sel = this.sel && this.sel.tipo === 'trans' && this.sel.id === t.id
      const d = `M${ax},${ay} L${bx},${by}`
      const mx = (ax + bx) / 2
      const my = (ay + by) / 2
      const ang = Math.atan2(by - ay, bx - ax)
      const s = 7
      const ponta = `M${mx + Math.cos(ang) * s},${my + Math.sin(ang) * s} L${mx + Math.cos(ang + 2.4) * s},${my + Math.sin(ang + 2.4) * s} L${mx + Math.cos(ang - 2.4) * s},${my + Math.sin(ang - 2.4) * s} Z`
      const g = el('g', { class: 'anim-fio' + (sel ? ' sel' : '') + ((t.cond || []).length ? '' : ' livre') + (t.fim ? ' fim' : ''), 'data-t': t.id })
      g.append(el('path', { d, class: 'hit' }), el('path', { d, class: 'linha' }), el('path', { d: ponta, class: 'ponta' }))
      svg.append(g)
    }
    if (this.ligando) svg.append(el('path', { d: `M${this.ligando.ax},${this.ligando.ay} L${this.ligando.bx},${this.ligando.by}`, class: 'anim-temp' }))
  },
  down (ev) {
    const A = this.dados()
    if (!A) return
    this.stage.focus({ preventScroll: true })
    const alca = ev.target.closest('.anim-alca')
    const no = ev.target.closest('.anim-no')
    const fio = ev.target.closest('.anim-fio')
    const p = this.pt(ev)
    if (alca) {
      const r = this.noRect(alca.dataset.de)
      this.ligando = { de: alca.dataset.de, ax: r.x + r.w, ay: r.y + r.h / 2, bx: p.x, by: p.y }
      this.stage.setPointerCapture(ev.pointerId)
      return
    }
    if (no) {
      const id = no.dataset.id
      const r = this.noRect(id)
      this.arrasta = { id, dx: p.x - r.x, dy: p.y - r.y, mexeu: false }
      this.stage.setPointerCapture(ev.pointerId)
      this.escolher(id === '*' ? { tipo: 'qualquer', id } : { tipo: 'estado', id })
      return
    }
    if (fio) {
      this.escolher({ tipo: 'trans', id: fio.dataset.t })
      return
    }
    this.escolher(null)
    this.pan = { x: ev.clientX, y: ev.clientY, vx: this.vista.x, vy: this.vista.y }
    this.stage.setPointerCapture(ev.pointerId)
  },
  move (ev) {
    if (this.ligando) {
      const p = this.pt(ev)
      this.ligando.bx = p.x
      this.ligando.by = p.y
      this.fios()
      return
    }
    if (this.arrasta) {
      const p = this.pt(ev)
      const D = this.arrasta
      const A = this.dados()
      if (!D.mexeu) {
        mark()
        D.mexeu = true
      }
      const alvo = D.id === '*' ? (A.qualquer || (A.qualquer = { x: 0, y: 0 })) : A.estados.find(x => x.id === D.id)
      alvo.x = Math.round((p.x - D.dx) / 10) * 10
      alvo.y = Math.round((p.y - D.dy) / 10) * 10
      const n = this.mundo.querySelector(`.anim-no[data-id="${D.id}"]`)
      if (n) {
        n.style.left = alvo.x + 'px'
        n.style.top = alvo.y + 'px'
      }
      this.fios()
      return
    }
    if (this.pan) {
      this.vista.x = this.pan.vx + ev.clientX - this.pan.x
      this.vista.y = this.pan.vy + ev.clientY - this.pan.y
      this.aplicarVista()
    }
  },
  up (ev) {
    if (this.ligando) {
      const L = this.ligando
      this.ligando = null
      const alvo = document.elementFromPoint(ev.clientX, ev.clientY)
      const no = alvo && alvo.closest('.anim-no')
      const A = this.dados()
      if (no && no.dataset.id !== '*' && no.dataset.id !== L.de) {
        const ja = A.trans.find(t => t.de === L.de && t.para === no.dataset.id)
        if (ja) this.escolher({ tipo: 'trans', id: ja.id })
        else {
          mark()
          const t = { id: R.uid('t'), de: L.de, para: no.dataset.id, cond: [], mistura: 0.2, fim: false }
          A.trans.push(t)
          this.sel = { tipo: 'trans', id: t.id }
          this.mudou(true)
          return
        }
      }
      this.fios()
      return
    }
    if (this.arrasta) {
      if (this.arrasta.mexeu) touch()
      this.arrasta = null
    }
    this.pan = null
  },
  escolher (s) {
    this.sel = s
    for (const n of this.mundo.querySelectorAll('.anim-no')) n.classList.toggle('sel', !!s && n.dataset.id === s.id && s.tipo !== 'trans')
    if (this.dados()) this.fios()
    INSP.render()
  },
  tecla (ev) {
    if (isTyping(ev.target)) return
    if ((ev.key === 'Delete' || ev.key === 'Backspace') && this.sel) {
      ev.preventDefault()
      ev.stopPropagation()
      this.apagar()
    }
  },
  apagar () {
    const A = this.dados()
    const s = this.sel
    if (!A || !s) return
    mark()
    if (s.tipo === 'estado') {
      A.estados = A.estados.filter(x => x.id !== s.id)
      A.trans = A.trans.filter(t => t.de !== s.id && t.para !== s.id)
      if (A.entrada === s.id) A.entrada = A.estados[0] ? A.estados[0].id : ''
    } else if (s.tipo === 'trans') A.trans = A.trans.filter(t => t.id !== s.id)
    this.sel = null
    this.mudou(true)
  },
  novoEstado (x, y) {
    const A = this.dados()
    if (!A) return null
    mark()
    const n = A.estados.length
    const s = { id: R.uid('st'), nome: uniqueName(T('Estado'), A.estados.map(e => e.nome)), anim: '', img: '', vel: 1, repetir: true, x: x === undefined ? 40 + (n % 3) * 220 : Math.round(x / 10) * 10, y: y === undefined ? 40 + Math.floor(n / 3) * 110 : Math.round(y / 10) * 10 }
    const e = this.ent()
    if (this.tres()) s.anim = ''
    else if (e.c.sprite && e.c.sprite.img && !A.estados.length) s.img = e.c.sprite.img
    A.estados.push(s)
    if (!A.entrada) A.entrada = s.id
    this.sel = { tipo: 'estado', id: s.id }
    this.mudou(true)
    return s
  },
  enquadrar () {
    const A = this.dados()
    if (!A || !A.estados.length) return
    const rs = A.estados.map(s => this.noRect(s.id)).concat([this.noRect('*')])
    const x0 = Math.min(...rs.map(r => r.x))
    const y0 = Math.min(...rs.map(r => r.y))
    const x1 = Math.max(...rs.map(r => r.x + r.w))
    const y1 = Math.max(...rs.map(r => r.y + r.h))
    const W = this.stage.clientWidth || 600
    const H = this.stage.clientHeight || 400
    const k = Math.max(0.35, Math.min(1.2, Math.min((W - 80) / (x1 - x0), (H - 80) / (y1 - y0))))
    this.vista = { k, x: (W - (x1 - x0) * k) / 2 - x0 * k, y: (H - (y1 - y0) * k) / 2 - y0 * k }
    this.aplicarVista()
  },
  basico (alvo) {
    const e = alvo || this.ent()
    const A = e && e.c.animador
    if (!A) return null
    const tres = !!(e.c.mesh && e.c.esqueleto)
    const fontes = tres ? (e.c.esqueleto.anims || []).map(a => ({ nome: a.nome, chave: a.nome })) : assetsOf('image').filter(a => (a.frames || []).length).map(a => ({ nome: a.name, chave: a.id }))
    const achado = {}
    for (const [nome, re] of ANIM_PADROES) {
      const f = fontes.find(x => re.test(x.nome) && !Object.values(achado).includes(x))
      if (f) achado[nome] = f
    }
    if (!achado.Parado && !achado.Andando) {
      const msg = tres ? T('Não achei animações com nomes como parado/idle, andar/walk, correr/run, pular/jump no esqueleto.') : T('Não achei imagens com nomes como parado, andando, correndo, pulando nos Recursos.')
      if (alvo) throw new Error(msg)
      toast(msg, 'err', 6000)
      return null
    }
    if (!alvo) mark()
    const andar = tres ? 0.3 : 20
    const correr = tres ? 3.5 : 260
    const novos = {}
    const pos = { Parado: [0, 0], Andando: [280, 0], Correndo: [560, 0], Pulando: [140, 170], Caindo: [420, 170] }
    for (const nome of Object.keys(achado)) {
      const f = achado[nome]
      let s = A.estados.find(x => x.nome === nome)
      if (!s) {
        s = { id: R.uid('st'), nome, vel: 1, repetir: nome !== 'Pulando', x: pos[nome][0], y: pos[nome][1] }
        A.estados.push(s)
      }
      if (tres) s.anim = f.chave
      else s.img = f.chave
      novos[nome] = s
    }
    const liga = (de, para, cond) => {
      if (!de || !para || A.trans.some(t => t.de === (de === '*' ? '*' : de.id) && t.para === para.id)) return
      A.trans.push({ id: R.uid('t'), de: de === '*' ? '*' : de.id, para: para.id, cond, mistura: 0.2, fim: false })
    }
    const base = novos.Parado || novos.Andando
    const P = novos.Parado
    const W = novos.Andando
    const C = novos.Correndo
    if (P && W) {
      liga(P, W, [{ p: 'velocidade', op: '>', v: andar }])
      liga(W, P, [{ p: 'velocidade', op: '<', v: andar * 0.7 }])
    }
    if (W && C) {
      liga(W, C, [{ p: 'velocidade', op: '>', v: correr }])
      liga(C, W, [{ p: 'velocidade', op: '<', v: correr * 0.85 }])
    }
    const ar = novos.Pulando || novos.Caindo
    if (ar) {
      A.qualquer = { x: -200, y: 179 }
      if (novos.Pulando && novos.Caindo) {
        liga('*', novos.Pulando, [{ p: 'noChao', op: 'nao' }, { p: 'vy', op: tres ? '>' : '<', v: 0 }])
        liga(novos.Pulando, novos.Caindo, [{ p: 'vy', op: tres ? '<' : '>', v: 0 }])
        liga(novos.Caindo, base, [{ p: 'noChao', op: 'sim' }])
      } else {
        liga('*', ar, [{ p: 'noChao', op: 'nao' }])
        liga(ar, base, [{ p: 'noChao', op: 'sim' }])
      }
    }
    A.entrada = base.id
    if (!tres && (!A.virar || A.virar === 'nao')) A.virar = 'direita'
    this.sel = null
    if (alvo) return Object.keys(novos)
    touch()
    this.render()
    this.enquadrar()
    INSP.render()
    toast(`${T('Montado')}: ${Object.keys(novos).join(', ')}. ${T('Ctrl+Z desfaz')}`, 'ok', 4000)
    return Object.keys(novos)
  },
  lerCond (txt) {
    return String(txt || '').split(/\s*(?:,|;|\be\b|&&)\s*/).map(x => x.trim()).filter(Boolean).map(x => {
      const m = /^([A-Za-z_À-ú][\wÀ-ú]*)\s*(>=|<=|==|!=|>|<|=)\s*(-?[\d.]+)$/.exec(x)
      if (m) return { p: m[1], op: m[2] === '=' ? '==' : m[2], v: Number(m[3]) }
      const n = /^(?:!|não\s+|nao\s+)([A-Za-z_À-ú][\wÀ-ú]*)$/i.exec(x)
      if (n) return { p: n[1], op: 'nao' }
      if (/^[A-Za-z_À-ú][\wÀ-ú]*$/.test(x)) return { p: x, op: 'sim' }
      throw new Error(T('Não entendi a condição') + ': ' + x)
    })
  },
  vivo () {
    if (!ED.playing || !ED.game) return null
    const e = selEnt()
    if (!e) return null
    const G = ED.game
    const t = (G.ents || []).find(x => x.id === e.id && x._alive)
    return t ? { G, e: t } : null
  },
  ciclo () {
    if (this.raf) return
    const passo = () => {
      this.raf = null
      if (ED.tab !== 'anim' || !this.pronto) return
      const v = this.vivo()
      const A = v && v.e.c.animador
      const S = v && v.e._am
      this.stage.classList.toggle('jogando', !!S)
      if (!!v !== !!this.eraVivo) {
        this.eraVivo = !!v
        this.renderParams()
      }
      for (const n of this.mundo.querySelectorAll('.anim-no')) {
        const on = !!(S && S.est && S.est.id === n.dataset.id)
        n.classList.toggle('agora', on)
        const bar = n.querySelector('.anim-barra')
        if (bar) {
          const d = on ? v.G.animDur(v.e, S.est) : 0
          bar.style.width = on && d > 0 ? Math.min(100, (S.est.repetir === false ? S.t / d : (S.t % d) / d) * 100) + '%' : '0'
        }
      }
      for (const el of this.lista.querySelectorAll('.anim-vivo')) {
        if (!S) {
          el.textContent = ''
          continue
        }
        const x = v.G.animVal(v.e, S, A, el.dataset.p)
        el.textContent = typeof x === 'boolean' ? (x ? T('sim') : T('não')) : typeof x === 'number' ? (Math.abs(x) >= 100 ? Math.round(x) : Math.round(x * 100) / 100) : String(x)
        el.classList.toggle('on', x === true || (typeof x === 'number' && Math.abs(x) > 0.01))
      }
      this.raf = requestAnimationFrame(passo)
    }
    this.raf = requestAnimationFrame(passo)
  },
  estado () {
    const A = this.dados()
    return A && this.sel && this.sel.tipo === 'estado' ? A.estados.find(x => x.id === this.sel.id) : null
  },
  trans () {
    const A = this.dados()
    return A && this.sel && this.sel.tipo === 'trans' ? A.trans.find(x => x.id === this.sel.id) : null
  },
  nomeDe (id) {
    if (id === '*') return T('Qualquer estado')
    const s = (this.dados().estados || []).find(x => x.id === id)
    return s ? s.nome : '?'
  },
  tipoParam (nome) {
    const A = this.dados()
    const au = ANIM_AUTO.find(x => x[0] === nome)
    if (au) return au[1]
    const p = (A.params || []).find(x => x.nome === nome)
    return p ? p.tipo : 'num'
  },
  inspector (box) {
    $('#inspTitle').textContent = T('Animador')
    const A = this.dados()
    const I = INSP
    if (!A) {
      box.append(h('div', { class: 'ibody' }, h('p', { class: 'hint' }, T('O Animador troca as animações sozinho, por estados: parado, andando, pulando… Cada seta diz quando trocar.'))))
      return
    }
    const s = this.estado()
    const t = this.trans()
    const redesenha = () => {
      touch()
      this.renderGrafo()
    }
    if (s) {
      const e = this.ent()
      const body = [I.row(T('Nome'), I.text(s, 'nome', { on: redesenha }))]
      if (this.tres()) body.push(I.row(T('Animação'), I.select(s, 'anim', [['', T('— nenhuma —')]].concat((e.c.esqueleto.anims || []).map(a => [a.nome, a.nome])), redesenha)))
      else {
        body.push(I.row(T('Imagem'), I.asset(s, 'img', 'image', redesenha)))
        body.push(I.row(T('Quadros/s (0 = da imagem)'), I.num(s, 'fps', { on: redesenha })))
      }
      body.push(I.row(T('Velocidade'), I.num(s, 'vel', { on: redesenha, def: 1 })))
      body.push(I.row(T('Repetir'), I.toggle(s, 'repetir', redesenha, true)))
      const ent = A.entrada === s.id || (!A.entrada && A.estados[0] === s)
      body.push(h('button', { class: 'bsm', disabled: ent, onclick: () => {
        mark()
        A.entrada = s.id
        this.mudou()
      } }, ic('star'), h('span', null, ent ? T('O jogo começa por este') : T('Começar por este'))))
      const sai = A.trans.filter(x => x.de === s.id)
      if (sai.length) {
        body.push(h('div', { class: 'vis-sub' }, T('Sai pra')))
        for (const x of sai) body.push(h('button', { class: 'bsm', onclick: () => this.escolher({ tipo: 'trans', id: x.id }) }, ic('chev'), h('span', null, this.nomeDe(x.para) + ((x.cond || []).length ? ' · ' + this.condTexto(x) : ''))))
      }
      body.push(h('button', { class: 'bsm', onclick: () => this.apagar() }, ic('trash'), h('span', null, T('Apagar estado'))))
      box.append(I.sec('anim:estado', T('Estado'), 'estados', '#d0489a', body))
      return
    }
    if (t) {
      const body = [h('div', { class: 'anim-rota' }, h('b', null, this.nomeDe(t.de)), ic('chev'), h('b', null, this.nomeDe(t.para)))]
      body.push(h('div', { class: 'vis-sub' }, T('Troca quando')))
      if (!(t.cond || []).length) body.push(h('div', { class: 'hint' }, t.fim ? T('Sem condição: troca quando a animação acabar.') : T('Sem condição: troca na hora. Ponha uma condição ou marque “só quando acabar”.')))
      const nomes = ANIM_AUTO.filter(x => x[0] !== 'vz' || this.tres()).map(x => x[0]).concat(A.params.map(p => p.nome))
      for (const c of t.cond || []) {
        const tp = this.tipoParam(c.p)
        const ps = h('select', { class: 'sel2' }, nomes.map(n => h('option', { value: n }, n)))
        ps.value = c.p
        ps.onchange = () => {
          mark()
          c.p = ps.value
          const nt = this.tipoParam(c.p)
          if (!ANIM_OPS[nt].some(o => o[0] === c.op)) c.op = ANIM_OPS[nt][0][0]
          touch()
          this.renderGrafo()
          INSP.render()
        }
        const os = h('select', { class: 'sel2' }, ANIM_OPS[tp].map(([v, l]) => h('option', { value: v }, T(l))))
        os.value = ANIM_OPS[tp].some(o => o[0] === c.op) ? c.op : ANIM_OPS[tp][0][0]
        os.onchange = () => {
          mark()
          c.op = os.value
          touch()
          this.renderGrafo()
        }
        const val = tp === 'num' ? I.num(c, 'v', { on: () => touch() }) : null
        const del = h('button', { class: 'bsm', title: T('Tirar condição'), onclick: () => {
          mark()
          t.cond = t.cond.filter(x => x !== c)
          this.mudou()
        } }, ic('x'))
        body.push(h('div', { class: 'anim-cond' + (val ? '' : ' sem-v') }, ps, os, val, del))
      }
      body.push(h('button', { class: 'bsm', onclick: () => {
        mark()
        t.cond = t.cond || []
        t.cond.push({ p: 'velocidade', op: '>', v: this.tres() ? 0.3 : 20 })
        this.mudou()
      } }, ic('plus'), h('span', null, T('Condição'))))
      if ((t.cond || []).length > 1) body.push(h('div', { class: 'hint' }, T('Todas as condições precisam valer ao mesmo tempo.')))
      body.push(I.row(T('Só quando a animação acabar'), I.toggle(t, 'fim', redesenha)))
      body.push(I.row(T('Mistura (segundos)'), I.num(t, 'mistura', { on: () => touch(), def: 0.2 })))
      body.push(h('button', { class: 'bsm', onclick: () => this.apagar() }, ic('trash'), h('span', null, T('Apagar transição'))))
      box.append(I.sec('anim:trans', T('Transição'), 'estados', '#d0489a', body))
      return
    }
    const e = this.ent()
    const body = [h('p', { class: 'hint' }, T('Escolha um estado ou uma seta pra mexer. As setas trocam de estado quando todas as condições delas valem.'))]
    if (!this.tres()) body.push(I.row(T('Virar o sprite'), I.select(A, 'virar', [['nao', T('Não')], ['direita', T('Sim (olha pra direita)')], ['esquerda', T('Sim (olha pra esquerda)')]], () => touch())))
    body.push(h('div', { class: 'vis-sub' }, T('No código')))
    const pv = A.params.find(p => p.tipo !== 'gatilho')
    const pg = A.params.find(p => p.tipo === 'gatilho')
    body.push(h('pre', { class: 'anim-cod' }, `rune.anim(este, "${pv ? pv.nome : 'mirando'}", ${pv && pv.tipo === 'num' ? 3 : 'true'})\nrune.anim(este, "${pg ? pg.nome : 'atacar'}")  // ${T('gatilho')}\nrune.estadoAnim(este)  // "${(A.estados[0] || { nome: 'Parado' }).nome}"`))
    box.append(I.sec('anim:geral', `${T('Animador')} · ${e.name}`, 'estados', '#d0489a', body))
  },
  condTexto (t) {
    return (t.cond || []).map(c => c.op === 'sim' ? c.p : c.op === 'nao' ? '!' + c.p : `${c.p} ${(ANIM_OPS.num.find(o => o[0] === c.op) || [0, c.op])[1]} ${c.v}`).join(', ')
  }
}

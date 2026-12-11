const SEL = {
  ids () {
    if (!ED.sel) return []
    const m = ED.multi && ED.multi.has(ED.sel) ? Array.from(ED.multi) : [ED.sel]
    return m.filter(id => ent(id))
  },
  ents () {
    return this.ids().map(id => ent(id))
  },
  varios () {
    return this.ids().length > 1
  },
  tem (id) {
    return !!id && this.ids().includes(id)
  },
  definir (ids, prim) {
    const lista = Array.from(new Set(ids.filter(id => ent(id))))
    ED.multi = new Set(lista)
    ED.sel = prim && lista.includes(prim) ? prim : lista.length ? lista[lista.length - 1] : null
    refresh('hier', 'insp', 'tabs')
    VIEW.dirty = true
  },
  alternar (id) {
    const ids = this.ids()
    if (ids.includes(id)) {
      const resto = ids.filter(x => x !== id)
      this.definir(resto, ED.sel === id ? resto[resto.length - 1] : ED.sel)
    } else this.definir(ids.concat([id]), id)
  },
  somar (lista) {
    this.definir(this.ids().concat(lista), ED.sel || lista[lista.length - 1])
  },
  topo (lista) {
    const s = scene()
    const set = new Set(lista.map(e => e.id))
    const byId = new Map(s.ents.map(e => [e.id, e]))
    return lista.filter(e => {
      let p = e.pai ? byId.get(e.pai) : null
      let n = 0
      while (p && n++ < 500) {
        if (set.has(p.id)) return false
        p = p.pai ? byId.get(p.pai) : null
      }
      return true
    })
  },
  todos () {
    const s = scene()
    this.definir(this.topo(s.ents.filter(e => !e.c.camera && !GRUPO.trancado(e))).map(e => e.id))
  }
}

const GRUPO = {
  abertos: new Set(),
  pai (e) {
    return e && e.pai ? ent(e.pai) : null
  },
  eh (e) {
    return !!(e && e.grupo)
  },
  trancado (e) {
    let p = e
    let n = 0
    while (p && n++ < 500) {
      if (p.travado) return true
      p = this.pai(p)
    }
    return false
  },
  trancar (lista, v) {
    if (!lista.length) return
    mark()
    const novo = v === undefined ? !lista.every(e => e.travado) : v
    for (const e of lista) {
      if (novo) e.travado = true
      else delete e.travado
    }
    touch()
    if (novo) {
      const fora = SEL.ids().filter(id => !lista.some(e => e.id === id))
      if (fora.length !== SEL.ids().length) SEL.definir(fora)
    }
    refresh('hier', 'insp')
    VIEW.dirty = true
    toast(novo ? T('Trancado: não dá mais pra escolher clicando na cena (pela lista ainda dá).') : T('Destrancado.'))
  },
  alvo (e) {
    if (!e) return e
    let alvo = e
    let p = this.pai(e)
    let n = 0
    while (p && n++ < 500) {
      if (p.grupo && !this.abertos.has(p.id)) alvo = p
      p = this.pai(p)
    }
    return alvo
  },
  dentroDeAberto (e) {
    let p = this.pai(e)
    let n = 0
    while (p && n++ < 500) {
      if (this.abertos.has(p.id)) return true
      p = this.pai(p)
    }
    return false
  },
  entrar (e) {
    const g = this.alvo(e)
    if (!g || g === e || !g.grupo) return false
    this.abertos.add(g.id)
    select(this.alvo(e).id)
    toast(T('Dentro do grupo') + ' “' + g.name + '”. ' + T('Clique fora pra sair.'))
    return true
  },
  fecharSeFora (e) {
    if (!this.abertos.size) return
    if (e && this.dentroDeAberto(e)) return
    this.abertos.clear()
  },
  filhos (g) {
    return R.hierDesc(scene().ents, g)
  },
  agrupar () {
    const s = scene()
    let lista = SEL.topo(SEL.ents())
    if (!lista.length) {
      toast(T('Escolha os objetos primeiro (Shift ou Ctrl + clique soma na seleção).'), 'err')
      return null
    }
    lista = lista.filter(e => !e.c.camera)
    if (!lista.length) return null
    const tres = hierTres(lista[0])
    if (lista.some(e => hierTres(e) !== tres)) {
      toast(T('Não dá pra agrupar objetos de Interface com objetos da cena.'), 'err')
      return null
    }
    const pais = new Set(lista.map(e => e.pai || ''))
    const paiComum = pais.size === 1 ? ent(Array.from(pais)[0]) : null
    mark()
    const g = R.newEntity(uniqueName(T('Grupo'), s.ents.map(x => x.name)), s.mode)
    const med = k => lista.reduce((a, e) => a + (Number(e[k]) || 0), 0) / lista.length
    const arr = v => Math.round(v * (tres ? 100 : 1)) / (tres ? 100 : 1)
    g.x = arr(med('x'))
    g.y = arr(med('y'))
    g.z = tres ? arr(med('z')) : 0
    if (!tres) {
      const pts = []
      for (const e of lista) {
        for (const d of [e].concat(R.hierDesc(s.ents, e))) {
          if (d.grupo) continue
          const X = VIEW.xf(d)
          for (const q of VIEW.corners(d)) pts.push([(q[0] - X.ox) / X.s, (q[1] - X.oy) / X.s])
        }
      }
      if (pts.length) {
        g.x = Math.round((Math.min(...pts.map(p => p[0])) + Math.max(...pts.map(p => p[0]))) / 2)
        g.y = Math.round((Math.min(...pts.map(p => p[1])) + Math.max(...pts.map(p => p[1]))) / 2)
      }
    }
    g.grupo = true
    if (lista[0].layer === 'ui') g.layer = 'ui'
    if (lista[0].plano) g.plano = lista[0].plano
    if (paiComum && hierPode(s, g, paiComum)) g.pai = paiComum.id
    const i0 = Math.min(...lista.map(e => s.ents.indexOf(e)))
    s.ents.splice(Math.max(0, i0), 0, g)
    for (const e of lista) {
      e.pai = g.id
      delete e.paiOsso
      delete e._hp
    }
    this.abertos.clear()
    touch()
    select(g.id)
    toast(T('Grupo criado com') + ' ' + lista.length + ' ' + (lista.length === 1 ? T('objeto') : T('objetos')) + '. ' + T('Ctrl+Shift+G desfaz o grupo.'), 'ok')
    return g
  },
  virarMolde () {
    let alvo = SEL.varios() ? this.agrupar() : selEnt()
    if (!alvo) return null
    if (alvo.molde && ED.P.assets.some(a => a.id === alvo.molde)) {
      moldeAplicar(alvo)
      return alvo
    }
    moldeCriar(alvo)
    return alvo
  },
  desagrupar () {
    const s = scene()
    const grupos = SEL.ents().map(e => e.grupo ? e : this.alvo(e)).filter(e => e && e.grupo)
    const unicos = Array.from(new Set(grupos))
    if (!unicos.length) {
      toast(T('Escolha um grupo pra desfazer.'), 'err')
      return []
    }
    mark()
    const soltos = []
    for (const g of unicos) {
      for (const e of s.ents) {
        if (e.pai !== g.id) continue
        if (g.pai) e.pai = g.pai
        else delete e.pai
        delete e._hp
        soltos.push(e.id)
      }
      s.ents = s.ents.filter(e => e !== g)
      this.abertos.delete(g.id)
    }
    touch()
    SEL.definir(soltos)
    toast(T('Grupo desfeito.') + ' ' + T('Ctrl+Z desfaz.'))
    return soltos
  },
  caixa2 (g) {
    const pts = []
    for (const e of this.filhos(g)) {
      if (e.grupo) continue
      for (const q of VIEW.corners(e)) pts.push(q)
    }
    if (!pts.length) return null
    const xs = pts.map(p => p[0])
    const ys = pts.map(p => p[1])
    return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }
  },
  contorno3 () {
    if (MESHED.on || PAINT.on || OSSO.on || SCULPT.on || TERR.on) return null
    const ids = []
    for (const e of SEL.ents()) {
      ids.push(e.id)
      if (e.grupo) for (const f of this.filhos(e)) ids.push(f.id)
    }
    if (!ids.length) return null
    return ids.length === 1 ? ids[0] : ids
  }
}

function delVarios () {
  const lista = SEL.topo(SEL.ents())
  if (!lista.length) return
  if (lista.length === 1) return delEnt(lista[0])
  const s = scene()
  mark()
  const fora = new Set()
  for (const e of lista) {
    fora.add(e)
    for (const d of R.hierDesc(s.ents, e)) fora.add(d)
  }
  s.ents = s.ents.filter(x => !fora.has(x))
  touch()
  select(null, true)
  toast(fora.size + ' ' + T('objetos apagados.') + ' ' + T('Ctrl+Z desfaz.'))
}
function dupVarios () {
  const lista = SEL.topo(SEL.ents())
  if (lista.length < 2) return dupEnt()
  const novos = []
  for (const e of lista) {
    const c = dupEnt(e)
    if (c) novos.push(c.id)
  }
  SEL.definir(novos)
  return novos
}
function inspSelecao (box) {
  const lista = SEL.ents()
  const e = selEnt()
  if (lista.length > 1) {
    const b = h('div', { class: 'multi-card' },
      h('b', null, lista.length + ' ' + T('objetos selecionados')),
      h('div', { class: 'multi-acts' },
        h('button', { class: 'bsm pri', onclick: () => GRUPO.agrupar(), title: 'Ctrl+G' }, ic('folder'), T('Agrupar')),
        h('button', { class: 'bsm', onclick: () => GRUPO.virarMolde(), title: T('Agrupa e guarda como molde (prefab) pra usar em qualquer cena') }, ic('molde'), T('Virar molde')),
        h('button', { class: 'bsm', onclick: () => dupVarios(), title: 'Ctrl+D' }, ic('copy'), T('Duplicar')),
        h('button', { class: 'bsm danger', onclick: () => delVarios(), title: 'Del' }, ic('trash'), T('Apagar')),
        h('button', { class: 'bsm', onclick: () => select(e ? e.id : null), title: T('Ficar só com o último') }, ic('x'))),
      ALINHA.botoes(),
      h('div', { class: 'hint' }, T('Mudar um campo abaixo muda em todos os selecionados que têm esse campo. “—” quer dizer valores diferentes; arrastar o nome do eixo soma em cada um. Na cena, arrastar move todos juntos.')))
    box.append(b)
  } else if (e && e.grupo) {
    const n = GRUPO.filhos(e).length
    box.append(h('div', { class: 'multi-card' },
      h('b', null, T('Grupo com') + ' ' + n + ' ' + (n === 1 ? T('objeto') : T('objetos'))),
      h('div', { class: 'multi-acts' },
        h('button', { class: 'bsm', onclick: () => GRUPO.desagrupar(), title: 'Ctrl+Shift+G' }, ic('folder'), T('Desagrupar')),
        h('button', { class: 'bsm', onclick: () => GRUPO.virarMolde(), title: T('Guarda o grupo como molde (prefab) pra usar em qualquer cena') }, ic('molde'), e.molde && ED.P.assets.some(a => a.id === e.molde) ? T('Aplicar no molde') : T('Virar molde')),
        h('button', { class: 'bsm', onclick: () => SEL.definir(GRUPO.filhos(e).filter(f => f.pai === e.id).map(f => f.id)) }, T('Escolher o que tem dentro'))),
      h('div', { class: 'hint' }, T('Clicar em qualquer parte escolhe o grupo inteiro. Dois cliques entram no grupo.'))))
  }
}

const MULTI = Symbol('multi')
function multiObj (alvos) {
  return new Proxy(alvos[0], {
    get (t, k) {
      if (k === MULTI) return alvos
      return t[k]
    },
    set (t, k, v) {
      for (const o of alvos) o[k] = v
      return true
    },
    deleteProperty (t, k) {
      for (const o of alvos) delete o[k]
      return true
    }
  })
}
function multiAlvos (e) {
  if (!SEL.varios() || !SEL.tem(e.id)) return null
  return [e].concat(SEL.ents().filter(o => o !== e))
}
function multiEnt (e) {
  const a = multiAlvos(e)
  return a ? multiObj(a) : e
}
function multiComp (e, comp) {
  const a = multiAlvos(e)
  if (!a) return e.c[comp]
  const cs = a.map(o => o.c[comp]).filter(Boolean)
  return cs.length > 1 ? multiObj(cs) : e.c[comp]
}
function misto (obj, k, def = null) {
  const a = obj && obj[MULTI]
  if (!a) return false
  const v0 = JSON.stringify(a[0][k] === undefined ? def : a[0][k])
  return a.some(o => JSON.stringify(o[k] === undefined ? def : o[k]) !== v0)
}
function multiSoma (obj, k, v0s, d, arred) {
  const a = obj[MULTI]
  a.forEach((o, i) => {
    o[k] = arred(v0s[i] + d)
  })
}
function addCompVarios (e, k) {
  const a = multiAlvos(e)
  if (!a) return addComp(e, k)
  mark()
  UNDO.trava = true
  try {
    for (const o of a) if (!o.c[k] && (!R.COMP[k].only || is3D())) addComp(o, k)
  } finally {
    UNDO.trava = false
  }
  refresh('insp', 'hier', 'tabs')
}
function tirarCompVarios (e, k) {
  const a = multiAlvos(e) || [e]
  mark()
  for (const o of a) delete o.c[k]
  touch()
  refresh('insp', 'hier', 'tabs')
}

const BUSCA = {
  norm (v) {
    return String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  },
  termo () {
    return this.norm(ED.filtroObj || '').trim()
  },
  texto (e) {
    const comps = Object.keys(e.c || {}).map(k => (R.COMP[k] ? R.COMP[k].label + ' ' : '') + k)
    if (e.c && e.c.mesh) comps.push(e.c.mesh.shape || '')
    if (e.grupo) comps.push(T('Grupo'))
    return this.norm([e.name, e.tag, comps.join(' ')].join(' '))
  },
  visiveis (s) {
    const t = this.termo()
    if (!t) return null
    const partes = t.split(/\s+/).filter(Boolean)
    const byId = new Map(s.ents.map(e => [e.id, e]))
    const achou = new Set()
    const mostra = new Set()
    for (const e of s.ents) {
      const tx = this.texto(e)
      if (!partes.every(p => tx.includes(p))) continue
      achou.add(e.id)
      let p = e
      let n = 0
      while (p && n++ < 500) {
        mostra.add(p.id)
        p = p.pai ? byId.get(p.pai) : null
      }
    }
    return { achou, mostra }
  },
  marca (nome) {
    const t = this.termo()
    if (!t) return nome
    const i = this.norm(nome).indexOf(t.split(/\s+/)[0])
    if (i < 0) return nome
    const n = t.split(/\s+/)[0].length
    return [nome.slice(0, i), h('span', { class: 'achou' }, nome.slice(i, i + n)), nome.slice(i + n)]
  }
}

const ALINHA = {
  caixa (e) {
    if (is3D() && e.layer !== 'ui') {
      const k = e.c.mesh ? 0.5 : 0
      const sx = Math.abs(e.sx === undefined ? 1 : e.sx) * k
      const sy = Math.abs(e.sy === undefined ? 1 : e.sy) * k
      const sz = Math.abs(e.sz === undefined ? 1 : e.sz) * k
      return { x0: (e.x || 0) - sx, x1: (e.x || 0) + sx, y0: (e.y || 0) - sy, y1: (e.y || 0) + sy, z0: (e.z || 0) - sz, z1: (e.z || 0) + sz }
    }
    const X = VIEW.xf(e)
    const pts = VIEW.corners(e).map(q => [(q[0] - X.ox) / X.s, (q[1] - X.oy) / X.s])
    const xs = pts.map(p => p[0])
    const ys = pts.map(p => p[1])
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), z0: 0, z1: 0 }
  },
  lista () {
    return SEL.topo(SEL.ents()).filter(e => !e.c.camera)
  },
  alinhar (modo) {
    const l = this.lista()
    if (l.length < 2) {
      toast(T('Escolha dois objetos ou mais pra alinhar.'), 'err')
      return 0
    }
    const ax = /^(esquerda|centroX|direita|x)/.test(modo) ? 'x' : /^(topo|meio|base|y)/.test(modo) ? 'y' : 'z'
    const cx = l.map(e => [e, this.caixa(e)])
    const a0 = Math.min(...cx.map(c => c[1][ax + '0']))
    const a1 = Math.max(...cx.map(c => c[1][ax + '1']))
    const tres = is3D() && l[0].layer !== 'ui'
    const lado = /esquerda|topo|Min/.test(modo) ? 0 : /direita|base|Max/.test(modo) ? 1 : 0.5
    const cima = tres && ax === 'y'
    mark()
    for (const [e, b] of cx) {
      const v0 = b[ax + '0']
      const v1 = b[ax + '1']
      let d
      if (lado === 0) d = (cima ? a1 - v1 : a0 - v0)
      else if (lado === 1) d = (cima ? a0 - v0 : a1 - v1)
      else d = (a0 + a1) / 2 - (v0 + v1) / 2
      e[ax] = Math.round(((Number(e[ax]) || 0) + d) * 1000) / 1000
    }
    touch()
    refresh('insp')
    VIEW.dirty = true
    return l.length
  },
  distribuir (ax) {
    const l = this.lista()
    if (l.length < 3) {
      toast(T('Escolha três objetos ou mais pra distribuir.'), 'err')
      return 0
    }
    const cx = l.map(e => [e, this.caixa(e)]).map(([e, b]) => [e, b, (b[ax + '0'] + b[ax + '1']) / 2])
    cx.sort((a, b) => a[2] - b[2])
    const ini = cx[0][2]
    const fim = cx[cx.length - 1][2]
    const passo = (fim - ini) / (cx.length - 1)
    mark()
    cx.forEach(([e, , c], i) => {
      e[ax] = Math.round(((Number(e[ax]) || 0) + (ini + passo * i - c)) * 1000) / 1000
    })
    touch()
    refresh('insp')
    VIEW.dirty = true
    return l.length
  },
  botoes () {
    const tres = is3D() && SEL.ents()[0] && SEL.ents()[0].layer !== 'ui'
    const b = (t, k, tx) => h('button', { class: 'bsm alin', title: T(t), onclick: () => this.alinhar(k) }, tx)
    const d = (t, k, tx) => h('button', { class: 'bsm alin', title: T(t), onclick: () => this.distribuir(k) }, tx)
    if (tres) {
      return h('div', { class: 'multi-acts alinhar' },
        b('Alinhar pelo X menor', 'xMin', 'X⇤'), b('Centralizar no X', 'xMeio', 'X↔'), b('Alinhar pelo X maior', 'xMax', 'X⇥'),
        b('Alinhar por cima', 'yMin', 'Y⇡'), b('Alinhar no chão (por baixo)', 'yMax', 'Y⇣'),
        b('Alinhar pelo Z menor', 'zMin', 'Z⇤'), b('Alinhar pelo Z maior', 'zMax', 'Z⇥'),
        d('Distribuir no X', 'x', '⋯X'), d('Distribuir no Z', 'z', '⋯Z'))
    }
    return h('div', { class: 'multi-acts alinhar' },
      b('Alinhar à esquerda', 'esquerda', '⇤'), b('Centralizar na horizontal', 'centroX', '↔'), b('Alinhar à direita', 'direita', '⇥'),
      b('Alinhar em cima', 'topo', '⤒'), b('Centralizar na vertical', 'meio', '↕'), b('Alinhar embaixo', 'base', '⤓'),
      d('Distribuir na horizontal', 'x', '⋯'), d('Distribuir na vertical', 'y', '⋮'))
  }
}

const GUIAS = {
  ligadas () {
    try {
      return localStorage.getItem('rune:guias') !== '0'
    } catch (err) {
      return true
    }
  },
  inicio (D) {
    if (!this.ligadas()) return
    const movem = [D.e].concat((D.outros || []).map(t => t.o))
    const fora = new Set()
    for (const m of movem) {
      fora.add(m.id)
      for (const f of R.hierDesc(scene().ents, m)) fora.add(f.id)
    }
    const ui = D.e.layer === 'ui'
    const caixas = movem.filter(m => !m.grupo).concat(...movem.filter(m => m.grupo).map(m => GRUPO.filhos(m).filter(f => !f.grupo))).map(m => ALINHA.caixa(m))
    if (!caixas.length) return
    D.cx0 = { x0: Math.min(...caixas.map(c => c.x0)), x1: Math.max(...caixas.map(c => c.x1)), y0: Math.min(...caixas.map(c => c.y0)), y1: Math.max(...caixas.map(c => c.y1)) }
    D.alvos = scene().ents.filter(o => !fora.has(o.id) && !o.grupo && !o.c.camera && o.active !== false && (o.layer === 'ui') === ui && (o.c.sprite || o.c.shape || o.c.text)).map(o => ALINHA.caixa(o))
    if (!ui) {
      const P = ED.P
      D.alvos.push({ x0: 0, x1: P.w || 1280, y0: 0, y1: P.h || 720 })
    }
  },
  ajusta (D, nx, ny) {
    D.guias = null
    if (!D.cx0 || !D.alvos) return [nx, ny]
    const dx = nx - D.p0[0]
    const dy = ny - D.p0[1]
    const lim = 6 / Math.max(0.01, D.X.s)
    const melhor = (a0, a1, eixo) => {
      const meu = [a0, (a0 + a1) / 2, a1]
      let best = null
      for (const c of D.alvos) {
        const deles = [c[eixo + '0'], (c[eixo + '0'] + c[eixo + '1']) / 2, c[eixo + '1']]
        for (const m of meu) {
          for (const o of deles) {
            const d = o - m
            if (Math.abs(d) <= lim && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, v: o, c }
          }
        }
      }
      return best
    }
    const bx = melhor(D.cx0.x0 + dx, D.cx0.x1 + dx, 'x')
    const by = melhor(D.cx0.y0 + dy, D.cx0.y1 + dy, 'y')
    const g = []
    if (bx) {
      nx += bx.d
      g.push({ x: bx.v, y0: Math.min(D.cx0.y0 + dy, bx.c.y0), y1: Math.max(D.cx0.y1 + dy, bx.c.y1) })
    }
    if (by) {
      ny += by.d
      g.push({ y: by.v, x0: Math.min(D.cx0.x0 + dx, by.c.x0), x1: Math.max(D.cx0.x1 + dx, by.c.x1) })
    }
    D.guias = g.length ? g : null
    return [nx, ny]
  },
  desenha (g, D) {
    if (!D || !D.guias || !D.X) return
    const X = D.X
    g.save()
    g.strokeStyle = '#ff5fa2'
    g.lineWidth = 1
    g.setLineDash([4, 3])
    for (const l of D.guias) {
      g.beginPath()
      if (l.x !== undefined) {
        g.moveTo(l.x * X.s + X.ox, l.y0 * X.s + X.oy - 12)
        g.lineTo(l.x * X.s + X.ox, l.y1 * X.s + X.oy + 12)
      } else {
        g.moveTo(l.x0 * X.s + X.ox - 12, l.y * X.s + X.oy)
        g.lineTo(l.x1 * X.s + X.ox + 12, l.y * X.s + X.oy)
      }
      g.stroke()
    }
    g.restore()
  }
}

function hierMarca () {
  const rows = $$('#entList .row[data-id]')
  if (!rows.length) return false
  let achou = !ED.sel
  for (const r of rows) {
    const id = r.dataset.id
    r.classList.toggle('sel', SEL.tem(id))
    r.classList.toggle('prim', id === ED.sel && SEL.varios())
    if (id === ED.sel) achou = true
  }
  return achou
}
function select (id, atualizarHier) {
  ED.sel = id || null
  ED.multi = new Set(ED.sel ? [ED.sel] : [])
  const abertos = typeof GRUPO !== 'undefined' ? Array.from(GRUPO.abertos).join(',') : ''
  if (typeof GRUPO !== 'undefined') GRUPO.fecharSeFora(ent(ED.sel))
  const mudouGrupo = typeof GRUPO !== 'undefined' && Array.from(GRUPO.abertos).join(',') !== abertos
  if (atualizarHier || mudouGrupo || !hierMarca()) refresh('hier', 'insp', 'tabs')
  else refresh('insp', 'tabs')
  VIEW.dirty = true
  if (ED.tab === 'runas') GRAPH.load()
  if (ED.tab === 'code') CODE.load()
  if (ED.tab === 'anim') {
    ANIM.sel = null
    ANIM.render()
  }
}
function entIcon (e) {
  const c = e.c
  if (e.grupo) return 'folder'
  if (c.camera) return 'cam'
  if (c.light) return 'light'
  if (c.mesh) return c.mesh.shape === 'sphere' ? 'sphere' : c.mesh.shape === 'cylinder' ? 'cyl' : c.mesh.shape === 'cone' ? 'cone' : c.mesh.shape === 'torus' ? 'torus' : c.mesh.shape === 'plane' ? 'plane' : c.mesh.shape === 'prisma' ? 'prisma' : c.mesh.shape === 'rampa' ? 'rampa' : c.mesh.shape === 'piramide' ? 'piramide' : 'cube'
  if (c.html) return 'ui'
  if (c.text && c.shape) return 'btn'
  if (c.text) return 'text'
  if (c.sprite) return 'sprite'
  if (c.shape) return 'shape'
  if (c.audio) return 'audio'
  if (c.runas) return 'rune'
  if (c.script) return 'code'
  return 'empty'
}

function layersOf (s) {
  if (!Array.isArray(s.camadas)) return []
  return s.camadas.map(id => sceneById(id)).filter(x => x && x !== s)
}
function stackScene (base, top) {
  if (!base || !top || base === top) return
  if (!Array.isArray(base.camadas)) base.camadas = []
  if (base.camadas.includes(top.id)) return
  mark()
  base.camadas.push(top.id)
  touch()
  refresh('scenes', 'insp')
  VIEW.dirty = true
  toast(T('Pronto: essa cena aparece por cima quando o jogo roda.'), 'ok', 3500)
}
function unstackScene (base, top) {
  mark()
  base.camadas = (base.camadas || []).filter(id => id !== top.id)
  touch()
  refresh('scenes', 'insp')
  VIEW.dirty = true
}
function renderScenes () {
  const box = $('#sceneList')
  box.innerHTML = ''
  const P = ED.P
  const clear = () => {
    for (const r of box.querySelectorAll('.dropb, .dropa, .dropin')) r.classList.remove('dropb', 'dropa', 'dropin')
  }
  const zone = (row, ev, mid) => {
    const r = row.getBoundingClientRect()
    const t = (ev.clientY - r.top) / Math.max(1, r.height)
    return mid && t > 0.3 && t < 0.7 ? 'in' : t < 0.5 ? 'b' : 'a'
  }
  for (const s of P.scenes) {
    const row = h('div', { class: 'row' + (s.id === ED.sceneId ? ' sel' : '') + (ED.playing && s.id === ED.cenaJogo ? ' jogo' : ''), 'data-cena': s.id, draggable: 'true', title: s.id === P.start ? 'Cena inicial do jogo' : 'Arraste pra mudar a ordem. Solte no meio de outra cena pra ficar por cima dela.' },
      h('span', { class: 'tag' }, s.mode === '3d' ? '3D' : '2D'),
      h('span', { class: 'nm' }, s.name),
      s.id === P.start ? h('span', { class: 'star', title: 'Cena inicial' }, '★') : null)
    row.onclick = () => openScene(s.id)
    row.ondblclick = () => renameRow(row, s.name, v => {
      mark()
      s.name = uniqueName(v, P.scenes.filter(x => x !== s).map(x => x.name))
      touch()
      refresh('scenes', 'tabs')
      VIEW.dirty = true
    })
    row.oncontextmenu = ev => {
      ev.preventDefault()
      sceneMenu(s, { x: ev.clientX, y: ev.clientY })
    }
    row.ondragstart = ev => {
      ED.dragScene = { id: s.id }
      ev.dataTransfer.effectAllowed = 'move'
      ev.dataTransfer.setData('text/plain', s.name)
    }
    row.ondragend = () => {
      ED.dragScene = null
      clear()
    }
    row.ondragover = ev => {
      const D = ED.dragScene
      if (!D || D.id === s.id) return
      ev.preventDefault()
      clear()
      row.classList.add('drop' + zone(row, ev, true))
    }
    row.ondragleave = () => row.classList.remove('dropb', 'dropa', 'dropin')
    row.ondrop = ev => {
      const D = ED.dragScene
      ED.dragScene = null
      clear()
      if (!D || D.id === s.id) return
      ev.preventDefault()
      const src = sceneById(D.id)
      if (!src) return
      const z = zone(row, ev, true)
      if (z === 'in') {
        stackScene(s, src)
        return
      }
      mark()
      P.scenes = P.scenes.filter(x => x !== src)
      P.scenes.splice(P.scenes.indexOf(s) + (z === 'a' ? 1 : 0), 0, src)
      touch()
      refresh('scenes')
    }
    box.append(row)
    for (const ls of layersOf(s)) {
      const lr = h('div', { class: 'row lay', draggable: 'true', title: 'Aparece por cima de “' + s.name + '” quando o jogo roda. Clique pra abrir.' },
        ic('layers'),
        h('span', { class: 'tag' }, ls.mode === '3d' ? '3D' : '2D'),
        h('span', { class: 'nm' }, ls.name),
        h('button', { class: 'x', title: 'Tirar de cima', onclick: ev => {
          ev.stopPropagation()
          unstackScene(s, ls)
        } }, ic('x')))
      lr.onclick = () => openScene(ls.id)
      lr.ondragstart = ev => {
        ED.dragScene = { id: ls.id, from: s.id }
        ev.dataTransfer.effectAllowed = 'move'
        ev.dataTransfer.setData('text/plain', ls.name)
      }
      lr.ondragend = () => {
        ED.dragScene = null
        clear()
      }
      lr.ondragover = ev => {
        const D = ED.dragScene
        if (!D || D.id === ls.id || D.id === s.id) return
        ev.preventDefault()
        clear()
        lr.classList.add('drop' + zone(lr, ev, false))
      }
      lr.ondragleave = () => lr.classList.remove('dropb', 'dropa')
      lr.ondrop = ev => {
        const D = ED.dragScene
        ED.dragScene = null
        clear()
        if (!D || D.id === ls.id || D.id === s.id) return
        ev.preventDefault()
        mark()
        const list = (s.camadas || []).filter(id => id !== D.id)
        list.splice(list.indexOf(ls.id) + (zone(lr, ev, false) === 'a' ? 1 : 0), 0, D.id)
        s.camadas = list
        touch()
        refresh('scenes', 'insp')
        VIEW.dirty = true
      }
      box.append(lr)
    }
  }
}
function sceneMenu (s, at) {
  menu(at, [
    { head: s.name },
    { label: 'Abrir', icon: 'scene', act: () => openScene(s.id) },
    { label: 'Definir como cena inicial', icon: 'star', disabled: s.id === ED.P.start, act: () => {
      mark()
      ED.P.start = s.id
      touch()
      refresh('scenes', 'insp')
    } },
    { label: 'Renomear', icon: 'text', act: async () => {
      const v = await promptText('Renomear cena', null, s.name)
      if (!v) return
      mark()
      s.name = uniqueName(v, ED.P.scenes.filter(x => x !== s).map(x => x.name))
      touch()
      refresh('scenes', 'tabs')
    } },
    { label: 'Pôr por cima de outra cena…', icon: 'layers', disabled: ED.P.scenes.length < 2, act: () => menu(at, [{ head: 'Pôr “' + s.name + '” por cima de' }].concat(ED.P.scenes.filter(x => x !== s).map(x => ({ label: x.name, icon: 'scene', sub: x.mode === '3d' ? '3D' : '2D', act: () => stackScene(x, s) })))) },
    { label: 'Duplicar', icon: 'copy', act: () => {
      mark()
      const c = R.clone(s)
      c.id = R.uid('s')
      c.name = uniqueName(s.name + ' cópia', ED.P.scenes.map(x => x.name))
      for (const e of c.ents) e.id = R.uid('e')
      ED.P.scenes.splice(ED.P.scenes.indexOf(s) + 1, 0, c)
      touch()
      openScene(c.id)
    } },
    '-',
    { label: 'Apagar cena', icon: 'trash', disabled: ED.P.scenes.length < 2, act: async () => {
      if (!await ask('Apagar cena?', `A cena “${s.name}” e todos os objetos dela vão sumir. Dá pra desfazer com Ctrl+Z.`, 'Apagar', true)) return
      mark()
      ED.P.scenes = ED.P.scenes.filter(x => x !== s)
      for (const x of ED.P.scenes) if (Array.isArray(x.camadas)) x.camadas = x.camadas.filter(id => id !== s.id)
      if (ED.P.start === s.id) ED.P.start = ED.P.scenes[0].id
      touch()
      openScene(ED.sceneId === s.id ? ED.P.scenes[0].id : ED.sceneId)
    } }
  ])
}
function openScene (id) {
  if (ED.playing) return
  ED.sceneId = id
  ED.sel = null
  refresh('scenes', 'hier', 'insp', 'tabs')
  VIEW.dirty = true
  if (ED.tab === 'runas') GRAPH.load()
  if (ED.tab === 'code') CODE.load()
}
function addScene (mode) {
  mark()
  const s = R.newScene(uniqueName(mode === '3d' ? 'Cena 3D' : 'Cena', ED.P.scenes.map(x => x.name)), mode)
  ED.P.scenes.push(s)
  touch()
  openScene(s.id)
  toast(`Cena “${s.name}” criada.`, 'ok')
}
function renameRefs (old, nu) {
  if (!old || old === nu) return 0
  let n = 0
  for (const s of ED.P.scenes) {
    for (const e of s.ents) {
      if (e.c.camera && e.c.camera.follow === old) {
        e.c.camera.follow = nu
        n++
      }
      if (!e.c.runas) continue
      for (const nd of e.c.runas.nodes) {
        const d = R.NODES[nd.t]
        if (!d || !nd.p) continue
        for (const pin of d.ins) {
          if (pin[1] === 'obj' && nd.p[pin[0]] === old) {
            nd.p[pin[0]] = nu
            n++
          }
        }
        if (nd.t === 'ev_collide' && nd.p.tag === old) {
          nd.p.tag = nu
          n++
        }
      }
    }
  }
  if (n) toast(`${n} referência${n === 1 ? '' : 's'} a “${old}” virou “${nu}”.`)
  return n
}
function renameRow (row, cur, done) {
  const nm = row.querySelector('.nm')
  const inp = h('input', { class: 'ren', value: cur, spellcheck: 'false' })
  nm.replaceWith(inp)
  inp.focus()
  inp.select()
  let ok = true
  const end = () => {
    if (!ok) return
    ok = false
    const v = inp.value.trim()
    if (v && v !== cur) done(v)
    else inp.replaceWith(nm)
  }
  inp.onkeydown = ev => {
    ev.stopPropagation()
    if (ev.key === 'Enter') end()
    if (ev.key === 'Escape') {
      ok = false
      inp.replaceWith(nm)
    }
  }
  inp.onblur = end
  inp.onclick = ev => ev.stopPropagation()
}

let dragEnt = null
function hierTres (e) {
  return is3D() && e.layer !== 'ui'
}
function hierArvore (s) {
  const ids = new Set(s.ents.map(e => e.id))
  const filhos = new Map()
  for (const e of s.ents) {
    const p = e.pai && ids.has(e.pai) && e.pai !== e.id ? e.pai : ''
    if (!filhos.has(p)) filhos.set(p, [])
    filhos.get(p).push(e)
  }
  const out = []
  const visto = new Set()
  const anda = (pid, nivel) => {
    for (const e of filhos.get(pid) || []) {
      if (visto.has(e.id)) continue
      visto.add(e.id)
      out.push([e, nivel, (filhos.get(e.id) || []).length])
      anda(e.id, nivel + 1)
    }
  }
  anda('', 0)
  for (const e of s.ents) if (!visto.has(e.id)) out.push([e, 0, 0])
  return out
}
function hierPode (s, filho, pai) {
  if (!pai) return true
  if (filho === pai || R.hierCiclo(s.ents, filho, pai)) return false
  return hierTres(filho) === hierTres(pai)
}
function hierPrender (filho, pai) {
  const s = scene()
  if (!hierPode(s, filho, pai)) {
    toast(T('Não dá pra prender aí: o objeto não pode ser filho dele mesmo, e Interface só prende em Interface.'), 'err')
    return false
  }
  mark()
  if (pai) filho.pai = pai.id
  else delete filho.pai
  delete filho.paiOsso
  delete filho._hp
  if (pai && ED.fechados) ED.fechados.delete(pai.id)
  touch()
  refresh('hier', 'insp')
  VIEW.dirty = true
  return true
}
function renderHier () {
  const box = $('#entList')
  box.innerHTML = ''
  const s = scene()
  if (!ED.fechados) ED.fechados = new Set()
  if (!s.ents.length) {
    box._ordem = []
    box.onscroll = null
    box.append(h('div', { class: 'empty-note' }, 'Cena vazia. Use o + aqui em cima, ou arraste uma imagem dos Recursos pra cena.'))
    return
  }
  const byId = new Map(s.ents.map(e => [e.id, e]))
  const escondido = e => {
    let p = e.pai ? byId.get(e.pai) : null
    let n = 0
    while (p && n++ < 200) {
      if (ED.fechados.has(p.id)) return true
      p = p.pai ? byId.get(p.pai) : null
    }
    return false
  }
  const limpa = () => {
    for (const r of $$('#entList .row')) r.classList.remove('dropb', 'dropa', 'dropin')
    box.classList.remove('dropfora')
  }
  box.ondragover = ev => {
    if (!dragEnt || ev.target !== box) return
    ev.preventDefault()
    box.classList.add('dropfora')
  }
  box.ondragleave = ev => {
    if (ev.target === box) box.classList.remove('dropfora')
  }
  box.ondrop = ev => {
    if (!dragEnt || ev.target !== box) return
    ev.preventDefault()
    limpa()
    const src = byId.get(dragEnt)
    if (!src || !src.pai) return
    hierPrender(src, null)
  }
  const filtro = BUSCA.visiveis(s)
  if (filtro && !filtro.achou.size) box.append(h('div', { class: 'empty-note' }, T('Nenhum objeto com') + ' “' + (ED.filtroObj || '').trim() + '”.'))
  const itens = []
  for (const it of hierArvore(s)) if (filtro ? filtro.mostra.has(it[0].id) : !escondido(it[0])) itens.push(it)
  box._ordem = itens.map(it => it[0].id)
  const linha = (e, nivel, nf) => {
    const eye = h('button', { class: 'eye' + (e.active === false ? ' off' : ''), title: e.active === false ? 'Desligado (não aparece no jogo; serve de modelo pra clonar)' : 'Ligado' }, ic(e.active === false ? 'eyeoff' : 'eye'))
    const car = h('button', { class: 'car' + (nf ? '' : ' none'), title: ED.fechados.has(e.id) ? T('Mostrar os filhos') : T('Esconder os filhos'), 'data-car': e.id }, ED.fechados.has(e.id) ? '▸' : '▾')
    car.onclick = ev => {
      ev.stopPropagation()
      if (ED.fechados.has(e.id)) ED.fechados.delete(e.id)
      else ED.fechados.add(e.id)
      renderHier()
    }
    const lock = h('button', { class: 'lock' + (e.travado ? ' on' : ''), title: e.travado ? T('Trancado: não escolhe clicando na cena. Clique pra destrancar.') : T('Trancar (não escolhe clicando na cena)') }, ic(e.travado ? 'lock' : 'unlock'))
    lock.onclick = ev => {
      ev.stopPropagation()
      GRUPO.trancar(SEL.tem(e.id) && SEL.varios() ? SEL.ents() : [e])
    }
    const row = h('div', { class: 'row' + (SEL.tem(e.id) ? ' sel' : '') + (e.id === ED.sel && SEL.varios() ? ' prim' : '') + (e.active === false ? ' off' : '') + (nivel ? ' filho' : '') + (e.grupo ? ' grupo' : '') + (GRUPO.trancado(e) ? ' trancado' : '') + (filtro && !filtro.achou.has(e.id) ? ' contexto' : ''), draggable: 'true', 'data-id': e.id, style: { paddingLeft: (4 + nivel * 14) + 'px' } },
      car,
      h('span', { class: 'ic k-' + entIcon(e) }, ic(entIcon(e))),
      h('span', { class: 'nm', style: e.molde ? { color: '#7ec8ff' } : null }, filtro && filtro.achou.has(e.id) ? BUSCA.marca(e.name) : e.name),
      e.paiOsso ? h('span', { class: 'tag', title: T('Preso no osso') + ' ' + e.paiOsso }, ic('bone')) : null,
      e.molde ? h('span', { class: 'ic', title: 'Cópia de um molde', style: { color: '#7ec8ff' } }, ic('molde')) : null,
      e.layer === 'ui' ? h('span', { class: 'tag', title: 'Interface: fica parado na tela' }, 'UI') : null,
      e.c.runas ? h('span', { class: 'ic', title: 'Tem Runas', style: { color: '#b23cf0' } }, ic('rune')) : null,
      e.c.script ? h('span', { class: 'ic', title: 'Tem script JS', style: { color: '#33a2e6' } }, ic('code')) : null,
      e.comps && e.comps.length ? h('span', { class: 'ic', title: T('Tem componentes seus'), style: { color: '#2c9a7c' } }, ic('code')) : null,
      lock,
      eye)
    eye.onclick = ev => {
      ev.stopPropagation()
      mark()
      e.active = e.active === false
      touch()
      refresh('hier', 'insp')
    }
    row.onclick = ev => {
      if (ev.ctrlKey || ev.metaKey) {
        SEL.alternar(e.id)
        ED.ancoraHier = e.id
        return
      }
      if (ev.shiftKey && ED.ancoraHier && ent(ED.ancoraHier)) {
        const ids = box._ordem || $$('#entList .row').map(r => r.dataset.id)
        const i0 = ids.indexOf(ED.ancoraHier)
        const i1 = ids.indexOf(e.id)
        if (i0 >= 0 && i1 >= 0) {
          SEL.definir(ids.slice(Math.min(i0, i1), Math.max(i0, i1) + 1), e.id)
          return
        }
      }
      ED.ancoraHier = e.id
      select(e.id)
    }
    row.ondblclick = () => renameRow(row, e.name, v => {
      mark()
      const old = e.name
      e.name = v
      renameRefs(old, v)
      touch()
      refresh('hier', 'insp', 'tabs')
    })
    row.oncontextmenu = ev => {
      ev.preventDefault()
      if (!SEL.tem(e.id)) select(e.id)
      entMenu(e, { x: ev.clientX, y: ev.clientY })
    }
    row.ondragstart = ev => {
      dragEnt = e.id
      ev.dataTransfer.effectAllowed = 'move'
      ev.dataTransfer.setData('rune/ent', e.id)
    }
    row.ondragend = () => {
      dragEnt = null
      limpa()
    }
    row.ondragover = ev => {
      if (!dragEnt || dragEnt === e.id) return
      ev.preventDefault()
      const src = byId.get(dragEnt)
      const r = row.getBoundingClientRect()
      const y = (ev.clientY - r.top) / r.height
      const dentro = y > 0.28 && y < 0.72 && src && hierPode(s, src, e)
      row.classList.toggle('dropin', !!dentro)
      row.classList.toggle('dropa', !dentro && y >= 0.5)
      row.classList.toggle('dropb', !dentro && y < 0.5)
    }
    row.ondragleave = () => row.classList.remove('dropb', 'dropa', 'dropin')
    row.ondrop = ev => {
      ev.preventDefault()
      const dentro = row.classList.contains('dropin')
      const after = row.classList.contains('dropa')
      limpa()
      const src = byId.get(dragEnt)
      if (!src || src === e) return
      if (dentro) {
        hierPrender(src, e)
        return
      }
      const novoPai = e.pai ? byId.get(e.pai) : null
      if (novoPai && !hierPode(s, src, novoPai)) return
      mark()
      s.ents.splice(s.ents.indexOf(src), 1)
      s.ents.splice(s.ents.indexOf(e) + (after ? 1 : 0), 0, src)
      if (novoPai) src.pai = novoPai.id
      else delete src.pai
      if (src.pai !== (src._hp && src._hp.pai)) delete src.paiOsso
      touch()
      refresh('hier', 'insp')
    }
    return row
  }
  hierVirtual(box, itens, linha)
}
function hierVirtual (box, itens, linha) {
  box.onscroll = null
  if (itens.length <= 300) {
    const fr = document.createDocumentFragment()
    for (const it of itens) fr.append(linha(it[0], it[1], it[2]))
    box.append(fr)
    return
  }
  const r0 = linha(itens[0][0], itens[0][1], itens[0][2])
  box.append(r0)
  const cs = getComputedStyle(r0)
  const alt = Math.max(16, (r0.offsetHeight || 26) + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0))
  r0.remove()
  const topo = h('div', { class: 'hier-espaco' })
  const meio = h('div', { class: 'hier-janela' })
  const fundo = h('div', { class: 'hier-espaco' })
  box.append(topo, meio, fundo)
  let a0 = -1
  let b0 = -1
  const pinta = () => {
    const a = Math.max(0, Math.floor(box.scrollTop / alt) - 25)
    const b = Math.min(itens.length, Math.ceil((box.scrollTop + Math.max(box.clientHeight, 200)) / alt) + 25)
    if (a === a0 && b === b0) return
    a0 = a
    b0 = b
    topo.style.height = a * alt + 'px'
    fundo.style.height = (itens.length - b) * alt + 'px'
    meio.textContent = ''
    const fr = document.createDocumentFragment()
    let i = a
    while (i < b) {
      fr.append(linha(itens[i][0], itens[i][1], itens[i][2]))
      i++
    }
    meio.append(fr)
  }
  let pedido = false
  box.onscroll = () => {
    if (pedido) return
    pedido = true
    requestAnimationFrame(() => {
      pedido = false
      pinta()
    })
  }
  if (ED.sel) {
    const k = itens.findIndex(it => it[0].id === ED.sel)
    if (k >= 0 && (k * alt < box.scrollTop || k * alt > box.scrollTop + box.clientHeight - alt)) box.scrollTop = Math.max(0, k * alt - box.clientHeight / 2)
  }
  pinta()
}
function entMenu (e, at) {
  const s = scene()
  const i = s.ents.indexOf(e)
  if (SEL.varios()) {
    const n = SEL.ids().length
    menu(at, [
      { head: n + ' ' + T('objetos selecionados') },
      { label: 'Agrupar', icon: 'folder', kbd: 'Ctrl+G', act: () => GRUPO.agrupar() },
      { label: 'Agrupar e virar molde', sub: 'Prefab pra usar em qualquer cena', icon: 'molde', act: () => GRUPO.virarMolde() },
      { label: 'Trancar ou destrancar', icon: 'lock', act: () => GRUPO.trancar(SEL.ents()) },
      { label: 'Duplicar', icon: 'copy', kbd: 'Ctrl+D', act: () => dupVarios() },
      { label: 'Apagar', icon: 'trash', kbd: 'Del', act: () => delVarios() }
    ])
    return
  }
  menu(at, [
    { head: e.name },
    { label: 'Renomear', icon: 'text', kbd: 'F2', act: () => renameSel() },
    { label: 'Duplicar', icon: 'copy', kbd: 'Ctrl+D', act: () => dupEnt() },
    e.grupo ? { label: 'Desagrupar', icon: 'folder', kbd: 'Ctrl+Shift+G', act: () => GRUPO.desagrupar() } : { label: 'Agrupar', sub: 'Vira um grupo que move como um só', icon: 'folder', kbd: 'Ctrl+G', act: () => GRUPO.agrupar() },
    e.molde && ED.P.assets.some(a => a.id === e.molde) ? { label: 'Aplicar no molde', sub: 'Todas as cópias ficam iguais a esta', icon: 'molde', act: () => moldeAplicar(e) } : { label: 'Virar molde', sub: 'Reusar em qualquer cena, como prefab', icon: 'molde', act: () => moldeCriar(e) },
    { label: e.travado ? 'Destrancar' : 'Trancar', sub: e.travado ? null : 'Não escolhe mais clicando na cena', icon: e.travado ? 'unlock' : 'lock', act: () => GRUPO.trancar([e]) },
    { label: e.active === false ? 'Ligar' : 'Desligar (vira modelo)', icon: e.active === false ? 'eye' : 'eyeoff', act: () => {
      mark()
      e.active = e.active === false
      touch()
      refresh('hier', 'insp')
    } },
    { label: 'Subir na lista', icon: 'chev', disabled: i <= 0, act: () => moveEnt(e, -1) },
    { label: 'Descer na lista', icon: 'chev', disabled: i >= s.ents.length - 1, act: () => moveEnt(e, 1) },
    { label: 'Abrir Runas', icon: 'rune', act: () => {
      select(e.id)
      setTab('runas')
    } },
    { label: 'Abrir código', icon: 'code', act: () => {
      select(e.id)
      setTab('code')
    } },
    ED.P.scenes.length > 1 ? { label: 'Copiar pra outra cena…', icon: 'scene', act: () => copyToScene(e) } : null,
    '-',
    { label: 'Apagar', icon: 'trash', kbd: 'Del', act: () => delEnt() }
  ])
}
function moveEnt (e, d) {
  const s = scene()
  const i = s.ents.indexOf(e)
  const j = i + d
  if (j < 0 || j >= s.ents.length) return
  mark()
  s.ents.splice(i, 1)
  s.ents.splice(j, 0, e)
  touch()
  refresh('hier')
}
function copyToScene (e) {
  const items = ED.P.scenes.filter(s => s.id !== ED.sceneId).map(s => ({
    label: s.name,
    sub: s.mode === '3d' ? 'Cena 3D' : 'Cena 2D',
    icon: 'scene',
    act: () => {
      mark()
      const c = R.clone(e)
      c.id = R.uid('e')
      c.name = uniqueName(e.name, s.ents.map(x => x.name))
      delete c.pai
      delete c.paiOsso
      s.ents.push(c)
      const desc = R.hierDesc(scene().ents, e)
      if (desc.length) {
        const tres = hierTres(e)
        for (const f of R.hierCopia(c, e.id, (tres ? R.H3 : R.H2).de(e), desc, tres)) s.ents.push(f)
      }
      touch()
      toast(`“${c.name}” copiado pra “${s.name}”.`, 'ok')
    }
  }))
  menu({ x: window.innerWidth / 2 - 100, y: window.innerHeight / 3 }, [{ head: 'Copiar pra qual cena?' }].concat(items))
}
function renameSel () {
  const row = $(`#entList .row[data-id="${ED.sel}"]`)
  const e = selEnt()
  if (!row || !e) return
  renameRow(row, e.name, v => {
    mark()
    const old = e.name
    e.name = v
    renameRefs(old, v)
    touch()
    refresh('hier', 'insp', 'tabs')
  })
}
function dupEnt (alvo) {
  const e = alvo && alvo.c ? alvo : selEnt()
  if (!e) return
  const s = scene()
  mark()
  const c = R.clone(e)
  c.id = R.uid('e')
  c.name = uniqueName(e.name, s.ents.map(x => x.name))
  if (is3D() && e.layer !== 'ui') c.x = (c.x || 0) + 1
  else {
    c.x = (c.x || 0) + 24
    c.y = (c.y || 0) + 24
  }
  delete c._hp
  const desc = R.hierDesc(s.ents, e)
  const tres = hierTres(e)
  const copias = desc.length ? R.hierCopia(c, e.id, (tres ? R.H3 : R.H2).de(e), desc, tres) : []
  const fim = desc.length ? Math.max(...desc.map(x => s.ents.indexOf(x)), s.ents.indexOf(e)) : s.ents.indexOf(e)
  s.ents.splice(fim + 1, 0, c, ...copias)
  touch()
  select(c.id)
  return c
}
function delEnt (alvo, quieto) {
  const e = alvo && alvo.c ? alvo : selEnt()
  if (!e) return
  const s = scene()
  mark()
  const fora = new Set([e].concat(R.hierDesc(s.ents, e)))
  const apagaSelecao = fora.has(selEnt())
  s.ents = s.ents.filter(x => !fora.has(x))
  touch()
  if (apagaSelecao) select(null, true)
  else refresh('hier', 'insp')
  if (quieto) return
  toast(fora.size > 1 ? `“${e.name}” ${T('apagado junto com os filhos')} (${fora.size - 1}). ${T('Ctrl+Z desfaz.')}` : `“${e.name}” apagado. Ctrl+Z desfaz.`)
}

function viewCenter () {
  if (is3D()) {
    const t = VIEW.cam3().t
    return { x: Math.round(t[0] * 2) / 2, y: 0.5, z: Math.round(t[2] * 2) / 2 }
  }
  const c = VIEW.cam2()
  return { x: Math.round(c.x), y: Math.round(c.y) }
}
function graphOf (spec, links, vars) {
  const nodes = spec.map(([id, t, x, y, p]) => ({ id, t, x, y, p: Object.assign(defaultsOf(t), p || {}) }))
  return { nodes, links: (links || []).map(([a, ap, b, bp]) => ({ a, ap, b, bp })), vars: vars || [] }
}
function defaultsOf (t) {
  const d = R.NODES[t]
  const p = {}
  if (!d) return p
  for (const pin of d.ins) if (pin[1] !== 'exec' && pin[2] !== null && pin[2] !== undefined) p[pin[0]] = pin[2]
  for (const pr of d.props) p[pr[0]] = pr[2]
  return p
}
function ensureGlobal (name, value) {
  if (!ED.P.globals.find(g => g.name === name)) ED.P.globals.push({ name, type: typeof value === 'number' ? 'num' : typeof value === 'boolean' ? 'bool' : 'str', value })
}
const INSP_GRUPOS = {
  body: [
    { k: ['w', 'h', 'd'], rot: 'Tamanho da colisão', dica: 'Largura, altura e profundidade. 0 = do tamanho do objeto.' },
    { k: ['ox', 'oy', 'oz'], rot: 'Deslocar a colisão' },
    { k: ['vx', 'vy', 'vz'], rot: 'Velocidade' }
  ]
}
const ENT_KINDS = {
  empty: ['Objeto vazio', 'empty', 'Um ponto pra pendurar Runas ou código'],
  shape: ['Forma', 'shape', 'Retângulo, círculo, estrela…'],
  text: ['Texto', 'text', 'Escreve no mundo do jogo'],
  sprite: ['Sprite', 'sprite', 'Uma imagem ou animação'],
  player: ['Personagem', 'body', 'Anda com as setas e pula com Espaço'],
  floor: ['Chão', 'floor', 'Uma plataforma sólida'],
  button: ['Botão', 'btn', 'Botão de interface que reage ao clique'],
  html: ['Interface HTML', 'ui', 'Menus, painéis e textos em HTML e CSS'],
  uitext: ['Placar', 'ui', 'Texto fixo na tela, mostra uma variável'],
  camera: ['Câmera', 'cam', 'Define o que aparece na tela'],
  audio: ['Som', 'audio', 'Toca um som ou música'],
  cube: ['Cubo', 'cube', ''],
  sphere: ['Esfera', 'sphere', ''],
  barro: ['Barro (escultura)', 'sculpt', 'Bola de barro pra esculpir, como no Blender'],
  terreno: ['Terreno', 'ter_relevo', 'Chão com morros, camadas de grama e terra, árvores e plantas'],
  cylinder: ['Cilindro', 'cyl', ''],
  cone: ['Cone', 'cone', ''],
  torus: ['Rosca', 'torus', ''],
  prisma: ['Telhado', 'prisma', 'Prisma triangular, bom pra telhados'],
  rampa: ['Rampa', 'rampa', 'Dá pra subir andando'],
  piramide: ['Pirâmide', 'piramide', ''],
  plane: ['Plano', 'plane', 'Chão ou parede fina'],
  model: ['Modelo OBJ', 'model', 'Um modelo 3D importado'],
  light: ['Luz', 'light', 'Luz colorida que ilumina em volta'],
  lanterna: ['Lanterna', 'light', 'Luz em cone com feixe visível no ar'],
  fogueira: ['Fogueira', 'fire', 'Fogo, brasas, fumaça e luz que tremula'],
  vela: ['Vela', 'fire', 'Chaminha com luz quente'],
  poeira: ['Poeira no ar', 'sparkle', 'Brilha onde a luz passa'],
  nevoa: ['Névoa ou gás', 'sparkle', 'Nuvem que acende na luz'],
  particulas: ['Partículas', 'sparkle', 'Fumaça, faíscas, neve, chuva, magia…'],
  chuva: ['Chuva', 'drop', 'Chuva com vento, respingos e relâmpagos (no 3D cai no mundo e molha o chão)'],
  vigia: ['Câmera de vigilância', 'cam', 'Filma a cena com estática e REC, pra mostrar num monitor, no HUD ou na tela toda'],
  monitor: ['Monitor de câmera', 'cam', 'Tela que mostra o vídeo de uma Câmera de vigilância'],
  agua: ["Água (embaixo d'água)", 'drop', 'Cena embaixo do mar: raios de sol, luz dançando no fundo, superfície vista de baixo'],
  cardume: ['Cardume de peixes', 'dots', 'Peixes nadando juntos, desviando um do outro'],
  perseguidor: ['Inimigo que persegue', 'move', 'Acha o caminho até o jogador desviando das paredes (navegação)'],
  sprite3d: ['Sprite 3D (personagem 2D)', 'sprite', 'Personagem ou objeto 2D em pé no cenário 3D, sempre encarando a câmera, com 4 ou 8 direções'],
  espelho: ['Espelho', 'plane', 'Plano que reflete a cena de verdade'],
  lago: ['Lago (água parada)', 'drop', 'Água que reflete o céu e a cena, ondulando'],
  clima: ['Clima e hora do dia', 'nuvem', 'Dia e noite, nuvens, vento, chuva e tempestade que mudam sozinhos'],
  cidade: ['Cidade (gerada)', 'predio', 'Ruas, prédios com janelas que acendem, postes, árvores e carros, a partir de uma semente'],
  floresta: ['Floresta (gerada)', 'arvore', 'Árvores e pedras espalhadas, a partir de uma semente'],
  rochas: ['Pedras (geradas)', 'pedra', 'Pedras de formatos diferentes espalhadas, a partir de uma semente'],
  filtroTela: ['Filtro de tela', 'sparkle', 'Fita VHS, TV de tubo, câmera de segurança ou filme velho na tela toda'],
  inimigoRonda: ['Inimigo com rota', 'move', 'Anda por uma rota de pontos e ataca na porta, com nível de IA por noite (tipo FNaF)'],
  vidroChuva: ['Vidro com chuva', 'drop', 'Plano com chuva caindo por trás (janela, vitrine, TV)'],
  hero: ['Herói 3D', 'body', 'Anda com as setas, pula com Espaço'],
  gelatina: ['Gelatina', 'sparkle', 'Bloco mole que cai, amassa e balança'],
  pano: ['Pano', 'sparkle', 'Tecido preso em cima, balança com vento'],
  corda: ['Corda', 'sparkle', 'Corda presa numa ponta, dá pra amarrar em outro objeto'],
  fps: ['Jogador FPS', 'focus', 'Primeira pessoa: mouse olha, W A S D anda, clique atira'],
  torneira: ['Água (torneira)', 'drop', 'Jato de água que escorre e enche'],
  balde: ['Balde d’água', 'drop', 'Um bloco de água que cai e espalha'],
  lava: ['Lava', 'drop', 'Líquido grosso que brilha'],
  alvo: ['Alvo de tiro', 'cube', 'Some quando leva tiro']
}
function addEntItems (at) {
  const three = is3D()
  const keys = three ? ['terreno', 'cube', 'sphere', 'barro', 'cylinder', 'cone', 'torus', 'prisma', 'rampa', 'piramide', 'plane', 'model', 'light', 'lanterna', 'fogueira', 'vela', 'poeira', 'nevoa', 'particulas', 'chuva', 'vidroChuva', 'torneira', 'balde', 'lava', 'pano', 'corda', 'hero', 'fps', 'alvo', 'empty', 'camera', 'vigia', 'monitor', 'inimigoRonda', 'filtroTela', 'agua', 'cardume', 'sprite3d', 'perseguidor', 'espelho', 'lago', 'clima', 'cidade', 'floresta', 'rochas', 'uitext', 'button', 'html', 'audio'] : ['shape', 'sprite', 'text', 'player', 'inimigoRonda', 'floor', 'gelatina', 'pano', 'corda', 'torneira', 'balde', 'lava', 'button', 'uitext', 'html', 'light', 'fogueira', 'vela', 'particulas', 'chuva', 'filtroTela', 'empty', 'camera', 'audio']
  return keys.map(k => ({ label: ENT_KINDS[k][0], sub: ENT_KINDS[k][2] || null, icon: ENT_KINDS[k][1], disabled: k === 'model' && !assetsOf('model').length, title: k === 'model' && !assetsOf('model').length ? 'Importe um .obj nos Recursos primeiro' : null, act: () => {
    const e = makeEnt(k, at)
    if (k === 'barro' && e) SCULPT.enter(e)
    if (k === 'terreno' && e) {
      TERR.enter(e, 'relevo')
      if (scene().ents.some(x => x !== e && x.c.mesh && x.c.mesh.shape === 'plane' && Math.abs(x.y || 0) < 0.6 && x.name === 'Chão')) toast(T('O Chão que já estava na cena ficou embaixo do terreno. Se não precisar mais dele, apague (Delete).'), 'ok', 6500)
    }
  } }))
}
function darken2D (s) {
  if (!s || s.mode === '3d' || Number(s.escuro) > 0) return
  s.escuro = 0.75
  s.escuroCor = s.escuroCor || '#0b0818'
  setTimeout(() => toast(T('A cena ficou no escuro pra luz aparecer. Ajuste em “Escuridão”, no painel da cena.'), 'ok', 5000), 50)
}
function toggleSolid (e) {
  if (!e || e.layer === 'ui') return
  mark()
  e.solido = !e.solido
  touch()
  refresh('insp')
  VIEW.dirty = true
  toast(e.solido ? T('Agora é sólido: outros sólidos não atravessam.') : T('Não é mais sólido.'), 'ok')
}
function shortcutsHelp () {
  const rows = [
    ['V / W', 'Mover e selecionar'], ['E', 'Girar'], ['R', 'Escalar'], ['T', 'Texto: clique onde ele vai ficar'], ['H', 'Hitbox: ver e editar a colisão'],
    ['L', 'Liga/desliga “Sólido” no selecionado'], ['G', 'Encaixar na grade'], ['F', 'Focar no selecionado'], ['Shift + A', 'Menu de criar objeto'],
    ['Ctrl + D', 'Duplicar'], ['Del', 'Apagar'], ['F2', 'Renomear'], ['Setas', 'Empurrar (Shift = 10)'],
    ['Shift ou Ctrl + clique', 'Somar ou tirar da seleção (na cena e na lista)'], ['Shift + arrastar no vazio', 'Selecionar com uma caixa'], ['Ctrl + A', 'Selecionar tudo'], ['Ctrl + G', 'Agrupar os selecionados'], ['Ctrl + Shift + G', 'Desfazer o grupo'], ['Dois cliques', 'Entrar no grupo pra escolher uma parte'],
    ['Botão direito + W A S D', '3D: andar pela cena (Q/E desce e sobe, Shift corre, roda muda a velocidade)'], ['Alt + esquerdo', '3D: girar em volta'], ['0', '3D: ver pela câmera do jogo'],
    ['Tab', '3D: modelar a malha escolhida (entra e sai)'], ['1 / 2 / 3', 'Modelagem: escolher vértices / arestas / faces (dois cliques: loop)'], ['Ctrl + R', 'Modelagem: corte em loop'], ['Ctrl + B', 'Modelagem: arredondar (roda muda os segmentos)'], ['P', '3D: pintar textura no modelo escolhido'], ['B · G · I', 'Pintura: pincel · balde · conta-gotas ([ e ] tamanho)'], ['E · I', 'Modelagem: extrudar · afundar'], ['G · R · S', 'Modelagem: mover · girar · escalar (X Y Z travam o eixo)'], ['W · M · N · X', 'Modelagem: subdividir · juntar · inverter · apagar'], ['K', '3D: esqueleto e animação do objeto escolhido'], ['R · G · I · M', 'Pose: girar · mover · gravar chave · espelhar'], ['Espaço', 'Esqueleto: tocar ou pausar a animação'],
    ['Ctrl + K', 'Comandos: procurar e fazer qualquer ação do editor'], ['F5', 'Jogar'], ['Ctrl + S', 'Salvar'], ['Ctrl + Z / Ctrl + Y', 'Desfazer / refazer'], ['?', 'Esta lista']
  ]
  modal({ title: 'Atalhos do teclado', wide: true, body: h('div', { class: 'keys-list' }, rows.map(([k, d]) => h('div', { class: 'kl' }, h('kbd', null, k), h('span', null, d)))), acts: [{ label: 'Fechar', value: true, kind: 'pri' }] })
}
function makeEnt (kind, at, extra) {
  const s = scene()
  const three = s.mode === '3d'
  const e = R.newEntity(ENT_KINDS[kind] ? ENT_KINDS[kind][0] : 'Objeto', s.mode)
  const p = at || viewCenter()
  e.x = p.x
  e.y = p.y
  if (three) e.z = p.z || 0
  const C = R.newComp
  const P = ED.P
  if (kind === 'shape') e.c.shape = C('shape')
  else if (kind === 'text') {
    e.c.text = C('text')
    if (three) {
      e.layer = 'ui'
      e.x = P.w / 2
      e.y = P.h / 2
    }
  } else if (kind === 'sprite') {
    e.c.sprite = Object.assign(C('sprite'), { img: (extra && extra.img) || (assetsOf('image')[0] || {}).id || '' })
    if (three) {
      e.layer = 'ui'
      e.x = P.w / 2
      e.y = P.h / 2
    }
  } else if (kind === 'floor') {
    e.name = 'Chão'
    e.c.shape = Object.assign(C('shape'), { kind: 'rect', w: 800, h: 60, fill: '#3c2f66', radius: 0 })
    e.c.body = Object.assign(C('body'), { kind: 'static' })
  } else if (kind === 'player') {
    e.c.shape = Object.assign(C('shape'), { kind: 'round', w: 64, h: 80, fill: '#7ef3ff', radius: 18 })
    e.c.body = Object.assign(C('body'), { kind: 'dyn' })
    e.c.runas = graphOf([
      ['t', 'ev_tick', 40, 40],
      ['ax', 'axis', 40, 200],
      ['mul', 'm_mul', 330, 200, { b: 360 }],
      ['v', 'setvel', 620, 40, { axes: 'x' }],
      ['k', 'ev_key', 40, 420, { key: 'Space' }],
      ['g', 'ground', 40, 590],
      ['if', 'if', 330, 420],
      ['j', 'setvel', 620, 420, { axes: 'y', vy: -820 }]
    ], [['t', 'then', 'v', 'in'], ['ax', 'x', 'mul', 'a'], ['mul', 'r', 'v', 'vx'], ['k', 'then', 'if', 'in'], ['g', 'r', 'if', 'cond'], ['if', 'yes', 'j', 'in']])
  } else if (kind === 'button') {
    e.name = 'Botão'
    e.layer = 'ui'
    e.x = P.w / 2
    e.y = P.h / 2
    e.c.shape = Object.assign(C('shape'), { kind: 'round', w: 280, h: 84, fill: '#7a3cff', radius: 42 })
    e.c.text = Object.assign(C('text'), { text: 'Jogar', size: 38 })
    e.c.runas = graphOf([['c', 'ev_click', 40, 40], ['tw', 'tween', 260, 40, { prop: 'sx', to: 1.12, s: 0.12, ease: 'sair' }], ['tw2', 'tween', 520, 40, { prop: 'sx', to: 1, s: 0.18, ease: 'quicar' }], ['p', 'print', 520, 240, { s: 'Clicou no botão!' }]], [['c', 'then', 'tw', 'in'], ['tw', 'done', 'tw2', 'in'], ['tw', 'then', 'p', 'in']])
  } else if (kind === 'uitext') {
    e.name = 'Placar'
    e.layer = 'ui'
    e.x = P.w / 2
    e.y = 56
    ensureGlobal('pontos', 0)
    e.c.text = Object.assign(C('text'), { text: 'Pontos: {pontos}', size: 40, line: 5 })
  } else if (kind === 'camera') {
    e.c.camera = Object.assign(C('camera'), { main: !s.ents.some(x => x.c.camera && x.c.camera.main) })
    if (three) Object.assign(e, { y: 5, z: (p.z || 0) + 10, rx: -24 })
  } else if (kind === 'audio') e.c.audio = Object.assign(C('audio'), { clip: (extra && extra.clip) || '' })
  else if (kind === 'html') {
    e.name = 'Interface'
    e.c.html = C('html')
    e.c.script = { code: 'function aoAcao (e, nome) {\n  rune.imprimir("Clicou em " + nome)\n}\n' }
  }
  else if (kind === 'terreno') {
    e.name = 'Terreno'
    Object.assign(e, { sx: 1, sy: 1, sz: 1, rx: 0, ry: 0, rz: 0 })
    const t = TER.novo(129, 64)
    TER.gerar(t, { tipo: 'colinas', altura: 4, escala: 22, semente: Math.floor(Math.random() * 9999) })
    TER.pintarAuto(t)
    e.c.mesh = Object.assign(C('mesh'), { shape: 'terreno', ter: t, color: '#ffffff', outline: 0, colisao: 'malha', estilo: 'suave', rugoso: 0.9 })
    e.solido = true
  }
  else if (['cube', 'sphere', 'barro', 'cylinder', 'cone', 'torus', 'prisma', 'rampa', 'piramide', 'plane', 'model'].includes(kind)) {
    const pal = { cube: '#b48cff', sphere: '#ff7ab6', barro: '#c98a64', cylinder: '#7be08f', cone: '#ffb347', torus: '#7ef3ff', prisma: '#ff8a65', rampa: '#c9b28a', piramide: '#ffd166', plane: '#4b3d80', model: '#d9d2ff' }
    e.c.mesh = Object.assign(C('mesh'), { shape: kind === 'barro' ? 'editavel' : kind, color: pal[kind], model: kind === 'model' ? ((extra && extra.model) || (assetsOf('model')[0] || {}).id || '') : '' })
    if (kind === 'barro') {
      e.name = 'Barro'
      Object.assign(e, { sx: 2, sy: 2, sz: 2 })
      Object.assign(e.c.mesh, { geo: SCULPT.esfera(28), suave: 'tudo', estilo: 'suave', rugoso: 0.85, outline: 0 })
    }
    if (kind === 'rampa') {
      e.c.mesh.colisao = 'malha'
      e.solido = true
    }
    if (kind === 'model') {
      const meta = ED.P.assets.find(a => a.id === e.c.mesh.model)
      const g = ED.A.model[e.c.mesh.model]
      if (meta && (meta.fmt === 'glb' || meta.mats)) Object.assign(e.c.mesh, { color: '#ffffff', toon: false, outline: 0 })
      if (g && g.bones && g.bones.length) e.c.esqueleto = Object.assign(C('esqueleto'), { ossos: JSON.parse(JSON.stringify(g.bones)), anims: JSON.parse(JSON.stringify(g.anims || [])), tocar: g.anims && g.anims.length ? g.anims[0].nome : '' })
    }
    if (kind === 'plane') {
      e.y = 0
      e.sx = 6
      e.sz = 6
      e.c.mesh.outline = 0
    }
  } else if (kind === 'light') {
    e.c.light = C('light')
    if (three) e.y = 2.5
    else {
      e.c.light.range = 320
      darken2D(s)
    }
  } else if (kind === 'lanterna') {
    e.name = 'Lanterna'
    Object.assign(e, { y: 3.2, rx: -55 })
    e.c.light = Object.assign(C('light'), { tipo: 'cone', color: '#fff2d6', power: 2.4, range: 14, angulo: 22, suave: 0.45, feixe: 0.6 })
  } else if (kind === 'fogueira') {
    e.name = 'Fogueira'
    e.c.particles = Object.assign(C('particles'), { preset: 'fogueira' })
    e.c.light = Object.assign(C('light'), { color: '#ff9a3c', power: three ? 2.4 : 1.1, range: three ? 9 : 380, chama: 0.7, alto: three ? 0.5 : 30 })
    if (three) e.y = 0.1
    else darken2D(s)
  } else if (kind === 'vela') {
    e.name = 'Vela'
    e.c.particles = Object.assign(C('particles'), { preset: 'vela', alto: three ? 0.3 : 24 })
    e.c.light = Object.assign(C('light'), { color: '#ffb35c', power: three ? 1.5 : 0.9, range: three ? 5 : 220, chama: 0.45, alto: three ? 0.32 : 26 })
    if (three) {
      Object.assign(e, { y: 0.225, sx: 0.14, sy: 0.45, sz: 0.14 })
      e.c.mesh = Object.assign(C('mesh'), { shape: 'cylinder', color: '#f3e7d2', outline: 0.02 })
    } else {
      e.c.shape = Object.assign(C('shape'), { kind: 'rect', w: 16, h: 44, fill: '#f3e7d2', stroke: '#05030a', line: 3, radius: 4 })
      darken2D(s)
    }
  } else if (kind === 'chuva') {
    e.name = 'Chuva'
    e.c.chuva = Object.assign(C('chuva'), { relampago: true, respingos: true, modo: three ? 'mundo' : 'tela' })
    if (three) e.y = 2
  } else if (kind === 'vigia') {
    const n = s.ents.filter(x => x.c.vigia).length + 1
    e.name = 'Cam ' + n
    e.c.vigia = C('vigia')
    Object.assign(e, { y: 2.6, z: (p.z || 0) + 4, rx: -18 })
  } else if (kind === 'agua') {
    e.name = 'Água'
    e.c.agua = C('agua')
    Object.assign(e, { x: p.x || 0, y: 12, z: p.z || 0 })
  } else if (kind === 'cardume') {
    e.name = 'Cardume'
    e.c.cardume = C('cardume')
    Object.assign(e, { y: 3 })
  } else if (kind === 'perseguidor') {
    e.name = 'Perseguidor'
    e.c.mesh = Object.assign(C('mesh'), { shape: 'cylinder', color: '#e0483d', estilo: 'suave', toon: false })
    Object.assign(e, { y: 0.9, sx: 0.8, sy: 1.8, sz: 0.8 })
    const alvo = s.ents.find(x => x.c.fps) || s.ents.find(x => x.c.body && x.c.body.kind === 'dyn')
    e.c.navegar = Object.assign(C('navegar'), { alvo: alvo ? alvo.name : '' })
  } else if (kind === 'sprite3d') {
    e.name = 'Personagem'
    e.c.sprite3d = Object.assign(C('sprite3d'), { img: (extra && extra.img) || (assetsOf('image')[0] || {}).id || '' })
    e.y = 0
  } else if (kind === 'espelho') {
    e.name = 'Espelho'
    e.c.mesh = Object.assign(C('mesh'), { shape: 'plane', color: '#dfe6ee', estilo: 'realista', metal: 0, rugoso: 0.05, outline: 0, reflexo: 1, molha: false })
    Object.assign(e, { y: 1.5, rx: 90, sx: 2, sz: 3 })
  } else if (kind === 'lago') {
    e.name = 'Lago'
    e.c.mesh = Object.assign(C('mesh'), { shape: 'plane', aguaSuperficie: true, color: '#2b7d81', estilo: 'realista', metal: 0, rugoso: 0.14, outline: 0, reflexo: 0.86, reflexoOnda: 0.65, alpha: 0.85, molha: false, sombra: false })
    Object.assign(e, { y: 0.05, sx: 14, sz: 14 })
  } else if (kind === 'clima') {
    e.name = 'Clima'
    e.c.clima = C('clima')
    Object.assign(e, { y: 6 })
    if (!s.ents.some(x => x.c.light && x.c.light.tipo === 'sol')) {
      const sol = R.newEntity('Sol', '3d')
      Object.assign(sol, { x: (p.x || 0) + 4, y: 12, z: (p.z || 0) + 4, rx: -55, ry: 30 })
      sol.c.light = Object.assign(C('light'), { tipo: 'sol', color: '#fff4e6', power: 1.25, sombra: true })
      s.ents.push(sol)
    }
  } else if (kind === 'cidade' || kind === 'floresta' || kind === 'rochas') {
    e.name = kind === 'cidade' ? 'Cidade' : kind === 'floresta' ? 'Floresta' : 'Pedras'
    e.c.gerador = Object.assign(C('gerador'), { tipo: kind, semente: Math.floor(Math.random() * 9999) + 1 })
    if (kind === 'rochas') Object.assign(e.c.gerador, { quantidade: 30, raio: 18 })
    e.y = 0
    e.grupo = true
  } else if (kind === 'filtroTela') {
    e.name = 'Filtro de tela'
    e.c.filtroTela = C('filtroTela')
    if (three) e.y = 2
  } else if (kind === 'inimigoRonda') {
    e.name = 'Inimigo'
    const passo = three ? 3 : 160
    const y0 = three ? 0.9 : (p.y || 0)
    const nomes = []
    const lugares = three ? [[-2, 0], [-1, 1], [0, 2]] : [[-2, 0], [-1, 0.6], [0, 1.2]]
    const bases = ['Palco', 'Corredor', 'Porta']
    bases.forEach((base, i) => {
      let nome = base
      let k = 2
      while (s.ents.some(x => x.name === nome) || nomes.includes(nome)) nome = base + ' ' + k++
      nomes.push(nome)
      const pt = R.newEntity(nome, s.mode)
      if (three) Object.assign(pt, { x: (p.x || 0) + lugares[i][0] * passo, y: y0, z: (p.z || 0) + lugares[i][1] * passo })
      else Object.assign(pt, { x: (p.x || 0) + lugares[i][0] * passo, y: y0 + lugares[i][1] * passo })
      s.ents.push(pt)
    })
    e.c.ronda = Object.assign(C('ronda'), { rota: nomes.join('\n') })
    if (three) {
      Object.assign(e, { x: (p.x || 0) - 2 * passo, y: y0, z: p.z || 0, sx: 0.8, sy: 1.8, sz: 0.8 })
      e.c.mesh = Object.assign(C('mesh'), { shape: 'cylinder', color: '#c0392b', outline: 0.02 })
    } else {
      Object.assign(e, { x: (p.x || 0) - 2 * passo, y: y0 })
      e.c.shape = Object.assign(C('shape'), { kind: 'rect', w: 40, h: 80, fill: '#c0392b', stroke: '#05030a', line: 3, radius: 6 })
    }
  } else if (kind === 'monitor') {
    const cam = s.ents.find(x => x.c.vigia)
    e.name = 'Monitor'
    Object.assign(e, { y: 1.2, rx: 90, sx: 1.6, sy: 1, sz: 0.9 })
    e.c.mesh = Object.assign(C('mesh'), { shape: 'plane', color: '#ffffff', outline: 0, glow: 1, sombra: false, estilo: 'suave', toon: false, luzPronta: false, texViva: 'cam:' + (cam ? R.vigiaNome(cam) : 'Cam 1') })
  } else if (kind === 'vidroChuva') {
    e.name = 'Vidro com chuva'
    Object.assign(e, { y: 1.5, rx: 90, sx: 2, sy: 1, sz: 1.4 })
    e.c.mesh = Object.assign(C('mesh'), { shape: 'plane', color: '#ffffff', outline: 0, glow: 1, sombra: false, texAlfa: 'suave', estilo: 'suave', toon: false, luzPronta: false })
    e.c.chuva = Object.assign(C('chuva'), { modo: 'malha', intensidade: 0.75, vento: 6, opacidade: 0.6, largura: 320, altura: 224, vidro: 0.35 })
  } else if (kind === 'poeira' || kind === 'nevoa' || kind === 'particulas') {
    e.name = ENT_KINDS[kind][0]
    const pr = kind === 'poeira' ? 'poeira' : kind === 'nevoa' ? 'gas' : 'fumaca'
    const d = R.PARTS[pr]
    e.c.particles = Object.assign(C('particles'), { preset: pr, c1: d.c1, c2: d.c2 })
    if (three) e.y = 1.5
  } else if (kind === 'torneira' || kind === 'balde' || kind === 'lava') {
    e.name = ENT_KINDS[kind][0]
    const pr = kind === 'lava' ? 'lava' : 'agua'
    const d = R.LIQS[pr]
    e.c.liquido = Object.assign(C('liquido'), { preset: pr, c1: d.c1, c2: d.c2, modo: kind === 'balde' ? 'bloco' : 'jato', quantidade: kind === 'balde' ? 700 : 600, vazao: kind === 'lava' ? 60 : 120 })
    if (three) e.y = kind === 'balde' ? 1.2 : 2.5
    else e.y = (e.y || 0) - 120
  } else if (kind === 'gelatina' || kind === 'pano' || kind === 'corda') {
    e.name = ENT_KINDS[kind][0]
    if (three) {
      e.c.mole = Object.assign(C('mole'), kind === 'corda' ? { tipo: 'corda', w: 0.1, h: 3, seg: 8, vertices: 25, color: '#c9a36a', grossura: 0.04 } : { tipo: 'pano', w: 2, h: 2.4, seg: 10, vertices: 24, color: '#e0483d', vento: 6 })
      e.y = 3.2
    } else e.c.mole = Object.assign(C('mole'), kind === 'gelatina' ? { tipo: 'gelatina', w: 130, h: 110, color: '#7ef3c5' } : kind === 'pano' ? { tipo: 'pano', w: 220, h: 180, seg: 9, color: '#e0483d', vento: 900 } : { tipo: 'corda', w: 10, h: 240, seg: 8, color: '#c9a36a' })
  } else if (kind === 'fps') {
    e.name = 'Jogador'
    Object.assign(e, { y: 1.2 })
    e.c.body = Object.assign(C('body'), { kind: 'dyn', gravity: true, w: 0.7, h: 1.8, d: 0.7 })
    e.c.fps = C('fps')
    e.c.script = { code: "function aoAtirar (e, alvo) {\n  if (alvo) rune.imprimir('Acertou: ' + alvo.name)\n}\n" }
    for (const c of s.ents) if (c.c.camera) c.c.camera.follow = ''
    const chao = s.ents.find(x => x.c.mesh && x.c.mesh.shape === 'plane' && !x.c.body && !x.solido)
    if (chao) chao.solido = true
  } else if (kind === 'alvo') {
    e.name = 'Alvo'
    Object.assign(e, { y: 1, solido: true })
    e.tag = 'alvo'
    e.c.mesh = Object.assign(C('mesh'), { shape: 'cube', color: '#ff5a5a', glow: 0.25 })
    e.c.script = { code: 'function aoLevarTiro (e, quem) {\n  rune.destruir(e)\n}\n' }
  } else if (kind === 'hero') {
    e.name = 'Herói'
    e.c.mesh = Object.assign(C('mesh'), { shape: 'cube', color: '#7ef3ff' })
    e.c.body = Object.assign(C('body'), { kind: 'dyn' })
    e.c.runas = graphOf([
      ['t', 'ev_tick', 40, 40],
      ['ax', 'axis', 40, 200],
      ['mx', 'm_mul', 330, 170, { b: 6 }],
      ['mz', 'm_mul', 330, 290, { b: 6 }],
      ['v', 'setvel', 620, 40, { axes: 'xz' }],
      ['k', 'ev_key', 40, 460, { key: 'Space' }],
      ['g', 'ground', 40, 630],
      ['if', 'if', 330, 460],
      ['j', 'setvel', 620, 460, { axes: 'y', vy: 9 }]
    ], [['t', 'then', 'v', 'in'], ['ax', 'x', 'mx', 'a'], ['ax', 'y', 'mz', 'a'], ['mx', 'r', 'v', 'vx'], ['mz', 'r', 'v', 'vz'], ['k', 'then', 'if', 'in'], ['g', 'r', 'if', 'cond'], ['if', 'yes', 'j', 'in']])
  }
  if (extra && extra.name) e.name = extra.name
  e.name = uniqueName(e.name, s.ents.map(x => x.name))
  mark()
  s.ents.push(e)
  touch()
  select(e.id)
  if (e.c.gerador) GERA_ED.gerar(e, { semMarca: true })
  return e
}
const MOLDE_KEEP = ['id', 'name', 'x', 'y', 'z', 'rx', 'ry', 'rz', 'molde', 'pai', 'paiOsso', 'deMolde']
function moldeData (e) {
  const d = R.clone(e)
  for (const k of MOLDE_KEEP) delete d[k]
  return d
}
function moldeFill (x, a) {
  const keep = {}
  for (const k of MOLDE_KEEP) if (x[k] !== undefined) keep[k] = x[k]
  for (const k of Object.keys(x)) delete x[k]
  Object.assign(x, R.clone(a.ent), keep)
}
function moldeFilhos (a, e) {
  const desc = R.hierDesc(scene().ents, e)
  if (!desc.length) {
    delete a.filhos
    delete a.raizId
    return
  }
  for (const d of desc) d.deMolde = a.id
  a.raizId = e.id
  a.filhos = R.hierRelativos(e, desc, hierTres(e)).map(d => {
    delete d.molde
    return d
  })
}
function moldeFilhosEm (x, a) {
  const s = ED.P.scenes.find(sc => sc.ents.includes(x)) || scene()
  const velhos = new Set(R.hierDesc(s.ents, x).filter(d => d.deMolde === a.id))
  if (velhos.size) s.ents = s.ents.filter(d => !velhos.has(d))
  if (!a.filhos || !a.filhos.length) return
  const tres = s.mode === '3d' && x.layer !== 'ui'
  const novos = R.hierCopia(x, a.raizId || '', null, a.filhos, tres)
  for (const d of novos) d.deMolde = a.id
  s.ents.splice(s.ents.indexOf(x) + 1, 0, ...novos)
}
function moldeCriar (e) {
  mark()
  const a = { id: R.uid('a'), type: 'molde', name: uniqueName(e.name, ED.P.assets.map(x => x.name)), mode: is3D() ? '3d' : '2d', ent: moldeData(e) }
  delete a.ent.pai
  delete a.ent.paiOsso
  moldeFilhos(a, e)
  ED.P.assets.push(a)
  ED.A.add(a)
  e.molde = a.id
  assetsChanged()
  touch()
  refresh('assets', 'hier', 'insp')
  toast(`${T('Molde')} “${a.name}” ${T('criado. Arraste dos Recursos pra qualquer cena, ou crie no jogo com')} rune.criar("${a.name}", x, y).`, 'ok', 6500)
}
function moldeAplicar (e) {
  const a = ED.P.assets.find(x => x.id === e.molde)
  if (!a) return
  mark()
  a.ent = moldeData(e)
  delete a.ent.pai
  delete a.ent.paiOsso
  moldeFilhos(a, e)
  let n = 0
  for (const s of ED.P.scenes) {
    for (const x of s.ents.slice()) {
      if (x.molde !== a.id || x === e) continue
      moldeFill(x, a)
      moldeFilhosEm(x, a)
      n++
    }
  }
  touch()
  refresh('hier', 'insp')
  VIEW.dirty = true
  VIEW.htmlDirty = true
  toast(n ? `${T('Molde')} “${a.name}” ${T('atualizado, e mais')} ${n} ${n === 1 ? T('cópia ficou igual') : T('cópias ficaram iguais')}.` : `${T('Molde')} “${a.name}” ${T('atualizado')}.`, 'ok')
}
function moldeVoltar (e) {
  const a = ED.P.assets.find(x => x.id === e.molde)
  if (!a) return
  mark()
  moldeFill(e, a)
  moldeFilhosEm(e, a)
  touch()
  refresh('hier', 'insp')
  VIEW.dirty = true
  VIEW.htmlDirty = true
}
function moldeSoltar (e) {
  mark()
  delete e.molde
  touch()
  refresh('hier', 'insp')
}
function moldePor (a, at) {
  const three = is3D()
  if ((a.mode === '3d') !== three) {
    toast(a.mode === '3d' ? T('Esse molde é de cena 3D.') : T('Esse molde é de cena 2D.'), 'err')
    return null
  }
  const s = scene()
  mark()
  const e = Object.assign(R.clone(a.ent), { id: R.uid('e'), name: uniqueName(a.name, s.ents.map(x => x.name)), molde: a.id })
  const p = at || viewCenter()
  e.x = p.x
  e.y = p.y
  if (three) e.z = p.z || 0
  if (e.layer === 'ui') {
    e.x = ED.P.w / 2
    e.y = ED.P.h / 2
  }
  e.active = true
  delete e.pai
  delete e.paiOsso
  s.ents.push(e)
  if (a.filhos && a.filhos.length) {
    const novos = R.hierCopia(e, a.raizId || '', null, a.filhos, three && e.layer !== 'ui')
    for (const d of novos) d.deMolde = a.id
    s.ents.push(...novos)
  }
  touch()
  select(e.id)
  return e
}
function entFromAsset (a, at, alvo) {
  if (!a) return
  if (a.type === 'molde') return moldePor(a, at)
  if (a.type === 'componente') {
    const e = alvo || selEnt()
    if (e) compPor(e, a)
    else toast(T('Solte o componente em cima de um objeto, ou escolha um objeto antes.'))
    return
  }
  const three = is3D()
  if (a.type === 'image') {
    if (three) {
      const e = makeEnt('cube', at, { name: a.name })
      e.c.mesh.tex = a.id
      e.c.mesh.color = '#ffffff'
    } else makeEnt('sprite', at, { img: a.id, name: a.name })
  } else if (a.type === 'model') {
    if (!three) {
      toast('Modelos 3D só aparecem em cenas 3D.', 'err')
      return
    }
    makeEnt('model', at, { model: a.id, name: a.name })
  } else if (a.type === 'audio') makeEnt('audio', at, { clip: a.id, name: a.name })
  else if (a.type === 'font') {
    const e = selEnt()
    if (e && e.c.text) {
      mark()
      e.c.text.font = a.id
      touch()
      refresh('insp')
    } else {
      const t = makeEnt('text', at, { name: a.name })
      t.c.text.font = a.id
      t.c.text.text = 'Olá, ' + a.name
    }
  }
  refresh('insp', 'hier')
  VIEW.dirty = true
}
function useAssetOnSel (a) {
  const e = selEnt()
  if (a.type === 'componente') {
    if (e) compPor(e, a)
    else toast(T('Escolha um objeto primeiro: o componente entra nele.'))
    return
  }
  if (!e || a.type === 'molde') {
    entFromAsset(a)
    return
  }
  mark()
  if (a.type === 'image') {
    if (e.c.mesh) e.c.mesh.tex = a.id
    else e.c.sprite = Object.assign(e.c.sprite || R.newComp('sprite'), { img: a.id })
  } else if (a.type === 'audio') e.c.audio = Object.assign(e.c.audio || R.newComp('audio'), { clip: a.id })
  else if (a.type === 'font') e.c.text = Object.assign(e.c.text || R.newComp('text'), { font: a.id })
  else if (a.type === 'model' && is3D()) e.c.mesh = Object.assign(e.c.mesh || R.newComp('mesh'), { shape: 'model', model: a.id })
  touch()
  refresh('insp', 'hier')
}

function rondaPonto (e) {
  const sc = scene()
  const c = e.c.ronda
  const rota = R.rondaRota(c.rota)
  const ult = rota.length ? sc.ents.find(x => String(x.name || '').toLowerCase() === rota[rota.length - 1][0].toLowerCase()) : null
  let n = 1
  while (sc.ents.some(x => x.name === 'Ponto ' + n)) n++
  const base = ult || e
  const p = makeEnt('empty', { x: (base.x || 0) + 2, y: base.y || 0, z: base.z || 0 })
  p.name = 'Ponto ' + n
  Object.assign(p, { x: (base.x || 0) + 2, y: base.y || 0, z: base.z || 0 })
  c.rota = String(c.rota || '').replace(/\s+$/, '') + (String(c.rota || '').trim() ? '\n' : '') + p.name
  touch()
  select(p.id)
  refresh('hier', 'insp', 'objs')
  toast(T('Ponto criado no fim da rota. Arraste ele pro lugar.'), 'ok', 3500)
}

const COMP_HELP = {
  agua: "A cena fica embaixo d'água quando a câmera está abaixo da altura deste objeto: raios de sol na água, cáusticas no fundo, superfície ondulando vista de baixo, cor e névoa da água. Suba ou desça o objeto pra mudar o nível do mar",
  cardume: 'Um bando de peixes (ou pássaros, morcegos) nadando junto em volta deste objeto, desviando um do outro. Use um modelo seu ou o peixe pronto',
  navegar: 'Faz o objeto andar sozinho achando o caminho e desviando das paredes: perseguir, fugir, ir até um lugar ou andar à toa',
  sprite3d: 'Imagem 2D em pé no mundo 3D que sempre encara a câmera (estilo Doom, Paper Mario, Octopath). Com 4 ou 8 direções o desenho muda conforme o lado que a câmera vê',
  clima: 'Hora do dia que passa sozinha (sol, lua e estrelas), nuvens, neblina, vento, chuva e tempestade com relâmpago. Comanda a luz Sol da cena e acende os postes e janelas à noite',
  gerador: 'Gera uma cidade, uma floresta ou pedras a partir de uma semente. O resultado são objetos normais, filhos deste',
  filtroTela: 'Filtro na tela toda: fita VHS, TV de tubo (CRT), câmera de segurança ou filme velho. Pega o 3D, o 2D e o HUD (o HTML da página e o HUD "por cima da página" ficam de fora)',
  ronda: 'Inimigo que anda por uma rota de pontos (objetos da cena), com chance de andar por nível de IA da noite, porta que segura e ataque por evento, tipo FNaF',
  vigia: 'Câmera de segurança: filma a cena com estática, linhas de TV e REC. Mostre o vídeo num objeto (Textura viva cam:Nome), no HUD (Imagem > Vídeo ao vivo) ou na tela toda (rune.verCamera)',
  chuva: 'Chuva na tela ou na textura do objeto, com vento, respingos e relâmpagos',
  seguirHTML: 'Põe este objeto em cima de um elemento da página (CSS 3D) e copia a aparência dele ao vivo',
  movimento: 'Oscilar, girar, bala, seguir, piscar… sem programar',
  liquido: 'Água, lava, gosma: escorre, enche e espirra',
  sprite: 'Mostra uma imagem ou animação',
  shape: 'Retângulo, círculo, estrela…',
  text: 'Escreve na tela, com qualquer fonte',
  mesh: 'Cubo, esfera ou modelo OBJ',
  light: 'Ilumina a cena: lâmpada, lanterna, sol ou fogo',
  particles: 'Fogo, fumaça, poeira, gás, neve, faíscas…',
  fps: 'Primeira pessoa: mouse olha, W A S D anda, clique atira',
  mole: 'Gelatina, pano ou corda: física mole',
  camera: 'O que o jogador vê',
  body: 'Gravidade, colisão e gatilhos',
  audio: 'Toca um som ou música',
  esqueleto: 'Ossos e animações pro modelo 3D',
  animador: 'Troca as animações sozinho: parado, andando, pulando…',
  runas: 'Programação visual com blocos',
  html: 'Botões, painéis e textos em HTML e CSS',
  script: 'Código em JavaScript'
}
const INSP = {
  binds: [],
  render () {
    const box = $('#insp')
    const keep = box.scrollTop
    box.innerHTML = ''
    this.binds = []
    const e = selEnt()
    if (ED.tab === 'ui' && typeof UIED !== 'undefined' && UIED.root) {
      UIED.inspector(box)
      box.scrollTop = keep
      return
    }
    if (ED.tab === 'anim' && typeof ANIM !== 'undefined') {
      ANIM.inspector(box)
      box.scrollTop = keep
      return
    }
    if (ED.tab === 'hud' && typeof HUDED !== 'undefined') {
      HUDED.inspector(box)
      box.scrollTop = keep
      return
    }
    $('#inspTitle').textContent = e ? 'Inspetor' : 'Cena e jogo'
    if (!e) this.renderScene(box)
    else {
      inspSelecao(box)
      this.renderEnt(box, e)
    }
    box.scrollTop = keep
  },
  sync () {
    for (const b of this.binds) {
      if (document.activeElement === b.el) continue
      const v = b.get()
      if (b.el.type === 'checkbox') b.el.checked = !!v
      else b.el.value = b.el.type === 'number' ? (v === '' ? '' : fmt(v)) : v
    }
    VIEW.dirty = true
  },
  focusText () {
    const t = $('#insp textarea[data-k="text"]')
    if (t) {
      t.focus()
      t.select()
    }
  },
  sec (id, title, icon, color, body, tools) {
    const closed = ED.closed[id]
    const sec = h('section', { class: 'isec' + (closed ? ' closed' : '') })
    const head = h('div', { class: 'ihead' }, ic('chev'))
    if (icon) head.append(h('span', { class: 'cic', style: { background: color || 'var(--p4)' } }, ic(icon)))
    head.append(h('b', null, title))
    if (tools) head.append(tools)
    head.onclick = ev => {
      if (ev.target.closest('button')) return
      ED.closed[id] = !ED.closed[id]
      sec.classList.toggle('closed', !!ED.closed[id])
    }
    sec.append(head, h('div', { class: 'ibody' }, body))
    return sec
  },
  num (obj, key, o) {
    const opt = o || {}
    const inp = h('input', { class: 'in', type: 'number', step: opt.step || 'any', value: misto(obj, key) ? '' : fmt(obj[key] === undefined ? opt.def || 0 : obj[key]), 'data-k': key, placeholder: misto(obj, key) ? '—' : '' })
    const ukey = 'n:' + (opt.id || '') + key
    inp.addEventListener('input', () => {
      const v = parseFloat(inp.value)
      if (isNaN(v)) return
      mark(ukey)
      obj[key] = opt.int ? Math.round(v) : v
      touch()
      if (opt.on) opt.on()
    })
    inp.addEventListener('keydown', ev => {
      if (ev.key === 'Enter') inp.blur()
    })
    this.binds.push({ el: inp, get: () => misto(obj, key) ? '' : obj[key] === undefined ? opt.def || 0 : obj[key] })
    return inp
  },
  scrub (label, obj, key, step, o) {
    const lab = h('label', { class: 'scrub', title: 'Arraste pros lados pra mudar' }, label)
    lab.addEventListener('pointerdown', ev => {
      ev.preventDefault()
      lab.setPointerCapture(ev.pointerId)
      const x0 = ev.clientX
      const v0 = Number(obj[key]) || 0
      const v0s = obj[MULTI] ? obj[MULTI].map(t => Number(t[key]) || 0) : null
      let marked = false
      const mv = e2 => {
        const d = (e2.clientX - x0) * step * (e2.shiftKey ? 10 : 1)
        if (!marked && Math.abs(e2.clientX - x0) > 2) {
          mark()
          marked = true
        }
        if (!marked) return
        if (v0s) {
          multiSoma(obj, key, v0s, d, v => {
            let r = Math.round(v * 1000) / 1000
            if (o && o.int) r = Math.round(r)
            if (o && o.min !== undefined) r = Math.max(o.min, r)
            return r
          })
          this.sync()
          if (o && o.on) o.on()
          return
        }
        obj[key] = Math.round((v0 + d) * 1000) / 1000
        if (o && o.int) obj[key] = Math.round(obj[key])
        if (o && o.min !== undefined) obj[key] = Math.max(o.min, obj[key])
        this.sync()
        if (o && o.on) o.on()
      }
      const up = () => {
        lab.removeEventListener('pointermove', mv)
        lab.removeEventListener('pointerup', up)
        if (marked) touch()
      }
      lab.addEventListener('pointermove', mv)
      lab.addEventListener('pointerup', up)
    })
    return lab
  },
  axes (label, obj, keys, step, id) {
    const box = h('div', { class: keys.length === 3 ? 'trio' : 'duo' })
    for (const k of keys) {
      const wrap = h('div', { class: 'ax', 'data-ax': k.slice(-1).toUpperCase() })
      const grab = h('i', { class: 'grab', title: 'Arraste pra mudar' })
      wrap.append(grab, this.num(obj, k, { id }))
      grab.addEventListener('pointerdown', ev => {
        ev.preventDefault()
        grab.setPointerCapture(ev.pointerId)
        const x0 = ev.clientX
        const v0 = Number(obj[k]) || 0
        const v0s = obj[MULTI] ? obj[MULTI].map(t => Number(t[k]) || 0) : null
        let marked = false
        const mv = e2 => {
          if (!marked && Math.abs(e2.clientX - x0) > 2) {
            mark()
            marked = true
          }
          if (!marked) return
          const d = (e2.clientX - x0) * step * (e2.shiftKey ? 10 : 1)
          if (v0s) multiSoma(obj, k, v0s, d, v => Math.round(v * 1000) / 1000)
          else obj[k] = Math.round((v0 + d) * 1000) / 1000
          this.sync()
        }
        const up = () => {
          grab.removeEventListener('pointermove', mv)
          grab.removeEventListener('pointerup', up)
          if (marked) touch()
        }
        grab.addEventListener('pointermove', mv)
        grab.addEventListener('pointerup', up)
      })
      box.append(wrap)
    }
    return h('div', { class: 'f' }, h('label', null, label), box)
  },
  row (label, input, scrub) {
    return h('div', { class: 'f' }, scrub || h('label', { title: label }, label), input)
  },
  toggle (obj, key, on, def) {
    const val = () => obj[key] === undefined ? !!def : !!obj[key]
    const inp = h('input', { type: 'checkbox', checked: val() })
    if (misto(obj, key, def)) inp.indeterminate = true
    inp.onchange = () => {
      mark()
      obj[key] = inp.checked
      touch()
      if (on) on()
    }
    this.binds.push({ el: inp, get: val })
    return h('span', { class: 'tgl' }, inp, h('i'))
  },
  screenMode (P) {
    const s = h('select', { class: 'sel2' })
    for (const [v, l] of [['fixa', 'Fixa'], ['preencher', 'Preencher a janela'], ['responsiva', 'Responsiva']]) s.append(h('option', { value: v }, l))
    s.value = P.responsivo ? 'responsiva' : P.expand ? 'preencher' : 'fixa'
    s.onchange = () => {
      mark()
      P.expand = s.value === 'preencher'
      P.responsivo = s.value === 'responsiva'
      touch()
      VIEW.htmlDirty = true
      VIEW.dirty = true
    }
    return s
  },
  text (obj, key, o) {
    const mx = misto(obj, key)
    const inp = h('input', { class: 'in', type: 'text', value: mx || obj[key] === undefined ? '' : obj[key], spellcheck: 'false', placeholder: mx ? '—' : (o && o.ph) || '' })
    inp.addEventListener('input', () => {
      mark('t:' + key)
      obj[key] = inp.value
      touch()
      if (o && o.on) o.on()
    })
    return inp
  },
  color (obj, key, on, vazio) {
    const v = obj[key] || (vazio ? '' : '#ffffff')
    const mx = misto(obj, key)
    const c = h('input', { type: 'color', value: /^#[0-9a-f]{6}/i.test(v) ? v.slice(0, 7) : '#ffffff' })
    const t = h('input', { class: 'in', type: 'text', value: mx ? '' : v, spellcheck: 'false', placeholder: mx ? '—' : vazio ? T('nenhuma') : '' })
    c.addEventListener('input', () => {
      mark('c:' + key)
      const atual = String(obj[key] || '')
      obj[key] = c.value + (/^#[0-9a-f]{8}$/i.test(atual) ? atual.slice(7) : '')
      t.value = obj[key]
      touch()
      if (on) on()
    })
    t.addEventListener('change', () => {
      const s = t.value.trim()
      if (!s && vazio) {
        mark()
        obj[key] = ''
        touch()
        if (on) on()
        return
      }
      if (!/^#?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(s)) {
        t.value = obj[key] || ''
        return
      }
      mark()
      let hx = s[0] === '#' ? s : '#' + s
      if (hx.length === 4) hx = '#' + hx.slice(1).split('').map(ch => ch + ch).join('')
      obj[key] = hx.toLowerCase()
      c.value = obj[key].slice(0, 7)
      t.value = obj[key]
      touch()
      if (on) on()
    })
    return h('div', { class: 'colr' }, c, t)
  },
  select (obj, key, opts, on) {
    const s = h('select', { class: 'sel2' })
    const mx = misto(obj, key)
    if (mx) s.append(h('option', { value: '__misto', disabled: true }, '—'))
    for (const [v, l] of opts) s.append(h('option', { value: v }, l))
    s.value = mx ? '__misto' : obj[key] === undefined ? '' : obj[key]
    s.onchange = () => {
      if (s.value === '__misto') return
      mark()
      obj[key] = s.value
      touch()
      if (on) on()
    }
    return s
  },
  range (obj, key, ext, on, def) {
    const [mn, mx, st] = ext || [0, 1, 0.05]
    const v = obj[key] === undefined ? def : obj[key]
    const r = h('input', { type: 'range', min: mn, max: mx, step: st, value: v === undefined ? mn : v })
    const o = h('output', null, misto(obj, key, def) ? '—' : fmt(v))
    r.addEventListener('input', () => {
      mark('r:' + key)
      obj[key] = parseFloat(r.value)
      o.textContent = fmt(obj[key])
      touch()
      if (on) on()
    })
    return h('div', { class: 'rng' }, r, o)
  },
  asset (obj, key, type, on) {
    const a = assetById(obj[key])
    const b = h('button', { class: 'pick' }, h('span', { class: 'pth' }, a ? thumbOf(a) : ic(ASSET_IC[type])), h('span', { class: a ? '' : 'none' }, a ? a.name : (obj[key] ? '(recurso sumiu)' : 'Nenhum')))
    b.onclick = () => pickAsset(b, type, obj[key], id => {
      mark()
      obj[key] = id
      touch()
      refresh('insp')
      if (on) on()
    })
    if (type === 'audio' && a) {
      const pl = h('button', { class: 'bsm', title: 'Ouvir' }, ic('play'))
      pl.onclick = () => previewAudio(a)
      return h('div', { class: 'colr' }, b, pl)
    }
    return b
  },
  field (e, comp, f) {
    const [key, type, def, label, ext] = f
    const obj = multiComp(e, comp)
    const id = e.id + comp
    const redraw = () => {
      VIEW.dirty = true
    }
    if (type === 'num' || type === 'int') {
      const step = key === 'zoom' || key === 'power' || key === 'tile' || key === 'outline' || key === 'arred' ? 0.01 : comp === 'body' && is3D() ? 0.05 : 1
      return this.row(label, this.num(obj, key, { id, int: type === 'int', on: redraw }), this.scrub(label, obj, key, step, { int: type === 'int', on: redraw }))
    }
    if (type === 'range') return this.row(label, this.range(obj, key, ext, redraw, key === 'espumaAgua' ? def : undefined))
    if (type === 'bool') {
      return this.row(label, this.toggle(obj, key, () => {
        redraw()
        if (comp === 'mesh' && key === 'aguaSuperficie') refresh('insp')
        if (comp === 'camera' && key === 'main' && obj.main) {
          for (const x of scene().ents) if (x !== e && x.c.camera) x.c.camera.main = false
        }
      }, key === 'cobreChuva' || key === 'superficieContinua' ? def : undefined))
    }
    if (type === 'color') return this.row(label, this.color(obj, key, redraw))
    if (type === 'select') return this.row(label, this.select(obj, key, ext, () => {
      redraw()
      if (comp === 'mesh' && key === 'estilo') {
        obj.toon = obj.estilo === 'cartoon'
        refresh('insp')
      }
      if (comp === 'particles' && key === 'preset') {
        const d = R.PARTS[obj.preset]
        if (d && !d.sub) {
          obj.c1 = d.c1
          obj.c2 = d.c2
        }
      }
      if (comp === 'liquido' && key === 'preset') {
        const d = R.LIQS[obj.preset]
        if (d) {
          obj.c1 = d.c1
          obj.c2 = d.c2
        }
        refresh('insp')
      }
      if ((comp === 'light' && key === 'tipo') || (comp === 'body' && key === 'kind') || (comp === 'particles' && key === 'preset') || (comp === 'mole' && key === 'tipo') || (comp === 'mesh' && key === 'texModo')) refresh('insp')
      if (comp === 'mesh' && key === 'shape') refresh('insp', 'hier')
      if (comp === 'shader' && key === 'preset') refresh('insp')
    }))
    if (type === 'text') {
      const ta = h('textarea', { class: 'ta', 'data-k': 'text', rows: 2, spellcheck: 'false', value: obj[key] })
      ta.addEventListener('input', () => {
        mark('tx:' + id)
        obj[key] = ta.value
        touch()
      })
      return h('div', { class: 'f wide' }, h('label', null, label), ta, h('div', { class: 'hint' }, 'Dica: escreva ', h('code', null, '{pontos}'), ' pra mostrar o valor de uma variável.'))
    }
    if (type === 'font') {
      const opts = R.FONTS.map(x => [x[0], x[1]]).concat(assetsOf('font').map(a => [a.id, '★ ' + a.name]), opcoesFonteExtra())
      const s = this.select(obj, key, opts, redraw)
      const usa = a => {
        if (!a) return
        mark()
        obj[key] = a.id
        touch()
        redraw()
        refresh('insp')
      }
      const normal = s.onchange
      s.onchange = async () => {
        if (s.value === '__arquivo' || s.value === '__instalada') {
          const v = s.value
          s.value = obj[key] === undefined ? '' : obj[key]
          usa(v === '__arquivo' ? await fonteArquivo() : await fonteInstalada())
          return
        }
        normal()
      }
      const imp = h('button', { class: 'bsm', title: T('Importar fonte do computador (.ttf, .otf, .woff)') }, ic('import'), h('span', null, T('Importar')))
      imp.onclick = async () => usa(await fonteArquivo())
      return this.row(label, h('div', { class: 'colr' }, s, imp))
    }
    if (type === 'image' || type === 'audio' || type === 'model') return this.row(label, this.asset(obj, key, type, () => {
      redraw()
      if (comp === 'mesh' && key === 'tex') refresh('insp')
    }))
    if (type === 'anim') {
      const opts = [['', '— nenhuma —']].concat(((e.c.esqueleto && e.c.esqueleto.anims) || []).map(a => [a.nome, a.nome]))
      return this.row(label, this.select(obj, key, opts, redraw))
    }
    if (type === 'entity') {
      const opts = [['', '— ninguém —']].concat(scene().ents.filter(x => x !== e).map(x => [x.name, x.name]))
      return this.row(label, this.select(obj, key, opts, redraw))
    }
    if (type === 'shadercode') {
      const pre = h('pre', { 'aria-hidden': 'true' })
      const ta = h('textarea', { rows: 6, maxlength: 8192, spellcheck: 'false', 'aria-label': label, value: obj[key] || '' })
      const estado = h('div', { class: 'hint', 'aria-live': 'polite' })
      let timer = 0
      let versao = 0
      const validar = async () => {
        const v = ++versao
        const fonte = shaderFonte(obj, key)
        if (!fonte) {
          estado.textContent = ''
          return
        }
        const erro = key === 'wgsl' ? await RUNE_WEBGPU.validarMaterial(fonte) : VIEW.r3?.validarMaterial(fonte)
        if (v !== versao || !estado.isConnected) return
        estado.textContent = erro == null ? T('Renderizador indisponível para validar.') : erro || T('Shader válido.')
      }
      const pintar = () => {
        pre.innerHTML = hlJS(ta.value || shaderFonte(obj, key), SHADER_PALAVRAS)
        pre.classList.toggle('preset', !ta.value)
        pre.scrollTop = ta.scrollTop
        pre.scrollLeft = ta.scrollLeft
      }
      ta.addEventListener('scroll', pintar)
      ta.addEventListener('input', () => {
        mark('shader:' + e.id + ':' + key)
        obj[key] = ta.value
        touch()
        pintar()
        versao++
        clearTimeout(timer)
        timer = setTimeout(validar, 280)
      })
      pintar()
      timer = setTimeout(validar, 280)
      return h('div', { class: 'f wide' }, h('label', null, label), h('div', { class: 'shader-fonte' }, pre, ta), estado)
    }
    if (type === 'code') {
      const n = String(obj[key] || '').split('\n').length
      return h('div', { class: 'f wide' }, h('button', { class: 'bigbtn', onclick: () => CODE.open({ k: 'script', id: e.id }) }, ic('code'), 'Abrir no editor de código'), h('div', { class: 'hint' }, `${n} linha${n === 1 ? '' : 's'} de JavaScript.`))
    }
    if (type === 'html' || type === 'css') {
      const n = String(obj[key] || '').split('\n').length
      return h('div', { class: 'f' }, h('label', null, label), h('button', { class: 'pick', onclick: () => CODE.open({ k: type, id: e.id }) }, h('span', { class: 'pth' }, ic(type === 'html' ? 'ui' : 'code')), h('span', null, `Editar ${type.toUpperCase()} · ${n} linha${n === 1 ? '' : 's'}`)))
    }
    return null
  },
  planos () {
    if (!Array.isArray(ED.P.planos) || !ED.P.planos.length) ED.P.planos = R.PLANOS.slice()
    return ED.P.planos
  },
  planoSel (e) {
    const l = Array.isArray(ED.P.planos) && ED.P.planos.length ? ED.P.planos : R.PLANOS
    const s = h('select', { class: 'sel2', 'data-plano': '' })
    for (const n of l) s.append(h('option', { value: n }, n))
    s.append(h('option', { value: '__novo' }, T('＋ Nova camada…')))
    s.value = l.includes(e.plano || 'Jogo') ? (e.plano || 'Jogo') : 'Jogo'
    s.onchange = async () => {
      let v = s.value
      if (v === '__novo') {
        const nome = await promptText(T('Nova camada de desenho'), T('As camadas ficam na ordem da lista nas configurações da cena: a primeira fica atrás de todas.'), uniqueName(T('Camada'), this.planos()))
        if (!nome) {
          s.value = e.plano || 'Jogo'
          return
        }
        mark()
        const lista = this.planos()
        v = uniqueName(nome, lista)
        lista.splice(Math.max(0, lista.length - 1), 0, v)
      } else mark()
      if (v === 'Jogo') delete e.plano
      else e.plano = v
      touch()
      VIEW.dirty = true
      refresh('insp', 'hier')
    }
    return s
  },
  planosSec () {
    const lista = Array.isArray(ED.P.planos) && ED.P.planos.length ? ED.P.planos : R.PLANOS
    const usados = n => ED.P.scenes.reduce((k, s) => k + s.ents.filter(e => (e.plano || 'Jogo') === n).length, 0)
    const linhas = lista.map((n, i) => {
      const nome = h('input', { class: 'in', value: n, spellcheck: 'false' })
      nome.onchange = () => {
        const v = nome.value.trim()
        if (!v || v === n) {
          nome.value = n
          return
        }
        mark()
        const l = this.planos()
        const novo = uniqueName(v, l.filter(x => x !== n))
        l[l.indexOf(n)] = novo
        for (const s of ED.P.scenes) for (const e of s.ents) if (e.plano === n) e.plano = novo
        if (n === 'Jogo') for (const s of ED.P.scenes) for (const e of s.ents) if (!e.plano) e.plano = novo
        touch()
        refresh('insp')
      }
      const mexe = d => {
        mark()
        const l = this.planos()
        const j = i + d
        if (j < 0 || j >= l.length) return
        l.splice(i, 1)
        l.splice(j, 0, n)
        touch()
        VIEW.dirty = true
        refresh('insp')
      }
      const tira = () => {
        mark()
        const l = this.planos()
        l.splice(l.indexOf(n), 1)
        for (const s of ED.P.scenes) for (const e of s.ents) if (e.plano === n) delete e.plano
        touch()
        VIEW.dirty = true
        refresh('insp')
      }
      return h('div', { class: 'layrow' }, ic('layers'), nome, h('span', { class: 'tag' }, String(usados(n))), h('button', { class: 'bsm', title: T('Mais pra trás'), disabled: i === 0, onclick: () => mexe(-1) }, '↑'), h('button', { class: 'bsm', title: T('Mais pra frente'), disabled: i === lista.length - 1, onclick: () => mexe(1) }, '↓'), h('button', { class: 'bsm', title: T('Apagar camada (os objetos voltam pra Jogo)'), disabled: lista.length < 2 || n === 'Jogo', onclick: tira }, ic('trash')))
    })
    return this.sec('planos', T('Camadas de desenho'), 'layers', '#3fa7d6', linhas.concat([h('div', { class: 'hint' }, T('A de cima fica atrás de todas. Cada objeto 2D escolhe a camada dele no Inspetor.'))]))
  },
  paiRow (e) {
    const s = scene()
    const sel = h('select', { class: 'sel2', 'data-pai': '' })
    const atual = e.pai ? s.ents.find(x => x.id === e.pai) : null
    sel.append(h('option', { value: '' }, T('— nenhum (solto) —')))
    if (atual) sel.append(h('option', { value: atual.id }, atual.name))
    sel.value = atual ? atual.id : ''
    let cheio = false
    const enche = () => {
      if (cheio) return
      cheio = true
      const desc = new Set(R.hierDesc(s.ents, e))
      const v = sel.value
      const fr = document.createDocumentFragment()
      for (const x of s.ents) if (x !== e && x !== atual && !desc.has(x) && hierTres(x) === hierTres(e)) fr.append(h('option', { value: x.id }, x.name))
      sel.append(fr)
      sel.value = v
    }
    sel.addEventListener('pointerdown', enche)
    sel.addEventListener('focus', enche)
    sel.addEventListener('keydown', enche)
    sel.onchange = () => hierPrender(e, sel.value ? s.ents.find(x => x.id === sel.value) : null)
    return this.row('Pai', sel)
  },
  ossoRow (e) {
    const p = e.pai ? scene().ents.find(x => x.id === e.pai) : null
    if (!p || !hierTres(e) || !p.c.esqueleto || !(p.c.esqueleto.ossos || []).length) return null
    const sel = h('select', { class: 'sel2', 'data-osso': '' })
    sel.append(h('option', { value: '' }, T('— o objeto todo —')))
    for (const o of p.c.esqueleto.ossos) sel.append(h('option', { value: o.nome }, o.nome))
    sel.value = e.paiOsso || ''
    sel.onchange = () => {
      mark()
      if (sel.value) e.paiOsso = sel.value
      else delete e.paiOsso
      delete e._hp
      touch()
      refresh('hier')
    }
    return h('div', null, this.row('Preso no osso', sel), h('div', { class: 'hint' }, T('No jogo, o filho acompanha esse osso quando a animação toca (ex.: a espada na mão).')))
  },
  renderEnt (box, e) {
    const three = is3D()
    const ui = e.layer === 'ui'
    const name = this.text(e, 'name', {
      on: () => {
        refresh('hier', 'tabs')
      }
    })
    name.style.fontWeight = '600'
    let prevName = e.name
    name.addEventListener('focus', () => {
      prevName = e.name
    })
    name.addEventListener('change', () => {
      if (e.name !== prevName && renameRefs(prevName, e.name)) refresh('graph')
      prevName = e.name
    })
    const mo = e.molde ? ED.P.assets.find(a => a.id === e.molde) : null
    const top = h('div', { class: 'ibody', style: { borderBottom: '1px solid var(--line)' } },
      mo ? h('div', { class: 'molde-bar' }, ic('molde'), h('span', null, `${T('Cópia do molde')} “${mo.name}”`),
        h('button', { class: 'bsm pri', title: T('Todas as cópias, em todas as cenas, ficam iguais a esta (menos posição e nome)'), onclick: () => moldeAplicar(e) }, T('Aplicar')),
        h('button', { class: 'bsm', title: T('Desfaz as mudanças desta cópia'), onclick: () => moldeVoltar(e) }, T('Desfazer mudanças')),
        h('button', { class: 'bsm', title: T('Esta cópia deixa de seguir o molde'), onclick: () => moldeSoltar(e) }, T('Soltar'))) : null,
      h('div', { class: 'ient' + (e.active === false ? ' off' : '') },
        h('span', { class: 'ient-ic k-' + entIcon(e) }, ic(entIcon(e))),
        h('div', { class: 'ient-nm' }, name, h('span', { class: 'ient-sub' }, Object.keys(e.c).map(k => T((R.COMP[k] && R.COMP[k].label) || k)).join(' · ') || T('Objeto vazio'))),
        h('label', { class: 'ient-on', title: T('Ligado') }, this.toggle(multiEnt(e), 'active', () => refresh('hier', 'insp')))),
      e.active === false ? h('div', { class: 'hint' }, T('Desligado: não aparece no jogo, mas serve de modelo pra clonar.')) : null,
      this.row('Camada', this.select(multiEnt(e), 'layer', [['world', three ? 'Mundo 3D' : 'Mundo'], ['ui', 'Interface (fixa na tela)']], () => {
        if (e.layer === 'ui') {
          e.x = ED.P.w / 2
          e.y = ED.P.h / 2
        } else if (three) {
          e.x = 0
          e.y = 0.5
          e.z = 0
        }
        refresh('insp', 'hier')
      })),
      this.row('Etiqueta', this.text(multiEnt(e), 'tag', { ph: 'ex.: inimigo, moeda' })),
      this.paiRow(e),
      this.ossoRow(e),
      ui ? null : this.row('Sólido', h('div', { class: 'colr' }, this.toggle(multiEnt(e), 'solido', () => {
        VIEW.dirty = true
        refresh('insp')
      }), h('span', { class: 'hint' }, e.solido ? 'outros sólidos não atravessam (L)' : 'liga a colisão (L)'))))
    box.append(top)
    const tf = []
    if (three && !ui) {
      tf.push(this.axes('Posição', multiEnt(e), ['x', 'y', 'z'], 0.05, e.id))
      tf.push(this.axes('Rotação', multiEnt(e), ['rx', 'ry', 'rz'], 1, e.id))
      tf.push(this.axes('Escala', multiEnt(e), ['sx', 'sy', 'sz'], 0.01, e.id))
    } else {
      tf.push(this.axes(ui ? 'Posição na tela' : 'Posição', multiEnt(e), ['x', 'y'], 1, e.id))
      tf.push(this.row('Rotação', this.num(multiEnt(e), 'rz', { id: e.id }), this.scrub('Rotação', multiEnt(e), 'rz', 1)))
      tf.push(this.axes('Escala', multiEnt(e), ['sx', 'sy'], 0.01, e.id))
      tf.push(this.row('Camada', this.planoSel(e)))
      tf.push(this.row('Ordem', this.num(multiEnt(e), 'z', { id: e.id, int: true }), this.scrub('Ordem', multiEnt(e), 'z', 0.1, { int: true })))
      if (!ui && !three) tf.push(h('div', { class: 'hint' }, T('A camada decide o que fica na frente (Fundo atrás, Efeitos na frente). Dentro da mesma camada, Ordem maior fica na frente.')))
      if (ui) tf.push(h('div', { class: 'hint' }, `Interface usa a tela do jogo: (0, 0) é o canto de cima à esquerda e (${ED.P.w}, ${ED.P.h}) o de baixo à direita.`))
    }
    box.append(this.sec('tf', 'Transformação', 'move', '#4a3d7a', tf))
    if (MESHED.on && MESHED.id === e.id) MESHED.inspector(box, e)
    if (PAINT.on && PAINT.id === e.id) PAINT.inspector(box, e)
    if (SCULPT.on && SCULPT.id === e.id) SCULPT.inspector(box, e)
    if (three && e.c.mesh && e.c.mesh.shape === 'terreno') TERR.secao(box, e)
    if (OSSO.on && OSSO.id === e.id) OSSO.inspector(box, e)
    for (const k of R.COMP_ORDER) {
      if (!e.c[k]) continue
      const def = R.COMP[k]
      const body = []
      if (k === 'animador') {
        const A = e.c.animador
        body.push(h('button', { class: 'bigbtn', onclick: () => setTab('anim') }, ic('estados'), T('Abrir o Animador')))
        body.push(h('div', { class: 'hint' }, A.estados.length ? `${A.estados.length} ${T('estados')}, ${A.trans.length} ${T('transições')}, ${A.params.length} ${T('parâmetros')}.` : T('Vazio. No Animador, “Montar o básico” liga parado, andando, correndo e pulando sozinho.')))
        if (!e.c.mesh) body.push(this.field(e, k, R.COMP.animador.fields[0]))
      } else if (k === 'runas') {
        const g = e.c.runas
        body.push(h('button', { class: 'bigbtn', onclick: () => setTab('runas') }, ic('rune'), 'Abrir as Runas'))
        body.push(h('div', { class: 'hint' }, `${g.nodes.length} runa${g.nodes.length === 1 ? '' : 's'}, ${g.links.length} ligaç${g.links.length === 1 ? 'ão' : 'ões'}, ${(g.vars || []).length} variáve${(g.vars || []).length === 1 ? 'l' : 'is'}.`))
      } else {
        const grupos = INSP_GRUPOS[k] || []
        for (const f of def.fields) {
          if (k === 'liquido' && f[0] === 'superficieContinua' && (!three || (e.c.liquido.preset || 'agua') !== 'agua')) continue
          const gr = grupos.find(g => g.k.includes(f[0]))
          if (gr) {
            if (gr.k[0] !== f[0]) continue
            const ks = three ? gr.k : gr.k.slice(0, 2)
            const passo = k === 'body' && three ? 0.05 : 1
            body.push(this.axes(T(gr.rot), multiComp(e, k), ks, passo, e.id + k))
            if (gr.dica) body.push(h('div', { class: 'hint', style: { marginTop: '-2px' } }, T(gr.dica)))
            continue
          }
          if (k === 'mesh' && f[0] === 'toon') continue
          if (k === 'mesh' && f[0] === 'estilo' && e.c.mesh.estilo === undefined) e.c.mesh.estilo = e.c.mesh.toon === false ? 'suave' : 'cartoon'
          if (k === 'mesh' && (f[0] === 'metal' || f[0] === 'rugoso') && e.c.mesh.estilo !== 'realista') continue
          if (k === 'mesh' && f[0] === 'model' && e.c.mesh.shape !== 'model') continue
          if (k === 'mesh' && f[0] === 'suave' && e.c.mesh.shape !== 'editavel') continue
          if (k === 'mesh' && (f[0] === 'arred' || f[0] === 'arredSeg') && ['model', 'plane', 'sphere'].includes(e.c.mesh.shape)) continue
          if (k === 'mesh' && f[0] === 'tile' && !e.c.mesh.tex) continue
          if (k === 'mesh' && (f[0] === 'luzPronta' || f[0] === 'luzForca') && !(e.c.mesh.shape === 'model' && (ED.P.assets.find(a => a.id === e.c.mesh.model) || {}).lm)) continue
          if (k === 'mesh' && f[0] === 'luzForca' && e.c.mesh.luzPronta === false) continue
          if (k === 'audio' && (f[0] === 'alcance' || f[0] === 'perto') && !e.c.audio.espacial) continue
          if (k === 'mesh' && f[0] === 'relevo' && !e.c.mesh.tex && e.c.mesh.shape !== 'model') continue
          if (k === 'movimento') {
            const tp = e.c.movimento.tipo || 'oscilar'
            if (f[0] === 'eixo' && tp !== 'oscilar' && tp !== 'girar') continue
            if (f[0] === 'eixo' && tp === 'girar' && !three) continue
            if (f[0] === 'dist' && !['oscilar', 'flutuar', 'seguir', 'orbitar'].includes(tp)) continue
            if (f[0] === 'alvo' && tp !== 'seguir' && tp !== 'orbitar') continue
          }
          if (k === 'mesh' && (f[0] === 'brilhoVarEl' || f[0] === 'brilhoVarK') && !String(e.c.mesh.brilhoVar || '').trim()) continue
          if (k === 'mesh' && f[0] === 'texVivaSuave' && !String(e.c.mesh.texViva || '').trim()) continue
          if (k === 'filtroTela' && !['on', 'estilo', 'forca'].includes(f[0]) && e.c.filtroTela.estilo !== 'personalizado') continue
          if (k === 'chuva' && ['molhar', 'pocas', 'secar', 'comecaMolhado', 'raio'].includes(f[0]) && e.c.chuva.modo !== 'mundo') continue
          if (k === 'chuva' && ['largura', 'altura', 'vidro', 'vidroCor'].includes(f[0]) && e.c.chuva.modo !== 'malha') continue
          if (k === 'chuva' && ['camadas', 'estilo'].includes(f[0]) && e.c.chuva.modo === 'mundo') continue
          if (k === 'mesh' && f[0] === 'molha' && !scene().ents.some(x => (x.c.chuva && x.c.chuva.modo === 'mundo') || x.c.clima)) continue
          if (k === 'mesh' && f[0] === 'brilhoNoite' && !e.c.mesh.brilhoNoite && !scene().ents.some(x => x.c.clima)) continue
          if (k === 'mesh' && f[0] === 'luzCor' && e.c.mesh.texAlfa !== 'luz') continue
          if (k === 'mesh' && f[0] === 'aguaSuperficie' && e.c.mesh.shape !== 'plane') continue
          if (k === 'mesh' && f[0] === 'espumaAgua' && (e.c.mesh.shape !== 'plane' || !e.c.mesh.aguaSuperficie)) continue
          if (k === 'mesh' && f[0] === 'reflexoOnda' && !e.c.mesh.aguaSuperficie && !(Number(e.c.mesh.reflexo) > 0)) continue
          if (k === 'sprite3d' && f[0] === 'quadro' && e.c.sprite3d.play !== false) continue
          if (k === 'navegar' && ['alcance', 'precisaVer', 'perdeu', 'correndo', 'aoAlcancar', 'aoVer', 'aoPerder'].includes(f[0]) && !['seguir', 'fugir'].includes(e.c.navegar.modo || 'seguir')) continue
          if (k === 'navegar' && f[0] === 'aoChegar' && e.c.navegar.modo !== 'ir') continue
          if (k === 'navegar' && f[0] === 'alvo' && ['vagar', 'parado'].includes(e.c.navegar.modo)) continue
          if (k === 'navegar' && f[0] === 'vagarRaio' && !(e.c.navegar.modo === 'vagar' || ((e.c.navegar.modo || 'seguir') === 'seguir' && (e.c.navegar.perdeu || 'vagar') === 'vagar'))) continue
          if (k === 'sprite3d' && f[0] === 'fps' && e.c.sprite3d.play === false) continue
          if (k === 'light' && f[0] === 'acendeNoite' && !e.c.light.acendeNoite && !scene().ents.some(x => x.c.clima)) continue
          if (k === 'gerador' && !GERA_ED.campo(e.c.gerador, f[0])) continue
          if (k === 'clima' && (f[0] === 'mudaCada' || f[0] === 'permitidos') && !e.c.clima.muda) continue
          if (k === 'clima' && (f[0] === 'raios' || f[0] === 'trovao') && e.c.clima.chuva === false) continue
          if (k === 'ronda' && f[0] === 'velocidade' && e.c.ronda.modo !== 'andar') continue
          if (k === 'ronda' && f[0] === 'aoBloquear' && !String(e.c.ronda.bloqueio || '').trim()) continue
          if (k === 'ronda' && (f[0] === 'niveis' || f[0] === 'porHora' || f[0] === 'varNoite' || f[0] === 'varHora') && Number(e.c.ronda.nivelFixo) >= 0 && e.c.ronda.nivelFixo !== '') continue
          if (k === 'camera' && f[0] === 'fov' && !three) continue
          if (k === 'camera' && f[0] === 'zoom' && three) continue
          if (k === 'body' && (f[0] === 'd' || f[0] === 'vz') && !three) continue
          if (k === 'shape' && f[0] === 'radius' && e.c.shape.kind !== 'round') continue
          if (k === 'body' && f[0] === 'oz' && !three) continue
          if (k === 'mesh' && ['texModo', 'texTam', 'texGiro', 'tile'].includes(f[0]) && !e.c.mesh.tex) continue
          if (k === 'mesh' && f[0] === 'tile' && !R.R3D.estica(e.c.mesh, ED.A)) continue
          if (k === 'mesh' && f[0] === 'texTam' && R.R3D.estica(e.c.mesh, ED.A)) continue
          if (k === 'mole' && f[0] === 'alvo' && e.c.mole.tipo !== 'corda') continue
          if (k === 'mole' && f[0] === 'grossura' && (e.c.mole.tipo !== 'corda' || !three)) continue
          if (k === 'mole' && f[0] === 'vento' && e.c.mole.tipo === 'gelatina') continue
          if (k === 'mole' && f[0] === 'preso' && e.c.mole.tipo === 'gelatina') continue
          if (k === 'mole' && f[0] === 'w' && e.c.mole.tipo === 'corda') continue
          if (k === 'mole' && ['vertices', 'dobra', 'peso', 'atrito', 'ar', 'precisao', 'espessura'].includes(f[0]) && (!three || e.c.mole.tipo === 'gelatina')) continue
          if (k === 'mole' && f[0] === 'seg' && three && Number(e.c.mole.vertices) > 0) continue
          if (k === 'light' && (f[0] === 'angulo' || f[0] === 'suave') && e.c.light.tipo !== 'cone') continue
          if (k === 'light' && f[0] === 'range' && e.c.light.tipo === 'sol') continue
          if (k === 'light' && f[0] === 'bordaSombra' && (e.c.light.sombra === false || !three)) continue
          if (k === 'light' && f[0] === 'alvo' && (e.c.light.tipo || 'ponto') === 'ponto') continue
          if (k === 'light' && f[0] === 'feixe' && (e.c.light.tipo !== 'cone' || !three)) continue
          if (k === 'mesh' && e.c.mesh.shape === 'terreno' && ['model', 'arred', 'arredSeg', 'suave', 'tex', 'texModo', 'texTam', 'texGiro', 'tile', 'relevo', 'luzPronta', 'luzForca', 'naCamera', 'outline', 'toon'].includes(f[0])) continue
          if (k === 'particles' && (f[0] === 'c1' || f[0] === 'c2') && R.PARTS[e.c.particles.preset] && R.PARTS[e.c.particles.preset].sub) continue
          const el = this.field(e, k, f)
          if (el) body.push(el)
          if (k === 'mesh' && f[0] === 'texModo' && e.c.mesh.tex && (e.c.mesh.texModo || 'auto') === 'auto' && e.c.mesh.shape !== 'model') body.push(h('div', { class: 'hint', style: { marginTop: '-2px' } }, R.R3D.estica(e.c.mesh, ED.A) ? T('Agora: esticando uma vez em cada face (pela imagem).') : T('Agora: repetindo pelo tamanho do objeto.')))
        }
        if (k === 'mesh' && three && e.c.mesh.shape === 'terreno') body.push(h('div', { class: 'hint' }, T('Relevo, camadas e vegetação ficam na seção Terreno, lá em cima.')))
        if (k === 'mesh' && three && e.c.mesh.shape !== 'model' && e.c.mesh.shape !== 'terreno') {
          const on = MESHED.on && MESHED.id === e.id
          body.push(h('button', { class: 'bsm' + (on ? ' on' : ''), style: { marginTop: '6px' }, 'data-modelar': '', onclick: () => on ? MESHED.exit() : MESHED.enter(e) }, ic('extrude'), h('span', null, on ? 'Sair da modelagem (Tab)' : 'Modelar: extrudar, mover vértices (Tab)')))
          const son = SCULPT.on && SCULPT.id === e.id
          body.push(h('button', { class: 'bsm' + (son ? ' on' : ''), style: { marginTop: '4px' }, 'data-esculpir': '', onclick: () => son ? SCULPT.exit() : SCULPT.enter(e) }, ic('sculpt'), h('span', null, son ? 'Sair da escultura (Esc)' : 'Esculpir como barro (B)')))
          const pon = PAINT.on && PAINT.id === e.id
          body.push(h('button', { class: 'bsm' + (pon ? ' on' : ''), style: { marginTop: '4px' }, 'data-pintar': '', onclick: () => pon ? PAINT.exit() : PAINT.enter(e) }, ic('pencil'), h('span', null, pon ? 'Sair da pintura (Tab)' : 'Pintar textura no modelo (P)')))
          if (e.c.mesh.shape === 'editavel' && e.c.mesh.geo) {
            body.push(h('div', { class: 'hint' }, `${e.c.mesh.geo.v.length} ${T('vértices')} · ${e.c.mesh.geo.f.length} ${T('faces')}`))
            body.push(h('button', { class: 'bsm', style: { marginTop: '4px' }, 'data-verificar': '', onclick: async () => {
              const r = GEOCHECK.analisa(e.c.mesh.geo)
              if (!r.problemas) {
                toast(GEOCHECK.texto(r), 'ok', 4500)
                return
              }
              if (!await ask(T('Consertar a malha?'), GEOCHECK.texto(r), T('Consertar'))) return
              mark()
              GEOCHECK.conserta(e.c.mesh.geo)
              touch()
              VIEW.dirty = true
              refresh('insp')
              toast(T('Malha consertada') + '. ' + GEOCHECK.texto(GEOCHECK.analisa(e.c.mesh.geo)), 'ok', 5000)
            } }, ic('check'), h('span', null, T('Verificar e consertar a malha'))))
          }
        }
        if (k === 'mesh' && three && !e.c.esqueleto && e.c.mesh.shape !== 'terreno') {
          body.push(h('button', { class: 'bsm', style: { marginTop: '4px' }, 'data-esqueleto': '', onclick: () => OSSO.enter(e) }, ic('bone'), h('span', null, 'Esqueleto e animação (K)')))
        }
        if (k === 'esqueleto') {
          const on = OSSO.on && OSSO.id === e.id
          body.push(h('button', { class: 'bsm' + (on ? ' on' : ''), style: { marginTop: '6px' }, 'data-osso': '', onclick: () => on ? OSSO.exit() : OSSO.enter(e) }, ic('bone'), h('span', null, on ? 'Sair do esqueleto (K)' : 'Editar esqueleto e animações (K)')))
          body.push(h('div', { class: 'hint' }, `${(e.c.esqueleto.ossos || []).length} ${T('ossos')} · ${(e.c.esqueleto.anims || []).length} ${T('animações')}. ${T('No código')}: rune.tocarAnimacao(obj, "${((e.c.esqueleto.anims || [])[0] || {}).nome || 'andar'}")`))
        }
        if (k === 'gerador') GERA_ED.botoes(e, body)
        if (k === 'navegar') body.push(h('div', { class: 'hint' }, T('Com o objeto escolhido, a cena mostra em verde o caminho até o alvo (ou em vermelho quando não tem) e os pontos vermelhos onde ele não passa. Objetos Sólidos e corpos parados são paredes; degraus baixos (até 0,4) ele sobe. No código: rune.irAte(obj, "Porta"), rune.navegar(obj, { modo: "fugir", alvo: "Jogador" }), rune.caminho(de, ate).')))
        if (k === 'sprite3d') {
          const a = ED.A.img[e.c.sprite3d.img]
          const n = a && a.frames ? a.frames.length : 0
          const dirs = Number(e.c.sprite3d.direcoes) || 1
          const ordem = dirs === 8 ? T('frente, frente-direita, direita, costas-direita, costas, costas-esquerda, esquerda, frente-esquerda') : dirs === 4 ? T('frente, direita, costas, esquerda') : ''
          body.push(h('div', { class: 'hint' }, n ? `${n} ${T('quadros')}${dirs > 1 ? ' · ' + Math.max(1, Math.floor(n / dirs)) + ' ' + T('por direção') + ' (' + ordem + '; ' + T('o lado que a câmera vê') + ')' : ''}. ${T('A frente é pra onde o objeto olha (girar Y). Desenhe no Ateliê ou importe um GIF.')}` : T('Escolha uma imagem (pode ser animada, feita no Ateliê ou um GIF).')))
        }
        if (k === 'clima') {
          const st = VIEW.cls(e)
          const passa = !!VIEW.climaPassa
          body.push(h('button', { class: 'bsm' + (passa ? ' on' : ''), style: { marginTop: '6px' }, 'data-climapassa': '', onclick: () => {
            VIEW.climaPassa = !VIEW.climaPassa
            if (!VIEW.climaPassa) {
              st.h = undefined
              st.cTempo = undefined
            }
            VIEW.dirty = true
            refresh('insp')
          } }, ic(passa ? 'pause' : 'play'), h('span', null, passa ? T('Parar a prévia (volta pra hora escolhida)') : T('Ver o dia passar aqui no editor'))))
          body.push(h('div', { class: 'hint' }, `${T('Agora')}: ${R.climaHoraTxt(st.h || 0)} · ${T((R.COMP.clima.fields.find(f => f[0] === 'tempo')[4].find(o => o[0] === st.tempo) || [0, 'Limpo'])[1])}. ${T('O Clima comanda a luz Sol da cena (posição, cor e força), o céu com nuvens, a neblina, o vento nas plantas com Balançar, a chuva e os relâmpagos. Postes com "Acende só de noite" e malhas com "Brilho só de noite" ligam sozinhos. No código')}: rune.clima("tempestade"), rune.clima({ hora: 19 }), rune.hora().`))
        }
        if (k === 'agua') body.push(h('div', { class: 'hint' }, T("O nível do mar é a altura (Y) deste objeto. Ponha uma luz Sol pra escolher de onde vêm os raios. Pra nadar: componente FPS com Jeito de andar = Nadar.")))
        if (k === 'filtroTela') {
          const ft = e.c.filtroTela
          if (ft.estilo !== 'personalizado') {
            body.push(h('button', { class: 'bsm', style: { marginTop: '6px' }, onclick: () => {
              mark()
              Object.assign(ft, R.FILTROS[ft.estilo] || R.FILTROS.vhs, { estilo: 'personalizado' })
              touch()
              refresh('insp')
              VIEW.dirty = true
            } }, ic('gear'), h('span', null, T('Ajustar à mão (começa deste estilo)'))))
          }
          body.push(h('div', { class: 'hint' }, T('A prévia aparece no canto da cena com o filtro escolhido. No código: rune.filtro("crt"), rune.filtro(false) e rune.falhaTela(0.5) pra um chiado de susto.')))
        }
        if (k === 'ronda') {
          const rota = R.rondaRota(e.c.ronda.rota)
          const sc = scene()
          const falta = []
          for (const l of rota) for (const n of l) if (!sc.ents.some(x => String(x.name || '').toLowerCase() === n.toLowerCase()) && !falta.includes(n)) falta.push(n)
          body.push(h('button', { class: 'bsm', style: { marginTop: '6px' }, onclick: () => rondaPonto(e) }, ic('plus'), h('span', null, T('Pôr um ponto novo na rota'))))
          body.push(h('div', { class: 'hint' }, rota.length ? `${rota.length} ${T('pontos')}: ${rota.map(l => l.join(' ou ')).join(' → ')} (${T('o último é a porta')}). ${T('Nível agora')}: ${R.rondaNivelDe(e.c.ronda, {})}.` : T('Escreva os nomes dos objetos da rota, um por linha.')))
          if (falta.length) body.push(h('div', { class: 'hint', style: { color: '#ff8f6b' } }, T('Não achei na cena') + ': ' + falta.join(', ')))
          body.push(h('div', { class: 'hint' }, T('A cada intervalo sorteia de 1 a 20: se der até o nível, anda um ponto. Na porta, espera e ataca (manda o evento) se a variável de bloqueio não estiver ligada. Pontos podem ser objetos vazios.')))
        }
        if (k === 'body') {
          body.push(h('div', { class: 'hint' }, e.c.body.kind === 'trigger' ? 'Gatilho não empurra ninguém, só avisa com “Ao Colidir”.' : e.c.body.kind === 'static' ? 'Estático não se mexe; os dinâmicos batem nele.' : 'Dinâmico cai com a gravidade e bate nos estáticos.'))
          body.push(h('button', { class: 'bsm', style: { marginTop: '6px' }, onclick: () => VIEW.setTool('hitbox') }, ic('hitbox'), h('span', null, three ? 'Mostrar hitbox na cena (H)' : 'Editar hitbox na cena (H)')))
        }
        if (k === 'mole' && three && e.c.mole.tipo !== 'gelatina') {
          const st = VIEW.c3s(e)
          body.push(h('div', { class: 'hint' }, st.corda ? `${st.pts.length} ${T('pontos na corda')} · ${T('mais pontos e mais precisão deixam mais pesado')}` : `${st.nx + 1} × ${st.ny + 1} = ${st.pts.length} ${T('vértices')} · ${T('mais vértices e mais precisão deixam mais pesado')}`))
          body.push(h('button', { class: 'bsm', style: { marginTop: '6px' }, 'data-congelar': '', onclick: () => freezeCloth(e) }, ic('drop'), h('span', null, e.c.mole.tipo === 'corda' ? 'Congelar a corda (vira objeto sólido)' : 'Congelar o pano (vira objeto sólido)')))
          body.push(h('div', { class: 'hint' }, 'Deixe o pano cair na cena e clique em Congelar: ele fica parado nessa forma e vira uma malha sólida, que bloqueia o jogador. Ctrl+Z desfaz.'))
        }
        if (k === 'light') body.push(h('div', { class: 'hint' }, e.c.light.tipo === 'sol' ? 'Sol ilumina a cena inteira na direção da rotação (a seta amarela na cena). Gire o objeto ou escolha um alvo.' : e.c.light.tipo === 'cone' ? 'Cone é uma lanterna: aponta pra onde o objeto gira, ou pro alvo escolhido.' : 'Ponto ilumina em volta, como uma lâmpada.'))
        if (k === 'camera' && !three) body.push(h('div', { class: 'hint' }, 'A moldura azul na cena mostra o que a câmera vê.'))
        if (k === 'html') body.push(h('div', { class: 'hint' }, 'A interface fica por cima do jogo, na tela inteira. Elementos com ', h('code', null, 'data-acao="nome"'), ' chamam aoAcao no script e “Ao Clicar em Ação” nas Runas.'))
        if ((k === 'sprite' || k === 'shape' || k === 'text') && three && !ui) body.push(h('div', { class: 'notice' }, 'Em cena 3D, sprites, formas e textos aparecem na camada Interface.'))
      }
      const tools = h('button', { class: 'bsm', title: 'Opções' }, ic('dots'))
      tools.onclick = ev => {
        ev.stopPropagation()
        menu(tools, [
          { label: SEL.varios() ? 'Remover de todos os selecionados' : 'Remover componente', icon: 'trash', act: () => {
            if (SEL.varios()) {
              tirarCompVarios(e, k)
              return
            }
            mark()
            delete e.c[k]
            touch()
            refresh('insp', 'hier', 'tabs')
            if (ED.tab === 'runas' && k === 'runas') GRAPH.load()
            if (ED.tab === 'code' && k === 'script') CODE.load()
          } },
          { label: 'Restaurar padrões', icon: 'undo', disabled: k === 'runas' || k === 'script', act: () => {
            mark()
            e.c[k] = R.newComp(k)
            touch()
            refresh('insp')
          } }
        ])
      }
      box.append(this.sec('c:' + k, def.label, COMP_IC[k][0], COMP_IC[k][1], body, tools))
    }
    compSecoes(this, box, e)
    const add = h('button', { class: 'addc' }, ic('plus'), 'Adicionar componente')
    add.onclick = () => {
      const items = R.COMP_ORDER.filter(k => !e.c[k] && (!R.COMP[k].only || three)).map(k => ({ label: R.COMP[k].label, sub: COMP_HELP[k], color: COMP_IC[k][1], act: () => addCompVarios(e, k) }))
      menu(add, compItensMenu(e).concat(items.length ? items : [{ label: 'Já tem todos', disabled: true, act: () => {} }]))
    }
    box.append(add)
  },
  visualBody (s) {
    const PF = R.R3D.PERFIS
    const rd = () => {
      VIEW.dirty = true
    }
    const body = []
    const atual = s.visual && s.visual.perfil ? s.visual.perfil : ''
    const escolher = k => {
      mark()
      if (!k) delete s.visual
      else {
        const v = Object.assign({}, PF.nenhum, PF[k], { perfil: k })
        delete v.nome
        delete v.amostra
        s.visual = v
      }
      touch()
      refresh('insp')
      rd()
    }
    const grade = h('div', { class: 'perfis' })
    const chip = (k, nome, a, b) => h('button', { class: 'perfil' + (atual === k ? ' on' : ''), title: nome, onclick: () => escolher(k) }, h('i', { style: { background: `linear-gradient(135deg, ${a}, ${b})` } }), h('span', null, T(nome)))
    grade.append(chip('', 'Antigo', '#2a2147', '#3a3060'))
    for (const k of Object.keys(PF)) {
      const p = Object.assign({}, PF.nenhum, PF[k])
      const am = PF[k].amostra
      grade.append(chip(k, p.nome, am ? am[0] : p.corSombras, am ? am[1] : p.corLuzes))
    }
    body.push(grade)
    const r3 = typeof VIEW !== 'undefined' && VIEW.r3
    if (!atual) {
      body.push(h('div', { class: 'hint' }, T('Antigo: só os ajustes de brilho e cor da seção da cena. Um perfil liga a imagem em HDR com curva de tons, cores, lente e estilo.')))
      return body
    }
    if (r3 && r3.backend === 'webgl1') body.push(h('div', { class: 'notice' }, T('Este computador não tem WebGL2: só o brilho, a vinheta e as cores funcionam aqui. No jogo, quem tiver WebGL2 vê tudo.')))
    const v = s.visual
    const sub = t => h('div', { class: 'vis-sub' }, T(t))
    const rng = (k, rot, ext) => this.row(T(rot), this.range(v, k, ext, rd))
    body.push(sub('Luz'))
    body.push(rng('exposicao', 'Exposição', [-2, 2, 0.05]))
    body.push(this.row(T('Curva de tons'), this.select(v, 'tonemap', [['rune', T('Rune (suave)')], ['aces', T('ACES (cinema)')], ['agx', T('AgX (natural)')], ['filmico', T('Fílmico')], ['nenhum', T('Nenhuma (corta)')]], rd)))
    body.push(rng('bloom', 'Brilho (bloom)', [0, 3, 0.05]))
    body.push(rng('limite', 'Brilha a partir de', [0, 2, 0.05]))
    body.push(rng('largo', 'Brilho espalhado', [0, 1.5, 0.05]))
    body.push(sub('Cor'))
    body.push(rng('contraste', 'Contraste', [-1, 1, 0.05]))
    body.push(rng('saturacao', 'Saturação', [-1, 1, 0.05]))
    body.push(rng('temperatura', 'Temperatura', [-1, 1, 0.05]))
    body.push(rng('tinta', 'Verde ↔ magenta', [-1, 1, 0.05]))
    body.push(this.row(T('Cor das sombras'), this.color(v, 'corSombras', rd)))
    body.push(this.row(T('Cor das luzes'), this.color(v, 'corLuzes', rd)))
    body.push(rng('divisao', 'Força das duas cores', [0, 1, 0.05]))
    body.push(sub('Lente'))
    body.push(rng('vinheta', 'Vinheta', [0, 1, 0.05]))
    body.push(rng('aberracao', 'Aberração (borda colorida)', [0, 1, 0.05]))
    body.push(rng('grao', 'Granulado', [0, 1, 0.05]))
    body.push(rng('nitidez', 'Nitidez', [0, 1, 0.05]))
    body.push(sub('Estilo'))
    body.push(rng('pixel', 'Pixelizar', [1, 8, 1]))
    body.push(rng('posterizar', 'Menos cores (0 = todas)', [0, 64, 1]))
    body.push(h('button', { class: 'bsm', onclick: () => escolher(atual) }, ic('undo'), h('span', null, T('Voltar aos valores do perfil'))))
    body.push(h('div', { class: 'hint' }, T('No código: rune.visual("cinema") troca o perfil durante o jogo, e rune.visual({ vinheta: 0.6 }) ajusta um valor.')))
    return body
  },
  renderScene (box) {
    const s = scene()
    const P = ED.P
    const three = s.mode === '3d'
    const sb = [
      this.row('Nome', this.text(s, 'name', { on: () => refresh('scenes', 'tabs') })),
      three && s.ceu && s.ceu !== 'cor' ? null : this.row('Fundo', this.color(s, 'bg', () => {
        VIEW.dirty = true
      })),
      this.row('Gravidade', this.num(s, 'gravity', { on: () => {} }), this.scrub('Gravidade', s, 'gravity', three ? 0.1 : 10))
    ]
    if (three) {
      const sun = s.sun || (s.sun = { color: '#fff1dc', power: 1, yaw: 35, pitch: 55 })
      const rd = () => {
        VIEW.dirty = true
      }
      const SKY = R.R3D.SKY
      if (s.ceu === undefined) s.ceu = 'cor'
      sb.push(this.row('Céu', this.select(s, 'ceu', [['cor', 'Só a cor de fundo'], ['rune', 'Crepúsculo roxo'], ['dia', 'Céu de dia'], ['tarde', 'Pôr do sol'], ['noite', 'Noite estrelada'], ['nublado', 'Nublado'], ['imagem', 'Imagem 360°']], () => {
        const pre = SKY[s.ceu]
        if (pre) {
          s.ceuTopo = pre.top
          s.ceuHorizonte = pre.hor
        }
        rd()
        refresh('insp')
      })))
      if (s.ceu === 'imagem') {
        sb.push(this.row('Imagem do céu', this.asset(s, 'ceuImg', 'image', rd)))
        sb.push(this.row('Girar o céu', this.range(s, 'ceuGiro', [0, 360, 1], rd)))
        sb.push(h('div', { class: 'hint' }, 'Use uma foto 360° (panorama, 2 por 1). Mapas do CS trazem o céu deles.'))
      } else if (SKY[s.ceu]) {
        sb.push(this.row('Cor do alto', this.color(s, 'ceuTopo', rd)))
        sb.push(this.row('Cor do horizonte', this.color(s, 'ceuHorizonte', rd)))
      }
      sb.push(this.row('Luz ambiente', this.color(s, 'ambient', rd)))
      if (sun.power > 0) {
        sb.push(this.row('Sol antigo', this.range(sun, 'power', [0, 2, 0.05], rd)))
        sb.push(h('div', { class: 'hint' }, 'Projeto antigo: o sol escondido ainda está ligado. Abaixe pra 0 e use um objeto Luz do tipo Sol.'))
      }
      sb.push(this.row('Neblina', this.range(s, 'fog', [0, 0.15, 0.005], rd)))
      if (!(s.visual && s.visual.perfil)) {
        sb.push(this.row('Brilho (bloom)', this.range(s, 'brilho', [0, 1.5, 0.05], rd)))
        for (const k of ['vinheta', 'contraste', 'saturacao', 'temperatura']) if (s[k] === undefined) s[k] = 0
        sb.push(this.row('Vinheta', this.range(s, 'vinheta', [0, 1, 0.05], rd)))
        sb.push(this.row('Contraste', this.range(s, 'contraste', [-1, 1, 0.05], rd)))
        sb.push(this.row('Saturação', this.range(s, 'saturacao', [-1, 1, 0.05], rd)))
        sb.push(this.row('Temperatura', this.range(s, 'temperatura', [-1, 1, 0.05], rd)))
        sb.push(h('div', { class: 'hint' }, 'Vinheta escurece as bordas. Temperatura: negativo deixa mais azul, positivo mais quente. Pra mais efeitos, escolha um perfil em “Visual”.'))
      }
      sb.push(this.row('Sombras', h('div', { class: 'colr' }, this.toggle(s, 'sombras', rd, true), h('span', { class: 'hint' }, 'paredes bloqueiam a luz'))))
      sb.push(this.row(T('Oclusão de caixas opacas'), this.toggle(s, 'oclusao', rd)))
      sb.push(this.row(T('LOD adaptativo de esferas'), this.toggle(s, 'lodAdaptativo', rd)))
      if (s.sombras !== false) {
        sb.push(this.row(T('Qualidade das sombras'), this.select(s, 'sombraQualidade', [['baixa', T('Baixa (mais rápida)')], ['media', T('Média')], ['alta', T('Alta (sem serrilhado)')], ['ultra', T('Ultra (pesada)')]], rd)))
        if (s.sombraQualidade === undefined) s.sombraQualidade = 'media'
        sb.push(h('div', { class: 'hint' }, T('Alta e Ultra deixam a borda lisa e o mapa de sombra maior. A borda de cada luz (dura ou suave) fica no componente Luz.')))
      }
    } else {
      const rd = () => {
        VIEW.dirty = true
      }
      sb.push(this.row('Escuridão', this.range(s, 'escuro', [0, 1, 0.01], rd)))
      if (Number(s.escuro) > 0) sb.push(this.row('Cor do escuro', this.color(s, 'escuroCor', rd)))
      sb.push(h('div', { class: 'hint' }, 'Com escuridão, os objetos Luz, Vela e Fogueira iluminam a cena 2D.'))
    }
    const lays = layersOf(s)
    const lb = []
    lays.forEach((ls, k) => {
      lb.push(h('div', { class: 'layrow' }, ic('layers'), h('span', { class: 'tag' }, ls.mode === '3d' ? '3D' : '2D'), h('span', { class: 'nm' }, ls.name),
        h('button', { class: 'bsm', title: 'Mais pra trás', disabled: k === 0, onclick: () => {
          mark()
          const l = s.camadas.filter(id => id !== ls.id)
          l.splice(Math.max(0, s.camadas.indexOf(ls.id) - 1), 0, ls.id)
          s.camadas = l
          touch()
          refresh('scenes', 'insp')
          VIEW.dirty = true
        } }, '↑'),
        h('button', { class: 'bsm', title: 'Mais pra frente', disabled: k === lays.length - 1, onclick: () => {
          mark()
          const i0 = s.camadas.indexOf(ls.id)
          const l = s.camadas.filter(id => id !== ls.id)
          l.splice(i0 + 1, 0, ls.id)
          s.camadas = l
          touch()
          refresh('scenes', 'insp')
          VIEW.dirty = true
        } }, '↓'),
        h('button', { class: 'bsm', title: 'Tirar de cima', onclick: () => unstackScene(s, ls) }, ic('x'))))
    })
    const addL = h('button', { class: 'bsm', disabled: ED.P.scenes.length < 2 }, ic('plus'), h('span', null, 'Pôr uma cena por cima'))
    addL.onclick = () => menu(addL, ED.P.scenes.filter(x => x !== s && !lays.includes(x)).map(x => ({ label: x.name, icon: 'scene', sub: x.mode === '3d' ? '3D' : '2D', act: () => stackScene(s, x) })))
    lb.push(addL)
    lb.push(h('div', { class: 'hint' }, 'Cenas por cima rodam junto com esta, como camadas: HUD, menu de pausa, mapa. A de baixo na lista fica na frente. No código: rune.camada("Nome") e rune.tirarCamada("Nome").'))
    box.append(this.sec('scene:lay', 'Camadas (cenas por cima)', 'layers', '#3fa7d6', lb))
    if (String(ED.P.html || '').trim()) box.append(TELAS.secao(s))
    sb.push(h('div', { class: 'hint' }, three ? 'Cena 3D: y aponta pra cima. Botão direito do mouse gira a vista.' : 'Cena 2D: y cresce pra baixo. A moldura azul é a tela do jogo.'))
    box.append(this.sec('scene', 'Cena: ' + s.name, 'scene', '#8b55e0', sb))
    if (three) box.append(this.sec('scene:visual', T('Visual'), 'sparkle', '#d0489a', this.visualBody(s)))
    box.append(this.planosSec())
    const pb = [
      this.row('Nome do jogo', this.text(P, 'name', { on: () => {
        $('#projName').value = P.name
      } })),
      this.axes('Resolução', P, ['w', 'h'], 1, 'proj'),
      this.row('Pixel art', this.toggle(P, 'pixel', () => {
        VIEW.dirty = true
      })),
      this.row('Cena inicial', this.select(P, 'start', P.scenes.map(x => [x.id, x.name]), () => refresh('scenes'))),
      this.row('Ícone do .exe', this.asset(P, 'icon', 'image')),
      h('div', { class: 'hint' }, 'O ícone vai pro .exe exportado e pra aba do navegador. Imagens quadradas ficam melhores.'),
      this.row('Tela', this.screenMode(P)),
      h('div', { class: 'hint' }, 'Fixa: a resolução fica igual e sobram tarjas. Preencher: cresce pra ocupar a janela toda, sem tarjas (a resolução vira o mínimo). Responsiva: 1 unidade = 1 pixel da janela, como um site; a interface HTML se ajusta sozinha.'),
      this.row('Tela de “clique pra jogar”', this.toggle(P, 'portao', () => {}, true)),
      this.row('Controle vira teclado', this.toggle(P, 'padTeclado', () => {})),
      h('div', { class: 'hint' }, 'Pra jogos que só entendem teclado: o direcional e o analógico viram as setas, A vira Enter (e aperta o botão em foco), B vira Esc, X vira Espaço, Y vira E, Start vira P e Select vira M.'),
      h('div', { class: 'hint' }, 'Os navegadores só tocam som depois de um clique. Desligue se o jogo já tem a própria tela de início.'),
      this.row('Fontes da web', this.text(P, 'webfonts', { ph: 'link do Google Fonts', on: () => R.webfonts(P.webfonts) })),
      h('div', { class: 'f' }, h('label', null, 'Interface global'), h('button', { class: 'pick', onclick: () => CODE.open({ k: 'ghtml' }) }, h('span', { class: 'pth' }, ic('ui')), h('span', null, P.html ? `Editar HTML · ${String(P.html).split('\n').length} linhas` : 'Criar HTML que fica em todas as cenas'))),
      h('div', { class: 'f' }, h('label', null, 'Estilo global'), h('button', { class: 'pick', onclick: () => CODE.open({ k: 'gcss' }) }, h('span', { class: 'pth' }, ic('ui')), h('span', null, `Editar CSS · ${String(P.css || '').split('\n').length} linhas`))),
      h('div', { class: 'f' }, h('label', null, 'Módulos'), h('button', { class: 'pick', onclick: () => {
        const m = (P.modules || [])[0]
        if (m) CODE.open({ k: 'mod', id: m.id })
        else CODE.newModule()
      } }, h('span', { class: 'pth' }, ic('book')), h('span', null, `${(P.modules || []).length} módulo${(P.modules || []).length === 1 ? '' : 's'} de código`)))
    ]
    for (const b of this.binds) {
      if (b.el.dataset.k === 'w' || b.el.dataset.k === 'h') b.el.step = 1
    }
    box.append(this.sec('proj', 'Jogo', 'gear', '#3d7fe0', pb))
    const gl = h('div', { class: 'ibody', style: { padding: 0 } })
    const list = () => {
      gl.innerHTML = ''
      if (!P.globals.length) gl.append(h('div', { class: 'hint' }, 'Variáveis globais valem pro jogo todo e passam de uma cena pra outra (pontos, vidas, ouro…).'))
      for (const g of P.globals) {
        const nm = h('input', { class: 'in', value: g.name, spellcheck: 'false', title: 'Nome' })
        nm.onchange = () => {
          const v = nm.value.trim().replace(/[^\wÀ-ÿ]/g, '')
          if (!v) {
            nm.value = g.name
            return
          }
          mark()
          g.name = uniqueName(v, P.globals.filter(x => x !== g).map(x => x.name))
          nm.value = g.name
          touch()
        }
        const ty = h('select', { class: 'sel2', title: 'Tipo' }, h('option', { value: 'num' }, 'Número'), h('option', { value: 'str' }, 'Texto'), h('option', { value: 'bool' }, 'Sim/Não'))
        ty.value = g.type
        const val = g.type === 'bool' ? h('select', { class: 'sel2' }, h('option', { value: 'true' }, 'sim'), h('option', { value: 'false' }, 'não')) : h('input', { class: 'in', type: g.type === 'num' ? 'number' : 'text', value: g.value === undefined ? '' : String(g.value), title: 'Valor inicial' })
        if (g.type === 'bool') val.value = g.value ? 'true' : 'false'
        ty.onchange = () => {
          mark()
          g.type = ty.value
          g.value = g.type === 'num' ? Number(g.value) || 0 : g.type === 'bool' ? !!g.value : String(g.value)
          touch()
          list()
        }
        val.onchange = () => {
          mark()
          g.value = g.type === 'num' ? Number(val.value) || 0 : g.type === 'bool' ? val.value === 'true' : val.value
          touch()
          VIEW.dirty = true
        }
        const del = h('button', { class: 'bsm', title: 'Apagar' }, ic('x'))
        del.onclick = () => {
          mark()
          P.globals = P.globals.filter(x => x !== g)
          touch()
          list()
        }
        gl.append(h('div', { class: 'gl' }, nm, ty, val, del))
      }
      const add = h('button', { class: 'bsm', style: { justifySelf: 'start' } }, ic('plus'), 'Variável global')
      add.onclick = () => {
        mark()
        P.globals.push({ name: uniqueName('pontos', P.globals.map(x => x.name)), type: 'num', value: 0 })
        touch()
        list()
      }
      gl.append(add)
    }
    list()
    box.append(this.sec('glob', 'Variáveis globais', 'vars', '#4cb85a', [gl]))
  }
}
function freezeCloth (e) {
  if (!e.c.mole) return
  const st = VIEW.c3s(e)
  const g = st.geo
  if (!g || !g.v.length || !g.f.length) return toast('Nada pra congelar ainda.', 'err')
  mark()
  const M = R.R3D.M.trs(e.x || 0, e.y || 0, e.z || 0, e.rx || 0, e.ry || 0, e.rz || 0, 1, 1, 1)
  const inv = R.R3D.M.inv(M)
  const v = g.v.map(p => {
    const w = R.R3D.M.xf(inv, p[0], p[1], p[2], 1)
    return [Math.round(w[0] * 10000) / 10000, Math.round(w[1] * 10000) / 10000, Math.round(w[2] * 10000) / 10000]
  })
  const col = e.c.mole.color || '#e0483d'
  const corda = e.c.mole.tipo === 'corda'
  delete e.c.mole
  e.c.mesh = Object.assign(R.newComp('mesh'), { shape: 'editavel', geo: { v, f: g.f.map(f => f.slice()), ver: 1 }, color: col, outline: 0, suave: 'tudo', colisao: 'malha' })
  e.solido = true
  e.sx = 1
  e.sy = 1
  e.sz = 1
  touch()
  refresh('insp', 'hier', 'view')
  toast(corda ? 'Corda congelada: agora é uma malha sólida.' : 'Pano congelado: agora é uma malha sólida.')
}
function addComp (e, k) {
  mark()
  e.c[k] = R.newComp(k)
  if (k === 'runas') {
    e.c.runas = graphOf([['s', 'ev_start', 60, 60], ['t', 'ev_tick', 60, 220]], [])
  }
  if (k === 'camera') e.c.camera.main = !scene().ents.some(x => x !== e && x.c.camera && x.c.camera.main)
  if (k === 'light' && !is3D()) {
    e.c.light.range = 320
    darken2D(scene())
  }
  if ((k === 'sprite' || k === 'shape' || k === 'text') && is3D() && e.layer !== 'ui' && !e.c.mesh) {
    e.layer = 'ui'
    e.x = ED.P.w / 2
    e.y = ED.P.h / 2
  }
  if (k === 'sprite' && !e.c.sprite.img && assetsOf('image').length) e.c.sprite.img = assetsOf('image')[0].id
  ED.closed['c:' + k] = false
  touch()
  refresh('insp', 'hier', 'tabs')
  if (k === 'runas') setTab('runas')
  if (k === 'script') setTab('code')
}
let prevAudio = null
function previewAudio (a) {
  if (prevAudio) {
    const same = prevAudio._id === a.id
    prevAudio.pause()
    prevAudio = null
    if (same) return
  }
  const src = ED.A.audio[a.id]
  if (!src) return
  prevAudio = new Audio(src)
  prevAudio._id = a.id
  prevAudio.volume = 0.8
  const p = prevAudio.play()
  if (p && p.catch) p.catch(() => toast('O navegador não deixou tocar o som.', 'err'))
  prevAudio.onended = () => {
    prevAudio = null
  }
}

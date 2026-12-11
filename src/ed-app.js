const ASSETS = {
  filter: 'all',
  q: '',
  sel: null,
  multi: new Set(),
  ancora: null,
  vis: [],
  bar () {
    const b = $('#assetBar')
    b.innerHTML = ''
    b.append(h('button', { class: 'bsm pri', onclick: () => pickFiles('') , title: 'Imagens, fontes, sons e modelos .obj' }, ic('import'), 'Importar'))
    b.append(h('button', { class: 'bsm', onclick: () => ATELIE.newArt() }, ic('pencil'), 'Nova arte'))
    b.append(h('button', { class: 'bsm', title: 'Gerador de efeitos sonoros (moeda, pulo, tiro, explosão…)', onclick: () => SOMLAB.open() }, ic('audio'), 'Criar som'))
    b.append(h('button', { class: 'bsm', title: 'Código seu, que você coloca em quantos objetos quiser, com campos no Inspetor', onclick: () => compNovo(selEnt()) }, ic('code'), 'Novo componente'))
    b.append(h('i', { class: 'sep', style: { width: '1px', height: '18px', background: 'var(--line)', margin: '0 4px', flex: 'none' } }))
    for (const [k, l] of [['all', 'Tudo'], ['image', 'Imagens'], ['font', 'Fontes'], ['audio', 'Sons'], ['model', 'Modelos'], ['molde', 'Moldes'], ['componente', 'Componentes']]) {
      b.append(h('button', {
        class: 'chip' + (this.filter === k ? ' on' : ''),
        onclick: () => {
          this.filter = k
          this.bar()
          this.render()
        }
      }, l))
    }
    const s = h('input', { class: 'search', placeholder: 'Procurar…', value: this.q, spellcheck: 'false' })
    s.oninput = () => {
      this.q = s.value.toLowerCase()
      this.render()
    }
    b.append(h('i', { style: { flex: 1 } }), h('span', { class: 'asel-bar', id: 'aselBar' }), s)
    this.barSel()
  },
  barSel () {
    const el = $('#aselBar')
    if (!el) return
    el.innerHTML = ''
    const n = this.multi.size
    el.classList.toggle('on', n > 1)
    $('#assetBar').classList.toggle('multi', n > 1)
    if (n < 2) return
    el.append(h('span', null, `${n} ${T('selecionados')}`), h('button', { class: 'bsm danger', onclick: () => this.delMany(this.escolhidos()) }, ic('trash'), T('Apagar')), h('button', { class: 'bsm', title: T('Limpar seleção'), onclick: () => this.escolher([]) }, ic('x')))
  },
  escolhidos () {
    return ED.P.assets.filter(a => this.multi.has(a.id))
  },
  escolher (ids) {
    this.multi = new Set(ids)
    this.sel = ids.length ? ids[ids.length - 1] : null
    for (const c of $$('#assetGrid .acard')) c.classList.toggle('sel', this.multi.has(c.dataset.id))
    this.barSel()
  },
  clicar (a, ev) {
    const ids = this.vis.map(x => x.id)
    if (ev.shiftKey && this.ancora && ids.includes(this.ancora)) {
      const i0 = ids.indexOf(this.ancora)
      const i1 = ids.indexOf(a.id)
      const faixa = ids.slice(Math.min(i0, i1), Math.max(i0, i1) + 1)
      this.escolher(ev.ctrlKey || ev.metaKey ? Array.from(new Set([...this.multi, ...faixa])) : faixa)
      return
    }
    if (ev.ctrlKey || ev.metaKey) {
      const m = new Set(this.multi)
      if (m.has(a.id)) m.delete(a.id)
      else m.add(a.id)
      this.ancora = a.id
      this.escolher(Array.from(m))
      return
    }
    this.ancora = a.id
    this.escolher([a.id])
  },
  tecla (ev) {
    const k = ev.key
    const mod = ev.ctrlKey || ev.metaKey
    if ((k === 'Delete' || k === 'Backspace') && this.multi.size) {
      ev.preventDefault()
      ev.stopPropagation()
      this.delMany(this.escolhidos())
    } else if (mod && k.toLowerCase() === 'a') {
      ev.preventDefault()
      ev.stopPropagation()
      this.escolher(this.vis.map(x => x.id))
    } else if (k === 'Escape' && this.multi.size) {
      ev.stopPropagation()
      this.escolher([])
    }
  },
  render () {
    const g = $('#assetGrid')
    g.innerHTML = ''
    if (!g.dataset.teclas) {
      g.dataset.teclas = '1'
      g.tabIndex = 0
      g.addEventListener('keydown', ev => this.tecla(ev))
      g.addEventListener('click', ev => {
        if (ev.target === g) this.escolher([])
      })
    }
    for (const id of Array.from(this.multi)) if (!ED.P.assets.some(a => a.id === id)) this.multi.delete(id)
    const list = ED.P.assets.filter(a => (this.filter === 'all' || a.type === this.filter) && (!this.q || a.name.toLowerCase().includes(this.q)))
    this.vis = list
    this.barSel()
    $('[data-dock="assets"]').innerHTML = ''
    $('[data-dock="assets"]').append(ic('image'), h('span', null, 'Recursos'), h('span', { class: 'sub' }, String(ED.P.assets.length)))
    if (!list.length) {
      g.append(h('div', { class: 'empty-note', style: { gridColumn: '1 / -1' } }, ED.P.assets.length ? 'Nada com esse filtro.' : 'Sem recursos ainda. Clique em Importar ou arraste arquivos pra cá: imagens (png, jpg, gif, svg), fontes (ttf, otf, woff), sons (mp3, ogg, wav) e modelos 3D (.obj). Ou desenhe no Ateliê.'))
      return
    }
    for (const a of list) {
      const th = h('div', { class: 'athumb' + (a.type === 'font' ? ' font' : '') }, thumbOf(a))
      const card = h('div', { class: 'acard' + (this.multi.has(a.id) ? ' sel' : ''), draggable: 'true', 'data-id': a.id, title: `${a.name} (${ASSET_N[a.type]})\n${T('Arraste pra cena, ou clique com o botão direito.')}\n${T('Ctrl ou Shift + clique escolhe vários.')}` }, th, h('div', { class: 'aname' }, a.name), h('div', { class: 'akind' }, a.type === 'image' && a.frames && a.frames.length > 1 ? `${a.frames.length} quadros` : ASSET_N[a.type]))
      card.onclick = ev => {
        ev.stopPropagation()
        this.clicar(a, ev)
        g.focus({ preventScroll: true })
      }
      card.ondblclick = () => {
        if (a.type === 'image') ATELIE.open(a.id)
        else if (a.type === 'audio') previewAudio(a)
        else if (a.type === 'componente') CODE.open({ k: 'comp', id: a.id })
        else useAssetOnSel(a)
      }
      card.oncontextmenu = ev => {
        ev.preventDefault()
        if (this.multi.size > 1 && this.multi.has(a.id)) {
          const n = this.multi.size
          menu({ x: ev.clientX, y: ev.clientY }, [
            { head: `${n} ${T('recursos escolhidos')}` },
            { label: `${T('Apagar os')} ${n}`, icon: 'trash', act: () => this.delMany(this.escolhidos()) },
            { label: T('Escolher todos que aparecem'), icon: 'check', act: () => this.escolher(this.vis.map(x => x.id)) },
            { label: T('Limpar seleção'), icon: 'x', act: () => this.escolher([]) }
          ])
          return
        }
        this.ancora = a.id
        this.escolher([a.id])
        this.menu(a, { x: ev.clientX, y: ev.clientY })
      }
      card.ondragstart = ev => {
        ev.dataTransfer.setData('rune/asset', a.id)
        ev.dataTransfer.effectAllowed = 'copy'
      }
      g.append(card)
    }
  },
  menu (a, at) {
    const e = selEnt()
    menu(at, [
      { head: a.name },
      { label: e ? `Usar em “${e.name}”` : 'Colocar na cena', icon: 'plus', disabled: a.type === 'componente' && !e, act: () => useAssetOnSel(a) },
      a.type === 'componente' ? { label: 'Editar código', icon: 'code', act: () => CODE.open({ k: 'comp', id: a.id }) } : null,
      a.type === 'image' ? { label: 'Editar no Ateliê', icon: 'pencil', act: () => ATELIE.open(a.id) } : null,
      a.type === 'image' ? { label: 'Dividir em quadros…', icon: 'cut', sub: 'Pra folhas de sprites', act: () => this.slice(a) } : null,
      a.type === 'image' ? { label: 'Virar fonte de pixel…', icon: 'text', sub: 'Letras desenhadas numa imagem', act: () => fontePixel(a) } : null,
      a.type === 'image' ? '-' : null,
      a.type === 'image' ? { head: 'Ao ampliar' } : null,
      ...(a.type === 'image' ? [['auto', 'Automático', 'Nítido quando a imagem é pequena e aparece grande'], ['nitido', 'Pixel nítido', 'Pixel art: nunca borra'], ['suave', 'Suave', 'Fotos e desenhos grandes']].map(([v, l, s]) => ({ label: l, sub: s, icon: (a.filtro || 'auto') === v ? 'check' : null, color: (a.filtro || 'auto') === v ? null : 'transparent', act: () => {
        if (v === 'auto') delete a.filtro
        else a.filtro = v
        if (VIEW.r3) VIEW.r3.forget(a.id)
        touch()
        VIEW.dirty = true
      } })) : []),
      a.type === 'image' ? '-' : null,
      a.type === 'image' ? { head: T('Em objetos 3D') } : null,
      ...(a.type === 'image' ? [['auto', T('Automático'), ED.A.esticar[a.id] ? T('Agora estica: parece caixote, poça ou placa') : T('Agora repete: parece piso, parede ou grama')], ['repetir', T('Repetir'), T('Piso, parede, grama, tijolo')], ['esticar', T('Esticar uma vez em cada face'), T('Caixote, poça, placa, porta, quadro')]].map(([v, l, sb]) => ({ label: l, sub: sb, icon: (a.cobrir || 'auto') === v ? 'check' : null, color: (a.cobrir || 'auto') === v ? null : 'transparent', act: () => {
        if (v === 'auto') delete a.cobrir
        else a.cobrir = v
        touch()
        VIEW.dirty = true
        refresh('insp')
      } })) : []),
      a.type === 'image' ? '-' : null,
      a.type === 'audio' ? { label: 'Ouvir / parar', icon: 'play', act: () => previewAudio(a) } : null,
      { label: 'Renomear', icon: 'text', act: async () => {
        const v = await promptText('Renomear recurso', null, a.name)
        if (!v) return
        a.name = uniqueName(v, ED.P.assets.filter(x => x !== a).map(x => x.name))
        assetsChanged()
        touch()
        this.render()
        refresh('insp')
      } },
      '-',
      { label: 'Apagar', icon: 'trash', act: () => this.del(a) }
    ])
  },
  async del (a) {
    return this.delMany([a])
  },
  async delMany (lista) {
    if (!lista.length) return
    const txt = JSON.stringify(ED.P.scenes) + JSON.stringify(ED.P.assets.filter(x => !lista.includes(x)).map(x => x.mats || null))
    const usados = lista.filter(a => txt.includes(`"${a.id}"`))
    let msg
    if (lista.length === 1) {
      const a = lista[0]
      msg = a.type === 'componente' ? `“${a.name}” vai sair do projeto e de todos os objetos que usam ele. Isso não dá pra desfazer.` : a.type === 'molde' ? `As cópias de “${a.name}” que estão nas cenas continuam lá, só deixam de ser ligadas ao molde. Isso não dá pra desfazer.` : usados.length ? `“${a.name}” está sendo usado em alguma cena. Os objetos que usam ele vão ficar sem. Isso não dá pra desfazer.` : `“${a.name}” vai sair do projeto. Isso não dá pra desfazer.`
    } else msg = `${lista.length} ${T('recursos vão sair do projeto')}${usados.length ? ` (${usados.length} ${T('deles estão sendo usados: os objetos que usam vão ficar sem')})` : ''}. ${T('Isso não dá pra desfazer.')}`
    if (!await ask(lista.length === 1 ? 'Apagar recurso?' : `${T('Apagar')} ${lista.length} ${T('recursos')}?`, msg, 'Apagar', true)) return
    const fora = new Set(lista.map(a => a.id))
    compApagarRefs(fora)
    for (const a of lista) {
      if (a.type === 'molde') for (const s of ED.P.scenes) for (const e of s.ents) if (e.molde === a.id) delete e.molde
      ED.A.remove(a.id)
      if (VIEW.r3) VIEW.r3.forget(a.id)
      if (ATELIE.assetId === a.id) ATELIE.reset()
    }
    ED.P.assets = ED.P.assets.filter(x => !fora.has(x.id))
    for (const id of fora) this.multi.delete(id)
    assetsChanged()
    touch()
    refresh('assets', 'insp')
    VIEW.dirty = true
    if (lista.length > 1) toast(`${lista.length} ${T('recursos apagados.')}`, 'ok')
  },
  async slice (a) {
    const im = await loadImg(a.frames[0])
    if (!im) return
    const cols = h('input', { class: 'in', type: 'number', min: 1, max: 64, value: 4 })
    const rows = h('input', { class: 'in', type: 'number', min: 1, max: 64, value: 1 })
    const info = h('p', { class: 'hint' })
    const upd = () => {
      const c = Math.max(1, parseInt(cols.value, 10) || 1)
      const r = Math.max(1, parseInt(rows.value, 10) || 1)
      info.textContent = `Imagem de ${im.naturalWidth}×${im.naturalHeight}: vão sair ${c * r} quadros de ${Math.floor(im.naturalWidth / c)}×${Math.floor(im.naturalHeight / r)}.`
    }
    cols.oninput = upd
    rows.oninput = upd
    upd()
    const body = h('div', { style: { display: 'grid', gap: '10px' } }, h('div', { class: 'duo' }, h('label', { class: 'hint' }, 'Colunas', cols), h('label', { class: 'hint' }, 'Linhas', rows)), info)
    const ok = await modal({ title: `Dividir “${a.name}” em quadros`, text: 'Pra folhas de sprites: a imagem é cortada da esquerda pra direita, de cima pra baixo, e vira uma animação.', body, acts: [{ label: 'Cancelar', value: false }, { label: 'Dividir', value: true, kind: 'pri' }] })
    if (!ok) return
    const c = Math.max(1, parseInt(cols.value, 10) || 1)
    const r = Math.max(1, parseInt(rows.value, 10) || 1)
    const fw = Math.floor(im.naturalWidth / c)
    const fh = Math.floor(im.naturalHeight / r)
    if (fw < 1 || fh < 1) return
    const cv = document.createElement('canvas')
    cv.width = fw
    cv.height = fh
    const g = cv.getContext('2d')
    const frames = []
    let y = 0
    while (y < r) {
      let x = 0
      while (x < c) {
        g.clearRect(0, 0, fw, fh)
        g.drawImage(im, x * fw, y * fh, fw, fh, 0, 0, fw, fh)
        frames.push(cv.toDataURL('image/png'))
        x++
      }
      y++
    }
    a.frames = frames
    assetsChanged()
    await ED.A.add(a)
    if (VIEW.r3) VIEW.r3.forget(a.id)
    touch()
    this.render()
    VIEW.dirty = true
    toast(`“${a.name}” agora tem ${frames.length} quadros.`, 'ok')
  }
}

const CONSOLE = {
  el: null,
  errs: 0,
  init () {
    this.el = $('#console')
    const b = $('#consoleBar')
    b.innerHTML = ''
    const clr = h('input', { type: 'checkbox', checked: LS.get('clearOnPlay', true) })
    clr.onchange = () => LS.set('clearOnPlay', clr.checked)
    b.append(h('button', { class: 'bsm', onclick: () => this.clear() }, ic('trash'), 'Limpar'), h('label', { class: 'hint', style: { display: 'flex', gap: '6px', alignItems: 'center', marginLeft: '8px' } }, clr, 'Limpar ao jogar'))
    b.append(h('i', { style: { flex: 1 } }), h('span', { class: 'hint' }, 'Mensagens do “Imprimir”, avisos e erros aparecem aqui.'))
    for (const l of LOGS) this.add(l)
    this.tab()
    this.linha()
  },
  linha () {
    const box = $('#cmdLinha')
    if (!box) return
    box.innerHTML = ''
    const inp = h('input', { class: 'cmd-in', spellcheck: 'false', autocomplete: 'off', placeholder: T('Comando do editor: objeto.criar cubo x=2 · ? lista tudo · Ctrl+K procura'), 'aria-label': T('Comando do editor') })
    const ant = []
    let ai = 0
    inp.onkeydown = ev => {
      if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') {
        if (!ant.length) return
        ev.preventDefault()
        ai = Math.max(0, Math.min(ant.length, ai + (ev.key === 'ArrowUp' ? -1 : 1)))
        inp.value = ant[ai] || ''
        return
      }
      if (ev.key === 'Tab') {
        ev.preventDefault()
        const v = inp.value.trim()
        const l = Array.from(CMD.lista.keys()).filter(n => n.startsWith(v))
        if (l.length === 1) inp.value = l[0] + ' '
        else if (l.length) logC(l.join('   '), 'info')
        return
      }
      if (ev.key !== 'Enter') return
      ev.preventDefault()
      const v = inp.value.trim()
      if (!v) return
      if (ant[ant.length - 1] !== v) ant.push(v)
      ai = ant.length
      inp.value = ''
      logC('› ' + v, 'print')
      if (v === '?' || v === 'ajuda' || v === 'help') {
        logC(Array.from(CMD.lista.keys()).map(n => CMD.ajuda(n).split('\n')[0]).join('\n'), 'info')
        return
      }
      if (/^\?\s*\S/.test(v)) {
        const a = CMD.ajuda(v.replace(/^\?\s*/, ''))
        logC(a || T('Comando não existe') + ': ' + v.replace(/^\?\s*/, ''), a ? 'info' : 'erro')
        return
      }
      try {
        const r = CMD.linha(v)
        logC(r === undefined ? T('Feito.') : typeof r === 'object' ? JSON.stringify(r, null, 2) : String(r), 'ok')
      } catch (err) {
        logC(err.message, 'erro')
      }
    }
    box.append(h('span', { class: 'cmd-runa' }, 'ᚱ'), inp)
  },
  add (l) {
    if (!this.el) return
    const stick = this.el.scrollTop + this.el.clientHeight >= this.el.scrollHeight - 8
    this.el.append(h('div', { class: 'cl ' + l.kind }, h('time', null, l.t), h('span', null, l.msg)))
    while (this.el.childElementCount > 500) this.el.firstChild.remove()
    if (stick) this.el.scrollTop = this.el.scrollHeight
    if (l.kind === 'erro') {
      this.errs++
      this.tab()
    }
  },
  clear () {
    LOGS.length = 0
    if (this.el) this.el.innerHTML = ''
    this.errs = 0
    this.tab()
  },
  tab () {
    const t = $('[data-dock="console"]')
    t.innerHTML = ''
    t.append(ic('code'), h('span', null, 'Console'), h('span', { class: 'ccount' + (this.errs ? ' on' : '') }, String(this.errs)))
  }
}

function renderTabs () {
  const e = selEnt()
  const lab = {
    scene: ['scene', 'Cena', scene().name],
    runas: ['rune', 'Runas', e ? e.name : ''],
    anim: ['estados', 'Animador', e && e.c.animador ? e.name : ''],
    ui: ['ui', 'Interface', ''],
    hud: ['hud', 'HUD', typeof HUDED !== 'undefined' && HUDED.hud() ? HUDED.hud().nome : ''],
    code: ['code', 'Código', CODE.tgt ? CODE.label().split(' · ').pop() : e ? e.name : ''],
    atelie: ['pencil', 'Ateliê', ATELIE.name || '']
  }
  for (const b of $$('#mainTabs .tab')) {
    if (b.dataset.tab === 'anim') b.hidden = !(e && e.c.animador) && ED.tab !== 'anim'
    const [icn, l, sub] = lab[b.dataset.tab]
    b.innerHTML = ''
    b.append(ic(icn), h('span', null, l))
    if (sub) b.append(h('span', { class: 'sub' }, sub))
    b.classList.toggle('on', b.dataset.tab === ED.tab)
  }
}
function setTab (t) {
  if (ED.tab === 'code' && t !== 'code') CODE.commit()
  ED.tab = t
  for (const v of $$('#views .view')) v.classList.toggle('on', v.id === { scene: 'vScene', ui: 'vUI', hud: 'vHud', runas: 'vRunas', anim: 'vAnim', code: 'vCode', atelie: 'vAtelie' }[t])
  renderTabs()
  $('#playHost').classList.toggle('pip', t !== 'scene')
  if (t === 'scene') {
    VIEW.size()
    VIEW.dirty = true
  }
  if (t === 'ui') UIED.show()
  if (t === 'hud') HUDED.show()
  if (t === 'anim') ANIM.show()
  INSP.render()
  if (t === 'runas') GRAPH.load()
  if (t === 'code') CODE.load()
  if (t === 'atelie') ATELIE.show()
  closePop()
}

function updPlay () {
  const b = $('#bPlay')
  b.innerHTML = ''
  b.append(ic(ED.playing ? 'stop' : 'play'), h('span', null, ED.playing ? 'Parar' : 'Jogar'))
  b.title = ED.playing ? 'Parar (F5)' : 'Jogar a cena aberta (F5) — Shift+F5 começa pela cena inicial'
  $('#bPause').disabled = !ED.playing
  $('#bStop').disabled = !ED.playing
  $('#bPause').classList.toggle('on', !!(ED.game && ED.game.paused))
}
function playHere () {
  if (ED.playing) stop()
  const s = scene()
  if (!s) return
  let a
  if (s.mode === '3d') {
    const c = VIEW.cam3()
    a = { cena: s.id, x: c.t[0], y: c.t[1], z: c.t[2], ry: Math.round(c.yaw) }
  } else {
    const c = VIEW.cam2()
    a = { cena: s.id, x: c.x, y: c.y }
  }
  play(false, a)
}
async function play (fromStart, aqui) {
  if (OSSO.on) OSSO.exit()
  if (ED.playing) {
    stop()
    return
  }
  if (!ED.P) return
  CODE.commit()
  closePop()
  if (LS.get('clearOnPlay', true)) CONSOLE.clear()
  const sid = fromStart ? ED.P.start : ED.sceneId
  const sc = sceneById(sid) || scene()
  ED.playing = true
  document.body.classList.add('playing')
  logC(`▶ Jogando “${sc.name}”`, 'ok')
  const host = $('#playHost')
  host.innerHTML = ''
  host.classList.toggle('pip', ED.tab !== 'scene')
  ED.game = new R.Game(ED.P, {
    mount: host,
    assets: ED.A,
    scene: sc.id,
    aqui: aqui || null,
    debug: true,
    onLog: (m, k) => logC(m, k),
    trace: RUNE_TRACE.enabled ? RUNE_TRACE : null,
    onNode: (e, nid) => GRAPH.hot(e, nid),
    onScene: s => {
      logC(`Cena: ${s.name}`, 'info')
      ED.cenaJogo = s.id
      for (const r of document.querySelectorAll('#sceneList .row')) r.classList.toggle('jogo', r.dataset.cena === s.id)
    },
    onRestart: () => {
      stop()
      setTimeout(() => play(fromStart), 30)
    },
    onQuit: () => {
      stop()
      logC(T('O jogo pediu pra fechar. Na Rune isso só para o teste; no jogo exportado ele fecha de verdade.'), 'info')
    }
  })
  updPlay()
  try {
    await ED.game.start()
  } catch (err) {
    logC('Não deu pra começar: ' + err.message, 'erro')
    stop()
  }
}
function stop () {
  if (!ED.game) {
    ED.playing = false
    document.body.classList.remove('playing')
    updPlay()
    return
  }
  RUNE_TRACE.target(GRAPH.e && GRAPH.e.id)
  ED.game.stop()
  ED.game = null
  ED.playing = false
  document.body.classList.remove('playing')
  logC('■ Parou', 'info')
  GRAPH.cool()
  VIEW.dirty = true
  updPlay()
}
function pause () {
  if (!ED.game) return
  GRAPH.pauseTime = performance.now()
  ED.game.paused = !ED.game.paused
  logC(ED.game.paused ? '❚❚ Pausado' : '▶ Continuando', 'info')
  updPlay()
}

function topMenu (name, btn) {
  if (btn.classList.contains('on')) {
    closePop()
    return
  }
  const items = {
    projeto: () => [
      { label: 'Novo jogo 2D', icon: 'new', act: () => newProject('2d') },
      { label: 'Novo jogo 3D', icon: 'cube', act: () => newProject('3d') },
      { label: 'Abrir projeto…', icon: 'folder', kbd: 'Ctrl+O', act: () => openProjectDialog() },
      (HOST.on || window.showDirectoryPicker) ? { label: 'Abrir pasta de projeto…', sub: 'A pasta com o .rune, recursos/, cenas/ e codigo/', icon: 'folder', act: () => abrirPastaDialog() } : null,
      ED.pasta ? { label: 'Recarregar da pasta', sub: 'Pega o que mudou nos arquivos fora da Rune', icon: 'undo', act: () => recarregarPasta() } : null,
      { label: 'Importar projeto HTML…', sub: 'Traz um jogo ou app feito em HTML, CSS e JS', icon: 'import', act: () => IMPORT.start() },
      '-',
      { label: 'Salvar', icon: 'save', kbd: 'Ctrl+S', act: () => saveProject(false) },
      HOST.on ? { label: 'Backups automáticos…', icon: 'save', act: () => backupsDialog() } : null,
      { label: 'Salvar como…', icon: 'save', kbd: 'Ctrl+Shift+S', act: () => saveProject(true) },
      '-',
      { head: 'Exemplos' }
    ].concat(SAMPLES.map(s => ({ label: s.name, sub: s.desc, icon: s.mode === '3d' ? 'cube' : 'sprite', act: () => openSample(s.id) }))).concat(['-',
      { label: 'Configurações do jogo', icon: 'gear', act: () => {
        select(null)
        document.body.classList.add('show-right')
      } },
      { label: 'Tela inicial', icon: 'home', act: () => START.show() }]),
    editar: () => [
      { label: 'Desfazer', icon: 'undo', kbd: 'Ctrl+Z', disabled: !UNDO.st.length, act: undo },
      { label: 'Refazer', icon: 'redo', kbd: 'Ctrl+Y', disabled: !UNDO.re.length, act: redo },
      { label: 'Comandos…', sub: 'Procurar e fazer qualquer ação do editor', icon: 'search', kbd: 'Ctrl+K', act: () => PALETA.abrir() },
      '-',
      { label: 'Duplicar objeto', icon: 'copy', kbd: 'Ctrl+D', disabled: !selEnt(), act: dupEnt },
      { label: 'Apagar objeto', icon: 'trash', kbd: 'Del', disabled: !selEnt(), act: delEnt },
      '-',
      { label: 'Nova cena 2D', icon: 'scene', act: () => addScene('2d') },
      { label: 'Nova cena 3D', icon: 'cube', act: () => addScene('3d') }
    ],
    exportar: () => [
      { label: 'Jogo .exe pra Windows', sub: 'Um arquivo só, abre com dois cliques', icon: 'exe', act: () => exportEXE() },
      { label: 'Jogo pra Linux (.tar.gz)', sub: 'Um programa pro Linux, com atalho no menu', icon: 'exe', act: () => exportLinux() },
      { label: 'Jogo em HTML', sub: 'Um arquivo que roda em qualquer navegador', icon: 'html', act: () => exportHTML() },
      { label: 'Jogo pra web (.zip)', sub: 'index.html + pasta de recursos, pra itch.io ou um site', icon: 'export', act: () => exportWeb() },
      '-',
      { label: 'Modelo 3D (.glb)', sub: 'O selecionado ou a cena toda, pra Blender, Godot, Unreal e Unity', icon: 'model', disabled: !is3D(), act: () => GLB.salvar() },
      '-',
      { label: 'Arquivo do projeto (.rune)', sub: 'Pra continuar editando depois', icon: 'save', act: () => saveProject(true) }
    ],
    ajuda: () => [
      { label: 'Atalhos do teclado', icon: 'help', act: showKeys },
      { label: 'Benchmark da Rune', sub: 'Testa e dá uma nota de 0 a 100 neste computador', icon: 'check', act: () => BENCH.perguntar() },
      { label: T('Renderizador 3D…'), icon: 'gear', act: escolherRenderizador },
      { label: T('Perfil de desempenho 3D'), icon: 'check', act: () => BENCH.perf3D() },
      { label: 'Como funcionam as Runas', icon: 'rune', act: showRunasHelp },
      { label: 'JavaScript na Rune', icon: 'code', act: () => {
        if (selEnt()) setTab('code')
        else showJSHelp()
      } },
      '-',
      { label: I18N.lang === 'en' ? 'Idioma: Português' : 'Language: English', icon: 'sparkle', act: trocarIdioma },
      { label: 'Sobre a Rune Engine', icon: 'star', act: showAbout }
    ]
  }[name]()
  menu(btn, items, btn)
  btn.classList.add('on')
}
function showKeys () {
  const k = [
    ['F5', 'Jogar / parar'], ['Shift + G', 'Grade do chão no 3D (liga/desliga)'], ['Shift + F5', 'Jogar desde a cena inicial'], ['F6', 'Jogar daqui (o jogador começa onde a câmera do editor olha)'], ['Ctrl + S', 'Salvar'], ['Ctrl + O', 'Abrir projeto'], ['Ctrl + Z / Ctrl + Y', 'Desfazer / refazer'], ['Ctrl + D', 'Duplicar'], ['Delete', 'Apagar'], ['F2', 'Renomear objeto'],
    ['W  E  R', 'Mover, girar, escalar'], ['F', 'Focar no objeto'], ['Setas', 'Empurrar o objeto (Shift = 10x)'], ['Ctrl arrastando', 'Encaixar na grade'], ['Shift arrastando', 'Travar num eixo / girar de 15 em 15°'],
    ['Botão direito', 'Arrastar a vista (2D) / girar a vista (3D)'], ['Roda do mouse', 'Zoom'], ['Espaço ou botão direito (Runas)', 'Abrir a lista de runas'], ['Ctrl + C / Ctrl + V (Runas)', 'Copiar e colar runas']
  ]
  const body = h('div', { class: 'kv' })
  for (const [a, b] of k) body.append(h('kbd', null, a), h('span', null, b))
  modal({ title: 'Atalhos', body, acts: [{ label: 'Fechar', value: true, kind: 'pri' }] })
}
function showRunasHelp () {
  const body = h('div', { style: { display: 'grid', gap: '10px', color: 'var(--tx2)', lineHeight: '1.55' } },
    h('p', null, 'Runas são blocos que você liga com fios, no estilo dos Blueprints da Unreal. Cada objeto pode ter as suas.'),
    h('p', null, h('b', null, 'Eventos (vermelhos)'), ' começam tudo: “Ao Iniciar”, “A Cada Quadro”, “Ao Apertar Tecla”, “Ao Clicar”, “Ao Colidir”…'),
    h('p', null, h('b', null, 'Fios brancos'), ' dizem a ordem: o que acontece depois do quê. ', h('b', null, 'Fios coloridos'), ' levam valores: números (verde), textos (rosa), sim/não (vermelho), objetos (azul).'),
    h('p', null, 'Arraste de um pino pra outro pra ligar. Solte um fio no vazio pra escolher a próxima runa já ligada. Alt + clique num pino desliga ele.'),
    h('p', null, 'Durante o jogo, as runas que rodam piscam em amarelo. Bom pra achar onde a lógica travou.'))
  modal({ title: 'Como funcionam as Runas', body, wide: true, acts: [{ label: 'Entendi', value: true, kind: 'pri' }] })
}
function showJSHelp () {
  modal({ title: 'JavaScript na Rune', text: 'Selecione um objeto e abra a aba Código. Lá dá pra escrever funções como aoIniciar, aCadaQuadro e aoClicar, e usar o objeto rune (rune.achar, rune.tocar, rune.animar…). A lista completa fica do lado do editor.', acts: [{ label: 'Ok', value: true, kind: 'pri' }] })
}
function showAbout () {
  const body = h('div', { style: { display: 'grid', gap: '12px', justifyItems: 'center', textAlign: 'center' } },
    h('img', { src: LOGO128, alt: '', style: { width: '96px', height: '96px' } }),
    h('p', null, `Rune Engine ${R.VERSION}. Uma engine pequena pra jogos 2D e 3D, com Runas (programação visual), JavaScript, Ateliê de pixel art e exportação pra .exe e HTML.`),
    h('p', { class: 'hint' }, 'Os jogos exportados rodam sozinhos, sem internet.'))
  modal({ title: 'Sobre', body, acts: [{ label: 'Fechar', value: true, kind: 'pri' }] })
}

function splitters () {
  const root = document.documentElement
  const set = (k, v) => {
    root.style.setProperty(k, v + 'px')
    LS.set('size' + k, v)
  }
  for (const k of ['--lw', '--rw', '--dh']) {
    const v = LS.get('size' + k, null)
    if (v) root.style.setProperty(k, v + 'px')
  }
  const drag = (el, fn) => {
    el.addEventListener('pointerdown', ev => {
      ev.preventDefault()
      el.setPointerCapture(ev.pointerId)
      el.classList.add('drag')
      const mv = e2 => fn(e2)
      const up = () => {
        el.classList.remove('drag')
        el.removeEventListener('pointermove', mv)
        el.removeEventListener('pointerup', up)
        VIEW.size()
        GRAPH.lines()
      }
      el.addEventListener('pointermove', mv)
      el.addEventListener('pointerup', up)
    })
  }
  drag($('#s1'), ev => set('--lw', Math.max(170, Math.min(460, ev.clientX))))
  drag($('#s2'), ev => set('--rw', Math.max(240, Math.min(560, window.innerWidth - ev.clientX))))
  drag($('#s3'), ev => set('--dh', Math.max(90, Math.min(window.innerHeight - 220, window.innerHeight - ev.clientY))))
}

function keys (ev) {
  if (HOST.on && (ev.key === 'F5' || ((ev.ctrlKey || ev.metaKey) && /^[rp]$/i.test(ev.key)))) ev.preventDefault()
  if ($('#modalWrap').classList.contains('on') || PALETA.aberta) return
  const k = ev.key
  const lk = k.length === 1 ? k.toLowerCase() : k
  const mod = ev.ctrlKey || ev.metaKey
  const typing = isTyping(ev.target)
  if (!ED.P || $('#start').classList.contains('on')) {
    if (mod && lk === 'o') {
      ev.preventDefault()
      openProjectDialog()
    }
    return
  }
  if (k === 'F5' || (mod && k === 'Enter')) {
    ev.preventDefault()
    play(ev.shiftKey)
    return
  }
  if (k === 'F6') {
    ev.preventDefault()
    playHere()
    return
  }
  if (ED.playing) return
  if (mod && (lk === 'k' || (ev.shiftKey && lk === 'p'))) {
    ev.preventDefault()
    if (ED.tab === 'code') CODE.commit()
    PALETA.abrir()
    return
  }
  if (mod && lk === 's') {
    ev.preventDefault()
    if (ED.tab === 'atelie' && ATELIE.dirty) ATELIE.save()
    else saveProject(ev.shiftKey)
    return
  }
  if (mod && lk === 'o') {
    ev.preventDefault()
    openProjectDialog()
    return
  }
  if (ED.tab === 'code' && (typing || ev.target === document.body)) return
  if (mod && (lk === 'z' || lk === 'y')) {
    if (typing && ev.target.tagName === 'TEXTAREA') return
    ev.preventDefault()
    if (PAINT.on && ED.tab === 'scene') {
      PAINT.key(ev)
      return
    }
    if (MESHED.op) {
      MESHED.cancel()
      return
    }
    if (OSSO.op) {
      OSSO.cancel()
      return
    }
    if (ED.tab === 'atelie') {
      if (lk === 'y' || ev.shiftKey) ATELIE.redo()
      else ATELIE.undo()
      return
    }
    if (lk === 'y' || ev.shiftKey) redo()
    else undo()
    return
  }
  if (typing) return
  if (ED.tab === 'anim' && !mod) return
  if (ED.tab === 'ui') {
    if (!mod || lk === 'd') UIED.onKey(ev)
    return
  }
  if (ED.tab === 'scene' && VIEW.flyKey(ev, true)) {
    ev.preventDefault()
    return
  }
  if (ED.tab === 'scene' && PAINT.on && PAINT.key(ev)) {
    ev.preventDefault()
    return
  }
  if (ED.tab === 'scene' && TERR.on && TERR.key(ev)) {
    ev.preventDefault()
    return
  }
  if (ED.tab === 'scene' && SCULPT.on && SCULPT.key(ev)) {
    ev.preventDefault()
    return
  }
  if (ED.tab === 'scene' && MESHED.on && MESHED.key(ev)) {
    ev.preventDefault()
    return
  }
  if (ED.tab === 'scene' && OSSO.on && OSSO.key(ev)) {
    ev.preventDefault()
    return
  }
  if (ED.tab === 'scene' && !mod && lk === 'k' && !OSSO.on && OSSO.can(selEnt())) {
    ev.preventDefault()
    OSSO.enter(selEnt())
    return
  }
  if (ED.tab === 'scene' && !mod && (lk === 'b' || lk === 'p') && !TERR.on && TERR.eh(selEnt())) {
    ev.preventDefault()
    TERR.enter(selEnt(), lk === 'b' ? 'relevo' : 'pintar')
    return
  }
  if (ED.tab === 'scene' && !mod && lk === 'b' && !SCULPT.on && !PAINT.on && MESHED.can(selEnt())) {
    ev.preventDefault()
    SCULPT.enter(selEnt())
    return
  }
  if (ED.tab === 'scene' && !mod && lk === 'p' && !PAINT.on && MESHED.can(selEnt())) {
    ev.preventDefault()
    PAINT.enter(selEnt())
    return
  }
  if (ED.tab === 'scene' && k === 'Tab' && !mod && MESHED.can(selEnt())) {
    ev.preventDefault()
    MESHED.enter(selEnt())
    return
  }
  if (ED.tab === 'runas') {
    GRAPH.key(ev)
    return
  }
  if (ED.tab === 'atelie') {
    ATELIE.key(ev)
    return
  }
  if (ED.tab !== 'scene') return
  if (k === 'Delete' || k === 'Backspace') {
    ev.preventDefault()
    delVarios()
  } else if (mod && lk === 'd') {
    ev.preventDefault()
    dupVarios()
  } else if (mod && lk === 'g') {
    ev.preventDefault()
    if (ev.shiftKey) GRUPO.desagrupar()
    else GRUPO.agrupar()
  } else if (mod && lk === 'a') {
    ev.preventDefault()
    SEL.todos()
  } else if (k === 'F2') {
    ev.preventDefault()
    renameSel()
  } else if (!mod && (lk === 'w' || lk === 'v')) VIEW.setTool('move')
  else if (!mod && lk === 'e') VIEW.setTool('rotate')
  else if (!mod && lk === 'r') VIEW.setTool('scale')
  else if (!mod && lk === 't') VIEW.setTool('text')
  else if (!mod && lk === 'h') VIEW.setTool('hitbox')
  else if (!mod && lk === 'f') VIEW.focus()
  else if (!mod && lk === 'g' && ev.shiftKey && scene() && scene().mode === '3d') VIEW.trocarGrade()
  else if (!mod && lk === 'g') {
    VIEW.snap = !VIEW.snap
    const b = $('#bSnap')
    if (b) b.classList.toggle('on', VIEW.snap)
  } else if (!mod && lk === 'l' && selEnt()) toggleSolid(selEnt())
  else if (!mod && (k === '0' || ev.code === 'Numpad0')) VIEW.camView()
  else if (!mod && (k === '?' || (ev.shiftKey && ev.code === 'Slash'))) shortcutsHelp()
  else if (!mod && lk === 'a' && ev.shiftKey) {
    ev.preventDefault()
    const r = $('#c2').getBoundingClientRect()
    menu({ x: r.left + r.width / 2 - 110, y: r.top + 60 }, [{ head: 'Criar' }].concat(addEntItems(null)))
  } else if (k === 'Escape') {
    if (VIEW.tool === 'text' || VIEW.tool === 'hitbox') VIEW.setTool('move')
    else select(null)
  }
  else if (k.startsWith('Arrow') && selEnt()) {
    ev.preventDefault()
    const st = ev.shiftKey ? 10 : 1
    VIEW.nudge(k === 'ArrowLeft' ? -st : k === 'ArrowRight' ? st : 0, k === 'ArrowUp' ? -st : k === 'ArrowDown' ? st : 0)
  }
}

function normalize (P) {
  if (!P || P.format !== 'rune' || !Array.isArray(P.scenes)) throw new Error('Esse arquivo não é um projeto da Rune.')
  P.version = P.version || 1
  P.id = P.id || R.uid('p')
  P.name = P.name || 'Meu Jogo'
  P.w = Number(P.w) || 1280
  P.h = Number(P.h) || 720
  P.assets = Array.isArray(P.assets) ? P.assets : []
  P.globals = Array.isArray(P.globals) ? P.globals : []
  P.huds = Array.isArray(P.huds) ? P.huds : []
  for (const hd of P.huds) {
    hd.itens = Array.isArray(hd.itens) ? hd.itens : []
    if (hd.cenas !== 'todas' && !Array.isArray(hd.cenas)) hd.cenas = []
    hd.teste = hd.teste && typeof hd.teste === 'object' ? hd.teste : {}
  }
  P.modules = Array.isArray(P.modules) ? P.modules : []
  for (const m of P.modules) m.id = m.id || R.uid('m')
  P.css = P.css || ''
  P.webfonts = P.webfonts || ''
  P.expand = !!P.expand
  P.responsivo = !!P.responsivo
  if (!Array.isArray(P.estilos)) P.estilos = []
  for (const sc of P.scenes || []) {
    if (sc.mode !== '3d') continue
    const sun = sc.sun || (sc.sun = { color: '#fff1dc', power: 1, yaw: 35, pitch: 55 })
    const pw = sun.power === undefined ? 1 : sun.power
    if (pw > 0 && !sc.ents.some(e => e.c && e.c.light && e.c.light.tipo === 'sol')) {
      const e = R.newEntity('Sol', '3d')
      Object.assign(e, { x: -3, y: 8, z: 4, rx: -(sun.pitch === undefined ? 55 : sun.pitch), ry: sun.yaw === undefined ? 35 : sun.yaw })
      e.c.light = Object.assign(R.newComp('light'), { tipo: 'sol', color: sun.color || '#fff1dc', power: pw })
      sc.ents.push(e)
      sun.power = 0
    }
  }
  P.html = P.html || ''
  if (!P.scenes.length) P.scenes.push(R.newScene('Cena 1', '2d'))
  for (const s of P.scenes) {
    s.id = s.id || R.uid('s')
    s.ents = Array.isArray(s.ents) ? s.ents : []
    for (const e of s.ents) {
      e.id = e.id || R.uid('e')
      e.c = e.c || {}
      if (e.c.runas) {
        e.c.runas.nodes = e.c.runas.nodes || []
        e.c.runas.links = e.c.runas.links || []
        e.c.runas.vars = e.c.runas.vars || []
      }
    }
  }
  if (!P.scenes.find(s => s.id === P.start)) P.start = P.scenes[0].id
  return P
}
async function openProject (P, o) {
  const opt = o || {}
  stop()
  P = normalize(P)
  ED.P = P
  ED.A = new R.Assets()
  const wait = ED.A.load(P.assets)
  R.webfonts(P.webfonts)
  assetsChanged()
  ED.sceneId = P.start
  ED.sel = null
  ED.handle = opt.handle || null
  ED.disk = opt.disk || null
  ED.pasta = opt.pasta || null
  ED.dirty = !!opt.dirty
  document.body.classList.toggle('dirty', ED.dirty)
  resetUndo()
  VIEW.cams2 = {}
  VIEW.cams3 = {}
  if (VIEW.r3) {
    for (const k of Object.keys(VIEW.r3.texs)) VIEW.r3.forget(k.split(':')[0])
  }
  GRAPH.reset()
  CODE.reset()
  ATELIE.reset()
  await wait
  $('#projName').value = P.name
  START.hide()
  setTab('scene')
  refresh('all')
  VIEW.size()
  VIEW.home()
  setSaveState(opt.dirty ? 'Alterado' : opt.handle || opt.disk || opt.pasta ? 'Salvo' : opt.fresh ? 'Novo' : 'Aberto')
  autosave()
  hostRegistrarProjeto()
  if (P.cs16 && P.cs16.pedir && !P.cs16.montado && typeof GOLDSRC !== 'undefined') setTimeout(() => GOLDSRC.pedir(), 350)
}
async function escolherRenderizador () {
  const atual = R.R3D.opc.backend
  const opcoes = [['auto', T('Automático')], ['webgpu', 'WebGPU'], ['webgl2', 'WebGL2']]
  const sel = h('select', { 'aria-label': T('Renderizador 3D…') }, opcoes.map(([k, v]) => h('option', { value: k }, v)))
  sel.value = atual
  const ok = await modal({
    title: T('Renderizador 3D…'),
    text: T('WebGPU é experimental. Cenas com recursos avançados continuam usando WebGL2.'),
    body: sel,
    acts: [{ label: T('Cancelar'), value: false }, { label: T('Aplicar'), value: true, kind: 'pri' }]
  })
  if (!ok) return
  R.R3D.opc.backend = LS.set('renderizador-3d', sel.value) || sel.value
  VIEW.dirty = true
  if (sel.value === 'webgpu' && !await RUNE_WEBGPU.iniciar()) toast(T('WebGPU indisponível. A Rune vai usar WebGL2.'), 'info', 6000)
}
async function trocarIdioma () {
  const novo = I18N.lang === 'en' ? 'pt' : 'en'
  try {
    if (ED.P) {
      CODE.commit()
      await autosave(true)
      sessionStorage.setItem('rune.reabrir', JSON.stringify({ disk: ED.disk || null, pasta: ED.pasta ? ED.pasta.tipo : null, manifesto: ED.pasta && ED.pasta.tipo === 'host' ? ED.pasta.caminho : null }))
      if (ED.pasta && ED.pasta.tipo === 'fs') await DB.set('reabrir-pasta', { dir: ED.pasta.dir, manifesto: ED.pasta.manifesto })
    }
  } catch (err) {
    ED.reabrir = false
  }
  I18N.set(novo)
}
async function brandClick () {
  if (!ED.P || $('#start').classList.contains('on') || $('#modalWrap').classList.contains('on')) return
  stop()
  if (ED.dirty) {
    const r = await modal({ title: 'Voltar pra tela inicial?', text: `O projeto “${ED.P.name}” tem mudanças que ainda não foram salvas em arquivo.`, acts: [{ label: 'Cancelar', value: null }, { label: 'Sair sem salvar', value: 'no', kind: 'danger' }, { label: 'Salvar e sair', value: 'yes', kind: 'pri' }] })
    if (!r) return
    if (r === 'yes' && !await saveProject(false)) return
  } else {
    const r = await modal({ title: 'Voltar pra tela inicial?', text: `Tudo salvo em “${ED.P.name}”.`, acts: [{ label: 'Cancelar', value: null }, { label: 'Voltar', value: 'yes', kind: 'pri' }] })
    if (!r) return
  }
  await START.show()
}
async function guardDirty () {
  if (!ED.P || !ED.dirty) return true
  const r = await modal({ title: 'Salvar antes?', text: `O projeto “${ED.P.name}” tem mudanças que ainda não foram salvas em arquivo. A cópia automática no navegador vai ser trocada pelo novo projeto.`, acts: [{ label: 'Cancelar', value: null }, { label: 'Não salvar', value: 'no', kind: 'danger' }, { label: 'Salvar', value: 'yes', kind: 'pri' }] })
  if (r === 'yes') return !!await saveProject(false)
  return r === 'no'
}
async function newProject (mode) {
  if (!await guardDirty()) return
  const P = R.newProject(mode === '3d' ? 'Meu Jogo 3D' : 'Meu Jogo', mode)
  await openProject(P, { fresh: true })
  toast(mode === '3d' ? 'Projeto 3D novo. Botão direito gira a vista.' : 'Projeto 2D novo. Use o + em Objetos pra começar.', 'ok')
}
async function openSample (id) {
  const s = SAMPLES.find(x => x.id === id)
  if (!s || !await guardDirty()) return
  const P = await s.build()
  await openProject(P, { fresh: true })
  toast(`Exemplo “${s.name}” aberto. Aperte F5 pra jogar.`, 'ok', 4500)
}

const HERO3D = {
  raf: 0,
  init (cv) {
    this.stop()
    let r = null
    try {
      r = new R.R3D.Renderer(cv, { alpha: true })
    } catch (err) {
      r = null
    }
    if (!r || !r.ok) return false
    this.r = r
    this.cv = cv
    const face = document.createElement('canvas')
    face.width = 512
    face.height = 512
    const fg = face.getContext('2d')
    const bg = fg.createLinearGradient(0, 0, 512, 512)
    bg.addColorStop(0, '#2a1450')
    bg.addColorStop(1, '#140a2c')
    fg.fillStyle = bg
    fg.fillRect(0, 0, 512, 512)
    fg.strokeStyle = '#7ef3ff55'
    fg.lineWidth = 10
    fg.strokeRect(14, 14, 484, 484)
    this.assets = { img: { logo: { frames: [face] } }, meta: {} }
    const logo = new Image()
    logo.onload = () => {
      fg.drawImage(logo, 56, 56, 400, 400)
      if (this.r) this.r.forget('logo')
    }
    const big = document.getElementById('res-logo512')
    logo.src = big ? big.textContent.trim() : LOGO128
    this.rot = { x: -20, y: 35, vx: 0, vy: 24 }
    this.cube = { id: 'cubo', x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sx: 2, sy: 2, sz: 2, c: { mesh: { shape: 'cube', color: '#ffffff', tex: 'logo', toon: true, outline: 0.035, glow: 0.1, alpha: 1 } } }
    this.l1 = { id: 'l1', x: 0, y: 0, z: 0, c: { light: { tipo: 'ponto', color: '#ff5fd2', power: 2.4, range: 9 } } }
    this.l2 = { id: 'l2', x: 0, y: 0, z: 0, c: { light: { tipo: 'ponto', color: '#5fe9ff', power: 2.2, range: 9 } } }
    this.sun = { id: 'sol', x: 0, y: 5, z: 5, rx: -35, ry: 25, c: { light: { tipo: 'sol', color: '#fff4e6', power: 0.6 } } }
    this.fx = { id: 'fx', x: 0, y: -1.3, z: 0, c: { particles: { preset: 'magia', on: true, qtd: 0.55, tam: 0.9, area: 3.2, vel: 1.2, c1: '#7ef3ff', c2: '#c86bff' } } }
    this.st = R.partState()
    this.scene = { bg: '#000000', ambient: '#3a2f5c', fog: 0, sun: { power: 0 } }
    this.drag = null
    cv.onpointerdown = ev => {
      cv.setPointerCapture(ev.pointerId)
      this.drag = { x: ev.clientX, y: ev.clientY, t: performance.now() }
      this.rot.vx = 0
      this.rot.vy = 0
      cv.classList.add('grab')
    }
    cv.onpointermove = ev => {
      const D = this.drag
      if (!D) return
      const now = performance.now()
      const dx = ev.clientX - D.x
      const dy = ev.clientY - D.y
      const dt = Math.max(8, now - D.t) / 1000
      this.rot.y += dx * 0.55
      this.rot.x = Math.max(-80, Math.min(80, this.rot.x + dy * 0.55))
      this.rot.vy = dx * 0.55 / dt
      this.rot.vx = dy * 0.55 / dt
      D.x = ev.clientX
      D.y = ev.clientY
      D.t = now
    }
    const up = () => {
      if (!this.drag) return
      if (performance.now() - this.drag.t > 90) {
        this.rot.vx = 0
        this.rot.vy = 0
      }
      this.drag = null
      cv.classList.remove('grab')
    }
    cv.onpointerup = up
    cv.onpointercancel = up
    cv.ondblclick = () => {
      this.st.burst += 60
      this.rot.vy += 720
    }
    let last = performance.now()
    const loop = t => {
      this.raf = requestAnimationFrame(loop)
      if (!cv.isConnected) {
        this.stop()
        return
      }
      if (document.hidden || !$('#start').classList.contains('on')) return
      const dt = Math.min(0.05, Math.max(0, (t - last) / 1000))
      last = t
      this.frame(dt, t / 1000)
    }
    this.raf = requestAnimationFrame(loop)
    return true
  },
  frame (dt, t) {
    const R0 = this.rot
    if (!this.drag) {
      R0.y += R0.vy * dt
      R0.x += R0.vx * dt
      const k = Math.pow(0.12, dt)
      R0.vx *= k
      R0.vy = 24 + (R0.vy - 24) * k
      R0.x += (-20 - R0.x) * Math.min(1, dt * 0.8)
    }
    this.cube.rx = R0.x
    this.cube.ry = R0.y
    this.cube.y = Math.sin(t * 1.3) * 0.08
    this.l1.x = Math.cos(t * 0.9) * 3.2
    this.l1.z = Math.sin(t * 0.9) * 3.2
    this.l1.y = 1.4 + Math.sin(t * 0.6) * 0.6
    this.l2.x = Math.cos(t * 0.9 + Math.PI) * 3.2
    this.l2.z = Math.sin(t * 0.9 + Math.PI) * 3.2
    this.l2.y = -0.8 + Math.cos(t * 0.7) * 0.5
    R.partStep(this.fx, this.st, dt, true, t)
    const cv = this.cv
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const w = Math.round(cv.clientWidth * dpr)
    const hh = Math.round(cv.clientHeight * dpr)
    if (w > 0 && (cv.width !== w || cv.height !== hh)) {
      cv.width = w
      cv.height = hh
    }
    this.r.render({ scene: this.scene, cam: { eye: [0, 0.7, 6.4], target: [0, 0, 0], fov: 40 }, ents: [this.sun, this.l1, this.l2, this.cube, this.fx], assets: this.assets, transparent: true, time: t, look: R.partLook, parts: [[this.fx, this.st]], ink: '#0a0614' })
  },
  stop () {
    if (this.raf) cancelAnimationFrame(this.raf)
    this.raf = 0
    if (this.r && this.r.gl) {
      const ext = this.r.gl.getExtension('WEBGL_lose_context')
      if (ext) ext.loseContext()
    }
    this.r = null
  }
}

async function thumb3D (s, cv) {
  const off = document.createElement('canvas')
  off.width = cv.width
  off.height = cv.height
  let r = null
  try {
    r = new R.R3D.Renderer(off)
  } catch (err) {
    return
  }
  if (!r.ok) return
  try {
    const P = await s.build()
    const sc = P.scenes.find(x => x.id === P.start) || P.scenes[0]
    const ents = sc.ents.filter(e => e.layer !== 'ui' && e.active !== false)
    const gem = sc.ents.find(e => e.tag === 'gema' && e.active === false)
    if (gem) {
      for (const [x, z] of [[-6, -6], [6, -6], [-6, 5], [6, 5], [0, 7.5]]) ents.push(Object.assign(R.clone(gem), { id: R.uid('e'), active: true, x, z }))
    }
    const parts = ents.filter(e => e.c.particles).map(e => [e, R.partState()])
    for (const i of Array.from({ length: 70 }, (x, j) => j)) {
      for (const [e, st] of parts) R.partStep(e, st, 0.05, true, i * 0.05)
    }
    const v = s.view || { eye: [12, 8, 16], target: [0, 1.5, 0], fov: 50 }
    r.render({ scene: sc, cam: { eye: v.eye, target: v.target, fov: v.fov }, ents, assets: { img: {}, meta: {}, model: {} }, time: 3.5, look: R.partLook, parts })
    const g = cv.getContext('2d')
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.drawImage(off, 0, 0)
  } catch (err) {
    console.warn(err)
  }
  const ext = r.gl.getExtension('WEBGL_lose_context')
  if (ext) ext.loseContext()
}

function sampleCard (o) {
  const W = 480
  const H = 280
  const cv = h('canvas', { width: W * 2, height: H * 2 })
  const g = cv.getContext('2d')
  g.scale(2, 2)
  const card = h('button', { class: 'sample', onclick: o.open }, h('div', { class: 'art' }, cv, h('span', { class: 'badge' }, o.badge), h('span', { class: 'play' }, ic('play'))), h('div', { class: 'txt' }, h('b', null, o.name), h('small', null, o.desc)))
  if (o.img) {
    const im = new Image()
    im.onload = () => {
      g.drawImage(im, 0, 0, W, H)
    }
    im.src = o.img
  } else if (o.draw) {
    try {
      const p = o.draw(g, W, H)
      if (p && p.catch) p.catch(() => {})
    } catch (err) {
      g.fillStyle = '#1b1530'
      g.fillRect(0, 0, W, H)
    }
  }
  return { card, cv }
}

const START = {
  async show () {
    stop()
    const el = $('#start')
    el.innerHTML = ''
    const auto = await DB.get('autosave').catch(() => null)
    const inner = h('div', { class: 'st-in' })
    const cubeCv = h('canvas', { class: 'st-cube', title: T('Arraste pra girar · dois cliques pra soltar faíscas') })
    const cubeBox = h('div', { class: 'st-cubebox' }, cubeCv, h('div', { class: 'st-cubehint' }, T('arraste pra girar')))
    const card = (icon, title, sub, fn, pri) => h('button', { class: 'st-card' + (pri ? ' pri' : ''), onclick: fn }, h('span', { class: 'ico' }, ic(icon)), h('b', null, title), h('small', null, sub))
    const acts = h('div', { class: 'st-acts' })
    acts.append(card('new', 'Novo jogo 2D', 'Plataforma, puzzle, cartas, pixel art…', () => newProject('2d'), !auto))
    acts.append(card('cube', 'Novo jogo 3D', 'Luzes, fogo, partículas e modelos', () => newProject('3d')))
    acts.append(card('folder', 'Abrir projeto', HOST.on ? T('Um arquivo .rune') : 'Um arquivo .rune ou a pasta de um projeto', () => openProjectDialog()))
    if (HOST.on) acts.append(card('folder', T('Abrir pasta de projeto…'), T('A pasta com o .rune, recursos/, cenas/ e codigo/'), () => abrirPastaDialog()))
    acts.append(card('import', 'Importar HTML', 'Um jogo ou app feito em HTML, CSS e JS', () => IMPORT.start()))
    const head = h('div', { class: 'st-head' },
      h('h1', null, 'Rune ', h('span', null, 'Engine'), h('span', { class: 'st-ver' }, 'v' + R.VERSION)),
      h('p', null, 'Faça jogos 2D e 3D. Programe ligando Runas, no estilo dos Blueprints, ou escreva JavaScript. Desenhe sprites no Ateliê, importe fontes, sons e modelos, e exporte o jogo pronto pra Windows, Linux ou web.'),
      acts)
    inner.append(h('div', { class: 'st-hero' }, cubeBox, head))
    if (ED.framed && !ED.file) inner.append(h('div', { class: 'notice' }, h('span', null, h('b', null, 'Você está na prévia online. '), 'Dá pra criar e jogar à vontade, e o projeto fica guardado neste navegador. Salvar arquivos e exportar .exe funcionam no RuneEngine.exe.')))
    if (auto && auto.json) {
      const when = new Date(auto.t)
      const loc = I18N.lang === 'en' ? 'en-US' : 'pt-BR'
      inner.append(h('button', { class: 'st-cont', onclick: async () => {
        try {
          const P = JSON.parse(auto.json)
          if (auto.av !== undefined) {
            const as = await DB.get('autosave-assets').catch(() => null)
            P.assets = as && as.list ? as.list : []
          }
          await openProject(P, { dirty: true })
        } catch (err) {
          toast('A cópia automática estava estragada.', 'err')
        }
      } }, h('span', { class: 'ico' }, ic('play')), h('span', { class: 'tx' }, h('small', null, T('Continuar de onde parou')), h('b', null, auto.name)), h('span', { class: 'when' }, `${when.toLocaleDateString(loc)} · ${when.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' })}`)))
    }
    if (HOST.on) {
      const lista = h('ul', { class: 'st-recentes' })
      const reabrir = h('input', { type: 'checkbox', checked: LS.get('reabrir-ultimo', false), onchange: ev => LS.set('reabrir-ultimo', ev.target.checked) })
      const atualizar = h('input', { type: 'checkbox', checked: LS.get('procurar-atualizacoes', true), onchange: ev => {
        LS.set('procurar-atualizacoes', ev.target.checked)
        hostChecarAtualizacao()
      } })
      inner.append(h('section', { class: 'st-recente-sec' }, h('h2', { class: 'st-h' }, T('Recentes')), lista, h('label', null, reabrir, T('Abrir o último projeto ao iniciar')), h('label', null, atualizar, T('Procurar atualizações'))))
      this.recentes(lista)
    }
    const sm = h('div', { class: 'st-samples' })
    const jobs = []
    for (const s of SAMPLES) {
      const c = sampleCard({ name: s.name, desc: s.desc, badge: s.mode === '3d' ? '3D' : '2D', draw: (g, w, hh) => s.thumb(g, w, hh), open: () => openSample(s.id) })
      sm.append(c.card)
      if (s.mode === '3d') jobs.push(() => thumb3D(s, c.cv))
    }
    inner.append(h('div', null, h('h2', { class: 'st-h' }, 'Exemplos pra abrir e mexer'), sm))
    inner.append(h('div', { class: 'st-foot' }, h('span', null, h('b', null, 'F5'), ' joga a cena'), h('span', null, h('b', null, 'Runas'), ' = programação visual'), h('span', null, h('b', null, 'Código'), ' = JavaScript'), h('span', null, h('b', null, 'Ateliê'), ' = pixel art e animação'), h('span', null, h('b', null, 'Exportar'), ' = .exe ou HTML'), h('button', { class: 'bsm', style: { marginLeft: 'auto' }, onclick: trocarIdioma, translate: 'no' }, ic('sparkle'), I18N.lang === 'en' ? 'Português' : 'English')))
    if (ED.P) inner.append(h('div', null, h('button', { class: 'bsm', onclick: () => this.hide() }, ic('x'), `Voltar pra “${ED.P.name}”`)))
    el.append(h('div', { class: 'st-glow' }), inner)
    let volta = null
    try {
      volta = JSON.parse(sessionStorage.getItem('rune.reabrir') || 'null')
      sessionStorage.removeItem('rune.reabrir')
    } catch (err) {
      volta = null
    }
    if (volta && auto && auto.json) {
      try {
        const P = JSON.parse(auto.json)
        if (auto.av !== undefined) {
          const as = await DB.get('autosave-assets').catch(() => null)
          P.assets = as && as.list ? as.list : []
        }
        let pasta = null
        if (volta.pasta === 'host' && volta.manifesto) pasta = new PastaHost(volta.manifesto)
        if (volta.pasta === 'fs') {
          const rp = await DB.get('reabrir-pasta').catch(() => null)
          if (rp && rp.dir) pasta = new PastaFS(rp.dir, rp.manifesto)
        }
        await openProject(P, { dirty: !volta.disk && !pasta, disk: volta.disk || null, pasta })
      } catch (err) {
        toast('A cópia automática estava estragada.', 'err')
      }
    }
    el.classList.add('on')
    if (!HERO3D.init(cubeCv)) {
      cubeBox.classList.add('flat')
      cubeBox.prepend(h('img', { src: LOGO128, alt: 'Rune Engine' }))
    }
    if (HOST.on) this.installed(sm)
    setTimeout(async () => {
      for (const j of jobs) await j()
    }, 60)
  },
  async recentes (lista) {
    try {
      const itens = await hostRecentes()
      const loc = I18N.lang === 'en' ? 'en-US' : 'pt-BR'
      const tempo = new Intl.RelativeTimeFormat(loc, { numeric: 'auto' })
      lista.replaceChildren(...itens.map(item => {
        const dias = Math.max(0, Math.floor((Date.now() - Date.parse(item.data)) / 86400000))
        const pasta = item.caminho.slice(0, Math.max(item.caminho.lastIndexOf('/'), item.caminho.lastIndexOf('\\')) + 1)
        const abrir = h('button', { class: 'st-recente-abrir', disabled: item.faltando || false, onclick: () => hostAbrirRecente(item.caminho) }, h('b', null, item.nome), h('small', { title: pasta }, pasta))
        const tirar = h('button', { class: 'bsm', title: T('Tirar dos recentes'), 'aria-label': T('Tirar dos recentes'), onclick: async () => {
          try {
            await hostRecentes('/tirar', { caminho: item.caminho })
            await this.recentes(lista)
          } catch (err) {
            toast(err.message, 'err', 6000)
          }
        } }, ic('x'))
        return h('li', null, abrir, h('small', null, item.faltando ? T('Arquivo não encontrado') : tempo.format(-dias, 'day')), tirar)
      }))
    } catch (err) {
      lista.replaceChildren(h('li', null, T('Não deu pra carregar os recentes.')))
    }
  },
  async installed (sm) {
    let list = []
    try {
      const r = await hostFetch('/rune/exemplos')
      if (r.ok) list = await r.json()
    } catch (err) {
      list = []
    }
    const known = {
      'All-Hail-the-King.rune': ['All Hail the King', 'O jogo completo, refeito inteiro na Rune: reino, rei mal-humorado, estações e trilha sonora.', 'res-ahtk'],
      'Alma-de-Musgo.rune': ['Alma de Musgo', 'Jogo de teste no estilo Undertale: diálogos com escolhas, vozes e batalha de desviar.', 'res-alma'],
      'Operacao-Areia.rune': ['Operação Areia', 'Jogo de teste no estilo CS: tiro em primeira pessoa, mira, munição e inimigos.', 'res-areia'],
      'Cacador-de-Saque.rune': ['Caçador de Saque', 'Jogo de teste no estilo Borderlands: ondas de inimigos e armas que caem no chão.', 'res-saque'],
      'Monstrinhos.rune': ['Monstrinhos', 'Jogo de teste no estilo Pokémon DS: anda na grade, grama alta e batalha por turnos.', 'res-monstrinhos']
    }
    const norm = x => String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\.rune$/, '').replace(/[^a-z0-9]+/g, '')
    const builtin = new Set(SAMPLES.map(x => norm(x.name)))
    for (const f of (list || []).filter(x => !builtin.has(norm(x))).reverse()) {
      const k = known[f]
      const img = k ? document.getElementById(k[2]) : null
      const c = sampleCard({ name: k ? k[0] : f.replace(/\.rune$/i, '').replace(/[-_]+/g, ' '), desc: k ? T(k[1]) : T('Exemplo instalado junto com a Rune.'), badge: 'JOGO', img: img ? img.textContent.trim() : null, draw: img ? null : (g, w, hh) => new Promise(ok => {
        g.fillStyle = '#1b1530'
        g.fillRect(0, 0, w, hh)
        const lg = new Image()
        lg.onload = () => {
          g.drawImage(lg, w / 2 - 48, hh / 2 - 48, 96, 96)
          ok()
        }
        lg.onerror = ok
        lg.src = LOGO128
      }), open: async () => {
        if (!await guardDirty()) return
        try {
          const r = await hostFetch('/rune/exemplos?nome=' + encodeURIComponent(f))
          if (!r.ok) throw new Error(String(r.status))
          await openProject(await r.json(), { fresh: true })
          toast(T('Exemplo aberto. Aperte F5 pra jogar.'), 'ok', 4500)
        } catch (err) {
          toast(T('Não deu pra abrir esse exemplo.'), 'err')
        }
      } })
      sm.prepend(c.card)
    }
  },
  hide () {
    $('#start').classList.remove('on')
  }
}

function bindApp () {
  $('#brand').onclick = brandClick
  $('#brand').onkeydown = ev => {
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault()
      brandClick()
    }
  }
  $('#bPlay').onclick = ev => play(ev.shiftKey)
  $('#bCmd').append(ic('search'), h('span', null, T('Comandos')), h('kbd', null, 'Ctrl K'))
  $('#bCmd').onclick = () => PALETA.abrir()
  $('#bHere').append(ic('here'))
  $('#bHere').onclick = playHere
  $('#bPause').append(ic('pause'))
  $('#bPause').onclick = pause
  $('#bStop').append(ic('stop'))
  $('#bStop').onclick = stop
  $('#bAddScene').append(ic('plus'))
  $('#bAddScene').onclick = ev => menu(ev.currentTarget, [{ label: 'Nova cena 2D', icon: 'scene', act: () => addScene('2d') }, { label: 'Nova cena 3D', icon: 'cube', act: () => addScene('3d') }])
  $('#bAddEnt').append(ic('plus'))
  const busca = $('#entBusca')
  if (busca) {
    busca.placeholder = T('Procurar objeto (nome, etiqueta, tipo)')
    busca.oninput = () => {
      ED.filtroObj = busca.value
      renderHier()
    }
    busca.onkeydown = ev => {
      ev.stopPropagation()
      if (ev.key === 'Escape') {
        busca.value = ''
        ED.filtroObj = ''
        renderHier()
        busca.blur()
      } else if (ev.key === 'Enter') {
        const f = BUSCA.visiveis(scene())
        if (f && f.achou.size) SEL.definir(Array.from(f.achou))
      }
    }
  }
  $('#bAddEnt').onclick = ev => menu(ev.currentTarget, [{ head: is3D() ? 'Criar objeto 3D' : 'Criar objeto' }].concat(addEntItems()))
  $('#bLeft').append(ic('menu'))
  $('#bLeft').onclick = () => {
    document.body.classList.toggle('show-left')
    document.body.classList.remove('show-right')
  }
  $('#bRight').append(ic('side'))
  $('#bRight').onclick = () => {
    document.body.classList.toggle('show-right')
    document.body.classList.remove('show-left')
  }
  for (const b of $$('.mbtn')) b.onclick = () => topMenu(b.dataset.menu, b)
  for (const b of $$('#mainTabs .tab')) b.onclick = () => setTab(b.dataset.tab)
  for (const b of $$('#dockTabs .tab')) {
    b.onclick = () => {
      for (const x of $$('#dockTabs .tab')) x.classList.toggle('on', x === b)
      $('#dAssets').classList.toggle('on', b.dataset.dock === 'assets')
      $('#dConsole').classList.toggle('on', b.dataset.dock === 'console')
      if (b.dataset.dock === 'console') {
        CONSOLE.errs = 0
        CONSOLE.tab()
      }
    }
  }
  const pn = $('#projName')
  pn.oninput = () => {
    if (!ED.P) return
    mark('pname')
    ED.P.name = pn.value
    touch()
  }
  pn.onkeydown = ev => {
    if (ev.key === 'Enter') pn.blur()
  }
  document.addEventListener('keydown', keys)
  document.addEventListener('keyup', ev => VIEW.flyKey(ev, false))
  const app = $('#app')
  app.addEventListener('dragover', ev => {
    if (ev.dataTransfer.types.includes('Files')) {
      ev.preventDefault()
      $('#assetGrid').classList.add('dropzone')
    }
  })
  app.addEventListener('dragleave', ev => {
    if (!ev.relatedTarget || !app.contains(ev.relatedTarget)) $('#assetGrid').classList.remove('dropzone')
  })
  app.addEventListener('drop', ev => {
    $('#assetGrid').classList.remove('dropzone')
    if (ev.defaultPrevented || !ev.dataTransfer.files.length) return
    ev.preventDefault()
    importFiles(ev.dataTransfer.files)
  })
  $('#start').addEventListener('dragover', ev => ev.preventDefault())
  $('#start').addEventListener('drop', async ev => {
    ev.preventDefault()
    const its = Array.from(ev.dataTransfer.items || []).filter(it => it.kind === 'file' && it.getAsFileSystemHandle).map(it => it.getAsFileSystemHandle())
    const f = Array.from(ev.dataTransfer.files).find(x => kindOf(x.name) === 'project')
    const hds = (await Promise.all(its.map(pr => pr.catch(() => null)))).filter(Boolean)
    const dir = hds.find(x => x.kind === 'directory')
    if (dir && !f) {
      await PASTA.abrirPasta(dir)
      return
    }
    if (f) openProjectFile(f, hds.find(x => x.kind === 'file' && x.name === f.name) || null)
  })
  if (window.navigation && typeof window.navigation.addEventListener === 'function') {
    window.navigation.addEventListener('navigate', ev => {
      const url = ev.destination && ev.destination.url ? String(ev.destination.url) : ''
      if (!ev.cancelable || ev.hashChange || ev.downloadRequest) return
      if (!ED.playing && !/^about:/i.test(url)) return
      ev.preventDefault()
      if (ED.playing && ED.game) {
        if (ev.navigationType === 'reload') ED.game.restartGame()
        else ED.game.quitGame()
      }
    })
  }
  window.addEventListener('beforeunload', ev => {
    if (!ED.P) return
    if (ED.dirty) autosave()
    if (ED.dirty) {
      ev.preventDefault()
      ev.returnValue = ''
    }
  })
  document.addEventListener('pointerdown', ev => {
    if (window.innerWidth > 820) return
    if (!ev.target.closest('#left, #bLeft')) document.body.classList.remove('show-left')
    if (!ev.target.closest('#right, #bRight, .pop, #modalWrap')) document.body.classList.remove('show-right')
  })
  REFRESH.scenes = renderScenes
  REFRESH.hier = renderHier
  REFRESH.anim = () => {
    if (ED.tab === 'anim') ANIM.render()
  }
  REFRESH.insp = () => INSP.render()
  REFRESH.assets = () => ASSETS.render()
  REFRESH.tabs = renderTabs
  REFRESH.view = () => {
    VIEW.dirty = true
  }
  REFRESH.graph = () => {
    if (ED.tab === 'runas') GRAPH.load()
  }
  REFRESH.code = () => {
    if (ED.tab === 'code') CODE.load()
  }
  REFRESH.ui = () => {
    if (ED.tab === 'ui') UIED.load()
  }
}

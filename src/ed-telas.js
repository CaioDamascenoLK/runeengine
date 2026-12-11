const TELAS = {
  SSITD: [
    { name: 'Aviso', telas: ['#splash-screen'] },
    { name: 'Menu', telas: ['#menu-screen', '#continue-screen', '#diff-picker', '#bit-unlock-screen'], entrada: 'Game.returnToMenu()' },
    { name: 'Opções', telas: ['#options-screen'] },
    { name: 'Modo Dev', telas: ['#dev-screen'] },
    { name: 'Extras', telas: ['#extras-screen', '#lightbox'] },
    { name: 'Noite Personalizada', telas: ['#custom-screen'] },
    { name: 'Carregando', telas: ['#loading-screen', '#night-briefing'] },
    { name: 'Escritório 4B', telas: ['#game-layer'], entrada: "Game.launch({ mode: 'custom', night: 1, levels: NightConfig.levelsFor(1) })" },
    { name: 'Pausa', telas: ['#pause-screen'], sobre: true },
    { name: 'Fim de noite', telas: ['#night-concluded-screen', '#win-screen'] },
    { name: 'Game over', telas: ['#game-over-screen', '#jumpscare-screen'], sobre: true },
    { name: 'Finais e Créditos', telas: ['#escape-screen', '#normal-end-screen', '#credits-screen'] },
    { name: 'Hora Extra: Saguão', telas: ['#ot-screen.ot-lobby'] },
    { name: 'Hora Extra: Armário', telas: ['#ot-screen.ot-locker'] },
    { name: 'Hora Extra: Cartão do turno', telas: ['#ot-screen.ot-shiftcard'] },
    { name: 'Hora Extra: Turno', telas: ['#game-layer:has(> #ot-hud:not(.hidden))'], prio: 1 },
    { name: 'Hora Extra: Loja', telas: ['#ot-screen.ot-shop'] },
    { name: 'Hora Extra: Resumo', telas: ['#ot-screen.ot-summary'] },
    { name: 'BIS: Elenco', telas: ['#ot-screen.ot-cast'] },
    { name: 'BIS: Cortina', telas: ['#ot-screen.ot-curtain'] },
    { name: 'BIS: Tenda', telas: ['#ot-screen.ot-tent'] },
    { name: 'BIS: Final', telas: ['#ot-screen.ot-finale'] }
  ],
  usa (P) {
    return !!(P && P.scenes.some(s => (s.telas || []).length))
  },
  doc (P) {
    const tpl = document.createElement('template')
    tpl.innerHTML = String(P.html || '')
    return tpl.content
  },
  nomeDe (id) {
    const n = id.replace(/[-_](screen|tela|scr|page|pagina|view)$/i, '').replace(/[-_]+/g, ' ').trim()
    return n ? n[0].toUpperCase() + n.slice(1) : id
  },
  detectar (P) {
    const oc = P.telaOculta || 'hidden'
    const raiz = this.doc(P)
    const pais = new Map()
    for (const el of raiz.querySelectorAll('[id].' + CSS.escape(oc))) {
      const p = el.parentNode
      if (!pais.has(p)) pais.set(p, 0)
      pais.set(p, pais.get(p) + 1)
    }
    const top = Array.from(pais).filter(x => x[1] >= 2).sort((a, b) => b[1] - a[1])[0]
    const bons = top ? [top[0]] : []
    const out = []
    for (const p of bons) {
      const filhos = Array.from(p.children).filter(c => c.id)
      const escondidos = filhos.filter(c => c.classList.contains(oc))
      const classes = new Set()
      for (const c of escondidos) for (const k of c.classList) if (k !== oc) classes.add(k)
      for (const c of filhos) {
        const irma = c.classList.contains(oc) || Array.from(c.classList).some(k => classes.has(k))
        if (irma) out.push({ name: this.nomeDe(c.id), telas: ['#' + CSS.escape(c.id)] })
      }
    }
    return out
  },
  dividir (P, grupos) {
    const lista = grupos && grupos.length ? grupos : this.detectar(P)
    if (!lista.length) return []
    const raiz = this.doc(P)
    const existe = sel => {
      try {
        if (raiz.querySelector(sel)) return true
      } catch (err) {
        return false
      }
      const m = sel.match(/^#([\w-]+)/)
      return !!(m && raiz.getElementById(m[1]))
    }
    const velhas = P.scenes.filter(s => s.ents.some(e => !e.c.camera))
    const nomes = velhas.map(s => s.name)
    const novas = []
    for (const g of lista) {
      const telas = (g.telas || []).filter(existe)
      if (!telas.length) continue
      const s = R.newScene(uniqueName(g.name, nomes.concat(novas.map(x => x.name))), '2d')
      s.bg = '#000000'
      s.telas = telas
      if (g.prio) s.telaPrio = g.prio
      if (g.sobre) s.telaSobre = true
      if (g.entrada) s.entrada = g.entrada
      novas.push(s)
    }
    if (!novas.length) return []
    P.scenes = novas.concat(velhas)
    P.start = novas[0].id
    return novas
  },
  aplicar (box, sc) {
    if (!ED.P || !this.usa(ED.P) || !sc) return
    const oc = ED.P.telaOculta || 'hidden'
    const q = sel => {
      try {
        return Array.from(box.querySelectorAll(sel))
      } catch (err) {
        return []
      }
    }
    const meus = new Set(q((sc.telas || [])[0] || ''))
    if (!meus.size && !(sc.telas || []).length) return
    for (const o of ED.P.scenes) for (const sel of o.telas || []) for (const el of q(sel)) if (!meus.has(el)) el.classList.add(oc)
    for (const el of meus) el.classList.remove(oc)
  },
  rodarDividir () {
    if (!ED.P || !String(ED.P.html || '').trim()) {
      toast(T('Este projeto não tem página HTML pra dividir.'), 'err')
      return
    }
    mark()
    const novas = this.dividir(ED.P)
    if (!novas.length) {
      toast(T('Não achei telas que se escondem com a classe “hidden”. Escreva os seletores no Inspetor da cena.'), 'err', 6000)
      return
    }
    touch()
    openScene(novas[0].id)
    refresh('scenes', 'tabs', 'insp')
    toast(T('Página dividida em') + ' ' + novas.length + ' ' + T('cenas.'), 'ok')
  },
  secao (s) {
    const P = ED.P
    const b = []
    const ta = h('textarea', { class: 'ta', rows: Math.max(2, (s.telas || []).length + 1), spellcheck: 'false', placeholder: '#menu-screen' })
    ta.value = (s.telas || []).join('\n')
    ta.addEventListener('input', () => {
      mark('t:telas')
      const l = ta.value.split('\n').map(x => x.trim()).filter(Boolean)
      if (l.length) s.telas = l
      else delete s.telas
      touch()
      VIEW.htmlDirty = true
      VIEW.dirty = true
    })
    b.push(h('div', { class: 'f' }, h('label', null, T('Telas desta cena (seletores CSS, um por linha)')), ta))
    b.push(INSP.row(T('Prévia no editor'), INSP.asset(s, 'previa', 'image', () => {
      VIEW.htmlDirty = true
      VIEW.dirty = true
    })))
    if ((s.telas || []).length) {
      b.push(INSP.row(T('Prioridade'), INSP.num(s, 'telaPrio', { step: 1 })))
      b.push(INSP.row(T('Por cima das outras'), INSP.toggle(s, 'telaSobre', () => {})))
      const en = h('textarea', { class: 'ta', rows: 2, spellcheck: 'false', placeholder: T('opcional') })
      en.value = s.entrada || ''
      en.addEventListener('input', () => {
        mark('t:entrada')
        if (en.value.trim()) s.entrada = en.value
        else delete s.entrada
        touch()
      })
      b.push(h('div', { class: 'f' }, h('label', null, T('Código ao entrar por rune.cena ou pelo Jogar')), en))
    }
    if (s.mode === '3d') {
      const campo = (k, ph) => {
        const inp = h('input', { class: 'in', spellcheck: 'false', placeholder: ph })
        inp.value = s[k] || ''
        inp.addEventListener('input', () => {
          mark('t:' + k)
          if (inp.value.trim()) s[k] = inp.value.trim()
          else delete s[k]
          touch()
        })
        return inp
      }
      b.push(INSP.row(T('Desenhar o 3D dentro de'), campo('canvasEm', '#office-cam')))
      b.push(INSP.row(T('Antes do elemento'), campo('canvasAntes', '#props-layer')))
      b.push(INSP.row(T('Pixelado (divide a resolução)'), INSP.num(s, 'canvasPixel', { step: 1, min: 1, max: 8 })))
    }
    b.push(h('div', { class: 'hint' }, T('A página continua inteira no jogo. A cena muda sozinha quando o jogo mostra uma destas telas, e rune.cena("Nome") mostra as telas da cena e esconde as das outras. Com “Por cima”, a tela entra como camada sobre a cena atual (bom pra pausa). Numa cena 3D, “Desenhar o 3D dentro de” põe o 3D entre os elementos da página.')))
    if (!this.usa(P)) b.push(h('button', { class: 'bsm', onclick: () => this.rodarDividir() }, ic('scene'), h('span', null, T('Dividir a página em cenas'))))
    return INSP.sec('scene:telas', T('Telas da página'), 'ui', '#e0a030', b)
  }
}

CMD.def('cena.dividirPagina', {
  rotulo: 'Dividir a página em cenas',
  rodar: () => {
    if (!String(ED.P.html || '').trim()) throw new Error(T('Este projeto não tem página HTML pra dividir.'))
    const novas = TELAS.dividir(ED.P)
    if (!novas.length) throw new Error(T('Não achei telas que se escondem com a classe “hidden”.'))
    openScene(novas[0].id)
    refresh('scenes', 'tabs', 'insp')
    return novas.map(s => ({ id: s.id, nome: s.name, telas: s.telas }))
  }
})
CMD.def('cena.telas', {
  rotulo: 'Definir as telas de uma cena',
  params: [{ k: 'cena', t: 'cena', rot: 'Cena', op: () => ED.P.scenes.map(s => [s.name, s.name]) }, { k: 'telas', t: 'texto', rot: 'Seletores (separe com |)' }],
  rodar: a => {
    const l = String(a.telas || '').split(/\s*\|\s*|\n/).map(x => x.trim()).filter(Boolean)
    if (l.length) a.cena.telas = l
    else delete a.cena.telas
    VIEW.htmlDirty = true
    refresh('insp')
    return { cena: a.cena.name, telas: a.cena.telas || [] }
  }
})

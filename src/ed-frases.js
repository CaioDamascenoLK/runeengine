const FR = {
  pt: {
    ev: { ev_start: 'Quando começar', ev_tick: 'A cada quadro', ev_key: 'Quando apertar {key}', ev_keyup: 'Quando soltar {key}', ev_click: 'Quando clicarem neste objeto', ev_tap: 'Quando clicarem na tela', ev_collide: 'Quando encostar em algo com a etiqueta {tag}', ev_every: 'A cada {secs} segundos', ev_custom: 'Quando chegar o evento {name}', ev_pad: 'Quando apertar {btn} no controle', ev_padup: 'Quando soltar {btn} no controle', ev_acao: 'Quando clicarem na ação {name}' },
    st: {
      if: 'Se {cond}', seq: 'Fazer em sequência', loop: 'Repetir {n} vezes', wait: 'Esperar {s} segundos', once: 'Só na primeira vez', flip: 'Alternar entre dois caminhos', chance: 'Com {p}% de chance', call: 'Chamar o evento {name} em {target}', broadcast: 'Avisar todos: {name}',
      setpos: 'Colocar {o} em x {x}, y {y}', move: 'Mover {o} por x {dx}, y {dy}', rot: 'Girar {o} em {rz}°', setrot: 'Deixar {o} com rotação {rz}°', scale: 'Mudar a escala de {o} pra {sx} × {sy}', show: 'Deixar {o} visível: {v}', destroy: 'Destruir {o}', clone: 'Clonar {o} em x {x}, y {y}',
      setovar: 'Mudar a variável {name} de {o} pra {v}', settext: 'Escrever {s} em {o}', setcolor: 'Pintar {o} de {c}', setimg: 'Trocar a imagem de {o} por {img}', anim: 'Animação de {o}: tocar {play}, {fps} quadros/s', frame: 'Ir pro quadro {f} em {o}', flipx: 'Espelhar {o}: {v}', alpha: 'Deixar {o} com opacidade {a}',
      tween: 'Animar {prop} de {o} até {to} em {s}s, {ease}', tweenpos: 'Mover {o} suave até x {x}, y {y} em {s}s, {ease}', setvel: 'Velocidade de {o}: x {vx}, y {vy} ({axes})', push: 'Empurrar {o} com x {vx}, y {vy}',
      sound: 'Tocar o som {clip} (volume {vol})', music: 'Tocar a música {clip} (volume {vol})', stopsnd: 'Parar todos os sons', goto: 'Ir pra cena {scene}', layer_add: 'Pôr a cena {scene} por cima', layer_del: 'Tirar a cena {scene} de cima', restart: 'Reiniciar a cena', quitgame: 'Fechar o jogo', parts: 'Partículas de {o}: emitindo {on}, rajada de {n}', solid: 'Deixar {o} sólido: {v}', follow: 'Câmera seguir {o}', shake: 'Tremer a tela com força {p} por {s}s', bg: 'Mudar o fundo pra {c}', save: 'Salvar o jogo', load: 'Carregar o jogo',
      set: 'Definir {name} = {v}', add: 'Somar {v} em {name}', gset: 'Definir a global {name} = {v}', gadd: 'Somar {v} na global {name}', print: 'Imprimir {s}', js: 'Rodar JavaScript ({a}, {b}, {c})', callfn: 'Chamar a função {fn}({a}, {b}, {c})'
    },
    br: { if: { yes: 'então', no: 'senão' }, seq: { a: 'primeiro', b: 'depois', c: 'por último' }, loop: { body: 'em cada vez' }, flip: { a: 'na 1ª vez', b: 'na 2ª vez' }, chance: { yes: 'se der', no: 'se não der' }, tween: { done: 'quando terminar' }, tweenpos: { done: 'quando chegar' }, load: { ok: 'se tinha save', no: 'se não tinha' } },
    ex: {
      time: 'tempo de jogo', 'screen.w': 'largura da tela', 'screen.h': 'altura da tela', self: 'este objeto', find: 'o objeto {name}', 'exists.r': '{name} existe', 'exists.o': 'o objeto {name}', 'pos.x': 'x de {o}', 'pos.y': 'y de {o}', 'pos.z': 'z de {o}', dist: 'distância entre {a} e {b}', touching: '{a} encostando em {b}', name: 'nome de {o}', ovar: '{name} de {o}', ground: '{o} no chão', 'vel.vx': 'velocidade x de {o}', 'vel.vy': 'velocidade y de {o}', 'vel.vz': 'velocidade z de {o}',
      held: 'tecla {key} segurada', 'axis.x': 'direcional x', 'axis.y': 'direcional y', pad_held: 'botão {btn} segurado', 'pad_stick.x': 'analógico x', 'pad_stick.y': 'analógico y', 'mouse.x': 'mouse x', 'mouse.y': 'mouse y', 'mouse.down': 'mouse apertado', get: '{name}', gget: '{name}',
      m_num: '{v}', m_add: '{a} + {b}', m_sub: '{a} − {b}', m_mul: '{a} × {b}', m_div: '{a} ÷ {b}', m_mod: 'resto de {a} ÷ {b}', m_min: 'o menor entre {a} e {b}', m_max: 'o maior entre {a} e {b}', m_pow: '{a} elevado a {b}', m_rand: 'aleatório de {a} a {b}', m_round: '{v} arredondado', m_abs: '|{v}|', m_clamp: '{v} limitado entre {a} e {b}', m_lerp: 'entre {a} e {b} em {t}', m_sin: 'seno de {v}', m_cos: 'cosseno de {v}', cmp: '{a} {op} {b}', and: '{a} e {b}', or: '{a} ou {b}', not: 'não {a}', t_str: '{v}', t_join: '{a}{b}{c}', t_num: '{v} com {d} casas', t_time: 'relógio de {v}', jsx: 'JS: {code}',
      'ev_tick.dt': 'Δ tempo', 'ev_key.key': 'a tecla', 'ev_tap.x': 'x do clique', 'ev_tap.y': 'y do clique', 'ev_collide.other': 'o outro objeto', 'ev_pad.btn': 'o botão', 'ev_padup.btn': 'o botão', 'ev_acao.name': 'a ação', 'loop.idx': 'o número da vez', 'clone.n': 'o clone novo', 'add.r': 'o novo valor', 'gadd.r': 'o novo valor', 'js.r': 'o resultado do JS', 'callfn.r': 'o resultado de {fn}'
    },
    w: { este: 'este objeto', sim: 'sim', nao: 'não', acao: 'ação', cond: 'condição', evento: 'Evento', receitas: 'Receitas', frases: 'Frases', diagrama: 'Diagrama', soltas: 'Runas sem evento (não rodam até ligar num evento)', vazio: 'Nenhum evento ainda. Comece com “+ Evento” ou use uma receita pronta.', apagar: 'Apagar este passo', apagarEv: 'Apagar o evento e os passos dele', verDiag: 'Ver no diagrama', fixo: 'Trocar por um valor fixo', calc: 'Usar um valor calculado…', nada: 'nada ainda', escolha: 'Escolha', acoes: 'Ações', eventos: 'Eventos', valores: 'Valores', ouvir: 'Ouvir' },
    rec: [
      ['andar', 'Andar com as setas', 'Setas, WASD ou controle movem o objeto.'],
      ['pular', 'Pular com Espaço', 'Precisa de Física dinâmica. Só pula no chão.'],
      ['coletar', 'Coletar moedas', 'Ao encostar em algo com a etiqueta “moeda”: soma 1 em pontos e some com a moeda.'],
      ['placar', 'Placar na tela', 'Num objeto com Texto: mostra “Pontos: …” todo quadro.'],
      ['mouse', 'Seguir o mouse', 'O objeto vai pra onde o mouse está.'],
      ['girar', 'Girar sem parar', 'Gira 90° por segundo.'],
      ['piscar', 'Piscar ao clicar', 'Some um pouco e volta quando clicam nele.']
    ]
  },
  en: {
    ev: { ev_start: 'When it starts', ev_tick: 'Every frame', ev_key: 'When {key} is pressed', ev_keyup: 'When {key} is released', ev_click: 'When this object is clicked', ev_tap: 'When the screen is clicked', ev_collide: 'When it touches something tagged {tag}', ev_every: 'Every {secs} seconds', ev_custom: 'When the event {name} arrives', ev_pad: 'When {btn} is pressed on the gamepad', ev_padup: 'When {btn} is released on the gamepad', ev_acao: 'When the action {name} is clicked' },
    st: {
      if: 'If {cond}', seq: 'Do in sequence', loop: 'Repeat {n} times', wait: 'Wait {s} seconds', once: 'Only the first time', flip: 'Alternate between two paths', chance: 'With {p}% chance', call: 'Call the event {name} on {target}', broadcast: 'Tell everyone: {name}',
      setpos: 'Put {o} at x {x}, y {y}', move: 'Move {o} by x {dx}, y {dy}', rot: 'Turn {o} by {rz}°', setrot: 'Set {o} rotation to {rz}°', scale: 'Scale {o} to {sx} × {sy}', show: 'Make {o} visible: {v}', destroy: 'Destroy {o}', clone: 'Clone {o} at x {x}, y {y}',
      setovar: 'Set variable {name} of {o} to {v}', settext: 'Write {s} on {o}', setcolor: 'Paint {o} {c}', setimg: 'Change {o} image to {img}', anim: '{o} animation: play {play}, {fps} frames/s', frame: 'Go to frame {f} on {o}', flipx: 'Flip {o}: {v}', alpha: 'Set {o} opacity to {a}',
      tween: 'Animate {prop} of {o} to {to} in {s}s, {ease}', tweenpos: 'Glide {o} to x {x}, y {y} in {s}s, {ease}', setvel: '{o} velocity: x {vx}, y {vy} ({axes})', push: 'Push {o} by x {vx}, y {vy}',
      sound: 'Play sound {clip} (volume {vol})', music: 'Play music {clip} (volume {vol})', stopsnd: 'Stop every sound', goto: 'Go to scene {scene}', layer_add: 'Put scene {scene} on top', layer_del: 'Remove scene {scene} from the top', restart: 'Restart the scene', quitgame: 'Quit the game', parts: 'Particles on {o}: emitting {on}, burst of {n}', solid: 'Make {o} solid: {v}', follow: 'Camera follows {o}', shake: 'Shake the screen with strength {p} for {s}s', bg: 'Change the background to {c}', save: 'Save the game', load: 'Load the game',
      set: 'Set {name} = {v}', add: 'Add {v} to {name}', gset: 'Set global {name} = {v}', gadd: 'Add {v} to global {name}', print: 'Print {s}', js: 'Run JavaScript ({a}, {b}, {c})', callfn: 'Call function {fn}({a}, {b}, {c})'
    },
    br: { if: { yes: 'then', no: 'otherwise' }, seq: { a: 'first', b: 'then', c: 'last' }, loop: { body: 'each time' }, flip: { a: '1st time', b: '2nd time' }, chance: { yes: 'if it hits', no: 'if it misses' }, tween: { done: 'when done' }, tweenpos: { done: 'on arrival' }, load: { ok: 'if there was a save', no: 'if there wasn’t' } },
    ex: {
      time: 'game time', 'screen.w': 'screen width', 'screen.h': 'screen height', self: 'this object', find: 'the object {name}', 'exists.r': '{name} exists', 'exists.o': 'the object {name}', 'pos.x': 'x of {o}', 'pos.y': 'y of {o}', 'pos.z': 'z of {o}', dist: 'distance between {a} and {b}', touching: '{a} touching {b}', name: 'name of {o}', ovar: '{name} of {o}', ground: '{o} on the ground', 'vel.vx': 'x velocity of {o}', 'vel.vy': 'y velocity of {o}', 'vel.vz': 'z velocity of {o}',
      held: 'key {key} held', 'axis.x': 'direction x', 'axis.y': 'direction y', pad_held: 'button {btn} held', 'pad_stick.x': 'stick x', 'pad_stick.y': 'stick y', 'mouse.x': 'mouse x', 'mouse.y': 'mouse y', 'mouse.down': 'mouse pressed', get: '{name}', gget: '{name}',
      m_num: '{v}', m_add: '{a} + {b}', m_sub: '{a} − {b}', m_mul: '{a} × {b}', m_div: '{a} ÷ {b}', m_mod: 'remainder of {a} ÷ {b}', m_min: 'the smaller of {a} and {b}', m_max: 'the larger of {a} and {b}', m_pow: '{a} to the power {b}', m_rand: 'random from {a} to {b}', m_round: '{v} rounded', m_abs: '|{v}|', m_clamp: '{v} clamped between {a} and {b}', m_lerp: 'between {a} and {b} at {t}', m_sin: 'sine of {v}', m_cos: 'cosine of {v}', cmp: '{a} {op} {b}', and: '{a} and {b}', or: '{a} or {b}', not: 'not {a}', t_str: '{v}', t_join: '{a}{b}{c}', t_num: '{v} with {d} decimals', t_time: 'clock of {v}', jsx: 'JS: {code}',
      'ev_tick.dt': 'Δ time', 'ev_key.key': 'the key', 'ev_tap.x': 'click x', 'ev_tap.y': 'click y', 'ev_collide.other': 'the other object', 'ev_pad.btn': 'the button', 'ev_padup.btn': 'the button', 'ev_acao.name': 'the action', 'loop.idx': 'the repeat number', 'clone.n': 'the new clone', 'add.r': 'the new value', 'gadd.r': 'the new value', 'js.r': 'the JS result', 'callfn.r': 'the result of {fn}'
    },
    w: { este: 'this object', sim: 'yes', nao: 'no', acao: 'action', cond: 'condition', evento: 'Event', receitas: 'Recipes', frases: 'Sentences', diagrama: 'Diagram', soltas: 'Runes without an event (they don’t run until wired to an event)', vazio: 'No events yet. Start with “+ Event” or use a ready-made recipe.', apagar: 'Delete this step', apagarEv: 'Delete the event and its steps', verDiag: 'See in the diagram', fixo: 'Replace with a fixed value', calc: 'Use a calculated value…', nada: 'nothing yet', escolha: 'Choose', acoes: 'Actions', eventos: 'Events', valores: 'Values', ouvir: 'Listen' },
    rec: [
      ['andar', 'Walk with the arrows', 'Arrows, WASD or a gamepad move the object.'],
      ['pular', 'Jump with Space', 'Needs dynamic Physics. Only jumps on the ground.'],
      ['coletar', 'Collect coins', 'When it touches something tagged “moeda”: adds 1 to pontos and removes the coin.'],
      ['placar', 'Score on screen', 'On an object with Text: shows “Pontos: …” every frame.'],
      ['mouse', 'Follow the mouse', 'The object goes wherever the mouse is.'],
      ['girar', 'Spin forever', 'Turns 90° per second.'],
      ['piscar', 'Blink on click', 'Fades a little and comes back when clicked.']
    ]
  }
}
const FRASES = {
  el: null,
  L () {
    return FR[typeof I18N !== 'undefined' && I18N.lang === 'en' ? 'en' : 'pt']
  },
  mode () {
    try {
      return localStorage.getItem('rune.runasModo') || 'frases'
    } catch (err) {
      return 'frases'
    }
  },
  setMode (m) {
    try {
      localStorage.setItem('rune.runasModo', m)
    } catch (err) {
      m = String(m)
    }
    GRAPH.load()
  },
  ensure () {
    if (this.el) return
    this.el = h('div', { class: 'fr-wrap', translate: 'no' })
    this.el.setAttribute('translate', 'no')
    GRAPH.wrap.parentElement.append(this.el)
  },
  node (id) {
    return GRAPH.g.nodes.find(n => n.id === id)
  },
  outs (id, pin) {
    return GRAPH.g.links.filter(l => l.a === id && l.ap === pin).map(l => this.node(l.b)).filter(Boolean)
  },
  src (id, pin) {
    return GRAPH.g.links.find(l => l.b === id && l.bp === pin) || null
  },
  cont (n) {
    const d = R.NODES[n.t]
    if (!d) return null
    if (d.outs.some(p => p[0] === 'then' && p[1] === 'exec')) return 'then'
    if (n.t === 'loop') return 'done'
    return null
  },
  branches (n) {
    const d = R.NODES[n.t]
    const c = this.cont(n)
    return d ? d.outs.filter(p => p[1] === 'exec' && p[0] !== c).map(p => p[0]) : []
  },
  num (v) {
    const x = Number(v)
    if (!isFinite(x)) return String(v)
    return String(Math.round(x * 1000) / 1000).replace('.', this.L() === FR.pt ? ',' : '.')
  },
  propText (n, pr) {
    const [key, type, def, , ext] = pr
    const v = n.p[key] === undefined ? def : n.p[key]
    const W = this.L().w
    if (type === 'key') return R.keyLabel(v)
    if (type === 'pad') return (R.PADS.find(x => x[0] === v) || [v, v])[1]
    if (type === 'prop') return (R.PROPS.find(x => x[0] === v) || [v, v])[1]
    if (type === 'ease') return (R.EASE_N.find(x => x[0] === v) || [v, v])[1]
    if (type === 'cmp') return v || '>'
    if (type === 'select') return ((ext || []).find(x => x[0] === v) || [v, v])[1]
    if (type === 'scene') {
      const s = ED.P.scenes.find(x => x.id === v || x.name === v)
      return s ? s.name : W.nada
    }
    if (type === 'image' || type === 'audio') {
      const a = ED.P.assets.find(x => x.id === v || x.name === v)
      return a ? a.name : W.nada
    }
    if (type === 'bool') return v ? W.sim : W.nao
    if (type === 'code') return String(v || '').split('\n')[0].slice(0, 40)
    if (type === 'num') return this.num(v)
    return v === '' || v === undefined || v === null ? W.nada : String(v)
  },
  litText (n, pin) {
    const [key, type, def] = pin
    const v = n.p[key] === undefined ? def : n.p[key]
    const W = this.L().w
    if (type === 'num') return this.num(v)
    if (type === 'bool') return v === true || v === 'true' ? W.sim : W.nao
    if (type === 'obj') return v ? String(v) : W.este
    if (type === 'color') return String(v || '#ffffff')
    if (v === '' || v === undefined || v === null) return '“”'
    return typeof v === 'string' ? `“${v}”` : String(v)
  },
  exprText (id, pin, depth) {
    const n = this.node(id)
    const d = n && R.NODES[n.t]
    if (!n || !d || depth > 6) return '…'
    const X = this.L().ex
    let t = X[n.t + '.' + pin] || X[n.t]
    if (!t) return `${d.title}${d.outs.length > 1 ? ' · ' + ((d.outs.find(p => p[0] === pin) || [pin, '', '', pin])[3]) : ''}`
    const fill = (k) => {
      const ip = d.ins.find(p => p[0] === k)
      if (ip) {
        const s = this.src(n.id, k)
        if (s) {
          const inner = this.exprText(s.a, s.ap, depth + 1)
          return /[+−×÷]/.test(inner) && /[+−×÷]/.test(t) ? `(${inner})` : inner
        }
        return this.litText(n, ip)
      }
      const pr = d.props.find(p => p[0] === k)
      if (pr) return this.propText(n, pr)
      return k
    }
    return t.replace(/\{(\w+)\}/g, (m, k) => fill(k))
  },
  chips (n, tpl) {
    const d = R.NODES[n.t]
    const out = []
    let last = 0
    const re = /\{(\w+)\}/g
    let m = re.exec(tpl)
    while (m) {
      if (m.index > last) out.push(document.createTextNode(tpl.slice(last, m.index)))
      out.push(this.chip(n, d, m[1]))
      last = m.index + m[0].length
      m = re.exec(tpl)
    }
    if (last < tpl.length) out.push(document.createTextNode(tpl.slice(last)))
    return out
  },
  chip (n, d, k) {
    const ip = d.ins.find(p => p[0] === k)
    const pr = d.props.find(p => p[0] === k)
    if (ip) {
      const s = this.src(n.id, k)
      if (s) {
        const c = h('button', { class: 'fr-chip expr', title: this.L().w.fixo }, this.exprText(s.a, s.ap, 0))
        c.onclick = ev => this.exprMenu(ev, n, k, s)
        return c
      }
      const txt = this.litText(n, ip)
      const c = h('button', { class: 'fr-chip lit t-' + ip[1] }, ip[1] === 'color' ? h('i', { class: 'sw', style: { background: txt } }) : null, txt)
      c.onclick = ev => this.editIn(ev, n, ip)
      return c
    }
    if (pr) {
      const c = h('button', { class: 'fr-chip prop' }, this.propText(n, pr))
      c.onclick = ev => this.editProp(ev, n, pr)
      return c
    }
    return h('span', null, k)
  },
  pop (ev, body) {
    const r = ev.currentTarget.getBoundingClientRect()
    const el = h('div', { class: 'pop fr-pop', translate: 'no' }, body)
    el.setAttribute('translate', 'no')
    openPop(el, { x: r.left, y: r.bottom + 4 })
    const f = el.querySelector('input, select, textarea')
    if (f) setTimeout(() => f.focus(), 0)
    return el
  },
  closed () {
    setTimeout(() => {
      if (!document.querySelector('.fr-pop')) this.render()
    }, 0)
  },
  editIn (ev, n, pin) {
    const W = this.L().w
    const ctl = GRAPH.inCtl(n, pin)
    ctl.addEventListener('keydown', e => {
      e.stopPropagation()
      if (e.key === 'Enter') {
        closePop()
        this.render()
      }
    })
    const calc = h('button', { class: 'bsm', onclick: () => {
      closePop()
      this.pickValue(ev, n, pin)
    } }, 'ƒ ', W.calc)
    this.pop(ev, h('div', { class: 'fr-edit' }, ctl, calc))
    this.watch()
  },
  editProp (ev, n, pr) {
    const ctl = GRAPH.propCtl(n, pr)
    ctl.addEventListener('change', () => {
      setTimeout(() => {
        closePop()
        this.render()
      }, 0)
    })
    this.pop(ev, h('div', { class: 'fr-edit' }, ctl))
    this.watch()
  },
  watch () {
    const t = setInterval(() => {
      if (!document.querySelector('.fr-pop')) {
        clearInterval(t)
        this.render()
      }
    }, 150)
  },
  exprMenu (ev, n, k, s) {
    const W = this.L().w
    menu(ev.currentTarget, [
      { label: W.fixo, icon: 'link', act: () => {
        mark()
        GRAPH.g.links = GRAPH.g.links.filter(l => l !== s)
        touch()
        this.render()
      } },
      { label: W.calc, icon: 'sparkle', act: () => this.pickValue(ev, n, R.NODES[n.t].ins.find(p => p[0] === k)) },
      { label: W.verDiag, icon: 'rune', act: () => this.toDiagram(s.a) }
    ])
  },
  toDiagram (id) {
    GRAPH.sel.clear()
    if (id) GRAPH.sel.add(id)
    this.setMode('diagrama')
    if (id) {
      const n = this.node(id)
      const v = GRAPH.vw()
      const r = GRAPH.wrap.getBoundingClientRect()
      if (n) {
        v.x = r.width / 2 - n.x * v.z - 90
        v.y = r.height / 2 - n.y * v.z - 40
        GRAPH.apply()
      }
    }
  },
  list (kind) {
    const W = this.L().w
    const out = []
    for (const d of Object.values(R.NODES)) {
      if (kind === 'ev' && !d.ev) continue
      if (kind === 'act' && (d.ev || d.pure)) continue
      if (kind === 'val' && !d.pure) continue
      out.push({ t: d.id, title: d.title, cat: d.cat, help: NODE_HELP[d.id] || '' })
    }
    if (kind === 'act') {
      for (const v of (GRAPH.g.vars || [])) out.push({ t: 'set', title: `Definir ${v.name}`, cat: 'Variáveis', p: { name: v.name }, help: W.acao })
      for (const v of ED.P.globals) out.push({ t: 'gadd', title: `Somar na global ${v.name}`, cat: 'Variáveis', p: { name: v.name }, help: '' })
    }
    if (kind === 'val') {
      for (const v of (GRAPH.g.vars || [])) out.push({ t: 'get', title: `Obter ${v.name}`, cat: 'Variáveis', p: { name: v.name }, help: '' })
      for (const v of ED.P.globals) out.push({ t: 'gget', title: `Obter global ${v.name}`, cat: 'Variáveis', p: { name: v.name }, help: '' })
    }
    const order = R.CATS.map(c => c[0])
    return out.sort((a, b) => order.indexOf(a.cat) - order.indexOf(b.cat))
  },
  picker (ev, kind, cb) {
    const W = this.L().w
    const r = ev.currentTarget ? ev.currentTarget.getBoundingClientRect() : { left: ev.clientX || 200, bottom: ev.clientY || 200 }
    const el = h('div', { class: 'pop fr-pick' })
    const q = h('input', { class: 'search', placeholder: 'Procurar runa…', spellcheck: 'false' })
    const box = h('div', { class: 'fr-pick-list' })
    el.append(h('div', { class: 'fr-pick-h' }, kind === 'ev' ? W.eventos : kind === 'val' ? W.valores : W.acoes), q, box)
    const all = this.list(kind)
    const draw = () => {
      box.innerHTML = ''
      const f = fold(q.value.trim())
      let cat = null
      const shown = all.filter(it => !f || fold(it.title).includes(f) || fold(it.help).includes(f) || fold(it.cat).includes(f))
      for (const it of shown) {
        if (it.cat !== cat) {
          cat = it.cat
          box.append(h('div', { class: 'mh' }, cat))
        }
        box.append(h('button', { class: 'fr-pick-it', onclick: () => {
          closePop()
          cb(it)
        } }, h('i', { class: 'dot', style: { background: CAT_C[it.cat] || '#888' } }), h('span', null, h('b', null, it.title), it.help ? h('small', null, it.help) : null)))
      }
      if (!shown.length) box.append(h('div', { class: 'empty-note' }, 'Nenhuma runa com esse nome.'))
    }
    q.oninput = draw
    q.onkeydown = e => {
      e.stopPropagation()
      if (e.key === 'Escape') closePop()
      if (e.key === 'Enter') {
        const b = box.querySelector('.fr-pick-it')
        if (b) b.click()
      }
    }
    draw()
    openPop(el, { x: r.left, y: r.bottom + 4 })
    setTimeout(() => q.focus(), 0)
  },
  free (x, y) {
    const g = GRAPH.g
    let yy = y
    let guard = 0
    while (guard < 40 && g.nodes.some(n => Math.abs(n.x - x) < 200 && Math.abs(n.y - yy) < 110)) {
      yy += 120
      guard++
    }
    return [Math.round(x / 4) * 4, Math.round(yy / 4) * 4]
  },
  make (it, x, y) {
    const [fx, fy] = this.free(x, y)
    const n = { id: R.uid('n'), t: it.t, x: fx, y: fy, p: Object.assign(defaultsOf(it.t), it.p || {}) }
    GRAPH.g.nodes.push(n)
    return n
  },
  insertAfter (prev, pin, it) {
    mark()
    const g = GRAPH.g
    const nexts = g.links.filter(l => l.a === prev.id && l.ap === pin)
    const n = this.make(it, prev.x + 290, prev.y + (pin === 'then' || pin === 'done' ? 0 : 130))
    g.links = g.links.filter(l => !(l.a === prev.id && l.ap === pin))
    g.links.push({ a: prev.id, ap: pin, b: n.id, bp: 'in' })
    const c = this.cont(n)
    if (c) for (const l of nexts) g.links.push({ a: n.id, ap: c, b: l.b, bp: l.bp })
    touch()
    this.render()
  },
  addEvent (it) {
    mark()
    const g = GRAPH.g
    const y = g.nodes.length ? Math.max(...g.nodes.map(n => n.y)) + 180 : 0
    this.make(it, 0, y)
    touch()
    this.render()
  },
  pickValue (ev, n, pin) {
    this.picker(ev, 'val', it => {
      mark()
      const d = R.NODES[it.t]
      const v = this.make(it, n.x - 230, n.y + 120)
      const out = d.outs.find(p => p[1] !== 'exec' && (p[1] === pin[1] || pin[1] === 'any' || p[1] === 'any')) || d.outs.find(p => p[1] !== 'exec')
      GRAPH.g.links = GRAPH.g.links.filter(l => !(l.b === n.id && l.bp === pin[0]))
      if (out) GRAPH.g.links.push({ a: v.id, ap: out[0], b: n.id, bp: pin[0] })
      touch()
      this.render()
    })
  },
  remove (n) {
    mark()
    const g = GRAPH.g
    const ins = g.links.filter(l => l.b === n.id && l.bp === 'in')
    const c = this.cont(n)
    const nexts = c ? g.links.filter(l => l.a === n.id && l.ap === c) : []
    const feeders = new Set(g.links.filter(l => l.b === n.id && l.bp !== 'in').map(l => l.a))
    g.links = g.links.filter(l => l.a !== n.id && l.b !== n.id)
    for (const i of ins) for (const x of nexts) g.links.push({ a: i.a, ap: i.ap, b: x.b, bp: x.bp })
    g.nodes = g.nodes.filter(x => x !== n)
    for (const f of feeders) this.prune(f)
    touch()
    this.render()
  },
  prune (id) {
    const g = GRAPH.g
    const n = this.node(id)
    const d = n && R.NODES[n.t]
    if (!d || !d.pure || g.links.some(l => l.a === id)) return
    const feeders = g.links.filter(l => l.b === id).map(l => l.a)
    g.links = g.links.filter(l => l.b !== id)
    g.nodes = g.nodes.filter(x => x.id !== id)
    for (const f of feeders) this.prune(f)
  },
  removeTree (ev) {
    mark()
    const g = GRAPH.g
    const kill = new Set([ev.id])
    const stack = [ev.id]
    while (stack.length) {
      const id = stack.pop()
      for (const l of g.links) {
        if (l.a !== id) continue
        const b = this.node(l.b)
        const d = b && R.NODES[b.t]
        if (!b || !d || d.pure || kill.has(b.id)) continue
        if (g.links.some(x => x.b === b.id && x.bp === 'in' && !kill.has(x.a) && x.a !== id)) continue
        kill.add(b.id)
        stack.push(b.id)
      }
    }
    const feeders = new Set(g.links.filter(l => kill.has(l.b) && !kill.has(l.a)).map(l => l.a))
    g.links = g.links.filter(l => !kill.has(l.a) && !kill.has(l.b))
    g.nodes = g.nodes.filter(n => !kill.has(n.id))
    for (const f of feeders) this.prune(f)
    touch()
    this.render()
  },
  sentence (n) {
    const L = this.L()
    const d = R.NODES[n.t]
    if (!d) return [document.createTextNode(n.t)]
    const tpl = d.ev ? L.ev[n.t] : L.st[n.t]
    if (tpl) return this.chips(n, tpl)
    const parts = [document.createTextNode(d.title)]
    const ks = d.ins.filter(p => p[1] !== 'exec').map(p => p[0]).concat(d.props.filter(p => p[1] !== 'code').map(p => p[0]))
    ks.forEach((k, i) => {
      const lab = (d.ins.find(p => p[0] === k) || d.props.find(p => p[0] === k))[3]
      parts.push(document.createTextNode((i ? ', ' : ': ') + String(lab).toLowerCase() + ' '))
      parts.push(this.chip(n, d, k))
    })
    return parts
  },
  addRow (prev, pin) {
    const W = this.L().w
    const row = h('div', { class: 'fr-add' })
    const a = h('button', { class: 'fr-plus' }, ic('plus'), W.acao)
    a.onclick = ev => this.picker(ev, 'act', it => this.insertAfter(prev, pin, it))
    const c = h('button', { class: 'fr-plus' }, ic('plus'), W.cond)
    c.onclick = () => this.insertAfter(prev, pin, { t: 'if' })
    row.append(a, c)
    return row
  },
  chain (prev, pin, seen) {
    const box = h('div', { class: 'fr-steps' })
    let cur = this.outs(prev.id, pin)
    let from = prev
    let fromPin = pin
    let guard = 0
    while (cur.length && guard < 200) {
      guard++
      if (cur.length > 1) {
        for (const n of cur) {
          const sub = h('div', { class: 'fr-fork' })
          sub.append(this.stepEl(n, seen))
          box.append(sub)
        }
        return box
      }
      const n = cur[0]
      if (seen.has(n.id)) {
        box.append(h('div', { class: 'fr-loopback' }, '↺ ' + R.NODES[n.t].title))
        return box
      }
      box.append(this.stepEl(n, seen))
      const c = this.cont(n)
      if (!c) return box
      from = n
      fromPin = c
      cur = this.outs(n.id, c)
    }
    box.append(this.addRow(from, fromPin))
    return box
  },
  stepEl (n, seen) {
    seen.add(n.id)
    const L = this.L()
    const d = R.NODES[n.t]
    const el = h('div', { class: 'fr-step', 'data-id': n.id })
    const line = h('div', { class: 'fr-line' })
    line.append(h('i', { class: 'dot', style: { background: CAT_C[d ? d.cat : ''] || '#888' } }), h('span', { class: 'fr-txt' }, ...this.sentence(n)))
    const more = h('button', { class: 'fr-more', title: '⋯' }, ic('dots'))
    const opt = { tween: ['done'], tweenpos: ['done'], if: ['no'], chance: ['no'], load: ['no'] }[n.t] || []
    const labOf = b => ((L.br[n.t] || {})[b]) || ((d.outs.find(p => p[0] === b) || [b, '', '', b])[3])
    const hidden = this.branches(n).filter(b => opt.includes(b) && !this.outs(n.id, b).length)
    more.onclick = ev => menu(ev.currentTarget, hidden.map(b => ({ label: '+ ' + labOf(b), icon: 'plus', act: () => this.picker({ clientX: ev.clientX, clientY: ev.clientY }, 'act', it => this.insertAfter(n, b, it)) })).concat([
      { label: L.w.apagar, icon: 'trash', act: () => this.remove(n) },
      { label: L.w.verDiag, icon: 'rune', act: () => this.toDiagram(n.id) }
    ]))
    line.append(more)
    el.append(line)
    for (const b of this.branches(n)) {
      if (hidden.includes(b)) continue
      const lab = labOf(b)
      const br = h('div', { class: 'fr-branch' }, h('div', { class: 'fr-blab' }, lab))
      br.append(this.chain(n, b, seen))
      el.append(br)
    }
    return el
  },
  render () {
    if (!GRAPH.g || !this.el || this.el.hidden) return
    const L = this.L()
    const g = GRAPH.g
    const sc = this.el.scrollTop
    this.el.innerHTML = ''
    const head = h('div', { class: 'fr-head' })
    const be = h('button', { class: 'bsm pri' }, ic('plus'), L.w.evento)
    be.onclick = ev => this.picker(ev, 'ev', it => this.addEvent(it))
    const br = h('button', { class: 'bsm' }, ic('sparkle'), L.w.receitas)
    br.onclick = ev => menu(ev.currentTarget, L.rec.map(([id, t, s]) => ({ label: t, sub: s, icon: 'sparkle', act: () => this.recipe(id) })))
    head.append(be, br)
    this.el.append(head)
    const evs = g.nodes.filter(n => R.NODES[n.t] && R.NODES[n.t].ev).sort((a, b) => a.y - b.y || a.x - b.x)
    const seen = new Set()
    if (!evs.length) this.el.append(h('div', { class: 'fr-empty' }, L.w.vazio))
    for (const ev of evs) {
      const d = R.NODES[ev.t]
      const card = h('div', { class: 'fr-card', 'data-id': ev.id })
      card.style.setProperty('--c', CAT_C[d.cat] || '#d6455a')
      const top = h('div', { class: 'fr-evline' }, h('i', { class: 'evi' }), h('span', { class: 'fr-txt' }, ...this.sentence(ev)))
      const more = h('button', { class: 'fr-more' }, ic('dots'))
      more.onclick = e => menu(e.currentTarget, [
        { label: L.w.apagarEv, icon: 'trash', act: () => this.removeTree(ev) },
        { label: L.w.verDiag, icon: 'rune', act: () => this.toDiagram(ev.id) }
      ])
      top.append(more)
      seen.add(ev.id)
      card.append(top, this.chain(ev, 'then', seen))
      this.el.append(card)
    }
    const loose = g.nodes.filter(n => {
      const d = R.NODES[n.t]
      return d && !d.pure && !d.ev && !seen.has(n.id) && !g.links.some(l => l.b === n.id && l.bp === 'in')
    })
    if (loose.length) {
      const card = h('div', { class: 'fr-card loose' }, h('div', { class: 'fr-evline' }, h('span', { class: 'fr-txt' }, L.w.soltas)))
      for (const n of loose) {
        if (seen.has(n.id)) continue
        const st = h('div', { class: 'fr-steps' }, this.stepEl(n, seen))
        const c = this.cont(n)
        if (c) st.append(this.chain(n, c, seen))
        card.append(st)
      }
      this.el.append(card)
    }
    this.el.scrollTop = sc
  },
  recipe (id) {
    const g = GRAPH.g
    const e = GRAPH.e
    mark()
    const y0 = g.nodes.length ? Math.max(...g.nodes.map(n => n.y)) + 200 : 0
    const N = (t, x, y, p) => {
      const n = { id: R.uid('n'), t, x, y: y0 + y, p: Object.assign(defaultsOf(t), p || {}) }
      g.nodes.push(n)
      return n
    }
    const Lk = (a, ap, b, bp) => g.links.push({ a: a.id, ap, b: b.id, bp })
    if (id === 'andar') {
      const t = N('ev_tick', 0, 0)
      const ax = N('axis', 0, 140)
      const mx = N('m_mul', 240, 120, { b: 300 })
      const my = N('m_mul', 240, 220, { b: 300 })
      const dx = N('m_mul', 470, 120)
      const dy = N('m_mul', 470, 220)
      const mv = N('move', 700, 0)
      Lk(t, 'then', mv, 'in')
      Lk(ax, 'x', mx, 'a')
      Lk(ax, 'y', my, 'a')
      Lk(mx, 'r', dx, 'a')
      Lk(my, 'r', dy, 'a')
      Lk(t, 'dt', dx, 'b')
      Lk(t, 'dt', dy, 'b')
      Lk(dx, 'r', mv, 'dx')
      Lk(dy, 'r', mv, 'dy')
    } else if (id === 'pular') {
      const k = N('ev_key', 0, 0, { key: 'Space' })
      const se = N('if', 260, 0)
      const gr = N('ground', 40, 140)
      const pu = N('push', 520, 0, { vy: -720 })
      Lk(k, 'then', se, 'in')
      Lk(gr, 'r', se, 'cond')
      Lk(se, 'yes', pu, 'in')
      if (e && !e.c.body) {
        e.c.body = R.newComp('body')
        refresh('insp')
      }
    } else if (id === 'coletar') {
      ensureGlobal('pontos', 0)
      const c = N('ev_collide', 0, 0, { tag: 'moeda' })
      const ad = N('gadd', 280, 0, { name: 'pontos', v: 1 })
      const de = N('destroy', 540, 0)
      Lk(c, 'then', ad, 'in')
      Lk(ad, 'then', de, 'in')
      Lk(c, 'other', de, 'o')
    } else if (id === 'placar') {
      ensureGlobal('pontos', 0)
      const t = N('ev_tick', 0, 0)
      const gg = N('gget', 0, 160, { name: 'pontos' })
      const j = N('t_join', 230, 120, { a: 'Pontos: ' })
      const st = N('settext', 470, 0)
      Lk(t, 'then', st, 'in')
      Lk(gg, 'v', j, 'b')
      Lk(j, 'r', st, 's')
    } else if (id === 'mouse') {
      const t = N('ev_tick', 0, 0)
      const m = N('mouse', 0, 140)
      const sp = N('setpos', 280, 0)
      Lk(t, 'then', sp, 'in')
      Lk(m, 'x', sp, 'x')
      Lk(m, 'y', sp, 'y')
    } else if (id === 'girar') {
      const t = N('ev_tick', 0, 0)
      const mu = N('m_mul', 230, 120, { a: 90 })
      const ro = N('rot', 460, 0)
      Lk(t, 'then', ro, 'in')
      Lk(t, 'dt', mu, 'b')
      Lk(mu, 'r', ro, 'rz')
    } else if (id === 'piscar') {
      const c = N('ev_click', 0, 0)
      const a1 = N('tween', 260, 0, { prop: 'alpha', to: 0.3, s: 0.15 })
      const a2 = N('tween', 540, 120, { prop: 'alpha', to: 1, s: 0.25 })
      Lk(c, 'then', a1, 'in')
      Lk(a1, 'done', a2, 'in')
    }
    touch()
    this.render()
  }
}

const CMD = {
  lista: new Map(),
  hist: [],
  lote: 0,
  ouvintes: [],
  def (nome, o) {
    this.lista.set(nome, Object.assign({ nome, params: [], grupo: nome.split('.')[0] }, o))
  },
  todos () {
    return Array.from(this.lista.values()).map(c => ({
      nome: c.nome,
      rotulo: c.rotulo,
      desc: c.desc || '',
      grupo: c.grupo,
      ler: !!c.ler,
      desfaz: !c.ler && !c.sem,
      params: c.params.map(p => ({ nome: p.k, tipo: p.t, rotulo: p.rot, opcional: !!p.opc, padrao: p.pad, opcoes: p.op ? cmdOpcoes(p, {}).map(o => o[0]) : undefined }))
    }))
  },
  ajuda (nome) {
    const c = this.lista.get(nome)
    if (!c) return null
    return c.nome + ' ' + c.params.map(p => p.opc ? '[' + p.k + ']' : '<' + p.k + '>').join(' ') + '\n' + T(c.rotulo) + (c.desc ? '. ' + T(c.desc) : '')
  },
  args (c, a) {
    if (Array.isArray(a)) {
      const o = {}
      a.forEach((v, i) => {
        if (c.params[i]) o[c.params[i].k] = v
      })
      a = o
    }
    const r = {}
    for (const p of c.params) {
      const vazio = x => x === undefined || x === null || x === ''
      let v = a[p.k]
      if (vazio(v) && p.pad !== undefined) v = typeof p.pad === 'function' ? p.pad(r) : p.pad
      if (vazio(v) && !(p.t === 'escolha' && v === '' && cmdOpcoes(p, r).some(o => o[0] === ''))) {
        if (p.opc) continue
        throw new Error(T('Falta') + ' “' + p.k + '” ' + T('em') + ' ' + c.nome)
      }
      r[p.k] = cmdConverte(p, v, r)
    }
    return r
  },
  run (nome, a) {
    const c = this.lista.get(nome)
    if (!c) throw new Error(T('Comando não existe') + ': ' + nome)
    if (!ED.P) throw new Error(T('Nenhum projeto aberto'))
    if (ED.playing && !c.ler) throw new Error(T('Pare o jogo antes de mudar o projeto'))
    const args = this.args(c, a || {})
    if (c.ler || c.sem) return cmdLimpo(c.rodar(args))
    const fora = !this.lote
    if (fora) {
      CODE.commit && ED.tab === 'code' && CODE.commit()
      mark()
      UNDO.trava = true
    }
    let r
    try {
      r = c.rodar(args)
    } catch (err) {
      if (fora) {
        UNDO.trava = false
        restoreSnap(UNDO.st.pop())
        updUndo()
      }
      throw err
    }
    if (fora) {
      UNDO.trava = false
      UNDO.key = null
      touch()
      VIEW.dirty = true
    }
    const reg = { nome, args: cmdLimpo(a && !Array.isArray(a) ? a : args), t: Date.now() }
    this.hist.push(reg)
    if (this.hist.length > 200) this.hist.shift()
    for (const f of this.ouvintes) f(reg)
    return cmdLimpo(r)
  },
  grupo (fn) {
    if (!ED.P) throw new Error(T('Nenhum projeto aberto'))
    const fora = !this.lote
    if (fora) {
      mark()
      UNDO.trava = true
    }
    this.lote++
    let r
    try {
      r = fn(this)
    } catch (err) {
      this.lote--
      if (fora) {
        UNDO.trava = false
        restoreSnap(UNDO.st.pop())
        updUndo()
      }
      throw err
    }
    this.lote--
    if (fora) {
      UNDO.trava = false
      UNDO.key = null
      touch()
      refresh('all')
    }
    return r
  },
  linha (txt) {
    const t = cmdTokens(String(txt || '').trim())
    if (!t.length) return null
    const nome = t.shift()
    const c = this.lista.get(nome)
    if (!c) throw new Error(T('Comando não existe') + ': ' + nome)
    const a = {}
    let i = 0
    for (const v of t) {
      const m = /^([a-zA-Z]\w*)=([\s\S]*)$/.exec(v)
      if (m && c.params.some(p => p.k === m[1])) a[m[1]] = m[2]
      else if (c.params[i]) a[c.params[i++].k] = v
    }
    return this.run(nome, a)
  }
}

function cmdLimpo (v) {
  if (v === undefined || v === null) return v
  if (typeof v !== 'object') return v
  if (v.c && v.id && typeof v.name === 'string') return cmdResumo(v)
  return JSON.parse(JSON.stringify(v, strip))
}
function cmdTokens (s) {
  const out = []
  const re = /([A-Za-z]\w*=)?(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|(\S+))/g
  const tira = x => x.replace(/\\(.)/g, '$1')
  let m = re.exec(s)
  while (m) {
    out.push((m[1] || '') + (m[2] !== undefined ? tira(m[2]) : m[3] !== undefined ? tira(m[3]) : m[4]))
    m = re.exec(s)
  }
  return out
}
function cmdOpcoes (p, r) {
  const l = typeof p.op === 'function' ? p.op(r) : p.op
  return (l || []).map(o => Array.isArray(o) ? o : [o, o])
}
function cmdNumero (v, k) {
  const n = typeof v === 'number' ? v : Number(String(v).replace(',', '.'))
  if (!isFinite(n)) throw new Error('“' + k + '” ' + T('precisa ser um número'))
  return n
}
function cmdConverte (p, v, r) {
  if (p.t === 'num') return cmdNumero(v, p.k)
  if (p.t === 'bool') return typeof v === 'boolean' ? v : /^(1|true|sim|s|yes|y|on|ligado)$/i.test(String(v))
  if (p.t === 'cena') return cmdCena(v)
  if (p.t === 'objeto') return cmdObj(v, r.cena)
  if (p.t === 'hud') return cmdHud(v)
  if (p.t === 'peca') return cmdPeca(r.hud, v)
  if (p.t === 'valor') return v
  if (p.t === 'escolha') {
    const l = cmdOpcoes(p, r)
    const s = String(v)
    const o = l.find(x => String(x[0]) === s) || l.find(x => cmdNorm(T(x[1])) === cmdNorm(s) || cmdNorm(x[1]) === cmdNorm(s))
    if (!o) throw new Error('“' + s + '” ' + T('não serve pra') + ' ' + p.k + '. ' + T('Use') + ': ' + l.map(x => x[0]).join(', '))
    return o[0]
  }
  return String(v)
}
const cmdNorm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
function cmdCena (v) {
  if (v && typeof v === 'object' && Array.isArray(v.ents)) return v
  const s = ED.P.scenes.find(x => x.id === v) || ED.P.scenes.find(x => x.name === v) || ED.P.scenes.find(x => cmdNorm(x.name) === cmdNorm(v))
  if (!s) throw new Error(T('Cena não encontrada') + ': ' + v)
  return s
}
function cmdObj (v, cena) {
  if (v && typeof v === 'object' && v.c && v.id) v = v.id
  const atual = scene()
  const cenas = cena ? [cena] : [atual].concat(ED.P.scenes.filter(x => x !== atual))
  for (const s of cenas) {
    const e = s.ents.find(x => x.id === v) || s.ents.find(x => x.name === v)
    if (e) return e
  }
  throw new Error(T('Objeto não encontrado') + ': ' + v)
}
function cmdCenaDe (e) {
  return ED.P.scenes.find(s => s.ents.includes(e)) || scene()
}
function cmdHud (v) {
  const l = ED.P.huds || (ED.P.huds = [])
  const hd = l.find(x => x.id === v) || l.find(x => x.nome === v) || l.find(x => cmdNorm(x.nome) === cmdNorm(v))
  if (!hd) throw new Error(T('HUD não encontrado') + ': ' + v)
  return hd
}
function cmdPeca (hd, v) {
  const it = hd && (hd.itens.find(x => x.id === v) || hd.itens.find(x => x.nome === v) || hd.itens.find(x => cmdNorm(x.nome) === cmdNorm(v)))
  if (!it) throw new Error(T('Peça não encontrada') + ': ' + v)
  return it
}
function cmdNaCena (s, fn) {
  const antes = ED.sceneId
  const sel = ED.sel
  ED.sceneId = s.id
  try {
    return fn()
  } finally {
    if (antes !== s.id) {
      ED.sceneId = antes
      ED.sel = sel
      refresh('scenes', 'hier', 'insp', 'tabs')
      VIEW.dirty = true
    }
  }
}
function cmdResumo (e) {
  const r = { id: e.id, nome: e.name, x: e.x, y: e.y, componentes: Object.keys(e.c || {}) }
  if (e.z !== undefined) r.z = e.z
  if (e.pai) r.pai = e.pai
  if (e.tag) r.tag = e.tag
  if (e.molde) r.molde = e.molde
  if (e.layer === 'ui') r.interface = true
  return r
}
function cmdValor (v, atual) {
  if (typeof v !== 'string') return v
  if (typeof atual === 'number') return cmdNumero(v, 'valor')
  if (typeof atual === 'boolean') return /^(1|true|sim|s|yes|y|on|ligado)$/i.test(v)
  if (atual && typeof atual === 'object') {
    try {
      return JSON.parse(v)
    } catch (err) {
      throw new Error(T('Esse campo precisa de JSON'))
    }
  }
  if (atual === undefined && /^(-?\d+(\.\d+)?|true|false|null|[[{][\s\S]*)$/.test(v.trim())) {
    try {
      return JSON.parse(v)
    } catch (err) {
      return v
    }
  }
  return v
}
function cmdPoe (raiz, caminho, v, proibe) {
  const partes = String(caminho).split('.').filter(Boolean)
  if (!partes.length) throw new Error(T('Diga qual campo mudar'))
  if (proibe && proibe.includes(partes[0])) throw new Error(T('Esse campo não pode ser mudado assim') + ': ' + partes[0])
  let o = raiz
  for (const k of partes.slice(0, -1)) {
    if (!o[k] || typeof o[k] !== 'object') throw new Error(T('Campo não existe') + ': ' + caminho)
    o = o[k]
  }
  const k = partes[partes.length - 1]
  const antes = o[k]
  o[k] = cmdValor(v, antes)
  return { campo: partes.join('.'), antes: cmdLimpo(antes), depois: cmdLimpo(o[k]) }
}
function cmdCampos (o, pre, fora) {
  const l = []
  if (!o || typeof o !== 'object') return l
  for (const [k, v] of Object.entries(o)) {
    if (k[0] === '_' || (fora && fora.includes(k))) continue
    if (v === null || typeof v !== 'object') l.push([(pre || '') + k, (pre || '') + k + '  (' + (typeof v === 'string' ? (v.length > 24 ? v.slice(0, 24) + '…' : v) : v) + ')'])
  }
  return l
}
function cmdCamposObj (e) {
  if (!e) return []
  let l = cmdCampos(e, '', ['id', 'pai', 'paiOsso', 'molde', 'deMolde'])
  for (const k of Object.keys(e.c || {})) l = l.concat(cmdCampos(e.c[k], k + '.'))
  return l
}
function cmdCaminhoObj (e, caminho) {
  const p = String(caminho).split('.')
  if (p[0] !== 'c' && e.c && e.c[p[0]] && p.length > 1) return 'c.' + caminho
  return caminho
}

const CMD_TIPOS_OBJ = () => Object.entries(ENT_KINDS).map(([k, v]) => [k, v[0]])
const CMD_COMPS = () => R.COMP_ORDER.map(k => [k, (R.COMP[k] && R.COMP[k].label) || k])
const CMD_ABAS = [['scene', 'Cena'], ['ui', 'Interface'], ['hud', 'HUD'], ['runas', 'Runas'], ['code', 'Código'], ['atelie', 'Ateliê']]

CMD.def('projeto.info', {
  rotulo: 'Ver o resumo do projeto', ler: true,
  rodar: () => ({ nome: ED.P.name, largura: ED.P.w, altura: ED.P.h, inicial: (sceneById(ED.P.start) || {}).name, cenas: ED.P.scenes.map(s => ({ id: s.id, nome: s.name, modo: s.mode, objetos: s.ents.length })), huds: (ED.P.huds || []).map(x => x.nome), variaveis: ED.P.globals.map(g => g.name), modulos: ED.P.modules.map(m => m.name), recursos: ED.P.assets.length })
})
CMD.def('projeto.mudar', {
  rotulo: 'Mudar uma configuração do jogo', desc: 'Nome, largura, altura, pixel art e outras',
  params: [{ k: 'campo', t: 'escolha', rot: 'Campo', op: [['name', 'Nome'], ['w', 'Largura'], ['h', 'Altura'], ['pixel', 'Pixel art'], ['expand', 'Expandir'], ['responsivo', 'Responsivo']] }, { k: 'valor', t: 'valor', rot: 'Valor' }],
  rodar: a => {
    const r = cmdPoe(ED.P, a.campo, a.valor)
    if (a.campo === 'name') $('#projName').value = ED.P.name
    refresh('insp')
    return r
  }
})

CMD.def('vista.grade', {
  rotulo: 'Mostrar ou esconder a grade do chão (3D)',
  ler: true,
  params: [{ k: 'ligar', t: 'escolha', rot: 'Grade', op: [['', 'Trocar'], ['sim', 'Ligada'], ['nao', 'Desligada']], opc: true }],
  rodar: a => ({ grade: VIEW.trocarGrade(a.ligar === 'sim' ? true : a.ligar === 'nao' ? false : undefined) })
})
CMD.def('cena.listar', {
  rotulo: 'Listar as cenas', ler: true,
  rodar: () => ED.P.scenes.map(s => ({ id: s.id, nome: s.name, modo: s.mode, objetos: s.ents.length, inicial: s.id === ED.P.start, aberta: s.id === ED.sceneId, telas: s.telas || [] }))
})
CMD.def('cena.criar', {
  rotulo: 'Criar cena',
  params: [{ k: 'modo', t: 'escolha', rot: 'Tipo', op: [['2d', '2D'], ['3d', '3D']], pad: '2d' }, { k: 'nome', t: 'texto', rot: 'Nome', opc: true }],
  rodar: a => {
    const nome = uniqueName(a.nome || (a.modo === '3d' ? 'Cena 3D' : 'Cena'), ED.P.scenes.map(x => x.name))
    const s = R.newScene(nome, a.modo)
    ED.P.scenes.push(s)
    openScene(s.id)
    return { id: s.id, nome: s.name }
  }
})
CMD.def('cena.abrir', {
  rotulo: 'Abrir cena', sem: true,
  params: [{ k: 'cena', t: 'cena', rot: 'Cena', op: () => ED.P.scenes.map(s => [s.name, s.name]) }],
  rodar: a => {
    openScene(a.cena.id)
    return { id: a.cena.id, nome: a.cena.name }
  }
})
CMD.def('cena.renomear', {
  rotulo: 'Renomear cena',
  params: [{ k: 'cena', t: 'cena', rot: 'Cena', op: () => ED.P.scenes.map(s => [s.name, s.name]) }, { k: 'nome', t: 'texto', rot: 'Novo nome' }],
  rodar: a => {
    a.cena.name = uniqueName(a.nome, ED.P.scenes.filter(x => x !== a.cena).map(x => x.name))
    refresh('scenes', 'tabs')
    return a.cena.name
  }
})
CMD.def('cena.duplicar', {
  rotulo: 'Duplicar cena',
  params: [{ k: 'cena', t: 'cena', rot: 'Cena', op: () => ED.P.scenes.map(s => [s.name, s.name]), pad: () => scene().id }],
  rodar: a => {
    const s = a.cena
    const c = R.clone(s)
    c.id = R.uid('s')
    c.name = uniqueName(s.name + ' cópia', ED.P.scenes.map(x => x.name))
    const ids = new Map()
    for (const e of c.ents) {
      const nv = R.uid('e')
      ids.set(e.id, nv)
      e.id = nv
    }
    for (const e of c.ents) if (e.pai && ids.has(e.pai)) e.pai = ids.get(e.pai)
    ED.P.scenes.splice(ED.P.scenes.indexOf(s) + 1, 0, c)
    openScene(c.id)
    return { id: c.id, nome: c.name }
  }
})
CMD.def('cena.apagar', {
  rotulo: 'Apagar cena', desc: 'Some com a cena e todos os objetos dela',
  params: [{ k: 'cena', t: 'cena', rot: 'Cena', op: () => ED.P.scenes.map(s => [s.name, s.name]) }],
  rodar: a => {
    const s = a.cena
    if (ED.P.scenes.length < 2) throw new Error(T('O jogo precisa de pelo menos uma cena'))
    ED.P.scenes = ED.P.scenes.filter(x => x !== s)
    for (const x of ED.P.scenes) if (Array.isArray(x.camadas)) x.camadas = x.camadas.filter(id => id !== s.id)
    if (ED.P.start === s.id) ED.P.start = ED.P.scenes[0].id
    openScene(ED.sceneId === s.id ? ED.P.scenes[0].id : ED.sceneId)
    return s.name
  }
})
CMD.def('cena.inicial', {
  rotulo: 'Definir a cena inicial',
  params: [{ k: 'cena', t: 'cena', rot: 'Cena', op: () => ED.P.scenes.map(s => [s.name, s.name]), pad: () => scene().id }],
  rodar: a => {
    ED.P.start = a.cena.id
    refresh('scenes', 'insp')
    return a.cena.name
  }
})
CMD.def('cena.mudar', {
  rotulo: 'Mudar uma configuração da cena', desc: 'Cor de fundo, gravidade, névoa, céu',
  params: [{ k: 'cena', t: 'cena', rot: 'Cena', op: () => ED.P.scenes.map(s => [s.name, s.name]), pad: () => scene().id }, { k: 'campo', t: 'texto', rot: 'Campo', op: r => cmdCampos(r.cena, '', ['id', 'mode']) }, { k: 'valor', t: 'valor', rot: 'Valor' }],
  rodar: a => {
    const r = cmdPoe(a.cena, a.campo, a.valor, ['id', 'ents'])
    refresh('scenes', 'insp')
    return r
  }
})

CMD.def('cena.visual', {
  rotulo: 'Escolher o visual da cena 3D', desc: 'Perfil de pós-processamento: cinema, cartoon, noite, retrô…',
  params: [{ k: 'perfil', t: 'escolha', rot: 'Perfil', op: () => [['', 'Antigo (sem perfil)']].concat(Object.entries(R.R3D.PERFIS).map(([k, v]) => [k, v.nome])) }, { k: 'cena', t: 'cena', rot: 'Cena', op: () => ED.P.scenes.map(s => [s.name, s.name]), pad: () => scene().id }],
  rodar: a => {
    if (a.cena.mode !== '3d') throw new Error(T('O visual é das cenas 3D'))
    if (!a.perfil) delete a.cena.visual
    else {
      const v = Object.assign({}, R.R3D.PERFIS.nenhum, R.R3D.PERFIS[a.perfil], { perfil: a.perfil })
      delete v.nome
      delete v.amostra
      a.cena.visual = v
    }
    refresh('insp')
    return a.perfil || null
  }
})
const cmdObjOp = () => scene().ents.map(e => [e.name, e.name])
const cmdAnim = e => {
  if (!e.c.animador) e.c.animador = R.newComp('animador')
  return e.c.animador
}
CMD.def('animador.basico', {
  rotulo: 'Montar o Animador básico', desc: 'Parado, andando, correndo e pulando, pelas animações com esses nomes',
  params: [{ k: 'objeto', t: 'objeto', rot: 'Objeto', op: cmdObjOp, pad: () => ED.sel }],
  rodar: a => {
    cmdAnim(a.objeto)
    const r = ANIM.basico(a.objeto)
    refresh('insp', 'tabs', 'anim')
    return r
  }
})
CMD.def('animador.parametro', {
  rotulo: 'Criar parâmetro do Animador',
  params: [{ k: 'objeto', t: 'objeto', rot: 'Objeto', op: cmdObjOp, pad: () => ED.sel }, { k: 'nome', t: 'texto', rot: 'Nome' }, { k: 'tipo', t: 'escolha', rot: 'Tipo', op: [['num', 'Número'], ['bool', 'Sim/não'], ['gatilho', 'Gatilho']], pad: 'num' }, { k: 'valor', t: 'valor', rot: 'Valor inicial', opc: true }],
  rodar: a => {
    const A = cmdAnim(a.objeto)
    if (ANIM_AUTO.some(x => x[0] === a.nome)) throw new Error(T('Esse nome é de um parâmetro automático'))
    let p = A.params.find(x => x.nome === a.nome)
    if (!p) {
      p = { nome: a.nome.replace(/\s+/g, '_'), tipo: a.tipo, valor: a.tipo === 'bool' ? false : 0 }
      A.params.push(p)
    }
    p.tipo = a.tipo
    if (a.valor !== undefined) p.valor = cmdValor(a.valor, p.valor)
    refresh('insp', 'tabs', 'anim')
    return p
  }
})
CMD.def('animador.estado', {
  rotulo: 'Criar estado do Animador', desc: 'No 3D, a animação do esqueleto; no 2D, a imagem',
  params: [{ k: 'objeto', t: 'objeto', rot: 'Objeto', op: cmdObjOp, pad: () => ED.sel }, { k: 'nome', t: 'texto', rot: 'Nome' }, { k: 'animacao', t: 'texto', rot: 'Animação ou imagem', opc: true }, { k: 'repetir', t: 'bool', rot: 'Repetir', pad: true }, { k: 'inicial', t: 'bool', rot: 'Começa por este', pad: false }],
  rodar: a => {
    const e = a.objeto
    const A = cmdAnim(e)
    let s = A.estados.find(x => x.nome === a.nome)
    if (!s) {
      const n = A.estados.length
      s = { id: R.uid('st'), nome: a.nome, anim: '', img: '', vel: 1, repetir: true, x: (n % 3) * 280, y: Math.floor(n / 3) * 170 }
      A.estados.push(s)
    }
    s.repetir = a.repetir
    if (a.animacao) {
      if (e.c.mesh && e.c.esqueleto) {
        const an = (e.c.esqueleto.anims || []).find(x => x.nome === a.animacao || cmdNorm(x.nome) === cmdNorm(a.animacao))
        if (!an) throw new Error(T('Animação não encontrada') + ': ' + a.animacao)
        s.anim = an.nome
      } else {
        const im = assetsOf('image').find(x => x.id === a.animacao || x.name === a.animacao || cmdNorm(x.name) === cmdNorm(a.animacao))
        if (!im) throw new Error(T('Imagem não encontrada') + ': ' + a.animacao)
        s.img = im.id
      }
    }
    if (a.inicial || !A.entrada) A.entrada = s.id
    refresh('insp', 'tabs', 'anim')
    return { id: s.id, nome: s.nome }
  }
})
CMD.def('animador.transicao', {
  rotulo: 'Ligar dois estados do Animador', desc: 'Condição em texto: velocidade > 20, noChao, !morto',
  params: [{ k: 'objeto', t: 'objeto', rot: 'Objeto', op: cmdObjOp, pad: () => ED.sel }, { k: 'de', t: 'texto', rot: 'De (ou * pra qualquer)' }, { k: 'para', t: 'texto', rot: 'Para' }, { k: 'condicao', t: 'texto', rot: 'Condição', opc: true }, { k: 'fim', t: 'bool', rot: 'Só quando a animação acabar', pad: false }, { k: 'mistura', t: 'num', rot: 'Mistura (s)', pad: 0.2 }],
  rodar: a => {
    const A = cmdAnim(a.objeto)
    const ach = n => n === '*' ? { id: '*' } : A.estados.find(x => x.nome === n || cmdNorm(x.nome) === cmdNorm(n))
    const de = ach(a.de)
    const para = ach(a.para)
    if (!de || !para || para.id === '*') throw new Error(T('Estado não encontrado') + ': ' + (!de ? a.de : a.para))
    const t = { id: R.uid('t'), de: de.id, para: para.id, cond: ANIM.lerCond(a.condicao), mistura: a.mistura, fim: a.fim }
    A.trans.push(t)
    refresh('insp', 'tabs', 'anim')
    return { id: t.id, cond: t.cond }
  }
})
CMD.def('objeto.listar', {
  rotulo: 'Listar os objetos da cena', ler: true,
  params: [{ k: 'cena', t: 'cena', rot: 'Cena', op: () => ED.P.scenes.map(s => [s.name, s.name]), pad: () => scene().id }],
  rodar: a => a.cena.ents.map(cmdResumo)
})
CMD.def('objeto.ler', {
  rotulo: 'Ver tudo de um objeto', ler: true,
  params: [{ k: 'objeto', t: 'objeto', rot: 'Objeto', op: cmdObjOp }],
  rodar: a => JSON.parse(JSON.stringify(a.objeto, strip))
})
CMD.def('objeto.criar', {
  rotulo: 'Criar objeto',
  params: [{ k: 'tipo', t: 'escolha', rot: 'Tipo', op: CMD_TIPOS_OBJ }, { k: 'x', t: 'num', rot: 'X', opc: true }, { k: 'y', t: 'num', rot: 'Y', opc: true }, { k: 'z', t: 'num', rot: 'Z', opc: true }, { k: 'nome', t: 'texto', rot: 'Nome', opc: true }, { k: 'cena', t: 'cena', rot: 'Cena', op: () => ED.P.scenes.map(s => [s.name, s.name]), opc: true }],
  rodar: a => {
    const s = a.cena || scene()
    return cmdNaCena(s, () => {
      const c = viewCenter()
      const at = { x: a.x === undefined ? c.x : a.x, y: a.y === undefined ? c.y : a.y, z: a.z === undefined ? c.z || 0 : a.z }
      const e = makeEnt(a.tipo, at, a.nome ? { name: a.nome } : null)
      return cmdResumo(e)
    })
  }
})
CMD.def('objeto.apagar', {
  rotulo: 'Apagar objeto', desc: 'Os filhos vão junto',
  params: [{ k: 'objeto', t: 'objeto', rot: 'Objeto', op: cmdObjOp, pad: () => ED.sel }],
  rodar: a => {
    const e = a.objeto
    cmdNaCena(cmdCenaDe(e), () => delEnt(e, true))
    return e.name
  }
})
CMD.def('objeto.duplicar', {
  rotulo: 'Duplicar objeto',
  params: [{ k: 'objeto', t: 'objeto', rot: 'Objeto', op: cmdObjOp, pad: () => ED.sel }],
  rodar: a => cmdResumo(cmdNaCena(cmdCenaDe(a.objeto), () => dupEnt(a.objeto)))
})
CMD.def('objeto.renomear', {
  rotulo: 'Renomear objeto', desc: 'Atualiza as Runas e câmeras que usavam o nome antigo',
  params: [{ k: 'objeto', t: 'objeto', rot: 'Objeto', op: cmdObjOp, pad: () => ED.sel }, { k: 'nome', t: 'texto', rot: 'Novo nome' }],
  rodar: a => {
    const e = a.objeto
    const old = e.name
    e.name = uniqueName(a.nome, cmdCenaDe(e).ents.filter(x => x !== e).map(x => x.name))
    const n = renameRefs(old, e.name)
    refresh('hier', 'insp', 'tabs', 'graph')
    return { nome: e.name, referencias: n }
  }
})
CMD.def('objeto.mudar', {
  rotulo: 'Mudar um campo de um objeto', desc: 'Ex.: x, shape.fill, body.kind, mesh.color',
  params: [{ k: 'objeto', t: 'objeto', rot: 'Objeto', op: cmdObjOp, pad: () => ED.sel }, { k: 'campo', t: 'texto', rot: 'Campo', op: r => cmdCamposObj(r.objeto) }, { k: 'valor', t: 'valor', rot: 'Valor' }],
  rodar: a => {
    const e = a.objeto
    const r = cmdPoe(e, cmdCaminhoObj(e, a.campo), a.valor, ['id'])
    if (r.campo === 'name') renameRefs(r.antes, e.name)
    refresh('hier', 'insp')
    VIEW.htmlDirty = true
    return r
  }
})
CMD.def('objeto.mover', {
  rotulo: 'Mover objeto',
  params: [{ k: 'objeto', t: 'objeto', rot: 'Objeto', op: cmdObjOp, pad: () => ED.sel }, { k: 'x', t: 'num', rot: 'X', opc: true }, { k: 'y', t: 'num', rot: 'Y', opc: true }, { k: 'z', t: 'num', rot: 'Z', opc: true }, { k: 'somar', t: 'bool', rot: 'Somar à posição atual', pad: false }],
  rodar: a => {
    const e = a.objeto
    for (const k of ['x', 'y', 'z']) if (a[k] !== undefined) e[k] = (a.somar ? e[k] || 0 : 0) + a[k]
    delete e._hp
    refresh('insp')
    return cmdResumo(e)
  }
})
CMD.def('objeto.selecionar', {
  rotulo: 'Selecionar objeto', sem: true,
  params: [{ k: 'objeto', t: 'objeto', rot: 'Objeto', op: cmdObjOp }],
  rodar: a => {
    const s = cmdCenaDe(a.objeto)
    if (s.id !== ED.sceneId) openScene(s.id)
    select(a.objeto.id)
    return cmdResumo(a.objeto)
  }
})
CMD.def('objeto.prender', {
  rotulo: 'Prender objeto em outro', desc: 'Vira filho e passa a andar junto. Sem pai, solta',
  params: [{ k: 'objeto', t: 'objeto', rot: 'Filho', op: cmdObjOp, pad: () => ED.sel }, { k: 'pai', t: 'texto', rot: 'Pai (vazio solta)', opc: true, op: cmdObjOp }],
  rodar: a => {
    const e = a.objeto
    const s = cmdCenaDe(e)
    const pai = a.pai ? cmdObj(a.pai, s) : null
    const ok = cmdNaCena(s, () => hierPrender(e, pai))
    if (!ok) throw new Error(T('Não dá pra prender aí'))
    return { filho: e.name, pai: pai ? pai.name : null }
  }
})
CMD.def('objeto.agrupar', {
  rotulo: 'Agrupar objetos', desc: 'Junta os objetos num grupo que move como um só (Ctrl+G). Sem lista, agrupa os selecionados',
  params: [{ k: 'objetos', t: 'texto', rot: 'Objetos (nomes separados por vírgula)', opc: true }],
  rodar: a => {
    if (a.objetos) {
      const s = scene()
      const ids = String(a.objetos).split(',').map(n => n.trim()).filter(Boolean).map(n => (s.ents.find(e => e.name === n) || {}).id).filter(Boolean)
      if (!ids.length) throw new Error(T('Não achei esses objetos'))
      SEL.definir(ids)
    }
    const g = GRUPO.agrupar()
    if (!g) throw new Error(T('Escolha os objetos primeiro (Shift ou Ctrl + clique soma na seleção).'))
    return { grupo: g.name, objetos: GRUPO.filhos(g).map(e => e.name) }
  }
})
CMD.def('objeto.trancar', {
  rotulo: 'Trancar ou destrancar objeto', desc: 'Objeto trancado não é escolhido clicando na cena (pela lista ainda dá). Sem objeto, troca nos selecionados',
  params: [{ k: 'objeto', t: 'objeto', rot: 'Objeto', op: cmdObjOp, opc: true }, { k: 'trancar', t: 'bool', rot: 'Trancar', opc: true }],
  rodar: a => {
    const lista = a.objeto ? [a.objeto] : SEL.ents()
    if (!lista.length) throw new Error(T('Escolha um objeto'))
    GRUPO.trancar(lista, a.trancar === undefined ? undefined : !!a.trancar)
    return { trancados: lista.filter(e => e.travado).map(e => e.name) }
  }
})
CMD.def('objeto.procurar', {
  rotulo: 'Procurar objetos na cena', desc: 'Filtra a lista de objetos (nome, etiqueta, tipo) e escolhe os achados',
  params: [{ k: 'texto', t: 'texto', rot: 'Procurar' }],
  rodar: a => {
    ED.filtroObj = String(a.texto || '')
    const b = $('#entBusca')
    if (b) b.value = ED.filtroObj
    renderHier()
    const f = BUSCA.visiveis(scene())
    if (f && f.achou.size) SEL.definir(Array.from(f.achou))
    return { achados: f ? Array.from(f.achou).map(id => ent(id).name) : [] }
  }
})
CMD.def('objeto.alinhar', {
  rotulo: 'Alinhar os selecionados', desc: 'Alinha pela borda ou pelo centro da caixa de todos',
  params: [{ k: 'modo', t: 'escolha', rot: 'Como', op: [['esquerda', 'À esquerda'], ['centroX', 'Centro (horizontal)'], ['direita', 'À direita'], ['topo', 'Em cima'], ['meio', 'Meio (vertical)'], ['base', 'Embaixo'], ['xMin', '3D: X menor'], ['xMeio', '3D: centro no X'], ['xMax', '3D: X maior'], ['yMin', '3D: por cima'], ['yMax', '3D: no chão'], ['zMin', '3D: Z menor'], ['zMeio', '3D: centro no Z'], ['zMax', '3D: Z maior']] }],
  rodar: a => ({ alinhados: ALINHA.alinhar(a.modo) })
})
CMD.def('objeto.distribuir', {
  rotulo: 'Distribuir os selecionados', desc: 'Deixa o mesmo espaço entre os centros, do primeiro ao último',
  params: [{ k: 'eixo', t: 'escolha', rot: 'Eixo', op: [['x', 'Horizontal (X)'], ['y', 'Vertical (Y)'], ['z', '3D: profundidade (Z)']] }],
  rodar: a => ({ distribuidos: ALINHA.distribuir(a.eixo) })
})
CMD.def('ajuda.benchmark', {
  rotulo: 'Benchmark da Rune', desc: 'Testa estabilidade, desempenho, geometria, teclado, compatibilidade e efeitos neste computador e dá uma nota de 0 a 100',
  sem: true,
  params: [{ k: 'completo', t: 'bool', rot: 'Completo (até 10.000 objetos)', opc: true }],
  rodar: a => {
    setTimeout(() => BENCH.rodar(!!a.completo), 50)
    return { comecou: true }
  }
})
CMD.def('malha.verificar', {
  rotulo: 'Verificar geometria', desc: 'Procura vértices duplicados, faces quebradas ou viradas ao contrário, malha do avesso e vértices soltos nas malhas editáveis da cena (ou só no objeto escolhido)',
  ler: true,
  params: [{ k: 'objeto', t: 'texto', rot: 'Objeto (vazio = cena toda)', opc: true }],
  rodar: a => {
    const lista = (a.objeto ? scene().ents.filter(e => e.name === a.objeto) : scene().ents).filter(e => e.c.mesh && e.c.mesh.shape === 'editavel' && e.c.mesh.geo)
    const out = lista.map(e => Object.assign({ objeto: e.name }, GEOCHECK.analisa(e.c.mesh.geo)))
    return { malhas: out.length, comProblema: out.filter(x => x.problemas).length, detalhes: out.filter(x => x.problemas) }
  }
})
CMD.def('malha.consertar', {
  rotulo: 'Consertar geometria', desc: 'Junta vértices duplicados, tira faces quebradas e vértices soltos e deixa todas as faces viradas pro lado de fora (desfaz com Ctrl+Z)',
  params: [{ k: 'objeto', t: 'texto', rot: 'Objeto (vazio = cena toda)', opc: true }],
  rodar: a => {
    const lista = (a.objeto ? scene().ents.filter(e => e.name === a.objeto) : scene().ents).filter(e => e.c.mesh && e.c.mesh.shape === 'editavel' && e.c.mesh.geo && GEOCHECK.analisa(e.c.mesh.geo).problemas)
    for (const e of lista) GEOCHECK.conserta(e.c.mesh.geo)
    VIEW.dirty = true
    return { consertadas: lista.map(e => e.name) }
  }
})
CMD.def('vista.guias', {
  rotulo: 'Guias de encaixe ao arrastar', desc: 'Liga ou desliga as linhas rosas que encaixam nas bordas e centros dos outros objetos (2D)',
  params: [{ k: 'ligar', t: 'bool', rot: 'Ligar', opc: true }],
  rodar: a => {
    const v = a.ligar === undefined ? !GUIAS.ligadas() : !!a.ligar
    try {
      localStorage.setItem('rune:guias', v ? '1' : '0')
    } catch (err) {
      return { guias: v }
    }
    return { guias: v }
  }
})
CMD.def('objeto.virarMolde', {
  rotulo: 'Selecionados viram molde', desc: 'Um objeto ou grupo vira molde (prefab). Com vários selecionados, agrupa antes',
  params: [],
  rodar: () => {
    const e = GRUPO.virarMolde()
    if (!e) throw new Error(T('Escolha um objeto'))
    const a = ED.P.assets.find(x => x.id === e.molde)
    return { molde: a ? a.name : null, objeto: e.name }
  }
})
CMD.def('objeto.desagrupar', {
  rotulo: 'Desfazer grupo', desc: 'Solta o que está dentro do grupo selecionado (Ctrl+Shift+G)',
  params: [{ k: 'objeto', t: 'objeto', rot: 'Grupo', op: cmdObjOp, pad: () => ED.sel }],
  rodar: a => {
    if (a.objeto) select(a.objeto.id)
    const soltos = GRUPO.desagrupar()
    return { soltos: soltos.map(id => (ent(id) || {}).name) }
  }
})
CMD.def('objeto.tag', {
  rotulo: 'Dar uma etiqueta (tag) ao objeto',
  params: [{ k: 'objeto', t: 'objeto', rot: 'Objeto', op: cmdObjOp, pad: () => ED.sel }, { k: 'tag', t: 'texto', rot: 'Etiqueta', pad: '' }],
  rodar: a => {
    if (a.tag) a.objeto.tag = a.tag
    else delete a.objeto.tag
    refresh('hier', 'insp')
    return a.objeto.tag || ''
  }
})

CMD.def('componente.adicionar', {
  rotulo: 'Adicionar componente',
  params: [{ k: 'objeto', t: 'objeto', rot: 'Objeto', op: cmdObjOp, pad: () => ED.sel }, { k: 'componente', t: 'escolha', rot: 'Componente', op: CMD_COMPS }],
  rodar: a => {
    const e = a.objeto
    if (e.c[a.componente]) throw new Error(T('Esse objeto já tem') + ' ' + a.componente)
    const tab = ED.tab
    cmdNaCena(cmdCenaDe(e), () => addComp(e, a.componente))
    if (ED.tab !== tab) setTab(tab)
    return Object.keys(e.c)
  }
})
CMD.def('componente.remover', {
  rotulo: 'Remover componente',
  params: [{ k: 'objeto', t: 'objeto', rot: 'Objeto', op: cmdObjOp, pad: () => ED.sel }, { k: 'componente', t: 'escolha', rot: 'Componente', op: CMD_COMPS }],
  rodar: a => {
    const e = a.objeto
    if (!e.c[a.componente]) throw new Error(T('Esse objeto não tem') + ' ' + a.componente)
    delete e.c[a.componente]
    refresh('insp', 'hier', 'tabs')
    if (ED.tab === 'runas' && a.componente === 'runas') GRAPH.load()
    if (ED.tab === 'code' && a.componente === 'script') CODE.load()
    return Object.keys(e.c)
  }
})

CMD.def('variavel.listar', {
  rotulo: 'Listar as variáveis do jogo', ler: true,
  rodar: () => ED.P.globals.map(g => ({ nome: g.name, tipo: g.type, valor: g.value }))
})
CMD.def('variavel.criar', {
  rotulo: 'Criar variável do jogo', desc: 'Ou mudar o valor inicial dela',
  params: [{ k: 'nome', t: 'texto', rot: 'Nome' }, { k: 'valor', t: 'valor', rot: 'Valor inicial', pad: 0 }],
  rodar: a => {
    if (!/^[A-Za-z_À-ú][\wÀ-ú]*$/.test(a.nome)) throw new Error(T('Nome de variável sem espaços nem símbolos'))
    const v = cmdValor(a.valor)
    const g = ED.P.globals.find(x => x.name === a.nome)
    if (g) {
      g.value = v
      g.type = typeof v === 'number' ? 'num' : typeof v === 'boolean' ? 'bool' : 'str'
    } else ensureGlobal(a.nome, v)
    refresh('insp')
    return { nome: a.nome, valor: v }
  }
})
CMD.def('variavel.apagar', {
  rotulo: 'Apagar variável do jogo',
  params: [{ k: 'nome', t: 'escolha', rot: 'Variável', op: () => ED.P.globals.map(g => [g.name, g.name]) }],
  rodar: a => {
    ED.P.globals = ED.P.globals.filter(g => g.name !== a.nome)
    refresh('insp')
    return a.nome
  }
})

const cmdHudOp = () => (ED.P.huds || []).map(x => [x.nome, x.nome])
CMD.def('hud.listar', {
  rotulo: 'Listar os HUDs e as peças', ler: true,
  rodar: () => (ED.P.huds || []).map(hd => ({ id: hd.id, nome: hd.nome, cenas: hd.cenas === 'todas' ? 'todas' : hd.cenas.map(id => (sceneById(id) || {}).name), pecas: hd.itens.map(i => ({ id: i.id, nome: i.nome, tipo: i.tipo })) }))
})
CMD.def('hud.criar', {
  rotulo: 'Criar HUD',
  params: [{ k: 'nome', t: 'texto', rot: 'Nome', opc: true }, { k: 'cenas', t: 'escolha', rot: 'Aparece em', op: [['esta', 'Só nesta cena'], ['todas', 'Todas as cenas']], pad: 'esta' }],
  rodar: a => {
    const l = ED.P.huds || (ED.P.huds = [])
    const hd = { id: R.uid('u'), nome: uniqueName(a.nome || T('HUD'), l.map(x => x.nome)), cenas: a.cenas === 'todas' ? 'todas' : [scene().id], itens: [], teste: { pontos: 1234, vidas: 3, bombas: 2, vida: 70 } }
    l.push(hd)
    HUDED.id = hd.id
    HUDED.sel = null
    refresh('hud', 'tabs')
    return { id: hd.id, nome: hd.nome }
  }
})
CMD.def('hud.peca', {
  rotulo: 'Pôr peça no HUD', desc: 'Texto, menu, ícones, barra, imagem, painel ou grupo',
  params: [{ k: 'hud', t: 'hud', rot: 'HUD', op: cmdHudOp, pad: () => HUDED.hud() ? HUDED.hud().id : undefined }, { k: 'tipo', t: 'escolha', rot: 'Tipo', op: () => Object.entries(R.HUD_TIPOS) }, { k: 'nome', t: 'texto', rot: 'Nome', opc: true }, { k: 'x', t: 'num', rot: 'X', opc: true }, { k: 'y', t: 'num', rot: 'Y', opc: true }],
  rodar: a => {
    const hd = a.hud
    const it = R.hudItemNovo(a.tipo)
    it.nome = uniqueName(a.nome || T(R.HUD_TIPOS[a.tipo]), hd.itens.map(x => x.nome))
    if (a.tipo !== 'grupo') it.y = 8 + (hd.itens.length % 8) * 14
    if (a.x !== undefined) it.x = a.x
    if (a.y !== undefined) it.y = a.y
    if (a.tipo === 'icones' || a.tipo === 'imagem') {
      const im = assetsOf('image')[0]
      if (im) it.img = im.id
    }
    hd.itens.push(it)
    if (HUDED.id === hd.id) HUDED.sel = it.id
    refresh('hud', 'insp')
    return { id: it.id, nome: it.nome, tipo: it.tipo }
  }
})
CMD.def('hud.mudar', {
  rotulo: 'Mudar um campo de uma peça do HUD',
  params: [{ k: 'hud', t: 'hud', rot: 'HUD', op: cmdHudOp, pad: () => HUDED.hud() ? HUDED.hud().id : undefined }, { k: 'peca', t: 'peca', rot: 'Peça', op: r => r.hud ? r.hud.itens.map(i => [i.nome, i.nome]) : [] }, { k: 'campo', t: 'texto', rot: 'Campo', op: r => cmdCampos(r.peca, '', ['id', 'tipo', 'grupo']) }, { k: 'valor', t: 'valor', rot: 'Valor' }],
  rodar: a => {
    const r = cmdPoe(a.peca, a.campo, a.valor, ['id', 'tipo'])
    refresh('hud', 'insp')
    return r
  }
})
CMD.def('hud.apagarPeca', {
  rotulo: 'Tirar peça do HUD', desc: 'Peças dentro de um grupo vão junto',
  params: [{ k: 'hud', t: 'hud', rot: 'HUD', op: cmdHudOp, pad: () => HUDED.hud() ? HUDED.hud().id : undefined }, { k: 'peca', t: 'peca', rot: 'Peça', op: r => r.hud ? r.hud.itens.map(i => [i.nome, i.nome]) : [] }],
  rodar: a => {
    const fora = new Set([a.peca.id])
    let mais = true
    while (mais) {
      mais = false
      for (const i of a.hud.itens) {
        if (i.grupo && fora.has(i.grupo) && !fora.has(i.id)) {
          fora.add(i.id)
          mais = true
        }
      }
    }
    a.hud.itens = a.hud.itens.filter(i => !fora.has(i.id))
    if (fora.has(HUDED.sel)) HUDED.sel = null
    refresh('hud', 'insp')
    return fora.size
  }
})

CMD.def('molde.criar', {
  rotulo: 'Transformar objeto em molde', desc: 'Pra reusar em qualquer cena, como prefab',
  params: [{ k: 'objeto', t: 'objeto', rot: 'Objeto', op: cmdObjOp, pad: () => ED.sel }],
  rodar: a => {
    cmdNaCena(cmdCenaDe(a.objeto), () => moldeCriar(a.objeto))
    const m = ED.P.assets.find(x => x.id === a.objeto.molde)
    return m ? { id: m.id, nome: m.name } : null
  }
})
CMD.def('molde.colocar', {
  rotulo: 'Pôr uma cópia de um molde na cena',
  params: [{ k: 'molde', t: 'escolha', rot: 'Molde', op: () => assetsOf('molde').map(m => [m.name, m.name]) }, { k: 'x', t: 'num', rot: 'X', opc: true }, { k: 'y', t: 'num', rot: 'Y', opc: true }, { k: 'z', t: 'num', rot: 'Z', opc: true }, { k: 'cena', t: 'cena', rot: 'Cena', op: () => ED.P.scenes.map(s => [s.name, s.name]), opc: true }],
  rodar: a => {
    const m = assetsOf('molde').find(x => x.name === a.molde || x.id === a.molde)
    return cmdNaCena(a.cena || scene(), () => {
      const c = viewCenter()
      const e = moldePor(m, { x: a.x === undefined ? c.x : a.x, y: a.y === undefined ? c.y : a.y, z: a.z === undefined ? c.z || 0 : a.z })
      if (!e) throw new Error(m.mode === '3d' ? T('Esse molde é de cena 3D.') : T('Esse molde é de cena 2D.'))
      return cmdResumo(e)
    })
  }
})
CMD.def('recurso.listar', {
  rotulo: 'Listar os recursos', ler: true,
  params: [{ k: 'tipo', t: 'escolha', rot: 'Tipo', op: [['', 'Todos'], ['image', 'Imagens'], ['audio', 'Sons'], ['model', 'Modelos'], ['font', 'Fontes'], ['molde', 'Moldes']], pad: '' }],
  rodar: a => ED.P.assets.filter(x => !a.tipo || x.type === a.tipo).map(x => ({ id: x.id, nome: x.name, tipo: x.type }))
})

const CMD_FERR_ESC = () => SC_FERR.map(f => [f.id, f.nome])
const cmdEsc = a => {
  const e = a.objeto
  if (!MESHED.can(e)) throw new Error(T('Esse objeto não tem malha 3D pra esculpir.'))
  if (ED.sel !== e.id) select(e.id)
  return e
}
CMD.def('escultura.iniciar', {
  rotulo: 'Esculpir objeto como barro', desc: 'Entra no modo de escultura (B)',
  params: [{ k: 'objeto', t: 'objeto', rot: 'Objeto', op: cmdObjOp, pad: () => ED.sel }, { k: 'pincel', t: 'escolha', rot: 'Pincel', op: CMD_FERR_ESC, opc: true }],
  rodar: a => {
    const e = cmdEsc(a)
    SCULPT.enter(e)
    if (a.pincel) SCULPT.setTool(a.pincel)
    return e.name
  }
})
CMD.def('escultura.pincel', {
  rotulo: 'Trocar o pincel da escultura',
  params: [{ k: 'pincel', t: 'escolha', rot: 'Pincel', op: CMD_FERR_ESC }, { k: 'tamanho', t: 'num', rot: 'Tamanho', opc: true }, { k: 'forca', t: 'num', rot: 'Força (0.05 a 1)', opc: true }],
  rodar: a => {
    if (!SCULPT.on) throw new Error(T('Entre na escultura primeiro (escultura.iniciar).'))
    SCULPT.setTool(a.pincel)
    if (a.tamanho !== undefined) SCULPT.setRaio(a.tamanho)
    if (a.forca !== undefined) SCULPT.setForca(a.forca)
    return a.pincel
  }
})
CMD.def('escultura.dividir', {
  rotulo: 'Dividir a malha da escultura', desc: 'Cada face vira quatro',
  rodar: () => {
    if (!SCULPT.on) throw new Error(T('Entre na escultura primeiro (escultura.iniciar).'))
    mark()
    SCULPT.dividir()
    return SCULPT.geo().f.length + ' faces'
  }
})
CMD.def('escultura.alisar', {
  rotulo: 'Alisar a malha toda',
  rodar: () => {
    if (!SCULPT.on) throw new Error(T('Entre na escultura primeiro (escultura.iniciar).'))
    SCULPT.alisar()
    return 'ok'
  }
})
CMD.def('escultura.sair', { rotulo: 'Sair da escultura', sem: true, rodar: () => { SCULPT.exit() } })
const cmdTer = a => {
  const e = a.objeto || selEnt()
  if (!TERR.eh(e)) throw new Error(T('Escolha um terreno (Adicionar > Terreno).'))
  return e
}
const cmdTerOp = () => scene().ents.filter(x => TERR.eh(x)).map(x => [x.id, x.name])
CMD.def('terreno.editar', {
  rotulo: 'Editar terreno', desc: 'Relevo (B), pintar o chão (P), vegetação ou objetos',
  params: [{ k: 'objeto', t: 'objeto', rot: 'Terreno', op: cmdTerOp, pad: () => ED.sel }, { k: 'modo', t: 'escolha', rot: 'O que fazer', op: () => TR_ABAS.map(x => [x.id, x.nome]), opc: true }, { k: 'pincel', t: 'escolha', rot: 'Pincel do relevo', op: () => TR_FERR.map(f => [f.id, f.nome]), opc: true }, { k: 'tamanho', t: 'num', rot: 'Tamanho do pincel (m)', opc: true }, { k: 'forca', t: 'num', rot: 'Força (0.05 a 1)', opc: true }],
  sem: true,
  rodar: a => {
    const e = cmdTer(a)
    if (ED.sel !== e.id) select(e.id)
    TERR.enter(e, a.modo || TERR.aba)
    if (a.pincel) TERR.setTool(a.pincel)
    if (a.tamanho !== undefined) TERR.setRaio(a.tamanho)
    if (a.forca !== undefined) TERR.setForca(a.forca)
    return e.name
  }
})
CMD.def('terreno.gerar', {
  rotulo: 'Gerar relevo do terreno', desc: 'Colinas, montanhas, dunas, ilha, planaltos ou plano',
  params: [{ k: 'objeto', t: 'objeto', rot: 'Terreno', op: cmdTerOp, pad: () => ED.sel }, { k: 'tipo', t: 'escolha', rot: 'Tipo', op: () => TER.TIPOS.map(x => [x, x]) }, { k: 'altura', t: 'num', rot: 'Altura (m)', opc: true }, { k: 'escala', t: 'num', rot: 'Tamanho das formas (m)', opc: true }, { k: 'semente', t: 'num', rot: 'Semente', opc: true }, { k: 'somar', t: 'bool', rot: 'Somar ao relevo atual', opc: true }],
  rodar: a => {
    const e = cmdTer(a)
    const o = { tipo: a.tipo, somar: !!a.somar }
    for (const k of ['altura', 'escala', 'semente']) if (a[k] !== undefined) o[k] = a[k]
    TER.gerar(e.c.mesh.ter || TERR.ter(e), Object.assign({}, TERR.ger, o))
    VIEW.dirty = true
    const L = TER.limites(e.c.mesh.ter)
    return e.name + ': ' + fmt(L.min[1]) + ' a ' + fmt(L.max[1]) + ' m'
  }
})
CMD.def('terreno.pintarAuto', {
  rotulo: 'Pintar o terreno pela inclinação', desc: 'Pedra nas encostas, terra nos barrancos, areia na beira da água',
  params: [{ k: 'objeto', t: 'objeto', rot: 'Terreno', op: cmdTerOp, pad: () => ED.sel }],
  rodar: a => {
    const e = cmdTer(a)
    TER.pintarAuto(TERR.ter(e))
    VIEW.dirty = true
    return e.name
  }
})
CMD.def('terreno.camada', {
  rotulo: 'Mudar camada do chão', desc: 'Nome, cor, textura e tamanho da textura de uma das 4 camadas',
  params: [{ k: 'objeto', t: 'objeto', rot: 'Terreno', op: cmdTerOp, pad: () => ED.sel }, { k: 'numero', t: 'num', rot: 'Camada (1 a 4)' }, { k: 'nome', t: 'texto', rot: 'Nome', opc: true }, { k: 'cor', t: 'texto', rot: 'Cor (#rrggbb)', opc: true }, { k: 'textura', t: 'texto', rot: 'Textura (nome da imagem)', opc: true }, { k: 'tamanho', t: 'num', rot: 'Tamanho da textura (m)', opc: true }],
  rodar: a => {
    const e = cmdTer(a)
    const t = TERR.ter(e)
    const c = t.cam[Math.max(1, Math.min(4, Math.round(a.numero))) - 1]
    if (a.nome !== undefined) c.nome = String(a.nome)
    if (a.cor !== undefined) c.cor = String(a.cor)
    if (a.tamanho !== undefined) c.tam = Number(a.tamanho)
    if (a.textura !== undefined) {
      const im = ED.P.assets.find(x => x.type === 'image' && (x.name === a.textura || x.id === a.textura))
      if (a.textura && !im) throw new Error(T('Imagem não encontrada') + ': ' + a.textura)
      c.tex = im ? im.id : ''
    }
    VIEW.dirty = true
    return c.nome
  }
})
CMD.def('terreno.vegetacao', {
  rotulo: 'Espalhar vegetação no terreno', desc: 'Planta grama, flores, arbustos, árvores, pinheiros ou pedras pelo terreno todo',
  params: [{ k: 'objeto', t: 'objeto', rot: 'Terreno', op: cmdTerOp, pad: () => ED.sel }, { k: 'tipo', t: 'escolha', rot: 'Tipo', op: () => Object.keys(TER.VEG).map(k => [k, TER.VEG[k].nome]) }, { k: 'quantidade', t: 'num', rot: 'Quantidade' }, { k: 'semente', t: 'num', rot: 'Semente', opc: true }, { k: 'maxInclinacao', t: 'num', rot: 'Inclinação máxima (0 a 1)', opc: true }],
  rodar: a => {
    const e = cmdTer(a)
    const t = TERR.ter(e)
    if (!t.veg) t.veg = []
    let v = t.veg.find(x => x.tipo === a.tipo)
    if (!v) {
      v = TER.novaVeg(a.tipo)
      t.veg.push(v)
    }
    const d = TER.VEG[v.tipo] || TER.VEG.grama
    const P = Array.from(TER.vegPts(t, v))
    const qt = Math.max(0, Math.min(d.max - P.length / 4, Math.round(Number(a.quantidade) || 0)))
    const sd = Math.round(Number(a.semente) || Math.random() * 99999)
    const lim = a.maxInclinacao === undefined ? (v.tipo === 'arvore' || v.tipo === 'pinheiro' ? 0.28 : 1) : Number(a.maxInclinacao)
    let k = 0
    let n = 0
    while (n < qt && k < qt * 20) {
      const x = (TER.hash(k, sd, 1) - 0.5) * t.tam
      const z = (TER.hash(k, sd, 2) - 0.5) * t.tam
      k++
      if (1 - TER.nrm(t, x, z)[1] > lim) continue
      P.push(Math.round(x * 100) / 100, Math.round(z * 100) / 100, Math.round(TER.hash(k, sd, 3) * 628) / 100, Math.round((0.75 + TER.hash(k, sd, 4) * 0.5) * 100) / 100)
      n++
    }
    TER.vegSalvar(t, v, new Float32Array(P))
    VIEW.dirty = true
    return n + ' ' + d.nome
  }
})
CMD.def('terreno.sair', { rotulo: 'Sair da edição do terreno', sem: true, rodar: () => { TERR.exit() } })
CMD.def('modelagem.iniciar', {
  rotulo: 'Modelar objeto (vértices, arestas, faces)', desc: 'Entra no modo de modelagem (Tab)',
  params: [{ k: 'objeto', t: 'objeto', rot: 'Objeto', op: cmdObjOp, pad: () => ED.sel }],
  rodar: a => {
    const e = cmdEsc(a)
    MESHED.enter(e)
    return e.name
  }
})
CMD.def('editor.aba', {
  rotulo: 'Ir pra uma aba do editor', sem: true,
  params: [{ k: 'aba', t: 'escolha', rot: 'Aba', op: CMD_ABAS }],
  rodar: a => {
    setTab(a.aba)
    return a.aba
  }
})
CMD.def('editor.desfazer', { rotulo: 'Desfazer', sem: true, rodar: () => undo() })
CMD.def('editor.refazer', { rotulo: 'Refazer', sem: true, rodar: () => redo() })
CMD.def('editor.jogar', { rotulo: 'Jogar a cena aberta', sem: true, rodar: () => { play() } })
CMD.def('editor.salvar', { rotulo: 'Salvar o projeto', sem: true, rodar: () => { saveProject(false) } })
CMD.def('editor.historico', {
  rotulo: 'Ver os últimos comandos', ler: true,
  rodar: () => CMD.hist.slice(-30)
})
CMD.def('editor.comandos', {
  rotulo: 'Listar todos os comandos', ler: true,
  rodar: () => CMD.todos()
})

const PALETA = {
  el: null,
  aberta: false,
  itens: [],
  hl: 0,
  modo: 'busca',
  abrir (txt) {
    if (!ED.P || ED.playing) return
    closePop()
    if (!this.el) this.montar()
    this.aberta = true
    this.el.classList.add('on')
    this.voltar(txt || '')
  },
  fechar () {
    if (!this.el) return
    this.aberta = false
    this.el.classList.remove('on')
  },
  montar () {
    this.inp = h('input', { class: 'cmdp-in', spellcheck: 'false', autocomplete: 'off', 'aria-label': T('Comando') })
    this.lista = h('div', { class: 'cmdp-lista', role: 'listbox' })
    this.pe = h('div', { class: 'cmdp-pe' })
    this.caixa = h('div', { class: 'cmdp', role: 'dialog', 'aria-modal': 'true' }, h('div', { class: 'cmdp-topo' }, h('span', { class: 'cmdp-runa' }, 'ᚱ'), this.inp, h('kbd', null, 'Esc')), this.lista, this.pe)
    this.el = h('div', { class: 'cmdp-fundo' }, this.caixa)
    this.el.onpointerdown = ev => {
      if (ev.target === this.el) this.fechar()
    }
    document.addEventListener('keydown', ev => {
      if (!this.aberta) return
      const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key
      if (k === 'Escape' || ((ev.ctrlKey || ev.metaKey) && k === 'k')) {
        ev.preventDefault()
        ev.stopPropagation()
        if (k === 'Escape' && this.modo !== 'busca') this.voltar('')
        else this.fechar()
      }
    }, true)
    this.inp.oninput = () => this.filtrar()
    this.inp.onkeydown = ev => this.tecla(ev)
    document.body.append(this.el)
  },
  voltar (txt) {
    this.modo = 'busca'
    this.cmd = null
    this.caixa.classList.remove('form')
    this.inp.hidden = false
    this.inp.value = txt
    this.inp.placeholder = T('Procure uma ação, cena ou objeto… ou digite um comando')
    this.filtrar()
    this.inp.focus()
  },
  fontes () {
    const l = []
    for (const c of CMD.lista.values()) {
      if (c.nome === 'editor.comandos') continue
      l.push({ ic: { cena: 'scene', objeto: 'empty', componente: 'plus', variavel: 'sparkle', hud: 'hud', molde: 'molde', recurso: 'folder', projeto: 'gear', editor: 'star', animador: 'estados' }[c.grupo] || 'star', rot: T(c.rotulo), sub: c.nome, cmd: c.nome, peso: 0 })
    }
    for (const s of ED.P.scenes) if (s.id !== ED.sceneId) l.push({ ic: 'scene', rot: T('Abrir cena') + ' ' + s.name, sub: s.mode === '3d' ? '3D' : '2D', cmd: 'cena.abrir', args: { cena: s.id }, peso: 1 })
    for (const e of scene().ents) l.push({ ic: entIcon(e), rot: e.name, sub: T('Selecionar objeto'), cmd: 'objeto.selecionar', args: { objeto: e.id }, peso: 2 })
    for (const [k, v] of Object.entries(ENT_KINDS)) l.push({ ic: v[1], rot: T('Criar') + ' ' + T(v[0]).toLowerCase(), sub: v[2] ? T(v[2]) : 'objeto.criar ' + k, cmd: 'objeto.criar', args: { tipo: k }, peso: 1 })
    const e = selEnt()
    if (e) for (const [k, rot] of CMD_COMPS()) if (!e.c[k]) l.push({ ic: 'plus', rot: T('Adicionar') + ' ' + T(rot) + ' ' + T('em') + ' ' + e.name, sub: 'componente.adicionar', cmd: 'componente.adicionar', args: { objeto: e.id, componente: k }, peso: 3 })
    for (const [k, rot] of CMD_ABAS) l.push({ ic: 'star', rot: T('Ir pra aba') + ' ' + T(rot), sub: 'editor.aba ' + k, cmd: 'editor.aba', args: { aba: k }, peso: 3 })
    const acoes = [['exe', 'Exportar jogo .exe pra Windows', () => exportEXE()], ['exe', 'Exportar jogo pra Linux (.tar.gz)', () => exportLinux()], ['html', 'Exportar jogo em HTML', () => exportHTML()], ['export', 'Exportar jogo pra web (.zip)', () => exportWeb()], ['model', 'Exportar modelo 3D (.glb)', () => GLB.salvar()], ['save', 'Salvar projeto', () => saveProject(false)], ['save', 'Salvar projeto como', () => saveProject(true)], ['folder', 'Abrir projeto', () => openProjectDialog()], ['check', 'Benchmark da Rune', () => BENCH.perguntar()], ['help', 'Atalhos do teclado', () => showKeys()]]
    for (const [i, rot, fn] of acoes) l.push({ ic: i, rot: T(rot), sub: T('Menu'), acao: fn, pt: rot, peso: 1 })
    return l
  },
  filtrar () {
    const v = this.inp.value
    const q = cmdNorm(v)
    let l = []
    const tk = cmdTokens(v.trim())
    const c = tk.length && CMD.lista.get(tk[0])
    if (c && (tk.length > 1 || /\s$/.test(v))) {
      l.push({ ic: 'play', rot: T('Executar') + ': ' + v.trim(), sub: CMD.ajuda(c.nome), linha: v.trim() })
    } else if (!q) {
      const vistos = new Set()
      for (const r of CMD.hist.slice().reverse()) {
        const ch = r.nome + JSON.stringify(r.args)
        if (vistos.has(ch) || vistos.size >= 5) continue
        vistos.add(ch)
        l.push({ ic: 'undo', rot: T('Repetir') + ': ' + T(CMD.lista.get(r.nome).rotulo), sub: r.nome + ' ' + cmdArgsTexto(r.args), cmd: r.nome, args: r.args, direto: true, recente: true })
      }
      l = l.concat(this.fontes().filter(x => !x.args && x.cmd))
    } else {
      const pal = q.split(/\s+/)
      const pt = x => {
        const c = x.cmd ? CMD.lista.get(x.cmd) : null
        let t = c ? c.rotulo + ' ' + c.nome : ''
        const k = x.args && x.args.tipo && typeof ENT_KINDS !== 'undefined' ? ENT_KINDS[x.args.tipo] : null
        if (k) t += ' ' + k[0]
        if (x.pt) t += ' ' + x.pt
        return t
      }
      l = this.fontes().map(x => {
        const alvo = cmdNorm(x.rot + ' ' + (x.sub || '') + ' ' + pt(x))
        if (!pal.every(p => alvo.includes(p))) return null
        const rn = cmdNorm(x.rot)
        const ponto = (rn.startsWith(q) ? 0 : rn.split(/\s+/).some(w => w.startsWith(pal[0])) ? 1 : 2) * 10 + x.peso
        return Object.assign({ ponto }, x)
      }).filter(Boolean).sort((a, b) => a.ponto - b.ponto).slice(0, 60)
    }
    this.itens = l
    this.hl = 0
    this.desenhar()
  },
  desenhar () {
    this.lista.innerHTML = ''
    if (!this.itens.length) this.lista.append(h('div', { class: 'cmdp-vazio' }, T('Nada com esse nome. Dica: digite editor.comandos pra ver todos.')))
    this.itens.forEach((it, i) => {
      const b = h('button', { class: 'cmdp-it' + (i === this.hl ? ' hl' : '') + (it.recente ? ' rec' : ''), role: 'option', onclick: () => this.escolher(it), onpointermove: () => this.marcar(i) }, ic(it.ic), h('span', { class: 'tx' }, h('span', null, it.rot), it.sub ? h('span', { class: 'cmdp-sub' }, it.sub) : null))
      this.lista.append(b)
    })
    this.pe.innerHTML = ''
    this.pe.append(h('span', null, h('kbd', null, '↑↓'), ' ', T('escolher')), h('span', null, h('kbd', null, 'Enter'), ' ', T('fazer')), h('span', null, h('kbd', null, 'Tab'), ' ', T('escrever o comando')), h('span', { class: 'cmdp-dica' }, T('Tudo que muda o projeto dá pra desfazer com Ctrl+Z')))
  },
  marcar (i) {
    if (i === this.hl) return
    const bs = this.lista.children
    if (bs[this.hl]) bs[this.hl].classList.remove('hl')
    this.hl = i
    if (bs[i]) {
      bs[i].classList.add('hl')
      bs[i].scrollIntoView({ block: 'nearest' })
    }
  },
  tecla (ev) {
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault()
      const n = this.itens.length
      if (n) this.marcar((this.hl + (ev.key === 'ArrowDown' ? 1 : n - 1)) % n)
    } else if (ev.key === 'Enter') {
      ev.preventDefault()
      const it = this.itens[this.hl]
      if (it) this.escolher(it)
    } else if (ev.key === 'Tab') {
      ev.preventDefault()
      const it = this.itens[this.hl]
      if (it && it.cmd) {
        this.inp.value = it.cmd + ' ' + (it.args ? cmdArgsTexto(it.args) + ' ' : '')
        this.filtrar()
      }
    }
  },
  escolher (it) {
    if (it.acao) {
      this.fechar()
      setTimeout(() => it.acao(), 0)
      return
    }
    if (it.linha) return this.executar(() => CMD.linha(it.linha), it.linha.split(/\s/)[0])
    const c = CMD.lista.get(it.cmd)
    if (!c) return
    const falta = c.params.filter(p => !(it.args && it.args[p.k] !== undefined) && p.pad === undefined && !p.opc)
    if (!falta.length && (it.args || !c.params.length)) return this.executar(() => CMD.run(c.nome, it.args || {}), c.nome)
    this.form(c, it.args || {})
  },
  form (c, pre) {
    this.modo = 'form'
    this.cmd = c
    this.caixa.classList.add('form')
    this.inp.hidden = true
    this.lista.innerHTML = ''
    const campos = new Map()
    const r = {}
    const ler = () => {
      const a = {}
      for (const [k, el] of campos) {
        const v = el.type === 'checkbox' ? el.checked : el.value
        if (v !== '' || el.type === 'checkbox') a[k] = v
      }
      return a
    }
    const corpo = h('div', { class: 'cmdp-form' }, h('div', { class: 'cmdp-ftit' }, h('b', null, T(c.rotulo)), h('code', null, c.nome)), c.desc ? h('p', { class: 'hint' }, T(c.desc)) : null)
    for (const p of c.params) {
      let el
      let atual = pre[p.k]
      if (atual === undefined && p.pad !== undefined) atual = typeof p.pad === 'function' ? p.pad(r) : p.pad
      if (p.t === 'cena' && atual) atual = (sceneById(atual) || {}).name || atual
      if (p.t === 'objeto' && atual) atual = (ent(atual) || {}).name || atual
      if (p.t === 'hud' && atual) atual = ((ED.P.huds || []).find(x => x.id === atual) || {}).nome || atual
      const muda = ['objeto', 'hud', 'cena', 'peca'].includes(p.t)
      if (p.t === 'bool') el = h('input', { type: 'checkbox', checked: !!atual })
      else if (p.op && p.t !== 'texto') {
        el = h('select', { class: 'in' })
        const ops = cmdOpcoes(p, r)
        if (p.opc) el.append(h('option', { value: '' }, '—'))
        else if (atual === undefined || atual === null || !ops.some(o => String(o[0]) === String(atual))) el.append(h('option', { value: '', disabled: true, selected: true }, T('Escolha…')))
        for (const [v, rot] of ops) el.append(h('option', { value: v }, T(rot)))
        if (atual !== undefined && atual !== null && ops.some(o => String(o[0]) === String(atual))) el.value = atual
        if (muda) el.onchange = () => this.form(c, Object.assign({}, pre, ler(), p.t === 'hud' ? { peca: undefined } : {}))
      } else {
        el = h('input', { class: 'in', spellcheck: 'false', type: p.t === 'num' ? 'number' : 'text', value: atual === undefined || atual === null ? '' : typeof atual === 'object' ? JSON.stringify(atual) : atual, placeholder: p.opc ? T('opcional') : '' })
        if (p.op) {
          const dl = h('datalist', { id: 'cmdp-dl-' + p.k }, cmdOpcoes(p, r).map(o => h('option', { value: o[0] }, o[1] !== o[0] ? T(o[1]) : '')))
          corpo.append(dl)
          el.setAttribute('list', dl.id)
        }
      }
      if (el.value !== '' && p.t !== 'bool') {
        try {
          r[p.k] = cmdConverte(p, el.value, r)
        } catch (err) {
          r[p.k] = undefined
        }
      }
      campos.set(p.k, el)
      corpo.append(h('label', { class: 'cmdp-campo' }, h('span', null, T(p.rot)), el))
    }
    const ir = h('button', { class: 'cmdp-ir', onclick: () => this.executar(() => CMD.run(c.nome, Object.assign({}, pre, ler())), c.nome) }, T('Fazer'))
    const volta = h('button', { class: 'cmdp-volta', onclick: () => this.voltar('') }, T('Voltar'))
    corpo.append(h('div', { class: 'cmdp-acts' }, volta, ir))
    corpo.onkeydown = ev => {
      if (ev.key === 'Enter' && ev.target.tagName !== 'BUTTON') {
        ev.preventDefault()
        ir.click()
      }
    }
    this.lista.append(corpo)
    this.pe.innerHTML = ''
    this.pe.append(h('span', null, h('kbd', null, 'Enter'), ' ', T('fazer')), h('span', null, h('kbd', null, 'Esc'), ' ', T('voltar')), h('span', { class: 'cmdp-dica' }, T('Pelo código')), h('code', { class: 'cmdp-cod' }, 'RuneEditor.cmd("' + c.nome + '", {…})'))
    const f = corpo.querySelector('input, select')
    if (f) f.focus()
    else ir.focus()
  },
  executar (fn, nome) {
    const c = CMD.lista.get(nome)
    let r
    try {
      r = fn()
    } catch (err) {
      toast(err.message, 'err', 5000)
      return
    }
    if (c && c.ler) return this.mostrar(c, r)
    this.fechar()
    toast(T('Feito') + ': ' + T(c ? c.rotulo : nome) + (c && !c.sem ? ' · ' + T('Ctrl+Z desfaz') : ''), 'ok', 2200)
  },
  mostrar (c, r) {
    this.modo = 'resultado'
    this.caixa.classList.add('form')
    this.inp.hidden = true
    this.lista.innerHTML = ''
    const txt = JSON.stringify(r, null, 2)
    const pre = h('pre', { class: 'cmdp-res' }, txt)
    const copia = h('button', { class: 'cmdp-volta', onclick: () => {
      navigator.clipboard.writeText(txt).then(() => toast(T('Copiado.'), 'ok', 1500), () => toast(T('Não deu pra copiar.'), 'err'))
    } }, T('Copiar'))
    this.lista.append(h('div', { class: 'cmdp-form' }, h('div', { class: 'cmdp-ftit' }, h('b', null, T(c.rotulo)), h('code', null, c.nome)), pre, h('div', { class: 'cmdp-acts' }, copia, h('button', { class: 'cmdp-ir', onclick: () => this.voltar('') }, T('Voltar')))))
    this.pe.innerHTML = ''
    this.pe.append(h('span', null, h('kbd', null, 'Esc'), ' ', T('voltar')))
    this.lista.querySelector('.cmdp-ir').focus()
  }
}
function cmdArgsTexto (a) {
  return Object.entries(a || {}).map(([k, v]) => {
    const s = typeof v === 'object' ? JSON.stringify(v) : String(v)
    return k + '=' + (/[\s"']/.test(s) || s === '' ? '"' + s.replace(/"/g, '\\"') + '"' : s)
  }).join(' ')
}

window.RuneEditor = {
  cmd: (nome, a) => CMD.run(nome, a),
  linha: txt => CMD.linha(txt),
  grupo: fn => CMD.grupo(fn),
  comandos: () => CMD.todos(),
  ajuda: nome => CMD.ajuda(nome),
  historico: () => CMD.hist.slice(),
  ouvir: f => {
    CMD.ouvintes.push(f)
    return () => {
      CMD.ouvintes = CMD.ouvintes.filter(x => x !== f)
    }
  },
  desfazer: () => undo(),
  refazer: () => redo(),
  paleta: txt => PALETA.abrir(txt)
}

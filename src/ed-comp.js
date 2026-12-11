function compAsset (id) {
  return ED.P.assets.find(a => a.id === id && a.type === 'componente') || null
}
function compModelo (three) {
  const eixo = three ? 'ry' : 'rz'
  return `const campos = {
  velocidade: 90,
  sentido: tipo.lista('horário', ['horário', 'anti-horário']),
  parado: false
}

function aCadaQuadro (e, dt) {
  if (campos.parado) return
  const s = campos.sentido === 'horário' ? 1 : -1
  e.${eixo} += campos.velocidade * s * dt
}
`
}
async function compNovo (e) {
  const nomes = ED.P.assets.map(x => x.name)
  const v = await promptText('Novo componente', 'Um componente é um código que você escreve uma vez e coloca em quantos objetos quiser. Os campos dele aparecem no Inspetor de cada objeto.', uniqueName(T('Girar'), nomes))
  if (!v) return null
  mark()
  const a = { id: R.uid('a'), type: 'componente', name: uniqueName(v, nomes), code: compModelo(is3D()) }
  ED.P.assets.push(a)
  await ED.A.add(a)
  if (e) compPor(e, a, true)
  assetsChanged()
  touch()
  refresh('assets', 'insp', 'hier')
  CODE.open({ k: 'comp', id: a.id })
  return a
}
function compPor (e, a, semMarca) {
  if (!e || !a) return
  if ((e.comps || []).some(cp => cp.ref === a.id)) {
    toast(`“${e.name}” ${T('já tem o componente')} “${a.name}”.`)
    return
  }
  if (!semMarca) mark()
  e.comps = e.comps || []
  e.comps.push({ ref: a.id, v: {} })
  ED.closed['cp:' + a.id] = false
  touch()
  refresh('insp', 'hier')
  VIEW.dirty = true
}
function compTirar (e, cp) {
  mark()
  e.comps = (e.comps || []).filter(x => x !== cp)
  if (!e.comps.length) delete e.comps
  touch()
  refresh('insp', 'hier')
}
function compApagarRefs (ids) {
  const tira = e => {
    if (!e || !e.comps) return
    e.comps = e.comps.filter(cp => !ids.has(cp.ref))
    if (!e.comps.length) delete e.comps
  }
  for (const s of ED.P.scenes) for (const e of s.ents) tira(e)
  for (const a of ED.P.assets) if (a.type === 'molde') tira(a.ent)
}
function compVista (cp, lista) {
  const pad = {}
  for (const c of lista) pad[c.k] = c.padrao
  return new Proxy({}, {
    get: (t, k) => Object.prototype.hasOwnProperty.call(cp.v, k) ? cp.v[k] : pad[k],
    set: (t, k, x) => {
      cp.v[k] = x
      return true
    }
  })
}
function compCampo (I, e, cp, view, c) {
  const id = e.id + 'cp' + cp.ref
  const on = () => {
    VIEW.dirty = true
  }
  const L = c.rotulo
  const k = c.k
  const t = c.__tipo
  if (t === 'num' || t === 'int') {
    const passo = t === 'int' ? 1 : Number.isInteger(c.padrao) && Math.abs(c.padrao) >= 2 ? 1 : 0.01
    return I.row(L, I.num(view, k, { id, int: t === 'int', on }), I.scrub(L, view, k, passo, { int: t === 'int', on }))
  }
  if (t === 'range') {
    const inteiro = [c.min, c.max, c.padrao].every(Number.isInteger) && c.max - c.min >= 10
    return I.row(L, I.range(view, k, [c.min, c.max, inteiro ? 1 : (c.max - c.min) / 100], on))
  }
  if (t === 'bool') return I.row(L, I.toggle(view, k, on))
  if (t === 'color') return I.row(L, I.color(view, k, on))
  if (t === 'select') return I.row(L, I.select(view, k, c.opcoes, on))
  if (t === 'str') return I.row(L, I.text(view, k, {}))
  if (t === 'entity') return I.row(L, I.select(view, k, [['', T('— ninguém —')]].concat(scene().ents.filter(x => x !== e).map(x => [x.name, x.name])), on))
  if (t === 'image' || t === 'audio') return I.row(L, I.asset(view, k, t, on))
  if (t === 'molde') return I.row(L, I.select(view, k, [['', T('— nenhum —')]].concat(assetsOf('molde').map(m => [m.id, m.name])), on))
  return null
}
function compSecoes (I, box, e) {
  const lista = e.comps || []
  lista.forEach((cp, i) => {
    const a = compAsset(cp.ref)
    cp.v = cp.v || {}
    const body = []
    if (!a) body.push(h('div', { class: 'notice' }, T('Esse componente foi apagado dos Recursos.')))
    else {
      const lc = R.lerCampos(a.code)
      if (lc.erro) body.push(h('div', { class: 'notice' }, T('Os campos têm um erro:') + ' ' + lc.erro))
      const vis = lc.lista.filter(c => c.__tipo !== 'fixo')
      const view = compVista(cp, lc.lista)
      for (const c of vis) {
        const el = compCampo(I, e, cp, view, c)
        if (el) body.push(el)
      }
      if (!vis.length && !lc.erro) body.push(h('div', { class: 'hint' }, T('Sem campos ainda. Escreva const campos = { vida: 10 } no código e eles aparecem aqui.')))
      body.push(h('button', { class: 'bsm', style: { marginTop: '6px' }, 'data-comp-codigo': a.id, onclick: () => CODE.open({ k: 'comp', id: a.id }) }, ic('code'), h('span', null, T('Editar código'))))
    }
    const tools = h('button', { class: 'bsm', title: T('Opções') }, ic('dots'))
    tools.onclick = ev => {
      ev.stopPropagation()
      menu(tools, [
        a ? { label: 'Editar código', icon: 'code', act: () => CODE.open({ k: 'comp', id: a.id }) } : null,
        { label: 'Restaurar padrões', icon: 'undo', act: () => {
          mark()
          cp.v = {}
          touch()
          refresh('insp')
        } },
        { label: 'Subir', icon: 'chev', disabled: i === 0, act: () => {
          mark()
          lista.splice(i, 1)
          lista.splice(i - 1, 0, cp)
          touch()
          refresh('insp')
        } },
        '-',
        { label: 'Remover componente', icon: 'trash', act: () => compTirar(e, cp) }
      ].filter(Boolean))
    }
    box.append(I.sec('cp:' + cp.ref, a ? a.name : T('Componente sumiu'), 'code', '#2c7a64', body, tools))
  })
}
function compItensMenu (e) {
  const meus = ED.P.assets.filter(a => a.type === 'componente' && !(e.comps || []).some(cp => cp.ref === a.id))
  const out = [{ head: T('Seus componentes') }]
  for (const a of meus) out.push({ label: a.name, icon: 'code', color: '#2c7a64', sub: T('Componente seu'), act: () => compPor(e, a) })
  out.push({ label: T('Novo componente…'), icon: 'plus', sub: T('Código seu, com campos no Inspetor'), act: () => compNovo(e) })
  out.push('-', { head: T('Prontos da Rune') })
  return out
}

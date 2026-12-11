const GERA_CAMPOS = {
  cidade: ['quarteiroes', 'quadra', 'rua', 'alturaMin', 'alturaMax', 'centro', 'densidade', 'parques', 'estilo', 'janelasAcesas', 'postes', 'arvores', 'carros', 'solidos', 'balanco'],
  floresta: ['quantidade', 'raio', 'especie', 'tamMin', 'tamMax', 'espaco', 'pedras', 'achatar', 'cor', 'solidos', 'balanco'],
  rochas: ['quantidade', 'raio', 'tamMin', 'tamMax', 'espaco', 'achatar', 'cor', 'solidos']
}
const GERA_ED = {
  campo (g, f) {
    if (f === 'tipo' || f === 'semente') return true
    return (GERA_CAMPOS[g.tipo || 'cidade'] || GERA_CAMPOS.cidade).includes(f)
  },
  filhos (g) {
    return scene().ents.filter(e => e.ger === g.id)
  },
  async gerar (g, op) {
    const s = scene()
    if (!g || !g.c.gerador || s.mode !== '3d') return 0
    if (!(op && op.semMarca)) mark()
    const t0 = performance.now()
    const velhos = new Set(this.filhos(g).map(e => e.id))
    let i = s.ents.length - 1
    while (i >= 0) {
      if (velhos.has(s.ents[i].id)) s.ents.splice(i, 1)
      i--
    }
    const novos = []
    const assetsNovos = []
    const H = {
      ent: (nome, props, comps, pai) => {
        const e = R.newEntity(nome, '3d')
        Object.assign(e, props || {})
        Object.assign(e.c, comps || {})
        e.pai = (pai || g).id
        e.ger = g.id
        s.ents.push(e)
        novos.push(e)
        return e
      },
      pasta: (nome, pai) => {
        const e = H.ent(nome, { x: g.x || 0, y: g.y || 0, z: g.z || 0 }, {}, pai)
        e.pasta = true
        return e
      },
      tex: (chave, nome, fazer) => {
        const ex = ED.P.assets.find(a => a.type === 'image' && a.geraChave === chave)
        if (ex) return ex.id
        const cv = fazer()
        const a = { id: R.uid('a'), type: 'image', name: T(nome), frames: [cv.toDataURL('image/png')], fps: 8, geraChave: chave }
        ED.P.assets.push(a)
        assetsNovos.push(a)
        return a.id
      }
    }
    let n = 0
    try {
      n = R.geraRodar(g.c.gerador, H, { x: g.x || 0, y: g.y || 0, z: g.z || 0, pai: g })
    } catch (err) {
      toast(T('O gerador falhou') + ': ' + err.message, 'err', 6000)
    }
    g.grupo = true
    const usadas = new Set()
    for (const e of s.ents) if (e.c.mesh && e.c.mesh.tex) usadas.add(e.c.mesh.tex)
    for (const sc of ED.P.scenes) if (sc !== s) for (const e of sc.ents) if (e.c.mesh && e.c.mesh.tex) usadas.add(e.c.mesh.tex)
    const antes = ED.P.assets.length
    ED.P.assets = ED.P.assets.filter(a => !a.geraChave || usadas.has(a.id))
    if (assetsNovos.length || ED.P.assets.length !== antes) assetsChanged()
    for (const a of assetsNovos) await ED.A.add(a)
    touch()
    refresh('hier', 'insp', 'assets')
    VIEW.dirty = true
    this.ultimo = { objetos: novos.length, ms: Math.round(performance.now() - t0), n }
    if (!(op && op.quieto)) toast(`${T('Gerado')}: ${novos.length} ${T('objetos')} (${T('semente')} ${g.c.gerador.semente}) · ${this.ultimo.ms} ms`, 'ok', 3500)
    return novos.length
  },
  soltar (g) {
    if (!g || !g.c.gerador) return
    mark()
    for (const e of this.filhos(g)) delete e.ger
    delete g.c.gerador
    touch()
    refresh('hier', 'insp')
    toast(T('Pronto: agora são objetos normais (o gerador saiu)'), 'ok', 3500)
  },
  botoes (e, body) {
    const g = e.c.gerador
    const n = this.filhos(e).length
    body.push(h('div', { class: 'row2', style: { marginTop: '6px', display: 'flex', gap: '6px', flexWrap: 'wrap' } },
      h('button', { class: 'bsm', 'data-gerar': '', onclick: () => this.gerar(e) }, ic('redo'), h('span', null, T('Gerar de novo'))),
      h('button', { class: 'bsm', 'data-semente': '', onclick: () => {
        mark()
        g.semente = Math.floor(Math.random() * 99999) + 1
        this.gerar(e, { semMarca: true })
      } }, ic('dice'), h('span', null, T('Outra semente'))),
      h('button', { class: 'bsm', 'data-soltar': '', onclick: () => this.soltar(e) }, ic('unlock'), h('span', null, T('Soltar (virar objetos normais)')))))
    body.push(h('div', { class: 'hint' }, `${n} ${T('objetos gerados')}. ${T('Mudou um campo? Clique em Gerar de novo. A mesma semente sempre dá o mesmo resultado. Os objetos gerados são normais: dá pra mexer, apagar e trocar a textura, mas Gerar de novo refaz tudo que o gerador criou.')}`))
  }
}

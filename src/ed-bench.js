const BENCH = {
  rodando: false,
  async perf3D () {
    if (this.perfilRodando) return
    const jogo = ED.game
    const r = jogo ? jogo.r3 : VIEW.r3
    if (!is3D() || !r?.ok) return toast(T('Abra uma cena 3D para medir o renderizador.'))
    this.perfilRodando = true
    toast(T('Medindo desempenho da cena 3D…'))
    const p = r.iniciarPerfil()
    try {
      let i = 0
      while (i < 1001 && r.ok && (jogo ? ED.game === jogo : !ED.game && VIEW.r3 === r)) {
        await this.quadro()
        if (!jogo && r.ok && VIEW.r3 === r && is3D()) VIEW.draw()
        i++
      }
      if (r.perfilAtivo !== p) return
      const dados = r.encerrarPerfil()
      const json = JSON.stringify(dados, null, 2)
      const body = h('pre', { style: { maxHeight: '52vh', overflow: 'auto', minWidth: 'min(440px, 70vw)' } }, json)
      const baixar = await modal({ title: T('Perfil de desempenho 3D'), body, acts: [{ label: T('Fechar'), value: false }, { label: T('Baixar JSON'), value: true, kind: 'pri' }] })
      if (baixar) await saveBlob('Rune-perfil.json', new Blob([json], { type: 'application/json' }), 'JSON', '.json', 'application/json')
    } finally {
      if (r.perfilAtivo === p) r.encerrarPerfil()
      this.perfilRodando = false
    }
  },
  CATS: [['estabilidade', 'Estabilidade', 20], ['desempenho', 'Desempenho', 20], ['visual', 'Qualidade visual', 20], ['geometria', 'Precisão geométrica', 15], ['usabilidade', 'Usabilidade', 15], ['compat', 'Compatibilidade', 10]],
  espera (ms) {
    return new Promise(r => setTimeout(r, ms || 0))
  },
  quadro () {
    return new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)))
  },
  agora () {
    return performance.now()
  },
  canon (o) {
    if (Array.isArray(o)) return '[' + o.map(x => this.canon(x)).join(',') + ']'
    if (o && typeof o === 'object') return '{' + Object.keys(o).filter(k => o[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + this.canon(o[k])).join(',') + '}'
    return JSON.stringify(o === undefined ? null : o)
  },
  hash (s) {
    let h = 2166136261
    let i = 0
    while (i < s.length) {
      h ^= s.charCodeAt(i)
      h = Math.imul(h, 16777619)
      i++
    }
    return (h >>> 0).toString(16) + ':' + s.length
  },
  foto () {
    return this.hash(snapProj())
  },
  mem () {
    const m = performance.memory
    return m ? Math.round(m.usedJSHeapSize / 1048576) : null
  },
  faixa (v, pontos) {
    for (const [lim, p] of pontos) if (v >= lim) return p
    return 0
  },
  async novo (modo) {
    await openProject(R.newProject('Benchmark', modo || '3d'), { fresh: true })
    await this.quadro()
  },
  gl () {
    return VIEW.r3 && VIEW.r3.ok ? VIEW.r3.gl : null
  },
  async vista (n) {
    if (!is3D()) {
      VIEW.dirty = true
      VIEW.draw()
    }
    const gl = this.gl()
    VIEW.draw()
    if (gl) gl.finish()
    VIEW.draw()
    if (gl) gl.finish()
    const t0 = this.agora()
    let i = 0
    while (i < n) {
      VIEW.draw()
      if (gl) gl.finish()
      i++
    }
    const ms = (this.agora() - t0) / n
    await this.quadro()
    return ms
  },
  lote (n, unicas) {
    const s = scene()
    const tipos = ['cube', 'sphere', 'cylinder', 'cone', 'torus', 'prisma']
    const lado = Math.ceil(Math.sqrt(n))
    let i = 0
    while (i < n) {
      const e = R.newEntity('Peça ' + (i + 1), '3d')
      const x = (i % lado - lado / 2) * 1.6
      const z = (Math.floor(i / lado) - lado / 2) * 1.6
      Object.assign(e, { x, y: 0.5, z })
      const m = R.newComp('mesh')
      if (unicas) {
        m.shape = 'editavel'
        m.geo = R.R3D.primGeo('sphere')
        m.geo.v = m.geo.v.map(p => [p[0] * (0.9 + 0.2 * Math.random()), p[1], p[2]])
      } else m.shape = tipos[i % tipos.length]
      m.color = ['#e07a5f', '#3d7fe0', '#81b29a', '#f2cc8f', '#b48cff'][i % 5]
      e.c.mesh = m
      s.ents.push(e)
      i++
    }
  },
  tecla (key, o) {
    const op = o || {}
    const ev = new KeyboardEvent('keydown', { key, code: op.code || '', ctrlKey: !!op.ctrl, shiftKey: !!op.shift, bubbles: true, cancelable: true })
    const alvo = op.alvo || document.activeElement || document.body
    alvo.dispatchEvent(ev)
  },
  async digitar (inp, txt) {
    inp.value = txt
    inp.dispatchEvent(new Event('input', { bubbles: true }))
    await this.espera(30)
    inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    await this.espera(80)
  },
  lum (cv) {
    const c = document.createElement('canvas')
    c.width = 96
    c.height = 54
    const g = c.getContext('2d')
    g.drawImage(cv, 0, 0, 96, 54)
    const d = g.getImageData(0, 0, 96, 54).data
    let s = 0
    let s2 = 0
    let i = 0
    while (i < d.length) {
      const l = (d[i] + d[i + 1] + d[i + 2]) / 3
      s += l
      s2 += l * l
      i += 4
    }
    const n = d.length / 4
    const m = s / n
    return { media: m, varia: Math.sqrt(Math.max(0, s2 / n - m * m)) }
  },
  captura (cv) {
    const c = document.createElement('canvas')
    c.width = 320
    c.height = Math.round(320 * cv.height / Math.max(1, cv.width))
    c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height)
    return c.toDataURL('image/jpeg', 0.82)
  },
  f1 (v) {
    return String(Math.round((Number(v) || 0) * 10) / 10)
  },
  item (cat, nome, ok, pontos, max, valor, detalhe) {
    const r = { cat, nome, ok: ok === null ? null : !!ok, pontos: Math.max(0, Math.min(max, pontos >= max - 1e-9 ? max : Math.round(pontos * 10) / 10)), max, valor: valor === undefined ? '' : valor, detalhe: detalhe || '' }
    this.res.push(r)
    this.log((ok === null ? '·' : ok ? '✓' : '✗') + ' ' + T(nome) + (valor !== undefined && valor !== '' ? ' — ' + valor : ''))
    return r
  },
  log (t) {
    if (!this.ui) return
    this.ui.passos.append(h('div', null, t))
    this.ui.passos.scrollTop = 1e9
  },
  fase (t) {
    if (this.ui) this.ui.fase.textContent = T(t)
  },
  async testeEstabilidade () {
    this.fase('Estabilidade: criar, desfazer, salvar e reabrir')
    await this.novo('3d')
    const antes = scene().ents.length
    const tipos = ['cube', 'sphere', 'cylinder', 'cone', 'torus', 'plane', 'light', 'empty', 'prisma', 'rampa']
    let t0 = this.agora()
    let i = 0
    while (i < 100) {
      makeEnt(tipos[i % tipos.length], { x: (i % 10) * 2, y: 0, z: Math.floor(i / 10) * 2 })
      i++
    }
    const tc = this.agora() - t0
    const ids = new Set(scene().ents.map(e => e.id))
    const ok1 = scene().ents.length === antes + 100 && ids.size === scene().ents.length
    this.item('estabilidade', 'Criar 100 objetos seguidos', ok1, ok1 ? this.faixa(-tc, [[-1500, 4], [-4000, 3], [-10000, 2], [-1e9, 1]]) : 0, 4, Math.round(tc) + ' ms')
    await this.quadro()
    resetUndo()
    const fotos = [this.foto()]
    const ents = () => scene().ents.filter(e => e.c.mesh)
    i = 0
    t0 = this.agora()
    while (i < 50) {
      const tipo = i % 5
      const alvo = ents()[i % Math.max(1, ents().length)]
      if (tipo === 0) makeEnt('cube', { x: i, y: 2, z: -i })
      else if (tipo === 1) {
        mark()
        alvo.x = (alvo.x || 0) + 1.25
        touch()
      } else if (tipo === 2) {
        mark()
        alvo.name = 'Renomeado ' + i
        touch()
      } else if (tipo === 3) {
        SEL.definir([alvo.id])
        delVarios()
      } else {
        mark()
        alvo.c.particles = R.newComp('particles')
        touch()
      }
      fotos.push(this.foto())
      i++
    }
    const nivel = UNDO.st.length
    let iguais = 0
    i = 49
    while (i >= 0) {
      undo()
      if (this.foto() === fotos[i]) iguais++
      i--
    }
    const volta = this.foto() === fotos[0]
    i = 1
    let iguais2 = 0
    while (i <= 50) {
      redo()
      if (this.foto() === fotos[i]) iguais2++
      i++
    }
    const td = this.agora() - t0
    const ok2 = volta && iguais === 50 && iguais2 === 50
    this.item('estabilidade', 'Desfazer e refazer 50 operações', ok2, ok2 ? 5 : (iguais + iguais2) / 100 * 3, 5, `${iguais}/50 ${T('desfeitas')}, ${iguais2}/50 ${T('refeitas')}`, `${T('níveis guardados')}: ${nivel}. ${Math.round(td)} ms`)
    await this.quadro()
    const txt = serial(ED.P)
    t0 = this.agora()
    await openProjectFile(new File([txt], 'benchmark.rune', { type: 'application/json' }), null, true)
    const ta = this.agora() - t0
    const ok3 = this.canon(JSON.parse(serial(ED.P))) === this.canon(JSON.parse(txt))
    this.item('estabilidade', 'Salvar, fechar e reabrir igualzinho', ok3, ok3 ? 5 : 0, 5, ok3 ? T('idêntico') + ` (${Math.round(txt.length / 1024)} KB, ${Math.round(ta)} ms)` : T('mudou ao reabrir'))
    let ok4 = false
    let backup = null
    try {
      backup = await DB.get('autosave')
      mark()
      scene().ents[0].name = 'Teste da cópia automática'
      touch()
      this.rodando = false
      await autosave()
      this.rodando = true
      const rec = await DB.get('autosave')
      ok4 = !!rec && JSON.parse(rec.json).scenes.some(s => s.ents.some(e => e.name === 'Teste da cópia automática'))
    } catch (err) {
      ok4 = false
    } finally {
      this.rodando = true
      try {
        if (backup) await DB.set('autosave', backup)
        else await DB.del('autosave')
      } catch (err) {
        backup = null
      }
    }
    this.item('estabilidade', 'Cópia automática pra recuperar depois de um crash', ok4, ok4 ? 3 : 0, 3, ok4 ? T('guarda a última mudança') : T('não guardou'))
  },
  async testeGeometria () {
    this.fase('Geometria: extrusão, verificação e conserto')
    await this.novo('3d')
    const cubo = makeEnt('cube', { x: 0, y: 0, z: 0 })
    select(cubo.id)
    MESHED.enter(cubo)
    const g = cubo.c.mesh.geo
    const topo = g.f.findIndex(f => f.every(i => g.v[i][1] > 0.4))
    MESHED.setMode('face')
    MESHED.selF = new Set([topo])
    MESHED.extrude()
    let O = MESHED.op
    if (O) {
      O.vs.forEach((vi, k) => {
        const p = O.orig[k]
        g.v[vi] = [p[0] + O.n[0] * 0.5, p[1] + O.n[1] * 0.5, p[2] + O.n[2] * 0.5]
      })
      MESHED.confirm()
    }
    const r1 = GEOCHECK.analisa(cubo.c.mesh.geo)
    const ok1 = !!O && r1.vertices === 12 && r1.faces === 10 && !r1.problemas && !r1.bordas
    this.item('geometria', 'Extrudar uma face', ok1, ok1 ? 4 : r1.problemas ? 1 : 2, 4, `${r1.vertices} ${T('vértices')}, ${r1.faces} ${T('faces')}`, GEOCHECK.texto(r1))
    MESHED.exit()
    const placa = makeEnt('plane', { x: 4, y: 0, z: 0 })
    select(placa.id)
    MESHED.enter(placa)
    const gp = placa.c.mesh.geo
    const f0 = gp.f[0]
    MESHED.setMode('edge')
    MESHED.extrudeEdges([ekey(f0[0], f0[1])])
    O = MESHED.op
    if (O) {
      O.vs.forEach((vi, k) => {
        const p = O.orig[k]
        gp.v[vi] = [p[0], p[1] + 0.6, p[2]]
      })
      MESHED.confirm()
    }
    const r2 = GEOCHECK.analisa(placa.c.mesh.geo)
    const ok2 = !!O && r2.faces === 2 && r2.vertices === 6 && !r2.problemas
    this.item('geometria', 'Extrudar uma aresta', ok2, ok2 ? 3 : 1, 3, `${r2.vertices} ${T('vértices')}, ${r2.faces} ${T('faces')}`, GEOCHECK.texto(r2))
    MESHED.exit()
    this.item('geometria', 'Extrudar um vértice sozinho', null, 0, 0, T('não existe na Rune'), T('A malha da Rune é feita só de faces, então um vértice sozinho não vira aresta. Extrude a face ou a aresta.'))
    const ruim = R.R3D.primGeo('cube')
    ruim.f[0] = ruim.f[0].slice().reverse()
    ruim.v.push(ruim.v[0].slice(), [3, 0, 0], [3, 1, 0], [NaN, 0, 0], [9, 9, 9])
    ruim.f.push([8, 9, 10], [1, 1, 2], [11, 2, 3])
    const r3 = GEOCHECK.analisa(ruim)
    const achou = [r3.duplicados >= 1, r3.degeneradas >= 2, r3.invertidas >= 1, r3.nan === 1, r3.soltos >= 1]
    const n3 = achou.filter(Boolean).length
    this.item('geometria', 'Achar problemas numa malha estragada', n3 === 5, n3 / 5 * 4, 4, `${n3}/5 ${T('tipos de problema achados')}`, GEOCHECK.texto(r3))
    GEOCHECK.conserta(ruim)
    const r4 = GEOCHECK.analisa(ruim)
    const ok4 = !r4.problemas && r4.faces === 7
    this.item('geometria', 'Consertar a malha', ok4, ok4 ? 2 : 0, 2, ok4 ? T('limpa') : GEOCHECK.texto(r4))
    const bola = R.R3D.primGeo('sphere')
    const r5 = GEOCHECK.analisa(bola)
    const cub = makeEnt('cube', { x: -4, y: 0, z: 0 })
    select(cub.id)
    MESHED.enter(cub)
    MESHED.selectAll()
    let ok6 = true
    try {
      MESHED.subdivide()
    } catch (err) {
      ok6 = false
    }
    const r6 = GEOCHECK.analisa(cub.c.mesh.geo)
    MESHED.exit()
    const ok5 = !r5.problemas && ok6 && !r6.problemas && r6.faces > 6
    this.item('geometria', 'Formas prontas e subdividir sem estragar', ok5, ok5 ? 2 : 0, 2, `${T('esfera')}: ${r5.problemas ? GEOCHECK.texto(r5) : T('limpa')} · ${T('subdividido')}: ${r6.faces} ${T('faces')}`, r6.problemas ? GEOCHECK.texto(r6) : '')
    await this.novo('3d')
    const assina = g => GERA_ED.filhos(g).map(e => e.name + ':' + Math.round((e.x || 0) * 100) + ',' + Math.round((e.y || 0) * 100) + ',' + Math.round((e.z || 0) * 100) + ':' + Math.round((e.sy || 1) * 100)).join('|')
    const cid = makeEnt('cidade', { x: 0, y: 0, z: 0 })
    Object.assign(cid.c.gerador, { semente: 314, quarteiroes: 3 })
    const tG = performance.now()
    await GERA_ED.gerar(cid, { quieto: true, semMarca: true })
    const msG = performance.now() - tG
    const a1 = assina(cid)
    await GERA_ED.gerar(cid, { quieto: true, semMarca: true })
    const a2 = assina(cid)
    cid.c.gerador.semente = 315
    await GERA_ED.gerar(cid, { quieto: true, semMarca: true })
    const a3 = assina(cid)
    const flo = makeEnt('floresta', { x: 200, y: 0, z: 0 })
    flo.c.gerador.semente = 9
    await GERA_ED.gerar(flo, { quieto: true, semMarca: true })
    const pe = makeEnt('rochas', { x: -200, y: 0, z: 0 })
    pe.c.gerador.semente = 9
    await GERA_ED.gerar(pe, { quieto: true, semMarca: true })
    const nF = GERA_ED.filhos(flo).length
    const nP = GERA_ED.filhos(pe).length
    const pedras = GERA_ED.filhos(pe).filter(e => e.c.mesh && e.c.mesh.geo).map(e => GEOCHECK.analisa(e.c.mesh.geo))
    const pedrasOk = pedras.length > 0 && pedras.every(r => !r.nan && !r.degeneradas && !r.naoManifold)
    const okG = a1.length > 0 && a1 === a2 && a1 !== a3 && nF > 30 && nP > 5 && pedrasOk
    await this.novo('3d')
    const pw = (x, z, sx, sz) => {
      const p = makeEnt('cube', { x, y: 0, z })
      Object.assign(p, { y: 1.5, sx, sy: 3, sz, solido: true })
    }
    pw(0, 0, 14, 0.6)
    pw(-7, 3, 0.6, 6)
    pw(7, 3, 0.6, 6)
    const tN = performance.now()
    const gN = R.navGrade(scene().ents, ED.A, 0, 0.4, 0.5, [[0, -4], [0, 4]])
    const caminho = R.navAchar(gN, [0, -4], [0, 4])
    const msN = performance.now() - tN
    let compN = 0
    if (caminho) caminho.forEach((q, k) => { if (k) compN += Math.hypot(q[0] - caminho[k - 1][0], q[1] - caminho[k - 1][1]) })
    const okN = !!caminho && compN > 12 && compN < 30
    this.item('geometria', 'Achar caminho desviando de parede (navegação)', okN, okN ? 2 : 0, 2, caminho ? `${caminho.length} ${T('pontos')} · ${compN.toFixed(1)} m · ${Math.round(msN)} ms` : T('sem caminho'))
    this.item('geometria', 'Geradores com semente (cidade, floresta, pedras)', okG, okG ? 3 : (a1 === a2 && a1.length ? 1.5 : 0), 3, `${a1.split('|').length} ${T('objetos na cidade')} (${Math.round(msG)} ms) · ${nF} ${T('na floresta')} · ${nP} ${T('pedras')}`, a1 === a2 ? (a1 !== a3 ? T('mesma semente dá a mesma cidade, outra semente dá outra') : T('sementes diferentes deram a mesma cidade')) : T('a mesma semente deu cidades diferentes'))
  },
  async testeEscala (completo) {
    const tam = completo ? [100, 500, 1000, 5000, 10000] : [100, 500, 1000]
    const linhas = []
    for (const n of tam) {
      this.fase('Desempenho')
      this.log(T('Cena com') + ' ' + n + ' ' + T('objetos') + '…')
      await this.novo('3d')
      let t0 = this.agora()
      this.lote(n, false)
      refresh('all')
      await this.quadro()
      const tCriar = this.agora() - t0
      const fps = 1000 / await this.vista(completo && n >= 5000 ? 4 : 8)
      const alvo = scene().ents.filter(e => e.c.mesh)[Math.floor(n / 2)]
      t0 = this.agora()
      select(alvo.id)
      const tSel = this.agora() - t0
      t0 = this.agora()
      mark()
      alvo.x += 0.5
      touch()
      refresh('hier', 'insp')
      const tOp = this.agora() - t0
      const snapKB = Math.round(snapProj().length / 1024)
      t0 = this.agora()
      const txt = serial(ED.P)
      const tSalvar = this.agora() - t0
      t0 = this.agora()
      await openProject(JSON.parse(txt), {})
      const tAbrir = this.agora() - t0
      await this.quadro()
      let fpsJogo = null
      if (n <= 5000) {
        try {
          await Promise.race([play(false), this.espera(15000)])
          let k = 0
          while (k < 40 && !(ED.game && ED.game.scene)) {
            await this.espera(100)
            k++
          }
          await this.espera(600)
          if (ED.game && ED.game.r3 && ED.game.r3.ok) {
            const g = ED.game.r3.gl
            ED.game.render()
            g.finish()
            const t1 = this.agora()
            let j = 0
            while (j < 6) {
              ED.game.render()
              g.finish()
              j++
            }
            fpsJogo = 1000 / ((this.agora() - t1) / 6)
          }
        } catch (err) {
          fpsJogo = null
        }
        stop()
        await this.espera(200)
      }
      linhas.push({ n, tCriar, fps, tSel, tOp, snapKB, tSalvar, tAbrir, fpsJogo, mem: this.mem(), undo: UNDO.st.length })
      this.log(`  ${n}: ${T('vista')} ${fps.toFixed(1)} qps · ${T('jogo')} ${fpsJogo ? fpsJogo.toFixed(1) + ' qps' : '—'} · ${T('uma ação')} ${Math.round(tOp)} ms · ${T('salvar')} ${Math.round(tSalvar)} ms · ${T('abrir')} ${Math.round(tAbrir)} ms`)
    }
    this.escala = linhas
    const de = n => linhas.find(l => l.n === n)
    const L1 = de(1000)
    this.item('desempenho', 'Vista do editor com 1.000 objetos', L1.fps >= 20, this.faixa(L1.fps, [[45, 6], [30, 5], [20, 3.5], [10, 2], [0, 0.5]]), 6, L1.fps.toFixed(1) + ' ' + T('quadros/s'))
    if (completo) {
      const L5 = de(5000)
      this.item('desempenho', 'Vista do editor com 5.000 objetos', L5.fps >= 15, this.faixa(L5.fps, [[30, 4], [20, 3], [10, 2], [4, 1], [0, 0.3]]), 4, L5.fps.toFixed(1) + ' ' + T('quadros/s'))
      const L10 = de(10000)
      this.item('desempenho', 'Teste de estresse: 10.000 objetos', L10.fps >= 5 && L10.tOp < 2000, this.faixa(L10.fps, [[20, 2], [8, 1.5], [3, 1], [0, 0.3]]), 2, `${L10.fps.toFixed(1)} ${T('quadros/s')}, ${T('uma ação')} ${Math.round(L10.tOp)} ms`)
    }
    this.item('desempenho', 'Uma ação com 1.000 objetos (mover, desfazer, lista)', L1.tOp < 150, this.faixa(-L1.tOp, [[-50, 3], [-150, 2.5], [-400, 1.5], [-1e9, 0.5]]), 3, Math.round(L1.tOp) + ' ms')
    this.item('desempenho', 'Salvar e abrir com 1.000 objetos', L1.tSalvar + L1.tAbrir < 1500, this.faixa(-(L1.tSalvar + L1.tAbrir), [[-500, 2], [-1500, 1.5], [-4000, 1], [-1e9, 0.3]]), 2, `${Math.round(L1.tSalvar)} + ${Math.round(L1.tAbrir)} ms`)
    this.item('desempenho', 'Jogo rodando com 1.000 objetos', !!L1.fpsJogo && L1.fpsJogo >= 25, L1.fpsJogo ? this.faixa(L1.fpsJogo, [[50, 3], [30, 2.5], [20, 1.8], [10, 1], [0, 0.3]]) : 0, 3, L1.fpsJogo ? L1.fpsJogo.toFixed(1) + ' ' + T('quadros/s') : T('não rodou'))
    this.fase('Desempenho: mesma forma repetida x formas únicas')
    await this.novo('3d')
    this.lote(2000, false)
    refresh('all')
    const fpsInst = 1000 / await this.vista(5)
    const lotes = VIEW.r3 ? VIEW.r3.instLotes || 0 : 0
    const vistos = VIEW.r3 ? VIEW.r3.desenhados || 0 : 0
    await this.novo('3d')
    this.lote(500, true)
    refresh('all')
    const fpsUni = 1000 / await this.vista(5)
    this.inst = { fpsInst, fpsUni, lotes, vistos }
    const nota = lotes ? T('Formas iguais são desenhadas juntas (instâncias): {a} objetos na tela viraram {b} desenhos.').replace('{a}', vistos).replace('{b}', lotes) : T('Este computador não aceitou instâncias, então cada objeto é desenhado sozinho.')
    this.item('desempenho', 'Mesma forma repetida (2.000) x formas únicas (500)', null, 0, 0, `${fpsInst.toFixed(1)} x ${fpsUni.toFixed(1)} ${T('quadros/s')}`, nota)
  },
  async testeTeclado () {
    this.fase('Usabilidade: 20 operações só com o teclado')
    await this.novo('3d')
    setTab('scene')
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur()
    const ops = []
    const op = async (nome, fazer, conferir) => {
      let ok = false
      try {
        const antes = await fazer()
        await this.espera(60)
        ok = !!(await conferir(antes))
      } catch (err) {
        ok = false
      }
      ops.push([nome, ok])
    }
    const n = () => scene().ents.length
    const corpo = { alvo: document.body }
    await op('Ctrl+K abre os comandos', () => this.tecla('k', Object.assign({ ctrl: true }, corpo)), () => PALETA.aberta)
    await op('Digitar "criar cubo" + Enter', async () => {
      const a = n()
      await this.digitar(PALETA.inp, 'objeto.criar cube')
      return a
    }, a => n() === a + 1 && selEnt() && selEnt().c.mesh)
    if (PALETA.aberta) PALETA.fechar()
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur()
    await op('W: ferramenta mover', () => {
      VIEW.setTool('rotate')
      this.tecla('w', corpo)
    }, () => VIEW.tool === 'move')
    await op('E: ferramenta girar', () => this.tecla('e', corpo), () => VIEW.tool === 'rotate')
    await op('R: ferramenta escalar', () => this.tecla('r', corpo), () => VIEW.tool === 'scale')
    await op('Seta pra direita empurra', () => {
      this.tecla('w', corpo)
      const x = selEnt().x
      this.tecla('ArrowRight', corpo)
      return x
    }, x => selEnt().x !== x)
    await op('Shift+seta empurra mais', () => {
      const z = [selEnt().y, selEnt().z]
      this.tecla('ArrowUp', Object.assign({ shift: true }, corpo))
      return z
    }, z => selEnt().y !== z[0] || selEnt().z !== z[1])
    await op('Ctrl+D duplica', () => {
      const a = n()
      this.tecla('d', Object.assign({ ctrl: true }, corpo))
      return a
    }, a => n() === a + 1)
    await op('F2 + digitar renomeia', async () => {
      this.tecla('F2', corpo)
      await this.espera(80)
      const inp = document.activeElement
      if (!inp || inp.tagName !== 'INPUT') return false
      inp.value = 'Cubo teclado'
      inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
      inp.dispatchEvent(new Event('blur'))
      await this.espera(80)
      return true
    }, ok => ok && selEnt() && selEnt().name === 'Cubo teclado')
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur()
    await op('L liga a colisão', () => {
      const s = !!selEnt().solido
      this.tecla('l', corpo)
      return s
    }, s => !!selEnt().solido !== s)
    await op('G liga e desliga o encaixe', () => {
      const s = VIEW.snap
      this.tecla('g', corpo)
      return s
    }, s => VIEW.snap !== s)
    await op('Ctrl+A escolhe tudo', () => this.tecla('a', Object.assign({ ctrl: true }, corpo)), () => (ED.multi ? ED.multi.size : 0) >= 2)
    await op('Ctrl+G agrupa', () => {
      const a = n()
      this.tecla('g', Object.assign({ ctrl: true }, corpo))
      return a
    }, () => scene().ents.some(e => e.grupo))
    await op('Ctrl+Shift+G desagrupa', () => this.tecla('g', Object.assign({ ctrl: true, shift: true }, corpo)), () => !scene().ents.some(e => e.grupo))
    await op('Esc limpa a seleção', () => this.tecla('Escape', corpo), () => !ED.sel)
    await op('Delete apaga', async () => {
      const a = n()
      SEL.definir([scene().ents.filter(e => e.c.mesh).slice(-1)[0].id])
      this.tecla('Delete', corpo)
      return a
    }, a => n() === a - 1)
    await op('Ctrl+Z desfaz', () => {
      const a = n()
      this.tecla('z', Object.assign({ ctrl: true }, corpo))
      return a
    }, a => n() === a + 1)
    await op('Ctrl+Y refaz', () => {
      const a = n()
      this.tecla('y', Object.assign({ ctrl: true }, corpo))
      return a
    }, a => n() === a - 1)
    await op('Tab entra na modelagem', () => {
      select(scene().ents.filter(e => e.c.mesh && e.c.mesh.shape !== 'plane').slice(-1)[0].id)
      this.tecla('Tab', corpo)
    }, () => MESHED.on)
    await op('Tab sai da modelagem', () => this.tecla('Tab', corpo), () => !MESHED.on)
    await op('F5 joga e F5 para', async () => {
      this.tecla('F5', corpo)
      let k = 0
      while (k < 40 && !ED.playing) {
        await this.espera(100)
        k++
      }
      const jogou = ED.playing
      this.tecla('F5', corpo)
      await this.espera(400)
      return jogou
    }, j => j && !ED.playing)
    if (ED.playing) stop()
    const okN = ops.filter(o => o[1]).length
    this.item('usabilidade', 'Operações só com o teclado', okN >= 18, okN / ops.length * 8, 8, `${okN}/${ops.length}`, ops.filter(o => !o[1]).map(o => T('falhou') + ': ' + T(o[0])).join(' · '))
    this.ops = ops
  },
  async testeResposta () {
    this.fase('Usabilidade: resposta da interface')
    const L = (this.escala || []).find(l => l.n === 1000)
    if (L) this.item('usabilidade', 'Escolher um objeto com 1.000 na cena', L.tSel < 120, this.faixa(-L.tSel, [[-40, 4], [-120, 3], [-300, 2], [-1e9, 0.5]]), 4, Math.round(L.tSel) + ' ms')
    const buscas = [['chuva', /chuva|rain/i], ['agrupar', /agrupar|group/i], ['câmera de vigilância', /vigil|security cam/i], ['exportar', /export/i], ['verificar geometria', /geometr/i]]
    let ok = 0
    for (const [q, re] of buscas) {
      PALETA.abrir(q)
      await this.espera(80)
      const txt = PALETA.lista ? PALETA.lista.textContent : ''
      if (re.test(txt)) ok++
      PALETA.fechar()
      await this.espera(40)
    }
    this.item('usabilidade', 'Achar ferramentas na busca (Ctrl+K)', ok === buscas.length, ok / buscas.length * 3, 3, `${ok}/${buscas.length}`)
  },
  async medirOpacos () {
    const cv = h('canvas', { width: 320, height: 180 })
    const r = new R.R3D.Renderer(cv)
    if (!r.ok || !r.v2) {
      r.liberar()
      return {}
    }
    const cena = {
      scene: { bg: '#221a31', ambient: '#493e56', sun: { power: 0.8 } },
      cam: { eye: [17, 16, 20], target: [0, 0, 0] },
      ents: Array.from({ length: 144 }, (_, i) => {
        const e = R.newEntity('Cubo', '3d')
        Object.assign(e, { x: i % 12 - 5.5, z: Math.floor(i / 12) - 5.5, y: 0.4 })
        e.c.mesh = { shape: 'cube', estilo: 'suave', color: i % 2 ? '#8aa9ea' : '#ee927a' }
        return e
      })
    }
    const estado = await RUNE_WEBGPU.iniciar()
    const antes = R.R3D.opc.backend
    const medidas = {}
    try {
      for (const modo of ['webgl2', 'webgpu']) {
        if (modo === 'webgpu' && !estado) continue
        R.R3D.opc.backend = modo
        const quadro = async () => {
          r.render(cena)
          if (r.backend === 'webgpu') await estado.device.queue.onSubmittedWorkDone()
          else r.gl.finish()
        }
        await quadro()
        if (r.backend !== modo) continue
        const t = this.agora()
        for (const _ of Array.from({ length: 8 })) await quadro()
        medidas[modo] = (this.agora() - t) / 8
      }
    } finally {
      R.R3D.opc.backend = antes
      r.liberar()
    }
    return medidas
  },
  async testeCompat () {
    this.fase('Compatibilidade')
    await this.novo('3d')
    VIEW.dirty = true
    VIEW.draw()
    const r = VIEW.r3
    const gl = this.gl()
    let gpu = '?'
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
    }
    this.gpu = gpu
    const medidas = await this.medirOpacos()
    for (const [modo, nome] of [['webgl2', 'WebGL2'], ['webgpu', 'WebGPU']]) {
      this.item('compat', T('Malhas opacas') + ' · ' + nome, null, 0, 0, medidas[modo] === undefined ? T('Indisponível') : this.f1(medidas[modo]) + ' ms')
    }
    this.item('compat', 'WebGL 2', !!(r && r.v2), r && r.v2 ? 3 : r && r.ok ? 1.5 : 0, 3, r ? r.backend : T('sem 3D'))
    const comp = !!(r && r.ok && r.nc >= 8 && r.ter4 && r.tuR >= 0)
    this.item('compat', 'Shader completo (8 sombras, terreno de 4 camadas, chuva)', comp, r && r.ok ? (r.nc >= 8 ? 1.5 : 0.7) + (r.ter4 ? 0.8 : 0) + (r.tuR >= 0 ? 0.7 : 0) : 0, 3, r && r.ok ? `${r.nc} ${T('sombras')}, ${T('terreno')} ${r.ter4 ? '4' : '2'}, ${T('mapa da chuva')} ${r.tuR >= 0 ? T('sim') : T('não')}` : '—')
    let html = ''
    let okH = false
    try {
      makeEnt('cube', { x: 0, y: 0, z: 0 })
      html = gameHTML(ED.P)
      okH = html.length > 20000 && html.includes('Rune Engine')
    } catch (err) {
      okH = false
    }
    this.item('compat', 'Exportar o jogo em HTML', okH, okH ? 4 : 0, 4, okH ? Math.round(html.length / 1024) + ' KB' : T('falhou'))
    let okG = false
    let txG = T('falhou')
    try {
      const sp = makeEnt('sphere', { x: 2, y: 0, z: 0 })
      sp.y = 1
      VIEW.draw()
      const rg = await GLB.montar(scene().ents)
      const volta = R.R3D.parseGLB(rg.bytes.buffer)
      okG = !!volta && rg.malhas >= 2 && rg.bytes.length > 1000
      txG = `${rg.malhas} ${T('objetos')} · ${Math.round(rg.bytes.length / 1024)} KB · ${volta ? T('abre de volta') : T('não abre de volta')}`
    } catch (err) {
      txG = T('erro') + ': ' + err.message
    }
    this.item('compat', 'Exportar modelo 3D (.glb) pra outras engines', okG, okG ? 2 : 0, 2, txG)
    let okF = false
    try {
      const cvF = document.createElement('canvas')
      cvF.width = 160
      cvF.height = 120
      const fg = new R.FiltroGL(cvF)
      const fonte = document.createElement('canvas')
      fonte.width = 160
      fonte.height = 120
      fonte.getContext('2d').fillRect(0, 0, 80, 60)
      okF = fg.ok && fg.desenha(fonte, null, R.filtroParams({ estilo: 'ps1' }, 0, 1), null, 120) && fg.desenha(fonte, null, R.filtroParams({ estilo: 'gameboy' }, 0, 1), null, 120)
    } catch (err) {
      okF = false
    }
    this.item('compat', 'Modo retrô (PS1, 8 bits, Game Boy)', okF, okF ? 1 : 0, 1, okF ? T('desenhou') : T('falhou'))
  },
  async testeVisual () {
    this.fase('Qualidade visual: cada efeito desenha sem erro')
    this.fotos = []
    const casos = [
      ['Sombras e luz', s => {
        const c = makeEnt('cube', { x: 0, y: 0, z: 0 })
        Object.assign(c, { y: 1, sx: 1.5, sy: 2, sz: 1.5 })
      }],
      ['Material realista (metal e rugosidade)', s => {
        const b = makeEnt('sphere', { x: 0, y: 0, z: 0 })
        Object.assign(b, { y: 1.2, sx: 2, sy: 2, sz: 2 })
        Object.assign(b.c.mesh, { estilo: 'realista', metal: 0.8, rugoso: 0.25, color: '#d8c08a' })
      }],
      ['Céu, neblina e partículas', s => {
        s.ceu = 'dia'
        s.fog = 0.04
        makeEnt('fogueira', { x: 0, y: 0, z: 0 })
      }],
      ['Chuva no mundo e chão molhado', s => {
        makeEnt('cube', { x: 0, y: 0, z: 0 }).y = 1
        makeEnt('chuva')
      }],
      ["Embaixo d'água", s => {
        s.ceu = 'dia'
        makeEnt('cube', { x: 0, y: 0, z: 0 }).y = 1
        const a = makeEnt('agua')
        a.y = 40
      }],
      ['Câmera de vigilância no monitor', s => {
        makeEnt('cube', { x: 0, y: 0, z: 0 }).y = 1
        makeEnt('vigia', { x: 0, y: 0, z: 0 })
        makeEnt('monitor', { x: 0, y: 0, z: 0 })
      }],
      ['Cardume de peixes', s => {
        const c = makeEnt('cardume')
        c.y = 2
      }],
      ['Sprite 3D (personagem 2D no mundo 3D)', async s => {
        const frames = []
        const cores = ['#e94b3c', '#3fd6a0', '#4f8dff', '#ffd166']
        for (const cor of cores) {
          const cv = document.createElement('canvas')
          cv.width = 24
          cv.height = 40
          const g = cv.getContext('2d')
          g.fillStyle = cor
          g.fillRect(4, 2, 16, 36)
          g.fillStyle = '#111'
          g.fillRect(8, 8, 3, 3)
          g.fillRect(14, 8, 3, 3)
          frames.push(cv.toDataURL('image/png'))
        }
        const as = await addAsset({ id: R.uid('a'), type: 'image', name: 'boneco bench', frames, fps: 4 })
        let k = 0
        while (k < 5) {
          const e = makeEnt('sprite3d', { x: -4 + k * 2, y: 0, z: 0 })
          Object.assign(e.c.sprite3d, { img: as.id, direcoes: '4', altura: 1.8 })
          e.ry = k * 70
          k++
        }
        Object.assign(VIEW.cam3(), { yaw: 20, pitch: 12, dist: 11, t: [0, 1, 0] })
        await this.espera(400)
      }],
      ['Cidade gerada à noite com clima', async s => {
        const cl = makeEnt('clima', { x: 0, y: 0, z: 0 })
        Object.assign(cl.c.clima, { hora: 21, tempo: 'nuvens' })
        const c = makeEnt('cidade', { x: 0, y: 0, z: 0 })
        Object.assign(c.c.gerador, { semente: 5, quarteiroes: 2 })
        await GERA_ED.gerar(c, { quieto: true, semMarca: true })
        Object.assign(VIEW.cam3(), { yaw: 35, pitch: 14, dist: 60, t: [0, 8, 0] })
        await this.espera(1200)
      }],
      ['Reflexo de verdade (espelho, lago e chão molhado)', async s => {
        const cl = makeEnt('clima', { x: 0, y: 0, z: 0 })
        Object.assign(cl.c.clima, { hora: 17.2, tempo: 'chuva' })
        const cores = ['#ff5a4f', '#3fd6a0', '#ffd166']
        cores.forEach((c, i) => {
          const e = makeEnt(i % 2 ? 'sphere' : 'cube', { x: -2.5 + i * 2.5, y: 0, z: -1 })
          e.y = 1
          e.c.mesh.color = c
        })
        const esp = makeEnt('espelho', { x: 0, y: 0, z: -4 })
        Object.assign(esp, { x: 0, y: 2, z: -4, sx: 8, sz: 4 })
        const lago = makeEnt('lago', { x: 0, y: 0, z: 3 })
        Object.assign(lago, { y: 0.06, sx: 12, sz: 6 })
        Object.assign(VIEW.cam3(), { yaw: 15, pitch: 14, dist: 14, t: [0, 1.2, 0] })
      }],
      ['Tempestade com nuvens e vento', async s => {
        const cl = makeEnt('clima', { x: 0, y: 0, z: 0 })
        Object.assign(cl.c.clima, { hora: 15, tempo: 'tempestade' })
        const f = makeEnt('floresta', { x: 0, y: 0, z: 0 })
        Object.assign(f.c.gerador, { semente: 3, quantidade: 40, raio: 18 })
        await GERA_ED.gerar(f, { quieto: true, semMarca: true })
        Object.assign(VIEW.cam3(), { yaw: 20, pitch: 6, dist: 30, t: [0, 6, 0] })
      }]
    ]
    const cada = 20 / casos.length
    for (const [nome, montar] of casos) {
      await this.novo('3d')
      const erros0 = this.erros.length
      try {
        await montar(scene())
        select(null)
        refresh('all')
        VIEW.dirty = true
        await this.quadro()
        await this.espera(250)
        VIEW.draw()
        const foto = await VIEW.r3.capturar()
        const l = this.lum(foto)
        const img = this.captura(foto)
        const ok = this.erros.length === erros0 && l.media > 6 && l.varia > 2
        this.fotos.push([nome, img, ok])
        this.item('visual', nome, ok, ok ? cada : 0, cada, ok ? T('desenhou') : T('saiu preto, liso ou com erro'))
      } catch (err) {
        this.item('visual', nome, false, 0, cada, T('erro') + ': ' + err.message)
      }
    }
  },
  nota () {
    const cats = this.CATS.map(([k, nome, max]) => {
      const its = this.res.filter(r => r.cat === k && r.max > 0)
      const tot = its.reduce((s, r) => s + r.max, 0)
      const got = its.reduce((s, r) => s + r.pontos, 0)
      return { k, nome, max, pontos: tot ? Math.round(got / tot * max * 10) / 10 : 0 }
    })
    return { cats, total: Math.round(cats.reduce((s, c) => s + c.pontos, 0)) }
  },
  async rodar (completo) {
    if (this.rodando) return
    if (ED.playing) stop()
    const tinha = !!ED.P
    const guarda = tinha ? { P: ED.P, handle: ED.handle, disk: ED.disk, pasta: ED.pasta, dirty: ED.dirty, sceneId: ED.sceneId, st: UNDO.st, re: UNDO.re } : null
    this.rodando = true
    this.res = []
    this.erros = []
    this.escala = null
    this.fotos = []
    const pegaErro = ev => this.erros.push(String((ev.error && ev.error.message) || ev.message || (ev.reason && ev.reason.message) || ev.reason || 'erro'))
    window.addEventListener('error', pegaErro)
    window.addEventListener('unhandledrejection', pegaErro)
    this.abreUI(completo)
    const t0 = this.agora()
    const toastOrig = window.toast
    try {
      await this.testeEstabilidade()
      await this.testeGeometria()
      await this.testeEscala(completo)
      await this.testeTeclado()
      await this.testeResposta()
      await this.testeCompat()
      await this.testeVisual()
    } catch (err) {
      this.erros.push(err.message)
      this.log('✗ ' + T('O teste parou') + ': ' + err.message)
    }
    const errosOk = !this.erros.length
    this.item('estabilidade', 'Nenhum erro durante todo o teste', errosOk, errosOk ? 3 : Math.max(0, 3 - this.erros.length), 3, errosOk ? '0' : String(this.erros.length), this.erros.slice(0, 5).join(' · '))
    window.removeEventListener('error', pegaErro)
    window.removeEventListener('unhandledrejection', pegaErro)
    window.toast = toastOrig
    this.duracao = this.agora() - t0
    if (ED.playing) stop()
    this.fase('Voltando pro seu projeto…')
    if (guarda) {
      await openProject(guarda.P, { handle: guarda.handle, disk: guarda.disk, pasta: guarda.pasta, dirty: guarda.dirty })
      if (sceneById(guarda.sceneId)) ED.sceneId = guarda.sceneId
      UNDO.st = guarda.st
      UNDO.re = guarda.re
      updUndo()
      refresh('all')
    } else if (typeof START !== 'undefined') await START.show()
    this.rodando = false
    const rel = this.relatorio(completo)
    this.guardaHistorico(rel)
    this.mostra(rel)
    return rel
  },
  relatorio (completo) {
    const n = this.nota()
    let maq = ''
    try {
      maq = `${navigator.hardwareConcurrency || '?'} ${T('núcleos')}${navigator.deviceMemory ? ', ' + navigator.deviceMemory + ' GB RAM' : ''}`
    } catch (err) {
      maq = ''
    }
    return { versao: R.VERSION, data: new Date().toISOString(), modo: completo ? 'completo' : 'rapido', total: n.total, cats: n.cats, itens: this.res, escala: this.escala, inst: this.inst, gpu: this.gpu || '?', maquina: maq, duracao: Math.round(this.duracao / 1000), fotos: this.fotos }
  },
  guardaHistorico (rel) {
    try {
      const h0 = JSON.parse(localStorage.getItem('rune:benchmark') || '[]')
      this.anterior = h0.filter(x => x.modo === rel.modo).slice(-1)[0] || null
      h0.push({ versao: rel.versao, data: rel.data, modo: rel.modo, total: rel.total, cats: rel.cats.map(c => [c.k, c.pontos]), gpu: rel.gpu })
      localStorage.setItem('rune:benchmark', JSON.stringify(h0.slice(-20)))
    } catch (err) {
      this.anterior = null
    }
  },
  abreUI (completo) {
    if (this.ui) this.ui.raiz.remove()
    const fase = h('div', { class: 'bench-fase' }, T('Começando…'))
    const passos = h('div', { class: 'bench-passos' })
    const caixa = h('div', { class: 'bench-caixa' }, h('div', { class: 'bench-topo' }, h('b', null, T('Benchmark da Rune') + ' · v1.0'), h('span', null, completo ? T('teste completo (até 10.000 objetos)') : T('teste rápido (até 1.000 objetos)'))), fase, passos)
    const raiz = h('div', { class: 'bench-fundo' }, caixa)
    document.body.append(raiz)
    this.ui = { raiz, caixa, fase, passos }
  },
  mostra (rel) {
    if (!this.ui) this.abreUI(rel.modo === 'completo')
    const c = this.ui.caixa
    c.textContent = ''
    const ant = this.anterior
    const cor = v => v >= 85 ? '#3fd6a0' : v >= 65 ? '#ffd23f' : '#ff8f6b'
    c.append(h('div', { class: 'bench-topo' }, h('b', null, T('Benchmark da Rune') + ' · v1.0'), h('span', null, `Rune ${rel.versao} · ${rel.gpu} · ${rel.maquina} · ${rel.duracao} s`)))
    c.append(h('div', { class: 'bench-nota' }, h('div', { class: 'bench-total', style: { color: cor(rel.total) } }, String(rel.total), h('small', null, '/100')), h('div', { class: 'bench-cats' }, ...rel.cats.map(k => h('div', { class: 'bench-cat' }, h('span', null, T(k.nome)), h('i', null, h('em', { style: { width: (k.pontos / k.max * 100) + '%', background: cor(k.pontos / k.max * 100) } })), h('b', null, k.pontos + '/' + k.max))))))
    if (ant) c.append(h('div', { class: 'hint' }, `${T('Última vez')} (${ant.versao}): ${ant.total}/100 → ${rel.total}/100 (${rel.total - ant.total >= 0 ? '+' : ''}${rel.total - ant.total})`))
    const tab = h('div', { class: 'bench-itens' })
    for (const k of this.CATS) {
      const its = rel.itens.filter(r => r.cat === k[0])
      if (!its.length) continue
      tab.append(h('div', { class: 'bench-sub' }, T(k[1])))
      for (const r of its) tab.append(h('div', { class: 'bench-item' + (r.ok === false ? ' ruim' : r.ok === null ? ' info' : '') }, h('span', { class: 'bench-ok' }, r.ok === null ? '·' : r.ok ? '✓' : '✗'), h('span', { class: 'bench-nome', title: r.detalhe }, T(r.nome), r.detalhe ? h('small', null, r.detalhe) : null), h('span', { class: 'bench-val' }, String(r.valor)), h('span', { class: 'bench-pt' }, r.max ? BENCH.f1(r.pontos) + '/' + BENCH.f1(r.max) : '')))
    }
    c.append(tab)
    if (rel.escala) {
      const tb = h('table', { class: 'bench-escala' }, h('tr', null, ...['Objetos', 'Vista (qps)', 'Jogo (qps)', 'Uma ação', 'Escolher', 'Salvar', 'Abrir', 'Desfazer guarda', 'Memória'].map(x => h('th', null, T(x)))))
      for (const l of rel.escala) tb.append(h('tr', null, h('td', null, l.n.toLocaleString()), h('td', null, l.fps.toFixed(1)), h('td', null, l.fpsJogo ? l.fpsJogo.toFixed(1) : '—'), h('td', null, Math.round(l.tOp) + ' ms'), h('td', null, Math.round(l.tSel) + ' ms'), h('td', null, Math.round(l.tSalvar) + ' ms'), h('td', null, Math.round(l.tAbrir) + ' ms'), h('td', null, l.snapKB + ' KB × ' + l.undo), h('td', null, l.mem ? l.mem + ' MB' : '—')))
      c.append(h('div', { class: 'bench-sub' }, T('Escala')), tb)
    }
    if (rel.fotos && rel.fotos.length) c.append(h('div', { class: 'bench-sub' }, T('Capturas (a beleza é você quem julga)')), h('div', { class: 'bench-fotos' }, ...rel.fotos.map(([n, img, ok]) => h('figure', null, h('img', { src: img }), h('figcaption', null, (ok ? '' : '✗ ') + T(n))))))
    c.append(h('div', { class: 'bench-acts' }, h('button', { class: 'bsm', onclick: () => this.salvaRelatorio(rel) }, ic('save'), h('span', null, T('Salvar relatório'))), h('button', { class: 'bsm pri', onclick: () => {
      this.ui.raiz.remove()
      this.ui = null
    } }, h('span', null, T('Fechar')))))
  },
  htmlRelatorio (rel) {
    const esc2 = s => String(s).replace(/[&<>]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[x]))
    const linhas = rel.itens.map(r => `<tr class="${r.ok === false ? 'ruim' : ''}"><td>${r.ok === null ? '·' : r.ok ? '✓' : '✗'}</td><td>${esc2(T(this.CATS.find(c => c[0] === r.cat)[1]))}</td><td>${esc2(T(r.nome))}<br><small>${esc2(r.detalhe)}</small></td><td>${esc2(r.valor)}</td><td>${r.max ? BENCH.f1(r.pontos) + '/' + BENCH.f1(r.max) : ''}</td></tr>`).join('')
    const esc3 = (rel.escala || []).map(l => `<tr><td>${l.n}</td><td>${l.fps.toFixed(1)}</td><td>${l.fpsJogo ? l.fpsJogo.toFixed(1) : '—'}</td><td>${Math.round(l.tOp)}</td><td>${Math.round(l.tSel)}</td><td>${Math.round(l.tSalvar)}</td><td>${Math.round(l.tAbrir)}</td><td>${l.snapKB} KB × ${l.undo}</td><td>${l.mem || '—'}</td></tr>`).join('')
    const fotos = (rel.fotos || []).map(([n, img]) => `<figure><img src="${img}"><figcaption>${esc2(T(n))}</figcaption></figure>`).join('')
    return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${T('Benchmark da Rune')} ${rel.versao}</title><style>body{font:14px system-ui,sans-serif;background:#120f1c;color:#ece8ff;margin:32px;max-width:1000px}h1{margin:0}table{border-collapse:collapse;width:100%;margin:12px 0}td,th{border-bottom:1px solid #2c2540;padding:6px 8px;text-align:left;vertical-align:top}small{color:#9a92b8}.ruim td{color:#ff8f6b}.cats div{display:flex;gap:12px}.total{font-size:56px;font-weight:800}figure{display:inline-block;margin:6px;width:300px}img{width:100%;border-radius:6px}</style></head><body><h1>${T('Benchmark da Rune')} v1.0</h1><p>Rune ${esc2(rel.versao)} · ${esc2(rel.data)} · ${esc2(rel.gpu)} · ${esc2(rel.maquina)} · ${T(rel.modo === 'completo' ? 'teste completo (até 10.000 objetos)' : 'teste rápido (até 1.000 objetos)')} · ${rel.duracao} s</p><div class="total">${rel.total}/100</div><div class="cats">${rel.cats.map(c => `<div><b>${esc2(T(c.nome))}</b> ${c.pontos}/${c.max}</div>`).join('')}</div><h2>${T('Testes')}</h2><table><tr><th></th><th>${T('Categoria')}</th><th>${T('Teste')}</th><th>${T('Resultado')}</th><th>${T('Pontos')}</th></tr>${linhas}</table>${esc3 ? `<h2>${T('Escala')}</h2><table><tr><th>${T('Objetos')}</th><th>${T('Vista (qps)')}</th><th>${T('Jogo (qps)')}</th><th>${T('Uma ação (ms)')}</th><th>${T('Escolher (ms)')}</th><th>${T('Salvar (ms)')}</th><th>${T('Abrir (ms)')}</th><th>${T('Desfazer guarda')}</th><th>${T('Memória (MB)')}</th></tr>${esc3}</table>` : ''}<h2>${T('Capturas')}</h2>${fotos}</body></html>`
  },
  async salvaRelatorio (rel) {
    const html = this.htmlRelatorio(rel)
    await saveBlob('Rune-Benchmark-' + rel.versao + '-' + rel.data.slice(0, 10) + '.html', new Blob([html], { type: 'text/html' }), T('Relatório do benchmark'), '.html', 'text/html')
  },
  async perguntar () {
    const r = await modal({ title: T('Benchmark da Rune'), text: T('Testa estabilidade, desempenho, geometria, teclado, compatibilidade e os efeitos visuais neste computador e dá uma nota de 0 a 100. Seu projeto fica guardado e volta no final.'), acts: [{ label: T('Cancelar'), value: null }, { label: T('Completo (até 10.000 objetos, uns minutos)'), value: 'completo' }, { label: T('Rápido (até 1.000 objetos)'), value: 'rapido', kind: 'pri' }] })
    if (r) await this.rodar(r === 'completo')
  }
}

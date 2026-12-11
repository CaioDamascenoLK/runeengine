const CS_JOGO = function () {
  const U = 0.0254
  const CFG = typeof CS_CFG !== 'undefined' ? CS_CFG : { bots: 4, time: 'ct', dif: 'normal', nomes: [], mapa: '' }
  const ARMAS = {
    faca: { nome: 'Faca', v: 'v_knife', slot: 3, dano: 40, cad: 0.45, alcance: 2.2, vel: 250, preco: 0, faca: true, som: 'knife_slash1' },
    glock18: { nome: 'Glock-18', v: 'v_glock18', slot: 2, dano: 25, cad: 0.15, pente: 20, reserva: 120, esp: 0.013, recuo: 1.7, vel: 250, preco: 400, som: 'glock18-2', cai: 0.75, time: 'tr' },
    usp: { nome: 'USP', v: 'v_usp', slot: 2, dano: 34, cad: 0.15, pente: 12, reserva: 100, esp: 0.011, recuo: 1.9, vel: 250, preco: 500, som: 'usp_unsil-1', cai: 0.79, suf: '_unsil', time: 'ct' },
    deagle: { nome: 'Desert Eagle', v: 'v_deagle', slot: 2, dano: 54, cad: 0.25, pente: 7, reserva: 35, esp: 0.015, recuo: 4.2, vel: 250, preco: 650, som: 'deagle-2', cai: 0.81 },
    mp5: { nome: 'MP5', v: 'v_mp5', slot: 1, dano: 26, cad: 0.08, auto: true, pente: 30, reserva: 120, esp: 0.016, recuo: 0.75, vel: 250, preco: 1500, som: 'mp5-1', cai: 0.84 },
    p90: { nome: 'P90', v: 'v_p90', slot: 1, dano: 21, cad: 0.067, auto: true, pente: 50, reserva: 100, esp: 0.018, recuo: 0.65, vel: 245, preco: 2350, som: 'p90-1', cai: 0.84 },
    galil: { nome: 'Galil', v: 'v_galil', slot: 1, dano: 30, cad: 0.09, auto: true, pente: 35, reserva: 90, esp: 0.013, recuo: 1.1, vel: 240, preco: 2000, som: 'galil-1', cai: 0.98, time: 'tr' },
    famas: { nome: 'FAMAS', v: 'v_famas', slot: 1, dano: 30, cad: 0.09, auto: true, pente: 25, reserva: 90, esp: 0.012, recuo: 1.05, vel: 240, preco: 2250, som: 'famas-1', cai: 0.96, time: 'ct' },
    ak47: { nome: 'AK-47', v: 'v_ak47', slot: 1, dano: 36, cad: 0.0955, auto: true, pente: 30, reserva: 90, esp: 0.011, recuo: 1.35, vel: 221, preco: 2500, som: 'ak47-1', cai: 0.98, time: 'tr' },
    m4a1: { nome: 'M4A1', v: 'v_m4a1', slot: 1, dano: 33, cad: 0.09, auto: true, pente: 30, reserva: 90, esp: 0.009, recuo: 1.0, vel: 230, preco: 3100, som: 'm4a1_unsil-1', cai: 0.97, suf: '_unsil', time: 'ct' },
    awp: { nome: 'AWP', v: 'v_awp', slot: 1, dano: 115, cad: 1.45, pente: 10, reserva: 30, esp: 0.09, mira: 0.0015, recuo: 5, vel: 210, preco: 4750, som: 'awp1', cai: 0.99, zoom: true }
  }
  const LOJA = [['deagle', 'Desert Eagle'], ['mp5', 'MP5'], ['p90', 'P90'], ['rifle1', 'Galil / FAMAS'], ['rifle2', 'AK-47 / M4A1'], ['awp', 'AWP'], ['colete', 'Colete (650)'], ['capacete', 'Colete + capacete (1000)'], ['bala', 'Munição']]
  const DIF = { facil: { reacao: 0.75, erro: 3.6 }, normal: { reacao: 0.45, erro: 2.3 }, dificil: { reacao: 0.25, erro: 1.3 } }
  const S = { gente: [], eu: null, fase: 'congelado', t: 0, relogio: 115, rodada: 0, placar: { ct: 0, tr: 0 }, feed: [], aviso: '', avisoT: 0, evs: [], dom: {}, ultimo: {}, nav: null, passo: 0 }
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
  const sorteio = l => l[Math.floor(Math.random() * l.length)]
  const vivos = time => S.gente.filter(s => s.vivo && s.time === time)
  const pistolaDe = time => time === 'tr' ? 'glock18' : 'usp'
  const armaAtual = s => ARMAS[s.armas[s.atual]] || ARMAS.faca
  function el (id) {
    if (!S.dom[id]) S.dom[id] = rune.ui ? rune.ui.querySelector('#' + id) : null
    return S.dom[id]
  }
  function texto (id, v) {
    if (S.ultimo[id] === v) return
    S.ultimo[id] = v
    const x = el(id)
    if (x) x.textContent = v
  }
  function avisar (m, t) {
    S.aviso = m
    S.avisoT = t || 3
  }
  function som (n, alvo, vol, o) {
    if (n) rune.tocarEm(n, alvo || null, vol === undefined ? 1 : vol, o)
  }
  function navPrep () {
    if (S.nav || typeof CS_NAV === 'undefined') return
    const areas = new Map()
    for (const a of CS_NAV.areas) areas.set(a[0], { id: a[0], x0: a[1], z0: a[2], x1: a[3], z1: a[4], y: a[5], viz: a[6], c: [(a[1] + a[3]) / 2, a[5], (a[2] + a[4]) / 2] })
    S.nav = { areas, lista: Array.from(areas.values()) }
  }
  function areaEm (x, y, z) {
    if (!S.nav) return null
    let best = null
    let bd = Infinity
    for (const a of S.nav.lista) {
      const dx = x < a.x0 ? a.x0 - x : x > a.x1 ? x - a.x1 : 0
      const dz = z < a.z0 ? a.z0 - z : z > a.z1 ? z - a.z1 : 0
      const d = dx * dx + dz * dz + Math.pow(Math.max(0, Math.abs(y - a.y) - 0.6), 2) * 4
      if (d < bd) {
        bd = d
        best = a
      }
    }
    return best
  }
  function portal (a, b) {
    const ox0 = Math.max(a.x0, b.x0)
    const ox1 = Math.min(a.x1, b.x1)
    const oz0 = Math.max(a.z0, b.z0)
    const oz1 = Math.min(a.z1, b.z1)
    if (ox1 >= ox0 - 0.05 && oz1 >= oz0 - 0.05) {
      const px = ox1 >= ox0 ? (ox0 + ox1) / 2 : (a.c[0] + b.c[0]) / 2
      const pz = oz1 >= oz0 ? (oz0 + oz1) / 2 : (a.c[2] + b.c[2]) / 2
      return [px, b.y, pz]
    }
    return [(a.c[0] + b.c[0]) / 2, b.y, (a.c[2] + b.c[2]) / 2]
  }
  function caminho (de, para) {
    if (!S.nav || !de || !para) return null
    const A = S.nav.areas
    const h = a => Math.hypot(a.c[0] - para.c[0], a.c[2] - para.c[2])
    const g = new Map([[de.id, 0]])
    const veio = new Map()
    const aberto = [[h(de), de.id]]
    const fechado = new Set()
    let voltas = 0
    while (aberto.length && voltas < 4000) {
      voltas++
      let mi = 0
      let k = 1
      while (k < aberto.length) {
        if (aberto[k][0] < aberto[mi][0]) mi = k
        k++
      }
      const id = aberto.splice(mi, 1)[0][1]
      if (fechado.has(id)) continue
      fechado.add(id)
      if (id === para.id) {
        const out = []
        let c = id
        while (veio.has(c)) {
          const p = veio.get(c)
          out.unshift(portal(A.get(p), A.get(c)))
          c = p
        }
        out.push(para.c.slice())
        return out
      }
      const a = A.get(id)
      for (const vid of a.viz) {
        const b = A.get(vid)
        if (!b || fechado.has(vid)) continue
        const subida = b.y - a.y
        if (subida > 1.6) continue
        const ng = g.get(id) + Math.hypot(a.c[0] - b.c[0], a.c[2] - b.c[2]) + Math.max(0, subida) * 2
        if (!g.has(vid) || ng < g.get(vid)) {
          g.set(vid, ng)
          veio.set(vid, id)
          aberto.push([ng + h(b), vid])
        }
      }
    }
    return null
  }
  function nascer (s, ponto) {
    const e = s.e
    e.x = ponto.x
    e.y = ponto.y + 0.06
    e.z = ponto.z
    e.ry = ponto.ry || 0
    e._pitch = 0
    if (!e.c.body && s.corpo) e.c.body = Object.assign({}, s.corpo)
    if (e.c.body) {
      e.c.body.vx = 0
      e.c.body.vy = 0
      e.c.body.vz = 0
      e.c.body.h = s.corpo ? s.corpo.h : e.c.body.h
    }
    e._agachado = false
    e.active = true
    e.hide = false
  }
  function equipar (s, slot) {
    if (!s.armas[slot]) return
    const ant = s.atual
    s.atual = slot
    s.recarga = 0
    s.prox = rune.tempo + 0.5
    if (ant !== slot) s.antes = ant
    if (!s.bot) {
      const a = armaAtual(s)
      const vm = S.vm
      if (vm) {
        rune.trocarModelo(vm, a.v)
        vm.hide = !s.vivo
        vmAnim('saca')
      }
      if (s.e.c.fps) s.e.c.fps.speed = (a.vel || 250) * U
      som(a.faca ? 'knife_deploy1' : '', null, 0.6)
      S.zoom = 0
    }
  }
  function animDe (a, tipo) {
    const g = rune.animacoes(S.vm) || []
    const n = g.map(x => typeof x === 'string' ? x : x.nome)
    const suf = a.suf || ''
    const ach = re => n.find(x => re.test(x))
    if (tipo === 'idle') return ach(new RegExp('^idle1?' + suf + '$')) || ach(/^idle/)
    if (tipo === 'saca') return ach(new RegExp('^draw' + suf + '$')) || ach(/^draw/)
    if (tipo === 'recarga') return ach(new RegExp('^reload' + suf + '$')) || ach(/^reload/)
    if (tipo === 'atira') {
      const l = n.filter(x => a.faca ? /^(slash|midslash)\d$/.test(x) : new RegExp('^shoot\\d?' + suf + '$').test(x))
      return l.length ? sorteio(l) : ach(/^shoot/)
    }
    if (tipo === 'facada') return ach(/^stab$/)
    return null
  }
  function vmAnim (tipo) {
    const s = S.eu
    if (!s || !S.vm) return
    const a = armaAtual(s)
    const nome = animDe(a, tipo)
    if (!nome) return
    S.vmTok = (S.vmTok || 0) + 1
    const tok = S.vmTok
    S.evs = S.evs.filter(x => x.tok === tok)
    const meta = rune.recurso(a.v)
    const evs = meta && meta.eventos ? meta.eventos[nome] || [] : []
    for (const ev of evs) {
      if (ev.id === 5004 && ev.txt) S.evs.push({ at: rune.tempo + ev.t, som: ev.txt.replace(/\\/g, '/').split('/').pop().replace(/\.wav$/i, ''), tok })
    }
    if (tipo === 'idle') {
      rune.tocarAnimacao(S.vm, nome, { repetir: true, mistura: 0 })
      return
    }
    rune.tocarAnimacao(S.vm, nome, { repetir: false, mistura: 0, reiniciar: true }).then(ok => {
      if (ok && S.vmTok === tok) vmAnim('idle')
    })
  }
  function novoSoldado (e, time, bot, nome) {
    const s = { e, time, bot, nome, vida: 100, colete: 0, capacete: false, grana: 800, armas: { 1: null, 2: pistolaDe(time), 3: 'faca' }, atual: 2, antes: 3, mun: {}, vivo: true, abates: 0, mortes: 0, prox: 0, recarga: 0, tiros: 0, corpo: e.c.body ? Object.assign({}, e.c.body) : null, pensar: Math.random() * 0.3, cam: null, ci: 0, alvo: null, preso: 0, ultimaPos: null, rajada: 0, pausa: 0 }
    municiar(s, s.armas[2])
    return s
  }
  function municiar (s, id) {
    const a = ARMAS[id]
    if (!a || a.faca) return
    s.mun[id] = { pente: a.pente, reserva: a.reserva }
  }
  function comprar (s, item) {
    const time = s.time
    let id = item
    if (item === 'rifle1') id = time === 'tr' ? 'galil' : 'famas'
    if (item === 'rifle2') id = time === 'tr' ? 'ak47' : 'm4a1'
    if (item === 'colete' || item === 'capacete') {
      const preco = item === 'colete' ? 650 : 1000
      if (s.grana < preco || (s.colete >= 100 && (item === 'colete' || s.capacete))) return false
      s.grana -= preco
      s.colete = 100
      if (item === 'capacete') s.capacete = true
      if (!s.bot) som('kevlar', null, 0.7)
      return true
    }
    if (item === 'bala') {
      if (s.grana < 60) return false
      s.grana -= 60
      for (const k of Object.keys(s.mun)) s.mun[k].reserva = ARMAS[k].reserva
      if (!s.bot) som('kevlar', null, 0.7)
      return true
    }
    const a = ARMAS[id]
    if (!a || s.grana < a.preco || s.armas[a.slot] === id) return false
    s.grana -= a.preco
    s.armas[a.slot] = id
    municiar(s, id)
    if (!s.bot) {
      som('boltpull1', null, 0.6)
      equipar(s, a.slot)
    } else s.atual = a.slot
    return true
  }
  function dentro (z, e, folga) {
    const B = R3box(z)
    const f = folga || 0
    return e.x >= B[0] - f && e.x <= B[3] + f && e.y >= B[1] - 1.2 && e.y <= B[4] + 1.2 && e.z >= B[2] - f && e.z <= B[5] + f
  }
  function naBomba (e) {
    return rune.todos('bomba').find(z => dentro(z, e, 0.2)) || null
  }
  function c4Dar () {
    S.c4 = null
    if (S.bombaEnt) {
      rune.destruir(S.bombaEnt)
      S.bombaEnt = null
    }
    if (!rune.todos('bomba').length) return
    const trs = S.gente.filter(s => s.time === 'tr' && s.vivo)
    if (!trs.length) return
    S.c4 = { estado: 'com', dono: sorteio(trs), t: 0, pos: null }
    if (S.c4.dono === S.eu) avisar('Você está com a bomba. Na área A ou B, segure E pra plantar.', 5)
  }
  function c4Larga (s) {
    const c = S.c4
    if (!c || c.estado !== 'com' || c.dono !== s) return
    c.estado = 'caida'
    c.dono = null
    c.pos = [s.e.x, s.e.y - 0.85, s.e.z]
    S.bombaEnt = rune.criar('Bomba C4', c.pos[0], c.pos[1], c.pos[2])
  }
  function c4Pega (s) {
    const c = S.c4
    if (!c || c.estado !== 'caida' || s.time !== 'tr' || !s.vivo) return
    if (Math.hypot(s.e.x - c.pos[0], s.e.z - c.pos[2]) > 1.2 || Math.abs(s.e.y - 0.85 - c.pos[1]) > 1.2) return
    c.estado = 'com'
    c.dono = s
    if (S.bombaEnt) {
      rune.destruir(S.bombaEnt)
      S.bombaEnt = null
    }
    if (!s.bot) avisar('Você pegou a bomba.', 2)
  }
  function c4Planta (s, dt) {
    const c = S.c4
    if (!c || c.estado !== 'com' || c.dono !== s || S.fase !== 'jogando' || !naBomba(s.e) || !s.e._ground) {
      s.plantando = 0
      return false
    }
    if (!s.plantando) som('c4_click', s.e, 0.6)
    s.plantando = (s.plantando || 0) + dt
    if (s.plantando < 3) return true
    s.plantando = 0
    c.estado = 'plantada'
    c.dono = null
    c.pos = [s.e.x, s.e.y - 0.85, s.e.z]
    c.t = 35
    c.bip = 0
    S.bombaEnt = rune.criar('Bomba C4', c.pos[0], c.pos[1], c.pos[2])
    som('c4_plant', c.pos, 0.9)
    som('bombpl', null, 0.9)
    avisar('A bomba foi plantada!', 3)
    for (const x of S.gente) {
      if (x.bot && x.time === 'ct') x.cam = null
    }
    return true
  }
  function c4Desarma (s, dt) {
    const c = S.c4
    if (!c || c.estado !== 'plantada' || s.time !== 'ct' || !s.vivo || Math.hypot(s.e.x - c.pos[0], s.e.z - c.pos[2]) > 1.6 || Math.abs(s.e.y - 0.85 - c.pos[1]) > 1.4) {
      s.desarmando = 0
      return false
    }
    if (!s.desarmando) som('c4_disarm', c.pos, 0.8)
    s.desarmando = (s.desarmando || 0) + dt
    if (s.desarmando < 10) return true
    s.desarmando = 0
    c.estado = 'desarmada'
    som('c4_disarmed', c.pos, 0.9)
    som('bombdef', null, 0.9)
    terminar('ct', 'A bomba foi desarmada')
    return true
  }
  function c4Passo (dt) {
    const c = S.c4
    if (!c || c.estado !== 'plantada' || S.fase === 'congelado') return
    c.t -= dt
    c.bip -= dt
    if (c.bip <= 0) {
      c.bip = c.t > 20 ? 1.4 : c.t > 10 ? 0.9 : c.t > 4 ? 0.45 : 0.2
      som('c4_beep' + (c.t > 20 ? 1 : c.t > 10 ? 2 : c.t > 4 ? 3 : 4), c.pos, 0.6, { alcance: 35 })
    }
    if (c.t > 0) return
    c.estado = 'explodiu'
    som('c4_explode1', null, 1)
    S.punch = (S.punch || 0) + 6
    for (const x of S.gente) {
      if (!x.vivo) continue
      const d = Math.hypot(x.e.x - c.pos[0], x.e.y - c.pos[1], x.e.z - c.pos[2])
      if (d < 14) {
        x.vida -= 500 * (1 - d / 14)
        if (x.vida <= 0) matar(x, null, 'c4', false)
      }
    }
    if (S.fase !== 'fim') terminar('tr', 'A bomba explodiu')
  }
  function naCompra (s) {
    for (const z of rune.todos('compra_' + s.time).concat(rune.todos('compra'))) {
      const B = R3box(z)
      const e = s.e
      if (e.x >= B[0] && e.x <= B[3] && e.y >= B[1] - 1 && e.y <= B[4] + 1 && e.z >= B[2] && e.z <= B[5]) return true
    }
    return false
  }
  function R3box (z) {
    const sx = Math.abs(z.sx || 1) / 2
    const sy = Math.abs(z.sy || 1) / 2
    const sz = Math.abs(z.sz || 1) / 2
    return [z.x - sx, z.y - sy, z.z - sz, z.x + sx, z.y + sy, z.z + sz]
  }
  function pontos (time) {
    return rune.todos('nascer_' + time).map(p => ({ x: p.x, y: p.y, z: p.z, ry: p.ry || 0 }))
  }
  function novaRodada () {
    S.rodada++
    S.fase = 'congelado'
    S.t = 3
    S.relogio = 115
    S.compraAte = rune.tempo + 3 + 20
    S.feed = []
    for (const time of ['ct', 'tr']) {
      const ps = pontos(time).sort(() => Math.random() - 0.5)
      const gs = S.gente.filter(s => s.time === time)
      gs.forEach((s, i) => {
        if (!s.vivo || S.rodada === 1) {
          s.armas = { 1: null, 2: pistolaDe(time), 3: 'faca' }
          s.mun = {}
          municiar(s, s.armas[2])
          if (!s.vivo) {
            s.colete = 0
            s.capacete = false
          }
        }
        s.vivo = true
        s.vida = 100
        s.alvo = null
        s.cam = null
        s.tiros = 0
        s.recarga = 0
        const p = ps[i % Math.max(1, ps.length)] || { x: 0, y: 2, z: 0, ry: 0 }
        nascer(s, p)
        if (s.bot) {
          s.atual = s.armas[1] ? 1 : 2
          botCompra(s)
          s.base = null
          s.pose = null
          if (s.e.c.esqueleto) rune.tocarAnimacao(s.e, 'idle1', { repetir: true, mistura: 0 })
          botPose(s, true)
        }
      })
    }
    const eu = S.eu
    if (eu) {
      const e = eu.e
      if (e.c.fps) {
        e.c.fps.alto = S.altoOlho
        e.c.fps.jump = S.pulo
      }
      equipar(eu, eu.armas[1] ? 1 : 2)
      S.vm.hide = false
    }
    S.rodadaFim = 0
    c4Dar()
    texto('aviso', '')
    avisar(S.rodada === 1 ? 'Rodada 1. Aperte B pra comprar.' : 'Rodada ' + S.rodada, 3)
  }
  function botCompra (s) {
    const time = s.time
    if (!s.armas[1]) {
      if (s.grana >= 3100 + 650 && Math.random() < 0.85) comprar(s, 'rifle2')
      else if (s.grana >= 2250 && Math.random() < 0.7) comprar(s, 'rifle1')
      else if (s.grana >= 1500 && Math.random() < 0.5) comprar(s, 'mp5')
    }
    if (s.grana >= 1000 && !s.capacete) comprar(s, 'capacete')
    else if (s.grana >= 650 && !s.colete) comprar(s, 'colete')
    if (time && s.armas[1]) s.atual = 1
  }
  function botPose (s, forca) {
    const a = armaAtual(s)
    const tipo = a.faca ? 'knife' : a.slot === 2 ? 'onehanded' : s.time === 'tr' ? 'ak47' : 'carbine'
    if (s.pose === tipo && !forca) return
    s.pose = tipo
    rune.tocarAnimacao(s.e, 'ref_aim_' + tipo, { camada: 'Bip01 Spine', repetir: true, mistura: 0.15 })
  }
  function iniciar () {
    navPrep()
    const eu = rune.achar('Jogador')
    S.vm = rune.achar('Arma na mão')
    S.luz = rune.todos().find(x => x.c.light && x.c.light.tipo === 'ponto' && !x.c.light.power) || null
    if (eu) {
      S.altoOlho = eu.c.fps ? eu.c.fps.alto : 0.71
      S.pulo = eu.c.fps ? eu.c.fps.jump : 6.8
      S.eu = novoSoldado(eu, CFG.time, false, 'Você')
      S.gente.push(S.eu)
    }
    const nomes = (CFG.nomes || []).slice()
    let k = 0
    for (const time of ['ct', 'tr']) {
      const total = Math.max(1, Math.min(10, Number(CFG.bots) || 1))
      const n = time === CFG.time ? total - 1 : total
      let i = 0
      while (i < n) {
        const e = rune.criar(time === 'tr' ? 'Bot TR' : 'Bot CT', 0, -500, 0)
        if (!e) break
        rune.trocarModelo(e, e.c.mesh.model)
        const nome = nomes.length ? nomes.splice(Math.floor(Math.random() * nomes.length), 1)[0] : 'Bot ' + (k + 1)
        e.name = nome
        S.gente.push(novoSoldado(e, time, true, nome))
        i++
        k++
      }
    }
    for (const s of S.gente) {
      if (s.bot) s.grana = 800
    }
    novaRodada()
  }
  function tecla (k) {
    const s = S.eu
    if (!s) return
    const key = String(k || '').toUpperCase()
    if (key === 'B') {
      S.loja = !S.loja && podeComprar(s)
      if (!S.loja && !podeComprar(s)) avisar('Agora não dá pra comprar aqui.', 1.5)
      return
    }
    if (S.loja && /^[1-9]$/.test(key)) {
      const item = LOJA[Number(key) - 1]
      if (item && !comprar(s, item[0])) avisar('Sem dinheiro ou já tem.', 1.2)
      S.loja = false
      return
    }
    if (!s.vivo || S.fase === 'fim2') return
    if (key === '1' && s.armas[1]) equipar(s, 1)
    if (key === '2' && s.armas[2]) equipar(s, 2)
    if (key === '3') equipar(s, 3)
    if (key === 'Q' && s.armas[s.antes]) equipar(s, s.antes)
    if (key === 'R') recarregar(s)
  }
  function podeComprar (s) {
    return s.vivo && rune.tempo < S.compraAte && (naCompra(s) || !rune.todos('compra_' + s.time).length)
  }
  function recarregar (s) {
    const id = s.armas[s.atual]
    const a = ARMAS[id]
    const m = s.mun[id]
    if (!a || a.faca || !m || s.recarga > 0 || m.pente >= a.pente || m.reserva <= 0) return
    s.recarga = s.bot ? 2.4 : 0
    if (!s.bot) {
      vmAnim('recarga')
      const nome = animDe(a, 'recarga')
      const an = S.vm && S.vm.c.esqueleto ? (S.vm.c.esqueleto.anims || []).find(x => x.nome === nome) : null
      s.recarga = an && an.dur ? Number(an.dur) : 2.5
      S.zoom = 0
    }
  }
  function fimRecarga (s) {
    const id = s.armas[s.atual]
    const a = ARMAS[id]
    const m = s.mun[id]
    if (!a || !m) return
    const pega = Math.min(a.pente - m.pente, m.reserva)
    m.pente += pega
    m.reserva -= pega
  }
  function olho (s) {
    const e = s.e
    return [e.x, e.y + (e.c.fps ? e.c.fps.alto : 0.71) + (e._eyeOff || 0), e.z]
  }
  function direcao (s, extra) {
    const e = s.e
    const pit = ((s.bot ? s.mirY || 0 : e._pitch || 0) + (extra || 0)) * Math.PI / 180
    const ry = (e.ry || 0) * Math.PI / 180
    return [-Math.sin(ry) * Math.cos(pit), Math.sin(pit), -Math.cos(ry) * Math.cos(pit)]
  }
  function espalhar (d, ang) {
    const up = Math.abs(d[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0]
    const r = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]]
    const rl = Math.hypot(r[0], r[1], r[2]) || 1
    const u = [r[1] * d[2] - r[2] * d[1], r[2] * d[0] - r[0] * d[2], r[0] * d[1] - r[1] * d[0]]
    const a = Math.random() * Math.PI * 2
    const m = Math.tan(ang) * Math.sqrt(Math.random())
    const o = [0, 1, 2].map(i => d[i] + (r[i] / rl * Math.cos(a) + u[i] / rl * Math.sin(a)) * m)
    const l = Math.hypot(o[0], o[1], o[2])
    return o.map(x => x / l)
  }
  function soldadoDe (obj) {
    return obj ? S.gente.find(s => s.e === obj) || null : null
  }
  function atirar (s) {
    const id = s.armas[s.atual]
    const a = ARMAS[id] || ARMAS.faca
    const t = rune.tempo
    if (t < s.prox || s.recarga > 0) return false
    const m = s.mun[id]
    if (!a.faca && (!m || m.pente <= 0)) {
      if (!s.bot) {
        som(a.slot === 2 ? 'dryfire_pistol' : 'dryfire_rifle', null, 0.8)
        s.prox = t + 0.3
        recarregar(s)
      } else recarregar(s)
      return false
    }
    s.prox = t + a.cad
    if (m) m.pente--
    const e = s.e
    const o = olho(s)
    if (!s.bot) {
      vmAnim('atira')
      som(a.som, null, 0.75)
      if (!a.faca) clarao(o, direcao(s))
    } else {
      som(a.som, e, 0.9, { alcance: 60 })
      rune.tocarAnimacao(e, 'ref_shoot_' + (s.pose || 'ak47'), { camada: 'Bip01 Spine', repetir: false, mistura: 0.05, reiniciar: true })
    }
    if (a.faca) {
      const d = direcao(s)
      const h = rune.raio(o, d, a.alcance, e)
      if (h) {
        const alvo = soldadoDe(h.objeto)
        if (alvo && alvo.vivo && alvo.time !== s.time) {
          ferir(alvo, s, id, a.dano + Math.random() * 20, false)
          som('knife_hit' + (1 + Math.floor(Math.random() * 4)), h.objeto, 0.8)
        } else som('knife_hitwall1', o, 0.7)
      }
      return true
    }
    const e2 = s.e
    const vel = e2.c.body ? Math.hypot(e2.c.body.vx || 0, e2.c.body.vz || 0) : 0
    let esp = a.esp * (1 + Math.min(s.tiros, 8) * 0.3)
    if (a.zoom) esp = !s.bot && S.zoom ? a.mira : a.esp
    if (!e2._ground && !s.bot) esp += 0.12
    else if (vel > 3) esp += a.slot === 1 ? 0.06 : 0.025
    if (e2._agachado) esp *= 0.75
    if (s.bot) esp = a.esp * 0.6 + (DIF[CFG.dif] || DIF.normal).erro * Math.PI / 180
    s.tiros++
    s.tiroT = t
    const base = s.bot ? s.mira : direcao(s, (S.punch || 0) * 1.2)
    const d = espalhar(base, esp)
    const h = rune.raio(o, d, 120, e)
    if (!s.bot) {
      S.punch = Math.min(12, (S.punch || 0) + a.recuo * (0.6 + Math.random() * 0.5))
      S.yawKick = (Math.random() - 0.5) * a.recuo * 0.5
    }
    if (!h) return true
    const alvo = soldadoDe(h.objeto)
    if (alvo) {
      if (alvo.vivo && alvo.time !== s.time) {
        const rel = h.ponto[1] - alvo.e.y
        const agach = alvo.e._agachado
        const cab = rel > (agach ? 0.15 : 0.62)
        const perna = rel < (agach ? -0.3 : -0.25)
        let dano = a.dano * Math.pow(a.cai || 0.9, h.dist / 12.7)
        if (cab) dano *= 4
        else if (perna) dano *= 0.75
        else if (rel < 0.1) dano *= 1.25
        ferir(alvo, s, id, dano, cab, perna)
      }
      return true
    }
    if (h.normal && rune.marca) rune.marca(h.ponto, h.normal, 'tiro' + (1 + Math.floor(Math.random() * 5)), 0.09 + Math.random() * 0.03)
    if (Math.random() < 0.25) som('ric_conc-' + (1 + Math.floor(Math.random() * 2)), h.ponto, 0.5, { alcance: 25 })
    return true
  }
  function clarao (o, d) {
    const L = S.luz
    if (!L || !L.c.light) return
    L.x = o[0] + d[0] * 0.9
    L.y = o[1] + d[1] * 0.9 - 0.1
    L.z = o[2] + d[2] * 0.9
    L.c.light.power = 2.2
    S.luzT = 0.06
  }
  function ferir (alvo, de, arma, dano, cab, perna) {
    let d = dano
    if (alvo.colete > 0 && !perna && (!cab || alvo.capacete)) {
      const vida = d * 0.6
      alvo.colete = Math.max(0, alvo.colete - (d - vida) * 0.5)
      d = vida
      som(cab ? 'bhit_helmet-1' : 'bhit_kevlar-1', alvo.e, 0.8)
    } else som(cab ? 'headshot' + (1 + Math.floor(Math.random() * 3)) : 'bhit_flesh-' + (1 + Math.floor(Math.random() * 3)), alvo.e, 0.8)
    alvo.vida -= d
    if (!alvo.bot) {
      S.dor = 0.45
      S.punch = (S.punch || 0) + 1.5
    } else if (!alvo.alvo || Math.random() < 0.6) {
      alvo.alvo = de
      alvo.reacao = rune.tempo + 0.15
      alvo.viuEm = rune.tempo
    }
    if (alvo.vida <= 0) matar(alvo, de, arma, cab)
  }
  function matar (s, de, arma, cab) {
    c4Larga(s)
    s.vivo = false
    s.vida = 0
    s.mortes++
    const e = s.e
    if (de && de !== s) {
      de.abates++
      de.grana = Math.min(16000, de.grana + (arma === 'faca' ? 1500 : 300))
    }
    S.feed.unshift({ a: de ? de.nome : '', b: s.nome, arma: (ARMAS[arma] || {}).nome || (arma === 'c4' ? 'Bomba' : ''), cab, t: 6, ta: de ? de.time : '', tb: s.time })
    if (S.feed.length > 5) S.feed.length = 5
    som(cab ? 'headshot' + (1 + Math.floor(Math.random() * 3)) : 'die' + (1 + Math.floor(Math.random() * 3)), e, 0.9)
    if (s.bot) {
      if (e.c.body) {
        s.corpo = Object.assign({}, e.c.body)
        e.c.body = null
      }
      rune.pararAnimacao(e, 0.1, 'camada')
      const mortes = cab ? ['head'] : e._agachado ? ['crouch_die'] : ['death1', 'death2', 'death3', 'back', 'forward', 'gutshot', 'left', 'right']
      rune.tocarAnimacao(e, sorteio(mortes), { repetir: false, mistura: 0.08 })
    } else {
      if (e.c.fps) {
        e.c.fps.speed = 0
        e.c.fps.jump = 0
        e.c.fps.alto = -0.55
      }
      if (S.vm) S.vm.hide = true
      S.zoom = 0
      S.loja = false
      avisar('Você morreu. Espere a próxima rodada.', 5)
    }
    checarFim()
  }
  function checarFim () {
    if (S.fase === 'fim') return
    const ct = vivos('ct').length
    const tr = vivos('tr').length
    if (ct && tr) return
    if (!tr && ct && S.c4 && S.c4.estado === 'plantada') return
    terminar(ct ? 'ct' : 'tr')
  }
  function terminar (venc, motivo) {
    S.fase = 'fim'
    S.t = 5
    S.placar[venc]++
    avisar((motivo ? motivo + '. ' : '') + (venc === 'ct' ? 'Os Contra-Terroristas venceram' : 'Os Terroristas venceram'), 5)
    som(venc === 'ct' ? 'ctwin' : 'terwin', null, 0.9)
    for (const s of S.gente) {
      s.grana = Math.min(16000, s.grana + (s.time === venc ? 3250 : 1400))
    }
  }
  function botVer (s) {
    const e = s.e
    const o = olho(s)
    let best = null
    let bd = Infinity
    for (const x of S.gente) {
      if (!x.vivo || x.time === s.time) continue
      const d = dist(e, x.e)
      if (d > 75 || d >= bd) continue
      const dx = x.e.x - e.x
      const dz = x.e.z - e.z
      const ry = (e.ry || 0) * Math.PI / 180
      const f = (-Math.sin(ry) * dx - Math.cos(ry) * dz) / (Math.hypot(dx, dz) || 1)
      const lembra = s.alvo === x && rune.tempo - (s.viuEm || 0) < 2
      if (f < 0.25 && !lembra && d > 3) continue
      const alvo = [x.e.x, x.e.y + 0.3, x.e.z]
      const dir = [alvo[0] - o[0], alvo[1] - o[1], alvo[2] - o[2]]
      const h = rune.raio(o, dir, d + 1, e)
      if (h && h.objeto === x.e) {
        best = x
        bd = d
      }
    }
    if (best) {
      if (s.alvo !== best) s.reacao = rune.tempo + (DIF[CFG.dif] || DIF.normal).reacao * (0.7 + Math.random() * 0.6)
      s.alvo = best
      s.viuEm = rune.tempo
      s.ultimaPos = [best.e.x, best.e.y, best.e.z]
    } else if (s.alvo && rune.tempo - (s.viuEm || 0) > 1.2) {
      s.alvo = null
      s.cam = null
    }
  }
  function virar (s, alvoRy, dt, vel) {
    const e = s.e
    let d = ((alvoRy - (e.ry || 0)) % 360 + 540) % 360 - 180
    const passo = vel * dt
    if (Math.abs(d) < passo) d = d < 0 ? -Math.abs(d) : Math.abs(d)
    else d = Math.sign(d) * passo
    e.ry = (e.ry || 0) + d
  }
  function botLuta (s, dt) {
    const e = s.e
    const x = s.alvo
    const b = e.c.body
    if (!x || !x.vivo) {
      s.alvo = null
      return
    }
    const o = olho(s)
    const t = [x.e.x - o[0], x.e.y + (x.e._agachado ? 0.05 : 0.35) - o[1], x.e.z - o[2]]
    const ry = Math.atan2(-t[0], -t[2]) * 180 / Math.PI
    virar(s, ry, dt, 420)
    const hd = Math.hypot(t[0], t[2])
    s.mirY = Math.atan2(t[1], hd) * 180 / Math.PI
    const l = Math.hypot(t[0], t[1], t[2]) || 1
    s.mira = [t[0] / l, t[1] / l, t[2] / l]
    if (b) {
      s.lado = s.lado || (Math.random() < 0.5 ? -1 : 1)
      if (Math.random() < dt * 0.8) s.lado = -s.lado
      const r = (e.ry || 0) * Math.PI / 180
      const sp = (armaAtual(s).vel || 250) * U * 0.45
      b.vx = Math.cos(r) * s.lado * sp
      b.vz = -Math.sin(r) * s.lado * sp
    }
    const erro = Math.abs(((ry - (e.ry || 0)) % 360 + 540) % 360 - 180)
    if (rune.tempo < s.reacao || erro > 12 || rune.tempo - (s.viuEm || 0) > 0.3) return
    const a = armaAtual(s)
    if (s.pausa > rune.tempo) return
    if (atirar(s)) {
      s.rajada++
      if (!a.auto || s.rajada > 3 + Math.floor(Math.random() * 4)) {
        s.rajada = 0
        s.tiros = 0
        s.pausa = rune.tempo + (a.auto ? 0.25 + Math.random() * 0.35 : 0.15 + Math.random() * 0.3)
      }
    }
  }
  function botMeta (s) {
    const alvos = rune.todos('bomba')
    const c = S.c4
    if (c && (c.estado === 'plantada' || c.estado === 'caida') && (s.time === 'ct') === (c.estado === 'plantada')) return areaEm(c.pos[0], c.pos[1] + 0.85, c.pos[2])
    if (c && c.estado === 'com' && c.dono === s) {
      const z = s.meta || sorteio(alvos)
      s.meta = z
      return areaEm(z.x, z.y, z.z)
    }
    if (s.ultimaPos && Math.random() < 0.7) {
      const p = s.ultimaPos
      s.ultimaPos = null
      return areaEm(p[0], p[1], p[2])
    }
    if (s.time === 'tr' || Math.random() < 0.35) {
      if (alvos.length && Math.random() < 0.8) {
        const z = s.meta || sorteio(alvos)
        s.meta = z
        const a = areaEm(z.x + (Math.random() - 0.5) * Math.abs(z.sx || 1) * 0.6, z.y, z.z + (Math.random() - 0.5) * Math.abs(z.sz || 1) * 0.6)
        if (a) return a
      }
      const ini = pontos(s.time === 'tr' ? 'ct' : 'tr')
      if (ini.length) {
        const p = sorteio(ini)
        return areaEm(p.x, p.y, p.z)
      }
    }
    if (alvos.length) {
      const z = s.meta || sorteio(alvos)
      s.meta = z
      return areaEm(z.x + (Math.random() - 0.5) * Math.abs(z.sx || 1), z.y, z.z + (Math.random() - 0.5) * Math.abs(z.sz || 1))
    }
    return S.nav ? sorteio(S.nav.lista) : null
  }
  function botAnda (s, dt) {
    const e = s.e
    const b = e.c.body
    if (!b) return
    if (!s.cam || s.ci >= s.cam.length) {
      if (s.espera > rune.tempo) {
        b.vx = 0
        b.vz = 0
        virar(s, s.olhaRy || e.ry || 0, dt, 90)
        return
      }
      const de = areaEm(e.x, e.y - 0.9, e.z)
      const para = botMeta(s)
      s.cam = caminho(de, para) || null
      s.ci = 0
      if (!s.cam) {
        s.espera = rune.tempo + 1 + Math.random() * 2
        s.olhaRy = (e.ry || 0) + (Math.random() - 0.5) * 180
        return
      }
      s.preso = 0
      s.ref = [e.x, e.z]
      s.refT = rune.tempo
    }
    const p = s.cam[s.ci]
    const dx = p[0] - e.x
    const dz = p[2] - e.z
    const d = Math.hypot(dx, dz)
    if (d < 0.7) {
      s.ci++
      if (s.ci >= s.cam.length) {
        s.espera = rune.tempo + (s.time === 'ct' ? 3 + Math.random() * 6 : 1 + Math.random() * 3)
        s.olhaRy = (e.ry || 0) + (Math.random() - 0.5) * 220
      }
      return
    }
    const sp = (armaAtual(s).vel || 250) * U
    b.vx = dx / d * sp
    b.vz = dz / d * sp
    virar(s, Math.atan2(-dx, -dz) * 180 / Math.PI, dt, 300)
    s.mirY = 0
    if (rune.tempo - s.refT > 1) {
      const mov = Math.hypot(e.x - s.ref[0], e.z - s.ref[1])
      s.ref = [e.x, e.z]
      s.refT = rune.tempo
      if (mov < 0.5) {
        s.preso++
        if (e._ground) b.vy = 6.8
        if (s.preso > 2) {
          s.cam = null
          s.preso = 0
        }
      } else s.preso = 0
    }
  }
  function botAnim (s) {
    const e = s.e
    const b = e.c.body
    if (!b || !e.c.esqueleto) return
    const v = Math.hypot(b.vx || 0, b.vz || 0)
    const nome = !e._ground && Math.abs(b.vy || 0) > 2 ? 'jump' : v > 3.2 ? 'run' : v > 0.3 ? 'walk' : 'idle1'
    if (s.base !== nome) {
      s.base = nome
      rune.tocarAnimacao(e, nome, { repetir: nome !== 'jump', mistura: 0.15, vel: nome === 'run' ? Math.max(0.6, v / 6) : 1 })
    }
    botPose(s, false)
  }
  function botPasso (s, dt) {
    if (!s.vivo) return
    const e = s.e
    const b = e.c.body
    if (S.fase === 'congelado') {
      if (b) {
        b.vx = 0
        b.vz = 0
      }
      botAnim(s)
      return
    }
    if (s.recarga > 0) {
      s.recarga -= dt
      if (s.recarga <= 0) {
        s.recarga = 0
        fimRecarga(s)
      }
    }
    s.pensar -= dt
    if (s.pensar <= 0) {
      s.pensar = 0.12 + Math.random() * 0.12
      botVer(s)
    }
    c4Pega(s)
    const ocupado = !s.alvo && (c4Planta(s, dt) || c4Desarma(s, dt))
    if (ocupado) {
      if (b) {
        b.vx = 0
        b.vz = 0
      }
    } else if (s.alvo) botLuta(s, dt)
    else botAnda(s, dt)
    if (b && e._ground && Math.hypot(b.vx || 0, b.vz || 0) > 3.5) {
      s.passos = (s.passos || 0) - dt
      if (s.passos <= 0) {
        s.passos = 0.36
        som('pl_step' + (1 + Math.floor(Math.random() * 4)), e, 0.55, { alcance: 22 })
      }
    }
    botAnim(s)
  }
  function euPasso (dt) {
    const s = S.eu
    if (!s) return
    const e = s.e
    const m = rune.mouse || {}
    const fps = e.c.fps
    if (!s.vivo) return
    if (fps) {
      const a = armaAtual(s)
      fps.speed = S.fase === 'congelado' ? 0 : (a.vel || 250) * U * (S.zoom ? 0.7 : 1)
      fps.jump = S.fase === 'congelado' ? 0 : S.pulo
    }
    if (s.recarga > 0) {
      s.recarga -= dt
      if (s.recarga <= 0) {
        s.recarga = 0
        fimRecarga(s)
      }
    }
    const a = armaAtual(s)
    const segura = rune.mouseTravado() && m.down && !S.loja
    if (segura && (m.b || 0) === 0 && S.fase !== 'congelado') {
      if (a.auto || !S.segurou) atirar(s)
      S.segurou = true
    } else {
      S.segurou = false
      if (rune.tempo - (s.tiroT || 0) > 0.25) s.tiros = 0
    }
    const dir = segura && m.b === 2
    if (dir && !S.dirAntes) {
      if (a.zoom) {
        S.zoom = S.zoom ? 0 : 1
        som('zoom', null, 0.6)
      } else if (a.faca && rune.tempo >= s.prox) {
        s.prox = rune.tempo + 1
        vmAnim('facada')
        const h = rune.raio(olho(s), direcao(s), 1.9, e)
        const alvo = h ? soldadoDe(h.objeto) : null
        if (alvo && alvo.vivo && alvo.time !== s.time) ferir(alvo, s, 'faca', 65, false)
        som(alvo ? 'knife_stab' : 'knife_slash2', null, 0.8)
      }
    }
    S.dirAntes = dir
    c4Pega(s)
    const usa = rune.tecla('E') && S.fase === 'jogando'
    const fazendo = usa && (c4Planta(s, dt) || c4Desarma(s, dt))
    if (!usa) {
      s.plantando = 0
      s.desarmando = 0
    }
    S.fazendo = fazendo ? (s.plantando ? 'Plantando ' + Math.min(100, Math.round(s.plantando / 3 * 100)) + '%' : 'Desarmando ' + Math.min(100, Math.round(s.desarmando / 10 * 100)) + '%') : ''
    if (fazendo && fps) fps.speed = 0
    if (e._ground && e.c.body && !e._agachado && !rune.tecla('Shift')) {
      const v = Math.hypot(e.c.body.vx || 0, e.c.body.vz || 0)
      if (v > 3.6) {
        S.passos = (S.passos || 0) - dt
        if (S.passos <= 0) {
          S.passos = 0.34
          som('pl_step' + (1 + Math.floor(Math.random() * 4)), null, 0.35)
        }
      }
    }
    S.punch = Math.max(0, (S.punch || 0) - dt * (S.punch > 4 ? 14 : 8))
    e._kick = (S.punch || 0) / 1.2
    if (S.yawKick) {
      e.ry = (e.ry || 0) + S.yawKick
      S.yawKick = 0
    }
    const cam = rune.camera()
    if (cam && cam.c.camera) cam.c.camera.fov = S.zoom ? 22 : S.fov
    if (S.vm) S.vm.hide = !!S.zoom || !s.vivo
    if (S.vm && e.c.body) {
      const v = Math.hypot(e.c.body.vx || 0, e.c.body.vz || 0)
      S.bob = (S.bob || 0) + dt * v * 1.4
      const k = Math.min(1, v / 6) * (e._ground ? 1 : 0.3)
      S.vm.y = Math.sin(S.bob * 2) * 0.006 * k - 0.004 * k
      S.vm.x = Math.cos(S.bob) * 0.005 * k
    }
  }
  function hud () {
    const s = S.eu
    if (!s) return
    const a = armaAtual(s)
    const m = s.mun[s.armas[s.atual]]
    texto('vida', String(Math.max(0, Math.ceil(s.vida))))
    texto('colete', String(Math.ceil(s.colete)))
    texto('grana', '$ ' + s.grana)
    texto('pente', a.faca || !m ? '' : String(m.pente))
    texto('reserva', a.faca || !m ? '' : String(m.reserva))
    texto('nomeArma', a.nome)
    const r = Math.max(0, Math.ceil(S.fase === 'congelado' ? S.relogio : S.relogio))
    const c = S.c4
    const bomba = c && c.estado === 'plantada'
    texto('tempo', bomba ? 'BOMBA' : Math.floor(r / 60) + ':' + String(r % 60).padStart(2, '0'))
    texto('acao', S.fazendo || (c && c.estado === 'com' && c.dono === s ? 'Você está com a bomba (segure E na área A ou B)' : ''))
    texto('pct', String(S.placar.ct))
    texto('ptr', String(S.placar.tr))
    texto('vivosCt', String(vivos('ct').length))
    texto('vivosTr', String(vivos('tr').length))
    texto('aviso', S.avisoT > 0 ? S.aviso : '')
    const f = S.feed.map(x => (x.a ? x.a : '') + ' [' + x.arma + (x.cab ? ' ✱' : '') + '] ' + x.b).join('\n')
    texto('feed', f)
    const loja = el('loja')
    if (loja) loja.hidden = !S.loja
    const tab = el('tab')
    const mostra = rune.tecla('Tab')
    if (tab) {
      tab.hidden = !mostra
      if (mostra) texto('tabTxt', ['ct', 'tr'].map(t => (t === 'ct' ? 'Contra-Terroristas ' : 'Terroristas ') + S.placar[t] + '\n' + S.gente.filter(x => x.time === t).sort((x, y) => y.abates - x.abates).map(x => (x.vivo ? '' : '✝ ') + x.nome + '   ' + x.abates + ' / ' + x.mortes).join('\n')).join('\n\n'))
    }
    const lun = el('luneta')
    if (lun) lun.hidden = !S.zoom
    const mira = el('mira')
    if (mira) {
      const e = s.e
      const v = e.c.body ? Math.hypot(e.c.body.vx || 0, e.c.body.vz || 0) : 0
      const g = Math.round(5 + Math.min(18, s.tiros * 2.2 + v * 1.2 + (e._ground ? 0 : 10)))
      if (S.ultimo.gap !== g) {
        S.ultimo.gap = g
        mira.style.setProperty('--gap', g + 'px')
      }
      mira.hidden = !!S.zoom || !s.vivo || a.zoom
    }
    const dor = el('dor')
    if (dor) dor.style.opacity = String(Math.max(0, S.dor || 0))
    const lis = el('lista')
    if (lis && S.loja && !S.lojaFeita) {
      S.lojaFeita = true
      lis.textContent = LOJA.map((x, i) => (i + 1) + '  ' + (x[0] === 'rifle1' ? (s.time === 'tr' ? 'Galil (2000)' : 'FAMAS (2250)') : x[0] === 'rifle2' ? (s.time === 'tr' ? 'AK-47 (2500)' : 'M4A1 (3100)') : ARMAS[x[0]] ? ARMAS[x[0]].nome + ' (' + ARMAS[x[0]].preco + ')' : x[1] === 'Munição' ? 'Munição (60)' : x[1])).join('\n')
    }
    if (!S.loja) S.lojaFeita = false
  }
  function passo (dt) {
    if (!S.eu && !S.gente.length) return
    S.t -= dt
    S.avisoT -= dt
    S.dor = Math.max(0, (S.dor || 0) - dt)
    if (S.luz && S.luzT !== undefined) {
      S.luzT -= dt
      if (S.luzT <= 0 && S.luz.c.light.power) S.luz.c.light.power = 0
    }
    for (const f of S.feed) f.t -= dt
    S.feed = S.feed.filter(f => f.t > 0)
    const agora = rune.tempo
    const vez = S.evs.filter(x => x.at <= agora)
    if (vez.length) {
      S.evs = S.evs.filter(x => x.at > agora)
      for (const x of vez) som(x.som, null, 0.7)
    }
    for (const k of ['B', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'Q', 'R']) {
      if (rune.apertou(k)) tecla(k)
    }
    if (S.fase === 'congelado' && S.t <= 0) {
      S.fase = 'jogando'
      som(sorteio(['moveout', 'letsgo', 'locknload', 'go']), null, 0.8)
    } else if (S.fase === 'jogando') {
      S.relogio -= dt
      if (S.relogio <= 0 && !(S.c4 && S.c4.estado === 'plantada')) terminar('ct', 'O tempo acabou')
      c4Passo(dt)
    } else if (S.fase === 'fim' && S.t <= 0) novaRodada()
    euPasso(dt)
    for (const s of S.gente) {
      if (s.bot) botPasso(s, dt)
    }
    hud()
  }
  function aoTrocarCena () {
    if (S.iniciado) return
    S.iniciado = true
    S.fov = (rune.camera() && rune.camera().c.camera && rune.camera().c.camera.fov) || 74
    iniciar()
  }
  function aCadaQuadroDoJogo (dt) {
    passo(dt)
  }
}

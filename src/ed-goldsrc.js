const GOLDSRC = {
  ARMAS: ['knife', 'glock18', 'usp', 'deagle', 'mp5', 'p90', 'galil', 'famas', 'ak47', 'm4a1', 'awp'],
  SONS: ['player/pl_step1', 'player/pl_step2', 'player/pl_step3', 'player/pl_step4', 'player/die1', 'player/die2', 'player/die3', 'player/headshot1', 'player/headshot2', 'player/headshot3', 'player/bhit_flesh-1', 'player/bhit_flesh-2', 'player/bhit_flesh-3', 'player/bhit_kevlar-1', 'player/bhit_helmet-1', 'weapons/ak47-1', 'weapons/m4a1_unsil-1', 'weapons/usp_unsil-1', 'weapons/glock18-2', 'weapons/deagle-2', 'weapons/mp5-1', 'weapons/p90-1', 'weapons/galil-1', 'weapons/famas-1', 'weapons/awp1', 'weapons/knife_deploy1', 'weapons/knife_hit1', 'weapons/knife_hit2', 'weapons/knife_hit3', 'weapons/knife_hit4', 'weapons/knife_hitwall1', 'weapons/knife_slash1', 'weapons/knife_slash2', 'weapons/knife_stab', 'weapons/dryfire_pistol', 'weapons/dryfire_rifle', 'weapons/ric_conc-1', 'weapons/ric_conc-2', 'weapons/zoom', 'weapons/boltpull1', 'items/kevlar', 'radio/moveout', 'radio/letsgo', 'radio/locknload', 'radio/go', 'radio/ctwin', 'radio/terwin', 'radio/bombpl', 'radio/bombdef', 'weapons/c4_plant', 'weapons/c4_click', 'weapons/c4_beep1', 'weapons/c4_beep2', 'weapons/c4_beep3', 'weapons/c4_beep4', 'weapons/c4_explode1', 'weapons/c4_disarm', 'weapons/c4_disarmed'],
  NOMES: ['Zé', 'Tião', 'Juca', 'Bia', 'Duda', 'Caju', 'Pipoca', 'Tatu', 'Faísca', 'Biscoito', 'Lulu', 'Rato', 'Tanque', 'Sombra', 'Vovô', 'Paçoca', 'Chico', 'Mel', 'Teco', 'Nina'],
  indice (files) {
    const prio = { cstrike: 0, cstrike_downloads: 1, czero: 2, valve: 3 }
    const mapa = new Map()
    for (const f of files) {
      const ps = String(f.webkitRelativePath || f.zipPath || f.name).replace(/\\/g, '/').toLowerCase().split('/')
      const i = ps.findIndex(x => prio[x] !== undefined)
      let pri = 4
      let resto = ps[ps.length - 1]
      if (i >= 0) {
        pri = prio[ps[i]]
        resto = ps.slice(i + 1).join('/')
      } else {
        const j = ps.findIndex(x => ['maps', 'models', 'sound', 'gfx', 'sprites'].includes(x))
        if (j >= 0) resto = ps.slice(j).join('/')
      }
      const old = mapa.get(resto)
      if (!old || old.pri > pri) mapa.set(resto, { f, pri })
    }
    const nomes = new Map()
    for (const [k, v] of mapa) {
      const b = k.split('/').pop()
      const old = nomes.get(b)
      if (!old || old.pri > v.pri) nomes.set(b, v)
    }
    return {
      pega: c => {
        const x = mapa.get(String(c).toLowerCase())
        return x ? x.f : null
      },
      achar: n => {
        const x = nomes.get(String(n).toLowerCase())
        return x ? x.f : null
      },
      lista: Array.from(mapa.keys())
    }
  },
  async pedir () {
    const ok = await modal({ title: 'Counter-Strike 1.6', body: h('div', { class: 'imp-mod' }, h('p', null, T('Este projeto monta o Counter-Strike 1.6 com os arquivos do seu jogo. Eles não vêm dentro do .rune.')), h('p', null, T('Escolha a pasta “cstrike” do seu Counter-Strike 1.6, ou a pasta do Half-Life que tem as pastas “cstrike” e “valve” dentro.')), h('p', { class: 'hint' }, T('Na Steam: botão direito no jogo → Gerenciar → Ver arquivos locais.'))), acts: [{ label: T('Agora não'), value: false }, { label: T('Escolher a pasta'), value: true, kind: 'pri' }] })
    if (ok) this.abrir()
  },
  capa () {
    const P = R.newProject('Counter-Strike 1.6', '2d')
    const sc = P.scenes[0]
    sc.name = 'Counter-Strike 1.6'
    sc.bg = '#0c0e11'
    const e = R.newEntity('Capa', '2d')
    e.layer = 'ui'
    e.c.html = { html: '<div class="capa">\n  <div class="alvo"></div>\n  <h1>COUNTER-STRIKE <span>1.6</span></h1>\n  <p>Na Rune, com os arquivos do seu jogo.</p>\n  <button data-acao="pasta">Escolher a pasta do jogo</button>\n  <small>Escolha a pasta “cstrike” (ou a do Half-Life inteira). Os mapas, modelos e sons do jogo não vêm neste projeto: a Rune lê do seu computador.</small>\n</div>\n', css: '.capa { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px; text-align: center; color: #e9e4d8; font: 500 22px "Segoe UI", system-ui, sans-serif; background: radial-gradient(ellipse at 50% 40%, #2b2a24 0, #0c0e11 70%) }\n.alvo { width: 90px; height: 90px; border: 3px solid #ffb02e; border-radius: 50%; position: relative; box-shadow: 0 0 30px #ffb02e55 }\n.alvo::before, .alvo::after { content: ""; position: absolute; background: #ffb02e; left: 50%; top: 50%; transform: translate(-50%, -50%) }\n.alvo::before { width: 128px; height: 3px }\n.alvo::after { width: 3px; height: 128px }\n.capa h1 { margin: 0; font: 900 64px "Arial Narrow", "Segoe UI", sans-serif; letter-spacing: 2px; color: #fff }\n.capa h1 span { color: #ffb02e }\n.capa p { margin: 0; color: #c9c2b2 }\n.capa button { padding: 14px 34px; border: 0; border-radius: 10px; background: #ffb02e; color: #1a1408; font: 800 24px "Segoe UI", sans-serif; cursor: pointer }\n.capa button:hover { background: #ffc35c }\n.capa small { max-width: 640px; font-size: 16px; color: #8d877a; line-height: 1.5 }\n' }
    sc.ents.push(e)
    P.modules = [{ id: R.uid('m'), name: 'Abrir a pasta', code: "function aoAcaoDoJogo (nome) {\n  if (nome !== 'pasta') return\n  if (typeof GOLDSRC !== 'undefined') GOLDSRC.abrir()\n  else rune.imprimir('Abra este projeto na Rune Engine pra escolher a pasta do jogo.')\n}\n" }]
    P.cs16 = { pedir: true }
    return P
  },
  abrir () {
    const inp = document.createElement('input')
    inp.type = 'file'
    inp.multiple = true
    inp.webkitdirectory = true
    inp.style.display = 'none'
    document.body.append(inp)
    inp.onchange = () => {
      const fs = Array.from(inp.files || [])
      inp.remove()
      if (fs.length) this.escolher(fs)
    }
    inp.click()
  },
  async escolher (files) {
    const idx = this.indice(files)
    const mapas = idx.lista.filter(k => /^maps\/[^/]+\.bsp$/.test(k)).map(k => k.slice(5, -4)).sort()
    const tem = !!idx.pega('models/v_ak47.mdl') && !!idx.pega('models/player/terror/terror.mdl')
    if (!mapas.length || !tem) {
      await modal({ title: T('Não achei o Counter-Strike nessa pasta'), body: h('div', { class: 'imp-mod' }, h('p', null, T('Escolha a pasta “cstrike” do seu Counter-Strike 1.6, ou a pasta do Half-Life que tem as pastas “cstrike” e “valve” dentro.')), h('p', { class: 'hint' }, T('Na Steam: botão direito no jogo → Gerenciar → Ver arquivos locais.'))), acts: [{ label: T('Entendi'), value: true, kind: 'pri' }] })
      return
    }
    const sel = h('select', { class: 'in' }, ...mapas.map(m => h('option', { value: m }, m)))
    sel.value = mapas.includes('de_dust2') ? 'de_dust2' : mapas.find(m => /^de_/.test(m)) || mapas[0]
    const nb = h('input', { class: 'in', type: 'number', min: 1, max: 8, value: 5, style: { width: '80px' } })
    const tm = h('select', { class: 'in' }, h('option', { value: 'ct' }, T('Contra-Terroristas')), h('option', { value: 'tr' }, T('Terroristas')))
    const df = h('select', { class: 'in' }, h('option', { value: 'facil' }, T('Fácil')), h('option', { value: 'normal' }, T('Normal')), h('option', { value: 'dificil' }, T('Difícil')))
    df.value = 'normal'
    const valve = !!idx.achar('halflife.wad')
    const corpo = h('div', { class: 'imp-mod' },
      h('p', null, `${mapas.length} ${T('mapas encontrados')}.`),
      h('div', { class: 'f' }, h('label', null, T('Mapa')), sel),
      h('div', { class: 'f' }, h('label', null, T('Jogadores por time')), nb),
      h('div', { class: 'f' }, h('label', null, T('Seu time')), tm),
      h('div', { class: 'f' }, h('label', null, T('Bots')), df),
      valve ? null : h('p', { class: 'hint warn' }, T('A pasta “valve” não veio junto, então algumas texturas podem faltar. Pra ficar completo, escolha a pasta do Half-Life inteira.')),
      h('p', { class: 'hint' }, T('A Rune lê os arquivos do seu jogo e monta um projeto pra você jogar e mexer. Os arquivos do jogo continuam sendo seus: não compartilhe nem exporte esse projeto, porque ele leva os modelos, sons e mapas da Valve.')))
    const ok = await modal({ title: T('Counter-Strike 1.6 na Rune'), body: corpo, wide: true, acts: [{ label: T('Cancelar'), value: false }, { label: T('Montar'), value: true, kind: 'pri' }] })
    if (!ok) return
    await this.montar(idx, { mapa: sel.value, bots: Math.max(1, Math.min(8, Number(nb.value) || 5)), time: tm.value, dif: df.value })
  },
  async bytes (f) {
    return new Uint8Array(await f.arrayBuffer())
  },
  async lerMdl (idx, caminho) {
    const f = idx.pega(caminho)
    if (!f) return null
    const base = caminho.replace(/\.mdl$/i, '')
    const extra = new Map()
    for (const suf of ['t', '01', '02', '03', '04']) {
      const x = idx.pega(base + suf + '.mdl')
      if (x) extra.set(suf, await this.bytes(x))
    }
    return MDL.ler(await this.bytes(f), suf => extra.get(suf) || null)
  },
  decal (u8) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength)
    const w = dv.getUint32(16, true)
    const h2 = dv.getUint32(20, true)
    const o0 = dv.getUint32(24, true)
    const o3 = dv.getUint32(36, true)
    const pal = o3 + (w >> 3) * (h2 >> 3) + 2
    const cv = document.createElement('canvas')
    cv.width = w
    cv.height = h2
    const im = new ImageData(w, h2)
    let i = 0
    while (i < w * h2) {
      im.data[i * 4] = u8[pal + 765] || 0
      im.data[i * 4 + 1] = u8[pal + 766] || 0
      im.data[i * 4 + 2] = u8[pal + 767] || 0
      im.data[i * 4 + 3] = Math.min(255, u8[o0 + i] * 1.3)
      i++
    }
    cv.getContext('2d').putImageData(im, 0, 0)
    return cv.toDataURL('image/png')
  },
  nav (u8, X) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength)
    if (dv.getUint32(0, true) !== 0xFEEDFACE) return null
    const ver = dv.getUint32(4, true)
    let p = 8
    if (ver >= 4) p += 4
    if (ver >= 5) {
      const n = dv.getUint16(p, true)
      p += 2
      let i = 0
      while (i < n) {
        p += 2 + dv.getUint16(p, true)
        i++
      }
    }
    const na = dv.getUint32(p, true)
    p += 4
    const areas = []
    const r2 = v => Math.round(v * 100) / 100
    let i = 0
    while (i < na && p < u8.length) {
      const id = dv.getUint32(p, true)
      p += 4
      if (ver >= 2) p += 1
      const lo = [dv.getFloat32(p, true), dv.getFloat32(p + 4, true), dv.getFloat32(p + 8, true)]
      const hi = [dv.getFloat32(p + 12, true), dv.getFloat32(p + 16, true), dv.getFloat32(p + 20, true)]
      const ne = dv.getFloat32(p + 24, true)
      const sw = dv.getFloat32(p + 28, true)
      p += 32
      const viz = []
      let d = 0
      while (d < 4) {
        const c = dv.getUint32(p, true)
        p += 4
        let k = 0
        while (k < c) {
          viz.push(dv.getUint32(p, true))
          p += 4
          k++
        }
        d++
      }
      const nh = u8[p]
      p += 1 + nh * (ver >= 2 ? 17 : 12)
      const nap = u8[p]
      p += 1 + nap * 14
      const nen = dv.getUint32(p, true)
      p += 4
      let k = 0
      while (k < nen) {
        p += 10
        const ns = u8[p]
        p += 1 + ns * 5
        k++
      }
      if (ver >= 5) p += 2
      const a = X([lo[0], lo[1], (lo[2] + hi[2] + ne + sw) / 4])
      const b = X([hi[0], hi[1], (lo[2] + hi[2] + ne + sw) / 4])
      areas.push([id, r2(Math.min(a[0], b[0])), r2(Math.min(a[2], b[2])), r2(Math.max(a[0], b[0])), r2(Math.max(a[2], b[2])), r2(a[1]), viz])
      i++
    }
    return { areas }
  },
  hud () {
    const html = `<div id="cs">
  <div id="dor"></div>
  <div id="luneta" hidden><i class="lh"></i><i class="lv"></i></div>
  <div id="mira"><i class="m t"></i><i class="m b"></i><i class="m l"></i><i class="m r"></i></div>
  <div id="topo"><span class="ct">CT <b id="pct">0</b> <small id="vivosCt">0</small></span><span class="tr"><small id="vivosTr">0</small> <b id="ptr">0</b> TR</span></div>
  <div id="aviso"></div>
  <div id="acao"></div>
  <div id="feed"></div>
  <div id="grana">$ 800</div>
  <div id="baixo">
    <div class="bloco"><span class="ico">✚</span><b id="vida">100</b></div>
    <div class="bloco"><span class="ico">◈</span><b id="colete">0</b></div>
    <div class="bloco meio"><span class="ico">◷</span><b id="tempo">1:55</b></div>
    <div class="bloco dir"><small id="nomeArma"></small><b id="pente"></b><span class="barra">|</span><b id="reserva"></b></div>
  </div>
  <div id="loja" hidden><h3>Comprar</h3><div id="lista"></div><p>Aperte o número. B fecha.</p></div>
  <div id="tab" hidden><div id="tabTxt"></div></div>
</div>
`
    const css = `[hidden] { display: none !important }
#cs { position: absolute; inset: 0; pointer-events: none; font: 700 26px "Arial Narrow", "Roboto Condensed", "Segoe UI", sans-serif; color: #ffb02e; text-shadow: 0 1px 2px #000a }
#cs * { pointer-events: none }
#mira { position: absolute; left: 50%; top: 50%; --gap: 6px }
#mira .m { position: absolute; background: #5cff6a; box-shadow: 0 0 1px #000 }
#mira .t, #mira .b { width: 2px; height: 10px; left: -1px }
#mira .t { bottom: var(--gap) }
#mira .b { top: var(--gap) }
#mira .l, #mira .r { height: 2px; width: 10px; top: -1px }
#mira .l { right: var(--gap) }
#mira .r { left: var(--gap) }
#baixo { position: absolute; left: 26px; right: 26px; bottom: 14px; display: flex; gap: 44px; align-items: flex-end }
#baixo .bloco { display: flex; align-items: baseline; gap: 8px; font-size: 36px }
#baixo .ico { font-size: 24px; opacity: .85 }
#baixo .meio { margin: 0 auto }
#baixo .dir { position: relative }
#nomeArma { position: absolute; right: 0; bottom: 46px; font-size: 16px; opacity: .8; white-space: nowrap }
.barra { opacity: .45; margin: 0 4px }
#grana { position: absolute; right: 26px; bottom: 74px; font-size: 30px; color: #9dff6a }
#topo { position: absolute; left: 50%; top: 10px; transform: translateX(-50%); display: flex; gap: 26px; font-size: 22px; background: #0007; padding: 4px 16px; border-radius: 6px }
#topo .ct { color: #8ec5ff }
#topo .tr { color: #ffb36b }
#topo small { font-size: 15px; opacity: .8 }
#aviso { position: absolute; left: 0; right: 0; top: 120px; text-align: center; font-size: 30px; color: #fff }
#acao { position: absolute; left: 0; right: 0; top: 64%; text-align: center; font-size: 22px; color: #fff }
#feed { position: absolute; right: 20px; top: 14px; text-align: right; font: 600 17px "Segoe UI", sans-serif; color: #fff; white-space: pre-line; line-height: 1.7 }
#dor { position: absolute; inset: 0; opacity: 0; background: radial-gradient(ellipse at center, transparent 45%, #c00000aa 100%) }
#luneta { position: absolute; inset: 0; background: radial-gradient(circle at 50% 50%, transparent 0 310px, #000 312px) }
#luneta .lh { position: absolute; left: 0; right: 0; top: 50%; height: 1px; background: #000 }
#luneta .lv { position: absolute; top: 0; bottom: 0; left: 50%; width: 1px; background: #000 }
#loja { position: absolute; left: 40px; top: 140px; background: #000c; padding: 16px 24px; border-radius: 10px; color: #ffd27a; font-size: 22px }
#loja h3 { margin: 0 0 8px; color: #fff; font-size: 24px }
#lista { font: 600 20px "Segoe UI", sans-serif; line-height: 1.6; white-space: pre-line }
#loja p { margin: 10px 0 0; font: 500 15px "Segoe UI", sans-serif; color: #ccc }
#tab { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); background: #000d; padding: 18px 30px; border-radius: 10px; min-width: 460px }
#tabTxt { font: 600 20px "Segoe UI", sans-serif; color: #fff; line-height: 1.5; white-space: pre-line }
`
    return { html, css }
  },
  codigo () {
    const src = String(CS_JOGO)
    return src.slice(src.indexOf('{') + 1, src.lastIndexOf('}')).replace(/^ {2}/gm, '').trim() + '\n'
  },
  async montar (idx, op) {
    if (!await guardDirty()) return
    const P = R.newProject('CS 1.6 · ' + op.mapa, '3d')
    P.cs16 = { montado: true, mapa: op.mapa }
    const sc0 = P.scenes[0]
    sc0.name = op.mapa
    sc0.ents = sc0.ents.filter(e => e.c.camera || (e.c.light && e.c.light.tipo === 'sol'))
    Object.assign(sc0, { gravity: 20.32, ambient: '#6b665c', brilho: 0, bg: '#5d6a7a' })
    await openProject(P, { fresh: true })
    const aviso = toast(T('Montando o Counter-Strike…'), 'info', 900000)
    const passo = async m => {
      aviso.textContent = m
      logC(m, 'info')
      await new Promise(ok => setTimeout(ok, 15))
    }
    try {
      await this.montarTudo(idx, op, passo)
      aviso.remove()
      toast(T('Pronto! Aperte Jogar (F5). B compra, R recarrega, 1/2/3 trocam a arma, Tab mostra o placar.'), 'ok', 12000)
    } catch (err) {
      aviso.remove()
      console.error(err)
      toast(T('Não deu pra montar') + ': ' + (err && err.message ? err.message : err), 'err', 9000)
    }
  },
  async montarTudo (idx, op, passo) {
    const k = 0.0254
    const s3 = scene()
    await passo(T('Lendo o mapa') + ' ' + op.mapa + '…')
    const B = MODELO.parseBSP(await this.bytes(idx.pega('maps/' + op.mapa + '.bsp')))
    const world = B.ents.find(e => e.classname === 'worldspawn') || {}
    const usados = new Set()
    const wads = []
    for (const n of String(world.wad || '').split(';').map(x => x.split(/[\\/]/).pop()).filter(Boolean)) {
      const f = idx.achar(n)
      if (!f || usados.has(f)) continue
      usados.add(f)
      wads.push(MODELO.parseWAD(await this.bytes(f)))
    }
    let Q = MODELO.prepBSP(B, wads)
    if (Q.found < Q.names.length) {
      for (const c of idx.lista.filter(x => /^[^/]+\.wad$/.test(x))) {
        const f = idx.pega(c)
        if (!f || usados.has(f) || f.size > 60e6) continue
        usados.add(f)
        wads.push(MODELO.parseWAD(await this.bytes(f)))
      }
      Q = MODELO.prepBSP(B, wads)
    }
    await passo(T('Montando o mapa e a luz…'))
    const ceu = idx.lista.filter(x => x.startsWith('gfx/env/')).map(x => idx.pega(x)).filter(Boolean)
    const r = await MODELO.montarBSP(Q, op.mapa, ceu, new Set(), { k, jogador: false, luz: true })
    if (!r) throw new Error('mapa')
    const X = p => {
      const c = r.r3(p)
      return [c[0] + r.off[0], c[1] + r.off[1], c[2] + r.off[2]]
    }
    const num = v => String(v || '0 0 0').trim().split(/\s+/).map(Number)
    const ryDe = en => {
      const ang = Number(en.angle !== undefined ? en.angle : num(en.angles)[1] || 0) * Math.PI / 180
      return Math.round(Math.atan2(-Math.cos(ang), Math.sin(ang)) * 180 / Math.PI)
    }
    const caixa = (mi, cresce) => {
      const md = B.models[mi]
      if (!md || !md.lo) return null
      const a = X(md.lo)
      const b = X(md.hi)
      const g = cresce || 0
      return { lo: [0, 1, 2].map(i => Math.min(a[i], b[i]) - (i === 1 ? 0 : g)), hi: [0, 1, 2].map(i => Math.max(a[i], b[i]) + (i === 1 ? 0 : g)) }
    }
    const novo = (nome, p, extra) => {
      const e = R.newEntity(nome, '3d')
      Object.assign(e, { x: p[0], y: p[1], z: p[2] }, extra || {})
      s3.ents.push(e)
      return e
    }
    const volume = (nome, bx, tag) => {
      const e = novo(nome, [(bx.lo[0] + bx.hi[0]) / 2, (bx.lo[1] + bx.hi[1]) / 2, (bx.lo[2] + bx.hi[2]) / 2], { sx: Math.max(0.05, bx.hi[0] - bx.lo[0]), sy: Math.max(0.05, bx.hi[1] - bx.lo[1]), sz: Math.max(0.05, bx.hi[2] - bx.lo[2]), hide: true, tag })
      e.c.mesh = Object.assign(R.newComp('mesh'), { shape: 'cube', color: '#ffcc33', alpha: 0.25, colisao: 'nenhuma', sombra: false, outline: 0, toon: false })
      return e
    }
    const cont = { ct: 0, tr: 0, bomba: 0 }
    for (const en of B.ents) {
      const c = en.classname || ''
      const mm = /^\*(\d+)$/.exec(en.model || '')
      if (c === 'info_player_start' || c === 'info_player_deathmatch') {
        const t = c === 'info_player_start' ? 'ct' : 'tr'
        cont[t]++
        novo(`Nascer ${t.toUpperCase()} ${cont[t]}`, X(num(en.origin)), { ry: ryDe(en), tag: 'nascer_' + t })
      } else if (c === 'func_buyzone' && mm) {
        const bx = caixa(Number(mm[1]))
        if (bx) volume(T('Zona de compra'), bx, en.team === '1' ? 'compra_tr' : en.team === '2' ? 'compra_ct' : 'compra')
      } else if (c === 'func_bomb_target' && mm) {
        const bx = caixa(Number(mm[1]))
        cont.bomba++
        if (bx) volume(T('Bomba') + ' ' + 'AB'.charAt(cont.bomba - 1), bx, 'bomba')
      } else if (c === 'info_bomb_target') {
        const p = X(num(en.origin))
        cont.bomba++
        volume(T('Bomba') + ' ' + 'AB'.charAt(cont.bomba - 1), { lo: [p[0] - 3, p[1] - 1, p[2] - 3], hi: [p[0] + 3, p[1] + 2, p[2] + 3] }, 'bomba')
      } else if (c === 'func_ladder' && mm) {
        const bx = caixa(Number(mm[1]), 0.25)
        if (bx) volume(T('Escada'), bx, 'escada').c.escada = { vel: 5.08 }
      } else if (c === 'light_environment') {
        const ang = num(en.angles)
        const pit = Number(en.pitch !== undefined ? en.pitch : ang[0])
        const cor = num(en._light)
        const sol = s3.ents.find(x => x.c.light && x.c.light.tipo === 'sol')
        if (sol && cor.length >= 3) {
          sol.c.light.color = '#' + cor.slice(0, 3).map(v => Math.max(0, Math.min(255, Math.round(v * 0.85 + 30))).toString(16).padStart(2, '0')).join('')
          sol.ry = (ryDe(en) + 180) % 360
          sol.rx = -Math.max(15, Math.min(85, Math.abs(pit) || 50))
        }
      }
    }
    for (const x of s3.ents) {
      if (x.c.light && x.c.light.tipo === 'sol') x.c.light.power = 0.55
    }
    if (s3.sun) s3.sun.power = 0
    const meu = s3.ents.filter(e => e.tag === 'nascer_' + op.time)
    const sp = meu[0] || s3.ents.find(e => /^nascer_/.test(e.tag || '')) || { x: 0, y: 2, z: 0, ry: 0 }
    const jog = novo('Jogador', [sp.x, sp.y + 0.05, sp.z], { ry: sp.ry || 0 })
    jog.c.body = Object.assign(R.newComp('body'), { kind: 'dyn', gravity: true, w: 0.81, h: 1.83, d: 0.81 })
    jog.c.fps = Object.assign(R.newComp('fps'), { estilo: 'classico', agachar: true, speed: 6.35, jump: 6.82, alto: 0.71, mira: false, tiro: false, sens: 0.12 })
    const cam = s3.ents.find(e => e.c.camera)
    if (cam) {
      Object.assign(cam.c.camera, { fov: 74, follow: '', main: true })
      Object.assign(cam, { x: jog.x, y: jog.y + 0.7, z: jog.z, ry: jog.ry, rx: 0 })
    }
    const pre = new Map()
    const img = async (url, nome) => {
      if (pre.has(url)) return pre.get(url)
      const a = { id: R.uid('a'), type: 'image', name: uniqueName(nome, ED.P.assets.map(x => x.name)), frames: [url], fps: 8 }
      ED.P.assets.push(a)
      await ED.A.add(a)
      pre.set(url, a.id)
      return a.id
    }
    const modelo = async (nome, M, o) => {
      const res = await MDL.glb(M, Object.assign({ semImg: true }, o || {}))
      const mats = {}
      for (const [nm, url] of res.texturas) mats[nm] = { tex: await img(url, nm), color: '' }
      const a = { id: R.uid('a'), type: 'model', fmt: 'glb', name: uniqueName(nome, ED.P.assets.map(x => x.name)), src: await MODELO.b64(res.glb, 'model/gltf-binary'), mats, ajuste: { escala: 1, off: [0, 0, 0] }, eventos: res.eventos, presos: res.presos, caixas: res.caixas }
      ED.P.assets.push(a)
      await ED.A.add(a)
      return a
    }
    const armas = []
    for (const nm of this.ARMAS) {
      await passo(T('Lendo a arma') + ' ' + nm + '…')
      const M = await this.lerMdl(idx, 'models/v_' + nm + '.mdl')
      if (M) armas.push(await modelo('v_' + nm, M, { espelho: true }))
    }
    const filtro = /^(idle1|crouch_idle|walk|run|crouchrun|jump|death[123]|head|gutshot|left|back|right|forward|crouch_die|(ref|crouch)_(aim|shoot)_(ak47|carbine|onehanded|knife))$/
    const gente = {}
    for (const [t, pl, pw] of [['tr', 'terror', 'ak47'], ['ct', 'gsg9', 'm4a1']]) {
      await passo(T('Lendo o jogador') + ' ' + pl + '…')
      let M = await this.lerMdl(idx, `models/player/${pl}/${pl}.mdl`)
      if (!M) M = await this.lerMdl(idx, t === 'tr' ? 'models/player/leet/leet.mdl' : 'models/player/urban/urban.mdl')
      if (!M) continue
      const W = await this.lerMdl(idx, 'models/p_' + pw + '.mdl')
      if (W) MDL.mesclar(M, W)
      gente[t] = await modelo(t === 'tr' ? 'Terrorista' : 'Contra-Terrorista', M, { seqs: n => filtro.test(n), sub: { backpack: 0 } })
    }
    for (const t of ['tr', 'ct']) {
      if (!gente[t]) continue
      const e = novo(t === 'tr' ? 'Bot TR' : 'Bot CT', [0, -60, 0], { active: false })
      e.c.mesh = Object.assign(R.newComp('mesh'), { shape: 'model', model: gente[t].id, color: '#ffffff', toon: false, outline: 0 })
      e.c.body = Object.assign(R.newComp('body'), { kind: 'dyn', gravity: true, w: 0.81, h: 1.83, d: 0.81 })
    }
    const c4 = await this.lerMdl(idx, 'models/w_c4.mdl')
    if (c4) {
      const a = await modelo('C4', c4)
      const e = novo('Bomba C4', [0, -60, 0], { active: false })
      e.c.mesh = Object.assign(R.newComp('mesh'), { shape: 'model', model: a.id, color: '#ffffff', toon: false, outline: 0, colisao: 'nenhuma' })
    }
    const pist = armas.find(a => a.name === (op.time === 'tr' ? 'v_glock18' : 'v_usp')) || armas[0]
    if (pist) {
      const vm = novo('Arma na mão', [0, 0, 0], { hide: true })
      vm.c.mesh = Object.assign(R.newComp('mesh'), { shape: 'model', model: pist.id, color: '#ffffff', toon: false, outline: 0, sombra: false, naCamera: true })
    }
    await passo(T('Lendo os sons…'))
    const sons = new Set(this.SONS.map(x => 'sound/' + x + '.wav'))
    for (const a of armas) {
      for (const l of Object.values(a.eventos || {})) {
        for (const ev of l) {
          if (ev.id === 5004 && ev.txt) sons.add('sound/' + ev.txt.replace(/\\/g, '/').toLowerCase())
        }
      }
    }
    const tem = new Set()
    for (const c of sons) {
      const f = idx.pega(c)
      const nome = c.split('/').pop().replace(/\.wav$/i, '')
      if (!f || tem.has(nome)) continue
      tem.add(nome)
      const a = { id: R.uid('a'), type: 'audio', name: nome, src: await readURL(f) }
      ED.P.assets.push(a)
      await ED.A.add(a)
    }
    await passo(T('Marcas de tiro e caminhos dos bots…'))
    const dw = idx.achar('decals.wad')
    if (dw) {
      const W = MODELO.parseWAD(await this.bytes(dw))
      let i = 1
      while (i <= 5) {
        const d = W.get('{shot' + i)
        if (d) await img(this.decal(d), 'tiro' + i)
        i++
      }
    }
    const nf = idx.pega('maps/' + op.mapa + '.nav')
    const nav = nf ? this.nav(await this.bytes(nf), X) : null
    const flash = novo(T('Clarão do tiro'), [jog.x, jog.y, jog.z])
    flash.c.light = Object.assign(R.newComp('light'), { tipo: 'ponto', color: '#ffcf7a', power: 0, range: 7, sombra: false })
    const hud = novo('HUD', [0, 0, 0])
    hud.layer = 'ui'
    hud.c.html = this.hud()
    const cfg = { bots: op.bots, time: op.time, dif: op.dif, mapa: op.mapa, nomes: this.NOMES }
    ED.P.modules = [{ id: R.uid('m'), name: T('Dados do mapa'), code: 'const CS_CFG = ' + JSON.stringify(cfg) + '\nconst CS_NAV = ' + JSON.stringify(nav || { areas: [] }) + '\n' }, { id: R.uid('m'), name: 'Counter-Strike', code: this.codigo() }]
    assetsChanged()
    refresh('all')
    touch()
    logC(`CS 1.6: ${op.mapa}, ${armas.length} armas, ${tem.size} sons, ${nav ? nav.areas.length : 0} áreas de navegação`, 'info')
  }
}

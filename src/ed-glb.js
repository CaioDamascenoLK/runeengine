const GLB = {
  lin (v) {
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  },
  cor (hx) {
    const c = R.hexRgb(hx || '#ffffff')
    return [this.lin(c[0]), this.lin(c[1]), this.lin(c[2])]
  },
  caixa (p, n, s, off) {
    const a = [Math.abs(n[0]), Math.abs(n[1]), Math.abs(n[2])]
    if (a[0] >= a[1] && a[0] >= a[2]) return [(off - p[2] * Math.sign(n[0])) * s[2], (p[1] + off) * s[1]]
    if (a[1] >= a[2]) return [(p[0] + off) * s[0], (off - p[2] * Math.sign(n[1])) * s[2]]
    return [(off + p[0] * Math.sign(n[2])) * s[0], (p[1] + off) * s[1]]
  },
  modo (e, m) {
    const usa = m.tex && ED.A.img[m.tex]
    const tm = m.texModo || 'auto'
    const flat = m.shape === 'cube' || m.shape === 'plane' || m.shape === 'editavel' || !m.shape
    return !usa ? 0 : tm === 'mundo' ? 2 : tm === 'pintura' || R.R3D.estica(m, ED.A) ? 0 : flat ? 1 : 3
  },
  uvs (e, m, g, W, ini, n) {
    const modo = this.modo(e, m)
    const ax = Math.abs(e.sx === undefined ? 1 : e.sx)
    const ay = Math.abs(e.sy === undefined ? 1 : e.sy)
    const az = Math.abs(e.sz === undefined ? 1 : e.sz)
    const ts = Math.max(0.01, Number(m.texTam) || 1)
    const per = Math.PI * Math.max(ax, az)
    const rep = [Math.max(1, Math.round(per / ts)), Math.max(1, Math.round((m.shape === 'sphere' ? per / 2 : ay) / ts))]
    const tile = modo === 0 && (m.texModo || 'auto') !== 'pintura' ? Number(m.tile) || 1 : 1
    const fn = g.fn || g.n
    const out = new Float32Array(n * 2)
    let i = 0
    while (i < n) {
      const k = ini + i
      const P = [g.p[k * 3], g.p[k * 3 + 1], g.p[k * 3 + 2]]
      const F = [fn[k * 3], fn[k * 3 + 1], fn[k * 3 + 2]]
      let u
      if (modo === 2) {
        const wp = [W[0] * P[0] + W[4] * P[1] + W[8] * P[2] + W[12], W[1] * P[0] + W[5] * P[1] + W[9] * P[2] + W[13], W[2] * P[0] + W[6] * P[1] + W[10] * P[2] + W[14]]
        const wn = [W[0] * F[0] + W[4] * F[1] + W[8] * F[2], W[1] * F[0] + W[5] * F[1] + W[9] * F[2], W[2] * F[0] + W[6] * F[1] + W[10] * F[2]]
        u = this.caixa(wp, wn, [1, 1, 1], 0).map(v => v / ts)
      } else if (modo === 1) u = this.caixa(P, F, [ax, ay, az], 0.5).map(v => v / ts)
      else if (modo === 3) u = [g.uv[k * 2] * rep[0], g.uv[k * 2 + 1] * rep[1]]
      else u = [g.uv[k * 2] * tile, g.uv[k * 2 + 1] * tile]
      if (m.texGiro) u = [u[1], -u[0]]
      out[i * 2] = u[0]
      out[i * 2 + 1] = 1 - u[1]
      i++
    }
    return out
  },
  async png (img) {
    const cv = document.createElement('canvas')
    cv.width = img.naturalWidth || img.width || 1
    cv.height = img.naturalHeight || img.height || 1
    cv.getContext('2d').drawImage(img, 0, 0)
    const b = await new Promise(r => cv.toBlob(r, 'image/png'))
    return new Uint8Array(await b.arrayBuffer())
  },
  alvos () {
    const s = scene()
    const sel = SEL.ents ? SEL.ents() : (selEnt() ? [selEnt()] : [])
    if (!sel.length) return s.ents.filter(e => e.layer !== 'ui')
    const ids = new Set(sel.map(e => e.id))
    let mudou = true
    while (mudou) {
      mudou = false
      for (const e of s.ents) if (e.pai && ids.has(e.pai) && !ids.has(e.id)) {
        ids.add(e.id)
        mudou = true
      }
    }
    return s.ents.filter(e => ids.has(e.id) && e.layer !== 'ui')
  },
  async montar (ents) {
    const r3 = VIEW.r3
    if (!r3 || !r3.ok) throw new Error(T('o 3D não está ligado'))
    const json = { asset: { version: '2.0', generator: 'Rune Engine ' + R.VERSION }, scene: 0, scenes: [{ name: scene().name || 'Cena', nodes: [] }], nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [] }
    const partes = []
    let tam = 0
    const view = (u8, alvo) => {
      const pad = (4 - (tam % 4)) % 4
      if (pad) {
        partes.push(new Uint8Array(pad))
        tam += pad
      }
      const v = { buffer: 0, byteOffset: tam, byteLength: u8.byteLength }
      if (alvo) v.target = alvo
      json.bufferViews.push(v)
      partes.push(u8)
      tam += u8.byteLength
      return json.bufferViews.length - 1
    }
    const acc = (arr, tipo, minmax) => {
      const n = tipo === 'VEC3' ? 3 : 2
      const a = { bufferView: view(new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength), 34962), componentType: 5126, count: arr.length / n, type: tipo }
      if (minmax) {
        const mn = [Infinity, Infinity, Infinity]
        const mx = [-Infinity, -Infinity, -Infinity]
        let i = 0
        while (i < arr.length) {
          let j = 0
          while (j < 3) {
            mn[j] = Math.min(mn[j], arr[i + j])
            mx[j] = Math.max(mx[j], arr[i + j])
            j++
          }
          i += 3
        }
        a.min = mn
        a.max = mx
      }
      json.accessors.push(a)
      return json.accessors.length - 1
    }
    const imgs = new Map()
    const texDe = async id => {
      if (imgs.has(id)) return imgs.get(id)
      const a = ED.A.img[id]
      const im = a && a.frames ? a.frames[0] : null
      if (!im) return -1
      if (!json.images) {
        json.images = []
        json.textures = []
        json.samplers = [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }]
      }
      const bytes = await this.png(im)
      json.images.push({ bufferView: view(bytes), mimeType: 'image/png', name: (ED.P.assets.find(x => x.id === id) || {}).name || id })
      json.textures.push({ source: json.images.length - 1, sampler: 0 })
      const i = json.textures.length - 1
      imgs.set(id, i)
      return i
    }
    const mats = new Map()
    const matDe = async (m, md) => {
      const cor = md && md.color ? R.hexRgb(md.color).map((v, i) => v * R.hexRgb(m.color || '#ffffff')[i]) : R.hexRgb(m.color || '#ffffff')
      const tex = md ? md.tex || '' : m.tex || ''
      const est = m.estilo || (m.toon === false ? 'suave' : 'cartoon')
      const alfa = m.alpha === undefined ? 1 : Number(m.alpha)
      const chave = [cor.join(','), tex, est, m.metal || 0, m.rugoso, m.glow || 0, alfa, m.texAlfa || '', m.shape === 'plane' || m.shape === 'editavel' || m.shape === 'model' ? 1 : 0].join('|')
      if (mats.has(chave)) return mats.get(chave)
      const mt = { name: (md && md.nome) || ('mat' + (json.materials.length + 1)), pbrMetallicRoughness: { baseColorFactor: [this.lin(cor[0]), this.lin(cor[1]), this.lin(cor[2]), Math.max(0, Math.min(1, alfa))], metallicFactor: est === 'realista' ? Math.max(0, Math.min(1, Number(m.metal) || 0)) : 0, roughnessFactor: est === 'realista' ? Math.max(0.04, Math.min(1, m.rugoso === undefined || m.rugoso === '' ? 0.5 : Number(m.rugoso))) : 0.85 } }
      if (tex && ED.A.img[tex]) {
        const ti = await texDe(tex)
        if (ti >= 0) mt.pbrMetallicRoughness.baseColorTexture = { index: ti }
        if (m.texAlfa === 'recorte' || !m.texAlfa) {
          mt.alphaMode = 'MASK'
          mt.alphaCutoff = 0.4
        }
      }
      if (alfa < 1 || m.texAlfa === 'suave' || m.texAlfa === 'somar') mt.alphaMode = 'BLEND'
      if (m.texAlfa === 'luz') delete mt.alphaMode
      const gl = Number(m.glow) || 0
      if (gl > 0 && m.texAlfa !== 'luz') mt.emissiveFactor = [this.lin(cor[0]) * gl, this.lin(cor[1]) * gl, this.lin(cor[2]) * gl]
      if (m.shape === 'plane' || m.shape === 'editavel' || m.shape === 'model') mt.doubleSided = true
      json.materials.push(mt)
      mats.set(chave, json.materials.length - 1)
      return json.materials.length - 1
    }
    const malhas = new Map()
    const gIds = new WeakMap()
    let nextG = 1
    const prims = async (e, m, G, W) => {
      const g = G.g
      const meta = m.shape === 'model' && ED.A.meta ? ED.A.meta[m.model] : null
      const grupos = !m.tex && meta && meta.mats && g.groups ? g.groups.filter(gr => !(meta.mats[gr.mat] || {}).oculto) : [{ start: 0, count: g.count, mat: null }]
      const lista = []
      for (const gr of grupos) {
        const md = gr.mat && meta ? meta.mats[gr.mat] : null
        const n = gr.count
        const pos = g.p.slice(gr.start * 3, (gr.start + n) * 3)
        const nor = g.n.slice(gr.start * 3, (gr.start + n) * 3)
        const at = { POSITION: acc(pos, 'VEC3', true), NORMAL: acc(nor, 'VEC3') }
        const usaTex = md ? !!(md.tex && ED.A.img[md.tex]) : !!(m.tex && ED.A.img[m.tex])
        if (usaTex && g.uv) at.TEXCOORD_0 = acc(md ? this.uvs(e, Object.assign({}, m, { texModo: 'pintura', tex: md.tex }), g, W, gr.start, n) : this.uvs(e, m, g, W, gr.start, n), 'VEC2')
        lista.push({ attributes: at, material: await matDe(m, md), mode: 4 })
      }
      return lista
    }
    let nMalhas = 0
    let nLuzes = 0
    for (const e of ents) {
      if (e.hide || e.active === false) continue
      const m = e.c.mesh
      if (m && !m.naCamera) {
        const G = r3.geoFor(m, ED.A, e)
        if (!G || !G.g || !G.g.p || !G.g.count) continue
        const W = r3.model(e, m)
        if (!gIds.has(G.g)) gIds.set(G.g, nextG++)
        const modo = this.modo(e, m)
        const chave = gIds.get(G.g) + '|' + JSON.stringify([m.color, m.tex, m.texModo, m.texTam, m.tile, m.texGiro, m.estilo, m.toon, m.metal, m.rugoso, m.glow, m.alpha, m.texAlfa, m.model]) + '|' + (modo === 2 ? e.id : modo === 1 || modo === 3 ? [e.sx, e.sy, e.sz].join(',') : '')
        let mi = malhas.get(chave)
        if (mi === undefined) {
          json.meshes.push({ name: e.name, primitives: await prims(e, m, G, W) })
          mi = json.meshes.length - 1
          malhas.set(chave, mi)
        }
        json.nodes.push({ name: e.name, mesh: mi, matrix: Array.from(W) })
        json.scenes[0].nodes.push(json.nodes.length - 1)
        nMalhas++
      } else if (e.c.light) {
        const lt = e.c.light
        if (!json.extensions) {
          json.extensions = { KHR_lights_punctual: { lights: [] } }
          json.extensionsUsed = ['KHR_lights_punctual']
        }
        const L = json.extensions.KHR_lights_punctual.lights
        const tipo = lt.tipo === 'sol' ? 'directional' : lt.tipo === 'cone' ? 'spot' : 'point'
        const li = { name: e.name, type: tipo, color: this.cor(lt.color), intensity: (lt.power === undefined ? 1 : Number(lt.power)) * (tipo === 'directional' ? 3 : 60) }
        if (tipo !== 'directional') li.range = Number(lt.range) || 8
        if (tipo === 'spot') li.spot = { outerConeAngle: Math.max(1, Math.min(89, lt.angulo || 35)) * Math.PI / 180, innerConeAngle: Math.max(1, Math.min(89, lt.angulo || 35)) * Math.PI / 180 * (1 - (lt.suave === undefined ? 0.3 : Number(lt.suave))) }
        L.push(li)
        const no = { name: e.name, translation: [e.x || 0, (e.y || 0) + (Number(lt.alto) || 0), e.z || 0], extensions: { KHR_lights_punctual: { light: L.length - 1 } } }
        if (tipo !== 'point') {
          let yaw = (e.ry || 0) * Math.PI / 180
          let pit = (e.rx || 0) * Math.PI / 180
          const t = lt.alvo ? scene().ents.find(x => x.name === lt.alvo && x !== e) : null
          if (t) {
            const d = [(t.x || 0) - (e.x || 0), (t.y || 0) - (e.y || 0), (t.z || 0) - (e.z || 0)]
            const l = Math.hypot(d[0], d[1], d[2]) || 1
            yaw = Math.atan2(-d[0] / l, -d[2] / l)
            pit = Math.asin(Math.max(-1, Math.min(1, d[1] / l)))
          }
          const cy = Math.cos(yaw / 2)
          const sy = Math.sin(yaw / 2)
          const cp = Math.cos(pit / 2)
          const sp = Math.sin(pit / 2)
          no.rotation = [cy * sp, sy * cp, -sy * sp, cy * cp]
        }
        json.nodes.push(no)
        json.scenes[0].nodes.push(json.nodes.length - 1)
        nLuzes++
      }
    }
    if (!nMalhas) throw new Error(T('nada com malha 3D pra exportar'))
    const pad = (4 - (tam % 4)) % 4
    if (pad) {
      partes.push(new Uint8Array(pad))
      tam += pad
    }
    json.buffers.push({ byteLength: tam })
    if (!json.images) {
      delete json.images
      delete json.textures
      delete json.samplers
    }
    const jb0 = new TextEncoder().encode(JSON.stringify(json))
    const jb = new Uint8Array(Math.ceil(jb0.byteLength / 4) * 4).fill(32)
    jb.set(jb0, 0)
    const total = 12 + 8 + jb.byteLength + 8 + tam
    const out = new Uint8Array(total)
    const dv = new DataView(out.buffer)
    dv.setUint32(0, 0x46546C67, true)
    dv.setUint32(4, 2, true)
    dv.setUint32(8, total, true)
    dv.setUint32(12, jb.byteLength, true)
    dv.setUint32(16, 0x4E4F534A, true)
    out.set(jb, 20)
    let o = 20 + jb.byteLength
    dv.setUint32(o, tam, true)
    dv.setUint32(o + 4, 0x004E4942, true)
    o += 8
    for (const p of partes) {
      out.set(p, o)
      o += p.byteLength
    }
    return { bytes: out, malhas: nMalhas, luzes: nLuzes, materiais: json.materials.length, texturas: imgs.size, json }
  },
  async salvar () {
    if (!ED.P || !is3D()) {
      toast(T('Exportar modelo 3D funciona numa cena 3D.'), 'err', 4000)
      return
    }
    const ents = this.alvos()
    try {
      const r = await this.montar(ents)
      const sel = SEL.ents ? SEL.ents().length : 0
      const nome = fileSafe(sel === 1 ? selEnt().name : ED.P.name + ' ' + scene().name)
      const ok = await saveBlob(nome + '.glb', new Blob([r.bytes], { type: 'model/gltf-binary' }), T('Modelo 3D'), '.glb', 'model/gltf-binary')
      if (ok) toast(`${T('Modelo exportado')}: ${r.malhas} ${T('objetos')}, ${r.materiais} ${T('materiais')}, ${r.texturas} ${T('texturas')}${r.luzes ? ', ' + r.luzes + ' ' + T('luzes') : ''}. ${T('Abre no Blender, Godot, Unreal e Unity (com glTFast).')}`, 'ok', 7000)
    } catch (err) {
      toast(T('Não deu pra exportar') + ': ' + err.message, 'err', 6000)
    }
  }
}

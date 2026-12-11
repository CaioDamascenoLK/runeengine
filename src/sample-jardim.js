const AMOSTRA_JARDIM = {
  id: 'jardim-noturno',
  name: 'Jardim Noturno',
  mode: '3d',
  desc: 'Passeie entre lanternas, pétalas e vaga-lumes. As carpas fogem ao clicar na água.',
  thumb (g, w, h) {
    const ceu = g.createLinearGradient(0, 0, 0, h)
    ceu.addColorStop(0, '#121530')
    ceu.addColorStop(1, '#745180')
    g.fillStyle = ceu
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#203b3e'
    g.beginPath()
    g.ellipse(w * 0.52, h * 0.69, w * 0.43, h * 0.20, 0, 0, Math.PI * 2)
    g.fill()
    for (const [x, y] of [[0.15, 0.48], [0.72, 0.44], [0.38, 0.52], [0.82, 0.59]]) {
      const luz = g.createRadialGradient(w * x, h * y, 0, w * x, h * y, h * 0.22)
      luz.addColorStop(0, '#ffdc85')
      luz.addColorStop(1, '#ffaf6300')
      g.fillStyle = luz
      g.fillRect(0, 0, w, h)
    }
    g.strokeStyle = '#d0805d'
    for (const [x, y] of [[0.3, 0.65], [0.55, 0.73], [0.67, 0.66]]) {
      g.beginPath()
      g.ellipse(w * x, h * y, w * 0.035, h * 0.018, 0.3, 0, Math.PI * 2)
      g.stroke()
    }
  },
  async build () {
    const P = R.newProject('Jardim Noturno', '3d')
    const sc = P.scenes[0]
    Object.assign(sc, {
      name: 'Jardim', ceu: 'clima', bg: '#211e43', fog: 0.01, ambient: '#52446c',
      visual: { perfil: 'noite', exposicao: 0.38, bloom: 0.7, limite: 0.74, vinheta: 0.18 }, sombraQualidade: 'baixa',
      ents: []
    })
    const C = (k, op) => Object.assign(R.newComp(k), op)
    const E = (nome, x, y, z, c, op) => {
      const e = R.newEntity(nome, '3d')
      Object.assign(e, { x, y, z, c }, op)
      sc.ents.push(e)
      return e
    }
    const malha = (shape, color, ops) => C('mesh', { shape, color, estilo: 'suave', outline: 0, ...ops })
    const pedra = (x, y, z, sx, sy, sz, ry, cor = '#75678a') => E('Pedra', x, y, z, { mesh: malha('cube', cor, { rugoso: 0.9, sombra: false }) }, { sx, sy, sz, ry })
    const ale = R.geraRnd(8461)
    E('Caminhante', -2.5, 1.3, 6, {
      camera: C('camera', { main: true, fov: 63 }),
      fps: C('fps', { tiro: false, speed: 3.8, mira: true }),
      body: C('body', { kind: 'dyn', gravity: true, w: 0.62, h: 1.78, d: 0.62 }),
      script: C('script', { code: `function aoApertar (e, tecla) {
  if (tecla === 'F') rune.alimentarCardume('Carpas', 0.2, -0.25, 0.2, 5)
}` })
    }, { ry: -18, rx: -12 })
    E('Lua', 12, 20, -10, { light: C('light', { tipo: 'sol', power: 0.68, color: '#b2c5ff', sombra: false, raios: 0.42, raiosCor: '#ababff' }) }, { rx: -56, ry: -150 })
    E('Brisa da noite', 0, 0, 0, { clima: C('clima', { hora: 19.3, duracao: 0, tempo: 'nuvens', vento: 0.52, ventoDir: 105, rajadas: 0.55, nuvens: 0.8, neblina: 1.65, luzNoite: 0.32 }) })
    const t = TER.novo(33, 36)
    const h = TER.dados(t).h
    h.forEach((_, i) => {
      const x = (i % t.n / (t.n - 1) - 0.5) * t.tam
      const z = (Math.floor(i / t.n) / (t.n - 1) - 0.5) * t.tam
      const borda = Math.max(Math.abs(x) / 4.8, Math.abs(z + 1.1) / 3.8)
      const lago = R.clamp((1.1 - borda) * 6, 0, 1)
      const morro = Math.max(0, Math.min(1, (-z - 7) / 6)) * (0.8 + Math.sin(x * 0.41) * 0.35)
      h[i] = 0.12 + morro - lago * 1.5
    })
    TER.salvar(t, 'h')
    t.cam[0].cor = '#39473d'
    E('Terreno', 0, 0, 0, { mesh: malha('terreno', '#394738', { ter: t, rugoso: 0.94 }) }, { solido: true })
    const plantar = (tipo, cor, tam, n, teste) => {
      const v = TER.novaVeg(tipo)
      Object.assign(v, { cor, tam, balanco: tipo === 'arvore' ? 0.17 : 0.36, sombra: false })
      const dados = []
      for (const _ of Array.from({ length: n })) {
        const x = ale() * 28 - 14
        const z = ale() * 23 - 16
        if (teste(x, z)) dados.push(x, z, ale() * Math.PI * 2, 0.7 + ale() * 0.55)
      }
      TER.vegSalvar(t, v, new Float32Array(dados))
      t.veg.push(v)
    }
    const fora = (x, z) => (Math.abs(x) > 5.2 || Math.abs(z + 1.1) > 4.25) && Math.abs(z - 4.35) > 1.35
    plantar('grama', '#617a54', 0.54, 340, fora)
    plantar('flores', '#df9caf', 0.53, 54, fora)
    plantar('arvore', '#4a505b', 4.5, 28, (x, z) => z < -6.1 || Math.abs(x) > 8)
    E('Lago das carpas', 0, 0.01, -1.1, {
      mesh: malha('plane', '#2b596f', { aguaSuperficie: true, reflexo: 0.8, reflexoOnda: 0.38, espumaAgua: 0.25, alpha: 0.55, sombra: false }),
      agua: C('agua', { corRasa: '#55c9ca', corFunda: '#1c3653', ondas: 0.7, raios: 0.32 })
    }, { sx: 9.5, sz: 7.5 })
    E('Carpas', 0, -0.55, -1.1, { cardume: C('cardume', { quantidade: 23, raio: 3.55, velocidade: 1, tamanho: 0.28, cor1: '#efa964', cor2: '#dbb5e4', profundidade: 1.15, distanciaFuga: 3.4, seguirComida: true }) })
    Array.from({ length: 45 }, (_, i) => {
      const x = (i % 15 - 7) * 0.93
      const z = 4.3 + (Math.floor(i / 15) - 1) * 0.69 + Math.sin(x * 0.3) * 0.17
      pedra(x, 0.14, z, 0.86, 0.13, 0.63, ale() * 19 - 9, ['#80768c', '#6f657f', '#94858f'][i % 3])
    })
    Array.from({ length: 34 }, (_, i) => {
      const a = i / 34 * Math.PI * 2
      const x = Math.cos(a) * 4.85
      const z = -1.1 + Math.sin(a) * 3.9
      pedra(x, 0.16, z, 0.46 + ale() * 0.40, 0.21 + ale() * 0.18, 0.43 + ale() * 0.24, a * 180 / Math.PI)
    })
    for (const [x, z] of [[-4.6, 3.3], [4.5, 3.1], [-5.3, -2.2], [5.2, -3.6], [-0.7, -5.8]]) {
      E('Base da lanterna', x, 0.38, z, { mesh: malha('cube', '#332837') }, { sx: 0.35, sy: 0.54, sz: 0.35 })
      E('Haste da lanterna', x, 0.98, z, { mesh: malha('cylinder', '#3d303e') }, { sx: 0.095, sy: 1.42, sz: 0.095 })
      E('Luz da lanterna', x, 1.81, z, {
        mesh: malha('cube', '#ffd983', { glow: 1, semLuz: true, sombra: false }),
        light: C('light', { tipo: 'cone', color: '#ffce8d', power: 2.5, range: 7, angulo: 37, sombra: false, feixe: 0.46, raios: 0.55, raiosCor: '#ffca94', raiosDensidade: 0.59 })
      }, { sx: 0.31, sy: 0.36, sz: 0.31, rx: -46, ry: x > 0 ? 72 : -65 })
      E('Chapéu da lanterna', x, 2.06, z, { mesh: malha('piramide', '#373041') }, { sx: 0.55, sy: 0.24, sz: 0.55 })
    }
    E('Vaga-lumes', 0, 0.9, 0.35, { particles: C('particles', { preset: 'vagalumes', qtd: 0.85, area: 0.78 }) })
    E('Pétalas sobre o lago', -0.8, 2.5, 0.2, { particles: C('particles', { preset: 'petalas', qtd: 0.75, area: 0.72 }) })
    E('Folhas na brisa', -4, 2.3, 1.2, { particles: C('particles', { preset: 'folhas', qtd: 0.4, area: 0.67 }) })
    E('Poeira das lanternas', 0.4, 1.25, 2, { particles: C('particles', { preset: 'poeiraFeixe', qtd: 0.9, area: 1.05 }) })
    P.html = '<p class="jardim-dica">WASD para andar · Clique na água · F joga ração</p>'
    P.css = '.jardim-dica{position:absolute;bottom:18px;left:50%;transform:translateX(-50%);margin:0;padding:10px 16px;background:#171429cf;color:#ffeacd;border:1px solid #b78f6588;border-radius:10px;font:600 14px system-ui;white-space:nowrap;pointer-events:none}'
    return P
  }
}

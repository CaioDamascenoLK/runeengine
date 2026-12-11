function pixArt (rows, pal) {
  const w = rows[0].length
  const hh = rows.length
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = hh
  const g = cv.getContext('2d')
  rows.forEach((r, y) => {
    let x = 0
    while (x < w) {
      const c = pal[r[x]]
      if (c) {
        g.fillStyle = c
        g.fillRect(x, y, 1, 1)
      }
      x++
    }
  })
  return cv.toDataURL('image/png')
}
function synthWav (dur, fn) {
  const sr = 22050
  const n = Math.floor(sr * dur)
  const buf = new ArrayBuffer(44 + n * 2)
  const v = new DataView(buf)
  const str = (o, s) => {
    let i = 0
    while (i < s.length) {
      v.setUint8(o + i, s.charCodeAt(i))
      i++
    }
  }
  str(0, 'RIFF')
  v.setUint32(4, 36 + n * 2, true)
  str(8, 'WAVE')
  str(12, 'fmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, 1, true)
  v.setUint32(24, sr, true)
  v.setUint32(28, sr * 2, true)
  v.setUint16(32, 2, true)
  v.setUint16(34, 16, true)
  str(36, 'data')
  v.setUint32(40, n * 2, true)
  let i = 0
  while (i < n) {
    const s = Math.max(-1, Math.min(1, fn(i / sr)))
    v.setInt16(44 + i * 2, Math.round(s * 32000), true)
    i++
  }
  const bytes = new Uint8Array(buf)
  let bin = ''
  let k = 0
  while (k < bytes.length) {
    bin += String.fromCharCode.apply(null, bytes.subarray(k, k + 8192))
    k += 8192
  }
  return 'data:audio/wav;base64,' + btoa(bin)
}
const SFX = {
  moeda: () => synthWav(0.32, t => {
    const f = t < 0.07 ? 988 : 1319
    const env = t < 0.07 ? 1 : Math.exp(-(t - 0.07) * 14)
    return (Math.sin(2 * Math.PI * f * t) > 0 ? 0.32 : -0.32) * env
  }),
  pulo: () => synthWav(0.22, t => {
    const f = 260 + 900 * t
    return Math.sin(2 * Math.PI * f * t * (1 + t * 2)) * 0.45 * Math.exp(-t * 9)
  }),
  plim: () => synthWav(0.6, t => (Math.sin(2 * Math.PI * 1568 * t) * 0.35 + Math.sin(2 * Math.PI * 2349 * t) * 0.2) * Math.exp(-t * 6)),
  vitoria: () => synthWav(1.1, t => {
    const notes = [523, 659, 784, 1047]
    const i = Math.min(3, Math.floor(t / 0.14))
    const lt = t - i * 0.14
    return Math.sin(2 * Math.PI * notes[i] * t) * 0.38 * Math.exp(-lt * (i === 3 ? 2.5 : 8))
  })
}
const resText = id => {
  const el = document.getElementById(id)
  return el ? el.textContent.trim() : ''
}
const ART = {
  casinha: () => pixArt([
    '................',
    '.......aa.......',
    '......abba......',
    '.....abbbba.....',
    '....abbbbbba....',
    '...abbbbbbbba...',
    '..abbbbbbbbbba..',
    '.aaaaaaaaaaaaaa.',
    '..cdddddddddddc.',
    '..cdeedddddeedc.',
    '..cdeeddfdddeedc',
    '..cdddddffdddddc',
    '..cdddddffdddddc',
    '..cdddddffdddddc',
    '..cccccccccccccc',
    '................'
  ].map(r => r.padEnd(16, '.').slice(0, 16)), { a: '#2a1630', b: '#e8484d', c: '#2a1630', d: '#f4d27a', e: '#7ef3ff', f: '#8a5a2b' }),
  mago: f => pixArt(f ? [
    '.....aa.....',
    '....abba....',
    '...abbbba...',
    '..abbbbbba..',
    '.aaaaaaaaaa.',
    '...cddddc...',
    '...cdedec...',
    '...cddddc...',
    '..abbbbbba..',
    '.abbbbbbbbag',
    '.abbbbbbbbag',
    '..abbbbbba.g',
    '..abbbbbba.g',
    '...ab..ba...',
    '..aa....aa..',
    '............'
  ] : [
    '.....aa.....',
    '....abba....',
    '...abbbba...',
    '..abbbbbba..',
    '.aaaaaaaaaa.',
    '...cddddc...',
    '...cdedec...',
    '...cddddc...',
    '..abbbbbba..',
    '.abbbbbbbbag',
    '.abbbbbbbbag',
    '..abbbbbba.g',
    '..abbbbbba.g',
    '...aabbaa...',
    '...aa..aa...',
    '............'
  ], { a: '#1b1530', b: '#6b3fd6', c: '#1b1530', d: '#ffcf9e', e: '#1b1530', g: '#ffd23f' }),
  estrela: () => pixArt([
    '....aa....',
    '....ab....',
    '...abba...',
    'aaaabbaaaa',
    'abbbbbbbba',
    '.abbbbbba.',
    '..abbbba..',
    '..abaaba..',
    '.aba..aba.',
    '.aa....aa.'
  ], { a: '#5c3a0a', b: '#ffd23f' })
}

const SAMPLES = [
  AMOSTRA_JARDIM,
  {
    id: 'casinhas',
    name: 'Casinhas do Rei',
    mode: '2d',
    desc: 'Clique nas casinhas antes que sumam e junte ouro pro rei. Tudo feito com Runas.',
    thumb (g, w, hh) {
      const sky = g.createLinearGradient(0, 0, 0, hh * 0.75)
      sky.addColorStop(0, '#1f1438')
      sky.addColorStop(0.5, '#6a2f60')
      sky.addColorStop(1, '#ff9a58')
      g.fillStyle = sky
      g.fillRect(0, 0, w, hh)
      const sun = g.createRadialGradient(w * 0.74, hh * 0.64, 2, w * 0.74, hh * 0.64, w * 0.45)
      sun.addColorStop(0, 'rgba(255,226,150,1)')
      sun.addColorStop(0.06, 'rgba(255,196,120,0.7)')
      sun.addColorStop(0.3, 'rgba(255,140,100,0.18)')
      sun.addColorStop(1, 'rgba(255,120,90,0)')
      g.fillStyle = sun
      g.fillRect(0, 0, w, hh)
      g.fillStyle = 'rgba(255,255,255,0.75)'
      for (const [x, y, r] of [[0.06, 0.08, 1.2], [0.15, 0.2, 0.9], [0.27, 0.06, 1.1], [0.41, 0.15, 0.8], [0.88, 0.09, 1.1], [0.95, 0.24, 0.8], [0.62, 0.05, 0.9]]) {
        g.beginPath()
        g.arc(x * w, y * hh, r, 0, Math.PI * 2)
        g.fill()
      }
      const hill = (y0, amp, col, ph, f) => {
        g.fillStyle = col
        g.beginPath()
        g.moveTo(0, hh)
        Array.from({ length: 41 }).forEach((x, i) => {
          const u = i / 40
          g.lineTo(u * w, y0 + Math.sin(u * Math.PI * f + ph) * amp + Math.sin(u * Math.PI * f * 2.7 + ph * 1.7) * amp * 0.3)
        })
        g.lineTo(w, hh)
        g.closePath()
        g.fill()
      }
      hill(hh * 0.6, 9, '#4a2858', 0.3, 2.2)
      const cx = w * 0.27
      const cy = hh * 0.585
      g.fillStyle = '#331a42'
      for (const [dx, tw, th] of [[-34, 14, 46], [-16, 20, 34], [6, 26, 58], [34, 14, 42]]) g.fillRect(cx + dx, cy - th, tw, th + 6)
      g.beginPath()
      g.moveTo(cx + 2, cy - 58)
      g.lineTo(cx + 19, cy - 80)
      g.lineTo(cx + 36, cy - 58)
      g.fill()
      g.fillStyle = '#ffcf6e'
      for (const [dx, dy] of [[-30, -34], [12, -44], [22, -30], [-10, -22], [38, -28]]) g.fillRect(cx + dx, cy + dy, 3, 5)
      hill(hh * 0.69, 7, '#2f5636', 2.1, 1.6)
      const mead = g.createLinearGradient(0, hh * 0.74, 0, hh)
      mead.addColorStop(0, '#4b8a40')
      mead.addColorStop(1, '#22451f')
      g.fillStyle = mead
      g.beginPath()
      g.moveTo(0, hh)
      Array.from({ length: 41 }).forEach((x, i) => {
        const u = i / 40
        g.lineTo(u * w, hh * 0.76 + Math.sin(u * 5.1 + 0.8) * 5)
      })
      g.lineTo(w, hh)
      g.fill()
      const ink = '#1b0f24'
      const house = (x, y, s, lit) => {
        g.fillStyle = 'rgba(12,8,24,0.35)'
        g.beginPath()
        g.ellipse(x + s * 0.08, y + 2, s * 0.64, s * 0.1, 0, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = '#f6dc90'
        g.fillRect(x - s / 2, y - s * 0.72, s, s * 0.72)
        g.fillStyle = 'rgba(150,70,40,0.25)'
        g.fillRect(x + s * 0.08, y - s * 0.72, s * 0.42, s * 0.72)
        g.lineWidth = 2.5
        g.strokeStyle = ink
        g.strokeRect(x - s / 2, y - s * 0.72, s, s * 0.72)
        g.fillStyle = '#e8484d'
        g.beginPath()
        g.moveTo(x - s * 0.66, y - s * 0.68)
        g.lineTo(x, y - s * 1.24)
        g.lineTo(x + s * 0.66, y - s * 0.68)
        g.closePath()
        g.fill()
        g.fillStyle = '#b5303f'
        g.beginPath()
        g.moveTo(x, y - s * 1.24)
        g.lineTo(x + s * 0.66, y - s * 0.68)
        g.lineTo(x + s * 0.1, y - s * 0.68)
        g.closePath()
        g.fill()
        g.beginPath()
        g.moveTo(x - s * 0.66, y - s * 0.68)
        g.lineTo(x, y - s * 1.24)
        g.lineTo(x + s * 0.66, y - s * 0.68)
        g.closePath()
        g.stroke()
        g.fillStyle = '#7a4a26'
        g.fillRect(x - s * 0.1, y - s * 0.34, s * 0.2, s * 0.34)
        g.strokeRect(x - s * 0.1, y - s * 0.34, s * 0.2, s * 0.34)
        const wx = x - s * 0.33
        const wy = y - s * 0.52
        if (lit) {
          const gl = g.createRadialGradient(wx + 5, wy + 5, 1, wx + 5, wy + 5, s * 0.55)
          gl.addColorStop(0, 'rgba(255,214,120,0.55)')
          gl.addColorStop(1, 'rgba(255,214,120,0)')
          g.fillStyle = gl
          g.fillRect(wx - s * 0.6, wy - s * 0.6, s * 1.3, s * 1.3)
        }
        g.fillStyle = lit ? '#ffd76a' : '#4a3a5a'
        g.fillRect(wx, wy, s * 0.18, s * 0.18)
        g.strokeRect(wx, wy, s * 0.18, s * 0.18)
      }
      house(w * 0.13, hh * 0.9, 60, true)
      house(w * 0.36, hh * 0.96, 48, true)
      house(w * 0.6, hh * 0.9, 66, true)
      house(w * 0.86, hh * 0.97, 50, false)
      const coin = (x, y, r) => {
        g.fillStyle = '#c98a12'
        g.beginPath()
        g.arc(x, y + 1.5, r, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = '#ffd23f'
        g.beginPath()
        g.arc(x, y, r, 0, Math.PI * 2)
        g.fill()
        g.lineWidth = 2
        g.strokeStyle = ink
        g.stroke()
        g.fillStyle = 'rgba(255,255,255,0.8)'
        g.fillRect(x - r * 0.45, y - r * 0.5, r * 0.3, r * 0.5)
      }
      coin(w * 0.52, hh * 0.47, 8)
      coin(w * 0.47, hh * 0.55, 6.5)
      coin(w * 0.7, hh * 0.5, 7)
      g.font = '900 22px Inter, system-ui, sans-serif'
      g.textAlign = 'center'
      g.lineWidth = 5
      g.strokeStyle = ink
      g.strokeText('+5', w * 0.6, hh * 0.38)
      g.fillStyle = '#ffd23f'
      g.fillText('+5', w * 0.6, hh * 0.38)
      const kx = w * 0.5
      const ky = hh * 0.2
      g.beginPath()
      g.moveTo(kx - 44, ky + 22)
      g.lineTo(kx - 50, ky - 18)
      g.lineTo(kx - 22, ky)
      g.lineTo(kx, ky - 28)
      g.lineTo(kx + 22, ky)
      g.lineTo(kx + 50, ky - 18)
      g.lineTo(kx + 44, ky + 22)
      g.closePath()
      const cg = g.createLinearGradient(0, ky - 28, 0, ky + 22)
      cg.addColorStop(0, '#ffe680')
      cg.addColorStop(1, '#e8a91c')
      g.fillStyle = cg
      g.fill()
      g.lineWidth = 5
      g.strokeStyle = ink
      g.stroke()
      g.fillStyle = 'rgba(255,255,255,0.85)'
      g.beginPath()
      g.ellipse(kx - 26, ky + 2, 3, 7, 0.5, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = 'rgba(15,9,28,0.78)'
      g.beginPath()
      g.roundRect(w - 118, 14, 104, 30, 15)
      g.fill()
      coin(w - 98, 29, 7)
      g.font = '800 16px Inter, system-ui, sans-serif'
      g.textAlign = 'left'
      g.textBaseline = 'middle'
      g.fillStyle = '#ffe9a8'
      g.fillText('Ouro 12', w - 84, 30)
      g.textBaseline = 'alphabetic'
    },
    async build () {
      const P = R.newProject('Casinhas do Rei', '2d')
      P.globals.push({ name: 'ouro', type: 'num', value: 0 }, { name: 'tempo', type: 'num', value: 30 })
      const coroa = { id: R.uid('a'), type: 'image', name: 'coroa', frames: [resText('res-coroa')], fps: 8 }
      const casinha = { id: R.uid('a'), type: 'image', name: 'casinha', frames: [ART.casinha()], fps: 8 }
      const moeda = { id: R.uid('a'), type: 'audio', name: 'moeda', src: SFX.moeda() }
      const vit = { id: R.uid('a'), type: 'audio', name: 'fanfarra', src: SFX.vitoria() }
      P.assets.push(coroa, casinha, moeda, vit)
      const corte = resText('res-corte')
      let musica = null
      if (corte) {
        musica = { id: R.uid('a'), type: 'audio', name: 'corte (All Hail the King)', src: corte }
        P.assets.push(musica)
      }
      P.icon = coroa.id
      const S = P.scenes[0]
      S.name = 'Reino'
      S.bg = '#2b1d45'
      const E = (name, o, c) => {
        const e = R.newEntity(name, '2d')
        Object.assign(e, o || {})
        Object.assign(e.c, c || {})
        S.ents.push(e)
        return e
      }
      const C = (t, o) => Object.assign(R.newComp(t), o || {})
      E('Sol', { x: 470, y: -230, z: -5 }, { shape: C('shape', { kind: 'circle', w: 130, h: 130, fill: '#ffd23f', line: 0 }) })
      E('Grama', { y: 250, z: -4 }, { shape: C('shape', { kind: 'rect', w: 1500, h: 300, fill: '#3f7a3a', line: 0 }) })
      E('Morro', { x: -380, y: 120, z: -4.5, sx: 1, sy: 1 }, { shape: C('shape', { kind: 'circle', w: 700, h: 260, fill: '#2f5f2c', line: 0 }) })
      E('Rei', { y: -200, sx: 0.75, sy: 0.75 }, {
        sprite: C('sprite', { img: coroa.id, w: 200 }),
        runas: graphOf([
          ['s', 'ev_start', 40, 40],
          ['a', 'tween', 260, 40, { prop: 'y', to: -170, s: 1.1, ease: 'suave' }],
          ['b', 'tween', 520, 40, { prop: 'y', to: -200, s: 1.1, ease: 'suave' }]
        ], [['s', 'then', 'a', 'in'], ['a', 'done', 'b', 'in'], ['b', 'done', 'a', 'in']])
      })
      E('Casinha', { active: false, tag: 'casa', x: 0, y: 120 }, {
        sprite: C('sprite', { img: casinha.id, w: 112, h: 112 }),
        runas: graphOf([
          ['s', 'ev_start', 40, 40],
          ['sc', 'scale', 250, 40, { sx: 0.2, sy: 0.2, sz: 1 }],
          ['g1', 'tween', 480, 40, { prop: 'sx', to: 1, s: 0.3, ease: 'quicar' }],
          ['g2', 'tween', 720, 40, { prop: 'sy', to: 1, s: 0.3, ease: 'quicar' }],
          ['w', 'wait', 960, 40, { s: 2.6 }],
          ['f', 'tween', 1180, 40, { prop: 'alpha', to: 0, s: 0.4, ease: 'linear' }],
          ['d', 'destroy', 1420, 40],
          ['c', 'ev_click', 40, 330],
          ['o', 'once', 250, 330],
          ['snd', 'sound', 460, 330, { clip: moeda.id, vol: 0.7 }],
          ['ga', 'gadd', 700, 330, { name: 'ouro', v: 1 }],
          ['pop', 'tween', 940, 330, { prop: 'sx', to: 1.4, s: 0.1, ease: 'sair' }],
          ['d2', 'destroy', 1180, 330]
        ], [
          ['s', 'then', 'sc', 'in'], ['sc', 'then', 'g1', 'in'], ['g1', 'then', 'g2', 'in'], ['g2', 'then', 'w', 'in'], ['w', 'then', 'f', 'in'], ['f', 'done', 'd', 'in'],
          ['c', 'then', 'o', 'in'], ['o', 'then', 'snd', 'in'], ['snd', 'then', 'ga', 'in'], ['ga', 'then', 'pop', 'in'], ['pop', 'done', 'd2', 'in']
        ])
      })
      E('Construtor', { x: -560, y: -300 }, {
        runas: graphOf([
          ['ev', 'ev_every', 40, 40, { secs: 0.8 }],
          ['rx', 'm_rand', 40, 200, { a: -560, b: 560, int: true }],
          ['ry', 'm_rand', 40, 330, { a: 20, b: 230, int: true }],
          ['cl', 'clone', 300, 40, { o: 'Casinha' }]
        ], [['ev', 'then', 'cl', 'in'], ['rx', 'r', 'cl', 'x'], ['ry', 'r', 'cl', 'y']])
      })
      E('Relógio', { x: -500, y: -300 }, {
        runas: graphOf([
          ['ev', 'ev_every', 40, 40, { secs: 1 }],
          ['ga', 'gadd', 260, 40, { name: 'tempo', v: -1 }],
          ['cmp', 'cmp', 260, 220, { op: '≤', b: 0 }],
          ['if', 'if', 500, 40],
          ['go', 'goto', 720, 40, { scene: '' }]
        ], [['ev', 'then', 'ga', 'in'], ['ga', 'then', 'if', 'in'], ['ga', 'r', 'cmp', 'a'], ['cmp', 'r', 'if', 'cond'], ['if', 'yes', 'go', 'in']])
      })
      E('Ouro', { layer: 'ui', x: 36, y: 44 }, { text: C('text', { text: 'Ouro: {ouro}', size: 42, color: '#ffd23f', line: 6, align: 'left' }) })
      E('Tempo', { layer: 'ui', x: 1244, y: 44 }, { text: C('text', { text: 'Tempo: {tempo}', size: 42, color: '#ece8ff', line: 6, align: 'right' }) })
      E('Dica', { layer: 'ui', x: 640, y: 684 }, { text: C('text', { text: 'Clique nas casinhas antes que elas sumam!', size: 28, color: '#ffffff', line: 5 }) })
      if (musica) E('Música', { x: 560, y: -300 }, { audio: C('audio', { clip: musica.id, music: true, loop: true, volume: 0.55 }) })
      const fim = R.newScene('Fim', '2d')
      fim.bg = '#140d22'
      P.scenes.push(fim)
      const F = (name, o, c) => {
        const e = R.newEntity(name, '2d')
        Object.assign(e, o || {})
        Object.assign(e.c, c || {})
        fim.ents.push(e)
        return e
      }
      F('Coroa', { y: -150 }, { sprite: C('sprite', { img: coroa.id, w: 170 }), audio: C('audio', { clip: vit.id, volume: 0.7 }) })
      F('Agradece', { y: 20 }, { text: C('text', { text: 'O rei agradece!', size: 72, color: '#ffd23f', line: 8 }) })
      F('Total', { y: 110 }, { text: C('text', { text: 'Você juntou {ouro} de ouro pro reino.', size: 36, color: '#ece8ff' }) })
      F('De novo', { layer: 'ui', x: 640, y: 600 }, {
        shape: C('shape', { kind: 'round', w: 320, h: 86, fill: '#7a3cff', radius: 43 }),
        text: C('text', { text: 'Jogar de novo', size: 34 }),
        runas: graphOf([
          ['c', 'ev_click', 40, 40],
          ['a', 'gset', 260, 40, { name: 'ouro', v: 0 }],
          ['b', 'gset', 480, 40, { name: 'tempo', v: 30 }],
          ['go', 'goto', 700, 40, { scene: S.id }]
        ], [['c', 'then', 'a', 'in'], ['a', 'then', 'b', 'in'], ['b', 'then', 'go', 'in']])
      })
      const rel = S.ents.find(e => e.name === 'Relógio')
      rel.c.runas.nodes.find(n => n.id === 'go').p.scene = fim.id
      return P
    }
  },
  {
    id: 'mar',
    name: 'Fundo do Mar',
    mode: '3d',
    view: { eye: [14, 7, 18], target: [0, 3, -4], fov: 55 },
    desc: 'Nade embaixo do mar: raios de sol, luz dançando na areia, algas, corais e cardumes. W A S D nada, Espaço sobe, Ctrl desce, clique pra olhar com o mouse.',
    thumb (g, w, hh) {
      const gr = g.createLinearGradient(0, 0, 0, hh)
      gr.addColorStop(0, '#5fd9e0')
      gr.addColorStop(0.45, '#137a9c')
      gr.addColorStop(1, '#042544')
      g.fillStyle = gr
      g.fillRect(0, 0, w, hh)
      g.globalCompositeOperation = 'lighter'
      let i = 0
      while (i < 7) {
        const x = w * (0.2 + i * 0.11)
        const lg = g.createLinearGradient(x, 0, x - w * 0.12, hh)
        lg.addColorStop(0, 'rgba(255,250,220,0.35)')
        lg.addColorStop(1, 'rgba(255,250,220,0)')
        g.fillStyle = lg
        g.beginPath()
        g.moveTo(x - 6 - i % 3 * 4, 0)
        g.lineTo(x + 6 + i % 2 * 5, 0)
        g.lineTo(x - w * 0.1, hh)
        g.lineTo(x - w * 0.16, hh)
        g.fill()
        i++
      }
      g.globalCompositeOperation = 'source-over'
      g.fillStyle = '#c9b88a'
      g.beginPath()
      g.moveTo(0, hh * 0.82)
      g.quadraticCurveTo(w * 0.3, hh * 0.74, w * 0.6, hh * 0.84)
      g.quadraticCurveTo(w * 0.85, hh * 0.9, w, hh * 0.8)
      g.lineTo(w, hh)
      g.lineTo(0, hh)
      g.fill()
      g.fillStyle = '#ffb347'
      for (const [x, y] of [[0.3, 0.5], [0.36, 0.46], [0.42, 0.53], [0.33, 0.58]]) {
        g.beginPath()
        g.ellipse(w * x, hh * y, 9, 4, 0, 0, Math.PI * 2)
        g.fill()
      }
    },
    async build () {
      const P = R.newProject('Fundo do Mar', '3d')
      const S = P.scenes[0]
      S.name = 'Recife'
      S.ceu = 'dia'
      S.bg = '#0a3b5c'
      S.ambient = '#3c8aa6'
      S.sun = { color: '#fff4dc', power: 0, yaw: 20, pitch: 60 }
      S.ents = []
      let semente = 7
      const rnd = () => {
        semente = (semente * 16807) % 2147483647
        return (semente - 1) / 2147483646
      }
      const E = (name, o, c) => {
        const e = R.newEntity(name, '3d')
        Object.assign(e, o || {})
        Object.assign(e.c, c || {})
        S.ents.push(e)
        return e
      }
      const C = (t, o) => Object.assign(R.newComp(t), o || {})
      const mesh = (shape, color, o) => C('mesh', Object.assign({ shape, color, estilo: 'suave', toon: false, outline: 0 }, o || {}))
      const areiaCv = document.createElement('canvas')
      areiaCv.width = 512
      areiaCv.height = 512
      const ag = areiaCv.getContext('2d')
      const im = ag.createImageData(512, 512)
      let k = 0
      while (k < 512 * 512) {
        const x = k % 512
        const y = Math.floor(k / 512)
        const ond = Math.sin((x * 0.0245 + Math.sin(y * 0.0245) * 1.1) * 6.2831853) * 0.5 + 0.5
        const gr2 = Math.random()
        const v = 0.84 + ond * 0.05 + (gr2 - 0.5) * 0.08 + (gr2 > 0.992 ? 0.1 : 0) - (gr2 < 0.008 ? 0.14 : 0)
        im.data[k * 4] = Math.min(255, 224 * v)
        im.data[k * 4 + 1] = Math.min(255, 206 * v)
        im.data[k * 4 + 2] = Math.min(255, 160 * v)
        im.data[k * 4 + 3] = 255
        k++
      }
      ag.putImageData(im, 0, 0)
      const areia = { id: R.uid('a'), type: 'image', name: 'areia', frames: [areiaCv.toDataURL('image/png')], fps: 8 }
      P.assets.push(areia)
      const TAM = 130
      const alt = (x, z) => {
        const r = Math.hypot(x, z)
        return 0.55 * Math.sin(x * 0.32 + z * 0.11) + 0.35 * Math.sin(z * 0.47 - x * 0.18 + 1.3) + 0.18 * Math.sin(x * 1.1 + z * 0.9) + Math.max(0, r - 30) * Math.max(0, r - 30) * 0.006
      }
      const N = 72
      const gv = []
      const gf = []
      let i = 0
      while (i <= N) {
        let j = 0
        while (j <= N) {
          const x = (j / N - 0.5) * TAM
          const z = (i / N - 0.5) * TAM
          gv.push([j / N - 0.5, alt(x, z), i / N - 0.5])
          if (i < N && j < N) gf.push([i * (N + 1) + j, (i + 1) * (N + 1) + j, (i + 1) * (N + 1) + j + 1, i * (N + 1) + j + 1])
          j++
        }
        i++
      }
      E('Areia', { x: 0, y: 0, z: 0, sx: TAM, sy: 1, sz: TAM }, { mesh: mesh('editavel', '#ffffff', { geo: { v: gv, f: gf, ver: 1 }, suave: 'tudo', tex: areia.id, texModo: 'mundo', texTam: 5, rugoso: 0.9 }) })
      const pedraGeo = (raio, achata) => {
        const v = []
        const f = []
        const NA = 10
        const NB = 14
        const bumps = [0, 1, 2, 3, 4, 5].map(() => [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1, 0.1 + rnd() * 0.2])
        let a = 0
        while (a <= NA) {
          let b = 0
          while (b < NB) {
            const th = a / NA * Math.PI
            const ph = b / NB * Math.PI * 2
            const d = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]
            let r = 0.5
            for (const bp of bumps) r += Math.max(0, d[0] * bp[0] + d[1] * bp[1] + d[2] * bp[2]) * bp[3] * 0.5
            r += (rnd() - 0.5) * 0.04
            v.push([d[0] * r, Math.max(d[1] * r * achata, -0.12), d[2] * r])
            if (a < NA) f.push([a * NB + b, a * NB + (b + 1) % NB, (a + 1) * NB + (b + 1) % NB, (a + 1) * NB + b])
            b++
          }
          a++
        }
        return { v, f, ver: 1 }
      }
      const pedras = [[-7, -6, 3.2, '#56636b'], [5, -9, 4.5, '#4c5960'], [-12, 2, 2.4, '#5e6a63'], [9, 1, 2.8, '#55606a'], [1, -14, 5.5, '#4a565e'], [-3, 6, 1.6, '#606c70'], [13, -5, 2, '#5a6660'], [-15, -10, 3.6, '#4f5b62']]
      for (const [x, z, t, cor] of pedras) {
        E('Pedra', { x, y: alt(x, z) + t * 0.18, z, ry: rnd() * 360, sx: t, sy: t * (0.6 + rnd() * 0.4), sz: t * (0.8 + rnd() * 0.4) }, { mesh: mesh('editavel', cor, { geo: pedraGeo(t, 0.85), suave: 'tudo', rugoso: 1, sombra: true }) })
      }
      const coral = (x, z, tipo) => {
        const y = alt(x, z)
        if (tipo === 0) {
          const cor = ['#ff6f91', '#ff9f43', '#c86bff', '#ffd23f'][Math.floor(rnd() * 4)]
          let n = 0
          while (n < 5) {
            const a = rnd() * Math.PI * 2
            const h = 0.6 + rnd() * 0.9
            E('Coral', { x: x + Math.cos(a) * 0.25, y: y + h / 2, z: z + Math.sin(a) * 0.25, rx: (rnd() - 0.5) * 40, rz: (rnd() - 0.5) * 40, sx: 0.14, sy: h, sz: 0.14 }, { mesh: mesh('cylinder', cor, { glow: 0.18, balanco: 0.05 }) })
            n++
          }
        } else if (tipo === 1) {
          E('Coral cérebro', { x, y: y + 0.25, z, sx: 1.1, sy: 0.7, sz: 1 }, { mesh: mesh('sphere', '#e9a2c5', { glow: 0.1, rugoso: 1 }) })
        } else if (tipo === 2) {
          E('Leque do mar', { x, y: y + 0.8, z, ry: rnd() * 360, sx: 1.4, sy: 1.6, sz: 0.06 }, { mesh: mesh('sphere', '#b03a7a', { glow: 0.12, alpha: 0.92, balanco: 0.18 }) })
        } else {
          E('Anêmona', { x, y: y + 0.25, z, sx: 0.6, sy: 0.5, sz: 0.6 }, { mesh: mesh('cone', '#ff7a5c', { glow: 0.22, balanco: 0.12 }) })
        }
      }
      let n = 0
      while (n < 38) {
        const a = rnd() * Math.PI * 2
        const r = 3 + rnd() * 16
        coral(Math.cos(a) * r, Math.sin(a) * r - 3, n % 4)
        n++
      }
      n = 0
      while (n < 46) {
        const cx = rnd() < 0.5 ? -9 + rnd() * 6 : 6 + rnd() * 7
        const cz = -12 + rnd() * 10
        const h = 3 + rnd() * 6
        E('Alga', { x: cx, y: alt(cx, cz) + h / 2, z: cz, ry: rnd() * 180, sx: 0.22, sy: h, sz: 0.05 }, { mesh: mesh('cylinder', rnd() < 0.5 ? '#3f7f3a' : '#6a9a3a', { glow: 0.06, balanco: 0.35 + h * 0.07, sombra: false }) })
        n++
      }
      E('Sol', { x: 0, y: 30, z: -20, rx: -62, ry: 172 }, { light: C('light', { tipo: 'sol', color: '#fff2d6', power: 1.25, sombra: true }) })
      E('Água', { x: 0, y: 13, z: 0 }, { agua: C('agua', { corRasa: '#43d3d9', corFunda: '#04304f', visibilidade: 38, escurece: 0.03, causticas: 1.2, causticaTam: 2.2, raios: 1.2, ondas: 1, luz: '#fff2d6' }) })
      E('Cardume laranja', { x: -2, y: 5, z: -6 }, { cardume: C('cardume', { quantidade: 42, raio: 7, velocidade: 1.5, tamanho: 0.4, cor1: '#ff9f2e', cor2: '#ffd23f', brilho: 0.15 }) })
      E('Cardume azul', { x: 6, y: 9, z: -10 }, { cardume: C('cardume', { quantidade: 30, raio: 10, velocidade: 2.4, tamanho: 0.5, cor1: '#7fd4ff', cor2: '#dfe9f0', brilho: 0.1 }) })
      for (const [x, z] of [[-6.2, -5.5], [4.6, -8.3], [-11.5, 2.4]]) {
        E('Bolhas', { x, y: alt(x, z) + 0.6, z }, { particles: C('particles', { preset: 'bolhas' }) })
      }
      const mergulhador = E('Mergulhador', { x: 0, y: 4.2, z: 13, ry: 0 }, {
        fps: C('fps', { estilo: 'nadar', speed: 3.2, run: 6.5, alto: 0, mira: false, tiro: false, agachar: false }),
        script: C('script', { code: `// Mantém o mergulhador embaixo d'água e acima da areia, e começa olhando um pouco pra cima.
function aoIniciar (e) {
  e._pitch = 14
}
function aCadaQuadro (e, dt) {
  const agua = rune.agua()
  if (agua) e.y = Math.min(e.y, agua.nivel - 0.6)
  e.y = Math.max(e.y, 1.2)
}
` })
      })
      const plancton = E('Plâncton', { x: 0, y: 4.2, z: 13 }, { particles: C('particles', { preset: 'plancton' }) })
      plancton.pai = mergulhador.id
      E('Câmera', { x: 0, y: 4.2, z: 13, rx: 14 }, { camera: C('camera', { fov: 72 }) })
      P.huds = [{
        id: R.uid('hud'),
        nome: 'Mergulho',
        cenas: 'todas',
        itens: [Object.assign(R.hudItemNovo('texto'), { nome: 'Teclas', texto: 'Clique pra olhar com o mouse · W A S D nada · Espaço sobe · Ctrl desce · Shift rápido', ancora: 'b', x: 0, y: 26, alinhar: 'center', tam: 15, cor: '#dff6ff', sombra: true })],
        teste: {}
      }]
      return P
    }
  },
  {
    id: 'cidade',
    name: 'Cidade com Clima',
    mode: '3d',
    view: { eye: [70, 55, 80], target: [0, 6, 0], fov: 55 },
    desc: 'Cidade gerada por semente com dia e noite, nuvens, vento, chuva e tempestade que mudam sozinhos. Janelas e postes acendem à noite. 1 a 6 trocam o tempo, N pula 6 horas, T acelera o tempo, G gera outra cidade.',
    thumb (g, w, hh) {
      const gr = g.createLinearGradient(0, 0, 0, hh)
      gr.addColorStop(0, '#1d2a5c')
      gr.addColorStop(0.65, '#f0874f')
      gr.addColorStop(1, '#2a2c52')
      g.fillStyle = gr
      g.fillRect(0, 0, w, hh)
      const pr = [[0.05, 0.42, 0.12], [0.19, 0.25, 0.1], [0.31, 0.5, 0.09], [0.42, 0.15, 0.13], [0.57, 0.36, 0.1], [0.69, 0.22, 0.12], [0.83, 0.45, 0.11]]
      for (const [x, y, lw] of pr) {
        g.fillStyle = '#141826'
        g.fillRect(w * x, hh * y, w * lw, hh)
        g.fillStyle = '#ffd08a'
        let j = 0
        while (j < 14) {
          const px = w * x + 3 + (j % 3) * (w * lw / 3)
          const py = hh * y + 6 + Math.floor(j / 3) * 10
          if ((j * 7 + Math.round(x * 100)) % 3 === 0) g.fillRect(px, py, 4, 5)
          j++
        }
      }
      g.fillStyle = '#0b0d14'
      g.fillRect(0, hh * 0.86, w, hh * 0.14)
    },
    async build () {
      const P = R.newProject('Cidade com Clima', '3d')
      const S = P.scenes[0]
      S.name = 'Cidade'
      S.ceu = 'dia'
      S.bg = '#9fb8d8'
      S.ambient = '#5a6070'
      S.sun = { color: '#fff4dc', power: 0, yaw: 20, pitch: 60 }
      S.ents = []
      const E = (name, o, c) => {
        const e = R.newEntity(name, '3d')
        Object.assign(e, o || {})
        Object.assign(e.c, c || {})
        S.ents.push(e)
        return e
      }
      const C = (t, o) => Object.assign(R.newComp(t), o || {})
      E('Sol', { x: 20, y: 40, z: 20, rx: -55, ry: 30 }, { light: C('light', { tipo: 'sol', color: '#fff4e6', power: 1.3, sombra: true }) })
      const clima = E('Clima', { x: 0, y: 10, z: 0 }, {
        clima: C('clima', { hora: 16.5, duracao: 6, tempo: 'nuvens', muda: true, mudaCada: 1.5, vento: 0.35, transicao: 20 }),
        script: C('script', { code: `// Relógio na tela e teclas pra brincar com o clima.
const NOMES = { limpo: 'Limpo', nuvens: 'Algumas nuvens', nublado: 'Nublado', chuva: 'Chuva', tempestade: 'Tempestade', neblina: 'Neblina' }
const TECLAS = { 1: 'limpo', 2: 'nuvens', 3: 'nublado', 4: 'chuva', 5: 'tempestade', 6: 'neblina' }
function aCadaQuadro (e, dt) {
  const c = rune.clima()
  if (!c) return
  rune.vars.relogio = c.texto
  rune.vars.tempoTxt = NOMES[c.tempo] || c.tempo
}
function aoApertar (e, tecla) {
  if (TECLAS[tecla]) rune.clima({ tempo: TECLAS[tecla] })
  if (tecla === 'N') rune.clima({ hora: (rune.hora() + 6) % 24 })
  if (tecla === 'G') rune.gerar('Cidade', { semente: -1 })
  if (tecla === 'T') {
    e.rapido = !e.rapido
    rune.clima({ duracao: e.rapido ? 0.5 : 6 })
  }
}
` })
      })
      const cid = E('Cidade', { x: 0, y: 0, z: 0, grupo: true }, { gerador: C('gerador', { tipo: 'cidade', semente: 7, quarteiroes: 4 }) })
      const H = {
        ent: (nome, props, comps, pai) => {
          const e = E(nome, props, comps)
          e.pai = (pai || cid).id
          e.ger = cid.id
          return e
        },
        pasta: (nome, pai) => {
          const e = H.ent(nome, { x: 0, y: 0, z: 0 }, {}, pai)
          e.pasta = true
          return e
        },
        tex: (chave, nome, fazer) => {
          const ex = P.assets.find(a => a.geraChave === chave)
          if (ex) return ex.id
          const a = { id: R.uid('a'), type: 'image', name: nome, frames: [fazer().toDataURL('image/png')], fps: 8, geraChave: chave }
          P.assets.push(a)
          return a.id
        }
      }
      R.geraRodar(cid.c.gerador, H, { x: 0, y: 0, z: 0, pai: cid })
      E('Jogador', { x: 0.5, y: 1.3, z: 34, ry: 0 }, {
        body: C('body', { kind: 'dyn', gravity: true, w: 0.7, h: 1.8, d: 0.7 }),
        fps: C('fps', { mira: false, tiro: false, speed: 5, run: 10 })
      })
      E('Câmera', { x: 0.5, y: 2, z: 34 }, { camera: C('camera', { fov: 70 }) })
      P.globals.push({ name: 'relogio', type: 'str', value: '16:30' }, { name: 'tempoTxt', type: 'str', value: '' })
      const T = (nome, texto, o) => Object.assign(R.hudItemNovo('texto'), { nome, texto, sombra: true, cor: '#ffffff' }, o)
      P.huds = [{
        id: R.uid('hud'),
        nome: 'Clima',
        cenas: 'todas',
        itens: [
          T('Relógio', '{relogio}', { ancora: 'tr', x: 28, y: 22, alinhar: 'right', tam: 34 }),
          T('Tempo', '{tempoTxt}', { ancora: 'tr', x: 28, y: 62, alinhar: 'right', tam: 17, cor: '#dfe8ff' }),
          T('Teclas', 'Clique pra olhar · W A S D anda · 1 a 6 trocam o tempo · N pula 6 horas · T acelera · G gera outra cidade', { ancora: 'b', x: 0, y: 26, alinhar: 'center', tam: 15, cor: '#e8eefc' })
        ],
        teste: {}
      }]
      return P
    }
  },
  {
    id: 'labirinto',
    name: 'Labirinto Retrô',
    mode: '3d',
    view: { eye: [18, 30, 26], target: [0, 0, 0], fov: 55 },
    desc: 'Fuja do fantasma num labirinto estilo PS1: ele é um sprite 2D com 4 direções e acha o caminho até você desviando das paredes. Ache a saída verde. W A S D anda, mouse olha.',
    thumb (g, w, hh) {
      g.fillStyle = '#0b0a12'
      g.fillRect(0, 0, w, hh)
      g.fillStyle = '#2c2436'
      g.fillRect(0, hh * 0.62, w, hh * 0.38)
      g.fillStyle = '#4a3b55'
      g.fillRect(w * 0.08, hh * 0.18, w * 0.2, hh * 0.5)
      g.fillRect(w * 0.72, hh * 0.18, w * 0.2, hh * 0.5)
      g.fillStyle = '#e8e2ff'
      const px = Math.round(w / 64)
      const gx = w * 0.42
      const gy = hh * 0.3
      for (const [x, y, ww, hhh] of [[2, 0, 6, 1], [1, 1, 8, 1], [0, 2, 10, 7], [0, 9, 2, 1], [4, 9, 2, 1], [8, 9, 2, 1]]) g.fillRect(gx + x * px, gy + y * px, ww * px, hhh * px)
      g.fillStyle = '#12101a'
      g.fillRect(gx + 2 * px, gy + 3 * px, 2 * px, 2 * px)
      g.fillRect(gx + 6 * px, gy + 3 * px, 2 * px, 2 * px)
      g.fillStyle = '#3fd6a0'
      g.fillRect(w * 0.47, hh * 0.56, w * 0.06, hh * 0.08)
    },
    async build () {
      const P = R.newProject('Labirinto Retrô', '3d')
      const S = P.scenes[0]
      S.name = 'Labirinto'
      S.ceu = 'noite'
      S.bg = '#07060c'
      S.ambient = '#5a5274'
      S.fog = 0.05
      S.fogColor = '#0b0a12'
      S.sun = { color: '#ffffff', power: 0, yaw: 20, pitch: 60 }
      S.ents = []
      let semente = 21
      const rnd = () => {
        semente = (semente * 16807) % 2147483647
        return (semente - 1) / 2147483646
      }
      const E = (name, o, c) => {
        const e = R.newEntity(name, '3d')
        Object.assign(e, o || {})
        Object.assign(e.c, c || {})
        S.ents.push(e)
        return e
      }
      const C = (t, o) => Object.assign(R.newComp(t), o || {})
      const textura = (nome, tam, pinta) => {
        const cv = document.createElement('canvas')
        cv.width = tam
        cv.height = tam
        pinta(cv.getContext('2d'), tam)
        const a = { id: R.uid('a'), type: 'image', name: nome, frames: [cv.toDataURL('image/png')], fps: 8 }
        P.assets.push(a)
        return a.id
      }
      const tijolo = textura('tijolo velho', 32, (g, n) => {
        g.fillStyle = '#4a3b55'
        g.fillRect(0, 0, n, n)
        let y = 0
        while (y < n) {
          let x = (y / 8) % 2 ? -8 : 0
          while (x < n) {
            const v = 60 + Math.floor(rnd() * 30)
            g.fillStyle = 'rgb(' + (v + 10) + ',' + (v - 10) + ',' + (v + 20) + ')'
            g.fillRect(x + 1, y + 1, 14, 6)
            x += 16
          }
          y += 8
        }
      })
      const piso = textura('piso xadrez', 32, (g, n) => {
        let y = 0
        while (y < 4) {
          let x = 0
          while (x < 4) {
            g.fillStyle = (x + y) % 2 ? '#2c2436' : '#3b3148'
            g.fillRect(x * 8, y * 8, 8, 8)
            x++
          }
          y++
        }
      })
      const frames = []
      let d = 0
      while (d < 4) {
        let k = 0
        while (k < 2) {
          const cv = document.createElement('canvas')
          cv.width = 16
          cv.height = 20
          const g = cv.getContext('2d')
          const sobe = k
          g.fillStyle = '#e8e2ff'
          for (const [x, y, w, h] of [[4, 0, 8, 1], [2, 1, 12, 1], [1, 2, 14, 13], [1, 15, 3, 2 + k], [6, 15, 4, 2 + (1 - k)], [12, 15, 3, 2 + k]]) g.fillRect(x, y + sobe, w, h)
          g.fillStyle = '#c9c0f0'
          g.fillRect(1, 12 + sobe, 14, 3)
          g.fillStyle = '#12101a'
          if (d === 0) {
            g.fillRect(4, 5 + sobe, 3, 4)
            g.fillRect(9, 5 + sobe, 3, 4)
            g.fillRect(6, 10 + sobe, 4, 2)
          } else if (d === 1) {
            g.fillRect(10, 5 + sobe, 3, 4)
          } else if (d === 3) {
            g.fillRect(3, 5 + sobe, 3, 4)
          }
          frames.push(cv.toDataURL('image/png'))
          k++
        }
        d++
      }
      const fantasma = { id: R.uid('a'), type: 'image', name: 'fantasma (4 direções)', frames, fps: 4 }
      P.assets.push(fantasma)
      const N = 8
      const CEL = 4
      const meio = N * CEL / 2
      const vis = new Set()
      const abertas = new Set()
      const pilha = [[0, 0]]
      vis.add('0,0')
      while (pilha.length) {
        const [x, z] = pilha[pilha.length - 1]
        const viz = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a, z + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N && !vis.has(a + ',' + b))
        if (!viz.length) {
          pilha.pop()
          continue
        }
        const [nx, nz] = viz[Math.floor(rnd() * viz.length)]
        abertas.add([x, z, nx, nz].join(','))
        abertas.add([nx, nz, x, z].join(','))
        vis.add(nx + ',' + nz)
        pilha.push([nx, nz])
      }
      const aberta = (a, b, c, dd) => abertas.has([a, b, c, dd].join(','))
      E('Chão', { x: 0, y: -0.05, z: 0, sx: N * CEL + 2, sy: 0.1, sz: N * CEL + 2, solido: true }, { mesh: C('mesh', { shape: 'cube', color: '#ffffff', tex: piso, texModo: 'mundo', texTam: 2, estilo: 'suave', toon: false, outline: 0 }) })
      const parede = (x, z, sx, sz) => E('Parede', { x, y: 1.5, z, sx, sy: 3, sz, solido: true }, { mesh: C('mesh', { shape: 'cube', color: '#ffffff', tex: tijolo, texModo: 'mundo', texTam: 2, estilo: 'suave', toon: false, outline: 0 }) })
      parede(0, -meio, N * CEL + 0.5, 0.5)
      parede(0, meio, N * CEL + 0.5, 0.5)
      parede(-meio, 0, 0.5, N * CEL + 0.5)
      parede(meio, 0, 0.5, N * CEL + 0.5)
      let i = 0
      while (i < N) {
        let j = 0
        while (j < N) {
          const cx = -meio + i * CEL + CEL / 2
          const cz = -meio + j * CEL + CEL / 2
          if (i < N - 1 && !aberta(i, j, i + 1, j)) parede(cx + CEL / 2, cz, 0.5, CEL + 0.5)
          if (j < N - 1 && !aberta(i, j, i, j + 1)) parede(cx, cz + CEL / 2, CEL + 0.5, 0.5)
          j++
        }
        i++
      }
      const pos = (i2, j2) => [-meio + i2 * CEL + CEL / 2, -meio + j2 * CEL + CEL / 2]
      const ini = pos(0, 0)
      const fim = pos(N - 1, N - 1)
      const fant = pos(N - 1, 0)
      let k2 = 0
      while (k2 < 6) {
        const p = pos(Math.floor(rnd() * N), Math.floor(rnd() * N))
        E('Lâmpada', { x: p[0], y: 2.7, z: p[1] }, { light: C('light', { tipo: 'ponto', color: k2 % 2 ? '#ff9a5c' : '#8fb8ff', power: 2.2, range: 11, sombra: false, chama: 0.25 }) })
        k2++
      }
      E('Saída', { x: fim[0], y: 0.6, z: fim[1], sx: 1.2, sy: 1.2, sz: 1.2 }, { mesh: C('mesh', { shape: 'cube', color: '#3fd6a0', glow: 0.9, estilo: 'suave', toon: false, outline: 0 }), light: C('light', { tipo: 'ponto', color: '#3fd6a0', power: 2, range: 6, sombra: false }) })
      E('Fantasma', { x: fant[0], y: 0, z: fant[1] }, {
        sprite3d: C('sprite3d', { img: fantasma.id, direcoes: '4', altura: 1.9, fps: 4, luz: 'cena', brilho: 0.12 }),
        navegar: C('navegar', { modo: 'seguir', alvo: 'Jogador', velocidade: 1.8, correndo: 2.7, alcance: 14, precisaVer: true, perdeu: 'vagar', vagarRaio: 14, parar: 0.7, aoAlcancar: 'pego' }),
        light: C('light', { tipo: 'ponto', color: '#b9a8ff', power: 1.1, range: 4, sombra: false, alto: 1 })
      })
      const jog = E('Jogador', { x: ini[0], y: 1.2, z: ini[1], ry: 180 }, {
        body: C('body', { kind: 'dyn', gravity: true, w: 0.6, h: 1.7, d: 0.6 }),
        fps: C('fps', { mira: false, tiro: false, speed: 3.4, run: 5.5 })
      })
      const lt = E('Lanterna', { x: ini[0], y: 1.6, z: ini[1], rx: -6, ry: 180 }, { light: C('light', { tipo: 'cone', color: '#fff2d6', power: 2.6, range: 16, angulo: 26, suave: 0.5, feixe: 0.35, sombra: true }) })
      lt.pai = jog.id
      E('Câmera', { x: ini[0], y: 1.8, z: ini[1] }, { camera: C('camera', { fov: 70 }) })
      E('Filtro PS1', { x: 0, y: 2, z: 0 }, { filtroTela: C('filtroTela', { estilo: 'ps1', forca: 1 }) })
      E('Regras', { x: 0, y: 0, z: 0 }, {
        script: C('script', { code: `// Ganha quem chega na saída verde; o fantasma manda o evento "pego" quando alcança você.
function aCadaQuadro (e, dt) {
  if (e.fim) return
  const j = rune.achar('Jogador')
  const s = rune.achar('Saída')
  if (j && s && Math.hypot(j.x - s.x, j.z - s.z) < 1.4) {
    e.fim = true
    rune.vars.aviso = 'Você escapou! R recomeça'
  }
}
function aoEvento (e, nome) {
  if (nome === 'pego' && !e.fim) {
    e.fim = true
    rune.vars.aviso = 'O fantasma te pegou! R recomeça'
    rune.tremer(6, 0.4)
    rune.falhaTela(0.6, 1)
  }
}
function aoApertar (e, tecla) {
  if (tecla === 'R') rune.reiniciar()
}
` })
      })
      P.globals.push({ name: 'aviso', type: 'str', value: '' })
      const T = (nome, texto, o) => Object.assign(R.hudItemNovo('texto'), { nome, texto, sombra: true, cor: '#ffffff' }, o)
      P.huds = [{
        id: R.uid('hud'),
        nome: 'Labirinto',
        cenas: 'todas',
        itens: [
          T('Aviso', '{aviso}', { ancora: 'c', x: 0, y: 0, alinhar: 'center', tam: 30, cor: '#ffe14a' }),
          T('Teclas', 'Clique pra olhar · W A S D anda · ache a saída verde e fuja do fantasma', { ancora: 'b', x: 0, y: 24, alinhar: 'center', tam: 14, cor: '#e8e2ff' })
        ],
        teste: {}
      }]
      return P
    }
  },
  {
    id: 'turno',
    name: 'Turno da Noite',
    mode: '3d',
    view: { eye: [9, 9, 6], target: [1, 0.5, -8], fov: 50 },
    desc: 'Sobreviva até as 6 AM: câmeras de vigilância, um urso com rota e a porta. TAB abre o tablet, 1 2 3 trocam de câmera, E fecha a porta.',
    thumb (g, w, hh) {
      g.fillStyle = '#07060c'
      g.fillRect(0, 0, w, hh)
      g.fillStyle = '#1a1626'
      g.fillRect(0, hh * 0.66, w, hh * 0.34)
      g.fillStyle = '#2a2236'
      g.fillRect(w * 0.18, hh * 0.6, w * 0.64, hh * 0.08)
      g.fillStyle = '#0c0c10'
      g.fillRect(w * 0.36, hh * 0.3, w * 0.28, hh * 0.3)
      let i = 0
      while (i < 900) {
        const v = Math.floor(Math.random() * 160 + 60)
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 10) + ')'
        g.fillRect(w * 0.37 + Math.random() * w * 0.26, hh * 0.32 + Math.random() * hh * 0.26, 2, 2)
        i++
      }
      g.fillStyle = '#ff3b3b'
      g.beginPath()
      g.arc(w * 0.6, hh * 0.36, 4, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = '#ffd23f'
      g.beginPath()
      g.arc(w * 0.86, hh * 0.44, 3, 0, Math.PI * 2)
      g.arc(w * 0.9, hh * 0.44, 3, 0, Math.PI * 2)
      g.fill()
    },
    async build () {
      const P = R.newProject('Turno da Noite', '3d')
      P.pixel = true
      P.globals.push({ name: 'noite', type: 'num', value: 1 }, { name: 'hora', type: 'num', value: 0 }, { name: 'portaFechada', type: 'bool', value: false }, { name: 'tablet', type: 'bool', value: false }, { name: 'relogio', type: 'str', value: '12 AM' }, { name: 'camTxt', type: 'str', value: '' }, { name: 'portaTxt', type: 'str', value: 'PORTA ABERTA' }, { name: 'aviso', type: 'str', value: '' })
      const S = P.scenes[0]
      S.name = 'Escritório'
      S.bg = '#050409'
      S.fogColor = '#050409'
      S.ambient = '#262033'
      S.fog = 0.035
      S.sun = { color: '#9aa4ff', power: 0, yaw: 40, pitch: 50 }
      S.ents = []
      const E = (name, o, c) => {
        const e = R.newEntity(name, '3d')
        Object.assign(e, o || {})
        Object.assign(e.c, c || {})
        S.ents.push(e)
        return e
      }
      const C = (t, o) => Object.assign(R.newComp(t), o || {})
      const mesh = (shape, color, o) => C('mesh', Object.assign({ shape, color }, o || {}))
      const olhar = (e, x, y, z) => {
        const dx = x - e.x
        const dy = y - e.y
        const dz = z - e.z
        e.ry = Math.atan2(-dx, -dz) * 180 / Math.PI
        e.rx = Math.atan2(dy, Math.hypot(dx, dz)) * 180 / Math.PI
        return e
      }
      E('Câmera', { x: 0, y: 1.55, z: 2.4, rx: -4 }, { camera: C('camera', { fov: 70 }) })
      E('Chão', { y: 0, z: -9, sx: 26, sz: 28 }, { mesh: mesh('plane', '#2b2733', { outline: 0 }) })
      const parede = (name, x, z, sx, sz, cor) => E(name, { x, y: 1.6, z, sx, sy: 3.2, sz }, { mesh: mesh('cube', cor || '#3a3346', { outline: 0.01 }) })
      parede('Parede da frente A', -2.7, -3, 7.4, 0.3)
      parede('Parede da frente B', 4.2, -3, 1.6, 0.3)
      E('Parede acima da porta', { x: 2.7, y: 2.85, z: -3, sx: 1.4, sy: 0.7, sz: 0.3 }, { mesh: mesh('cube', '#3a3346', { outline: 0.01 }) })
      parede('Parede esquerda', -5, 0, 0.3, 6)
      parede('Parede direita', 5, 0, 0.3, 6)
      parede('Parede do salão', 0, -21, 26, 0.3, '#2e2a3a')
      E('Mesa', { x: 0, y: 0.72, z: 0.2, sx: 2.6, sy: 0.12, sz: 1.1 }, { mesh: mesh('cube', '#5a4030', { outline: 0.02 }) })
      E('Monitor (caixa)', { x: 0, y: 1.17, z: -0.05, sx: 1.05, sy: 0.7, sz: 0.25 }, { mesh: mesh('cube', '#16141c', { outline: 0.02 }) })
      E('Monitor', { x: 0, y: 1.18, z: 0.08, rx: 90, sx: 0.92, sy: 1, sz: 0.56 }, { mesh: mesh('plane', '#ffffff', { outline: 0, glow: 1, sombra: false, estilo: 'suave', toon: false, luzPronta: false, texViva: 'cam:CAM 1' }) })
      E('Ventilador', { x: -0.95, y: 0.95, z: 0.1, sx: 0.32, sy: 0.32, sz: 0.1 }, { mesh: mesh('cylinder', '#3d3a44', { outline: 0.02 }), movimento: C('movimento', { tipo: 'girar', eixo: 'z', vel: 400 }) })
      E('Lâmpada do escritório', { x: 0, y: 2.8, z: 0.6 }, { light: C('light', { color: '#ffd9a0', power: 1.1, range: 6, chama: 0.15 }) })
      E('Porta', { active: false, x: 2.7, y: 1.25, z: -3, sx: 1.35, sy: 2.5, sz: 0.18 }, { mesh: mesh('cube', '#6b6f78', { outline: 0.02 }) })
      E('Palco', { x: -5, y: 0.6, z: -17, sx: 7, sy: 1.2, sz: 4 }, { mesh: mesh('cube', '#4a1e2e', { outline: 0.02 }) })
      E('Cortina', { x: -5, y: 2.6, z: -18.9, sx: 7.2, sy: 3.4, sz: 0.2 }, { mesh: mesh('cube', '#7a1730', { outline: 0.01 }) })
      for (const [i, x, z] of [[1, 3, -12], [2, 6, -12.5], [3, 3.5, -15.5], [4, 6.5, -16]]) {
        E('Mesa do salão ' + i, { x, y: 0.4, z, sx: 1.4, sy: 0.8, sz: 1.4 }, { mesh: mesh('cylinder', '#e8e0d0', { outline: 0.02 }) })
      }
      parede('Parede do banheiro', 9, -9, 0.3, 8, '#2f3a44')
      E('Ponto · Palco', { x: -5, y: 2.1, z: -17 })
      E('Ponto · Salão', { x: 4.5, y: 0.9, z: -14 })
      E('Ponto · Banheiro', { x: 11, y: 0.9, z: -10 })
      E('Ponto · Corredor', { x: 2.7, y: 0.9, z: -8 })
      E('Ponto · Porta', { x: 2.7, y: 0.9, z: -4.1 })
      E('Urso', { x: -5, y: 2.1, z: -17, sx: 1.1, sy: 1.8, sz: 1.1 }, {
        mesh: mesh('cylinder', '#6b4226', { outline: 0.03 }),
        ronda: C('ronda', { rota: 'Ponto · Palco\nPonto · Salão | Ponto · Banheiro\nPonto · Corredor\nPonto · Porta', intervalo: 4.5, niveis: '1:9, 2:12, 3:15, 4:18, 5:20', porHora: 1, espera: 5, bloqueio: 'portaFechada', aoBloquear: 'voltar', estatica: 0.6, ataque: 'ataque', aoBarrar: 'barrou' })
      })
      E('Luz do palco', { x: -5, y: 4, z: -15 }, { light: C('light', { color: '#ff6a8a', power: 0.9, range: 7 }) })
      E('Luz do salão', { x: 5, y: 3.2, z: -13 }, { light: C('light', { color: '#9fb8ff', power: 0.7, range: 8, chama: 0.4 }) })
      E('Luz do banheiro', { x: 11.5, y: 3, z: -10 }, { light: C('light', { color: '#b8ffcf', power: 0.6, range: 6, chama: 0.7 }) })
      E('Luz da porta', { x: 2.7, y: 2.7, z: -4.6 }, { light: C('light', { color: '#ff5a3c', power: 1, range: 3.2, chama: 0.5 }) })
      E('Luz do corredor', { x: 2.7, y: 3, z: -6.5 }, { light: C('light', { color: '#ffd9a0', power: 0.5, range: 5, chama: 0.3 }) })
      const vig = { estatica: 0.09, linhas: 0.3, tremer: 0.2, desbotar: 0.4, vinheta: 0.45, fov: 62, brilho: 1.9 }
      olhar(E('CAM 1', { x: -5, y: 3.4, z: -11 }, { vigia: C('vigia', Object.assign({ nome: 'CAM 1 · PALCO' }, vig)) }), -5, 1.8, -17)
      olhar(E('CAM 2', { x: 1.5, y: 3.4, z: -9.5 }, { vigia: C('vigia', Object.assign({ nome: 'CAM 2 · SALÃO', giro: 50, giroTempo: 5 }, vig)) }), 8, 0.8, -13)
      olhar(E('CAM 3', { x: 0.6, y: 3, z: -4.3 }, { vigia: C('vigia', Object.assign({ nome: 'CAM 3 · CORREDOR', tom: '#d8ffe0' }, vig)) }), 2.7, 0.9, -9)
      S.ents.find(e => e.name === 'Monitor').c.mesh.texViva = 'cam:CAM 1 · PALCO'
      E('Filtro de tela', {}, { filtroTela: C('filtroTela', { estilo: 'vhs', forca: 0.55 }) })
      E('Turno', {}, {
        script: C('script', { code: `// Controle da noite: relógio, tablet (TAB), câmeras (1 2 3), porta (E) e o ataque do urso.
const CAMS = ['CAM 1 · PALCO', 'CAM 2 · SALÃO', 'CAM 3 · CORREDOR']
function aoIniciar (e) {
  e.cam = 0
  e.tempo = 0
  e.fim = false
}
function aCadaQuadro (e, dt) {
  if (e.fim) return
  e.tempo += dt
  rune.vars.hora = Math.min(6, Math.floor(e.tempo / 40))
  rune.vars.relogio = (rune.vars.hora === 0 ? 12 : rune.vars.hora) + ' AM'
  if (rune.vars.hora >= 6) acabar(e, '6 AM! Você sobreviveu à noite ' + rune.vars.noite + '.')
}
function aoApertar (e, tecla) {
  if (e.fim) {
    if (tecla === 'R') rune.reiniciar()
    return
  }
  if (tecla === 'Tab') {
    rune.vars.tablet = !rune.vars.tablet
    rune.verCamera(rune.vars.tablet ? CAMS[e.cam] : null)
  }
  if (tecla === '1' || tecla === '2' || tecla === '3') {
    e.cam = Number(tecla) - 1
    if (rune.vars.tablet) rune.verCamera(CAMS[e.cam])
  }
  rune.vars.camTxt = rune.vars.tablet ? CAMS[e.cam] : ''
  if (tecla === 'E') {
    rune.vars.portaFechada = !rune.vars.portaFechada
    rune.achar('Porta').active = rune.vars.portaFechada
    rune.vars.portaTxt = rune.vars.portaFechada ? 'PORTA FECHADA' : 'PORTA ABERTA'
    rune.tremer(4, 0.15)
  }
}
function aoEvento (e, nome) {
  if (nome === 'ataque' && !e.fim) {
    rune.tremer(30, 0.8)
    rune.falhaTela(1.2, 1.4)
    acabar(e, 'O urso pegou você. R tenta de novo.')
  }
}
function acabar (e, txt) {
  e.fim = true
  rune.vars.tablet = false
  rune.verCamera(null)
  rune.vars.aviso = txt
}
` })
      })
      const T = (nome, texto, o) => Object.assign(R.hudItemNovo('texto'), { nome, texto, fonte: 'monospace', cor: '#e8e4f0', tam: 22, sombra: true }, o)
      P.huds = [{
        id: R.uid('hud'),
        nome: 'Turno',
        cenas: 'todas',
        itens: [
          T('Relógio', '{relogio}', { ancora: 't', x: 0, y: 18, alinhar: 'center', tam: 30 }),
          T('Noite', 'NOITE {noite}', { ancora: 't', x: 0, y: 56, alinhar: 'center', tam: 16, cor: '#a9a3b8' }),
          T('Porta', '{portaTxt}', { ancora: 'br', x: 28, y: 30, alinhar: 'right', tam: 16, cor: '#ff8f6b' }),
          T('Teclas', 'TAB tablet · 1 2 3 câmeras · E porta', { ancora: 'bl', x: 28, y: 30, tam: 14, cor: '#7d7690' }),
          T('Aviso', '{aviso}', { ancora: 'c', x: 0, y: -20, alinhar: 'center', tam: 34, cor: '#ffd23f' })
        ],
        teste: {}
      }]
      return P
    }
  },
  {
    id: 'castelo',
    name: 'Castelo 3D',
    mode: '3d',
    view: { eye: [15.5, 8.6, 21], target: [0, 2.6, 0.5], fov: 46 },
    desc: 'Ande pelo pátio e ache as 5 gemas. Herói em JavaScript, gemas em Runas.',
    thumb (g, w, hh) {
      const gr = g.createLinearGradient(0, 0, 0, hh)
      gr.addColorStop(0, '#1d1640')
      gr.addColorStop(1, '#2d2160')
      g.fillStyle = gr
      g.fillRect(0, 0, w, hh)
      g.fillStyle = '#3f7a3a'
      g.beginPath()
      g.moveTo(0, hh * 0.7)
      g.lineTo(w * 0.5, hh * 0.52)
      g.lineTo(w, hh * 0.7)
      g.lineTo(w, hh)
      g.lineTo(0, hh)
      g.fill()
      const tower = (x, y, s) => {
        g.fillStyle = '#b8b0d8'
        g.fillRect(x - s / 2, y - s * 2.2, s, s * 2.2)
        g.fillStyle = '#8e86b3'
        g.fillRect(x, y - s * 2.2, s / 2, s * 2.2)
        g.fillStyle = '#990fbc'
        g.beginPath()
        g.moveTo(x - s * 0.7, y - s * 2.2)
        g.lineTo(x, y - s * 3.4)
        g.lineTo(x + s * 0.7, y - s * 2.2)
        g.fill()
      }
      g.fillStyle = '#a49cc8'
      g.fillRect(w * 0.25, hh * 0.42, w * 0.5, hh * 0.2)
      tower(w * 0.25, hh * 0.64, 46)
      tower(w * 0.75, hh * 0.64, 46)
      tower(w * 0.5, hh * 0.5, 60)
      g.strokeStyle = '#7ef3ff'
      g.lineWidth = 6
      for (const [x, y] of [[0.2, 0.84], [0.62, 0.8], [0.86, 0.9]]) {
        g.beginPath()
        g.ellipse(w * x, hh * y, 14, 7, 0, 0, Math.PI * 2)
        g.stroke()
      }
      g.fillStyle = '#7ef3ff'
      g.fillRect(w * 0.42, hh * 0.78, 30, 30)
    },
    async build () {
      const P = R.newProject('Castelo 3D', '3d')
      P.globals.push({ name: 'gemas', type: 'num', value: 0 })
      const plim = { id: R.uid('a'), type: 'audio', name: 'plim', src: SFX.plim() }
      const pulo = { id: R.uid('a'), type: 'audio', name: 'pulo', src: SFX.pulo() }
      const vit = { id: R.uid('a'), type: 'audio', name: 'fanfarra', src: SFX.vitoria() }
      P.assets.push(plim, pulo, vit)
      const S = P.scenes[0]
      S.name = 'Pátio'
      S.bg = '#2b1d4c'
      S.fogColor = '#3a2652'
      S.ambient = '#4a3d72'
      S.fog = 0.022
      S.sun = { color: '#fff1dc', power: 0, yaw: 40, pitch: 50 }
      S.ents = []
      const E = (name, o, c) => {
        const e = R.newEntity(name, '3d')
        Object.assign(e, o || {})
        Object.assign(e.c, c || {})
        S.ents.push(e)
        return e
      }
      const C = (t, o) => Object.assign(R.newComp(t), o || {})
      const mesh = (shape, color, o) => C('mesh', Object.assign({ shape, color }, o || {}))
      E('Câmera', { x: 0, y: 8, z: 13, rx: -30 }, { camera: C('camera', { follow: 'Herói', smooth: 0.12, fov: 55 }) })
      E('Chão', { y: 0, sx: 40, sz: 40 }, { mesh: mesh('plane', '#3f7a3a', { outline: 0 }), body: C('body', { kind: 'static' }) })
      E('Caminho', { y: 0.01, z: 4, sx: 3, sz: 14 }, { mesh: mesh('plane', '#8a7a5c', { outline: 0 }) })
      const wall = (name, x, z, sx, sz) => E(name, { x, y: 1.25, z, sx, sy: 2.5, sz }, { mesh: mesh('cube', '#a49cc8'), body: C('body', { kind: 'static' }) })
      wall('Muro norte', 0, -9, 18, 1)
      wall('Muro oeste', -9, 0, 1, 18)
      wall('Muro leste', 9, 0, 1, 18)
      wall('Muro sul A', -5.5, 9, 7, 1)
      wall('Muro sul B', 5.5, 9, 7, 1)
      for (const [i, x, z] of [[1, -9, -9], [2, 9, -9], [3, -9, 9], [4, 9, 9]]) {
        E('Torre ' + i, { x, y: 2.5, z, sx: 2.4, sy: 5, sz: 2.4 }, { mesh: mesh('cylinder', '#b8b0d8'), body: C('body', { kind: 'static' }) })
        E('Telhado ' + i, { x, y: 6, z, sx: 3, sy: 2.2, sz: 3 }, { mesh: mesh('cone', '#990fbc') })
      }
      E('Torre do rei', { x: 0, y: 2.5, z: -5, sx: 4, sy: 5, sz: 4 }, { mesh: mesh('cube', '#c9c2e6'), body: C('body', { kind: 'static' }) })
      E('Telhado do rei', { x: 0, y: 6.5, z: -5, sx: 5, sy: 3, sz: 5 }, { mesh: mesh('cone', '#b23cf0') })
      E('Porta', { x: 0, y: 1, z: -2.95, sx: 1.4, sy: 2, sz: 0.1 }, { mesh: mesh('cube', '#5c3a1e') })
      E('Sol da tarde', { x: 12, y: 10, z: 8, rx: -28, ry: 118 }, { light: C('light', { tipo: 'sol', color: '#ffb58a', power: 0.85 }) })
      E('Luz da torre', { x: 0, y: 2.6, z: 0.5 }, { light: C('light', { color: '#ffb35c', power: 0.9, range: 6 }) })
      E('Luz mágica', { x: -5, y: 2, z: 4 }, { light: C('light', { color: '#7ef3ff', power: 1.2, range: 6 }) })
      for (const [i, x] of [[1, -2.3], [2, 2.3]]) {
        E('Tocha ' + i, { x, y: 0.9, z: 9.7, sx: 0.18, sy: 1.8, sz: 0.18 }, {
          mesh: mesh('cylinder', '#5c3a1e', { outline: 0.02 }),
          particles: C('particles', { preset: 'tocha', alto: 1.05 }),
          light: C('light', { color: '#ff9a3c', power: 2.1, range: 7, chama: 0.6, alto: 1.1 })
        })
      }
      E('Fogueira do pátio', { x: -4.5, y: 0.1, z: 1.5 }, {
        particles: C('particles', { preset: 'fogueira' }),
        light: C('light', { color: '#ff8a3c', power: 2.2, range: 8, chama: 0.7, alto: 0.5 })
      })
      const gem = E('Gema', { active: false, tag: 'gema', x: 0, y: 1, z: 0, sx: 0.8, sy: 0.8, sz: 0.8 }, {
        mesh: mesh('torus', '#7ef3ff', { glow: 0.55, outline: 0.03 }),
        particles: C('particles', { preset: 'magia', qtd: 0.35, tam: 0.8, area: 1.4, c1: '#7ef3ff', c2: '#c86bff' }),
        body: C('body', { kind: 'trigger', gravity: false, w: 1.2, h: 1.6, d: 1.2 }),
        runas: graphOf([
          ['t', 'ev_tick', 40, 40],
          ['r', 'rot', 260, 40, { rz: 0, rx: 0, ry: 3 }],
          ['c', 'ev_collide', 40, 240, { tag: 'Herói' }],
          ['o', 'once', 260, 240],
          ['s', 'sound', 470, 240, { clip: plim.id, vol: 0.8 }],
          ['g', 'gadd', 700, 240, { name: 'gemas', v: 1 }],
          ['d', 'destroy', 930, 240]
        ], [['t', 'then', 'r', 'in'], ['c', 'then', 'o', 'in'], ['o', 'then', 's', 'in'], ['s', 'then', 'g', 'in'], ['g', 'then', 'd', 'in']])
      })
      E('Semeador', { x: 0, y: 0.5, z: 7 }, {
        runas: graphOf([
          ['s', 'ev_start', 40, 40],
          ['a', 'clone', 260, 40, { o: 'Gema', x: -6, y: 1, z: -6 }],
          ['b', 'clone', 480, 40, { o: 'Gema', x: 6, y: 1, z: -6 }],
          ['c', 'clone', 700, 40, { o: 'Gema', x: -6, y: 1, z: 5 }],
          ['d', 'clone', 920, 40, { o: 'Gema', x: 6, y: 1, z: 5 }],
          ['e', 'clone', 1140, 40, { o: 'Gema', x: 0, y: 1, z: 12 }]
        ], [['s', 'then', 'a', 'in'], ['a', 'then', 'b', 'in'], ['b', 'then', 'c', 'in'], ['c', 'then', 'd', 'in'], ['d', 'then', 'e', 'in']])
      })
      gem.x = 0
      E('Herói', { x: 0, y: 0.6, z: 6, sx: 0.9, sy: 1.2, sz: 0.9 }, {
        mesh: mesh('cube', '#7ef3ff', { outline: 0.05 }),
        body: C('body', { kind: 'dyn' }),
        script: { code: `function aCadaQuadro (e, dt) {
  const v = 6
  let x = 0
  let z = 0
  if (rune.tecla('ArrowLeft') || rune.tecla('A')) x -= 1
  if (rune.tecla('ArrowRight') || rune.tecla('D')) x += 1
  if (rune.tecla('ArrowUp') || rune.tecla('W')) z -= 1
  if (rune.tecla('ArrowDown') || rune.tecla('S')) z += 1
  e.c.body.vx = x * v
  e.c.body.vz = z * v
  if (x || z) e.ry = Math.atan2(x, z) * 180 / Math.PI
  if (e.y < -10) {
    rune.globais.gemas = 0
    rune.reiniciar()
  }
}

function aoApertar (e, tecla) {
  if (tecla === 'Space' && rune.noChao(e)) {
    e.c.body.vy = 9
    rune.tocar('pulo', 0.5)
  }
}
` }
      })
      E('Placar', { layer: 'ui', x: 36, y: 44 }, { text: C('text', { text: 'Gemas: {gemas} / 5', size: 40, color: '#7ef3ff', line: 6, align: 'left' }) })
      E('Dica', { layer: 'ui', x: 640, y: 684 }, { text: C('text', { text: 'Setas ou WASD pra andar · Espaço pra pular', size: 26, line: 5 }) })
      const win = E('Vitória', { layer: 'ui', x: 640, y: 300 }, {
        text: C('text', { text: 'Você achou todas as gemas!', size: 64, color: '#ffd23f', line: 8 }),
        runas: graphOf([
          ['s', 'ev_start', 40, 40],
          ['h', 'show', 260, 40, { v: false }],
          ['t', 'ev_tick', 40, 220],
          ['g', 'gget', 40, 380, { name: 'gemas' }],
          ['cmp', 'cmp', 260, 380, { op: '≥', b: 5 }],
          ['if', 'if', 260, 220],
          ['o', 'once', 480, 220],
          ['v', 'show', 700, 220, { v: true }],
          ['snd', 'sound', 920, 220, { clip: vit.id }],
          ['sk', 'shake', 1140, 220, { p: 8, s: 0.4 }]
        ], [['s', 'then', 'h', 'in'], ['t', 'then', 'if', 'in'], ['g', 'v', 'cmp', 'a'], ['cmp', 'r', 'if', 'cond'], ['if', 'yes', 'o', 'in'], ['o', 'then', 'v', 'in'], ['v', 'then', 'snd', 'in'], ['snd', 'then', 'sk', 'in']])
      })
      win.z = 1
      return P
    }
  },
  {
    id: 'mago',
    name: 'Pulo do Mago',
    mode: '2d',
    desc: 'Plataforma em pixel art: corra, pule, pegue estrelas e chegue no portal.',
    async thumb (g, w, hh) {
      const cv = document.createElement('canvas')
      cv.width = 160
      cv.height = 94
      const p = cv.getContext('2d')
      const sky = p.createLinearGradient(0, 0, 0, 94)
      sky.addColorStop(0, '#0f0a26')
      sky.addColorStop(1, '#3d2a72')
      p.fillStyle = sky
      p.fillRect(0, 0, 160, 94)
      const px = (x, y, c) => {
        p.fillStyle = c
        p.fillRect(x, y, 1, 1)
      }
      for (const [x, y] of [[8, 6], [22, 15], [40, 4], [57, 19], [74, 8], [96, 3], [112, 17], [137, 30], [150, 6], [66, 27], [30, 29], [88, 22], [104, 9]]) px(x, y, y % 2 ? '#9fd0ff' : '#ffffff')
      const disc = (cx, cy, r, c) => {
        Array.from({ length: r * 2 + 1 }).forEach((a, j) => {
          Array.from({ length: r * 2 + 1 }).forEach((b, i) => {
            const dx = i - r
            const dy = j - r
            if (dx * dx + dy * dy <= r * r + r * 0.6) px(cx + dx, cy + dy, c)
          })
        })
      }
      disc(130, 17, 8, '#fff3c4')
      disc(127, 14, 2, '#f0dfa0')
      disc(133, 20, 1, '#f0dfa0')
      Array.from({ length: 160 }).forEach((a, x) => {
        const m = Math.round(56 + Math.sin(x * 0.07) * 6 + Math.sin(x * 0.19 + 1) * 3 - Math.abs(Math.sin(x * 0.035)) * 10)
        p.fillStyle = '#251b52'
        p.fillRect(x, m, 1, 94 - m)
        const k = Math.round(70 + Math.sin(x * 0.05 + 2) * 4 + Math.sin(x * 0.13) * 2)
        p.fillStyle = '#33266b'
        p.fillRect(x, k, 1, 94 - k)
      })
      const plat = (x, y, ww) => {
        p.fillStyle = '#5b4aa8'
        p.fillRect(x, y, ww, 8)
        p.fillStyle = '#463890'
        Array.from({ length: Math.ceil(ww / 6) }).forEach((a, i) => p.fillRect(x + i * 6 + (i % 2 ? 3 : 0), y + 4, 1, 4))
        p.fillRect(x, y + 4, ww, 1)
        p.fillStyle = '#5fd16a'
        p.fillRect(x, y - 1, ww, 2)
        p.fillStyle = '#9af08a'
        Array.from({ length: Math.ceil(ww / 4) }).forEach((a, i) => p.fillRect(x + i * 4 + 1, y - 2, 1, 1))
      }
      plat(0, 82, 58)
      plat(70, 66, 34)
      plat(116, 54, 44)
      const load = src => new Promise(res => {
        const im = new Image()
        im.onload = () => res(im)
        im.onerror = () => res(null)
        im.src = src
      })
      const [mg, st] = await Promise.all([load(ART.mago(true)), load(ART.estrela())])
      p.fillStyle = '#ffd23f'
      for (const [x, y, c] of [[30, 64, '#ffd23f'], [34, 60, '#ffe98a'], [37, 57, '#ffd23f'], [27, 69, '#c98a12']]) px(x, y, c)
      if (mg) p.drawImage(mg, 40, 40)
      if (st) {
        p.drawImage(st, 82, 50)
        p.drawImage(st, 96, 44)
        p.drawImage(st, 124, 36)
      }
      Array.from({ length: 23 }).forEach((a, j) => {
        Array.from({ length: 15 }).forEach((b, i) => {
          const dx = (i - 7) / 7
          const dy = (j - 11) / 11
          const r = dx * dx + dy * dy
          if (r <= 1 && r > 0.55) px(141 + i, 29 + j, r > 0.8 ? '#c86bff' : '#7ef3ff')
          else if (r <= 0.55 && (i + j) % 3 === 0) px(141 + i, 29 + j, '#2b6f8a')
        })
      })
      g.imageSmoothingEnabled = false
      g.drawImage(cv, 0, 0, w, hh)
      g.imageSmoothingEnabled = true
    },
    async build () {
      const P = R.newProject('Pulo do Mago', '2d')
      P.w = 640
      P.h = 360
      P.pixel = true
      P.globals.push({ name: 'estrelas', type: 'num', value: 0 })
      const mago = { id: R.uid('a'), type: 'image', name: 'mago', frames: [ART.mago(0), ART.mago(1)], fps: 6 }
      const estrela = { id: R.uid('a'), type: 'image', name: 'estrela', frames: [ART.estrela()], fps: 8 }
      const moeda = { id: R.uid('a'), type: 'audio', name: 'moeda', src: SFX.moeda() }
      const pulo = { id: R.uid('a'), type: 'audio', name: 'pulo', src: SFX.pulo() }
      const vit = { id: R.uid('a'), type: 'audio', name: 'fanfarra', src: SFX.vitoria() }
      P.assets.push(mago, estrela, moeda, pulo, vit)
      P.icon = mago.id
      const S = P.scenes[0]
      S.name = 'Fase 1'
      S.bg = '#1a1430'
      S.gravity = 1300
      const E = (name, o, c) => {
        const e = R.newEntity(name, '2d')
        Object.assign(e, o || {})
        Object.assign(e.c, c || {})
        S.ents.push(e)
        return e
      }
      const C = (t, o) => Object.assign(R.newComp(t), o || {})
      const cam = S.ents[0]
      cam.c.camera.follow = 'Mago'
      cam.c.camera.smooth = 0.12
      const plat = (n, x, y, w) => E('Plataforma ' + n, { x, y, tag: 'chao' }, { shape: C('shape', { kind: 'rect', w, h: 24, fill: '#4b3d80', stroke: '#7a66c2', line: 3, radius: 0 }), body: C('body', { kind: 'static' }) })
      plat(1, 0, 120, 420)
      plat(2, 300, 60, 140)
      plat(3, 480, 0, 120)
      plat(4, 680, -40, 140)
      plat(5, 900, 40, 200)
      plat(6, 1120, -30, 120)
      plat(7, 1320, 30, 220)
      const star = (x, y) => E('Estrela', { x, y, tag: 'estrela' }, {
        sprite: C('sprite', { img: estrela.id, w: 20, h: 20 }),
        body: C('body', { kind: 'trigger', gravity: false }),
        runas: graphOf([
          ['c', 'ev_collide', 40, 40, { tag: 'Mago' }],
          ['o', 'once', 250, 40],
          ['s', 'sound', 460, 40, { clip: moeda.id, vol: 0.6 }],
          ['g', 'gadd', 690, 40, { name: 'estrelas', v: 1 }],
          ['d', 'destroy', 920, 40]
        ], [['c', 'then', 'o', 'in'], ['o', 'then', 's', 'in'], ['s', 'then', 'g', 'in'], ['g', 'then', 'd', 'in']])
      })
      star(300, 20)
      star(480, -40)
      star(680, -80)
      star(860, 0)
      star(940, 0)
      star(1120, -70)
      E('Portal', { x: 1380, y: -10, tag: 'portal' }, {
        shape: C('shape', { kind: 'circle', w: 34, h: 54, fill: '#2a1640', stroke: '#b23cf0', line: 5 }),
        body: C('body', { kind: 'trigger', gravity: false }),
        runas: graphOf([
          ['t', 'ev_tick', 40, 40],
          ['r', 'rot', 260, 40, { rz: 2 }],
          ['c', 'ev_collide', 40, 220, { tag: 'Mago' }],
          ['go', 'goto', 260, 220, { scene: '' }]
        ], [['t', 'then', 'r', 'in'], ['c', 'then', 'go', 'in']])
      })
      E('Mago', { x: -120, y: 60 }, {
        sprite: C('sprite', { img: mago.id, w: 36, h: 48, play: false }),
        body: C('body', { kind: 'dyn', w: 26, h: 44 }),
        runas: graphOf([
          ['t', 'ev_tick', 40, 40],
          ['sq', 'seq', 250, 40],
          ['ax', 'axis', 40, 260],
          ['mul', 'm_mul', 250, 260, { b: 190 }],
          ['v', 'setvel', 480, 40, { axes: 'x' }],
          ['ne', 'cmp', 480, 330, { op: '≠', b: 0 }],
          ['lt', 'cmp', 720, 330, { op: '<', b: 0 }],
          ['if', 'if', 720, 40],
          ['fx', 'flipx', 940, 40],
          ['an', 'anim', 1160, 40, { play: true, fps: 8 }],
          ['an0', 'anim', 940, 220, { play: false, fps: 8 }],
          ['p', 'pos', 250, 560],
          ['fall', 'cmp', 480, 560, { op: '>', b: 420 }],
          ['if3', 'if', 720, 480],
          ['z0', 'gset', 940, 480, { name: 'estrelas', v: 0 }],
          ['rs', 'restart', 1160, 480],
          ['k', 'ev_key', 40, 720, { key: 'Space' }],
          ['g', 'ground', 250, 860],
          ['if2', 'if', 250, 720],
          ['j', 'setvel', 480, 720, { axes: 'y', vy: -480 }],
          ['s', 'sound', 720, 720, { clip: pulo.id, vol: 0.5 }]
        ], [
          ['t', 'then', 'sq', 'in'], ['sq', 'a', 'v', 'in'], ['ax', 'x', 'mul', 'a'], ['mul', 'r', 'v', 'vx'],
          ['v', 'then', 'if', 'in'], ['ax', 'x', 'ne', 'a'], ['ne', 'r', 'if', 'cond'], ['ax', 'x', 'lt', 'a'], ['lt', 'r', 'fx', 'v'],
          ['if', 'yes', 'fx', 'in'], ['fx', 'then', 'an', 'in'], ['if', 'no', 'an0', 'in'],
          ['sq', 'b', 'if3', 'in'], ['p', 'y', 'fall', 'a'], ['fall', 'r', 'if3', 'cond'], ['if3', 'yes', 'z0', 'in'], ['z0', 'then', 'rs', 'in'],
          ['k', 'then', 'if2', 'in'], ['g', 'r', 'if2', 'cond'], ['if2', 'yes', 'j', 'in'], ['j', 'then', 's', 'in']
        ])
      })
      E('Estrelas', { layer: 'ui', x: 16, y: 22 }, { text: C('text', { text: '★ {estrelas}', size: 22, color: '#ffd23f', line: 4, align: 'left', font: 'monospace' }) })
      E('Dica', { layer: 'ui', x: 320, y: 340 }, { text: C('text', { text: 'setas pra andar · espaço pra pular', size: 14, color: '#c7bfe6', line: 3, font: 'monospace' }) })
      const fim = R.newScene('Vitória', '2d')
      fim.bg = '#140d22'
      P.scenes.push(fim)
      const F = (name, o, c) => {
        const e = R.newEntity(name, '2d')
        Object.assign(e, o || {})
        Object.assign(e.c, c || {})
        fim.ents.push(e)
        return e
      }
      F('Mago feliz', { y: -70 }, { sprite: C('sprite', { img: mago.id, w: 54, h: 72, fps: 4 }), audio: C('audio', { clip: vit.id, volume: 0.7 }) })
      F('Venceu', { y: 30 }, { text: C('text', { text: 'Você chegou!', size: 40, color: '#ffd23f', line: 5, font: 'monospace' }) })
      F('Total', { y: 80 }, { text: C('text', { text: 'Estrelas: {estrelas} de 6', size: 20, color: '#ece8ff', font: 'monospace' }) })
      F('De novo', { layer: 'ui', x: 320, y: 300 }, {
        shape: C('shape', { kind: 'round', w: 180, h: 44, fill: '#6b3fd6', radius: 10, line: 3 }),
        text: C('text', { text: 'De novo', size: 20, font: 'monospace' }),
        runas: graphOf([['c', 'ev_click', 40, 40], ['a', 'gset', 260, 40, { name: 'estrelas', v: 0 }], ['go', 'goto', 480, 40, { scene: S.id }]], [['c', 'then', 'a', 'in'], ['a', 'then', 'go', 'in']])
      })
      S.ents.find(e => e.name === 'Portal').c.runas.nodes.find(n => n.id === 'go').p.scene = fim.id
      return P
    }
  }
]

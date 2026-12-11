const SOMLAB = {
  kinds: [['moeda', 'Moeda'], ['pulo', 'Pulo'], ['tiro', 'Tiro / laser'], ['explosao', 'Explosão'], ['dano', 'Dano'], ['poder', 'Power-up'], ['clique', 'Clique / menu'], ['passo', 'Passo']],
  ctx: null,
  src: null,
  base () {
    return { onda: 0, freq: 0.3, lim: 0, slide: 0, dslide: 0, duty: 0, dutyR: 0, vibF: 0, vibV: 0, ata: 0, sus: 0.3, soco: 0, dec: 0.4, arpM: 0, arpV: 0, rep: 0, faseO: 0, faseR: 0, lpf: 1, lpfR: 0, lpfS: 0, hpf: 0, hpfR: 0, vol: 0.5 }
  },
  gen (kind) {
    const f = x => Math.random() * x
    const r = n => Math.floor(Math.random() * (n + 1))
    const p = this.base()
    if (kind === 'moeda') {
      p.freq = 0.4 + f(0.5)
      p.sus = f(0.1)
      p.dec = 0.1 + f(0.4)
      p.soco = 0.3 + f(0.3)
      if (r(1)) {
        p.arpV = 0.5 + f(0.2)
        p.arpM = 0.2 + f(0.4)
      }
    } else if (kind === 'tiro') {
      p.onda = r(2)
      if (p.onda === 2 && r(1)) p.onda = r(1)
      p.freq = 0.5 + f(0.5)
      p.lim = Math.max(0.2, p.freq - 0.2 - f(0.6))
      p.slide = -0.15 - f(0.2)
      if (r(2) === 0) {
        p.freq = 0.3 + f(0.6)
        p.lim = f(0.1)
        p.slide = -0.35 - f(0.3)
      }
      if (r(1)) {
        p.duty = f(0.5)
        p.dutyR = f(0.2)
      } else {
        p.duty = 0.4 + f(0.5)
        p.dutyR = -f(0.7)
      }
      p.sus = 0.1 + f(0.2)
      p.dec = f(0.4)
      if (r(1)) p.soco = f(0.3)
      if (r(2) === 0) {
        p.faseO = f(0.2)
        p.faseR = -f(0.2)
      }
      if (r(1)) p.hpf = f(0.3)
    } else if (kind === 'explosao') {
      p.onda = 3
      if (r(1)) {
        p.freq = 0.1 + f(0.4)
        p.slide = -0.1 + f(0.4)
      } else {
        p.freq = 0.2 + f(0.7)
        p.slide = -0.2 - f(0.2)
      }
      p.freq *= p.freq
      if (r(4) === 0) p.slide = 0
      if (r(2) === 0) p.rep = 0.3 + f(0.5)
      p.sus = 0.1 + f(0.3)
      p.dec = f(0.5)
      if (r(1) === 0) {
        p.faseO = -0.3 + f(0.9)
        p.faseR = -f(0.3)
      }
      p.soco = 0.2 + f(0.6)
      if (r(1)) {
        p.vibF = f(0.7)
        p.vibV = f(0.6)
      }
      if (r(2) === 0) {
        p.arpV = 0.6 + f(0.3)
        p.arpM = 0.8 - f(1.6)
      }
    } else if (kind === 'poder') {
      if (r(1)) p.onda = 1
      else p.duty = f(0.6)
      p.freq = 0.2 + f(0.3)
      if (r(1)) {
        p.slide = 0.1 + f(0.4)
        p.rep = 0.4 + f(0.4)
      } else {
        p.slide = 0.05 + f(0.2)
        if (r(1)) {
          p.vibF = f(0.7)
          p.vibV = f(0.6)
        }
      }
      p.sus = f(0.4)
      p.dec = 0.1 + f(0.4)
    } else if (kind === 'dano') {
      p.onda = r(2)
      if (p.onda === 2) p.onda = 3
      if (p.onda === 0) p.duty = f(0.6)
      p.freq = 0.2 + f(0.6)
      p.slide = -0.3 - f(0.4)
      p.sus = f(0.1)
      p.dec = 0.1 + f(0.2)
      if (r(1)) p.hpf = f(0.3)
    } else if (kind === 'pulo') {
      p.duty = f(0.6)
      p.freq = 0.3 + f(0.3)
      p.slide = 0.1 + f(0.2)
      p.sus = 0.1 + f(0.3)
      p.dec = 0.1 + f(0.2)
      if (r(1)) p.hpf = f(0.3)
      if (r(1)) p.lpf = 1 - f(0.6)
    } else if (kind === 'clique') {
      p.onda = r(1)
      if (p.onda === 0) p.duty = f(0.6)
      p.freq = 0.2 + f(0.4)
      p.sus = 0.1 + f(0.1)
      p.dec = f(0.2)
      p.hpf = 0.1
    } else if (kind === 'passo') {
      p.onda = 3
      p.freq = 0.04 + f(0.08)
      p.sus = 0.04 + f(0.04)
      p.dec = 0.15 + f(0.1)
      p.soco = f(0.3)
      p.lpf = 0.25 + f(0.3)
      p.hpf = f(0.05)
    }
    return p
  },
  mutate (p) {
    const q = Object.assign({}, p)
    for (const k of Object.keys(q)) {
      if (k === 'onda' || k === 'vol') continue
      if (Math.random() < 0.5) q[k] = Math.max(k === 'slide' || k === 'dslide' || k === 'dutyR' || k === 'arpM' || k === 'faseO' || k === 'faseR' || k === 'lpfR' || k === 'hpfR' ? -1 : 0, Math.min(1, q[k] + (Math.random() - 0.5) * 0.1))
    }
    return q
  },
  synth (P, dur) {
    const p = Object.assign(this.base(), P)
    const k = Math.max(0.2, Number(dur) || 1)
    const out = []
    let fperiod = 0
    let fmax = 0
    let fslide = 0
    let fdslide = 0
    let duty = 0
    let dutyS = 0
    let arpMod = 0
    let arpT = 0
    let arpL = 0
    let repT = 0
    let repL = 0
    const reset = again => {
      fperiod = 100 / (p.freq * p.freq + 0.001)
      fmax = 100 / (p.lim * p.lim + 0.001)
      fslide = 1 - Math.pow(p.slide, 3) * 0.01
      fdslide = -Math.pow(p.dslide, 3) * 0.000001
      duty = 0.5 - p.duty * 0.5
      dutyS = -p.dutyR * 0.00005
      arpMod = p.arpM >= 0 ? 1 - p.arpM * p.arpM * 0.9 : 1 + p.arpM * p.arpM * 10
      arpT = 0
      arpL = p.arpV === 1 ? 0 : Math.floor(Math.pow(1 - p.arpV, 2) * 20000 + 32)
      if (!again) {
        repT = 0
        repL = p.rep === 0 ? 0 : Math.floor(Math.pow(1 - p.rep, 2) * 20000 + 32)
      }
    }
    reset(false)
    let fltp = 0
    let fltdp = 0
    let fltw = Math.pow(p.lpf, 3) * 0.1
    const fltwd = 1 + p.lpfR * 0.0001
    const fltdmp = Math.min(0.8, 5 / (1 + p.lpfS * p.lpfS * 20) * (0.01 + fltw))
    let fltphp = 0
    let flthp = p.hpf * p.hpf * 0.1
    const flthpd = 1 + p.hpfR * 0.0003
    let vibPh = 0
    const vibSp = p.vibV * p.vibV * 0.01
    const vibAmp = p.vibF * 0.5
    let envVol = 0
    let envSt = 0
    let envT = 0
    const envL = [Math.floor(p.ata * p.ata * 100000 * k), Math.floor(p.sus * p.sus * 100000 * k), Math.floor(p.dec * p.dec * 100000 * k)]
    let fphase = p.faseO * p.faseO * 1020 * (p.faseO < 0 ? -1 : 1)
    const fdphase = p.faseR * p.faseR * (p.faseR < 0 ? -1 : 1)
    let iphase = Math.abs(Math.floor(fphase))
    let ipp = 0
    const phb = new Float32Array(1024)
    const noise = new Float32Array(32).map(() => Math.random() * 2 - 1)
    let phase = 0
    let playing = true
    const maxN = 44100 * 6
    while (playing && out.length < maxN) {
      repT++
      if (repL !== 0 && repT >= repL) {
        repT = 0
        reset(true)
      }
      arpT++
      if (arpL !== 0 && arpT >= arpL) {
        arpL = 0
        fperiod *= arpMod
      }
      fslide += fdslide
      fperiod *= fslide
      if (fperiod > fmax) {
        fperiod = fmax
        if (p.lim > 0) playing = false
      }
      let rf = fperiod
      if (vibAmp > 0) {
        vibPh += vibSp
        rf = fperiod * (1 + Math.sin(vibPh) * vibAmp)
      }
      const period = Math.max(8, Math.floor(rf))
      duty = Math.max(0, Math.min(0.5, duty + dutyS))
      envT++
      if (envT > envL[envSt]) {
        envT = 0
        envSt++
        if (envSt === 3) playing = false
      }
      if (envSt === 0) envVol = envL[0] ? envT / envL[0] : 1
      else if (envSt === 1) envVol = 1 + (envL[1] ? 1 - envT / envL[1] : 0) * 2 * p.soco
      else if (envSt === 2) envVol = envL[2] ? 1 - envT / envL[2] : 0
      fphase += fdphase
      iphase = Math.min(1023, Math.abs(Math.floor(fphase)))
      if (flthpd !== 1) flthp = Math.max(0.00001, Math.min(0.1, flthp * flthpd))
      let ss = 0
      let si = 0
      while (si < 8) {
        phase++
        if (phase >= period) {
          phase %= period
          if (p.onda === 3) {
            let q = 0
            while (q < 32) {
              noise[q] = Math.random() * 2 - 1
              q++
            }
          }
        }
        const fp = phase / period
        let smp = 0
        if (p.onda === 0) smp = fp < duty ? 0.5 : -0.5
        else if (p.onda === 1) smp = 1 - fp * 2
        else if (p.onda === 2) smp = Math.sin(fp * 2 * Math.PI)
        else smp = noise[Math.floor(phase * 32 / period) % 32]
        const pp = fltp
        fltw = Math.max(0, Math.min(0.1, fltw * fltwd))
        if (p.lpf !== 1) {
          fltdp += (smp - fltp) * fltw
          fltdp -= fltdp * fltdmp
        } else {
          fltp = smp
          fltdp = 0
        }
        fltp += fltdp
        fltphp += fltp - pp
        fltphp -= fltphp * flthp
        smp = fltphp
        phb[ipp & 1023] = smp
        smp += phb[(ipp - iphase + 1024) & 1023]
        ipp = (ipp + 1) & 1023
        ss += smp * envVol
        si++
      }
      out.push(ss / 8 * (Math.exp(p.vol) - 1))
    }
    const res = Float32Array.from(out)
    let pk = 0
    for (const v of res) pk = Math.max(pk, Math.abs(v))
    if (pk > 0.9) {
      const g = 0.9 / pk
      let i = 0
      while (i < res.length) {
        res[i] *= g
        i++
      }
    }
    return res
  },
  wav (smp) {
    const n = smp.length
    const b = new DataView(new ArrayBuffer(44 + n * 2))
    const str = (o, t) => {
      let i = 0
      while (i < t.length) {
        b.setUint8(o + i, t.charCodeAt(i))
        i++
      }
    }
    str(0, 'RIFF')
    b.setUint32(4, 36 + n * 2, true)
    str(8, 'WAVE')
    str(12, 'fmt ')
    b.setUint32(16, 16, true)
    b.setUint16(20, 1, true)
    b.setUint16(22, 1, true)
    b.setUint32(24, 44100, true)
    b.setUint32(28, 88200, true)
    b.setUint16(32, 2, true)
    b.setUint16(34, 16, true)
    str(36, 'data')
    b.setUint32(40, n * 2, true)
    let i = 0
    while (i < n) {
      b.setInt16(44 + i * 2, Math.round(smp[i] * 32767), true)
      i++
    }
    const u8 = new Uint8Array(b.buffer)
    let s = ''
    i = 0
    while (i < u8.length) {
      s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768))
      i += 32768
    }
    return 'data:audio/wav;base64,' + btoa(s)
  },
  play (smp) {
    try {
      if (!this.ctx) this.ctx = new AudioContext()
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
      if (this.src) {
        try {
          this.src.stop()
        } catch (err) {
          this.src = null
        }
      }
      const buf = this.ctx.createBuffer(1, Math.max(1, smp.length), 44100)
      buf.copyToChannel(smp, 0)
      const s = this.ctx.createBufferSource()
      s.buffer = buf
      s.connect(this.ctx.destination)
      s.start()
      this.src = s
    } catch (err) {
      this.src = null
    }
  },
  draw (cv, smp) {
    const g = cv.getContext('2d')
    const w = cv.width
    const hh = cv.height
    g.clearRect(0, 0, w, hh)
    g.fillStyle = 'rgba(126, 243, 255, .08)'
    g.fillRect(0, 0, w, hh)
    g.strokeStyle = '#7ef3ff'
    g.lineWidth = 1
    g.beginPath()
    const n = smp.length || 1
    let x = 0
    while (x < w) {
      const a = Math.floor(x / w * n)
      const b = Math.max(a + 1, Math.floor((x + 1) / w * n))
      let lo = 0
      let hi = 0
      let i = a
      while (i < b && i < n) {
        lo = Math.min(lo, smp[i])
        hi = Math.max(hi, smp[i])
        i++
      }
      g.moveTo(x + 0.5, hh / 2 - hi * hh * 0.45)
      g.lineTo(x + 0.5, hh / 2 - lo * hh * 0.45 + 1)
      x++
    }
    g.stroke()
  },
  async open () {
    let kind = 'moeda'
    let p = this.gen(kind)
    let smp = null
    const cv = h('canvas', { width: 520, height: 90, class: 'sfx-wave' })
    const nome = h('input', { class: 'in', value: 'moeda', spellcheck: 'false' })
    const tom = h('input', { type: 'range', min: 0.02, max: 1, step: 0.01, value: p.freq })
    const dur = h('input', { type: 'range', min: 0.3, max: 3, step: 0.05, value: 1 })
    const vol = h('input', { type: 'range', min: 0.05, max: 1, step: 0.05, value: 0.5 })
    const info = h('span', { class: 'hint' })
    const render = () => {
      p.freq = Number(tom.value)
      p.vol = Number(vol.value)
      smp = this.synth(p, Number(dur.value))
      this.draw(cv, smp)
      info.textContent = `${(smp.length / 44100).toFixed(2)} s`
      this.play(smp)
    }
    const fresh = k => {
      kind = k
      p = this.gen(k)
      tom.value = p.freq
      nome.value = uniqueName(T(this.kinds.find(x => x[0] === k)[1]).toLowerCase().replace(/\s*\/.*$/, ''), ED.P.assets.map(a => a.name))
      for (const b of grid.children) b.classList.toggle('on', b.dataset.k === k)
      render()
    }
    const grid = h('div', { class: 'sfx-grid' }, this.kinds.map(([k, l]) => h('button', { class: 'bsm', 'data-k': k, onclick: () => fresh(k) }, T(l))))
    for (const el of [tom, dur, vol]) el.oninput = () => render()
    const corpo = h('div', { class: 'imp-mod sfx' },
      h('p', { class: 'hint' }, T('Escolha um tipo: cada clique inventa um som novo desse tipo. Gostou? Salve no projeto.')),
      grid,
      cv,
      h('div', { class: 'sfx-row' },
        h('button', { class: 'bsm', onclick: () => smp && this.play(smp) }, ic('play'), T('Ouvir')),
        h('button', { class: 'bsm', onclick: () => {
          p = this.mutate(p)
          render()
        } }, ic('sparkle'), T('Mudar um pouco')),
        h('button', { class: 'bsm', onclick: () => fresh(kind) }, ic('undo'), T('Outro desse tipo')),
        info),
      h('div', { class: 'f' }, h('label', null, T('Tom')), tom),
      h('div', { class: 'f' }, h('label', null, T('Duração')), dur),
      h('div', { class: 'f' }, h('label', null, T('Volume')), vol),
      h('div', { class: 'f' }, h('label', null, T('Nome')), nome))
    setTimeout(() => fresh(kind), 30)
    const ok = await modal({ title: T('Criar efeito sonoro'), body: corpo, wide: true, acts: [{ label: T('Fechar'), value: false }, { label: T('Salvar no projeto'), value: true, kind: 'pri' }] })
    if (!ok || !smp) return null
    const a = { id: R.uid('a'), type: 'audio', name: uniqueName(nome.value.trim() || 'som', ED.P.assets.map(x => x.name)), src: this.wav(smp) }
    await addAsset(a)
    toast(`${T('Som')} “${a.name}” ${T('salvo. No código:')} rune.tocar("${a.name}")`, 'ok', 5000)
    return a
  }
}

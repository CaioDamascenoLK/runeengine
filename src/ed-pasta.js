const PASTA_MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', bmp: 'image/bmp', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', m4a: 'audio/mp4', aac: 'audio/aac', flac: 'audio/flac', weba: 'audio/webm', ttf: 'font/ttf', otf: 'font/otf', woff: 'font/woff', woff2: 'font/woff2', glb: 'model/gltf-binary', obj: 'text/plain', js: 'text/javascript', json: 'application/json' }
const PASTA_MIME_EXTRA = { 'audio/x-wav': 'wav', 'audio/wave': 'wav', 'audio/vnd.wave': 'wav', 'audio/mp3': 'mp3', 'audio/x-m4a': 'm4a', 'audio/x-flac': 'flac', 'audio/webm': 'weba', 'application/x-font-ttf': 'ttf', 'application/x-font-truetype': 'ttf', 'font/sfnt': 'ttf', 'application/font-sfnt': 'ttf', 'application/x-font-otf': 'otf', 'application/font-woff': 'woff', 'application/font-woff2': 'woff2', 'image/x-icon': 'ico', 'image/vnd.microsoft.icon': 'ico' }
const PASTA_RESERVADOS = /^(con|prn|aux|nul|com\d|lpt\d)$/i

function pastaMime (nome) {
  const ext = String(nome).split('.').pop().toLowerCase()
  return PASTA_MIME[ext] || 'application/octet-stream'
}
function pastaRecurso (url) {
  if (typeof url !== 'string' || !url.startsWith('/rune/recurso?')) return null
  const q = new URLSearchParams(url.slice('/rune/recurso?'.length))
  return HOST.on && q.get('t') === HOST.token ? q.get('caminho') : null
}
function pastaExt (url, padrao) {
  const recurso = pastaRecurso(url)
  if (recurso) {
    const ext = recurso.split(/[\\/]/).pop().split('.')
    return ext.length > 1 ? ext.pop().toLowerCase() : padrao
  }
  const m = /^data:([^;,]+)/.exec(url || '')
  const mime = m ? m[1].toLowerCase() : ''
  return Object.keys(PASTA_MIME).find(k => PASTA_MIME[k] === mime) || PASTA_MIME_EXTRA[mime] || padrao
}
function pastaNome (s) {
  let n = String(s || 'sem nome').normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/\s*:\s*/g, ' - ').replace(/[\\/*?"<>|\u0000-\u001f]+/g, '_').replace(/\s+/g, ' ').trim().replace(/^[.\s]+|[.\s]+$/g, '')
  if (!n) n = 'sem nome'
  if (PASTA_RESERVADOS.test(n)) n += '_'
  return n.slice(0, 80)
}
async function pastaBlob (cont) {
  if (cont instanceof Blob) return cont
  if (typeof cont === 'string' && (cont.startsWith('data:') || pastaRecurso(cont))) {
    const r = await fetch(cont)
    if (!r.ok) throw new Error((await r.text()).trim())
    return r.blob()
  }
  return new Blob([cont], { type: 'text/plain;charset=utf-8' })
}

class PastaFS {
  constructor (dir, manifesto) {
    this.tipo = 'fs'
    this.dir = dir
    this.manifesto = manifesto
    this.nome = dir.name
    this.ultimo = new Map()
  }
  async sub (partes, criar) {
    let d = this.dir
    for (const p of partes) d = await d.getDirectoryHandle(p, { create: !!criar })
    return d
  }
  async ler (cam, modo) {
    const ps = cam.split('/')
    const nome = ps.pop()
    const d = await this.sub(ps, false)
    const f = await (await d.getFileHandle(nome)).getFile()
    if (modo === 'texto') return f.text()
    return readURL(new Blob([f], { type: pastaMime(nome) }))
  }
  async gravar (cam, cont) {
    const ps = cam.split('/')
    const nome = ps.pop()
    const d = await this.sub(ps, true)
    const w = await (await d.getFileHandle(nome, { create: true })).createWritable()
    await w.write(await pastaBlob(cont))
    await w.close()
  }
  async apagar (cam) {
    const ps = cam.split('/')
    const nome = ps.pop()
    const d = await this.sub(ps, false)
    await d.removeEntry(nome)
    while (ps.length) {
      const ultimo = ps.pop()
      try {
        await (await this.sub(ps, false)).removeEntry(ultimo)
      } catch (err) {
        return
      }
    }
  }
}

class PastaHost {
  constructor (manifestoCaminho) {
    const i = Math.max(manifestoCaminho.lastIndexOf('\\'), manifestoCaminho.lastIndexOf('/'))
    this.tipo = 'host'
    this.raiz = manifestoCaminho.slice(0, i)
    this.sep = manifestoCaminho[i] || '/'
    this.manifesto = manifestoCaminho.slice(i + 1)
    this.caminho = manifestoCaminho
    this.nome = this.raiz.split(/[\\/]/).pop()
    this.ultimo = new Map()
  }
  abs (cam) {
    if (cam === this.manifesto) return this.caminho
    const partes = cam.split('/')
    if (!['recursos', 'cenas', 'codigo'].includes(partes[0]) || partes.some(p => !p || p === '.' || p === '..' || /[\\:\u0000]/.test(p))) {
      throw new Error(T('Caminho inválido na pasta do projeto'))
    }
    return this.raiz + this.sep + partes.join(this.sep)
  }
  url (cam) {
    return '/rune/recurso?' + new URLSearchParams({ caminho: this.abs(cam), t: HOST.token })
  }
  async ler (cam, modo) {
    const u = modo === 'texto' ? '/rune/ler?caminho=' + encodeURIComponent(this.abs(cam)) : this.url(cam)
    const r = await hostFetch(u, { method: modo === 'texto' ? 'GET' : 'HEAD' })
    if (!r.ok) throw new Error(await r.text())
    return modo === 'texto' ? r.text() : u
  }
  async gravar (cam, cont) {
    await hostGravar(this.abs(cam), await pastaBlob(cont))
  }
  async apagar (cam) {
    const r = await hostFetch('/rune/apagar?caminho=' + encodeURIComponent(this.abs(cam)), { method: 'POST' })
    if (!r.ok) throw new Error(await r.text())
  }
}

const PASTA = {
  FORMATO: 'rune-pasta',
  ehPasta (P) {
    return !!P && P.format === this.FORMATO
  },
  montar (P) {
    const arqs = new Map()
    const usados = new Set()
    const reservar = (dir, nome, ext) => {
      const base = pastaNome(nome)
      let n = 1
      let p = dir + '/' + base + (ext ? '.' + ext : '')
      while (usados.has(p.toLowerCase())) {
        n++
        p = dir + '/' + base + ' ' + n + (ext ? '.' + ext : '')
      }
      usados.add(p.toLowerCase())
      return p
    }
    const fora = (p, cont, modo) => {
      arqs.set(p, cont)
      const r = { $arquivo: p }
      if (modo) r[modo] = true
      return r
    }
    const dados = v => typeof v === 'string' && (v.startsWith('data:') || pastaRecurso(v))
    const man = { format: this.FORMATO, formatoPasta: 1 }
    for (const k of Object.keys(P)) if (!['format', 'assets', 'scenes', 'modules'].includes(k) && k[0] !== '_') man[k] = P[k]
    man.assets = P.assets.map(a => {
      const c = Object.assign({}, a)
      if (a.type === 'image' && Array.isArray(a.frames)) {
        if (a.frames.length === 1) c.frames = a.frames.map(f => dados(f) ? fora(reservar('recursos/imagens', a.name, pastaExt(f, 'png')), f) : f)
        else if (a.frames.length > 1) {
          const dir = reservar('recursos/imagens', a.name, '')
          const dig = Math.max(2, String(a.frames.length).length)
          c.frames = a.frames.map((f, i) => dados(f) ? fora(dir + '/' + String(i + 1).padStart(dig, '0') + '.' + pastaExt(f, 'png'), f) : f)
        }
      } else if (a.type === 'audio' && dados(a.src)) c.src = fora(reservar('recursos/sons', a.name, pastaExt(a.src, 'bin')), a.src)
      else if (a.type === 'font') {
        if (dados(a.src)) c.src = fora(reservar('recursos/fontes', a.name, pastaExt(a.src, 'ttf')), a.src)
        if (a.pixel && dados(a.pixel.img)) c.pixel = Object.assign({}, a.pixel, { img: fora(reservar('recursos/fontes', a.name, pastaExt(a.pixel.img, 'png')), a.pixel.img) })
      } else if (a.type === 'model' && typeof a.src === 'string' && a.src) {
        if (dados(a.src)) c.src = fora(reservar('recursos/modelos', a.name, pastaExt(a.src, 'glb')), a.src)
        else if (a.fmt !== 'glb') c.src = fora(reservar('recursos/modelos', a.name, 'obj'), a.src, 'texto')
      } else if (a.type === 'componente' && typeof a.code === 'string') c.code = fora(reservar('codigo/componentes', a.name, 'js'), a.code, 'texto')
      return c
    })
    man.scenes = P.scenes.map(s => Object.assign({ nome: s.name }, fora(reservar('cenas', s.name, 'json'), JSON.stringify(s, strip, 2) + '\n', 'json')))
    man.modules = P.modules.map(m => Object.assign({}, m, { code: fora(reservar('codigo', m.name, 'js'), m.code || '', 'texto') }))
    return { man, arqs }
  },
  async abrirValor (bk, v, info) {
    if (Array.isArray(v)) return Promise.all(v.map(x => this.abrirValor(bk, x, info)))
    if (!v || typeof v !== 'object') return v
    if (typeof v.$arquivo === 'string') {
      try {
        const cont = await bk.ler(v.$arquivo, v.json || v.texto ? 'texto' : 'dados')
        info.ultimo.set(v.$arquivo, cont)
        info.lidos++
        if (info.prog) info.prog(info.lidos / Math.max(1, info.total))
        return v.json ? JSON.parse(cont) : cont
      } catch (err) {
        info.faltam.push(v.$arquivo)
        return v.json ? null : ''
      }
    }
    const ks = Object.keys(v)
    const vs = await Promise.all(ks.map(k => this.abrirValor(bk, v[k], info)))
    const o = {}
    ks.forEach((k, i) => {
      o[k] = vs[i]
    })
    return o
  },
  contar (v) {
    if (Array.isArray(v)) return v.reduce((n, x) => n + this.contar(x), 0)
    if (!v || typeof v !== 'object') return 0
    if (typeof v.$arquivo === 'string') return 1
    return Object.keys(v).reduce((n, k) => n + this.contar(v[k]), 0)
  },
  async carregar (bk, man, prog) {
    const info = { ultimo: new Map(), faltam: [], lidos: 0, total: this.contar(man), prog }
    const P = await this.abrirValor(bk, man, info)
    P.format = 'rune'
    delete P.formatoPasta
    P.scenes = (P.scenes || []).filter(s => s && typeof s === 'object' && Array.isArray(s.ents))
    P.assets = P.assets || []
    P.modules = P.modules || []
    bk.ultimo = info.ultimo
    return { P, faltam: info.faltam }
  },
  async salvar (bk, P, grande) {
    const { man, arqs } = this.montar(P)
    const mtxt = JSON.stringify(man, strip, 2) + '\n'
    const muda = Array.from(arqs).filter(([p, c]) => bk.ultimo.get(p) !== c && !(bk.tipo === 'host' && pastaRecurso(c) === bk.abs(p)))
    const b = grande && muda.length > 24 ? grande() : null
    try {
      const fontes = await Promise.all(muda.map(async ([p, c]) => [p, pastaRecurso(c) ? await pastaBlob(c) : c]))
      const r = await this.gravarTudo(bk, man, arqs, mtxt, fontes, b ? k => b.set(k) : null)
      if (bk.tipo === 'host') this.reapontar(bk, P, man)
      return r
    } finally {
      if (b) b.close()
    }
  },
  reapontar (bk, P, man) {
    const trocar = (velho, ref) => {
      if (!pastaRecurso(velho) || !ref || !ref.$arquivo) return velho
      const u = bk.url(ref.$arquivo)
      bk.ultimo.set(ref.$arquivo, u)
      return u
    }
    P.assets.forEach((a, i) => {
      const m = man.assets[i]
      if (a.frames && m.frames) a.frames = a.frames.map((f, j) => trocar(f, m.frames[j]))
      if (a.pixel && m.pixel) a.pixel.img = trocar(a.pixel.img, m.pixel.img)
      a.src = trocar(a.src, m.src)
      if (P === ED.P && a.type === 'audio') ED.A.audio[a.id] = a.src
    })
  },
  async gravarTudo (bk, man, arqs, mtxt, muda, prog) {
    let feitos = 0
    const fila = muda.slice()
    const trab = async () => {
      while (fila.length) {
        const [p, c] = fila.shift()
        await bk.gravar(p, c)
        feitos++
        if (prog) prog(feitos / (muda.length + 1))
      }
    }
    await Promise.all([trab(), trab(), trab(), trab()])
    if (bk.ultimo.get(bk.manifesto) !== mtxt || (bk.tipo === 'host' && muda.length)) await bk.gravar(bk.manifesto, mtxt)
    const velhos = Array.from(bk.ultimo.keys()).filter(p => p !== bk.manifesto && !arqs.has(p))
    for (const p of velhos) {
      try {
        await bk.apagar(p)
      } catch (err) {
        console.warn('Rune: não apagou', p, err)
      }
    }
    arqs.set(bk.manifesto, mtxt)
    bk.ultimo = arqs
    return { escritos: muda.length, apagados: velhos.length }
  },
  async listar (dir) {
    const l = []
    for await (const [n, hd] of dir.entries()) l.push({ n, hd })
    return l
  },
  async manifestoEm (dir) {
    for (const { n, hd } of await this.listar(dir)) {
      if (hd.kind !== 'file' || !/\.rune$/i.test(n)) continue
      try {
        const f = await hd.getFile()
        if (f.size > 8e6) continue
        const j = JSON.parse(await f.text())
        if (this.ehPasta(j)) return { nome: n, man: j }
      } catch (err) {
        continue
      }
    }
    return null
  },
  async escolherDestino (P) {
    const dir = await window.showDirectoryPicker({ id: 'rune-projeto', mode: 'readwrite', startIn: 'documents' })
    const tem = await this.listar(dir)
    const achado = await this.manifestoEm(dir)
    if (achado) {
      const ok = await ask(T('Substituir o projeto?'), `${T('A pasta')} “${dir.name}” ${T('já tem o projeto')} “${achado.man.name || achado.nome}”. ${T('Os arquivos dele vão ser trocados pelos deste projeto.')}`, T('Substituir'), true)
      if (!ok) return null
      const bk = new PastaFS(dir, achado.nome)
      const velhos = new Map()
      const junta = v => {
        if (Array.isArray(v)) v.forEach(junta)
        else if (v && typeof v === 'object') {
          if (typeof v.$arquivo === 'string') velhos.set(v.$arquivo, null)
          else Object.keys(v).forEach(k => junta(v[k]))
        }
      }
      junta(achado.man)
      bk.ultimo = velhos
      return bk
    }
    if (!tem.length) return new PastaFS(dir, pastaNome(P.name) + '.rune')
    const nomes = tem.map(x => x.n.toLowerCase())
    let sub = pastaNome(P.name)
    let n = 1
    while (nomes.includes(sub.toLowerCase())) {
      n++
      sub = pastaNome(P.name) + ' ' + n
    }
    const nova = await dir.getDirectoryHandle(sub, { create: true })
    return new PastaFS(nova, pastaNome(P.name) + '.rune')
  },
  async abrirPasta (dir) {
    const achado = await this.manifestoEm(dir)
    if (!achado) {
      const solto = (await this.listar(dir)).find(x => x.hd.kind === 'file' && /\.rune$/i.test(x.n))
      if (solto) return openProjectFile(await solto.hd.getFile(), solto.hd, true)
      toast(`${T('A pasta')} “${dir.name}” ${T('não tem projeto da Rune.')}`, 'err', 5000)
      return
    }
    await this.abrirCom(new PastaFS(dir, achado.nome), achado.man)
  },
  async abrirCom (bk, man) {
    const b = busy(T('Abrindo…'), `${T('Lendo a pasta')} “${bk.nome}”.`)
    let r
    try {
      r = await this.carregar(bk, man, k => b.set(k))
    } finally {
      b.close()
    }
    await openProject(r.P, { pasta: bk })
    if (r.faltam.length) {
      toast(`${T('Faltaram')} ${r.faltam.length} ${T('arquivos na pasta')}: ${r.faltam.slice(0, 3).join(', ')}${r.faltam.length > 3 ? '…' : ''}`, 'err', 8000)
      logC(T('Arquivos que faltaram na pasta do projeto') + ':\n' + r.faltam.join('\n'), 'erro')
    } else toast(`“${ED.P.name}” ${T('aberto da pasta')} “${bk.nome}”.`, 'ok')
  },
  async pedirPasta (handle, man) {
    if (!window.showDirectoryPicker) {
      toast(T('Esse projeto é uma pasta, e este navegador não abre pastas. Use o RuneEngine.exe ou o Chrome.'), 'err', 7000)
      return
    }
    const ok = await modal({ title: T('Projeto em pasta'), text: `“${man.name || handle.name}” ${T('guarda os recursos em arquivos ao lado do .rune. Escolha a pasta onde ele está pra Rune poder ler tudo.')}`, acts: [{ label: T('Cancelar'), value: false }, { label: T('Escolher a pasta'), value: true, kind: 'pri' }] })
    if (!ok) return
    try {
      const dir = await window.showDirectoryPicker({ id: 'rune-projeto', mode: 'readwrite', startIn: handle || 'documents' })
      await this.abrirPasta(dir)
    } catch (err) {
      if (err && err.name !== 'AbortError') toast(T('Não deu pra abrir') + ': ' + err.message, 'err', 5000)
    }
  },
  salvarAgora (bk) {
    return this.salvar(bk, ED.P, () => busy(T('Salvando…'), `${T('Gravando os arquivos na pasta')} “${bk.nome}”.`))
  }
}

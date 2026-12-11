const IMP_EXT = {
  image: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico', 'avif'],
  audio: ['mp3', 'ogg', 'oga', 'wav', 'm4a', 'aac', 'flac', 'opus', 'weba'],
  font: ['ttf', 'otf', 'woff', 'woff2'],
  data: ['json', 'txt', 'csv', 'xml', 'tsv', 'md'],
  model: ['obj']
}
const IMP_MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', bmp: 'image/bmp', ico: 'image/x-icon', avif: 'image/avif', mp3: 'audio/mpeg', ogg: 'audio/ogg', oga: 'audio/ogg', wav: 'audio/wav', m4a: 'audio/mp4', aac: 'audio/aac', flac: 'audio/flac', opus: 'audio/ogg', weba: 'audio/webm', ttf: 'font/ttf', otf: 'font/otf', woff: 'font/woff', woff2: 'font/woff2', json: 'application/json', txt: 'text/plain', csv: 'text/csv', xml: 'application/xml', tsv: 'text/tab-separated-values', md: 'text/markdown', css: 'text/css', js: 'text/javascript', obj: 'text/plain' }
const IMPORT = {
  ext (p) {
    const m = /\.([a-z0-9]+)$/i.exec(p)
    return m ? m[1].toLowerCase() : ''
  },
  kind (p) {
    const e = this.ext(p)
    for (const k of Object.keys(IMP_EXT)) if (IMP_EXT[k].includes(e)) return k
    return null
  },
  async start () {
    if (!await guardDirty()) return
    const pick = (dir, accept) => new Promise(res => {
      const inp = h('input', { type: 'file', multiple: true, accept: accept || '' })
      if (dir) inp.setAttribute('webkitdirectory', '')
      inp.onchange = () => res(Array.from(inp.files || []))
      inp.click()
    })
    const r = await modal({
      title: 'Importar projeto HTML',
      text: 'Traga um jogo ou app feito em HTML, CSS e JavaScript. Escolha a pasta do projeto (com o index.html, os .css, os .js, imagens e sons) ou um .zip com tudo dentro. A página vira a Interface global, o CSS vira o Estilo global e cada script vira um módulo.',
      acts: [{ label: 'Cancelar', value: null }, { label: 'Escolher um .zip ou arquivos', value: 'files' }, { label: 'Escolher a pasta', value: 'dir', kind: 'pri' }]
    })
    if (!r) return
    const files = await pick(r === 'dir', r === 'dir' ? '' : '.zip,.html,.htm,.css,.js,' + Object.values(IMP_EXT).flat().map(x => '.' + x).join(','))
    if (files.length) await this.fromFiles(files)
  },
  async fromFiles (files) {
    const b = busy('Importando…', 'Lendo os arquivos do projeto.')
    try {
      const map = new Map()
      for (const f of files) {
        if (/\.zip$/i.test(f.name) && files.length === 1) {
          for (const [p, bytes] of await this.unzip(f)) map.set(p, bytes)
        } else map.set((f.webkitRelativePath || f.name).replace(/\\/g, '/'), f)
      }
      b.set(0.3)
      const res = await this.build(map)
      b.close()
      await openProject(res.P, { dirty: true })
      this.report(res)
    } catch (err) {
      b.close()
      toast('Não deu pra importar: ' + err.message, 'err', 7000)
    }
  },
  async unzip (file) {
    const buf = new Uint8Array(await file.arrayBuffer())
    const dv = new DataView(buf.buffer)
    let e = buf.length - 22
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--
    if (e < 0) throw new Error('esse .zip está estragado')
    const count = dv.getUint16(e + 10, true)
    let off = dv.getUint32(e + 16, true)
    const out = new Map()
    const dec = new TextDecoder()
    let k = 0
    while (k < count) {
      k++
      if (dv.getUint32(off, true) !== 0x02014b50) break
      const method = dv.getUint16(off + 10, true)
      const csize = dv.getUint32(off + 20, true)
      const nlen = dv.getUint16(off + 28, true)
      const xlen = dv.getUint16(off + 30, true)
      const clen = dv.getUint16(off + 32, true)
      const loc = dv.getUint32(off + 42, true)
      const name = dec.decode(buf.subarray(off + 46, off + 46 + nlen))
      off += 46 + nlen + xlen + clen
      if (name.endsWith('/')) continue
      const ln = dv.getUint16(loc + 26, true)
      const lx = dv.getUint16(loc + 28, true)
      const data = buf.subarray(loc + 30 + ln + lx, loc + 30 + ln + lx + csize)
      let bytes = data
      if (method === 8) bytes = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())
      else if (method !== 0) continue
      out.set(name.replace(/\\/g, '/'), bytes)
    }
    return out
  },
  async text (v) {
    if (v instanceof Uint8Array) return new TextDecoder().decode(v)
    return await v.text()
  },
  async dataURL (v, p) {
    const mime = IMP_MIME[this.ext(p)] || 'application/octet-stream'
    const blob = v instanceof Uint8Array ? new Blob([v], { type: mime }) : new Blob([await v.arrayBuffer()], { type: mime })
    return await new Promise((res, rej) => {
      const r = new FileReader()
      r.onload = () => res(r.result)
      r.onerror = () => rej(r.error)
      r.readAsDataURL(blob)
    })
  },
  rel (base, p) {
    return R.normPath((base ? base + '/' : '') + p)
  },
  dir (p) {
    const i = p.lastIndexOf('/')
    return i < 0 ? '' : p.slice(0, i)
  },
  sel (s) {
    return s.replace(/(^|[\s,>+~(])(:root|html|body)(?=[\s,.#:[>+~{)]|$)/gi, (m, a, b) => a + (/body/i.test(b) ? '.rune-body' : '.rune-page'))
  },
  units (s) {
    return s.replace(/(?<![\w+/=.$])(\d*\.?\d+)(vw|vh|vmin|vmax)\b/g, (m, n, u) => n + 'cq' + u.slice(1))
  },
  inline (v) {
    return R.inlineFix(v)
  },
  at (pre) {
    return pre.replace(/@media\s+(?:(?:only\s+)?screen\s+and\s+)?(\((?:max|min)-(?:width|height)\s*:[^)]*\)(?:\s*and\s*\((?:max|min)-(?:width|height)\s*:[^)]*\))*)\s*$/i, '@container $1 ')
  },
  css (src) {
    const s = src.replace(/\/\*[\s\S]*?\*\//g, '')
    let out = ''
    let i = 0
    let guard = 0
    while (i < s.length && guard < 200000) {
      guard++
      const j = s.indexOf('{', i)
      const k = s.indexOf('}', i)
      if (j < 0 && k < 0) {
        out += s.slice(i)
        break
      }
      if (j >= 0 && (k < 0 || j < k)) {
        const pre = s.slice(i, j)
        const semi = pre.lastIndexOf(';')
        const head = semi >= 0 ? pre.slice(0, semi + 1) : ''
        const tail = semi >= 0 ? pre.slice(semi + 1) : pre
        out += head + (tail.trim().startsWith('@') ? this.at(tail) : this.sel(tail)) + '{'
        i = j + 1
      } else {
        out += s.slice(i, k + 1)
        i = k + 1
      }
    }
    return this.units(out)
  },
  async urls (css, base, files, ctx) {
    const parts = []
    let last = 0
    const re = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g
    let m = re.exec(css)
    while (m) {
      parts.push(css.slice(last, m.index))
      const u = m[2].trim()
      if (/^(data:|https?:|\/\/|#|%23)/i.test(u)) parts.push(m[0])
      else {
        const p = this.rel(base, u)
        const f = files.get(p)
        if (f) {
          ctx.used.add(p)
          parts.push(`url("${await this.dataURL(f, p)}")`)
        } else {
          ctx.warn.add(`Não achei o arquivo ${u}, usado no CSS.`)
          parts.push(m[0])
        }
      }
      last = m.index + m[0].length
      m = re.exec(css)
    }
    parts.push(css.slice(last))
    return parts.join('')
  },
  async fontFaces (css, base, files, ctx) {
    const out = []
    let rest = css
    const re = /@font-face\s*\{([^}]*)\}/gi
    let m = re.exec(css)
    while (m) {
      const body = m[1]
      const fam = (/font-family\s*:\s*(['"]?)([^;'"]+)\1/i.exec(body) || [])[2]
      const src = /url\(\s*(['"]?)([^'")]+)\1\s*\)/i.exec(body)
      const weight = (/font-weight\s*:\s*([^;]+)/i.exec(body) || [])[1]
      const style = (/font-style\s*:\s*([^;]+)/i.exec(body) || [])[1]
      if (fam && src) {
        const u = src[2].trim()
        let url = null
        if (/^(data:|https?:)/i.test(u)) url = u
        else {
          const p = this.rel(base, u)
          const f = files.get(p)
          if (f) {
            ctx.used.add(p)
            url = await this.dataURL(f, p)
          }
        }
        if (url) out.push({ id: R.uid('a'), type: 'font', name: fam.trim(), family: fam.trim(), weight: (weight || 'normal').trim(), style: (style || 'normal').trim(), src: url })
        else ctx.warn.add(`A fonte “${fam}” aponta pra um arquivo que não veio junto.`)
      }
      m = re.exec(css)
    }
    rest = rest.replace(re, '')
    return { css: rest, fonts: out }
  },
  async build (files) {
    const paths = Array.from(files.keys())
    const htmls = paths.filter(p => /\.html?$/i.test(p))
    if (!htmls.length) throw new Error('não veio nenhum arquivo .html')
    const main = htmls.sort((a, b) => (/(^|\/)index\.html?$/i.test(b) ? 1 : 0) - (/(^|\/)index\.html?$/i.test(a) ? 1 : 0) || a.split('/').length - b.split('/').length)[0]
    const base = this.dir(main)
    const norm = new Map()
    for (const [p, v] of files) norm.set(R.normPath(p), v)
    const ctx = { warn: new Set(), used: new Set() }
    if (htmls.length > 1) ctx.warn.add(`O projeto tem ${htmls.length} páginas HTML. Só “${main}” foi importada.`)
    const doc = new DOMParser().parseFromString(await this.text(files.get(main)), 'text/html')
    const name = (doc.title || main.split('/').pop().replace(/\.html?$/i, '') || 'Projeto importado').trim().slice(0, 60)
    const css = []
    const mods = []
    const libs = []
    const fonts = []
    const webfonts = []
    let nScript = 0
    for (const el of doc.querySelectorAll('link[rel~="stylesheet"][href], style, script')) {
      if (el.tagName === 'LINK') {
        const href = el.getAttribute('href')
        if (/^(https?:)?\/\//i.test(href)) {
          if (/fonts\.googleapis\.com|fonts\.bunny\.net|use\.typekit/i.test(href)) webfonts.push(href)
          else {
            try {
              const r = await fetch(href)
              if (!r.ok) throw new Error(String(r.status))
              css.push({ base: '', text: await r.text() })
            } catch (err) {
              ctx.warn.add(`Não deu pra baixar o CSS externo ${href}.`)
            }
          }
        } else {
          const p = this.rel(base, href)
          const f = norm.get(p)
          if (f) {
            ctx.used.add(p)
            css.push({ base: this.dir(p), text: await this.text(f) })
          } else ctx.warn.add(`Não achei o CSS ${href}.`)
        }
      } else if (el.tagName === 'STYLE') css.push({ base, text: el.textContent })
      else {
        const type = (el.getAttribute('type') || '').trim().toLowerCase()
        if (type && !/^(text|application)\/(javascript|ecmascript)$/.test(type)) {
          if (type === 'module') ctx.warn.add('Scripts com type="module" (import/export) não foram importados.')
          continue
        }
        const src = el.getAttribute('src')
        if (src && /^(https?:)?\/\//i.test(src)) libs.push(src.startsWith('//') ? 'https:' + src : src)
        else if (src) {
          const p = this.rel(base, src)
          const f = norm.get(p)
          if (f) {
            ctx.used.add(p)
            mods.push({ id: R.uid('m'), name: p.split('/').pop().replace(/\.m?js$/i, ''), code: await this.text(f) })
          } else ctx.warn.add(`Não achei o script ${src}.`)
        } else if (el.textContent.trim()) {
          nScript++
          mods.push({ id: R.uid('m'), name: 'Script ' + nScript, code: el.textContent })
        }
        el.remove()
      }
    }
    let cssAll = ''
    const folhas = []
    const nomes = []
    for (const c of css) {
      const ff = await this.fontFaces(c.text, c.base, norm, ctx)
      fonts.push(...ff.fonts)
      for (const p of this.cssParts(ff.css)) {
        const conv = await this.urls(this.css(p.text), c.base, norm, ctx) + '\n'
        if (!conv.trim()) continue
        const prev = folhas[folhas.length - 1]
        if (!p.name && !folhas.length) cssAll += conv
        else if (prev && (!p.name || prev.css.split('\n').length < 8)) prev.css += conv
        else {
          const nm = uniqueName(p.name.charAt(0).toUpperCase() + p.name.slice(1).toLowerCase(), nomes)
          nomes.push(nm)
          folhas.push({ id: R.uid('k'), name: nm, css: conv })
        }
      }
    }
    const body = doc.body
    for (const el of body.querySelectorAll('[src], [poster], [srcset], [style], source, image, use')) {
      for (const a of ['src', 'poster', 'href', 'xlink:href']) {
        const v = el.getAttribute(a)
        if (!v || /^(data:|https?:|\/\/|#|javascript:|mailto:)/i.test(v)) continue
        if (a === 'href' && el.tagName === 'A') continue
        const p = this.rel(base, v)
        const f = norm.get(p)
        if (f && el.tagName !== 'SCRIPT') {
          ctx.used.add(p)
          el.setAttribute(a, await this.dataURL(f, p))
        }
      }
      const st = el.getAttribute('style')
      if (st) el.setAttribute('style', await this.urls(this.units(st), base, norm, ctx))
    }
    for (const el of body.querySelectorAll('*')) {
      for (const a of Array.from(el.attributes)) {
        if (/^on/i.test(a.name) && /location|close\(/.test(a.value)) el.setAttribute(a.name, this.inline(a.value))
      }
    }
    for (const m of mods) m.code = this.units(m.code)
    const onload = body.getAttribute('onload')
    if (onload) mods.push({ id: R.uid('m'), name: 'Ao carregar', code: `window.addEventListener('load', () => {\n${onload}\n})\n` })
    const cls = (body.getAttribute('class') || '').replace(/"/g, '')
    const bst = (body.getAttribute('style') || '').replace(/"/g, '&quot;')
    const P = R.newProject(name, '2d')
    P.id = (name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pagina') + '-' + R.uid('').slice(-4)
    P.responsivo = true
    P.compat = true
    P.html = `<div class="rune-page"><div class="rune-body${cls ? ' ' + cls : ''}"${bst ? ` style="${await this.urls(this.units(bst), base, norm, ctx)}"` : ''}>\n${body.innerHTML.trim()}\n</div></div>\n`
    P.css = `.rune-page { position: absolute; inset: 0; overflow: auto; background: #fff; color: #000; color-scheme: light; font: 16px/normal "Times New Roman", serif; -webkit-user-select: text; user-select: text }\n.rune-body { display: block; margin: 8px }\n` + cssAll
    P.modules = mods
    P.estilos = folhas
    this.destrinchar(P)
    P.libs = libs
    P.webfonts = webfonts.join(' ')
    P.arquivos = {}
    const sc = P.scenes[0]
    sc.name = 'Página'
    sc.bg = '#ffffff'
    sc.ents = []
    P.assets = fonts.slice()
    let nAssets = 0
    for (const [p, v] of norm) {
      if (base && !p.startsWith(base + '/')) continue
      const k = this.kind(p)
      if (!k || ctx.used.has(p) && k !== 'audio' && k !== 'data') continue
      const relp = base ? p.slice(base.length + 1) : p
      const id = R.uid('a')
      const nm = relp.split('/').pop().replace(/\.[^.]+$/, '')
      const url = await this.dataURL(v, p)
      if (k === 'image') P.assets.push({ id, type: 'image', name: nm, frames: [url], fps: 8 })
      else if (k === 'audio') P.assets.push({ id, type: 'audio', name: nm, src: url })
      else if (k === 'font') P.assets.push({ id, type: 'font', name: nm, src: url })
      else if (k === 'model') P.assets.push({ id, type: 'model', name: nm, src: await this.text(v) })
      else P.assets.push({ id, type: 'data', name: nm, src: url })
      P.arquivos[relp] = id
      nAssets++
    }
    return { P, warn: Array.from(ctx.warn), mods: P.modules.length, folhas: P.estilos.length, libs: libs.length, assets: nAssets, fonts: fonts.length, main }
  },
  topComments (code) {
    const marks = []
    const n = code.length
    const tpl = []
    let i = 0
    let depth = 0
    let prev = ''
    let word = ''
    let col0 = true
    const reStart = '(,=:[!&|?{};+-*%<>~^'
    const reWords = ['return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'throw', 'new', 'else', 'do', 'instanceof', 'yield', 'await']
    const str = q => {
      i++
      while (i < n && code[i] !== q) {
        if (code[i] === '\\') i++
        if (code[i] === '\n' && q !== '`') break
        i++
      }
      i++
    }
    const tplText = () => {
      while (i < n) {
        if (code[i] === '\\') i += 2
        else if (code[i] === '`') {
          i++
          return
        } else if (code[i] === '$' && code[i + 1] === '{') {
          tpl.push(depth)
          depth++
          i += 2
          return
        } else i++
      }
    }
    while (i < n) {
      const ch = code[i]
      const nx = code[i + 1]
      if (ch === '\n') {
        col0 = true
        i++
      } else if (ch === ' ' || ch === '\t' || ch === '\r') {
        col0 = false
        i++
      } else if (ch === '/' && nx === '/') {
        const e = code.indexOf('\n', i)
        const end = e < 0 ? n : e
        if (col0 && depth === 0 && !tpl.length) marks.push([i, code.slice(i + 2, end).trim(), end])
        i = end
      } else if (ch === '/' && nx === '*') {
        const e = code.indexOf('*/', i + 2)
        i = e < 0 ? n : e + 2
        col0 = false
      } else {
        col0 = false
        if (ch === '"' || ch === "'") {
          str(ch)
          prev = '"'
          word = ''
        } else if (ch === '`') {
          i++
          tplText()
          prev = '"'
          word = ''
        } else if (ch === '/' && (prev === '' || reStart.includes(prev) || reWords.includes(word))) {
          i++
          let cls = false
          while (i < n && code[i] !== '\n' && (cls || code[i] !== '/')) {
            if (code[i] === '\\') i++
            else if (code[i] === '[') cls = true
            else if (code[i] === ']') cls = false
            i++
          }
          i++
          while (i < n && /[a-z]/i.test(code[i])) i++
          prev = '"'
          word = ''
        } else if (/[A-Za-z0-9_$]/.test(ch)) {
          let j = i
          while (j < n && /[A-Za-z0-9_$]/.test(code[j])) j++
          word = code.slice(i, j)
          prev = 'a'
          i = j
        } else {
          if (ch === '{' || ch === '(' || ch === '[') depth++
          else if (ch === ')' || ch === ']') depth--
          else if (ch === '}') {
            depth--
            if (tpl.length && tpl[tpl.length - 1] === depth) {
              tpl.pop()
              i++
              tplText()
              prev = '"'
              word = ''
              continue
            }
          }
          prev = ch
          word = ''
          i++
        }
      }
      if (depth < 0) return null
    }
    return depth === 0 && !tpl.length ? marks : null
  },
  sections (marks) {
    const decor = /^[═=─\-#*~_+]{4,}$/
    const titled = /^[═=─\-#*~_+]{2,}\s*(.+?)\s*[═=─\-#*~_+]{2,}$/
    const clean = t => t.replace(/^[═=─\-#*~_+\s]+|[═=─\-#*~_+\s]+$/g, '').split(/\s+[—–]\s+|\s+-\s+/)[0].trim().slice(0, 44)
    const out = []
    let k = 0
    while (k < marks.length) {
      const [off, text, end] = marks[k]
      if (decor.test(text)) {
        let j = k + 1
        let title = ''
        let last = end
        while (j < marks.length && marks[j][0] - last <= 2 && !decor.test(marks[j][1])) {
          if (!title && marks[j][1]) title = marks[j][1]
          last = marks[j][2]
          j++
        }
        if (title && j < marks.length && marks[j][0] - last <= 2 && decor.test(marks[j][1])) {
          out.push([off, clean(title)])
          k = j + 1
          continue
        }
      } else {
        const m = titled.exec(text)
        if (m && clean(m[1])) out.push([off, clean(m[1])])
      }
      k++
    }
    return out
  },
  splitJS (m) {
    const code = String(m.code || '')
    if (code.split('\n').length < 300) return [m]
    const marks = this.topComments(code)
    if (!marks) return [m]
    const secs = this.sections(marks)
    if (secs.length < 2) return [m]
    const parts = []
    if (code.slice(0, secs[0][0]).trim()) parts.push([m.name + ' · início', code.slice(0, secs[0][0])])
    secs.forEach(([off, name], k) => parts.push([name, code.slice(off, k + 1 < secs.length ? secs[k + 1][0] : code.length)]))
    const merged = []
    for (const p of parts) {
      const prev = merged[merged.length - 1]
      if (prev && prev[1].split('\n').length < 14) {
        prev[1] += p[1]
        if (/início$/.test(prev[0])) prev[0] = p[0]
      } else merged.push(p.slice())
    }
    let ok = true
    try {
      Function('')
    } catch (err) {
      ok = false
    }
    if (!ok) return [m]
    const good = []
    for (const p of merged) {
      const prev = good[good.length - 1]
      if (prev && prev.bad) {
        prev[1] += p[1]
        prev.bad = false
      } else good.push(p)
      const cur = good[good.length - 1]
      try {
        Function(cur[1])
      } catch (err) {
        cur.bad = true
      }
    }
    if (good.length < 2 || good.some(p => p.bad)) return [m]
    const names = []
    return good.map(([name, c]) => {
      const nm = uniqueName(name.charAt(0).toUpperCase() + name.slice(1).toLowerCase(), names)
      names.push(nm)
      return { id: R.uid('m'), name: nm, code: c.replace(/^\n+/, '') }
    })
  },
  cssParts (css) {
    const n = css.length
    const marks = []
    let i = 0
    let depth = 0
    while (i < n) {
      const ch = css[i]
      if (ch === '/' && css[i + 1] === '*') {
        const e = css.indexOf('*/', i + 2)
        const end = e < 0 ? n : e + 2
        if (depth === 0) marks.push([i, css.slice(i + 2, end - 2)])
        i = end
      } else if (ch === '"' || ch === "'") {
        i++
        while (i < n && css[i] !== ch && css[i] !== '\n') {
          if (css[i] === '\\') i++
          i++
        }
        i++
      } else {
        if (ch === '{') depth++
        else if (ch === '}') depth = Math.max(0, depth - 1)
        i++
      }
    }
    const secs = []
    for (const [off, text] of marks) {
      if (!/[═=─\-#*~_+]{6,}/.test(text)) continue
      const line = text.split('\n').map(l => l.replace(/^[═=─\-#*~_+\s]+|[═=─\-#*~_+\s]+$/g, '')).find(l => l)
      if (line) secs.push([off, line.split(/\s+[—–]\s+|\s+-\s+/)[0].trim().slice(0, 44)])
    }
    if (secs.length < 2) return [{ name: '', text: css }]
    const lineStart = off => css.lastIndexOf('\n', off) + 1
    const out = [{ name: '', text: css.slice(0, lineStart(secs[0][0])) }]
    secs.forEach(([off, name], k) => out.push({ name, text: css.slice(lineStart(off), k + 1 < secs.length ? lineStart(secs[k + 1][0]) : n) }))
    return out
  },
  destrinchar (P) {
    const mods = []
    for (const m of P.modules) mods.push(...this.splitJS(m))
    P.modules = mods
  },
  report (r) {
    const li = []
    li.push(`A página “${r.main}” virou a Interface global.`)
    li.push(r.mods > 6 ? `O código virou ${r.mods} módulos, um pra cada seção (aba Código).` : `${r.mods} script${r.mods === 1 ? '' : 's'} virou${r.mods === 1 ? '' : 'aram'} módulo${r.mods === 1 ? '' : 's'}.`)
    if (r.folhas) li.push(`O CSS virou ${r.folhas} folhas de estilo, separadas por seção.`)
    li.push('Na aba Interface dá pra clicar em cada tela e elemento e mudar texto, cor, tamanho e posição.')
    if (r.assets) li.push(`${r.assets} arquivo${r.assets === 1 ? '' : 's'} (imagens, sons, dados) entrou${r.assets === 1 ? '' : 'aram'} nos Recursos.`)
    if (r.fonts) li.push(`${r.fonts} fonte${r.fonts === 1 ? '' : 's'} do CSS.`)
    if (r.libs) li.push(`${r.libs} biblioteca${r.libs === 1 ? '' : 's'} externa${r.libs === 1 ? '' : 's'} (CDN) carrega${r.libs === 1 ? '' : 'm'} ao jogar, com internet.`)
    const box = h('div', { style: { display: 'grid', gap: '6px', textAlign: 'left' } })
    for (const t of li) box.append(h('div', null, '✓ ' + t))
    for (const t of r.warn) box.append(h('div', { style: { color: 'var(--warn)' } }, '! ' + t))
    box.append(h('div', { style: { color: 'var(--dim)', marginTop: '6px' } }, 'Aperte F5 pra jogar. O modo compatível faz document, window, localStorage, fetch e Audio funcionarem dentro da Rune.'))
    modal({ title: 'Projeto importado', body: box, acts: [{ label: 'Beleza', value: 'ok', kind: 'pri' }] })
  }
}

const fileSafe = s => (String(s || 'Jogo').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'Jogo').slice(0, 60)
const utf8 = s => new TextEncoder().encode(s)
function b64Bytes (s) {
  const bin = atob(s)
  const out = new Uint8Array(bin.length)
  let i = 0
  while (i < bin.length) {
    out[i] = bin.charCodeAt(i)
    i++
  }
  return out
}
async function gunzip (bytes) {
  const ds = new DecompressionStream('gzip')
  const st = new Blob([bytes]).stream().pipeThrough(ds)
  return new Uint8Array(await new Response(st).arrayBuffer())
}
let CRC_T = null
function crc32 (buf) {
  if (!CRC_T) {
    CRC_T = new Uint32Array(256)
    let n = 0
    while (n < 256) {
      let c = n
      let k = 0
      while (k < 8) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
        k++
      }
      CRC_T[n] = c >>> 0
      n++
    }
  }
  let c = 0xffffffff
  let i = 0
  while (i < buf.length) {
    c = CRC_T[(c ^ buf[i]) & 255] ^ (c >>> 8)
    i++
  }
  return (c ^ 0xffffffff) >>> 0
}
function makeZip (files) {
  const now = new Date()
  const dtime = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2)
  const ddate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()
  const parts = []
  const central = []
  let off = 0
  for (const [name, data] of files) {
    const nb = utf8(name)
    const crc = crc32(data)
    const lh = new DataView(new ArrayBuffer(30))
    lh.setUint32(0, 0x04034b50, true)
    lh.setUint16(4, 20, true)
    lh.setUint16(6, 0x0800, true)
    lh.setUint16(8, 0, true)
    lh.setUint16(10, dtime, true)
    lh.setUint16(12, ddate, true)
    lh.setUint32(14, crc, true)
    lh.setUint32(18, data.length, true)
    lh.setUint32(22, data.length, true)
    lh.setUint16(26, nb.length, true)
    lh.setUint16(28, 0, true)
    parts.push(new Uint8Array(lh.buffer), nb, data)
    const ch = new DataView(new ArrayBuffer(46))
    ch.setUint32(0, 0x02014b50, true)
    ch.setUint16(4, 20, true)
    ch.setUint16(6, 20, true)
    ch.setUint16(8, 0x0800, true)
    ch.setUint16(10, 0, true)
    ch.setUint16(12, dtime, true)
    ch.setUint16(14, ddate, true)
    ch.setUint32(16, crc, true)
    ch.setUint32(20, data.length, true)
    ch.setUint32(24, data.length, true)
    ch.setUint16(28, nb.length, true)
    ch.setUint32(42, off, true)
    central.push(new Uint8Array(ch.buffer), nb)
    off += 30 + nb.length + data.length
  }
  const cdSize = central.reduce((s, p) => s + p.length, 0)
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true)
  end.setUint16(8, files.length, true)
  end.setUint16(10, files.length, true)
  end.setUint32(12, cdSize, true)
  end.setUint32(16, off, true)
  const all = parts.concat(central, [new Uint8Array(end.buffer)])
  const total = all.reduce((s, p) => s + p.length, 0)
  const out = new Uint8Array(total)
  let p = 0
  for (const a of all) {
    out.set(a, p)
    p += a.length
  }
  return out
}

async function saveBlob (name, blob, desc, ext, mime) {
  if (HOST.on) {
    try {
      const caminho = await hostDialogo({ tipo: 'salvar', titulo: T('Salvar como'), nome: name, extensao: ext, filtros: [{ nome: T(desc), ext: [ext] }] })
      if (caminho === '') return null
      if (caminho !== null) {
        await hostGravar(caminho, blob)
        return { disk: caminho }
      }
    } catch (err) {
      toast(T('Não deu pra salvar') + ': ' + err.message, 'err', 6000)
      return null
    }
  }
  if (window.showSaveFilePicker && !ED.noPicker) {
    try {
      const hd = await window.showSaveFilePicker({ suggestedName: name, types: [{ description: desc, accept: { [mime]: [ext] } }] })
      const w = await hd.createWritable()
      await w.write(blob)
      await w.close()
      return hd
    } catch (err) {
      if (err && err.name === 'AbortError') return null
      if (err && err.name === 'SecurityError') ED.noPicker = true
    }
  }
  const url = URL.createObjectURL(blob)
  const a = h('a', { href: url, download: name, style: { display: 'none' } })
  document.body.append(a)
  a.click()
  setTimeout(() => {
    URL.revokeObjectURL(url)
    a.remove()
  }, 8000)
  if (ED.framed && !ED.file) toast('Se o download não começar, é a prévia online que bloqueia arquivos. No RuneEngine.exe funciona.', 'info', 7000)
  return 'download'
}
function busy (title, text) {
  const bar = h('i')
  modal({ title, text, body: h('div', { class: 'progress' }, bar), acts: [], sticky: true })
  const fin = modalDone
  return {
    set: k => {
      bar.style.width = Math.round(k * 100) + '%'
    },
    close: () => {
      if (fin) fin(null)
    }
  }
}
function markSaved (msg) {
  ED.dirty = false
  document.body.classList.remove('dirty')
  setSaveState('Salvo')
  autosave()
  hostRegistrarProjeto()
  if (msg) toast(msg, 'ok')
}
const HOST = { on: !!(window.RUNE_HOST && window.RUNE_HOST.token), token: window.RUNE_HOST ? window.RUNE_HOST.token : '', id: Math.random().toString(36).slice(2) }
function hostFetch (path, opt) {
  const o = Object.assign({}, opt || {})
  o.headers = Object.assign({ 'X-Rune': HOST.token }, o.headers || {})
  return fetch(path, o)
}
async function hostDialogo (pedido) {
  const r = await hostFetch('/rune/dialogo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pedido) })
  if (r.status === 501) return null
  if (!r.ok) throw new Error(await r.text())
  return (await r.json()).caminho
}
async function hostGravar (caminho, blob) {
  const r = await hostFetch('/rune/salvar?caminho=' + encodeURIComponent(caminho), { method: 'POST', body: blob })
  if (!r.ok) throw new Error(await r.text())
}
function hostProjeto (disk, pasta, P) {
  const caminho = pasta && pasta.tipo === 'host' ? pasta.caminho : disk
  if (!HOST.on || !caminho) return null
  return { caminho, nome: P.name, tipo: pasta ? 'pasta' : 'arquivo' }
}
async function hostRecentes (acao = '', item) {
  const r = await hostFetch('/rune/recentes' + acao, item ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(item) } : undefined)
  if (!r.ok) throw new Error((await r.text()).trim())
  return r.status === 204 ? null : r.json()
}
function hostRegistrarProjeto () {
  const item = hostProjeto(ED.disk, ED.pasta, ED.P)
  if (item) hostRecentes('/registrar', item).catch(err => console.warn(err.message))
}
async function hostAbrirRecente (caminho) {
  if (!await guardDirty()) return
  try {
    const item = await hostRecentes('/abrir', { caminho })
    await hostOpen(item.caminho, true)
  } catch (err) {
    toast(T('Não deu pra abrir') + ': ' + err.message, 'err', 6000)
  }
}
async function hostBackup () {
  if (!HOST.on || !ED.P || !ED.dirty || (typeof BENCH !== 'undefined' && BENCH.rodando)) return
  CODE.commit()
  const P = ED.P
  try {
    const r = await hostFetch('/rune/backup?id=' + encodeURIComponent(P.id), { method: 'POST', body: serial(await projetoPortatil(P)) })
    if (!r.ok) throw new Error((await r.text()).trim())
  } catch (err) {
    console.warn(err.message)
  }
}
async function hostLerBackup (filtro) {
  const r = await hostFetch('/rune/backup?' + new URLSearchParams(filtro))
  if (!r.ok) throw new Error((await r.text()).trim())
  return r.json()
}
async function hostRestaurarBackup (item) {
  const P = await hostLerBackup({ id: item.id, arquivo: item.arquivo })
  const mesmo = ED.P && ED.P.id === P.id
  await openProject(P, { disk: mesmo ? ED.disk : null, pasta: mesmo ? ED.pasta : null, dirty: true })
  toast(T('Backup recuperado. Salve o projeto para guardar as mudanças.'), 'ok', 7000)
}
function horaBackup (data, dia) {
  const idioma = I18N.lang === 'en' ? 'en-US' : 'pt-BR'
  const formato = dia ? { dateStyle: 'short', timeStyle: 'short' } : { timeStyle: 'short' }
  return new Date(data).toLocaleString(idioma, formato)
}
async function hostOferecerBackup (caminho) {
  const P = ED.P
  try {
    const [item] = await hostLerBackup({ id: P.id, caminho })
    if (!item || ED.P !== P || ED.dirty) return
    const recuperar = await ask(T('Recuperar as mudanças de {hora}?').replace('{hora}', horaBackup(item.data)), T('Há um backup mais novo que o projeto salvo.'), T('Recuperar'))
    if (recuperar && ED.P === P) await hostRestaurarBackup(item)
  } catch (err) {
    console.warn(err.message)
  }
}
async function backupsDialog () {
  try {
    const itens = await hostLerBackup(ED.P ? { id: ED.P.id } : {})
    const lista = h('div', { class: 'st-recentes' }, itens.map(item =>
      h('button', { class: 'bsm', onclick: () => modalDone && modalDone(item) }, horaBackup(item.data, true), ED.P ? '' : ' · ' + item.id)))
    const item = await modal({ title: T('Backups automáticos…'), text: itens.length ? T('Escolha um backup pra restaurar.') : T('Nenhum backup encontrado.'), body: lista, acts: [{ label: T('Cancelar'), value: null }] })
    if (item && await guardDirty()) await hostRestaurarBackup(item)
  } catch (err) {
    toast(T('Não deu pra abrir') + ': ' + err.message, 'err', 6000)
  }
}
let hostAvisoAtualizacao = null
async function hostAcaoAtualizacao (acao, caminho) {
  const q = caminho ? '?' + new URLSearchParams({ caminho }) : ''
  const r = await hostFetch('/rune/atualizacao/' + acao + q, { method: 'POST' })
  if (!r.ok) throw new Error((await r.text()).trim())
}
async function hostAtualizar () {
  if (!await ask(T('Atualizar a Rune?'), T('A Rune vai baixar a nova versão e reiniciar.'), T('Atualizar'))) return
  if (!await guardDirty()) return
  if (ED.dirty) await hostBackup()
  const item = ED.P && hostProjeto(ED.disk, ED.pasta, ED.P)
  const b = busy(T('Atualizando a Rune…'), T('Baixando e conferindo a nova versão.'))
  try {
    await hostAcaoAtualizacao('instalar', item && item.caminho)
  } catch (err) {
    b.close()
    toast(T('Não deu pra atualizar') + ': ' + err.message, 'err', 7000)
  }
}
async function hostChecarAtualizacao () {
  if (hostAvisoAtualizacao) hostAvisoAtualizacao.remove()
  if (!HOST.on || !LS.get('procurar-atualizacoes', true)) return
  try {
    const r = await hostFetch('/rune/atualizacao')
    if (!r.ok) return
    const info = await r.json()
    if (!info.nova || !LS.get('procurar-atualizacoes', true)) return
    if (hostAvisoAtualizacao) hostAvisoAtualizacao.remove()
    const novidades = h('button', { class: 'bsm', onclick: () => hostAcaoAtualizacao('novidades').catch(err => toast(err.message, 'err', 6000)) }, T('Ver novidades'))
    const instalar = info.instalavel ? h('button', { class: 'bsm', onclick: hostAtualizar }, T('Atualizar')) : null
    const fechar = h('button', { class: 'bsm', title: T('Fechar'), 'aria-label': T('Fechar'), onclick: () => hostAvisoAtualizacao.remove() }, ic('x'))
    hostAvisoAtualizacao = h('div', { class: 'host-atualizacao' }, h('span', null, T('Rune {versao} disponível').replace('{versao}', info.versao)), novidades, instalar, fechar)
    document.body.append(hostAvisoAtualizacao)
  } catch (err) {
    console.warn(err.message)
  }
}
function hostStart () {
  if (!HOST.on) return
  let busy = false
  let inicio = true
  const tick = async () => {
    if (busy) return
    busy = true
    try {
      const r = await hostFetch('/rune/vivo?id=' + HOST.id)
      const j = await r.json()
      const fila = j.abrir || []
      const reabrir = inicio && !fila.length && !ED.P && LS.get('reabrir-ultimo', false)
      inicio = false
      for (const c of fila) await hostOpen(c)
      if (reabrir) {
        const recentes = await hostRecentes()
        if (!ED.P && recentes[0] && !recentes[0].faltando) await hostAbrirRecente(recentes[0].caminho)
      }
    } catch (err) {
      busy = false
      return
    }
    busy = false
  }
  tick()
  setInterval(tick, 8000)
  setInterval(hostBackup, 120000)
  hostChecarAtualizacao()
  setInterval(hostChecarAtualizacao, 21600000)
  window.addEventListener('pagehide', () => {
    try {
      navigator.sendBeacon('/rune/tchau?id=' + HOST.id + '&t=' + HOST.token)
    } catch (err) {
      HOST.on = true
    }
  })
}
window.runePedirFechar = async () => {
  if (HOST.fechando) return
  HOST.fechando = true
  const fechar = () => hostFetch('/rune/fechar', { method: 'POST' })
  try {
    if (!ED.P || !ED.dirty) {
      await fechar()
      return
    }
    const r = await modal({ title: T('Fechar a Rune?'), body: h('p', null, T('O projeto tem mudanças que ainda não foram salvas em arquivo.')), acts: [{ label: T('Cancelar'), value: 0 }, { label: T('Não salvar'), value: 1 }, { label: T('Salvar'), value: 2, kind: 'pri' }] })
    if (r === 2 && await saveProject(false)) await fechar()
    else if (r === 1) {
      await hostBackup()
      await fechar()
    }
  } catch (err) {
    toast(T('Não deu pra fechar') + ': ' + err.message, 'err', 5000)
  } finally {
    HOST.fechando = false
  }
}
async function hostOpen (path, guarded) {
  if (!guarded && !await guardDirty()) return
  try {
    const r = await hostFetch('/rune/ler?caminho=' + encodeURIComponent(path))
    const txt = await r.text()
    if (!r.ok) throw new Error(txt)
    const P = JSON.parse(txt)
    if (PASTA.ehPasta(P)) {
      await PASTA.abrirCom(new PastaHost(path), P)
    } else {
      await openProject(P, { disk: path })
      toast(`“${ED.P.name}” aberto.`, 'ok')
    }
    await hostOferecerBackup(path)
  } catch (err) {
    toast('Não deu pra abrir: ' + err.message, 'err', 5000)
  }
}
async function saveProject (as) {
  if (!ED.P) return false
  CODE.commit()
  if (!as && ED.pasta) {
    try {
      const r = await PASTA.salvarAgora(ED.pasta)
      markSaved(`“${ED.P.name}” ${T('salvo na pasta')} “${ED.pasta.nome}”` + (r.escritos > 1 ? ` (${r.escritos} ${T('arquivos mudaram')}).` : '.'))
      return true
    } catch (err) {
      toast(T('Não deu pra salvar na pasta') + ': ' + err.message + '. ' + T('Escolha onde salvar.'), 'err', 7000)
    }
  }
  if ((as || (!ED.handle && !ED.disk)) && (HOST.on || (window.showDirectoryPicker && !ED.noPicker))) {
    const jeito = await modal({ title: T('Salvar como'), text: T('Como guardar o projeto?'), body: h('div', { class: 'salvar-jeitos' },
      h('button', { class: 'jeito', onclick: () => modalDone && modalDone('pasta') }, ic('folder'), h('div', null, h('b', null, T('Pasta do projeto')), h('span', null, (HOST.on && !ED.disk && !ED.pasta ? T('Recomendado para projetos novos.') + ' ' : '') + T('Imagens, sons, modelos, cenas e código em arquivos separados. Salva rápido, dá pra editar os recursos em outros programas e usar com git.')))),
      h('button', { class: 'jeito', onclick: () => modalDone && modalDone('arquivo') }, ic('save'), h('div', null, h('b', null, T('Arquivo único .rune')), h('span', null, T('Tudo num arquivo só. Bom pra mandar pra alguém ou guardar uma cópia.'))))),
    acts: [{ label: T('Cancelar'), value: null }, { label: T('Arquivo único .rune'), value: 'arquivo' }, { label: T('Pasta do projeto'), value: 'pasta', kind: 'pri' }] })
    if (!jeito) return false
    if (jeito === 'pasta') {
      let bk = null
      try {
        const caminho = HOST.on ? await hostDialogo({ tipo: 'pasta', titulo: T('Escolher onde criar o projeto'), projeto: pastaNome(ED.P.name) }) : null
        if (caminho === '') return false
        if (caminho !== null) bk = new PastaHost(caminho)
        else if (window.showDirectoryPicker && !ED.noPicker) bk = await PASTA.escolherDestino(ED.P)
        else throw new Error(T('A escolha de pasta está indisponível.'))
      } catch (err) {
        if (err && err.name === 'AbortError') return false
        if (err && err.name === 'SecurityError') ED.noPicker = true
        toast(T('Não deu pra usar essa pasta') + ': ' + err.message, 'err', 6000)
        return false
      }
      if (!bk) return false
      try {
        const r = await PASTA.salvarAgora(bk)
        ED.pasta = bk
        ED.handle = null
        ED.disk = null
        markSaved(`“${ED.P.name}” ${T('salvo na pasta')} “${bk.nome}” (${r.escritos + 1} ${T('arquivos')}).`)
        return true
      } catch (err) {
        toast(T('Não deu pra salvar na pasta') + ': ' + err.message, 'err', 7000)
        return false
      }
    }
  }
  let blob
  try {
    blob = new Blob([serial(await projetoPortatil(ED.P))], { type: 'application/json' })
  } catch (err) {
    toast(T('Não deu pra salvar') + ': ' + err.message, 'err', 6000)
    return false
  }
  if (!as && ED.disk && HOST.on) {
    try {
      await hostGravar(ED.disk, blob)
      markSaved(`“${ED.P.name}” salvo.`)
      return true
    } catch (err) {
      toast('Não deu pra salvar no mesmo arquivo: ' + err.message + '. Escolha onde salvar.', 'err', 6000)
    }
  }
  if (!as && ED.handle && ED.handle.createWritable) {
    try {
      const w = await ED.handle.createWritable()
      await w.write(blob)
      await w.close()
      markSaved(`“${ED.P.name}” salvo.`)
      return true
    } catch (err) {
      ED.handle = null
    }
  }
  const r = await saveBlob((HOST.on ? pastaNome(ED.P.name) : fileSafe(ED.P.name)) + '.rune', blob, 'Projeto da Rune', '.rune', 'application/json')
  if (!r) return false
  if (r !== 'download') {
    ED.handle = r.disk ? null : r
    ED.disk = r.disk || null
    ED.pasta = null
  }
  markSaved(r === 'download' ? 'Projeto baixado como arquivo .rune.' : `“${ED.P.name}” salvo.`)
  return true
}
async function recarregarPasta () {
  const bk = ED.pasta
  if (!bk || !await guardDirty()) return
  try {
    await PASTA.abrirCom(bk, JSON.parse(await bk.ler(bk.manifesto, 'texto')))
  } catch (err) {
    toast(T('Não deu pra abrir') + ': ' + err.message, 'err', 5000)
  }
}
async function hostEscolherProjeto (pasta) {
  const caminho = await hostDialogo(pasta
    ? { tipo: 'pasta', titulo: T('Abrir pasta de projeto…') }
    : { tipo: 'abrir', titulo: T('Abrir projeto…'), filtros: [{ nome: T('Projeto da Rune'), ext: ['.rune', '.json'] }] })
  if (caminho === null) return false
  if (caminho) await hostOpen(caminho, true)
  return true
}
async function abrirPastaDialog () {
  if (!await guardDirty()) return
  try {
    if (HOST.on && await hostEscolherProjeto(true)) return
    if (!window.showDirectoryPicker) throw new Error(T('A escolha de pasta está indisponível.'))
    const dir = await window.showDirectoryPicker({ id: 'rune-projeto', mode: 'readwrite', startIn: 'documents' })
    await PASTA.abrirPasta(dir)
  } catch (err) {
    if (err && err.name !== 'AbortError') toast(T('Não deu pra abrir') + ': ' + err.message, 'err', 5000)
  }
}
async function openProjectDialog () {
  if (!await guardDirty()) return
  if (HOST.on) {
    try {
      if (await hostEscolherProjeto(false)) return
    } catch (err) {
      toast(T('Não deu pra abrir') + ': ' + err.message, 'err', 5000)
      return
    }
  }
  if (window.showOpenFilePicker && !ED.noPicker) {
    try {
      const [hd] = await window.showOpenFilePicker({ types: [{ description: 'Projeto da Rune', accept: { 'application/json': ['.rune', '.json'] } }] })
      await openProjectFile(await hd.getFile(), hd, true)
      return
    } catch (err) {
      if (err && err.name === 'AbortError') return
      if (err && err.name === 'SecurityError') ED.noPicker = true
    }
  }
  const inp = $('#projIn')
  inp.value = ''
  inp.onchange = () => {
    if (inp.files[0]) openProjectFile(inp.files[0], null, true)
  }
  inp.click()
}
async function openProjectFile (f, handle, guarded) {
  if (!guarded && !await guardDirty()) return
  try {
    const P = JSON.parse(await f.text())
    if (PASTA.ehPasta(P)) {
      await PASTA.pedirPasta(handle, P)
      return
    }
    await openProject(P, { handle: handle || null })
    toast(`“${ED.P.name}” aberto.`, 'ok')
  } catch (err) {
    toast('Não deu pra abrir: ' + err.message, 'err', 5000)
  }
}

async function projetoPortatil (P) {
  const dados = new Map()
  const embutir = async src => {
    if (!pastaRecurso(src)) return src
    if (!dados.has(src)) dados.set(src, pastaBlob(src).then(readURL))
    return dados.get(src)
  }
  const assets = await Promise.all(P.assets.map(async a => {
    const asset = { ...a }
    if (a.frames) asset.frames = await Promise.all(a.frames.map(embutir))
    if (a.pixel) asset.pixel = { ...a.pixel, img: await embutir(a.pixel.img) }
    if (a.src) asset.src = await embutir(a.src)
    return asset
  }))
  return { ...P, assets }
}

function runtimeText () {
  return $('#rune-runtime').textContent
}
function gameIcon (P) {
  const a = P.icon && P.assets.find(x => x.id === P.icon)
  return a && a.frames && a.frames[0] ? a.frames[0] : LOGO64
}
const MIME_EXT = { 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/wave': 'wav', 'audio/webm': 'webm', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac', 'audio/flac': 'flac' }
function dataBytes (url) {
  const i = url.indexOf(',')
  if (!url.startsWith('data:') || i < 0) return null
  const head = url.slice(5, i)
  const mime = head.split(';')[0] || 'application/octet-stream'
  const body = url.slice(i + 1)
  const bytes = head.includes(';base64') ? b64Bytes(body) : utf8(decodeURIComponent(body))
  return { mime, bytes }
}
function externalize (P) {
  const files = []
  const map = {}
  const used = new Set()
  for (const a of P.assets) {
    if (a.type !== 'audio' || !a.src || !a.src.startsWith('data:')) continue
    const d = dataBytes(a.src)
    if (!d || d.bytes.length < 60000) continue
    const base = fileSafe(a.name).toLowerCase() || 'som'
    let nm = base
    let n = 2
    while (used.has(nm)) {
      nm = base + '-' + n
      n++
    }
    used.add(nm)
    const path = `recursos/${nm}.${MIME_EXT[d.mime] || 'bin'}`
    map[a.id] = path
    files.push([path, d.bytes])
  }
  return { files, map }
}
function modOK (code) {
  try {
    Function(code)
    return true
  } catch (err) {
    return err instanceof EvalError
  }
}
function aotSource (P) {
  const mods = (P.modules || []).filter(m => m.code && m.code.trim() && modOK(m.code))
  const units = new Map()
  const add = src => {
    try {
      Function(...src[0].split(',').map(x => x.trim()), src[1])
    } catch (err) {
      if (!(err instanceof EvalError)) return
    }
    units.set(R.srcKey(src[0], src[1]), src)
  }
  const deEnt = e => {
    if (!e || !e.c) return
    if (e.c.script && e.c.script.code) add(R.scriptSource(e.c.script.code))
    if (e.c.runas) {
      for (const n of e.c.runas.nodes || []) if (n.t === 'js' || n.t === 'jsx') add(R.nodeSource((n.p && n.p.code) || '', n.t === 'jsx'))
    }
  }
  for (const sc of P.scenes) for (const e of sc.ents) deEnt(e)
  for (const sc of P.scenes) if (sc.entrada && String(sc.entrada).trim()) add(['', sc.entrada])
  for (const a of P.assets) {
    if (a.type === 'molde') deEnt(a.ent)
    if (a.type === 'componente' && a.code) add(R.compSource(a.code))
  }
  const names = new Set()
  for (const m of mods) {
    for (const x of String(m.code).matchAll(/^(?:async\s+)?function\s*\*?\s*([A-Za-z_$À-ÿ][\w$À-ÿ]*)|^(?:const|let|var)\s+([A-Za-z_$À-ÿ][\w$À-ÿ]*)\s*=/gm)) names.add(x[1] || x[2])
  }
  if (P.compat) {
    for (const m of mods) {
      for (const x of String(m.code).matchAll(/^[ \t]*(?:async\s+)?(?:function\s*\*?\s*|class\s+|(?:var|let|const)\s+)([A-Za-z_$][\w$]*)/gm)) names.add(x[1])
    }
  }
  const okName = n => /^[A-Za-z_$][\w$]*$/.test(n) && !['in', 'of', 'if', 'do', 'new', 'var', 'let', 'for', 'try', 'case', 'else', 'this', 'void', 'with', 'enum', 'await', 'class', 'const', 'yield', 'return', 'typeof', 'delete', 'switch', 'export', 'import', 'default', 'extends', 'finally', 'function', 'continue', 'debugger', 'instanceof'].includes(n)
  const fns = Array.from(names).filter(okName).map(n => `${JSON.stringify(n)}: (() => { try { return typeof ${n} === 'function' ? ${n} : null } catch (e) { return null } })()`).join(',\n')
  const vals = P.compat ? Array.from(names).filter(okName).map(n => `${JSON.stringify(n)}: (() => { try { ${n}\n return [() => ${n}, v => { ${n} = v }] } catch (e) { return null } })()`).join(',\n') : ''
  const code = Array.from(units).map(([k, src]) => `${JSON.stringify(k)}: function (${src[0]}) {\n${src[1]}\n}`).join(',\n')
  const body = `window.RUNE_AOT = { scope: function (rune, ${R.scopeNames(P).join(', ')}) {\n${R.modBody(mods)}\nreturn { fns: {\n${fns}\n}, vals: {\n${vals}\n}, code: {\n${code}\n} }\n} }`
  return body.replace(/<\/script/gi, '<\\/script').replace(/<!-{2}/g, '<\\!-' + '-')
}
function gameHTML (P, map) {
  const Q = map && Object.keys(map).length ? Object.assign({}, P, { assets: P.assets.map(a => map[a.id] ? Object.assign({}, a, { src: map[a.id] }) : a) }) : P
  const json = serial(Q).replace(/</g, '\\u003c')
  const name = esc(P.name || 'Jogo')
  const fonts = String(P.webfonts || '').split(/\s+/).filter(Boolean).map(u => `<link rel="stylesheet" href="${esc(u)}">\n`).join('') + (P.libs || []).map(u => `<script src="${esc(u)}"><\/script>\n`).join('')
  return `<!doctype html>
<html lang="${I18N.lang === 'en' ? 'en' : 'pt-BR'}" translate="no">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="generator" content="Rune Engine ${R.VERSION}">
<meta name="google" content="notranslate">
<title>${name}</title>
<link rel="icon" href="${gameIcon(P)}">
${fonts}<style>
html,body{margin:0;height:100%;background:#000;overflow:hidden}
#rune-game{position:fixed;inset:0}
#rune-gate{position:fixed;inset:0;z-index:5;display:grid;place-items:center;padding:24px;background:radial-gradient(circle at 50% 38%,#24163f,#05030a 72%);color:#fff;font:600 16px system-ui,-apple-system,"Segoe UI",sans-serif;cursor:pointer;text-align:center;user-select:none;-webkit-user-select:none}
#rune-gate b{display:block;font-size:clamp(30px,6vw,60px);line-height:1.05;margin-bottom:22px;text-wrap:balance}
#rune-gate span{display:inline-block;padding:13px 30px;border-radius:999px;background:linear-gradient(135deg,#a314c9,#5a2ad0 55%,#1d3ec0);box-shadow:0 12px 34px -12px #990fbc;font-size:18px}
#rune-gate small{display:block;margin-top:26px;color:#8d83b6;font-weight:500;font-size:11px;letter-spacing:.16em;text-transform:uppercase}
</style>
</head>
<body>
<div id="rune-game"></div>
${P.portao === false ? '' : `<div id="rune-gate"><div><b>${name}</b><span>▶ ${T('Jogar')}</span><small>${T('feito na Rune Engine')}</small></div></div>
`}<script type="application/json" id="rune-project">${json}<\/script>
<script type="text/plain" id="rune-rapier">${$('#rune-rapier')?.textContent || ''}<\/script>
<script>${aotSource(P)}<\/script>
<script>${runtimeText()}<\/script>
<script>Rune.boot()<\/script>
</body>
</html>
`
}
async function exportHTML () {
  if (!ED.P) return
  CODE.commit()
  let html
  try {
    html = gameHTML(await projetoPortatil(ED.P))
  } catch (err) {
    toast(T('Não deu pra exportar') + ': ' + err.message, 'err', 6000)
    return
  }
  const r = await saveBlob(fileSafe(ED.P.name) + '.html', new Blob([html], { type: 'text/html' }), 'Página do jogo', '.html', 'text/html')
  if (r) {
    toast('Jogo exportado em HTML. Abra o arquivo em qualquer navegador.', 'ok', 5000)
    logC(`Exportado: ${fileSafe(ED.P.name)}.html (${Math.round(html.length / 1024)} KB)`, 'ok')
  }
}
async function exportWeb () {
  if (!ED.P) return
  CODE.commit()
  let P = ED.P
  const b = busy('Montando o pacote web…', 'O index.html e a pasta de recursos, prontos pra subir num site.')
  try {
    b.set(0.3)
    P = await projetoPortatil(P)
    const ext = externalize(P)
    const html = gameHTML(P, ext.map)
    b.set(0.6)
    const zip = makeZip([['index.html', utf8(html)]].concat(ext.files))
    b.close()
    const r = await saveBlob(fileSafe(P.name) + '-web.zip', new Blob([zip], { type: 'application/zip' }), 'Pacote web', '.zip', 'application/zip')
    if (r) {
      const mb = (zip.length / 1048576).toFixed(1)
      logC(`Exportado: ${fileSafe(P.name)}-web.zip (${mb} MB, ${ext.files.length} arquivo${ext.files.length === 1 ? '' : 's'} de som separado${ext.files.length === 1 ? '' : 's'})`, 'ok')
      toast('Pacote web pronto. Dá pra subir o zip direto no itch.io.', 'ok', 5000)
    }
  } catch (err) {
    b.close()
    toast('Não deu pra montar o pacote: ' + err.message, 'err', 6000)
  }
}
async function iconPixels (P, size) {
  const a = P.icon && P.assets.find(x => x.id === P.icon)
  const src = a && a.frames && a.frames[0]
  if (!src) return null
  const im = await loadImg(src)
  if (!im) return null
  const cv = document.createElement('canvas')
  cv.width = size
  cv.height = size
  const g = cv.getContext('2d')
  const iw = im.naturalWidth || size
  const ih = im.naturalHeight || size
  const k = Math.min(size / iw, size / ih)
  g.imageSmoothingEnabled = !(Math.max(iw, ih) <= 64 && k >= 2)
  g.imageSmoothingQuality = 'high'
  g.drawImage(im, (size - iw * k) / 2, (size - ih * k) / 2, iw * k, ih * k)
  return g.getImageData(0, 0, size, size).data
}
async function patchIcon (exe, P) {
  for (const [size, off] of STUB.slots.icons) {
    const px = await iconPixels(P, size)
    if (!px) return false
    const dv = new DataView(exe.buffer, exe.byteOffset)
    if (dv.getUint32(off, true) !== 40 || dv.getInt32(off + 4, true) !== size) return false
    let p = off + 40
    let y = size - 1
    while (y >= 0) {
      let x = 0
      while (x < size) {
        const k = (y * size + x) * 4
        exe[p] = px[k + 2]
        exe[p + 1] = px[k + 1]
        exe[p + 2] = px[k]
        exe[p + 3] = px[k + 3]
        p += 4
        x++
      }
      y--
    }
    const row = ((size + 31) >> 5) * 4
    y = size - 1
    while (y >= 0) {
      const bits = new Uint8Array(row)
      let x = 0
      while (x < size) {
        if (px[(y * size + x) * 4 + 3] < 128) bits[x >> 3] |= 0x80 >> (x & 7)
        x++
      }
      exe.set(bits, p)
      p += row
      y--
    }
  }
  return true
}
function patchName (exe, off, name, len) {
  const s = String(name || 'Jogo').slice(0, len - 1)
  let i = 0
  while (i < len) {
    const c = i < s.length ? s.charCodeAt(i) : 0
    exe[off + i * 2] = c & 255
    exe[off + i * 2 + 1] = c >> 8
    i++
  }
}
async function exportEXE () {
  if (!ED.P) return
  CODE.commit()
  if (!STUB.b64) {
    toast('Este editor veio sem o executável base, então não exporta .exe.', 'err')
    return
  }
  if (typeof DecompressionStream === 'undefined') {
    toast('Este navegador é antigo demais pra montar o .exe. Use o Chrome ou o Edge.', 'err')
    return
  }
  let P = ED.P
  const b = busy('Montando o .exe…', 'Juntando o jogo, os recursos e o executável.')
  try {
    b.set(0.15)
    const exe = await gunzip(b64Bytes(STUB.b64))
    b.set(0.45)
    P = await projetoPortatil(P)
    const iconOk = P.icon ? await patchIcon(exe, P) : false
    patchName(exe, STUB.slots.desc, P.name, STUB.slots.len)
    patchName(exe, STUB.slots.prod, P.name, STUB.slots.len)
    b.set(0.6)
    const ext = externalize(P)
    const html = gameHTML(P, ext.map)
    const info = JSON.stringify({ nome: P.name, pasta: P.name || 'Jogo', w: P.w, h: P.h, id: P.id })
    b.set(0.75)
    const zip = makeZip([['index.html', utf8(html)], ['rune.json', utf8(info)]].concat(ext.files))
    const foot = new Uint8Array(16)
    const dv = new DataView(foot.buffer)
    dv.setUint32(0, zip.length >>> 0, true)
    dv.setUint32(4, Math.floor(zip.length / 4294967296), true)
    foot.set(utf8('RUNEGAME'), 8)
    b.set(0.85)
    const blob = new Blob([exe, zip, foot], { type: 'application/octet-stream' })
    b.close()
    const r = await saveBlob(fileSafe(P.name) + '.exe', blob, 'Programa do Windows', '.exe', 'application/octet-stream')
    if (r) {
      const mb = (blob.size / 1048576).toFixed(1)
      logC(`Exportado: ${fileSafe(P.name)}.exe (${mb} MB)${iconOk ? ', com o ícone do jogo' : ''}`, 'ok')
      modal({ title: 'Jogo exportado!', text: `${fileSafe(P.name)}.exe tem ${mb} MB e roda sozinho no Windows: é só dar dois cliques. Ele abre o jogo numa janela do Chrome ou do Edge, sem internet. Na primeira vez o Windows pode avisar “O Windows protegeu o computador”: clique em “Mais informações” e “Executar assim mesmo”.`, acts: [{ label: 'Beleza', value: true, kind: 'pri' }] })
    }
  } catch (err) {
    b.close()
    toast('Não deu pra montar o .exe: ' + err.message, 'err', 6000)
    logC('Erro ao exportar .exe: ' + err.message, 'erro')
  }
}
function makeTar (files) {
  const partes = []
  const oct = (n, len) => n.toString(8).padStart(len - 1, '0') + '\0'
  const put = (h, off, txt, max) => {
    const b = utf8(txt)
    h.set(b.subarray(0, max || b.length), off)
  }
  const agora = Math.floor(Date.now() / 1000)
  for (const [nome, dados, modo] of files) {
    const h = new Uint8Array(512)
    let nm = nome
    let pre = ''
    if (utf8(nome).length > 100) {
      const i = nome.lastIndexOf('/', nome.length - 2)
      pre = nome.slice(0, i)
      nm = nome.slice(i + 1)
    }
    put(h, 0, nm, 100)
    put(h, 100, oct(modo || 420, 8))
    put(h, 108, oct(0, 8))
    put(h, 116, oct(0, 8))
    put(h, 124, oct(dados.length, 12))
    put(h, 136, oct(agora, 12))
    h.fill(32, 148, 156)
    h[156] = 48
    put(h, 257, 'ustar\0')
    put(h, 263, '00')
    put(h, 265, 'rune')
    put(h, 297, 'rune')
    put(h, 345, pre, 155)
    let soma = 0
    for (const v of h) soma += v
    put(h, 148, soma.toString(8).padStart(6, '0') + '\0 ')
    partes.push(h, dados, new Uint8Array((512 - dados.length % 512) % 512))
  }
  partes.push(new Uint8Array(1024))
  return partes
}
async function gzipPartes (partes) {
  const st = new Blob(partes).stream().pipeThrough(new CompressionStream('gzip'))
  return new Uint8Array(await new Response(st).arrayBuffer())
}
async function iconePNG (P, size) {
  const a = P.icon && P.assets.find(x => x.id === P.icon)
  const el = document.getElementById('res-logo512')
  const src = (a && a.frames && a.frames[0]) || (el ? el.textContent.trim() : LOGO128)
  const im = await loadImg(src)
  const cv = document.createElement('canvas')
  cv.width = size
  cv.height = size
  if (im) {
    const g = cv.getContext('2d')
    const iw = im.naturalWidth || size
    const ih = im.naturalHeight || size
    const k = Math.min(size / iw, size / ih)
    g.imageSmoothingEnabled = !(Math.max(iw, ih) <= 64 && k >= 2)
    g.imageSmoothingQuality = 'high'
    g.drawImage(im, (size - iw * k) / 2, (size - ih * k) / 2, iw * k, ih * k)
  }
  const blob = await new Promise(res => cv.toBlob(res, 'image/png'))
  return new Uint8Array(await blob.arrayBuffer())
}
function leiaLinux (nome, arq) {
  return `${nome}

Pra jogar:
  Dê dois cliques em "${arq}" (ou rode ./${arq} no terminal).
  Se o gerenciador de arquivos perguntar, escolha "Executar".

Pra ele aparecer no menu de programas, rode uma vez:
  ./${arq} --atalho

O jogo abre numa janela própria do Google Chrome, do Chromium, do Edge
ou do Brave (precisa de um deles instalado). Não precisa de internet.
Se não achar nenhum, abre no navegador padrão.

Feito na Rune Engine ${R.VERSION}.
`
}
async function exportLinux () {
  if (!ED.P) return
  CODE.commit()
  if (!STUB.linux) {
    toast(T('Este editor veio sem o executável base do Linux, então não exporta pra Linux.'), 'err')
    return
  }
  if (typeof CompressionStream === 'undefined' || typeof DecompressionStream === 'undefined') {
    toast(T('Este navegador é antigo demais pra montar o jogo. Use o Chrome ou o Edge.'), 'err')
    return
  }
  let P = ED.P
  const b = busy(T('Montando o jogo pra Linux…'), T('Juntando o jogo, os recursos e o executável.'))
  try {
    b.set(0.15)
    const exe = await gunzip(b64Bytes(STUB.linux))
    b.set(0.4)
    P = await projetoPortatil(P)
    const ext = externalize(P)
    const html = gameHTML(P, ext.map)
    const info = JSON.stringify({ nome: P.name, pasta: P.name || 'Jogo', w: P.w, h: P.h, id: P.id })
    const icone = await iconePNG(P, 256)
    b.set(0.6)
    const zip = makeZip([['index.html', utf8(html)], ['rune.json', utf8(info)], ['icone.png', icone]].concat(ext.files))
    const foot = new Uint8Array(16)
    const dv = new DataView(foot.buffer)
    dv.setUint32(0, zip.length >>> 0, true)
    dv.setUint32(4, Math.floor(zip.length / 4294967296), true)
    foot.set(utf8('RUNEGAME'), 8)
    const bin = new Uint8Array(exe.length + zip.length + 16)
    bin.set(exe, 0)
    bin.set(zip, exe.length)
    bin.set(foot, exe.length + zip.length)
    b.set(0.75)
    const arq = fileSafe(P.name)
    const tgz = await gzipPartes(makeTar([[arq + '/' + arq, bin, 493], [arq + '/LEIA-ME.txt', utf8(leiaLinux(P.name || 'Jogo', arq)), 420], [arq + '/icone.png', icone, 420]]))
    b.close()
    const r = await saveBlob(arq + '-linux.tar.gz', new Blob([tgz], { type: 'application/gzip' }), T('Jogo pra Linux'), '.gz', 'application/gzip')
    if (r) {
      const mb = (tgz.length / 1048576).toFixed(1)
      logC(`${T('Exportado')}: ${arq}-linux.tar.gz (${mb} MB)`, 'ok')
      modal({ title: T('Jogo exportado!'), text: `${arq}-linux.tar.gz ${T('tem')} ${mb} MB. ${T('No Linux, é só extrair e dar dois cliques em')} “${arq}”. ${T('Ele abre numa janela do Chrome ou do Chromium, sem internet. Pra pôr no menu de programas, rode')} ./${arq} --atalho`, acts: [{ label: T('Beleza'), value: true, kind: 'pri' }] })
    }
  } catch (err) {
    b.close()
    toast(T('Não deu pra montar o jogo pra Linux') + ': ' + err.message, 'err', 6000)
    logC(T('Erro ao exportar pra Linux') + ': ' + err.message, 'erro')
  }
}

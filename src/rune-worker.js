const RUNE_TAREFAS = {
  script: typeof document === 'undefined' ? null : document.currentScript,
  w: null,
  falhou: false,
  id: 0,
  pendentes: new Map(),
  local (acao, args) {
    if (acao === 'obj') return R3D.parseOBJ(...args)
    if (acao === 'glb') return R3D.parseGLB(...args)
    if (acao === 'colisor') return Rune.colisorPronto(...args)
    if (acao === 'navegacao') return Rune.navAchar(...args)
    if (acao === 'relevo') {
      TER.gerar(...args)
      return args[0].h
    }
    throw new Error('Tarefa da Rune desconhecida')
  },
  responder ({ data }) {
    try {
      const r = RUNE_TAREFAS.local(data.acao, data.args)
      const transf = new Set()
      const lidos = new WeakSet()
      const juntar = v => {
        if (!v || typeof v !== 'object' || lidos.has(v)) return
        lidos.add(v)
        if (ArrayBuffer.isView(v) && v.buffer instanceof ArrayBuffer) transf.add(v.buffer)
        else if (v instanceof Map) for (const item of v.values()) juntar(item)
        else for (const item of Object.values(v)) juntar(item)
      }
      juntar(r)
      self.postMessage({ id: data.id, r }, Array.from(transf))
    } catch (err) {
      self.postMessage({ id: data.id, erro: err.message || String(err) })
    }
  },
  indisponivel () {
    if (this.w) this.w.terminate()
    this.w = null
    this.falhou = true
    const pendentes = this.pendentes
    this.pendentes = new Map()
    for (const p of pendentes.values()) p.reject(null)
  },
  iniciar () {
    if (this.falhou || !this.script || typeof Worker === 'undefined') return false
    if (this.w) return true
    const fonte = this.script.textContent
    if (!fonte) return false
    const url = URL.createObjectURL(new Blob([fonte, '\nself.onmessage = RUNE_TAREFAS.responder\n'], { type: 'text/javascript' }))
    try {
      const w = new Worker(url, { name: 'Rune tarefas' })
      w.onmessage = ({ data }) => {
        const p = this.pendentes.get(data.id)
        if (!p) return
        this.pendentes.delete(data.id)
        if (data.erro) p.reject(new Error(data.erro))
        else p.resolve(data.r)
      }
      w.onerror = ev => {
        ev.preventDefault()
        this.indisponivel()
      }
      w.onmessageerror = () => this.indisponivel()
      this.w = w
      return true
    } catch (err) {
      this.indisponivel()
      return false
    } finally {
      URL.revokeObjectURL(url)
    }
  },
  async executar (acao, args, fallback) {
    const local = fallback || (() => this.local(acao, args))
    if (!this.iniciar()) return local()
    const id = ++this.id
    try {
      return await new Promise((resolve, reject) => {
        this.pendentes.set(id, { resolve, reject })
        try {
          this.w.postMessage({ id, acao, args })
        } catch (err) {
          this.pendentes.delete(id)
          reject(null)
        }
      })
    } catch (err) {
      if (err) throw err
      return local()
    }
  },
  modelo (acao, dados, ajuste) {
    const args = [dados, ajuste]
    const tamanho = typeof dados === 'string' ? dados.length : dados.byteLength
    return tamanho < 262144 ? this.local(acao, args) : this.executar(acao, args)
  }
}

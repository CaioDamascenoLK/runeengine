async function boot () {
  try {
    ED.evalOK = Function('return 1')() === 1
  } catch (err) {
    ED.evalOK = false
  }
  try {
    ED.framed = window.self !== window.top
  } catch (err) {
    ED.framed = true
  }
  document.addEventListener('contextmenu', ev => {
    const t = ev.composedPath()[0]
    if (t && t.closest && t.closest('input, textarea, [contenteditable]')) return
    ev.preventDefault()
  })
  R.R3D.opc.backend = LS.get('renderizador-3d', 'auto')
  splitters()
  VIEW.init()
  GRAPH.init()
  CODE.init()
  ATELIE.init()
  CONSOLE.init()
  ASSETS.bar()
  bindApp()
  updPlay()
  logC(`Rune Engine ${R.VERSION} pronta.`, 'ok')
  await START.show()
  hostStart()
}
boot()

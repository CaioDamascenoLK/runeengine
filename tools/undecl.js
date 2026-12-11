const acorn = require('internal/deps/acorn/acorn/dist/acorn')
const walk = require('internal/deps/acorn/acorn-walk/dist/walk')
const fs = require('fs')
const src = fs.readFileSync(process.argv[2], 'utf8')
const ast = acorn.parse(src, { ecmaVersion: 2022, sourceType: 'script', locations: true })
const declared = new Set()
const addPat = p => {
  if (!p) return
  if (p.type === 'Identifier') declared.add(p.name)
  else if (p.type === 'ObjectPattern') p.properties.forEach(q => addPat(q.type === 'RestElement' ? q.argument : q.value))
  else if (p.type === 'ArrayPattern') p.elements.forEach(addPat)
  else if (p.type === 'AssignmentPattern') addPat(p.left)
  else if (p.type === 'RestElement') addPat(p.argument)
}
walk.full(ast, n => {
  if (n.type === 'VariableDeclarator') addPat(n.id)
  if (n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression') { if (n.id) declared.add(n.id.name); n.params.forEach(addPat) }
  if (n.type === 'CatchClause') addPat(n.param)
  if (n.type === 'ClassDeclaration' && n.id) declared.add(n.id.name)
})
const globals = new Set([...(process.argv[3] || '').split(',').filter(Boolean), 'FontFace', 'Audio', 'Uint8Array', 'Uint16Array', 'Uint32Array', 'Int16Array', 'Int32Array', 'ArrayBuffer', 'DataView', 'Blob', 'File', 'URL', 'FileReader', 'indexedDB', 'DecompressionStream', 'CompressionStream', 'Response', 'TextEncoder', 'TextDecoder', 'atob', 'btoa', 'crypto', 'getComputedStyle', 'cancelAnimationFrame', 'Function', 'isNaN', 'parseFloat', 'location', 'history', 'queueMicrotask', 'Symbol', 'WeakMap', 'WeakSet', 'RegExp', 'TypeError', 'fetch', 'Intl', 'HTMLElement', 'Event', 'CustomEvent', 'KeyboardEvent', 'MutationObserver', 'IntersectionObserver', 'structuredClone', 'devicePixelRatio', 'alert', 'confirm', 'prompt', 'ImageData', 'createImageBitmap', 'OffscreenCanvas', 'AudioContext', 'webkitAudioContext', 'BigInt', 'Reflect', 'Proxy', 'globalThis', 'self', 'escape', 'unescape', 'decodeURIComponent', 'encodeURI', 'decodeURI', 'arguments', 'this', 'R3D', 'Rune', 'window', 'document', 'Math', 'Array', 'Object', 'String', 'Number', 'JSON', 'Promise', 'Set', 'Map', 'Float32Array', 'performance', 'requestAnimationFrame', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'localStorage', 'matchMedia', 'console', 'parseInt', 'Path2D', 'Image', 'encodeURIComponent', 'speechSynthesis', 'SpeechSynthesisUtterance', 'ResizeObserver', 'navigator', 'undefined', 'isFinite', 'Boolean', 'Date', 'Error', 'NaN', 'Infinity'])
const bad = {}
walk.ancestor(ast, {
  Identifier (n, anc) {
    const p = anc[anc.length - 2]
    if (p && p.type === 'MemberExpression' && p.property === n && !p.computed) return
    if (p && p.type === 'Property' && p.key === n && !p.computed) { if (p.shorthand) {} else return }
    if (p && (p.type === 'MethodDefinition') && p.key === n) return
    if (p && p.type === 'LabeledStatement') return
    if (!declared.has(n.name) && !globals.has(n.name)) (bad[n.name] = bad[n.name] || []).push(n.loc.start.line)
  }
})
console.log(JSON.stringify(bad))

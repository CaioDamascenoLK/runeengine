const fs = require('fs'), path = require('path'), zlib = require('zlib')
const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c })
const crc = b => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0 }
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]) }
const png = (w, h, f) => {
  const raw = Buffer.alloc((w * 3 + 1) * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = f(x, y); raw.set(c, y * (w * 3 + 1) + 1 + x * 3) }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}
const N = 128
const nrm = png(N, N, (x, y) => {
  const cx = (x % 32) - 15.5, cy = (y % 32) - 15.5, r = Math.hypot(cx, cy)
  let nx = 0, ny = 0, nz = 1
  if (r < 12) { nx = cx / 12; ny = -cy / 12; nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) }
  return [Math.round((nx * 0.5 + 0.5) * 255), Math.round((ny * 0.5 + 0.5) * 255), Math.round((nz * 0.5 + 0.5) * 255)]
})
const col = png(N, N, (x, y) => y < 16 ? [40, 40, 40] : x < 64 ? [230, 140, 140] : [140, 160, 230])
const P = [-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], NO = [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], UV = [0, 0, 1, 0, 1, 1, 0, 1], IX = [0, 2, 1, 0, 3, 2]
const parts = []; let len = 0; const views = []
const add = (buf, target) => { const pad = (4 - len % 4) % 4; if (pad) { parts.push(Buffer.alloc(pad)); len += pad } views.push({ buffer: 0, byteOffset: len, byteLength: buf.length, ...(target ? { target } : {}) }); parts.push(buf); len += buf.length; return views.length - 1 }
const f32 = a => Buffer.from(new Float32Array(a).buffer), u16 = a => Buffer.from(new Uint16Array(a).buffer)
const vP = add(f32(P), 34962), vN = add(f32(NO), 34962), vU = add(f32(UV), 34962), vI = add(u16(IX), 34963), vC = add(col), vR = add(nrm)
const json = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: 'placa' }],
  meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, indices: 3, material: 0 }] }],
  materials: [{ name: 'pedra', pbrMetallicRoughness: { baseColorTexture: { index: 0 } }, normalTexture: { index: 1 } }],
  textures: [{ source: 0 }, { source: 1 }], images: [{ bufferView: vC, mimeType: 'image/png', name: 'pedra_cor' }, { bufferView: vR, mimeType: 'image/png', name: 'pedra_normal' }],
  accessors: [{ bufferView: vP, componentType: 5126, count: 4, type: 'VEC3', min: [-1, 0, -1], max: [1, 0, 1] }, { bufferView: vN, componentType: 5126, count: 4, type: 'VEC3' }, { bufferView: vU, componentType: 5126, count: 4, type: 'VEC2' }, { bufferView: vI, componentType: 5123, count: 6, type: 'SCALAR' }],
  bufferViews: views, buffers: [{ byteLength: 0 }] }
let bin = Buffer.concat(parts); bin = Buffer.concat([bin, Buffer.alloc((4 - bin.length % 4) % 4)]); json.buffers[0].byteLength = bin.length
let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)])
const head = Buffer.alloc(12); head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8)
const ch = (t, d) => { const b = Buffer.alloc(8); b.writeUInt32LE(d.length, 0); b.write(t, 4); return Buffer.concat([b, d]) }
fs.writeFileSync(path.join(__dirname, 'assets', 'placa-normal.glb'), Buffer.concat([head, ch('JSON', js), ch('BIN\0', bin)]))
console.log('ok', bin.length)

const fs = require('fs')
const path = require('path')
const zlib = require('zlib')
const OUT = path.join(__dirname, 'assets', 'zips')
fs.mkdirSync(OUT, { recursive: true })

const crcT = Array.from({ length: 256 }, (x, n) => {
  let c = n
  let k = 0
  while (k < 8) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    k++
  }
  return c >>> 0
})
const crc = b => {
  let c = 0xffffffff
  for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function png (w, h, px) {
  const raw = Buffer.alloc((w * 4 + 1) * h)
  let y = 0
  while (y < h) {
    let x = 0
    while (x < w) {
      const p = px(x, y)
      p.forEach((v, c) => { raw[y * (w * 4 + 1) + 1 + x * 4 + c] = v })
      x++
    }
    y++
  }
  const chunk = (t, d) => {
    const l = Buffer.alloc(4)
    l.writeUInt32BE(d.length)
    const td = Buffer.concat([Buffer.from(t), d])
    const c = Buffer.alloc(4)
    c.writeUInt32BE(crc(td))
    return Buffer.concat([l, td, c])
  }
  const ih = Buffer.alloc(13)
  ih.writeUInt32BE(w, 0)
  ih.writeUInt32BE(h, 4)
  ih[8] = 8
  ih[9] = 6
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}
function zip (files) {
  const parts = []
  const cd = []
  let off = 0
  for (const [name, data0] of files) {
    const data = Buffer.isBuffer(data0) ? data0 : Buffer.from(data0)
    const nm = Buffer.from(name)
    const comp = zlib.deflateRawSync(data)
    const c = crc(data)
    const lh = Buffer.alloc(30)
    lh.writeUInt32LE(0x04034b50, 0)
    lh.writeUInt16LE(20, 4)
    lh.writeUInt16LE(0x800, 6)
    lh.writeUInt16LE(8, 8)
    lh.writeUInt32LE(c, 14)
    lh.writeUInt32LE(comp.length, 18)
    lh.writeUInt32LE(data.length, 22)
    lh.writeUInt16LE(nm.length, 26)
    parts.push(lh, nm, comp)
    const ch = Buffer.alloc(46)
    ch.writeUInt32LE(0x02014b50, 0)
    ch.writeUInt16LE(20, 4)
    ch.writeUInt16LE(20, 6)
    ch.writeUInt16LE(0x800, 8)
    ch.writeUInt16LE(8, 10)
    ch.writeUInt32LE(c, 16)
    ch.writeUInt32LE(comp.length, 20)
    ch.writeUInt32LE(data.length, 24)
    ch.writeUInt16LE(nm.length, 28)
    ch.writeUInt32LE(off, 42)
    cd.push(ch, nm)
    off += 30 + nm.length + comp.length
  }
  const cdb = Buffer.concat(cd)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(files.length, 8)
  end.writeUInt16LE(files.length, 10)
  end.writeUInt32LE(cdb.length, 12)
  end.writeUInt32LE(off, 16)
  return Buffer.concat([...parts, cdb, end])
}
function tiff (w, h, px) {
  const data = Buffer.alloc(w * h * 3)
  let i = 0
  while (i < w * h) {
    const p = px(i % w, Math.floor(i / w))
    data[i * 3] = p[0]
    data[i * 3 + 1] = p[1]
    data[i * 3 + 2] = p[2]
    i++
  }
  const tags = [[256, 3, 1, w], [257, 3, 1, h], [258, 3, 3, 0], [259, 3, 1, 1], [262, 3, 1, 2], [273, 4, 1, 0], [277, 3, 1, 3], [278, 3, 1, h], [279, 4, 1, data.length], [284, 3, 1, 1]]
  const ifdOff = 8
  const ifdLen = 2 + tags.length * 12 + 4
  const bpsOff = ifdOff + ifdLen
  const dataOff = bpsOff + 6
  const b = Buffer.alloc(dataOff + data.length)
  b.write('II', 0)
  b.writeUInt16LE(42, 2)
  b.writeUInt32LE(ifdOff, 4)
  b.writeUInt16LE(tags.length, ifdOff)
  tags.forEach((t, k) => {
    const o = ifdOff + 2 + k * 12
    b.writeUInt16LE(t[0], o)
    b.writeUInt16LE(t[1], o + 2)
    b.writeUInt32LE(t[2], o + 4)
    let v = t[3]
    if (t[0] === 258) v = bpsOff
    if (t[0] === 273) v = dataOff
    if (t[1] === 3 && t[2] === 1) b.writeUInt16LE(v, o + 8)
    else b.writeUInt32LE(v, o + 8)
  })
  b.writeUInt16LE(8, bpsOff)
  b.writeUInt16LE(8, bpsOff + 2)
  b.writeUInt16LE(8, bpsOff + 4)
  data.copy(b, dataOff)
  return b
}
const xadrez = (a, c) => (x, y) => ((x >> 3) + (y >> 3)) % 2 ? a : c
const tijolo = (x, y) => {
  const row = Math.floor(y / 8)
  const off = row % 2 ? 8 : 0
  const mort = y % 8 === 0 || (x + off) % 16 === 0
  return mort ? [200, 200, 190, 255] : [170, 70, 50, 255]
}
const plano = () => [128, 128, 255, 255]
const madeira = (x, y) => {
  const v = 120 + Math.round(30 * Math.sin(x * 0.4 + Math.sin(y * 0.15) * 2))
  return [v + 40, v - 10, 40, 255]
}

function cuboOBJ (mtllib, mats) {
  const v = []
  const vt = ['vt 0 0', 'vt 1 0', 'vt 1 1', 'vt 0 1']
  const vn = []
  const f = []
  const F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
  F.forEach((n, i) => {
    const ux = n[1] !== 0 ? [1, 0, 0] : [0, 1, 0]
    const ax = [n[1] * ux[2] - n[2] * ux[1], n[2] * ux[0] - n[0] * ux[2], n[0] * ux[1] - n[1] * ux[0]]
    const base = v.length
    for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) v.push([n[0] * 0.5 + ax[0] * a + ux[0] * b, n[1] * 0.5 + ax[1] * a + ux[1] * b, n[2] * 0.5 + ax[2] * a + ux[2] * b])
    vn.push(n)
    if (mats) f.push('usemtl ' + mats[i % mats.length])
    f.push(`f ${base + 1}/1/${i + 1} ${base + 2}/2/${i + 1} ${base + 3}/3/${i + 1} ${base + 4}/4/${i + 1}`)
  })
  return [mtllib ? 'mtllib ' + mtllib : '', 'o Cubo', ...v.map(p => 'v ' + p.join(' ')), ...vt, ...vn.map(p => 'vn ' + p.join(' ')), ...f].filter(Boolean).join('\n') + '\n'
}

function cuboGLTF (uriBin, imgs, root) {
  const P = []
  const N = []
  const U = []
  const I = []
  const F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
  for (const n of F) {
    const ux = n[1] !== 0 ? [1, 0, 0] : [0, 1, 0]
    const ax = [n[1] * ux[2] - n[2] * ux[1], n[2] * ux[0] - n[0] * ux[2], n[0] * ux[1] - n[1] * ux[0]]
    const base = P.length / 3
    for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) {
      P.push(n[0] * 50 + ax[0] * a * 100 + ux[0] * b * 100, n[1] * 50 + ax[1] * a * 100 + ux[1] * b * 100, n[2] * 50 + ax[2] * a * 100 + ux[2] * b * 100)
      N.push(...n)
      U.push(a + 0.5, 0.5 - b)
    }
    I.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  const p = Buffer.from(new Float32Array(P).buffer)
  const nb = Buffer.from(new Float32Array(N).buffer)
  const u = Buffer.from(new Float32Array(U).buffer)
  const ib = Buffer.from(new Uint16Array(I).buffer)
  const bin = Buffer.concat([p, nb, u, ib])
  const json = {
    asset: { version: '2.0', generator: 'Sketchfab-12.65.0' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ name: 'Sketchfab_model', matrix: root, children: [1] }, { name: 'Cubo.obj.cleaner.materialmerger.gles', mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, indices: 3, material: 0 }] }],
    materials: [{ name: 'Material.001', pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0 }, normalTexture: { index: 1 } }],
    textures: [{ source: 0 }, { source: 1 }],
    images: imgs.map(x => ({ uri: x })),
    buffers: [{ uri: uriBin, byteLength: bin.length }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: p.length }, { buffer: 0, byteOffset: p.length, byteLength: nb.length }, { buffer: 0, byteOffset: p.length + nb.length, byteLength: u.length }, { buffer: 0, byteOffset: p.length + nb.length + u.length, byteLength: ib.length }],
    accessors: [{ bufferView: 0, componentType: 5126, count: P.length / 3, type: 'VEC3', min: [-50, -50, -50], max: [50, 50, 50] }, { bufferView: 1, componentType: 5126, count: P.length / 3, type: 'VEC3' }, { bufferView: 2, componentType: 5126, count: P.length / 3, type: 'VEC2' }, { bufferView: 3, componentType: 5123, count: I.length, type: 'SCALAR' }]
  }
  return { json: JSON.stringify(json, null, 1), bin }
}

const zUp = [1, 0, 0, 0, 0, 2.220446049250313e-16, -1, 0, 0, 1, 2.220446049250313e-16, 0, 0, 0, 0, 1]
const sk = cuboGLTF('scene.bin', ['textures/Material.001_baseColor.png', 'textures/Material.001_normal.png'], zUp)
const skZip = zip([['scene.gltf', sk.json], ['scene.bin', sk.bin], ['textures/Material.001_baseColor.png', png(64, 64, xadrez([230, 120, 30, 255], [40, 40, 60, 255]))], ['textures/Material.001_normal.png', png(64, 64, plano)], ['license.txt', 'Model by someone (CC-BY-4.0)']])
fs.writeFileSync(path.join(OUT, 'sketchfab.zip'), skZip)

fs.writeFileSync(path.join(OUT, 'free3d.zip'), zip([
  ['Wooden Crate/crate.obj', cuboOBJ('crate.mtl', ['Crate_Mat'])],
  ['Wooden Crate/crate.mtl', 'newmtl Crate_Mat\nNs 10\nKd 0.8 0.8 0.8\nmap_Kd C:\\Users\\Joao\\Desktop\\texturas\\Crate Diffuse.JPG\nmap_Bump -bm 1.000 C:\\Users\\Joao\\Desktop\\texturas\\crate_normal.png\n'],
  ['Wooden Crate/textures/crate diffuse.jpg', png(64, 64, madeira)],
  ['Wooden Crate/textures/crate_normal.png', png(64, 64, plano)],
  ['Wooden Crate/readme.txt', 'free model']
]))

fs.writeFileSync(path.join(OUT, 'itch.zip'), zip([
  ['low_poly_tree.obj', cuboOBJ('', null)],
  ['low_poly_tree_texture.png', png(32, 32, xadrez([60, 160, 60, 255], [110, 70, 30, 255]))]
]))

const glbOf = (json, bin) => {
  const js = Buffer.from(JSON.stringify(json))
  const jp = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 0x20)])
  const bp = Buffer.concat([bin, Buffer.alloc((4 - bin.length % 4) % 4)])
  const head = Buffer.alloc(12)
  head.write('glTF', 0)
  head.writeUInt32LE(2, 4)
  head.writeUInt32LE(12 + 8 + jp.length + 8 + bp.length, 8)
  const ch = (t, d) => {
    const h = Buffer.alloc(8)
    h.writeUInt32LE(d.length, 0)
    h.write(t, 4)
    return Buffer.concat([h, d])
  }
  return Buffer.concat([head, ch('JSON', jp), ch('BIN\0', bp)])
}
const kglb = (cor, mat) => {
  const g = cuboGLTF('', [], mat || [0.01, 0, 0, 0, 0, 0.01, 0, 0, 0, 0, 0.01, 0, 0, 0, 0, 1])
  const json = JSON.parse(g.json)
  const im = png(16, 16, () => cor)
  const pad = Buffer.alloc((4 - g.bin.length % 4) % 4)
  const bin = Buffer.concat([g.bin, pad, im])
  json.bufferViews.push({ buffer: 0, byteOffset: g.bin.length + pad.length, byteLength: im.length })
  json.images = [{ bufferView: 4, mimeType: 'image/png' }]
  json.textures = [{ source: 0 }]
  json.materials[0].normalTexture = undefined
  json.buffers = [{ byteLength: bin.length }]
  return glbOf(json, bin)
}
fs.writeFileSync(path.join(OUT, 'kenney.zip'), zip([
  ['License.txt', 'CC0'],
  ['Preview.png', png(32, 32, () => [250, 250, 250, 255])],
  ['Models/GLB format/barrel.glb', kglb([180, 90, 40, 255])],
  ['Models/GLB format/chair.glb', kglb([60, 120, 200, 255])],
  ['Models/GLB format/table.glb', kglb([90, 200, 90, 255])],
  ['Models/OBJ format/barrel.obj', cuboOBJ('barrel.mtl', ['colormap'])],
  ['Models/OBJ format/barrel.mtl', 'newmtl colormap\nKd 1 1 1\nmap_Kd Textures/colormap.png\n'],
  ['Models/OBJ format/chair.obj', cuboOBJ('chair.mtl', ['colormap'])],
  ['Models/OBJ format/chair.mtl', 'newmtl colormap\nKd 1 1 1\nmap_Kd Textures/colormap.png\n'],
  ['Models/OBJ format/table.obj', cuboOBJ('table.mtl', ['colormap'])],
  ['Models/OBJ format/table.mtl', 'newmtl colormap\nKd 1 1 1\nmap_Kd Textures/colormap.png\n'],
  ['Models/OBJ format/Textures/colormap.png', png(16, 16, () => [200, 200, 0, 255])],
  ['Models/FBX format/barrel.fbx', Buffer.from('Kaydara FBX Binary  \0\x1a\0')]
]))

fs.writeFileSync(path.join(OUT, 'tif.zip'), zip([
  ['house.obj', cuboOBJ('house.mtl', ['Walls'])],
  ['house.mtl', 'newmtl Walls\nKd 1 1 1\nmap_Kd house_diffuse.tif\n'],
  ['house_diffuse.tif', tiff(32, 32, tijolo)]
]))

fs.writeFileSync(path.join(OUT, 'nested.zip'), zip([
  ['LEIA.txt', 'modelo dentro'],
  ['modelo.zip', skZip]
]))

fs.writeFileSync(path.join(OUT, 'pbr.zip'), zip([
  ['brick_wall.obj', cuboOBJ('brick_wall.mtl', ['Brick'])],
  ['brick_wall.mtl', 'newmtl Brick\nKd 0.9 0.9 0.9\n'],
  ['Textures/Brick_BaseColor.png', png(64, 64, tijolo)],
  ['Textures/Brick_Normal.png', png(64, 64, plano)],
  ['Textures/Brick_Roughness.png', png(16, 16, () => [180, 180, 180, 255])],
  ['Textures/Brick_AO.png', png(16, 16, () => [230, 230, 230, 255])]
]))

fs.writeFileSync(path.join(OUT, 'altext.zip'), zip([
  ['wall.obj', cuboOBJ('Untitled.mtl', ['wallMat'])],
  ['model.mtl', 'newmtl wallMat\nKd 1 1 1\nmap_Kd "wall texture.tga"\n'],
  ['wall texture.png', png(32, 32, xadrez([240, 240, 240, 255], [30, 30, 200, 255]))]
]))

fs.writeFileSync(path.join(OUT, 'kenney2.zip'), zip([['barrel.glb', kglb([180, 90, 40, 255])]]))
fs.writeFileSync(path.join(OUT, 'kenney1.zip'), zip([['barrel.glb', kglb([180, 90, 40, 255], [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])]]))
for (const f of fs.readdirSync(OUT)) console.log(f, fs.statSync(path.join(OUT, f)).size)

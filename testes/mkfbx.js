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
      px(x, y).forEach((v, c) => { raw[y * (w * 4 + 1) + 1 + x * 4 + c] = v })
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

const S = v => ({ t: 'S', v })
const I = v => ({ t: 'I', v })
const D = v => ({ t: 'D', v })
const L = v => ({ t: 'L', v: BigInt(v) })
const R = v => ({ t: 'R', v })
const DA = (v, z) => ({ t: 'd', v, z })
const IA = (v, z) => ({ t: 'i', v, z })
function propBytes (p) {
  if (p.t === 'S' || p.t === 'R') {
    const b = Buffer.isBuffer(p.v) ? p.v : Buffer.from(p.v, 'binary')
    const h = Buffer.alloc(5)
    h.write(p.t, 0)
    h.writeUInt32LE(b.length, 1)
    return Buffer.concat([h, b])
  }
  if (p.t === 'I') {
    const b = Buffer.alloc(5)
    b.write('I', 0)
    b.writeInt32LE(p.v, 1)
    return b
  }
  if (p.t === 'D') {
    const b = Buffer.alloc(9)
    b.write('D', 0)
    b.writeDoubleLE(p.v, 1)
    return b
  }
  if (p.t === 'L') {
    const b = Buffer.alloc(9)
    b.write('L', 0)
    b.writeBigInt64LE(p.v, 1)
    return b
  }
  const raw = Buffer.alloc(p.v.length * (p.t === 'd' ? 8 : 4))
  p.v.forEach((x, i) => {
    if (p.t === 'd') raw.writeDoubleLE(x, i * 8)
    else raw.writeInt32LE(x, i * 4)
  })
  const data = p.z ? zlib.deflateSync(raw) : raw
  const h = Buffer.alloc(13)
  h.write(p.t, 0)
  h.writeUInt32LE(p.v.length, 1)
  h.writeUInt32LE(p.z ? 1 : 0, 5)
  h.writeUInt32LE(data.length, 9)
  return Buffer.concat([h, data])
}
function fbx (ver, nodes) {
  const big = ver >= 7500
  const hs = big ? 25 : 13
  const parts = []
  let off = 27
  const write = n => {
    const props = Buffer.concat(n.p.map(propBytes))
    const name = Buffer.from(n.n)
    const start = off
    const head = Buffer.alloc(hs)
    parts.push(head)
    off += hs
    parts.push(name)
    off += name.length
    parts.push(props)
    off += props.length
    for (const k of n.k || []) write(k)
    if ((n.k || []).length) {
      parts.push(Buffer.alloc(hs))
      off += hs
    }
    if (big) {
      head.writeBigUInt64LE(BigInt(off), 0)
      head.writeBigUInt64LE(BigInt(n.p.length), 8)
      head.writeBigUInt64LE(BigInt(props.length), 16)
      head[24] = name.length
    } else {
      head.writeUInt32LE(off, 0)
      head.writeUInt32LE(n.p.length, 4)
      head.writeUInt32LE(props.length, 8)
      head[12] = name.length
    }
    return start
  }
  for (const n of nodes) write(n)
  parts.push(Buffer.alloc(hs))
  const header = Buffer.alloc(27)
  header.write('Kaydara FBX Binary  \0', 0, 'binary')
  header[21] = 0x1a
  header[22] = 0
  header.writeUInt32LE(ver, 23)
  return Buffer.concat([header, ...parts, Buffer.alloc(160)])
}
const P = (nome, tipo, ...vals) => ({ n: 'P', p: [S(nome), S(tipo), S(''), S('A'), ...vals] })
const P70 = (...ps) => ({ n: 'Properties70', p: [], k: ps })
const nm = (n, c) => S(n + '\u0000\u0001' + c)

function cubo (s) {
  const V = []
  const PVI = []
  const UVs = []
  const UVI = []
  const N = []
  const F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
  F.forEach((n, i) => {
    const ux = n[1] !== 0 ? [1, 0, 0] : [0, 1, 0]
    const ax = [ux[1] * n[2] - ux[2] * n[1], ux[2] * n[0] - ux[0] * n[2], ux[0] * n[1] - ux[1] * n[0]]
    const base = V.length / 3
    const cs = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]
    cs.forEach(([a, b], k) => {
      V.push((n[0] * 0.5 + ax[0] * a + ux[0] * b) * s, (n[1] * 0.5 + ax[1] * a + ux[1] * b) * s, (n[2] * 0.5 + ax[2] * a + ux[2] * b) * s)
      N.push(n[0], n[1], n[2])
      UVs.push(a + 0.5, b + 0.5)
      UVI.push(base + k)
    })
    PVI.push(base, base + 1, base + 2, ~(base + 3))
  })
  return { V, PVI, UVs, UVI, N }
}

function caso1 () {
  const c = cubo(100)
  const geo = { n: 'Geometry', p: [L(1001), nm('Cubo', 'Geometry'), S('Mesh')], k: [
    { n: 'Vertices', p: [DA(c.V, true)] },
    { n: 'PolygonVertexIndex', p: [IA(c.PVI, true)] },
    { n: 'LayerElementNormal', p: [I(0)], k: [{ n: 'MappingInformationType', p: [S('ByPolygonVertex')] }, { n: 'ReferenceInformationType', p: [S('Direct')] }, { n: 'Normals', p: [DA(c.N, true)] }] },
    { n: 'LayerElementUV', p: [I(0)], k: [{ n: 'MappingInformationType', p: [S('ByPolygonVertex')] }, { n: 'ReferenceInformationType', p: [S('IndexToDirect')] }, { n: 'UV', p: [DA(c.UVs, true)] }, { n: 'UVIndex', p: [IA(c.UVI, true)] }] },
    { n: 'LayerElementMaterial', p: [I(0)], k: [{ n: 'MappingInformationType', p: [S('AllSame')] }, { n: 'ReferenceInformationType', p: [S('IndexToDirect')] }, { n: 'Materials', p: [IA([0], false)] }] }
  ] }
  const model = { n: 'Model', p: [L(2001), nm('Caixote', 'Model'), S('Mesh')], k: [P70(P('Lcl Translation', 'Lcl Translation', D(150), D(0), D(50)), P('Lcl Rotation', 'Lcl Rotation', D(0), D(0), D(30)))] }
  const mat = { n: 'Material', p: [L(3001), nm('Madeira', 'Material'), S('')], k: [P70(P('DiffuseColor', 'Color', D(0.8), D(0.8), D(0.8)))] }
  const tex = { n: 'Texture', p: [L(4001), nm('Madeira', 'Texture'), S('')], k: [{ n: 'FileName', p: [S('C:\\Users\\Artista\\Documents\\maps\\Caixote_Diffuse.png')] }, { n: 'RelativeFilename', p: [S('..\\maps\\Caixote_Diffuse.png')] }] }
  const nrm = { n: 'Texture', p: [L(4002), nm('Relevo', 'Texture'), S('')], k: [{ n: 'FileName', p: [S('Caixote_Normal.png')] }, { n: 'RelativeFilename', p: [S('Caixote_Normal.png')] }] }
  const gs = { n: 'GlobalSettings', p: [], k: [P70(P('UpAxis', 'int', I(2)), P('UpAxisSign', 'int', I(1)), P('FrontAxis', 'int', I(1)), P('FrontAxisSign', 'int', I(-1)), P('CoordAxis', 'int', I(0)), P('CoordAxisSign', 'int', I(1)), P('UnitScaleFactor', 'double', D(1)))] }
  const C = (a, b, c, d) => ({ n: 'C', p: d ? [S(a), L(b), L(c), S(d)] : [S(a), L(b), L(c)] })
  return fbx(7400, [gs, { n: 'Objects', p: [], k: [geo, model, mat, tex, nrm] }, { n: 'Connections', p: [], k: [C('OO', 2001, 0), C('OO', 1001, 2001), C('OO', 3001, 2001), C('OP', 4001, 3001, 'DiffuseColor'), C('OP', 4002, 3001, 'NormalMap')] }])
}

function caso2 () {
  const V = [0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 2, 0, 0, 3, 0, 0, 3.2, 0, 0.6, 2.5, 0, 1.1, 1.8, 0, 0.6]
  const PVI = [0, 3, 2, ~1, 4, 8, 7, 6, ~5]
  const UVs = [0, 0, 0, 1, 1, 1, 1, 0, 0.2, 0, 0, 0.6, 0.5, 1, 1, 0.6, 0.8, 0]
  const UVI = [0, 1, 2, 3, 4, 5, 6, 7, 8]
  const geo = { n: 'Geometry', p: [L(11), nm('Chao', 'Geometry'), S('Mesh')], k: [
    { n: 'Vertices', p: [DA(V, false)] },
    { n: 'PolygonVertexIndex', p: [IA(PVI, false)] },
    { n: 'LayerElementUV', p: [I(0)], k: [{ n: 'MappingInformationType', p: [S('ByPolygonVertex')] }, { n: 'ReferenceInformationType', p: [S('IndexToDirect')] }, { n: 'UV', p: [DA(UVs, false)] }, { n: 'UVIndex', p: [IA(UVI, false)] }] },
    { n: 'LayerElementMaterial', p: [I(0)], k: [{ n: 'MappingInformationType', p: [S('ByPolygon')] }, { n: 'ReferenceInformationType', p: [S('IndexToDirect')] }, { n: 'Materials', p: [IA([0, 1], false)] }] }
  ] }
  const model = { n: 'Model', p: [L(21), nm('Chao', 'Model'), S('Mesh')], k: [P70(P('Lcl Scaling', 'Lcl Scaling', D(100), D(100), D(100)))] }
  const m1 = { n: 'Material', p: [L(31), nm('Azul', 'Material'), S('')], k: [P70(P('DiffuseColor', 'Color', D(0.1), D(0.3), D(0.9)))] }
  const m2 = { n: 'Material', p: [L(32), nm('Xadrez', 'Material'), S('')], k: [P70()] }
  const tex = { n: 'Texture', p: [L(41), nm('Xadrez', 'Texture'), S('')], k: [{ n: 'FileName', p: [S('xadrez.png')] }, { n: 'RelativeFilename', p: [S('xadrez.png')] }] }
  const img = png(16, 16, (x, y) => ((x >> 2) + (y >> 2)) % 2 ? [250, 220, 40, 255] : [30, 30, 30, 255])
  const vid = { n: 'Video', p: [L(51), nm('Xadrez', 'Video'), S('Clip')], k: [{ n: 'Content', p: [R(img)] }] }
  const gs = { n: 'GlobalSettings', p: [], k: [P70(P('UpAxis', 'int', I(1)), P('UpAxisSign', 'int', I(1)), P('FrontAxis', 'int', I(2)), P('FrontAxisSign', 'int', I(1)), P('CoordAxis', 'int', I(0)), P('CoordAxisSign', 'int', I(1)), P('UnitScaleFactor', 'double', D(1)))] }
  const C = (a, b, c, d) => ({ n: 'C', p: d ? [S(a), L(b), L(c), S(d)] : [S(a), L(b), L(c)] })
  return fbx(7500, [gs, { n: 'Objects', p: [], k: [geo, model, m1, m2, tex, vid] }, { n: 'Connections', p: [], k: [C('OO', 21, 0), C('OO', 11, 21), C('OO', 31, 21), C('OO', 32, 21), C('OP', 41, 32, 'DiffuseColor'), C('OO', 51, 41)] }])
}

const madeira = (x, y) => {
  const v = 120 + Math.round(30 * Math.sin(x * 0.4 + Math.sin(y * 0.15) * 2))
  return [v + 50, v - 10, 30, 255]
}
fs.writeFileSync(path.join(OUT, 'fbx-max.zip'), zip([
  ['Caixote/source/caixote.fbx', caso1()],
  ['Caixote/maps/Caixote_Diffuse.png', png(64, 64, madeira)],
  ['Caixote/maps/Caixote_Normal.png', png(32, 32, () => [128, 128, 255, 255])],
  ['Caixote/license.txt', 'CC0']
]))
fs.writeFileSync(path.join(OUT, 'fbx-embutido.fbx'), caso2())
fs.writeFileSync(path.join(OUT, 'fbx-ascii.fbx'), '; FBX 7.3.0 project file\n; ----------------------------------------------------\nFBXHeaderExtension:  {\n}\n')
for (const f of ['fbx-max.zip', 'fbx-embutido.fbx', 'fbx-ascii.fbx']) console.log(f, fs.statSync(path.join(OUT, f)).size)

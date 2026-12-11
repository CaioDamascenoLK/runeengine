const fs = require('fs')
const path = require('path')
const W = 64
const mipData = (name, color, embed) => {
  const head = Buffer.alloc(40)
  head.write(name, 0, 'latin1')
  head.writeUInt32LE(W, 16); head.writeUInt32LE(W, 20)
  if (!embed) return head
  const sizes = [W * W, W * W / 4, W * W / 16, W * W / 64]
  let off = 40
  const offs = sizes.map(sz => { const o = off; off += sz; return o })
  offs.forEach((o, i) => head.writeUInt32LE(o, 24 + i * 4))
  const pix = sizes.map((sz, l) => { const b = Buffer.alloc(sz); const w = W >> l; for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) b[y * w + x] = ((x >> (3 - Math.min(l, 2))) + (y >> (3 - Math.min(l, 2)))) % 2 ? 1 : 2; return b })
  const pal = Buffer.alloc(2 + 768)
  pal.writeUInt16LE(256, 0)
  pal[2 + 3] = color[0]; pal[2 + 4] = color[1]; pal[2 + 5] = color[2]
  pal[2 + 6] = color[0] >> 1; pal[2 + 7] = color[1] >> 1; pal[2 + 8] = color[2] >> 1
  pal[2 + 765] = 0; pal[2 + 766] = 0; pal[2 + 767] = 255
  return Buffer.concat([head, ...pix, pal, Buffer.alloc(2)])
}
const tex = [mipData('floor_sand', [210, 180, 120], true), mipData('wall_brick', [170, 90, 60], false), mipData('sky', [0, 0, 0], true), mipData('crate', [140, 100, 50], true)]
const V = [], planes = [], faces = [], texinfo = [], edges = [[0, 0]], surf = [], models = []
const addFace = (pts, n, ti) => {
  const d = pts[0][0] * n[0] + pts[0][1] * n[1] + pts[0][2] * n[2]
  planes.push([...n, d, 0])
  const first = surf.length
  pts.forEach((p, i) => {
    V.push(p)
    const vi = V.length - 1
    const nxt = i === pts.length - 1 ? V.length - pts.length : vi + 1
    edges.push([vi, nxt])
    surf.push(edges.length - 1)
  })
  faces.push({ plane: planes.length - 1, side: 0, first, n: pts.length, ti })
}
texinfo.push({ s: [1, 0, 0], ss: 0, t: [0, -1, 0], ts: 0, mip: 0 })
texinfo.push({ s: [1, 0, 0], ss: 0, t: [0, 0, -1], ts: 0, mip: 1 })
texinfo.push({ s: [0, 1, 0], ss: 0, t: [0, 0, -1], ts: 0, mip: 1 })
texinfo.push({ s: [1, 0, 0], ss: 0, t: [0, -1, 0], ts: 0, mip: 2 })
texinfo.push({ s: [1, 0, 0], ss: 0, t: [0, 0, -1], ts: 0, mip: 3 })
texinfo.push({ s: [0, 1, 0], ss: 0, t: [0, 0, -1], ts: 0, mip: 3 })
const S = 512, H = 256
const cw = q => q.slice().reverse()
addFace(cw([[-S, -S, 0], [S, -S, 0], [S, S, 0], [-S, S, 0]]), [0, 0, 1], 0)
addFace(cw([[-S, S, H], [S, S, H], [S, -S, H], [-S, -S, H]]), [0, 0, -1], 3)
addFace(cw([[-S, S, 0], [S, S, 0], [S, S, H], [-S, S, H]]), [0, -1, 0], 1)
addFace(cw([[S, -S, 0], [-S, -S, 0], [-S, -S, H], [S, -S, H]]), [0, 1, 0], 1)
addFace(cw([[S, S, 0], [S, -S, 0], [S, -S, H], [S, S, H]]), [-1, 0, 0], 2)
addFace(cw([[-S, -S, 0], [-S, S, 0], [-S, S, H], [-S, -S, H]]), [1, 0, 0], 2)
models.push({ first: 0, n: faces.length })
const f0 = faces.length
const box = (x0, y0, x1, y1, z1, ti) => {
  addFace(cw([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]), [0, 0, 1], ti)
  addFace(cw([[x0, y0, 0], [x1, y0, 0], [x1, y0, z1], [x0, y0, z1]]), [0, -1, 0], ti)
  addFace(cw([[x1, y1, 0], [x0, y1, 0], [x0, y1, z1], [x1, y1, z1]]), [0, 1, 0], ti)
  addFace(cw([[x1, y0, 0], [x1, y1, 0], [x1, y1, z1], [x1, y0, z1]]), [1, 0, 0], ti + 1)
  addFace(cw([[x0, y1, 0], [x0, y0, 0], [x0, y0, z1], [x0, y1, z1]]), [-1, 0, 0], ti + 1)
}
box(100, 100, 164, 164, 64, 4)
models.push({ first: f0, n: faces.length - f0 })
const light = []
let lightLen = 0
const solve3 = (A, bvec) => {
  const det = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  const D = det(A)
  return [0, 1, 2].map(c => det(A.map((r, i) => r.map((v, j) => j === c ? bvec[i] : v))) / D)
}
const LP = [-250, -250, 180]
const crate = [[100, 100, 0], [164, 164, 64]]
const segBox = (a, b) => {
  let t0 = 0, t1 = 1
  for (let k = 0; k < 3; k++) {
    const d = b[k] - a[k]
    if (Math.abs(d) < 1e-9) { if (a[k] < crate[0][k] || a[k] > crate[1][k]) return false; continue }
    let u0 = (crate[0][k] - a[k]) / d, u1 = (crate[1][k] - a[k]) / d
    if (u0 > u1) [u0, u1] = [u1, u0]
    t0 = Math.max(t0, u0); t1 = Math.min(t1, u1)
    if (t0 > t1) return false
  }
  return true
}
faces.forEach(f => {
  const T = texinfo[f.ti]
  const pl = planes[f.plane]
  const n = pl.slice(0, 3)
  if (T.mip === 2) { f.st = [255, 255, 255, 255]; f.lo = -1; return }
  const pts = []
  for (let j = 0; j < f.n; j++) { const se = surf[f.first + j]; pts.push(V[se >= 0 ? edges[se][0] : edges[-se][1]]) }
  const sv = pts.map(p => p[0] * T.s[0] + p[1] * T.s[1] + p[2] * T.s[2] + T.ss)
  const tv = pts.map(p => p[0] * T.t[0] + p[1] * T.t[1] + p[2] * T.t[2] + T.ts)
  const bs = Math.floor(Math.min(...sv) / 16), bt = Math.floor(Math.min(...tv) / 16)
  const w = Math.ceil(Math.max(...sv) / 16) - bs + 1, h = Math.ceil(Math.max(...tv) / 16) - bt + 1
  const data = Buffer.alloc(w * h * 3)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const p = solve3([T.s, T.t, n], [(bs + i) * 16 - T.ss, (bt + j) * 16 - T.ts, pl[3]])
    const v = [LP[0] - p[0], LP[1] - p[1], LP[2] - p[2]]
    const dist = Math.hypot(...v)
    const ndl = Math.max(0, (n[0] * v[0] + n[1] * v[1] + n[2] * v[2]) / dist)
    const att = Math.max(0, 1 - dist / 1100)
    const q = [p[0] + n[0] * 0.5, p[1] + n[1] * 0.5, p[2] + n[2] * 0.5]
    const sh = segBox(q, LP) ? 0.12 : 1
    const val = 22 + 233 * ndl * att * sh
    const o = (j * w + i) * 3
    data[o] = Math.min(255, Math.round(val)); data[o + 1] = Math.min(255, Math.round(val * 0.82)); data[o + 2] = Math.min(255, Math.round(val * 0.55))
  }
  f.st = [0, 255, 255, 255]; f.lo = lightLen
  light.push(data); lightLen += data.length
})
const ents = '{\n"classname" "worldspawn"\n"wad" "\\\\sierra\\\\cstrike\\\\teste.wad"\n"skyname" "desert"\n}\n{\n"classname" "info_player_start"\n"origin" "-200 -200 36"\n"angle" "90"\n}\n{\n"classname" "func_wall"\n"model" "*1"\n}\n'
const lump = []
const buf = (n, fn) => { const b = Buffer.alloc(n); fn(b); return b }
lump[0] = Buffer.concat([Buffer.from(ents, 'latin1'), Buffer.alloc(1)])
lump[1] = Buffer.concat(planes.map(p => buf(20, b => { b.writeFloatLE(p[0], 0); b.writeFloatLE(p[1], 4); b.writeFloatLE(p[2], 8); b.writeFloatLE(p[3], 12); b.writeInt32LE(p[4], 16) })))
const texOffs = []
let to = 4 + tex.length * 4
for (const t of tex) { texOffs.push(to); to += t.length }
lump[2] = Buffer.concat([buf(4 + tex.length * 4, b => { b.writeInt32LE(tex.length, 0); texOffs.forEach((o, i) => b.writeInt32LE(o, 4 + i * 4)) }), ...tex])
lump[3] = Buffer.concat(V.map(v => buf(12, b => { b.writeFloatLE(v[0], 0); b.writeFloatLE(v[1], 4); b.writeFloatLE(v[2], 8) })))
lump[4] = Buffer.alloc(0)
lump[5] = Buffer.alloc(0)
lump[6] = Buffer.concat(texinfo.map(t => buf(40, b => { [t.s[0], t.s[1], t.s[2], t.ss, t.t[0], t.t[1], t.t[2], t.ts].forEach((v, i) => b.writeFloatLE(v, i * 4)); b.writeUInt32LE(t.mip, 32); b.writeUInt32LE(0, 36) })))
lump[7] = Buffer.concat(faces.map(f => buf(20, b => { b.writeUInt16LE(f.plane, 0); b.writeUInt16LE(f.side, 2); b.writeUInt32LE(f.first, 4); b.writeUInt16LE(f.n, 8); b.writeUInt16LE(f.ti, 10); f.st.forEach((x, i) => { b[12 + i] = x }); b.writeInt32LE(f.lo, 16) })))
lump[8] = Buffer.concat(light)
lump[9] = Buffer.alloc(0)
lump[10] = Buffer.alloc(0)
lump[11] = Buffer.alloc(0)
lump[12] = Buffer.concat(edges.map(e => buf(4, b => { b.writeUInt16LE(e[0], 0); b.writeUInt16LE(e[1], 2) })))
lump[13] = Buffer.concat(surf.map(s => buf(4, b => b.writeInt32LE(s, 0))))
lump[14] = Buffer.concat(models.map(m => buf(64, b => { b.writeInt32LE(m.first, 56); b.writeInt32LE(m.n, 60) })))
let off = 4 + 15 * 8
const header = buf(off, b => { b.writeInt32LE(30, 0); lump.forEach((l, i) => { b.writeInt32LE(off, 4 + i * 8); b.writeInt32LE(l.length, 8 + i * 8); off += Math.ceil(l.length / 4) * 4 }) })
const body = Buffer.concat(lump.map(l => Buffer.concat([l, Buffer.alloc((4 - l.length % 4) % 4)])))
fs.writeFileSync(path.join(__dirname, 'assets', 'teste.bsp'), Buffer.concat([header, body]))
const wt = mipData('WALL_BRICK', [170, 90, 60], true)
const wadHead = Buffer.alloc(12)
wadHead.write('WAD3', 0, 'latin1'); wadHead.writeInt32LE(1, 4); wadHead.writeInt32LE(12 + wt.length, 8)
const dir = Buffer.alloc(32)
dir.writeInt32LE(12, 0); dir.writeInt32LE(wt.length, 4); dir.writeInt32LE(wt.length, 8); dir[12] = 0x43; dir.write('WALL_BRICK', 16, 'latin1')
fs.writeFileSync(path.join(__dirname, 'assets', 'teste.wad'), Buffer.concat([wadHead, wt, dir]))
console.log('light bytes', lightLen)
console.log('bsp', fs.statSync(path.join(__dirname, 'assets', 'teste.bsp')).size, 'faces', faces.length, 'verts', V.length)
const tga = (col, mark) => {
  const S2 = 64
  const b = Buffer.alloc(18 + S2 * S2 * 3)
  b[2] = 2; b.writeUInt16LE(S2, 12); b.writeUInt16LE(S2, 14); b[16] = 24; b[17] = 0
  for (let row = 0; row < S2; row++) for (let x = 0; x < S2; x++) {
    const yTop = S2 - 1 - row
    let c = col
    if (mark && yTop < 10 && x >= 27 && x < 37) c = [0, 0, 0]
    if (mark && x < 8 && yTop >= 28 && yTop < 36) c = [255, 255, 255]
    const o = 18 + (row * S2 + x) * 3
    b[o] = c[2]; b[o + 1] = c[1]; b[o + 2] = c[0]
  }
  return b
}
const faces6 = { rt: [220, 40, 40], lf: [40, 200, 60], bk: [40, 70, 220], ft: [230, 210, 40], up: [150, 210, 255], dn: [120, 80, 40] }
for (const [k, c] of Object.entries(faces6)) fs.writeFileSync(path.join(__dirname, 'assets', 'desert' + k + '.tga'), tga(c, true))
console.log('sky tga ok')

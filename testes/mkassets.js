const fs = require('fs')
const zlib = require('zlib')
const path = require('path')
const OUT = path.join(__dirname, 'assets')
const crcT = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
function png (w, h, px) {
  const raw = Buffer.alloc((w * 4 + 1) * h)
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) raw[y * (w * 4 + 1) + 1 + x * 4 + c] = px(x, y)[c] }
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]) }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}
function glb (json, bin) {
  const js = Buffer.from(JSON.stringify(json))
  const jl = Math.ceil(js.length / 4) * 4
  const bl = Math.ceil(bin.length / 4) * 4
  const out = Buffer.alloc(12 + 8 + jl + 8 + bl)
  out.writeUInt32LE(0x46546C67, 0); out.writeUInt32LE(2, 4); out.writeUInt32LE(out.length, 8)
  out.writeUInt32LE(jl, 12); out.writeUInt32LE(0x4E4F534A, 16); js.copy(out, 20); for (let i = 20 + js.length; i < 20 + jl; i++) out[i] = 32
  out.writeUInt32LE(bl, 20 + jl); out.writeUInt32LE(0x004E4942, 24 + jl); bin.copy(out, 28 + jl)
  return out
}
class B {
  constructor () { this.parts = []; this.len = 0; this.views = []; this.acc = [] }
  add (buf, target) { const pad = (4 - this.len % 4) % 4; if (pad) { this.parts.push(Buffer.alloc(pad)); this.len += pad } this.views.push({ buffer: 0, byteOffset: this.len, byteLength: buf.length, target }); this.parts.push(buf); this.len += buf.length; return this.views.length - 1 }
  f32 (arr, type, mm) { const b = Buffer.from(new Float32Array(arr).buffer); const v = this.add(b, 34962); const nc = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[type]; const a = { bufferView: v, componentType: 5126, count: arr.length / nc, type }; if (mm) { const mn = [], mx = []; for (let c = 0; c < nc; c++) { let lo = Infinity, hi = -Infinity; for (let i = c; i < arr.length; i += nc) { lo = Math.min(lo, arr[i]); hi = Math.max(hi, arr[i]) } mn.push(lo); mx.push(hi) } a.min = mn; a.max = mx } this.acc.push(a); return this.acc.length - 1 }
  u16 (arr, type, target) { const b = Buffer.from(new Uint16Array(arr).buffer); const v = this.add(b, target); const nc = { SCALAR: 1, VEC4: 4 }[type]; this.acc.push({ bufferView: v, componentType: 5123, count: arr.length / nc, type }); return this.acc.length - 1 }
  bin () { return Buffer.concat(this.parts) }
}
function boxMesh (P, N, U, I, J, W, c, s, joint, segs) {
  const [cx, cy, cz] = c, [sx, sy, sz] = s
  const nseg = segs || 1
  const faces = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]]
  for (const [n, u, v] of faces) {
    const base = P.length / 3
    const nu = n[1] === 0 && v[1] === 1 ? 1 : 1
    const nv = v[1] !== 0 ? nseg : 1
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const a = i / nu - 0.5, b = j / nv - 0.5
      const p = [0, 1, 2].map(k => [cx, cy, cz][k] + (n[k] * 0.5 + u[k] * a + v[k] * b) * [sx, sy, sz][k])
      P.push(...p); N.push(...n); U.push(i / nu, 1 - j / nv)
      const jw = joint(p)
      J.push(...jw[0]); W.push(...jw[1])
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = base + j * (nu + 1) + i, b = a + 1, d = a + (nu + 1), e = d + 1
      I.push(a, b, e, a, e, d)
    }
  }
}
function makeArm () {
  const P = [], N = [], U = [], I = [], J = [], W = []
  const jw = p => {
    const y = p[1]
    const t = Math.max(0, Math.min(2, y / 0.6666))
    const k = Math.floor(Math.min(1.999, t))
    const f = t - k
    const w0 = f < 0.5 ? 1 - Math.max(0, f - 0.3) * 2.5 : Math.max(0, 0.7 - f) * 2.5
    if (y < 0.5666) return [[0, 1, 0, 0], [1, 0, 0, 0]]
    if (y > 1.4666) return [[2, 1, 0, 0], [1, 0, 0, 0]]
    if (y < 0.7666) { const s = (y - 0.5666) / 0.2; return [[0, 1, 0, 0], [1 - s, s, 0, 0]] }
    if (y < 1.2333) return [[1, 0, 0, 0], [1, 0, 0, 0]]
    { const s = (y - 1.2333) / 0.2333; return [[1, 2, 0, 0], [1 - s, s, 0, 0]] }
  }
  boxMesh(P, N, U, I, J, W, [0, 1, 0], [0.3, 2, 0.3], jw, 12)
  const b = new B()
  const pos = b.f32(P, 'VEC3', true), nor = b.f32(N, 'VEC3'), uv = b.f32(U, 'VEC2'), joi = b.u16(J, 'VEC4', 34962), wei = b.f32(W, 'VEC4'), ind = b.u16(I, 'SCALAR', 34963)
  const ibm = b.f32([].concat(...[0, 0.6666, 1.3333].map(y => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -y, 0, 1])), 'MAT4')
  const times = b.f32([0, 0.5, 1], 'SCALAR', true)
  const q = d => { const r = d * Math.PI / 360; return [0, 0, Math.sin(r), Math.cos(r)] }
  const rot1 = b.f32([...q(0), ...q(35), ...q(0)], 'VEC4')
  const rot2 = b.f32([...q(0), ...q(50), ...q(0)], 'VEC4')
  const img = png(8, 8, (x, y) => (x + y) % 2 ? [230, 120, 40, 255] : [60, 40, 120, 255])
  const iv = b.add(img)
  const json = {
    asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0, 4] }],
    nodes: [{ name: 'Armature', children: [1] }, { name: 'base', translation: [0, 0, 0], children: [2] }, { name: 'meio', translation: [0, 0.6666, 0], children: [3] }, { name: 'ponta', translation: [0, 0.6667, 0] }, { name: 'Braco', mesh: 0, skin: 0 }],
    meshes: [{ name: 'Braco', primitives: [{ attributes: { POSITION: pos, NORMAL: nor, TEXCOORD_0: uv, JOINTS_0: joi, WEIGHTS_0: wei }, indices: ind, material: 0 }] }],
    materials: [{ name: 'xadrez', pbrMetallicRoughness: { baseColorTexture: { index: 0 }, baseColorFactor: [1, 1, 1, 1] } }],
    textures: [{ source: 0 }], images: [{ name: 'xadrez', mimeType: 'image/png', bufferView: iv }],
    skins: [{ joints: [1, 2, 3], inverseBindMatrices: ibm, skeleton: 1 }],
    animations: [{ name: 'dobrar', channels: [{ sampler: 0, target: { node: 2, path: 'rotation' } }, { sampler: 1, target: { node: 3, path: 'rotation' } }], samplers: [{ input: times, output: rot1 }, { input: times, output: rot2 }] }],
    accessors: b.acc, bufferViews: b.views, buffers: [{ byteLength: 0 }]
  }
  const bin = b.bin()
  json.buffers[0].byteLength = Math.ceil(bin.length / 4) * 4
  return glb(json, bin)
}
function makeHuman (withAnim) {
  const P = [], N = [], U = [], I = [], J = [], W = []
  const names = ['Hips', 'Spine', 'Spine1', 'Neck', 'Head', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand']
  const par = { Hips: -1, Spine: 'Hips', Spine1: 'Spine', Neck: 'Spine1', Head: 'Neck', LeftUpLeg: 'Hips', LeftLeg: 'LeftUpLeg', LeftFoot: 'LeftLeg', RightUpLeg: 'Hips', RightLeg: 'RightUpLeg', RightFoot: 'RightLeg', LeftArm: 'Spine1', LeftForeArm: 'LeftArm', LeftHand: 'LeftForeArm', RightArm: 'Spine1', RightForeArm: 'RightArm', RightHand: 'RightForeArm' }
  const pos = { Hips: [0, 0.95, 0], Spine: [0, 1.1, 0], Spine1: [0, 1.3, 0], Neck: [0, 1.5, 0], Head: [0, 1.58, 0], LeftUpLeg: [0.1, 0.92, 0], LeftLeg: [0.1, 0.5, 0], LeftFoot: [0.1, 0.08, 0], RightUpLeg: [-0.1, 0.92, 0], RightLeg: [-0.1, 0.5, 0], RightFoot: [-0.1, 0.08, 0], LeftArm: [0.2, 1.42, 0], LeftForeArm: [0.48, 1.42, 0], LeftHand: [0.74, 1.42, 0], RightArm: [-0.2, 1.42, 0], RightForeArm: [-0.48, 1.42, 0], RightHand: [-0.74, 1.42, 0] }
  const ji = n => names.indexOf(n)
  const rig = j => () => [[j, 0, 0, 0], [1, 0, 0, 0]]
  const split = (j1, j2, ax, at, w) => p => { const s = Math.max(0, Math.min(1, (p[ax] - (at - w)) / (2 * w))); return [[j1, j2, 0, 0], [1 - s, s, 0, 0]] }
  boxMesh(P, N, U, I, J, W, [0, 1.2, 0], [0.36, 0.56, 0.22], p => p[1] < 1.2 ? [[ji('Hips'), ji('Spine'), 0, 0], [1 - Math.max(0, Math.min(1, (p[1] - 0.95) / 0.3)), Math.max(0, Math.min(1, (p[1] - 0.95) / 0.3)), 0, 0]] : [[ji('Spine'), ji('Spine1'), 0, 0], [1 - Math.max(0, Math.min(1, (p[1] - 1.2) / 0.2)), Math.max(0, Math.min(1, (p[1] - 1.2) / 0.2)), 0, 0]], 6)
  boxMesh(P, N, U, I, J, W, [0, 1.66, 0], [0.22, 0.24, 0.22], rig(ji('Head')), 2)
  for (const [sd, sx] of [['Left', 1], ['Right', -1]]) {
    boxMesh(P, N, U, I, J, W, [0.1 * sx, 0.5, 0], [0.14, 0.84, 0.14], split(ji(sd + 'UpLeg'), ji(sd + 'Leg'), 1, 0.5, 0.06), 8)
    boxMesh(P, N, U, I, J, W, [0.1 * sx, 0.04, 0.05], [0.14, 0.08, 0.26], rig(ji(sd + 'Foot')), 1)
  }
  const armJ = (sd, sx) => p => { const x = p[0] * sx; if (x < 0.48) return [[ji(sd + 'Arm'), ji(sd + 'ForeArm'), 0, 0], [1 - Math.max(0, (x - 0.43) / 0.1), Math.max(0, (x - 0.43) / 0.1), 0, 0]]; if (x < 0.7) return [[ji(sd + 'ForeArm'), 0, 0, 0], [1, 0, 0, 0]]; return [[ji(sd + 'Hand'), 0, 0, 0], [1, 0, 0, 0]] }
  const P0 = P.length
  for (const [sd, sx] of [['Left', 1], ['Right', -1]]) {
    const before = P.length
    boxMesh(P, N, U, I, J, W, [0.5 * sx, 1.42, 0], [0.12, 0.6, 0.12], () => [[0, 0, 0, 0], [1, 0, 0, 0]], 10)
    for (let k = before; k < P.length; k += 3) { const x = P[k], y = P[k + 1]; P[k] = 0.5 * sx + sx * (y - 1.42); P[k + 1] = 1.42 - sx * (x - 0.5 * sx); const nx = N[k], ny = N[k + 1]; N[k] = sx * ny; N[k + 1] = -sx * nx }
    for (let k = before / 3; k < P.length / 3; k++) { const p = [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]]; const jw = armJ(sd, sx)(p); J.splice(k * 4, 4, ...jw[0]); W.splice(k * 4, 4, ...jw[1]) }
  }
  void P0
  const b = new B()
  const posA = b.f32(P, 'VEC3', true), nor = b.f32(N, 'VEC3'), uv = b.f32(U, 'VEC2'), joi = b.u16(J, 'VEC4', 34962), wei = b.f32(W, 'VEC4'), ind = b.u16(I, 'SCALAR', 34963)
  const world = n => pos[n]
  const nodes = names.map(n => { const p = par[n]; const w = world(n); const pw = p === -1 ? [0, 0, 0] : world(p); return { name: 'mixamorig:' + n, translation: [w[0] - pw[0], w[1] - pw[1], w[2] - pw[2]], children: names.filter(c => par[c] === n).map(ji) } })
  const ibm = b.f32([].concat(...names.map(n => { const w = world(n); return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -w[0], -w[1], -w[2], 1] })), 'MAT4')
  nodes.push({ name: 'Boneco', mesh: 0, skin: 0 })
  const anims = []
  const qx = d => { const r = d * Math.PI / 360; return [Math.sin(r), 0, 0, Math.cos(r)] }
  const qz = d => { const r = d * Math.PI / 360; return [0, 0, Math.sin(r), Math.cos(r)] }
  if (withAnim === 'idle') {
    const t = b.f32([0, 1, 2], 'SCALAR', true)
    anims.push({ name: 'Idle', channels: [{ sampler: 0, target: { node: ji('Spine1'), path: 'rotation' } }, { sampler: 1, target: { node: ji('LeftArm'), path: 'rotation' } }, { sampler: 2, target: { node: ji('RightArm'), path: 'rotation' } }], samplers: [{ input: t, output: b.f32([...qx(0), ...qx(4), ...qx(0)], 'VEC4') }, { input: t, output: b.f32([...qz(-60), ...qz(-66), ...qz(-60)], 'VEC4') }, { input: t, output: b.f32([...qz(60), ...qz(66), ...qz(60)], 'VEC4') }] })
  }
  if (withAnim === 'walk') {
    const t = b.f32([0, 0.5, 1], 'SCALAR', true)
    anims.push({ name: 'mixamo.com', channels: [{ sampler: 0, target: { node: ji('LeftUpLeg'), path: 'rotation' } }, { sampler: 1, target: { node: ji('RightUpLeg'), path: 'rotation' } }, { sampler: 2, target: { node: ji('Hips'), path: 'translation' } }], samplers: [{ input: t, output: b.f32([...qx(-30), ...qx(30), ...qx(-30)], 'VEC4') }, { input: t, output: b.f32([...qx(30), ...qx(-30), ...qx(30)], 'VEC4') }, { input: t, output: b.f32([0, 0.93, 0, 0, 0.97, 0, 0, 0.93, 0], 'VEC3') }] })
  }
  const json = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0, nodes.length - 1] }], nodes, meshes: [{ name: 'Boneco', primitives: [{ attributes: { POSITION: posA, NORMAL: nor, TEXCOORD_0: uv, JOINTS_0: joi, WEIGHTS_0: wei }, indices: ind, material: 0 }] }], materials: [{ name: 'pele', pbrMetallicRoughness: { baseColorFactor: [0.85, 0.6, 0.45, 1] } }], skins: [{ joints: names.map(ji), inverseBindMatrices: ibm }], animations: anims, accessors: b.acc, bufferViews: b.views, buffers: [{ byteLength: 0 }] }
  if (!anims.length) delete json.animations
  const bin = b.bin()
  json.buffers[0].byteLength = Math.ceil(bin.length / 4) * 4
  return glb(json, bin)
}
fs.writeFileSync(path.join(OUT, 'braco.glb'), makeArm())
fs.writeFileSync(path.join(OUT, 'boneco.glb'), makeHuman('idle'))
fs.writeFileSync(path.join(OUT, 'boneco-andar.glb'), makeHuman('walk'))
const tex = png(16, 16, (x, y) => [180 + (x * 3) % 40, 90 + (y * 5) % 50, 60, 255])
const obj1 = ['mtllib casa.mtl', 'v -1 0 -1', 'v 1 0 -1', 'v 1 0 1', 'v -1 0 1', 'v -1 2 -1', 'v 1 2 -1', 'v 1 2 1', 'v -1 2 1', 'vt 0 0', 'vt 1 0', 'vt 1 1', 'vt 0 1', 'usemtl parede', 'f 1/1 2/2 6/3 5/4', 'f 2/1 3/2 7/3 6/4', 'f 3/1 4/2 8/3 7/4', 'f 4/1 1/2 5/3 8/4', 'f 5/1 6/2 7/3 8/4', 'f 4/1 3/2 2/3 1/4'].join('\n')
const mtl = ['newmtl parede', 'Kd 1 1 1', 'map_Kd ..\\texturas\\parede.png'].join('\n')
const obj2 = ['v 5 0 5', 'v 6 0 5', 'v 5.5 3 5.5', 'v 5 0 6', 'f 1 2 3', 'f 2 4 3', 'f 4 1 3', 'f 1 4 2'].join('\n')
function zip (files) {
  const parts = [], cd = []
  let off = 0
  for (const [name, data, deflate] of files) {
    const nm = Buffer.from(name)
    const comp = deflate ? zlib.deflateRawSync(data) : data
    const c = crc(data)
    const lh = Buffer.alloc(30)
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x800, 6); lh.writeUInt16LE(deflate ? 8 : 0, 8); lh.writeUInt32LE(c, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nm.length, 26)
    parts.push(lh, nm, comp)
    const ch = Buffer.alloc(46)
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x800, 8); ch.writeUInt16LE(deflate ? 8 : 0, 10); ch.writeUInt32LE(c, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(nm.length, 28); ch.writeUInt32LE(off, 42)
    cd.push(ch, nm)
    off += 30 + nm.length + comp.length
  }
  const cdb = Buffer.concat(cd)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cdb.length, 12); end.writeUInt32LE(off, 16)
  return Buffer.concat([...parts, cdb, end])
}
fs.writeFileSync(path.join(OUT, 'vila.zip'), zip([['vila/modelo/', Buffer.alloc(0), false], ['vila/modelo/casa.obj', Buffer.from(obj1), true], ['vila/modelo/casa.mtl', Buffer.from(mtl), true], ['vila/modelo/arvore.obj', Buffer.from(obj2), true], ['vila/texturas/parede.png', tex, false], ['vila/LEIA.txt', Buffer.from('teste'), true], ['__MACOSX/vila/._casa.obj', Buffer.from('x'), false]]))
fs.writeFileSync(path.join(OUT, 'personagem.zip'), zip([['personagem/braco.glb', makeArm(), true]]))
console.log(fs.readdirSync(OUT).map(f => f + ' ' + fs.statSync(path.join(OUT, f)).size).join('\n'))

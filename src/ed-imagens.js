const IMGDEC = {
  async decode (f) {
    const ext = String(f.name).split('.').pop().toLowerCase()
    const buf = await f.arrayBuffer()
    if (ext === 'tif' || ext === 'tiff') return this.tiff(buf)
    if (ext === 'dds') return this.dds(buf)
    if (ext === 'psd') return this.psd(buf)
    return null
  },
  async inflate (u8) {
    const ds = new DecompressionStream('deflate')
    const out = new Response(new Blob([u8]).stream().pipeThrough(ds))
    return new Uint8Array(await out.arrayBuffer())
  },
  packbits (src, max) {
    const out = new Uint8Array(max)
    let i = 0
    let o = 0
    while (i < src.length && o < max) {
      const n = (src[i] << 24) >> 24
      i++
      if (n >= 0) {
        let k = 0
        while (k <= n && o < max) {
          out[o++] = src[i++]
          k++
        }
      } else if (n !== -128) {
        const v = src[i++]
        let k = 0
        while (k < 1 - n && o < max) {
          out[o++] = v
          k++
        }
      }
    }
    return out
  },
  lzw (src, max) {
    const out = new Uint8Array(max)
    const pre = new Int32Array(4096)
    const suf = new Uint8Array(4096)
    const len = new Int32Array(4096)
    let k = 0
    while (k < 256) {
      pre[k] = -1
      suf[k] = k
      len[k] = 1
      k++
    }
    let next = 258
    let width = 9
    let pos = 0
    let old = -1
    let op = 0
    const total = src.length * 8
    const first = c => {
      let x = c
      while (pre[x] >= 0) x = pre[x]
      return suf[x]
    }
    const emit = c => {
      const L = len[c]
      let p = op + L - 1
      let x = c
      while (x >= 0) {
        if (p < max) out[p] = suf[x]
        p--
        x = pre[x]
      }
      op += L
    }
    while (pos + width <= total && op < max) {
      let code = 0
      let i = 0
      while (i < width) {
        code = (code << 1) | ((src[pos >> 3] >> (7 - (pos & 7))) & 1)
        pos++
        i++
      }
      if (code === 257) break
      if (code === 256) {
        next = 258
        width = 9
        old = -1
        continue
      }
      if (old < 0) {
        if (code > 255) break
        emit(code)
        old = code
        continue
      }
      if (code < next) {
        emit(code)
        if (next < 4096) {
          pre[next] = old
          suf[next] = first(code)
          len[next] = len[old] + 1
          next++
        }
      } else {
        if (next < 4096) {
          pre[next] = old
          suf[next] = first(old)
          len[next] = len[old] + 1
          next++
        }
        emit(Math.min(code, next - 1))
      }
      old = code
      if (next + 1 >= (1 << width) && width < 12) width++
    }
    return out
  },
  async tiff (buf) {
    const b = new Uint8Array(buf)
    if (b.length < 8) return null
    const le = b[0] === 0x49
    if (!le && b[0] !== 0x4d) return null
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength)
    const u16 = o => dv.getUint16(o, le)
    const u32 = o => dv.getUint32(o, le)
    if (u16(2) !== 42) return null
    const ifd = u32(4)
    const n = u16(ifd)
    const tag = {}
    let i = 0
    while (i < n) {
      const o = ifd + 2 + i * 12
      const id = u16(o)
      const ty = u16(o + 2)
      const cnt = u32(o + 4)
      const sz = ty === 3 || ty === 8 ? 2 : ty === 4 || ty === 9 || ty === 11 ? 4 : ty === 5 || ty === 10 || ty === 12 ? 8 : 1
      const at = cnt * sz > 4 ? u32(o + 8) : o + 8
      const vals = []
      let k = 0
      while (k < cnt && k < 200000 && at + k * sz + sz <= b.length) {
        vals.push(ty === 3 || ty === 8 ? u16(at + k * 2) : ty === 4 || ty === 9 ? u32(at + k * 4) : ty === 5 ? u32(at + k * 8) / (u32(at + k * 8 + 4) || 1) : b[at + k])
        k++
      }
      tag[id] = vals
      i++
    }
    const w = (tag[256] || [0])[0]
    const h = (tag[257] || [0])[0]
    if (!w || !h) return null
    const bits = (tag[258] || [1])[0]
    const comp = (tag[259] || [1])[0]
    const photo = (tag[262] || [2])[0]
    const spp = (tag[277] || [1])[0]
    const pred = (tag[317] || [1])[0]
    if ((tag[284] || [1])[0] !== 1 && spp > 1) return null
    if (bits !== 8 && bits !== 16 && !(bits === 1 && spp === 1)) return null
    if (![1, 5, 8, 32946, 32773].includes(comp)) return null
    const bps = bits === 16 ? 2 : 1
    const tiled = !!tag[322]
    const tw = tiled ? tag[322][0] : w
    const th = tiled ? tag[323][0] : (tag[278] || [h])[0]
    const offs = tiled ? tag[324] : tag[273]
    const cnts = tiled ? tag[325] : tag[279]
    if (!offs || !offs.length) return null
    const rowB = bits === 1 ? Math.ceil(tw / 8) : tw * spp * bps
    const full = new Uint8Array(w * h * spp * bps)
    const across = Math.ceil(w / tw)
    let s = 0
    while (s < offs.length) {
      const raw = b.subarray(offs[s], offs[s] + (cnts ? cnts[s] : b.length - offs[s]))
      const need = rowB * th
      let data
      if (comp === 1) data = raw
      else if (comp === 32773) data = this.packbits(raw, need)
      else if (comp === 5) data = this.lzw(raw, need)
      else data = await this.inflate(raw)
      if (pred === 2 && bps === 1 && bits === 8) {
        let y = 0
        while (y < th) {
          let x = spp
          while (x < tw * spp) {
            const at = y * rowB + x
            if (at < data.length) data[at] = (data[at] + data[at - spp]) & 255
            x++
          }
          y++
        }
      }
      const tx = tiled ? (s % across) * tw : 0
      const ty = tiled ? Math.floor(s / across) * th : s * th
      let y = 0
      while (y < th && ty + y < h) {
        if (bits === 1) {
          let x = 0
          while (x < tw && tx + x < w) {
            const bit = (data[y * rowB + (x >> 3)] >> (7 - (x & 7))) & 1
            full[(ty + y) * w + tx + x] = bit ? 255 : 0
            x++
          }
        } else {
          const len = Math.min(tw, w - tx) * spp * bps
          const from = y * rowB
          full.set(data.subarray(from, from + len), ((ty + y) * w + tx) * spp * bps)
        }
        y++
      }
      s++
    }
    const out = new Uint8ClampedArray(w * h * 4)
    const cmap = tag[320]
    const extra = tag[338] ? tag[338][0] : 0
    const smp = (p, c) => bps === 2 ? full[(p * spp + c) * 2 + (le ? 1 : 0)] : full[p * spp + c]
    let p = 0
    while (p < w * h) {
      const o = p * 4
      if (photo === 3 && cmap) {
        const ix = smp(p, 0)
        const N = cmap.length / 3
        out[o] = cmap[ix] >> 8
        out[o + 1] = cmap[N + ix] >> 8
        out[o + 2] = cmap[2 * N + ix] >> 8
        out[o + 3] = 255
      } else if (photo === 5 && spp >= 4) {
        const k = 255 - smp(p, 3)
        out[o] = (255 - smp(p, 0)) * k / 255
        out[o + 1] = (255 - smp(p, 1)) * k / 255
        out[o + 2] = (255 - smp(p, 2)) * k / 255
        out[o + 3] = 255
      } else if (spp >= 3) {
        out[o] = smp(p, 0)
        out[o + 1] = smp(p, 1)
        out[o + 2] = smp(p, 2)
        out[o + 3] = spp >= 4 ? smp(p, 3) : 255
        if (spp >= 4 && extra === 1 && out[o + 3] > 0) {
          const a = out[o + 3] / 255
          out[o] /= a
          out[o + 1] /= a
          out[o + 2] /= a
        }
      } else {
        const v = photo === 0 ? 255 - smp(p, 0) : smp(p, 0)
        out[o] = v
        out[o + 1] = v
        out[o + 2] = v
        out[o + 3] = spp === 2 ? smp(p, 1) : 255
      }
      p++
    }
    return { w, h, data: out }
  },
  c565 (v) {
    return [((v >> 11) & 31) * 255 / 31, ((v >> 5) & 63) * 255 / 63, (v & 31) * 255 / 31]
  },
  bloco (b, at, out, w, h, bx, by, quatro) {
    const c0 = b[at] | (b[at + 1] << 8)
    const c1 = b[at + 2] | (b[at + 3] << 8)
    const A = this.c565(c0)
    const B = this.c565(c1)
    const cs = [A.concat(255), B.concat(255)]
    if (c0 > c1 || quatro) {
      cs.push([0, 1, 2].map(j => (2 * A[j] + B[j]) / 3).concat(255), [0, 1, 2].map(j => (A[j] + 2 * B[j]) / 3).concat(255))
    } else cs.push([0, 1, 2].map(j => (A[j] + B[j]) / 2).concat(255), [0, 0, 0, 0])
    const bits = (b[at + 4] | (b[at + 5] << 8) | (b[at + 6] << 16) | (b[at + 7] << 24)) >>> 0
    let k = 0
    while (k < 16) {
      const x = bx + (k & 3)
      const y = by + (k >> 2)
      if (x < w && y < h) {
        const c = cs[(bits >>> (2 * k)) & 3]
        const o = (y * w + x) * 4
        out[o] = c[0]
        out[o + 1] = c[1]
        out[o + 2] = c[2]
        out[o + 3] = c[3]
      }
      k++
    }
  },
  alfa8 (b, at) {
    const a0 = b[at]
    const a1 = b[at + 1]
    const t = [a0, a1]
    if (a0 > a1) {
      let i = 1
      while (i < 7) {
        t.push(((7 - i) * a0 + i * a1) / 7)
        i++
      }
    } else {
      let i = 1
      while (i < 5) {
        t.push(((5 - i) * a0 + i * a1) / 5)
        i++
      }
      t.push(0, 255)
    }
    const lo = (b[at + 2] | (b[at + 3] << 8) | (b[at + 4] << 16)) >>> 0
    const hi = (b[at + 5] | (b[at + 6] << 8) | (b[at + 7] << 16)) >>> 0
    const res = []
    let k = 0
    while (k < 16) {
      res.push(t[k < 8 ? (lo >>> (3 * k)) & 7 : (hi >>> (3 * (k - 8))) & 7])
      k++
    }
    return res
  },
  dds (buf) {
    const b = new Uint8Array(buf)
    if (b.length < 128 || b[0] !== 0x44 || b[1] !== 0x44 || b[2] !== 0x53) return null
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength)
    const h = dv.getUint32(12, true)
    const w = dv.getUint32(16, true)
    const pfFlags = dv.getUint32(80, true)
    let four = String.fromCharCode(b[84], b[85], b[86], b[87])
    const rgbBits = dv.getUint32(88, true)
    const masks = [92, 96, 100, 104].map(o => dv.getUint32(o, true))
    let at = 128
    if (four === 'DX10') {
      const fmt = dv.getUint32(128, true)
      at = 148
      four = fmt === 71 || fmt === 72 ? 'DXT1' : fmt === 74 || fmt === 75 ? 'DXT3' : fmt === 77 || fmt === 78 ? 'DXT5' : fmt === 80 ? 'ATI1' : fmt === 83 ? 'ATI2' : fmt === 28 || fmt === 29 ? 'RGBA' : fmt === 87 || fmt === 91 ? 'BGRA' : '?'
    }
    if (!w || !h) return null
    const out = new Uint8ClampedArray(w * h * 4)
    const bw = Math.ceil(w / 4)
    const bh = Math.ceil(h / 4)
    const blocos = (size, fn) => {
      let by = 0
      while (by < bh) {
        let bx = 0
        while (bx < bw) {
          const o = at + (by * bw + bx) * size
          if (o + size > b.length) return
          fn(o, bx * 4, by * 4)
          bx++
        }
        by++
      }
    }
    const pinta = (bx, by, fn) => {
      let k = 0
      while (k < 16) {
        const x = bx + (k & 3)
        const y = by + (k >> 2)
        if (x < w && y < h) fn((y * w + x) * 4, k)
        k++
      }
    }
    if (four === 'DXT1') blocos(8, (o, bx, by) => this.bloco(b, o, out, w, h, bx, by, false))
    else if (four === 'DXT3' || four === 'DXT2') {
      blocos(16, (o, bx, by) => {
        this.bloco(b, o + 8, out, w, h, bx, by, true)
        pinta(bx, by, (p, k) => {
          out[p + 3] = ((b[o + (k >> 1)] >> ((k & 1) * 4)) & 15) * 17
        })
      })
    } else if (four === 'DXT5' || four === 'DXT4') {
      blocos(16, (o, bx, by) => {
        this.bloco(b, o + 8, out, w, h, bx, by, true)
        const a = this.alfa8(b, o)
        pinta(bx, by, (p, k) => {
          out[p + 3] = a[k]
        })
      })
    } else if (four === 'ATI1' || four === 'BC4U') {
      blocos(8, (o, bx, by) => {
        const a = this.alfa8(b, o)
        pinta(bx, by, (p, k) => {
          out[p] = a[k]
          out[p + 1] = a[k]
          out[p + 2] = a[k]
          out[p + 3] = 255
        })
      })
    } else if (four === 'ATI2' || four === 'BC5U') {
      blocos(16, (o, bx, by) => {
        const r = this.alfa8(b, o)
        const g = this.alfa8(b, o + 8)
        pinta(bx, by, (p, k) => {
          const x = r[k] / 127.5 - 1
          const y = g[k] / 127.5 - 1
          out[p] = r[k]
          out[p + 1] = g[k]
          out[p + 2] = (Math.sqrt(Math.max(0, 1 - x * x - y * y)) * 0.5 + 0.5) * 255
          out[p + 3] = 255
        })
      })
    } else if (four === 'RGBA' || four === 'BGRA' || (pfFlags & 0x40 && (rgbBits === 32 || rgbBits === 24))) {
      const bpp = four === 'RGBA' || four === 'BGRA' ? 4 : rgbBits / 8
      const ms = four === 'RGBA' ? [0xff, 0xff00, 0xff0000, 0xff000000] : four === 'BGRA' ? [0xff0000, 0xff00, 0xff, 0xff000000] : masks
      const sh = m => {
        let s = 0
        while (m && !((m >>> s) & 1) && s < 32) s++
        return s
      }
      const shifts = ms.map(sh)
      const temA = four === 'RGBA' || four === 'BGRA' || (pfFlags & 1)
      let p = 0
      while (p < w * h) {
        const o = at + p * bpp
        if (o + bpp > b.length) break
        const v = bpp === 4 ? dv.getUint32(o, true) : b[o] | (b[o + 1] << 8) | (b[o + 2] << 16)
        let c = 0
        while (c < 4) {
          const m = ms[c] >>> 0
          out[p * 4 + c] = c === 3 && !temA ? 255 : m ? ((v & m) >>> shifts[c]) * 255 / (m >>> shifts[c]) : 255
          c++
        }
        p++
      }
    } else return null
    return { w, h, data: out }
  },
  psd (buf) {
    const b = new Uint8Array(buf)
    if (b.length < 30 || b[0] !== 0x38 || b[1] !== 0x42 || b[2] !== 0x50 || b[3] !== 0x53) return null
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength)
    if (dv.getUint16(4) !== 1) return null
    const ch = dv.getUint16(12)
    const h = dv.getUint32(14)
    const w = dv.getUint32(18)
    const depth = dv.getUint16(22)
    const mode = dv.getUint16(24)
    if (depth !== 8 && depth !== 16) return null
    let at = 26
    at += 4 + dv.getUint32(at)
    at += 4 + dv.getUint32(at)
    at += 4 + dv.getUint32(at)
    const comp = dv.getUint16(at)
    at += 2
    const bps = depth / 8
    const row = w * bps
    const planos = []
    if (comp === 1) {
      const counts = []
      let i = 0
      while (i < ch * h) {
        counts.push(dv.getUint16(at + i * 2))
        i++
      }
      at += ch * h * 2
      let c = 0
      while (c < ch) {
        const pl = new Uint8Array(row * h)
        let y = 0
        while (y < h) {
          const n = counts[c * h + y]
          pl.set(this.packbits(b.subarray(at, at + n), row), y * row)
          at += n
          y++
        }
        planos.push(pl)
        c++
      }
    } else if (comp === 0) {
      let c = 0
      while (c < ch) {
        planos.push(b.subarray(at, at + row * h))
        at += row * h
        c++
      }
    } else return null
    const out = new Uint8ClampedArray(w * h * 4)
    const v = (c, p) => planos[c] ? planos[c][p * bps] : 255
    let p = 0
    while (p < w * h) {
      const o = p * 4
      if (mode === 3 && ch >= 3) {
        out[o] = v(0, p)
        out[o + 1] = v(1, p)
        out[o + 2] = v(2, p)
        out[o + 3] = ch >= 4 ? v(3, p) : 255
      } else if (mode === 4 && ch >= 4) {
        const k = v(3, p) / 255
        out[o] = v(0, p) * k
        out[o + 1] = v(1, p) * k
        out[o + 2] = v(2, p) * k
        out[o + 3] = 255
      } else {
        out[o] = v(0, p)
        out[o + 1] = v(0, p)
        out[o + 2] = v(0, p)
        out[o + 3] = ch >= 2 ? v(1, p) : 255
      }
      p++
    }
    return { w, h, data: out }
  }
}

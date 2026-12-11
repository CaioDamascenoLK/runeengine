import re
import struct
import sys
from pathlib import Path

RT_ICON = 3
RT_GROUP_ICON = 14
RT_VERSION = 16
LINGUA = 1033


def tokens(texto):
    out = []
    for m in re.finditer(r'"((?:[^"]|"")*)"|([A-Za-z_][A-Za-z0-9_]*)|(0[xX][0-9a-fA-F]+|\d+)|(,)', texto):
        if m.group(1) is not None:
            out.append(('s', m.group(1).replace('""', '"')))
        elif m.group(2) is not None:
            out.append(('w', m.group(2)))
        elif m.group(3) is not None:
            out.append(('n', int(m.group(3), 0)))
    return out


def ler_rc(caminho):
    pasta = Path(caminho).resolve().parent
    linhas = [ln for ln in Path(caminho).read_text(encoding='utf-8').splitlines() if not ln.strip().startswith('#')]
    t = tokens('\n'.join(linhas))
    i = 0
    rc = {'icones': [], 'outros': [], 'versao': None}

    def bloco():
        nonlocal i
        assert t[i] == ('w', 'BEGIN'), t[i]
        i += 1
        filhos = []
        while t[i] != ('w', 'END'):
            if t[i] == ('w', 'BLOCK'):
                nome = t[i + 1][1]
                i += 2
                filhos.append(('bloco', nome, bloco()))
            elif t[i] == ('w', 'VALUE'):
                nome = t[i + 1][1]
                i += 2
                vals = []
                while t[i][0] in ('s', 'n'):
                    vals.append(t[i])
                    i += 1
                filhos.append(('valor', nome, vals))
            else:
                raise SystemExit(f'nao entendi {t[i]!r} no {caminho}')
        i += 1
        return filhos

    while i < len(t):
        nome = t[i][1]
        tipo = t[i + 1]
        if tipo == ('w', 'ICON'):
            rc['icones'].append((nome, pasta / t[i + 2][1]))
            i += 3
        elif tipo == ('w', 'VERSIONINFO'):
            i += 2
            fixo = {}
            while t[i][0] == 'w' and t[i][1] != 'BEGIN':
                chave = t[i][1]
                i += 1
                nums = []
                while t[i][0] == 'n':
                    nums.append(t[i][1])
                    i += 1
                fixo[chave] = nums
            rc['versao'] = (nome, fixo, bloco())
        elif tipo[0] == 'n' and t[i + 2][0] == 's':
            rc['outros'].append((tipo[1], nome, (pasta / t[i + 2][1]).read_bytes()))
            i += 3
        else:
            raise SystemExit(f'nao entendi {tipo!r} no {caminho}')
    return rc


def pad(b, n=4):
    return b + b'\0' * (-len(b) % n)


def no(chave, valor, tam_valor, tipo, filhos):
    b = struct.pack('<HHH', 0, tam_valor, tipo) + (chave + '\0').encode('utf-16-le')
    b = pad(b) + valor
    for f in filhos:
        b = pad(b) + f
    return struct.pack('<H', len(b)) + b[2:]


def versao_bin(fixo, filhos):
    def quatro(chave):
        v = (fixo.get(chave, []) + [0, 0, 0, 0])[:4]
        return (v[0] << 16) | v[1], (v[2] << 16) | v[3]
    fms, fls = quatro('FILEVERSION')
    pms, pls = quatro('PRODUCTVERSION')
    um = lambda k, d=0: (fixo.get(k) or [d])[0]
    ffi = struct.pack('<13I', 0xFEEF04BD, 0x00010000, fms, fls, pms, pls, um('FILEFLAGSMASK', 0x3f), um('FILEFLAGS'), um('FILEOS', 0x40004), um('FILETYPE', 1), um('FILESUBTYPE'), 0, 0)

    def montar(f):
        if f[0] == 'bloco':
            return no(f[1], b'', 0, 1, [montar(x) for x in f[2]])
        vals = f[2]
        if vals and all(v[0] == 'n' for v in vals):
            dado = b''.join(struct.pack('<H', v[1]) for v in vals)
            return no(f[1], dado, len(dado), 0, [])
        texto = ''.join(str(v[1]) for v in vals)
        return no(f[1], (texto + '\0').encode('utf-16-le'), len(texto) + 1, 1, [])

    return no('VS_VERSION_INFO', ffi, len(ffi), 0, [montar(x) for x in filhos])


def icones(nome_grupo, arquivo, prox_id):
    d = Path(arquivo).read_bytes()
    _, tipo, n = struct.unpack_from('<HHH', d, 0)
    if tipo != 1:
        raise SystemExit(f'{arquivo} nao e um .ico')
    imgs = []
    grupo = struct.pack('<HHH', 0, 1, n)
    for k in range(n):
        w, h, cores, res, planos, bits, tam, off = struct.unpack_from('<BBBBHHII', d, 6 + k * 16)
        dado = d[off:off + tam]
        if not bits:
            bits = 32 if dado[:4] == b'\x89PNG' else struct.unpack_from('<H', dado, 14)[0]
        grupo += struct.pack('<BBBBHHIH', w, h, cores, res, planos or 1, bits, tam, prox_id)
        imgs.append((RT_ICON, prox_id, dado))
        prox_id += 1
    return imgs + [(RT_GROUP_ICON, nome_grupo, grupo)], prox_id


def gerar(rc_caminho, saida):
    rc = ler_rc(rc_caminho)
    blobs = []
    prox = 1
    for nome, arq in rc['icones']:
        lst, prox = icones(nome, arq, prox)
        blobs += lst
    for tipo, nome, dado in rc['outros']:
        blobs.append((tipo, nome, dado))
    if rc['versao']:
        nome, fixo, filhos = rc['versao']
        blobs.append((RT_VERSION, nome, versao_bin(fixo, filhos)))
    for b in blobs:
        if not isinstance(b[1], int):
            raise SystemExit('so nomes numericos sao aceitos no .rc')
    tipos = sorted({b[0] for b in blobs})
    por_tipo = {t: sorted(b[1] for b in blobs if b[0] == t) for t in tipos}
    t1 = 16 + 8 * len(tipos)
    off_tipo = {}
    pos = t1
    for t in tipos:
        off_tipo[t] = pos
        pos += 16 + 8 * len(por_tipo[t])
    off_nome = {}
    for t in tipos:
        for n in por_tipo[t]:
            off_nome[(t, n)] = pos
            pos += 24
    off_entrada = {}
    for t in tipos:
        for n in por_tipo[t]:
            off_entrada[(t, n)] = pos
            pos += 16
    s1 = bytearray(pos)
    dir_cab = lambda q: struct.pack('<IIHHHH', 0, 0, 0, 0, 0, q)
    s1[0:16] = dir_cab(len(tipos))
    for k, t in enumerate(tipos):
        struct.pack_into('<II', s1, 16 + k * 8, t, 0x80000000 | off_tipo[t])
        o = off_tipo[t]
        s1[o:o + 16] = dir_cab(len(por_tipo[t]))
        for j, n in enumerate(por_tipo[t]):
            struct.pack_into('<II', s1, o + 16 + j * 8, n, 0x80000000 | off_nome[(t, n)])
            o2 = off_nome[(t, n)]
            s1[o2:o2 + 16] = dir_cab(1)
            struct.pack_into('<II', s1, o2 + 16, LINGUA, off_entrada[(t, n)])
    s2 = bytearray()
    simbolos_r = []
    relocs = []
    for k, (t, n, dado) in enumerate(blobs):
        simbolos_r.append(len(s2))
        s2 += pad(dado, 8)
        e = off_entrada[(t, n)]
        struct.pack_into('<IIII', s1, e, 0, len(dado), 0, 0)
        relocs.append(struct.pack('<IIH', e, 5 + k, 3))
    p1 = 20 + 2 * 40
    prel = p1 + len(s1)
    p2 = prel + 10 * len(relocs)
    psym = p2 + len(s2)
    nsym = 5 + len(blobs)
    out = bytearray(struct.pack('<HHIIIHH', 0x8664, 2, 0, psym, nsym, 0, 0x100))
    out += struct.pack('<8sIIIIIIHHI', b'.rsrc$01', 0, 0, len(s1), p1, prel, 0, len(relocs), 0, 0x40000040)
    out += struct.pack('<8sIIIIIIHHI', b'.rsrc$02', 0, 0, len(s2), p2, 0, 0, 0, 0, 0x40000040)
    out += s1
    out += b''.join(relocs)
    out += s2
    sim = lambda nome, valor, secao, aux: struct.pack('<8sIhHBB', nome, valor, secao, 0, 3, aux)
    out += sim(b'@feat.00', 0x11, -1, 0)
    out += sim(b'.rsrc$01', 0, 1, 1)
    out += struct.pack('<IHHIHB3s', len(s1), len(relocs), 0, 0, 0, 0, b'')
    out += sim(b'.rsrc$02', 0, 2, 1)
    out += struct.pack('<IHHIHB3s', len(s2), 0, 0, 0, 0, 0, b'')
    for k, v in enumerate(simbolos_r):
        out += sim(f'$R{k:06d}'.encode(), v, 2, 0)
    out += struct.pack('<I', 0)
    Path(saida).write_bytes(bytes(out))
    return len(out)


if __name__ == '__main__':
    if len(sys.argv) != 3:
        raise SystemExit('uso: python3 tools/syso.py recursos.rc rsrc_windows_amd64.syso')
    print(gerar(sys.argv[1], sys.argv[2]), 'bytes')

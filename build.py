import base64
import gzip
import hashlib
import json
import os
import pathlib
import re
import shutil
import stat
import struct
import subprocess
import sys
import tarfile
import time
import zipfile

AQUI = pathlib.Path(__file__).resolve().parent
SRC = AQUI / 'src'
ART = AQUI / 'art'
DIST = AQUI / 'dist'
BUILD = AQUI / 'build'
STUB = AQUI / 'stub'
LAUNCHER = AQUI / 'launcher'
INST = AQUI / 'instalador'
EXEMPLOS = AQUI / 'exemplos'
RUNTIME = ['shader-material.js', 'r3d.js', 'r3d-gpu-pos.js', 'r3d-gpu-part.js', 'r3d-gpu-lago.js', 'r3d-gpu-cardume.js', 'r3d-gpu-esqueleto.js', 'r3d-gpu.js', 'terreno.js', 'rigidez3d.js', 'core.js', 'rune-worker.js']
EDITOR = ['ed-i18n.js', 'ed-base.js', 'ed-view.js', 'ed-mesh.js', 'ed-sculpt.js', 'ed-terreno.js', 'ed-paint.js', 'ed-osso.js', 'ed-sfx.js', 'ed-ui.js', 'ed-panels.js', 'ed-grupos.js', 'ed-comp.js', 'ed-hud.js', 'ed-anim.js', 'ed-cmd.js', 'ed-telas.js', 'ed-app.js', 'ed-graph.js', 'ed-frases.js', 'ed-code.js', 'ed-atelie.js', 'ed-io.js', 'ed-pasta.js', 'ed-import.js', 'ed-imagens.js', 'ed-fbx.js', 'ed-mdl.js', 'ed-modelo.js', 'cs-jogo.js', 'ed-goldsrc.js', 'sample-jardim.js', 'samples.js', 'ed-gera.js', 'ed-glb.js', 'ed-bench.js', 'ed-boot.js']
PESOS = {'Regular': 400, 'Medium': 500, 'SemiBold': 600, 'Bold': 700, 'ExtraBold': 800}


def ler(p):
    return pathlib.Path(p).read_text(encoding='utf-8')


def b64(p):
    return base64.b64encode(pathlib.Path(p).read_bytes()).decode('ascii')


def fontes():
    regras = []
    for nome, peso in PESOS.items():
        arq = ART / 'fontes' / f'inter-{nome}.woff'
        if arq.exists():
            regras.append('@font-face{font-family:"Inter";font-style:normal;font-weight:%d;font-display:swap;src:url(data:font/woff;base64,%s) format("woff")}' % (peso, b64(arq)))
    return ''.join(regras)


def go_env(goos='windows'):
    return dict(os.environ, GOOS=goos, GOARCH='amd64', CGO_ENABLED='0', GOTOOLCHAIN='local')


def go_build(pasta, saida, goos='windows'):
    go = shutil.which('go')
    if not go:
        sys.exit('Pra gerar os executáveis, instale o Go: https://go.dev/dl/')
    flags = '-s -w' if goos != 'windows' else '-w -H windowsgui' if pasta == STUB else '-H windowsgui'
    subprocess.run([go, 'build', '-trimpath', '-ldflags', flags, '-o', str(saida), '.'], cwd=pasta, env=go_env(goos), check=True)


def stub_linux():
    exe = BUILD / 'RuneGame-stub-linux'
    fontes = [STUB / n for n in os.listdir(STUB)]
    if not exe.exists() or max(f.stat().st_mtime for f in fontes) > exe.stat().st_mtime:
        BUILD.mkdir(exist_ok=True)
        go_build(STUB, exe, 'linux')
    return base64.b64encode(gzip.compress(exe.read_bytes(), 9, mtime=0)).decode('ascii')


def pacote_linux(versao):
    nome = f'RuneEngine-{versao}-linux'
    saida = DIST / f'{nome}.tar.gz'

    def entrada(arq, dentro, modo):
        info = tarfile.TarInfo(f'{nome}/{dentro}')
        dados = pathlib.Path(arq).read_bytes()
        info.size = len(dados)
        info.mode = modo
        info.mtime = int(time.time())
        info.uname = info.gname = 'rune'
        return info, dados

    import io
    with tarfile.open(saida, 'w:gz', compresslevel=9) as t:
        for arq, dentro, modo in [(DIST / 'RuneEngine-linux', 'RuneEngine', 0o755), (AQUI / 'linux' / 'instalar.sh', 'instalar.sh', 0o755), (AQUI / 'linux' / 'desinstalar.sh', 'desinstalar.sh', 0o755), (AQUI / 'LEIA-ME.txt', 'LEIA-ME.txt', 0o644)]:
            if pathlib.Path(arq).exists():
                info, dados = entrada(arq, dentro, modo)
                t.addfile(info, io.BytesIO(dados))
        for png in sorted((ART / 'linux').glob('*.png')):
            info, dados = entrada(png, f'icones/{png.name}', 0o644)
            t.addfile(info, io.BytesIO(dados))
        if EXEMPLOS.exists():
            for f in sorted(EXEMPLOS.glob('*.rune')):
                info, dados = entrada(f, f'exemplos/{f.name}', 0o644)
                t.addfile(info, io.BytesIO(dados))
    return saida


def stub():
    exe = BUILD / 'RuneGame-stub.exe'
    fontes = [STUB / n for n in os.listdir(STUB)]
    if not exe.exists() or max(f.stat().st_mtime for f in fontes) > exe.stat().st_mtime:
        BUILD.mkdir(exist_ok=True)
        go_build(STUB, exe)
    b = exe.read_bytes()
    icons = []
    for s in (16, 24, 32, 48, 64, 128, 256):
        pat = struct.pack('<IiiHH', 40, s, s * 2, 1, 32)
        if b.count(pat) != 1:
            sys.exit(f'O ícone {s} não foi achado no executável base')
        icons.append([s, b.find(pat)])
    slots = {'icons': icons, 'len': 64}
    for k, t in (('desc', 'RUNE_DESC'), ('prod', 'RUNE_PROD')):
        p = t.encode('utf-16-le')
        if b.count(p) != 1:
            sys.exit(f'O texto {t} não foi achado no executável base')
        slots[k] = b.find(p)
    gz = gzip.compress(b, 9, mtime=0)
    return base64.b64encode(gz).decode('ascii'), slots


def lint():
    r = subprocess.run([sys.executable, str(AQUI / 'tools' / 'lint.py')] + [str(SRC / n) for n in RUNTIME + EDITOR])
    if r.returncode:
        sys.exit('O código tem problemas de estilo (veja acima)')


def sintaxe(js, nome):
    if not shutil.which('node'):
        return
    r = subprocess.run(['node', '-e', 'new (require("vm").Script)(require("fs").readFileSync(0, "utf8"))'], input=js.encode('utf-8'), capture_output=True)
    if r.returncode:
        sys.exit(f'Erro de sintaxe no {nome}:\n' + r.stderr.decode('utf-8', 'replace')[-1500:])


def montar(com_stub=True):
    lint()
    runtime = '\n'.join(ler(SRC / n).rstrip() for n in RUNTIME)
    editor = '\n'.join(ler(SRC / n).rstrip() for n in EDITOR)
    sintaxe(runtime, 'runtime')
    sintaxe(runtime + '\n' + editor, 'editor')
    stub_b64, slots = stub() if com_stub else ('', {'icons': [], 'len': 64, 'desc': 0, 'prod': 0})
    stub_lin = stub_linux() if com_stub else ''
    logo64 = 'data:image/png;base64,' + b64(ART / 'logo-64.png')
    logo128 = 'data:image/png;base64,' + b64(ART / 'logo-128.png')
    pre = (f"const LOGO64 = '{logo64}'\nconst LOGO128 = '{logo128}'\n"
           f"const STUB = {{ slots: {json.dumps(slots)}, get b64 () {{\n  const el = document.getElementById('rune-stub')\n  return el ? el.textContent.trim() : ''\n}}, get linux () {{\n  const el = document.getElementById('rune-stub-linux')\n  return el ? el.textContent.trim() : ''\n}} }}\n")
    html = ler(SRC / 'editor.html').replace('__LOGO64__', logo64)
    for t in (runtime, editor, pre):
        if '</script' in t.lower() or '<!--' in t:
            sys.exit('Texto proibido dentro de <script>')
    rapier = b64(AQUI / 'vendor' / 'rapier3d-compat-0.19.3.mjs.gz')
    corpo = (html.rstrip() + '\n'
             + f'<script type="text/plain" id="rune-rapier">{rapier}</script>\n'
             + f'<script id="rune-runtime">\n{runtime}\n</script>\n'
             + f'<script type="text/plain" id="rune-stub">{stub_b64}</script>\n'
             + f'<script type="text/plain" id="rune-stub-linux">{stub_lin}</script>\n'
             + f'<script type="text/plain" id="res-coroa">data:image/png;base64,{b64(ART / "coroa-240.png")}</script>\n'
             + f'<script type="text/plain" id="res-logo512">data:image/png;base64,{b64(ART / "logo-512.png")}</script>\n'
             + f'<script type="text/plain" id="res-ahtk">data:image/jpeg;base64,{b64(ART / "thumb-ahtk.jpg")}</script>\n'
             + ''.join(f'<script type="text/plain" id="res-{n}">data:image/jpeg;base64,{b64(ART / f"thumb-{n}.jpg")}</script>\n' for n in ('alma', 'areia', 'saque', 'monstrinhos'))
             + f'<script type="text/plain" id="res-corte">data:audio/mpeg;base64,{b64(ART / "corte-64.mp3")}</script>\n'
             + f'<script>\n{pre}{editor}\n</script>\n')
    estilo = f'<style>\n{ler(SRC / "editor.css").rstrip()}\n</style>\n'
    cabeca = ('<title>Rune Engine</title>\n'
              f'<link rel="icon" type="image/png" href="{logo64}">\n'
              '<style>' + fontes() + '</style>\n')
    completo = ('<!doctype html>\n<html lang="pt-BR" translate="no">\n<head>\n<meta charset="utf-8">\n'
                '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<meta name="google" content="notranslate">\n'
                + cabeca + estilo + '</head>\n<body>\n' + corpo + '</body>\n</html>\n')
    artefato = cabeca + estilo + corpo
    return completo, artefato


def gravar(p, t):
    pathlib.Path(p).parent.mkdir(parents=True, exist_ok=True)
    with open(p, 'w', encoding='utf-8', newline='\n') as f:
        f.write(t)


if __name__ == '__main__':
    completo, artefato = montar('--sem-stub' not in sys.argv)
    gravar(DIST / 'rune-engine.html', completo)
    gravar(DIST / 'rune-artifact.html', artefato)
    print('Pronto:', DIST / 'rune-engine.html', f'({len(completo.encode("utf-8")) // 1024} KB)')
    if '--portatil' in sys.argv and '--instalador' not in sys.argv:
        sys.argv.append('--instalador')
    if '--portatil' in sys.argv and '--linux' not in sys.argv:
        sys.argv.append('--linux')
    if '--exe' in sys.argv or '--instalador' in sys.argv:
        gravar(LAUNCHER / 'rune-engine.html', completo)
        go_build(LAUNCHER, DIST / 'RuneEngine.exe')
        print('Pronto:', DIST / 'RuneEngine.exe')
    if '--instalador' in sys.argv:
        carga = INST / 'carga'
        shutil.rmtree(carga, ignore_errors=True)
        (carga / 'exemplos').mkdir(parents=True)
        shutil.copy(DIST / 'RuneEngine.exe', carga / 'RuneEngine.exe')
        shutil.copy(INST / 'rune-arquivo.ico', carga / 'rune-arquivo.ico')
        if (AQUI / 'LEIA-ME.txt').exists():
            shutil.copy(AQUI / 'LEIA-ME.txt', carga / 'LEIA-ME.txt')
        if EXEMPLOS.exists():
            for f in sorted(EXEMPLOS.glob('*.rune')):
                shutil.copy(f, carga / 'exemplos' / f.name)
        go_build(INST, DIST / 'RuneEngine-Instalador.exe')
        print('Pronto:', DIST / 'RuneEngine-Instalador.exe')
    if '--linux' in sys.argv:
        gravar(LAUNCHER / 'rune-engine.html', completo)
        go_build(LAUNCHER, DIST / 'RuneEngine-linux', 'linux')
        versao_l = re.search(r"const VERSION = '([^']+)'", ler(SRC / 'core.js')).group(1)
        print('Pronto:', pacote_linux(versao_l))
    if '--portatil' in sys.argv:
        versao = re.search(r"const VERSION = '([^']+)'", ler(SRC / 'core.js')).group(1)
        nome = f'RuneEngine-{versao}'
        saida = DIST / f'{nome}-portatil.zip'
        fora = re.compile(r'(__pycache__|^instalador/carga/|^launcher/rune-engine\.html$|^testes/node_modules/|^testes/capas/|^testes/[^/]+\.(png|jpg|out|txt)$)')
        with zipfile.ZipFile(saida, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
            z.write(DIST / 'RuneEngine.exe', f'{nome}/RuneEngine.exe')
            z.write(DIST / 'rune-engine.html', f'{nome}/rune-engine.html')
            for f in ('LEIA-ME.txt', 'GUIA-DE-ATUALIZACAO.txt', 'rune.md', 'build.py', 'logo-src.png'):
                if (AQUI / f).exists():
                    z.write(AQUI / f, f'{nome}/{f}')
            for pasta in ('src', 'art', 'stub', 'tools', 'launcher', 'instalador', 'linux', 'exemplos', 'testes', 'vendor', 'LICENSES'):
                for p in sorted((AQUI / pasta).rglob('*')) if (AQUI / pasta).exists() else []:
                    rel = p.relative_to(AQUI).as_posix()
                    if p.is_file() and not fora.search(rel):
                        z.write(p, f'{nome}/{rel}')
            stub_exe = BUILD / 'RuneGame-stub.exe'
            if stub_exe.exists():
                info = zipfile.ZipInfo(f'{nome}/build/RuneGame-stub.exe', time.localtime()[:6])
                info.compress_type = zipfile.ZIP_DEFLATED
                z.writestr(info, stub_exe.read_bytes())
        print('Pronto:', saida, f'({saida.stat().st_size // 1048576} MB)')
        arquivos = (DIST / 'RuneEngine.exe', DIST / 'RuneEngine-Instalador.exe', DIST / 'rune-engine.html',
                    DIST / f'{nome}-linux.tar.gz', saida)
        linhas = []
        for arq in arquivos:
            with arq.open('rb') as f:
                linhas.append(f'{hashlib.file_digest(f, "sha256").hexdigest()}  {arq.name}\n')
        gravar(DIST / 'SHA256SUMS.txt', ''.join(linhas))
        print('Pronto:', DIST / 'SHA256SUMS.txt')

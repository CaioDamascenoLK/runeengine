import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import syso

RAIZ = Path(__file__).resolve().parent.parent
FORMATO = r'\d+\.\d+(\.\d+)?'


def atual():
    m = re.search(r"const VERSION = '([^']+)'", (RAIZ / 'src/core.js').read_text(encoding='utf-8'))
    if not m:
        raise SystemExit('nao achei a VERSION em src/core.js')
    return m.group(1)


def troca_re(caminho, padrao, novo, obrigatorio=True):
    p = RAIZ / caminho
    if not p.exists():
        if obrigatorio:
            raise SystemExit(f'faltou o arquivo {caminho}')
        return
    s = p.read_text(encoding='utf-8')
    s2, n = re.subn(padrao, novo, s)
    if not n and obrigatorio:
        raise SystemExit(f'nao achei {padrao!r} em {caminho}')
    p.write_text(s2, encoding='utf-8', newline='\n')


def partes(v):
    n = [int(x) for x in v.split('.')]
    return (n + [0, 0, 0, 0])[:4]


def main():
    args = sys.argv[1:]
    if len(args) == 1:
        a, b = atual(), args[0]
    elif len(args) == 2:
        a, b = args
    else:
        raise SystemExit('uso: python3 tools/versao.py 1.7   (ou: python3 tools/versao.py 1.6 1.7)')
    for v in (a, b):
        if not re.fullmatch(FORMATO, v):
            raise SystemExit(f'versão "{v}" fora do formato 1.7 ou 1.7.1')
    if a != atual():
        raise SystemExit(f'a versão atual é {atual()}, não {a}')
    n = partes(b)
    curta = '.'.join(str(x) for x in n[:3])
    longa = '.'.join(str(x) for x in n)
    virgulas = ','.join(str(x) for x in n)
    for pasta in ('launcher', 'instalador'):
        troca_re(f'{pasta}/recursos.rc', r'(FILEVERSION|PRODUCTVERSION) [\d,\s]+?\n', lambda m: f'{m.group(1)} {virgulas}\n')
        troca_re(f'{pasta}/recursos.rc', r'(VALUE "(?:File|Product)Version", )"[^"]*"', lambda m: f'{m.group(1)}"{curta}"')
        troca_re(f'{pasta}/app.manifest', r'(<assemblyIdentity[^>]*?version=")[^"]*"', lambda m: f'{m.group(1)}{longa}"')
        syso.gerar(RAIZ / pasta / 'recursos.rc', RAIZ / pasta / 'rsrc_windows_amd64.syso')
    troca_re('instalador/main.go', r'const versao = "[^"]*"', f'const versao = "{b}"')
    troca_re('src/core.js', r"const VERSION = '[^']*'", f"const VERSION = '{b}'")
    for leia in ('LEIA-ME.txt', 'instalador/carga/LEIA-ME.txt'):
        troca_re(leia, r'RUNE ENGINE ' + FORMATO + r'\n=+\n', lambda m: f'RUNE ENGINE {b}\n' + '=' * len(f'RUNE ENGINE {b}') + '\n', obrigatorio=leia == 'LEIA-ME.txt')
    print(f'versão {a} -> {b}.')
    if f'NOVO NA {b}' not in (RAIZ / 'LEIA-ME.txt').read_text(encoding='utf-8'):
        print(f'Falta escrever o "NOVO NA {b}" no LEIA-ME.txt.')
    print('Depois rode: python3 build.py --instalador')


main()

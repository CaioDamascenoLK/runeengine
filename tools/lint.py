import glob
import sys
from pathlib import Path

def scan(js):
    semis, comments, starts = [], [], []
    modes = ['code']
    i, n, line = 0, len(js), 1
    prev_sig = ''
    line_start = True
    while i < n:
        c = js[i]
        top = modes[-1]
        if c == '\n':
            line += 1
            line_start = True
            i += 1
            continue
        if top == 'tpl':
            line_start = False
            if c == '\\':
                i += 2
                continue
            if c == '`':
                modes.pop()
                prev_sig = '`'
                i += 1
                continue
            if c == '$' and i + 1 < n and js[i + 1] == '{':
                modes.append('code')
                i += 2
                prev_sig = '{'
                continue
            i += 1
            continue
        if c in ' \t\r':
            i += 1
            continue
        if line_start:
            starts.append((line, c, prev_sig))
            line_start = False
        if c in '\'"':
            q = c
            i += 1
            while i < n and js[i] != q:
                if js[i] == '\\':
                    i += 1
                i += 1
            i += 1
            prev_sig = 'str'
            continue
        if c == '`':
            modes.append('tpl')
            i += 1
            continue
        if c == '/' and i + 1 < n and js[i + 1] == '/':
            comments.append(line)
            while i < n and js[i] != '\n':
                i += 1
            continue
        if c == '/' and i + 1 < n and js[i + 1] == '*':
            comments.append(line)
            j = js.index('*/', i + 2)
            line += js[i:j].count('\n')
            i = j + 2
            continue
        if c == '/' and (prev_sig in ('', '(', ',', '=', ':', '[', '!', '&', '|', '?', '{', '}', ';', '+', '-', '*', '%', '<', '>', '~', '^', 'return', '=>') ):
            i += 1
            cls = False
            while i < n:
                ch = js[i]
                if ch == '\\':
                    i += 2
                    continue
                if ch == '[':
                    cls = True
                elif ch == ']':
                    cls = False
                elif ch == '/' and not cls:
                    break
                i += 1
            i += 1
            while i < n and js[i].isalpha():
                i += 1
            prev_sig = 'regex'
            continue
        if c == ';':
            semis.append(line)
        if c == '{':
            modes.append('code')
        elif c == '}':
            if len(modes) > 1:
                modes.pop()
        if c.isalnum() or c in '_$':
            j = i
            while j < n and (js[j].isalnum() or js[j] in '_$'):
                j += 1
            word = js[i:j]
            prev_sig = 'return' if word in ('return', 'typeof', 'case', 'in', 'of', 'new', 'delete', 'void', 'throw') else 'id'
            i = j
            continue
        if c == '=' and i + 1 < n and js[i + 1] == '>':
            prev_sig = '=>'
            i += 2
            continue
        prev_sig = c
        i += 1
    return semis, comments, starts, modes




def check(path):
    js = open(path, encoding='utf-8').read()
    semis, comments, starts, modes = scan(js)
    lines = js.split('\n')
    bad = 0
    for ln in semis:
        print(f'{path}:{ln}: ponto e virgula: {lines[ln - 1].strip()[:100]}')
        bad += 1
    for ln in comments:
        print(f'{path}:{ln}: comentario: {lines[ln - 1].strip()[:100]}')
        bad += 1
    for ln, ch, prev in starts:
        if ch in '([`+-/' and prev in ('id', ')', ']', '}', 'str', '`', 'regex'):
            print(f'{path}:{ln}: risco de ASI: {lines[ln - 1].strip()[:100]}')
            bad += 1
    if modes != ['code']:
        print(f'{path}: pilha final {modes}')
        bad += 1
    return bad


arqs = []
for a in sys.argv[1:] or [str(Path(__file__).resolve().parent.parent / 'src' / '*.js')]:
    arqs += sorted(glob.glob(a)) if any(c in a for c in '*?[') else [a]
total = 0
for p in arqs:
    total += check(p)
print('lint:', 'ok' if not total else f'{total} problema(s)')
sys.exit(1 if total else 0)

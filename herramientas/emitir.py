"""Mezcla las fichas hechas a mano con la base y escribe los archivos que lee la página."""
import collections, json, os, pickle, re, shutil, sys
src = open('construir.py').read(); exec(src[src.index('import collections'):src.index('C, G, J')]); exec(src[src.index('NOTA = '):src.index('# --- agrupar')]); exec(src[src.index('FACIL = '):src.index('CATS = ')])
OUT = sys.argv[1]; S = pickle.load(open('S.pkl', 'rb'))
def art(a): return re.sub(r'^(los|las|la|el|the) ', '', plano(a))
porart = collections.defaultdict(list); portit = collections.defaultdict(list)
for i, x in enumerate(S):
    portit[x['tp']].append(i)
    for a in x['a'].split(', '): porart[art(a)].append(i)
def notar(w):
    m = re.match(r'^([A-G])([#b]?)([^/]*)(?:/([A-G])([#b]?))?$', w); f = {'#': 1, 'b': -1}
    return (NOTA[m[1]] + f.get(m[2], 0)) % 12, {'6/9': '69'}.get(m[3], m[3]), (NOTA[m[4]] + f.get(m[5], 0)) % 12 if m[4] else None
def filas(f): return [l.rstrip('\n').split('|') for l in open(f, encoding='utf8') if l[0] != '#' and l.strip()]
quitar = set(); nuevas = []
for f in filas('mano.txt'):
    a, t, y, seg, *r = f; k = art(a); p = plano(t)
    mias = [i for i in porart[k] if S[i]['tp'] == p or S[i]['tp'].startswith(p + ' ') and p != 'one']
    if r[0][0] == '@':
        b, d = r[0][1:].rsplit(':', 1); d = int(d)
        c = [i for i in portit[p] if b in plano(S[i]['a'])]
        if not c: print('SIN COVER', a, t, [S[i]['a'] for i in portit[p]][:8]); continue
        s = [[z, [((q[0] - d) % 12, q[1], None if q[2] is None else (q[2] - d) % 12) for q in ac]] for z, ac in S[c[0]]['s']]; seg = '0'
    else: s = [[z[0], [notar(w.replace('D6/9', 'D69')) for w in z[2:].split()]] for z in r]
    base = S[mias[0]] if mias else {}; quitar.update(mias)
    ar = collections.Counter(c for i in porart[k] for c in S[i]['cats']); n = len(porart[k]) or 1
    x = dict(t=t, a=base.get('a', a), pop=max(base.get('pop', 0), 82), y=y, dur=base.get('dur', 0), bpm=base.get('bpm', 0), cap=0, cats=base.get('cats') or [c for c, v in ar.items() if v > n * .5] or ['rock'], s=s, seg=float(seg), tp=p, ap=k)
    ac = [z for q in s for z in q[1]]
    x['dif'] = S[c[0]]['dif'] if r[0][0] == '@' else dificultad(s, 0, 0)
    nuevas.append(x)
S = nuevas + [x for i, x in enumerate(S) if i not in quitar]
S.sort(key=lambda x: (-x['pop'], x['tp'])); print(len(S), 'canciones,', len(nuevas), 'a mano')

# riffs y rasgueos se buscan por título y artista
esp = {}
def id_de(a, t):
    k = art(a); p = plano(t); r = [i for i, x in enumerate(S) if (x['tp'] == p or x['tp'].startswith(p)) and k in [art(z) for z in x['a'].split(', ')]]
    return r[0] if r else None
for a, t, n, af, r in [(f[0], f[1], f[2], f[3], '|'.join(f[4:])) for f in filas('riffs.txt')]:
    i = id_de(a, t)
    if i is None: print('riff sin canción', a, t); continue
    esp.setdefault(i, {})['riff'] = [n, af, r.strip()]
for a, t, p, fu in filas('rasgueos.txt'):
    i = id_de(a, t)
    if i is None: print('rasgueo sin canción', a, t); continue
    esp.setdefault(i, {})['ras'] = [p, fu]

shutil.rmtree(OUT, ignore_errors=True); [os.makedirs(f'{OUT}/{d}') for d in ('c', 'b', 'k', 'n')]
def w(f, l): open(f'{OUT}/{f}', 'w', encoding='utf8').write('\n'.join(l))
limpio = lambda s: re.sub(r'[\t\n\r]', ' ', s)
CN = ['rock-espanol','latina','grunge','metal','punk','reggae','country','blues-jazz','folk','indie','clasicos','rock','pop','cristiana']
for b in range(0, len(S), 256):
    w(f'c/{b >> 8}.txt', ['\t'.join(map(str, [limpio(x['t']), limpio(x['a']), x['y'], x['dur'] or '', x['bpm'] or '', x['cap'] or '', x['dif'], x.get('seg') or '', '|'.join(z + ':' + doblar([nombre(q) for q in ac]) for z, ac in x['s'])])) for x in S[b:b + 256]])
fila = [f"{i}\t{x['dif']}\t{limpio(x['t'])}\t{limpio(x['a'])}" for i, x in enumerate(S)]
VACIAS = set('the of a an to in on and or el la los las de del y en un una que i my me o le les il da do dos and for with feat ft'.split())
pal = collections.defaultdict(list)
for i, x in enumerate(S):
    ws = set(plano(x['t'] + ' ' + x['a']).split()); u = {z for z in ws if z not in VACIAS} or ws
    for z in u: pal[z].append(i)
def fn(p): return p if re.fullmatch(r'[a-z0-9]+', p) else '_' + '-'.join(f'{ord(c):x}' for c in p)
idx = {}; MAX = 3000
def nodo(p, ps):
    ids = sorted({i for z in ps for i in pal[z]})
    if len(ids) <= MAX: idx[p] = len(ids); w('b/' + fn(p) + '.txt', [fila[i] for i in ids]); return
    idx[p] = -len(ids); w('b/' + fn(p) + '.txt', [fila[i] for i in ids[:1200]])
    if p in pal: idx[p + '$'] = len(pal[p]); w('b/' + fn(p) + '$.txt', [fila[i] for i in pal[p]])
    h = collections.defaultdict(list)
    for z in ps:
        if len(z) > len(p): h[z[:len(p) + 1]].append(z)
    for q, l in h.items(): nodo(q, l)
r = collections.defaultdict(list)
for z in pal: r[z[:2]].append(z)
for p, l in r.items(): nodo(p, l)
json.dump(idx, open(f'{OUT}/indice.json', 'w'), separators=(',', ':'), ensure_ascii=False)
json.dump(esp, open(f'{OUT}/especiales.json', 'w'), separators=(',', ':'), ensure_ascii=False)
w('k/populares.txt', fila[:2000])
for c in CN: w(f'k/{c}.txt', [fila[i] for i, x in enumerate(S) if c in x['cats']][:2000])
for d in range(1, 11): w(f'n/{d}.txt', [fila[i] for i, x in enumerate(S) if x['dif'] == d][:2000])
print('especiales', len(esp), 'índice', len(idx), 'mayor archivo', max(os.path.getsize(f'{OUT}/b/{f}') for f in os.listdir(f'{OUT}/b')))
pickle.dump(S, open('SF.pkl', 'wb'))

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
    m = re.match(r'^([A-G])([#b]?)([^/]*)(?:/([A-G])([#b]?))?$', re.sub(r'/(maj)?\d+', '', w)); f = {'#': 1, 'b': -1}
    return (NOTA[m[1]] + f.get(m[2], 0)) % 12, {'6/9': '69'}.get(m[3], m[3]), (NOTA[m[4]] + f.get(m[5], 0)) % 12 if m[4] else None
def filas(f): return [l.rstrip('\n').split('|') for l in open(f, encoding='utf8') if l[0] != '#' and l.strip()]
quitar = set(); nuevas = []; S0 = S   # porart apunta a posiciones de esta lista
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

# --- canciones que faltaban, de cancioneros públicos: solo la secuencia de acordes ---
forma = collections.defaultdict(collections.Counter)      # recupera tildes: "corazon" -> "Corazón"
for x in S:
    for z in re.findall(r"[^\W\d_]+", x['t'] + ' ' + x['a']): forma[plano(z)][z] += 1
def bonito(slug, frase):
    o = []
    for i, z in enumerate(slug.split('-')):
        f = forma.get(z); b = max(((v, k) for k, v in f.items() if k != k.upper() or len(k) < 2), default=(0, z))[1] if f else z
        o.append((b[:1].upper() + b[1:]) if i == 0 or not frase else b if b[:1].islower() else (b if b.lower() not in ('el', 'la', 'los', 'las', 'de', 'del', 'en', 'y', 'a', 'o', 'un', 'una', 'mi', 'tu', 'su', 'te', 'me', 'se', 'que', 'no', 'si', 'con', 'sin', 'por', 'al', 'lo', 'es', 'para', 'como', 'cuando', 'donde', 'pero', 'sobre', 'entre', 'hasta', 'desde') else b.lower()))
    return ' '.join(o)
ALIAS = {'arjona-ricardo':'Ricardo Arjona','jimenez-jose-alfredo':'José Alfredo Jiménez','sesto-camilo':'Camilo Sesto','diego-torres-musicas':'Diego Torres','parra-violeta':'Violeta Parra','jara-victor':'Víctor Jara','rem':'R.E.M.','redonditos-de-ricota':'Patricio Rey y sus Redonditos de Ricota','canciones-populares':'Popular','mosca':'La Mosca','ac-dc':'AC/DC','bob-marley':'Bob Marley & The Wailers','beatles':'The Beatles','enanitos-verdes':'Los Enanitos Verdes','rolling-stones':'The Rolling Stones','el-mato-un-policia-motorizado':'El Mató a un Policía Motorizado'}
nomart = {}
for x in S:
    for a in x['a'].split(', '): nomart.setdefault(art(a), a)
JA = {'LOVG': 'La Oreja de Van Gogh', 'MClan': 'M Clan'}
hay = {(art(a), x['tp']) for x in S for a in x['a'].split(', ')}; nf = 0
MALAS = re.compile(r'\b(acustic\w*|acocustic|ao vivo|en vivo|live|karaoke|version|medley|pot ?pourri|remix|error)\b')
for l in open('extras.tsv', encoding='utf8'):
    f, a, t, y, _, _, c = l.rstrip('\n').split('\t')
    if f == 'f': a, t = ALIAS.get(a) or nomart.get(art(a)) or bonito(a, False), bonito(t, True)
    else: a = JA.get(a, a)
    p, k = plano(t), art(a.split(', ')[0])
    if not p or MALAS.search(p) or (k, p) in hay or len(p) < 2 or p in ('prueba', 'json', 'indice'): continue
    ac = [notar(w) for w in c.split() if w != ';']; hay.add((k, p)); m = porart.get(k, []); ps = sorted(S0[i]['pop'] for i in m)
    ar = collections.Counter(z for i in m for z in S0[i]['cats']); n = len(m) or 1
    nuevas.append(dict(t=t, a=a, pop=max(12, (ps[len(ps) * 3 // 4] if ps else 45) - 6), y=str(y), dur=0, bpm=0, cap=0, cats=[z for z, v in ar.items() if v > n * .4] or ['latina'], s=[['x', ac]], crudo=re.sub(r'/(maj)?\d+', '', c), tp=p, ap=k, gs=' | '.join(S0[i].get('gs', '') for i in m[:4]) or 'latin', dif=dificultad([['x', ac]], 0, 0))); nf += 1
S = [x for x in S if 'crudo' not in x] + [x for x in nuevas if 'crudo' in x]
S.sort(key=lambda x: (-x['pop'], x['tp'])); print(len(S), 'canciones,', len(nuevas) - nf, 'a mano,', nf, 'de cancioneros')

# --- rasgueo sugerido según estilo, compás y tempo ---
ESTILO = [('ba', r'\bbachata\b', 3), ('cu', r'\bcumbia|vallenato', 2), ('ra', r'ranchera|mariachi', 1.5), ('no', r'norten|\bbanda\b|corrido|grupera|sierreno|duranguense', 1.5), ('bo', r'\bbolero|trio cubano', 1.5),
 ('tr', r'\bsalsa|merengue|son cubano|tropical', 2), ('ru', r'flamenc|rumba', 1.5), ('bs', r'\bbossa|\bsamba|\bmpb\b', 1.5), ('rt', r'reggaeton|urbano|dembow|trap latino', 1.5), ('rg', r'\breggae\b|rocksteady|\bdub\b', 2), ('sk', r'\bska\b', 1.2),
 ('acu', r'\bfolk|singer-songwriter|trova|cantautor|acoustic|nueva cancion|stomp and holler', 1), ('co', r'\bcountry\b|bluegrass|\bamericana\b|outlaw|honky|nashville', 1), ('bl', r'\bblues\b|rockabilly|rock-and-roll|swing|\bjazz|adult standards', 1),
 ('me', r'metal\b|thrash|djent', 1), ('pu', r'punk|\bemo\b|screamo|hardcore', 1), ('gr', r'grunge', 1), ('fu', r'\bfunk|\bsoul\b|r&b|disco', 1), ('roc', r'rock|britpop|new wave|latin alternative|permanent wave', 1), ('pop', r'.', .8)]
def estilo(x):
    b = x['bpm'] or 110; b = b / 2 if b > 165 else b
    if str(x.get('ts', ''))[:1] == '3': return 'va'
    # gana el estilo con más etiquetas; los ritmos muy marcados pesan más
    tags = [t.strip() for t in re.split(r'\||  +', x.get('gs') or ' | '.join(x['cats'])) if t.strip()]; c = collections.Counter()
    for t in tags:
        for k, rx, w in ESTILO:
            if re.search(rx, t): c[k] += w; break
    e = max(c, key=lambda k: c[k]) if c else 'pop'
    if e == 'acu': return 'fl' if b < 100 else 'fo'
    if e == 'roc': return 'rl' if b < 88 else 'ro' if b < 138 else 'rr'
    if e != 'pop': return e
    return 'le' if b < 92 else 'po' if b < 128 else 'pr'


# riffs y rasgueos se buscan por título y artista
esp = {}
def id_de(a, t):
    k = art(a); p = plano(t); r = [i for i, x in enumerate(S) if (x['tp'] == p or x['tp'].startswith(p)) and any(z == k or z.startswith(k + ' ') or k.startswith(z + ' ') for z in (art(y) for y in x['a'].split(', ')))]
    r.sort(key=lambda i: (S[i]['tp'] != p, i))
    return r[0] if r else None
for a, t, n, af, r in [(f[0], f[1], f[2], f[3], '|'.join(f[4:])) for f in filas('riffs.txt')]:
    i = id_de(a, t)
    if i is None: print('riff sin canción', a, t); continue
    esp.setdefault(i, {})['riff'] = [n, af, r.strip()]
# rasgueos propios de cada canción
TR = [('acoustic arrangement', 'versión acústica'), ('acoustic versions?', 'versión acústica'), ('strummed arrangement', 'arreglo rasgueado'), ('second half of the chorus', 'segunda mitad del coro'), ('first chorus', 'primer coro'), ('pre-chorus', 'precoro'), ('verses?', 'verso'), ('chorus', 'coro'), ('bridge', 'puente'), ('outro', 'final'), ('the whole song', 'toda la canción'), ('simplified', 'simplificado'), ('variation', 'variación'), ('Unplugged', 'Unplugged'), (' and ', ' y ')]
def nota(s):
    if not s: return ''
    if re.search(r'bar 1 of|first two of|part 2|line \d|teacher|Ultimate|slow|post-|style', s): s = re.split(r'[,;] ', s)[0]
    for a, b in TR: s = re.sub(a, b, s)
    return s if len(s) < 40 and not re.search(r'\b(the|of|from|another|bar|its)\b', s) else ''
ras = collections.defaultdict(list); sin = []
for q in json.load(open('ladder.json')):
    if 'strum' not in q['cl']: continue
    for z in q['songs']:
        m = re.match(r'(.+?) – (.+?)(?: \((.*)\))?$', z)
        if not m: continue
        n = re.search(r'\(([^)]*)\)$', z); i = id_de(re.sub(r' (feat\.|and|&) .*', '', re.sub(r' \(.*', '', m[2])), re.sub(r'^\((.*?)\) ', r'\1 ', m[1])) 
        if i is None: i = id_de(re.sub(r' \(.*', '', m[2]), m[1])
        if i is None: sin.append(z); continue
        ras[i].append([q['bars'], int(q['div']), int(q['swing']), nota(n[1]) if n and m[3] else '', 'The Strumming Ladder'])
MEL = [('Soda Stereo', 'De Música Ligera', 'D...D....UUDDDU.', 4), ('Los Enanitos Verdes', 'Lamento Boliviano', 'D.DU.UDU', 2), ('Andrés Calamaro', 'Flaca', 'D.DU.UDU', 2), ('WOS', 'Arrancármelo', 'D.DU.UDU', 2)]
for a, t, b, d in MEL:
    i = id_de(a, t)
    if i is not None: ras[i].insert(0, [b, d, 0, '', 'Melodika'])
    else: sin.append(t)
for a, t, p, fu in filas('rasgueos.txt'):
    i = id_de(a, t)
    if i is not None and i not in ras: ras[i].append([p.replace('-', '.'), 2, 0, '', fu])
for i, l in ras.items():
    v = []; [v.append(z) for z in l if z not in v]; esp.setdefault(i, {})['ras'] = v[:4]
print('con rasgueo propio', len(ras), '; sin encontrar', len(sin), sin[:40])

shutil.rmtree(OUT, ignore_errors=True); [os.makedirs(f'{OUT}/{d}') for d in ('c', 'b', 'k', 'n')]
def w(f, l): open(f'{OUT}/{f}', 'w', encoding='utf8').write('\n'.join(l))
limpio = lambda s: re.sub(r'[\t\n\r]', ' ', s)
CN = ['rock-espanol','latina','grunge','metal','punk','reggae','country','blues-jazz','folk','indie','clasicos','rock','pop','cristiana']
for b in range(0, len(S), 256):
    w(f'c/{b >> 8}.txt', ['\t'.join(map(str, [limpio(x['t']), limpio(x['a']), x['y'], x['dur'] or '', x['bpm'] or '', x['cap'] or '', x['dif'], x.get('seg') or '', 'x:' + x['crudo'] if 'crudo' in x else '|'.join(z + ':' + doblar([nombre(q) for q in ac]) for z, ac in x['s']), estilo(x)])) for x in S[b:b + 256]])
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

"""Construye datos/ a partir de Chordonomicon (acordes) y dos listas abiertas de canciones (nombres).
Uso: construir.py C.pkl g.pkl j.pkl carpeta_salida"""
import collections, json, math, os, pickle, re, sys, unicodedata
C, G, J = (pickle.load(open(f, 'rb')) for f in sys.argv[1:4]); OUT = sys.argv[4]
for k, (c, i) in J.items():
    if k not in G: G[k] = [i['t'], [a.strip() for a in i['a'].split(', ')], int(i['p']), i['d'], i.get('y', ''), i['bpm'], .5, None, None]
NOTA = {'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}; NOM = ['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B']
CAL = {'':'','min':'m','7':'7','min7':'m7','no3d':'5','maj7':'maj7','sus4':'sus4','add9':'add9','sus2':'sus2','add13':'6','9':'9','7sus4':'7sus4','dim':'dim','min9':'m9','add11':'add11','minadd13':'m6','dim7':'dim7','maj9':'maj9','13':'13','aug':'aug','min11':'m11','11':'11','7sus2':'7sus4','minadd9':'madd9','minmaj7':'mmaj7','7b9':'7b9','maj7sus2':'maj7','majs9':'maj7','augmaj7':'maj7#5','maj13':'maj13','minadd11':'m','maj911s':'maj9','min13':'m9','dimb7':'m7b5','maj7sus4':'maj7','maj11':'maj9','13b9':'13','dim9':'dim7'}
RE = re.compile(r'^([A-G])(b|s(?!us))?([^/]*)(?:/([A-G])(b|s)?)?$')
def leer(w):
    m = RE.match(w)
    if not m: return None
    r = (NOTA[m[1]] + {'b':-1,'s':1}.get(m[2], 0)) % 12; q = m[3]
    q = CAL.get(q, 'm' if q.startswith('min') else 'dim' if q.startswith('dim') else '')
    b = (NOTA[m[4]] + {'b':-1,'s':1}.get(m[5], 0)) % 12 if m[4] else None
    return r, q, b if b != r else None
def nombre(a): return NOM[a[0]] + a[1] + ('' if a[2] is None else '/' + NOM[a[2]])
TIPO = {'verse':'v','chorus':'c','intro':'i','bridge':'b','outro':'o','instrumental':'n','interlude':'n','solo':'s'}
def secciones(s):
    out = [['x', []]]
    for w in s.split():
        if w[0] == '<': out.append([TIPO.get(re.sub(r'[<>_\d]', '', w), 'x'), []]); continue
        a = leer(w)
        if a and not (out[-1][1] and out[-1][1][-1] == a): out[-1][1].append(a)
    return [x for x in out if x[1]]
def doblar(t):                       # "Bm G D A Bm G D A" -> "(Bm G D A)2"
    out = []; i = 0
    while i < len(t):
        mejor = (0, 1, 1)
        for p in range(1, 13):
            if i + 2 * p > len(t): break
            r = 1
            while t[i + r * p:i + (r + 1) * p] == t[i:i + p]: r += 1
            if r > 1 and (r - 1) * p > mejor[0]: mejor = ((r - 1) * p, p, r)
        g, p, r = mejor
        if g > 1: out.append('(' + ' '.join(t[i:i + p]) + ')' + str(r)); i += p * r
        else: out.append(t[i]); i += 1
    return ' '.join(out)

EXTRA = r"live|en vivo|en directo|ao vivo|remaster\w*|version|versi[oó]n|demo|ac[uú]stic\w*|unplugged|remix|mix|edit|mono|stereo|bonus|karaoke|feat|ft|with|con|deluxe|single|anniversary|session\w*|mtv|recorded|from|original|radio|take|studio|soundtrack|pt|sped|slowed"
RX = re.compile(r'\b(' + EXTRA + r')\b|\b(19|20)\d\d\b', re.I)
def titulo(s):
    s = re.sub(r'\s*[(\[]([^)\]]*)[)\]]', lambda m: '' if RX.search(m[1]) else m[0], s)
    return re.sub(r'\s+[-–]\s+(.*)$', lambda m: '' if RX.search(m[1]) else m[0], s).strip() or s
def plano(s): return re.sub(r'[\W_]+', ' ', ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if not unicodedata.combining(c))).strip()
MALO = re.compile(r'karaoke|tribute|made famous|originally performed|in the style of|instrumental version|lullaby|backing track', re.I)

# --- agrupar versiones de la misma canción ---
gr = collections.defaultdict(list)
for k, v in G.items():
    if not v[0] or not v[1] or MALO.search(v[0] + ' '.join(v[1])): continue
    t = titulo(v[0]); a = re.sub(r'^(los|las|la|el|the) ', '', plano(sorted(v[1], key=lambda x: 0)[0]))
    s = secciones(C[k][0])
    if not plano(t) or sum(len(x[1]) for x in s) < 6: continue
    gr[plano(t), a].append((k, t, s))
print('grupos', len(gr), 'de', sum(map(len, gr.values())))
def huella(s):
    c = collections.Counter(); ac = [a for x in s for a in x[1]]
    for a, b in zip(ac, ac[1:]): c[(b[0] - a[0]) % 12, a[1][:1] == 'm', b[1][:1] == 'm'] += 1
    n = sum(c.values()) or 1; return {k: v / n for k, v in c.items()}
def par(a, b): return sum(min(v, b.get(k, 0)) for k, v in a.items())
def elegir(l):
    if len(l) == 1: return l[0]
    h = [huella(x[2]) for x in l]
    # la que más se parece a las demás; a igualdad, la que trae secciones con nombre
    return max(zip(l, h), key=lambda z: sum(par(z[1], y) for y in h) / len(h) + .15 * (len({x[0] for x in z[0][2]} - {'x'}) > 1) + G[z[0][0]][2] / 2000)[0]

FACIL = {(0,''):0,(9,''):0,(7,''):0,(4,''):0,(2,''):0,(9,'m'):0,(4,'m'):0,(2,'m'):.1}
SUAVE = {(9,'7'),(4,'7'),(2,'7'),(7,'7'),(0,'7'),(11,'7'),(4,'m7'),(9,'m7'),(2,'m7'),(5,'maj7'),(0,'maj7'),(2,'maj7'),(9,'maj7'),(7,'maj7'),(2,'sus4'),(2,'sus2'),(9,'sus4'),(9,'sus2'),(4,'sus4'),(0,'add9'),(9,'7sus4'),(7,'6'),(4,'5'),(9,'5'),(2,'5')}
def costo(a):
    r, q, b = a
    if (r, q) in FACIL: c = FACIL[r, q]
    elif (r, q) in SUAVE: c = .3
    elif q == '5': c = .5
    elif q in ('', 'm'): c = 1 if (r, q) != (5, '') else .9
    elif q in ('7', 'm7', 'sus4', 'sus2', 'maj7', 'add9', '7sus4'): c = 1.15
    else: c = 1.5
    return c + (.2 if b is not None else 0)
def dificultad(s, dur, bpm):
    ac = [a for x in s for a in x[1]]; n = len(ac); cs = collections.Counter(ac)
    media = sum(costo(a) * v for a, v in cs.items()) / n
    dif = sum(1 for a, v in cs.items() if v / n > .012); raros = sum(1 for a in cs if costo(a) >= 1.5)
    ritmo = n / dur if dur > 60 else .33
    d = 1 + .3 * max(0, dif - 3) ** .85 + 3.4 * media + .25 * min(raros, 6) + 2.4 * max(0, min(ritmo, .95) - .33)
    return max(1, min(10, round(d)))
MAY = {(0,0):1.25,(2,1):1,(4,1):1,(5,0):1,(7,0):1,(9,1):1.05,(10,0):.4}; MEN = {(0,1):1.25,(3,0):1,(5,1):1,(7,1):.9,(7,0):.7,(8,0):1,(10,0):1}
def tono(ac):
    mej = None
    for r in range(12):
        for m, T in ((0, MAY), (1, MEN)):
            v = sum(T.get(((a[0] - r) % 12, int(a[1][:1] == 'm' and a[1][:3] != 'maj' or a[1][:3] == 'dim')), 0) for a in ac)
            for e in (ac[0], ac[-1]):
                if e[0] == r and (e[1][:1] == 'm' and e[1][:3] != 'maj') == bool(m): v += len(ac) * .06
            if mej is None or v > mej[0] + 1e-9: mej = (v, r, m)
    return mej[1:]
def cejilla(ac, key, mode):
    """La grabación suena en `key`; si las posturas están unos trastes más abajo, se toca con cejilla."""
    if key is None or key < 0: return 0
    r, m = tono(ac); a = (r + 3) % 12 if m else r; b = (key + 3) % 12 if not mode else key
    k = (b - a) % 12
    abiertos = sum(1 for x in ac if costo(x) <= .35) / len(ac)
    return k if 1 <= k <= 7 and abiertos > .7 else 0

CATS = [('rock-espanol', r'rock en espanol|argentine rock|latin alternative|latin rock|mexican rock|rock nacional|spanish rock|chilean rock|colombian rock|dominican'),
 ('latina', r'latin|bachata|salsa|merengue|cumbia|bolero|mexican|ranchera|norten|banda|grupera|mariachi|corrido|cantautor|trova|spanish pop|reggaeton|urbano|tropical|sierreno|vallenato|nueva cancion'),
 ('grunge', r'grunge'), ('metal', r'metal'), ('punk', r'punk|emo\b|ska\b'), ('reggae', r'reggae(?!ton)|ska\b|rocksteady'),
 ('country', r'country|americana|bluegrass|nashville|red dirt|cowboy'), ('blues-jazz', r'blues|jazz|bossa|standards|swing|soul\b'),
 ('folk', r'folk|singer-songwriter|stomp and holler|acoustic'), ('indie', r'indie|britpop|shoegaze|dream pop|alternative rock|pov'),
 ('clasicos', r'classic rock|album rock|mellow gold|british invasion|soft rock|rock-and-roll|beatlesque|psychedelic|southern rock'),
 ('rock', r'\brock\b'), ('pop', r'\bpop\b'), ('cristiana', r'ccm|worship|christian|gospel')]
RC = [(n, re.compile(r)) for n, r in CATS]
S = []
for (tp, ap), l in gr.items():
    k, t, s = elegir(l); i = G[k]; pop = max(G[x[0]][2] for x in l)
    gs = ' | '.join(filter(None, (C[x[0]][1].replace("'", ' ') for x in l))); ac = [a for x in s for a in x[1]]
    cats = [n for n, r in RC if r.search(gs)] or ([C[k][2]] if C[k][2] in ('pop', 'rock', 'country', 'metal', 'punk', 'reggae') else [])
    if 'rock-espanol' in cats and 'latina' not in cats: cats.append('latina')
    art = ', '.join(i[1][:3]); dur = i[3] or 0
    S.append(dict(t=t, a=art, tp=tp, ap=ap, pop=pop, y=min([y for y in (G[x[0]][4] for x in l) if y.isdigit() and int(y) > 1900] or ['']), dur=round(dur), bpm=round(i[5] or 0), dif=dificultad(s, dur, i[5]), cap=cejilla(ac, i[7], i[8]) if i[7] is not None else 0, cats=cats, s=s, n=len(l), gs=gs, ts=next((J[x[0]][1].get('c') for x in l if x[0] in J), '')))
S.sort(key=lambda x: (-x['pop'], x['tp']))
pickle.dump(S, open('S.pkl', 'wb'))
print(len(S), 'canciones; dificultad', sorted(collections.Counter(x['dif'] for x in S).items())); print('cejilla', collections.Counter(x['cap'] for x in S[:20000]).most_common(8)); print({n: sum(n in x['cats'] for x in S) for n, _ in CATS})

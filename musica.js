/* Lógica musical de Garabato: sin pantalla ni red. La usan la página, el worker y las pruebas. */
'use strict';
const M = (() => {

/* ================= Acordes ================= */
const RAIZ = {C:0,D:2,E:4,F:5,G:7,A:9,B:11,DO:0,RE:2,MI:4,FA:5,SOL:7,LA:9,SI:11};
const NOTAS = {
  en: [['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'], ['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B']],
  es: [['Do','Do#','Re','Re#','Mi','Fa','Fa#','Sol','Sol#','La','La#','Si'], ['Do','Reb','Re','Mib','Mi','Fa','Solb','Sol','Lab','La','Sib','Si']],
};
const mod = (n, m) => ((n % m) + m) % m;
const N_ = 'Do|DO|Re|RE|Mi|MI|Fa|FA|Sol|SOL|La|LA|Si|SI|[A-G]';
const RE_ACORDE = new RegExp(`^(${N_})([#b]?)((?:maj|Maj|MAJ|min|dim|aug|sus|add|alt|m|M|[°ºø+Δ-]|[#b]?\\d+|\\/\\d+|[(),])*)(?:\\/(${N_})([#b]?))?$`);
const alt = s => s === '#' ? 1 : s === 'b' ? -1 : 0;
const cache = new Map();

/* "Lam7/Sol" -> {r:9, q:'m7', b:7}; null si no es un acorde */
function acorde(txt) {
  if (cache.has(txt)) return cache.get(txt);
  const m = RE_ACORDE.exec(txt.replace(/♯/g, '#').replace(/♭/g, 'b'));
  const a = m && {r: mod(RAIZ[m[1].toUpperCase()] + alt(m[2]), 12), q: calidad(m[3]),
                  b: m[4] ? mod(RAIZ[m[4].toUpperCase()] + alt(m[5]), 12) : null};
  cache.set(txt, a);
  return a;
}
/* Unifica las muchas formas de escribir lo mismo (Cmaj7, CM7, C7M, CΔ...) */
function calidad(q) {
  q = q.replace(/[(),]/g, '').replace(/maj|Maj|MAJ|Δ/g, 'M').replace(/min|-/g, 'm').replace(/[°º]/g, 'dim').replace(/ø7?/, 'm7b5');
  q = q.replace(/7M|7\+/, 'M7').replace(/^M$/, '').replace(/^mM$/, 'mM7').replace(/M(?=$|\D)/, 'M7').replace('7/9', '9').replace('6/9', '69').replace('7/4', '7sus4');
  const fijo = {'+':'aug', '+7':'aug7', '7#5':'aug7', '4':'sus4', '2':'sus2', sus:'sus4', '7sus':'7sus4', add2:'add9', add4:'add11', '/9':'add9', madd2:'madd9', 'm/9':'madd9'};
  return (fijo[q] || q).replace('M', 'maj');
}
const escribir = (a, bemoles, idioma) => {
  const n = NOTAS[idioma || 'en'][bemoles ? 1 : 0];
  return n[a.r] + a.q + (a.b == null ? '' : '/' + n[a.b]);
};
const mover = (a, s) => ({r: mod(a.r + s, 12), q: a.q, b: a.b == null ? null : mod(a.b + s, 12)});
const menor = a => /^(m(?!aj)|dim)/.test(a.q);
const triada = a => a.r * 2 + (menor(a) ? 1 : 0);          // 0..23, para comparar y votar
const sencillo = a => ({r: a.r, q: /^dim/.test(a.q) ? 'dim' : menor(a) ? 'm' : '', b: null});

const acordesDe = lineas => lineas.flatMap(l => l.ac.map(c => acorde(c.n))).filter(Boolean);

/* Tonalidad más probable: cuántos acordes le pertenecen, con peso extra al primero y al último */
function tonalidad(acs) {
  let mejor = {r: 0, m: false, v: -1};
  if (!acs.length) return null;
  const puntos = (t, mapa) => mapa[t] || 0;
  const mayor = {0:1.25, 5:1, 9:1, 10:1, 14:1, 19:1.05, 20:.4}, menorT = {1:1.25, 6:1, 11:1, 14:.7, 15:.9, 16:1, 20:1};
  for (let r = 0; r < 12; r++) for (const m of [false, true]) {
    let v = 0;
    acs.forEach((a, i) => {
      const t = mod(triada(a) - r * 2, 24);
      v += puntos(t, m ? menorT : mayor);
      if (t === (m ? 1 : 0) && (i === 0 || i === acs.length - 1)) v += acs.length * .06;
    });
    if (v > mejor.v + 1e-9) mejor = {r, m, v};
  }
  return {r: mejor.r, m: mejor.m};
}
const usaBemoles = t => !!t && [5, 10, 3, 8, 1].includes(t.m ? mod(t.r + 3, 12) : t.r);

/* Cejilla que deja las posturas más cómodas sin cambiar cómo suena */
function capoFacil(acs) {
  const facil = {0:0, 4:0, 8:0, 14:0, 18:0, 5:0, 9:0, 19:0, 10:2, 22:2.5, 23:2.5};
  let mejor = 0, costo = Infinity;
  for (let k = 0; k <= 7; k++) {
    let c = k * .12;
    acs.forEach(a => { const f = facil[triada(mover(a, -k))]; c += (f == null ? 3 : f) / acs.length; });
    if (c < costo - 1e-9) { costo = c; mejor = k; }
  }
  return mejor;
}

/* ================= Texto y canciones ================= */
const plano = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const EXTRA = /\b(live|en vivo|en directo|remaster(ed|izad[oa])?|version|versi[oó]n|demo|ac[uú]stic[oa]?|unplugged|remix|mix|edit|mono|stereo|bonus|karaoke|instrumental|feat|ft|with|con|deluxe|single|anniversary|session|mtv|oficial|official|video|audio|lyrics?|letra|hd|hq|cover)\b|\b(19|20)\d\d\b/i;
/* "Wonderwall - Remastered 2014 (Live)" -> "Wonderwall" */
const titulo = s => (s || '').replace(/\s*[([]([^)\]]*)[)\]]/g, (t, d) => EXTRA.test(d) ? '' : t)
  .replace(/\s+[-–]\s+(.*)$/, (t, d) => EXTRA.test(d) ? '' : t).trim() || s;
const esVariante = s => titulo(s) !== (s || '').trim();
const claveArtista = s => plano((s || '').split(/\s*(?:,|&|\/|;|\bfeat\b|\bft\b)\s*/i)[0]).replace(/^(los|las|la|el|the) /, '');

const palabras = s => plano(s).split(' ').filter(Boolean);
/* Parecido entre dos letras completas: palabras en común (0 a 1) */
function parecido(a, b) {
  const x = new Map(); let n = 0;
  const pa = palabras(a), pb = palabras(b);
  pa.forEach(p => x.set(p, (x.get(p) || 0) + 1));
  pb.forEach(p => { if (x.get(p)) { n++; x.set(p, x.get(p) - 1); } });
  return 2 * n / ((pa.length + pb.length) || 1);
}

/* Junta los resultados de todas las fuentes: una sola entrada por canción.
   r: {titulo, artista, dur, letra, lrc}. La letra elegida es la que más se repite. */
function agrupar(registros) {
  const grupos = [];
  registros.forEach(r => {
    const a = claveArtista(r.artista); let t = plano(titulo(r.titulo));
    // "Oasis - Wonderwall" o "Wonderwall (Oasis)", de Oasis, es "Wonderwall"
    if (a && t.startsWith(a + ' ')) t = t.slice(a.length + 1); else if (a && t.endsWith(' ' + a)) t = t.slice(0, -a.length - 1);
    if (!t || !a) return;
    let g = grupos.find(g => g.t === t && (g.a === a || g.a.startsWith(a + ' ') || a.startsWith(g.a + ' ')));
    if (!g) grupos.push(g = {t, a, regs: []});
    g.regs.push(r);
  });
  return grupos.map(g => ({id: g.t + '|' + g.a, ...masRepetido(g.regs), regs: g.regs}))
    .map((g, i) => [g, i]).sort((x, y) => y[0].regs.length - x[0].regs.length || x[1] - y[1]).map(x => x[0]);
}
const moda = (lista, clave) => {
  const c = new Map(); lista.forEach(x => { const k = clave(x); if (!c.has(k)) c.set(k, []); c.get(k).push(x); });
  return [...c.values()].sort((a, b) => b.length - a.length)[0] || [];
};
function masRepetido(regs) {
  const letras = [];                                       // cada una: {regs, letra}
  regs.filter(r => r.letra).forEach(r => {
    const l = letras.find(l => parecido(l.letra, r.letra) > .9);
    l ? l.regs.push(r) : letras.push({letra: r.letra, regs: [r]});
  });
  letras.sort((a, b) => b.regs.length - a.regs.length);
  const opciones = letras.map(l => {
    // entre las iguales, la sincronizada cuya duración más se repite y que no sea en vivo
    const con = l.regs.filter(r => r.lrc), estudio = con.filter(r => !esVariante(r.titulo));
    const r = moda(estudio.length ? estudio : con.length ? con : l.regs, r => Math.round((r.dur || 0) / 3))[0];
    return {letra: r.letra, lrc: r.lrc || '', dur: r.dur || 0, veces: l.regs.length};
  });
  return {titulo: titulo(moda(regs, r => titulo(r.titulo))[0].titulo), artista: moda(regs, r => r.artista)[0].artista, opciones};
}

function leerLRC(lrc) {
  const out = [];
  lrc.split(/\r?\n/).forEach(l => {
    const ts = [...l.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)], letra = l.replace(/\[[^\]]*\]/g, '').trim();
    ts.forEach(m => out.push({t: +m[1] * 60 + +m[2], letra, ac: []}));
  });
  return out.sort((a, b) => a.t - b.t);
}
const leerLetra = txt => txt.replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim().split('\n').map(l => ({letra: l.trim(), ac: []}));

/* ================= Leer versiones pegadas ================= */
const SECCION = /^(intro|verso|verse|estrofa|coro|estribillo|chorus|refr[aã]o|puente|bridge|outro|solo|pre-?\s?coro|pre-?\s?chorus|pre-?\s?estribillo|final|interludio|interlude|instrumental|riff|hook)\b[\s\d.xX()]*:?\s*/i;
const RELLENO = /^(\||\|\||-+|\/|%|,|N\.?C\.?|\(?[xX]\d+\)?|\(?\d+[xX]\)?|\.+|\*+)$/;
const ES_TAB = /^\s*[A-Ga-g]?[#b]?\s*[|:]?[-–\d\shpbrxXsvtTPH~/\\|()^*=.<>]{8,}$/;

/* Línea formada solo por acordes -> [{p, n}]; si no, null */
function lineaAcordes(l) {
  const ac = [];
  for (const m of l.matchAll(/\S+/g)) {
    const s = m[0].replace(/^[([|]+|[)\]|,.*]+$/g, '');
    if (!s || RELLENO.test(m[0]) || RELLENO.test(s)) continue;
    // también "Am-G-F" y "Am|G"
    const partes = acorde(s) ? [s] : s.split(/[|–-]+/).filter(Boolean);
    if (!partes.every(acorde)) return null;
    partes.forEach((x, i) => ac.push({p: m.index + i * 4, n: escribir(acorde(x))}));
  }
  return ac.length ? ac : null;
}
/* "[Am]Hola [G]mundo" -> letra y acordes en su sitio */
function lineaChordPro(l) {
  const ac = []; let letra = '', fin = 0;
  for (const m of l.matchAll(/\[([^\]]+)\]/g)) {
    const a = acorde(m[1].trim()); if (!a) return null;
    letra += l.slice(fin, m.index); fin = m.index + m[0].length;
    ac.push({p: letra.length, n: escribir(a)});
  }
  return ac.length ? {letra: letra + l.slice(fin), ac} : null;
}

function leerPegado(texto) {
  const filas = texto.replace(/\r/g, '').replace(/\u00a0/g, ' ').replace(/\t/g, '    ').replace(/\[\/?(ch|tab)\]/g, '').split('\n').map(l => l.trimEnd());
  const lineas = [], tabs = []; let sec = '', bloque = null, capo = 0;
  const poner = l => { if (sec) { l.sec = sec; sec = ''; } lineas.push(l); };
  const mc = /(?:capo|cejilla|cejuela|capotraste)\D{0,25}?(\d{1,2})/i.exec(filas.slice(0, 40).join('\n'));
  if (mc && +mc[1] < 12) capo = +mc[1];
  for (let i = 0; i < filas.length; i++) {
    let l = filas[i];
    if (ES_TAB.test(l) && /--/.test(l)) { if (!bloque) tabs.push(bloque = []); bloque.push(l.trim()); continue; }
    bloque = null;
    if (!l.trim()) { if (lineas.length && (lineas[lineas.length - 1].letra || lineas[lineas.length - 1].ac.length)) lineas.push({letra: '', ac: []}); continue; }
    const dir = /^\s*\{([^}:]+):?\s*([^}]*)\}\s*$/.exec(l);
    if (dir) { const c = dir[1].trim().toLowerCase(); if (/^(soc|start_of_chorus|chorus)$/.test(c)) sec = 'Coro'; else if (/^(c|comment)$/.test(c)) sec = dir[2]; continue; }
    if (/^\s*(capo|cejilla|cejuela|capotraste|tuning|afinaci[oó]n|tom|tono|key)\b.*\d*/i.test(l) && l.length < 60 && !lineas.length) continue;
    const corch = /^\s*\[([^\]]+)\]\s*(.*)$/.exec(l);
    if (corch && !acorde(corch[1].trim())) { sec = corch[1].trim(); if (!corch[2]) continue; l = corch[2]; }
    else { const s = SECCION.exec(l.trim()), resto = s && l.trim().slice(s[0].length); if (s && (!resto || (/:/.test(s[0]) && lineaAcordes(resto)))) { sec = s[0].replace(/[:\s]+$/, ''); if (!resto) continue; l = resto; } }
    const pro = lineaChordPro(l);
    if (pro) { pro.letra.trim() ? poner(pro) : poner({letra: '', ac: pro.ac}); continue; }
    const ac = lineaAcordes(l);
    if (!ac) { poner({letra: l.trim(), ac: []}); continue; }
    const sig = filas[i + 1];
    if (sig && sig.trim() && !lineaAcordes(sig) && !lineaChordPro(sig) && !(ES_TAB.test(sig) && /--/.test(sig)) && !/^\s*\[[^\]]+\]/.test(sig) && !SECCION.test(sig.trim())) {
      const sangria = sig.length - sig.trimStart().length;
      poner({letra: sig.trim(), ac: ac.map(c => ({p: Math.max(0, c.p - sangria), n: c.n}))}); i++;
    } else poner({letra: '', ac});
  }
  while (lineas.length && !lineas[lineas.length - 1].letra && !lineas[lineas.length - 1].ac.length) lineas.pop();
  return {lineas, tabs: tabs.map(b => b.join('\n')), capo};
}

/* Texto editable (ChordPro) de una canción, y vuelta */
const aTexto = lineas => lineas.map(l => {
  let s = l.letra; const fin = Math.max(0, ...l.ac.map(c => c.p));
  s = s.padEnd(l.letra ? fin : 0);
  if (!l.letra) s = l.ac.map(c => `[${c.n}]`).join(' ');
  else [...l.ac].sort((a, b) => b.p - a.p).forEach(c => { s = s.slice(0, c.p) + `[${c.n}]` + s.slice(c.p); });
  return (l.sec ? `[${l.sec}]\n` : '') + s.trimEnd();
}).join('\n');

/* ================= Alinear y votar ================= */
/* Cada palabra con su línea y posición */
function trocear(lineas) {
  const ps = [];
  lineas.forEach((l, i) => { for (const m of l.letra.matchAll(/[^\s]+/g)) { const w = plano(m[0]).replace(/ /g, ''); if (w) ps.push({w, i, p: m.index, n: m[0].length}); } });
  return ps;
}
/* Subsecuencia común más larga de palabras: mapa[v] = índice en base, o -1 */
function alinear(vs, base) {
  const n = vs.length, m = base.length, W = m + 1, t = new Uint16Array((n + 1) * W);
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    t[i * W + j] = vs[i].w === base[j].w ? t[(i + 1) * W + j + 1] + 1 : Math.max(t[(i + 1) * W + j], t[i * W + j + 1]);
  const mapa = new Int32Array(n).fill(-1);
  for (let i = 0, j = 0; i < n && j < m;) {
    if (vs[i].w === base[j].w && t[i * W + j] === t[(i + 1) * W + j + 1] + 1) mapa[i++] = j++;
    else if (t[(i + 1) * W + j] >= t[i * W + j + 1]) i++; else j++;
  }
  return mapa;
}
/* Pasa los acordes de una versión a las líneas de la letra base. */
function proyectar(version, base) {
  const vp = trocear(version), bp = trocear(base), mapa = alinear(vp, bp);
  const por = base.map(() => []), sueltas = [];             // sueltas: líneas sin letra (intro, solo)
  let ultima = -1, k = 0;
  version.forEach((l, i) => {
    const ini = k; while (k < vp.length && vp[k].i === i) k++;
    const suyas = []; for (let x = ini; x < k; x++) if (mapa[x] >= 0) suyas.push(x);
    if (!l.letra) { if (l.ac.length) sueltas.push({tras: ultima, l}); return; }
    // coincidencias dispersas de "que", "y"... no cuentan como la misma línea
    const junta = suyas.length && suyas.length >= (k - ini) * .5 && mapa[suyas[suyas.length - 1]] - mapa[suyas[0]] < (k - ini) * 2 + 3;
    if (!junta) return;
    ultima = bp[mapa[suyas[suyas.length - 1]]].i;
    l.ac.forEach(c => {
      let x = suyas.find(x => vp[x].p + vp[x].n > c.p), cola = 0;
      if (x == null) { x = suyas[suyas.length - 1]; cola = c.p - vp[x].p; }
      const b = bp[mapa[x]]; let dentro = cola || Math.max(0, Math.min(b.n - 1, c.p - vp[x].p));
      if (dentro === 1) dentro = 0;                         // una columna de más es descuido, no sílaba
      por[b.i].push({p: b.p + dentro, n: c.n});
    });
  });
  return {por, sueltas};
}
const sec_ = (acs, s) => acs.map(c => mod(triada(acorde(c.n)) + s * 2, 24)).join(',');
/* Cuánto coinciden dos versiones y cuántos semitonos hay que mover b para llegar a a */
function acuerdo(a, b) {
  let mejor = {s: 0, v: 0};
  for (let s = 0; s < 12; s++) {
    let v = 0, n = 0;
    a.por.forEach((x, i) => {
      const y = b.por[i]; if (!x.length || !y.length) return;
      n++; if (sec_(x, 0) === sec_(y, s)) { v++; return; }
      const X = new Set(sec_(x, 0).split(',')), Y = new Set(sec_(y, s).split(','));
      let c = 0; X.forEach(q => Y.has(q) && c++); v += .8 * c / Math.max(X.size, Y.size);
    });
    if (n && v / n > mejor.v + 1e-9) mejor = {s, v: v / n};
  }
  return mejor;
}
/* versiones: [{lineas, capo, audio?}]. Se queda, línea por línea, con los acordes que más se repiten.
   Las que están en otro tono se mueven al de la versión de referencia: la que más coincide con el resto. */
function votar(base, versiones) {
  const V = versiones.map(v => ({...proyectar(v.lineas, base), audio: !!v.audio, capo: v.capo || 0}));
  if (!V.length) return {lineas: base, coinciden: 0, capo: 0, ref: -1};
  const total = v => v.por.reduce((n, x) => n + x.length, 0);
  let ref = 0, max = -1;
  V.forEach((v, i) => {
    const s = V.reduce((n, w, j) => n + (i === j ? 0 : acuerdo(v, w).v), 0) + (v.audio ? 0 : 10) + (total(v) ? 5 : 0) + total(v) / 1e5;
    if (s > max) { max = s; ref = i; }
  });
  const R = V[ref], rel = V.map((w, i) => i === ref ? {s: 0, v: 1} : acuerdo(R, w));
  // Si el audio suena k semitonos más agudo que lo escrito, la versión va con cejilla en k
  const ia = V.findIndex(v => v.audio);
  let capo = R.capo; if (ia >= 0 && ia !== ref && rel[ia].v > .45) capo = mod(-rel[ia].s, 12) < 10 ? mod(-rel[ia].s, 12) : R.capo;
  let lineas = base.map((l, i) => {
    const votos = new Map();
    V.forEach((v, j) => {
      if (!v.por[i].length || (j !== ref && rel[j].v < .25)) return;
      const k = sec_(v.por[i], rel[j].s), x = votos.get(k) || {n: 0, j};
      x.n += (v.audio ? .6 : 1) + (j === ref ? .1 : 0); votos.set(k, x);
    });
    const g = [...votos.values()].sort((a, b) => b.n - a.n)[0];
    return {...l, ac: g ? V[g.j].por[i].map(c => ({p: c.p, n: escribir(mover(acorde(c.n), rel[g.j].s))})) : []};
  });
  // Un coro escrito una sola vez vale para todas sus repeticiones
  const vistos = new Map(); lineas.forEach(l => { const k = plano(l.letra); if (k && l.ac.length && !vistos.has(k)) vistos.set(k, l.ac); });
  lineas.forEach(l => { if (!l.ac.length && l.letra && vistos.has(plano(l.letra))) l.ac = vistos.get(plano(l.letra)).map(c => ({p: c.p, n: c.n})); });
  lineas = intercalar(lineas, R.sueltas);
  // Títulos de sección de la referencia
  secciones(lineas, versiones[ref].lineas);
  return {lineas, capo, ref, coinciden: rel.filter((x, i) => i === ref || x.v >= .6).length};
}
/* Mete intros y solos entre las líneas de letra, con un tiempo aproximado */
function intercalar(lineas, sueltas) {
  const out = [];
  const meter = tras => {
    const g = sueltas.filter(s => s.tras === tras); if (!g.length) return;
    // aprovecha el silencio marcado en la letra sincronizada, si lo hay
    let j = tras + 1; const huecos = []; while (j < lineas.length && !lineas[j].letra && !lineas[j].ac.length) huecos.push(lineas[j++]);
    const sig = lineas[j], prev = tras >= 0 ? lineas[tras] : null;
    const fin = sig && sig.t, ini = huecos[0] && huecos[0].t != null ? huecos[0].t : prev ? (prev.t != null && fin != null ? (prev.t + fin) / 2 : null) : 0;
    g.forEach((s, k) => out.push({...s.l, ac: s.l.ac.map(c => ({p: c.p, n: c.n})), ...(s.l.t != null ? {t: s.l.t} : ini != null && fin != null ? {t: ini + (fin - ini) * k / g.length} : {t: undefined})}));
  };
  meter(-1);
  lineas.forEach((l, i) => { out.push(l); meter(i); });
  return out;
}
function secciones(lineas, version) {
  let desde = 0;
  version.forEach(l => {
    if (!l.sec) return;
    const k = plano(l.letra), j = lineas.findIndex((x, i) => i >= desde && (l.letra ? parecido(x.letra, l.letra) > .6 : k === plano(x.letra) && x.ac.length));
    if (j >= 0) { lineas[j].sec = l.sec; desde = j + 1; }
  });
}
/* Tras editar a mano: devuelve los tiempos a las líneas que siguen siendo las mismas */
function conservarTiempos(nuevas, viejas) {
  let j = 0;
  nuevas.forEach(l => {
    const igual = v => plano(v.letra) === plano(l.letra) && (l.letra || (v.ac.length > 0) === (l.ac.length > 0));
    for (let k = j; k < viejas.length; k++) if (igual(viejas[k])) { l.t = viejas[k].t; j = k + 1; return; }
  });
  return nuevas;
}

/* ================= Fichas de la base de acordes ================= */
/* "(Bm G D A)2 Em" -> [Bm,G,D,A,Bm,G,D,A,Em] */
const desdoblar = s => { const o = []; for (const m of s.matchAll(/\(([^)]*)\)(\d+)|(\S+)/g)) m[3] ? o.push(m[3]) : [...Array(+m[2])].forEach(() => o.push(...m[1].split(' '))); return o; };
/* Línea de datos/c/*.txt. z: v verso, c coro, b puente, i intro, n instrumental, s solo, o final, x sin nombre */
function leerFicha(l) {
  const [titulo, artista, anio, dur, bpm, capo, dif, seg, ac, estilo] = l.split('\t');
  return {titulo, artista, anio, dur: +dur, bpm: +bpm, capo: +capo, dif: +dif, seg: +seg, estilo,
    sec: ac.split('|').map(x => { const t = x.slice(2); if (!t.includes(';')) return {z: x[0], ac: desdoblar(t), txt: t};
      // ";" marca dónde acaba cada renglón de la versión original
      const cortes = [0], a = []; t.split(';').forEach(l => { a.push(...l.trim().split(' ').filter(Boolean)); cortes.push(a.length); }); return {z: x[0], ac: a, cortes, txt: a.join(' ')}; })};
}
const NOMSEC = {v: 'verso', c: 'coro', b: 'puente', i: 'intro', n: 'instrumental', s: 'solo', o: 'final', x: ''};
/* Línea de acordes sin letra; "(Bm G D A)4" se muestra una vez con ×4 */
function sueltas(txt, sec) {
  const out = [], trozos = [...txt.matchAll(/\(([^)]*)\)(\d+)|([^()]+)/g)];
  trozos.forEach(m => { const a = (m[1] || m[3]).trim().split(' ').filter(Boolean); for (let i = 0; i < a.length; i += 8) out.push({letra: '', ac: a.slice(i, i + 8).map((n, k) => ({p: k * 5, n})), ...(m[2] ? {veces: +m[2]} : {})}); });
  if (out[0] && sec) out[0].sec = sec;
  return out;
}
/* Cada cuántos acordes se repite una sección; 0 si no es un ciclo */
function ciclo(a) {
  for (let p = 1; p <= 8 && p * 2 <= a.length; p++) { let n = 0; for (let j = p; j < a.length; j++) if (a[j] === a[j - p]) n++; if (n >= .85 * (a.length - p)) return p; }
  return 0;
}
/* La letra sincronizada suele venir sin separar estrofas; la normal sí las separa */
function separarEstrofas(sinc, letra) {
  const cortes = new Set(); let j = 0, blanco = false;
  (letra || '').split('\n').forEach(l => {
    const k = plano(l); if (!k) { blanco = true; return; }
    for (let q = j; q < Math.min(sinc.length, j + 6); q++) if (plano(sinc[q].letra) === k) { if (blanco) cortes.add(q); j = q + 1; break; }
    blanco = false;
  });
  return sinc.flatMap((l, i) => cortes.has(i) && i && sinc[i - 1].letra ? [{letra: '', ac: []}, l] : [l]);
}
/* Reparte los acordes de la ficha sobre la letra. El orden y las secciones son los de la ficha;
   el lugar exacto dentro de cada línea es aproximado, según el tiempo que dura cada una. */
function repartir(base, f) {
  const cantan = base.filter(l => l.letra);
  if (!cantan.length) return f.sec.flatMap(s => sueltas(s.txt, NOMSEC[s.z]));
  const L = base.map(l => ({...l, ac: []})), dur = f.dur || 210;
  // tiempo de cada línea: el real o, si la letra no está sincronizada, uno proporcional a su largo
  const real = cantan.every(l => l.t != null), T = [];
  if (real) L.forEach((l, i) => T.push(l.t != null ? l.t : null)); else { let s = 0; const w = L.map(l => l.letra ? 12 + l.letra.length : 14), tot = w.reduce((a, b) => a + b, 0); w.forEach(x => { T.push(dur * (.07 + .86 * s / tot)); s += x; }); }
  const idx = L.map((l, i) => i).filter(i => L[i].letra), durs = idx.slice(1).map((i, k) => T[i] - T[idx[k]]).sort((a, b) => a - b), med = durs[durs.length >> 1] || 4;
  // estrofas: por renglón en blanco, por silencio largo o donde empieza algo que se repite
  const cuenta = new Map(); idx.forEach(i => { const k = plano(L[i].letra); cuenta.set(k, (cuenta.get(k) || 0) + 1); });
  const rep = i => cuenta.get(plano(L[i].letra)) > 1, E = [];
  idx.forEach((i, k) => {
    const a = idx[k - 1], u = E[E.length - 1];
    if (!u || a !== i - 1 || T[i] - T[a] > med * 2.4 || (u.length >= 4 && rep(i) !== rep(a)) || u.length >= 12) E.push([i]); else u.push(i);
  });
  const txt = E.map(e => e.map(i => L[i].letra).join(' ')), igual = E.map((_, i) => E.map((_, j) => j).filter(j => j !== i && parecido(txt[j], txt[i]) > .74));
  // la primera estrofa repetida una sola vez es un verso que vuelve, no un coro
  const vuelve = igual[0].length === 1 ? [0, igual[0][0]] : [], coro = E.map((e, i) => igual[i].length > 0 && !vuelve.includes(i));
  // Qué sección le toca a cada grupo de estrofas y cuánto dura cada acorde. Las fichas suelen abreviar:
  // un ciclo se puede alargar o acortar, y un coro o verso ya usado se puede volver a usar.
  const Q = f.sec.map((s, i) => ({...s, i, p: ciclo(s.ac)})).filter(s => 'vcbxo'.includes(s.z)); if (!Q.length) { const u = f.sec.reduce((a, b) => b.ac.length > a.ac.length ? b : a); Q.push({z: 'x', ac: u.ac, i: 0, p: ciclo(u.ac), unica: true}); }
  const finDe = k => { const u = E[k][E[k].length - 1]; return Math.min(E[k + 1] ? T[E[k + 1][0]] : Infinity, T[u] + med * 1.6); };
  const gusto = (c, z, k) => z === 'x' ? 0 : z === 'c' ? (c ? (k ? -1.6 : -.2) : .6) : z === 'v' ? (c ? .5 : -.8) : z === 'b' ? (c ? .3 : -.3) : k > E.length - 3 ? 0 : 1;
  const largo = (q, seg, cd) => f.seg ? Math.max(1, Math.round(seg / cd)) : q.p ? Math.max(q.p, Math.round(seg / cd / q.p) * q.p) : q.ac.length;
  const solo = Q.length === 1 && Q[0].z === 'x', beat = f.bpm ? 60 / (f.bpm > 150 ? f.bpm / 2 : f.bpm < 65 ? f.bpm * 2 : f.bpm) : .55;
  let g = [], cd = f.seg;
  if (solo && !f.seg) {
    const q = Q[0], t0 = real ? 0 : T[idx[0]] * .5, t1 = f.dur || T[idx[idx.length - 1]] + med * 4; cd = (t1 - t0) / q.ac.length;
    // muy pocos acordes para tanta letra: la ficha es un ciclo o solo trae la primera estrofa, así que se repite
    const vuelta = q.p || (cd > 7 && q.ac.length);
    if (cd > 5 && vuelta) { cd = beat * 4; const ac = q.ac; q.ac = Array.from({length: Math.max(1, Math.round((t1 - t0) / cd / vuelta)) * vuelta}, (_, i) => ac[i % vuelta]); }
    g = [{q, l: E.flat(), t0, t1, ac: q.ac}];
  } else {
    let mejor = Infinity;
    for (const c of f.seg ? [f.seg] : [1, 2, 3, 4, 6, 8, 16].map(n => n * beat)) {
      const D = [], de = [];
      E.forEach((e, k) => { D.push(Q.map(() => Infinity)); de.push([]);
        Q.forEach((q, j) => {
          for (let a = k; a >= Math.max(0, k - 3); a--) {        // el grupo son las estrofas a..k
            let v = 0; for (let y = a; y <= k; y++) v += gusto(coro[y], q.z, y) + (y > a && coro[y] !== coro[y - 1] ? 1 : 0);
            const seg = Math.max(.5, finDe(k) - T[E[a][0]]), n = largo(q, seg, c);
            v += q.p ? .3 * Math.abs(Math.log2(n / q.ac.length)) + .8 * Math.abs(Math.log(seg / (n * c))) : 1.3 * Math.abs(Math.log(seg / (n * c)));
            v += f.seg ? (n % q.ac.length ? .5 : 0) : .25 * (k - a);
            if (a === 0) { const w = v + (f.seg ? 0 : .35 * j); if (w < D[k][j]) { D[k][j] = w; de[k][j] = [a, -1]; } continue; }
            Q.forEach((_, b) => { const u = D[a - 1][b] + v + (f.seg ? (j === b ? .2 : 0) : j > b ? .35 * (j - b - 1) : .75); if (u < D[k][j]) { D[k][j] = u; de[k][j] = [a, b]; } });
          }
        }); });
      const u = E.length - 1; let j = 0; for (let b = 1; b < Q.length; b++) if (D[u][b] < D[u][j]) j = b;
      if (D[u][j] < mejor - 1e-6) { mejor = D[u][j]; cd = c; g = []; for (let k = u; k >= 0;) { const [a, b] = de[k][j]; g.unshift({q: Q[j], l: E.slice(a, k + 1).flat(), t0: T[E[a][0]], t1: finDe(k)}); k = a - 1; j = b; } }
    }
    g.forEach(x => { const n = largo(x.q, x.t1 - x.t0, cd), p = f.seg ? x.q.ac.length : x.q.p || x.q.ac.length; x.ac = Array.from({length: n}, (_, i) => x.q.ac[i % p]); });
  }
  const antes = new Map(), fin = [];                       // líneas de intro, solo... que van delante de cada línea
  g.forEach((x, n) => {
    const ls = x.l, {t0, t1, ac} = x;
    const N = ac.length, p = ciclo(ac), m = ls.length, esc = Math.max(.6, N / m * .6);
    const cor = x.q.cortes && N === x.q.cortes[x.q.cortes.length - 1] && new Set(x.q.cortes);
    const fase = j => j >= N ? .6 : cor ? (cor.has(j) ? 0 : .9) : !p ? .25 : j % p === 0 ? 0 : p % 2 === 0 && j % (p / 2) === 0 ? .35 : p === 1 ? 0 : .9;
    // en qué acorde empieza cada línea: cerca de su tiempo y, si se puede, al empezar el ciclo
    const D = [], de = [];
    ls.forEach((i, k) => { const e = N * (T[i] - t0) / (t1 - t0 || 1); D.push(new Float64Array(N + 1)); de.push(new Int32Array(N + 1));
      for (let j = 0; j <= N; j++) {
        const c = ((j - e) / esc) ** 2 + fase(j) + (k === 0 && !solo ? j * 3 : 0);
        if (!k) { D[0][j] = c; continue; }
        let b = 0, v = Infinity; for (let a = Math.max(0, j - 12); a <= j; a++) { const u = D[k - 1][a] + (a === j ? .5 : 0); if (u < v) { v = u; b = a; } }
        D[k][j] = v + c; de[k][j] = b;
      } });
    let j = 0; for (let a = 1; a <= N; a++) if (D[m - 1][a] < D[m - 1][j]) j = a;
    const st = []; for (let k = m - 1; k >= 0; k--) { st[k] = j; j = de[k][j]; }
    if (st[0] > 0) antes.set(ls[0], [...(antes.get(ls[0]) || []), ...sueltas(ac.slice(0, st[0]).join(' '), 'intro')]);
    ls.forEach((i, k) => {
      let mio = ac.slice(st[k], k + 1 < m ? st[k + 1] : N);
      const tope = Math.max(4, Math.ceil(N / m * 2)), sobra = mio.slice(tope); mio = mio.slice(0, tope);
      if (sobra.length) { const s = sueltas(sobra.join(' '), ''); if (k + 1 < m) antes.set(ls[k + 1], [...(antes.get(ls[k + 1]) || []), ...s]); else if (g[n + 1]) antes.set(g[n + 1].l[0], [...(antes.get(g[n + 1].l[0]) || []), ...s]); else fin.push(...s); }
      const s = L[i].letra, w = [0, ...[...s.matchAll(/\s+\S/g)].map(z => z.index + z[0].length - 1)]; let u = -1;
      L[i].ac = mio.map((n, q) => { const d = q / mio.length * s.length; let c = w.filter(z => z > u).reduce((a, b) => a == null || Math.abs(b - d) < Math.abs(a - d) ? b : a, null); if (c == null) c = Math.max(s.length + 1, u + 5); u = c; return {p: c, n}; });
    });
    if (NOMSEC[x.q.z]) L[ls[0]].sec = NOMSEC[x.q.z];
    // lo instrumental que la ficha pone justo antes de esta sección
    if (!f.seg && !x.q.unica) { const des = n ? g[n - 1].q.i + 1 : 0, ins = f.sec.slice(des, x.q.i).filter(s => 'ins'.includes(s.z)).flatMap(s => sueltas(s.txt, NOMSEC[s.z])); if (ins.length) antes.set(ls[0], [...ins, ...(antes.get(ls[0]) || [])]); }
  });
  if (!f.seg && !Q[0].unica) fin.push(...f.sec.slice(g[g.length - 1].q.i + 1).filter(s => 'inso'.includes(s.z)).flatMap(s => sueltas(s.txt, NOMSEC[s.z])));
  const out = [];
  L.forEach((l, i) => {
    const x = antes.get(i);
    if (x) { const prev = [...out].reverse().find(q => q.t != null), a = prev ? (real ? Math.min(prev.t + med, l.t) : null) : 0; x.forEach((s, k) => { if (real) s.t = a + (l.t - a) * k / x.length; out.push(s); }); if (out[out.length - 1].letra === '' && !l.sec) l.sec = ''; }
    out.push(l);
  });
  return [...out, ...fin.map(s => ({...s}))];
}

return {acorde, escribir, mover, menor, triada, sencillo, acordesDe, tonalidad, usaBemoles, capoFacil, plano, titulo, claveArtista, parecido, agrupar, masRepetido, leerLRC, leerLetra,
        leerPegado, aTexto, votar, conservarTiempos, leerFicha, desdoblar, separarEstrofas, repartir, mod};
})();
if (typeof module !== 'undefined') module.exports = M;

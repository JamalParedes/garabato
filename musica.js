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

/* Acordes del audio [{t, n}] -> "versión" sobre la letra sincronizada */
function audioAVersion(acs, base, dur) {
  const porTiempo = (a, b) => acs.filter(c => c.t >= a && c.t < b);
  const con = base.filter(l => l.t != null);
  const bloques = lista => { const o = []; for (let i = 0; i < lista.length; i += 4) o.push({letra: '', t: lista[i].t, ac: lista.slice(i, i + 4).map((c, k) => ({p: k * 6, n: c.n, t: c.t}))}); return o; };
  if (!con.length) return bloques(acs);
  const out = bloques(porTiempo(0, con[0].t - .3));
  con.forEach((l, i) => {
    const fin = con[i + 1] ? con[i + 1].t : dur, a = l.t - .3, z = fin - .3;
    const suyos = porTiempo(a, z).map(c => ({...c}));
    const previo = [...acs].reverse().find(c => c.t < a);
    if (previo && (!suyos.length || suyos[0].t > l.t + .5)) suyos.unshift({n: previo.n, t: l.t});
    if (!l.letra) { out.push(...bloques(suyos)); return; }
    // nadie canta una línea corta durante 20 s: lo que sobra va después de la letra
    const canto = Math.min(fin - l.t, Math.max(2, l.letra.length * .14)), n = l.letra.length;
    let resto = 0;
    out.push({letra: l.letra, t: l.t, ac: suyos.map(c => {
      const f = (c.t - l.t) / canto; if (f >= 1) return {p: n + 2 + 5 * resto++, n: c.n, t: c.t};
      let p = Math.max(0, Math.round(f * n)); while (p > 0 && l.letra[p - 1] !== ' ') p--;
      return {p, n: c.n, t: c.t};
    }).filter((c, k, v) => !k || c.p !== v[k - 1].p)});
  });
  return out;
}

/* ================= Rasgueos ================= */
// D abajo, U arriba, x golpe apagado, - silencio. Un signo por corchea.
const PATRONES = [
  {id:'pop', n:'Pop de siempre', c:4, p:'D-DU-UDU'}, {id:'balada', n:'Balada', c:4, p:'D---D-DU'},
  {id:'negras', n:'Solo abajo', c:4, p:'D-D-D-D-'}, {id:'rock', n:'Rock', c:4, p:'D-DUD-DU'},
  {id:'bachata', n:'Latino con golpe', c:4, p:'D-xU-UxU'}, {id:'contra', n:'Contratiempo (ska, reggae)', c:4, p:'-U-U-U-U'},
  {id:'vals', n:'Vals', c:3, p:'D-D-D-'}, {id:'vals2', n:'Vals con vuelta', c:3, p:'D-DUDU'},
  {id:'seis', n:'6/8 balada', c:6, p:'D-DUDU'}, {id:'seis2', n:'6/8 marcado', c:6, p:'D--D-U'},
];
const sugerir = (compas, bpm) => compas === 3 ? 'vals' : compas === 6 ? 'seis' : bpm < 80 ? 'balada' : bpm > 145 ? 'negras' : 'pop';

/* ================= Acordes desde el audio ================= */
function crearFFT(n) {
  const cos = new Float64Array(n / 2), sen = new Float64Array(n / 2), inv = new Uint32Array(n), b = Math.log2(n);
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sen[i] = Math.sin(2 * Math.PI * i / n); }
  for (let i = 0; i < n; i++) { let r = 0; for (let j = 0; j < b; j++) r |= ((i >> j) & 1) << (b - 1 - j); inv[i] = r; }
  return (re, im) => {
    for (let i = 0; i < n; i++) { const j = inv[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let s = 2; s <= n; s <<= 1) {
      const h = s >> 1, paso = n / s;
      for (let i = 0; i < n; i += s) for (let j = 0, k = 0; j < h; j++, k += paso) {
        const c = cos[k], d = -sen[k], p = i + j, q = p + h, x = re[q] * c - im[q] * d, y = re[q] * d + im[q] * c;
        re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y;
      }
    }
  };
}
const LO = 28, HI = 96, B3 = (HI - LO + 1) * 3;               // de Mi1 a Do7, tres bandas por semitono

/* Espectro en escala musical de cada instante */
function espectro(x, sr, hop, avisar) {
  const N = sr > 16000 ? 16384 : 8192, fft = crearFFT(N), re = new Float64Array(N), im = new Float64Array(N), v = new Float64Array(N);
  for (let i = 0; i < N; i++) v[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N);
  const banda = new Int16Array(N / 2).fill(-1);
  for (let k = 1; k < N / 2; k++) { const b = Math.round((69 + 12 * Math.log2(k * sr / N / 440) - LO) * 3) + 1; if (b >= 0 && b < B3) banda[k] = b; }
  // en los graves hay menos rayas que bandas: cada banda vacía toma la raya más cercana
  const vacias = []; for (let b = 0; b < B3; b++) { const k = 440 * 2 ** (((b - 1) / 3 + LO - 69) / 12) * N / sr; if (k < 60) vacias.push([b, k]); }
  const F = Math.max(1, Math.floor(x.length / hop)), S = [];
  for (let f = 0; f < F; f++) {
    const ini = f * hop - N / 2 + (hop >> 1);
    for (let i = 0; i < N; i++) { const s = x[ini + i]; re[i] = s ? s * v[i] : 0; im[i] = 0; }
    fft(re, im);
    const s = new Float32Array(B3);
    for (let k = 1; k < N / 2; k++) if (banda[k] >= 0) s[banda[k]] = Math.max(s[banda[k]], Math.hypot(re[k], im[k]));
    vacias.forEach(([b, k]) => { const a = Math.floor(k), r = k - a; s[b] = Math.hypot(re[a], im[a]) * (1 - r) + Math.hypot(re[a + 1], im[a + 1]) * r; });
    S.push(s);
    if (avisar && f % 100 === 0) avisar(.75 * f / F);
  }
  return S;
}

function acordesDeAudio(x, sr, avisar) {
  const hop = Math.round(sr * .186), S = espectro(x, sr, hop, avisar), F = S.length;
  // Afinación general de la grabación, en tercios de semitono
  let sx = 0, sy = 0;
  S.forEach(s => s.forEach((e, b) => { const a = 2 * Math.PI * (b % 3) / 3; sx += e * Math.cos(a); sy += e * Math.sin(a); }));
  const desv = Math.atan2(sy, sx) / (2 * Math.PI) * 3 - 1;    // 0 si está afinada a La 440
  // Notas presentes: cada nota explica sus armónicos (mínimos cuadrados no negativos)
  const K = HI - LO + 1, dic = [];
  for (let n = 0; n < K; n++) { const d = []; for (let h = 1; h <= 8; h++) { const b = (n + 12 * Math.log2(h)) * 3 + 1 + desv, e = .7 ** (h - 1), i = Math.floor(b), r = b - i; if (i >= 0 && i < B3) d.push([i, e * (1 - r)]); if (i + 1 >= 0 && i + 1 < B3) d.push([i + 1, e * r]); } dic.push(d); }
  const alto = [], bajo = [], fuerza = new Float32Array(F);
  S.forEach((s, f) => {
    // blanqueo: cada banda frente a lo que la rodea
    const y = new Float32Array(B3); let e = 0;
    for (let b = 0; b < B3; b++) { let m = 0, q = 0, c = 0; for (let j = Math.max(0, b - 18); j <= Math.min(B3 - 1, b + 18); j++) { m += s[j]; q += s[j] * s[j]; c++; } m /= c; const de = Math.sqrt(Math.max(1e-12, q / c - m * m)); y[b] = s[b] > m ? (s[b] - m) / Math.sqrt(de) : 0; e += s[b]; }
    fuerza[f] = e;
    const a = new Float32Array(K).fill(1), num = new Float32Array(K);
    for (let n = 0; n < K; n++) for (const [i, w] of dic[n]) num[n] += w * y[i];
    for (let it = 0; it < 14; it++) {
      const r = new Float32Array(B3);
      for (let n = 0; n < K; n++) if (a[n] > 1e-4) for (const [i, w] of dic[n]) r[i] += a[n] * w;
      for (let n = 0; n < K; n++) { let d = 1e-6; for (const [i, w] of dic[n]) d += w * r[i]; a[n] *= num[n] / d; }
    }
    const A = new Float32Array(12), B = new Float32Array(12);
    for (let n = 0; n < K; n++) { const m = n + LO, w = m < 52 ? (m - 40) / 12 : m > 76 ? (96 - m) / 20 : 1; if (w > 0) A[m % 12] += a[n] * w; if (m <= 55) B[m % 12] += a[n] * (m <= 45 ? 1 : (55 - m) / 10); }
    alto.push(A); bajo.push(B);
    if (avisar && f % 200 === 0) avisar(.75 + .2 * f / F);
  });
  // Suavizado corto y normalización
  const suave = C => C.map((_, f) => { const o = new Float32Array(12); for (let j = Math.max(0, f - 2); j <= Math.min(F - 1, f + 2); j++) for (let k = 0; k < 12; k++) o[k] += Math.sqrt(C[j][k]) * (3 - Math.abs(j - f)); let m = 0; for (const z of o) m += z * z; m = Math.sqrt(m) || 1; return o.map(z => z / m); });
  const A = suave(alto), B = suave(bajo);
  const ord = [...fuerza].sort((a, b) => a - b), silencio = ord[Math.floor(F * .9)] * .04;
  const emite = A.map((a, f) => {
    const e = new Float32Array(25);
    for (let c = 0; c < 24; c++) { const r = c >> 1, t = r + (c & 1 ? 3 : 4), otra = r + (c & 1 ? 4 : 3); e[c] = (a[r] + a[t % 12] + a[(r + 7) % 12]) / 1.732 - .35 * a[otra % 12] + .28 * B[f][r] + .08 * B[f][(r + 7) % 12]; }
    e[24] = fuerza[f] < silencio ? 3 : .45;
    return e;
  });
  // Viterbi: dos pasadas; la segunda favorece los acordes de la tonalidad encontrada
  const recorrer = bono => {
    const CAMBIO = 1.5, D = []; let v = new Float32Array(25);
    emite.forEach(e => {
      let m = 0; for (let c = 1; c < 25; c++) if (v[c] > v[m]) m = c;
      const n = new Float32Array(25), d = new Uint8Array(25);
      for (let c = 0; c < 25; c++) { const salta = v[m] - CAMBIO > v[c]; d[c] = salta ? m : c; n[c] = (salta ? v[m] - CAMBIO : v[c]) + 1.6 * e[c] + (bono ? bono[c] : 0); }
      D.push(d); v = n;
    });
    let c = 0; for (let k = 1; k < 25; k++) if (v[k] > v[c]) c = k;
    const r = new Uint8Array(F); for (let f = F - 1; f >= 0; f--) { r[f] = c; c = D[f][c]; }
    return r;
  };
  let est = recorrer();
  const cuenta = []; est.forEach(c => { if (c < 24) cuenta.push({r: c >> 1, q: c & 1 ? 'm' : '', b: null}); });
  const tono = tonalidad(cuenta);
  if (tono) {
    const base = tono.m ? mod(tono.r + 3, 12) : tono.r, dentro = new Set([0, 5, 9, 10, 14, 19].map(t => mod(t + base * 2, 24)));
    const bono = new Float32Array(25); for (let c = 0; c < 24; c++) bono[c] = dentro.has(c) ? .12 : c === mod(8 + base * 2, 24) || c === mod(20 + base * 2, 24) ? .06 : 0;
    est = recorrer(bono);
  }
  const out = [];
  est.forEach((c, f) => { if (c === 24) { if (out.length) out[out.length - 1].mudo = true; return; } const n = NOTAS.en[0][c >> 1] + (c & 1 ? 'm' : ''), u = out[out.length - 1]; if (!u || u.n !== n) out.push({t: Math.max(0, f * hop / sr), n}); });
  return {acordes: out.map(({t, n}) => ({t: +t.toFixed(2), n})), tono, dur: x.length / sr};
}

/* Pulso: cada cuánto se repiten los golpes */
function tempo(x, sr) {
  const h = Math.round(sr / 100), n = Math.floor(x.length / h), N = 512, fft = crearFFT(N), re = new Float64Array(N), im = new Float64Array(N);
  let ant = new Float32Array(N / 2); const g = new Float32Array(n);
  for (let f = 0; f < n; f++) {
    for (let i = 0; i < N; i++) { re[i] = (x[f * h + i] || 0) * (.5 - .5 * Math.cos(2 * Math.PI * i / N)); im[i] = 0; }
    fft(re, im); const a = new Float32Array(N / 2);
    for (let k = 1; k < N / 2; k++) { a[k] = Math.log1p(50 * Math.hypot(re[k], im[k])); if (a[k] > ant[k]) g[f] += a[k] - ant[k]; }
    ant = a;
  }
  const y = g.map((v, i) => { let m = 0, c = 0; for (let j = Math.max(0, i - 25); j < Math.min(n, i + 25); j++) { m += g[j]; c++; } return Math.max(0, v - m / c); });
  const ac = lag => { let s = 0; const a = Math.floor(lag), r = lag - a; for (let i = 0; i + a + 1 < n; i++) s += y[i] * (y[i + a] * (1 - r) + y[i + a + 1] * r); return s; };
  let mejor = 100, max = 0;
  for (let b = 55; b <= 190; b += .5) { const l = 6000 / b, v = (ac(l) + .5 * ac(l * 2) + .25 * ac(l * 4)) * Math.exp(-.5 * (Math.log2(b / 110) / .75) ** 2); if (v > max) { max = v; mejor = b; } }
  return Math.round(mejor);
}

return {acorde, escribir, mover, menor, triada, sencillo, acordesDe, tonalidad, usaBemoles, capoFacil, plano, titulo, claveArtista, parecido, agrupar, leerLRC, leerLetra,
        leerPegado, aTexto, votar, conservarTiempos, audioAVersion, PATRONES, sugerir, acordesDeAudio, tempo, mod};
})();
if (typeof module !== 'undefined') module.exports = M;

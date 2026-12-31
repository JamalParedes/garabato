'use strict';
const $ = id => document.getElementById(id);
/* Crea elementos; el texto entra siempre como texto, nunca como HTML (viene de internet) */
function h(tag, at, ...hijos) {
  const e = document.createElement(tag);
  for (const k in at) k.startsWith('on') ? e[k] = at[k] : k === 'class' ? e.className = at[k] : at[k] === true ? e.setAttribute(k, '') : at[k] != null && at[k] !== false && e.setAttribute(k, at[k]);
  e.append(...hijos.flat().filter(x => x != null)); return e;
}
const NS = 'http://www.w3.org/2000/svg';
const mk = (tag, at, par) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (par) par.appendChild(e); return e; };
let toastT = 0;
function toast(m) { const e = $('toast'); e.textContent = m; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 2800); }
const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

/* ================= Guardado ================= */
const leer = (k, x) => { try { return JSON.parse(localStorage.getItem(k)) || x; } catch (e) { return x; } };
const escribirL = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { toast('no hay espacio para guardar'); return false; } };
const S = Object.assign({notas: 'en', letra: 21}, leer('garabato.ajustes', {}));
let mias = leer('garabato.canciones', {});
if (typeof mias !== 'object' || Array.isArray(mias)) mias = {};

/* ================= Garabatos (del Afinador) ================= */
function rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
const f1 = n => n.toFixed(1);
function smooth(p, closed) {
  const n = p.length; let d = '';
  if (closed) {
    const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = m(p[n - 1], p[0]); d = 'M' + f1(s[0]) + ' ' + f1(s[1]);
    for (let i = 0; i < n; i++) { const e = m(p[i], p[(i + 1) % n]); d += 'Q' + f1(p[i][0]) + ' ' + f1(p[i][1]) + ' ' + f1(e[0]) + ' ' + f1(e[1]); }
    return d + 'Z';
  }
  d = 'M' + f1(p[0][0]) + ' ' + f1(p[0][1]);
  for (let i = 1; i < n - 1; i++) { const e = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]; d += 'Q' + f1(p[i][0]) + ' ' + f1(p[i][1]) + ' ' + f1(e[0]) + ' ' + f1(e[1]); }
  return d + 'L' + f1(p[n - 1][0]) + ' ' + f1(p[n - 1][1]);
}
function wCircle(R, amp, n, r, cx, cy) { const p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, q = R + (r() - .5) * 2 * amp; p.push([(cx || 0) + q * Math.cos(a), (cy || 0) + q * Math.sin(a)]); } return smooth(p, true); }
function wEllipse(rx, ry, rot, r) { const p = [], c = Math.cos(rot), s = Math.sin(rot); for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, x = rx * Math.cos(a) + (r() - .5) * 1.6, y = ry * Math.sin(a) + (r() - .5) * 1.6; p.push([x * c - y * s, x * s + y * c]); } return smooth(p, true); }
function wLine(x1, y1, x2, y2, r, amp, n) { amp = amp == null ? 1.1 : amp; n = n || 5; const p = [], dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1; for (let i = 0; i <= n; i++) { const t = i / n, o = i === 0 || i === n ? 0 : (r() - .5) * 2 * amp; p.push([x1 + dx * t - dy / L * o, y1 + dy * t + dx / L * o]); } return smooth(p, false); }
(function fondo() {
  const g = $('doodles'), r = rng(42), P = '#f2f0e6';
  const dd = (paths, x, y, s, rot, extra) => { const q = mk('g', {transform: `translate(${x} ${y}) rotate(${rot}) scale(${s})`}, g); paths.forEach(d => { mk('path', {d}, q); mk('path', {d, transform: 'translate(1.1 .9)', opacity: .45, 'stroke-width': 1.6}, q); }); if (extra) extra(q); };
  const ojo = (q, x, y, R) => mk('circle', {cx: x, cy: y, r: R, fill: P}, q);
  dd([wEllipse(30, 11, 0, r), wEllipse(30, 11, Math.PI / 3, r), wEllipse(30, 11, -Math.PI / 3, r)], 62, 132, 1.15, -8, q => ojo(q, 0, 0, 4));
  dd([wCircle(27, 3.2, 15, r), smooth([[-12, 7], [0, 14], [12, 6]])], 338, 74, 1, 10, q => { ojo(q, -9, -6, 2.6); ojo(q, 9, -6, 2.6); });
  { const p = [], o = [0, 2, 4, 1, 3, 0]; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; p.push([28 * Math.cos(a), 28 * Math.sin(a)]); } dd(o.slice(1).map((k, i) => wLine(...p[o[i]], ...p[k], r, 1.2, 4)), 352, 196, 1, 12); }
  dd([wLine(-18, -28, -6, 28, r, 2, 5), wLine(-4, -30, 8, 28, r, 2, 5), wLine(10, -26, 22, 28, r, 2, 5)], 48, 262, 1, -8);
  dd([smooth([[0, -40], [-9, -18], [6, -14], [-6, 8], [8, 14], [-2, 40]]), smooth([[-6, 8], [-22, 18], [-28, 34]])], 352, 312, 1.1, 6);
  dd([wEllipse(11, 8, -.4, r), wEllipse(11, 8, -.4, r), wLine(10, -4, 14, -48, r), smooth([[14, -48], [30, -40], [26, -24]])], 48, 398, 1, -6);                 // corchea
  dd([smooth([[-22, -20], [0, -27], [22, -20], [18, 6], [0, 30], [-18, 6]], true), wLine(-8, -8, 8, -8, r, 1, 3)], 350, 446, 1.1, 14);                          // púa
  dd([wCircle(24, 1.6, 20, r), wCircle(8, 1, 12, r)], 46, 510, 1, 0);                                                                                             // disco
  dd([smooth([[-26, 14], [-28, -16], [0, -30], [28, -16], [26, 14]]), wEllipse(6, 12, .1, r), wLine(-26, 4, -26, 24, r), wLine(26, 4, 26, 24, r)], 352, 566, 1, -6); // audífonos
  { const p = []; for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2; p.push([24 * Math.sin(t) ** 3 + r() - .5, -1.5 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) + r() - .5]); } dd([smooth(p, true), wLine(-26, -4, -38, -14, r, 1, 2), wLine(26, -4, 38, -14, r, 1, 2), smooth([[-8, 6], [0, 11], [8, 6]])], 56, 624, 1, -6, q => { ojo(q, -8, -4, 2.4); ojo(q, 8, -4, 2.4); }); }
  dd([wEllipse(9, 7, -.4, r), wEllipse(9, 7, -.4, r), wLine(8, -4, 11, -40, r), wLine(11, -40, 41, -46, r), wLine(41, -46, 38, -10, r), wCircle(8, 1, 12, r, 30, -8)], 334, 690, 1, 4);   // semicorcheas
  { const z = (n, a) => { const p = []; for (let i = 0; i < n; i++) p.push([-32 + i * 5.2, (i % 2 ? a : -a) + (r() - .5) * 5]); return smooth(p); }; dd([z(14, 9)], 52, 716, 1, -10); dd([z(12, 8)], 200, 772, 1, 8); }
  [[200, 30], [250, 96], [130, 330], [300, 380], [120, 520], [290, 600], [210, 690]].forEach((q, i) => i % 2 ? dd([wLine(-6, -6, 6, 6, r, .6, 2), wLine(6, -6, -6, 6, r, .6, 2)], q[0], q[1], 1, i * 20) : mk('circle', {cx: q[0], cy: q[1], r: 2.6, fill: P, stroke: 'none'}, g));
  const poner = () => { const W = innerWidth, k = W >= 1400 ? 1.5 : W >= 900 ? 1.3 : W >= 640 ? 1.15 : 1, T = 400 * k; $('tile').setAttribute('patternTransform', `translate(${f1(M.mod((W - T) / 2, T))} 0) scale(${k})`); };
  addEventListener('resize', poner); poner();
  const svg = "<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .5 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>";
  $('grain').style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  mk('path', {d: smooth([[4, 9], [60, 4], [120, 11], [190, 5], [250, 10], [296, 6]])}, $('raya'));
})();

/* ================= Base de acordes (carpeta datos) ================= */
const texto = async u => { const r = await fetch(u); if (!r.ok) throw Object.assign(new Error('http'), {codigo: r.status}); return r.text(); };
const memo = f => { const m = new Map(); return k => { if (!m.has(k)) m.set(k, f(k).catch(e => { m.delete(k); throw e; })); return m.get(k); }; };
const fila = l => { const [i, dif, titulo, artista] = l.split('\t'); return {i: +i, dif: +dif, titulo, artista}; };
const lista = memo(async u => (await texto('datos/' + u + '.txt')).split('\n').filter(Boolean).map(fila));
const trozo = memo(async n => (await texto(`datos/c/${n}.txt`)).split('\n'));
const indice = memo(async () => JSON.parse(await texto('datos/indice.json')));
const especiales = memo(async () => JSON.parse(await texto('datos/especiales.json')));
const ficha = async i => ({...M.leerFicha((await trozo(i >> 8))[i & 255]), i, ...(await especiales())[i]});
const archivo = p => { const b = p.replace('$', ''); return (/^[a-z0-9]+$/.test(b) ? b : '_' + [...b].map(c => c.codePointAt(0).toString(16)).join('-')) + (b === p ? '' : '$'); };
/* Cada palabra vive en un archivo según sus primeras letras; se baja solo el de la palabra menos común */
async function buscarLocal(q) {
  const ix = await indice(), ws = M.plano(q).split(' ').filter(Boolean); let mejor = null;
  ws.forEach(w => { for (let n = w.length; n > 0; n--) { const p = w.slice(0, n), c = ix[p]; if (c == null) continue;
    const k = c < 0 && ix[p + '$'] && p === w && ws.length > 1 ? p + '$' : p, t = Math.abs(ix[k]) + (c < 0 && k === p ? 1e6 : 0);
    if (!mejor || t < mejor.t) mejor = {k, t}; break; } });
  if (!mejor) return [];
  const cabe = r => { const t = (M.plano(r.titulo) + ' ' + M.plano(r.artista)).split(' '); return ws.every(w => t.some(x => x.startsWith(w))); };
  const nota = r => { const t = M.plano(r.titulo), a = M.plano(r.artista), x = ws.join(' '); return (x === t + ' ' + a || x === a + ' ' + t || a === x ? 1e6 : t === x ? 2e4 : t.startsWith(x) ? 1500 : 0) - r.i; };
  return (await lista('b/' + archivo(mejor.k))).filter(cabe).sort((a, b) => nota(b) - nota(a));
}

/* ================= Letras ================= */
const pedir = async url => { const r = await fetch(url); if (!r.ok) throw Object.assign(new Error('http'), {codigo: r.status}); return r.json(); };
const deLrclib = l => (Array.isArray(l) ? l : []).filter(r => !r.instrumental && r.plainLyrics && !/karaoke/i.test(r.trackName + r.artistName)).map(r => ({titulo: r.trackName || '', artista: r.artistName || '', dur: r.duration || 0, letra: r.plainLyrics, lrc: r.syncedLyrics || ''}));
/* Busca la letra en varias fuentes y se queda con la que más se repite */
async function letras(titulo, artista) {
  const t = M.titulo(titulo), a = artista.split(', ')[0], q = encodeURIComponent; let regs = [], fallo = 0;
  const mia = r => M.parecido(M.titulo(r.titulo), t) > .6 && (!a || M.claveArtista(r.artista).includes(M.claveArtista(a)) || M.claveArtista(a).includes(M.claveArtista(r.artista)));
  try { regs = deLrclib(await pedir(`https://lrclib.net/api/search?track_name=${q(t)}&artist_name=${q(a)}`)).filter(mia); } catch (e) { fallo++; }
  if (!regs.length) try { regs = deLrclib(await pedir(`https://lrclib.net/api/search?q=${q(t + ' ' + a)}`)).filter(mia); } catch (e) { fallo++; }
  if (!regs.length && a) try { const d = await pedir(`https://api.lyrics.ovh/v1/${q(a)}/${q(t)}`); if (d.lyrics) regs = [{titulo, artista, dur: 0, letra: d.lyrics.replace(/^Paroles de la chanson.*\r?\n/i, ''), lrc: ''}]; } catch (e) { if (!e.codigo) fallo++; }
  return regs.length ? M.masRepetido(regs).opciones : fallo ? null : [];                 // null: no hubo conexión
}

/* ================= Buscador ================= */
let turno = 0;
const dif = n => n ? h('span', {class: 'dif ' + (n < 4 ? 'baja' : n < 7 ? 'media' : 'alta'), title: 'Dificultad de los acordes', 'aria-label': `Dificultad ${n} de 10`}, h('b', {}, n), '/10') : null;
const filaCancion = r => h('li', {}, h('button', {class: 'abrir', onclick: () => abrirFila(r)}, h('b', {}, r.titulo), h('span', {}, r.artista)), dif(r.dif));
function mostrar(rs, dicho) { $('resultados').replaceChildren(...rs.map(filaCancion)); $('estado').textContent = dicho || ''; }
async function buscar(q) {
  const mio = ++turno; $('explorar').hidden = $('mias').hidden = !!q; if (!q) return mostrar([]);
  $('estado').textContent = 'buscando…';
  try {
    const rs = await buscarLocal(q); if (mio !== turno) return;
    if (rs.length) return mostrar(rs.slice(0, 40));
    // no está en la base: al menos se ofrece la letra
    const otras = M.agrupar(deLrclib(await pedir('https://lrclib.net/api/search?q=' + encodeURIComponent(q)))).slice(0, 12); if (mio !== turno) return;
    mostrar(otras.map(g => ({titulo: g.titulo, artista: g.artista})), otras.length ? 'No tengo los acordes de esta. Hay letra, y puedes pegarle los acordes:' : 'No la encontré. Revisa cómo está escrita o prueba solo con el título.');
  } catch (e) { if (mio === turno) mostrar([], navigator.onLine ? 'No pude buscar. Prueba en un momento.' : 'Sin internet: abre una de tus canciones guardadas.'); }
}
const CATEGORIAS = [['populares', 'populares'], ['rock-espanol', 'rock en español'], ['latina', 'latina'], ['rock', 'rock'], ['grunge', 'grunge'], ['clasicos', 'clásicos'], ['pop', 'pop'], ['indie', 'indie'], ['punk', 'punk'], ['metal', 'metal'], ['folk', 'acústica'], ['reggae', 'reggae'], ['country', 'country'], ['blues-jazz', 'blues y jazz'], ['cristiana', 'cristiana']];
const azar = (l, n) => { l = [...l]; const o = []; while (o.length < n && l.length) o.push(l.splice(Math.floor(Math.random() * l.length), 1)[0]); return o; };
let cat = 'rock-espanol', nivel = 0;
async function pintarCategoria() {
  document.querySelectorAll('#cats button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === cat));
  try { $('sugeridas').replaceChildren(...azar(await lista('k/' + cat), 8).map(filaCancion)); } catch (e) { $('sugeridas').replaceChildren(h('li', {}, h('p', {class: 'nota'}, 'No pude cargar las canciones.'))); }
}
async function sorpresa() {
  try { const l = nivel ? await lista('n/' + nivel) : await lista('k/populares'); abrirFila(azar(l, 1)[0]); } catch (e) { toast('no pude elegir una canción'); }
}

/* ================= Canción abierta ================= */
let C = null, tiempos = [], linea = [], acs = [], iL = -1, iA = -1, sencillos = false, bemoles = false;
const idDe = (t, a) => M.plano(M.titulo(t)) + '|' + M.claveArtista(a);
const nueva = (id, titulo, artista) => ({id, titulo, artista, dur: 0, dif: 0, ficha: null, opciones: [], op: 0, versiones: [], lineas: [], tabs: [], editada: false, sube: 0, capo: 0, capoV: 0, coinciden: 0});
const guardada = () => C && !!mias[C.id];
function guardar() { mias[C.id] = C; if (!escribirL('garabato.canciones', mias)) delete mias[C.id]; $('guardar').setAttribute('aria-pressed', guardada()); }
const alCambiar = () => { if (guardada()) guardar(); };
async function abrirFila(r) {
  const id = idDe(r.titulo, r.artista); if (mias[id]) return abrir(mias[id]);
  const c = nueva(id, r.titulo, r.artista); c.cargando = true;
  if (r.i != null) { try { c.ficha = await ficha(r.i); } catch (e) { return toast('no pude abrir esa canción'); } c.dif = c.ficha.dif; c.dur = c.ficha.dur; }
  abrir(c);                                                 // los acordes se ven ya; la letra llega enseguida
  const o = await letras(c.titulo, c.artista); c.cargando = false; c.sinRed = o === null; c.opciones = o || [];
  if (o && o[0]) c.dur = c.dur || o[0].dur;
  if (C === c) { recalcular(); pintar(); }
}
/* Letra + acordes. Si el usuario pegó versiones, mandan esas; si no, la ficha de la base. */
function recalcular() {
  if (C.editada) return;
  const o = C.opciones[C.op]; let base = !o ? [] : o.lrc ? M.separarEstrofas(M.leerLRC(o.lrc), o.letra) : M.leerLetra(o.letra);
  const V = C.versiones.map(v => M.leerPegado(v.texto));
  if (V.length) {
    if (!base.some(l => l.letra)) base = V.reduce((a, b) => b.lineas.length > a.lineas.length ? b : a).lineas.filter(l => !l.ac.length || l.letra).map(l => ({letra: l.letra, ac: []}));
    const r = M.votar(base, V); C.lineas = r.lineas; C.coinciden = r.coinciden; C.capoV = C.capo = r.capo;
  } else { C.lineas = C.ficha ? M.repartir(base, {...C.ficha, dur: o && o.dur || C.ficha.dur}) : base; C.capoV = C.capo = 0; }
  C.tabs = [...new Set(V.flatMap(p => p.tabs))];
}
/* Acorde guardado -> el que se toca ahora: cejilla de la versión + cambio de tono - cejilla puesta */
const suena = a => M.mover(a, C.capoV + C.sube);
function visto(n) { let a = M.mover(suena(M.acorde(n)), -C.capo); if (sencillos) a = M.sencillo(a); return a; }
const nom = a => M.escribir(a, bemoles, S.notas);

/* Momento de cada línea y acorde, para que la hoja avance sola */
const duracion = () => Math.max(C.dur || 0, Math.max(0, ...C.lineas.map(l => l.t || 0)) + 5, 60);
function calcularTiempos() {
  const L = C.lineas, n = L.length, dur = duracion(), peso = l => l.letra || l.ac.length ? 1 : .4;
  tiempos = L.map(l => l.t != null ? l.t : null);
  for (let i = 0; i < n;) {
    if (tiempos[i] != null) { i++; continue; }
    let j = i; while (j < n && tiempos[j] == null) j++;
    const a = i ? tiempos[i - 1] : 0, z = j < n ? tiempos[j] : dur, desde = i ? i - 1 : i;
    let tot = 0; for (let k = desde; k < j; k++) tot += peso(L[k]);
    let s = i ? peso(L[i - 1]) : 0; for (let k = i; k < j; k++) { tiempos[k] = a + (z - a) * s / tot; s += peso(L[k]); }
    i = j;
  }
  acs = [];
  L.forEach((l, i) => {
    const d = (i + 1 < n ? tiempos[i + 1] : dur) - tiempos[i], canto = l.letra ? Math.min(d, Math.max(2, l.letra.length * .14)) : d;
    l.ac.forEach((c, k) => acs.push({i, k, n: c.n, t: c.t != null ? c.t : tiempos[i] + (l.letra ? Math.min(d * .95, canto * c.p / Math.max(l.letra.length, 1)) : d * k / l.ac.length)}));
  });
}

function abrir(c) {
  C = c; sencillos = false; parar(); R.pos = 0; if (!C.lineas.length) recalcular();
  $('cTitulo').textContent = C.titulo; $('cArtista').textContent = C.artista; $('cDif').replaceChildren(dif(C.dif) || ''); document.title = C.titulo + ' · Garabato';
  $('inicio').hidden = true; $('cancion').hidden = false; document.body.classList.add('leyendo'); scrollTo(0, 0);
  if (!history.state || !history.state.c) history.pushState({c: 1}, '');
  pintar();
}
function cerrar() { if (!C) return; parar(); C = null; document.title = 'Garabato'; $('cancion').hidden = true; $('inicio').hidden = false; document.body.classList.remove('leyendo'); pintarGuardadas(); }
addEventListener('popstate', cerrar);
$('volver').onclick = () => history.back();

function pintar() {
  const todos = M.acordesDe(C.lineas), tono = M.tonalidad(todos.map(suena)), pos = M.tonalidad(todos.map(a => M.mover(suena(a), -C.capo))), f = C.ficha || {};
  bemoles = M.usaBemoles(pos); calcularTiempos(); iL = iA = -1;
  $('guardar').setAttribute('aria-pressed', guardada());
  $('tonoV').textContent = (C.sube > 0 ? '+' : '') + C.sube; $('capoV').textContent = C.capo;
  const tn = (t, b) => M.escribir({r: t.r, q: '', b: null}, b, S.notas) + (t.m ? ' menor' : ' mayor');
  $('suena').textContent = !tono ? '' : `Suena en ${tn(tono, M.usaBemoles(tono))}` + (C.capo ? `, con posturas de ${tn(pos, bemoles)} y cejilla en el traste ${C.capo}.` : '.') + (sencillos ? ' Acordes simplificados.' : '')
    + (f.capo > 0 && f.capo < 5 && !C.capo && !C.sube ? ` Para tocar encima del disco, prueba la cejilla en el ${f.capo}.` : '') + (f.bpm ? ` ${f.bpm} bpm.` : '');
  $('facil').setAttribute('aria-pressed', sencillos); $('facil').disabled = !tono;
  pintarHoja(); pintarDiagramas(); pintarExtras();
  const q = encodeURIComponent(`${C.titulo} ${C.artista}`), sitio = s => `https://duckduckgo.com/?q=${encodeURIComponent('site:' + s + ' ')}${q}`;
  $('enlaces').replaceChildren(...[['Ultimate Guitar', `https://www.ultimate-guitar.com/search.php?search_type=title&value=${q}`], ['Cifra Club', sitio('cifraclub.com')], ['LaCuerda', sitio('lacuerda.net')], ['Songsterr', `https://www.songsterr.com/?pattern=${q}`], ['YouTube', `https://www.youtube.com/results?search_query=${q}+guitarra`]]
    .map(([n, u]) => h('a', {href: u, target: '_blank', rel: 'noopener'}, n)));
  $('otras').hidden = C.opciones.length < 2;
  $('pos').max = duracion(); $('durV').textContent = mmss(duracion());
  cuadro(true);
}

/* Riff y rasgueo: solo los que son de verdad de esta canción */
function tabular(riff) {
  const f = ['e', 'B', 'G', 'D', 'A', 'E'].map(x => x + '|');
  riff.split(' ').forEach(t => {
    if (t === '|') return f.forEach((_, i) => { f[i] += '-|'; });
    const n = {}; if (t !== '-') t.split('+').forEach(x => { const [c, tr] = x.split('.'); n[c] = tr; });
    const w = Math.max(1, ...Object.values(n).map(x => x.length)); f.forEach((_, i) => { f[i] += '-' + (n[i + 1] || '').padEnd(w, '-'); });
  });
  return f.map(l => l + '-|').join('\n');
}
function sonarRiff(riff) {
  sonido(); let t = ctx.currentTime + .05; if (!salida) { salida = ctx.createDynamicsCompressor(); salida.connect(ctx.destination); }
  riff.split(' ').filter(x => x !== '|').forEach(x => { if (x !== '-') x.split('+').forEach(y => { const [c, tr] = y.split('.'); nota(AL_AIRE[6 - c] + +tr, t, .4, .5); }); t += .26; });
}
/* D abajo, U arriba, B solo el bajo, X golpe apagado, S y s golpe corto (abajo y arriba), M y m apagado (abajo y arriba), P abajo con la palma */
const ESTILOS = {
  po: ['pop', 'D.DU.UDU', 2, 0], pr: ['pop movido', 'D.DUDUDU', 2, 0], le: ['balada', 'D...D.DU.UD.D.DU', 4, 0], ro: ['rock', 'D.DUD.DU', 2, 0], rl: ['rock lento', 'D.D.D.DUD.D.D.DU', 4, 0], rr: ['rock rápido', 'DDDUD.DU', 2, 0],
  pu: ['punk', 'DDDDDDDD', 2, 0], me: ['metal', 'PPPPPPPP', 2, 0], gr: ['grunge', 'D.DUXUDU', 2, 0], fo: ['acústico', 'D.D.DUDU', 2, 0], fl: ['acústico lento', 'D...D.DUD...D.DU', 4, 0], co: ['country', 'B.DUB.DU', 2, 0], bl: ['blues y swing', 'D..D.UD..D.U', 3, 0],
  fu: ['soul y funk', 'D.XUD.XU', 2, 0], rg: ['reggae', '.S.S.S.S', 2, 0], sk: ['ska', '.s.s.s.s', 2, 0], ba: ['bachata', 'D.DUD.XU', 2, 0], cu: ['cumbia', 'B.DUB.DU', 2, 0], ra: ['ranchera en vals', 'B.D.D.', 2, 0], no: ['norteño', 'B.D.B.D.', 2, 0],
  bo: ['bolero', 'B.DUDUDU', 2, 0], tr: ['tropical', 'D.XU.UXU', 2, 0], ru: ['rumba', 'D.XUDUXU', 2, 0], bs: ['bossa', 'D..D..D...D..D..', 4, 0], rt: ['reguetón', 'D..U..D.D..U..D.', 4, 0], va: ['vals', 'B.DUDU', 2, 0],
};
const GOLPES = {D: 'abajo', U: 'arriba', B: 'solo el bajo', X: 'golpe apagado', S: 'corto', s: 'corto', M: 'cuerdas apagadas', m: 'cuerdas apagadas', P: 'con la palma apoyada'};
function dibujarRasgueo(barras, div, swing) {
  const r = rng(5), abajo = [wLine(15, 5, 15, 38, r, 1), wLine(15, 38, 7, 28, r, .5, 2), wLine(15, 38, 23, 28, r, .5, 2)], arriba = [wLine(15, 38, 15, 5, r, 1), wLine(15, 5, 7, 15, r, .5, 2), wLine(15, 5, 23, 15, r, .5, 2)], punto = wCircle(2.6, .4, 8, r, 25, 40), raya = wLine(8, 21, 22, 21, r, .5, 2);
  const A = {D: abajo, U: arriba, B: [wCircle(8, .8, 12, r, 15, 26)], X: [wLine(7, 14, 23, 30, r, 1), wLine(23, 14, 7, 30, r, 1)], S: [...abajo, punto], s: [...arriba, punto], M: [...abajo, raya], m: [...arriba, raya], P: [...abajo, wLine(6, 43, 24, 43, r, .5, 2)], '.': []};
  const cuenta = i => i % div === 0 ? String(i / div + 1) : div === 2 ? 'y' : div === 4 ? ['', 'e', 'y', 'a'][i % 4] : '·';
  return h('div', {class: 'rasgueo', role: 'img', 'aria-label': 'Rasgueo: ' + [...barras].map(c => GOLPES[c] || (c === '|' ? 'segundo compás' : '')).filter(Boolean).join(', ')},
    barras.split('|').map(b => h('div', {class: 'compas'}, [...b].map((c, i) => { const v = mk('svg', {viewBox: '0 0 30 46', 'aria-hidden': 'true'}); (A[c] || []).forEach(d => mk('path', {d}, v)); return h('div', {class: 'gol' + (i % div ? '' : ' pulso')}, v, cuenta(i)); }))), swing ? h('p', {class: 'nota'}, 'Con swing: el segundo golpe de cada par llega un poco tarde.') : null);
}
const leyenda = b => { const l = []; if (/B/.test(b)) l.push('círculo: solo la cuerda grave'); if (/X/.test(b)) l.push('×: golpe apagado'); if (/[Ss]/.test(b)) l.push('con punto: corto, corta el sonido enseguida'); if (/[Mm]/.test(b)) l.push('con raya: cuerdas apagadas'); if (/P/.test(b)) l.push('subrayado: con la palma apoyada'); return l.length ? h('p', {class: 'nota'}, l.join(' · ')) : ''; };
function pintarExtras() {
  const f = C.ficha || {}, out = [], arriba = [], q = encodeURIComponent(`${C.titulo} ${C.artista}`);
  if (f.riff) { const [n, af, r] = f.riff; arriba.push(h('h2', {}, n), h('pre', {tabindex: 0}, tabular(r)), h('div', {class: 'fila'}, h('button', {class: 'bt', onclick: () => sonarRiff(r)}, 'oír el riff'), af ? h('span', {class: 'nota'}, 'Afinación: ' + af + '.') : null)); }
  if (C.tabs && C.tabs.length) out.push(h('h2', {}, 'Tablatura'), ...C.tabs.map(t => h('pre', {tabindex: 0}, t)));
  const est = ESTILOS[f.estilo], video = h('a', {href: `https://www.youtube.com/results?search_query=${q}+rasgueo+guitarra`, target: '_blank', rel: 'noopener'}, 'Verlo en video');
  if (f.ras) {
    out.push(h('h2', {}, 'Rasgueo de la canción'));
    f.ras.forEach(([b, d, sw, n]) => out.push(n ? h('p', {class: 'nota'}, n) : '', dibujarRasgueo(b, d, sw)));
    out.push(leyenda(f.ras.map(x => x[0]).join('')), h('p', {class: 'nota'}, `Según ${f.ras[0][4]}. `, video));
  } else if (est) out.push(h('h2', {}, 'Rasgueo ', h('small', {}, 'sugerido')), dibujarRasgueo(...est.slice(1)), leyenda(est[1]), h('p', {class: 'nota'}, `Estilo ${est[0]}: va bien con esta canción, pero no es el original. `, video));
  else if (C.lineas.some(l => l.ac.length)) out.push(h('h2', {}, 'Rasgueo'), h('p', {class: 'nota'}, 'No lo tengo. ', video));
  $('riff').replaceChildren(...arriba); $('extras').replaceChildren(...out);
}

function pintarHoja() {
  const cont = $('hoja'), out = [], con = C.lineas.some(l => l.ac.length); linea = [];
  const letra = C.lineas.some(l => l.letra), rep = C.versiones.length;
  if (C.cargando) out.push(h('p', {class: 'nota'}, con ? 'Acordes listos. Trayendo la letra…' : 'Trayendo la letra…'));
  else if (!con) out.push(h('div', {class: 'aviso'}, h('b', {}, letra ? 'No tengo los acordes de esta' : 'No encontré esta canción'), h('p', {}, 'Ábrela en una de las páginas de «Más versiones», cópiala entera y pégala aquí. Si pegas varias, me quedo con lo que más se repite.'), h('button', {class: 'bt lleno', onclick: hojaPegar}, 'pegar versión')));
  else out.push(h('p', {class: 'nota'}, C.editada ? 'Corregida por ti.' : rep ? (rep === 1 ? 'Acordes de la versión que pegaste.' : `${C.coinciden} de ${rep} versiones coinciden.`)
    : letra ? 'El lugar de cada acorde sobre la letra es aproximado.' : C.sinRed ? 'Sin conexión para traer la letra: aquí están los acordes por secciones.' : 'No encontré la letra: aquí están los acordes por secciones.'));
  C.lineas.forEach((l, i) => {
    if (l.sec) out.push(h('div', {class: 'sec'}, l.sec));
    const e = h('div', {class: 'ln' + (l.letra ? l.ac.length ? ' ca' : '' : l.ac.length ? ' solo' : ''), onclick: () => tocarLinea(i)});
    if (!l.letra) { l.ac.forEach((c, k) => e.append(h('i', {'data-k': k}, nom(visto(c.n))))); if (l.veces > 1) e.append(h('span', {class: 'veces'}, '×' + l.veces)); }
    else {
      // cada acorde se pega al trozo de palabra que empieza debajo, para que al partirse la línea no se separen
      let p = 0; const s = l.letra;
      l.ac.forEach((c, k) => {
        const sig = l.ac[k + 1] ? l.ac[k + 1].p : Infinity, ini = Math.min(c.p, s.length);
        if (ini > p) e.append(s.slice(p, ini)); if (c.p >= s.length && k === l.ac.findIndex(x => x.p >= s.length)) e.append(' ');
        const n = nom(visto(c.n)); let fin = ini; while (fin < s.length && fin < sig && (s[fin] !== ' ' || fin - ini < n.length * 1.8)) fin++;
        e.append(h('span', {class: 'pz', 'data-n': n}, h('i', {'data-k': k}, n), s.slice(ini, fin) || '\u00a0')); p = Math.max(p, fin);
      });
      e.append(s.slice(p));
    }
    linea.push(e); out.push(e);
  });
  cont.replaceChildren(...out);
}

/* ================= Diagramas ================= */
let BD = null; const elegida = {};
const CLAVES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], AL_AIRE = [40, 45, 50, 55, 59, 64];
fetch('acordes.json').then(r => r.json()).then(d => { BD = d; if (C) { pintarDiagramas(); cuadro(true); } }).catch(() => toast('no pude cargar los diagramas'));
function posturas(a) {
  if (!BD) return [];
  const g = BD[CLAVES[a.r]], q = {'': 'major', m: 'minor'}[a.q] || a.q;
  if (a.b != null) for (const n of [M.escribir({r: a.b, q: '', b: null}), M.escribir({r: a.b, q: '', b: null}, true)]) { const p = g[a.q + '/' + n]; if (p) return p; }
  return g[q] || g[M.menor(a) ? 'minor' : 'major'];
}
const postura = a => { const p = posturas(a); return p[(elegida[M.escribir(a)] || 0) % (p.length || 1)]; };
function dibujar(a) {
  const p = postura(a), svg = mk('svg', {viewBox: '0 0 110 128', role: 'img', 'aria-label': 'Postura de ' + nom(a)}); if (!p) return svg;
  const [tr, dedos, base] = p, r = rng(M.triada(a) * 31 + base), X = i => 17 + i * 16, Y = f => 22 + f * 20, t = (x, y, s, at) => { const e = mk('text', {x, y, 'text-anchor': 'middle', 'font-family': 'Mano,cursive', 'font-size': 15, fill: '#f2f0e6', ...at}, svg); e.textContent = s; };
  const tinta = {fill: 'none', stroke: '#f2f0e6', 'stroke-linecap': 'round'};
  for (let i = 0; i < 6; i++) mk('path', {...tinta, d: wLine(X(i), Y(0), X(i), Y(5), r, .6), 'stroke-width': 2.4 - i * .22}, svg);
  for (let f = 0; f <= 5; f++) mk('path', {...tinta, d: wLine(X(0), Y(f), X(5), Y(f), r, .7), 'stroke-width': f === 0 && base === 1 ? 5.5 : 1.8, opacity: f ? .6 : 1}, svg);
  if (base > 1) t(7, Y(.5) + 5, base, {fill: '#ffd23a'});
  const ceja = {}; dedos.forEach((d, i) => { if (d > 0 && tr[i] > 0) (ceja[d + ',' + tr[i]] = ceja[d + ',' + tr[i]] || []).push(i); });
  Object.entries(ceja).forEach(([k, c]) => { if (c.length > 1) { const y = Y(+k.split(',')[1] - .5); mk('path', {...tinta, d: wLine(X(c[0]), y, X(c[c.length - 1]), y, r, .8), 'stroke-width': 12}, svg); } });
  tr.forEach((f, i) => { if (f <= 0) return t(X(i), 15, f ? '×' : '○', {fill: f ? '#a09e94' : '#f2f0e6', 'font-size': 14}); mk('path', {d: wCircle(7.4, .5, 10, r, X(i), Y(f - .5)), fill: '#f2f0e6'}, svg); if (dedos[i] > 0) t(X(i), Y(f - .5) + 4.5, dedos[i], {fill: '#0a0a0a', 'font-size': 13}); });
  return svg;
}
function pintarDiagramas() {
  const v = new Map(); C.lineas.forEach(l => l.ac.forEach(c => { const a = visto(c.n), k = M.escribir(a); if (!v.has(k)) v.set(k, a); }));
  $('diagramas').replaceChildren(...(v.size ? [...v].map(([k, a]) => {
    const n = posturas(a).length;
    return h('div', {class: 'dg', 'data-n': k}, h('button', {'aria-label': 'Oír ' + nom(a), onclick: () => sonarAcorde(a)}, h('span', {class: 'n'}, nom(a)), dibujar(a)),
      n > 1 ? h('button', {class: 'otro', onclick: () => { elegida[k] = ((elegida[k] || 0) + 1) % n; pintarDiagramas(); cuadro(true); }}, `otra (${(elegida[k] || 0) + 1}/${n})`) : null);
  }) : [h('p', {class: 'nota'}, 'Aparecen cuando la canción tenga acordes.')]));
}

/* ================= Sonido ================= */
let ctx = null; const pulsadas = {};
function sonido() { const AC = window.AudioContext || window.webkitAudioContext; if (!ctx) ctx = new AC(); if (ctx.state !== 'running') ctx.resume(); return ctx; }
function cuerda(m) {   // cuerda pulsada, como en el Afinador: los agudos se apagan antes
  if (pulsadas[m]) return pulsadas[m];
  const sr = ctx.sampleRate, f = 440 * 2 ** ((m - 69) / 12), N = Math.floor(sr * 1.8), b = ctx.createBuffer(1, N, sr), d = b.getChannelData(0), nh = Math.min(12, Math.floor(sr * .45 / f)); let pk = 0;
  for (let k = 1; k <= nh; k++) { const a = k ** -.9, tau = .9 / (1 + .5 * (k - 1)), w = 2 * Math.PI * f * k / sr, u = Math.min(N, Math.floor(sr * tau * 6)); for (let n = 0; n < u; n++) d[n] += a * Math.min(1, n / 150) * Math.exp(-n / (sr * tau)) * Math.sin(w * n + k * .7); }
  for (const v of d) pk = Math.max(pk, Math.abs(v)); for (let n = 0; n < N; n++) d[n] /= pk || 1;
  return pulsadas[m] = b;
}
let salida = null;
function sonarAcorde(a) {
  const p = postura(a); if (!p) return; sonido();
  if (!salida) { salida = ctx.createDynamicsCompressor(); salida.connect(ctx.destination); }
  p[0].map((f, i) => f < 0 ? null : AL_AIRE[i] + C.capo + (f ? f + p[2] - 1 : 0)).filter(x => x != null).forEach((m, i) => nota(m, ctx.currentTime + .03 + i * .011, .24, 1.8));
}
function nota(m, t, vol, dura) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = cuerda(m); g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0, t + dura * .5, dura * .17); s.connect(g).connect(salida); s.start(t); s.stop(t + dura); }

/* ================= La hoja avanza sola ================= */
const R = {on: false, pos: 0, ini: 0, vel: 1};
const ahora = () => R.on ? R.pos + (performance.now() - R.ini) / 1000 * R.vel : R.pos;
function ir(t) { R.pos = Math.max(0, Math.min(t, duracion())); R.ini = performance.now(); cuadro(true); }
let pantalla = null;
function tocar() {
  if (!C) return; if (R.on) return parar();
  if (ahora() >= duracion() - .3) ir(0);
  R.ini = performance.now(); R.on = true; $('tocarI').setAttribute('d', 'M8 4.5V19.5M16 4.5V19.5'); $('tocar').setAttribute('aria-label', 'Pausar'); $('tocarI').style.strokeWidth = 5;
  if (navigator.wakeLock) navigator.wakeLock.request('screen').then(w => { R.on ? pantalla = w : w.release(); }).catch(() => {});
  cuadro(true); requestAnimationFrame(avanzar);
}
function parar() {
  if (R.on) R.pos = ahora(); R.on = false;
  $('tocarI').setAttribute('d', 'M7 4.2 19.5 12 7.2 20Z'); $('tocarI').style.strokeWidth = ''; $('tocar').setAttribute('aria-label', 'Tocar');
  if (pantalla) { pantalla.release().catch(() => {}); pantalla = null; }
}
let ult = 0;
function avanzar(t) { if (!R.on) return; if (t - ult > 60) { ult = t; cuadro(); } requestAnimationFrame(avanzar); }
function cuadro(forzar) {
  if (!C) return;
  let t = ahora();
  if (R.on && t >= duracion()) { parar(); t = R.pos = duracion(); }
  let l = -1; for (let i = 0; i < tiempos.length && tiempos[i] <= t + .05; i++) l = i;
  let a = -1; for (let i = 0; i < acs.length && acs[i].t <= t + .05; i++) a = i;
  if (document.activeElement !== $('pos') || R.on) $('pos').value = t; $('tiempo').textContent = mmss(t);
  if (l !== iL || forzar) {
    if (linea[iL]) linea[iL].classList.remove('act');
    if (linea[l] && (R.on || t > 0)) { linea[l].classList.add('act'); if (R.on) linea[l].scrollIntoView({block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}); }
    iL = l;
  }
  if (a !== iA || forzar) {
    document.querySelectorAll('#hoja i.on').forEach(e => e.classList.remove('on'));
    const x = acs[a], y = acs.slice(a + 1).find(z => !x || z.n !== x.n), vx = x && visto(x.n), vy = y && visto(y.n);
    const activa = acs.length > 0 && (R.on || t > 0); $('ahora').classList.toggle('on', activa);
    if (activa) {
      if (x) { const e = linea[x.i].querySelector(`i[data-k="${x.k}"]`); if (e) e.classList.add('on'); }
      const d = (n, v) => h('div', {class: 'dg'}, h('span', {}, n), h('div', {class: 'n'}, v ? nom(v) : '–'), v ? dibujar(v) : '');
      $('ahora').replaceChildren(d('ahora', vx), d('sigue', vy));
      document.querySelectorAll('#diagramas .dg').forEach(e => e.classList.toggle('on', !!vx && e.dataset.n === M.escribir(vx)));
    }
    iA = a;
  }
}
$('tocar').onclick = tocar; $('pos').oninput = e => ir(+e.target.value);
$('vel').onclick = () => { const v = [1, .9, .8, .7, .6, .5, 1.1, 1.25], p = ahora(); R.vel = v[(v.indexOf(R.vel) + 1) % v.length]; R.pos = p; R.ini = performance.now(); $('vel').textContent = String(R.vel).replace('.', ',') + '×'; };
const tocarLinea = i => { if (!getSelection().toString()) ir(tiempos[i]); };

/* ================= Tono y cejilla ================= */
const cambiarTono = d => { C.sube = M.mod(C.sube + d + 5, 12) - 5; pintar(); alCambiar(); };
const cambiarCapo = d => { C.capo = Math.max(0, Math.min(11, C.capo + d)); pintar(); alCambiar(); };
$('tonoMenos').onclick = () => cambiarTono(-1); $('tonoMas').onclick = () => cambiarTono(1); $('capoMenos').onclick = () => cambiarCapo(-1); $('capoMas').onclick = () => cambiarCapo(1);
$('facil').onclick = () => { sencillos = !sencillos; C.capo = sencillos ? M.capoFacil(M.acordesDe(C.lineas).map(suena)) : C.capoV; pintar(); alCambiar(); };
$('guardar').onclick = () => { if (guardada()) { if (!confirm('¿Quitar esta canción de las guardadas?')) return; delete mias[C.id]; escribirL('garabato.canciones', mias); $('guardar').setAttribute('aria-pressed', false); } else { guardar(); if (guardada()) toast('guardada: ya funciona sin internet'); } };

/* ================= Ventanas ================= */
const dlg = $('dlg'); let alCerrar = null;
function ventana(t, ...cont) { $('dlgT').textContent = t; $('dlgC').replaceChildren(...cont.flat().filter(Boolean)); if (!dlg.open) dlg.showModal(); }
$('dlgX').onclick = () => dlg.close(); dlg.onclick = e => { if (e.target === dlg && !alCerrar) dlg.close(); }; dlg.onclose = () => { if (alCerrar) { alCerrar(); alCerrar = null; } };
const seguro = () => !C.editada || confirm('Corregiste esta canción a mano. Si sigues, se rehace con las versiones y pierdes esas correcciones.');
function aplicar(m) { C.editada = false; C.sube = 0; sencillos = false; recalcular(); guardar(); pintar(); if (m) toast(m); }

function hojaPegar() {
  const ta = h('textarea', {class: 'campo', 'aria-label': 'Letra con acordes', placeholder: 'Am              G\nPega aquí la letra con los acordes encima,\no con los acordes [Am]entre corchetes.'});
  const lista = C.versiones.map(v => h('div', {class: 'op'}, h('span', {}, v.nombre, h('small', {}, `${M.acordesDe(M.leerPegado(v.texto).lineas).length} acordes`)), h('button', {class: 'red', 'aria-label': 'Quitar ' + v.nombre, onclick: () => { if (!seguro()) return; C.versiones = C.versiones.filter(x => x !== v); aplicar(); hojaPegar(); }}, '✕')));
  ventana('Pegar versión', ta, h('button', {class: 'bt lleno', onclick: () => {
    const r = M.leerPegado(ta.value), n = M.acordesDe(r.lineas).length;
    if (!n && !r.tabs.length) return toast('no encontré acordes en ese texto');
    const k = t => M.plano(M.aTexto(M.leerPegado(t).lineas)) + M.leerPegado(t).tabs.join();
    if (C.versiones.some(v => k(v.texto) === k(ta.value))) return toast('esa versión ya la tienes');
    if (!seguro()) return;
    let i = 1; while (C.versiones.some(v => v.nombre === 'Versión ' + i)) i++;
    C.versiones.push({nombre: 'Versión ' + i, texto: ta.value}); aplicar(`leí ${n} acordes` + (r.tabs.length ? ` y ${r.tabs.length} tablaturas` : '')); dlg.close();
  }}, 'agregar'), lista.length ? h('h2', {}, 'Las que ya tienes') : null, lista, h('p', {class: 'nota'}, 'Con dos o tres versiones acierta más: en cada línea gana lo que más se repite, aunque estén en tonos distintos.'));
  ta.focus();
}
function hojaEditar() {
  const ta = h('textarea', {class: 'campo', 'aria-label': 'Letra y acordes'}); ta.value = M.aTexto(C.lineas);
  ventana('Corregir', h('p', {class: 'nota'}, 'Cada acorde va entre corchetes, justo antes de donde cambia. Se ven como en la versión original, sin el cambio de tono.'), ta,
    h('button', {class: 'bt lleno', onclick: () => { C.lineas = M.conservarTiempos(M.leerPegado(ta.value).lineas, C.lineas); C.editada = true; guardar(); pintar(); dlg.close(); toast('corregida y guardada'); }}, 'guardar'));
}
function hojaOtras() {
  ventana('Otras letras', C.opciones.map((o, i) => h('button', {class: 'op' + (i === C.op ? ' on' : ''), onclick: () => { if (!seguro()) return; C.op = i; const g = guardada(); C.editada = false; recalcular(); if (g) guardar(); pintar(); dlg.close(); }},
    h('span', {}, o.letra.split('\n').filter(l => l.trim()).slice(0, 2).join(' / '), h('small', {}, `se repite ${o.veces} ${o.veces === 1 ? 'vez' : 'veces'}${o.lrc ? ' · sincronizada' : ''}`)))));
}
$('pegar').onclick = hojaPegar; $('editar').onclick = hojaEditar; $('otras').onclick = hojaOtras;

/* ================= Inicio ================= */
function pintarGuardadas() {
  const l = Object.values(mias).sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'));
  $('guardadas').replaceChildren(...l.map(c => h('li', {}, h('button', {class: 'abrir', onclick: () => abrir(c)}, h('b', {}, c.titulo), h('span', {}, c.artista)), h('button', {class: 'quitar', 'aria-label': 'Quitar ' + c.titulo, onclick: () => { if (confirm(`¿Quitar «${c.titulo}»?`)) { delete mias[c.id]; escribirL('garabato.canciones', mias); pintarGuardadas(); } }}, '✕'))));
  $('vacio').hidden = l.length > 0;
}
let espera = 0;
$('q').oninput = () => { clearTimeout(espera); const q = $('q').value.trim(); if (q.length === 0 || q.length > 2) espera = setTimeout(() => buscar(q), q ? 600 : 0); };
$('buscador').onsubmit = e => { e.preventDefault(); clearTimeout(espera); $('q').blur(); buscar($('q').value.trim()); };
$('nueva').onclick = () => {
  const t = h('input', {class: 'campo', maxlength: 120}), a = h('input', {class: 'campo', maxlength: 120}); t.value = $('q').value;
  ventana('Escribir una', h('label', {}, 'Canción', t), h('label', {}, 'Artista', a), h('button', {class: 'bt lleno', onclick: () => {
    const ti = t.value.trim(); if (!ti) return t.focus(); const id = idDe(ti, a.value); dlg.close(); abrir(mias[id] || nueva(id, ti, a.value.trim())); if (!C.versiones.length) hojaPegar();
  }}, 'seguir'));
};
$('ajustes').onclick = () => {
  const cambia = () => { escribirL('garabato.ajustes', S); aplicarAjustes(); };
  const f = h('input', {type: 'file', accept: '.json,application/json', hidden: true, onchange: () => f.files[0] && importar(f.files[0])});
  const tam = h('input', {type: 'range', min: 16, max: 34, value: S.letra, oninput: e => { S.letra = +e.target.value; cambia(); }});
  const nt = h('select', {onchange: e => { S.notas = e.target.value; cambia(); }}, h('option', {value: 'en', selected: S.notas === 'en'}, 'C D E F G A B'), h('option', {value: 'es', selected: S.notas === 'es'}, 'Do Re Mi Fa Sol La Si'));
  ventana('Ajustes', h('label', {}, 'Nombres de las notas', h('br'), nt), h('label', {}, 'Tamaño de la letra', tam), f,
    h('div', {class: 'fila'}, h('button', {class: 'bt', onclick: exportar}, 'exportar canciones'), h('button', {class: 'bt', onclick: () => f.click()}, 'importar')), h('p', {class: 'nota'}, 'Exporta en la laptop e importa en el celular para llevar tus canciones.'),
    h('p', {class: 'nota'}, 'Acordes: Chordonomicon, de Kantarelis y otros (CC BY-NC 4.0), y cancioneros públicos. Rasgueos: The Strumming Ladder, de Pedro Santos (CC BY-SA 4.0), y Melodika. Letras: LRCLIB y lyrics.ovh. Diagramas: chords-db, de David Rubert (MIT).'));
};
function exportar() { const a = h('a', {download: 'garabato-canciones.json', href: URL.createObjectURL(new Blob([JSON.stringify({garabato: 1, canciones: mias})], {type: 'application/json'}))}); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
/* Reconstruye cada canción campo por campo: un archivo dañado no debe romper la app */
function limpiarCancion(c) {
  if (!c || typeof c !== 'object' || typeof c.titulo !== 'string' || !c.titulo) return null;
  const t = x => typeof x === 'string' ? x : '', n = (x, d) => Number.isFinite(x) ? x : d, l = x => Array.isArray(x) ? x.filter(y => y && typeof y === 'object') : [];
  const ac = x => l(x).filter(a => M.acorde(t(a.n))).map(a => ({p: Math.max(0, n(a.p, 0)), n: a.n, ...(Number.isFinite(a.t) ? {t: a.t} : {})}));
  const o = nueva(idDe(c.titulo, t(c.artista)), c.titulo, t(c.artista)); o.dur = n(c.dur, 0); o.opciones = l(c.opciones).map(o => ({letra: t(o.letra), lrc: t(o.lrc), dur: n(o.dur, 0), veces: n(o.veces, 1)}));
  o.op = o.opciones[c.op] ? c.op : 0; o.lineas = l(c.lineas).map(x => ({letra: t(x.letra), ac: ac(x.ac), ...(Number.isFinite(x.t) ? {t: x.t} : {}), ...(t(x.sec) ? {sec: x.sec} : {}), ...(x.veces > 1 ? {veces: n(x.veces, 1)} : {})}));
  o.versiones = l(c.versiones).filter(v => t(v.texto)).map(v => ({nombre: t(v.nombre), texto: v.texto}));
  const f = c.ficha; if (f && typeof f === 'object') {
    const sec = l(f.sec).map(s => ({z: t(s.z)[0] || 'x', ...(Array.isArray(s.cortes) && s.cortes.every(Number.isFinite) ? {cortes: s.cortes} : {}), ac: (Array.isArray(s.ac) ? s.ac : []).filter(a => M.acorde(t(a)))})).filter(s => s.ac.length).map(s => ({...s, txt: s.ac.join(' ')})), tx = x => Array.isArray(x) && x.every(y => typeof y === 'string');
    if (sec.length) o.ficha = {sec, dur: n(f.dur, 0), bpm: n(f.bpm, 0), capo: n(f.capo, 0), seg: n(f.seg, 0), ...(tx(f.riff) && f.riff.length === 3 && /^[\d.+| -]+$/.test(f.riff[2]) ? {riff: f.riff} : {}), estilo: t(f.estilo), ...(l(f.ras).length && f.ras.every(x => Array.isArray(x) && /^[DUBXSsMmP.|]+$/.test(t(x[0])) && [2, 3, 4].includes(x[1])) ? {ras: f.ras.map(x => [x[0], x[1], x[2] ? 1 : 0, t(x[3]), t(x[4])])} : {})};
  }
  o.tabs = (Array.isArray(c.tabs) ? c.tabs : []).filter(x => typeof x === 'string'); o.editada = !!c.editada;
  ['dif', 'sube', 'capo', 'capoV', 'coinciden'].forEach(k => { o[k] = n(c[k], 0); }); return o;
}
async function importar(f) {
  try {
    const l = Object.values(JSON.parse(await f.text()).canciones).map(limpiarCancion).filter(Boolean); if (!l.length) throw 0;
    const rep = l.filter(c => mias[c.id]).length; if (rep && !confirm(`${rep} ya las tienes en este equipo. ¿Reemplazarlas por las del archivo?`)) l.splice(0, l.length, ...l.filter(c => !mias[c.id]));
    l.forEach(c => { mias[c.id] = c; }); if (escribirL('garabato.canciones', mias)) toast(l.length === 1 ? '1 canción importada' : `${l.length} canciones importadas`); pintarGuardadas(); dlg.close();
  } catch (e) { toast('ese archivo no es de Garabato'); }
}
function aplicarAjustes() { document.documentElement.style.setProperty('--letra', S.letra + 'px'); if (C) pintar(); }

addEventListener('keydown', e => {
  if (dlg.open || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range') return;
  if (!C) { if (e.key === '/') { e.preventDefault(); $('q').focus(); } return; }
  if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); tocar(); }
  else if (e.target.type === 'range') return;
  else if (e.key === 'ArrowLeft') cambiarTono(-1); else if (e.key === 'ArrowRight') cambiarTono(1); else if (e.key === 'Escape') history.back();
});
if (history.state && history.state.c) history.replaceState(null, '');
$('cats').replaceChildren(...CATEGORIAS.map(([c, n]) => h('button', {class: 'bt', 'data-c': c, onclick: () => { cat = c; pintarCategoria(); }}, n)));
$('otrasCat').onclick = pintarCategoria; $('sorpresa').onclick = sorpresa;
const pintarNiveles = () => $('niveles').replaceChildren(...['?', 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n, i) => h('button', {class: 'niv', 'aria-pressed': String(nivel === i), 'aria-label': i ? `Dificultad ${i}` : 'Cualquier dificultad', onclick: () => { nivel = i; pintarNiveles(); }}, n)));
pintarNiveles();
mias = Object.fromEntries(Object.values(mias).map(limpiarCancion).filter(Boolean).map(c => [c.id, c]));
aplicarAjustes(); pintarGuardadas(); pintarCategoria();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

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
const S = Object.assign({notas: 'en', letra: 21, clic: true, cuerda: true}, leer('garabato.ajustes', {}));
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

/* ================= Fuentes de canciones ================= */
const pedir = async (url, señal) => { const r = await fetch(url, {signal: señal}); if (!r.ok) throw Object.assign(new Error('http'), {codigo: r.status}); return r.json(); };
const deLrclib = l => (Array.isArray(l) ? l : []).filter(r => !r.instrumental && !/karaoke/i.test(r.trackName + r.artistName)).map(r => ({uid: 'l' + r.id, titulo: r.trackName || '', artista: r.artistName || '', dur: r.duration || 0, letra: r.plainLyrics || '', lrc: r.syncedLyrics || ''}));
const FUENTES = [
  (q, s) => pedir('https://lrclib.net/api/search?q=' + encodeURIComponent(q), s).then(deLrclib),
  (q, s) => pedir('https://api.lyrics.ovh/suggest/' + encodeURIComponent(q), s).then(d => (d.data || []).filter(r => !/karaoke/i.test(r.title + (r.artist && r.artist.name))).map(r => ({uid: 'o' + r.id, titulo: r.title || '', artista: r.artist && r.artist.name || '', dur: r.duration || 0, letra: '', lrc: ''}))),
];
let turno = 0, cortar = null;
async function buscar(q) {
  const mio = ++turno; if (cortar) cortar.abort(); cortar = new AbortController();
  $('resultados').replaceChildren(); $('mias').hidden = !!q;
  if (!q) { $('estado').textContent = ''; return; }
  $('estado').textContent = 'buscando…';
  const regs = []; let fallos = 0, listas = 0;
  const pintar = () => {
    if (mio !== turno) return;
    const quiero = M.plano(q).split(' ');
    const g = M.agrupar(regs).map(x => ({x, p: quiero.filter(w => (M.plano(x.titulo) + ' ' + M.plano(x.artista)).includes(w)).length / quiero.length}))
      .sort((a, b) => b.p - a.p || b.x.regs.length - a.x.regs.length).slice(0, 25).map(o => o.x);
    $('resultados').replaceChildren(...g.map(filaResultado));
    $('estado').textContent = listas < FUENTES.length ? 'buscando…' : g.length ? '' : fallos === FUENTES.length ? (navigator.onLine ? 'Las fuentes no responden. Prueba en un momento.' : 'Sin internet: solo puedes abrir tus canciones guardadas.') : 'No la encontré. Prueba con otro nombre o usa «escribir una».';
  };
  await Promise.all(FUENTES.map(f => f(q, cortar.signal).then(r => regs.push(...r)).catch(() => fallos++).then(() => { listas++; pintar(); })));
}
function filaResultado(g) {
  const o = g.opciones[0], info = [g.artista, mias[g.id] ? h('em', {}, ' · guardada') : o && o.lrc ? h('em', {}, ' · letra sincronizada') : o ? ' · con letra' : ''];
  return h('li', {}, h('button', {class: 'abrir', onclick: () => abrirResultado(g)}, h('b', {}, g.titulo), h('span', {}, ...info)));
}
async function abrirResultado(g) {
  if (mias[g.id]) return abrir(mias[g.id]);
  $('estado').textContent = 'abriendo…'; const mio = ++turno;
  // más registros de esta canción = una votación más fiable
  const q = `track_name=${encodeURIComponent(g.titulo)}&artist_name=${encodeURIComponent(g.artista)}`;
  let regs = g.regs;
  try { const mas = M.agrupar([...regs, ...deLrclib(await pedir('https://lrclib.net/api/search?' + q))].filter((r, i, v) => v.findIndex(x => x.uid === r.uid) === i)); regs = (mas.find(x => x.regs.includes(g.regs[0])) || g).regs; } catch (e) { /* se sigue con lo que ya hay */ }
  if (!regs.some(r => r.letra)) {
    try { const d = await pedir(`https://api.lyrics.ovh/v1/${encodeURIComponent(g.artista)}/${encodeURIComponent(g.titulo)}`); if (d.lyrics) regs = [...regs, {...g.regs[0], letra: d.lyrics.replace(/^Paroles de la chanson.*\r?\n/i, ''), lrc: ''}]; } catch (e) { /* no hay letra */ }
  }
  if (mio !== turno) return;
  $('estado').textContent = '';
  const [x] = M.agrupar(regs).sort((a, b) => b.regs.length - a.regs.length);
  abrir(nueva(g.id, g.titulo, g.artista, x.opciones, x.opciones[0] ? x.opciones[0].dur : g.regs[0].dur));
}
const nueva = (id, titulo, artista, opciones, dur) => ({id, titulo, artista, dur: dur || 0, opciones: opciones || [], op: 0, versiones: [], lineas: [], editada: false, bpm: 0, patron: '', sube: 0, capo: 0, capoV: 0, coinciden: 0, desfase: 0});

/* ================= Canción abierta ================= */
let C = null, tiempos = [], linea = [], acs = [], iL = -1, iA = -1, sencillos = false, bemoles = false;
const guardada = () => C && !!mias[C.id];
function guardar() { mias[C.id] = C; if (!escribirL('garabato.canciones', mias)) { if (!guardada()) delete mias[C.id]; } $('guardar').setAttribute('aria-pressed', guardada()); }
/* Reúne letra, versiones pegadas y audio en una sola hoja */
function recalcular() {
  if (C.editada) return;
  const o = C.opciones[C.op];
  let base = !o ? [] : o.lrc ? M.leerLRC(o.lrc).map(l => ({...l, t: Math.max(0, l.t + C.desfase)})) : M.leerLetra(o.letra);
  const pegadas = C.versiones.filter(v => v.texto).map(v => M.leerPegado(v.texto)), audio = C.versiones.find(v => v.acordes);
  if (!base.some(l => l.letra) && pegadas.length) base = pegadas.reduce((a, b) => b.lineas.length > a.lineas.length ? b : a).lineas.filter(l => !l.ac.length || l.letra).map(l => ({letra: l.letra, ac: []}));
  const V = [...pegadas]; if (audio) V.push({lineas: M.audioAVersion(audio.acordes, base, audio.dur), audio: true});
  const r = M.votar(base, V);
  C.lineas = r.lineas; C.coinciden = r.coinciden; C.capoV = C.capo = r.capo;
  C.tabs = [...new Set(pegadas.flatMap(p => p.tabs))];
}
/* Acorde guardado -> el que se toca ahora: cejilla de la versión + cambio de tono - cejilla puesta */
const suena = a => M.mover(a, C.capoV + C.sube);
function visto(n) { let a = M.mover(suena(M.acorde(n)), -C.capo); if (sencillos) a = M.sencillo(a); return a; }
const nom = a => M.escribir(a, bemoles, S.notas);

/* Momento de cada línea y de cada acorde. Sin letra sincronizada, se reparte la duración entre las líneas. */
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
const duracion = () => { const a = $('audio'); if (a.src && isFinite(a.duration)) return a.duration; const u = Math.max(0, ...C.lineas.map(l => l.t || 0)); return Math.max(C.dur || 0, u + 5, 60); };

function abrir(c) {
  C = c; sencillos = false; parar(); quitarAudio(); R.pos = 0; R.a = R.b = null; bucleModo(false);
  if (!C.lineas.length) recalcular();
  $('cTitulo').textContent = C.titulo; $('cArtista').textContent = C.artista; document.title = C.titulo + ' · Garabato';
  $('inicio').hidden = true; $('cancion').hidden = false; document.body.classList.add('leyendo'); scrollTo(0, 0);
  if (!history.state || !history.state.c) history.pushState({c: 1}, '');
  pintar();
}
function cerrar() { if (!C) return; parar(); pararRasgueo(); quitarAudio(); C = null; document.title = 'Garabato'; $('cancion').hidden = true; $('inicio').hidden = false; document.body.classList.remove('leyendo'); pintarGuardadas(); if (!$('q').value.trim()) $('mias').hidden = false; }
addEventListener('popstate', cerrar);
$('volver').onclick = () => history.back();

function pintar() {
  const todos = M.acordesDe(C.lineas), tono = M.tonalidad(todos.map(suena)), posturas = M.tonalidad(todos.map(a => M.mover(suena(a), -C.capo)));
  bemoles = M.usaBemoles(posturas);
  calcularTiempos(); iL = iA = -1;
  $('guardar').setAttribute('aria-pressed', guardada());
  $('tonoV').textContent = (C.sube > 0 ? '+' : '') + C.sube; $('capoV').textContent = C.capo;
  const tn = (t, b) => nom2({r: t.r, q: '', b: null}, b) + (t.m ? ' menor' : ' mayor');
  $('suena').textContent = !tono ? '' : `Suena en ${tn(tono, M.usaBemoles(tono))}` + (C.capo ? `, con posturas de ${tn(posturas, bemoles)} y cejilla en el traste ${C.capo}.` : '.') + (sencillos ? ' Acordes simplificados.' : '');
  $('facil').setAttribute('aria-pressed', sencillos); $('facil').disabled = !tono;
  pintarHoja(); pintarDiagramas(); pintarRasgueo();
  $('tabs').replaceChildren(...(C.tabs && C.tabs.length ? [h('h2', {}, 'Tablatura'), ...C.tabs.map(t => h('pre', {tabindex: 0}, t))] : []));
  const q = encodeURIComponent(`${C.titulo} ${C.artista}`), sitio = s => `https://duckduckgo.com/?q=${encodeURIComponent('site:' + s + ' ')}${q}`;
  $('enlaces').replaceChildren(...[['Ultimate Guitar', `https://www.ultimate-guitar.com/search.php?search_type=title&value=${q}`], ['Cifra Club', sitio('cifraclub.com')], ['LaCuerda', sitio('lacuerda.net')], ['Songsterr (tabs)', `https://www.songsterr.com/?pattern=${q}`], ['YouTube', `https://www.youtube.com/results?search_query=${q}`]]
    .map(([n, u]) => h('a', {href: u, target: '_blank', rel: 'noopener'}, n)));
  $('otras').hidden = C.opciones.length < 2;
  $('pos').max = duracion(); $('durV').textContent = mmss(duracion());
  cuadro(true);
}
const nom2 = (a, b) => M.escribir(a, b, S.notas);

function pintarHoja() {
  const cont = $('hoja'), out = [], con = C.lineas.some(l => l.ac.length); linea = [];
  if (!con) out.push(h('div', {class: 'aviso'}, h('b', {}, C.lineas.length ? 'Falta ponerle los acordes' : 'No encontré la letra'),
    h('p', {}, 'Sácalos del audio de la canción, o pega una versión de otra página. Si pegas varias, me quedo con lo que más se repite.'),
    h('div', {class: 'fila'}, h('button', {class: 'bt lleno', onclick: hojaAudio}, 'sacar del audio'), h('button', {class: 'bt', onclick: hojaPegar}, 'pegar versión'))));
  else if (C.versiones.length) out.push(h('p', {class: 'nota'}, C.editada ? 'Corregida por ti.' : C.versiones.length === 1 ? (C.versiones[0].acordes ? 'Acordes sacados del audio: son aproximados.' : 'Acordes de 1 versión.') : `${C.coinciden} de ${C.versiones.length} versiones coinciden.`));
  C.lineas.forEach((l, i) => {
    if (l.sec) out.push(h('div', {class: 'sec'}, l.sec));
    const e = h('div', {class: 'ln' + (l.letra ? l.ac.length ? ' ca' : '' : l.ac.length ? ' solo' : ''), onclick: () => tocarLinea(i)});
    if (!l.letra) l.ac.forEach((c, k) => e.append(h('i', {'data-k': k}, nom(visto(c.n)))));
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
  cont.replaceChildren(...out); marcarBucle();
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
    return h('div', {class: 'dg', 'data-n': k}, h('button', {'aria-label': 'Oír ' + nom(a), onclick: () => sonarAcorde(a, 0, 1)}, h('span', {class: 'n'}, nom(a)), dibujar(a)),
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
function sonarAcorde(a, cuando, fuerza, arriba, corto) {
  sonido(); const p = postura(a); if (!p) return;
  if (!salida) { salida = ctx.createDynamicsCompressor(); salida.connect(ctx.destination); }
  const notas = p[0].map((f, i) => f < 0 ? null : AL_AIRE[i] + C.capo + (f ? f + p[2] - 1 : 0)).filter(x => x != null); if (arriba) { notas.reverse(); notas.length = Math.min(4, notas.length); }
  const t0 = (cuando || ctx.currentTime + .03);
  notas.forEach((m, i) => { const s = ctx.createBufferSource(), g = ctx.createGain(), t = t0 + i * .011; s.buffer = cuerda(m); g.gain.setValueAtTime(.24 * fuerza, t); g.gain.setTargetAtTime(0, t + (corto ? .03 : .9), corto ? .02 : .3); s.connect(g).connect(salida); s.start(t); s.stop(t + (corto ? .2 : 1.8)); });
}
function clic(t, fuerte) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = fuerte ? 1500 : 1000; g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + .05); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .06); }

/* ================= Rasgueo ================= */
const patron = () => M.PATRONES.find(p => p.id === C.patron) || M.PATRONES.find(p => p.id === M.sugerir(4, bpm()));
const bpm = () => C.bpm || 100;
const G = {on: false, paso: 0, prox: 0, reloj: 0, golpes: []};
function pintarRasgueo() {
  const p = patron(), r = rng(5), cuenta = p.c === 6 ? ['1', '2', '3', '4', '5', '6'] : [...p.p].map((_, i) => i % 2 ? 'y' : String(i / 2 + 1));
  $('rasgueo').replaceChildren(...G.golpes = [...p.p].map((s, i) => {
    const v = mk('svg', {viewBox: '0 0 30 44', 'aria-hidden': 'true'});
    ({D: () => [wLine(15, 5, 15, 38, r, 1), wLine(15, 38, 7, 28, r, .5, 2), wLine(15, 38, 23, 28, r, .5, 2)], U: () => [wLine(15, 38, 15, 5, r, 1), wLine(15, 5, 7, 15, r, .5, 2), wLine(15, 5, 23, 15, r, .5, 2)], x: () => [wLine(7, 14, 23, 30, r, 1), wLine(23, 14, 7, 30, r, 1)], '-': () => []})[s]().forEach(d => mk('path', {d}, v));
    return h('div', {class: 'gol', title: {D: 'abajo', U: 'arriba', x: 'golpe apagado', '-': 'no toques'}[s]}, v, cuenta[i]);
  }));
  $('patron').replaceChildren(...M.PATRONES.map(x => h('option', {value: x.id, selected: x === p}, `${x.n} (${x.c === 6 ? '6/8' : x.c + '/4'})`)));
  $('bpmV').textContent = bpm();
}
$('patron').onchange = e => { C.patron = e.target.value; G.paso = 0; pintarRasgueo(); alCambiar(); };
const ponerBpm = d => { C.bpm = Math.max(40, Math.min(220, bpm() + d)); pintarRasgueo(); alCambiar(); };
$('bpmMenos').onclick = () => ponerBpm(-4); $('bpmMas').onclick = () => ponerBpm(4);
function pararRasgueo() { G.on = false; clearInterval(G.reloj); $('practicar').setAttribute('aria-pressed', false); G.golpes.forEach(e => e.classList.remove('on')); }
$('practicar').onclick = () => {
  if (G.on) return pararRasgueo();
  sonido(); G.on = true; G.paso = 0; G.prox = ctx.currentTime + .15; $('practicar').setAttribute('aria-pressed', true);
  // practica con los acordes de la canción, uno por compás
  const lista = acs.map(a => visto(a.n)).filter((a, i, v) => !i || M.escribir(a) !== M.escribir(v[i - 1]));
  G.reloj = setInterval(() => {
    const p = patron(), n = p.p.length;
    if (G.prox < ctx.currentTime - .2) G.prox = ctx.currentTime + .05;                         // la pestaña estuvo dormida
    while (G.prox < ctx.currentTime + .12) {
      const i = G.paso % n, s = p.p[i], a = lista[Math.floor(G.paso / n) % (lista.length || 1)], t = G.prox;
      if (S.clic && (p.c === 6 ? i % 3 === 0 : i % 2 === 0)) clic(t, i === 0);
      if (S.cuerda && a && s !== '-') sonarAcorde(a, t, i === 0 ? 1 : .75, s === 'U', s === 'x');
      const col = G.golpes[i]; setTimeout(() => { if (!G.on) return; G.golpes.forEach(e => e.classList.toggle('on', e === col)); if (a && !R.on) document.querySelectorAll('.dg').forEach(e => e.classList.toggle('on', e.dataset.n === M.escribir(a))); }, Math.max(0, (t - ctx.currentTime) * 1000));
      G.paso++; G.prox += 60 / bpm() / (p.c === 6 ? 3 : 2) ;
    }
  }, 30);
};

/* ================= Tocar: la letra avanza sola ================= */
const R = {on: false, pos: 0, ini: 0, vel: 1, a: null, b: null, elige: false}, au = $('audio');
const ahora = () => au.src ? au.currentTime : R.on ? R.pos + (performance.now() - R.ini) / 1000 * R.vel : R.pos;
function ir(t) { t = Math.max(0, Math.min(t, duracion())); if (au.src) au.currentTime = t; R.pos = t; R.ini = performance.now(); cuadro(true); }
let pantalla = null;
function tocar() {
  if (!C) return; if (R.on) return parar();
  if (ahora() >= duracion() - .3) ir(0);
  if (au.src) au.play().catch(() => { parar(); toast('no pude reproducir el audio'); });
  R.ini = performance.now(); R.on = true; $('tocarI').setAttribute('d', 'M8 4.5V19.5M16 4.5V19.5'); $('tocar').setAttribute('aria-label', 'Pausar'); $('tocarI').style.strokeWidth = 5;
  if (navigator.wakeLock) navigator.wakeLock.request('screen').then(w => { R.on ? pantalla = w : w.release(); }).catch(() => {});
  cuadro(true); requestAnimationFrame(bucleCuadro);
}
function parar() {
  if (R.on) R.pos = ahora(); R.on = false; au.pause();
  $('tocarI').setAttribute('d', 'M7 4.2 19.5 12 7.2 20Z'); $('tocarI').style.strokeWidth = ''; $('tocar').setAttribute('aria-label', 'Tocar');
  if (pantalla) { pantalla.release().catch(() => {}); pantalla = null; }
}
let ult = 0;
function bucleCuadro(t) { if (!R.on) return; if (t - ult > 60) { ult = t; cuadro(); } requestAnimationFrame(bucleCuadro); }
function cuadro(forzar) {
  if (!C) return;
  let t = ahora();
  if (R.on && R.b != null && t >= finLinea(R.b)) return ir(tiempos[R.a]);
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
const finLinea = i => i + 1 < tiempos.length ? tiempos[i + 1] : duracion();
$('tocar').onclick = tocar; $('pos').oninput = e => ir(+e.target.value);
$('vel').onclick = () => { const v = [1, .9, .8, .7, .6, .5, 1.1, 1.25]; const p = ahora(); R.vel = v[(v.indexOf(R.vel) + 1) % v.length]; R.pos = p; R.ini = performance.now(); au.playbackRate = R.vel; $('vel').textContent = String(R.vel).replace('.', ',') + '×'; };
function marcarBucle() { linea.forEach((e, i) => e.classList.toggle('bu', R.a != null && i >= R.a && i <= (R.b == null ? R.a : R.b))); }
function bucleModo(on) { R.elige = on; if (!on) R.a = R.b = null; $('bucle').setAttribute('aria-pressed', on); marcarBucle(); }
$('bucle').onclick = () => { bucleModo(!R.elige); if (R.elige) toast('toca la primera línea y luego la última'); };
function tocarLinea(i) {
  if (getSelection().toString()) return;
  if (R.elige && R.b == null) { if (R.a == null) R.a = i; else { [R.a, R.b] = [Math.min(R.a, i), Math.max(R.a, i)]; ir(tiempos[R.a]); toast('se repetirá esta parte'); } return marcarBucle(); }
  ir(tiempos[i]);
}
function quitarAudio() { au.pause(); if (au.src) { URL.revokeObjectURL(au.src); au.removeAttribute('src'); au.load(); } }
function ponerAudio(blob) { quitarAudio(); au.src = URL.createObjectURL(blob); au.preservesPitch = true; au.playbackRate = R.vel; au.onloadedmetadata = () => { if (C) { pintar(); } }; }
document.addEventListener('visibilitychange', () => { if (document.hidden && G.on) pararRasgueo(); });

/* ================= Tono y cejilla ================= */
const alCambiar = () => { if (guardada()) guardar(); };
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
  const lista = C.versiones.map(v => h('div', {class: 'op'}, h('span', {}, v.nombre, h('small', {}, v.acordes ? `${v.acordes.length} cambios de acorde` : `${M.acordesDe(M.leerPegado(v.texto).lineas).length} acordes`)), h('button', {class: 'red', 'aria-label': 'Quitar ' + v.nombre, onclick: () => { if (!seguro()) return; C.versiones = C.versiones.filter(x => x !== v); aplicar(); hojaPegar(); }}, '✕')));
  ventana('Pegar versión', ta, h('button', {class: 'bt lleno', onclick: () => {
    const r = M.leerPegado(ta.value), n = M.acordesDe(r.lineas).length;
    if (!n && !r.tabs.length) return toast('no encontré acordes en ese texto');
    const k = t => M.plano(M.aTexto(M.leerPegado(t).lineas)) + M.leerPegado(t).tabs.join();
    if (C.versiones.some(v => v.texto && k(v.texto) === k(ta.value))) return toast('esa versión ya la tienes');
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
  ventana('Otras letras', C.opciones.map((o, i) => h('button', {class: 'op' + (i === C.op ? ' on' : ''), onclick: () => { if (!seguro()) return; C.op = i; C.dur = o.dur || C.dur; const g = guardada(); C.editada = false; recalcular(); if (g) guardar(); pintar(); dlg.close(); }},
    h('span', {}, o.letra.split('\n').filter(l => l.trim()).slice(0, 2).join(' / '), h('small', {}, `se repite ${o.veces} ${o.veces === 1 ? 'vez' : 'veces'}${o.lrc ? ' · sincronizada' : ''}`)))));
}
$('pegar').onclick = hojaPegar; $('editar').onclick = hojaEditar; $('otras').onclick = hojaOtras; $('oir').onclick = () => hojaAudio();

/* ================= Acordes desde el audio ================= */
function hojaAudio() {
  const f = h('input', {type: 'file', accept: 'audio/*,video/mp4,video/webm', hidden: true, onchange: () => f.files[0] && analizar(f.files[0])});
  const op = (t, d, fn) => h('button', {class: 'op', onclick: fn}, h('span', {}, t, h('small', {}, d)));
  const pest = navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia && !/Firefox|Mobi|Android|iPhone|iPad/.test(navigator.userAgent), a = C.versiones.find(v => v.acordes), sinc = C.opciones[C.op] && C.opciones[C.op].lrc;
  const mover = d => { if (!seguro()) return; C.desfase = +(C.desfase + d).toFixed(1); aplicar(); hojaAudio(); };
  ventana('Sacar del audio', f, op('Un archivo', 'MP3, M4A, WAV… Es lo que mejor funciona, y además suena mientras tocas.', () => f.click()),
    op('El micrófono', 'Pon la canción cerca y empieza a grabar justo cuando arranque.', () => grabar(false)),
    pest ? op('Otra pestaña', 'Elige la pestaña donde suena y marca «compartir audio».', () => grabar(true)) : null,
    a && sinc ? h('div', {class: 'op'}, h('span', {}, 'Letra ' + (C.desfase ? `movida ${String(C.desfase).replace('.', ',')} s` : 'en su sitio'), h('small', {}, 'si va antes o después que el audio')), h('div', {class: 'fila'}, h('button', {class: 'bt', onclick: () => mover(-.5)}, 'antes'), h('button', {class: 'bt', onclick: () => mover(.5)}, 'después'))) : null,
    h('p', {class: 'nota'}, 'El audio no sale de tu equipo ni se guarda. Los acordes son aproximados: distingue mayores y menores, y puedes corregirlos.'));
}
async function grabar(pestana) {
  let st;
  try {
    if (!navigator.mediaDevices) throw Object.assign(new Error(), {name: 'https'});
    const limpio = {echoCancellation: false, noiseSuppression: false, autoGainControl: false};
    st = pestana ? await navigator.mediaDevices.getDisplayMedia({video: true, audio: {...limpio, suppressLocalAudioPlayback: false}}) : await navigator.mediaDevices.getUserMedia({audio: limpio});
  } catch (e) { return toast(e.name === 'NotAllowedError' ? 'no diste permiso' : e.name === 'https' ? 'el micrófono solo funciona en páginas https' : e.name === 'NotFoundError' ? 'no encontré un micrófono' : 'no pude abrir el sonido'); }
  if (!st.getAudioTracks().length) { st.getTracks().forEach(t => t.stop()); return toast('esa pestaña no compartió su audio'); }
  const trozos = [], rec = new MediaRecorder(new MediaStream(st.getAudioTracks())), t0 = performance.now(), v = h('div', {class: 'reloj'}, '0:00');
  let vale = false; const tic = setInterval(() => { const s = (performance.now() - t0) / 1000; v.textContent = mmss(s); if (s > 600) fin(true); }, 250);
  const fin = ok => { vale = ok; if (rec.state !== 'inactive') rec.stop(); };
  rec.ondataavailable = e => e.data.size && trozos.push(e.data);
  rec.onstop = () => { clearInterval(tic); st.getTracks().forEach(t => t.stop()); alCerrar = null; if (vale && trozos.length) analizar(new Blob(trozos, {type: rec.mimeType})); };
  st.getAudioTracks()[0].onended = () => fin(true); rec.start(1000);
  ventana('Escuchando…', v, h('p', {class: 'nota'}, 'Deja sonar la canción completa, o la parte que quieras tocar.'), h('button', {class: 'bt lleno', onclick: () => fin(true)}, 'listo'));
  alCerrar = () => fin(false);
}
async function analizar(blob) {
  const cancion = C, barra = h('progress', {max: 1, value: 0}), txt = h('p', {}, 'Leyendo el audio…'); let w = null, cancelado = false;
  ventana('Buscando los acordes', txt, barra); alCerrar = () => { cancelado = true; if (w) w.terminate(); };
  try {
    const datos = await blob.arrayBuffer(); let b;
    // 11 kHz basta para los acordes y gasta cuatro veces menos memoria
    try { b = await new OfflineAudioContext(1, 1, 11025).decodeAudioData(datos.slice(0)); } catch (e) { b = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(datos); }
    if (cancelado) return;
    const x = new Float32Array(b.length); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] += d[i] / b.numberOfChannels; }
    txt.textContent = 'Escuchando nota por nota…';
    const r = await new Promise((ok, mal) => { w = new Worker('trabajador.js'); w.onerror = mal; w.onmessage = e => e.data.avance != null ? barra.value = e.data.avance : ok(e.data); w.postMessage({x, sr: b.sampleRate}, [x.buffer]); });
    w.terminate(); if (cancelado || C !== cancion) return; alCerrar = null;
    if (r.acordes.length < 2) { dlg.close(); return toast('no distinguí acordes en ese audio'); }
    if (!seguro()) return dlg.close();
    C.versiones = C.versiones.filter(v => !v.acordes); C.versiones.push({nombre: 'Del audio', acordes: r.acordes, dur: +r.dur.toFixed(1)}); C.bpm = r.bpm;
    dlg.close(); ponerAudio(blob); aplicar(`listo: ${r.acordes.length} cambios de acorde, ${r.bpm} bpm`);
  } catch (e) { alCerrar = null; if (dlg.open) dlg.close(); if (!cancelado) toast('no pude leer ese audio'); }
}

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
    const ti = t.value.trim(); if (!ti) return t.focus(); const id = M.plano(ti) + '|' + M.claveArtista(a.value); dlg.close(); abrir(mias[id] || nueva(id, ti, a.value.trim())); if (!C.versiones.length) hojaPegar();
  }}, 'seguir'));
};
$('ajustes').onclick = () => {
  const cambia = () => { escribirL('garabato.ajustes', S); aplicarAjustes(); };
  const si = (k, t) => h('button', {class: 'op' + (S[k] ? ' on' : ''), role: 'switch', 'aria-checked': S[k], onclick: e => { S[k] = !S[k]; e.currentTarget.classList.toggle('on', S[k]); e.currentTarget.setAttribute('aria-checked', S[k]); e.currentTarget.lastChild.textContent = S[k] ? 'sí' : 'no'; cambia(); }}, h('span', {}, t), h('span', {}, S[k] ? 'sí' : 'no'));
  const f = h('input', {type: 'file', accept: '.json,application/json', hidden: true, onchange: () => f.files[0] && importar(f.files[0])});
  const tam = h('input', {type: 'range', min: 16, max: 34, value: S.letra, oninput: e => { S.letra = +e.target.value; cambia(); }});
  const nt = h('select', {onchange: e => { S.notas = e.target.value; cambia(); }}, h('option', {value: 'en', selected: S.notas === 'en'}, 'C D E F G A B'), h('option', {value: 'es', selected: S.notas === 'es'}, 'Do Re Mi Fa Sol La Si'));
  ventana('Ajustes', h('label', {}, 'Nombres de las notas', h('br'), nt), h('label', {}, 'Tamaño de la letra', tam), si('clic', 'Metrónomo al practicar'), si('cuerda', 'Oír la guitarra al practicar'), f,
    h('div', {class: 'fila'}, h('button', {class: 'bt', onclick: exportar}, 'exportar canciones'), h('button', {class: 'bt', onclick: () => f.click()}, 'importar')), h('p', {class: 'nota'}, 'Exporta en la laptop e importa en el celular para llevar tus canciones.'),
    h('p', {class: 'nota'}, 'Letras: LRCLIB y lyrics.ovh. Diagramas: chords-db, de David Rubert (MIT). En la laptop: espacio toca o pausa, ← → cambian el tono.'));
};
function exportar() { const a = h('a', {download: 'garabato-canciones.json', href: URL.createObjectURL(new Blob([JSON.stringify({garabato: 1, canciones: mias})], {type: 'application/json'}))}); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
/* Reconstruye cada canción campo por campo: un archivo dañado no debe romper la app */
function limpiarCancion(c) {
  if (!c || typeof c !== 'object' || typeof c.titulo !== 'string' || !c.titulo) return null;
  const t = x => typeof x === 'string' ? x : '', n = (x, d) => Number.isFinite(x) ? x : d, l = x => Array.isArray(x) ? x.filter(y => y && typeof y === 'object') : [];
  const ac = x => l(x).filter(a => M.acorde(t(a.n))).map(a => ({p: Math.max(0, n(a.p, 0)), n: a.n, ...(Number.isFinite(a.t) ? {t: a.t} : {})}));
  const o = nueva(M.plano(c.titulo) + '|' + M.claveArtista(t(c.artista)), c.titulo, t(c.artista), l(c.opciones).map(o => ({letra: t(o.letra), lrc: t(o.lrc), dur: n(o.dur, 0), veces: n(o.veces, 1)})), n(c.dur, 0));
  o.op = o.opciones[c.op] ? c.op : 0; o.lineas = l(c.lineas).map(x => ({letra: t(x.letra), ac: ac(x.ac), ...(Number.isFinite(x.t) ? {t: x.t} : {}), ...(t(x.sec) ? {sec: x.sec} : {})}));
  o.versiones = l(c.versiones).filter(v => t(v.texto) || Array.isArray(v.acordes)).map(v => v.texto ? {nombre: t(v.nombre), texto: v.texto} : {nombre: t(v.nombre), acordes: ac(v.acordes).filter(a => a.t != null), dur: n(v.dur, 0)});
  o.tabs = (Array.isArray(c.tabs) ? c.tabs : []).filter(x => typeof x === 'string'); o.editada = !!c.editada; o.patron = t(c.patron);
  ['bpm', 'sube', 'capo', 'capoV', 'coinciden', 'desfase'].forEach(k => { o[k] = n(c[k], 0); }); return o;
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
aplicarAjustes(); pintarGuardadas();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

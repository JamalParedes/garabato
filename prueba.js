// Pruebas de la lógica musical: node prueba.js  (sin internet; todas las letras son inventadas)
const assert = require('assert'), M = require('./musica.js');
const n = (l, i) => l[i].ac.map(c => c.n).join(' ');

// Acordes: distintas formas de escribir lo mismo, y palabras que no lo son
for (const [a, b] of [['Lam7', 'Am7'], ['SOL', 'G'], ['Do#m', 'C#m'], ['C7M', 'Cmaj7'], ['CM7', 'Cmaj7'], ['Bb+', 'A#aug'], ['Fadd9', 'Fadd9'], ['Re/Fa#', 'D/F#'], ['B°', 'Bdim'], ['C6/9', 'C69'], ['Dsus', 'Dsus4']])
  assert.equal(M.escribir(M.acorde(a)), b, a);
for (const p of ['Hola', 'Amor', 'Donde', 'Solo', 'Mira', 'a', 'Está', 'Cada', 'Fe']) assert.equal(M.acorde(p), null, p);
assert.equal(M.escribir(M.mover(M.acorde('D/F#'), 3), true), 'F/A');
assert.equal(M.escribir(M.acorde('A#'), true, 'es'), 'Sib');
const ac = s => s.split(' ').map(M.acorde);
assert.deepEqual(M.tonalidad(ac('G D Em C G D C G')), {r: 7, m: false});
assert.deepEqual(M.tonalidad(ac('Am F C G Am F E Am')), {r: 9, m: true});
assert.equal(M.capoFacil(ac('G D Em C')), 0);
assert.equal(M.capoFacil(ac('F Bb C Dm')), 3);
console.log('bien  acordes, tonalidad y cejilla');

// Versión pegada: secciones, cejilla, tablatura, posición de cada acorde
const letraLRC = `[00:10.00]La casa azul se queda sola
[00:15.00]y el viento canta en la ventana
[00:20.00]
[00:30.00]Vuelve pronto que la luna
[00:35.00]se cansa ya de preguntar
[00:40.00]La calle guarda tus zapatos
[00:45.00]y un perro ladra a las estrellas
[00:50.00]Vuelve pronto que la luna
[00:55.00]se cansa ya de preguntar`;
const pegada = `Capo: 2nd fret
[Intro] Em G D A

[Verse 1]
Em              G
La casa azul se queda sola
D                A
y el viento canta en la ventana

[Chorus]
C       G     D       Em
Vuelve pronto que la luna
C        G     A
se cansa ya de preguntar

e|---0---2---3--|
B|---0---2---3--|

Em              G
La calle guarda tus zapatos
D                A
y un perro ladra a las estrellas
`;
const v1 = M.leerPegado(pegada);
assert.equal(v1.capo, 2); assert.equal(v1.tabs.length, 1); assert.equal(v1.lineas[0].sec, 'Intro');
assert.equal(n(v1.lineas, 0), 'Em G D A');
assert.deepEqual(v1.lineas.find(l => /viento/.test(l.letra)).ac, [{p: 0, n: 'D'}, {p: 17, n: 'A'}]);
const ida = M.leerPegado(M.aTexto(v1.lineas)); // el texto editable no pierde nada
assert.deepEqual(ida.lineas.map(l => [l.letra, l.sec, n([l], 0)]), v1.lineas.map(l => [l.letra, l.sec, n([l], 0)]));
assert.equal(M.leerPegado('Si\nHola que tal\n').lineas.length, 1); // acorde suelto sobre su línea
console.log('bien  lectura de versiones pegadas');

// Votación: gana lo que más se repite, aunque una versión esté en otro tono y otra tenga un error
const base = M.leerLRC(letraLRC), sube = (t, s) => t.replace(/^( *[A-G][#mb]*\b.*)$/gm, l => /[a-z]{3}/.test(l) ? l : l.replace(/[A-G]#?m?/g, a => M.escribir(M.mover(M.acorde(a), s))));
const v2 = M.leerPegado(sube(pegada, 3)), v3 = M.leerPegado(pegada.replace('D                A\ny el viento', 'D                F\ny el viento'));
assert.equal(n(v2.lineas, 2), 'Gm A#');
let r = M.votar(base, [v3, v1, v2]);
const de = t => r.lineas.filter(l => l.letra.startsWith(t));
assert.equal(n(de('y el viento'), 0), 'D A');
assert.deepEqual(de('Vuelve').map(l => n([l], 0)), ['C G D Em', 'C G D Em'], 'el coro escrito una vez vale para sus repeticiones');
assert.equal(r.coinciden, 3); assert.equal(r.lineas[0].sec, 'Intro'); assert.equal(r.lineas[0].t, 0);
assert.equal(de('La casa')[0].t, 10); assert.equal(de('Vuelve')[0].sec, 'Chorus');
console.log('bien  votación entre versiones');

const nuevas = M.conservarTiempos(M.leerPegado(M.aTexto(r.lineas).replace('casa azul', 'casa gris')).lineas, r.lineas);
assert.equal(nuevas.find(l => /viento/.test(l.letra)).t, 15);

// Ficha de la base sobre la letra: secciones en su sitio, ciclos al empezar cada línea, coro reutilizado
assert.deepEqual(M.desdoblar('C (G Am)2 F/A'), ['C', 'G', 'Am', 'G', 'Am', 'F/A']);
const ficha = M.leerFicha('Inventada\tNadie\t2000\t64\t120\t2\t3\t\ti:G D|v:(Em C G D)2|c:(C D G G)2|s:Am D|v:(Em C G D)2');
assert.deepEqual([ficha.dif, ficha.capo, ficha.sec.length, ficha.sec[1].ac.length], [3, 2, 5, 8]);
const estrofa = (t, ls) => [...ls.map((l, i) => ({t: t + i * 4, letra: l, ac: []})), {t: t + ls.length * 4, letra: '', ac: []}];
const Vs = ['La casa azul se queda sola', 'y el viento canta en la ventana', 'cuento las horas de la noche', 'con un reloj que nunca para'], Co = ['Vuelve pronto que la luna', 'se cansa ya de preguntar', 'deja la puerta sin llave', 'que yo te salgo a buscar'], V2 = ['La calle guarda tus zapatos', 'y un perro ladra a las estrellas', 'nadie contesta en la cocina', 'el pan se enfría sobre el plato'];
r = {lineas: M.repartir([...estrofa(4, Vs), ...estrofa(20, Co), ...estrofa(40, V2), ...estrofa(56, Co)], ficha)};
assert.equal(n(r.lineas, 0), 'G D'); assert.equal(r.lineas[0].sec, 'intro');
assert.deepEqual(Vs.map(l => n(de(l), 0)), ['Em C', 'G D', 'Em C', 'G D']); assert.equal(de(Vs[0])[0].sec, 'verso');
assert.deepEqual(de(Co[0]).map(l => n([l], 0) + l.sec), ['C Dcoro', 'C Dcoro'], 'el último coro, que la ficha no repite, también lleva acordes');
assert.ok(r.lineas.some(l => l.sec === 'solo' && n([l], 0) === 'Am D')); assert.equal(n(de(V2[0]), 0), 'Em C');
assert.ok(r.lineas.every(l => l.ac.every(c => M.acorde(c.n))));
r = M.repartir([], ficha); assert.deepEqual([r[1].sec, n(r, 1), r[1].veces], ['verso', 'Em C G D', 2]);
assert.ok(M.repartir(Vs.map(letra => ({letra, ac: []})), {...ficha, sec: [ficha.sec[0]]}).length >= 4, 'letra sin sincronizar y ficha corta');
const cortada = M.leerFicha('X\tY\t\t40\t\t\t3\t\tx:Em C ; G ; D Em C ; G D\tfo'); // renglones de la versión original
assert.deepEqual([cortada.sec[0].cortes, cortada.sec[0].txt, cortada.estilo], [[0, 2, 3, 6, 8], 'Em C G D Em C G D', 'fo']);
r = {lineas: M.repartir(Vs.map((letra, i) => ({t: i * 10, letra, ac: []})), cortada)};
assert.deepEqual(Vs.map(l => n(de(l), 0)), ['Em C', 'G', 'D Em C', 'G D']);
console.log('bien  fichas sobre la letra');

// Buscador: una entrada por canción, con la letra que más se repite
const L = 'uno dos tres cuatro cinco seis siete ocho nueve diez', otra = 'nada que ver con lo de antes es una letra distinta';
const g = M.agrupar([
  {titulo: 'Canción', artista: 'Los Falsos', dur: 200, letra: otra, lrc: 'x'},
  {titulo: 'Cancion (Live 1999)', artista: 'Los Falsos', dur: 260, letra: L, lrc: 'vivo'},
  {titulo: 'Canción - Remastered 2011', artista: 'Los Falsos, Alguien', dur: 201, letra: L + ' once', lrc: 'vivo2'},
  {titulo: 'Canción', artista: 'Falsos', dur: 200, letra: L, lrc: 'estudio'},
  {titulo: 'Falsos - Canción (Official Video)', artista: 'Los Falsos', dur: 200, letra: '', lrc: ''},
  {titulo: 'Canción', artista: 'Otra Banda', dur: 180, letra: L, lrc: ''},
  {titulo: 'Canción (Parte 2)', artista: 'Los Falsos', dur: 90, letra: '', lrc: ''}]);
assert.equal(g.length, 3);
assert.deepEqual([g[0].titulo, g[0].artista, g[0].regs.length, g[0].opciones.length], ['Canción', 'Los Falsos', 5, 2]);
assert.deepEqual([g[0].opciones[0].veces, g[0].opciones[0].lrc], [3, 'estudio']);
console.log('bien  agrupación de resultados');

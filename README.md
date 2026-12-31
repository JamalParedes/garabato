# Garabato

Busca una canción y tócala: más de 388.000 con acordes, letra y dificultad del 1 al 10, con estilo de
cuaderno rayado. Es una página web que funciona en la laptop y en el celular.

**Ábrela en <https://jamalparedes.github.io/garabato/>**

![Una canción inventada en Garabato](captura.png)

## Cómo se usa

- **Busca** por canción o artista. Cada resultado muestra la dificultad de sus acordes.
- **Al azar:** elige una dificultad y pulsa **sorpréndeme**.
- **Por categoría:** rock en español, latina, grunge, metal… El botón **otras 8** cambia las sugerencias.
- **Toca:** los acordes están sobre la letra, con sus diagramas. La hoja avanza sola con el botón de tocar.
  Puedes cambiar el tono, la cejilla y la velocidad, o pedir la **versión fácil**.
- **Riffs famosos** en tablatura, como el de «Come As You Are», además de los acordes.
- **Guárdala** con el corazón y funcionará sin internet.

En la laptop: `espacio` avanza o pausa, `←` `→` cambian el tono, `Esc` vuelve, `/` busca.
Para llevar tus canciones al celular: **ajustes > exportar** y luego **importar**.

## Límites

- Los acordes y su orden vienen de una base abierta; **el lugar exacto sobre cada palabra es aproximado**.
- La base la hizo mucha gente, así que hay canciones con errores. Puedes **corregir** la hoja o **pegar** otra versión.
- Unas 160 canciones traen **su propio rasgueo**. En las demás se muestra uno **sugerido** según el estilo, el compás y el
  tempo; no es el original, y la página lo dice. Hay unos 25 riffs.
- La dificultad se calcula con los acordes, los cambios y la velocidad; no cuenta solos ni riffs.

## Privacidad y derechos

Tus canciones se guardan en tu navegador. Al abrir una canción, su título y artista se envían a
[LRCLIB](https://lrclib.net) o [lyrics.ovh](https://lyrics.ovh) para traer la letra. Este repositorio no incluye
letras: pertenecen a sus autores y son para tu uso personal.

## Publicarla

En GitHub: **Settings > Pages > Deploy from a branch > main**. Al cambiar archivos, sube el número de
`CACHE` en `sw.js` para que los equipos con la app instalada se actualicen.

En tu computadora: `python3 -m http.server` dentro de la carpeta y abre <http://localhost:8000>.
Las pruebas se ejecutan con `node prueba.js`.

## Créditos

- Acordes: [Chordonomicon](https://arxiv.org/abs/2410.22046), de Kantarelis y otros
  ([CC BY-NC 4.0](datos/LICENCIA.md), sin uso comercial), y la secuencia de acordes de dos cancioneros públicos de GitHub.
- Rasgueos: [The Strumming Ladder](https://github.com/pedromsantos/strumming-ladder), de Pedro Santos
  (CC BY-SA 4.0), y [Melodika](https://github.com/ftr-Melodika/BACKEND_MELODIKA).
- Diagramas: [chords-db](https://github.com/tombatossals/chords-db) (MIT).
- Fuentes: Permanent Marker (Apache 2.0) y Patrick Hand (OFL). Código con licencia [MIT](LICENSE).

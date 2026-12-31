# Garabato

Busca una canción y tócala: letra, acordes, diagramas y rasgueo, con estilo de cuaderno rayado.
Es una página web que funciona en la laptop y en el celular.

![Una canción inventada en Garabato](captura.png)

## Cómo se usa

1. **Busca** por canción o artista. Se consultan varias fuentes y cada canción sale una sola vez,
   con la letra que más se repite.
2. **Ponle los acordes**, porque no existe una base abierta de donde sacarlos:
   - **Sacar del audio:** un archivo tuyo, el micrófono o (en Chrome y similares) otra pestaña.
   - **Pegar versión:** ábrela en otra página con los enlaces, cópiala y pégala. Con varias, en cada
     línea gana el acorde que más se repite, aunque estén en tonos distintos.
3. **Toca:** la letra avanza sola y ves el acorde actual y el siguiente. Puedes cambiar el tono, la
   cejilla y la velocidad, repetir una parte o pedir la versión fácil.
4. **Guárdala** con el corazón. Las guardadas funcionan sin internet.

En la laptop: `espacio` toca o pausa, `←` `→` cambian el tono, `Esc` vuelve, `/` busca.

Para llevar tus canciones de la laptop al celular: **ajustes > exportar** en una e **importar** en el otro.

## Límites

- Los acordes del audio son **aproximados** y solo distinguen mayores y menores. Corrígelos con **corregir**.
- El rasgueo es una sugerencia según el tempo; ninguna fuente dice cuál es el original.
- Las tablaturas solo aparecen si vienen en la versión que pegas.

## Privacidad y derechos

Tus canciones se guardan en tu navegador y el audio nunca sale de tu equipo. Lo que buscas se envía a
[LRCLIB](https://lrclib.net) y [lyrics.ovh](https://lyrics.ovh). Este repositorio no incluye letras ni
acordes de nadie: las letras pertenecen a sus autores y son para tu uso personal.

## Publicarla

En GitHub: **Settings > Pages > Deploy from a branch > main**. Al cambiar archivos, sube el número de
`CACHE` en `sw.js` para que los equipos con la app instalada se actualicen.

En tu computadora: `python3 -m http.server` dentro de la carpeta y abre <http://localhost:8000>.
Las pruebas se ejecutan con `node prueba.js`.

## Créditos

Diagramas de [chords-db](https://github.com/tombatossals/chords-db) (MIT). Fuentes Permanent Marker
(Apache 2.0) y Patrick Hand (OFL). Código con licencia [MIT](LICENSE).

# Cómo se hizo la carpeta datos/

Para añadir canciones, riffs o rasgueos a mano, edita `mano.txt`, `riffs.txt` o `rasgueos.txt`; cada archivo
explica su formato en la primera línea. Hay que volver a generar `datos/` para que se vean.

1. Descarga `chordonomicon_v2.csv` como `c.csv`, `maharshipandya/spotify-tracks-dataset` como `m.csv` y
   `Exgeds/almost-a-million-spotify-tracks` como `e.csv`, todos desde Hugging Face.
2. `cruzar.py` y `nombres.py` les ponen título y artista a los acordes (`j.pkl` y `g.pkl`). `nombres.py` lee solo
   unas columnas de `GildasLeDrogoff/spotify-huge-track-analysis-dataset`; necesita su pie de archivo en `g.meta`.
3. Guarda en `C.pkl` un diccionario `código de Spotify -> (acordes, géneros, género principal, año)` a partir de `c.csv`.
4. `extras.js` saca la secuencia de acordes de los cancioneros públicos (`extras.tsv`), y `ladder.json` guarda los
   patrones de The Strumming Ladder con sus canciones.
5. `construir.py C.pkl g.pkl j.pkl` junta versiones y calcula la dificultad; `emitir.py ../datos` escribe los archivos.

Son los programas tal como se usaron una vez, no una herramienta pulida.

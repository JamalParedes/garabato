// Analiza el audio fuera de la página para que no se congele la pantalla
importScripts('musica.js');
onmessage = e => {
  const {x, sr} = e.data, r = M.acordesDeAudio(x, sr, p => postMessage({avance: p}));
  postMessage({...r, bpm: M.tempo(x, sr)});
};

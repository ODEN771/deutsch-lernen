// KI-Stimme im Hintergrund-Thread: Piper (neuronales Vorlesen, Open Source) über ONNX Runtime im Browser.
// Bibliothek: @diffusionstudio/vits-web (MIT). Modell und Laufzeit werden einmal geladen und im Browser gespeichert (OPFS).
// Aufträge werden nacheinander erledigt, damit nie zwei Berechnungen gleichzeitig laufen.
let bib = null;
async function bibliothek(quellen) {
  if (bib) return bib;
  let letzter = null;
  for (const q of quellen) {
    try {
      const m = await import(q);
      const t = typeof m.predict === 'function' ? m : m.default;
      if (t && typeof t.predict === 'function') { bib = t; return bib; }
      letzter = new Error('Schnittstelle fehlt: ' + q);
    } catch (e) { letzter = e; }
  }
  throw letzter || new Error('Bibliothek nicht geladen');
}

async function arbeite({ id, typ, text, stimme, quellen }) {
  try {
    const t = await bibliothek(quellen);
    if (typ === 'status') {
      const s = await t.stored();
      postMessage({ id, ok: true, gespeichert: Array.isArray(s) && s.includes(stimme) });
    } else if (typ === 'laden') {
      await t.download(stimme, (p) => {
        if (p && /\.onnx$/.test(p.url || '') && p.total) postMessage({ id, anteil: Math.min(1, p.loaded / p.total) });
      });
      postMessage({ id, ok: true });
    } else if (typ === 'sprich') {
      const wav = await t.predict({ text, voiceId: stimme });
      if (!wav || !wav.size) throw new Error('Leere Audiodaten');
      postMessage({ id, ok: true, wav });
    } else if (typ === 'loeschen') {
      await t.remove(stimme);
      postMessage({ id, ok: true });
    } else throw new Error('Unbekannter Auftrag: ' + typ);
  } catch (e) {
    postMessage({ id, ok: false, fehler: String(e?.message || e).slice(0, 300) });
  }
}

let kette = Promise.resolve();
self.onmessage = ({ data }) => { kette = kette.then(() => arbeite(data)); };

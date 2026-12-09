// Verzeichnis der Prüfungssimulationen. Jede Prüfung hat ihre eigene Konfigurationsdatei (Aufbau, Zeiten, Punkte, Bestehen).
// Neue Prüfung (z. B. B2 oder C1): Datei anlegen, hier eintragen, Modellsätze nach content-source-PRIVATE/inhalt-klar/pruefungen/ schreiben.
import goetheA1 from './goethe-a1.js'; import goetheA2 from './goethe-a2.js'; import goetheB1 from './goethe-b1.js';
import telcA1 from './telc-a1.js'; import telcA2 from './telc-a2.js'; import telcB1 from './telc-b1.js';
import oesdA1 from './oesd-a1.js'; import oesdA2 from './oesd-a2.js'; import oesdB1 from './oesd-b1.js';

export const PRUEFUNGEN = [goetheA1, telcA1, oesdA1, goetheA2, telcA2, oesdA2, goetheB1, telcB1, oesdB1];
export const pruefung = (id) => PRUEFUNGEN.find((K) => K.id === id);

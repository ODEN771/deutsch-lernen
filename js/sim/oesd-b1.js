// Konfiguration der Übungssimulation im Format von: ÖSD Zertifikat B1 (Aufbau, Zeiten, Punkte, Bestehen).
// Format geprüft im Dezember 2026 anhand der öffentlichen Durchführungsbestimmungen und Modellsätze des Anbieters. Inhalte: content/pruefungen/oesd-b1-<satz>.json
export default {
 "id": "oesd-b1",
 "kurz": "ÖSD B1",
 "pruefung": "ÖSD Zertifikat B1",
 "anbieter": "ÖSD",
 "niveau": "B1",
 "saetze": 3,
 "frei": 1,
 "besonders": "Gemeinsam mit dem Goethe-Institut entwickelt: gleicher Aufbau wie das Goethe-Zertifikat B1. Die Texte hier nutzen auch österreichisches Standarddeutsch (z. B. Jänner, Matura, heuer).",
 "module": [
  {
   "id": "lesen",
   "titel": "Lesen",
   "minuten": 65,
   "faktor": 3.3333333333333335,
   "runden": 1,
   "max": 100,
   "teile": [
    {
     "id": "t1",
     "titel": "Teil 1",
     "kurz": "Blog oder E-Mail · richtig oder falsch",
     "form": "rf",
     "items": 6
    },
    {
     "id": "t2",
     "titel": "Teil 2",
     "kurz": "Zwei Pressetexte · a, b oder c",
     "form": "mc",
     "items": 6,
     "optionen": 3
    },
    {
     "id": "t3",
     "titel": "Teil 3",
     "kurz": "Situationen und Anzeigen a–j · 0 = keine Anzeige passt",
     "form": "zuordnung",
     "items": 7,
     "optionen": 11
    },
    {
     "id": "t4",
     "titel": "Teil 4",
     "kurz": "Leserkommentare · ja oder nein",
     "form": "rf",
     "items": 7
    },
    {
     "id": "t5",
     "titel": "Teil 5",
     "kurz": "Hausordnung oder Anleitung · a, b oder c",
     "form": "mc",
     "items": 4,
     "optionen": 3
    }
   ]
  },
  {
   "id": "hoeren",
   "titel": "Hören",
   "minuten": 40,
   "faktor": 3.3333333333333335,
   "runden": 1,
   "max": 100,
   "teile": [
    {
     "id": "t1",
     "titel": "Teil 1",
     "kurz": "Fünf kurze Texte, je richtig/falsch und a, b oder c · zweimal hören",
     "form": "gemischt",
     "items": 10,
     "hoeren": 2
    },
    {
     "id": "t2",
     "titel": "Teil 2",
     "kurz": "Vortrag oder Führung · a, b oder c · einmal hören",
     "form": "mc",
     "items": 5,
     "optionen": 3,
     "hoeren": 1
    },
    {
     "id": "t3",
     "titel": "Teil 3",
     "kurz": "Gespräch · richtig oder falsch · einmal hören",
     "form": "rf",
     "items": 7,
     "hoeren": 1
    },
    {
     "id": "t4",
     "titel": "Teil 4",
     "kurz": "Radiodiskussion · Wer sagt was? · zweimal hören",
     "form": "zuordnung",
     "items": 8,
     "optionen": 3,
     "hoeren": 2
    }
   ]
  },
  {
   "id": "schreiben",
   "titel": "Schreiben",
   "minuten": 60,
   "teile": [
    {
     "id": "t1",
     "titel": "Aufgabe 1",
     "kurz": "Persönliche E-Mail, ca. 80 Wörter",
     "form": "text",
     "punkte": 40,
     "raster": [
      [
       "Erfüllung",
       10,
       "inhalt"
      ],
      [
       "Kohärenz",
       10,
       "sprache"
      ],
      [
       "Wortschatz",
       10,
       "sprache"
      ],
      [
       "Strukturen",
       10,
       "sprache"
      ]
     ]
    },
    {
     "id": "t2",
     "titel": "Aufgabe 2",
     "kurz": "Meinung im Forum, ca. 80 Wörter",
     "form": "text",
     "punkte": 40,
     "raster": [
      [
       "Erfüllung",
       10,
       "inhalt"
      ],
      [
       "Kohärenz",
       10,
       "sprache"
      ],
      [
       "Wortschatz",
       10,
       "sprache"
      ],
      [
       "Strukturen",
       10,
       "sprache"
      ]
     ]
    },
    {
     "id": "t3",
     "titel": "Aufgabe 3",
     "kurz": "Formelle Nachricht, ca. 40 Wörter",
     "form": "text",
     "punkte": 20,
     "raster": [
      [
       "Erfüllung",
       5,
       "inhalt"
      ],
      [
       "Kohärenz",
       5,
       "sprache"
      ],
      [
       "Wortschatz",
       5,
       "sprache"
      ],
      [
       "Strukturen",
       5,
       "sprache"
      ]
     ]
    }
   ]
  },
  {
   "id": "sprechen",
   "titel": "Sprechen",
   "minuten": 15,
   "selbst": true,
   "teile": [
    {
     "id": "t1",
     "titel": "Teil 1",
     "kurz": "Gemeinsam etwas planen",
     "form": "sprechen",
     "punkte": 28,
     "raster": [
      [
       "Erfüllung",
       7,
       "selbst"
      ],
      [
       "Interaktion",
       7,
       "selbst"
      ],
      [
       "Wortschatz",
       7,
       "selbst"
      ],
      [
       "Strukturen",
       7,
       "selbst"
      ]
     ]
    },
    {
     "id": "t2",
     "titel": "Teil 2",
     "kurz": "Ein Thema präsentieren",
     "form": "sprechen",
     "punkte": 40,
     "raster": [
      [
       "Erfüllung",
       10,
       "selbst"
      ],
      [
       "Kohärenz",
       10,
       "selbst"
      ],
      [
       "Wortschatz",
       10,
       "selbst"
      ],
      [
       "Strukturen",
       10,
       "selbst"
      ]
     ]
    },
    {
     "id": "t3",
     "titel": "Teil 3",
     "kurz": "Über ein Thema sprechen: Rückmeldung und Frage",
     "form": "sprechen",
     "punkte": 32,
     "raster": [
      [
       "Erfüllung",
       16,
       "selbst"
      ],
      [
       "Aussprache (alle Teile)",
       16,
       "selbst"
      ]
     ]
    }
   ]
  }
 ],
 "wertung": {
  "bestehen": 0.6,
  "proModul": 0.6,
  "notenProModul": true,
  "noten": [
   [
    90,
    "sehr gut"
   ],
   [
    80,
    "gut"
   ],
   [
    70,
    "befriedigend"
   ],
   [
    60,
    "ausreichend"
   ]
  ],
  "text": "Vier Module mit je 100 Punkten. Jedes Modul ist einzeln bestanden ab 60 Punkten; es gibt keine Gesamtnote."
 }
};

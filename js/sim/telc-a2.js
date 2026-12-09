// Konfiguration der Übungssimulation im Format von: telc Deutsch A2 (Start Deutsch 2) (Aufbau, Zeiten, Punkte, Bestehen).
// Format geprüft im Dezember 2026 anhand der öffentlichen Durchführungsbestimmungen und Modellsätze des Anbieters. Inhalte: content/pruefungen/telc-a2-<satz>.json
export default {
 "id": "telc-a2",
 "kurz": "telc A2",
 "pruefung": "telc Deutsch A2 (Start Deutsch 2)",
 "anbieter": "telc gGmbH",
 "niveau": "A2",
 "saetze": 3,
 "frei": 1,
 "besonders": "Lesen und Schreiben laufen in der Prüfung zusammen 50 Minuten.",
 "module": [
  {
   "id": "hoeren",
   "titel": "Hören",
   "minuten": 20,
   "teile": [
    {
     "id": "t1",
     "titel": "Teil 1",
     "kurz": "Telefonnotizen ergänzen · zweimal hören",
     "form": "notiz",
     "items": 5,
     "hoeren": 2
    },
    {
     "id": "t2",
     "titel": "Teil 2",
     "kurz": "Informationen im Radio · a, b oder c · einmal hören",
     "form": "mc",
     "items": 5,
     "optionen": 3,
     "hoeren": 1
    },
    {
     "id": "t3",
     "titel": "Teil 3",
     "kurz": "Ein Gespräch · zuordnen · zweimal hören",
     "form": "zuordnung",
     "items": 5,
     "hoeren": 2
    }
   ]
  },
  {
   "id": "lesen",
   "titel": "Lesen",
   "minuten": 30,
   "teile": [
    {
     "id": "t1",
     "titel": "Teil 1",
     "kurz": "Wegweiser oder Verzeichnis · a, b oder c",
     "form": "mc",
     "items": 5,
     "optionen": 3
    },
    {
     "id": "t2",
     "titel": "Teil 2",
     "kurz": "Längerer Text · richtig oder falsch",
     "form": "rf",
     "items": 5
    },
    {
     "id": "t3",
     "titel": "Teil 3",
     "kurz": "Situationen und Anzeigen a–h · x = keine Anzeige passt",
     "form": "zuordnung",
     "items": 5,
     "optionen": 9
    }
   ]
  },
  {
   "id": "schreiben",
   "titel": "Schreiben",
   "minuten": 20,
   "teile": [
    {
     "id": "t1",
     "titel": "Teil 1",
     "kurz": "Formular: fünf Informationen ergänzen",
     "form": "formular",
     "items": 5
    },
    {
     "id": "t2",
     "titel": "Teil 2",
     "kurz": "Kurzer Brief, ca. 40 Wörter, drei von vier Punkten",
     "form": "text",
     "punkte": 10,
     "raster": [
      [
       "Inhaltspunkt 1",
       3,
       "inhalt"
      ],
      [
       "Inhaltspunkt 2",
       3,
       "inhalt"
      ],
      [
       "Inhaltspunkt 3",
       3,
       "inhalt"
      ],
      [
       "Kommunikative Gestaltung des Textes",
       1,
       "form"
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
     "kurz": "Sich vorstellen und Zusatzfragen",
     "form": "sprechen",
     "punkte": 3,
     "raster": [
      [
       "Erfüllung der Aufgabe und sprachliche Realisierung",
       3,
       "selbst"
      ]
     ]
    },
    {
     "id": "t2",
     "titel": "Teil 2",
     "kurz": "Ein Alltagsgespräch führen",
     "form": "sprechen",
     "punkte": 6,
     "raster": [
      [
       "Erfüllung der Aufgabe und sprachliche Realisierung",
       6,
       "selbst"
      ]
     ]
    },
    {
     "id": "t3",
     "titel": "Teil 3",
     "kurz": "Etwas aushandeln",
     "form": "sprechen",
     "punkte": 6,
     "raster": [
      [
       "Aufgabenstellung",
       3,
       "selbst"
      ],
      [
       "Sprachliche Realisierung",
       3,
       "selbst"
      ]
     ]
    }
   ]
  }
 ],
 "wertung": {
  "bestehen": 0.6,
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
  "text": "Je Teil 15 Punkte: höchstens 60 Punkte. Bestanden ab 36 Punkten (60 %)."
 }
};

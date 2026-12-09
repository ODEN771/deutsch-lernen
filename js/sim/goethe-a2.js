// Konfiguration der Übungssimulation im Format von: Goethe-Zertifikat A2 (Aufbau, Zeiten, Punkte, Bestehen).
// Format geprüft im Dezember 2026 anhand der öffentlichen Durchführungsbestimmungen und Modellsätze des Anbieters. Inhalte: content/pruefungen/goethe-a2-<satz>.json
export default {
 "id": "goethe-a2",
 "kurz": "Goethe A2",
 "pruefung": "Goethe-Zertifikat A2",
 "anbieter": "Goethe-Institut",
 "niveau": "A2",
 "saetze": 3,
 "frei": 1,
 "besonders": "In der Prüfung ordnest du im Hören Teil 2 Bilder zu – hier stehen dafür Wörter. Die Aufteilung der 25 Sprechpunkte auf die Teile ist hier vereinfacht.",
 "module": [
  {
   "id": "lesen",
   "titel": "Lesen",
   "minuten": 30,
   "faktor": 1.25,
   "teile": [
    {
     "id": "t1",
     "titel": "Teil 1",
     "kurz": "Zeitungstext · a, b oder c",
     "form": "mc",
     "items": 5,
     "optionen": 3
    },
    {
     "id": "t2",
     "titel": "Teil 2",
     "kurz": "Informationstafel oder Programm · a, b oder c",
     "form": "mc",
     "items": 5,
     "optionen": 3
    },
    {
     "id": "t3",
     "titel": "Teil 3",
     "kurz": "E-Mail · a, b oder c",
     "form": "mc",
     "items": 5,
     "optionen": 3
    },
    {
     "id": "t4",
     "titel": "Teil 4",
     "kurz": "Personen und Anzeigen a–f zuordnen · x = keine Anzeige passt",
     "form": "zuordnung",
     "items": 5,
     "optionen": 7
    }
   ]
  },
  {
   "id": "hoeren",
   "titel": "Hören",
   "minuten": 30,
   "faktor": 1.25,
   "teile": [
    {
     "id": "t1",
     "titel": "Teil 1",
     "kurz": "Radio, Anrufbeantworter, Durchsagen · a, b oder c · zweimal hören",
     "form": "mc",
     "items": 5,
     "optionen": 3,
     "hoeren": 2
    },
    {
     "id": "t2",
     "titel": "Teil 2",
     "kurz": "Ein Gespräch · zuordnen a–i · einmal hören",
     "form": "zuordnung",
     "items": 5,
     "optionen": 9,
     "hoeren": 1
    },
    {
     "id": "t3",
     "titel": "Teil 3",
     "kurz": "Fünf kurze Gespräche · a, b oder c · einmal hören",
     "form": "mc",
     "items": 5,
     "optionen": 3,
     "hoeren": 1
    },
    {
     "id": "t4",
     "titel": "Teil 4",
     "kurz": "Radiointerview · ja oder nein · zweimal hören",
     "form": "rf",
     "items": 5,
     "hoeren": 2
    }
   ]
  },
  {
   "id": "schreiben",
   "titel": "Schreiben",
   "minuten": 30,
   "faktor": 1.25,
   "teile": [
    {
     "id": "t1",
     "titel": "Teil 1",
     "kurz": "Persönliche Kurznachricht, 20–30 Wörter",
     "form": "text",
     "punkte": 10,
     "raster": [
      [
       "Aufgabenerfüllung",
       5,
       "inhalt"
      ],
      [
       "Sprache",
       5,
       "sprache"
      ]
     ]
    },
    {
     "id": "t2",
     "titel": "Teil 2",
     "kurz": "Halbformelle E-Mail, 30–40 Wörter",
     "form": "text",
     "punkte": 10,
     "raster": [
      [
       "Aufgabenerfüllung",
       5,
       "inhalt"
      ],
      [
       "Sprache",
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
     "kurz": "Fragen stellen und beantworten (Wortkarten)",
     "form": "sprechen",
     "punkte": 7,
     "raster": [
      [
       "Aufgabenerfüllung",
       4,
       "selbst"
      ],
      [
       "Sprache",
       3,
       "selbst"
      ]
     ]
    },
    {
     "id": "t2",
     "titel": "Teil 2",
     "kurz": "Von sich erzählen",
     "form": "sprechen",
     "punkte": 7,
     "raster": [
      [
       "Aufgabenerfüllung",
       4,
       "selbst"
      ],
      [
       "Sprache",
       3,
       "selbst"
      ]
     ]
    },
    {
     "id": "t3",
     "titel": "Teil 3",
     "kurz": "Gemeinsam etwas planen",
     "form": "sprechen",
     "punkte": 11,
     "raster": [
      [
       "Aufgabenerfüllung",
       4,
       "selbst"
      ],
      [
       "Sprache",
       3,
       "selbst"
      ],
      [
       "Aussprache (alle Teile)",
       4,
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
  "gruppen": [
   {
    "titel": "Schriftliche Prüfung",
    "module": [
     "lesen",
     "hoeren",
     "schreiben"
    ],
    "bestehen": 0.6
   },
   {
    "titel": "Mündliche Prüfung",
    "module": [
     "sprechen"
    ],
    "bestehen": 0.6
   }
  ],
  "text": "Lesen, Hören, Schreiben und Sprechen je 25 Punkte: höchstens 100. Bestanden ab 60 Punkten – davon mindestens 45 schriftlich und 15 mündlich."
 }
};

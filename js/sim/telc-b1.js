// Konfiguration der Übungssimulation im Format von: telc Deutsch B1 (Zertifikat Deutsch) (Aufbau, Zeiten, Punkte, Bestehen).
// Format geprüft im Dezember 2026 anhand der öffentlichen Durchführungsbestimmungen und Modellsätze des Anbieters. Inhalte: content/pruefungen/telc-b1-<satz>.json
export default {
 "id": "telc-b1",
 "kurz": "telc B1",
 "pruefung": "telc Deutsch B1 (Zertifikat Deutsch)",
 "anbieter": "telc gGmbH",
 "niveau": "B1",
 "saetze": 3,
 "frei": 1,
 "besonders": "Mit dem eigenen Teil „Sprachbausteine“ (Grammatik und Wortschatz). Leseverstehen und Sprachbausteine laufen in der Prüfung zusammen 90 Minuten. Die Aufteilung der Sprechpunkte auf die Kriterien ist hier vereinfacht.",
 "module": [
  {
   "id": "lesen",
   "titel": "Leseverstehen",
   "minuten": 70,
   "teile": [
    {
     "id": "t1",
     "titel": "Teil 1",
     "kurz": "Fünf Texte und Überschriften a–j",
     "form": "zuordnung",
     "items": 5,
     "optionen": 10,
     "punkte": 5
    },
    {
     "id": "t2",
     "titel": "Teil 2",
     "kurz": "Längerer Text · a, b oder c",
     "form": "mc",
     "items": 5,
     "optionen": 3,
     "punkte": 5
    },
    {
     "id": "t3",
     "titel": "Teil 3",
     "kurz": "Situationen und Anzeigen a–l · x = keine Anzeige passt",
     "form": "zuordnung",
     "items": 10,
     "optionen": 13,
     "punkte": 2.5
    }
   ]
  },
  {
   "id": "sprachbausteine",
   "titel": "Sprachbausteine",
   "minuten": 20,
   "teile": [
    {
     "id": "t1",
     "titel": "Teil 1",
     "kurz": "Brief mit Lücken · a, b oder c",
     "form": "luecke",
     "items": 10,
     "optionen": 3,
     "punkte": 1.5
    },
    {
     "id": "t2",
     "titel": "Teil 2",
     "kurz": "Brief mit Lücken · Wörter a–o",
     "form": "luecke",
     "items": 10,
     "optionen": 15,
     "punkte": 1.5
    }
   ]
  },
  {
   "id": "hoeren",
   "titel": "Hörverstehen",
   "minuten": 30,
   "teile": [
    {
     "id": "t1",
     "titel": "Teil 1",
     "kurz": "Fünf kurze Texte · richtig oder falsch · einmal hören",
     "form": "rf",
     "items": 5,
     "hoeren": 1,
     "punkte": 5
    },
    {
     "id": "t2",
     "titel": "Teil 2",
     "kurz": "Ein Gespräch · richtig oder falsch · zweimal hören",
     "form": "rf",
     "items": 10,
     "hoeren": 2,
     "punkte": 2.5
    },
    {
     "id": "t3",
     "titel": "Teil 3",
     "kurz": "Fünf Durchsagen · richtig oder falsch · zweimal hören",
     "form": "rf",
     "items": 5,
     "hoeren": 2,
     "punkte": 5
    }
   ]
  },
  {
   "id": "schreiben",
   "titel": "Schriftlicher Ausdruck",
   "minuten": 30,
   "teile": [
    {
     "id": "t1",
     "titel": "Aufgabe",
     "kurz": "Antwort-E-Mail mit vier Leitpunkten",
     "form": "text",
     "punkte": 45,
     "raster": [
      [
       "Aufgabenbewältigung",
       15,
       "inhalt"
      ],
      [
       "Kommunikative Gestaltung",
       15,
       "form"
      ],
      [
       "Formale Richtigkeit",
       15,
       "sprache"
      ]
     ]
    }
   ]
  },
  {
   "id": "sprechen",
   "titel": "Mündlicher Ausdruck",
   "minuten": 15,
   "selbst": true,
   "teile": [
    {
     "id": "t1",
     "titel": "Teil 1",
     "kurz": "Einander kennenlernen",
     "form": "sprechen",
     "punkte": 15,
     "raster": [
      [
       "Ausdrucksfähigkeit",
       4,
       "selbst"
      ],
      [
       "Aufgabenbewältigung",
       4,
       "selbst"
      ],
      [
       "Formale Richtigkeit",
       4,
       "selbst"
      ],
      [
       "Aussprache und Intonation",
       3,
       "selbst"
      ]
     ]
    },
    {
     "id": "t2",
     "titel": "Teil 2",
     "kurz": "Über ein Thema sprechen",
     "form": "sprechen",
     "punkte": 30,
     "raster": [
      [
       "Ausdrucksfähigkeit",
       8,
       "selbst"
      ],
      [
       "Aufgabenbewältigung",
       8,
       "selbst"
      ],
      [
       "Formale Richtigkeit",
       8,
       "selbst"
      ],
      [
       "Aussprache und Intonation",
       6,
       "selbst"
      ]
     ]
    },
    {
     "id": "t3",
     "titel": "Teil 3",
     "kurz": "Gemeinsam etwas planen",
     "form": "sprechen",
     "punkte": 30,
     "raster": [
      [
       "Ausdrucksfähigkeit",
       8,
       "selbst"
      ],
      [
       "Aufgabenbewältigung",
       8,
       "selbst"
      ],
      [
       "Formale Richtigkeit",
       8,
       "selbst"
      ],
      [
       "Aussprache und Intonation",
       6,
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
     "sprachbausteine",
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
  "text": "Höchstens 300 Punkte (schriftlich 225, mündlich 75). Bestanden mit mindestens 60 % in beiden Teilen: 135 Punkte schriftlich und 45 Punkte mündlich."
 }
};

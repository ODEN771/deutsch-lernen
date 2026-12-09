// Konfiguration der Übungssimulation im Format von: ÖSD Zertifikat A1 (Aufbau, Zeiten, Punkte, Bestehen).
// Format geprüft im Dezember 2026 anhand der öffentlichen Durchführungsbestimmungen und Modellsätze des Anbieters. Inhalte: content/pruefungen/oesd-a1-<satz>.json
export default {
 "id": "oesd-a1",
 "kurz": "ÖSD A1",
 "pruefung": "ÖSD Zertifikat A1",
 "anbieter": "ÖSD",
 "niveau": "A1",
 "saetze": 3,
 "frei": 1,
 "besonders": "Einzelprüfung beim Sprechen mit 10 Minuten Vorbereitung. In der Prüfung ordnest du teilweise Bilder zu und beschreibst ein Foto – hier stehen dafür Wörter und eine beschriebene Situation. Die Aufteilung der 25 Sprechpunkte ist hier vereinfacht. Texte auch mit österreichischem Standarddeutsch.",
 "module": [
  {
   "id": "lesen",
   "titel": "Lesen",
   "minuten": 25,
   "max": 30,
   "teile": [
    {
     "id": "t1",
     "titel": "Aufgabe 1",
     "kurz": "Situationen und Anzeigen 1–6 zuordnen",
     "form": "zuordnung",
     "items": 5,
     "optionen": 6,
     "punkte": 2
    },
    {
     "id": "t2",
     "titel": "Aufgabe 2",
     "kurz": "Drei kurze Texte · ja oder nein",
     "form": "rf",
     "items": 6,
     "punkte": 1.6666666666666667
    },
    {
     "id": "t3",
     "titel": "Aufgabe 3",
     "kurz": "Kurze Texte und Themen 1–6 zuordnen",
     "form": "zuordnung",
     "items": 5,
     "optionen": 6,
     "punkte": 2
    }
   ]
  },
  {
   "id": "hoeren",
   "titel": "Hören",
   "minuten": 10,
   "teile": [
    {
     "id": "t1",
     "titel": "Aufgabe 1",
     "kurz": "Fünf kurze Texte zuordnen · einmal hören",
     "form": "zuordnung",
     "items": 5,
     "optionen": 6,
     "hoeren": 1,
     "punkte": 2
    },
    {
     "id": "t2",
     "titel": "Aufgabe 2",
     "kurz": "Notizen zu einer Nachricht ergänzen · zweimal hören",
     "form": "notiz",
     "items": 5,
     "hoeren": 2,
     "punkte": 2
    },
    {
     "id": "t3",
     "titel": "Aufgabe 3",
     "kurz": "Fünf kurze Interviews · ankreuzen · einmal hören",
     "form": "mc",
     "items": 5,
     "optionen": 3,
     "hoeren": 1,
     "punkte": 2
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
     "titel": "Aufgabe 1",
     "kurz": "Formular ausfüllen (zehn Angaben)",
     "form": "formular",
     "items": 10,
     "punkte": 0.5
    },
    {
     "id": "t2",
     "titel": "Aufgabe 2",
     "kurz": "Antwort-E-Mail an eine Freundin oder einen Freund, ca. 30 Wörter",
     "form": "text",
     "punkte": 10,
     "raster": [
      [
       "Aufgabe (Inhalt)",
       4,
       "inhalt"
      ],
      [
       "Textsorte und Aufbau",
       2,
       "form"
      ],
      [
       "Wortschatz",
       2,
       "sprache"
      ],
      [
       "Formale Richtigkeit",
       2,
       "sprache"
      ]
     ]
    }
   ]
  },
  {
   "id": "sprechen",
   "titel": "Sprechen",
   "minuten": 10,
   "selbst": true,
   "teile": [
    {
     "id": "t1",
     "titel": "Aufgabe 1",
     "kurz": "Sich vorstellen (vier von sechs Themen)",
     "form": "sprechen",
     "punkte": 5,
     "raster": [
      [
       "Erfüllung der Aufgabe",
       5,
       "selbst"
      ]
     ]
    },
    {
     "id": "t2",
     "titel": "Aufgabe 2",
     "kurz": "Eine Situation beschreiben",
     "form": "sprechen",
     "punkte": 5,
     "raster": [
      [
       "Erfüllung der Aufgabe",
       5,
       "selbst"
      ]
     ]
    },
    {
     "id": "t3",
     "titel": "Aufgabe 3",
     "kurz": "Rollenspiel",
     "form": "sprechen",
     "punkte": 15,
     "raster": [
      [
       "Erfüllung der Aufgabe",
       5,
       "selbst"
      ],
      [
       "Ausdruck, Wortschatz",
       4,
       "selbst"
      ],
      [
       "Formale Richtigkeit",
       3,
       "selbst"
      ],
      [
       "Verständlichkeit, Aussprache, Flüssigkeit",
       3,
       "selbst"
      ]
     ]
    }
   ]
  }
 ],
 "wertung": {
  "bestehen": 0.5,
  "notenInPunkten": true,
  "noten": [
   [
    88,
    "sehr gut"
   ],
   [
    75,
    "gut"
   ],
   [
    50,
    "bestanden"
   ]
  ],
  "minima": {
   "lesen": 6,
   "hoeren": 6,
   "schreiben": 4
  },
  "gruppen": [
   {
    "titel": "Schriftliche Prüfung",
    "module": [
     "lesen",
     "hoeren",
     "schreiben"
    ],
    "bestehen": 0.5066666666666667
   },
   {
    "titel": "Mündliche Prüfung",
    "module": [
     "sprechen"
    ],
    "bestehen": 0.48
   }
  ],
  "text": "Höchstens 100 Punkte (schriftlich 75, mündlich 25). Bestanden ab 50 Punkten – mit mindestens 38 Punkten schriftlich (Lesen 6, Hören 6, Schreiben 4) und 12 Punkten mündlich."
 }
};

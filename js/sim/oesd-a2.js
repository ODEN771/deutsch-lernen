// Konfiguration der Übungssimulation im Format von: ÖSD Zertifikat A2 (Aufbau, Zeiten, Punkte, Bestehen).
// Format geprüft im Dezember 2026 anhand der öffentlichen Durchführungsbestimmungen und Modellsätze des Anbieters. Inhalte: content/pruefungen/oesd-a2-<satz>.json
export default {
 "id": "oesd-a2",
 "kurz": "ÖSD A2",
 "pruefung": "ÖSD Zertifikat A2",
 "anbieter": "ÖSD",
 "niveau": "A2",
 "saetze": 3,
 "frei": 1,
 "besonders": "Sprechen als Paar- oder Einzelprüfung mit 10 Minuten Vorbereitung. Die Ankreuz-Aufgaben im Hören (Aufgabe 1 und 3) sind hier als einzelne Fragen umgesetzt; die Aufteilung der 20 Sprechpunkte ist vereinfacht. Texte auch mit österreichischem Standarddeutsch.",
 "module": [
  {
   "id": "lesen",
   "titel": "Lesen",
   "minuten": 30,
   "teile": [
    {
     "id": "t1",
     "titel": "Aufgabe 1",
     "kurz": "Fünf kurze Texte und zehn Überschriften",
     "form": "zuordnung",
     "items": 5,
     "optionen": 10,
     "punkte": 3
    },
    {
     "id": "t2",
     "titel": "Aufgabe 2",
     "kurz": "Längerer Text · a, b oder c",
     "form": "mc",
     "items": 5,
     "optionen": 3,
     "punkte": 2
    }
   ]
  },
  {
   "id": "hoeren",
   "titel": "Hören",
   "minuten": 15,
   "teile": [
    {
     "id": "t1",
     "titel": "Aufgabe 1",
     "kurz": "Zwei Texte mit gleichem Inhalt · ankreuzen · einmal hören",
     "form": "mc",
     "items": 4,
     "optionen": 3,
     "hoeren": 1,
     "punkte": 2.5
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
     "kurz": "Interview mit fünf Personen · ankreuzen · einmal hören",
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
   "minuten": 30,
   "teile": [
    {
     "id": "t1",
     "titel": "Aufgabe 1",
     "kurz": "Persönliche Antwort-E-Mail, vier Fragen beantworten, ca. 50 Wörter",
     "form": "text",
     "punkte": 15,
     "raster": [
      [
       "Aufgabe (Inhalt)",
       6,
       "inhalt"
      ],
      [
       "Textsorte und Aufbau",
       3,
       "form"
      ],
      [
       "Wortschatz",
       3,
       "sprache"
      ],
      [
       "Formale Richtigkeit",
       3,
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
     "kurz": "Sich vorstellen (fünf von sechs Themen) und Zusatzfragen",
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
     "kurz": "Gemeinsam eine Aufgabe lösen",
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
    80,
    "sehr gut"
   ],
   [
    64,
    "gut"
   ],
   [
    45,
    "bestanden"
   ]
  ],
  "minima": {
   "lesen": 5,
   "hoeren": 6,
   "schreiben": 3
  },
  "gruppen": [
   {
    "titel": "Schriftliche Prüfung",
    "module": [
     "lesen",
     "hoeren",
     "schreiben"
    ],
    "bestehen": 0.5
   },
   {
    "titel": "Mündliche Prüfung",
    "module": [
     "sprechen"
    ],
    "bestehen": 0.5
   }
  ],
  "text": "Höchstens 90 Punkte (schriftlich 70, mündlich 20). Bestanden ab 45 Punkten – mit mindestens 35 Punkten schriftlich (Lesen 5, Hören 6, Schreiben 3) und 10 Punkten mündlich."
 }
};

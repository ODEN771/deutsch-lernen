// Konfiguration der Übungssimulation im Format von: Goethe-Zertifikat A1: Start Deutsch 1 (Aufbau, Zeiten, Punkte, Bestehen).
// Format geprüft im Dezember 2026 anhand der öffentlichen Durchführungsbestimmungen und Modellsätze des Anbieters. Inhalte: content/pruefungen/goethe-a1-<satz>.json
export default {
 "id": "goethe-a1",
 "kurz": "Goethe A1",
 "pruefung": "Goethe-Zertifikat A1: Start Deutsch 1",
 "anbieter": "Goethe-Institut",
 "niveau": "A1",
 "saetze": 3,
 "frei": 1,
 "besonders": "Gruppenprüfung beim Sprechen (bis zu vier Personen), keine Vorbereitungszeit.",
 "module": [
  {
   "id": "hoeren",
   "titel": "Hören",
   "minuten": 20,
   "faktor": 1.6666666666666667,
   "max": 25,
   "runden": 100,
   "teile": [
    {
     "id": "t1",
     "titel": "Teil 1",
     "kurz": "Kurze Alltagsgespräche · a, b oder c · zweimal hören",
     "form": "mc",
     "items": 6,
     "optionen": 3,
     "hoeren": 2
    },
    {
     "id": "t2",
     "titel": "Teil 2",
     "kurz": "Durchsagen · richtig oder falsch · einmal hören",
     "form": "rf",
     "items": 4,
     "hoeren": 1
    },
    {
     "id": "t3",
     "titel": "Teil 3",
     "kurz": "Nachrichten am Telefon · a, b oder c · zweimal hören",
     "form": "mc",
     "items": 5,
     "optionen": 3,
     "hoeren": 2
    }
   ]
  },
  {
   "id": "lesen",
   "titel": "Lesen",
   "minuten": 25,
   "faktor": 1.6666666666666667,
   "max": 25,
   "runden": 100,
   "teile": [
    {
     "id": "t1",
     "titel": "Teil 1",
     "kurz": "Zwei kurze Nachrichten · richtig oder falsch",
     "form": "rf",
     "items": 5
    },
    {
     "id": "t2",
     "titel": "Teil 2",
     "kurz": "Situation und zwei Anzeigen · a oder b",
     "form": "zuordnung",
     "items": 5,
     "optionen": 2
    },
    {
     "id": "t3",
     "titel": "Teil 3",
     "kurz": "Schilder und Aushänge · richtig oder falsch",
     "form": "rf",
     "items": 5
    }
   ]
  },
  {
   "id": "schreiben",
   "titel": "Schreiben",
   "minuten": 20,
   "faktor": 1.6666666666666667,
   "max": 25,
   "runden": 100,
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
     "kurz": "Kurze Nachricht, ca. 30 Wörter, drei Punkte",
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
   "faktor": 1.6666666666666667,
   "max": 25,
   "runden": 100,
   "teile": [
    {
     "id": "t1",
     "titel": "Teil 1",
     "kurz": "Sich vorstellen, buchstabieren, eine Nummer nennen",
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
     "kurz": "Um Informationen bitten und Informationen geben",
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
     "kurz": "Bitten formulieren und darauf reagieren",
     "form": "sprechen",
     "punkte": 6,
     "raster": [
      [
       "Erfüllung der Aufgabe und sprachliche Realisierung",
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
  "text": "Je Teil 15 Punkte, mal 1,66 gerechnet: höchstens 100 Punkte. Bestanden ab 60 Punkten (60 %)."
 }
};

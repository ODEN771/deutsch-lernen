#!/usr/bin/env node
// Lists the recordings that belong to the FREE part of the site (free basics modules + voice samples).
// Everything else is premium and gets the premium key in tools/tresor.py veroeffentlichen.
//   node tools/freie-aufnahmen.mjs <inhalt-klar>  > freie.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HIER = path.dirname(fileURLToPath(import.meta.url));
const js = (n) => import(pathToFileURL(path.join(HIER, '..', 'js', n)).href);
const { sprechplan, schluessel, VORAUSWAHL, KANDIDATEN_ALLE } = await js('sprechplan.js');
const klar = process.argv[2];
const RATEN = [1, 0.65];
const PROBEN = { frau: 'Hallo! Schön, dass du da bist. Wie geht es dir heute?', mann: 'Hallo! Schön, dich kennenzulernen. Wie geht es dir?' };

const kurs = JSON.parse(fs.readFileSync(path.join(klar, 'grundlagen.json'), 'utf8'));
const frei = { ...kurs, module: kurs.module.filter((m) => m.kostenlos), abschluss: undefined };
const namen = new Set();
for (const x of sprechplan(frei, VORAUSWAHL, RATEN)) namen.add(await schluessel(x.text, x.sid, x.marke));
for (const g of ['frau', 'mann']) for (const sid of KANDIDATEN_ALLE[g]) namen.add(await schluessel(PROBEN[g], sid, '1.00'));
process.stdout.write(JSON.stringify([...namen].sort()));

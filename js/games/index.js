// Spiele-Zentrale: Auswahl "Lektion X" oder "ganzes Niveau", Regeln vor dem Start, Bestwerte.
import { h, clear, btn } from '../ui.js';
import { store } from '../storage.js';
import { ladeIndex, ladeScope } from '../content.js';
import { SPIELE, spielKachel } from '../views/home.js';
import { bandKopf } from '../fotos.js';
import { feierHalt } from '../feier.js';
import { hive } from './hive.js';
import { artikel } from './artikel.js';
import { falling } from './falling.js';
import { connect } from './connect.js';
import { stack } from './stack.js';
import { memory } from './memory.js';
import { wisch } from './wisch.js';
import { rennen } from './rennen.js';

const MODULE = { hive, artikel, falling, connect, stack, memory, wisch, rennen };

export async function spiele(seite) {
  seite.append(bandKopf('spiele', h('h1', {}, '🎮 Lernspiele'), h('p', {}, 'Acht Spiele mit dem Wortschatz deiner Lektionen. Wähle im Spiel eine Lektion oder das ganze Niveau.')),
    h('div', { class: 'gitter' }, SPIELE.map(spielKachel)));
}

export async function spiel(seite, p, q) {
  const idx = await ladeIndex(), mod = MODULE[p.name], meta = SPIELE.find((x) => x[0] === p.name);
  if (!mod) { seite.append(h('p', {}, 'Dieses Spiel gibt es nicht.')); return; }
  const scopes = idx.niveaus.filter((n) => n.lektionen.some((l) => l.datei)).flatMap((n) => [[n.id, `Ganzes Niveau ${n.id}`], ...n.lektionen.filter((l) => l.datei).map((l) => [l.id, `${n.id} · Lektion ${l.nummer}: ${l.titel}`])]);
  let scope = scopes.some((s) => s[0] === q.s) ? q.s : (scopes[1] || scopes[0])?.[0], stopp = null, lauf = 0;
  const buehne = h('div', { class: 'spiel spiel-' + p.name });
  seite.append(h('nav', { class: 'kruemel' }, h('a', { href: '#/spiele' }, 'Lernspiele'), ' › ', meta[2]), h('h1', {}, `${meta[1]} ${meta[2]}`), buehne);
  if (!scopes.length) { buehne.append(h('p', { class: 'karte-box' }, 'Noch kein Wortschatz vorhanden.')); return; }
  const vorspann = () => {
    lauf++; try { stopp?.(); } catch { /* egal */ } stopp = null; feierHalt(false);
    const best = store.spiel(`${p.name}:${scope}`);
    const wahl = h('select', { class: 'eingabe', id: 'scope', onchange: (e) => { scope = e.target.value; vorspann(); } }, scopes.map(([v, t]) => h('option', { value: v, selected: v === scope }, t)));
    clear(buehne).append(h('div', { class: 'karte-box regeln' }, h('label', { for: 'scope' }, h('strong', {}, 'Wortschatz aus: ')), wahl, h('h2', {}, 'So geht das Spiel'), h('ul', {}, mod.regeln.map((r) => h('li', {}, r))),
      best ? h('p', { class: 'bestanden' }, `🏅 Bestleistung: ${best.text || best.punkte + ' Punkte'}`) : null,
      btn('▶ Spiel starten', los, 'gross')));
  };
  // Jeder Start hat eine Nummer: Doppelklick oder Verlassen während des Ladens startet nichts zweimal
  const los = async () => {
    const nr = ++lauf; try { stopp?.(); } catch { /* egal */ } stopp = null;
    clear(buehne).append(h('div', { class: 'spiel-laden', role: 'status' }, h('span', { class: 'spiel-laden-bild', 'aria-hidden': 'true' }, meta[1]), h('p', {}, 'Spiel wird geladen …')));
    let daten;
    try { daten = await ladeScope(scope); } catch (e) {
      console.warn(e); if (nr !== lauf) return;
      clear(buehne).append(h('div', { class: 'karte-box', role: 'alert' }, h('p', {}, 'Der Wortschatz konnte nicht geladen werden. Prüfe deine Internetverbindung und versuch es noch einmal.'), h('div', { class: 'knopfreihe' }, btn('Noch einmal', los), btn('Andere Auswahl', vorspann, 'sek')))); return;
    }
    if (nr !== lauf || !buehne.isConnected) return;
    clear(buehne); feierHalt(true); const key = `${p.name}:${scope}`;
    stopp = mod.start(buehne, { ...daten, scope, key, vorher: store.spiel(key)?.text, neu: los, auswahl: vorspann }) || null;
    if (!buehne.querySelector('button')) { feierHalt(false); buehne.append(h('div', { class: 'knopfreihe' }, btn('Andere Auswahl', vorspann, 'sek'))); }
    if (matchMedia('(max-width: 1199px)').matches) buehne.scrollIntoView({ block: 'start' }); // Handy und Tablet: Spielfeld ganz sichtbar
  };
  vorspann();
  return () => { lauf++; try { stopp?.(); } catch { /* egal */ } feierHalt(false); };
}

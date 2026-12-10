// Spiele-Zentrale: Auswahl "Lektion X" oder "ganzes Niveau", Regeln vor dem Start, Bestwerte.
import { h, clear, btn } from '../ui.js';
import { store } from '../storage.js';
import { ladeIndex, ladeScope } from '../content.js';
import { SPIELE } from '../views/home.js';
import { hive } from './hive.js';
import { artikel } from './artikel.js';
import { falling } from './falling.js';
import { connect } from './connect.js';
import { stack } from './stack.js';
import { memory } from './memory.js';
import { wisch } from './wisch.js';
import { rennen } from './rennen.js';
import { seitenKopf } from '../titelbilder.js';

const MODULE = { hive, artikel, falling, connect, stack, memory, wisch, rennen };

export async function spiele(seite) {
  seite.append(seitenKopf('spiele', h('h1', {}, '🎮 Lernspiele'), h('p', {}, 'Acht Spiele mit dem Wortschatz deiner Lektionen. Wähle im Spiel eine Lektion oder das ganze Niveau.')),
    h('div', { class: 'gitter' }, SPIELE.map(([k, icon, name, text]) => h('a', { class: 'kachel spiel-' + k, href: `#/spiel/${k}` }, h('span', { class: 'icon', 'aria-hidden': 'true' }, icon), h('h3', {}, name), h('p', { class: 'klein' }, text)))));
}

export async function spiel(seite, p, q) {
  const idx = await ladeIndex(), mod = MODULE[p.name], meta = SPIELE.find((x) => x[0] === p.name);
  if (!mod) { seite.append(h('p', {}, 'Dieses Spiel gibt es nicht.')); return; }
  const scopes = idx.niveaus.filter((n) => n.lektionen.some((l) => l.datei)).flatMap((n) => [[n.id, `Ganzes Niveau ${n.id}`], ...n.lektionen.filter((l) => l.datei).map((l) => [l.id, `${n.id} · Lektion ${l.nummer}: ${l.titel}`])]);
  let scope = scopes.some((s) => s[0] === q.s) ? q.s : (scopes[1] || scopes[0])?.[0], stopp = null;
  const buehne = h('div', { class: 'spiel spiel-' + p.name });
  seite.append(h('nav', { class: 'kruemel' }, h('a', { href: '#/spiele' }, 'Lernspiele'), ' › ', meta[2]), h('h1', {}, `${meta[1]} ${meta[2]}`), buehne);
  if (!scopes.length) { buehne.append(h('p', { class: 'karte-box' }, 'Noch kein Wortschatz vorhanden.')); return; }
  const vorspann = () => {
    try { stopp?.(); } catch { /* egal */ } stopp = null;
    const best = store.spiel(`${p.name}:${scope}`);
    const wahl = h('select', { class: 'eingabe', id: 'scope', onchange: (e) => { scope = e.target.value; vorspann(); } }, scopes.map(([v, t]) => h('option', { value: v, selected: v === scope }, t)));
    clear(buehne).append(h('div', { class: 'karte-box regeln' }, h('label', { for: 'scope' }, h('strong', {}, 'Wortschatz aus: ')), wahl, h('h2', {}, 'So geht das Spiel'), h('ul', {}, mod.regeln.map((r) => h('li', {}, r))),
      best ? h('p', { class: 'bestanden' }, `🏅 Bestleistung: ${best.text || best.punkte + ' Punkte'}`) : null,
      btn('▶ Spiel starten', async () => {
        const daten = await ladeScope(scope);
        clear(buehne);
        stopp = mod.start(buehne, { ...daten, scope, key: `${p.name}:${scope}`, neu: vorspann }) || null;
      }, 'gross')));
  };
  vorspann();
  return () => { try { stopp?.(); } catch { /* egal */ } };
}

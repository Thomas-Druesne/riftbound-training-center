# Moteur Python : parité avec le moteur JS

Date : 2026-12-10. Phase 1 du plan `docs/refonte-python-react.md`.

## Résultat

- **10 000 parties enregistrées, 1 112 183 actions rejouées, 0 divergence** (237 s, 15 processus).
- **pytest : 109 tests passent** (`cd engine && python -m pytest`).
- Le jeu JS, le serveur et l'interface n'ont pas été modifiés.

## Ce qui a été porté

- `engine/riftbound/rules.py` : port de `rules.js` (lecture des textes de cartes). Les tables sont exportées de `rules.js`
  vers `engine/riftbound/data/rules_tables.json` par `engine/tools/export_rules.js`. Contrôle : le résultat du parseur
  Python est identique à celui du JS sur les 1 417 cartes (`tests/test_rules_parse.py`).
- `engine/riftbound/game.py` : port complet de `game.js` (reducer `apply`, effets, combat, showdown, chaîne, vue par
  joueur). `engine/riftbound/jsobj.py` reproduit les sémantiques JS utiles (objets à accès par attribut, `undefined`,
  tri stable, regex, `String()`/`Number()`).

## Méthode de parité

1. `node engine/parity/record.js --games N --workers K` joue des parties en self-play avec `ai.js` (graine par partie,
   `Math.random` remplacé par mulberry32). Mélange de niveaux IA et de parties « manuelles » (un siège joue comme un
   humain via le reducer). Pour chaque action : l'action, les tirages aléatoires consommés, l'erreur éventuelle et une
   empreinte (sha1) de l'état canonique (clés triées, `null`/`undefined` ignorés, horodatages retirés).
2. `python engine/parity/replay.py --workers 15 --diff` rejoue chaque partie dans le moteur Python avec les mêmes tirages
   et compare erreur et empreinte après chaque action. À la première divergence : partie, action et, avec `--diff`, le
   premier champ différent (via `engine/parity/dump.js`, qui rejoue la partie en JS jusqu'à cette action).
3. Contrôle du harnais : une erreur volontaire (main inversée au tour 3) est bien détectée à l'action et au champ exacts.

Les traces (25 Mo, `engine/parity/traces/`) ne sont pas versionnées ; elles se régénèrent avec `record.js`
(parties 0–199 puis `--from 200 --games 9800`).

Dernier écart corrigé : `arr.splice(i, 1)` JS ne fait rien hors limites (et décale si deux retraits touchent le même
tableau) ; les `pop(i)` Python levaient une exception (3 parties sur 10 000, Guardian Angel). Tous passent désormais
par un helper `splice` aux sémantiques JS.

## Tests portés depuis `test.js`

`tests/test_reducer.py`, `test_real_cards.py`, `test_signature_sweeps.py`, `test_legends_bf.py` : les scénarios du
reducer et des cartes réelles (sorts signature, extensions, champs de bataille, légendes, mots-clés).

Non portés (l'IA n'est pas encore en Python) : le benchmark IA contre IA, les assertions internes à `ai.js`
(`searchAttack`, `combatTrick`, `phaseMain`, `tvMain`, mulligan pro, réponses de l'IA). Quand un scénario faisait jouer
l'IA, l'action qu'elle choisit est appliquée directement.

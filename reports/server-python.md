# Phase 2 : IA heuristique et serveur en Python

Branche `claude/intelligent-bun-ef5a29`. Rien n'est fusionné dans `main`, rien n'est poussé.

## Ce qui a été fait

| Fichier | Rôle |
|---|---|
| `engine/riftbound/bot.py` | Portage de `ai.js` (niveaux du menu facile / normal / Pro Player, poids réglés de `data/ai-weights-*.json`) sur le moteur Python. |
| `engine/parity/record_bot.js` | Enregistre des parties IA contre IA avec `ai.js` : à chaque décision, l'action choisie et les tirages aléatoires. |
| `engine/parity/replay_bot.py` | Rejoue ces parties avec `bot.py` et vérifie à chaque décision que l'action est la même. |
| `engine/tests/test_bot.py` | Parties complètes IA contre IA, sémantique JS des nombres, profil « easy » absent. |
| `server/` | Serveur FastAPI qui remplace `server.js` : `python -m server` (port `PORT`, 3000 par défaut). |

### 1. L'IA (`bot.py`)

- Les niveaux du menu correspondent aux profils internes d'`ai.js` : facile = `normal`, normal = `hard`, Pro Player = `pro`. Le profil interne `easy` d'`ai.js` n'est utilisé par aucun niveau du menu : il n'est pas porté (`bot.nextP(..., 'easy', ...)` lève une erreur).
- API : `bot.next(state, seat, niveau_menu, mem)` (comme `AI.next`), `bot.forget()`, `bot.reset()`.
- La recherche Monte-Carlo du Pro est bornée en temps (`PRO_MS`, 1 200 ms par défaut, entre 8 et 48 tours) comme en JS. Pour la parité, la variable `PRO_ROUNDS` fixe le nombre de tours (et `record_bot.js` fixe celui d'`ai.js`).
- Pièges JS reproduits : `sum()` de Python 3.12 compensé (on additionne à la main), `NaN` des champs absents, ordre des clés d'objet JS, copies `structuredClone` qui gardent les références partagées, `e.n` qui vaut la chaîne `'srcMight'` (« deal damage equal to my Might ») et qui se compare comme `NaN`.

**Parité** : `node engine/parity/record_bot.js --games 2000 --workers 12 --rounds 2 --pro 0.15` puis `python engine/parity/replay_bot.py` : **2 000 parties, 220 781 décisions de l'IA (1 648 sièges facile, 1 772 normal, 580 Pro Player), 0 divergence** ; même nombre de tirages aléatoires à chaque décision, et l'état du jeu identique après chaque action. Le Pro y joue 2 tours de recherche par choix (au lieu de 8 à 48 selon le temps) pour être déterministe.

Bugs trouvés en chemin (tous dans `bot.py`) :
- `'srcMight'` comparé comme un nombre (Python levait une erreur) ;
- un sort adverse avec `max: null` et le même sans `max` comptaient comme un seul en Python, deux en JS (`JSON.stringify` garde `null`, retire `undefined`) ;
- le tri de V8 : jusqu'à 7 éléments c'est un tri par insertion binaire, pas TimSort ; quand une valeur vaut `NaN` (comparateur incohérent) l'ordre diffère. `bot.srt` reproduit V8 (vérifié sur 3 000 tableaux aléatoires de 1 à 120 éléments contre Node).

### 2. Le serveur (`server/`)

`server/app.py` reprend `server.js` route par route, dans le même ordre et avec les mêmes messages d'erreur :
`/api/cards` (avec `nt` / `ab` et les jetons synthétiques), `/api/cards/refresh` (galerie officielle, repli sur Riftcodex), `/api/info` (adresses LAN), `/api/decks` GET / POST / DELETE (contrôle `[Unique]`), `/api/room/create`, `/api/room/join` (tags, `RIFT-` accepté), `/api/room/next` (BO3, sideboard, champ de bataille déjà joué exclu, le perdant choisit qui commence), `/api/events` (SSE, clé secrète par siège, `aihand=1`, ping toutes les 20 s), `/api/report` (« Signaler un blocage » → `reports/<date>.json`), `/api/action` (siège IA refusé, en JcJ on n'annule que sa propre action, `quit` supprime la partie après 5 s), puis les fichiers de `public/`.

- IA : même table `AI_DELAY` × `AI_SPEED`, même mode auto, même `autoPass`, même repli (`aiFallback`) après une erreur de l'IA ou 7 refus de suite.
- Parties abandonnées : supprimées après 2 h sans spectateur (vérification toutes les 10 min).
- Tout tourne sur la boucle asyncio, un seul fil, comme Node : le moteur et l'IA ne sont jamais touchés par deux fils à la fois.
- En plus : `/api/ws` pousse les mêmes messages que `/api/events` sur une WebSocket (un message JSON par trame, push seul : les actions restent sur `POST /api/action`). `public/` et le client React utilisent SSE ; rien ne change pour eux.
- `STATIC_DIR=web/dist python -m server` sert le client React construit au lieu de `public/`.
- Installation : `pip install -r server/requirements.txt` (FastAPI 0.167, uvicorn 0.56 testés).

## Vérifications

- Routes comparées octet par octet avec `node server.js` lancé à côté : `/api/cards` (859 607 octets) et `/api/decks` identiques ; `/api/info` ne diffère que par le port. Écriture de `data/decks.json` : même texte que `JSON.stringify(d, null, 1)`.
- `e2e.js` contre le serveur Python (`SERVER=server/e2e-shim.js node e2e.js 6 normal`) : **6/6 parties sans blocage**. Le shim lance `python -m server --exit-on-eof` et le serveur s'arrête quand le shim est tué.
- Navigateur (port 3001, client `public/` inchangé) : partie contre Pro Player lancée, choix du champ de bataille, pair / impair, mulligan, trois tours ; l'IA joue (champion, défausse, unité). Aucune erreur serveur, aucune erreur dans la console.
- WebSocket et « Signaler un blocage » testés par script (le rapport de test a été supprimé).
- `cd engine && python -m pytest` : 113 tests passent (109 de la phase 1 + 4 de `test_bot.py`).

## Limites et risques

- **Pro plus lent en Python** : mesuré sur 2 parties Pro contre Pro (machine chargée par d'autres calculs), 1,3 s par décision en moyenne, 4,8 s au 90e centile, 9 s au maximum. Les 8 tours minimum de la recherche dépassent souvent la borne de 1,2 s. Pendant ce temps la boucle du serveur est bloquée (comme Node, mais Node est 5 à 10 fois plus rapide). Pour une partie locale, le joueur attend l'IA de toute façon ; en LAN avec plusieurs parties, une partie contre le Pro ralentit les autres. Correctif possible si besoin : calculer l'IA dans un fil séparé sur une copie de l'état.
- Le profil interne `easy` d'`ai.js` n'est pas porté (inaccessible depuis le menu).
- Les champs `undefined` de JS deviennent `null` en Python dans les messages ; le client `public/` les traite pareil (e2e et navigateur OK), mais un test `=== undefined` ajouté plus tard côté client verrait la différence.
- `jsort` du moteur (`engine/riftbound/jsobj.py`, phase 1, hors de mon périmètre) a le même écart de tri que celui corrigé dans `bot.py` : sans effet tant que le moteur ne trie pas de `NaN` (0 divergence sur 10 000 parties), mais à corriger pareil.
- `test_tideturner_and_fizz_recycles_spell` (phase 1) échoue environ 1 fois sur 12, aussi sans `test_bot.py` : test non déterministe à stabiliser.
- `/api/cards/refresh` n'a pas été appelé (il réécrit `data/cards.json`) ; le code est une transcription directe.

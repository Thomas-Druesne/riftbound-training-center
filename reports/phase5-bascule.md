# Phase 5 : bascule vers React + serveur Python, IA qui apprend jouable

Branche `claude/phase5-bascule-3f603c`, partie de `main` (fa5cb22). Rien n'est fusionné dans `main`.

## En bref

- **Une seule commande** : `npm start` construit l'interface React si besoin et lance le serveur Python sur le port 3000.
  Sous Windows, `Riftbound Training Center.exe` / `Lancer.bat` font la même chose et ouvrent le navigateur.
- **Nouveau niveau** « Confirmé (IA qui apprend) » (EN : « Skilled (learning AI) »), entre Adversaire confirmé et Pro Player.
  Il joue avec le réseau `ai/models/best.pt` de la phase 4, sur le GPU (RTX 5070, CUDA) ou à défaut sur le processeur.
- **Le serveur ne gèle plus** quand une IA réfléchit : les décisions tournent dans un thread dédié.
- Deux défauts corrigés : un blocage des e2e Python sous Windows, et un bug PvP (l'adversaire pouvait finir votre tour).

## Ce qui a changé

| Fichier | Changement |
|---|---|
| `start.js` (nouveau) | `npm start` : `npm install` + `npm run build` dans `web/` si `web/dist` manque ou est plus ancien que ses sources, puis `python -m server` avec `STATIC_DIR=web/dist`, port `PORT` (3000 par défaut). `--open` ouvre le navigateur dès que le serveur répond. `PYTHON` choisit l'interpréteur. |
| `package.json` | `start` = `node start.js` ; `start:js` = `node server.js` (ancien serveur + ancienne interface). |
| `Lancer.bat` | `npm start -- --open` au lieu de `node server.js`. Le lanceur `.exe` appelle `Lancer.bat`, il n'a pas besoin d'être recompilé. |
| `server/app.py` | Niveau `learn` ; décisions de l'IA dans un thread ; refus de `endTurn` hors de son tour en PvP. |
| `server/__main__.py` | `--exit-on-eof` sonde le pipe stdin (`PeekNamedPipe`) au lieu de le lire, sous Windows. |
| `server/requirements.txt` | `numpy` ajouté ; installation de `torch` documentée en commentaire. |
| `ai/arena.py` | `NetAgent` accepte `device` (pour le GPU). Aucun autre code de modèle. |
| `web/src/Screens.tsx`, `i18n.ts`, `style.css` | 4ᵉ carte de niveau (accent jaune vif `#ffd84a`), grille à 4 colonnes, traduction anglaise. |
| `web/src/Board.tsx` | En PvP, les boutons du bas (Fin de tour…) sont grisés pendant le tour adverse, comme pendant le tour de l'IA. |
| `server.js` | Même refus de `endTurn` hors de son tour en PvP (pour garder le même protocole). |
| `README.md` | Prérequis Python, commandes de lancement, organisation des dossiers. |

Aucun fichier JS n'a été supprimé (`game.js`, `rules.js`, `ai.js`, `server.js`, `public/` restent en place). Le logo n'a pas changé.

### Le niveau « IA qui apprend »

- Le modèle est chargé une seule fois, au premier coup d'une partie à ce niveau, dans le thread de l'IA (environ 2,4 s, la boucle du serveur continue pendant ce temps). Il tourne sur `cuda` si disponible, sinon sur `cpu`.
- Chaque décision passe par `arena.NetAgent` : la liste des actions légales (`ai/actions.py`), l'encodage (`ai/encode.py`), le réseau (`ai/model.py`), puis l'action au meilleur score.
- **Repli sur `bot.py` au niveau normal**, avec une mémoire vierge à chaque fois : quand le réseau n'a aucune action à proposer (type de demande inconnu), quand il lève une erreur, ou quand le moteur vient de refuser son action. Si `torch` ou le modèle ne se chargent pas, le niveau joue entièrement comme le niveau normal, et le serveur le signale une seule fois dans la console.
- En pratique, le réseau couvre déjà toutes les demandes du jeu : ciblage, répartition des dégâts (`assign`), mulligan, choix du champ de bataille, pair/impair, confirmations. Le repli sert de filet de sécurité.
- Temps de décision mesuré (GPU, partie complète) : 30 ms en moyenne, 2,3 s au maximum (le premier coup, qui charge le modèle).

### L'IA hors de la boucle d'événements

- `ai_tick` lance une tâche asyncio par salon (`r.timer`, annulée par `clear_timer` comme avant). La tâche regarde le coup, attend la pause d'animation, choisit à nouveau puis joue.
- Chaque réflexion tourne dans **un seul thread** (`ThreadPoolExecutor(1)`), car `bot.py` garde un état global (PLAN, caches), sur une **copie de l'état** faite dans la boucle. Le moteur n'est donc jamais lu pendant qu'il change.
- `Room.ver` augmente à chaque diffusion. Une décision calculée sur un état devenu obsolète (le joueur a agi pendant la réflexion) est jetée et recalculée.
- Mesure, avec l'IA Pro contre un joueur simulé et un minuteur de 5 ms dans la boucle : décisions jusqu'à 16,7 s, et **pire retard de la boucle de 69 ms**. Les autres requêtes et le SSE ne sont plus bloqués.

## Lancer

```
pip install -r server/requirements.txt
pip install torch --index-url https://download.pytorch.org/whl/cu128   # déjà installé sur ce PC
npm start
```

Puis ouvrir http://localhost:3000 › Jouer › Contre l'IA › « Confirmé (IA qui apprend) ».
Sous Windows : double-clic sur `Riftbound Training Center.exe`. Ancien serveur : `npm run start:js`.

Paquets vérifiés sur ce PC : fastapi 0.167, uvicorn 0.56, numpy 2.5.5, torch 2.11.0+cu128 (rien à installer).
La première exécution de `npm start` lance aussi `npm install` dans `web/` (25 paquets, environ 3 s).

## Tests

| Test | Résultat |
|---|---|
| `cd engine && python -m pytest -q` | **113 passed** |
| `node test.js` (worktree propre) | **OK** : reducer OK, hard vs easy 8-2, normal vs easy 6-3-1, self-check OK |
| e2e serveur Python, niveau normal (`SERVER=server/e2e-shim.js node e2e.js 6 normal`) | **6/6** sans blocage |
| e2e serveur Python, niveau learn (`... node e2e.js 6 learn`) | **6/6** sans blocage (0/6 avant le correctif stdin, voir plus bas) |
| e2e serveur Python, niveau learn, après le correctif PvP | **6/6** |
| e2e serveur Node (`node e2e.js 6 normal`), après le correctif PvP | **6/6** |
| e2e serveur Python, niveau Pro, seuil d'arrêt de l'e2e à 4 s | 2/6 : « blocages » qui sont en fait des réflexions du Pro de plus de 4 s (3 serveurs e2e en parallèle sur la machine) |
| même e2e niveau Pro, seuil porté à 30 s (copie locale d'`e2e.js`, fichier non modifié) | **4/4** sans blocage : le Pro est lent, mais ne bloque pas |
| IA qui apprend contre `bot.py` normal, à travers le code du serveur (40 parties, graines et decks de l'arène) | **25/40 = 62,5 %**, cohérent avec les 63,5 % de la phase 4 |
| PvP par l'API : `endTurn` du joueur inactif | 400 « Ce n'est pas votre tour. » ; le joueur actif passe bien la main |

### Test dans le navigateur (port 3001, `npm start` avec `PORT=3001`)

- Menu : 4 niveaux, « Confirmé (IA qui apprend) » entre Confirmé et Pro, accent jaune à la sélection.
- **BO3 complet contre l'IA qui apprend**, sur le serveur Python : choix du champ de bataille, dé, mulligan, tours de jeu, combats. Manche 1 perdue 0-1 (l'IA atteint 9 points), manche 2 : le champ de bataille déjà joué est grisé (« Déjà joué dans ce match »), le perdant choisit qui commence, manche perdue. Fin du match 0-2 avec l'écran « Rejouer un BO3 ».
- **Répartition des dégâts (`assign`)** : Jinx (6) attaque deux défenseurs (Ember Monk et Momentary Companion révélée depuis une carte cachée). L'écran « Répartissez 6 dégâts de combat » s'affiche avec un remplissage par défaut. Un clic change l'ordre (Companion d'abord, marquée « Détruite »). Après validation, le journal indique « Joueur 1 vise d'abord Momentary Companion » et le combat se résout comme prévu.
- **PvP** (deux onglets, tag) : création, connexion, choix des champs de bataille des deux côtés, dé, mulligan, une carte jouée par un joueur apparaît chez l'autre, fin de tour synchronisée. Un bug a été trouvé et corrigé (voir plus bas).
- Le serveur lancé par `npm start` s'arrête bien avec son parent (port 3001 libéré). Aucun serveur n'a été laissé sur le port 3000.

## Défauts trouvés et corrigés

1. **e2e Python bloqués au niveau learn (Windows).** La shim e2e lance `python -m server --exit-on-eof`. Un thread y restait bloqué sur `sys.stdin.read()`. Sous Windows, une lecture bloquante sur un pipe stdin fait geler le chargement des DLL dans un autre thread : l'import de `torch` ne finissait jamais, et l'IA ne choisissait jamais son champ de bataille. Correctif : sonder le pipe avec `PeekNamedPipe` toutes les 0,5 s, ce qui garde le même comportement (arrêt quand le parent meurt). Le chemin Linux/macOS est inchangé.
2. **PvP : l'adversaire pouvait finir votre tour.** Le moteur (JS comme Python, en mode bac à sable) n'empêche pas un joueur de faire `endTurn` pendant le tour adverse. Contre l'IA, l'interface grisait déjà les boutons. En PvP, rien ne l'empêchait. Correctif dans les deux serveurs (le moteur n'a pas changé, la parité reste intacte), et boutons grisés pendant le tour adverse dans le client React.

## Force du nouveau niveau

Chiffres de la phase 4 (`reports/ai-learning.md`), modèle `it355`, 200 parties à graines fixes contre `ai.js` :

| Adversaire | Victoires de l'IA qui apprend |
|---|---|
| Adversaire débutant (easy) | 63 % |
| Adversaire confirmé (normal) | **63,5 %** |
| Pro Player (hard) | 46,5 % |

Elo (tournoi toutes rondes, Bradley-Terry) : **1093**, contre 1008 pour le confirmé et 1107 pour le Pro.
Contrôle à travers le serveur de la phase 5 : 62,5 % contre normal sur 40 parties.
C'est bien un « joueur confirmé » solide : nettement au-dessus du niveau normal, juste en dessous du Pro, donc battable.

## Limites connues

- Le réseau est glouton (toujours le coup au meilleur score) : face à une même position, il rejoue la même chose. Il ne prévoit pas plusieurs coups à l'avance comme le Pro.
- Il joue les cartes sans cible déclarée : il choisit la cible quand le moteur la demande, à la résolution de l'effet (simplification de `ai/actions.py`, phase 4).
- Le premier coup d'une partie à ce niveau prend environ 2,5 s (chargement de `torch` et du modèle), une seule fois par lancement du serveur.
- Deux onglets du même navigateur partagent `localStorage` : un nouvel onglet reprend automatiquement la partie du premier (même comportement que l'ancienne interface). Pour jouer en PvP sur un même PC, utiliser deux navigateurs (ou une fenêtre privée).
- Après la victoire, le plateau reste jouable en bac à sable (comportement d'origine du moteur) : le score peut encore monter si on continue de jouer.
- **Le Pro Player reste lent en Python** (problème connu de la phase 2 : 1,3 s par décision en moyenne, jusqu'à 9 s). Comme dans `server.js`, chaque coup est calculé deux fois (un coup d'œil pour régler la pause d'animation, puis le choix réel après la pause), donc l'attente peut doubler. Le serveur ne gèle plus, mais le joueur attend. Piste si besoin : réutiliser le coup d'œil quand l'état n'a pas bougé pendant la pause.
- Le déploiement render.com (`render.yaml`) reste sur `node server.js` : l'offre gratuite Node n'a pas Python.
- Problèmes déjà connus et hors périmètre : `jsort` et NaN dans `jsobj.py`, `pytest` sur `ai/` (collision de `replay.py`).

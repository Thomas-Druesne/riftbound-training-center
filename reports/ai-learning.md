# IA qui apprend en jouant : phase 4 (réseau de neurones)

Branche `claude/intelligent-yalow-d68c5c`, dossier `ai/`. Le moteur utilisé est le moteur Python `engine/riftbound/`, et les adversaires de référence sont les niveaux de `ai.js` : easy, normal et hard (= Pro, poids réglés).

## Résultat principal

Objectif fixé : plus de 55 % de victoires contre le niveau « normal » sur 200 parties à graines fixes.

**Le modèle `ai/models/best.pt` (version `it355`, après 4 h 30 d'auto-jeu) gagne 63,5 % contre normal (127 sur 200).** L'objectif est atteint avec 8,5 points de marge. L'écart-type de mesure est d'environ 3,4 points sur 200 parties, donc la marge vaut environ 2,5 écarts-types.

Sur les mêmes 200 parties, le modèle fait aussi :

- contre easy : 63 % ;
- contre hard (Pro) : 46,5 %, soit presque à égalité avec l'IA la plus forte du jeu.

Ce n'est pas un écrasement. Le modèle reste battable, ce qui correspond au profil « joueur confirmé » demandé.

## Ce qui a été construit (`ai/`)

| Fichier | Rôle |
|---|---|
| `actions.py` | Liste des actions légales d'un siège (jouer, cacher, déplacer, attaquer, passer, fin de tour, réponses à chaque type de demande dont `assign`, mulligan…). Chaque action est validée sur un clone de l'état. |
| `test_actions.py` | Parties aléatoires complètes, accord validation/légalité, et couverture des choix réels de l'IA Pro (> 99,5 %). |
| `record_pro.js`, `record_batches.sh` | Copie allégée de l'enregistreur : parties Pro contre Pro avec les tirages aléatoires, rejouables à l'identique en Python. |
| `replay.py`, `encode.py`, `dataset.py` | Rejeu des parties, encodage de l'état vu par un joueur (cartes = embeddings appris + statistiques) et des actions légales, jeu de données compressé. |
| `model.py` | Transformer (d=128, 3 couches, 4 têtes) sur les cartes visibles. Il donne un score par action légale (politique) et une estimation de la probabilité de victoire (valeur). |
| `train_imitation.py` | Apprentissage par imitation de l'IA Pro, avec mesure de l'accord top-1 sur des parties tenues à l'écart. |
| `jsbridge.js`, `arena.py` | `ai.js` dans un processus Node synchronisé avec le moteur Python (empreintes d'état comparées) pour les matchs contre easy, normal et hard. |
| `selfplay.py` | PPO contre une ligue des versions passées, sur GPU. Une version n'entre dans la ligue que si elle bat la précédente (> 55 % sur 200 parties). |
| `elo.py` | Tournoi toutes rondes et classement Elo (Bradley-Terry). |
| `summary.py` | Tableaux de ce rapport à partir des journaux `ai/runs/`. |
| `test_model.py` | Un score par action légale, et le traitement par lots ne change aucun score. Contient aussi l'auto-test du calcul Elo. |

Matériel : RTX 5070 (torch 2.11 + CUDA 12.8), 16 cœurs.

## 1. Jeu de données

- **10 000 parties Pro contre Pro** ont été enregistrées (2 lots de 5000), avec 0 plantage et 9 964 parties terminées avec un gagnant.
- La réflexion de l'IA Pro a été limitée à `PRO_MS=20` au lieu de 1200 ms. Sinon il fallait environ 45 s par partie, contre 6 s.
- **755 341 décisions** ont été gardées : celles avec au moins 2 actions légales, plus 44 124 choix de cible déclarés avec une carte. La répartition est de 680 011 décisions pour l'entraînement et 75 330 pour le test (une partie sur dix).
- Les choix de l'IA Pro se retrouvent dans la liste des actions légales pour 99,983 % des décisions : il reste 147 cas sur 865 782, tous des répartitions de dégâts rares.

## 2. Imitation : accord avec l'IA Pro

L'accord top-1 sur les parties de test atteint **67,3 %** (meilleure époque : 8 sur 10). La valeur prédit le gagnant dans 73 % des cas. Un modèle plus gros (d=192, 4 couches) ne fait que 67,6 %, pour un coût double. Il n'a pas été retenu.

| époque | accord top-1 |
|---|---|
| 1 | 58,5 % |
| 4 | 65,4 % |
| 8 | 67,3 % |
| 10 | 67,2 % |

Les décisions les moins bien imitées sont les déplacements (44 %), les cartes jouées (61 %) et la fin de tour (73,5 %). C'est là que l'IA Pro utilise sa recherche en profondeur. Le choix du champ de bataille (34 %) et l'appel pair/impair (48 %) sont aléatoires dans `ai.js`, donc impossibles à imiter. Les réponses aux demandes (cibles, confirmations, mulligan…) dépassent 80 à 98 %.

Points de comparaison contre `ai.js` :

| joueur | easy | normal | hard |
|---|---|---|---|
| coups légaux au hasard (60 parties) | 2,5 % | 0 % | 0 % |
| imitation seule (200 parties fixes) | 43 % | 41 % | 34 % |

## 3. Auto-jeu (PPO + ligue)

- Le départ se fait depuis le modèle d'imitation. Chaque cycle compte 200 parties (environ 7 800 décisions), et une mise à jour PPO prend environ 30 s.
- Au total : 360 cycles, environ **72 000 parties** et 2,86 millions de décisions, en 4 h 40 de temps réel.
- Une sélection a lieu tous les 5 cycles : 14 versions sur 72 ont été gardées dans la ligue.
- Le run s'est arrêté au cycle 360 au lieu de 6 h, parce qu'un processus Node a été tué de l'extérieur pendant une évaluation. L'arène redémarre maintenant le pont et rejoue la partie dans ce cas (commit `d8d5b98`). L'évaluation du cycle 360 a été refaite ensuite sur la même version.

Évolution sur les **mêmes 200 parties** à chaque fois (donnes et sièges identiques, donc une comparaison appariée, moins bruitée) :

| cycle | heures | version | easy | normal | hard (Pro) |
|---|---|---|---|---|---|
| 0 | 0 | imitation | 43 % | 41 % | 34 % |
| 30 | 0,8 | it15 | 48 % | 45 % | 36 % |
| 60 | 1,2 | it45 | 52 % | 53 % | 37 % |
| 90 | 1,6 | it70 | 54 % | 51 % | 36 % |
| 120 | 1,9 | it120 | 54 % | 56 % | 47 % |
| 150 | 2,2 | it140 | 56 % | 54 % | 41 % |
| 180 | 2,6 | it175 | 60 % | 56 % | 42 % |
| 210 | 2,9 | it175 | 60 % | 57 % | 43 % |
| 240 | 3,2 | it175 | 59 % | 56 % | 38 % |
| 270 | 3,6 | it270 | 60 % | 60 % | 44 % |
| 300 | 3,9 | it300 | 64 % | 64 % | 45 % |
| 330 | 4,3 | it310 | 67 % | 62 % | 48 % |
| 360 | 4,7 | **it355** | 63 % | **63,5 %** | 46,5 % |

La progression est nette et régulière : +22 points contre normal et +12 contre hard par rapport à l'imitation. La courbe n'est pas encore plate.

## 4. Classement Elo

Tournoi toutes rondes : 7 joueurs, 60 parties par paire (donnes différentes de l'évaluation ci-dessus), soit 1 260 parties. La référence est ai.js easy = 1000.

| joueur | Elo |
|---|---|
| ai.js hard (Pro, 100 ms) | 1107 |
| **it355 (`best.pt`)** | **1093** |
| it175 | 1088 |
| ai.js normal | 1008 |
| ai.js easy | 1000 |
| it15 | 973 |
| imitation (v0) | 931 |

En face-à-face direct, it355 bat l'imitation 75 % du temps, it15 62 % et it175 57 %. Contre ai.js, it355 fait 67 % face à easy, 57 % face à normal et 47 % face à hard.

Avec 60 parties par paire, l'incertitude vaut environ ±40 Elo. it175 et it355 sont donc proches au classement, mais it355 gagne leur duel et fait mieux sur les 200 parties fixes. L'ordre global est clair : l'auto-jeu fait passer le réseau de 931 (sous easy) à environ 1090, entre normal et hard, très près de hard.

## Limites

- L'IA Pro du jeu de données réfléchissait 20 ms, et l'IA Pro des évaluations 100 ms. À 1200 ms (réglage du jeu), le niveau hard est plus fort que celui mesuré ici.
- Le réseau ne voit que ce qu'un joueur voit, mais il ne fait aucune recherche : il joue en un seul passage du réseau par décision.
- Pendant l'auto-jeu, un tour est coupé après 150 actions (fin de tour forcée) pour éviter les allers-retours sans fin entre deux versions gloutonnes. Cela n'arrive pas contre `ai.js`.
- Les cibles des cartes sont choisies par la demande de cible du moteur au moment où l'effet se résout, et non déclarées au moment de jouer la carte.

## Suite possible

1. **Brancher le modèle sur le serveur ou le bot** comme nouveau niveau « confirmé » : `NetAgent` dans `ai/arena.py` montre l'appel, qui prend l'état, la liste des actions légales et le choix.
2. Si le niveau doit être réglé finement, prendre une version plus ancienne de la ligue (it175 ≈ 56 % contre normal), ou jouer avec une température au lieu du coup glouton.
3. Pour aller plus haut : plus d'heures d'auto-jeu (la courbe monte encore), des parties contre `ai.js` normal et hard dans la ligue, et une petite recherche (MCTS sur information cachée) au-dessus du réseau.

## Reproduire

```
python -m pytest ai/test_actions.py ai/test_model.py
sh ai/record_batches.sh 0 1 15
python ai/dataset.py --traces ai/data/pro --out ai/data/enc --workers 15
python ai/train_imitation.py --out ai/models/imitation.pt
python ai/selfplay.py --init ai/models/imitation.pt --hours 6 --workers 13 --gate 5 --eval-every 30 --eval-games 200
python ai/arena.py --model ai/models/best.pt --level normal --games 200 --workers 13
python ai/summary.py
```

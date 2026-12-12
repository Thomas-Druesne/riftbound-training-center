# Riftbound Training Center

Simulateur local du jeu de cartes Riftbound : partie contre une IA (adversaire débutant / adversaire confirmé / Pro Player) ou contre un joueur (même PC ou réseau local), en BO1 ou en BO3 avec sideboard entre les manches (à partir de la 2ᵉ manche, le perdant de la précédente choisit qui commence). Interface en français ou en anglais (Options ⚙, avec les volumes des sons).

Niveaux de l'IA : les trois niveaux sont l'IA qui apprend (réseau de neurones, `ai/`, voir `reports/ai-learning.md`), sans aucun coup joué au hasard ; un sort qui ne changerait rien n'est jamais lancé, et les cibles des sorts sont annoncées au lancement (flèches). Le débutant est une jeune version du réseau (l'imitation de l'ancien Pro) qui choisit parmi ses 3 coups les plus plausibles. Le confirmé est le réseau entraîné avec une courte réflexion (`ai/search.py`) et un jugement un peu flou sur les choix serrés. Le Pro Player réfléchit pleinement : avant chaque vrai choix, il joue ses coups probables sur plusieurs copies de la partie où votre main est devinée, et garde le meilleur. Contre l'ancienne IA « confirmé » (`ai.js`) : débutant 30,5 %, confirmé 64,6 % ; le Pro bat l'ancien Pro (`ai.js` difficile) dans 54 % des parties. L'entraînement Pro contre Pro (`ai/expert.py`) renforce le confirmé et le Pro. Sans `torch`, les niveaux jouent avec l'IA à règles portée en Python (`engine/riftbound/bot.py`).

## Lancer

Prérequis : [Node.js](https://nodejs.org) 20 ou plus récent et Python 3.12 avec les paquets du serveur :

```
pip install -r server/requirements.txt
pip install torch --index-url https://download.pytorch.org/whl/cu128
```

(`torch` fait tourner l'IA qui apprend, utilisée par les trois niveaux ; sans carte NVIDIA, `pip install torch` suffit, le réseau tourne alors sur le processeur.)

- Windows : double-clic sur `Riftbound Training Center.exe` (ou `Lancer.bat`) : lance le serveur et ouvre le navigateur.
- Ailleurs : `npm start`, puis ouvrir http://localhost:3000 (`PORT=3001 npm start` pour un autre port).

`npm start` construit l'interface React (`web/` vers `web/dist`) si elle manque ou si ses sources ont changé, puis lance
le serveur Python (`python -m server`). L'ancien serveur Node et l'ancienne interface (`public/`) restent disponibles :
`npm run start:js`.

## En ligne (multijoueur à distance)

Le dépôt contient `render.yaml` : sur [render.com](https://render.com), New › Blueprint › ce dépôt › Apply.
Chaque `git push` sur `main` redéploie le site. Les deux joueurs ouvrent l'adresse du site ; l'un crée une partie
(Contre un joueur › Créer), l'autre la rejoint avec le tag.

Chaque joueur reçoit une clé secrète pour son siège (gardée par son navigateur) : le tag sert seulement à rejoindre.
Personne d'autre ne peut jouer à sa place ni voir sa main. Une partie déjà complète refuse un troisième joueur.
Contre un joueur, on ne peut annuler que sa propre dernière action. Après un rechargement de page ou une coupure réseau,
le jeu se reconnecte seul. L'adversaire voit « Adversaire déconnecté » puis « Adversaire reconnecté ».

Limites de l'offre gratuite : le serveur s'endort après 15 min sans visite (réveil ~1 min). Les parties en cours
et les decks créés en ligne sont perdus à chaque redéploiement ou réveil (mémoire et disque non persistants).
GitHub seul ne peut pas servir de serveur : GitHub Pages n'héberge que des pages statiques, sans partie partagée.

## Tests

```
npm test
```

Vérifie les règles du moteur et fait jouer des parties IA contre IA sur les vrais decks.

```
node stress.js [parties par deck=2] [niveau=normal] [filtre sur le nom du deck]
```

Banc d'essai joueur contre IA : un robot joue le siège humain en mode manuel (paiement, redressement, pioche et
combats à la main, cartes et cibles parfois au hasard, réponses sur la pile) contre la vraie IA, sur tous les decks.
Il signale les blocages (personne ne peut agir), les plantages et les actions refusées en boucle.

```
node e2e.js [parties=6] [niveau=normal]
```

Parties complètes à travers le vrai serveur (HTTP, SSE et tours de l'IA avec leurs pauses, accélérées), comme le
navigateur. Échoue si la partie s'arrête de bouger. À lancer après toute modification de `server.js` ou de `ai.js`.

```
node sweep.js [filtre sur le nom de la carte]
```

Balayage carte par carte : chaque carte jouable est mise en main (ressources et plateau prêts), jouée en mode auto,
et chaque choix reçoit la première réponse que l'interface permet. Les sorts [Action] / [Reaction] sont aussi lancés
pendant un affrontement. Rapport dans `sweep-report.md` : plantages, choix impossibles, pile bloquée, carte en double,
texte non compris par le moteur.

```
node replay.js reports/<fichier>.json
```

Rejoue un rapport « Signaler un blocage » (menu ⚙ pendant une partie : l'état exact est enregistré dans `reports/`).
Affiche ce que la partie attend et ce que chaque joueur peut faire.

`stress.js` accepte aussi `AUTO=1` (les deux sièges en mode auto), `DUP=1` (échoue si une carte est à deux endroits)
et `LEG=1` (compte les capacités de légendes).

`node seed-legend-decks.js` ajoute un deck de test légal pour chaque légende qui n'en a pas (`data/decks.json`).

`node import-decklists.js` reconstruit les decks : un par légende, nommé d'après la légende, au format tournoi (1 légende, 1 champion choisi, 39 cartes, 10 cartes de sideboard, 3 champs de bataille, 12 runes). Sources : les listes compétitives de `data/decklists/` ; une liste sans carte bannie est préférée, sinon les cartes bannies sont remplacées par des copies des cartes du deck principal (jamais par le sideboard).

## Organisation

| Fichier | Rôle |
|---|---|
| `start.js` | `npm start` : construit `web/dist` si besoin, lance `python -m server` |
| `server/` | Serveur Python (FastAPI), serveur par défaut ; même protocole que `server.js` |
| `engine/riftbound/` | Moteur et IA heuristique en Python (`bot.py`) |
| `web/` | Interface React (défaut) |
| `ai/` | IA qui apprend (PyTorch) : modèle `ai/models/best.pt` |
| `server.js` | Ancien serveur HTTP + SSE (Node), `npm run start:js` |
| `game.js` | Moteur de jeu (actions, pile, affrontements, combat, effets) |
| `rules.js` | Lecture des textes de cartes : mots-clés, coûts, effets (`CARD_FX` pour les cartes écrites à la main) |
| `ai.js` | IA |
| `public/` | Interface (`app.js`, `style.css`, `index.html`, `i18n.js` : traduction anglaise) |
| `data/cards.json` | Cache des cartes (rechargeable depuis l'interface) |
| `data/decks.json` | Decks |
| `assets/` | Logo, icône, source du lanceur `.exe` |

Reconstruire le lanceur (Windows, compilateur .NET Framework) :

```
C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe /nologo /target:winexe /r:System.Windows.Forms.dll /win32icon:assets\icon.ico /out:"Riftbound Training Center.exe" assets\launcher.cs
```

# Refonte : moteur et IA en Python, interface en React

Décision (10/12/2026) : tout le jeu est porté en Python (règles, serveur, IA) et l'interface est refaite en React.
L'IA actuelle (ai.js) n'est pas jetée : elle sert de professeur à la nouvelle, puis de sparring-partner pour mesurer
ses progrès.

## Pourquoi Python

Le langage n'est pas ce qui limite l'IA actuelle : c'est la méthode (règles écrites à la main + quelques poids
réglés). Python est choisi parce que tout l'écosystème d'apprentissage y est : PyTorch (entraînement sur la
RTX 5070 via CUDA), NumPy, outils de suivi d'entraînement. Le moteur en Python permet de simuler des millions de
parties sans passer par un pont JS ↔ Python.

## Architecture cible

```
engine/   paquet Python `riftbound` : état, actions, combat, effets des cartes (données de rules.js converties en JSON)
ai/       réseau de neurones, encodage de l'état, entraînement (imitation puis auto-jeu), évaluation
server/   FastAPI + WebSocket : salons, LAN, tour de l'IA, rythme d'affichage (remplace server.js)
web/      React + TypeScript (Vite) : mêmes écrans, même logo, mêmes animations fluides (remplace public/)
```

## Phases

### 1. Moteur Python, à l'identique du moteur JS
- Porter game.js et rules.js. Les tables d'effets de rules.js (FX, LEGEND_FX, BF_FX…) sont exportées en JSON
  depuis le JS, puis interprétées par Python : une seule source de vérité pour les cartes.
- **Test de parité** : enregistrer 10 000 parties jouées par le moteur JS (graine, actions), les rejouer dans le
  moteur Python et comparer l'état après chaque action. Une divergence = un bug de portage, localisé à l'action près.
- Porter test.js (≈ 1 750 lignes de scénarios) en pytest.
- Terminé quand : 100 % des parties enregistrées identiques, tous les tests passent.

### 2. Serveur Python
- FastAPI + WebSocket, mêmes messages que server.js (le client actuel peut s'y brancher pendant la transition).
- Salons, LAN, choix des decks, rythme de l'IA (AI_DELAY), bouton « Signaler un blocage ».

### 3. Interface React
- Vite + TypeScript, un composant par zone (plateau, main, champs de bataille, pile, invites de choix).
- Le rendu par état React supprime les re-rendus qui clignotent ; animations conservées (CSS existant réutilisé).
- Logo inchangé.

### 4. IA qui apprend
- **Encodage** : l'état vu par un joueur (sa main, le plateau, ce qui est public chez l'adversaire) en tenseurs ;
  chaque carte = un identifiant appris (embedding) + ses statistiques.
- **Actions** : le moteur liste les actions légales ; le réseau note chacune (politique) et estime la probabilité
  de gagner (valeur).
- **Étape A, imitation (« recompiler ce qu'elle a appris »)** : 200 000+ parties de l'IA Pro actuelle (avec les
  poids réglés chaque nuit) ; le réseau apprend à reproduire ses choix. Point de départ = au moins le niveau actuel.
- **Étape B, auto-jeu** : le réseau joue contre ses anciennes versions (PPO, puis recherche MCTS sur des
  mondes possibles pour l'information cachée). Il ne garde une nouvelle version que si elle bat la précédente.
- **Évaluation** : classement Elo contre l'IA JS (Débutant / Confirmé / Pro) et contre ses versions passées ;
  rapport chaque nuit comme aujourd'hui (reports/).
- Les guides lus sur le web restent utiles comme règles d'évaluation de départ, puis l'auto-jeu les dépasse.

### 5. Bascule
- Quand le moteur Python passe la parité et que l'IA réseau bat l'IA Pro actuelle (> 55 % sur 1 000 parties),
  le jeu démarre sur Python + React ; l'ancien code JS est retiré.

## Limites connues
- L'IA ne peut pas regarder de vidéos : elle apprend en jouant. Des parties humaines enregistrées (les tiennes,
  via l'application) pourront servir d'exemples supplémentaires à l'étape A.
- L'entraînement prend des jours de calcul GPU pour devenir fort ; les premiers gains se mesurent dès l'étape A.

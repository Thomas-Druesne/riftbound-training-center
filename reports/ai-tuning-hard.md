# Réglage de l’IA par auto-apprentissage — Adversaire confirmé (profil `hard`)

Dernière session : 2026-12-17 11:46 UTC · 723 essais · 3 adoptés · 212400 parties · 300 min max · 4 processus.
Total depuis le début : 1608200 parties.
Poids appris contre poids de départ : **50.9 %** de victoires sur 400 parties.

## Poids actuels (différents des valeurs de départ)

| Poids | Départ | Actuel |
|---|---|---|
| ev_might | 0.6 | 0.496 |
| ev_units | 0.3 | 0.48 |
| ev_ctrl | 1.5 | 1.238 |
| ev_drew | 0.8 | 0.601 |
| st_near | 2 | 0.82 |
| st_ctrl | 2.5 | 2.035 |
| st_might | 0.6 | 0.394 |
| st_hand | 0.8 | 3.204 |
| st_runes | 0.3 | 0.491 |
| uv_kw | 1.2 | 1.232 |
| uv_tank | 1 | 1.212 |
| uv_gank | 0.5 | 0.602 |
| bv_gank | 0.6 | 0.329 |
| uv_champ | 1 | 1.389 |
| uv_ready | 0.8 | 0.391 |
| uv_adv | 1.5 | 2.229 |
| marginLethal | 2.5 | 2.714 |
| remPen | 0.6 | 0.617 |
| play | 1.2 | 1.547 |
| trap | 0.5 | 0.272 |
| margin | 1.5 | 1.523 |
| ab | 0.5 | 0.527 |

## Qualité de jeu des poids actuels (toutes les parties de la session)

- Actions refusées par le moteur : 36522654 (171.95 par partie)
- Parties bloquées : 0
- Erreurs : 0

Cartes gardées en main en fin de tour alors qu’elles étaient payables (hors [Reaction]) — à vérifier à la main :

| Carte | Fins de tour payable en main | Fins de tour en main |
|---|---|---|
| Seal of Focus | 1028 | 1233 |
| Seal of Discord | 1479 | 1811 |
| Seal of Strength | 1459 | 1798 |
| Seal of Unity | 1705 | 2479 |
| Seal of Rage | 2068 | 3165 |
| Bellows Breath | 41739 | 67800 |
| Charm | 38288 | 63402 |
| Twilight Shroud | 14025 | 23953 |
| Factory Recall | 5625 | 9699 |
| Lightning Rush | 6283 | 11500 |
| Cleave | 13081 | 24972 |
| Blood Rush | 5962 | 11907 |
| Temptation | 555 | 1119 |
| Steel Paws | 4265 | 8602 |
| Improvised Projectile | 2001 | 4495 |
| Vault Breaker | 3213 | 7228 |
| Punch First | 50929 | 115869 |
| Nazuman Ntofo | 3111 | 7147 |
| Consuming Curse | 1262 | 2919 |
| Acceptable Losses | 1492 | 3535 |

Ciblages suspects (un pump sur l’ennemi, un sort nuisible sur sa propre unité) — souvent un bug de l’IA :

| Carte : ciblage | Fois |
|---|---|
| Gust : hand sur ma propre unité (en combat) | 2679 |
| Gust : hand sur ma propre unité | 1345 |
| Blastcone Fae : might sur ma propre unité | 872 |
| War Scout : pump sur une unité ennemie | 210 |
| Fight or Flight : recall sur ma propre unité | 169 |
| Fight or Flight : recall sur ma propre unité (en combat) | 136 |
| Solari Shieldbearer : stun sur ma propre unité | 133 |
| Piercing Light : dmg sur ma propre unité | 82 |
| Improvised Projectile : dmg sur ma propre unité | 38 |
| Rebuke : hand sur ma propre unité (en combat) | 21 |
| Wind and Ghosts : hand sur ma propre unité (en combat) | 1 |

## Essais de cette session

| # | Changement | Score du challenger | Résultat |
|---|---|---|---|
| 1 | st_hand 4.047 → 2.843 | 47.3 % sur 200 | rejeté |
| 2 | st_ctrl 2.035 → 1.886, st_hand 4.047 → 2.086 | 52.3 % sur 400 | rejeté |
| 3 | ev_might 0.705 → 0.594, uv_champ 1.389 → 0.955, uv_kw 0.925 → 1.406 | 49.0 % sur 200 | rejeté |
| 4 | uv_champ 1.389 → 1.048, ev_might 0.705 → 1.218 | 50.6 % sur 400 | rejeté |
| 5 | trap 0.272 → 0.18, ev_might 0.705 → 0.836, st_hand 4.047 → 3.324 | 54.2 % sur 600 | rejeté |
| 6 | bv_gank 0.599 → 0.731, uv_gank 0.602 → 0.739 | 50.8 % sur 200 | rejeté |
| 7 | st_near 0.94 → 0.786, ev_drew 0.601 → 0.837, uv_gank 0.602 → 0.459 | 50.3 % sur 200 | rejeté |
| 8 | uv_adv 2.229 → 3.044, ev_drew 0.601 → 0.312, margin 1.5 → 2.267 | 49.5 % sur 200 | rejeté |
| 9 | ev_might 0.705 → 0.996 | 52.1 % sur 400 | rejeté |
| 10 | st_near 0.94 → 0.911 | 52.6 % sur 400 | rejeté |
| 11 | st_near 0.94 → 1.391 | 51.9 % sur 400 | rejeté |
| 12 | ev_ctrl 1.238 → 1.726, margin 1.5 → 1.888, ev_units 0.48 → 0.526 | 50.3 % sur 200 | rejeté |
| 13 | uv_kw 0.925 → 1.269 | 50.5 % sur 200 | rejeté |
| 14 | remPen 0.617 → 0.589, st_hand 4.047 → 3.66, ab 0.527 → 0.629 | 47.8 % sur 200 | rejeté |
| 15 | st_might 0.394 → 0.632, ev_might 0.705 → 0.491 | 46.5 % sur 200 | rejeté |
| 16 | uv_ready 0.467 → 0.344, st_runes 0.491 → 0.441 | 49.8 % sur 400 | rejeté |
| 17 | st_might 0.394 → 0.509 | 49.5 % sur 200 | rejeté |
| 18 | margin 1.5 → 1.234 | 50.8 % sur 400 | rejeté |
| 19 | uv_adv 2.229 → 1.991, uv_ready 0.467 → 0.465 | 51.9 % sur 400 | rejeté |
| 20 | st_hand 4.047 → 4.269, ev_might 0.705 → 0.586, ab 0.527 → 0.602 | 48.3 % sur 200 | rejeté |
| 21 | uv_gank 0.602 → 0.608, uv_champ 1.389 → 1.882 | 48.1 % sur 400 | rejeté |
| 22 | ab 0.527 → 0.441 | 50.0 % sur 400 | rejeté |
| 23 | uv_tank 1.212 → 2.664, st_ctrl 2.035 → 2.531 | 51.7 % sur 600 | rejeté |
| 24 | ev_ctrl 1.238 → 1.098, st_might 0.394 → 0.414, st_runes 0.491 → 0.371 | 52.4 % sur 600 | rejeté |
| 25 | ev_ctrl 1.238 → 1.361, uv_gank 0.602 → 0.408 | 43.8 % sur 200 | rejeté |
| 26 | uv_kw 0.925 → 1.349, ev_might 0.705 → 0.501 | 52.3 % sur 400 | rejeté |
| 27 | st_runes 0.491 → 0.7, uv_ready 0.467 → 0.323 | 52.7 % sur 600 | rejeté |
| 28 | trap 0.272 → 0.256 | 50.0 % sur 200 | rejeté |
| 29 | play 1.547 → 1.836 | 49.0 % sur 400 | rejeté |
| 30 | uv_champ 1.389 → 2.113, ev_drew 0.601 → 0.684 | 51.5 % sur 400 | rejeté |
| 31 | ev_drew 0.601 → 0.784, ev_ctrl 1.238 → 1.763 | 49.3 % sur 200 | rejeté |
| 32 | ev_might 0.705 → 1.604, st_hand 4.047 → 2.189, trap 0.272 → 0.397 | 48.8 % sur 200 | rejeté |
| 33 | uv_gank 0.602 → 1.236, st_might 0.394 → 0.321 | 50.3 % sur 200 | rejeté |
| 34 | st_runes 0.491 → 0.524 | 48.9 % sur 400 | rejeté |
| 35 | ev_might 0.705 → 0.998 | 51.0 % sur 400 | rejeté |
| 36 | ev_might 0.705 → 0.626, st_near 0.94 → 1.027, ab 0.527 → 0.66 | 52.5 % sur 400 | rejeté |
| 37 | uv_adv 2.229 → 3.587, ev_units 0.48 → 0.271 | 49.8 % sur 200 | rejeté |
| 38 | ev_might 0.705 → 0.682 | 51.1 % sur 600 | rejeté |
| 39 | ab 0.527 → 1.01, st_near 0.94 → 1.707 | 51.8 % sur 400 | rejeté |
| 40 | st_ctrl 2.035 → 1.246, margin 1.5 → 0.96 | 49.0 % sur 200 | rejeté |
| 41 | st_hand 4.047 → 6.821, ab 0.527 → 0.474 | 50.3 % sur 400 | rejeté |
| 42 | st_near 0.94 → 0.817, ev_drew 0.601 → 0.692 | 53.3 % sur 600 | rejeté |
| 43 | st_hand 4.047 → 3.824 | 50.5 % sur 400 | rejeté |
| 44 | margin 1.5 → 1.719, ev_drew 0.601 → 0.627 | 50.0 % sur 200 | rejeté |
| 45 | ev_ctrl 1.238 → 1.062, uv_tank 1.212 → 0.789 | 48.3 % sur 200 | rejeté |
| 46 | uv_ready 0.467 → 0.458 | 46.5 % sur 200 | rejeté |
| 47 | uv_adv 2.229 → 2.858 | 49.8 % sur 200 | rejeté |
| 48 | bv_gank 0.599 → 0.703, st_hand 4.047 → 4.297 | 47.5 % sur 200 | rejeté |
| 49 | uv_gank 0.602 → 0.359 | 45.8 % sur 200 | rejeté |
| 50 | marginLethal 2.714 → 3.743, uv_gank 0.602 → 0.687 | 51.5 % sur 400 | rejeté |
| 51 | st_might 0.394 → 0.431, ev_ctrl 1.238 → 1.671 | 50.5 % sur 200 | rejeté |
| 52 | uv_ready 0.467 → 0.476, ev_units 0.48 → 0.528, ev_ctrl 1.238 → 1.043 | 45.0 % sur 200 | rejeté |
| 53 | st_near 0.94 → 2.033, ev_might 0.705 → 0.814, trap 0.272 → 0.385 | 50.5 % sur 200 | rejeté |
| 54 | ev_ctrl 1.238 → 1.322, uv_champ 1.389 → 1.163 | 52.5 % sur 600 | rejeté |
| 55 | st_runes 0.491 → 0.811, st_hand 4.047 → 6.688 | 50.8 % sur 200 | rejeté |
| 56 | uv_adv 2.229 → 2.229 | 50.3 % sur 400 | rejeté |
| 57 | st_hand 4.047 → 2.979, uv_champ 1.389 → 1.981 | 45.8 % sur 200 | rejeté |
| 58 | st_hand 4.047 → 8.071 | 50.5 % sur 200 | rejeté |
| 59 | st_hand 4.047 → 2.847, ev_drew 0.601 → 0.733, uv_ready 0.467 → 0.708 | 51.6 % sur 400 | rejeté |
| 60 | st_might 0.394 → 0.579, uv_adv 2.229 → 1.127 | 48.0 % sur 200 | rejeté |
| 61 | marginLethal 2.714 → 3.198, ev_drew 0.601 → 0.63 | 47.8 % sur 200 | rejeté |
| 62 | bv_gank 0.599 → 0.51, ev_might 0.705 → 0.874, st_might 0.394 → 0.379 | 47.3 % sur 200 | rejeté |
| 63 | uv_tank 1.212 → 1.556 | 51.5 % sur 400 | rejeté |
| 64 | ev_units 0.48 → 0.989 | 50.8 % sur 200 | rejeté |
| 65 | ev_ctrl 1.238 → 0.876 | 48.6 % sur 400 | rejeté |
| 66 | uv_champ 1.389 → 1.251, st_near 0.94 → 0.592, marginLethal 2.714 → 2.524 | 48.8 % sur 200 | rejeté |
| 67 | st_hand 4.047 → 2.339, st_might 0.394 → 0.338, ev_ctrl 1.238 → 0.97 | 51.9 % sur 400 | rejeté |
| 68 | uv_kw 0.925 → 0.813, uv_adv 2.229 → 2.156 | 51.0 % sur 400 | rejeté |
| 69 | marginLethal 2.714 → 2.844 | 44.3 % sur 200 | rejeté |
| 70 | ev_units 0.48 → 0.511, st_hand 4.047 → 4.008, uv_gank 0.602 → 0.494 | 45.3 % sur 200 | rejeté |
| 71 | ev_drew 0.601 → 0.492, uv_gank 0.602 → 0.461, remPen 0.617 → 0.429 | 51.6 % sur 400 | rejeté |
| 72 | ev_might 0.705 → 0.827 | 46.0 % sur 200 | rejeté |
| 73 | uv_gank 0.602 → 0.514, st_runes 0.491 → 0.364, ev_drew 0.601 → 0.519 | 47.5 % sur 200 | rejeté |
| 74 | ev_might 0.705 → 0.697 | 51.4 % sur 400 | rejeté |
| 75 | ev_drew 0.601 → 1.503, ev_ctrl 1.238 → 1.353, uv_kw 0.925 → 1.243 | 48.8 % sur 400 | rejeté |
| 76 | ev_units 0.48 → 0.435 | 51.8 % sur 600 | rejeté |
| 77 | ev_might 0.705 → 0.93 | 53.1 % sur 600 | rejeté |
| 78 | uv_kw 0.925 → 1.085, st_might 0.394 → 0.383, st_ctrl 2.035 → 3.348 | 47.3 % sur 200 | rejeté |
| 79 | ab 0.527 → 0.592 | 48.3 % sur 200 | rejeté |
| 80 | uv_kw 0.925 → 0.648 | 49.3 % sur 200 | rejeté |
| 81 | trap 0.272 → 0.246, ev_drew 0.601 → 0.634, st_runes 0.491 → 0.353 | 50.1 % sur 400 | rejeté |
| 82 | st_runes 0.491 → 0.5, uv_ready 0.467 → 0.469 | 51.9 % sur 600 | rejeté |
| 83 | remPen 0.617 → 0.48 | 47.3 % sur 200 | rejeté |
| 84 | st_hand 4.047 → 3.783 | 50.9 % sur 400 | rejeté |
| 85 | st_runes 0.491 → 0.521 | 45.3 % sur 200 | rejeté |
| 86 | st_near 0.94 → 1.339 | 48.8 % sur 200 | rejeté |
| 87 | uv_adv 2.229 → 2.46 | 49.3 % sur 200 | rejeté |
| 88 | uv_kw 0.925 → 1.259, ev_drew 0.601 → 0.719 | 50.1 % sur 400 | rejeté |
| 89 | ev_ctrl 1.238 → 1.374 | 52.7 % sur 600 | rejeté |
| 90 | trap 0.272 → 0.314, ev_units 0.48 → 0.308, uv_kw 0.925 → 0.748 | 48.0 % sur 200 | rejeté |
| 91 | ev_might 0.705 → 0.317, uv_adv 2.229 → 2.423, st_hand 4.047 → 3.61 | 50.5 % sur 200 | rejeté |
| 92 | st_hand 4.047 → 5.726, uv_adv 2.229 → 2.09, uv_ready 0.467 → 0.31 | 50.0 % sur 200 | rejeté |
| 93 | ev_drew 0.601 → 0.458 | 49.3 % sur 400 | rejeté |
| 94 | st_ctrl 2.035 → 2.853, marginLethal 2.714 → 2.352, st_might 0.394 → 0.315 | 49.8 % sur 200 | rejeté |
| 95 | uv_champ 1.389 → 1.398, uv_adv 2.229 → 2.481, ev_ctrl 1.238 → 1.686 | 50.3 % sur 200 | rejeté |
| 96 | margin 1.5 → 1.455, st_hand 4.047 → 2.892, ab 0.527 → 0.81 | 44.8 % sur 200 | rejeté |
| 97 | ev_might 0.705 → 1.283, st_ctrl 2.035 → 1.808, ev_units 0.48 → 0.342 | 48.0 % sur 200 | rejeté |
| 98 | uv_kw 0.925 → 2.227, marginLethal 2.714 → 3.021, ab 0.527 → 0.496 | 49.5 % sur 200 | rejeté |
| 99 | uv_champ 1.389 → 0.969 | 51.3 % sur 400 | rejeté |
| 100 | play 1.547 → 1.881, st_might 0.394 → 0.297 | 47.8 % sur 200 | rejeté |
| 101 | uv_kw 0.925 → 0.88, st_ctrl 2.035 → 1.397 | 46.8 % sur 200 | rejeté |
| 102 | st_ctrl 2.035 → 2.548, remPen 0.617 → 0.436 | 49.0 % sur 200 | rejeté |
| 103 | trap 0.272 → 0.465 | 47.3 % sur 200 | rejeté |
| 104 | ev_ctrl 1.238 → 1.081, marginLethal 2.714 → 2.442, st_hand 4.047 → 5.247 | 46.8 % sur 200 | rejeté |
| 105 | ev_ctrl 1.238 → 1.656, ev_units 0.48 → 0.558, uv_champ 1.389 → 2.105 | 50.8 % sur 400 | rejeté |
| 106 | uv_gank 0.602 → 0.743, trap 0.272 → 0.17, ev_might 0.705 → 0.432 | 50.1 % sur 400 | rejeté |
| 107 | ev_units 0.48 → 0.8, trap 0.272 → 0.291 | 50.0 % sur 200 | rejeté |
| 108 | ev_ctrl 1.238 → 0.815, st_ctrl 2.035 → 1.834 | 47.8 % sur 200 | rejeté |
| 109 | play 1.547 → 1.241, ev_ctrl 1.238 → 2.522 | 51.3 % sur 600 | rejeté |
| 110 | uv_ready 0.467 → 0.46 | 52.9 % sur 400 | rejeté |
| 111 | uv_gank 0.602 → 0.623, st_hand 4.047 → 4.332 | 51.8 % sur 600 | rejeté |
| 112 | ev_drew 0.601 → 0.613, uv_adv 2.229 → 2.54 | 47.8 % sur 200 | rejeté |
| 113 | ev_drew 0.601 → 0.502, uv_kw 0.925 → 1.083, uv_gank 0.602 → 0.909 | 49.8 % sur 200 | rejeté |
| 114 | ev_drew 0.601 → 0.731 | 49.3 % sur 200 | rejeté |
| 115 | st_ctrl 2.035 → 2.046 | 49.5 % sur 400 | rejeté |
| 116 | st_ctrl 2.035 → 2.002 | 48.3 % sur 200 | rejeté |
| 117 | ev_might 0.705 → 0.759, ev_units 0.48 → 0.636 | 49.0 % sur 200 | rejeté |
| 118 | st_near 0.94 → 0.955 | 51.8 % sur 400 | rejeté |
| 119 | trap 0.272 → 0.247, uv_adv 2.229 → 2.807, bv_gank 0.599 → 0.932 | 50.1 % sur 400 | rejeté |
| 120 | uv_gank 0.602 → 0.357 | 50.0 % sur 200 | rejeté |
| 121 | st_might 0.394 → 0.381, trap 0.272 → 0.276, st_runes 0.491 → 0.469 | 50.5 % sur 200 | rejeté |
| 122 | play 1.547 → 2.05, uv_ready 0.467 → 0.396 | 49.6 % sur 400 | rejeté |
| 123 | marginLethal 2.714 → 3.396, ab 0.527 → 0.382, uv_ready 0.467 → 0.3 | 51.1 % sur 400 | rejeté |
| 124 | play 1.547 → 0.956, ab 0.527 → 0.559, st_might 0.394 → 0.603 | 48.0 % sur 200 | rejeté |
| 125 | marginLethal 2.714 → 3.49, ev_ctrl 1.238 → 1.563, trap 0.272 → 0.181 | 49.8 % sur 400 | rejeté |
| 126 | margin 1.5 → 1.058 | 54.0 % sur 600 | rejeté |
| 127 | uv_ready 0.467 → 0.367, uv_adv 2.229 → 2.002 | 44.5 % sur 200 | rejeté |
| 128 | st_might 0.394 → 0.368 | 49.8 % sur 200 | rejeté |
| 129 | uv_ready 0.467 → 0.39 | 49.6 % sur 400 | rejeté |
| 130 | ev_might 0.705 → 1.119, ab 0.527 → 0.404, bv_gank 0.599 → 0.59 | 48.3 % sur 200 | rejeté |
| 131 | ev_drew 0.601 → 0.54 | 47.8 % sur 200 | rejeté |
| 132 | ab 0.527 → 0.602 | 45.5 % sur 200 | rejeté |
| 133 | ev_units 0.48 → 0.399, margin 1.5 → 2.323, uv_ready 0.467 → 0.404 | 45.0 % sur 200 | rejeté |
| 134 | ev_units 0.48 → 0.429, remPen 0.617 → 0.632 | 52.6 % sur 400 | rejeté |
| 135 | ev_drew 0.601 → 0.905, ev_units 0.48 → 0.61 | 48.0 % sur 400 | rejeté |
| 136 | ev_ctrl 1.238 → 1.201, ev_drew 0.601 → 0.498 | 50.5 % sur 200 | rejeté |
| 137 | ev_drew 0.601 → 0.518 | 50.3 % sur 200 | rejeté |
| 138 | ev_might 0.705 → 0.833 | 50.5 % sur 200 | rejeté |
| 139 | ev_might 0.705 → 0.562, marginLethal 2.714 → 3.237, ab 0.527 → 0.404 | 50.8 % sur 200 | rejeté |
| 140 | bv_gank 0.599 → 1.121, uv_ready 0.467 → 0.621 | 48.0 % sur 200 | rejeté |
| 141 | ev_units 0.48 → 0.482, st_near 0.94 → 0.813 | 52.6 % sur 400 | rejeté |
| 142 | uv_champ 1.389 → 1.459, uv_adv 2.229 → 3.143 | 49.3 % sur 200 | rejeté |
| 143 | margin 1.5 → 1.873 | 47.5 % sur 200 | rejeté |
| 144 | st_might 0.394 → 0.325 | 50.0 % sur 400 | rejeté |
| 145 | uv_champ 1.389 → 1.057 | 49.9 % sur 400 | rejeté |
| 146 | trap 0.272 → 0.231, margin 1.5 → 1.308, marginLethal 2.714 → 4.398 | 51.1 % sur 400 | rejeté |
| 147 | uv_adv 2.229 → 1.617 | 49.3 % sur 200 | rejeté |
| 148 | uv_ready 0.467 → 0.7, trap 0.272 → 0.579 | 52.3 % sur 600 | rejeté |
| 149 | st_hand 4.047 → 2.732 | 51.4 % sur 400 | rejeté |
| 150 | uv_gank 0.602 → 0.508 | 49.0 % sur 200 | rejeté |
| 151 | uv_kw 0.925 → 0.692, uv_ready 0.467 → 0.242, margin 1.5 → 1.95 | 43.3 % sur 200 | rejeté |
| 152 | st_near 0.94 → 1.034, ev_drew 0.601 → 0.56 | 45.5 % sur 200 | rejeté |
| 153 | margin 1.5 → 2.567, ev_might 0.705 → 0.491 | 43.5 % sur 200 | rejeté |
| 154 | ev_drew 0.601 → 0.428, marginLethal 2.714 → 2.821, uv_ready 0.467 → 1.1 | 48.8 % sur 200 | rejeté |
| 155 | uv_adv 2.229 → 3.453, ab 0.527 → 0.512 | 49.6 % sur 400 | rejeté |
| 156 | st_ctrl 2.035 → 1.137, uv_tank 1.212 → 0.83 | 48.3 % sur 200 | rejeté |
| 157 | ev_ctrl 1.238 → 1.522 | 49.5 % sur 200 | rejeté |
| 158 | st_near 0.94 → 0.644 | 49.1 % sur 400 | rejeté |
| 159 | st_ctrl 2.035 → 1.885 | 50.0 % sur 200 | rejeté |
| 160 | ev_units 0.48 → 0.657, uv_tank 1.212 → 1.468, remPen 0.617 → 0.479 | 51.6 % sur 600 | rejeté |
| 161 | uv_kw 0.925 → 0.946 | 50.5 % sur 200 | rejeté |
| 162 | ev_units 0.48 → 0.685 | 50.5 % sur 200 | rejeté |
| 163 | uv_champ 1.389 → 1.579 | 49.8 % sur 200 | rejeté |
| 164 | ev_might 0.705 → 0.493, uv_gank 0.602 → 0.339 | 44.8 % sur 200 | rejeté |
| 165 | uv_kw 0.925 → 0.687 | 49.5 % sur 200 | rejeté |
| 166 | st_near 0.94 → 0.878, st_hand 4.047 → 6.259 | 47.8 % sur 200 | rejeté |
| 167 | ev_might 0.705 → 0.49, st_ctrl 2.035 → 1.819 | 49.3 % sur 400 | rejeté |
| 168 | remPen 0.617 → 0.826, uv_tank 1.212 → 0.935, trap 0.272 → 0.34 | 52.3 % sur 400 | rejeté |
| 169 | ev_might 0.705 → 0.62, ev_units 0.48 → 0.338, uv_champ 1.389 → 2.344 | 51.6 % sur 400 | rejeté |
| 170 | ev_drew 0.601 → 0.716, bv_gank 0.599 → 1.087, trap 0.272 → 0.405 | 53.1 % sur 600 | rejeté |
| 171 | st_ctrl 2.035 → 1.366 | 48.0 % sur 400 | rejeté |
| 172 | bv_gank 0.599 → 0.602 | 50.0 % sur 400 | rejeté |
| 173 | st_hand 4.047 → 3.794, st_ctrl 2.035 → 1.852 | 48.5 % sur 200 | rejeté |
| 174 | bv_gank 0.599 → 0.432, uv_ready 0.467 → 0.278, remPen 0.617 → 0.869 | 50.9 % sur 400 | rejeté |
| 175 | uv_champ 1.389 → 2.348, st_runes 0.491 → 0.349 | 47.5 % sur 200 | rejeté |
| 176 | play 1.547 → 1.902, ev_might 0.705 → 0.698 | 50.9 % sur 400 | rejeté |
| 177 | st_runes 0.491 → 0.487, st_ctrl 2.035 → 1.272, st_near 0.94 → 1.655 | 48.3 % sur 200 | rejeté |
| 178 | uv_tank 1.212 → 0.665, trap 0.272 → 0.178, st_ctrl 2.035 → 1.891 | 54.4 % sur 600 | rejeté |
| 179 | uv_ready 0.467 → 0.328 | 52.0 % sur 400 | rejeté |
| 180 | st_might 0.394 → 0.394, uv_adv 2.229 → 1.878, uv_ready 0.467 → 0.462 | 51.6 % sur 400 | rejeté |
| 181 | marginLethal 2.714 → 1.664, uv_ready 0.467 → 0.586, st_might 0.394 → 0.41 | 51.9 % sur 600 | rejeté |
| 182 | play 1.547 → 1.772 | 48.3 % sur 200 | rejeté |
| 183 | st_might 0.394 → 0.471, marginLethal 2.714 → 3.69, margin 1.5 → 1.677 | 50.9 % sur 400 | rejeté |
| 184 | ev_might 0.705 → 0.839, ev_units 0.48 → 0.346, ev_ctrl 1.238 → 0.944 | 49.5 % sur 200 | rejeté |
| 185 | remPen 0.617 → 0.47, st_runes 0.491 → 0.444, uv_ready 0.467 → 1.091 | 48.8 % sur 200 | rejeté |
| 186 | st_hand 4.047 → 4.553, st_near 0.94 → 1.038 | 50.0 % sur 200 | rejeté |
| 187 | margin 1.5 → 1.117 | 52.4 % sur 400 | rejeté |
| 188 | st_runes 0.491 → 0.634 | 50.8 % sur 200 | rejeté |
| 189 | ev_might 0.705 → 0.864, st_ctrl 2.035 → 1.577, margin 1.5 → 1.312 | 52.2 % sur 600 | rejeté |
| 190 | st_hand 4.047 → 6.413, ev_ctrl 1.238 → 1.231 | 49.3 % sur 200 | rejeté |
| 191 | ev_drew 0.601 → 0.718 | 48.0 % sur 200 | rejeté |
| 192 | marginLethal 2.714 → 2.427 | 47.8 % sur 200 | rejeté |
| 193 | st_might 0.394 → 0.478, st_near 0.94 → 0.715 | 48.5 % sur 200 | rejeté |
| 194 | ev_units 0.48 → 0.624, remPen 0.617 → 0.501 | 50.5 % sur 200 | rejeté |
| 195 | uv_adv 2.229 → 1.697, play 1.547 → 1.2 | 53.0 % sur 600 | rejeté |
| 196 | remPen 0.617 → 0.591, st_near 0.94 → 0.897 | 53.9 % sur 600 | rejeté |
| 197 | ev_drew 0.601 → 0.658, bv_gank 0.599 → 0.57 | 49.9 % sur 400 | rejeté |
| 198 | st_ctrl 2.035 → 1.544, marginLethal 2.714 → 2.899 | 46.0 % sur 200 | rejeté |
| 199 | ab 0.527 → 0.332 | 48.0 % sur 200 | rejeté |
| 200 | ev_might 0.705 → 1.2 | 54.3 % sur 600 | rejeté |
| 201 | uv_ready 0.467 → 0.429, uv_adv 2.229 → 2.679 | 44.8 % sur 200 | rejeté |
| 202 | st_near 0.94 → 0.859, ev_units 0.48 → 0.325, st_ctrl 2.035 → 2.023 | 52.5 % sur 400 | rejeté |
| 203 | ev_units 0.48 → 0.429, trap 0.272 → 0.294 | 50.3 % sur 400 | rejeté |
| 204 | uv_kw 0.925 → 0.589, uv_champ 1.389 → 1.814 | 48.5 % sur 200 | rejeté |
| 205 | uv_adv 2.229 → 2.945 | 51.0 % sur 400 | rejeté |
| 206 | st_near 0.94 → 1.354, remPen 0.617 → 1.32, uv_kw 0.925 → 1.055 | 47.8 % sur 200 | rejeté |
| 207 | play 1.547 → 0.914, st_might 0.394 → 0.419 | 49.0 % sur 200 | rejeté |
| 208 | ev_drew 0.601 → 0.405, bv_gank 0.599 → 0.501, st_ctrl 2.035 → 2.464 | 49.3 % sur 200 | rejeté |
| 209 | st_near 0.94 → 1.144, ev_drew 0.601 → 0.565, st_might 0.394 → 0.307 | 50.4 % sur 600 | rejeté |
| 210 | st_ctrl 2.035 → 2.427, ab 0.527 → 0.565 | 48.5 % sur 200 | rejeté |
| 211 | uv_gank 0.602 → 0.428, play 1.547 → 2.237 | 48.3 % sur 200 | rejeté |
| 212 | uv_gank 0.602 → 0.859, ev_might 0.705 → 0.432, ev_drew 0.601 → 0.385 | 50.5 % sur 400 | rejeté |
| 213 | st_near 0.94 → 1.042, st_hand 4.047 → 5.939 | 49.5 % sur 200 | rejeté |
| 214 | ev_might 0.705 → 0.918 | 43.5 % sur 200 | rejeté |
| 215 | uv_ready 0.467 → 0.424 | 47.0 % sur 200 | rejeté |
| 216 | st_near 0.94 → 1.142, ev_drew 0.601 → 0.64, marginLethal 2.714 → 3.372 | 49.5 % sur 200 | rejeté |
| 217 | bv_gank 0.599 → 0.703 | 50.0 % sur 200 | rejeté |
| 218 | ev_ctrl 1.238 → 0.795, uv_tank 1.212 → 1.094 | 47.8 % sur 200 | rejeté |
| 219 | st_runes 0.491 → 0.473, st_near 0.94 → 0.74 | 45.0 % sur 200 | rejeté |
| 220 | st_ctrl 2.035 → 1.753, st_near 0.94 → 0.955, ev_drew 0.601 → 0.297 | 52.1 % sur 400 | rejeté |
| 221 | ev_ctrl 1.238 → 1.552, uv_adv 2.229 → 3.721 | 48.0 % sur 200 | rejeté |
| 222 | ev_drew 0.601 → 0.651, ev_might 0.705 → 0.685, uv_ready 0.467 → 0.384 | 48.5 % sur 200 | rejeté |
| 223 | uv_tank 1.212 → 1.142, st_ctrl 2.035 → 2.077, uv_adv 2.229 → 2.336 | 47.8 % sur 200 | rejeté |
| 224 | ev_drew 0.601 → 0.805, st_hand 4.047 → 3.599 | 49.3 % sur 200 | rejeté |
| 225 | ev_units 0.48 → 0.365 | 43.3 % sur 200 | rejeté |
| 226 | st_hand 4.047 → 2.626, ev_drew 0.601 → 0.66, remPen 0.617 → 0.711 | 50.8 % sur 200 | rejeté |
| 227 | ev_units 0.48 → 0.369, ev_ctrl 1.238 → 1.463 | 48.1 % sur 400 | rejeté |
| 228 | bv_gank 0.599 → 0.99, ev_drew 0.601 → 0.73 | 49.8 % sur 200 | rejeté |
| 229 | uv_tank 1.212 → 0.924 | 47.8 % sur 200 | rejeté |
| 230 | st_runes 0.491 → 0.439, uv_gank 0.602 → 0.743, remPen 0.617 → 0.943 | 49.3 % sur 200 | rejeté |
| 231 | ev_ctrl 1.238 → 1.16, st_runes 0.491 → 0.347 | 52.5 % sur 400 | rejeté |
| 232 | ev_units 0.48 → 0.533, ev_ctrl 1.238 → 1.24, ab 0.527 → 0.278 | 48.8 % sur 200 | rejeté |
| 233 | uv_ready 0.467 → 0.352 | 48.8 % sur 200 | rejeté |
| 234 | ev_might 0.705 → 0.68, st_hand 4.047 → 5.926 | 47.4 % sur 400 | rejeté |
| 235 | st_might 0.394 → 0.196 | 48.3 % sur 200 | rejeté |
| 236 | play 1.547 → 2.424 | 47.8 % sur 200 | rejeté |
| 237 | ev_drew 0.601 → 0.621, remPen 0.617 → 0.588 | 46.8 % sur 200 | rejeté |
| 238 | uv_tank 1.212 → 1.18 | 51.8 % sur 600 | rejeté |
| 239 | ev_might 0.705 → 0.871 | 50.3 % sur 200 | rejeté |
| 240 | uv_kw 0.925 → 0.683, play 1.547 → 1.851, trap 0.272 → 0.342 | 49.5 % sur 400 | rejeté |
| 241 | ev_might 0.705 → 0.54, st_might 0.394 → 0.307, uv_kw 0.925 → 0.899 | 48.0 % sur 200 | rejeté |
| 242 | uv_adv 2.229 → 2.624, st_near 0.94 → 0.886 | 47.3 % sur 200 | rejeté |
| 243 | bv_gank 0.599 → 0.481, ev_might 0.705 → 1.439 | 51.0 % sur 400 | rejeté |
| 244 | uv_tank 1.212 → 1.75 | 49.9 % sur 400 | rejeté |
| 245 | st_might 0.394 → 0.484, ab 0.527 → 0.573 | 50.8 % sur 200 | rejeté |
| 246 | remPen 0.617 → 0.403, margin 1.5 → 2.384, uv_gank 0.602 → 0.636 | 45.3 % sur 200 | rejeté |
| 247 | uv_gank 0.602 → 0.717, uv_adv 2.229 → 1.604 | 52.6 % sur 400 | rejeté |
| 248 | trap 0.272 → 0.236, ev_drew 0.601 → 0.571, uv_tank 1.212 → 1.364 | 50.0 % sur 200 | rejeté |
| 249 | uv_champ 1.389 → 1.986, uv_tank 1.212 → 1.097, remPen 0.617 → 0.872 | 50.5 % sur 200 | rejeté |
| 250 | st_hand 4.047 → 4.129 | 49.3 % sur 200 | rejeté |
| 251 | ev_units 0.48 → 0.748, ev_ctrl 1.238 → 1.738, uv_gank 0.602 → 0.222 | 52.1 % sur 600 | rejeté |
| 252 | bv_gank 0.599 → 0.816 | 50.0 % sur 200 | rejeté |
| 253 | uv_ready 0.467 → 0.549 | 52.4 % sur 400 | rejeté |
| 254 | st_might 0.394 → 0.483, uv_champ 1.389 → 1.879 | 51.4 % sur 400 | rejeté |
| 255 | trap 0.272 → 0.18 | 48.8 % sur 200 | rejeté |
| 256 | st_might 0.394 → 0.314, remPen 0.617 → 0.743, ev_might 0.705 → 0.718 | 52.3 % sur 400 | rejeté |
| 257 | uv_ready 0.467 → 0.411, uv_tank 1.212 → 1.725, st_hand 4.047 → 3.532 | 48.1 % sur 400 | rejeté |
| 258 | ev_might 0.705 → 0.57, margin 1.5 → 1.465, uv_gank 0.602 → 0.468 | 48.8 % sur 200 | rejeté |
| 259 | uv_champ 1.389 → 1.765 | 50.1 % sur 400 | rejeté |
| 260 | ev_ctrl 1.238 → 1.899 | 48.3 % sur 200 | rejeté |
| 261 | ev_might 0.705 → 0.494, ev_ctrl 1.238 → 1.551, st_near 0.94 → 0.699 | 46.3 % sur 200 | rejeté |
| 262 | ab 0.527 → 0.564, uv_kw 0.925 → 0.835, trap 0.272 → 0.305 | 48.0 % sur 200 | rejeté |
| 263 | uv_champ 1.389 → 1.012, ev_units 0.48 → 0.73 | 50.4 % sur 400 | rejeté |
| 264 | ev_might 0.705 → 0.65, st_hand 4.047 → 3.223 | 51.3 % sur 400 | rejeté |
| 265 | st_hand 4.047 → 3.914, ev_drew 0.601 → 0.72, uv_champ 1.389 → 2.07 | 50.8 % sur 200 | rejeté |
| 266 | st_hand 4.047 → 3.842, st_runes 0.491 → 0.445 | 49.3 % sur 200 | rejeté |
| 267 | bv_gank 0.599 → 0.389, st_hand 4.047 → 2.531, marginLethal 2.714 → 6.308 | 47.5 % sur 200 | rejeté |
| 268 | ev_drew 0.601 → 0.514 | 49.3 % sur 400 | rejeté |
| 269 | st_hand 4.047 → 4.013, ev_units 0.48 → 0.677 | 48.8 % sur 200 | rejeté |
| 270 | st_ctrl 2.035 → 3.063 | 48.3 % sur 200 | rejeté |
| 271 | ev_might 0.705 → 0.975, ev_units 0.48 → 0.575, marginLethal 2.714 → 2.865 | 50.8 % sur 200 | rejeté |
| 272 | st_ctrl 2.035 → 2.444 | 46.8 % sur 200 | rejeté |
| 273 | st_runes 0.491 → 0.44, st_might 0.394 → 0.379 | 49.3 % sur 200 | rejeté |
| 274 | uv_ready 0.467 → 0.262, uv_gank 0.602 → 0.676 | 52.0 % sur 400 | rejeté |
| 275 | ev_might 0.705 → 0.913 | 46.8 % sur 200 | rejeté |
| 276 | ev_drew 0.601 → 0.491, uv_champ 1.389 → 1.651, ev_might 0.705 → 0.515 | 50.3 % sur 200 | rejeté |
| 277 | ev_drew 0.601 → 0.749 | 50.3 % sur 200 | rejeté |
| 278 | ev_units 0.48 → 0.819, ev_might 0.705 → 0.883, uv_kw 0.925 → 1.021 | 51.9 % sur 400 | rejeté |
| 279 | st_might 0.394 → 0.464 | 49.8 % sur 200 | rejeté |
| 280 | st_might 0.394 → 0.334, uv_ready 0.467 → 0.517 | 51.9 % sur 400 | rejeté |
| 281 | uv_tank 1.212 → 1.219, play 1.547 → 1.522 | 46.0 % sur 200 | rejeté |
| 282 | margin 1.5 → 2.023, marginLethal 2.714 → 2.059 | 50.5 % sur 200 | rejeté |
| 283 | ev_drew 0.601 → 0.292, ev_might 0.705 → 0.828, uv_tank 1.212 → 1.078 | 49.5 % sur 200 | rejeté |
| 284 | play 1.547 → 1.474 | 50.0 % sur 200 | rejeté |
| 285 | ev_units 0.48 → 0.683, ev_might 0.705 → 0.939 | 51.5 % sur 400 | rejeté |
| 286 | ev_might 0.705 → 1.021, st_near 0.94 → 0.699 | 45.8 % sur 200 | rejeté |
| 287 | st_might 0.394 → 0.518 | 52.5 % sur 400 | rejeté |
| 288 | uv_gank 0.602 → 0.998, uv_adv 2.229 → 1.153, marginLethal 2.714 → 2.494 | 49.5 % sur 200 | rejeté |
| 289 | uv_champ 1.389 → 2.514, margin 1.5 → 1.3, st_hand 4.047 → 6.925 | 49.8 % sur 200 | rejeté |
| 290 | st_ctrl 2.035 → 2.602, st_runes 0.491 → 0.658, st_near 0.94 → 0.794 | 44.3 % sur 200 | rejeté |
| 291 | play 1.547 → 1.308, st_near 0.94 → 0.765 | 46.3 % sur 200 | rejeté |
| 292 | ev_units 0.48 → 0.523 | 46.5 % sur 200 | rejeté |
| 293 | uv_tank 1.212 → 0.72 | 48.8 % sur 200 | rejeté |
| 294 | st_might 0.394 → 0.494, uv_kw 0.925 → 1.01 | 52.8 % sur 600 | rejeté |
| 295 | bv_gank 0.599 → 0.329, st_hand 4.047 → 3.204, st_near 0.94 → 0.82 | 54.8 % sur 600 | **adopté** |
| 296 | margin 1.5 → 1.462, uv_adv 2.229 → 2.716 | 46.9 % sur 400 | rejeté |
| 297 | ab 0.527 → 0.58, uv_ready 0.467 → 0.457, play 1.547 → 1.699 | 51.8 % sur 400 | rejeté |
| 298 | ev_might 0.705 → 0.829 | 51.9 % sur 400 | rejeté |
| 299 | st_runes 0.491 → 0.547 | 48.5 % sur 200 | rejeté |
| 300 | st_runes 0.491 → 0.469, st_might 0.394 → 0.461 | 47.5 % sur 200 | rejeté |
| 301 | margin 1.5 → 1.98, ev_might 0.705 → 0.762, bv_gank 0.329 → 0.514 | 50.1 % sur 400 | rejeté |
| 302 | uv_ready 0.467 → 0.292, margin 1.5 → 1.492, ev_might 0.705 → 0.496 | 50.3 % sur 200 | rejeté |
| 303 | trap 0.272 → 0.192 | 50.0 % sur 400 | rejeté |
| 304 | st_hand 3.204 → 1.551 | 43.8 % sur 200 | rejeté |
| 305 | st_hand 3.204 → 1.259, uv_gank 0.602 → 0.529 | 51.0 % sur 400 | rejeté |
| 306 | st_hand 3.204 → 2.953, ev_drew 0.601 → 0.772, play 1.547 → 1.206 | 48.4 % sur 400 | rejeté |
| 307 | uv_champ 1.389 → 1.339, ev_drew 0.601 → 0.326 | 52.0 % sur 400 | rejeté |
| 308 | st_ctrl 2.035 → 2.647, trap 0.272 → 0.245, remPen 0.617 → 0.59 | 47.3 % sur 200 | rejeté |
| 309 | ev_might 0.705 → 0.696 | 52.3 % sur 400 | rejeté |
| 310 | ev_drew 0.601 → 1.038 | 46.5 % sur 200 | rejeté |
| 311 | marginLethal 2.714 → 5.018, ab 0.527 → 0.467 | 48.4 % sur 400 | rejeté |
| 312 | ev_might 0.705 → 0.886 | 44.5 % sur 200 | rejeté |
| 313 | uv_champ 1.389 → 1.628, marginLethal 2.714 → 4.599 | 50.0 % sur 200 | rejeté |
| 314 | uv_tank 1.212 → 0.875, uv_ready 0.467 → 0.393 | 49.8 % sur 200 | rejeté |
| 315 | ev_drew 0.601 → 0.524, uv_adv 2.229 → 2.392 | 51.5 % sur 600 | rejeté |
| 316 | ev_units 0.48 → 0.489, uv_champ 1.389 → 1.089 | 50.0 % sur 200 | rejeté |
| 317 | uv_kw 0.925 → 0.821, st_near 0.82 → 0.598, uv_tank 1.212 → 1.774 | 49.4 % sur 400 | rejeté |
| 318 | uv_tank 1.212 → 1.337, st_might 0.394 → 0.463 | 48.8 % sur 400 | rejeté |
| 319 | ev_ctrl 1.238 → 1.912, uv_champ 1.389 → 1.316, st_near 0.82 → 1.235 | 48.8 % sur 200 | rejeté |
| 320 | ev_might 0.705 → 0.748, remPen 0.617 → 0.807, ev_units 0.48 → 0.687 | 48.8 % sur 200 | rejeté |
| 321 | uv_adv 2.229 → 1.549 | 49.5 % sur 400 | rejeté |
| 322 | marginLethal 2.714 → 3.275, uv_champ 1.389 → 1.284 | 48.5 % sur 200 | rejeté |
| 323 | ev_units 0.48 → 0.268 | 49.3 % sur 200 | rejeté |
| 324 | uv_ready 0.467 → 0.594 | 50.8 % sur 200 | rejeté |
| 325 | ev_ctrl 1.238 → 1.828 | 48.8 % sur 400 | rejeté |
| 326 | st_might 0.394 → 0.441 | 48.5 % sur 200 | rejeté |
| 327 | st_runes 0.491 → 0.378, st_hand 3.204 → 2.793, marginLethal 2.714 → 2.262 | 51.3 % sur 400 | rejeté |
| 328 | uv_tank 1.212 → 1.676, uv_ready 0.467 → 0.424, ev_might 0.705 → 0.483 | 52.0 % sur 400 | rejeté |
| 329 | ev_drew 0.601 → 0.716, uv_ready 0.467 → 0.448 | 53.5 % sur 600 | rejeté |
| 330 | ab 0.527 → 0.705, st_might 0.394 → 0.472, uv_ready 0.467 → 0.379 | 47.3 % sur 200 | rejeté |
| 331 | st_might 0.394 → 0.528, st_ctrl 2.035 → 2.213 | 46.8 % sur 200 | rejeté |
| 332 | uv_ready 0.467 → 0.495 | 52.4 % sur 600 | rejeté |
| 333 | uv_tank 1.212 → 0.667 | 52.1 % sur 400 | rejeté |
| 334 | ev_might 0.705 → 1.26 | 49.3 % sur 200 | rejeté |
| 335 | ev_ctrl 1.238 → 1.652, uv_kw 0.925 → 1.067 | 46.8 % sur 200 | rejeté |
| 336 | ev_ctrl 1.238 → 0.903, bv_gank 0.329 → 0.295 | 49.8 % sur 200 | rejeté |
| 337 | st_might 0.394 → 0.255, ev_drew 0.601 → 0.95, st_runes 0.491 → 0.487 | 50.5 % sur 400 | rejeté |
| 338 | ev_units 0.48 → 0.501, st_hand 3.204 → 4.159, bv_gank 0.329 → 0.495 | 48.5 % sur 200 | rejeté |
| 339 | st_might 0.394 → 0.409, ev_drew 0.601 → 0.755 | 47.0 % sur 200 | rejeté |
| 340 | st_runes 0.491 → 0.585, st_near 0.82 → 0.999, uv_kw 0.925 → 0.879 | 49.3 % sur 200 | rejeté |
| 341 | st_runes 0.491 → 0.483 | 49.0 % sur 400 | rejeté |
| 342 | st_runes 0.491 → 0.414, marginLethal 2.714 → 1.791, uv_ready 0.467 → 0.593 | 49.8 % sur 400 | rejeté |
| 343 | ev_might 0.705 → 1.35, ev_ctrl 1.238 → 1.146, ab 0.527 → 0.501 | 50.8 % sur 200 | rejeté |
| 344 | uv_champ 1.389 → 1.876, st_hand 3.204 → 2.859 | 48.8 % sur 200 | rejeté |
| 345 | ev_drew 0.601 → 0.781, ev_might 0.705 → 0.587 | 50.0 % sur 400 | rejeté |
| 346 | st_hand 3.204 → 2.298, st_ctrl 2.035 → 3.048 | 52.0 % sur 400 | rejeté |
| 347 | margin 1.5 → 2.278, ev_units 0.48 → 0.341, st_ctrl 2.035 → 1.627 | 47.8 % sur 200 | rejeté |
| 348 | st_hand 3.204 → 3.744 | 52.0 % sur 400 | rejeté |
| 349 | st_might 0.394 → 0.467, uv_tank 1.212 → 1.146 | 50.5 % sur 200 | rejeté |
| 350 | st_runes 0.491 → 0.832, ev_ctrl 1.238 → 2.374 | 46.3 % sur 200 | rejeté |
| 351 | uv_adv 2.229 → 1.698, trap 0.272 → 0.38, st_ctrl 2.035 → 1.146 | 48.5 % sur 200 | rejeté |
| 352 | uv_ready 0.467 → 0.62, uv_adv 2.229 → 1.412, remPen 0.617 → 0.543 | 51.5 % sur 400 | rejeté |
| 353 | uv_ready 0.467 → 0.612, ev_drew 0.601 → 0.675 | 50.0 % sur 200 | rejeté |
| 354 | ab 0.527 → 0.475 | 49.3 % sur 400 | rejeté |
| 355 | marginLethal 2.714 → 2.036, trap 0.272 → 0.305, margin 1.5 → 1.447 | 47.8 % sur 200 | rejeté |
| 356 | st_might 0.394 → 0.221, ev_might 0.705 → 0.588 | 50.5 % sur 200 | rejeté |
| 357 | st_near 0.82 → 0.886 | 51.5 % sur 400 | rejeté |
| 358 | uv_ready 0.467 → 0.312 | 48.3 % sur 200 | rejeté |
| 359 | st_hand 3.204 → 2.56, st_ctrl 2.035 → 2.283 | 50.1 % sur 400 | rejeté |
| 360 | ev_ctrl 1.238 → 1.267, ev_units 0.48 → 0.65 | 49.0 % sur 200 | rejeté |
| 361 | ev_might 0.705 → 0.7, ev_ctrl 1.238 → 1.03, uv_gank 0.602 → 0.618 | 48.8 % sur 400 | rejeté |
| 362 | ev_drew 0.601 → 0.784, ev_units 0.48 → 0.49 | 45.8 % sur 200 | rejeté |
| 363 | ev_ctrl 1.238 → 1.036 | 49.3 % sur 400 | rejeté |
| 364 | play 1.547 → 2.122, ev_might 0.705 → 0.714 | 51.6 % sur 400 | rejeté |
| 365 | uv_champ 1.389 → 1.11, ev_units 0.48 → 0.701, st_near 0.82 → 0.796 | 50.8 % sur 200 | rejeté |
| 366 | st_ctrl 2.035 → 1.675, ev_units 0.48 → 0.358, st_might 0.394 → 0.449 | 49.6 % sur 400 | rejeté |
| 367 | st_might 0.394 → 0.435, st_hand 3.204 → 3.397, uv_champ 1.389 → 1.575 | 50.6 % sur 400 | rejeté |
| 368 | ev_might 0.705 → 0.876, ev_units 0.48 → 0.358, margin 1.5 → 1.91 | 50.5 % sur 200 | rejeté |
| 369 | ev_might 0.705 → 1.793, st_might 0.394 → 0.495 | 50.6 % sur 400 | rejeté |
| 370 | st_hand 3.204 → 2.503 | 47.0 % sur 200 | rejeté |
| 371 | ev_might 0.705 → 0.403 | 50.3 % sur 200 | rejeté |
| 372 | margin 1.5 → 1.334, ab 0.527 → 0.95 | 52.3 % sur 400 | rejeté |
| 373 | ev_units 0.48 → 0.518, ab 0.527 → 0.372, ev_ctrl 1.238 → 1.99 | 50.9 % sur 400 | rejeté |
| 374 | bv_gank 0.329 → 0.729, ev_ctrl 1.238 → 0.952, trap 0.272 → 0.198 | 47.8 % sur 200 | rejeté |
| 375 | ev_drew 0.601 → 0.632, st_hand 3.204 → 4.206 | 48.0 % sur 200 | rejeté |
| 376 | remPen 0.617 → 0.685, uv_tank 1.212 → 0.925, margin 1.5 → 1.726 | 48.0 % sur 200 | rejeté |
| 377 | ev_ctrl 1.238 → 2.758 | 48.3 % sur 200 | rejeté |
| 378 | st_hand 3.204 → 4.828, ev_drew 0.601 → 0.72, st_runes 0.491 → 0.506 | 47.8 % sur 200 | rejeté |
| 379 | margin 1.5 → 1.523, ev_might 0.705 → 0.496, uv_gank 0.602 → 0.602 | 54.8 % sur 600 | **adopté** |
| 380 | st_near 0.82 → 0.916, ab 0.527 → 0.48 | 51.4 % sur 400 | rejeté |
| 381 | ab 0.527 → 0.543 | 50.0 % sur 200 | rejeté |
| 382 | ev_drew 0.601 → 0.775 | 45.8 % sur 200 | rejeté |
| 383 | st_ctrl 2.035 → 1.052, st_near 0.82 → 0.863, uv_champ 1.389 → 0.956 | 43.5 % sur 200 | rejeté |
| 384 | uv_tank 1.212 → 1.268, ev_drew 0.601 → 0.76, ev_ctrl 1.238 → 0.696 | 50.8 % sur 400 | rejeté |
| 385 | st_runes 0.491 → 0.42 | 48.5 % sur 200 | rejeté |
| 386 | trap 0.272 → 0.362 | 50.4 % sur 400 | rejeté |
| 387 | st_near 0.82 → 0.563, uv_adv 2.229 → 1.899 | 48.9 % sur 400 | rejeté |
| 388 | margin 1.523 → 1.316, remPen 0.617 → 1.017 | 47.3 % sur 200 | rejeté |
| 389 | st_runes 0.491 → 0.293, uv_adv 2.229 → 1.927, st_might 0.394 → 0.162 | 52.8 % sur 400 | rejeté |
| 390 | ab 0.527 → 0.83 | 52.8 % sur 400 | rejeté |
| 391 | ev_might 0.496 → 0.782, ab 0.527 → 0.405, ev_units 0.48 → 0.632 | 47.3 % sur 200 | rejeté |
| 392 | st_near 0.82 → 1.499, ev_units 0.48 → 0.428 | 48.3 % sur 200 | rejeté |
| 393 | st_hand 3.204 → 3.512 | 48.8 % sur 400 | rejeté |
| 394 | ev_drew 0.601 → 0.512, marginLethal 2.714 → 2.536, ev_might 0.496 → 0.467 | 49.9 % sur 400 | rejeté |
| 395 | uv_adv 2.229 → 2.127, st_hand 3.204 → 2.775 | 52.3 % sur 400 | rejeté |
| 396 | st_might 0.394 → 0.334 | 49.3 % sur 200 | rejeté |
| 397 | trap 0.272 → 0.302, st_ctrl 2.035 → 1.785 | 53.1 % sur 600 | rejeté |
| 398 | st_near 0.82 → 0.558, ev_drew 0.601 → 0.523, uv_kw 0.925 → 1.11 | 52.8 % sur 600 | rejeté |
| 399 | st_hand 3.204 → 2.569 | 50.6 % sur 400 | rejeté |
| 400 | uv_adv 2.229 → 1.593, st_might 0.394 → 0.31 | 51.4 % sur 400 | rejeté |
| 401 | marginLethal 2.714 → 3.602, margin 1.523 → 1.539, ev_ctrl 1.238 → 1.564 | 46.3 % sur 200 | rejeté |
| 402 | ev_drew 0.601 → 0.561, st_hand 3.204 → 1.89, uv_tank 1.212 → 1.596 | 48.5 % sur 200 | rejeté |
| 403 | uv_ready 0.467 → 0.432 | 50.0 % sur 200 | rejeté |
| 404 | st_might 0.394 → 0.384, ev_ctrl 1.238 → 0.763 | 44.3 % sur 200 | rejeté |
| 405 | st_runes 0.491 → 0.547, uv_champ 1.389 → 1.647 | 48.5 % sur 200 | rejeté |
| 406 | ab 0.527 → 0.216, uv_tank 1.212 → 1.182 | 48.8 % sur 200 | rejeté |
| 407 | ev_ctrl 1.238 → 1.259, ev_might 0.496 → 0.893 | 50.0 % sur 200 | rejeté |
| 408 | st_ctrl 2.035 → 1.637, uv_tank 1.212 → 1.157, marginLethal 2.714 → 2.81 | 47.8 % sur 200 | rejeté |
| 409 | play 1.547 → 1.856, st_runes 0.491 → 0.369, st_ctrl 2.035 → 1.145 | 49.8 % sur 400 | rejeté |
| 410 | uv_adv 2.229 → 3.234, st_might 0.394 → 0.315 | 50.0 % sur 200 | rejeté |
| 411 | bv_gank 0.329 → 0.227, st_hand 3.204 → 3.539, ab 0.527 → 0.576 | 52.3 % sur 600 | rejeté |
| 412 | uv_adv 2.229 → 2.021, ev_might 0.496 → 0.691 | 50.0 % sur 200 | rejeté |
| 413 | st_might 0.394 → 0.251, marginLethal 2.714 → 1.884, play 1.547 → 1.503 | 50.0 % sur 400 | rejeté |
| 414 | st_hand 3.204 → 2.062, ev_might 0.496 → 0.481, ev_units 0.48 → 0.545 | 44.5 % sur 200 | rejeté |
| 415 | play 1.547 → 1.529, uv_adv 2.229 → 3.822 | 47.5 % sur 200 | rejeté |
| 416 | st_near 0.82 → 0.534, remPen 0.617 → 1.032, ev_drew 0.601 → 0.537 | 51.9 % sur 400 | rejeté |
| 417 | ev_ctrl 1.238 → 1.343, remPen 0.617 → 1.141 | 50.3 % sur 200 | rejeté |
| 418 | ev_ctrl 1.238 → 1.163 | 47.8 % sur 200 | rejeté |
| 419 | ev_might 0.496 → 0.716 | 50.3 % sur 200 | rejeté |
| 420 | ev_might 0.496 → 0.525 | 47.8 % sur 200 | rejeté |
| 421 | ev_units 0.48 → 0.488, st_ctrl 2.035 → 2.696, st_near 0.82 → 0.658 | 47.0 % sur 200 | rejeté |
| 422 | st_hand 3.204 → 4.277, st_near 0.82 → 0.473, uv_gank 0.602 → 0.646 | 49.1 % sur 400 | rejeté |
| 423 | ev_units 0.48 → 0.36 | 49.8 % sur 200 | rejeté |
| 424 | uv_ready 0.467 → 0.631 | 50.9 % sur 400 | rejeté |
| 425 | st_runes 0.491 → 0.454, uv_kw 0.925 → 0.74 | 47.3 % sur 200 | rejeté |
| 426 | ab 0.527 → 0.469, ev_might 0.496 → 0.387, ev_units 0.48 → 0.658 | 49.0 % sur 200 | rejeté |
| 427 | ev_ctrl 1.238 → 1.522 | 46.3 % sur 200 | rejeté |
| 428 | ev_drew 0.601 → 0.633, margin 1.523 → 1.303 | 51.5 % sur 400 | rejeté |
| 429 | st_hand 3.204 → 4.468, uv_kw 0.925 → 0.759 | 50.5 % sur 200 | rejeté |
| 430 | ab 0.527 → 0.397 | 49.8 % sur 200 | rejeté |
| 431 | st_might 0.394 → 0.455, margin 1.523 → 1.491 | 47.8 % sur 200 | rejeté |
| 432 | st_might 0.394 → 0.494 | 48.0 % sur 200 | rejeté |
| 433 | trap 0.272 → 0.357, bv_gank 0.329 → 0.258, ev_drew 0.601 → 0.412 | 48.8 % sur 200 | rejeté |
| 434 | trap 0.272 → 0.203 | 51.3 % sur 400 | rejeté |
| 435 | st_might 0.394 → 0.315 | 52.8 % sur 400 | rejeté |
| 436 | st_might 0.394 → 0.484, ev_might 0.496 → 0.327 | 45.5 % sur 200 | rejeté |
| 437 | ev_might 0.496 → 0.718, trap 0.272 → 0.311 | 43.5 % sur 200 | rejeté |
| 438 | remPen 0.617 → 0.691, margin 1.523 → 1.645 | 50.3 % sur 200 | rejeté |
| 439 | uv_adv 2.229 → 1.693, uv_tank 1.212 → 1.151 | 50.8 % sur 400 | rejeté |
| 440 | st_hand 3.204 → 2.789 | 51.2 % sur 600 | rejeté |
| 441 | ev_might 0.496 → 0.458, ev_ctrl 1.238 → 1.337 | 50.3 % sur 400 | rejeté |
| 442 | trap 0.272 → 0.342, ab 0.527 → 0.711 | 51.4 % sur 400 | rejeté |
| 443 | ev_might 0.496 → 0.278, play 1.547 → 2.958 | 51.5 % sur 400 | rejeté |
| 444 | ev_drew 0.601 → 0.409 | 50.0 % sur 200 | rejeté |
| 445 | play 1.547 → 1.473, margin 1.523 → 2.126, bv_gank 0.329 → 0.217 | 46.5 % sur 200 | rejeté |
| 446 | marginLethal 2.714 → 2.126, ev_might 0.496 → 0.316, uv_adv 2.229 → 3.701 | 47.5 % sur 400 | rejeté |
| 447 | st_ctrl 2.035 → 1.174 | 43.0 % sur 200 | rejeté |
| 448 | st_hand 3.204 → 2.32 | 50.0 % sur 200 | rejeté |
| 449 | ev_drew 0.601 → 0.896 | 53.3 % sur 600 | rejeté |
| 450 | ev_units 0.48 → 0.482 | 48.5 % sur 200 | rejeté |
| 451 | st_ctrl 2.035 → 1.568 | 50.5 % sur 200 | rejeté |
| 452 | ev_might 0.496 → 0.437, ev_units 0.48 → 0.531 | 48.5 % sur 200 | rejeté |
| 453 | uv_tank 1.212 → 0.688, marginLethal 2.714 → 2.278 | 49.5 % sur 400 | rejeté |
| 454 | ev_might 0.496 → 0.535, uv_adv 2.229 → 2.799 | 50.0 % sur 200 | rejeté |
| 455 | ev_drew 0.601 → 0.822, st_near 0.82 → 1.204 | 50.5 % sur 200 | rejeté |
| 456 | uv_adv 2.229 → 2.359, st_hand 3.204 → 2.146 | 52.9 % sur 400 | rejeté |
| 457 | uv_adv 2.229 → 3.34, bv_gank 0.329 → 0.381, ev_might 0.496 → 0.368 | 50.5 % sur 200 | rejeté |
| 458 | ev_might 0.496 → 0.446, st_might 0.394 → 0.494 | 51.1 % sur 400 | rejeté |
| 459 | ev_drew 0.601 → 0.705, st_near 0.82 → 0.887 | 50.0 % sur 400 | rejeté |
| 460 | ev_ctrl 1.238 → 0.566, st_might 0.394 → 0.768 | 48.8 % sur 200 | rejeté |
| 461 | st_hand 3.204 → 4.302, st_near 0.82 → 0.899 | 49.9 % sur 400 | rejeté |
| 462 | uv_ready 0.467 → 0.4 | 50.5 % sur 200 | rejeté |
| 463 | ev_ctrl 1.238 → 1.88, uv_champ 1.389 → 1.05 | 52.3 % sur 400 | rejeté |
| 464 | margin 1.523 → 1.273, st_hand 3.204 → 1.872, st_might 0.394 → 0.428 | 52.4 % sur 400 | rejeté |
| 465 | st_near 0.82 → 0.595, uv_adv 2.229 → 1.921 | 50.3 % sur 200 | rejeté |
| 466 | st_near 0.82 → 0.627, uv_ready 0.467 → 0.488 | 52.8 % sur 400 | rejeté |
| 467 | uv_gank 0.602 → 0.698, st_hand 3.204 → 2.675, uv_adv 2.229 → 2.411 | 50.5 % sur 200 | rejeté |
| 468 | ev_might 0.496 → 0.446 | 49.5 % sur 200 | rejeté |
| 469 | st_runes 0.491 → 0.705, st_might 0.394 → 0.234, ev_ctrl 1.238 → 0.752 | 52.9 % sur 400 | rejeté |
| 470 | uv_kw 0.925 → 0.977, marginLethal 2.714 → 2.428, st_ctrl 2.035 → 1.85 | 50.5 % sur 200 | rejeté |
| 471 | uv_kw 0.925 → 1.055, ev_drew 0.601 → 0.661, st_might 0.394 → 0.175 | 47.8 % sur 200 | rejeté |
| 472 | ev_might 0.496 → 0.218 | 48.5 % sur 400 | rejeté |
| 473 | remPen 0.617 → 0.769 | 50.3 % sur 200 | rejeté |
| 474 | ev_might 0.496 → 0.701, ev_units 0.48 → 0.417 | 49.8 % sur 200 | rejeté |
| 475 | bv_gank 0.329 → 0.213, trap 0.272 → 0.277 | 51.0 % sur 400 | rejeté |
| 476 | ab 0.527 → 1.071, bv_gank 0.329 → 0.403, st_ctrl 2.035 → 2.321 | 50.5 % sur 400 | rejeté |
| 477 | ev_might 0.496 → 0.29 | 46.8 % sur 200 | rejeté |
| 478 | uv_adv 2.229 → 1.472, ev_ctrl 1.238 → 1.054, st_ctrl 2.035 → 1.945 | 50.5 % sur 200 | rejeté |
| 479 | remPen 0.617 → 0.642, st_near 0.82 → 1.064, uv_tank 1.212 → 1.427 | 45.5 % sur 200 | rejeté |
| 480 | margin 1.523 → 2.273 | 52.0 % sur 400 | rejeté |
| 481 | ev_might 0.496 → 0.397, st_runes 0.491 → 0.359, remPen 0.617 → 0.441 | 51.8 % sur 400 | rejeté |
| 482 | st_hand 3.204 → 2.784, uv_kw 0.925 → 1.17, uv_adv 2.229 → 1.53 | 46.5 % sur 200 | rejeté |
| 483 | uv_champ 1.389 → 1.044 | 54.3 % sur 600 | rejeté |
| 484 | st_ctrl 2.035 → 1.964 | 54.4 % sur 600 | rejeté |
| 485 | uv_gank 0.602 → 0.761, ev_ctrl 1.238 → 0.994, st_hand 3.204 → 2.942 | 46.8 % sur 400 | rejeté |
| 486 | uv_kw 0.925 → 0.865, play 1.547 → 1.084 | 49.8 % sur 200 | rejeté |
| 487 | uv_gank 0.602 → 0.64, uv_ready 0.467 → 0.383, margin 1.523 → 2.591 | 47.8 % sur 200 | rejeté |
| 488 | uv_champ 1.389 → 1.517 | 49.0 % sur 200 | rejeté |
| 489 | ev_units 0.48 → 0.49 | 44.3 % sur 200 | rejeté |
| 490 | ev_drew 0.601 → 0.53, bv_gank 0.329 → 0.387 | 41.3 % sur 200 | rejeté |
| 491 | ab 0.527 → 0.829 | 48.3 % sur 200 | rejeté |
| 492 | st_hand 3.204 → 3.783, ev_ctrl 1.238 → 1.415, ab 0.527 → 0.557 | 49.0 % sur 200 | rejeté |
| 493 | uv_adv 2.229 → 2.209, ev_ctrl 1.238 → 2.693 | 48.3 % sur 200 | rejeté |
| 494 | uv_champ 1.389 → 0.986 | 48.3 % sur 200 | rejeté |
| 495 | uv_ready 0.467 → 0.527, uv_gank 0.602 → 0.682 | 51.3 % sur 600 | rejeté |
| 496 | st_ctrl 2.035 → 2.165, st_near 0.82 → 0.783, play 1.547 → 1.058 | 48.3 % sur 400 | rejeté |
| 497 | ev_ctrl 1.238 → 3.18 | 50.0 % sur 200 | rejeté |
| 498 | trap 0.272 → 0.331, uv_adv 2.229 → 2.173 | 47.8 % sur 200 | rejeté |
| 499 | uv_gank 0.602 → 0.589 | 52.4 % sur 400 | rejeté |
| 500 | uv_ready 0.467 → 0.455 | 52.0 % sur 400 | rejeté |
| 501 | st_ctrl 2.035 → 2.101, ev_units 0.48 → 0.384, ab 0.527 → 0.352 | 45.8 % sur 200 | rejeté |
| 502 | margin 1.523 → 1.487, uv_adv 2.229 → 2.343 | 49.5 % sur 200 | rejeté |
| 503 | st_near 0.82 → 1.725 | 52.4 % sur 400 | rejeté |
| 504 | ev_drew 0.601 → 0.426, uv_champ 1.389 → 1.181 | 47.5 % sur 200 | rejeté |
| 505 | st_near 0.82 → 1.081 | 53.3 % sur 600 | rejeté |
| 506 | uv_gank 0.602 → 0.559 | 45.5 % sur 200 | rejeté |
| 507 | uv_adv 2.229 → 1.451, remPen 0.617 → 0.704, ev_might 0.496 → 0.361 | 50.3 % sur 200 | rejeté |
| 508 | uv_ready 0.467 → 0.365, st_ctrl 2.035 → 1.869, uv_gank 0.602 → 0.584 | 49.5 % sur 200 | rejeté |
| 509 | ev_drew 0.601 → 0.711, remPen 0.617 → 1.132 | 48.3 % sur 200 | rejeté |
| 510 | ab 0.527 → 0.526 | 49.5 % sur 200 | rejeté |
| 511 | ev_units 0.48 → 0.62, margin 1.523 → 2.109, st_might 0.394 → 0.397 | 46.5 % sur 200 | rejeté |
| 512 | st_near 0.82 → 0.988, ev_units 0.48 → 0.641 | 48.9 % sur 400 | rejeté |
| 513 | st_ctrl 2.035 → 1.853, ev_units 0.48 → 0.493, uv_champ 1.389 → 3.273 | 50.8 % sur 200 | rejeté |
| 514 | st_ctrl 2.035 → 2.181, trap 0.272 → 0.389, margin 1.523 → 1.536 | 52.8 % sur 400 | rejeté |
| 515 | ev_might 0.496 → 0.486 | 47.5 % sur 200 | rejeté |
| 516 | trap 0.272 → 0.308, bv_gank 0.329 → 0.392 | 47.8 % sur 200 | rejeté |
| 517 | ev_units 0.48 → 0.636, uv_gank 0.602 → 0.528, marginLethal 2.714 → 2.954 | 49.0 % sur 200 | rejeté |
| 518 | ev_drew 0.601 → 1.029 | 52.1 % sur 400 | rejeté |
| 519 | marginLethal 2.714 → 2.549, ev_drew 0.601 → 0.764, st_hand 3.204 → 4.17 | 48.8 % sur 200 | rejeté |
| 520 | trap 0.272 → 0.221, remPen 0.617 → 0.364, st_hand 3.204 → 3.397 | 48.8 % sur 200 | rejeté |
| 521 | ev_might 0.496 → 0.481 | 52.3 % sur 600 | rejeté |
| 522 | uv_champ 1.389 → 1.629 | 52.4 % sur 400 | rejeté |
| 523 | ev_might 0.496 → 0.305, uv_ready 0.467 → 0.536 | 49.3 % sur 400 | rejeté |
| 524 | st_hand 3.204 → 3.576 | 52.9 % sur 400 | rejeté |
| 525 | st_runes 0.491 → 0.462 | 45.3 % sur 200 | rejeté |
| 526 | ev_might 0.496 → 0.403 | 47.3 % sur 200 | rejeté |
| 527 | st_might 0.394 → 0.501 | 52.6 % sur 600 | rejeté |
| 528 | ev_might 0.496 → 0.332 | 49.5 % sur 200 | rejeté |
| 529 | uv_adv 2.229 → 1.622, margin 1.523 → 1.361, st_runes 0.491 → 0.307 | 50.5 % sur 400 | rejeté |
| 530 | st_hand 3.204 → 5.792 | 49.0 % sur 200 | rejeté |
| 531 | st_ctrl 2.035 → 1.664, ev_ctrl 1.238 → 2.277 | 46.5 % sur 200 | rejeté |
| 532 | st_might 0.394 → 0.308, ev_ctrl 1.238 → 1.516, ev_units 0.48 → 0.457 | 50.0 % sur 200 | rejeté |
| 533 | st_ctrl 2.035 → 3.218, st_near 0.82 → 1.068, uv_kw 0.925 → 0.633 | 50.6 % sur 400 | rejeté |
| 534 | uv_adv 2.229 → 2.846, uv_tank 1.212 → 1.574 | 48.3 % sur 200 | rejeté |
| 535 | st_near 0.82 → 0.594, uv_ready 0.467 → 0.603 | 48.5 % sur 200 | rejeté |
| 536 | remPen 0.617 → 0.653, st_might 0.394 → 0.455, ev_ctrl 1.238 → 1.004 | 50.8 % sur 200 | rejeté |
| 537 | uv_champ 1.389 → 0.695, remPen 0.617 → 0.699 | 45.0 % sur 200 | rejeté |
| 538 | st_runes 0.491 → 0.548, ab 0.527 → 0.471, st_hand 3.204 → 2.625 | 48.0 % sur 200 | rejeté |
| 539 | st_runes 0.491 → 0.719, bv_gank 0.329 → 0.229 | 50.5 % sur 600 | rejeté |
| 540 | marginLethal 2.714 → 2.842, margin 1.523 → 0.976 | 48.8 % sur 200 | rejeté |
| 541 | st_ctrl 2.035 → 2.592, bv_gank 0.329 → 0.21, marginLethal 2.714 → 2.914 | 52.8 % sur 600 | rejeté |
| 542 | uv_kw 0.925 → 1.455, ev_might 0.496 → 0.387, uv_gank 0.602 → 0.541 | 48.3 % sur 200 | rejeté |
| 543 | ev_might 0.496 → 0.585, st_runes 0.491 → 0.461 | 49.0 % sur 200 | rejeté |
| 544 | ab 0.527 → 0.252, bv_gank 0.329 → 0.44 | 50.5 % sur 200 | rejeté |
| 545 | trap 0.272 → 0.229, ev_might 0.496 → 0.53, uv_ready 0.467 → 0.498 | 45.5 % sur 200 | rejeté |
| 546 | uv_gank 0.602 → 0.456, uv_kw 0.925 → 0.604, remPen 0.617 → 0.848 | 45.3 % sur 200 | rejeté |
| 547 | margin 1.523 → 1.316 | 48.0 % sur 200 | rejeté |
| 548 | uv_kw 0.925 → 1.029, uv_adv 2.229 → 1.408, st_runes 0.491 → 0.509 | 51.8 % sur 400 | rejeté |
| 549 | ab 0.527 → 0.454 | 49.0 % sur 200 | rejeté |
| 550 | ev_units 0.48 → 0.586, ev_might 0.496 → 0.505 | 52.1 % sur 600 | rejeté |
| 551 | bv_gank 0.329 → 0.441, ev_might 0.496 → 0.451 | 45.8 % sur 200 | rejeté |
| 552 | ev_drew 0.601 → 0.675, uv_kw 0.925 → 0.965 | 51.4 % sur 400 | rejeté |
| 553 | uv_ready 0.467 → 0.391, uv_kw 0.925 → 1.232 | 55.0 % sur 600 | **adopté** |
| 554 | ev_drew 0.601 → 0.597, ev_might 0.496 → 0.362 | 48.8 % sur 200 | rejeté |
| 555 | margin 1.523 → 2.403 | 46.0 % sur 200 | rejeté |
| 556 | uv_champ 1.389 → 1.511, play 1.547 → 1.256 | 47.5 % sur 200 | rejeté |
| 557 | ev_units 0.48 → 0.687 | 50.0 % sur 200 | rejeté |
| 558 | ev_might 0.496 → 0.51 | 49.3 % sur 200 | rejeté |
| 559 | remPen 0.617 → 0.911 | 49.3 % sur 200 | rejeté |
| 560 | uv_champ 1.389 → 1.11, margin 1.523 → 1.369 | 47.0 % sur 200 | rejeté |
| 561 | uv_ready 0.391 → 0.26 | 46.5 % sur 200 | rejeté |
| 562 | st_hand 3.204 → 6.505 | 49.5 % sur 200 | rejeté |
| 563 | bv_gank 0.329 → 0.336, ev_might 0.496 → 0.353 | 49.3 % sur 200 | rejeté |
| 564 | st_near 0.82 → 0.608, ev_drew 0.601 → 0.825 | 52.8 % sur 600 | rejeté |
| 565 | st_hand 3.204 → 2.779, ev_might 0.496 → 0.504, uv_gank 0.602 → 0.792 | 44.3 % sur 200 | rejeté |
| 566 | ab 0.527 → 0.552 | 52.0 % sur 400 | rejeté |
| 567 | ab 0.527 → 0.631, uv_gank 0.602 → 0.586, st_hand 3.204 → 2.747 | 51.9 % sur 400 | rejeté |
| 568 | play 1.547 → 1.593, st_ctrl 2.035 → 2.712, ev_might 0.496 → 0.759 | 46.0 % sur 200 | rejeté |
| 569 | st_hand 3.204 → 4.156, uv_ready 0.391 → 0.425, trap 0.272 → 0.326 | 50.0 % sur 200 | rejeté |
| 570 | uv_gank 0.602 → 1.128 | 48.5 % sur 200 | rejeté |
| 571 | uv_tank 1.212 → 1.659, st_hand 3.204 → 2.277 | 50.5 % sur 200 | rejeté |
| 572 | st_near 0.82 → 0.457, st_ctrl 2.035 → 1.898, st_might 0.394 → 0.376 | 52.5 % sur 600 | rejeté |
| 573 | uv_adv 2.229 → 1.398, uv_gank 0.602 → 0.697, ev_might 0.496 → 0.69 | 50.8 % sur 200 | rejeté |
| 574 | st_near 0.82 → 1.434, ev_ctrl 1.238 → 1.261, margin 1.523 → 1.268 | 52.5 % sur 400 | rejeté |
| 575 | ev_might 0.496 → 0.435, ev_units 0.48 → 0.498, uv_adv 2.229 → 3.28 | 48.3 % sur 200 | rejeté |
| 576 | st_might 0.394 → 0.256 | 51.1 % sur 400 | rejeté |
| 577 | st_hand 3.204 → 3.003 | 49.5 % sur 200 | rejeté |
| 578 | margin 1.523 → 1.089, uv_adv 2.229 → 2.37, st_hand 3.204 → 4.15 | 51.5 % sur 600 | rejeté |
| 579 | st_hand 3.204 → 2.14 | 51.6 % sur 400 | rejeté |
| 580 | ev_drew 0.601 → 0.77, ev_might 0.496 → 0.502 | 48.5 % sur 200 | rejeté |
| 581 | uv_ready 0.391 → 0.492, st_hand 3.204 → 3.971, ev_ctrl 1.238 → 2.055 | 51.1 % sur 400 | rejeté |
| 582 | play 1.547 → 1.808, st_hand 3.204 → 3.607, st_ctrl 2.035 → 2.751 | 49.5 % sur 200 | rejeté |
| 583 | ev_ctrl 1.238 → 1.016, st_might 0.394 → 0.44 | 47.0 % sur 200 | rejeté |
| 584 | st_runes 0.491 → 0.583, ev_ctrl 1.238 → 0.81 | 48.3 % sur 200 | rejeté |
| 585 | ev_might 0.496 → 0.562, play 1.547 → 0.861, ev_units 0.48 → 0.4 | 53.3 % sur 600 | rejeté |
| 586 | ev_might 0.496 → 0.345, marginLethal 2.714 → 3.034 | 49.8 % sur 200 | rejeté |
| 587 | st_near 0.82 → 0.53, ev_drew 0.601 → 0.748, remPen 0.617 → 0.538 | 46.0 % sur 200 | rejeté |
| 588 | uv_kw 1.232 → 0.912, margin 1.523 → 1.691 | 43.3 % sur 200 | rejeté |
| 589 | ev_ctrl 1.238 → 1.585, play 1.547 → 0.94 | 49.8 % sur 200 | rejeté |
| 590 | uv_champ 1.389 → 1.73, ev_might 0.496 → 0.424 | 50.1 % sur 400 | rejeté |
| 591 | uv_adv 2.229 → 2.285 | 48.3 % sur 200 | rejeté |
| 592 | ev_drew 0.601 → 0.627 | 50.8 % sur 200 | rejeté |
| 593 | ev_might 0.496 → 1.023 | 46.8 % sur 200 | rejeté |
| 594 | uv_tank 1.212 → 1.132 | 48.3 % sur 200 | rejeté |
| 595 | margin 1.523 → 1.732, trap 0.272 → 0.163 | 49.3 % sur 400 | rejeté |
| 596 | uv_adv 2.229 → 1.858, st_hand 3.204 → 3.751 | 49.9 % sur 400 | rejeté |
| 597 | st_hand 3.204 → 3.538, ev_might 0.496 → 0.403 | 48.5 % sur 400 | rejeté |
| 598 | uv_ready 0.391 → 0.415, remPen 0.617 → 0.547, uv_gank 0.602 → 0.366 | 50.4 % sur 400 | rejeté |
| 599 | st_hand 3.204 → 4.72, trap 0.272 → 0.234, ev_ctrl 1.238 → 1.533 | 51.0 % sur 400 | rejeté |
| 600 | ev_might 0.496 → 0.529 | 47.8 % sur 200 | rejeté |
| 601 | marginLethal 2.714 → 3.845, st_ctrl 2.035 → 2.872, margin 1.523 → 2.152 | 48.8 % sur 200 | rejeté |
| 602 | ev_drew 0.601 → 1.314, uv_kw 1.232 → 0.914, play 1.547 → 2.143 | 46.5 % sur 200 | rejeté |
| 603 | play 1.547 → 2.09 | 47.8 % sur 200 | rejeté |
| 604 | st_near 0.82 → 1.651 | 47.8 % sur 200 | rejeté |
| 605 | ev_drew 0.601 → 0.384, uv_champ 1.389 → 1.955, play 1.547 → 1.32 | 45.5 % sur 200 | rejeté |
| 606 | margin 1.523 → 1.828, uv_ready 0.391 → 0.347, uv_champ 1.389 → 0.984 | 51.1 % sur 400 | rejeté |
| 607 | uv_champ 1.389 → 1.278 | 47.0 % sur 200 | rejeté |
| 608 | ev_ctrl 1.238 → 2.203, uv_ready 0.391 → 0.563, uv_tank 1.212 → 1.139 | 44.3 % sur 200 | rejeté |
| 609 | play 1.547 → 0.84 | 48.8 % sur 200 | rejeté |
| 610 | st_near 0.82 → 0.719 | 50.5 % sur 400 | rejeté |
| 611 | uv_adv 2.229 → 1.327, ev_ctrl 1.238 → 1.683 | 46.3 % sur 200 | rejeté |
| 612 | play 1.547 → 1.554 | 49.0 % sur 200 | rejeté |
| 613 | uv_gank 0.602 → 0.555, uv_ready 0.391 → 0.439 | 47.8 % sur 200 | rejeté |
| 614 | uv_adv 2.229 → 2.652, ev_might 0.496 → 0.499, marginLethal 2.714 → 4.758 | 49.3 % sur 200 | rejeté |
| 615 | trap 0.272 → 0.327 | 50.3 % sur 200 | rejeté |
| 616 | play 1.547 → 2.253, ev_drew 0.601 → 0.495 | 51.8 % sur 400 | rejeté |
| 617 | st_near 0.82 → 0.946, uv_adv 2.229 → 2.228, uv_champ 1.389 → 2.21 | 48.5 % sur 200 | rejeté |
| 618 | ev_units 0.48 → 0.29 | 48.0 % sur 200 | rejeté |
| 619 | uv_champ 1.389 → 1.222 | 50.5 % sur 200 | rejeté |
| 620 | uv_champ 1.389 → 1.434, ev_drew 0.601 → 0.548 | 50.5 % sur 200 | rejeté |
| 621 | trap 0.272 → 0.249, ev_might 0.496 → 0.767, ev_units 0.48 → 0.327 | 48.8 % sur 200 | rejeté |
| 622 | ev_might 0.496 → 0.444, uv_kw 1.232 → 1.296, ev_drew 0.601 → 0.824 | 49.3 % sur 200 | rejeté |
| 623 | st_hand 3.204 → 2.722, marginLethal 2.714 → 1.992, st_runes 0.491 → 0.56 | 51.3 % sur 400 | rejeté |
| 624 | st_hand 3.204 → 2.464, uv_adv 2.229 → 1.719 | 49.0 % sur 200 | rejeté |
| 625 | st_might 0.394 → 0.418 | 48.5 % sur 200 | rejeté |
| 626 | uv_adv 2.229 → 1.986 | 47.5 % sur 200 | rejeté |
| 627 | ev_units 0.48 → 0.386, play 1.547 → 1.475 | 51.4 % sur 400 | rejeté |
| 628 | margin 1.523 → 1.345, ev_units 0.48 → 0.455, uv_kw 1.232 → 1.392 | 48.3 % sur 200 | rejeté |
| 629 | ev_units 0.48 → 0.568, st_hand 3.204 → 2.797 | 50.0 % sur 400 | rejeté |
| 630 | marginLethal 2.714 → 2.815 | 50.1 % sur 400 | rejeté |
| 631 | ev_units 0.48 → 0.66, ev_ctrl 1.238 → 1.655, play 1.547 → 1.901 | 50.5 % sur 200 | rejeté |
| 632 | trap 0.272 → 0.377, marginLethal 2.714 → 2.177, ab 0.527 → 0.397 | 44.3 % sur 200 | rejeté |
| 633 | ev_drew 0.601 → 0.645 | 52.6 % sur 400 | rejeté |
| 634 | ev_drew 0.601 → 0.916, st_runes 0.491 → 0.476, margin 1.523 → 2.2 | 46.3 % sur 200 | rejeté |
| 635 | trap 0.272 → 0.149, uv_kw 1.232 → 1.233 | 51.1 % sur 600 | rejeté |
| 636 | st_ctrl 2.035 → 1.689, ab 0.527 → 0.647, ev_might 0.496 → 0.638 | 49.8 % sur 200 | rejeté |
| 637 | ab 0.527 → 0.702, uv_adv 2.229 → 2.118 | 49.5 % sur 400 | rejeté |
| 638 | ev_drew 0.601 → 1.182 | 43.3 % sur 200 | rejeté |
| 639 | st_might 0.394 → 0.43, uv_tank 1.212 → 0.567, ev_ctrl 1.238 → 1.447 | 48.3 % sur 200 | rejeté |
| 640 | uv_champ 1.389 → 1.397 | 50.8 % sur 200 | rejeté |
| 641 | st_might 0.394 → 0.277 | 54.2 % sur 600 | rejeté |
| 642 | bv_gank 0.329 → 0.519 | 50.4 % sur 400 | rejeté |
| 643 | uv_champ 1.389 → 1.834, uv_kw 1.232 → 2.63, play 1.547 → 1.725 | 49.5 % sur 200 | rejeté |
| 644 | ev_might 0.496 → 0.33, ev_units 0.48 → 1.112 | 51.1 % sur 400 | rejeté |
| 645 | uv_adv 2.229 → 2.901, uv_gank 0.602 → 0.4, bv_gank 0.329 → 0.444 | 49.0 % sur 400 | rejeté |
| 646 | st_ctrl 2.035 → 1.578, st_near 0.82 → 0.494 | 46.5 % sur 200 | rejeté |
| 647 | ev_might 0.496 → 0.755 | 50.0 % sur 200 | rejeté |
| 648 | uv_ready 0.391 → 0.271, ev_ctrl 1.238 → 0.735 | 52.5 % sur 400 | rejeté |
| 649 | uv_gank 0.602 → 0.514, uv_kw 1.232 → 1.688, ev_units 0.48 → 1.076 | 51.9 % sur 400 | rejeté |
| 650 | ev_units 0.48 → 0.457, st_near 0.82 → 1.327 | 49.5 % sur 200 | rejeté |
| 651 | st_might 0.394 → 0.439, st_near 0.82 → 0.942 | 44.5 % sur 200 | rejeté |
| 652 | st_near 0.82 → 0.899, uv_tank 1.212 → 0.682, ab 0.527 → 0.698 | 39.0 % sur 200 | rejeté |
| 653 | uv_kw 1.232 → 0.944, uv_adv 2.229 → 2.301, bv_gank 0.329 → 0.517 | 48.5 % sur 200 | rejeté |
| 654 | st_might 0.394 → 0.43 | 45.8 % sur 200 | rejeté |
| 655 | ev_might 0.496 → 0.661, ev_ctrl 1.238 → 2.089 | 50.0 % sur 200 | rejeté |
| 656 | uv_champ 1.389 → 1.799, uv_gank 0.602 → 0.522 | 48.8 % sur 200 | rejeté |
| 657 | uv_ready 0.391 → 0.476, st_might 0.394 → 0.399, ev_units 0.48 → 0.336 | 49.3 % sur 200 | rejeté |
| 658 | uv_kw 1.232 → 1.348, ev_ctrl 1.238 → 1.171, ev_units 0.48 → 0.356 | 50.0 % sur 200 | rejeté |
| 659 | st_runes 0.491 → 0.38, st_might 0.394 → 0.225, ev_ctrl 1.238 → 0.939 | 53.7 % sur 600 | rejeté |
| 660 | st_near 0.82 → 0.714, ev_drew 0.601 → 0.794 | 47.5 % sur 200 | rejeté |
| 661 | uv_kw 1.232 → 1.092, uv_tank 1.212 → 1.908, ev_might 0.496 → 0.325 | 48.3 % sur 200 | rejeté |
| 662 | st_might 0.394 → 0.493 | 50.0 % sur 200 | rejeté |
| 663 | st_hand 3.204 → 3.002, margin 1.523 → 0.729, uv_champ 1.389 → 1.65 | 47.3 % sur 200 | rejeté |
| 664 | uv_champ 1.389 → 1.97, ev_might 0.496 → 0.648 | 47.3 % sur 200 | rejeté |
| 665 | ev_might 0.496 → 0.378, uv_adv 2.229 → 2.882, st_ctrl 2.035 → 2.414 | 47.3 % sur 200 | rejeté |
| 666 | st_might 0.394 → 0.463, uv_kw 1.232 → 1.18, bv_gank 0.329 → 0.294 | 49.3 % sur 200 | rejeté |
| 667 | marginLethal 2.714 → 2.938 | 51.3 % sur 400 | rejeté |
| 668 | uv_adv 2.229 → 2.229, uv_ready 0.391 → 0.409, ev_drew 0.601 → 0.718 | 53.8 % sur 600 | rejeté |
| 669 | bv_gank 0.329 → 0.319, st_ctrl 2.035 → 3.735 | 52.3 % sur 400 | rejeté |
| 670 | ev_might 0.496 → 0.492, st_ctrl 2.035 → 1.984, st_might 0.394 → 0.362 | 47.5 % sur 200 | rejeté |
| 671 | ev_might 0.496 → 0.528, ev_ctrl 1.238 → 1.491, trap 0.272 → 0.207 | 48.5 % sur 200 | rejeté |
| 672 | uv_gank 0.602 → 0.501, ev_might 0.496 → 0.689, st_might 0.394 → 0.307 | 46.8 % sur 200 | rejeté |
| 673 | st_ctrl 2.035 → 2.968, ev_might 0.496 → 0.576 | 48.3 % sur 200 | rejeté |
| 674 | st_might 0.394 → 0.445, uv_kw 1.232 → 1.308, ab 0.527 → 0.625 | 50.0 % sur 200 | rejeté |
| 675 | st_might 0.394 → 0.458, ab 0.527 → 0.892 | 50.5 % sur 600 | rejeté |
| 676 | play 1.547 → 1.081, st_ctrl 2.035 → 3.19 | 47.0 % sur 200 | rejeté |
| 677 | st_hand 3.204 → 2.654, st_might 0.394 → 0.496 | 52.8 % sur 400 | rejeté |
| 678 | ev_drew 0.601 → 0.519, marginLethal 2.714 → 2.422, uv_ready 0.391 → 0.396 | 47.3 % sur 200 | rejeté |
| 679 | ev_drew 0.601 → 0.479 | 48.5 % sur 200 | rejeté |
| 680 | ev_might 0.496 → 0.403, uv_champ 1.389 → 1.412, margin 1.523 → 1.225 | 50.4 % sur 400 | rejeté |
| 681 | st_runes 0.491 → 0.57, uv_tank 1.212 → 2.033, margin 1.523 → 0.864 | 51.0 % sur 400 | rejeté |
| 682 | uv_gank 0.602 → 0.674, ev_ctrl 1.238 → 0.753, ab 0.527 → 0.58 | 50.6 % sur 400 | rejeté |
| 683 | ev_drew 0.601 → 1.088 | 49.0 % sur 200 | rejeté |
| 684 | uv_ready 0.391 → 0.38 | 49.3 % sur 200 | rejeté |
| 685 | play 1.547 → 1.328, uv_kw 1.232 → 1.266 | 49.3 % sur 200 | rejeté |
| 686 | bv_gank 0.329 → 0.466 | 50.5 % sur 200 | rejeté |
| 687 | st_near 0.82 → 0.735 | 50.5 % sur 400 | rejeté |
| 688 | uv_ready 0.391 → 0.373 | 49.3 % sur 200 | rejeté |
| 689 | uv_ready 0.391 → 0.274, st_hand 3.204 → 4.118 | 50.9 % sur 400 | rejeté |
| 690 | bv_gank 0.329 → 0.318, uv_adv 2.229 → 1.947, marginLethal 2.714 → 2.663 | 50.5 % sur 400 | rejeté |
| 691 | bv_gank 0.329 → 0.486, st_near 0.82 → 1.165 | 51.6 % sur 400 | rejeté |
| 692 | ev_drew 0.601 → 0.552, ev_might 0.496 → 0.53, uv_champ 1.389 → 1.423 | 50.8 % sur 200 | rejeté |
| 693 | ev_drew 0.601 → 0.626, ev_ctrl 1.238 → 1.399 | 47.3 % sur 200 | rejeté |
| 694 | ev_might 0.496 → 0.398 | 46.5 % sur 200 | rejeté |
| 695 | uv_tank 1.212 → 1.001, uv_ready 0.391 → 0.383 | 49.5 % sur 200 | rejeté |
| 696 | uv_gank 0.602 → 0.441 | 51.4 % sur 400 | rejeté |
| 697 | ev_units 0.48 → 0.351 | 52.5 % sur 400 | rejeté |
| 698 | uv_gank 0.602 → 0.691 | 49.0 % sur 200 | rejeté |
| 699 | uv_gank 0.602 → 0.471, ab 0.527 → 0.389 | 52.9 % sur 400 | rejeté |
| 700 | uv_champ 1.389 → 1.271, bv_gank 0.329 → 0.231, uv_kw 1.232 → 1.203 | 49.8 % sur 200 | rejeté |
| 701 | st_ctrl 2.035 → 2.345, uv_adv 2.229 → 2.348 | 49.0 % sur 200 | rejeté |
| 702 | uv_adv 2.229 → 2.523, uv_champ 1.389 → 1.085 | 48.0 % sur 200 | rejeté |
| 703 | ev_ctrl 1.238 → 1.091, ab 0.527 → 0.596 | 50.8 % sur 200 | rejeté |
| 704 | margin 1.523 → 0.822 | 50.0 % sur 200 | rejeté |
| 705 | st_might 0.394 → 0.34 | 53.9 % sur 600 | rejeté |
| 706 | st_ctrl 2.035 → 2.94 | 48.5 % sur 200 | rejeté |
| 707 | st_near 0.82 → 0.369 | 45.8 % sur 200 | rejeté |
| 708 | ev_ctrl 1.238 → 1.132 | 49.8 % sur 200 | rejeté |
| 709 | play 1.547 → 1.348, ev_ctrl 1.238 → 0.936, ev_drew 0.601 → 0.624 | 52.6 % sur 400 | rejeté |
| 710 | st_might 0.394 → 0.314, st_runes 0.491 → 0.723, trap 0.272 → 0.702 | 50.8 % sur 200 | rejeté |
| 711 | st_near 0.82 → 0.97 | 47.8 % sur 200 | rejeté |
| 712 | uv_gank 0.602 → 0.597 | 51.3 % sur 400 | rejeté |
| 713 | bv_gank 0.329 → 0.343, ev_might 0.496 → 0.371, ev_units 0.48 → 0.543 | 51.0 % sur 400 | rejeté |
| 714 | ev_drew 0.601 → 0.59 | 44.3 % sur 200 | rejeté |
| 715 | uv_gank 0.602 → 0.344 | 50.0 % sur 400 | rejeté |
| 716 | st_might 0.394 → 0.476, ev_might 0.496 → 0.404 | 47.3 % sur 200 | rejeté |
| 717 | ev_drew 0.601 → 0.464 | 51.8 % sur 400 | rejeté |
| 718 | uv_ready 0.391 → 0.327 | 48.1 % sur 400 | rejeté |
| 719 | uv_gank 0.602 → 0.756, ev_ctrl 1.238 → 1.178, ev_drew 0.601 → 0.606 | 45.0 % sur 200 | rejeté |
| 720 | uv_gank 0.602 → 0.975, st_runes 0.491 → 0.539, uv_kw 1.232 → 1.545 | 49.3 % sur 200 | rejeté |
| 721 | uv_kw 1.232 → 0.803 | 49.3 % sur 200 | rejeté |
| 722 | ab 0.527 → 0.449, st_hand 3.204 → 2.3 | 48.3 % sur 200 | rejeté |
| 723 | uv_gank 0.602 → 0.991, ev_units 0.48 → 0.444, uv_champ 1.389 → 1.679 | 45.5 % sur 200 | rejeté |

## Changements adoptés (40 derniers)

- 2026-12-17 : uv_ready 0.467 → 0.391, uv_kw 0.925 → 1.232 (55.0 % sur 600)
- 2026-12-17 : margin 1.5 → 1.523, ev_might 0.705 → 0.496, uv_gank 0.602 → 0.602 (54.7 % sur 600)
- 2026-12-17 : bv_gank 0.599 → 0.329, st_hand 4.047 → 3.204, st_near 0.94 → 0.82 (54.8 % sur 600)
- 2026-12-16 : ab 0.667 → 0.527, ev_units 0.55 → 0.48, uv_gank 0.688 → 0.602 (56.2 % sur 600)
- 2026-12-16 : uv_adv 1.864 → 2.229, st_near 1.23 → 0.94 (54.5 % sur 600)
- 2026-12-16 : ev_drew 0.392 → 0.601, st_hand 2.89 → 4.047 (55.8 % sur 600)
- 2026-12-16 : st_hand 1.694 → 2.89, st_might 0.554 → 0.394 (54.5 % sur 600)
- 2026-12-15 : st_hand 1.134 → 1.694 (54.7 % sur 600)
- 2026-12-15 : ev_drew 0.409 → 0.392, ev_units 0.507 → 0.55, uv_adv 1.793 → 1.864 (54.9 % sur 600)
- 2026-12-14 : uv_gank 0.789 → 0.688 (54.6 % sur 600)
- 2026-12-14 : ev_might 0.63 → 0.705, st_near 1.385 → 1.23, uv_kw 0.587 → 0.925 (54.7 % sur 600)
- 2026-12-14 : uv_ready 0.783 → 0.467, ev_ctrl 0.849 → 1.238 (54.7 % sur 600)
- 2026-12-14 : uv_champ 1.36 → 1.389 (55.2 % sur 600)
- 2026-12-14 : ev_units 0.287 → 0.507, uv_ready 0.913 → 0.783, ev_ctrl 1.532 → 0.849 (55.0 % sur 600)
- 2026-12-14 : uv_tank 1 → 1.212 (55.7 % sur 600)
- 2026-12-14 : ev_drew 0.478 → 0.409 (55.1 % sur 600)
- 2026-12-12 : ab 0.635 → 0.667, uv_kw 0.707 → 0.587, uv_champ 1.161 → 1.36 (55.4 % sur 600)
- 2026-12-12 : ev_drew 0.627 → 0.478 (56.6 % sur 600)
- 2026-12-12 : uv_adv 3.681 → 1.793, trap 0.26 → 0.272, st_ctrl 2.033 → 2.035 (56.0 % sur 600)
- 2026-12-12 : uv_adv 1.923 → 3.681, st_might 0.636 → 0.554, bv_gank 0.715 → 0.599 (54.5 % sur 600)
- 2026-12-12 : ab 0.5 → 0.635, ev_ctrl 1.597 → 1.532, st_hand 0.966 → 1.134 (54.9 % sur 600)
- 2026-12-12 : st_might 0.612 → 0.636, uv_adv 1.415 → 1.923 (54.5 % sur 600)
- 2026-12-12 : uv_adv 1.5 → 1.415, uv_kw 1.2 → 0.707 (55.2 % sur 600)
- 2026-12-11 : bv_gank 0.6 → 0.715 (56.2 % sur 600)
- 2026-12-11 : marginLethal 2.5 → 2.714, play 1.2 → 1.547 (54.7 % sur 600)
- 2026-12-11 : uv_gank 0.696 → 0.789, uv_champ 1 → 1.161 (55.8 % sur 600)
- 2026-12-11 : st_near 2.066 → 1.385, ev_might 0.626 → 0.63, ev_units 0.3 → 0.287 (54.5 % sur 600)
- 2026-12-11 : uv_ready 0.947 → 0.913 (54.5 % sur 600)
- 2026-12-11 : st_ctrl 2.326 → 2.033 (54.8 % sur 600)
- 2026-12-11 : ev_might 0.446 → 0.626 (54.6 % sur 600)
- 2026-12-10 : st_runes 0.404 → 0.491, ev_might 0.471 → 0.446, st_might 0.561 → 0.612 (55.2 % sur 600)
- 2026-12-10 : st_might 0.659 → 0.561, ev_ctrl 1.5 → 1.597 (54.9 % sur 600)
- 2026-12-10 : uv_ready 0.8 → 0.947 (55.9 % sur 600)
- 2026-12-10 : remPen 0.6 → 0.617 (55.2 % sur 600)
- 2026-12-10 : st_hand 0.8 → 0.966, st_ctrl 2.192 → 2.326 (55.2 % sur 600)
- 2026-12-10 : ev_might 0.6 → 0.471 (54.7 % sur 600)
- 2026-12-10 : st_might 0.6 → 0.659, uv_gank 0.5 → 0.696, st_near 2 → 2.066 (56.1 % sur 600)
- 2026-12-10 : ev_drew 0.8 → 0.627 (55.0 % sur 600)
- 2026-12-08 : st_ctrl 2.5 → 2.192, trap 0.5 → 0.26, st_runes 0.3 → 0.404 (55.4 % sur 600)

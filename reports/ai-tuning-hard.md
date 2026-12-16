# Réglage de l’IA par auto-apprentissage — Adversaire confirmé (profil `hard`)

Dernière session : 2026-12-16 16:56 UTC · 628 essais · 3 adoptés · 189200 parties · 300 min max · 4 processus.
Total depuis le début : 1396200 parties.
Poids appris contre poids de départ : **48.3 %** de victoires sur 400 parties.

## Poids actuels (différents des valeurs de départ)

| Poids | Départ | Actuel |
|---|---|---|
| ev_might | 0.6 | 0.705 |
| ev_units | 0.3 | 0.48 |
| ev_ctrl | 1.5 | 1.238 |
| ev_drew | 0.8 | 0.601 |
| st_near | 2 | 0.94 |
| st_ctrl | 2.5 | 2.035 |
| st_might | 0.6 | 0.394 |
| st_hand | 0.8 | 4.047 |
| st_runes | 0.3 | 0.491 |
| uv_kw | 1.2 | 0.925 |
| uv_tank | 1 | 1.212 |
| uv_gank | 0.5 | 0.602 |
| bv_gank | 0.6 | 0.599 |
| uv_champ | 1 | 1.389 |
| uv_ready | 0.8 | 0.467 |
| uv_adv | 1.5 | 2.229 |
| marginLethal | 2.5 | 2.714 |
| remPen | 0.6 | 0.617 |
| play | 1.2 | 1.547 |
| trap | 0.5 | 0.272 |
| ab | 0.5 | 0.527 |

## Qualité de jeu des poids actuels (toutes les parties de la session)

- Actions refusées par le moteur : 28774120 (152.08 par partie)
- Parties bloquées : 0
- Erreurs : 1
  - TypeError: Cannot read properties of undefined (reading 'iid') |     at answer (/home/runner/work/riftbound-training-center/riftbound-training-center/ai.js:993:43) |     at step (/home/runner/work/riftbound-training-center/riftbound-training-center/ai.js:1393:47)

Cartes gardées en main en fin de tour alors qu’elles étaient payables (hors [Reaction]) — à vérifier à la main :

| Carte | Fins de tour payable en main | Fins de tour en main |
|---|---|---|
| Seal of Focus | 926 | 1117 |
| Seal of Discord | 1415 | 1719 |
| Seal of Strength | 1336 | 1645 |
| Seal of Unity | 1537 | 2261 |
| Seal of Rage | 1950 | 2917 |
| Bellows Breath | 38583 | 61570 |
| Charm | 34455 | 56770 |
| Twilight Shroud | 12958 | 21706 |
| Factory Recall | 4889 | 8566 |
| Lightning Rush | 5718 | 10551 |
| Cleave | 11962 | 22848 |
| Blood Rush | 5445 | 10588 |
| Temptation | 565 | 1119 |
| Steel Paws | 3787 | 7670 |
| Vault Breaker | 2976 | 6441 |
| Improvised Projectile | 1563 | 3414 |
| Punch First | 45938 | 104752 |
| Acceptable Losses | 1358 | 3105 |
| Consuming Curse | 1174 | 2689 |
| Death Mark | 2820 | 6654 |

Ciblages suspects (un pump sur l’ennemi, un sort nuisible sur sa propre unité) — souvent un bug de l’IA :

| Carte : ciblage | Fois |
|---|---|
| Gust : hand sur ma propre unité (en combat) | 2323 |
| Gust : hand sur ma propre unité | 1260 |
| Blastcone Fae : might sur ma propre unité | 804 |
| War Scout : pump sur une unité ennemie | 204 |
| Solari Shieldbearer : stun sur ma propre unité | 158 |
| Fight or Flight : recall sur ma propre unité | 129 |
| Fight or Flight : recall sur ma propre unité (en combat) | 96 |
| Piercing Light : dmg sur ma propre unité | 61 |
| Improvised Projectile : dmg sur ma propre unité | 39 |
| Rebuke : hand sur ma propre unité (en combat) | 17 |
| Wind and Ghosts : hand sur ma propre unité (en combat) | 2 |

## Essais de cette session

| # | Changement | Score du challenger | Résultat |
|---|---|---|---|
| 1 | ev_ctrl 1.238 → 1.961, uv_kw 0.925 → 0.768, uv_gank 0.688 → 0.612 | 47.3 % sur 200 | rejeté |
| 2 | remPen 0.617 → 0.826 | 50.5 % sur 200 | rejeté |
| 3 | bv_gank 0.599 → 0.533, st_hand 2.89 → 2.661, st_near 1.23 → 0.88 | 49.9 % sur 400 | rejeté |
| 4 | remPen 0.617 → 0.628, uv_adv 1.864 → 2.607 | 50.3 % sur 400 | rejeté |
| 5 | ev_ctrl 1.238 → 1.101, uv_tank 1.212 → 0.781, ab 0.667 → 0.605 | 48.5 % sur 200 | rejeté |
| 6 | ab 0.667 → 0.663, ev_drew 0.392 → 0.31, uv_ready 0.467 → 0.644 | 49.8 % sur 200 | rejeté |
| 7 | uv_champ 1.389 → 0.889 | 50.4 % sur 400 | rejeté |
| 8 | ev_drew 0.392 → 0.294, ab 0.667 → 0.414 | 46.8 % sur 200 | rejeté |
| 9 | uv_kw 0.925 → 0.623, uv_tank 1.212 → 1.047, uv_adv 1.864 → 1.614 | 51.0 % sur 400 | rejeté |
| 10 | st_runes 0.491 → 0.598, ev_might 0.705 → 1.067 | 48.0 % sur 400 | rejeté |
| 11 | play 1.547 → 1.385 | 50.8 % sur 400 | rejeté |
| 12 | ev_units 0.55 → 0.364, st_might 0.394 → 0.509 | 45.0 % sur 200 | rejeté |
| 13 | uv_ready 0.467 → 0.525, ev_ctrl 1.238 → 1.232 | 49.5 % sur 200 | rejeté |
| 14 | st_near 1.23 → 0.752, ev_ctrl 1.238 → 0.867 | 45.3 % sur 200 | rejeté |
| 15 | ev_might 0.705 → 0.827, uv_adv 1.864 → 2.563, st_might 0.394 → 0.298 | 50.5 % sur 200 | rejeté |
| 16 | ab 0.667 → 0.628 | 50.5 % sur 200 | rejeté |
| 17 | ev_drew 0.392 → 0.338, uv_tank 1.212 → 1.79 | 52.3 % sur 400 | rejeté |
| 18 | margin 1.5 → 1.27, uv_ready 0.467 → 0.377, ev_might 0.705 → 0.671 | 48.9 % sur 400 | rejeté |
| 19 | ev_ctrl 1.238 → 1.391 | 52.2 % sur 600 | rejeté |
| 20 | ev_ctrl 1.238 → 0.721, ev_units 0.55 → 0.72, st_runes 0.491 → 0.78 | 48.5 % sur 200 | rejeté |
| 21 | st_hand 2.89 → 3.075 | 52.3 % sur 400 | rejeté |
| 22 | ev_might 0.705 → 0.795, ev_units 0.55 → 0.4, ab 0.667 → 0.488 | 52.6 % sur 400 | rejeté |
| 23 | ev_might 0.705 → 0.686 | 52.1 % sur 400 | rejeté |
| 24 | uv_tank 1.212 → 1.555, uv_adv 1.864 → 1.263 | 48.5 % sur 200 | rejeté |
| 25 | uv_adv 1.864 → 1.308, margin 1.5 → 1.88, st_ctrl 2.035 → 3.715 | 50.8 % sur 400 | rejeté |
| 26 | ev_ctrl 1.238 → 1.412, uv_tank 1.212 → 0.973, ev_units 0.55 → 0.787 | 52.3 % sur 400 | rejeté |
| 27 | st_ctrl 2.035 → 1.571, uv_gank 0.688 → 0.75, ab 0.667 → 1.235 | 52.4 % sur 400 | rejeté |
| 28 | bv_gank 0.599 → 0.519 | 48.9 % sur 400 | rejeté |
| 29 | ev_units 0.55 → 0.438 | 52.6 % sur 600 | rejeté |
| 30 | uv_adv 1.864 → 3.388 | 47.8 % sur 200 | rejeté |
| 31 | uv_gank 0.688 → 1.075 | 47.3 % sur 200 | rejeté |
| 32 | uv_kw 0.925 → 1.508 | 51.1 % sur 400 | rejeté |
| 33 | trap 0.272 → 0.192, st_ctrl 2.035 → 1.341 | 49.8 % sur 200 | rejeté |
| 34 | st_near 1.23 → 0.777, remPen 0.617 → 0.836, ev_drew 0.392 → 0.475 | 52.2 % sur 600 | rejeté |
| 35 | uv_gank 0.688 → 0.495, ev_drew 0.392 → 0.284, marginLethal 2.714 → 1.816 | 51.1 % sur 600 | rejeté |
| 36 | uv_kw 0.925 → 0.712, st_runes 0.491 → 0.351, bv_gank 0.599 → 0.735 | 50.8 % sur 200 | rejeté |
| 37 | uv_kw 0.925 → 0.922 | 48.0 % sur 200 | rejeté |
| 38 | uv_tank 1.212 → 1.449 | 47.8 % sur 400 | rejeté |
| 39 | margin 1.5 → 0.981 | 50.3 % sur 200 | rejeté |
| 40 | st_ctrl 2.035 → 1.664, play 1.547 → 1.847, st_might 0.394 → 0.451 | 50.0 % sur 200 | rejeté |
| 41 | ab 0.667 → 0.529, uv_adv 1.864 → 1.366 | 50.9 % sur 400 | rejeté |
| 42 | remPen 0.617 → 0.485, ev_drew 0.392 → 0.322, margin 1.5 → 1.573 | 50.3 % sur 200 | rejeté |
| 43 | marginLethal 2.714 → 2.969 | 50.8 % sur 400 | rejeté |
| 44 | st_hand 2.89 → 2.955, ev_units 0.55 → 1.026 | 51.0 % sur 400 | rejeté |
| 45 | ev_drew 0.392 → 0.673, bv_gank 0.599 → 0.386, margin 1.5 → 1.899 | 47.0 % sur 200 | rejeté |
| 46 | ev_drew 0.392 → 0.388, ev_might 0.705 → 0.818, margin 1.5 → 2.098 | 49.5 % sur 200 | rejeté |
| 47 | margin 1.5 → 1.124 | 49.9 % sur 400 | rejeté |
| 48 | uv_champ 1.389 → 1.275, ev_drew 0.392 → 0.716, margin 1.5 → 1.258 | 52.3 % sur 600 | rejeté |
| 49 | ev_ctrl 1.238 → 0.953, uv_gank 0.688 → 0.718, st_ctrl 2.035 → 2.292 | 44.3 % sur 200 | rejeté |
| 50 | ev_ctrl 1.238 → 1.14, ev_drew 0.392 → 0.382, st_might 0.394 → 0.425 | 50.8 % sur 400 | rejeté |
| 51 | trap 0.272 → 0.49 | 48.5 % sur 200 | rejeté |
| 52 | uv_gank 0.688 → 1.138, st_near 1.23 → 1.083, trap 0.272 → 0.212 | 46.3 % sur 200 | rejeté |
| 53 | uv_gank 0.688 → 0.744 | 51.8 % sur 400 | rejeté |
| 54 | ev_might 0.705 → 0.59, trap 0.272 → 0.139, marginLethal 2.714 → 3.082 | 51.5 % sur 400 | rejeté |
| 55 | bv_gank 0.599 → 0.411 | 52.0 % sur 600 | rejeté |
| 56 | st_ctrl 2.035 → 1.112 | 43.5 % sur 200 | rejeté |
| 57 | ev_might 0.705 → 0.896 | 49.9 % sur 400 | rejeté |
| 58 | ev_might 0.705 → 1.073 | 50.9 % sur 400 | rejeté |
| 59 | uv_tank 1.212 → 0.672 | 52.4 % sur 400 | rejeté |
| 60 | ev_ctrl 1.238 → 1.748 | 53.3 % sur 600 | rejeté |
| 61 | uv_tank 1.212 → 0.967, ev_might 0.705 → 0.621, ev_units 0.55 → 0.439 | 50.9 % sur 400 | rejeté |
| 62 | uv_champ 1.389 → 1.969 | 49.3 % sur 200 | rejeté |
| 63 | ev_drew 0.392 → 0.446, uv_ready 0.467 → 0.37, uv_gank 0.688 → 0.767 | 51.1 % sur 400 | rejeté |
| 64 | ab 0.667 → 0.795, st_near 1.23 → 1.413 | 50.0 % sur 200 | rejeté |
| 65 | ev_might 0.705 → 0.578, ev_units 0.55 → 0.531, uv_ready 0.467 → 0.655 | 46.5 % sur 200 | rejeté |
| 66 | uv_champ 1.389 → 1.383, uv_kw 0.925 → 1.54 | 47.0 % sur 200 | rejeté |
| 67 | margin 1.5 → 2.064, ev_might 0.705 → 0.728 | 49.3 % sur 400 | rejeté |
| 68 | st_ctrl 2.035 → 2.336, uv_ready 0.467 → 0.509, marginLethal 2.714 → 1.967 | 51.8 % sur 600 | rejeté |
| 69 | ev_units 0.55 → 0.512, ev_might 0.705 → 0.712, play 1.547 → 1.767 | 46.5 % sur 200 | rejeté |
| 70 | st_ctrl 2.035 → 1.832, uv_adv 1.864 → 1.469, remPen 0.617 → 0.448 | 52.8 % sur 400 | rejeté |
| 71 | uv_champ 1.389 → 1.333, ev_drew 0.392 → 0.338 | 49.8 % sur 200 | rejeté |
| 72 | ev_might 0.705 → 0.604 | 46.5 % sur 200 | rejeté |
| 73 | remPen 0.617 → 0.952, ev_drew 0.392 → 0.539 | 49.0 % sur 200 | rejeté |
| 74 | uv_champ 1.389 → 0.834, st_might 0.394 → 0.393 | 50.3 % sur 200 | rejeté |
| 75 | ev_drew 0.392 → 0.415, margin 1.5 → 1.193 | 47.9 % sur 400 | rejeté |
| 76 | st_might 0.394 → 0.412, ev_might 0.705 → 0.463 | 50.8 % sur 200 | rejeté |
| 77 | remPen 0.617 → 0.711, ev_drew 0.392 → 0.367, marginLethal 2.714 → 2.494 | 46.3 % sur 200 | rejeté |
| 78 | trap 0.272 → 0.223, play 1.547 → 1.801, uv_kw 0.925 → 0.764 | 50.0 % sur 200 | rejeté |
| 79 | ev_units 0.55 → 0.394, ev_might 0.705 → 0.823 | 50.3 % sur 400 | rejeté |
| 80 | uv_kw 0.925 → 1.559 | 50.4 % sur 400 | rejeté |
| 81 | st_hand 2.89 → 3.392 | 49.5 % sur 200 | rejeté |
| 82 | trap 0.272 → 0.301 | 47.0 % sur 200 | rejeté |
| 83 | uv_ready 0.467 → 0.616, trap 0.272 → 0.288, uv_kw 0.925 → 1.184 | 47.3 % sur 200 | rejeté |
| 84 | ev_ctrl 1.238 → 1.53 | 52.4 % sur 400 | rejeté |
| 85 | st_might 0.394 → 0.274 | 46.8 % sur 200 | rejeté |
| 86 | trap 0.272 → 0.262 | 51.1 % sur 400 | rejeté |
| 87 | st_hand 2.89 → 4.485 | 46.0 % sur 200 | rejeté |
| 88 | ev_might 0.705 → 0.535 | 47.0 % sur 200 | rejeté |
| 89 | uv_tank 1.212 → 0.923 | 46.3 % sur 200 | rejeté |
| 90 | st_ctrl 2.035 → 1.388 | 44.8 % sur 200 | rejeté |
| 91 | uv_gank 0.688 → 0.543, ev_ctrl 1.238 → 1.149, play 1.547 → 1.448 | 52.1 % sur 400 | rejeté |
| 92 | ab 0.667 → 0.7, remPen 0.617 → 0.683, st_near 1.23 → 1.322 | 52.9 % sur 400 | rejeté |
| 93 | st_near 1.23 → 1.476, ev_units 0.55 → 0.3 | 51.7 % sur 600 | rejeté |
| 94 | uv_champ 1.389 → 1.411, trap 0.272 → 0.247, st_ctrl 2.035 → 1.811 | 50.0 % sur 200 | rejeté |
| 95 | margin 1.5 → 1.501 | 53.5 % sur 600 | rejeté |
| 96 | st_hand 2.89 → 3.67, ev_ctrl 1.238 → 0.742 | 49.0 % sur 200 | rejeté |
| 97 | ev_might 0.705 → 1.118, ev_ctrl 1.238 → 0.861 | 50.9 % sur 400 | rejeté |
| 98 | uv_adv 1.864 → 1.905, uv_ready 0.467 → 0.383, play 1.547 → 1.409 | 47.8 % sur 200 | rejeté |
| 99 | bv_gank 0.599 → 0.428 | 49.6 % sur 400 | rejeté |
| 100 | ev_might 0.705 → 0.742, uv_ready 0.467 → 0.338, ev_units 0.55 → 0.932 | 50.3 % sur 200 | rejeté |
| 101 | ev_drew 0.392 → 0.44 | 50.3 % sur 200 | rejeté |
| 102 | uv_gank 0.688 → 0.943, st_runes 0.491 → 0.463, trap 0.272 → 0.42 | 49.5 % sur 200 | rejeté |
| 103 | uv_adv 1.864 → 1.342, st_near 1.23 → 1.47, play 1.547 → 2.033 | 45.0 % sur 200 | rejeté |
| 104 | uv_tank 1.212 → 1.026, ev_might 0.705 → 1.091 | 46.0 % sur 200 | rejeté |
| 105 | st_ctrl 2.035 → 1.136, ev_might 0.705 → 0.534, bv_gank 0.599 → 0.488 | 50.8 % sur 200 | rejeté |
| 106 | uv_gank 0.688 → 0.667, ev_might 0.705 → 0.939 | 48.3 % sur 200 | rejeté |
| 107 | bv_gank 0.599 → 0.537, ev_might 0.705 → 0.605, uv_gank 0.688 → 0.822 | 49.8 % sur 400 | rejeté |
| 108 | trap 0.272 → 0.309, ev_drew 0.392 → 0.36 | 44.3 % sur 200 | rejeté |
| 109 | uv_tank 1.212 → 1.184, marginLethal 2.714 → 2.508, uv_kw 0.925 → 0.927 | 47.8 % sur 200 | rejeté |
| 110 | uv_adv 1.864 → 1.92, st_might 0.394 → 0.465 | 46.5 % sur 200 | rejeté |
| 111 | st_near 1.23 → 1.744 | 43.5 % sur 200 | rejeté |
| 112 | uv_kw 0.925 → 1.145, ev_drew 0.392 → 0.305 | 51.9 % sur 400 | rejeté |
| 113 | ev_drew 0.392 → 0.272, ev_units 0.55 → 0.515, play 1.547 → 1.847 | 54.1 % sur 600 | rejeté |
| 114 | play 1.547 → 1.366, ev_drew 0.392 → 0.571, ev_might 0.705 → 0.383 | 45.5 % sur 200 | rejeté |
| 115 | st_might 0.394 → 0.416, uv_gank 0.688 → 1.288, uv_adv 1.864 → 1.456 | 50.3 % sur 200 | rejeté |
| 116 | st_might 0.394 → 0.5 | 50.8 % sur 200 | rejeté |
| 117 | ev_drew 0.392 → 0.49, uv_ready 0.467 → 0.45, uv_adv 1.864 → 3.126 | 52.9 % sur 600 | rejeté |
| 118 | uv_champ 1.389 → 0.832, st_hand 2.89 → 4.065, st_near 1.23 → 0.732 | 47.3 % sur 200 | rejeté |
| 119 | ev_might 0.705 → 0.683, uv_gank 0.688 → 0.499, st_near 1.23 → 1.228 | 46.0 % sur 200 | rejeté |
| 120 | ev_ctrl 1.238 → 1.453 | 47.3 % sur 200 | rejeté |
| 121 | ev_ctrl 1.238 → 1.832 | 50.5 % sur 200 | rejeté |
| 122 | uv_champ 1.389 → 1.98 | 50.3 % sur 200 | rejeté |
| 123 | st_ctrl 2.035 → 1.825, uv_tank 1.212 → 1.598 | 52.9 % sur 400 | rejeté |
| 124 | uv_adv 1.864 → 2.413, uv_gank 0.688 → 0.511, st_hand 2.89 → 4.496 | 51.9 % sur 400 | rejeté |
| 125 | trap 0.272 → 0.379, ab 0.667 → 0.802 | 49.3 % sur 200 | rejeté |
| 126 | st_ctrl 2.035 → 1.86 | 46.5 % sur 200 | rejeté |
| 127 | ev_ctrl 1.238 → 1.127, st_might 0.394 → 0.41, st_ctrl 2.035 → 2.491 | 50.9 % sur 400 | rejeté |
| 128 | st_runes 0.491 → 0.645, uv_adv 1.864 → 2.51, ev_ctrl 1.238 → 0.958 | 47.3 % sur 200 | rejeté |
| 129 | st_ctrl 2.035 → 2.269, uv_champ 1.389 → 0.865, bv_gank 0.599 → 0.489 | 51.0 % sur 400 | rejeté |
| 130 | ev_might 0.705 → 0.93, st_ctrl 2.035 → 3.397, uv_tank 1.212 → 1.025 | 49.1 % sur 400 | rejeté |
| 131 | remPen 0.617 → 0.524, ev_units 0.55 → 0.488, uv_adv 1.864 → 2.045 | 48.0 % sur 200 | rejeté |
| 132 | uv_adv 1.864 → 1.992 | 52.4 % sur 400 | rejeté |
| 133 | ev_drew 0.392 → 0.383 | 50.3 % sur 200 | rejeté |
| 134 | trap 0.272 → 0.297 | 51.8 % sur 400 | rejeté |
| 135 | ev_might 0.705 → 0.732, ev_units 0.55 → 0.967, uv_ready 0.467 → 0.375 | 47.8 % sur 200 | rejeté |
| 136 | st_hand 2.89 → 3.285, ev_drew 0.392 → 0.444 | 48.6 % sur 400 | rejeté |
| 137 | uv_ready 0.467 → 0.36, bv_gank 0.599 → 1.04 | 51.9 % sur 400 | rejeté |
| 138 | ev_might 0.705 → 0.705, st_near 1.23 → 0.804 | 50.5 % sur 400 | rejeté |
| 139 | ev_drew 0.392 → 0.39 | 51.6 % sur 400 | rejeté |
| 140 | ev_might 0.705 → 0.676 | 49.0 % sur 400 | rejeté |
| 141 | ab 0.667 → 1.033 | 47.9 % sur 400 | rejeté |
| 142 | ev_drew 0.392 → 0.29 | 48.8 % sur 200 | rejeté |
| 143 | marginLethal 2.714 → 2.997 | 47.3 % sur 200 | rejeté |
| 144 | uv_kw 0.925 → 0.566, ev_might 0.705 → 0.567 | 49.3 % sur 200 | rejeté |
| 145 | ev_ctrl 1.238 → 1.093, marginLethal 2.714 → 3.258, st_hand 2.89 → 3.249 | 43.8 % sur 200 | rejeté |
| 146 | ev_units 0.55 → 0.632, uv_tank 1.212 → 1.072 | 49.8 % sur 200 | rejeté |
| 147 | ev_might 0.705 → 0.938 | 47.5 % sur 200 | rejeté |
| 148 | ev_drew 0.392 → 0.254, uv_gank 0.688 → 0.692 | 47.3 % sur 200 | rejeté |
| 149 | ev_might 0.705 → 0.528, uv_gank 0.688 → 0.921, play 1.547 → 1.654 | 50.4 % sur 400 | rejeté |
| 150 | st_near 1.23 → 1.368, st_runes 0.491 → 0.404, uv_kw 0.925 → 1.339 | 46.3 % sur 200 | rejeté |
| 151 | ev_drew 0.392 → 0.41 | 47.0 % sur 200 | rejeté |
| 152 | st_near 1.23 → 0.764, ev_might 0.705 → 0.713 | 44.3 % sur 200 | rejeté |
| 153 | uv_tank 1.212 → 1.48, ev_might 0.705 → 1.093, ev_units 0.55 → 0.423 | 48.5 % sur 200 | rejeté |
| 154 | margin 1.5 → 1.63, st_might 0.394 → 0.319 | 47.3 % sur 200 | rejeté |
| 155 | st_might 0.394 → 0.653, bv_gank 0.599 → 0.689, play 1.547 → 1.918 | 47.5 % sur 200 | rejeté |
| 156 | uv_gank 0.688 → 0.487, play 1.547 → 1.052 | 51.9 % sur 400 | rejeté |
| 157 | ev_might 0.705 → 0.514, trap 0.272 → 0.414 | 50.9 % sur 400 | rejeté |
| 158 | ev_might 0.705 → 0.733 | 49.0 % sur 200 | rejeté |
| 159 | bv_gank 0.599 → 0.601, ev_ctrl 1.238 → 1.445, st_near 1.23 → 0.648 | 49.5 % sur 200 | rejeté |
| 160 | uv_kw 0.925 → 0.945, ev_drew 0.392 → 0.603, ev_might 0.705 → 1.095 | 48.8 % sur 200 | rejeté |
| 161 | ev_drew 0.392 → 0.401, uv_gank 0.688 → 0.53, st_hand 2.89 → 3.036 | 50.6 % sur 400 | rejeté |
| 162 | uv_ready 0.467 → 0.388, uv_tank 1.212 → 1.437 | 53.0 % sur 600 | rejeté |
| 163 | bv_gank 0.599 → 0.575, marginLethal 2.714 → 3.309, ev_ctrl 1.238 → 1.676 | 52.3 % sur 600 | rejeté |
| 164 | uv_adv 1.864 → 2.775 | 49.5 % sur 200 | rejeté |
| 165 | ev_drew 0.392 → 0.277 | 51.8 % sur 400 | rejeté |
| 166 | st_runes 0.491 → 0.42, uv_tank 1.212 → 1.072, uv_adv 1.864 → 1.379 | 47.0 % sur 200 | rejeté |
| 167 | st_hand 2.89 → 1.739, bv_gank 0.599 → 0.651, uv_adv 1.864 → 2.334 | 48.3 % sur 400 | rejeté |
| 168 | play 1.547 → 1.372, remPen 0.617 → 0.618, ev_drew 0.392 → 0.4 | 48.3 % sur 200 | rejeté |
| 169 | uv_adv 1.864 → 2.316, uv_ready 0.467 → 0.528, uv_gank 0.688 → 0.609 | 48.5 % sur 200 | rejeté |
| 170 | st_ctrl 2.035 → 3.024, ev_ctrl 1.238 → 1.012 | 45.3 % sur 200 | rejeté |
| 171 | ev_might 0.705 → 0.709 | 52.0 % sur 400 | rejeté |
| 172 | uv_adv 1.864 → 2.541, ev_might 0.705 → 0.45, trap 0.272 → 0.362 | 53.0 % sur 600 | rejeté |
| 173 | st_near 1.23 → 1.257 | 50.6 % sur 400 | rejeté |
| 174 | bv_gank 0.599 → 0.822 | 47.5 % sur 200 | rejeté |
| 175 | bv_gank 0.599 → 0.594, ev_might 0.705 → 0.699, ev_units 0.55 → 0.57 | 50.4 % sur 400 | rejeté |
| 176 | uv_gank 0.688 → 0.427 | 49.3 % sur 200 | rejeté |
| 177 | ev_drew 0.392 → 0.456 | 48.5 % sur 200 | rejeté |
| 178 | st_hand 2.89 → 5.315, st_near 1.23 → 2, ev_drew 0.392 → 0.661 | 48.5 % sur 200 | rejeté |
| 179 | ev_might 0.705 → 0.542, st_runes 0.491 → 0.545 | 48.8 % sur 200 | rejeté |
| 180 | st_ctrl 2.035 → 1.168, uv_kw 0.925 → 1.009, margin 1.5 → 1.191 | 53.1 % sur 600 | rejeté |
| 181 | ev_drew 0.392 → 0.636 | 46.8 % sur 200 | rejeté |
| 182 | ev_might 0.705 → 0.942 | 51.0 % sur 400 | rejeté |
| 183 | ev_ctrl 1.238 → 0.73, st_might 0.394 → 0.548 | 44.0 % sur 200 | rejeté |
| 184 | ev_drew 0.392 → 0.601, st_hand 2.89 → 4.047 | 55.8 % sur 600 | **adopté** |
| 185 | st_hand 4.047 → 3.155, ev_units 0.55 → 0.542 | 51.6 % sur 400 | rejeté |
| 186 | st_hand 4.047 → 4.571 | 46.5 % sur 200 | rejeté |
| 187 | ev_drew 0.601 → 0.619, uv_champ 1.389 → 1.176 | 50.9 % sur 400 | rejeté |
| 188 | remPen 0.617 → 0.701 | 48.0 % sur 200 | rejeté |
| 189 | ev_drew 0.601 → 0.583 | 49.0 % sur 200 | rejeté |
| 190 | remPen 0.617 → 0.643 | 47.3 % sur 200 | rejeté |
| 191 | ev_might 0.705 → 0.534, st_ctrl 2.035 → 1.846 | 52.9 % sur 400 | rejeté |
| 192 | ev_units 0.55 → 0.54, play 1.547 → 1.758 | 50.8 % sur 400 | rejeté |
| 193 | uv_champ 1.389 → 1.388, uv_adv 1.864 → 1.483, ab 0.667 → 0.64 | 49.5 % sur 200 | rejeté |
| 194 | ev_drew 0.601 → 0.823, st_hand 4.047 → 5.638 | 47.0 % sur 200 | rejeté |
| 195 | ab 0.667 → 0.821, ev_might 0.705 → 0.498 | 50.5 % sur 200 | rejeté |
| 196 | st_ctrl 2.035 → 2.288, uv_gank 0.688 → 0.939 | 52.9 % sur 400 | rejeté |
| 197 | ev_units 0.55 → 0.492 | 47.0 % sur 200 | rejeté |
| 198 | trap 0.272 → 0.23 | 53.1 % sur 600 | rejeté |
| 199 | ev_units 0.55 → 0.38, uv_kw 0.925 → 0.978, ev_drew 0.601 → 0.409 | 48.3 % sur 200 | rejeté |
| 200 | ev_might 0.705 → 0.621 | 46.8 % sur 200 | rejeté |
| 201 | bv_gank 0.599 → 0.827, ev_drew 0.601 → 0.485, uv_ready 0.467 → 0.508 | 48.8 % sur 400 | rejeté |
| 202 | margin 1.5 → 1.122, uv_adv 1.864 → 2.457 | 47.3 % sur 200 | rejeté |
| 203 | uv_adv 1.864 → 1.398 | 49.1 % sur 400 | rejeté |
| 204 | st_might 0.394 → 0.541 | 50.8 % sur 200 | rejeté |
| 205 | ab 0.667 → 0.611 | 50.1 % sur 400 | rejeté |
| 206 | uv_champ 1.389 → 1.846, ev_might 0.705 → 1.121 | 49.3 % sur 200 | rejeté |
| 207 | uv_kw 0.925 → 1.166 | 46.5 % sur 200 | rejeté |
| 208 | uv_kw 0.925 → 1.453, uv_tank 1.212 → 0.857, uv_ready 0.467 → 0.56 | 50.0 % sur 400 | rejeté |
| 209 | st_might 0.394 → 0.537, uv_champ 1.389 → 1.231, ev_ctrl 1.238 → 1.202 | 49.8 % sur 200 | rejeté |
| 210 | uv_tank 1.212 → 0.917 | 51.8 % sur 600 | rejeté |
| 211 | st_ctrl 2.035 → 1.28 | 48.9 % sur 400 | rejeté |
| 212 | marginLethal 2.714 → 3.057, st_ctrl 2.035 → 5.288 | 49.9 % sur 400 | rejeté |
| 213 | st_hand 4.047 → 4.1 | 46.5 % sur 200 | rejeté |
| 214 | uv_ready 0.467 → 0.589, st_near 1.23 → 2.228, st_might 0.394 → 0.374 | 52.6 % sur 400 | rejeté |
| 215 | ev_units 0.55 → 1.205, ev_drew 0.601 → 0.596 | 50.8 % sur 200 | rejeté |
| 216 | st_hand 4.047 → 3.232, ev_drew 0.601 → 0.461 | 48.0 % sur 200 | rejeté |
| 217 | ev_units 0.55 → 0.488 | 50.5 % sur 200 | rejeté |
| 218 | ab 0.667 → 0.436, trap 0.272 → 0.204, bv_gank 0.599 → 0.457 | 49.0 % sur 200 | rejeté |
| 219 | st_ctrl 2.035 → 1.234 | 49.6 % sur 400 | rejeté |
| 220 | ev_units 0.55 → 0.888, ev_might 0.705 → 0.619, uv_champ 1.389 → 1.174 | 49.3 % sur 200 | rejeté |
| 221 | ev_drew 0.601 → 0.615 | 52.8 % sur 400 | rejeté |
| 222 | ev_drew 0.601 → 0.496 | 48.3 % sur 200 | rejeté |
| 223 | bv_gank 0.599 → 0.479, st_hand 4.047 → 6.63, uv_ready 0.467 → 0.337 | 50.1 % sur 400 | rejeté |
| 224 | uv_ready 0.467 → 0.39, ev_drew 0.601 → 0.584 | 47.3 % sur 200 | rejeté |
| 225 | st_runes 0.491 → 0.74, st_near 1.23 → 1.223, remPen 0.617 → 0.89 | 51.5 % sur 400 | rejeté |
| 226 | uv_adv 1.864 → 2.51, trap 0.272 → 0.29 | 48.5 % sur 200 | rejeté |
| 227 | ev_units 0.55 → 0.636, ev_drew 0.601 → 0.45, st_might 0.394 → 0.521 | 47.3 % sur 200 | rejeté |
| 228 | ev_ctrl 1.238 → 1.002, ev_units 0.55 → 0.742 | 48.8 % sur 200 | rejeté |
| 229 | trap 0.272 → 0.214, st_ctrl 2.035 → 2.631 | 49.0 % sur 200 | rejeté |
| 230 | uv_adv 1.864 → 2.156, trap 0.272 → 0.305 | 49.5 % sur 200 | rejeté |
| 231 | remPen 0.617 → 0.908, uv_champ 1.389 → 1.376 | 48.5 % sur 200 | rejeté |
| 232 | uv_gank 0.688 → 0.875, uv_adv 1.864 → 2.112, remPen 0.617 → 0.927 | 45.5 % sur 200 | rejeté |
| 233 | remPen 0.617 → 0.65 | 47.8 % sur 200 | rejeté |
| 234 | uv_champ 1.389 → 1.807, ev_units 0.55 → 0.428, ev_drew 0.601 → 0.777 | 49.1 % sur 400 | rejeté |
| 235 | st_near 1.23 → 1.408, remPen 0.617 → 0.703 | 47.3 % sur 200 | rejeté |
| 236 | st_might 0.394 → 0.635, ev_ctrl 1.238 → 0.933 | 48.0 % sur 200 | rejeté |
| 237 | trap 0.272 → 0.149, st_hand 4.047 → 3.57 | 51.4 % sur 400 | rejeté |
| 238 | bv_gank 0.599 → 0.507, ev_might 0.705 → 1.077, play 1.547 → 1.312 | 47.0 % sur 200 | rejeté |
| 239 | uv_gank 0.688 → 0.829, uv_tank 1.212 → 0.815, ab 0.667 → 0.445 | 49.3 % sur 200 | rejeté |
| 240 | uv_adv 1.864 → 2.229, st_near 1.23 → 0.94 | 54.5 % sur 600 | **adopté** |
| 241 | remPen 0.617 → 0.738, play 1.547 → 2.396, uv_champ 1.389 → 1.859 | 49.8 % sur 200 | rejeté |
| 242 | ev_units 0.55 → 0.485, trap 0.272 → 0.373 | 45.8 % sur 200 | rejeté |
| 243 | ev_drew 0.601 → 0.445, ev_units 0.55 → 1.084 | 47.3 % sur 200 | rejeté |
| 244 | ab 0.667 → 0.704, ev_might 0.705 → 1.004 | 47.8 % sur 200 | rejeté |
| 245 | st_hand 4.047 → 3.115 | 45.0 % sur 200 | rejeté |
| 246 | play 1.547 → 1.751 | 43.8 % sur 200 | rejeté |
| 247 | ab 0.667 → 0.828, st_near 0.94 → 0.753 | 49.5 % sur 400 | rejeté |
| 248 | st_ctrl 2.035 → 3.169 | 50.3 % sur 200 | rejeté |
| 249 | uv_tank 1.212 → 1.076, st_hand 4.047 → 3.917 | 52.4 % sur 600 | rejeté |
| 250 | trap 0.272 → 0.501 | 49.5 % sur 200 | rejeté |
| 251 | play 1.547 → 1.189, marginLethal 2.714 → 3.936 | 50.3 % sur 200 | rejeté |
| 252 | uv_ready 0.467 → 0.308 | 49.1 % sur 400 | rejeté |
| 253 | marginLethal 2.714 → 2.153 | 51.5 % sur 400 | rejeté |
| 254 | uv_ready 0.467 → 0.325, st_hand 4.047 → 5.179 | 51.8 % sur 400 | rejeté |
| 255 | play 1.547 → 1.564, ev_drew 0.601 → 0.622 | 52.5 % sur 400 | rejeté |
| 256 | trap 0.272 → 0.323 | 50.0 % sur 200 | rejeté |
| 257 | st_might 0.394 → 0.427, ev_ctrl 1.238 → 0.92, bv_gank 0.599 → 0.73 | 50.3 % sur 200 | rejeté |
| 258 | uv_kw 0.925 → 0.669, ev_ctrl 1.238 → 1.931 | 51.1 % sur 400 | rejeté |
| 259 | st_runes 0.491 → 0.336, uv_tank 1.212 → 1.837 | 47.5 % sur 200 | rejeté |
| 260 | uv_kw 0.925 → 1.098, ev_might 0.705 → 0.486, margin 1.5 → 1.532 | 46.0 % sur 200 | rejeté |
| 261 | ev_units 0.55 → 0.69, play 1.547 → 1.351, uv_adv 2.229 → 2.272 | 52.5 % sur 400 | rejeté |
| 262 | st_hand 4.047 → 5.829 | 50.1 % sur 400 | rejeté |
| 263 | ab 0.667 → 0.694, marginLethal 2.714 → 3.312, uv_ready 0.467 → 0.415 | 48.0 % sur 200 | rejeté |
| 264 | uv_kw 0.925 → 0.791 | 51.9 % sur 400 | rejeté |
| 265 | st_ctrl 2.035 → 2.817, ev_ctrl 1.238 → 1.459 | 49.8 % sur 200 | rejeté |
| 266 | ev_ctrl 1.238 → 1.413, uv_kw 0.925 → 0.673 | 50.0 % sur 200 | rejeté |
| 267 | uv_champ 1.389 → 1.321, uv_gank 0.688 → 1.019 | 49.8 % sur 200 | rejeté |
| 268 | uv_adv 2.229 → 2, st_near 0.94 → 0.42, ev_drew 0.601 → 0.743 | 50.3 % sur 400 | rejeté |
| 269 | st_hand 4.047 → 6.169, trap 0.272 → 0.354 | 50.5 % sur 400 | rejeté |
| 270 | uv_champ 1.389 → 1.511, ev_units 0.55 → 0.407 | 50.8 % sur 200 | rejeté |
| 271 | uv_kw 0.925 → 0.651 | 49.6 % sur 400 | rejeté |
| 272 | ev_might 0.705 → 0.913 | 46.8 % sur 200 | rejeté |
| 273 | trap 0.272 → 0.206 | 48.5 % sur 200 | rejeté |
| 274 | ev_might 0.705 → 0.597, ev_units 0.55 → 0.359, bv_gank 0.599 → 0.495 | 47.5 % sur 200 | rejeté |
| 275 | marginLethal 2.714 → 4.256, st_ctrl 2.035 → 1.763, st_might 0.394 → 0.465 | 49.8 % sur 200 | rejeté |
| 276 | ab 0.667 → 0.859 | 48.0 % sur 200 | rejeté |
| 277 | ev_might 0.705 → 0.496, st_near 0.94 → 1.186, uv_adv 2.229 → 2.483 | 48.3 % sur 200 | rejeté |
| 278 | st_might 0.394 → 0.546, remPen 0.617 → 0.768 | 50.5 % sur 200 | rejeté |
| 279 | margin 1.5 → 2.623, uv_adv 2.229 → 1.44, st_ctrl 2.035 → 1.913 | 48.0 % sur 200 | rejeté |
| 280 | ab 0.667 → 0.864, st_hand 4.047 → 5.848 | 50.0 % sur 200 | rejeté |
| 281 | ev_ctrl 1.238 → 0.758, st_hand 4.047 → 4.042, uv_adv 2.229 → 1.625 | 49.8 % sur 200 | rejeté |
| 282 | st_near 0.94 → 0.894, st_runes 0.491 → 0.721, uv_kw 0.925 → 0.71 | 48.5 % sur 200 | rejeté |
| 283 | ev_ctrl 1.238 → 1.044, uv_adv 2.229 → 2.539 | 44.5 % sur 200 | rejeté |
| 284 | uv_ready 0.467 → 0.316, bv_gank 0.599 → 0.626 | 50.8 % sur 200 | rejeté |
| 285 | uv_ready 0.467 → 0.415, play 1.547 → 1.849, margin 1.5 → 2.056 | 48.0 % sur 200 | rejeté |
| 286 | ev_drew 0.601 → 1.148 | 44.5 % sur 200 | rejeté |
| 287 | st_might 0.394 → 0.298, ab 0.667 → 0.766, uv_champ 1.389 → 1.23 | 50.0 % sur 200 | rejeté |
| 288 | uv_champ 1.389 → 1.037, st_might 0.394 → 0.357 | 49.3 % sur 200 | rejeté |
| 289 | uv_tank 1.212 → 0.751 | 51.0 % sur 400 | rejeté |
| 290 | st_might 0.394 → 0.305, uv_adv 2.229 → 1.913 | 48.3 % sur 200 | rejeté |
| 291 | ev_ctrl 1.238 → 0.717 | 51.3 % sur 400 | rejeté |
| 292 | ev_ctrl 1.238 → 0.699, marginLethal 2.714 → 3.081, play 1.547 → 1.534 | 50.5 % sur 200 | rejeté |
| 293 | uv_adv 2.229 → 1.598, ev_ctrl 1.238 → 2.178, margin 1.5 → 1.232 | 50.0 % sur 400 | rejeté |
| 294 | st_hand 4.047 → 4.382 | 50.8 % sur 200 | rejeté |
| 295 | uv_kw 0.925 → 0.948 | 53.1 % sur 600 | rejeté |
| 296 | play 1.547 → 1.837, ev_might 0.705 → 0.662, remPen 0.617 → 0.868 | 48.3 % sur 200 | rejeté |
| 297 | uv_tank 1.212 → 1.76, st_ctrl 2.035 → 2.131, st_hand 4.047 → 3.833 | 48.8 % sur 200 | rejeté |
| 298 | ev_ctrl 1.238 → 2.287, st_ctrl 2.035 → 1.914 | 48.5 % sur 200 | rejeté |
| 299 | ab 0.667 → 0.527, ev_units 0.55 → 0.48, uv_gank 0.688 → 0.602 | 56.2 % sur 600 | **adopté** |
| 300 | st_near 0.94 → 1.306 | 48.6 % sur 400 | rejeté |
| 301 | ev_units 0.48 → 0.688 | 49.0 % sur 200 | rejeté |
| 302 | bv_gank 0.599 → 0.575 | 47.5 % sur 200 | rejeté |
| 303 | ev_might 0.705 → 0.974, st_hand 4.047 → 4.186 | 50.5 % sur 400 | rejeté |
| 304 | trap 0.272 → 0.46, ev_drew 0.601 → 0.561, uv_adv 2.229 → 3.17 | 49.8 % sur 200 | rejeté |
| 305 | st_might 0.394 → 0.205, ev_units 0.48 → 0.663 | 51.1 % sur 400 | rejeté |
| 306 | st_runes 0.491 → 0.408 | 48.3 % sur 200 | rejeté |
| 307 | st_runes 0.491 → 0.763 | 50.5 % sur 200 | rejeté |
| 308 | marginLethal 2.714 → 2.72 | 53.9 % sur 600 | rejeté |
| 309 | uv_tank 1.212 → 1.822, ev_might 0.705 → 0.835 | 48.5 % sur 200 | rejeté |
| 310 | ev_might 0.705 → 0.904, margin 1.5 → 1.685, play 1.547 → 1.477 | 48.3 % sur 400 | rejeté |
| 311 | ev_ctrl 1.238 → 1.548 | 47.5 % sur 200 | rejeté |
| 312 | uv_ready 0.467 → 0.326, st_hand 4.047 → 4.553, ev_might 0.705 → 0.76 | 44.3 % sur 200 | rejeté |
| 313 | st_hand 4.047 → 2.682 | 50.5 % sur 200 | rejeté |
| 314 | uv_kw 0.925 → 0.746 | 45.8 % sur 200 | rejeté |
| 315 | st_hand 4.047 → 5.453, st_ctrl 2.035 → 1.778 | 48.3 % sur 200 | rejeté |
| 316 | st_ctrl 2.035 → 2.357 | 51.6 % sur 400 | rejeté |
| 317 | ev_drew 0.601 → 0.533, bv_gank 0.599 → 0.65 | 51.4 % sur 400 | rejeté |
| 318 | ev_might 0.705 → 0.605, uv_tank 1.212 → 1.13 | 50.5 % sur 200 | rejeté |
| 319 | ab 0.527 → 0.648, remPen 0.617 → 1.059 | 51.3 % sur 600 | rejeté |
| 320 | uv_ready 0.467 → 0.497, uv_gank 0.602 → 0.529, st_hand 4.047 → 3.132 | 49.6 % sur 400 | rejeté |
| 321 | st_ctrl 2.035 → 1.575 | 48.0 % sur 200 | rejeté |
| 322 | st_might 0.394 → 0.453, st_hand 4.047 → 3.611 | 52.5 % sur 600 | rejeté |
| 323 | ev_might 0.705 → 0.629, uv_ready 0.467 → 1.36, st_near 0.94 → 1.192 | 51.4 % sur 400 | rejeté |
| 324 | st_runes 0.491 → 0.696, uv_adv 2.229 → 1.598, ev_units 0.48 → 0.534 | 49.8 % sur 400 | rejeté |
| 325 | play 1.547 → 1.695, uv_kw 0.925 → 0.663, st_near 0.94 → 1.159 | 44.8 % sur 200 | rejeté |
| 326 | st_might 0.394 → 0.4, ev_units 0.48 → 0.558, uv_gank 0.602 → 0.459 | 53.1 % sur 600 | rejeté |
| 327 | st_might 0.394 → 0.751 | 51.9 % sur 400 | rejeté |
| 328 | margin 1.5 → 2.435 | 43.0 % sur 200 | rejeté |
| 329 | uv_gank 0.602 → 0.819, ev_ctrl 1.238 → 1.242, st_might 0.394 → 0.422 | 49.8 % sur 200 | rejeté |
| 330 | st_hand 4.047 → 7.439, st_runes 0.491 → 0.283, ev_might 0.705 → 0.672 | 50.1 % sur 400 | rejeté |
| 331 | bv_gank 0.599 → 0.987, ev_drew 0.601 → 0.773, ev_ctrl 1.238 → 1.366 | 51.0 % sur 600 | rejeté |
| 332 | ev_drew 0.601 → 0.544, st_might 0.394 → 0.305 | 47.5 % sur 200 | rejeté |
| 333 | st_hand 4.047 → 5.354, play 1.547 → 0.953 | 46.8 % sur 200 | rejeté |
| 334 | ev_units 0.48 → 0.533, st_near 0.94 → 1.576 | 50.6 % sur 400 | rejeté |
| 335 | st_runes 0.491 → 0.523 | 50.1 % sur 400 | rejeté |
| 336 | uv_tank 1.212 → 1.188 | 50.8 % sur 200 | rejeté |
| 337 | uv_champ 1.389 → 0.963, st_near 0.94 → 1.627, margin 1.5 → 1.563 | 43.3 % sur 200 | rejeté |
| 338 | ab 0.527 → 1.012, st_ctrl 2.035 → 2.476 | 49.3 % sur 200 | rejeté |
| 339 | uv_champ 1.389 → 1.548 | 49.8 % sur 200 | rejeté |
| 340 | ev_might 0.705 → 1.05, uv_tank 1.212 → 1.611, uv_kw 0.925 → 0.876 | 43.0 % sur 200 | rejeté |
| 341 | st_near 0.94 → 0.645, uv_champ 1.389 → 1.52, ab 0.527 → 0.281 | 51.8 % sur 400 | rejeté |
| 342 | ev_units 0.48 → 0.451, ev_ctrl 1.238 → 1.436 | 50.1 % sur 400 | rejeté |
| 343 | uv_kw 0.925 → 0.903 | 48.6 % sur 400 | rejeté |
| 344 | ev_might 0.705 → 0.718 | 50.3 % sur 400 | rejeté |
| 345 | uv_ready 0.467 → 0.403 | 52.1 % sur 400 | rejeté |
| 346 | st_might 0.394 → 0.328, st_runes 0.491 → 0.603 | 49.8 % sur 200 | rejeté |
| 347 | uv_kw 0.925 → 0.592, st_might 0.394 → 0.54, uv_tank 1.212 → 0.818 | 52.8 % sur 400 | rejeté |
| 348 | margin 1.5 → 2.345 | 47.8 % sur 200 | rejeté |
| 349 | ev_ctrl 1.238 → 1.562, st_might 0.394 → 0.513, margin 1.5 → 1.842 | 48.5 % sur 200 | rejeté |
| 350 | ev_might 0.705 → 1.195, bv_gank 0.599 → 0.373, uv_tank 1.212 → 2.38 | 53.3 % sur 600 | rejeté |
| 351 | uv_champ 1.389 → 1.159, uv_adv 2.229 → 2.426, marginLethal 2.714 → 3.121 | 50.0 % sur 200 | rejeté |
| 352 | st_ctrl 2.035 → 1.771, uv_gank 0.602 → 0.6, st_might 0.394 → 0.279 | 49.5 % sur 200 | rejeté |
| 353 | ev_might 0.705 → 0.686 | 50.3 % sur 200 | rejeté |
| 354 | bv_gank 0.599 → 0.561, ev_ctrl 1.238 → 2.095 | 50.6 % sur 400 | rejeté |
| 355 | st_might 0.394 → 0.357, ev_ctrl 1.238 → 1.361 | 52.6 % sur 400 | rejeté |
| 356 | ev_might 0.705 → 0.349, trap 0.272 → 0.301 | 49.5 % sur 200 | rejeté |
| 357 | ev_ctrl 1.238 → 1.285 | 51.9 % sur 400 | rejeté |
| 358 | ev_might 0.705 → 1.212, ev_units 0.48 → 0.379, st_runes 0.491 → 0.394 | 51.8 % sur 400 | rejeté |
| 359 | ev_might 0.705 → 0.53 | 48.5 % sur 200 | rejeté |
| 360 | ev_drew 0.601 → 0.658, ev_ctrl 1.238 → 1.11, trap 0.272 → 0.263 | 50.0 % sur 200 | rejeté |
| 361 | ev_drew 0.601 → 0.534, st_hand 4.047 → 2.156 | 50.0 % sur 400 | rejeté |
| 362 | st_ctrl 2.035 → 2.106 | 45.8 % sur 200 | rejeté |
| 363 | bv_gank 0.599 → 0.387, st_might 0.394 → 0.442 | 51.6 % sur 400 | rejeté |
| 364 | uv_tank 1.212 → 1.204, ab 0.527 → 0.516, st_might 0.394 → 0.505 | 52.5 % sur 400 | rejeté |
| 365 | ev_might 0.705 → 0.512 | 45.5 % sur 200 | rejeté |
| 366 | play 1.547 → 1.735 | 50.8 % sur 200 | rejeté |
| 367 | st_ctrl 2.035 → 1.705, remPen 0.617 → 0.641, trap 0.272 → 0.192 | 46.8 % sur 200 | rejeté |
| 368 | ev_might 0.705 → 0.864, uv_ready 0.467 → 0.509 | 51.8 % sur 400 | rejeté |
| 369 | ev_might 0.705 → 1.014 | 50.5 % sur 400 | rejeté |
| 370 | st_hand 4.047 → 2.099, ev_drew 0.601 → 0.421 | 49.3 % sur 200 | rejeté |
| 371 | st_ctrl 2.035 → 1.799, trap 0.272 → 0.189 | 48.8 % sur 200 | rejeté |
| 372 | ev_drew 0.601 → 0.482, trap 0.272 → 0.136, uv_adv 2.229 → 1.477 | 47.8 % sur 200 | rejeté |
| 373 | ev_drew 0.601 → 0.766 | 50.3 % sur 200 | rejeté |
| 374 | ev_drew 0.601 → 0.651, ev_ctrl 1.238 → 1.573, bv_gank 0.599 → 0.609 | 45.0 % sur 200 | rejeté |
| 375 | bv_gank 0.599 → 0.594, st_runes 0.491 → 0.723, ev_might 0.705 → 0.469 | 49.0 % sur 200 | rejeté |
| 376 | ab 0.527 → 0.742, st_ctrl 2.035 → 1.116, st_near 0.94 → 0.826 | 52.1 % sur 400 | rejeté |
| 377 | ev_drew 0.601 → 0.549 | 50.9 % sur 400 | rejeté |
| 378 | play 1.547 → 1.714 | 45.5 % sur 200 | rejeté |
| 379 | ev_might 0.705 → 0.491 | 50.5 % sur 200 | rejeté |
| 380 | ev_might 0.705 → 0.728 | 48.3 % sur 200 | rejeté |
| 381 | ev_drew 0.601 → 0.603, st_near 0.94 → 0.777, marginLethal 2.714 → 4.018 | 50.8 % sur 200 | rejeté |
| 382 | ev_units 0.48 → 0.481 | 51.0 % sur 400 | rejeté |
| 383 | st_near 0.94 → 0.844, uv_kw 0.925 → 0.959 | 42.0 % sur 200 | rejeté |
| 384 | st_runes 0.491 → 0.555 | 46.3 % sur 200 | rejeté |
| 385 | ev_drew 0.601 → 0.948, ev_might 0.705 → 0.846 | 49.0 % sur 200 | rejeté |
| 386 | ev_might 0.705 → 0.865 | 49.5 % sur 200 | rejeté |
| 387 | play 1.547 → 1.866, uv_tank 1.212 → 0.918, bv_gank 0.599 → 0.662 | 51.0 % sur 400 | rejeté |
| 388 | ev_ctrl 1.238 → 1.359, ab 0.527 → 0.478, uv_tank 1.212 → 1.732 | 48.8 % sur 200 | rejeté |
| 389 | st_might 0.394 → 0.638, uv_adv 2.229 → 1.223 | 45.5 % sur 200 | rejeté |
| 390 | uv_champ 1.389 → 1.663, ev_drew 0.601 → 0.499 | 50.4 % sur 400 | rejeté |
| 391 | st_runes 0.491 → 0.449, ev_ctrl 1.238 → 1.38 | 48.5 % sur 200 | rejeté |
| 392 | ev_might 0.705 → 0.629, ev_units 0.48 → 0.721 | 49.1 % sur 400 | rejeté |
| 393 | ev_might 0.705 → 0.726 | 50.3 % sur 200 | rejeté |
| 394 | uv_ready 0.467 → 0.368, ev_might 0.705 → 0.473, ab 0.527 → 0.796 | 53.3 % sur 600 | rejeté |
| 395 | ev_might 0.705 → 1.02 | 52.5 % sur 400 | rejeté |
| 396 | ev_ctrl 1.238 → 1.503, st_hand 4.047 → 3.32 | 47.0 % sur 200 | rejeté |
| 397 | uv_gank 0.602 → 0.859 | 50.9 % sur 400 | rejeté |
| 398 | ev_might 0.705 → 1.025 | 52.1 % sur 400 | rejeté |
| 399 | bv_gank 0.599 → 0.56, uv_kw 0.925 → 1.544, ab 0.527 → 0.275 | 50.0 % sur 200 | rejeté |
| 400 | st_ctrl 2.035 → 1.429, ev_units 0.48 → 0.467 | 47.3 % sur 200 | rejeté |
| 401 | uv_champ 1.389 → 1.03, st_might 0.394 → 0.27 | 49.0 % sur 400 | rejeté |
| 402 | st_near 0.94 → 0.991, ev_units 0.48 → 0.416, st_runes 0.491 → 0.423 | 48.8 % sur 200 | rejeté |
| 403 | remPen 0.617 → 0.692, trap 0.272 → 0.672 | 52.3 % sur 400 | rejeté |
| 404 | ev_units 0.48 → 0.655, uv_kw 0.925 → 1.087, st_ctrl 2.035 → 2.593 | 52.6 % sur 400 | rejeté |
| 405 | ev_ctrl 1.238 → 1.223, remPen 0.617 → 0.661 | 49.3 % sur 200 | rejeté |
| 406 | uv_ready 0.467 → 0.442, ev_drew 0.601 → 0.49, ev_ctrl 1.238 → 1.105 | 48.8 % sur 200 | rejeté |
| 407 | st_runes 0.491 → 0.715 | 46.5 % sur 200 | rejeté |
| 408 | ev_might 0.705 → 0.646, ev_units 0.48 → 0.495, st_ctrl 2.035 → 2.774 | 48.8 % sur 200 | rejeté |
| 409 | ev_drew 0.601 → 0.678, st_near 0.94 → 0.879 | 53.2 % sur 600 | rejeté |
| 410 | ev_might 0.705 → 0.992 | 50.5 % sur 200 | rejeté |
| 411 | st_hand 4.047 → 5.766 | 49.5 % sur 200 | rejeté |
| 412 | uv_adv 2.229 → 2.757, bv_gank 0.599 → 0.347 | 50.5 % sur 200 | rejeté |
| 413 | ev_might 0.705 → 1.078, ev_units 0.48 → 0.451 | 52.6 % sur 600 | rejeté |
| 414 | st_hand 4.047 → 2.633, ev_might 0.705 → 0.943, margin 1.5 → 1.417 | 53.3 % sur 600 | rejeté |
| 415 | st_near 0.94 → 0.964, ev_drew 0.601 → 0.417 | 44.0 % sur 200 | rejeté |
| 416 | st_ctrl 2.035 → 1.744, uv_ready 0.467 → 0.431, ab 0.527 → 0.627 | 51.8 % sur 400 | rejeté |
| 417 | st_ctrl 2.035 → 1.775, ev_drew 0.601 → 0.573 | 47.5 % sur 200 | rejeté |
| 418 | ab 0.527 → 0.533, bv_gank 0.599 → 0.603, ev_units 0.48 → 0.383 | 52.3 % sur 400 | rejeté |
| 419 | ev_ctrl 1.238 → 1.335, ev_might 0.705 → 0.876, uv_gank 0.602 → 0.342 | 49.0 % sur 200 | rejeté |
| 420 | st_might 0.394 → 0.327, ev_might 0.705 → 0.898 | 49.5 % sur 200 | rejeté |
| 421 | trap 0.272 → 0.273, bv_gank 0.599 → 0.541 | 49.9 % sur 400 | rejeté |
| 422 | st_runes 0.491 → 0.655, st_hand 4.047 → 4.68, remPen 0.617 → 1.165 | 51.4 % sur 400 | rejeté |
| 423 | uv_adv 2.229 → 2.248, ev_might 0.705 → 0.96, marginLethal 2.714 → 1.394 | 49.9 % sur 400 | rejeté |
| 424 | st_might 0.394 → 0.394 | 52.4 % sur 600 | rejeté |
| 425 | ev_units 0.48 → 0.393 | 49.8 % sur 200 | rejeté |
| 426 | uv_ready 0.467 → 0.432 | 50.3 % sur 200 | rejeté |
| 427 | uv_gank 0.602 → 0.674, st_runes 0.491 → 0.45 | 50.3 % sur 200 | rejeté |
| 428 | ev_ctrl 1.238 → 0.853, ev_drew 0.601 → 0.665, trap 0.272 → 0.379 | 47.8 % sur 200 | rejeté |
| 429 | st_hand 4.047 → 4.773 | 48.8 % sur 200 | rejeté |
| 430 | uv_tank 1.212 → 0.749, uv_adv 2.229 → 2.114 | 52.3 % sur 400 | rejeté |
| 431 | ev_units 0.48 → 0.316, uv_ready 0.467 → 0.465 | 51.0 % sur 400 | rejeté |
| 432 | ev_might 0.705 → 0.553, uv_adv 2.229 → 1.737 | 47.8 % sur 200 | rejeté |
| 433 | ev_ctrl 1.238 → 1.618, ab 0.527 → 0.464 | 52.8 % sur 600 | rejeté |
| 434 | ev_drew 0.601 → 1.032 | 51.1 % sur 400 | rejeté |
| 435 | ev_units 0.48 → 0.556, uv_tank 1.212 → 1.869 | 48.5 % sur 200 | rejeté |
| 436 | uv_tank 1.212 → 1.05, ab 0.527 → 0.598 | 52.1 % sur 400 | rejeté |
| 437 | uv_ready 0.467 → 0.683, st_hand 4.047 → 3.143 | 48.6 % sur 400 | rejeté |
| 438 | uv_ready 0.467 → 0.423, st_hand 4.047 → 4.311, ev_might 0.705 → 0.77 | 49.6 % sur 400 | rejeté |
| 439 | trap 0.272 → 0.262, uv_ready 0.467 → 0.513 | 50.8 % sur 600 | rejeté |
| 440 | play 1.547 → 1.253, st_runes 0.491 → 0.395, marginLethal 2.714 → 4.175 | 49.0 % sur 400 | rejeté |
| 441 | uv_gank 0.602 → 0.861 | 49.8 % sur 200 | rejeté |
| 442 | play 1.547 → 1.051 | 48.5 % sur 200 | rejeté |
| 443 | st_near 0.94 → 0.556, ev_might 0.705 → 1.21 | 46.5 % sur 200 | rejeté |
| 444 | uv_ready 0.467 → 0.549, ab 0.527 → 0.644, uv_tank 1.212 → 1.318 | 49.5 % sur 200 | rejeté |
| 445 | ev_ctrl 1.238 → 1.45 | 51.4 % sur 600 | rejeté |
| 446 | uv_champ 1.389 → 2.033, ev_units 0.48 → 0.554, remPen 0.617 → 0.906 | 53.5 % sur 600 | rejeté |
| 447 | st_might 0.394 → 0.592, st_runes 0.491 → 0.521, uv_gank 0.602 → 1.088 | 46.3 % sur 200 | rejeté |
| 448 | uv_champ 1.389 → 1.269, ev_might 0.705 → 1.278 | 50.5 % sur 200 | rejeté |
| 449 | st_runes 0.491 → 0.312, st_hand 4.047 → 6.304, marginLethal 2.714 → 1.744 | 49.9 % sur 400 | rejeté |
| 450 | ev_drew 0.601 → 0.539 | 49.5 % sur 200 | rejeté |
| 451 | ev_might 0.705 → 0.856, ev_units 0.48 → 0.662, uv_ready 0.467 → 0.408 | 50.1 % sur 400 | rejeté |
| 452 | ev_might 0.705 → 0.558 | 46.0 % sur 200 | rejeté |
| 453 | st_might 0.394 → 0.428, st_hand 4.047 → 3.317 | 46.8 % sur 200 | rejeté |
| 454 | uv_gank 0.602 → 0.724, st_near 0.94 → 1.199, ev_drew 0.601 → 0.644 | 50.5 % sur 200 | rejeté |
| 455 | st_runes 0.491 → 0.25, ev_ctrl 1.238 → 1.485, st_ctrl 2.035 → 2.189 | 50.5 % sur 200 | rejeté |
| 456 | st_near 0.94 → 1.437, uv_kw 0.925 → 1.178 | 47.0 % sur 200 | rejeté |
| 457 | bv_gank 0.599 → 1.097, ev_might 0.705 → 0.665, st_hand 4.047 → 3.78 | 50.8 % sur 200 | rejeté |
| 458 | ev_ctrl 1.238 → 1.011 | 50.8 % sur 400 | rejeté |
| 459 | ev_drew 0.601 → 0.502, ev_ctrl 1.238 → 1.26 | 51.0 % sur 600 | rejeté |
| 460 | margin 1.5 → 2.331, st_ctrl 2.035 → 3.097 | 48.3 % sur 200 | rejeté |
| 461 | bv_gank 0.599 → 0.408, uv_champ 1.389 → 0.957, uv_ready 0.467 → 0.371 | 49.0 % sur 200 | rejeté |
| 462 | ev_units 0.48 → 0.311 | 44.3 % sur 200 | rejeté |
| 463 | uv_kw 0.925 → 0.936, bv_gank 0.599 → 0.491, st_hand 4.047 → 6.268 | 51.8 % sur 400 | rejeté |
| 464 | st_hand 4.047 → 3.966 | 50.0 % sur 200 | rejeté |
| 465 | play 1.547 → 1.629, bv_gank 0.599 → 0.355, uv_ready 0.467 → 0.461 | 48.3 % sur 400 | rejeté |
| 466 | ev_might 0.705 → 0.919 | 43.0 % sur 200 | rejeté |
| 467 | st_near 0.94 → 1.044, uv_adv 2.229 → 1.711, ab 0.527 → 0.432 | 50.5 % sur 200 | rejeté |
| 468 | ev_units 0.48 → 0.515 | 48.8 % sur 200 | rejeté |
| 469 | st_might 0.394 → 0.314, uv_gank 0.602 → 0.782, uv_tank 1.212 → 0.82 | 50.0 % sur 200 | rejeté |
| 470 | uv_adv 2.229 → 2.628, marginLethal 2.714 → 3.276 | 51.5 % sur 400 | rejeté |
| 471 | ev_might 0.705 → 1.158, ev_units 0.48 → 0.29, margin 1.5 → 1.387 | 48.5 % sur 200 | rejeté |
| 472 | st_near 0.94 → 1.419, st_ctrl 2.035 → 1.54 | 49.3 % sur 200 | rejeté |
| 473 | ev_drew 0.601 → 0.545 | 52.3 % sur 600 | rejeté |
| 474 | uv_champ 1.389 → 1.33, ev_ctrl 1.238 → 1.528 | 52.1 % sur 400 | rejeté |
| 475 | ev_might 0.705 → 0.77, st_ctrl 2.035 → 1.771 | 48.8 % sur 200 | rejeté |
| 476 | uv_gank 0.602 → 0.5, ev_units 0.48 → 1.147, remPen 0.617 → 0.355 | 50.0 % sur 400 | rejeté |
| 477 | st_ctrl 2.035 → 2.07, ev_might 0.705 → 0.82, ab 0.527 → 0.474 | 47.3 % sur 200 | rejeté |
| 478 | marginLethal 2.714 → 3.208 | 50.3 % sur 200 | rejeté |
| 479 | ev_drew 0.601 → 0.442, ev_might 0.705 → 0.753 | 50.8 % sur 400 | rejeté |
| 480 | st_near 0.94 → 0.703, uv_ready 0.467 → 0.592 | 49.8 % sur 200 | rejeté |
| 481 | ev_might 0.705 → 0.643, st_near 0.94 → 1.413 | 46.3 % sur 200 | rejeté |
| 482 | ev_ctrl 1.238 → 1.781, uv_gank 0.602 → 0.694 | 50.3 % sur 200 | rejeté |
| 483 | ab 0.527 → 0.829, marginLethal 2.714 → 4.202 | 47.8 % sur 200 | rejeté |
| 484 | ev_might 0.705 → 0.61, ev_units 0.48 → 0.568, ev_ctrl 1.238 → 1.564 | 52.9 % sur 400 | rejeté |
| 485 | uv_adv 2.229 → 1.711 | 51.0 % sur 400 | rejeté |
| 486 | st_runes 0.491 → 0.548, margin 1.5 → 1.669 | 50.0 % sur 400 | rejeté |
| 487 | ev_drew 0.601 → 0.499 | 50.5 % sur 200 | rejeté |
| 488 | ev_ctrl 1.238 → 1.371, uv_champ 1.389 → 1.784 | 52.4 % sur 400 | rejeté |
| 489 | ev_units 0.48 → 0.262, st_might 0.394 → 0.815, uv_champ 1.389 → 1.504 | 48.5 % sur 200 | rejeté |
| 490 | remPen 0.617 → 0.47, margin 1.5 → 1.832, st_might 0.394 → 0.246 | 50.3 % sur 400 | rejeté |
| 491 | bv_gank 0.599 → 0.438, ev_might 0.705 → 1.036 | 49.3 % sur 200 | rejeté |
| 492 | play 1.547 → 1.734, uv_gank 0.602 → 0.485 | 48.3 % sur 200 | rejeté |
| 493 | st_runes 0.491 → 0.442, play 1.547 → 1.007, uv_tank 1.212 → 2.253 | 49.3 % sur 200 | rejeté |
| 494 | uv_adv 2.229 → 2.431, st_hand 4.047 → 4.231, ev_ctrl 1.238 → 1.498 | 50.5 % sur 200 | rejeté |
| 495 | uv_adv 2.229 → 1.954 | 49.8 % sur 200 | rejeté |
| 496 | marginLethal 2.714 → 1.601 | 51.3 % sur 400 | rejeté |
| 497 | uv_champ 1.389 → 1.69, ab 0.527 → 0.684 | 48.6 % sur 400 | rejeté |
| 498 | st_ctrl 2.035 → 1.903, play 1.547 → 1.744 | 49.5 % sur 200 | rejeté |
| 499 | st_hand 4.047 → 2.69 | 47.5 % sur 200 | rejeté |
| 500 | st_hand 4.047 → 5.162 | 53.0 % sur 600 | rejeté |
| 501 | uv_kw 0.925 → 0.915, remPen 0.617 → 0.492 | 48.5 % sur 200 | rejeté |
| 502 | play 1.547 → 1.398 | 50.8 % sur 400 | rejeté |
| 503 | uv_gank 0.602 → 0.355, uv_adv 2.229 → 2.296 | 52.9 % sur 600 | rejeté |
| 504 | marginLethal 2.714 → 3.229 | 47.8 % sur 200 | rejeté |
| 505 | ev_might 0.705 → 0.789, uv_ready 0.467 → 0.41, remPen 0.617 → 0.462 | 50.3 % sur 200 | rejeté |
| 506 | ev_units 0.48 → 0.352, bv_gank 0.599 → 0.639, uv_champ 1.389 → 1.174 | 52.1 % sur 600 | rejeté |
| 507 | uv_tank 1.212 → 1.147, st_hand 4.047 → 2.453, st_might 0.394 → 0.478 | 47.3 % sur 200 | rejeté |
| 508 | uv_adv 2.229 → 1.271, uv_champ 1.389 → 1.44 | 50.5 % sur 200 | rejeté |
| 509 | st_might 0.394 → 0.509, st_hand 4.047 → 5.693 | 51.8 % sur 400 | rejeté |
| 510 | uv_adv 2.229 → 1.85 | 50.5 % sur 200 | rejeté |
| 511 | margin 1.5 → 0.944, trap 0.272 → 0.244, uv_champ 1.389 → 1.037 | 51.3 % sur 400 | rejeté |
| 512 | ab 0.527 → 0.645, ev_might 0.705 → 0.473, uv_gank 0.602 → 0.424 | 53.3 % sur 600 | rejeté |
| 513 | ev_might 0.705 → 0.636, st_hand 4.047 → 3.203 | 51.0 % sur 400 | rejeté |
| 514 | st_might 0.394 → 0.373, uv_ready 0.467 → 0.351 | 45.3 % sur 200 | rejeté |
| 515 | ev_units 0.48 → 0.418, ab 0.527 → 0.389 | 49.4 % sur 400 | rejeté |
| 516 | bv_gank 0.599 → 0.439 | 50.3 % sur 200 | rejeté |
| 517 | uv_champ 1.389 → 0.963, uv_ready 0.467 → 0.364, ev_might 0.705 → 1.239 | 50.9 % sur 400 | rejeté |
| 518 | ab 0.527 → 0.46, bv_gank 0.599 → 0.469 | 45.5 % sur 200 | rejeté |
| 519 | play 1.547 → 2.351, uv_ready 0.467 → 0.667, uv_adv 2.229 → 1.937 | 51.8 % sur 400 | rejeté |
| 520 | remPen 0.617 → 0.64 | 48.5 % sur 200 | rejeté |
| 521 | uv_kw 0.925 → 0.756, uv_tank 1.212 → 1.174 | 51.5 % sur 400 | rejeté |
| 522 | uv_ready 0.467 → 0.499, ev_might 0.705 → 1.04, play 1.547 → 2.03 | 50.0 % sur 200 | rejeté |
| 523 | st_hand 4.047 → 4.438, ev_might 0.705 → 0.827 | 48.5 % sur 200 | rejeté |
| 524 | ev_ctrl 1.238 → 2.235, st_near 0.94 → 0.822, uv_tank 1.212 → 2.472 | 47.5 % sur 200 | rejeté |
| 525 | marginLethal 2.714 → 3.359 | 50.3 % sur 200 | rejeté |
| 526 | ab 0.527 → 0.738 | 50.6 % sur 400 | rejeté |
| 527 | margin 1.5 → 2.095 | 50.3 % sur 200 | rejeté |
| 528 | uv_champ 1.389 → 2.02, bv_gank 0.599 → 0.867, uv_ready 0.467 → 0.536 | 45.0 % sur 200 | rejeté |
| 529 | st_hand 4.047 → 4.237, st_might 0.394 → 0.489, uv_ready 0.467 → 0.419 | 48.4 % sur 400 | rejeté |
| 530 | ev_ctrl 1.238 → 1.428, uv_gank 0.602 → 0.803, st_runes 0.491 → 0.494 | 47.5 % sur 200 | rejeté |
| 531 | ev_might 0.705 → 0.637 | 52.1 % sur 400 | rejeté |
| 532 | uv_kw 0.925 → 0.901, ev_might 0.705 → 0.534, uv_gank 0.602 → 0.635 | 46.3 % sur 200 | rejeté |
| 533 | ab 0.527 → 0.449 | 51.8 % sur 400 | rejeté |
| 534 | remPen 0.617 → 0.984 | 47.0 % sur 200 | rejeté |
| 535 | st_runes 0.491 → 0.471, ev_units 0.48 → 0.234, remPen 0.617 → 0.863 | 44.8 % sur 200 | rejeté |
| 536 | play 1.547 → 1.031, uv_ready 0.467 → 0.487, remPen 0.617 → 0.608 | 50.5 % sur 200 | rejeté |
| 537 | marginLethal 2.714 → 2.244 | 50.3 % sur 200 | rejeté |
| 538 | marginLethal 2.714 → 3.222, ev_drew 0.601 → 0.982, uv_champ 1.389 → 1.738 | 52.3 % sur 400 | rejeté |
| 539 | ev_ctrl 1.238 → 0.973, st_ctrl 2.035 → 1.735 | 48.5 % sur 200 | rejeté |
| 540 | st_ctrl 2.035 → 1.739 | 49.5 % sur 400 | rejeté |
| 541 | uv_kw 0.925 → 0.925, st_near 0.94 → 0.834 | 48.3 % sur 200 | rejeté |
| 542 | st_ctrl 2.035 → 2.402 | 50.3 % sur 200 | rejeté |
| 543 | st_might 0.394 → 0.292, marginLethal 2.714 → 3.004 | 48.3 % sur 200 | rejeté |
| 544 | ev_ctrl 1.238 → 1.686 | 46.5 % sur 200 | rejeté |
| 545 | uv_champ 1.389 → 0.985 | 50.0 % sur 200 | rejeté |
| 546 | marginLethal 2.714 → 1.958 | 51.4 % sur 400 | rejeté |
| 547 | ev_might 0.705 → 0.901 | 50.0 % sur 200 | rejeté |
| 548 | st_near 0.94 → 0.985 | 50.3 % sur 200 | rejeté |
| 549 | play 1.547 → 1.85, uv_adv 2.229 → 2.265, ab 0.527 → 0.414 | 53.4 % sur 600 | rejeté |
| 550 | margin 1.5 → 1.803 | 52.5 % sur 400 | rejeté |
| 551 | ev_drew 0.601 → 0.516, st_hand 4.047 → 3.668, bv_gank 0.599 → 0.542 | 50.6 % sur 400 | rejeté |
| 552 | uv_gank 0.602 → 0.485, uv_champ 1.389 → 1.527, st_ctrl 2.035 → 3.174 | 52.8 % sur 400 | rejeté |
| 553 | bv_gank 0.599 → 0.389 | 48.8 % sur 200 | rejeté |
| 554 | uv_kw 0.925 → 1.142, ab 0.527 → 0.398, st_hand 4.047 → 4.294 | 50.3 % sur 200 | rejeté |
| 555 | st_near 0.94 → 1.144, ev_might 0.705 → 0.864 | 52.1 % sur 400 | rejeté |
| 556 | uv_kw 0.925 → 0.68, play 1.547 → 1.964 | 51.0 % sur 400 | rejeté |
| 557 | ab 0.527 → 0.453, st_hand 4.047 → 4.718 | 46.0 % sur 200 | rejeté |
| 558 | ev_might 0.705 → 0.66 | 50.8 % sur 600 | rejeté |
| 559 | uv_tank 1.212 → 1.107 | 51.5 % sur 600 | rejeté |
| 560 | uv_adv 2.229 → 2.973, uv_gank 0.602 → 0.981, uv_champ 1.389 → 1.363 | 53.7 % sur 600 | rejeté |
| 561 | marginLethal 2.714 → 1.691, uv_adv 2.229 → 2.236 | 51.5 % sur 600 | rejeté |
| 562 | bv_gank 0.599 → 0.465, st_ctrl 2.035 → 1.956, uv_ready 0.467 → 0.447 | 50.9 % sur 600 | rejeté |
| 563 | uv_kw 0.925 → 0.796 | 49.0 % sur 200 | rejeté |
| 564 | uv_champ 1.389 → 1.956, uv_kw 0.925 → 0.65 | 51.5 % sur 400 | rejeté |
| 565 | play 1.547 → 2.021, st_ctrl 2.035 → 2.589, ev_drew 0.601 → 1.002 | 52.6 % sur 400 | rejeté |
| 566 | uv_gank 0.602 → 0.813, st_hand 4.047 → 5.664, ev_units 0.48 → 0.793 | 50.5 % sur 200 | rejeté |
| 567 | margin 1.5 → 1.886, uv_gank 0.602 → 0.737 | 49.8 % sur 200 | rejeté |
| 568 | ab 0.527 → 0.599, uv_champ 1.389 → 1.082, st_near 0.94 → 0.72 | 50.8 % sur 400 | rejeté |
| 569 | st_near 0.94 → 0.896 | 48.8 % sur 200 | rejeté |
| 570 | st_might 0.394 → 0.323 | 50.0 % sur 400 | rejeté |
| 571 | ev_ctrl 1.238 → 0.984 | 50.4 % sur 400 | rejeté |
| 572 | uv_adv 2.229 → 1.646 | 49.6 % sur 400 | rejeté |
| 573 | uv_gank 0.602 → 0.545, play 1.547 → 1.548, uv_champ 1.389 → 1.734 | 50.0 % sur 200 | rejeté |
| 574 | st_runes 0.491 → 0.503, ev_ctrl 1.238 → 0.775 | 50.8 % sur 200 | rejeté |
| 575 | ev_might 0.705 → 0.763, ev_units 0.48 → 0.214 | 51.9 % sur 400 | rejeté |
| 576 | uv_adv 2.229 → 2.083, ev_drew 0.601 → 0.364 | 47.8 % sur 200 | rejeté |
| 577 | ev_might 0.705 → 0.538 | 50.5 % sur 200 | rejeté |
| 578 | ev_ctrl 1.238 → 1.398, uv_ready 0.467 → 0.56 | 48.0 % sur 200 | rejeté |
| 579 | st_ctrl 2.035 → 2.73 | 49.8 % sur 200 | rejeté |
| 580 | st_might 0.394 → 0.431, margin 1.5 → 1.078 | 49.8 % sur 200 | rejeté |
| 581 | uv_gank 0.602 → 0.364, st_runes 0.491 → 0.476 | 50.0 % sur 200 | rejeté |
| 582 | uv_adv 2.229 → 3.824, bv_gank 0.599 → 0.539, ab 0.527 → 0.462 | 50.8 % sur 200 | rejeté |
| 583 | ev_drew 0.601 → 0.757, ev_units 0.48 → 0.581, uv_ready 0.467 → 0.36 | 48.6 % sur 400 | rejeté |
| 584 | uv_adv 2.229 → 1.282, st_hand 4.047 → 3.191 | 50.5 % sur 400 | rejeté |
| 585 | uv_kw 0.925 → 1.002, ab 0.527 → 0.706, st_runes 0.491 → 0.466 | 54.2 % sur 600 | rejeté |
| 586 | marginLethal 2.714 → 2.824, ev_drew 0.601 → 0.453 | 48.8 % sur 200 | rejeté |
| 587 | ev_drew 0.601 → 0.471, margin 1.5 → 2.091, ev_units 0.48 → 0.381 | 48.8 % sur 200 | rejeté |
| 588 | remPen 0.617 → 0.368, margin 1.5 → 1.511 | 43.8 % sur 200 | rejeté |
| 589 | ev_drew 0.601 → 0.804, remPen 0.617 → 0.756 | 49.0 % sur 200 | rejeté |
| 590 | ev_drew 0.601 → 0.352 | 51.3 % sur 400 | rejeté |
| 591 | uv_tank 1.212 → 0.924 | 50.3 % sur 600 | rejeté |
| 592 | marginLethal 2.714 → 1.431 | 50.0 % sur 200 | rejeté |
| 593 | st_hand 4.047 → 3.512 | 49.8 % sur 400 | rejeté |
| 594 | st_runes 0.491 → 0.671, play 1.547 → 1.199, uv_champ 1.389 → 1.041 | 51.6 % sur 400 | rejeté |
| 595 | uv_adv 2.229 → 1.861, uv_ready 0.467 → 0.357, ev_units 0.48 → 0.544 | 47.5 % sur 200 | rejeté |
| 596 | st_hand 4.047 → 3.319, st_runes 0.491 → 0.327, ev_might 0.705 → 0.686 | 48.3 % sur 200 | rejeté |
| 597 | uv_ready 0.467 → 0.58 | 51.8 % sur 600 | rejeté |
| 598 | st_near 0.94 → 0.951 | 50.0 % sur 200 | rejeté |
| 599 | uv_ready 0.467 → 0.672, bv_gank 0.599 → 0.605, uv_gank 0.602 → 0.511 | 49.8 % sur 200 | rejeté |
| 600 | play 1.547 → 1.35 | 47.8 % sur 200 | rejeté |
| 601 | uv_champ 1.389 → 1.105, uv_tank 1.212 → 1.09, marginLethal 2.714 → 2.308 | 45.5 % sur 200 | rejeté |
| 602 | st_might 0.394 → 0.233, uv_champ 1.389 → 1.268, ev_might 0.705 → 0.829 | 49.8 % sur 200 | rejeté |
| 603 | uv_adv 2.229 → 1.927, ev_might 0.705 → 0.822 | 49.0 % sur 200 | rejeté |
| 604 | ab 0.527 → 0.283 | 49.8 % sur 400 | rejeté |
| 605 | st_hand 4.047 → 5.178 | 51.8 % sur 400 | rejeté |
| 606 | st_runes 0.491 → 0.65 | 52.0 % sur 400 | rejeté |
| 607 | ev_drew 0.601 → 0.34, st_ctrl 2.035 → 1.525 | 50.8 % sur 200 | rejeté |
| 608 | ev_units 0.48 → 0.377, margin 1.5 → 1.252 | 50.4 % sur 400 | rejeté |
| 609 | ab 0.527 → 0.487, bv_gank 0.599 → 0.871, ev_might 0.705 → 0.881 | 48.3 % sur 200 | rejeté |
| 610 | st_near 0.94 → 1.098, ev_might 0.705 → 0.813 | 52.8 % sur 400 | rejeté |
| 611 | st_runes 0.491 → 0.378, uv_champ 1.389 → 1.234, uv_adv 2.229 → 2.391 | 52.9 % sur 400 | rejeté |
| 612 | uv_gank 0.602 → 0.497 | 45.3 % sur 200 | rejeté |
| 613 | st_ctrl 2.035 → 2.062 | 48.8 % sur 200 | rejeté |
| 614 | st_runes 0.491 → 0.307, st_near 0.94 → 0.868 | 50.3 % sur 200 | rejeté |
| 615 | uv_gank 0.602 → 0.767, st_near 0.94 → 1.366 | 52.6 % sur 400 | rejeté |
| 616 | uv_champ 1.389 → 1.554, ev_might 0.705 → 0.571, st_near 0.94 → 1.515 | 50.8 % sur 200 | rejeté |
| 617 | uv_ready 0.467 → 0.349 | 41.8 % sur 200 | rejeté |
| 618 | st_runes 0.491 → 0.464, st_ctrl 2.035 → 1.19, uv_tank 1.212 → 1.412 | 45.8 % sur 200 | rejeté |
| 619 | uv_ready 0.467 → 0.485, st_near 0.94 → 0.711 | 50.0 % sur 200 | rejeté |
| 620 | ev_drew 0.601 → 0.605, margin 1.5 → 0.753, st_hand 4.047 → 5.327 | 43.5 % sur 200 | rejeté |
| 621 | ev_drew 0.601 → 0.697 | 48.3 % sur 200 | rejeté |
| 622 | ev_might 0.705 → 0.315 | 52.0 % sur 400 | rejeté |
| 623 | ev_drew 0.601 → 0.782, uv_champ 1.389 → 0.867 | 49.3 % sur 200 | rejeté |
| 624 | st_hand 4.047 → 4.654 | 48.3 % sur 200 | rejeté |
| 625 | ev_drew 0.601 → 0.433, ev_ctrl 1.238 → 1.557 | 53.6 % sur 600 | rejeté |
| 626 | uv_adv 2.229 → 3.127 | 49.5 % sur 400 | rejeté |
| 627 | ev_might 0.705 → 0.723, uv_adv 2.229 → 1.56 | 47.3 % sur 200 | rejeté |
| 628 | uv_gank 0.602 → 0.853, ev_drew 0.601 → 0.43 | 52.1 % sur 400 | rejeté |

## Changements adoptés (40 derniers)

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

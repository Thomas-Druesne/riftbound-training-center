# Réglage de l’IA par auto-apprentissage — Adversaire confirmé (profil `hard`)

Dernière session : 2026-12-10 19:52 UTC · 852 essais · 8 adoptés · 246200 parties · 300 min max · 4 processus.
Total depuis le début : 321800 parties.
Poids appris contre poids de départ : **48.8 %** de victoires sur 400 parties.

## Poids actuels (différents des valeurs de départ)

| Poids | Départ | Actuel |
|---|---|---|
| ev_might | 0.6 | 0.446 |
| ev_ctrl | 1.5 | 1.597 |
| ev_drew | 0.8 | 0.627 |
| st_near | 2 | 2.066 |
| st_ctrl | 2.5 | 2.326 |
| st_might | 0.6 | 0.612 |
| st_hand | 0.8 | 0.966 |
| st_runes | 0.3 | 0.491 |
| uv_gank | 0.5 | 0.696 |
| uv_ready | 0.8 | 0.947 |
| remPen | 0.6 | 0.617 |
| trap | 0.5 | 0.26 |

## Qualité de jeu des poids actuels (toutes les parties de la session)

- Actions refusées par le moteur : 2147554 (8.72 par partie)
- Parties bloquées : 0
- Erreurs : 0

Cartes gardées en main en fin de tour alors qu’elles étaient payables (hors [Reaction]) — à vérifier à la main :

| Carte | Fins de tour payable en main | Fins de tour en main |
|---|---|---|
| Seal of Focus | 1291 | 1545 |
| Seal of Strength | 1667 | 2039 |
| Twilight Shroud | 24233 | 37272 |
| Charm | 50557 | 80588 |
| Bellows Breath | 43909 | 75977 |
| Seal of Rage | 1576 | 2910 |
| Steel Paws | 2284 | 4403 |
| Cleave | 12824 | 25099 |
| Temptation | 638 | 1277 |
| Blood Rush | 4816 | 9856 |
| Punch First | 67082 | 149103 |
| Factory Recall | 5180 | 11577 |
| Showstopper, Sett | 3363 | 7645 |
| Vault Breaker | 3683 | 8465 |
| Consuming Curse | 1544 | 3583 |
| Acceptable Losses | 1651 | 3889 |
| Ride the Wind | 14218 | 33751 |
| Moonfall | 5035 | 12143 |
| Hextech Ray | 7494 | 18788 |
| Nazuman Ntofo | 2988 | 7888 |

Ciblages suspects (un pump sur l’ennemi, un sort nuisible sur sa propre unité) — souvent un bug de l’IA :

| Carte : ciblage | Fois |
|---|---|
| Gust : hand sur ma propre unité (en combat) | 3627 |
| Gust : hand sur ma propre unité | 1858 |
| Blastcone Fae : might sur ma propre unité | 1296 |
| Fight or Flight : recall sur ma propre unité | 198 |
| War Scout : pump sur une unité ennemie | 191 |
| Fight or Flight : recall sur ma propre unité (en combat) | 167 |
| Solari Shieldbearer : stun sur ma propre unité | 151 |
| Piercing Light : dmg sur ma propre unité | 70 |
| Improvised Projectile : dmg sur ma propre unité | 50 |
| Rebuke : hand sur ma propre unité (en combat) | 23 |
| Wind and Ghosts : hand sur ma propre unité (en combat) | 2 |

## Essais de cette session

| # | Changement | Score du challenger | Résultat |
|---|---|---|---|
| 1 | margin 1.5 → 1.44 | 51.5 % sur 600 | rejeté |
| 2 | play 1.2 → 1.056, bv_gank 0.6 → 0.516, marginLethal 2.5 → 3.956 | 48.3 % sur 200 | rejeté |
| 3 | st_ctrl 2.192 → 1.862, st_might 0.6 → 0.83, ab 0.5 → 0.52 | 50.5 % sur 200 | rejeté |
| 4 | st_ctrl 2.192 → 1.9, ev_might 0.6 → 0.744, st_runes 0.404 → 0.524 | 49.5 % sur 400 | rejeté |
| 5 | uv_gank 0.5 → 0.524, uv_kw 1.2 → 0.955, ev_ctrl 1.5 → 1.336 | 48.8 % sur 200 | rejeté |
| 6 | marginLethal 2.5 → 1.985, ev_ctrl 1.5 → 1.293 | 51.3 % sur 400 | rejeté |
| 7 | st_ctrl 2.192 → 2.345, ev_ctrl 1.5 → 1.783 | 51.3 % sur 400 | rejeté |
| 8 | bv_gank 0.6 → 0.993, st_ctrl 2.192 → 1.408, ab 0.5 → 0.797 | 51.4 % sur 400 | rejeté |
| 9 | uv_adv 1.5 → 1.518, ev_drew 0.8 → 1.162 | 51.0 % sur 400 | rejeté |
| 10 | ev_might 0.6 → 0.81, ev_drew 0.8 → 0.395 | 51.4 % sur 400 | rejeté |
| 11 | st_near 2 → 2.058, bv_gank 0.6 → 0.707 | 49.0 % sur 200 | rejeté |
| 12 | st_near 2 → 1.72 | 47.3 % sur 200 | rejeté |
| 13 | uv_kw 1.2 → 1.214, st_near 2 → 2.096, st_hand 0.8 → 0.627 | 51.9 % sur 400 | rejeté |
| 14 | st_might 0.6 → 0.448 | 48.0 % sur 200 | rejeté |
| 15 | st_near 2 → 1.759, ev_drew 0.8 → 1.255, st_hand 0.8 → 0.824 | 46.8 % sur 200 | rejeté |
| 16 | uv_adv 1.5 → 1.759, bv_gank 0.6 → 0.664, uv_gank 0.5 → 0.469 | 46.8 % sur 200 | rejeté |
| 17 | ev_drew 0.8 → 0.877, ev_ctrl 1.5 → 1.23, st_ctrl 2.192 → 1.571 | 52.5 % sur 600 | rejeté |
| 18 | ev_drew 0.8 → 0.627 | 55.0 % sur 600 | **adopté** |
| 19 | ev_might 0.6 → 0.408, uv_tank 1 → 1.078 | 46.0 % sur 200 | rejeté |
| 20 | uv_adv 1.5 → 1.601, ev_might 0.6 → 0.515, margin 1.5 → 1.187 | 52.3 % sur 400 | rejeté |
| 21 | ev_ctrl 1.5 → 1.055, ev_units 0.3 → 0.406 | 52.1 % sur 600 | rejeté |
| 22 | uv_gank 0.5 → 0.401, st_hand 0.8 → 0.748 | 52.4 % sur 400 | rejeté |
| 23 | bv_gank 0.6 → 0.788, st_might 0.6 → 0.511 | 43.5 % sur 200 | rejeté |
| 24 | st_might 0.6 → 0.531 | 48.8 % sur 200 | rejeté |
| 25 | trap 0.26 → 0.246 | 47.3 % sur 200 | rejeté |
| 26 | st_might 0.6 → 0.964, uv_ready 0.8 → 1.271, uv_gank 0.5 → 0.529 | 46.0 % sur 200 | rejeté |
| 27 | st_near 2 → 3.321, uv_adv 1.5 → 1.009 | 48.9 % sur 400 | rejeté |
| 28 | uv_tank 1 → 1.2, ev_drew 0.627 → 0.417, uv_ready 0.8 → 0.668 | 51.4 % sur 600 | rejeté |
| 29 | uv_kw 1.2 → 2.252 | 50.3 % sur 400 | rejeté |
| 30 | marginLethal 2.5 → 1.658, trap 0.26 → 0.351, uv_adv 1.5 → 1.136 | 44.8 % sur 200 | rejeté |
| 31 | st_near 2 → 2.324 | 50.3 % sur 200 | rejeté |
| 32 | uv_tank 1 → 0.661 | 51.9 % sur 400 | rejeté |
| 33 | ev_might 0.6 → 0.351, ev_units 0.3 → 0.145 | 47.5 % sur 200 | rejeté |
| 34 | uv_tank 1 → 1.582, uv_ready 0.8 → 0.636, uv_gank 0.5 → 0.467 | 48.5 % sur 200 | rejeté |
| 35 | st_hand 0.8 → 0.905, st_might 0.6 → 0.837 | 47.8 % sur 200 | rejeté |
| 36 | ev_units 0.3 → 0.276 | 49.8 % sur 200 | rejeté |
| 37 | ev_ctrl 1.5 → 1.277, play 1.2 → 0.74 | 52.3 % sur 400 | rejeté |
| 38 | marginLethal 2.5 → 3.276, ev_drew 0.627 → 0.398 | 51.8 % sur 600 | rejeté |
| 39 | ev_drew 0.627 → 0.58 | 49.6 % sur 600 | rejeté |
| 40 | ev_units 0.3 → 0.286 | 50.0 % sur 200 | rejeté |
| 41 | uv_tank 1 → 1.087, st_hand 0.8 → 1.338, st_runes 0.404 → 0.487 | 52.3 % sur 400 | rejeté |
| 42 | uv_ready 0.8 → 0.927, bv_gank 0.6 → 0.39 | 48.8 % sur 200 | rejeté |
| 43 | ev_might 0.6 → 0.786, st_might 0.6 → 0.4, margin 1.5 → 1.591 | 47.0 % sur 200 | rejeté |
| 44 | play 1.2 → 1.082, ev_units 0.3 → 0.209, ev_drew 0.627 → 0.799 | 52.6 % sur 400 | rejeté |
| 45 | ev_might 0.6 → 0.785, ev_units 0.3 → 0.281, st_hand 0.8 → 1.356 | 48.5 % sur 200 | rejeté |
| 46 | uv_adv 1.5 → 2.871 | 50.5 % sur 400 | rejeté |
| 47 | st_might 0.6 → 0.773, bv_gank 0.6 → 0.781 | 49.3 % sur 200 | rejeté |
| 48 | st_might 0.6 → 0.968 | 48.5 % sur 200 | rejeté |
| 49 | uv_kw 1.2 → 1.273, uv_champ 1 → 0.42, ab 0.5 → 0.558 | 48.5 % sur 200 | rejeté |
| 50 | st_might 0.6 → 0.659, uv_gank 0.5 → 0.696, st_near 2 → 2.066 | 56.1 % sur 600 | **adopté** |
| 51 | ev_might 0.6 → 0.553, ev_units 0.3 → 0.382 | 50.5 % sur 200 | rejeté |
| 52 | ev_might 0.6 → 0.563, st_ctrl 2.192 → 1.772, ev_drew 0.627 → 0.624 | 51.0 % sur 400 | rejeté |
| 53 | trap 0.26 → 0.237, margin 1.5 → 1.435 | 49.8 % sur 400 | rejeté |
| 54 | remPen 0.6 → 0.499, uv_tank 1 → 1.62 | 50.9 % sur 400 | rejeté |
| 55 | ev_units 0.3 → 0.349 | 44.5 % sur 200 | rejeté |
| 56 | ab 0.5 → 0.589, ev_might 0.6 → 0.532 | 50.5 % sur 200 | rejeté |
| 57 | ev_units 0.3 → 0.236 | 50.1 % sur 400 | rejeté |
| 58 | ab 0.5 → 0.55, remPen 0.6 → 0.691, st_near 2.066 → 1.309 | 48.5 % sur 200 | rejeté |
| 59 | st_near 2.066 → 3.48, ev_ctrl 1.5 → 1.648, st_might 0.659 → 1.058 | 46.0 % sur 200 | rejeté |
| 60 | uv_kw 1.2 → 0.734 | 48.5 % sur 200 | rejeté |
| 61 | ev_might 0.6 → 0.91 | 52.3 % sur 600 | rejeté |
| 62 | uv_tank 1 → 0.563, ev_ctrl 1.5 → 0.835, st_hand 0.8 → 0.522 | 45.0 % sur 200 | rejeté |
| 63 | st_might 0.659 → 0.555 | 48.3 % sur 200 | rejeté |
| 64 | st_might 0.659 → 0.777, uv_champ 1 → 1.023 | 46.5 % sur 200 | rejeté |
| 65 | ev_might 0.6 → 0.405, ev_units 0.3 → 0.236 | 44.8 % sur 200 | rejeté |
| 66 | bv_gank 0.6 → 0.336 | 49.5 % sur 200 | rejeté |
| 67 | ev_units 0.3 → 0.598 | 50.8 % sur 400 | rejeté |
| 68 | ev_might 0.6 → 0.604 | 50.3 % sur 200 | rejeté |
| 69 | ab 0.5 → 0.476 | 46.5 % sur 200 | rejeté |
| 70 | uv_adv 1.5 → 1.317, st_might 0.659 → 0.776 | 48.0 % sur 200 | rejeté |
| 71 | uv_gank 0.696 → 0.692 | 50.9 % sur 400 | rejeté |
| 72 | bv_gank 0.6 → 0.465, ev_ctrl 1.5 → 2.391, ev_units 0.3 → 0.46 | 47.3 % sur 200 | rejeté |
| 73 | ev_might 0.6 → 0.749, uv_tank 1 → 0.666, ev_units 0.3 → 0.244 | 50.5 % sur 200 | rejeté |
| 74 | st_runes 0.404 → 0.418, st_might 0.659 → 0.575 | 48.0 % sur 200 | rejeté |
| 75 | st_hand 0.8 → 0.526, uv_gank 0.696 → 0.582, uv_ready 0.8 → 0.793 | 50.5 % sur 200 | rejeté |
| 76 | uv_tank 1 → 0.63, ev_ctrl 1.5 → 0.872, ev_might 0.6 → 0.294 | 52.5 % sur 400 | rejeté |
| 77 | ev_might 0.6 → 0.733, marginLethal 2.5 → 3.992, ev_units 0.3 → 0.329 | 49.0 % sur 200 | rejeté |
| 78 | uv_gank 0.696 → 0.873, st_ctrl 2.192 → 2.685, margin 1.5 → 1.296 | 50.5 % sur 200 | rejeté |
| 79 | margin 1.5 → 2.231, ev_ctrl 1.5 → 1.636 | 46.0 % sur 200 | rejeté |
| 80 | ev_might 0.6 → 0.701, st_runes 0.404 → 0.407, ab 0.5 → 0.575 | 51.6 % sur 400 | rejeté |
| 81 | st_ctrl 2.192 → 2.973, ev_might 0.6 → 0.961, st_near 2.066 → 3.807 | 51.5 % sur 400 | rejeté |
| 82 | uv_adv 1.5 → 0.845 | 49.3 % sur 200 | rejeté |
| 83 | st_runes 0.404 → 0.358 | 50.8 % sur 400 | rejeté |
| 84 | play 1.2 → 1.539 | 48.5 % sur 200 | rejeté |
| 85 | st_ctrl 2.192 → 1.772 | 50.3 % sur 200 | rejeté |
| 86 | marginLethal 2.5 → 2.913, uv_adv 1.5 → 1.431, remPen 0.6 → 0.783 | 52.8 % sur 400 | rejeté |
| 87 | ev_drew 0.627 → 0.486 | 50.1 % sur 400 | rejeté |
| 88 | st_might 0.659 → 0.603 | 48.0 % sur 200 | rejeté |
| 89 | uv_ready 0.8 → 0.691 | 49.8 % sur 200 | rejeté |
| 90 | uv_ready 0.8 → 1.265, marginLethal 2.5 → 2.282 | 51.3 % sur 600 | rejeté |
| 91 | uv_adv 1.5 → 1.599, st_might 0.659 → 0.789 | 48.5 % sur 200 | rejeté |
| 92 | uv_adv 1.5 → 1.19, st_near 2.066 → 1.531 | 51.9 % sur 600 | rejeté |
| 93 | uv_tank 1 → 1.055 | 51.8 % sur 400 | rejeté |
| 94 | uv_tank 1 → 1.029 | 53.8 % sur 600 | rejeté |
| 95 | ev_ctrl 1.5 → 1.931 | 47.3 % sur 200 | rejeté |
| 96 | ev_ctrl 1.5 → 1.085 | 50.5 % sur 400 | rejeté |
| 97 | uv_champ 1 → 1.01, uv_ready 0.8 → 0.658, ev_might 0.6 → 0.487 | 47.3 % sur 200 | rejeté |
| 98 | uv_champ 1 → 0.843, st_hand 0.8 → 0.786 | 48.8 % sur 200 | rejeté |
| 99 | uv_gank 0.696 → 0.591, play 1.2 → 0.855, ev_drew 0.627 → 0.392 | 50.3 % sur 200 | rejeté |
| 100 | ev_might 0.6 → 0.508, ev_drew 0.627 → 0.65 | 47.5 % sur 200 | rejeté |
| 101 | play 1.2 → 2.311, uv_ready 0.8 → 1.143, st_hand 0.8 → 0.938 | 49.1 % sur 400 | rejeté |
| 102 | st_near 2.066 → 2.201 | 47.3 % sur 200 | rejeté |
| 103 | uv_adv 1.5 → 1.068 | 46.5 % sur 200 | rejeté |
| 104 | st_ctrl 2.192 → 2.675, ev_might 0.6 → 0.543 | 48.0 % sur 200 | rejeté |
| 105 | remPen 0.6 → 0.614, st_might 0.659 → 0.959 | 49.1 % sur 400 | rejeté |
| 106 | st_ctrl 2.192 → 2.45, st_might 0.659 → 0.502, bv_gank 0.6 → 0.844 | 49.8 % sur 200 | rejeté |
| 107 | marginLethal 2.5 → 3.079, st_ctrl 2.192 → 2, ev_might 0.6 → 0.529 | 52.4 % sur 400 | rejeté |
| 108 | ev_might 0.6 → 0.471 | 54.7 % sur 600 | **adopté** |
| 109 | margin 1.5 → 1.136 | 49.3 % sur 200 | rejeté |
| 110 | ev_might 0.471 → 0.376, uv_ready 0.8 → 0.958, st_hand 0.8 → 0.466 | 46.0 % sur 200 | rejeté |
| 111 | uv_ready 0.8 → 0.619 | 49.5 % sur 200 | rejeté |
| 112 | st_ctrl 2.192 → 2.088, ab 0.5 → 0.317, remPen 0.6 → 0.631 | 51.6 % sur 400 | rejeté |
| 113 | st_near 2.066 → 1.044, ev_might 0.471 → 0.484, st_ctrl 2.192 → 2.46 | 52.6 % sur 400 | rejeté |
| 114 | st_hand 0.8 → 0.859, remPen 0.6 → 0.431, st_might 0.659 → 0.681 | 48.8 % sur 400 | rejeté |
| 115 | uv_gank 0.696 → 0.647, ev_might 0.471 → 0.363, ab 0.5 → 0.422 | 52.1 % sur 600 | rejeté |
| 116 | st_might 0.659 → 0.55 | 48.4 % sur 400 | rejeté |
| 117 | ev_units 0.3 → 0.431, st_ctrl 2.192 → 2.687 | 48.5 % sur 200 | rejeté |
| 118 | ev_drew 0.627 → 0.731, ev_might 0.471 → 0.464 | 48.5 % sur 200 | rejeté |
| 119 | st_might 0.659 → 0.767 | 52.8 % sur 400 | rejeté |
| 120 | ev_might 0.471 → 0.404, uv_gank 0.696 → 0.556, st_ctrl 2.192 → 2.314 | 45.5 % sur 200 | rejeté |
| 121 | ev_ctrl 1.5 → 1.587, st_near 2.066 → 2.707 | 47.3 % sur 200 | rejeté |
| 122 | ev_might 0.471 → 0.31 | 49.6 % sur 400 | rejeté |
| 123 | uv_gank 0.696 → 0.755 | 47.8 % sur 200 | rejeté |
| 124 | play 1.2 → 0.837, bv_gank 0.6 → 0.887 | 46.8 % sur 200 | rejeté |
| 125 | play 1.2 → 1.835, ev_ctrl 1.5 → 0.871 | 49.0 % sur 200 | rejeté |
| 126 | ev_ctrl 1.5 → 1.295 | 52.6 % sur 400 | rejeté |
| 127 | uv_gank 0.696 → 0.604, ev_might 0.471 → 0.402 | 49.5 % sur 200 | rejeté |
| 128 | ev_drew 0.627 → 0.812, ev_units 0.3 → 0.321 | 47.3 % sur 200 | rejeté |
| 129 | ev_units 0.3 → 0.338, st_hand 0.8 → 0.454, ab 0.5 → 0.426 | 43.0 % sur 200 | rejeté |
| 130 | uv_tank 1 → 0.767, ab 0.5 → 0.4, uv_champ 1 → 0.649 | 46.5 % sur 200 | rejeté |
| 131 | ev_drew 0.627 → 0.408 | 49.0 % sur 200 | rejeté |
| 132 | st_ctrl 2.192 → 1.919, st_might 0.659 → 0.92 | 46.5 % sur 200 | rejeté |
| 133 | ev_drew 0.627 → 1.004, uv_tank 1 → 0.695, remPen 0.6 → 0.488 | 45.0 % sur 200 | rejeté |
| 134 | st_ctrl 2.192 → 3.381 | 51.5 % sur 400 | rejeté |
| 135 | uv_kw 1.2 → 1.071, ev_drew 0.627 → 1.04 | 52.8 % sur 400 | rejeté |
| 136 | ab 0.5 → 0.434, ev_drew 0.627 → 0.771 | 49.0 % sur 200 | rejeté |
| 137 | play 1.2 → 0.773, st_near 2.066 → 1.45 | 50.0 % sur 200 | rejeté |
| 138 | st_hand 0.8 → 0.593, uv_champ 1 → 1.255 | 48.5 % sur 400 | rejeté |
| 139 | ev_might 0.471 → 0.254 | 49.0 % sur 200 | rejeté |
| 140 | uv_champ 1 → 1.07 | 49.0 % sur 200 | rejeté |
| 141 | ev_might 0.471 → 0.392, ev_units 0.3 → 0.281 | 45.5 % sur 200 | rejeté |
| 142 | bv_gank 0.6 → 0.303 | 47.3 % sur 400 | rejeté |
| 143 | ev_units 0.3 → 0.292 | 50.0 % sur 200 | rejeté |
| 144 | marginLethal 2.5 → 2.445, trap 0.26 → 0.144, margin 1.5 → 1.506 | 48.5 % sur 400 | rejeté |
| 145 | ev_might 0.471 → 0.801, st_runes 0.404 → 0.81, margin 1.5 → 1.221 | 49.3 % sur 400 | rejeté |
| 146 | remPen 0.6 → 0.941, st_hand 0.8 → 1.013, marginLethal 2.5 → 2.504 | 47.0 % sur 200 | rejeté |
| 147 | trap 0.26 → 0.265 | 52.9 % sur 600 | rejeté |
| 148 | remPen 0.6 → 0.527, st_hand 0.8 → 0.799 | 51.9 % sur 400 | rejeté |
| 149 | remPen 0.6 → 0.825, uv_gank 0.696 → 1.104, st_runes 0.404 → 0.491 | 49.5 % sur 200 | rejeté |
| 150 | st_near 2.066 → 2.175, ev_ctrl 1.5 → 1.949 | 48.8 % sur 200 | rejeté |
| 151 | st_hand 0.8 → 0.606, uv_tank 1 → 0.981, uv_champ 1 → 1.416 | 46.8 % sur 200 | rejeté |
| 152 | ab 0.5 → 0.347, ev_might 0.471 → 0.416, marginLethal 2.5 → 2.156 | 50.0 % sur 200 | rejeté |
| 153 | remPen 0.6 → 0.575, uv_adv 1.5 → 2.123, ab 0.5 → 0.383 | 51.3 % sur 400 | rejeté |
| 154 | bv_gank 0.6 → 0.727, st_runes 0.404 → 0.487 | 45.0 % sur 200 | rejeté |
| 155 | marginLethal 2.5 → 2.681 | 52.9 % sur 400 | rejeté |
| 156 | ab 0.5 → 0.402 | 47.8 % sur 200 | rejeté |
| 157 | ev_drew 0.627 → 0.726, uv_ready 0.8 → 0.396, st_ctrl 2.192 → 2.89 | 45.0 % sur 200 | rejeté |
| 158 | uv_ready 0.8 → 0.377, st_near 2.066 → 2.525, bv_gank 0.6 → 0.493 | 48.0 % sur 200 | rejeté |
| 159 | st_near 2.066 → 2.68, uv_ready 0.8 → 0.841 | 48.3 % sur 200 | rejeté |
| 160 | ev_might 0.471 → 0.379 | 44.8 % sur 200 | rejeté |
| 161 | ev_units 0.3 → 0.369, ev_might 0.471 → 0.479, st_ctrl 2.192 → 2.371 | 52.5 % sur 400 | rejeté |
| 162 | ev_units 0.3 → 0.255, ev_drew 0.627 → 0.553, st_ctrl 2.192 → 1.807 | 52.8 % sur 400 | rejeté |
| 163 | st_near 2.066 → 1.875, uv_champ 1 → 0.814 | 48.3 % sur 200 | rejeté |
| 164 | uv_tank 1 → 1.383, st_might 0.659 → 0.43, bv_gank 0.6 → 0.805 | 51.8 % sur 400 | rejeté |
| 165 | bv_gank 0.6 → 0.538 | 50.8 % sur 200 | rejeté |
| 166 | uv_champ 1 → 1.193, ev_might 0.471 → 0.501 | 51.0 % sur 400 | rejeté |
| 167 | ev_units 0.3 → 0.392, ev_drew 0.627 → 0.581, ab 0.5 → 0.471 | 46.0 % sur 200 | rejeté |
| 168 | st_runes 0.404 → 0.346, uv_ready 0.8 → 0.762 | 49.0 % sur 200 | rejeté |
| 169 | st_might 0.659 → 0.972 | 51.3 % sur 400 | rejeté |
| 170 | ab 0.5 → 0.906, ev_ctrl 1.5 → 1.177, ev_drew 0.627 → 0.617 | 49.0 % sur 200 | rejeté |
| 171 | st_ctrl 2.192 → 3.681, ev_might 0.471 → 0.732 | 47.8 % sur 200 | rejeté |
| 172 | st_ctrl 2.192 → 1.813 | 52.1 % sur 600 | rejeté |
| 173 | uv_tank 1 → 0.656, ev_might 0.471 → 0.447 | 48.5 % sur 200 | rejeté |
| 174 | uv_adv 1.5 → 1.527, uv_gank 0.696 → 1.046 | 50.3 % sur 200 | rejeté |
| 175 | uv_kw 1.2 → 1.556 | 49.3 % sur 200 | rejeté |
| 176 | trap 0.26 → 0.43, marginLethal 2.5 → 1.69, ab 0.5 → 0.492 | 46.8 % sur 200 | rejeté |
| 177 | ev_drew 0.627 → 0.523 | 50.8 % sur 200 | rejeté |
| 178 | ev_might 0.471 → 0.403, uv_ready 0.8 → 0.836 | 46.8 % sur 200 | rejeté |
| 179 | ev_might 0.471 → 0.427 | 50.3 % sur 200 | rejeté |
| 180 | ev_drew 0.627 → 0.91, st_might 0.659 → 1.072 | 53.8 % sur 600 | rejeté |
| 181 | ev_units 0.3 → 0.302, ev_might 0.471 → 0.409, uv_ready 0.8 → 1.147 | 48.3 % sur 200 | rejeté |
| 182 | ab 0.5 → 0.389, uv_ready 0.8 → 0.898, uv_adv 1.5 → 1.724 | 49.0 % sur 400 | rejeté |
| 183 | uv_champ 1 → 1.045, st_runes 0.404 → 0.332 | 50.8 % sur 200 | rejeté |
| 184 | uv_champ 1 → 1.422 | 50.3 % sur 200 | rejeté |
| 185 | uv_adv 1.5 → 2.239, ev_might 0.471 → 0.594, st_hand 0.8 → 0.648 | 39.5 % sur 200 | rejeté |
| 186 | ev_ctrl 1.5 → 2.047, st_hand 0.8 → 0.827, st_runes 0.404 → 0.467 | 48.9 % sur 400 | rejeté |
| 187 | uv_ready 0.8 → 0.965, bv_gank 0.6 → 0.406 | 50.8 % sur 400 | rejeté |
| 188 | margin 1.5 → 2.268, uv_gank 0.696 → 0.797, st_might 0.659 → 0.865 | 48.6 % sur 400 | rejeté |
| 189 | uv_adv 1.5 → 1.263 | 48.8 % sur 200 | rejeté |
| 190 | ev_ctrl 1.5 → 1.518 | 52.4 % sur 400 | rejeté |
| 191 | st_near 2.066 → 1.261 | 45.0 % sur 200 | rejeté |
| 192 | bv_gank 0.6 → 0.464, uv_ready 0.8 → 0.563 | 44.3 % sur 200 | rejeté |
| 193 | uv_tank 1 → 0.832 | 46.0 % sur 200 | rejeté |
| 194 | ev_might 0.471 → 0.755, st_ctrl 2.192 → 1.181, ab 0.5 → 0.691 | 46.8 % sur 200 | rejeté |
| 195 | ev_drew 0.627 → 0.383, ev_units 0.3 → 0.259, margin 1.5 → 2.158 | 49.3 % sur 200 | rejeté |
| 196 | uv_adv 1.5 → 1.359, uv_kw 1.2 → 1.841, ab 0.5 → 0.526 | 46.5 % sur 200 | rejeté |
| 197 | ev_might 0.471 → 0.472 | 47.0 % sur 200 | rejeté |
| 198 | play 1.2 → 1.051, ev_might 0.471 → 0.458, uv_adv 1.5 → 1.244 | 46.9 % sur 400 | rejeté |
| 199 | ev_ctrl 1.5 → 1.388, uv_adv 1.5 → 2.546, margin 1.5 → 2.052 | 47.5 % sur 200 | rejeté |
| 200 | remPen 0.6 → 0.788 | 49.0 % sur 200 | rejeté |
| 201 | uv_ready 0.8 → 1.04 | 50.4 % sur 400 | rejeté |
| 202 | uv_gank 0.696 → 0.679 | 47.5 % sur 200 | rejeté |
| 203 | trap 0.26 → 0.196, st_hand 0.8 → 0.678 | 47.0 % sur 200 | rejeté |
| 204 | uv_tank 1 → 1.174, uv_champ 1 → 0.947 | 47.5 % sur 200 | rejeté |
| 205 | uv_champ 1 → 1.579 | 50.0 % sur 400 | rejeté |
| 206 | ev_units 0.3 → 0.361 | 44.0 % sur 200 | rejeté |
| 207 | uv_tank 1 → 1.321, marginLethal 2.5 → 1.581 | 53.1 % sur 600 | rejeté |
| 208 | ab 0.5 → 0.383 | 51.5 % sur 400 | rejeté |
| 209 | trap 0.26 → 0.294, uv_champ 1 → 1.322 | 48.9 % sur 400 | rejeté |
| 210 | st_near 2.066 → 2.42, ev_units 0.3 → 0.294 | 51.0 % sur 400 | rejeté |
| 211 | st_hand 0.8 → 0.953 | 48.1 % sur 400 | rejeté |
| 212 | st_ctrl 2.192 → 1.442, st_hand 0.8 → 0.767, uv_tank 1 → 1.239 | 46.3 % sur 200 | rejeté |
| 213 | uv_gank 0.696 → 0.69, margin 1.5 → 1.149 | 50.8 % sur 200 | rejeté |
| 214 | trap 0.26 → 0.341, uv_champ 1 → 1.039, remPen 0.6 → 0.637 | 50.3 % sur 400 | rejeté |
| 215 | uv_adv 1.5 → 2.019, uv_champ 1 → 0.79, uv_tank 1 → 0.884 | 50.8 % sur 400 | rejeté |
| 216 | st_might 0.659 → 0.431, ev_ctrl 1.5 → 0.937, ab 0.5 → 0.496 | 49.5 % sur 200 | rejeté |
| 217 | ev_might 0.471 → 0.588, ev_units 0.3 → 0.236 | 47.0 % sur 200 | rejeté |
| 218 | margin 1.5 → 2.239 | 44.8 % sur 200 | rejeté |
| 219 | bv_gank 0.6 → 0.871 | 45.0 % sur 200 | rejeté |
| 220 | st_hand 0.8 → 0.589, uv_champ 1 → 0.943 | 50.8 % sur 200 | rejeté |
| 221 | margin 1.5 → 1.263, play 1.2 → 0.929 | 51.5 % sur 400 | rejeté |
| 222 | st_hand 0.8 → 0.588, trap 0.26 → 0.175 | 47.3 % sur 200 | rejeté |
| 223 | uv_adv 1.5 → 1.819 | 48.0 % sur 200 | rejeté |
| 224 | uv_champ 1 → 2.477, ev_ctrl 1.5 → 1.209, ab 0.5 → 0.628 | 52.0 % sur 400 | rejeté |
| 225 | margin 1.5 → 1.637 | 50.5 % sur 200 | rejeté |
| 226 | uv_kw 1.2 → 1.452 | 50.3 % sur 200 | rejeté |
| 227 | st_might 0.659 → 0.589, st_runes 0.404 → 0.429, uv_adv 1.5 → 1.375 | 51.5 % sur 600 | rejeté |
| 228 | ev_ctrl 1.5 → 1.372 | 49.0 % sur 200 | rejeté |
| 229 | st_might 0.659 → 0.931, remPen 0.6 → 0.785 | 50.5 % sur 200 | rejeté |
| 230 | st_near 2.066 → 1.773, ev_drew 0.627 → 0.389, st_ctrl 2.192 → 2.59 | 50.5 % sur 200 | rejeté |
| 231 | ev_might 0.471 → 0.531, st_might 0.659 → 0.71 | 48.1 % sur 400 | rejeté |
| 232 | ev_drew 0.627 → 0.477, uv_gank 0.696 → 0.588, remPen 0.6 → 0.935 | 50.8 % sur 200 | rejeté |
| 233 | trap 0.26 → 0.211, ev_might 0.471 → 0.572 | 46.8 % sur 200 | rejeté |
| 234 | margin 1.5 → 1.951, play 1.2 → 1.204 | 46.3 % sur 200 | rejeté |
| 235 | st_near 2.066 → 1.793, ev_drew 0.627 → 0.676, remPen 0.6 → 0.447 | 49.5 % sur 400 | rejeté |
| 236 | bv_gank 0.6 → 1.024, uv_gank 0.696 → 0.527 | 45.5 % sur 200 | rejeté |
| 237 | marginLethal 2.5 → 2.378, ab 0.5 → 0.468, st_runes 0.404 → 0.575 | 50.3 % sur 200 | rejeté |
| 238 | st_might 0.659 → 0.957 | 46.8 % sur 200 | rejeté |
| 239 | ev_might 0.471 → 0.485 | 48.0 % sur 200 | rejeté |
| 240 | st_near 2.066 → 1.905, uv_adv 1.5 → 1.025 | 50.1 % sur 400 | rejeté |
| 241 | uv_adv 1.5 → 1.143, marginLethal 2.5 → 2.451, remPen 0.6 → 0.999 | 50.5 % sur 200 | rejeté |
| 242 | uv_champ 1 → 1.012 | 49.3 % sur 200 | rejeté |
| 243 | ev_ctrl 1.5 → 1.117, st_near 2.066 → 1.984 | 51.9 % sur 400 | rejeté |
| 244 | st_hand 0.8 → 0.505 | 48.0 % sur 200 | rejeté |
| 245 | uv_gank 0.696 → 0.542, st_hand 0.8 → 0.737 | 48.5 % sur 200 | rejeté |
| 246 | uv_kw 1.2 → 1.593 | 49.8 % sur 400 | rejeté |
| 247 | ab 0.5 → 0.635 | 47.3 % sur 200 | rejeté |
| 248 | ev_might 0.471 → 0.353, st_might 0.659 → 0.659 | 50.0 % sur 200 | rejeté |
| 249 | trap 0.26 → 0.125 | 50.5 % sur 200 | rejeté |
| 250 | st_near 2.066 → 3.128, uv_ready 0.8 → 1.181 | 46.3 % sur 200 | rejeté |
| 251 | uv_gank 0.696 → 0.462, st_near 2.066 → 1.415 | 44.8 % sur 200 | rejeté |
| 252 | bv_gank 0.6 → 0.489, uv_gank 0.696 → 0.512, ev_ctrl 1.5 → 0.606 | 49.5 % sur 200 | rejeté |
| 253 | bv_gank 0.6 → 0.615, uv_champ 1 → 0.746, marginLethal 2.5 → 1.738 | 48.5 % sur 200 | rejeté |
| 254 | uv_tank 1 → 1.739, marginLethal 2.5 → 1.738 | 48.0 % sur 400 | rejeté |
| 255 | st_near 2.066 → 2.637, ev_drew 0.627 → 0.446 | 50.5 % sur 200 | rejeté |
| 256 | uv_tank 1 → 1.087, uv_gank 0.696 → 0.82 | 50.0 % sur 200 | rejeté |
| 257 | uv_tank 1 → 0.881 | 46.0 % sur 200 | rejeté |
| 258 | st_hand 0.8 → 1.106, bv_gank 0.6 → 0.922, st_ctrl 2.192 → 3.215 | 51.9 % sur 400 | rejeté |
| 259 | uv_adv 1.5 → 1.061 | 51.5 % sur 400 | rejeté |
| 260 | st_hand 0.8 → 0.661, st_might 0.659 → 1.098, ev_might 0.471 → 0.299 | 51.1 % sur 400 | rejeté |
| 261 | st_near 2.066 → 1.698, play 1.2 → 1.145 | 48.0 % sur 200 | rejeté |
| 262 | uv_kw 1.2 → 0.833, st_might 0.659 → 1.831 | 51.9 % sur 400 | rejeté |
| 263 | trap 0.26 → 0.199 | 48.3 % sur 200 | rejeté |
| 264 | uv_ready 0.8 → 0.694, st_ctrl 2.192 → 2.363 | 49.5 % sur 200 | rejeté |
| 265 | uv_ready 0.8 → 1.125, uv_kw 1.2 → 1.125, ev_units 0.3 → 0.354 | 45.0 % sur 200 | rejeté |
| 266 | ev_might 0.471 → 0.465 | 50.8 % sur 200 | rejeté |
| 267 | ev_drew 0.627 → 0.38 | 49.0 % sur 200 | rejeté |
| 268 | ev_drew 0.627 → 0.548, ev_ctrl 1.5 → 1.046, trap 0.26 → 0.386 | 45.8 % sur 200 | rejeté |
| 269 | ab 0.5 → 0.431, uv_kw 1.2 → 1.229 | 49.3 % sur 200 | rejeté |
| 270 | ev_ctrl 1.5 → 1.209, uv_adv 1.5 → 1.722 | 49.5 % sur 400 | rejeté |
| 271 | margin 1.5 → 2.1 | 49.0 % sur 200 | rejeté |
| 272 | st_might 0.659 → 0.542, uv_adv 1.5 → 1.631 | 50.9 % sur 400 | rejeté |
| 273 | ev_units 0.3 → 0.338, bv_gank 0.6 → 0.7 | 48.3 % sur 200 | rejeté |
| 274 | st_hand 0.8 → 0.642, ev_might 0.471 → 0.312, uv_champ 1 → 1.094 | 46.5 % sur 200 | rejeté |
| 275 | ev_might 0.471 → 0.459 | 43.3 % sur 200 | rejeté |
| 276 | st_might 0.659 → 0.818, ev_drew 0.627 → 0.849, uv_gank 0.696 → 0.676 | 51.3 % sur 400 | rejeté |
| 277 | uv_kw 1.2 → 1.001, st_near 2.066 → 3.547 | 49.5 % sur 200 | rejeté |
| 278 | ev_drew 0.627 → 0.884 | 50.3 % sur 200 | rejeté |
| 279 | uv_ready 0.8 → 0.733 | 44.3 % sur 200 | rejeté |
| 280 | st_near 2.066 → 1.81, st_hand 0.8 → 0.803 | 46.0 % sur 200 | rejeté |
| 281 | marginLethal 2.5 → 2.108 | 47.0 % sur 200 | rejeté |
| 282 | ev_drew 0.627 → 0.402 | 52.3 % sur 600 | rejeté |
| 283 | st_might 0.659 → 0.36, margin 1.5 → 1.259 | 49.5 % sur 400 | rejeté |
| 284 | uv_adv 1.5 → 2.344, ev_drew 0.627 → 0.631, uv_gank 0.696 → 0.46 | 52.6 % sur 400 | rejeté |
| 285 | play 1.2 → 1.046, st_ctrl 2.192 → 2.407, st_might 0.659 → 0.694 | 42.3 % sur 200 | rejeté |
| 286 | st_near 2.066 → 1.794, uv_adv 1.5 → 0.749 | 49.5 % sur 200 | rejeté |
| 287 | uv_tank 1 → 0.732, bv_gank 0.6 → 0.579 | 50.0 % sur 200 | rejeté |
| 288 | ev_units 0.3 → 0.312 | 46.0 % sur 200 | rejeté |
| 289 | ab 0.5 → 0.321, st_hand 0.8 → 0.917, margin 1.5 → 1.417 | 52.6 % sur 600 | rejeté |
| 290 | uv_gank 0.696 → 0.672, ev_ctrl 1.5 → 1.429 | 50.0 % sur 200 | rejeté |
| 291 | remPen 0.6 → 0.487, st_runes 0.404 → 0.588, ev_ctrl 1.5 → 1.528 | 49.8 % sur 400 | rejeté |
| 292 | trap 0.26 → 0.238, ev_might 0.471 → 0.356 | 45.3 % sur 200 | rejeté |
| 293 | uv_adv 1.5 → 1.663, ev_units 0.3 → 0.306, ev_drew 0.627 → 0.683 | 50.4 % sur 600 | rejeté |
| 294 | ev_ctrl 1.5 → 3.104, st_runes 0.404 → 0.461 | 47.3 % sur 200 | rejeté |
| 295 | margin 1.5 → 1.384, st_hand 0.8 → 0.73, ev_might 0.471 → 0.453 | 50.8 % sur 200 | rejeté |
| 296 | uv_tank 1 → 0.894, play 1.2 → 0.962, st_hand 0.8 → 0.501 | 47.5 % sur 200 | rejeté |
| 297 | uv_tank 1 → 0.805, bv_gank 0.6 → 0.963 | 47.3 % sur 200 | rejeté |
| 298 | margin 1.5 → 1.709, ab 0.5 → 0.474, ev_ctrl 1.5 → 2.966 | 47.8 % sur 200 | rejeté |
| 299 | st_near 2.066 → 2.31, ev_drew 0.627 → 0.463, uv_gank 0.696 → 1.013 | 51.3 % sur 400 | rejeté |
| 300 | ev_might 0.471 → 0.485 | 47.3 % sur 200 | rejeté |
| 301 | uv_ready 0.8 → 0.518, margin 1.5 → 1.21 | 46.0 % sur 200 | rejeté |
| 302 | st_near 2.066 → 2.893, remPen 0.6 → 0.468 | 47.8 % sur 200 | rejeté |
| 303 | st_near 2.066 → 1.265, ev_might 0.471 → 0.389, uv_kw 1.2 → 1.256 | 49.5 % sur 200 | rejeté |
| 304 | st_ctrl 2.192 → 3.637, uv_tank 1 → 1.202 | 44.0 % sur 200 | rejeté |
| 305 | st_ctrl 2.192 → 1.624 | 50.5 % sur 200 | rejeté |
| 306 | ev_might 0.471 → 0.411, ev_units 0.3 → 0.193 | 49.5 % sur 200 | rejeté |
| 307 | trap 0.26 → 0.324, bv_gank 0.6 → 0.502 | 49.8 % sur 200 | rejeté |
| 308 | ev_might 0.471 → 0.57 | 52.8 % sur 600 | rejeté |
| 309 | ev_drew 0.627 → 0.8 | 52.1 % sur 400 | rejeté |
| 310 | st_hand 0.8 → 1.105, ev_ctrl 1.5 → 1.998, ev_units 0.3 → 0.222 | 52.3 % sur 400 | rejeté |
| 311 | st_ctrl 2.192 → 2.208 | 49.8 % sur 200 | rejeté |
| 312 | bv_gank 0.6 → 0.378, ev_units 0.3 → 0.335 | 49.3 % sur 200 | rejeté |
| 313 | margin 1.5 → 2.203, st_ctrl 2.192 → 3.007, ev_might 0.471 → 0.347 | 48.3 % sur 400 | rejeté |
| 314 | uv_adv 1.5 → 1.837, uv_ready 0.8 → 0.655, play 1.2 → 1.347 | 48.5 % sur 200 | rejeté |
| 315 | ev_drew 0.627 → 1.429, ev_might 0.471 → 0.323, uv_gank 0.696 → 0.635 | 48.8 % sur 200 | rejeté |
| 316 | st_might 0.659 → 0.761 | 50.8 % sur 400 | rejeté |
| 317 | uv_gank 0.696 → 0.555, st_ctrl 2.192 → 3.049 | 48.0 % sur 400 | rejeté |
| 318 | play 1.2 → 1.236 | 51.6 % sur 400 | rejeté |
| 319 | marginLethal 2.5 → 1.85, st_hand 0.8 → 0.35 | 50.5 % sur 400 | rejeté |
| 320 | st_might 0.659 → 1.151 | 46.5 % sur 200 | rejeté |
| 321 | trap 0.26 → 0.247 | 49.0 % sur 200 | rejeté |
| 322 | uv_champ 1 → 1.304, st_near 2.066 → 1.397 | 49.4 % sur 400 | rejeté |
| 323 | st_hand 0.8 → 0.808 | 46.3 % sur 200 | rejeté |
| 324 | bv_gank 0.6 → 0.686, st_hand 0.8 → 0.756 | 49.5 % sur 200 | rejeté |
| 325 | ev_might 0.471 → 0.874 | 49.8 % sur 400 | rejeté |
| 326 | trap 0.26 → 0.258, ev_might 0.471 → 0.275, margin 1.5 → 1.834 | 48.0 % sur 200 | rejeté |
| 327 | ev_drew 0.627 → 0.512, uv_adv 1.5 → 0.893 | 49.8 % sur 200 | rejeté |
| 328 | st_hand 0.8 → 0.981 | 50.5 % sur 200 | rejeté |
| 329 | margin 1.5 → 1.081, uv_adv 1.5 → 1.991, ev_might 0.471 → 0.547 | 40.0 % sur 200 | rejeté |
| 330 | uv_adv 1.5 → 1.895 | 47.8 % sur 200 | rejeté |
| 331 | ev_drew 0.627 → 0.623, ev_might 0.471 → 0.473 | 45.8 % sur 200 | rejeté |
| 332 | st_near 2.066 → 1.8, ev_units 0.3 → 0.251, st_ctrl 2.192 → 2.211 | 48.9 % sur 400 | rejeté |
| 333 | uv_adv 1.5 → 1.331, st_might 0.659 → 0.834 | 50.8 % sur 200 | rejeté |
| 334 | uv_adv 1.5 → 1.423, ev_ctrl 1.5 → 2.094 | 49.8 % sur 400 | rejeté |
| 335 | st_hand 0.8 → 0.763, bv_gank 0.6 → 0.328, st_runes 0.404 → 0.332 | 47.8 % sur 200 | rejeté |
| 336 | ev_drew 0.627 → 0.593, ev_might 0.471 → 0.402, uv_gank 0.696 → 0.578 | 48.0 % sur 200 | rejeté |
| 337 | uv_gank 0.696 → 0.609, st_hand 0.8 → 0.515, uv_ready 0.8 → 0.559 | 49.5 % sur 200 | rejeté |
| 338 | st_near 2.066 → 1.295 | 49.5 % sur 200 | rejeté |
| 339 | st_near 2.066 → 1.359, ev_drew 0.627 → 0.734, uv_kw 1.2 → 1.223 | 48.5 % sur 200 | rejeté |
| 340 | ab 0.5 → 0.56, uv_gank 0.696 → 1.048, ev_units 0.3 → 0.427 | 50.3 % sur 400 | rejeté |
| 341 | ev_might 0.471 → 0.403 | 47.5 % sur 200 | rejeté |
| 342 | ev_might 0.471 → 0.432, bv_gank 0.6 → 0.462, remPen 0.6 → 1.007 | 50.0 % sur 200 | rejeté |
| 343 | bv_gank 0.6 → 0.443, play 1.2 → 0.856, uv_gank 0.696 → 0.49 | 46.0 % sur 200 | rejeté |
| 344 | st_runes 0.404 → 0.42, bv_gank 0.6 → 0.842 | 50.3 % sur 200 | rejeté |
| 345 | ev_units 0.3 → 0.241 | 53.0 % sur 600 | rejeté |
| 346 | uv_gank 0.696 → 0.826, ev_ctrl 1.5 → 2.037 | 50.3 % sur 200 | rejeté |
| 347 | uv_adv 1.5 → 1.66, uv_tank 1 → 1.174 | 48.5 % sur 200 | rejeté |
| 348 | uv_gank 0.696 → 0.73 | 53.1 % sur 600 | rejeté |
| 349 | uv_ready 0.8 → 0.705 | 47.8 % sur 200 | rejeté |
| 350 | st_hand 0.8 → 0.919, uv_champ 1 → 1.36 | 44.8 % sur 200 | rejeté |
| 351 | st_hand 0.8 → 0.785, ev_ctrl 1.5 → 1.164 | 46.3 % sur 400 | rejeté |
| 352 | uv_adv 1.5 → 1.119, st_ctrl 2.192 → 3.736, ab 0.5 → 0.754 | 44.8 % sur 200 | rejeté |
| 353 | uv_kw 1.2 → 0.972 | 49.5 % sur 200 | rejeté |
| 354 | uv_tank 1 → 0.775, bv_gank 0.6 → 0.685 | 48.0 % sur 200 | rejeté |
| 355 | uv_gank 0.696 → 0.665, ev_might 0.471 → 0.378 | 48.9 % sur 400 | rejeté |
| 356 | uv_kw 1.2 → 1.389, uv_gank 0.696 → 0.765 | 46.0 % sur 200 | rejeté |
| 357 | uv_gank 0.696 → 0.727, st_ctrl 2.192 → 2.834, margin 1.5 → 1.889 | 52.4 % sur 400 | rejeté |
| 358 | ev_ctrl 1.5 → 1.54, uv_kw 1.2 → 0.605, st_runes 0.404 → 0.627 | 49.0 % sur 200 | rejeté |
| 359 | uv_champ 1 → 1.118, st_ctrl 2.192 → 2.636, uv_tank 1 → 1.033 | 46.5 % sur 200 | rejeté |
| 360 | uv_champ 1 → 1.367 | 50.0 % sur 200 | rejeté |
| 361 | bv_gank 0.6 → 0.331, uv_tank 1 → 0.815 | 46.0 % sur 200 | rejeté |
| 362 | st_might 0.659 → 0.405 | 50.8 % sur 200 | rejeté |
| 363 | uv_tank 1 → 0.661 | 47.0 % sur 200 | rejeté |
| 364 | ev_ctrl 1.5 → 1.602, uv_tank 1 → 1.432, st_might 0.659 → 1.02 | 49.3 % sur 200 | rejeté |
| 365 | ev_drew 0.627 → 0.547, ev_ctrl 1.5 → 1.416, trap 0.26 → 0.273 | 48.3 % sur 200 | rejeté |
| 366 | ev_might 0.471 → 0.645 | 48.1 % sur 400 | rejeté |
| 367 | ev_drew 0.627 → 0.503, trap 0.26 → 0.215 | 47.0 % sur 200 | rejeté |
| 368 | ev_might 0.471 → 0.406, ev_units 0.3 → 0.422, uv_tank 1 → 1.383 | 46.3 % sur 200 | rejeté |
| 369 | st_hand 0.8 → 0.817 | 48.5 % sur 200 | rejeté |
| 370 | uv_gank 0.696 → 0.828, ev_might 0.471 → 0.568, uv_adv 1.5 → 2.089 | 46.5 % sur 200 | rejeté |
| 371 | ab 0.5 → 0.686, st_hand 0.8 → 0.651 | 47.0 % sur 200 | rejeté |
| 372 | st_ctrl 2.192 → 2.02 | 47.0 % sur 200 | rejeté |
| 373 | ev_ctrl 1.5 → 1.393 | 47.5 % sur 200 | rejeté |
| 374 | uv_adv 1.5 → 1.295, remPen 0.6 → 0.525 | 49.5 % sur 200 | rejeté |
| 375 | uv_gank 0.696 → 0.735, uv_kw 1.2 → 1.08, ab 0.5 → 0.559 | 41.0 % sur 200 | rejeté |
| 376 | ab 0.5 → 0.609 | 49.8 % sur 400 | rejeté |
| 377 | ev_might 0.471 → 0.331 | 47.3 % sur 200 | rejeté |
| 378 | st_might 0.659 → 0.389, st_hand 0.8 → 1.212 | 49.8 % sur 200 | rejeté |
| 379 | st_ctrl 2.192 → 2.08, st_might 0.659 → 0.544 | 54.3 % sur 600 | rejeté |
| 380 | uv_adv 1.5 → 1.694, ev_ctrl 1.5 → 1.583 | 52.2 % sur 600 | rejeté |
| 381 | bv_gank 0.6 → 0.781, play 1.2 → 1.656 | 53.1 % sur 600 | rejeté |
| 382 | trap 0.26 → 0.245, uv_tank 1 → 0.528 | 50.5 % sur 200 | rejeté |
| 383 | ev_might 0.471 → 0.402, uv_tank 1 → 1.188 | 50.5 % sur 200 | rejeté |
| 384 | uv_gank 0.696 → 0.722, ev_ctrl 1.5 → 1.131, uv_adv 1.5 → 0.865 | 45.5 % sur 200 | rejeté |
| 385 | ev_might 0.471 → 0.422 | 49.5 % sur 200 | rejeté |
| 386 | st_might 0.659 → 0.966 | 45.3 % sur 200 | rejeté |
| 387 | st_hand 0.8 → 0.966, st_ctrl 2.192 → 2.326 | 55.2 % sur 600 | **adopté** |
| 388 | st_near 2.066 → 3.162, st_runes 0.404 → 0.438 | 50.3 % sur 200 | rejeté |
| 389 | ab 0.5 → 0.271, ev_might 0.471 → 0.36, ev_units 0.3 → 0.285 | 48.5 % sur 200 | rejeté |
| 390 | remPen 0.6 → 0.546, bv_gank 0.6 → 0.52 | 50.8 % sur 600 | rejeté |
| 391 | ab 0.5 → 0.708, st_near 2.066 → 1.911 | 50.3 % sur 200 | rejeté |
| 392 | uv_kw 1.2 → 1.283 | 47.3 % sur 200 | rejeté |
| 393 | ev_drew 0.627 → 0.972, ev_ctrl 1.5 → 1.097 | 50.3 % sur 400 | rejeté |
| 394 | ev_might 0.471 → 0.296, uv_tank 1 → 0.867 | 49.5 % sur 200 | rejeté |
| 395 | st_hand 0.966 → 1.084, uv_tank 1 → 1.218, ab 0.5 → 0.397 | 49.0 % sur 200 | rejeté |
| 396 | ev_drew 0.627 → 0.445, margin 1.5 → 1.393, bv_gank 0.6 → 0.657 | 49.3 % sur 200 | rejeté |
| 397 | st_ctrl 2.326 → 3.708, uv_champ 1 → 0.52, st_hand 0.966 → 1.125 | 51.0 % sur 600 | rejeté |
| 398 | st_ctrl 2.326 → 3.867, uv_tank 1 → 0.994 | 51.9 % sur 400 | rejeté |
| 399 | trap 0.26 → 0.335 | 48.5 % sur 200 | rejeté |
| 400 | uv_ready 0.8 → 1.416, play 1.2 → 1.948 | 47.5 % sur 200 | rejeté |
| 401 | remPen 0.6 → 0.617 | 55.3 % sur 600 | **adopté** |
| 402 | ev_ctrl 1.5 → 0.679, ab 0.5 → 0.396, uv_tank 1 → 0.909 | 47.5 % sur 200 | rejeté |
| 403 | uv_ready 0.8 → 1.104 | 48.5 % sur 200 | rejeté |
| 404 | st_hand 0.966 → 0.697, uv_champ 1 → 0.991 | 49.0 % sur 200 | rejeté |
| 405 | ev_might 0.471 → 0.581, remPen 0.617 → 0.478, bv_gank 0.6 → 0.328 | 50.3 % sur 200 | rejeté |
| 406 | ev_drew 0.627 → 0.634 | 49.3 % sur 200 | rejeté |
| 407 | uv_adv 1.5 → 1.441 | 51.0 % sur 400 | rejeté |
| 408 | ev_ctrl 1.5 → 2.551, uv_gank 0.696 → 0.566 | 52.2 % sur 600 | rejeté |
| 409 | play 1.2 → 1.571, remPen 0.617 → 0.738 | 50.0 % sur 200 | rejeté |
| 410 | uv_tank 1 → 0.807, st_hand 0.966 → 1.126 | 53.8 % sur 600 | rejeté |
| 411 | st_near 2.066 → 2.792, st_runes 0.404 → 0.586 | 51.5 % sur 400 | rejeté |
| 412 | ev_ctrl 1.5 → 1.258 | 49.0 % sur 200 | rejeté |
| 413 | st_might 0.659 → 0.508, uv_tank 1 → 0.89, ev_might 0.471 → 0.439 | 51.8 % sur 400 | rejeté |
| 414 | ev_ctrl 1.5 → 0.842 | 48.5 % sur 400 | rejeté |
| 415 | uv_tank 1 → 1.059, ev_units 0.3 → 0.186, ev_might 0.471 → 0.384 | 48.5 % sur 200 | rejeté |
| 416 | st_ctrl 2.326 → 1.239, st_near 2.066 → 1.357 | 50.5 % sur 200 | rejeté |
| 417 | bv_gank 0.6 → 0.629, uv_kw 1.2 → 1.505 | 49.0 % sur 200 | rejeté |
| 418 | uv_champ 1 → 0.724, ev_ctrl 1.5 → 2.398, uv_tank 1 → 0.939 | 45.0 % sur 200 | rejeté |
| 419 | uv_ready 0.8 → 0.947 | 55.9 % sur 600 | **adopté** |
| 420 | uv_ready 0.947 → 0.766, uv_kw 1.2 → 1.158 | 47.8 % sur 200 | rejeté |
| 421 | ev_might 0.471 → 0.616 | 50.4 % sur 400 | rejeté |
| 422 | ab 0.5 → 0.674, st_near 2.066 → 1.55 | 49.3 % sur 200 | rejeté |
| 423 | ev_units 0.3 → 0.352 | 52.0 % sur 400 | rejeté |
| 424 | uv_ready 0.947 → 0.627, uv_gank 0.696 → 0.948 | 52.0 % sur 400 | rejeté |
| 425 | st_runes 0.404 → 0.517, uv_champ 1 → 0.76, uv_gank 0.696 → 0.634 | 47.0 % sur 200 | rejeté |
| 426 | play 1.2 → 1.094, st_near 2.066 → 2.098, trap 0.26 → 0.351 | 49.0 % sur 200 | rejeté |
| 427 | uv_adv 1.5 → 0.977, uv_champ 1 → 1.016, uv_ready 0.947 → 0.858 | 50.0 % sur 200 | rejeté |
| 428 | ev_ctrl 1.5 → 1.885, st_ctrl 2.326 → 2.834, play 1.2 → 1.73 | 50.0 % sur 200 | rejeté |
| 429 | uv_tank 1 → 1.126, uv_gank 0.696 → 0.983, ab 0.5 → 0.604 | 48.6 % sur 400 | rejeté |
| 430 | uv_champ 1 → 0.834, st_near 2.066 → 2.721, margin 1.5 → 2.089 | 52.0 % sur 400 | rejeté |
| 431 | uv_adv 1.5 → 1.433, ev_units 0.3 → 0.199, margin 1.5 → 2.065 | 52.0 % sur 400 | rejeté |
| 432 | remPen 0.617 → 0.888 | 48.0 % sur 200 | rejeté |
| 433 | ev_drew 0.627 → 0.357, st_hand 0.966 → 0.545, remPen 0.617 → 0.489 | 48.0 % sur 200 | rejeté |
| 434 | trap 0.26 → 0.186, st_near 2.066 → 2.363, st_ctrl 2.326 → 2.433 | 46.5 % sur 200 | rejeté |
| 435 | st_ctrl 2.326 → 4.099, st_near 2.066 → 1.785 | 52.9 % sur 400 | rejeté |
| 436 | st_hand 0.966 → 1.099, uv_adv 1.5 → 1.096, st_near 2.066 → 1.503 | 51.6 % sur 400 | rejeté |
| 437 | st_near 2.066 → 2.799, ab 0.5 → 0.393, uv_kw 1.2 → 1.131 | 51.3 % sur 400 | rejeté |
| 438 | st_near 2.066 → 1.754 | 47.0 % sur 200 | rejeté |
| 439 | uv_adv 1.5 → 1.628, uv_ready 0.947 → 1.037, st_might 0.659 → 0.465 | 48.1 % sur 400 | rejeté |
| 440 | ev_drew 0.627 → 0.774 | 52.1 % sur 600 | rejeté |
| 441 | uv_kw 1.2 → 0.846, st_hand 0.966 → 1.014 | 54.2 % sur 600 | rejeté |
| 442 | play 1.2 → 1.947, uv_tank 1 → 0.701 | 50.0 % sur 400 | rejeté |
| 443 | uv_gank 0.696 → 0.685 | 48.5 % sur 200 | rejeté |
| 444 | bv_gank 0.6 → 0.601, remPen 0.617 → 0.487 | 48.5 % sur 200 | rejeté |
| 445 | st_near 2.066 → 1.838, st_hand 0.966 → 1.43 | 50.0 % sur 200 | rejeté |
| 446 | st_ctrl 2.326 → 1.552, play 1.2 → 1.005 | 51.8 % sur 400 | rejeté |
| 447 | ev_might 0.471 → 0.497, ev_drew 0.627 → 0.418 | 48.3 % sur 200 | rejeté |
| 448 | uv_kw 1.2 → 1.676, ev_ctrl 1.5 → 1.277, ev_units 0.3 → 0.299 | 47.5 % sur 200 | rejeté |
| 449 | st_runes 0.404 → 0.491, ev_ctrl 1.5 → 2.589 | 50.8 % sur 200 | rejeté |
| 450 | uv_ready 0.947 → 1.208, bv_gank 0.6 → 0.404 | 49.3 % sur 200 | rejeté |
| 451 | ab 0.5 → 0.693 | 49.5 % sur 400 | rejeté |
| 452 | st_hand 0.966 → 0.557 | 50.8 % sur 200 | rejeté |
| 453 | bv_gank 0.6 → 0.539, uv_tank 1 → 0.749, st_might 0.659 → 0.921 | 46.5 % sur 200 | rejeté |
| 454 | uv_ready 0.947 → 0.872, uv_champ 1 → 1.209, trap 0.26 → 0.259 | 51.4 % sur 600 | rejeté |
| 455 | uv_gank 0.696 → 0.735, st_hand 0.966 → 0.643, margin 1.5 → 1.183 | 48.0 % sur 200 | rejeté |
| 456 | uv_adv 1.5 → 1.607 | 45.5 % sur 200 | rejeté |
| 457 | st_near 2.066 → 2.167 | 52.1 % sur 400 | rejeté |
| 458 | ev_might 0.471 → 0.312, uv_tank 1 → 1.041, st_ctrl 2.326 → 2.249 | 49.0 % sur 200 | rejeté |
| 459 | remPen 0.617 → 0.829, uv_tank 1 → 0.728 | 48.1 % sur 400 | rejeté |
| 460 | ab 0.5 → 0.447 | 50.5 % sur 400 | rejeté |
| 461 | ev_drew 0.627 → 0.604, st_near 2.066 → 1.531 | 48.5 % sur 200 | rejeté |
| 462 | ev_might 0.471 → 0.242, ev_units 0.3 → 0.462 | 48.0 % sur 200 | rejeté |
| 463 | ev_might 0.471 → 0.341, remPen 0.617 → 0.43 | 51.1 % sur 400 | rejeté |
| 464 | uv_gank 0.696 → 0.783 | 50.1 % sur 400 | rejeté |
| 465 | ev_drew 0.627 → 0.415, st_hand 0.966 → 1.192 | 52.0 % sur 400 | rejeté |
| 466 | st_might 0.659 → 0.606, uv_ready 0.947 → 0.831 | 48.9 % sur 400 | rejeté |
| 467 | uv_gank 0.696 → 1.028, ev_might 0.471 → 0.454 | 45.8 % sur 200 | rejeté |
| 468 | ab 0.5 → 0.481 | 49.0 % sur 400 | rejeté |
| 469 | uv_champ 1 → 1.68, st_runes 0.404 → 0.476, st_ctrl 2.326 → 2.068 | 49.8 % sur 200 | rejeté |
| 470 | st_hand 0.966 → 0.603 | 44.5 % sur 200 | rejeté |
| 471 | bv_gank 0.6 → 0.385, st_might 0.659 → 0.542 | 44.0 % sur 200 | rejeté |
| 472 | st_ctrl 2.326 → 1.567, st_hand 0.966 → 1.353 | 50.5 % sur 200 | rejeté |
| 473 | st_hand 0.966 → 1.019 | 49.5 % sur 200 | rejeté |
| 474 | ev_units 0.3 → 0.388, uv_champ 1 → 1.252 | 52.8 % sur 600 | rejeté |
| 475 | st_ctrl 2.326 → 2.63, st_might 0.659 → 0.721 | 52.9 % sur 600 | rejeté |
| 476 | marginLethal 2.5 → 3.271 | 51.6 % sur 400 | rejeté |
| 477 | uv_champ 1 → 0.866 | 50.3 % sur 200 | rejeté |
| 478 | st_might 0.659 → 0.626, ev_might 0.471 → 0.382, play 1.2 → 1.271 | 44.3 % sur 200 | rejeté |
| 479 | st_runes 0.404 → 0.275 | 45.5 % sur 200 | rejeté |
| 480 | ev_might 0.471 → 0.629 | 47.3 % sur 200 | rejeté |
| 481 | ev_might 0.471 → 0.457, play 1.2 → 1.34 | 47.3 % sur 200 | rejeté |
| 482 | uv_tank 1 → 0.712 | 51.1 % sur 400 | rejeté |
| 483 | uv_gank 0.696 → 0.593, st_hand 0.966 → 1.442, ev_might 0.471 → 0.273 | 48.5 % sur 200 | rejeté |
| 484 | ev_might 0.471 → 0.471 | 52.4 % sur 400 | rejeté |
| 485 | ev_units 0.3 → 0.345, ab 0.5 → 0.55, ev_might 0.471 → 0.305 | 51.5 % sur 400 | rejeté |
| 486 | play 1.2 → 1.118 | 50.6 % sur 400 | rejeté |
| 487 | st_hand 0.966 → 0.812, ev_might 0.471 → 0.459 | 52.5 % sur 400 | rejeté |
| 488 | bv_gank 0.6 → 0.772 | 50.0 % sur 200 | rejeté |
| 489 | ev_units 0.3 → 0.222, ev_might 0.471 → 0.248, st_runes 0.404 → 0.382 | 50.8 % sur 200 | rejeté |
| 490 | st_ctrl 2.326 → 1.618, ev_might 0.471 → 0.383, st_hand 0.966 → 1.256 | 46.0 % sur 200 | rejeté |
| 491 | ev_drew 0.627 → 0.768 | 48.8 % sur 200 | rejeté |
| 492 | ev_might 0.471 → 0.581, remPen 0.617 → 0.729 | 49.5 % sur 200 | rejeté |
| 493 | uv_gank 0.696 → 0.765 | 50.8 % sur 200 | rejeté |
| 494 | ab 0.5 → 0.289, ev_might 0.471 → 0.645, uv_champ 1 → 0.858 | 44.8 % sur 200 | rejeté |
| 495 | ev_might 0.471 → 0.52, st_hand 0.966 → 0.911, uv_champ 1 → 1.146 | 43.5 % sur 200 | rejeté |
| 496 | bv_gank 0.6 → 0.393, uv_kw 1.2 → 0.907, st_might 0.659 → 0.691 | 44.8 % sur 200 | rejeté |
| 497 | bv_gank 0.6 → 0.77, ev_ctrl 1.5 → 2.053, trap 0.26 → 0.16 | 48.8 % sur 200 | rejeté |
| 498 | ab 0.5 → 0.52, ev_might 0.471 → 0.462, trap 0.26 → 0.452 | 49.0 % sur 200 | rejeté |
| 499 | uv_ready 0.947 → 0.778, play 1.2 → 2.168 | 52.1 % sur 600 | rejeté |
| 500 | ab 0.5 → 0.853, ev_might 0.471 → 0.612, uv_kw 1.2 → 0.831 | 47.0 % sur 200 | rejeté |
| 501 | uv_kw 1.2 → 1.395, uv_champ 1 → 1.184 | 50.0 % sur 400 | rejeté |
| 502 | uv_kw 1.2 → 0.982, st_near 2.066 → 1.856, ev_drew 0.627 → 0.59 | 43.0 % sur 200 | rejeté |
| 503 | ev_might 0.471 → 0.385 | 49.5 % sur 200 | rejeté |
| 504 | ab 0.5 → 0.584, st_might 0.659 → 0.438 | 49.3 % sur 400 | rejeté |
| 505 | st_near 2.066 → 1.571, ev_ctrl 1.5 → 1.26 | 51.0 % sur 400 | rejeté |
| 506 | st_might 0.659 → 0.609 | 47.8 % sur 200 | rejeté |
| 507 | play 1.2 → 1.533 | 42.5 % sur 200 | rejeté |
| 508 | ev_drew 0.627 → 0.627 | 53.2 % sur 600 | rejeté |
| 509 | uv_champ 1 → 0.545, remPen 0.617 → 0.68 | 52.8 % sur 400 | rejeté |
| 510 | ev_might 0.471 → 0.476, uv_champ 1 → 1.098 | 48.8 % sur 200 | rejeté |
| 511 | uv_champ 1 → 0.512, bv_gank 0.6 → 0.667, play 1.2 → 1.543 | 46.5 % sur 200 | rejeté |
| 512 | ev_might 0.471 → 0.4 | 48.3 % sur 200 | rejeté |
| 513 | st_hand 0.966 → 1.007, bv_gank 0.6 → 0.789, ev_drew 0.627 → 0.81 | 48.8 % sur 200 | rejeté |
| 514 | ev_drew 0.627 → 0.698, ev_ctrl 1.5 → 0.924, trap 0.26 → 0.141 | 49.9 % sur 400 | rejeté |
| 515 | uv_tank 1 → 1.717, ev_units 0.3 → 0.305, st_hand 0.966 → 1.839 | 51.9 % sur 400 | rejeté |
| 516 | st_near 2.066 → 1.775, uv_ready 0.947 → 0.82 | 51.5 % sur 400 | rejeté |
| 517 | st_ctrl 2.326 → 3.063 | 50.0 % sur 200 | rejeté |
| 518 | uv_gank 0.696 → 0.792, remPen 0.617 → 0.476, st_near 2.066 → 2.854 | 43.3 % sur 200 | rejeté |
| 519 | ev_drew 0.627 → 0.773, uv_ready 0.947 → 1.235, st_runes 0.404 → 0.278 | 49.5 % sur 200 | rejeté |
| 520 | ev_might 0.471 → 0.89, ev_drew 0.627 → 0.472 | 50.3 % sur 200 | rejeté |
| 521 | margin 1.5 → 1.658, uv_ready 0.947 → 1.615 | 46.5 % sur 200 | rejeté |
| 522 | ev_might 0.471 → 0.357, uv_kw 1.2 → 1.022, play 1.2 → 1.046 | 48.5 % sur 200 | rejeté |
| 523 | bv_gank 0.6 → 0.336, ev_might 0.471 → 0.533, remPen 0.617 → 0.359 | 51.9 % sur 400 | rejeté |
| 524 | st_hand 0.966 → 0.957, st_might 0.659 → 0.545, uv_adv 1.5 → 1.368 | 50.0 % sur 200 | rejeté |
| 525 | ev_drew 0.627 → 0.576 | 50.8 % sur 400 | rejeté |
| 526 | bv_gank 0.6 → 0.473, uv_champ 1 → 1.357, st_ctrl 2.326 → 1.988 | 49.5 % sur 200 | rejeté |
| 527 | uv_tank 1 → 0.783 | 50.1 % sur 400 | rejeté |
| 528 | ab 0.5 → 0.588, ev_drew 0.627 → 0.45, uv_ready 0.947 → 1.034 | 49.3 % sur 200 | rejeté |
| 529 | uv_ready 0.947 → 1.192 | 49.3 % sur 200 | rejeté |
| 530 | st_ctrl 2.326 → 1.882 | 52.4 % sur 400 | rejeté |
| 531 | st_runes 0.404 → 0.196, st_near 2.066 → 2.283 | 51.5 % sur 400 | rejeté |
| 532 | trap 0.26 → 0.229, bv_gank 0.6 → 1.039 | 50.5 % sur 200 | rejeté |
| 533 | marginLethal 2.5 → 3.021, st_hand 0.966 → 0.896 | 49.4 % sur 400 | rejeté |
| 534 | ev_ctrl 1.5 → 2.183 | 47.5 % sur 200 | rejeté |
| 535 | ev_units 0.3 → 0.298 | 52.9 % sur 400 | rejeté |
| 536 | uv_gank 0.696 → 0.496, st_runes 0.404 → 0.66 | 52.1 % sur 400 | rejeté |
| 537 | marginLethal 2.5 → 3.265 | 47.0 % sur 200 | rejeté |
| 538 | st_ctrl 2.326 → 1.556, ev_might 0.471 → 0.559, uv_gank 0.696 → 0.822 | 48.8 % sur 400 | rejeté |
| 539 | st_might 0.659 → 0.561, ev_ctrl 1.5 → 1.597 | 54.9 % sur 600 | **adopté** |
| 540 | ev_units 0.3 → 0.194, st_hand 0.966 → 0.986 | 49.8 % sur 400 | rejeté |
| 541 | trap 0.26 → 0.244, play 1.2 → 1.59, ev_units 0.3 → 0.433 | 48.0 % sur 200 | rejeté |
| 542 | bv_gank 0.6 → 0.489, ev_ctrl 1.597 → 1.524, uv_ready 0.947 → 0.77 | 50.3 % sur 200 | rejeté |
| 543 | ev_might 0.471 → 0.688, st_might 0.561 → 0.438 | 51.3 % sur 600 | rejeté |
| 544 | st_ctrl 2.326 → 1.997, st_might 0.561 → 0.592, st_near 2.066 → 2.236 | 47.5 % sur 400 | rejeté |
| 545 | ev_ctrl 1.597 → 1.38, ev_might 0.471 → 0.317 | 49.5 % sur 200 | rejeté |
| 546 | trap 0.26 → 0.261, margin 1.5 → 1.166, uv_tank 1 → 1.052 | 49.0 % sur 400 | rejeté |
| 547 | uv_champ 1 → 1.409 | 49.0 % sur 200 | rejeté |
| 548 | uv_kw 1.2 → 2.371, ev_might 0.471 → 0.485, play 1.2 → 1.237 | 46.8 % sur 200 | rejeté |
| 549 | ev_units 0.3 → 0.255, ev_ctrl 1.597 → 2.67, trap 0.26 → 0.346 | 44.8 % sur 200 | rejeté |
| 550 | st_hand 0.966 → 0.795 | 52.8 % sur 400 | rejeté |
| 551 | st_hand 0.966 → 0.564, ab 0.5 → 0.326, st_might 0.561 → 0.393 | 42.5 % sur 200 | rejeté |
| 552 | st_runes 0.404 → 0.491, ev_might 0.471 → 0.446, st_might 0.561 → 0.612 | 55.3 % sur 600 | **adopté** |
| 553 | st_hand 0.966 → 0.848, remPen 0.617 → 0.563, uv_tank 1 → 1.387 | 46.0 % sur 200 | rejeté |
| 554 | ab 0.5 → 0.561 | 48.8 % sur 200 | rejeté |
| 555 | uv_gank 0.696 → 0.477, uv_kw 1.2 → 1.299, ab 0.5 → 0.412 | 48.5 % sur 200 | rejeté |
| 556 | trap 0.26 → 0.235, ev_might 0.446 → 0.416 | 44.0 % sur 200 | rejeté |
| 557 | ev_might 0.446 → 0.392 | 48.3 % sur 200 | rejeté |
| 558 | margin 1.5 → 1.677, uv_tank 1 → 1.099, remPen 0.617 → 0.735 | 51.3 % sur 400 | rejeté |
| 559 | ab 0.5 → 0.599 | 49.5 % sur 400 | rejeté |
| 560 | marginLethal 2.5 → 2.205 | 52.4 % sur 600 | rejeté |
| 561 | ev_units 0.3 → 0.476, uv_gank 0.696 → 0.443 | 45.5 % sur 200 | rejeté |
| 562 | marginLethal 2.5 → 3.121 | 49.5 % sur 200 | rejeté |
| 563 | uv_kw 1.2 → 2.084 | 52.4 % sur 400 | rejeté |
| 564 | uv_ready 0.947 → 1.146, uv_tank 1 → 1.047 | 50.6 % sur 400 | rejeté |
| 565 | st_ctrl 2.326 → 2.104 | 53.1 % sur 600 | rejeté |
| 566 | ab 0.5 → 0.369 | 48.5 % sur 200 | rejeté |
| 567 | uv_adv 1.5 → 1.036, uv_champ 1 → 0.838 | 47.5 % sur 200 | rejeté |
| 568 | remPen 0.617 → 1.015, uv_champ 1 → 0.812 | 42.5 % sur 200 | rejeté |
| 569 | marginLethal 2.5 → 3.751 | 46.0 % sur 200 | rejeté |
| 570 | uv_champ 1 → 1.141, st_ctrl 2.326 → 2.326, st_hand 0.966 → 0.988 | 48.5 % sur 200 | rejeté |
| 571 | st_runes 0.491 → 0.479 | 48.5 % sur 200 | rejeté |
| 572 | st_near 2.066 → 3.598 | 45.8 % sur 200 | rejeté |
| 573 | st_might 0.612 → 0.549, ev_might 0.446 → 0.283 | 48.3 % sur 200 | rejeté |
| 574 | st_might 0.612 → 0.646, st_ctrl 2.326 → 1.266, uv_gank 0.696 → 0.867 | 49.5 % sur 200 | rejeté |
| 575 | ev_might 0.446 → 0.58, trap 0.26 → 0.239 | 52.1 % sur 400 | rejeté |
| 576 | uv_adv 1.5 → 1.649, play 1.2 → 0.883, trap 0.26 → 0.234 | 49.8 % sur 200 | rejeté |
| 577 | st_runes 0.491 → 0.517, st_ctrl 2.326 → 1.699, uv_kw 1.2 → 1.504 | 49.5 % sur 200 | rejeté |
| 578 | st_near 2.066 → 2.39, margin 1.5 → 1.587, ab 0.5 → 0.451 | 49.3 % sur 200 | rejeté |
| 579 | ev_drew 0.627 → 0.422, st_runes 0.491 → 0.523, play 1.2 → 1.451 | 51.4 % sur 400 | rejeté |
| 580 | trap 0.26 → 0.264, uv_tank 1 → 0.815 | 46.8 % sur 200 | rejeté |
| 581 | ev_drew 0.627 → 0.722 | 52.1 % sur 400 | rejeté |
| 582 | uv_champ 1 → 1.425, ev_might 0.446 → 0.396 | 49.0 % sur 200 | rejeté |
| 583 | st_might 0.612 → 0.535, uv_ready 0.947 → 0.937 | 48.6 % sur 400 | rejeté |
| 584 | ev_might 0.446 → 0.35, st_runes 0.491 → 0.473, play 1.2 → 0.712 | 50.0 % sur 200 | rejeté |
| 585 | margin 1.5 → 1.225, ev_drew 0.627 → 1.088 | 52.8 % sur 600 | rejeté |
| 586 | marginLethal 2.5 → 2.103 | 46.0 % sur 200 | rejeté |
| 587 | ev_might 0.446 → 0.291, play 1.2 → 0.858 | 49.5 % sur 200 | rejeté |
| 588 | st_hand 0.966 → 0.581, remPen 0.617 → 0.622 | 47.5 % sur 200 | rejeté |
| 589 | marginLethal 2.5 → 2.608, uv_adv 1.5 → 1.791, remPen 0.617 → 0.311 | 48.0 % sur 200 | rejeté |
| 590 | st_might 0.612 → 0.693 | 50.5 % sur 200 | rejeté |
| 591 | ev_ctrl 1.597 → 1.36, ev_units 0.3 → 0.348, marginLethal 2.5 → 3.969 | 51.0 % sur 400 | rejeté |
| 592 | uv_adv 1.5 → 1.856, ev_might 0.446 → 0.555, margin 1.5 → 1.397 | 49.0 % sur 200 | rejeté |
| 593 | uv_champ 1 → 0.962, uv_kw 1.2 → 0.981, uv_gank 0.696 → 0.641 | 50.8 % sur 400 | rejeté |
| 594 | ev_might 0.446 → 0.466 | 52.5 % sur 400 | rejeté |
| 595 | ev_units 0.3 → 0.314, ev_might 0.446 → 0.324, uv_ready 0.947 → 1.349 | 46.8 % sur 400 | rejeté |
| 596 | uv_ready 0.947 → 0.805 | 42.5 % sur 200 | rejeté |
| 597 | uv_tank 1 → 1.338, uv_kw 1.2 → 0.66 | 46.5 % sur 200 | rejeté |
| 598 | st_hand 0.966 → 0.882 | 51.9 % sur 400 | rejeté |
| 599 | bv_gank 0.6 → 0.515 | 46.0 % sur 200 | rejeté |
| 600 | uv_gank 0.696 → 0.657, uv_champ 1 → 0.803 | 48.5 % sur 200 | rejeté |
| 601 | ev_might 0.446 → 0.301 | 46.3 % sur 200 | rejeté |
| 602 | ev_units 0.3 → 0.268, st_might 0.612 → 0.587 | 47.0 % sur 200 | rejeté |
| 603 | st_near 2.066 → 1.458, uv_champ 1 → 1.24, margin 1.5 → 0.917 | 52.6 % sur 400 | rejeté |
| 604 | ev_drew 0.627 → 0.627, uv_tank 1 → 0.767 | 45.5 % sur 200 | rejeté |
| 605 | bv_gank 0.6 → 0.641, uv_gank 0.696 → 0.715 | 40.5 % sur 200 | rejeté |
| 606 | st_might 0.612 → 0.97, remPen 0.617 → 0.55 | 49.5 % sur 200 | rejeté |
| 607 | play 1.2 → 1.859, uv_gank 0.696 → 0.47, marginLethal 2.5 → 2.134 | 51.0 % sur 400 | rejeté |
| 608 | ev_drew 0.627 → 0.576, st_ctrl 2.326 → 2.505, play 1.2 → 2.099 | 44.0 % sur 200 | rejeté |
| 609 | st_might 0.612 → 0.963, bv_gank 0.6 → 0.654, st_ctrl 2.326 → 3.503 | 50.0 % sur 200 | rejeté |
| 610 | st_hand 0.966 → 1.86, ev_drew 0.627 → 0.346, ab 0.5 → 0.597 | 48.5 % sur 200 | rejeté |
| 611 | st_runes 0.491 → 0.321, st_near 2.066 → 2.6, marginLethal 2.5 → 2.563 | 49.0 % sur 200 | rejeté |
| 612 | uv_kw 1.2 → 1.347 | 48.5 % sur 200 | rejeté |
| 613 | st_near 2.066 → 2.558 | 50.5 % sur 200 | rejeté |
| 614 | ev_drew 0.627 → 0.623, st_near 2.066 → 2.119, trap 0.26 → 0.343 | 43.8 % sur 200 | rejeté |
| 615 | uv_gank 0.696 → 0.582 | 50.0 % sur 200 | rejeté |
| 616 | st_ctrl 2.326 → 2.628 | 48.8 % sur 200 | rejeté |
| 617 | remPen 0.617 → 0.473 | 51.8 % sur 400 | rejeté |
| 618 | ev_units 0.3 → 0.286, ev_might 0.446 → 0.271, trap 0.26 → 0.268 | 49.8 % sur 200 | rejeté |
| 619 | uv_champ 1 → 1.146, ev_ctrl 1.597 → 2.271 | 42.8 % sur 200 | rejeté |
| 620 | uv_champ 1 → 1.224, ev_might 0.446 → 0.391 | 43.8 % sur 200 | rejeté |
| 621 | ev_drew 0.627 → 0.736, st_ctrl 2.326 → 1.566, uv_kw 1.2 → 1.139 | 50.3 % sur 200 | rejeté |
| 622 | ev_might 0.446 → 0.4 | 47.8 % sur 200 | rejeté |
| 623 | remPen 0.617 → 0.438 | 45.8 % sur 200 | rejeté |
| 624 | uv_gank 0.696 → 0.488 | 50.3 % sur 200 | rejeté |
| 625 | ev_units 0.3 → 0.274, ab 0.5 → 0.454 | 49.3 % sur 400 | rejeté |
| 626 | st_hand 0.966 → 1.542, trap 0.26 → 0.309 | 51.3 % sur 400 | rejeté |
| 627 | st_near 2.066 → 2.538, uv_adv 1.5 → 1.695, ab 0.5 → 0.505 | 50.1 % sur 400 | rejeté |
| 628 | st_runes 0.491 → 0.216, ab 0.5 → 0.654, uv_gank 0.696 → 0.705 | 50.5 % sur 200 | rejeté |
| 629 | uv_ready 0.947 → 1.21 | 48.4 % sur 400 | rejeté |
| 630 | ev_ctrl 1.597 → 1.729, ev_might 0.446 → 0.71, st_ctrl 2.326 → 3.07 | 48.6 % sur 400 | rejeté |
| 631 | ev_drew 0.627 → 0.718 | 51.8 % sur 600 | rejeté |
| 632 | st_hand 0.966 → 0.746, ev_ctrl 1.597 → 1.803, uv_kw 1.2 → 1.078 | 49.3 % sur 200 | rejeté |
| 633 | ev_might 0.446 → 0.256, ev_units 0.3 → 0.376 | 48.0 % sur 200 | rejeté |
| 634 | ev_might 0.446 → 0.545 | 46.3 % sur 200 | rejeté |
| 635 | uv_ready 0.947 → 1.221 | 47.0 % sur 200 | rejeté |
| 636 | st_ctrl 2.326 → 2.203, remPen 0.617 → 0.648 | 48.0 % sur 200 | rejeté |
| 637 | marginLethal 2.5 → 2.415, trap 0.26 → 0.151, ev_ctrl 1.597 → 1.31 | 51.6 % sur 400 | rejeté |
| 638 | st_might 0.612 → 0.527, uv_gank 0.696 → 0.842, remPen 0.617 → 0.393 | 50.8 % sur 400 | rejeté |
| 639 | ev_might 0.446 → 0.288, margin 1.5 → 1.453, uv_tank 1 → 1.18 | 49.3 % sur 200 | rejeté |
| 640 | ev_drew 0.627 → 0.553 | 51.6 % sur 400 | rejeté |
| 641 | st_ctrl 2.326 → 1.637 | 44.8 % sur 200 | rejeté |
| 642 | ab 0.5 → 0.545 | 46.0 % sur 200 | rejeté |
| 643 | st_might 0.612 → 0.641, ev_ctrl 1.597 → 0.879, uv_ready 0.947 → 0.797 | 49.5 % sur 200 | rejeté |
| 644 | uv_adv 1.5 → 1.43 | 44.5 % sur 200 | rejeté |
| 645 | ev_might 0.446 → 0.383 | 51.6 % sur 600 | rejeté |
| 646 | ev_might 0.446 → 0.397 | 46.3 % sur 200 | rejeté |
| 647 | uv_ready 0.947 → 1.255 | 50.0 % sur 200 | rejeté |
| 648 | ev_might 0.446 → 0.692 | 43.3 % sur 200 | rejeté |
| 649 | ev_might 0.446 → 0.26, marginLethal 2.5 → 1.351, remPen 0.617 → 0.44 | 47.0 % sur 200 | rejeté |
| 650 | uv_ready 0.947 → 1.204, st_runes 0.491 → 0.373 | 52.2 % sur 600 | rejeté |
| 651 | ev_drew 0.627 → 0.486 | 46.3 % sur 200 | rejeté |
| 652 | play 1.2 → 1.054 | 45.0 % sur 200 | rejeté |
| 653 | st_runes 0.491 → 0.52 | 47.8 % sur 200 | rejeté |
| 654 | margin 1.5 → 1.028, st_near 2.066 → 2.131 | 49.3 % sur 200 | rejeté |
| 655 | st_near 2.066 → 3.01, st_might 0.612 → 0.481 | 48.5 % sur 200 | rejeté |
| 656 | ev_units 0.3 → 0.314, uv_ready 0.947 → 0.871, st_near 2.066 → 2.364 | 52.9 % sur 400 | rejeté |
| 657 | st_hand 0.966 → 1.144, uv_gank 0.696 → 1.153 | 49.5 % sur 200 | rejeté |
| 658 | ev_units 0.3 → 0.436 | 51.0 % sur 400 | rejeté |
| 659 | st_hand 0.966 → 1.914 | 46.0 % sur 400 | rejeté |
| 660 | uv_gank 0.696 → 0.597 | 49.8 % sur 400 | rejeté |
| 661 | ev_might 0.446 → 0.373, ev_units 0.3 → 0.301 | 52.0 % sur 600 | rejeté |
| 662 | st_ctrl 2.326 → 3.869, remPen 0.617 → 0.596 | 47.0 % sur 200 | rejeté |
| 663 | uv_kw 1.2 → 1.004 | 52.0 % sur 600 | rejeté |
| 664 | uv_adv 1.5 → 1.849 | 48.8 % sur 200 | rejeté |
| 665 | uv_kw 1.2 → 1.007 | 52.4 % sur 400 | rejeté |
| 666 | remPen 0.617 → 0.776, st_near 2.066 → 2.453, trap 0.26 → 0.252 | 42.5 % sur 200 | rejeté |
| 667 | st_ctrl 2.326 → 1.861, ev_drew 0.627 → 0.714, st_might 0.612 → 1.212 | 47.0 % sur 200 | rejeté |
| 668 | st_ctrl 2.326 → 1.734, st_near 2.066 → 1.321, trap 0.26 → 0.235 | 50.4 % sur 400 | rejeté |
| 669 | ab 0.5 → 0.477, st_might 0.612 → 0.376 | 49.0 % sur 200 | rejeté |
| 670 | bv_gank 0.6 → 0.565, trap 0.26 → 0.163, st_hand 0.966 → 0.882 | 46.5 % sur 200 | rejeté |
| 671 | ev_ctrl 1.597 → 2.032, ev_units 0.3 → 0.751, uv_kw 1.2 → 1.465 | 49.0 % sur 400 | rejeté |
| 672 | st_ctrl 2.326 → 1.372 | 50.1 % sur 400 | rejeté |
| 673 | st_runes 0.491 → 0.826 | 50.0 % sur 200 | rejeté |
| 674 | remPen 0.617 → 0.845 | 50.0 % sur 200 | rejeté |
| 675 | uv_kw 1.2 → 1.208, st_ctrl 2.326 → 2.655, margin 1.5 → 1.914 | 48.1 % sur 400 | rejeté |
| 676 | remPen 0.617 → 0.803 | 41.3 % sur 200 | rejeté |
| 677 | uv_adv 1.5 → 1.804 | 49.0 % sur 200 | rejeté |
| 678 | st_ctrl 2.326 → 3.094 | 44.5 % sur 200 | rejeté |
| 679 | ev_might 0.446 → 0.782, st_runes 0.491 → 0.399, ab 0.5 → 0.882 | 47.3 % sur 200 | rejeté |
| 680 | st_ctrl 2.326 → 1.861, uv_champ 1 → 1.191 | 52.9 % sur 400 | rejeté |
| 681 | uv_ready 0.947 → 0.932, st_hand 0.966 → 0.784, st_near 2.066 → 1.36 | 49.0 % sur 200 | rejeté |
| 682 | ev_might 0.446 → 0.451 | 49.0 % sur 200 | rejeté |
| 683 | ev_might 0.446 → 0.466, st_near 2.066 → 2.888, st_might 0.612 → 0.758 | 50.5 % sur 400 | rejeté |
| 684 | uv_gank 0.696 → 0.475, st_hand 0.966 → 1.46 | 48.6 % sur 400 | rejeté |
| 685 | st_might 0.612 → 0.612, st_ctrl 2.326 → 2.267, uv_gank 0.696 → 0.939 | 46.5 % sur 200 | rejeté |
| 686 | ev_might 0.446 → 0.353, uv_champ 1 → 0.663, marginLethal 2.5 → 3.386 | 48.3 % sur 200 | rejeté |
| 687 | bv_gank 0.6 → 0.685, uv_adv 1.5 → 1.841 | 52.4 % sur 400 | rejeté |
| 688 | st_ctrl 2.326 → 2.221 | 50.0 % sur 200 | rejeté |
| 689 | ev_ctrl 1.597 → 2.208, st_ctrl 2.326 → 2.336 | 49.3 % sur 400 | rejeté |
| 690 | st_near 2.066 → 1.668, uv_tank 1 → 1.14 | 48.3 % sur 200 | rejeté |
| 691 | st_near 2.066 → 2.637, ev_drew 0.627 → 0.724, uv_adv 1.5 → 2.038 | 52.3 % sur 400 | rejeté |
| 692 | st_might 0.612 → 0.53, ab 0.5 → 0.847, margin 1.5 → 1.48 | 46.3 % sur 200 | rejeté |
| 693 | ev_ctrl 1.597 → 1.513, st_might 0.612 → 0.618, uv_champ 1 → 0.859 | 50.6 % sur 600 | rejeté |
| 694 | ev_might 0.446 → 0.339, play 1.2 → 1.887 | 48.8 % sur 200 | rejeté |
| 695 | st_hand 0.966 → 0.959, bv_gank 0.6 → 0.595 | 49.3 % sur 200 | rejeté |
| 696 | play 1.2 → 1.615, ev_might 0.446 → 0.614, uv_tank 1 → 1.562 | 50.0 % sur 200 | rejeté |
| 697 | uv_kw 1.2 → 1.626, ev_ctrl 1.597 → 2.197, remPen 0.617 → 0.632 | 49.8 % sur 200 | rejeté |
| 698 | uv_adv 1.5 → 2.069, ev_ctrl 1.597 → 1.946 | 50.3 % sur 200 | rejeté |
| 699 | st_ctrl 2.326 → 3.384, trap 0.26 → 0.376, remPen 0.617 → 0.707 | 48.0 % sur 200 | rejeté |
| 700 | st_hand 0.966 → 0.736, st_ctrl 2.326 → 2.832 | 48.0 % sur 200 | rejeté |
| 701 | ev_ctrl 1.597 → 1.433, uv_adv 1.5 → 1.109 | 44.5 % sur 200 | rejeté |
| 702 | ev_drew 0.627 → 0.634, trap 0.26 → 0.599 | 51.5 % sur 400 | rejeté |
| 703 | ab 0.5 → 0.549, uv_tank 1 → 0.446 | 45.3 % sur 200 | rejeté |
| 704 | st_runes 0.491 → 0.831, st_might 0.612 → 1.019, uv_champ 1 → 1.134 | 48.0 % sur 200 | rejeté |
| 705 | uv_tank 1 → 0.874 | 47.0 % sur 200 | rejeté |
| 706 | st_ctrl 2.326 → 2.435, st_near 2.066 → 3.951, uv_adv 1.5 → 1.65 | 44.0 % sur 200 | rejeté |
| 707 | bv_gank 0.6 → 0.748, ev_might 0.446 → 0.222 | 45.5 % sur 200 | rejeté |
| 708 | uv_champ 1 → 0.741 | 50.5 % sur 200 | rejeté |
| 709 | margin 1.5 → 1.187 | 44.8 % sur 200 | rejeté |
| 710 | st_hand 0.966 → 1.009, uv_tank 1 → 0.722 | 49.0 % sur 400 | rejeté |
| 711 | uv_gank 0.696 → 1.09, uv_champ 1 → 0.638 | 48.8 % sur 200 | rejeté |
| 712 | marginLethal 2.5 → 2.716, ab 0.5 → 0.702 | 48.5 % sur 200 | rejeté |
| 713 | ev_units 0.3 → 0.424, trap 0.26 → 0.289 | 44.5 % sur 200 | rejeté |
| 714 | ab 0.5 → 0.622 | 49.8 % sur 200 | rejeté |
| 715 | remPen 0.617 → 1.165, ev_units 0.3 → 0.272, st_ctrl 2.326 → 3.881 | 42.0 % sur 200 | rejeté |
| 716 | uv_tank 1 → 1.201, st_near 2.066 → 1.346, st_runes 0.491 → 0.575 | 52.3 % sur 400 | rejeté |
| 717 | uv_kw 1.2 → 0.967, ev_units 0.3 → 0.362, st_ctrl 2.326 → 1.33 | 45.8 % sur 200 | rejeté |
| 718 | ev_drew 0.627 → 0.643, st_hand 0.966 → 0.779 | 52.8 % sur 400 | rejeté |
| 719 | remPen 0.617 → 0.582 | 46.5 % sur 200 | rejeté |
| 720 | ev_ctrl 1.597 → 1.861, ev_units 0.3 → 0.384, ev_might 0.446 → 0.473 | 47.3 % sur 200 | rejeté |
| 721 | st_might 0.612 → 0.541 | 50.6 % sur 400 | rejeté |
| 722 | st_near 2.066 → 1.945 | 51.3 % sur 400 | rejeté |
| 723 | st_hand 0.966 → 0.607, ev_drew 0.627 → 0.633, ab 0.5 → 0.335 | 51.7 % sur 600 | rejeté |
| 724 | uv_ready 0.947 → 0.61 | 48.0 % sur 200 | rejeté |
| 725 | ab 0.5 → 0.584 | 51.5 % sur 400 | rejeté |
| 726 | uv_champ 1 → 1.568, ab 0.5 → 0.255, uv_gank 0.696 → 0.605 | 49.0 % sur 200 | rejeté |
| 727 | ev_drew 0.627 → 0.728, play 1.2 → 0.881 | 49.3 % sur 200 | rejeté |
| 728 | remPen 0.617 → 0.517, st_hand 0.966 → 1.387, ev_drew 0.627 → 1.332 | 50.5 % sur 200 | rejeté |
| 729 | ev_drew 0.627 → 0.541, st_might 0.612 → 0.526 | 44.0 % sur 200 | rejeté |
| 730 | st_near 2.066 → 2.51, play 1.2 → 1.534 | 49.0 % sur 200 | rejeté |
| 731 | st_runes 0.491 → 0.606, st_hand 0.966 → 1.032, ev_might 0.446 → 0.516 | 47.3 % sur 200 | rejeté |
| 732 | st_runes 0.491 → 0.296 | 52.9 % sur 600 | rejeté |
| 733 | uv_kw 1.2 → 1.133 | 48.5 % sur 200 | rejeté |
| 734 | st_runes 0.491 → 0.585, ev_might 0.446 → 0.647 | 45.5 % sur 200 | rejeté |
| 735 | ab 0.5 → 0.305, ev_might 0.446 → 0.672 | 51.3 % sur 400 | rejeté |
| 736 | st_hand 0.966 → 1.17, remPen 0.617 → 0.785, ab 0.5 → 0.686 | 48.5 % sur 200 | rejeté |
| 737 | ev_drew 0.627 → 0.629 | 50.8 % sur 200 | rejeté |
| 738 | ev_might 0.446 → 0.49, ab 0.5 → 0.737 | 49.8 % sur 200 | rejeté |
| 739 | uv_kw 1.2 → 1.845 | 46.5 % sur 200 | rejeté |
| 740 | bv_gank 0.6 → 1.232, ev_might 0.446 → 0.678 | 48.8 % sur 200 | rejeté |
| 741 | st_near 2.066 → 1.956, uv_adv 1.5 → 0.871, play 1.2 → 1.064 | 43.0 % sur 200 | rejeté |
| 742 | st_hand 0.966 → 0.971 | 52.5 % sur 400 | rejeté |
| 743 | marginLethal 2.5 → 2.202 | 50.0 % sur 200 | rejeté |
| 744 | ev_drew 0.627 → 1.123, ab 0.5 → 0.501, st_near 2.066 → 1.845 | 46.0 % sur 200 | rejeté |
| 745 | remPen 0.617 → 0.582, st_near 2.066 → 1.598, uv_champ 1 → 0.689 | 45.5 % sur 200 | rejeté |
| 746 | st_ctrl 2.326 → 2.001, uv_champ 1 → 0.699 | 45.0 % sur 200 | rejeté |
| 747 | st_near 2.066 → 1.524, st_runes 0.491 → 0.874, ab 0.5 → 0.329 | 49.9 % sur 400 | rejeté |
| 748 | ev_might 0.446 → 0.668, trap 0.26 → 0.235, st_might 0.612 → 0.394 | 46.8 % sur 200 | rejeté |
| 749 | bv_gank 0.6 → 0.478 | 51.1 % sur 400 | rejeté |
| 750 | uv_gank 0.696 → 0.479, play 1.2 → 1.606 | 50.0 % sur 200 | rejeté |
| 751 | st_hand 0.966 → 1.17, ev_ctrl 1.597 → 1.093, st_runes 0.491 → 0.516 | 48.8 % sur 200 | rejeté |
| 752 | st_ctrl 2.326 → 2.525 | 49.5 % sur 400 | rejeté |
| 753 | ev_might 0.446 → 0.309 | 51.8 % sur 600 | rejeté |
| 754 | trap 0.26 → 0.157, uv_kw 1.2 → 1.003 | 50.3 % sur 200 | rejeté |
| 755 | st_near 2.066 → 1.674, uv_adv 1.5 → 1.642, play 1.2 → 1.187 | 47.0 % sur 200 | rejeté |
| 756 | bv_gank 0.6 → 0.9, st_might 0.612 → 0.775, ev_ctrl 1.597 → 2.414 | 52.4 % sur 400 | rejeté |
| 757 | uv_tank 1 → 1.226, marginLethal 2.5 → 2.212, play 1.2 → 0.779 | 48.5 % sur 400 | rejeté |
| 758 | margin 1.5 → 1.554, st_near 2.066 → 2.441 | 50.8 % sur 200 | rejeté |
| 759 | st_might 0.612 → 0.437, uv_adv 1.5 → 1.496 | 43.0 % sur 200 | rejeté |
| 760 | uv_ready 0.947 → 1.162 | 50.6 % sur 400 | rejeté |
| 761 | margin 1.5 → 1.181, ev_drew 0.627 → 0.339 | 51.2 % sur 600 | rejeté |
| 762 | uv_kw 1.2 → 0.833, margin 1.5 → 1.573 | 51.9 % sur 400 | rejeté |
| 763 | ev_ctrl 1.597 → 1.42, uv_kw 1.2 → 2.21 | 50.8 % sur 400 | rejeté |
| 764 | ab 0.5 → 0.48, uv_tank 1 → 0.766 | 54.3 % sur 600 | rejeté |
| 765 | trap 0.26 → 0.222, st_near 2.066 → 1.744 | 50.3 % sur 200 | rejeté |
| 766 | st_hand 0.966 → 1.23 | 53.4 % sur 600 | rejeté |
| 767 | remPen 0.617 → 0.603, uv_gank 0.696 → 0.943, st_near 2.066 → 2.649 | 50.8 % sur 200 | rejeté |
| 768 | st_ctrl 2.326 → 2.425, ev_might 0.446 → 0.469, ev_units 0.3 → 0.211 | 52.6 % sur 600 | rejeté |
| 769 | st_might 0.612 → 0.628, ev_drew 0.627 → 1.052 | 46.0 % sur 200 | rejeté |
| 770 | remPen 0.617 → 0.474, ab 0.5 → 0.655 | 52.4 % sur 400 | rejeté |
| 771 | st_might 0.612 → 0.646, st_ctrl 2.326 → 2.871, margin 1.5 → 1.714 | 45.5 % sur 200 | rejeté |
| 772 | uv_gank 0.696 → 0.51, bv_gank 0.6 → 0.806 | 45.8 % sur 200 | rejeté |
| 773 | remPen 0.617 → 0.495, marginLethal 2.5 → 3.463 | 50.0 % sur 200 | rejeté |
| 774 | uv_tank 1 → 1.156 | 43.0 % sur 200 | rejeté |
| 775 | uv_kw 1.2 → 1.409, ev_might 0.446 → 0.36, remPen 0.617 → 0.378 | 49.5 % sur 200 | rejeté |
| 776 | bv_gank 0.6 → 0.569, ev_drew 0.627 → 0.306, uv_gank 0.696 → 1.135 | 49.3 % sur 200 | rejeté |
| 777 | st_near 2.066 → 2.205 | 45.3 % sur 200 | rejeté |
| 778 | ev_might 0.446 → 0.349, ab 0.5 → 0.387 | 52.3 % sur 400 | rejeté |
| 779 | ev_drew 0.627 → 0.795, bv_gank 0.6 → 0.863 | 45.0 % sur 200 | rejeté |
| 780 | st_hand 0.966 → 0.795 | 48.5 % sur 200 | rejeté |
| 781 | ev_might 0.446 → 0.863, bv_gank 0.6 → 0.659 | 50.4 % sur 400 | rejeté |
| 782 | bv_gank 0.6 → 0.645 | 48.0 % sur 200 | rejeté |
| 783 | st_hand 0.966 → 1.006, uv_ready 0.947 → 0.857, uv_champ 1 → 0.856 | 50.5 % sur 200 | rejeté |
| 784 | trap 0.26 → 0.209, uv_gank 0.696 → 0.975, st_near 2.066 → 1.464 | 50.5 % sur 200 | rejeté |
| 785 | ev_might 0.446 → 0.269, uv_champ 1 → 1.137, ev_units 0.3 → 0.231 | 50.5 % sur 200 | rejeté |
| 786 | st_might 0.612 → 0.633, play 1.2 → 0.686 | 53.0 % sur 600 | rejeté |
| 787 | ev_drew 0.627 → 0.464, st_runes 0.491 → 0.317 | 50.5 % sur 200 | rejeté |
| 788 | bv_gank 0.6 → 0.487, st_hand 0.966 → 0.974, uv_kw 1.2 → 1.42 | 48.1 % sur 400 | rejeté |
| 789 | ev_drew 0.627 → 0.474, ev_units 0.3 → 0.563 | 52.5 % sur 600 | rejeté |
| 790 | st_runes 0.491 → 0.538, bv_gank 0.6 → 0.452 | 47.0 % sur 200 | rejeté |
| 791 | marginLethal 2.5 → 2.603, ev_might 0.446 → 0.489, play 1.2 → 1.251 | 46.5 % sur 200 | rejeté |
| 792 | ev_might 0.446 → 0.428 | 52.5 % sur 600 | rejeté |
| 793 | uv_kw 1.2 → 0.553, st_hand 0.966 → 1.004, ev_units 0.3 → 0.316 | 49.9 % sur 400 | rejeté |
| 794 | st_runes 0.491 → 0.442, ev_might 0.446 → 0.466, uv_kw 1.2 → 1.5 | 52.3 % sur 400 | rejeté |
| 795 | st_near 2.066 → 2.382 | 47.3 % sur 200 | rejeté |
| 796 | uv_adv 1.5 → 2.201, st_hand 0.966 → 0.556 | 48.3 % sur 200 | rejeté |
| 797 | st_might 0.612 → 0.758, ev_ctrl 1.597 → 1.501 | 47.5 % sur 200 | rejeté |
| 798 | ev_units 0.3 → 0.368, st_might 0.612 → 0.703 | 47.8 % sur 400 | rejeté |
| 799 | trap 0.26 → 0.172, uv_adv 1.5 → 1.477 | 47.3 % sur 200 | rejeté |
| 800 | marginLethal 2.5 → 1.593 | 52.9 % sur 400 | rejeté |
| 801 | ev_drew 0.627 → 0.608, uv_gank 0.696 → 0.539, remPen 0.617 → 0.803 | 48.0 % sur 200 | rejeté |
| 802 | remPen 0.617 → 0.556, st_runes 0.491 → 0.493 | 49.0 % sur 200 | rejeté |
| 803 | ev_might 0.446 → 0.375 | 49.4 % sur 400 | rejeté |
| 804 | uv_adv 1.5 → 2.383, ev_drew 0.627 → 0.949 | 47.5 % sur 200 | rejeté |
| 805 | ev_ctrl 1.597 → 1.592 | 50.8 % sur 200 | rejeté |
| 806 | bv_gank 0.6 → 0.706, marginLethal 2.5 → 4.327 | 49.9 % sur 400 | rejeté |
| 807 | st_near 2.066 → 2.769, uv_champ 1 → 0.966, st_might 0.612 → 0.655 | 46.5 % sur 200 | rejeté |
| 808 | uv_adv 1.5 → 1.013 | 53.8 % sur 600 | rejeté |
| 809 | margin 1.5 → 1.519, marginLethal 2.5 → 3.834 | 50.0 % sur 200 | rejeté |
| 810 | st_near 2.066 → 2.824, ev_drew 0.627 → 0.444 | 53.5 % sur 600 | rejeté |
| 811 | ev_might 0.446 → 0.373, ev_units 0.3 → 0.303 | 48.5 % sur 200 | rejeté |
| 812 | ev_ctrl 1.597 → 2.358, st_runes 0.491 → 0.324 | 50.5 % sur 200 | rejeté |
| 813 | bv_gank 0.6 → 0.817, st_hand 0.966 → 0.659, ev_might 0.446 → 0.481 | 52.3 % sur 600 | rejeté |
| 814 | margin 1.5 → 1.045 | 50.5 % sur 200 | rejeté |
| 815 | marginLethal 2.5 → 1.985, uv_kw 1.2 → 1.236 | 44.8 % sur 200 | rejeté |
| 816 | uv_adv 1.5 → 2.224 | 54.0 % sur 600 | rejeté |
| 817 | ev_might 0.446 → 0.385, st_hand 0.966 → 0.602 | 50.8 % sur 200 | rejeté |
| 818 | st_hand 0.966 → 0.601, ev_might 0.446 → 0.43 | 49.5 % sur 200 | rejeté |
| 819 | uv_ready 0.947 → 0.86, st_runes 0.491 → 0.454 | 47.0 % sur 200 | rejeté |
| 820 | ev_units 0.3 → 0.295 | 44.8 % sur 200 | rejeté |
| 821 | st_ctrl 2.326 → 2.44 | 47.5 % sur 200 | rejeté |
| 822 | uv_champ 1 → 1.032, st_near 2.066 → 2.707 | 50.0 % sur 400 | rejeté |
| 823 | uv_gank 0.696 → 1.11, play 1.2 → 0.835 | 51.7 % sur 600 | rejeté |
| 824 | ev_units 0.3 → 0.279 | 50.4 % sur 400 | rejeté |
| 825 | st_near 2.066 → 1.726, ev_drew 0.627 → 0.495, margin 1.5 → 1.055 | 50.4 % sur 400 | rejeté |
| 826 | st_near 2.066 → 2.672, ev_ctrl 1.597 → 1.709, ev_drew 0.627 → 0.744 | 48.5 % sur 200 | rejeté |
| 827 | uv_ready 0.947 → 0.818 | 50.8 % sur 400 | rejeté |
| 828 | bv_gank 0.6 → 0.725, st_hand 0.966 → 0.42, uv_champ 1 → 0.73 | 48.3 % sur 200 | rejeté |
| 829 | st_near 2.066 → 2.373, ev_units 0.3 → 0.204, st_hand 0.966 → 0.762 | 51.8 % sur 400 | rejeté |
| 830 | st_hand 0.966 → 0.758, uv_kw 1.2 → 1.184 | 49.1 % sur 400 | rejeté |
| 831 | uv_tank 1 → 1.409 | 45.8 % sur 200 | rejeté |
| 832 | bv_gank 0.6 → 0.53 | 45.3 % sur 200 | rejeté |
| 833 | remPen 0.617 → 0.504 | 50.6 % sur 400 | rejeté |
| 834 | uv_ready 0.947 → 0.834, ev_units 0.3 → 0.216, st_runes 0.491 → 0.559 | 47.3 % sur 200 | rejeté |
| 835 | st_near 2.066 → 1.379, st_ctrl 2.326 → 3.579 | 48.8 % sur 200 | rejeté |
| 836 | ev_might 0.446 → 0.407 | 50.0 % sur 200 | rejeté |
| 837 | play 1.2 → 1.336 | 52.4 % sur 400 | rejeté |
| 838 | st_might 0.612 → 0.975, st_ctrl 2.326 → 4.296, trap 0.26 → 0.253 | 53.4 % sur 600 | rejeté |
| 839 | ev_ctrl 1.597 → 1.196, ev_drew 0.627 → 0.454 | 48.4 % sur 400 | rejeté |
| 840 | st_ctrl 2.326 → 3.349, ev_might 0.446 → 0.265 | 47.8 % sur 200 | rejeté |
| 841 | ev_ctrl 1.597 → 1.271, st_hand 0.966 → 0.755, ab 0.5 → 0.409 | 52.0 % sur 400 | rejeté |
| 842 | uv_kw 1.2 → 1.087 | 46.3 % sur 200 | rejeté |
| 843 | marginLethal 2.5 → 2.204 | 48.8 % sur 200 | rejeté |
| 844 | uv_champ 1 → 0.698, ev_might 0.446 → 0.535, margin 1.5 → 1.54 | 50.0 % sur 200 | rejeté |
| 845 | ev_drew 0.627 → 0.524, uv_gank 0.696 → 0.644, ab 0.5 → 0.596 | 50.1 % sur 400 | rejeté |
| 846 | st_hand 0.966 → 0.653 | 46.5 % sur 200 | rejeté |
| 847 | ev_drew 0.627 → 0.534, ev_units 0.3 → 0.447, bv_gank 0.6 → 0.439 | 50.0 % sur 200 | rejeté |
| 848 | ev_drew 0.627 → 0.581, uv_champ 1 → 0.576 | 50.0 % sur 200 | rejeté |
| 849 | st_might 0.612 → 0.777, uv_champ 1 → 0.622, bv_gank 0.6 → 0.593 | 50.6 % sur 400 | rejeté |
| 850 | uv_ready 0.947 → 0.894, margin 1.5 → 1.364, uv_gank 0.696 → 0.415 | 46.3 % sur 200 | rejeté |
| 851 | st_runes 0.491 → 0.516, ev_drew 0.627 → 0.797 | 52.5 % sur 400 | rejeté |
| 852 | uv_kw 1.2 → 1.578, st_near 2.066 → 1.832, ev_units 0.3 → 0.432 | 51.3 % sur 400 | rejeté |

## Changements adoptés (40 derniers)

- 2026-12-10 : st_runes 0.404 → 0.491, ev_might 0.471 → 0.446, st_might 0.561 → 0.612 (55.2 % sur 600)
- 2026-12-10 : st_might 0.659 → 0.561, ev_ctrl 1.5 → 1.597 (54.9 % sur 600)
- 2026-12-10 : uv_ready 0.8 → 0.947 (55.9 % sur 600)
- 2026-12-10 : remPen 0.6 → 0.617 (55.2 % sur 600)
- 2026-12-10 : st_hand 0.8 → 0.966, st_ctrl 2.192 → 2.326 (55.2 % sur 600)
- 2026-12-10 : ev_might 0.6 → 0.471 (54.7 % sur 600)
- 2026-12-10 : st_might 0.6 → 0.659, uv_gank 0.5 → 0.696, st_near 2 → 2.066 (56.1 % sur 600)
- 2026-12-10 : ev_drew 0.8 → 0.627 (55.0 % sur 600)
- 2026-12-08 : st_ctrl 2.5 → 2.192, trap 0.5 → 0.26, st_runes 0.3 → 0.404 (55.4 % sur 600)

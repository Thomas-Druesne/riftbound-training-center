# Réglage de l’IA par auto-apprentissage — Adversaire confirmé (profil `hard`)

Dernière session : 2026-12-14 20:09 UTC · 662 essais · 7 adoptés · 201000 parties · 300 min max · 4 processus.
Total depuis le début : 1068000 parties.
Poids appris contre poids de départ : **45.9 %** de victoires sur 400 parties.

## Poids actuels (différents des valeurs de départ)

| Poids | Départ | Actuel |
|---|---|---|
| ev_might | 0.6 | 0.705 |
| ev_units | 0.3 | 0.507 |
| ev_ctrl | 1.5 | 1.238 |
| ev_drew | 0.8 | 0.409 |
| st_near | 2 | 1.23 |
| st_ctrl | 2.5 | 2.035 |
| st_might | 0.6 | 0.554 |
| st_hand | 0.8 | 1.134 |
| st_runes | 0.3 | 0.491 |
| uv_kw | 1.2 | 0.925 |
| uv_tank | 1 | 1.212 |
| uv_gank | 0.5 | 0.688 |
| bv_gank | 0.6 | 0.599 |
| uv_champ | 1 | 1.389 |
| uv_ready | 0.8 | 0.467 |
| uv_adv | 1.5 | 1.793 |
| marginLethal | 2.5 | 2.714 |
| remPen | 0.6 | 0.617 |
| play | 1.2 | 1.547 |
| trap | 0.5 | 0.272 |
| ab | 0.5 | 0.667 |

## Qualité de jeu des poids actuels (toutes les parties de la session)

- Actions refusées par le moteur : 26958906 (134.12 par partie)
- Parties bloquées : 0
- Erreurs : 0

Cartes gardées en main en fin de tour alors qu’elles étaient payables (hors [Reaction]) — à vérifier à la main :

| Carte | Fins de tour payable en main | Fins de tour en main |
|---|---|---|
| Seal of Discord | 1462 | 1759 |
| Seal of Focus | 1006 | 1216 |
| Seal of Strength | 1358 | 1665 |
| Seal of Unity | 1568 | 2259 |
| Bellows Breath | 42996 | 67391 |
| Seal of Rage | 1760 | 2779 |
| Charm | 38289 | 62366 |
| Twilight Shroud | 13688 | 22961 |
| Factory Recall | 5553 | 9648 |
| Lightning Rush | 6108 | 11260 |
| Cleave | 12541 | 23750 |
| Temptation | 564 | 1070 |
| Blood Rush | 5603 | 10958 |
| Steel Paws | 4076 | 8587 |
| Vault Breaker | 3143 | 6823 |
| Consuming Curse | 1262 | 2797 |
| Improvised Projectile | 1914 | 4350 |
| Punch First | 48556 | 110831 |
| Death Mark | 3304 | 7635 |
| Nazuman Ntofo | 2738 | 6416 |

Ciblages suspects (un pump sur l’ennemi, un sort nuisible sur sa propre unité) — souvent un bug de l’IA :

| Carte : ciblage | Fois |
|---|---|
| Gust : hand sur ma propre unité (en combat) | 2539 |
| Gust : hand sur ma propre unité | 1239 |
| Blastcone Fae : might sur ma propre unité | 883 |
| War Scout : pump sur une unité ennemie | 208 |
| Fight or Flight : recall sur ma propre unité | 157 |
| Solari Shieldbearer : stun sur ma propre unité | 144 |
| Fight or Flight : recall sur ma propre unité (en combat) | 102 |
| Piercing Light : dmg sur ma propre unité | 82 |
| Improvised Projectile : dmg sur ma propre unité | 41 |
| Rebuke : hand sur ma propre unité (en combat) | 28 |
| Wind and Ghosts : hand sur ma propre unité (en combat) | 3 |

## Essais de cette session

| # | Changement | Score du challenger | Résultat |
|---|---|---|---|
| 1 | ev_units 0.287 → 0.339, st_hand 1.134 → 1.057, uv_gank 0.789 → 0.759 | 52.5 % sur 400 | rejeté |
| 2 | ev_might 0.63 → 0.784, uv_tank 1 → 1.998, ev_drew 0.478 → 0.279 | 47.1 % sur 400 | rejeté |
| 3 | margin 1.5 → 1.21, ev_might 0.63 → 1.031, st_runes 0.491 → 0.751 | 45.8 % sur 200 | rejeté |
| 4 | uv_kw 0.587 → 0.541, bv_gank 0.599 → 0.795, play 1.547 → 1.249 | 49.8 % sur 200 | rejeté |
| 5 | ev_might 0.63 → 0.529, st_might 0.554 → 0.455 | 49.3 % sur 200 | rejeté |
| 6 | trap 0.272 → 0.392, ev_ctrl 1.532 → 1.263 | 46.3 % sur 200 | rejeté |
| 7 | uv_champ 1.36 → 1.446 | 50.8 % sur 600 | rejeté |
| 8 | ev_might 0.63 → 0.8, ev_units 0.287 → 0.401 | 48.0 % sur 200 | rejeté |
| 9 | st_runes 0.491 → 0.658, st_ctrl 2.035 → 2.342, ev_ctrl 1.532 → 1.905 | 51.9 % sur 400 | rejeté |
| 10 | uv_ready 0.913 → 1.259, st_hand 1.134 → 0.791, uv_adv 1.793 → 1.642 | 47.0 % sur 200 | rejeté |
| 11 | uv_ready 0.913 → 0.72, uv_champ 1.36 → 1.018, trap 0.272 → 0.309 | 52.6 % sur 400 | rejeté |
| 12 | ev_drew 0.478 → 0.409 | 55.1 % sur 600 | **adopté** |
| 13 | bv_gank 0.599 → 0.641, ev_might 0.63 → 0.513, st_might 0.554 → 0.751 | 44.8 % sur 200 | rejeté |
| 14 | uv_adv 1.793 → 2.7 | 52.3 % sur 400 | rejeté |
| 15 | margin 1.5 → 1.045, ev_units 0.287 → 0.208, ab 0.667 → 0.744 | 47.8 % sur 200 | rejeté |
| 16 | ev_units 0.287 → 0.439 | 44.5 % sur 200 | rejeté |
| 17 | ev_units 0.287 → 0.215, uv_champ 1.36 → 2.263 | 51.0 % sur 400 | rejeté |
| 18 | uv_tank 1 → 1.125 | 52.3 % sur 400 | rejeté |
| 19 | uv_kw 0.587 → 0.43 | 48.9 % sur 400 | rejeté |
| 20 | st_ctrl 2.035 → 1.962, play 1.547 → 1.245 | 47.8 % sur 200 | rejeté |
| 21 | bv_gank 0.599 → 0.527, ev_drew 0.409 → 0.886 | 51.9 % sur 400 | rejeté |
| 22 | st_ctrl 2.035 → 2.19 | 46.3 % sur 200 | rejeté |
| 23 | uv_tank 1 → 1.232, ev_units 0.287 → 0.381, trap 0.272 → 0.309 | 49.3 % sur 200 | rejeté |
| 24 | uv_tank 1 → 1.212 | 55.7 % sur 600 | **adopté** |
| 25 | uv_gank 0.789 → 0.747, st_ctrl 2.035 → 1.223, trap 0.272 → 0.194 | 51.5 % sur 400 | rejeté |
| 26 | uv_adv 1.793 → 1.412 | 47.3 % sur 200 | rejeté |
| 27 | trap 0.272 → 0.431, st_ctrl 2.035 → 2.261, st_runes 0.491 → 0.428 | 47.3 % sur 200 | rejeté |
| 28 | uv_gank 0.789 → 0.534 | 51.6 % sur 400 | rejeté |
| 29 | ev_drew 0.409 → 0.401, st_hand 1.134 → 1.089, ev_units 0.287 → 0.351 | 51.3 % sur 400 | rejeté |
| 30 | marginLethal 2.714 → 2.332, uv_champ 1.36 → 0.753, trap 0.272 → 0.172 | 49.1 % sur 400 | rejeté |
| 31 | uv_ready 0.913 → 0.694, ab 0.667 → 0.52 | 49.8 % sur 400 | rejeté |
| 32 | uv_gank 0.789 → 0.861, ev_drew 0.409 → 0.397 | 46.3 % sur 200 | rejeté |
| 33 | ev_drew 0.409 → 0.521, uv_gank 0.789 → 0.813 | 52.3 % sur 400 | rejeté |
| 34 | uv_champ 1.36 → 1.499 | 48.5 % sur 200 | rejeté |
| 35 | uv_tank 1.212 → 0.766 | 50.8 % sur 400 | rejeté |
| 36 | trap 0.272 → 0.23 | 50.5 % sur 400 | rejeté |
| 37 | uv_gank 0.789 → 0.96 | 49.8 % sur 200 | rejeté |
| 38 | bv_gank 0.599 → 0.325, st_runes 0.491 → 0.463 | 48.8 % sur 200 | rejeté |
| 39 | st_ctrl 2.035 → 3.221, trap 0.272 → 0.411 | 48.4 % sur 400 | rejeté |
| 40 | uv_champ 1.36 → 2.094 | 52.8 % sur 400 | rejeté |
| 41 | st_hand 1.134 → 1.476 | 51.6 % sur 600 | rejeté |
| 42 | trap 0.272 → 0.292 | 45.5 % sur 200 | rejeté |
| 43 | st_ctrl 2.035 → 1.913, uv_adv 1.793 → 1.346, ev_might 0.63 → 0.487 | 50.3 % sur 200 | rejeté |
| 44 | ev_drew 0.409 → 0.264, uv_ready 0.913 → 1.444, ev_might 0.63 → 0.834 | 51.3 % sur 400 | rejeté |
| 45 | ev_ctrl 1.532 → 1.511 | 45.3 % sur 200 | rejeté |
| 46 | ev_ctrl 1.532 → 1.297 | 48.5 % sur 200 | rejeté |
| 47 | st_might 0.554 → 0.575, uv_ready 0.913 → 0.898 | 51.0 % sur 400 | rejeté |
| 48 | ev_might 0.63 → 0.429 | 51.3 % sur 400 | rejeté |
| 49 | st_hand 1.134 → 1.172, trap 0.272 → 0.221, ev_drew 0.409 → 0.408 | 52.6 % sur 400 | rejeté |
| 50 | st_hand 1.134 → 1.215 | 50.3 % sur 200 | rejeté |
| 51 | bv_gank 0.599 → 0.483, st_hand 1.134 → 0.987, uv_ready 0.913 → 0.63 | 50.8 % sur 400 | rejeté |
| 52 | ev_units 0.287 → 0.398, margin 1.5 → 1.508, st_hand 1.134 → 0.544 | 52.1 % sur 600 | rejeté |
| 53 | st_hand 1.134 → 2.162, ev_drew 0.409 → 0.615 | 51.3 % sur 400 | rejeté |
| 54 | bv_gank 0.599 → 0.526 | 50.4 % sur 400 | rejeté |
| 55 | uv_tank 1.212 → 1.2, ev_might 0.63 → 1.112 | 51.1 % sur 400 | rejeté |
| 56 | bv_gank 0.599 → 0.857 | 51.5 % sur 400 | rejeté |
| 57 | ab 0.667 → 0.456, ev_might 0.63 → 0.733, st_hand 1.134 → 1.666 | 52.3 % sur 600 | rejeté |
| 58 | uv_kw 0.587 → 0.501, ab 0.667 → 0.564, margin 1.5 → 1.338 | 44.3 % sur 200 | rejeté |
| 59 | st_might 0.554 → 0.684, uv_adv 1.793 → 1.816, marginLethal 2.714 → 3.343 | 52.6 % sur 400 | rejeté |
| 60 | ab 0.667 → 0.513, st_ctrl 2.035 → 2.67, uv_ready 0.913 → 0.667 | 46.0 % sur 200 | rejeté |
| 61 | ev_drew 0.409 → 0.618 | 50.1 % sur 400 | rejeté |
| 62 | st_hand 1.134 → 0.685 | 46.3 % sur 200 | rejeté |
| 63 | st_hand 1.134 → 1.27, st_might 0.554 → 0.471, trap 0.272 → 0.385 | 47.0 % sur 200 | rejeté |
| 64 | uv_gank 0.789 → 1.071 | 51.6 % sur 400 | rejeté |
| 65 | uv_gank 0.789 → 0.692 | 49.8 % sur 200 | rejeté |
| 66 | ev_might 0.63 → 0.493, st_near 1.385 → 0.9 | 49.0 % sur 200 | rejeté |
| 67 | ab 0.667 → 0.588, uv_champ 1.36 → 1.225 | 49.5 % sur 200 | rejeté |
| 68 | uv_ready 0.913 → 0.675 | 50.8 % sur 400 | rejeté |
| 69 | uv_champ 1.36 → 0.944, ev_drew 0.409 → 0.504 | 50.3 % sur 200 | rejeté |
| 70 | margin 1.5 → 2.947 | 43.0 % sur 200 | rejeté |
| 71 | ev_units 0.287 → 0.349, play 1.547 → 1.161 | 45.0 % sur 200 | rejeté |
| 72 | st_runes 0.491 → 0.385, ev_might 0.63 → 0.72 | 46.5 % sur 200 | rejeté |
| 73 | margin 1.5 → 2.243, st_near 1.385 → 1.131 | 53.4 % sur 600 | rejeté |
| 74 | uv_adv 1.793 → 2.455, ev_ctrl 1.532 → 1.221, ev_units 0.287 → 0.518 | 51.7 % sur 600 | rejeté |
| 75 | marginLethal 2.714 → 3.15 | 49.3 % sur 200 | rejeté |
| 76 | uv_tank 1.212 → 1.347 | 48.3 % sur 200 | rejeté |
| 77 | ev_units 0.287 → 0.338 | 46.3 % sur 200 | rejeté |
| 78 | st_near 1.385 → 1.129, uv_adv 1.793 → 2.032 | 52.9 % sur 600 | rejeté |
| 79 | uv_champ 1.36 → 1.524, ev_might 0.63 → 0.463, play 1.547 → 2.151 | 43.0 % sur 200 | rejeté |
| 80 | ev_ctrl 1.532 → 2.764, st_near 1.385 → 1.179, st_ctrl 2.035 → 2.168 | 50.0 % sur 200 | rejeté |
| 81 | ab 0.667 → 0.703, play 1.547 → 1.749, ev_units 0.287 → 0.544 | 48.5 % sur 200 | rejeté |
| 82 | marginLethal 2.714 → 2.162, uv_adv 1.793 → 1.702 | 50.5 % sur 200 | rejeté |
| 83 | margin 1.5 → 1.047, st_might 0.554 → 0.743 | 52.5 % sur 400 | rejeté |
| 84 | uv_gank 0.789 → 1.14 | 50.3 % sur 200 | rejeté |
| 85 | st_hand 1.134 → 0.837, margin 1.5 → 2.026, st_runes 0.491 → 0.289 | 46.3 % sur 200 | rejeté |
| 86 | margin 1.5 → 1.179, ev_might 0.63 → 0.711 | 51.0 % sur 400 | rejeté |
| 87 | uv_champ 1.36 → 1.167 | 50.5 % sur 200 | rejeté |
| 88 | uv_kw 0.587 → 0.687, st_might 0.554 → 0.45, trap 0.272 → 0.275 | 48.4 % sur 400 | rejeté |
| 89 | st_hand 1.134 → 1.168 | 52.4 % sur 400 | rejeté |
| 90 | uv_ready 0.913 → 0.772, bv_gank 0.599 → 0.833 | 50.5 % sur 200 | rejeté |
| 91 | st_near 1.385 → 1.634, ev_drew 0.409 → 0.711, uv_gank 0.789 → 0.978 | 50.5 % sur 400 | rejeté |
| 92 | ev_might 0.63 → 0.676, st_ctrl 2.035 → 2.679, play 1.547 → 1.292 | 50.5 % sur 400 | rejeté |
| 93 | bv_gank 0.599 → 0.85 | 50.0 % sur 200 | rejeté |
| 94 | st_hand 1.134 → 0.86, ev_units 0.287 → 0.279 | 47.8 % sur 200 | rejeté |
| 95 | ab 0.667 → 0.748, trap 0.272 → 0.277 | 50.1 % sur 400 | rejeté |
| 96 | ev_drew 0.409 → 0.601, uv_kw 0.587 → 0.556, uv_champ 1.36 → 0.926 | 47.8 % sur 200 | rejeté |
| 97 | remPen 0.617 → 0.477, ev_might 0.63 → 0.539 | 49.5 % sur 200 | rejeté |
| 98 | st_might 0.554 → 0.624, uv_adv 1.793 → 1.67 | 52.4 % sur 400 | rejeté |
| 99 | trap 0.272 → 0.413 | 52.0 % sur 400 | rejeté |
| 100 | bv_gank 0.599 → 0.498 | 49.0 % sur 200 | rejeté |
| 101 | uv_tank 1.212 → 0.846 | 52.6 % sur 400 | rejeté |
| 102 | margin 1.5 → 1.748, st_runes 0.491 → 0.275, uv_adv 1.793 → 1.378 | 45.5 % sur 200 | rejeté |
| 103 | trap 0.272 → 0.223, uv_tank 1.212 → 1.555 | 50.5 % sur 200 | rejeté |
| 104 | uv_adv 1.793 → 1.52, ev_might 0.63 → 0.452, st_might 0.554 → 0.364 | 47.3 % sur 200 | rejeté |
| 105 | uv_tank 1.212 → 1.189, ev_might 0.63 → 0.475 | 49.3 % sur 400 | rejeté |
| 106 | uv_champ 1.36 → 1.071 | 50.3 % sur 200 | rejeté |
| 107 | ev_drew 0.409 → 0.329, ev_ctrl 1.532 → 1.206, st_hand 1.134 → 0.937 | 50.0 % sur 200 | rejeté |
| 108 | ev_ctrl 1.532 → 1.473, uv_gank 0.789 → 0.735 | 47.8 % sur 200 | rejeté |
| 109 | bv_gank 0.599 → 0.662, uv_tank 1.212 → 1.054, st_hand 1.134 → 0.882 | 52.4 % sur 600 | rejeté |
| 110 | ev_might 0.63 → 0.472, st_ctrl 2.035 → 1.734, uv_champ 1.36 → 1.352 | 47.5 % sur 200 | rejeté |
| 111 | remPen 0.617 → 0.43, st_ctrl 2.035 → 2.591, st_near 1.385 → 0.875 | 48.0 % sur 200 | rejeté |
| 112 | uv_champ 1.36 → 0.813, ev_drew 0.409 → 0.407 | 47.5 % sur 200 | rejeté |
| 113 | ev_units 0.287 → 0.242, play 1.547 → 1.278, uv_champ 1.36 → 0.612 | 49.5 % sur 200 | rejeté |
| 114 | ev_units 0.287 → 0.253, ev_might 0.63 → 0.829 | 48.5 % sur 200 | rejeté |
| 115 | ev_might 0.63 → 0.668, st_runes 0.491 → 0.503, ev_units 0.287 → 0.397 | 50.0 % sur 200 | rejeté |
| 116 | st_ctrl 2.035 → 2.39, play 1.547 → 1.701 | 49.8 % sur 200 | rejeté |
| 117 | ev_ctrl 1.532 → 2.772, play 1.547 → 1.238 | 52.0 % sur 400 | rejeté |
| 118 | bv_gank 0.599 → 0.568 | 50.3 % sur 200 | rejeté |
| 119 | uv_adv 1.793 → 2.247, ab 0.667 → 0.504, remPen 0.617 → 0.525 | 51.6 % sur 600 | rejeté |
| 120 | uv_kw 0.587 → 0.403 | 49.0 % sur 400 | rejeté |
| 121 | st_near 1.385 → 1.004, ev_might 0.63 → 0.586 | 48.5 % sur 400 | rejeté |
| 122 | remPen 0.617 → 0.623, ev_drew 0.409 → 0.64, ev_ctrl 1.532 → 1.484 | 52.7 % sur 600 | rejeté |
| 123 | uv_gank 0.789 → 0.612, ev_ctrl 1.532 → 1.073, uv_champ 1.36 → 1.831 | 51.6 % sur 400 | rejeté |
| 124 | bv_gank 0.599 → 0.426, uv_gank 0.789 → 0.757, st_runes 0.491 → 0.654 | 48.5 % sur 200 | rejeté |
| 125 | st_hand 1.134 → 0.967, uv_tank 1.212 → 1.279 | 46.8 % sur 200 | rejeté |
| 126 | st_hand 1.134 → 0.782 | 52.8 % sur 400 | rejeté |
| 127 | ev_ctrl 1.532 → 2.44, st_near 1.385 → 0.989, remPen 0.617 → 0.684 | 50.5 % sur 200 | rejeté |
| 128 | st_near 1.385 → 1.24, st_runes 0.491 → 0.574 | 50.6 % sur 400 | rejeté |
| 129 | uv_adv 1.793 → 2.715, ab 0.667 → 0.579, st_near 1.385 → 1.432 | 51.4 % sur 400 | rejeté |
| 130 | ev_drew 0.409 → 0.296, bv_gank 0.599 → 0.684 | 49.8 % sur 200 | rejeté |
| 131 | ev_might 0.63 → 0.725, ev_units 0.287 → 0.238, play 1.547 → 1.805 | 51.9 % sur 600 | rejeté |
| 132 | st_hand 1.134 → 0.871, play 1.547 → 1.764 | 45.5 % sur 200 | rejeté |
| 133 | uv_adv 1.793 → 1.717 | 51.0 % sur 400 | rejeté |
| 134 | remPen 0.617 → 0.947, st_runes 0.491 → 0.584, ev_might 0.63 → 0.384 | 52.3 % sur 400 | rejeté |
| 135 | uv_ready 0.913 → 1.21 | 44.0 % sur 200 | rejeté |
| 136 | st_runes 0.491 → 0.302 | 52.4 % sur 400 | rejeté |
| 137 | st_near 1.385 → 1.856, ev_units 0.287 → 0.288 | 51.8 % sur 400 | rejeté |
| 138 | uv_adv 1.793 → 2.259, uv_kw 0.587 → 0.573 | 48.3 % sur 200 | rejeté |
| 139 | ab 0.667 → 0.667, ev_might 0.63 → 0.504, ev_units 0.287 → 0.365 | 49.8 % sur 200 | rejeté |
| 140 | ev_ctrl 1.532 → 0.927, bv_gank 0.599 → 0.708, ev_drew 0.409 → 0.399 | 48.9 % sur 400 | rejeté |
| 141 | play 1.547 → 2.062, ev_units 0.287 → 0.197 | 49.6 % sur 400 | rejeté |
| 142 | ev_units 0.287 → 0.507, uv_ready 0.913 → 0.783, ev_ctrl 1.532 → 0.849 | 55.0 % sur 600 | **adopté** |
| 143 | st_hand 1.134 → 1.432, st_might 0.554 → 0.494 | 46.5 % sur 200 | rejeté |
| 144 | st_might 0.554 → 0.358 | 51.7 % sur 600 | rejeté |
| 145 | play 1.547 → 1.474, st_hand 1.134 → 1.287, trap 0.272 → 0.136 | 46.3 % sur 200 | rejeté |
| 146 | ev_units 0.507 → 0.335 | 47.3 % sur 200 | rejeté |
| 147 | uv_adv 1.793 → 1.051, ev_units 0.507 → 0.704, st_near 1.385 → 1.731 | 49.8 % sur 400 | rejeté |
| 148 | ev_drew 0.409 → 0.297, play 1.547 → 2.274, st_ctrl 2.035 → 2.026 | 49.0 % sur 200 | rejeté |
| 149 | ev_drew 0.409 → 0.516, trap 0.272 → 0.369 | 52.0 % sur 400 | rejeté |
| 150 | uv_champ 1.36 → 1.002, uv_kw 0.587 → 0.616, uv_gank 0.789 → 0.794 | 50.0 % sur 200 | rejeté |
| 151 | ev_might 0.63 → 0.422, st_ctrl 2.035 → 1.914 | 47.8 % sur 200 | rejeté |
| 152 | st_hand 1.134 → 0.729, st_might 0.554 → 0.627 | 51.8 % sur 600 | rejeté |
| 153 | st_near 1.385 → 1.427, uv_kw 0.587 → 0.42 | 50.5 % sur 200 | rejeté |
| 154 | uv_kw 0.587 → 0.516, uv_adv 1.793 → 2.108, uv_gank 0.789 → 0.656 | 49.0 % sur 200 | rejeté |
| 155 | st_might 0.554 → 0.682 | 52.2 % sur 600 | rejeté |
| 156 | ab 0.667 → 0.918, margin 1.5 → 1.761 | 47.5 % sur 200 | rejeté |
| 157 | st_ctrl 2.035 → 2.093 | 48.0 % sur 200 | rejeté |
| 158 | st_hand 1.134 → 1.447, uv_kw 0.587 → 0.564, trap 0.272 → 0.237 | 52.5 % sur 400 | rejeté |
| 159 | ev_drew 0.409 → 0.322 | 47.8 % sur 200 | rejeté |
| 160 | uv_ready 0.783 → 0.74, uv_tank 1.212 → 1.33, ev_units 0.507 → 0.4 | 47.8 % sur 200 | rejeté |
| 161 | ev_drew 0.409 → 0.39, ev_ctrl 0.849 → 0.945, st_near 1.385 → 1.383 | 50.0 % sur 200 | rejeté |
| 162 | uv_champ 1.36 → 1.869, uv_kw 0.587 → 0.52 | 51.4 % sur 400 | rejeté |
| 163 | marginLethal 2.714 → 2.282, uv_tank 1.212 → 1.79, st_might 0.554 → 0.384 | 52.4 % sur 400 | rejeté |
| 164 | ab 0.667 → 0.912 | 46.5 % sur 200 | rejeté |
| 165 | ev_might 0.63 → 0.484 | 50.5 % sur 400 | rejeté |
| 166 | st_hand 1.134 → 1.578, st_ctrl 2.035 → 1.757, uv_adv 1.793 → 1.255 | 49.3 % sur 400 | rejeté |
| 167 | uv_champ 1.36 → 1.063, ev_drew 0.409 → 0.349, st_ctrl 2.035 → 2.229 | 48.5 % sur 200 | rejeté |
| 168 | st_near 1.385 → 0.794, uv_adv 1.793 → 1.75 | 49.5 % sur 200 | rejeté |
| 169 | uv_adv 1.793 → 1.556, margin 1.5 → 1.121, st_ctrl 2.035 → 1.442 | 49.3 % sur 200 | rejeté |
| 170 | ev_drew 0.409 → 0.453, ev_ctrl 0.849 → 0.925, remPen 0.617 → 0.566 | 51.0 % sur 400 | rejeté |
| 171 | ev_ctrl 0.849 → 0.919, st_ctrl 2.035 → 2.47, ev_units 0.507 → 0.469 | 52.4 % sur 400 | rejeté |
| 172 | st_hand 1.134 → 1.071, ev_might 0.63 → 0.635 | 47.5 % sur 200 | rejeté |
| 173 | uv_ready 0.783 → 0.897, uv_kw 0.587 → 0.521, uv_adv 1.793 → 1.921 | 52.6 % sur 400 | rejeté |
| 174 | ev_units 0.507 → 0.464, ev_ctrl 0.849 → 0.701 | 50.8 % sur 200 | rejeté |
| 175 | ev_might 0.63 → 0.869, ev_drew 0.409 → 0.458 | 46.5 % sur 200 | rejeté |
| 176 | st_ctrl 2.035 → 1.287 | 49.0 % sur 200 | rejeté |
| 177 | uv_champ 1.36 → 1.317, margin 1.5 → 1.658 | 52.7 % sur 600 | rejeté |
| 178 | trap 0.272 → 0.708, uv_adv 1.793 → 1.843, st_ctrl 2.035 → 1.695 | 50.6 % sur 400 | rejeté |
| 179 | st_near 1.385 → 2.319, uv_adv 1.793 → 2.198 | 50.6 % sur 400 | rejeté |
| 180 | uv_tank 1.212 → 1.057, trap 0.272 → 0.445, st_runes 0.491 → 0.777 | 47.8 % sur 200 | rejeté |
| 181 | ev_might 0.63 → 0.784, uv_ready 0.783 → 0.643 | 52.2 % sur 600 | rejeté |
| 182 | uv_ready 0.783 → 0.731 | 47.0 % sur 200 | rejeté |
| 183 | ev_drew 0.409 → 0.215, marginLethal 2.714 → 1.653, st_might 0.554 → 0.591 | 54.3 % sur 600 | rejeté |
| 184 | ev_units 0.507 → 0.531, uv_ready 0.783 → 0.901, marginLethal 2.714 → 4.5 | 51.6 % sur 400 | rejeté |
| 185 | uv_adv 1.793 → 2.595, ev_might 0.63 → 1.113, trap 0.272 → 0.259 | 52.4 % sur 400 | rejeté |
| 186 | st_might 0.554 → 0.509 | 46.5 % sur 200 | rejeté |
| 187 | margin 1.5 → 1.24 | 51.6 % sur 400 | rejeté |
| 188 | ev_drew 0.409 → 0.282, st_might 0.554 → 0.453 | 47.0 % sur 200 | rejeté |
| 189 | ev_ctrl 0.849 → 0.375 | 50.8 % sur 200 | rejeté |
| 190 | ev_ctrl 0.849 → 0.819, st_might 0.554 → 0.551, st_hand 1.134 → 1.256 | 49.1 % sur 400 | rejeté |
| 191 | ev_might 0.63 → 0.497, uv_ready 0.783 → 0.815, marginLethal 2.714 → 4.334 | 50.0 % sur 200 | rejeté |
| 192 | play 1.547 → 1.979, bv_gank 0.599 → 0.989, ev_might 0.63 → 0.835 | 47.5 % sur 200 | rejeté |
| 193 | ab 0.667 → 0.674, st_hand 1.134 → 1.477, play 1.547 → 1.687 | 50.5 % sur 400 | rejeté |
| 194 | st_might 0.554 → 0.407 | 50.0 % sur 200 | rejeté |
| 195 | ev_drew 0.409 → 0.297, play 1.547 → 1.924 | 51.3 % sur 600 | rejeté |
| 196 | uv_gank 0.789 → 0.821 | 46.8 % sur 200 | rejeté |
| 197 | ev_drew 0.409 → 0.399, remPen 0.617 → 0.478, bv_gank 0.599 → 0.75 | 47.5 % sur 200 | rejeté |
| 198 | ev_drew 0.409 → 0.29 | 48.0 % sur 200 | rejeté |
| 199 | st_ctrl 2.035 → 1.558 | 50.8 % sur 200 | rejeté |
| 200 | ev_might 0.63 → 0.758 | 50.0 % sur 200 | rejeté |
| 201 | uv_tank 1.212 → 1.203, st_might 0.554 → 0.547 | 49.8 % sur 400 | rejeté |
| 202 | ev_might 0.63 → 0.628 | 48.3 % sur 200 | rejeté |
| 203 | uv_gank 0.789 → 0.928, st_near 1.385 → 1.439 | 45.8 % sur 200 | rejeté |
| 204 | uv_champ 1.36 → 0.847, uv_tank 1.212 → 1.841, st_runes 0.491 → 0.347 | 45.0 % sur 200 | rejeté |
| 205 | play 1.547 → 1.688 | 52.9 % sur 400 | rejeté |
| 206 | uv_tank 1.212 → 1.076 | 52.0 % sur 400 | rejeté |
| 207 | uv_ready 0.783 → 0.861 | 50.8 % sur 200 | rejeté |
| 208 | ev_units 0.507 → 0.284, st_ctrl 2.035 → 1.78 | 48.3 % sur 200 | rejeté |
| 209 | uv_adv 1.793 → 1.905 | 46.3 % sur 200 | rejeté |
| 210 | st_runes 0.491 → 0.495, ev_units 0.507 → 0.296, st_ctrl 2.035 → 3.552 | 48.0 % sur 200 | rejeté |
| 211 | remPen 0.617 → 0.49 | 52.5 % sur 400 | rejeté |
| 212 | ev_ctrl 0.849 → 1.15 | 51.8 % sur 400 | rejeté |
| 213 | uv_tank 1.212 → 1.128 | 49.8 % sur 200 | rejeté |
| 214 | st_might 0.554 → 0.973 | 49.8 % sur 200 | rejeté |
| 215 | ev_ctrl 0.849 → 0.64 | 52.4 % sur 400 | rejeté |
| 216 | ev_drew 0.409 → 0.506, ev_might 0.63 → 0.574 | 46.8 % sur 200 | rejeté |
| 217 | st_near 1.385 → 0.908, ev_drew 0.409 → 0.325 | 49.3 % sur 200 | rejeté |
| 218 | ev_might 0.63 → 0.765, uv_adv 1.793 → 1.964 | 51.3 % sur 600 | rejeté |
| 219 | st_hand 1.134 → 1.299 | 51.4 % sur 400 | rejeté |
| 220 | uv_ready 0.783 → 0.977, st_ctrl 2.035 → 1.396, uv_gank 0.789 → 0.862 | 52.8 % sur 400 | rejeté |
| 221 | ev_might 0.63 → 0.684 | 48.3 % sur 200 | rejeté |
| 222 | uv_adv 1.793 → 1.872, ev_drew 0.409 → 0.527, ev_might 0.63 → 0.77 | 49.5 % sur 200 | rejeté |
| 223 | remPen 0.617 → 0.353, ev_might 0.63 → 0.638, ev_drew 0.409 → 0.554 | 50.0 % sur 200 | rejeté |
| 224 | uv_kw 0.587 → 0.807, st_near 1.385 → 1.53, st_hand 1.134 → 1.268 | 49.8 % sur 200 | rejeté |
| 225 | remPen 0.617 → 0.811, ab 0.667 → 0.667, st_ctrl 2.035 → 3.197 | 49.3 % sur 200 | rejeté |
| 226 | uv_tank 1.212 → 1.249 | 50.6 % sur 400 | rejeté |
| 227 | st_might 0.554 → 0.573, uv_ready 0.783 → 1.247, ab 0.667 → 0.615 | 50.5 % sur 200 | rejeté |
| 228 | uv_champ 1.36 → 1.389 | 55.3 % sur 600 | **adopté** |
| 229 | ev_units 0.507 → 0.348 | 53.8 % sur 600 | rejeté |
| 230 | uv_champ 1.389 → 1.414, ev_ctrl 0.849 → 0.612 | 45.5 % sur 200 | rejeté |
| 231 | uv_adv 1.793 → 2.371, ab 0.667 → 0.583 | 50.5 % sur 200 | rejeté |
| 232 | uv_adv 1.793 → 1.813, ev_ctrl 0.849 → 0.457 | 50.3 % sur 400 | rejeté |
| 233 | ev_might 0.63 → 0.884, ev_units 0.507 → 0.318, ab 0.667 → 0.981 | 52.8 % sur 600 | rejeté |
| 234 | st_hand 1.134 → 0.788, ev_might 0.63 → 0.653 | 48.0 % sur 200 | rejeté |
| 235 | uv_ready 0.783 → 1.005, bv_gank 0.599 → 0.591, play 1.547 → 2.172 | 47.0 % sur 200 | rejeté |
| 236 | marginLethal 2.714 → 2.42 | 45.5 % sur 200 | rejeté |
| 237 | bv_gank 0.599 → 0.727 | 47.3 % sur 200 | rejeté |
| 238 | play 1.547 → 1.306, marginLethal 2.714 → 2.951, uv_gank 0.789 → 0.874 | 44.5 % sur 200 | rejeté |
| 239 | ev_units 0.507 → 0.75 | 50.8 % sur 200 | rejeté |
| 240 | ev_drew 0.409 → 0.386, trap 0.272 → 0.303 | 52.5 % sur 400 | rejeté |
| 241 | ev_ctrl 0.849 → 0.86, trap 0.272 → 0.245 | 47.5 % sur 200 | rejeté |
| 242 | ev_drew 0.409 → 0.412, marginLethal 2.714 → 2.121 | 51.1 % sur 400 | rejeté |
| 243 | uv_ready 0.783 → 0.733 | 50.6 % sur 400 | rejeté |
| 244 | bv_gank 0.599 → 0.655 | 51.0 % sur 400 | rejeté |
| 245 | uv_tank 1.212 → 0.824, st_might 0.554 → 0.581, margin 1.5 → 1.271 | 48.0 % sur 200 | rejeté |
| 246 | uv_tank 1.212 → 1.488, ev_might 0.63 → 0.827 | 51.0 % sur 400 | rejeté |
| 247 | ev_ctrl 0.849 → 0.484 | 50.8 % sur 200 | rejeté |
| 248 | uv_ready 0.783 → 0.467, ev_ctrl 0.849 → 1.238 | 54.7 % sur 600 | **adopté** |
| 249 | bv_gank 0.599 → 0.621, st_might 0.554 → 0.93 | 48.0 % sur 200 | rejeté |
| 250 | uv_adv 1.793 → 2.579, uv_ready 0.467 → 0.731 | 47.5 % sur 200 | rejeté |
| 251 | remPen 0.617 → 0.304, uv_adv 1.793 → 1.894, bv_gank 0.599 → 0.881 | 49.6 % sur 400 | rejeté |
| 252 | st_ctrl 2.035 → 2.121, st_near 1.385 → 1.499, ev_drew 0.409 → 0.473 | 49.8 % sur 200 | rejeté |
| 253 | ev_units 0.507 → 0.482, uv_ready 0.467 → 0.528 | 52.1 % sur 400 | rejeté |
| 254 | uv_ready 0.467 → 0.237, ev_units 0.507 → 0.628 | 49.8 % sur 200 | rejeté |
| 255 | play 1.547 → 1.393, marginLethal 2.714 → 2.266 | 52.0 % sur 400 | rejeté |
| 256 | trap 0.272 → 0.235, st_ctrl 2.035 → 1.422, uv_adv 1.793 → 1.48 | 49.6 % sur 400 | rejeté |
| 257 | ev_might 0.63 → 0.447 | 49.5 % sur 200 | rejeté |
| 258 | st_runes 0.491 → 0.359, ev_units 0.507 → 0.471 | 50.0 % sur 200 | rejeté |
| 259 | margin 1.5 → 1.639, play 1.547 → 1.104, ev_might 0.63 → 0.762 | 50.0 % sur 200 | rejeté |
| 260 | st_hand 1.134 → 1.034, ev_might 0.63 → 0.697 | 50.0 % sur 200 | rejeté |
| 261 | uv_tank 1.212 → 1.496, uv_ready 0.467 → 0.436, st_hand 1.134 → 1.109 | 45.8 % sur 200 | rejeté |
| 262 | uv_ready 0.467 → 0.598, st_hand 1.134 → 0.927, remPen 0.617 → 0.531 | 48.8 % sur 200 | rejeté |
| 263 | ev_might 0.63 → 0.447 | 50.5 % sur 200 | rejeté |
| 264 | bv_gank 0.599 → 0.828, uv_ready 0.467 → 0.213, st_hand 1.134 → 0.925 | 47.3 % sur 200 | rejeté |
| 265 | st_might 0.554 → 0.419, ev_might 0.63 → 0.561 | 48.5 % sur 200 | rejeté |
| 266 | ev_drew 0.409 → 0.506, play 1.547 → 1.863 | 48.0 % sur 200 | rejeté |
| 267 | remPen 0.617 → 0.766, st_ctrl 2.035 → 1.842 | 50.5 % sur 200 | rejeté |
| 268 | uv_champ 1.389 → 1.497, margin 1.5 → 2.084, play 1.547 → 1.357 | 49.0 % sur 200 | rejeté |
| 269 | st_might 0.554 → 0.593 | 44.8 % sur 200 | rejeté |
| 270 | uv_adv 1.793 → 1.704 | 50.8 % sur 400 | rejeté |
| 271 | uv_champ 1.389 → 2.105, ev_drew 0.409 → 0.459 | 52.0 % sur 400 | rejeté |
| 272 | ab 0.667 → 0.483, st_ctrl 2.035 → 1.985, uv_adv 1.793 → 1.923 | 47.3 % sur 200 | rejeté |
| 273 | margin 1.5 → 1.502 | 52.5 % sur 400 | rejeté |
| 274 | ab 0.667 → 0.769, uv_gank 0.789 → 0.619, ev_ctrl 1.238 → 0.957 | 51.6 % sur 400 | rejeté |
| 275 | uv_ready 0.467 → 0.549 | 47.8 % sur 200 | rejeté |
| 276 | ev_might 0.63 → 0.697 | 48.8 % sur 400 | rejeté |
| 277 | uv_tank 1.212 → 0.864, st_ctrl 2.035 → 2.126 | 52.6 % sur 600 | rejeté |
| 278 | uv_champ 1.389 → 1.235 | 47.3 % sur 200 | rejeté |
| 279 | st_might 0.554 → 0.67, margin 1.5 → 1.253, uv_gank 0.789 → 0.56 | 47.0 % sur 200 | rejeté |
| 280 | uv_tank 1.212 → 1.223, ab 0.667 → 0.361 | 50.3 % sur 400 | rejeté |
| 281 | uv_adv 1.793 → 1.495 | 50.8 % sur 200 | rejeté |
| 282 | st_ctrl 2.035 → 3.425 | 48.5 % sur 200 | rejeté |
| 283 | ev_might 0.63 → 0.788 | 47.0 % sur 200 | rejeté |
| 284 | bv_gank 0.599 → 1.053 | 43.3 % sur 200 | rejeté |
| 285 | st_hand 1.134 → 1.119, ev_ctrl 1.238 → 1.1 | 47.5 % sur 200 | rejeté |
| 286 | uv_champ 1.389 → 1.401, ab 0.667 → 0.706 | 51.0 % sur 400 | rejeté |
| 287 | ev_units 0.507 → 1.005, uv_gank 0.789 → 1.155 | 49.3 % sur 200 | rejeté |
| 288 | ab 0.667 → 0.538 | 51.6 % sur 600 | rejeté |
| 289 | uv_adv 1.793 → 1.7, ev_ctrl 1.238 → 1.499 | 48.0 % sur 200 | rejeté |
| 290 | uv_champ 1.389 → 2.104 | 49.5 % sur 200 | rejeté |
| 291 | uv_champ 1.389 → 1.662 | 47.3 % sur 200 | rejeté |
| 292 | st_near 1.385 → 2.423 | 52.3 % sur 400 | rejeté |
| 293 | ev_might 0.63 → 0.511 | 46.3 % sur 200 | rejeté |
| 294 | margin 1.5 → 2.613 | 47.0 % sur 200 | rejeté |
| 295 | st_might 0.554 → 0.472 | 50.3 % sur 400 | rejeté |
| 296 | st_runes 0.491 → 0.631, uv_champ 1.389 → 1.688, ab 0.667 → 0.637 | 49.8 % sur 200 | rejeté |
| 297 | ab 0.667 → 0.435 | 45.5 % sur 200 | rejeté |
| 298 | uv_adv 1.793 → 1.618 | 50.9 % sur 600 | rejeté |
| 299 | st_runes 0.491 → 0.426, bv_gank 0.599 → 0.551 | 52.8 % sur 600 | rejeté |
| 300 | remPen 0.617 → 0.686, ev_drew 0.409 → 0.316 | 52.0 % sur 400 | rejeté |
| 301 | remPen 0.617 → 1.062 | 49.3 % sur 200 | rejeté |
| 302 | ev_might 0.63 → 0.794 | 49.3 % sur 200 | rejeté |
| 303 | ev_might 0.63 → 0.321, ab 0.667 → 0.754 | 51.8 % sur 400 | rejeté |
| 304 | bv_gank 0.599 → 0.41, ab 0.667 → 0.792, play 1.547 → 2.173 | 52.6 % sur 400 | rejeté |
| 305 | st_near 1.385 → 1.514 | 49.0 % sur 200 | rejeté |
| 306 | ev_might 0.63 → 0.5 | 46.8 % sur 200 | rejeté |
| 307 | uv_ready 0.467 → 0.327, st_hand 1.134 → 1.394 | 49.6 % sur 400 | rejeté |
| 308 | ev_ctrl 1.238 → 0.982, uv_kw 0.587 → 0.342, st_ctrl 2.035 → 1.451 | 52.3 % sur 400 | rejeté |
| 309 | st_might 0.554 → 0.708 | 50.4 % sur 400 | rejeté |
| 310 | ev_units 0.507 → 0.379 | 49.5 % sur 200 | rejeté |
| 311 | uv_adv 1.793 → 2.523, uv_kw 0.587 → 0.52 | 45.3 % sur 200 | rejeté |
| 312 | st_hand 1.134 → 1.214 | 49.8 % sur 200 | rejeté |
| 313 | st_hand 1.134 → 1.266 | 49.0 % sur 200 | rejeté |
| 314 | uv_ready 0.467 → 0.703 | 50.5 % sur 200 | rejeté |
| 315 | play 1.547 → 1.618, remPen 0.617 → 0.866 | 49.3 % sur 200 | rejeté |
| 316 | uv_ready 0.467 → 0.526, uv_champ 1.389 → 1.489, marginLethal 2.714 → 3.506 | 49.5 % sur 200 | rejeté |
| 317 | bv_gank 0.599 → 0.604, st_ctrl 2.035 → 4.038, uv_ready 0.467 → 0.548 | 50.5 % sur 200 | rejeté |
| 318 | trap 0.272 → 0.317, uv_champ 1.389 → 2.331 | 49.5 % sur 200 | rejeté |
| 319 | uv_gank 0.789 → 0.991, uv_tank 1.212 → 1.274 | 48.0 % sur 200 | rejeté |
| 320 | ev_drew 0.409 → 0.348 | 48.3 % sur 200 | rejeté |
| 321 | st_runes 0.491 → 0.567, marginLethal 2.714 → 2.74, ev_units 0.507 → 0.418 | 47.8 % sur 200 | rejeté |
| 322 | uv_kw 0.587 → 0.449 | 48.8 % sur 200 | rejeté |
| 323 | ev_ctrl 1.238 → 1.157 | 49.3 % sur 200 | rejeté |
| 324 | uv_adv 1.793 → 1.488, ev_might 0.63 → 0.834, uv_champ 1.389 → 0.729 | 49.8 % sur 200 | rejeté |
| 325 | st_runes 0.491 → 0.637, st_hand 1.134 → 2.607 | 51.6 % sur 400 | rejeté |
| 326 | bv_gank 0.599 → 0.561 | 48.3 % sur 400 | rejeté |
| 327 | ab 0.667 → 0.567 | 51.0 % sur 400 | rejeté |
| 328 | ev_ctrl 1.238 → 0.736, play 1.547 → 1.193, ev_drew 0.409 → 0.434 | 49.5 % sur 200 | rejeté |
| 329 | bv_gank 0.599 → 0.672, st_hand 1.134 → 1.679, st_ctrl 2.035 → 3.99 | 49.0 % sur 200 | rejeté |
| 330 | ev_units 0.507 → 0.533, bv_gank 0.599 → 0.735, ev_drew 0.409 → 0.377 | 48.4 % sur 400 | rejeté |
| 331 | st_might 0.554 → 0.557, uv_ready 0.467 → 0.275, ev_units 0.507 → 0.363 | 52.4 % sur 600 | rejeté |
| 332 | st_might 0.554 → 0.547, uv_tank 1.212 → 1.256, uv_ready 0.467 → 0.656 | 47.0 % sur 200 | rejeté |
| 333 | ev_units 0.507 → 0.51, remPen 0.617 → 0.689 | 51.3 % sur 400 | rejeté |
| 334 | uv_tank 1.212 → 1.494, st_hand 1.134 → 1.081 | 42.5 % sur 200 | rejeté |
| 335 | ev_drew 0.409 → 0.49 | 49.5 % sur 200 | rejeté |
| 336 | st_might 0.554 → 1.052, ev_might 0.63 → 0.676 | 50.9 % sur 600 | rejeté |
| 337 | uv_champ 1.389 → 1.596, st_near 1.385 → 1.292 | 44.5 % sur 200 | rejeté |
| 338 | remPen 0.617 → 0.398 | 47.5 % sur 200 | rejeté |
| 339 | ev_ctrl 1.238 → 1.865, uv_gank 0.789 → 0.83 | 49.8 % sur 400 | rejeté |
| 340 | st_hand 1.134 → 1.038, trap 0.272 → 0.178 | 53.3 % sur 600 | rejeté |
| 341 | st_hand 1.134 → 0.99, uv_gank 0.789 → 0.992, st_might 0.554 → 0.576 | 51.9 % sur 400 | rejeté |
| 342 | st_runes 0.491 → 0.634, st_hand 1.134 → 1.653, uv_gank 0.789 → 1.349 | 49.3 % sur 200 | rejeté |
| 343 | ab 0.667 → 0.813 | 49.3 % sur 200 | rejeté |
| 344 | st_might 0.554 → 0.368, ev_drew 0.409 → 0.463, uv_gank 0.789 → 0.722 | 48.8 % sur 200 | rejeté |
| 345 | uv_gank 0.789 → 0.706, trap 0.272 → 0.226 | 46.3 % sur 200 | rejeté |
| 346 | st_runes 0.491 → 0.295, ev_drew 0.409 → 0.415, ev_might 0.63 → 0.916 | 51.0 % sur 400 | rejeté |
| 347 | ev_units 0.507 → 0.545 | 52.1 % sur 600 | rejeté |
| 348 | uv_ready 0.467 → 0.444 | 46.3 % sur 200 | rejeté |
| 349 | st_hand 1.134 → 1.214, uv_gank 0.789 → 0.659, play 1.547 → 1.738 | 51.8 % sur 400 | rejeté |
| 350 | marginLethal 2.714 → 1.912, ev_drew 0.409 → 0.414 | 49.1 % sur 400 | rejeté |
| 351 | st_near 1.385 → 2.244 | 53.6 % sur 600 | rejeté |
| 352 | trap 0.272 → 0.394, ev_drew 0.409 → 0.354, bv_gank 0.599 → 0.498 | 46.5 % sur 200 | rejeté |
| 353 | ev_ctrl 1.238 → 1.105, st_ctrl 2.035 → 2.783, ab 0.667 → 0.71 | 47.0 % sur 200 | rejeté |
| 354 | ev_might 0.63 → 0.705, st_near 1.385 → 1.23, uv_kw 0.587 → 0.925 | 54.7 % sur 600 | **adopté** |
| 355 | marginLethal 2.714 → 4.148, st_ctrl 2.035 → 2.514 | 49.1 % sur 400 | rejeté |
| 356 | ev_might 0.705 → 0.521 | 50.8 % sur 200 | rejeté |
| 357 | uv_adv 1.793 → 2.001, ev_might 0.705 → 0.736 | 49.1 % sur 400 | rejeté |
| 358 | trap 0.272 → 0.236 | 47.8 % sur 200 | rejeté |
| 359 | uv_adv 1.793 → 2.753, uv_ready 0.467 → 0.458 | 46.8 % sur 200 | rejeté |
| 360 | st_near 1.23 → 0.855, uv_champ 1.389 → 1.244 | 47.8 % sur 200 | rejeté |
| 361 | st_might 0.554 → 0.958, remPen 0.617 → 0.522 | 49.3 % sur 200 | rejeté |
| 362 | ev_units 0.507 → 0.664, st_ctrl 2.035 → 2.036, st_runes 0.491 → 0.556 | 51.6 % sur 400 | rejeté |
| 363 | ev_units 0.507 → 0.569 | 45.8 % sur 200 | rejeté |
| 364 | uv_champ 1.389 → 0.683, st_near 1.23 → 1.288, st_hand 1.134 → 1.254 | 52.4 % sur 400 | rejeté |
| 365 | ev_might 0.705 → 0.704 | 52.3 % sur 400 | rejeté |
| 366 | st_ctrl 2.035 → 1.582 | 51.3 % sur 600 | rejeté |
| 367 | st_hand 1.134 → 0.813 | 47.5 % sur 200 | rejeté |
| 368 | st_ctrl 2.035 → 1.422 | 52.8 % sur 400 | rejeté |
| 369 | bv_gank 0.599 → 0.462 | 49.8 % sur 200 | rejeté |
| 370 | st_near 1.23 → 1.567, uv_adv 1.793 → 2.13, bv_gank 0.599 → 0.595 | 49.0 % sur 200 | rejeté |
| 371 | uv_kw 0.925 → 1.33, remPen 0.617 → 0.814 | 47.0 % sur 200 | rejeté |
| 372 | bv_gank 0.599 → 0.488, ev_might 0.705 → 0.817 | 52.4 % sur 400 | rejeté |
| 373 | ab 0.667 → 0.504 | 48.8 % sur 200 | rejeté |
| 374 | st_ctrl 2.035 → 1.89 | 51.5 % sur 400 | rejeté |
| 375 | ev_units 0.507 → 0.326, uv_champ 1.389 → 1.341, uv_ready 0.467 → 0.604 | 52.6 % sur 600 | rejeté |
| 376 | st_might 0.554 → 0.476 | 51.8 % sur 600 | rejeté |
| 377 | remPen 0.617 → 0.529 | 47.0 % sur 200 | rejeté |
| 378 | st_near 1.23 → 1.287, uv_ready 0.467 → 0.244 | 45.3 % sur 200 | rejeté |
| 379 | ev_might 0.705 → 0.712, st_runes 0.491 → 1.515 | 53.4 % sur 600 | rejeté |
| 380 | marginLethal 2.714 → 3.322, st_ctrl 2.035 → 1.272 | 50.3 % sur 200 | rejeté |
| 381 | remPen 0.617 → 0.618, ev_units 0.507 → 0.366 | 47.0 % sur 200 | rejeté |
| 382 | marginLethal 2.714 → 1.977 | 48.3 % sur 200 | rejeté |
| 383 | marginLethal 2.714 → 1.312 | 47.5 % sur 200 | rejeté |
| 384 | ev_drew 0.409 → 0.235, trap 0.272 → 0.258, st_runes 0.491 → 0.513 | 49.5 % sur 400 | rejeté |
| 385 | st_ctrl 2.035 → 1.618 | 46.3 % sur 200 | rejeté |
| 386 | uv_ready 0.467 → 0.823, uv_kw 0.925 → 0.665 | 45.8 % sur 200 | rejeté |
| 387 | ev_drew 0.409 → 0.462 | 49.0 % sur 200 | rejeté |
| 388 | marginLethal 2.714 → 2.869 | 49.4 % sur 400 | rejeté |
| 389 | st_hand 1.134 → 1.179, marginLethal 2.714 → 4.759, ab 0.667 → 0.624 | 44.0 % sur 200 | rejeté |
| 390 | uv_tank 1.212 → 1.386 | 47.3 % sur 200 | rejeté |
| 391 | uv_gank 0.789 → 0.547, play 1.547 → 1.86 | 52.4 % sur 400 | rejeté |
| 392 | st_runes 0.491 → 0.483 | 50.8 % sur 200 | rejeté |
| 393 | st_ctrl 2.035 → 1.711, trap 0.272 → 0.45 | 49.5 % sur 200 | rejeté |
| 394 | ev_ctrl 1.238 → 1.466, play 1.547 → 1.821, ev_units 0.507 → 0.596 | 52.3 % sur 400 | rejeté |
| 395 | ev_might 0.705 → 0.638, uv_champ 1.389 → 1.496 | 49.3 % sur 200 | rejeté |
| 396 | uv_champ 1.389 → 1.573, marginLethal 2.714 → 3.972, margin 1.5 → 1.877 | 45.0 % sur 200 | rejeté |
| 397 | uv_adv 1.793 → 2.275 | 50.8 % sur 200 | rejeté |
| 398 | ev_ctrl 1.238 → 1.844, uv_adv 1.793 → 1.965 | 50.5 % sur 200 | rejeté |
| 399 | uv_ready 0.467 → 0.457 | 50.4 % sur 400 | rejeté |
| 400 | uv_champ 1.389 → 2.376, ev_might 0.705 → 0.598 | 48.0 % sur 200 | rejeté |
| 401 | uv_ready 0.467 → 0.534, trap 0.272 → 0.164, ev_ctrl 1.238 → 1.391 | 52.8 % sur 600 | rejeté |
| 402 | margin 1.5 → 2.322, st_might 0.554 → 0.507, st_hand 1.134 → 0.779 | 48.5 % sur 200 | rejeté |
| 403 | st_hand 1.134 → 1.083, st_ctrl 2.035 → 2.371, uv_adv 1.793 → 2.943 | 44.8 % sur 200 | rejeté |
| 404 | st_hand 1.134 → 1.308 | 48.3 % sur 200 | rejeté |
| 405 | ab 0.667 → 0.486, st_hand 1.134 → 1.093 | 50.0 % sur 200 | rejeté |
| 406 | play 1.547 → 1.595, uv_ready 0.467 → 0.62 | 50.5 % sur 200 | rejeté |
| 407 | uv_adv 1.793 → 3.105, ev_drew 0.409 → 0.735, play 1.547 → 1.356 | 47.6 % sur 400 | rejeté |
| 408 | margin 1.5 → 1.585 | 50.0 % sur 200 | rejeté |
| 409 | ev_drew 0.409 → 0.758, play 1.547 → 1.214, remPen 0.617 → 0.813 | 47.3 % sur 200 | rejeté |
| 410 | ev_might 0.705 → 0.764, uv_adv 1.793 → 0.994, margin 1.5 → 2.385 | 45.3 % sur 200 | rejeté |
| 411 | ev_might 0.705 → 0.672, st_runes 0.491 → 0.456 | 48.0 % sur 200 | rejeté |
| 412 | marginLethal 2.714 → 4.102, ev_might 0.705 → 0.784, uv_adv 1.793 → 1.265 | 46.8 % sur 200 | rejeté |
| 413 | st_ctrl 2.035 → 1.649, uv_ready 0.467 → 0.538 | 48.5 % sur 200 | rejeté |
| 414 | st_might 0.554 → 0.68, play 1.547 → 1.502 | 49.8 % sur 200 | rejeté |
| 415 | ev_drew 0.409 → 0.61, uv_gank 0.789 → 0.524 | 45.0 % sur 200 | rejeté |
| 416 | uv_champ 1.389 → 1.186, ev_drew 0.409 → 0.357, ev_ctrl 1.238 → 1.003 | 46.8 % sur 200 | rejeté |
| 417 | uv_tank 1.212 → 1.605, st_might 0.554 → 0.911, play 1.547 → 1.229 | 50.8 % sur 400 | rejeté |
| 418 | uv_champ 1.389 → 1.556, st_ctrl 2.035 → 2.626, uv_adv 1.793 → 3.015 | 47.0 % sur 200 | rejeté |
| 419 | ev_might 0.705 → 0.6, ev_units 0.507 → 0.417, uv_champ 1.389 → 1.135 | 50.5 % sur 400 | rejeté |
| 420 | uv_adv 1.793 → 2.044, ev_drew 0.409 → 0.321 | 47.8 % sur 200 | rejeté |
| 421 | st_hand 1.134 → 1.382, ev_might 0.705 → 0.631, uv_tank 1.212 → 1.242 | 49.8 % sur 200 | rejeté |
| 422 | st_might 0.554 → 0.544, st_ctrl 2.035 → 4.358 | 51.5 % sur 400 | rejeté |
| 423 | st_ctrl 2.035 → 1.87 | 47.8 % sur 400 | rejeté |
| 424 | ev_ctrl 1.238 → 0.923, ev_drew 0.409 → 0.707, ev_might 0.705 → 0.957 | 47.3 % sur 200 | rejeté |
| 425 | bv_gank 0.599 → 0.836, play 1.547 → 1.296, trap 0.272 → 0.339 | 44.3 % sur 200 | rejeté |
| 426 | uv_adv 1.793 → 1.778, uv_tank 1.212 → 0.958 | 51.8 % sur 400 | rejeté |
| 427 | uv_adv 1.793 → 2.016 | 48.5 % sur 400 | rejeté |
| 428 | st_hand 1.134 → 1.036, ev_ctrl 1.238 → 0.858, uv_tank 1.212 → 0.852 | 46.5 % sur 200 | rejeté |
| 429 | uv_gank 0.789 → 0.754 | 50.0 % sur 200 | rejeté |
| 430 | uv_ready 0.467 → 0.84 | 48.0 % sur 200 | rejeté |
| 431 | uv_gank 0.789 → 0.791, ev_drew 0.409 → 0.315 | 46.8 % sur 200 | rejeté |
| 432 | uv_kw 0.925 → 0.9, uv_ready 0.467 → 0.889, play 1.547 → 2.071 | 49.0 % sur 200 | rejeté |
| 433 | ev_drew 0.409 → 0.778 | 51.5 % sur 400 | rejeté |
| 434 | uv_kw 0.925 → 0.738 | 51.4 % sur 400 | rejeté |
| 435 | st_hand 1.134 → 1.686, marginLethal 2.714 → 3.021 | 51.9 % sur 400 | rejeté |
| 436 | uv_ready 0.467 → 0.449 | 49.5 % sur 200 | rejeté |
| 437 | ev_drew 0.409 → 0.434, ev_ctrl 1.238 → 0.657 | 48.5 % sur 200 | rejeté |
| 438 | st_near 1.23 → 1.421, st_hand 1.134 → 1.6 | 51.3 % sur 400 | rejeté |
| 439 | st_hand 1.134 → 1.341, ev_ctrl 1.238 → 1.083 | 49.0 % sur 200 | rejeté |
| 440 | uv_tank 1.212 → 1.106, st_runes 0.491 → 0.415, uv_adv 1.793 → 2.118 | 52.5 % sur 400 | rejeté |
| 441 | ev_units 0.507 → 0.564, bv_gank 0.599 → 0.821, st_might 0.554 → 0.45 | 47.3 % sur 200 | rejeté |
| 442 | bv_gank 0.599 → 0.513, remPen 0.617 → 0.509 | 50.8 % sur 200 | rejeté |
| 443 | st_ctrl 2.035 → 1.755, uv_ready 0.467 → 0.302 | 50.0 % sur 200 | rejeté |
| 444 | uv_adv 1.793 → 2.946 | 50.9 % sur 400 | rejeté |
| 445 | st_near 1.23 → 1.133 | 52.8 % sur 400 | rejeté |
| 446 | st_near 1.23 → 1.106 | 47.3 % sur 200 | rejeté |
| 447 | ab 0.667 → 0.861, ev_drew 0.409 → 0.354 | 50.5 % sur 400 | rejeté |
| 448 | ev_drew 0.409 → 0.351, trap 0.272 → 0.409 | 50.6 % sur 400 | rejeté |
| 449 | ev_might 0.705 → 0.951, ab 0.667 → 0.785, uv_champ 1.389 → 1.125 | 46.8 % sur 200 | rejeté |
| 450 | uv_champ 1.389 → 2.13 | 46.8 % sur 200 | rejeté |
| 451 | uv_adv 1.793 → 2.276, ev_drew 0.409 → 0.425, st_hand 1.134 → 1.265 | 50.6 % sur 400 | rejeté |
| 452 | st_hand 1.134 → 1.137, ev_might 0.705 → 0.769, uv_adv 1.793 → 2.512 | 50.0 % sur 200 | rejeté |
| 453 | play 1.547 → 1.32 | 51.8 % sur 400 | rejeté |
| 454 | st_ctrl 2.035 → 1.5, play 1.547 → 1.213, ev_might 0.705 → 0.717 | 51.9 % sur 400 | rejeté |
| 455 | st_hand 1.134 → 1.452, uv_ready 0.467 → 0.449 | 50.5 % sur 400 | rejeté |
| 456 | ev_units 0.507 → 0.342, st_near 1.23 → 1.344 | 50.4 % sur 400 | rejeté |
| 457 | st_hand 1.134 → 1.477 | 46.5 % sur 200 | rejeté |
| 458 | trap 0.272 → 0.239, uv_adv 1.793 → 1.894 | 46.0 % sur 200 | rejeté |
| 459 | uv_tank 1.212 → 2.197, ab 0.667 → 0.408, ev_drew 0.409 → 0.549 | 51.8 % sur 400 | rejeté |
| 460 | st_near 1.23 → 1.25, ev_might 0.705 → 0.82, st_ctrl 2.035 → 1.543 | 50.3 % sur 200 | rejeté |
| 461 | uv_champ 1.389 → 1.475, bv_gank 0.599 → 0.335 | 50.5 % sur 200 | rejeté |
| 462 | st_ctrl 2.035 → 2.196 | 51.9 % sur 400 | rejeté |
| 463 | uv_gank 0.789 → 0.851 | 50.5 % sur 200 | rejeté |
| 464 | trap 0.272 → 0.326 | 51.6 % sur 600 | rejeté |
| 465 | ab 0.667 → 0.753, uv_kw 0.925 → 0.588, uv_gank 0.789 → 0.511 | 50.3 % sur 200 | rejeté |
| 466 | st_near 1.23 → 1.037, uv_adv 1.793 → 1.435 | 48.3 % sur 200 | rejeté |
| 467 | st_ctrl 2.035 → 2.662, ev_ctrl 1.238 → 1.24, ev_drew 0.409 → 0.398 | 48.3 % sur 200 | rejeté |
| 468 | st_runes 0.491 → 0.748 | 47.8 % sur 200 | rejeté |
| 469 | bv_gank 0.599 → 0.449 | 48.3 % sur 200 | rejeté |
| 470 | st_ctrl 2.035 → 1.273, st_near 1.23 → 1.522, remPen 0.617 → 0.59 | 52.3 % sur 400 | rejeté |
| 471 | st_might 0.554 → 0.651, bv_gank 0.599 → 0.492, st_runes 0.491 → 0.292 | 51.6 % sur 400 | rejeté |
| 472 | ab 0.667 → 0.446, uv_kw 0.925 → 0.839, ev_drew 0.409 → 0.381 | 49.3 % sur 200 | rejeté |
| 473 | uv_tank 1.212 → 0.852, st_hand 1.134 → 0.837, st_runes 0.491 → 0.662 | 49.8 % sur 200 | rejeté |
| 474 | ev_might 0.705 → 0.622, uv_ready 0.467 → 0.832 | 49.0 % sur 200 | rejeté |
| 475 | ev_might 0.705 → 0.567 | 44.5 % sur 200 | rejeté |
| 476 | bv_gank 0.599 → 0.683 | 46.3 % sur 200 | rejeté |
| 477 | st_near 1.23 → 1.65, remPen 0.617 → 0.531 | 48.8 % sur 200 | rejeté |
| 478 | uv_ready 0.467 → 0.513, ev_might 0.705 → 0.573, ev_units 0.507 → 0.489 | 49.5 % sur 400 | rejeté |
| 479 | uv_ready 0.467 → 0.333, st_hand 1.134 → 1.34, uv_kw 0.925 → 0.592 | 48.5 % sur 200 | rejeté |
| 480 | uv_tank 1.212 → 1.537, ev_drew 0.409 → 0.293 | 50.5 % sur 200 | rejeté |
| 481 | remPen 0.617 → 0.386 | 50.0 % sur 400 | rejeté |
| 482 | st_runes 0.491 → 0.606, st_hand 1.134 → 1.225, uv_champ 1.389 → 1.582 | 45.3 % sur 200 | rejeté |
| 483 | remPen 0.617 → 0.366, ab 0.667 → 0.556, uv_ready 0.467 → 0.409 | 47.3 % sur 200 | rejeté |
| 484 | ev_drew 0.409 → 0.509, marginLethal 2.714 → 2.519 | 49.3 % sur 200 | rejeté |
| 485 | ev_ctrl 1.238 → 0.731, st_ctrl 2.035 → 2.074 | 47.5 % sur 200 | rejeté |
| 486 | uv_adv 1.793 → 1.567, uv_kw 0.925 → 0.668, uv_gank 0.789 → 0.83 | 52.4 % sur 400 | rejeté |
| 487 | st_near 1.23 → 1.221 | 48.0 % sur 200 | rejeté |
| 488 | ev_drew 0.409 → 0.585, uv_adv 1.793 → 1.428 | 49.0 % sur 200 | rejeté |
| 489 | ab 0.667 → 0.679, st_ctrl 2.035 → 4.174 | 49.8 % sur 200 | rejeté |
| 490 | ev_might 0.705 → 0.651 | 50.0 % sur 200 | rejeté |
| 491 | ev_drew 0.409 → 0.513, uv_adv 1.793 → 0.847 | 49.8 % sur 200 | rejeté |
| 492 | ev_might 0.705 → 0.625, st_ctrl 2.035 → 3.225 | 48.8 % sur 200 | rejeté |
| 493 | uv_adv 1.793 → 1.345, st_might 0.554 → 0.759 | 47.8 % sur 200 | rejeté |
| 494 | uv_kw 0.925 → 1.049, st_ctrl 2.035 → 2.893 | 52.1 % sur 400 | rejeté |
| 495 | ev_might 0.705 → 0.759, ev_units 0.507 → 0.697 | 48.0 % sur 200 | rejeté |
| 496 | ev_drew 0.409 → 0.227 | 51.8 % sur 400 | rejeté |
| 497 | ev_ctrl 1.238 → 0.804 | 46.5 % sur 200 | rejeté |
| 498 | st_might 0.554 → 0.298, marginLethal 2.714 → 3.842 | 48.5 % sur 200 | rejeté |
| 499 | uv_tank 1.212 → 1.191, st_might 0.554 → 0.577, uv_gank 0.789 → 0.483 | 42.8 % sur 200 | rejeté |
| 500 | remPen 0.617 → 0.676 | 44.5 % sur 200 | rejeté |
| 501 | ev_ctrl 1.238 → 0.913 | 45.0 % sur 200 | rejeté |
| 502 | st_near 1.23 → 0.751 | 49.1 % sur 400 | rejeté |
| 503 | uv_tank 1.212 → 1.409, bv_gank 0.599 → 0.546 | 51.9 % sur 400 | rejeté |
| 504 | uv_champ 1.389 → 1.147, uv_gank 0.789 → 0.892, st_ctrl 2.035 → 1.989 | 53.3 % sur 600 | rejeté |
| 505 | uv_tank 1.212 → 0.544, play 1.547 → 2.335, uv_gank 0.789 → 0.65 | 53.8 % sur 600 | rejeté |
| 506 | st_might 0.554 → 0.978, uv_ready 0.467 → 0.481, ev_drew 0.409 → 0.446 | 47.5 % sur 200 | rejeté |
| 507 | bv_gank 0.599 → 0.715, play 1.547 → 1.385 | 50.8 % sur 200 | rejeté |
| 508 | uv_ready 0.467 → 0.449, uv_gank 0.789 → 0.708, st_hand 1.134 → 0.672 | 46.0 % sur 200 | rejeté |
| 509 | ev_drew 0.409 → 0.383 | 51.9 % sur 400 | rejeté |
| 510 | ev_might 0.705 → 0.868 | 52.6 % sur 400 | rejeté |
| 511 | st_near 1.23 → 0.872, st_ctrl 2.035 → 1.247, bv_gank 0.599 → 0.591 | 50.0 % sur 200 | rejeté |
| 512 | uv_champ 1.389 → 2.334, st_ctrl 2.035 → 1.188, ev_might 0.705 → 0.504 | 50.8 % sur 400 | rejeté |
| 513 | ev_units 0.507 → 0.483 | 47.5 % sur 200 | rejeté |
| 514 | uv_adv 1.793 → 1.334, st_hand 1.134 → 1.486 | 49.3 % sur 200 | rejeté |
| 515 | st_might 0.554 → 0.493 | 51.0 % sur 400 | rejeté |
| 516 | st_hand 1.134 → 1.07, st_ctrl 2.035 → 3.063, uv_champ 1.389 → 1.237 | 48.3 % sur 200 | rejeté |
| 517 | uv_ready 0.467 → 0.514, st_hand 1.134 → 0.763, st_runes 0.491 → 0.332 | 52.9 % sur 400 | rejeté |
| 518 | ev_ctrl 1.238 → 1.378 | 49.0 % sur 200 | rejeté |
| 519 | marginLethal 2.714 → 3.557 | 44.8 % sur 200 | rejeté |
| 520 | uv_ready 0.467 → 0.501, ev_units 0.507 → 0.483 | 52.5 % sur 400 | rejeté |
| 521 | ev_might 0.705 → 0.528, ev_drew 0.409 → 0.358, uv_kw 0.925 → 0.748 | 47.5 % sur 200 | rejeté |
| 522 | ev_might 0.705 → 0.719, uv_gank 0.789 → 0.832, st_hand 1.134 → 0.991 | 51.8 % sur 400 | rejeté |
| 523 | st_near 1.23 → 1.352, uv_tank 1.212 → 0.767 | 52.8 % sur 600 | rejeté |
| 524 | remPen 0.617 → 0.44, ev_drew 0.409 → 0.456 | 51.4 % sur 400 | rejeté |
| 525 | ev_units 0.507 → 0.78, trap 0.272 → 0.19, ab 0.667 → 0.648 | 48.8 % sur 200 | rejeté |
| 526 | ev_might 0.705 → 0.658, uv_kw 0.925 → 0.934 | 51.8 % sur 400 | rejeté |
| 527 | ab 0.667 → 0.799, uv_ready 0.467 → 0.535 | 49.8 % sur 400 | rejeté |
| 528 | trap 0.272 → 0.159, ev_ctrl 1.238 → 1.098 | 53.2 % sur 600 | rejeté |
| 529 | st_hand 1.134 → 0.905 | 49.8 % sur 200 | rejeté |
| 530 | marginLethal 2.714 → 2.958, ev_drew 0.409 → 0.454, st_ctrl 2.035 → 2.496 | 53.1 % sur 600 | rejeté |
| 531 | ev_units 0.507 → 0.307, ab 0.667 → 0.72 | 49.0 % sur 200 | rejeté |
| 532 | uv_kw 0.925 → 1.102, margin 1.5 → 1.306, ev_might 0.705 → 0.509 | 52.1 % sur 400 | rejeté |
| 533 | ev_units 0.507 → 0.769, uv_adv 1.793 → 2.706 | 51.4 % sur 600 | rejeté |
| 534 | ev_drew 0.409 → 0.294, st_hand 1.134 → 1.284 | 48.0 % sur 200 | rejeté |
| 535 | st_ctrl 2.035 → 1.26 | 46.3 % sur 200 | rejeté |
| 536 | uv_champ 1.389 → 0.787, st_might 0.554 → 0.506 | 48.3 % sur 200 | rejeté |
| 537 | play 1.547 → 2.472 | 48.5 % sur 200 | rejeté |
| 538 | ev_units 0.507 → 0.538, st_might 0.554 → 0.409 | 42.8 % sur 200 | rejeté |
| 539 | ab 0.667 → 0.784, ev_ctrl 1.238 → 1.641 | 47.9 % sur 400 | rejeté |
| 540 | ev_ctrl 1.238 → 1.867, uv_adv 1.793 → 1.9, uv_kw 0.925 → 0.865 | 52.3 % sur 600 | rejeté |
| 541 | play 1.547 → 2.125, ab 0.667 → 0.647 | 51.8 % sur 600 | rejeté |
| 542 | ev_units 0.507 → 0.362 | 48.0 % sur 200 | rejeté |
| 543 | st_hand 1.134 → 1.557, uv_champ 1.389 → 1.513 | 43.8 % sur 200 | rejeté |
| 544 | ev_units 0.507 → 0.744, st_might 0.554 → 0.519, uv_tank 1.212 → 1.18 | 47.8 % sur 200 | rejeté |
| 545 | uv_champ 1.389 → 1.373, st_hand 1.134 → 1.438 | 47.8 % sur 200 | rejeté |
| 546 | st_might 0.554 → 0.54, uv_champ 1.389 → 1.059 | 47.5 % sur 200 | rejeté |
| 547 | ev_might 0.705 → 0.512, st_hand 1.134 → 1.342 | 47.5 % sur 200 | rejeté |
| 548 | uv_kw 0.925 → 1.342, uv_gank 0.789 → 0.783, margin 1.5 → 1.216 | 52.7 % sur 600 | rejeté |
| 549 | st_hand 1.134 → 0.972, uv_tank 1.212 → 0.995, margin 1.5 → 2.04 | 50.5 % sur 200 | rejeté |
| 550 | uv_gank 0.789 → 1.132, uv_adv 1.793 → 3.175 | 52.9 % sur 600 | rejeté |
| 551 | play 1.547 → 1.094 | 53.3 % sur 600 | rejeté |
| 552 | ev_units 0.507 → 0.537, st_might 0.554 → 0.62 | 53.8 % sur 600 | rejeté |
| 553 | uv_gank 0.789 → 0.822 | 47.5 % sur 200 | rejeté |
| 554 | ev_ctrl 1.238 → 1.258, marginLethal 2.714 → 3.381 | 49.9 % sur 400 | rejeté |
| 555 | ev_ctrl 1.238 → 1.324, ev_units 0.507 → 0.818 | 49.0 % sur 200 | rejeté |
| 556 | remPen 0.617 → 0.754, st_runes 0.491 → 0.453, st_might 0.554 → 1.486 | 50.6 % sur 400 | rejeté |
| 557 | st_might 0.554 → 0.662, ev_might 0.705 → 1.573, ev_units 0.507 → 0.428 | 47.5 % sur 200 | rejeté |
| 558 | bv_gank 0.599 → 0.428, st_might 0.554 → 0.54 | 48.8 % sur 400 | rejeté |
| 559 | uv_kw 0.925 → 0.756, uv_ready 0.467 → 0.489, st_runes 0.491 → 0.59 | 52.0 % sur 400 | rejeté |
| 560 | play 1.547 → 1.812, ev_ctrl 1.238 → 0.81 | 45.8 % sur 200 | rejeté |
| 561 | bv_gank 0.599 → 0.627, remPen 0.617 → 0.369, st_ctrl 2.035 → 2.201 | 43.0 % sur 200 | rejeté |
| 562 | st_hand 1.134 → 1.149, uv_adv 1.793 → 1.259, ev_might 0.705 → 0.531 | 51.1 % sur 400 | rejeté |
| 563 | st_might 0.554 → 0.284 | 52.7 % sur 600 | rejeté |
| 564 | ev_might 0.705 → 0.619 | 50.3 % sur 200 | rejeté |
| 565 | uv_kw 0.925 → 0.986, play 1.547 → 1.513, st_near 1.23 → 1.208 | 50.0 % sur 200 | rejeté |
| 566 | uv_champ 1.389 → 1.698 | 46.3 % sur 200 | rejeté |
| 567 | st_hand 1.134 → 1.734 | 51.5 % sur 400 | rejeté |
| 568 | st_runes 0.491 → 0.729 | 51.1 % sur 400 | rejeté |
| 569 | st_might 0.554 → 0.405, bv_gank 0.599 → 0.647 | 50.5 % sur 200 | rejeté |
| 570 | uv_ready 0.467 → 0.323 | 52.0 % sur 400 | rejeté |
| 571 | st_near 1.23 → 2.019 | 44.0 % sur 200 | rejeté |
| 572 | ab 0.667 → 0.626, ev_ctrl 1.238 → 0.847 | 52.1 % sur 400 | rejeté |
| 573 | uv_ready 0.467 → 0.532 | 48.5 % sur 200 | rejeté |
| 574 | bv_gank 0.599 → 0.411, ab 0.667 → 0.492, margin 1.5 → 1.228 | 52.4 % sur 400 | rejeté |
| 575 | uv_gank 0.789 → 0.827 | 44.0 % sur 200 | rejeté |
| 576 | ab 0.667 → 0.459 | 48.5 % sur 200 | rejeté |
| 577 | bv_gank 0.599 → 0.725, ev_units 0.507 → 0.902, play 1.547 → 1.861 | 50.5 % sur 200 | rejeté |
| 578 | ev_drew 0.409 → 0.31, ev_ctrl 1.238 → 0.734, ev_units 0.507 → 0.626 | 49.8 % sur 200 | rejeté |
| 579 | ev_ctrl 1.238 → 0.958, st_ctrl 2.035 → 1.636, margin 1.5 → 1.241 | 51.3 % sur 600 | rejeté |
| 580 | uv_gank 0.789 → 0.875, uv_champ 1.389 → 1.595, trap 0.272 → 0.347 | 50.6 % sur 400 | rejeté |
| 581 | st_near 1.23 → 1.362, ab 0.667 → 0.777 | 48.8 % sur 200 | rejeté |
| 582 | st_ctrl 2.035 → 2.505 | 52.9 % sur 400 | rejeté |
| 583 | ev_might 0.705 → 0.592, play 1.547 → 1.408, bv_gank 0.599 → 0.791 | 51.6 % sur 400 | rejeté |
| 584 | ev_drew 0.409 → 0.365, margin 1.5 → 1.195, st_might 0.554 → 0.517 | 48.9 % sur 400 | rejeté |
| 585 | remPen 0.617 → 0.489, ab 0.667 → 0.488 | 52.5 % sur 400 | rejeté |
| 586 | ev_ctrl 1.238 → 1.19, ev_drew 0.409 → 0.528 | 50.3 % sur 200 | rejeté |
| 587 | st_might 0.554 → 0.837, bv_gank 0.599 → 0.996 | 50.5 % sur 600 | rejeté |
| 588 | st_might 0.554 → 1.002 | 50.5 % sur 200 | rejeté |
| 589 | uv_adv 1.793 → 1.258, ev_might 0.705 → 0.429, st_runes 0.491 → 1.016 | 46.0 % sur 200 | rejeté |
| 590 | ev_might 0.705 → 0.548 | 46.5 % sur 200 | rejeté |
| 591 | ev_drew 0.409 → 0.291, ev_might 0.705 → 0.675, st_might 0.554 → 0.556 | 48.8 % sur 200 | rejeté |
| 592 | uv_gank 0.789 → 0.499 | 50.5 % sur 200 | rejeté |
| 593 | st_ctrl 2.035 → 1.614, bv_gank 0.599 → 0.549 | 49.3 % sur 200 | rejeté |
| 594 | uv_adv 1.793 → 2.782, ev_drew 0.409 → 0.428 | 50.3 % sur 200 | rejeté |
| 595 | ev_ctrl 1.238 → 1.174 | 51.5 % sur 400 | rejeté |
| 596 | uv_champ 1.389 → 1.677 | 48.0 % sur 200 | rejeté |
| 597 | ev_drew 0.409 → 0.191, uv_tank 1.212 → 1.155, trap 0.272 → 0.305 | 52.0 % sur 400 | rejeté |
| 598 | ev_units 0.507 → 0.797 | 49.3 % sur 200 | rejeté |
| 599 | uv_champ 1.389 → 0.707 | 43.0 % sur 200 | rejeté |
| 600 | uv_gank 0.789 → 0.861, margin 1.5 → 1.478, uv_kw 0.925 → 1.218 | 49.5 % sur 200 | rejeté |
| 601 | uv_ready 0.467 → 0.882, remPen 0.617 → 0.42 | 50.5 % sur 400 | rejeté |
| 602 | st_runes 0.491 → 0.639, uv_champ 1.389 → 1.344 | 50.3 % sur 200 | rejeté |
| 603 | ev_drew 0.409 → 0.459, st_hand 1.134 → 1.849 | 47.0 % sur 200 | rejeté |
| 604 | ev_might 0.705 → 0.477, ev_units 0.507 → 0.702 | 48.0 % sur 200 | rejeté |
| 605 | remPen 0.617 → 0.646, uv_champ 1.389 → 1.728 | 51.5 % sur 400 | rejeté |
| 606 | uv_gank 0.789 → 1.028 | 52.3 % sur 600 | rejeté |
| 607 | st_runes 0.491 → 0.345, ev_drew 0.409 → 0.608, remPen 0.617 → 0.431 | 50.5 % sur 200 | rejeté |
| 608 | ev_might 0.705 → 0.482, uv_kw 0.925 → 0.711, remPen 0.617 → 0.882 | 50.3 % sur 400 | rejeté |
| 609 | ev_units 0.507 → 0.363, st_runes 0.491 → 0.548, trap 0.272 → 0.37 | 50.8 % sur 200 | rejeté |
| 610 | marginLethal 2.714 → 4.515, ev_ctrl 1.238 → 1.612 | 50.9 % sur 400 | rejeté |
| 611 | st_ctrl 2.035 → 0.922, st_hand 1.134 → 1.876, uv_ready 0.467 → 0.776 | 47.8 % sur 200 | rejeté |
| 612 | ev_drew 0.409 → 0.395 | 50.5 % sur 200 | rejeté |
| 613 | st_runes 0.491 → 0.277, uv_gank 0.789 → 0.776, remPen 0.617 → 0.47 | 46.5 % sur 200 | rejeté |
| 614 | st_near 1.23 → 1.025, uv_gank 0.789 → 0.771 | 49.3 % sur 200 | rejeté |
| 615 | ev_ctrl 1.238 → 1.077 | 48.8 % sur 200 | rejeté |
| 616 | uv_adv 1.793 → 2.059, remPen 0.617 → 0.488 | 49.8 % sur 200 | rejeté |
| 617 | remPen 0.617 → 0.711, uv_champ 1.389 → 1.089 | 48.0 % sur 200 | rejeté |
| 618 | ev_units 0.507 → 0.717, st_hand 1.134 → 1.175, trap 0.272 → 0.133 | 51.1 % sur 400 | rejeté |
| 619 | st_runes 0.491 → 0.331 | 44.3 % sur 200 | rejeté |
| 620 | remPen 0.617 → 0.503, uv_kw 0.925 → 0.855, st_runes 0.491 → 0.41 | 53.0 % sur 600 | rejeté |
| 621 | ev_drew 0.409 → 0.381 | 52.1 % sur 600 | rejeté |
| 622 | uv_kw 0.925 → 1.166, ev_units 0.507 → 0.677 | 47.0 % sur 200 | rejeté |
| 623 | st_might 0.554 → 0.604 | 49.0 % sur 200 | rejeté |
| 624 | ev_ctrl 1.238 → 1.918, uv_ready 0.467 → 0.281, st_hand 1.134 → 1.043 | 50.9 % sur 400 | rejeté |
| 625 | st_runes 0.491 → 0.492, uv_ready 0.467 → 0.446 | 52.3 % sur 400 | rejeté |
| 626 | ev_drew 0.409 → 0.342, uv_adv 1.793 → 1.333 | 47.0 % sur 200 | rejeté |
| 627 | uv_gank 0.789 → 1.052 | 49.3 % sur 400 | rejeté |
| 628 | uv_kw 0.925 → 1.115, uv_gank 0.789 → 0.684 | 50.6 % sur 400 | rejeté |
| 629 | uv_champ 1.389 → 1.145, margin 1.5 → 2.054 | 45.3 % sur 200 | rejeté |
| 630 | ev_drew 0.409 → 0.505, ev_ctrl 1.238 → 1.151, bv_gank 0.599 → 0.737 | 50.5 % sur 200 | rejeté |
| 631 | margin 1.5 → 1.459, ev_ctrl 1.238 → 1.638, ev_drew 0.409 → 0.401 | 52.1 % sur 400 | rejeté |
| 632 | ev_might 0.705 → 0.638, uv_tank 1.212 → 1.547, st_ctrl 2.035 → 3.41 | 48.3 % sur 200 | rejeté |
| 633 | ev_ctrl 1.238 → 1.227 | 50.3 % sur 200 | rejeté |
| 634 | uv_champ 1.389 → 1.24, uv_ready 0.467 → 0.381, play 1.547 → 1.794 | 50.8 % sur 400 | rejeté |
| 635 | trap 0.272 → 0.279 | 48.3 % sur 200 | rejeté |
| 636 | st_might 0.554 → 0.494 | 50.8 % sur 400 | rejeté |
| 637 | marginLethal 2.714 → 2.141, ev_drew 0.409 → 0.37 | 43.5 % sur 200 | rejeté |
| 638 | margin 1.5 → 1.818, ev_ctrl 1.238 → 1.228 | 51.1 % sur 400 | rejeté |
| 639 | uv_ready 0.467 → 0.49, uv_adv 1.793 → 1.873 | 49.8 % sur 400 | rejeté |
| 640 | ev_might 0.705 → 0.738, uv_tank 1.212 → 1.291 | 53.2 % sur 600 | rejeté |
| 641 | ev_drew 0.409 → 0.314, uv_adv 1.793 → 2.379 | 50.9 % sur 400 | rejeté |
| 642 | uv_gank 0.789 → 0.949, st_might 0.554 → 0.489 | 44.3 % sur 200 | rejeté |
| 643 | st_near 1.23 → 1.793, st_might 0.554 → 0.62, marginLethal 2.714 → 2.244 | 47.3 % sur 200 | rejeté |
| 644 | uv_gank 0.789 → 0.914, trap 0.272 → 0.228, bv_gank 0.599 → 0.426 | 47.0 % sur 200 | rejeté |
| 645 | uv_champ 1.389 → 1.74, ev_might 0.705 → 0.839 | 49.3 % sur 200 | rejeté |
| 646 | ev_drew 0.409 → 0.63, st_ctrl 2.035 → 1.38, uv_ready 0.467 → 0.669 | 48.0 % sur 200 | rejeté |
| 647 | uv_ready 0.467 → 0.37 | 48.0 % sur 200 | rejeté |
| 648 | play 1.547 → 1.573, st_hand 1.134 → 1.146, bv_gank 0.599 → 0.782 | 52.0 % sur 400 | rejeté |
| 649 | uv_kw 0.925 → 0.955, marginLethal 2.714 → 3.682 | 53.0 % sur 600 | rejeté |
| 650 | ev_drew 0.409 → 0.532, uv_gank 0.789 → 1.137, st_hand 1.134 → 1.544 | 46.0 % sur 200 | rejeté |
| 651 | play 1.547 → 1.547 | 53.8 % sur 600 | rejeté |
| 652 | ab 0.667 → 0.469, st_hand 1.134 → 0.765 | 50.1 % sur 400 | rejeté |
| 653 | trap 0.272 → 0.247, st_ctrl 2.035 → 1.927, uv_adv 1.793 → 2.128 | 48.0 % sur 200 | rejeté |
| 654 | uv_adv 1.793 → 1.43 | 47.8 % sur 200 | rejeté |
| 655 | uv_gank 0.789 → 0.688 | 54.6 % sur 600 | **adopté** |
| 656 | ev_might 0.705 → 0.45, uv_ready 0.467 → 0.494 | 52.5 % sur 600 | rejeté |
| 657 | uv_kw 0.925 → 1.078 | 44.3 % sur 200 | rejeté |
| 658 | st_hand 1.134 → 0.674 | 49.3 % sur 200 | rejeté |
| 659 | ev_might 0.705 → 0.547, ev_drew 0.409 → 0.46 | 45.8 % sur 200 | rejeté |
| 660 | ab 0.667 → 0.694 | 49.5 % sur 400 | rejeté |
| 661 | ev_might 0.705 → 0.677 | 44.5 % sur 200 | rejeté |
| 662 | ab 0.667 → 0.569, uv_champ 1.389 → 1.66 | 51.1 % sur 600 | rejeté |

## Changements adoptés (40 derniers)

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

# Réglage de l’IA par auto-apprentissage — Adversaire confirmé (profil `hard`)

Dernière session : 2026-12-12 20:10 UTC · 663 essais · 7 adoptés · 199800 parties · 300 min max · 4 processus.
Total depuis le début : 867400 parties.
Poids appris contre poids de départ : **47.9 %** de victoires sur 400 parties.

## Poids actuels (différents des valeurs de départ)

| Poids | Départ | Actuel |
|---|---|---|
| ev_might | 0.6 | 0.63 |
| ev_units | 0.3 | 0.287 |
| ev_ctrl | 1.5 | 1.532 |
| ev_drew | 0.8 | 0.478 |
| st_near | 2 | 1.385 |
| st_ctrl | 2.5 | 2.035 |
| st_might | 0.6 | 0.554 |
| st_hand | 0.8 | 1.134 |
| st_runes | 0.3 | 0.491 |
| uv_kw | 1.2 | 0.587 |
| uv_gank | 0.5 | 0.789 |
| bv_gank | 0.6 | 0.599 |
| uv_champ | 1 | 1.36 |
| uv_ready | 0.8 | 0.913 |
| uv_adv | 1.5 | 1.793 |
| marginLethal | 2.5 | 2.714 |
| remPen | 0.6 | 0.617 |
| play | 1.2 | 1.547 |
| trap | 0.5 | 0.272 |
| ab | 0.5 | 0.667 |

## Qualité de jeu des poids actuels (toutes les parties de la session)

- Actions refusées par le moteur : 1742847 (8.72 par partie)
- Parties bloquées : 0
- Erreurs : 0

Cartes gardées en main en fin de tour alors qu’elles étaient payables (hors [Reaction]) — à vérifier à la main :

| Carte | Fins de tour payable en main | Fins de tour en main |
|---|---|---|
| Seal of Focus | 970 | 1166 |
| Seal of Strength | 1347 | 1636 |
| Seal of Unity | 1658 | 2424 |
| Lightning Rush | 8133 | 12846 |
| Seal of Rage | 1691 | 2718 |
| Charm | 40746 | 65507 |
| Bellows Breath | 41138 | 66410 |
| Twilight Shroud | 18385 | 30111 |
| Factory Recall | 5212 | 9397 |
| Cleave | 10412 | 20071 |
| Temptation | 555 | 1116 |
| Steel Paws | 3676 | 7510 |
| Blood Rush | 3390 | 6997 |
| Punch First | 54787 | 121449 |
| Consuming Curse | 1271 | 2923 |
| Showstopper, Sett | 2592 | 5977 |
| Ride the Wind | 11818 | 27454 |
| Vault Breaker | 3053 | 7121 |
| Acceptable Losses | 1438 | 3370 |
| Hextech Ray | 5865 | 13765 |

Ciblages suspects (un pump sur l’ennemi, un sort nuisible sur sa propre unité) — souvent un bug de l’IA :

| Carte : ciblage | Fois |
|---|---|
| Gust : hand sur ma propre unité (en combat) | 2946 |
| Gust : hand sur ma propre unité | 1574 |
| Blastcone Fae : might sur ma propre unité | 910 |
| Fight or Flight : recall sur ma propre unité | 197 |
| Solari Shieldbearer : stun sur ma propre unité | 152 |
| War Scout : pump sur une unité ennemie | 148 |
| Fight or Flight : recall sur ma propre unité (en combat) | 132 |
| Piercing Light : dmg sur ma propre unité | 36 |
| Improvised Projectile : dmg sur ma propre unité | 30 |
| Rebuke : hand sur ma propre unité (en combat) | 15 |
| Wind and Ghosts : hand sur ma propre unité (en combat) | 2 |

## Essais de cette session

| # | Changement | Score du challenger | Résultat |
|---|---|---|---|
| 1 | uv_champ 1.161 → 1.274, ev_might 0.63 → 0.7 | 51.1 % sur 400 | rejeté |
| 2 | st_hand 0.966 → 0.842 | 50.3 % sur 400 | rejeté |
| 3 | uv_adv 1.5 → 2.047, st_ctrl 2.033 → 2.168, ev_drew 0.627 → 0.654 | 50.4 % sur 400 | rejeté |
| 4 | marginLethal 2.714 → 4.349, ev_ctrl 1.597 → 1.951 | 47.5 % sur 200 | rejeté |
| 5 | ev_drew 0.627 → 0.557, ev_might 0.63 → 0.578, uv_ready 0.913 → 0.663 | 53.1 % sur 600 | rejeté |
| 6 | ev_drew 0.627 → 0.796 | 51.9 % sur 400 | rejeté |
| 7 | uv_tank 1 → 0.897 | 49.3 % sur 200 | rejeté |
| 8 | uv_adv 1.5 → 1.415, uv_kw 1.2 → 0.707 | 55.2 % sur 600 | **adopté** |
| 9 | uv_adv 1.415 → 1.027, ev_ctrl 1.597 → 1.197, bv_gank 0.715 → 0.615 | 50.5 % sur 200 | rejeté |
| 10 | uv_ready 0.913 → 1.121, st_runes 0.491 → 0.647, uv_tank 1 → 0.904 | 51.8 % sur 400 | rejeté |
| 11 | uv_tank 1 → 0.711, uv_kw 0.707 → 1.057, ev_units 0.287 → 0.369 | 51.7 % sur 600 | rejeté |
| 12 | ev_might 0.63 → 0.819, st_might 0.612 → 0.402 | 46.0 % sur 200 | rejeté |
| 13 | uv_ready 0.913 → 1.754, st_hand 0.966 → 0.806, st_might 0.612 → 0.405 | 54.3 % sur 600 | rejeté |
| 14 | st_might 0.612 → 0.272 | 49.5 % sur 200 | rejeté |
| 15 | uv_gank 0.789 → 0.622, st_runes 0.491 → 0.799 | 52.6 % sur 400 | rejeté |
| 16 | uv_adv 1.415 → 2.212 | 52.1 % sur 600 | rejeté |
| 17 | uv_ready 0.913 → 1.355, st_might 0.612 → 0.509 | 47.5 % sur 200 | rejeté |
| 18 | remPen 0.617 → 0.363, bv_gank 0.715 → 0.425 | 52.9 % sur 400 | rejeté |
| 19 | st_might 0.612 → 0.757, uv_adv 1.415 → 1.038 | 43.8 % sur 200 | rejeté |
| 20 | marginLethal 2.714 → 3.295, uv_adv 1.415 → 2.055 | 49.8 % sur 200 | rejeté |
| 21 | st_ctrl 2.033 → 1.924 | 50.5 % sur 200 | rejeté |
| 22 | ev_might 0.63 → 0.661, uv_champ 1.161 → 1.306 | 51.3 % sur 600 | rejeté |
| 23 | st_might 0.612 → 0.355, ev_might 0.63 → 0.343 | 49.8 % sur 200 | rejeté |
| 24 | remPen 0.617 → 0.491, uv_ready 0.913 → 0.848, margin 1.5 → 1.283 | 49.5 % sur 200 | rejeté |
| 25 | ev_might 0.63 → 0.641 | 48.3 % sur 200 | rejeté |
| 26 | ev_units 0.287 → 0.257 | 50.0 % sur 200 | rejeté |
| 27 | st_ctrl 2.033 → 1.217 | 50.5 % sur 200 | rejeté |
| 28 | ev_ctrl 1.597 → 1.744, bv_gank 0.715 → 0.602 | 50.9 % sur 400 | rejeté |
| 29 | st_hand 0.966 → 1.066, st_runes 0.491 → 0.406 | 48.5 % sur 400 | rejeté |
| 30 | margin 1.5 → 1.509 | 50.0 % sur 400 | rejeté |
| 31 | uv_kw 0.707 → 0.964, trap 0.26 → 0.213 | 39.5 % sur 200 | rejeté |
| 32 | st_runes 0.491 → 0.556, st_might 0.612 → 0.608 | 52.6 % sur 600 | rejeté |
| 33 | ev_ctrl 1.597 → 1.221 | 46.0 % sur 200 | rejeté |
| 34 | bv_gank 0.715 → 0.933, ev_drew 0.627 → 0.676 | 52.7 % sur 600 | rejeté |
| 35 | ev_might 0.63 → 0.832 | 46.0 % sur 200 | rejeté |
| 36 | ev_might 0.63 → 0.698, uv_champ 1.161 → 1.321 | 51.8 % sur 400 | rejeté |
| 37 | ev_might 0.63 → 0.819, ev_units 0.287 → 0.225 | 50.6 % sur 400 | rejeté |
| 38 | bv_gank 0.715 → 0.801 | 50.8 % sur 400 | rejeté |
| 39 | st_might 0.612 → 0.664, uv_ready 0.913 → 1.049 | 51.9 % sur 400 | rejeté |
| 40 | st_hand 0.966 → 1.01, uv_ready 0.913 → 0.992 | 47.3 % sur 200 | rejeté |
| 41 | ev_ctrl 1.597 → 1.718, margin 1.5 → 1.978, ev_drew 0.627 → 0.444 | 50.0 % sur 200 | rejeté |
| 42 | ev_ctrl 1.597 → 1.164, marginLethal 2.714 → 4.856, ab 0.5 → 0.476 | 49.8 % sur 200 | rejeté |
| 43 | st_ctrl 2.033 → 1.583, uv_ready 0.913 → 0.986, st_hand 0.966 → 0.857 | 51.5 % sur 400 | rejeté |
| 44 | ev_units 0.287 → 0.36, st_might 0.612 → 0.586 | 50.9 % sur 400 | rejeté |
| 45 | st_near 1.385 → 1.805 | 50.5 % sur 200 | rejeté |
| 46 | ev_drew 0.627 → 0.445, trap 0.26 → 0.282, st_near 1.385 → 1.401 | 47.3 % sur 200 | rejeté |
| 47 | margin 1.5 → 1.067, ev_drew 0.627 → 1.045, st_hand 0.966 → 1.129 | 44.0 % sur 200 | rejeté |
| 48 | ev_might 0.63 → 0.951, ev_units 0.287 → 0.464 | 51.5 % sur 400 | rejeté |
| 49 | st_hand 0.966 → 1.347 | 50.3 % sur 200 | rejeté |
| 50 | st_might 0.612 → 0.33, st_ctrl 2.033 → 1.78 | 49.8 % sur 200 | rejeté |
| 51 | st_near 1.385 → 1.82 | 47.8 % sur 200 | rejeté |
| 52 | uv_kw 0.707 → 0.943, ev_might 0.63 → 0.685, bv_gank 0.715 → 0.855 | 46.5 % sur 200 | rejeté |
| 53 | ev_ctrl 1.597 → 1.14, remPen 0.617 → 0.638, ev_drew 0.627 → 0.276 | 50.4 % sur 400 | rejeté |
| 54 | ev_drew 0.627 → 0.403 | 47.0 % sur 200 | rejeté |
| 55 | play 1.547 → 1.841, remPen 0.617 → 0.718 | 49.5 % sur 400 | rejeté |
| 56 | st_ctrl 2.033 → 2.388 | 50.5 % sur 200 | rejeté |
| 57 | st_hand 0.966 → 1.263 | 51.1 % sur 400 | rejeté |
| 58 | ev_might 0.63 → 0.645, ev_units 0.287 → 0.337 | 51.0 % sur 400 | rejeté |
| 59 | st_hand 0.966 → 0.643 | 45.5 % sur 200 | rejeté |
| 60 | uv_ready 0.913 → 1.233, uv_champ 1.161 → 0.968, bv_gank 0.715 → 0.8 | 52.1 % sur 600 | rejeté |
| 61 | bv_gank 0.715 → 0.63, st_ctrl 2.033 → 2.649, marginLethal 2.714 → 2.414 | 51.5 % sur 400 | rejeté |
| 62 | uv_champ 1.161 → 0.732 | 47.8 % sur 200 | rejeté |
| 63 | bv_gank 0.715 → 1.045, ev_might 0.63 → 0.478, ev_units 0.287 → 0.239 | 51.8 % sur 600 | rejeté |
| 64 | uv_tank 1 → 0.676, uv_ready 0.913 → 0.836, ev_might 0.63 → 0.808 | 50.5 % sur 200 | rejeté |
| 65 | st_ctrl 2.033 → 1.612, uv_adv 1.415 → 1.756, marginLethal 2.714 → 4.551 | 47.8 % sur 200 | rejeté |
| 66 | marginLethal 2.714 → 2.232, ev_might 0.63 → 0.69 | 49.0 % sur 200 | rejeté |
| 67 | uv_adv 1.415 → 1.121, ev_units 0.287 → 0.192, remPen 0.617 → 0.4 | 53.3 % sur 600 | rejeté |
| 68 | ev_ctrl 1.597 → 1.664 | 45.3 % sur 200 | rejeté |
| 69 | play 1.547 → 2.442, marginLethal 2.714 → 2.363 | 50.8 % sur 600 | rejeté |
| 70 | ev_might 0.63 → 0.544 | 50.6 % sur 400 | rejeté |
| 71 | bv_gank 0.715 → 0.755 | 53.8 % sur 600 | rejeté |
| 72 | uv_champ 1.161 → 1.835 | 49.5 % sur 200 | rejeté |
| 73 | ev_units 0.287 → 0.258, uv_champ 1.161 → 1.123 | 52.6 % sur 400 | rejeté |
| 74 | remPen 0.617 → 0.726 | 49.0 % sur 200 | rejeté |
| 75 | margin 1.5 → 1.723, marginLethal 2.714 → 4.441, ev_drew 0.627 → 0.646 | 49.4 % sur 400 | rejeté |
| 76 | uv_champ 1.161 → 1.173, marginLethal 2.714 → 4.768, margin 1.5 → 2.696 | 42.0 % sur 200 | rejeté |
| 77 | ev_ctrl 1.597 → 2.09, uv_tank 1 → 0.853 | 52.1 % sur 400 | rejeté |
| 78 | ab 0.5 → 0.358 | 51.5 % sur 400 | rejeté |
| 79 | trap 0.26 → 0.249 | 52.5 % sur 400 | rejeté |
| 80 | st_ctrl 2.033 → 2.063 | 49.0 % sur 200 | rejeté |
| 81 | margin 1.5 → 1.261, bv_gank 0.715 → 0.883, ev_might 0.63 → 0.551 | 52.8 % sur 600 | rejeté |
| 82 | trap 0.26 → 0.235, ev_might 0.63 → 0.662, uv_tank 1 → 1.395 | 52.0 % sur 400 | rejeté |
| 83 | ev_might 0.63 → 0.563, uv_gank 0.789 → 0.857 | 49.8 % sur 200 | rejeté |
| 84 | bv_gank 0.715 → 0.41 | 48.5 % sur 200 | rejeté |
| 85 | ev_ctrl 1.597 → 1.717, st_hand 0.966 → 1.368, marginLethal 2.714 → 2.581 | 51.3 % sur 400 | rejeté |
| 86 | uv_tank 1 → 1.688, uv_ready 0.913 → 0.525, st_might 0.612 → 0.453 | 50.5 % sur 200 | rejeté |
| 87 | st_ctrl 2.033 → 1.348, st_hand 0.966 → 1.286, uv_champ 1.161 → 1.296 | 52.7 % sur 600 | rejeté |
| 88 | st_might 0.612 → 0.981, ev_units 0.287 → 0.326 | 47.3 % sur 200 | rejeté |
| 89 | ev_drew 0.627 → 0.468, st_ctrl 2.033 → 1.817 | 49.3 % sur 200 | rejeté |
| 90 | uv_gank 0.789 → 0.846, st_ctrl 2.033 → 2.057 | 44.5 % sur 200 | rejeté |
| 91 | uv_kw 0.707 → 0.536 | 44.0 % sur 200 | rejeté |
| 92 | st_hand 0.966 → 0.966, st_ctrl 2.033 → 1.42 | 50.5 % sur 200 | rejeté |
| 93 | uv_ready 0.913 → 0.768, ev_ctrl 1.597 → 1.596, ev_drew 0.627 → 0.785 | 45.0 % sur 200 | rejeté |
| 94 | uv_kw 0.707 → 0.66, uv_adv 1.415 → 1.305, st_might 0.612 → 0.526 | 47.0 % sur 200 | rejeté |
| 95 | marginLethal 2.714 → 2.846, st_ctrl 2.033 → 3.185, margin 1.5 → 2 | 43.8 % sur 200 | rejeté |
| 96 | uv_kw 0.707 → 1.384, ev_units 0.287 → 0.593 | 50.5 % sur 200 | rejeté |
| 97 | trap 0.26 → 0.307, ev_drew 0.627 → 0.423, st_runes 0.491 → 0.42 | 53.5 % sur 600 | rejeté |
| 98 | st_runes 0.491 → 0.423 | 50.5 % sur 200 | rejeté |
| 99 | st_might 0.612 → 0.494, ev_drew 0.627 → 0.818, ev_might 0.63 → 1.019 | 50.9 % sur 600 | rejeté |
| 100 | uv_ready 0.913 → 0.938, st_might 0.612 → 0.594, st_ctrl 2.033 → 1.631 | 52.5 % sur 400 | rejeté |
| 101 | ev_might 0.63 → 0.645, uv_tank 1 → 1.469 | 52.0 % sur 400 | rejeté |
| 102 | ev_might 0.63 → 0.595, uv_gank 0.789 → 0.601 | 50.8 % sur 200 | rejeté |
| 103 | ev_ctrl 1.597 → 1.796 | 52.1 % sur 600 | rejeté |
| 104 | marginLethal 2.714 → 3.397 | 51.0 % sur 400 | rejeté |
| 105 | uv_gank 0.789 → 1.099, uv_champ 1.161 → 1.551 | 51.4 % sur 400 | rejeté |
| 106 | st_ctrl 2.033 → 1.59, ev_might 0.63 → 0.553, st_might 0.612 → 0.539 | 48.0 % sur 400 | rejeté |
| 107 | bv_gank 0.715 → 0.884, st_runes 0.491 → 0.381 | 47.9 % sur 400 | rejeté |
| 108 | margin 1.5 → 1.24, st_ctrl 2.033 → 1.835 | 50.5 % sur 200 | rejeté |
| 109 | st_ctrl 2.033 → 1.198, st_near 1.385 → 2.722, bv_gank 0.715 → 0.842 | 50.6 % sur 400 | rejeté |
| 110 | st_runes 0.491 → 0.56 | 50.3 % sur 200 | rejeté |
| 111 | uv_gank 0.789 → 0.593 | 48.5 % sur 200 | rejeté |
| 112 | ev_units 0.287 → 0.332, marginLethal 2.714 → 2.816, margin 1.5 → 1.53 | 50.5 % sur 200 | rejeté |
| 113 | remPen 0.617 → 0.346, trap 0.26 → 0.191, st_hand 0.966 → 0.742 | 50.3 % sur 200 | rejeté |
| 114 | uv_adv 1.415 → 1.377 | 48.0 % sur 200 | rejeté |
| 115 | ev_ctrl 1.597 → 3.466, uv_adv 1.415 → 1.939 | 54.0 % sur 600 | rejeté |
| 116 | ev_might 0.63 → 0.862, ev_units 0.287 → 0.391, margin 1.5 → 0.911 | 49.3 % sur 200 | rejeté |
| 117 | ev_units 0.287 → 0.227, st_might 0.612 → 0.49 | 49.4 % sur 400 | rejeté |
| 118 | uv_ready 0.913 → 1.853 | 44.0 % sur 200 | rejeté |
| 119 | st_near 1.385 → 1.24 | 44.3 % sur 200 | rejeté |
| 120 | st_runes 0.491 → 0.425, remPen 0.617 → 0.412 | 46.3 % sur 200 | rejeté |
| 121 | st_might 0.612 → 0.636, uv_adv 1.415 → 1.923 | 54.5 % sur 600 | **adopté** |
| 122 | uv_gank 0.789 → 0.893, ev_units 0.287 → 0.286, margin 1.5 → 1.782 | 50.0 % sur 200 | rejeté |
| 123 | trap 0.26 → 0.435, st_ctrl 2.033 → 1.61, ev_might 0.63 → 0.616 | 51.3 % sur 400 | rejeté |
| 124 | st_near 1.385 → 1.433 | 49.3 % sur 200 | rejeté |
| 125 | st_might 0.636 → 0.46, ev_drew 0.627 → 0.885 | 50.3 % sur 200 | rejeté |
| 126 | st_hand 0.966 → 0.868, uv_tank 1 → 0.987 | 51.6 % sur 400 | rejeté |
| 127 | ab 0.5 → 0.635, ev_ctrl 1.597 → 1.532, st_hand 0.966 → 1.134 | 54.9 % sur 600 | **adopté** |
| 128 | uv_champ 1.161 → 0.879, ev_drew 0.627 → 0.671, uv_tank 1 → 0.817 | 51.1 % sur 600 | rejeté |
| 129 | uv_gank 0.789 → 1.227, ev_might 0.63 → 0.636 | 48.0 % sur 200 | rejeté |
| 130 | st_near 1.385 → 1.103, ev_ctrl 1.532 → 1.808 | 54.4 % sur 600 | rejeté |
| 131 | st_hand 1.134 → 0.671, ev_might 0.63 → 0.312, uv_ready 0.913 → 0.752 | 49.8 % sur 200 | rejeté |
| 132 | play 1.547 → 2.7, uv_champ 1.161 → 1.516 | 47.8 % sur 200 | rejeté |
| 133 | ev_ctrl 1.532 → 0.964 | 49.5 % sur 200 | rejeté |
| 134 | ev_might 0.63 → 0.577, ev_units 0.287 → 0.278, trap 0.26 → 0.561 | 49.0 % sur 200 | rejeté |
| 135 | ev_might 0.63 → 0.715, st_ctrl 2.033 → 2.138 | 48.8 % sur 200 | rejeté |
| 136 | ev_might 0.63 → 0.557 | 46.0 % sur 200 | rejeté |
| 137 | uv_gank 0.789 → 0.412, uv_kw 0.707 → 0.653 | 52.1 % sur 400 | rejeté |
| 138 | ev_drew 0.627 → 0.567, st_near 1.385 → 1.307, ab 0.635 → 0.532 | 50.8 % sur 200 | rejeté |
| 139 | st_ctrl 2.033 → 2.151, uv_adv 1.923 → 2.342, margin 1.5 → 2.836 | 44.5 % sur 200 | rejeté |
| 140 | st_runes 0.491 → 0.46 | 50.8 % sur 400 | rejeté |
| 141 | uv_tank 1 → 0.665 | 52.0 % sur 600 | rejeté |
| 142 | ab 0.635 → 0.824, ev_ctrl 1.532 → 1.55, st_might 0.636 → 0.358 | 47.0 % sur 200 | rejeté |
| 143 | uv_tank 1 → 0.924, uv_champ 1.161 → 0.993, ev_might 0.63 → 0.721 | 49.0 % sur 400 | rejeté |
| 144 | uv_tank 1 → 1.198, uv_ready 0.913 → 0.846, ev_might 0.63 → 0.842 | 48.3 % sur 200 | rejeté |
| 145 | uv_adv 1.923 → 3.681, st_might 0.636 → 0.554, bv_gank 0.715 → 0.599 | 54.5 % sur 600 | **adopté** |
| 146 | st_near 1.385 → 0.859, uv_gank 0.789 → 0.776 | 49.5 % sur 200 | rejeté |
| 147 | uv_kw 0.707 → 0.955 | 52.1 % sur 400 | rejeté |
| 148 | bv_gank 0.599 → 0.587 | 52.4 % sur 400 | rejeté |
| 149 | ev_drew 0.627 → 0.751 | 53.6 % sur 600 | rejeté |
| 150 | uv_tank 1 → 1.329 | 50.0 % sur 200 | rejeté |
| 151 | uv_champ 1.161 → 0.658 | 46.8 % sur 200 | rejeté |
| 152 | ev_might 0.63 → 0.544 | 50.9 % sur 400 | rejeté |
| 153 | uv_adv 3.681 → 2.51 | 46.3 % sur 200 | rejeté |
| 154 | st_ctrl 2.033 → 2.941 | 47.0 % sur 200 | rejeté |
| 155 | ev_ctrl 1.532 → 1.915, uv_kw 0.707 → 0.721 | 51.3 % sur 400 | rejeté |
| 156 | ev_might 0.63 → 0.466, ev_units 0.287 → 0.202 | 48.5 % sur 200 | rejeté |
| 157 | ev_drew 0.627 → 0.815 | 48.0 % sur 200 | rejeté |
| 158 | marginLethal 2.714 → 5.037, ev_ctrl 1.532 → 1.143 | 45.5 % sur 200 | rejeté |
| 159 | st_near 1.385 → 0.722, st_hand 1.134 → 0.921 | 44.0 % sur 200 | rejeté |
| 160 | ab 0.635 → 0.351, st_ctrl 2.033 → 1.719, play 1.547 → 2.281 | 49.3 % sur 200 | rejeté |
| 161 | bv_gank 0.599 → 0.656, uv_ready 0.913 → 1.079 | 45.3 % sur 200 | rejeté |
| 162 | st_hand 1.134 → 0.916, st_near 1.385 → 1.565 | 50.3 % sur 400 | rejeté |
| 163 | ev_drew 0.627 → 0.935, uv_tank 1 → 1.37 | 47.8 % sur 200 | rejeté |
| 164 | st_near 1.385 → 1.894, uv_ready 0.913 → 0.632, ab 0.635 → 0.826 | 48.5 % sur 200 | rejeté |
| 165 | ev_ctrl 1.532 → 0.982, st_ctrl 2.033 → 2.446, ab 0.635 → 0.519 | 49.8 % sur 200 | rejeté |
| 166 | st_might 0.554 → 0.597, uv_ready 0.913 → 0.819, margin 1.5 → 0.775 | 52.7 % sur 600 | rejeté |
| 167 | uv_kw 0.707 → 0.402, st_runes 0.491 → 0.444, uv_champ 1.161 → 1.533 | 50.3 % sur 400 | rejeté |
| 168 | remPen 0.617 → 0.461, ev_ctrl 1.532 → 1.915 | 48.5 % sur 400 | rejeté |
| 169 | ab 0.635 → 0.479, ev_might 0.63 → 0.721 | 50.0 % sur 400 | rejeté |
| 170 | bv_gank 0.599 → 0.514 | 53.9 % sur 600 | rejeté |
| 171 | ev_drew 0.627 → 0.496, uv_champ 1.161 → 1.364 | 50.5 % sur 400 | rejeté |
| 172 | play 1.547 → 2.081 | 51.7 % sur 600 | rejeté |
| 173 | st_hand 1.134 → 1.547, ab 0.635 → 0.728 | 49.8 % sur 200 | rejeté |
| 174 | ev_might 0.63 → 0.532, ab 0.635 → 0.515, uv_adv 3.681 → 2.821 | 49.8 % sur 200 | rejeté |
| 175 | ev_might 0.63 → 1.07, ab 0.635 → 0.876 | 49.0 % sur 200 | rejeté |
| 176 | marginLethal 2.714 → 5.242, ev_ctrl 1.532 → 1.159, ev_units 0.287 → 0.325 | 50.5 % sur 400 | rejeté |
| 177 | play 1.547 → 2.081 | 52.7 % sur 600 | rejeté |
| 178 | remPen 0.617 → 0.541, st_hand 1.134 → 1.7 | 52.0 % sur 400 | rejeté |
| 179 | uv_adv 3.681 → 3.404, st_ctrl 2.033 → 1.774 | 47.5 % sur 200 | rejeté |
| 180 | uv_adv 3.681 → 3.518 | 49.5 % sur 200 | rejeté |
| 181 | margin 1.5 → 0.97 | 51.5 % sur 400 | rejeté |
| 182 | play 1.547 → 2.014, ev_might 0.63 → 0.803 | 43.8 % sur 200 | rejeté |
| 183 | uv_adv 3.681 → 1.793, trap 0.26 → 0.272, st_ctrl 2.033 → 2.035 | 56.0 % sur 600 | **adopté** |
| 184 | ev_drew 0.627 → 0.478 | 56.6 % sur 600 | **adopté** |
| 185 | ev_might 0.63 → 0.882 | 42.8 % sur 200 | rejeté |
| 186 | uv_kw 0.707 → 0.756, ev_drew 0.478 → 0.351 | 48.0 % sur 200 | rejeté |
| 187 | ev_might 0.63 → 0.6, ab 0.635 → 0.514 | 51.3 % sur 600 | rejeté |
| 188 | st_might 0.554 → 0.631, ev_units 0.287 → 0.252 | 48.5 % sur 200 | rejeté |
| 189 | st_runes 0.491 → 0.418, st_hand 1.134 → 1.58, st_might 0.554 → 0.481 | 51.4 % sur 400 | rejeté |
| 190 | margin 1.5 → 1.442, marginLethal 2.714 → 2.612, st_near 1.385 → 1.111 | 50.8 % sur 200 | rejeté |
| 191 | ev_drew 0.478 → 0.275 | 50.0 % sur 200 | rejeté |
| 192 | ev_might 0.63 → 0.744 | 52.5 % sur 400 | rejeté |
| 193 | uv_kw 0.707 → 0.677, bv_gank 0.599 → 0.501 | 45.0 % sur 200 | rejeté |
| 194 | st_hand 1.134 → 1.526, remPen 0.617 → 0.97 | 51.5 % sur 400 | rejeté |
| 195 | ev_units 0.287 → 0.268, ev_might 0.63 → 0.341, play 1.547 → 2.196 | 47.8 % sur 200 | rejeté |
| 196 | st_hand 1.134 → 1.431, ev_might 0.63 → 0.684 | 48.8 % sur 200 | rejeté |
| 197 | st_hand 1.134 → 0.814 | 53.3 % sur 600 | rejeté |
| 198 | uv_champ 1.161 → 0.898, trap 0.272 → 0.322, st_hand 1.134 → 1.307 | 52.3 % sur 400 | rejeté |
| 199 | ev_drew 0.478 → 0.391 | 51.9 % sur 400 | rejeté |
| 200 | st_hand 1.134 → 0.947, uv_ready 0.913 → 0.672, uv_gank 0.789 → 1.114 | 50.8 % sur 400 | rejeté |
| 201 | st_ctrl 2.035 → 1.446 | 50.0 % sur 200 | rejeté |
| 202 | ev_might 0.63 → 0.365, ev_drew 0.478 → 0.561, ev_units 0.287 → 0.455 | 47.3 % sur 200 | rejeté |
| 203 | uv_gank 0.789 → 0.688, ab 0.635 → 0.752, ev_drew 0.478 → 0.374 | 48.4 % sur 400 | rejeté |
| 204 | trap 0.272 → 0.418, remPen 0.617 → 0.645 | 52.5 % sur 400 | rejeté |
| 205 | ev_might 0.63 → 0.415 | 50.5 % sur 200 | rejeté |
| 206 | uv_adv 1.793 → 2.449 | 49.3 % sur 200 | rejeté |
| 207 | ev_might 0.63 → 0.645, uv_ready 0.913 → 0.482, ab 0.635 → 0.736 | 46.6 % sur 400 | rejeté |
| 208 | ev_drew 0.478 → 0.353, ev_units 0.287 → 0.189, uv_gank 0.789 → 0.848 | 46.5 % sur 200 | rejeté |
| 209 | ev_might 0.63 → 0.624, uv_kw 0.707 → 1.209, ev_units 0.287 → 0.254 | 48.5 % sur 200 | rejeté |
| 210 | trap 0.272 → 0.309, st_runes 0.491 → 0.737 | 47.8 % sur 200 | rejeté |
| 211 | margin 1.5 → 3.689 | 44.0 % sur 200 | rejeté |
| 212 | margin 1.5 → 0.722, st_might 0.554 → 0.342, ev_units 0.287 → 0.265 | 44.5 % sur 200 | rejeté |
| 213 | uv_gank 0.789 → 0.718, st_might 0.554 → 0.61 | 51.4 % sur 400 | rejeté |
| 214 | ev_might 0.63 → 0.494, uv_adv 1.793 → 1.303, marginLethal 2.714 → 1.975 | 51.9 % sur 400 | rejeté |
| 215 | uv_adv 1.793 → 1.164, ev_units 0.287 → 0.195, trap 0.272 → 0.242 | 50.8 % sur 200 | rejeté |
| 216 | st_might 0.554 → 0.748 | 52.1 % sur 400 | rejeté |
| 217 | uv_gank 0.789 → 0.914 | 51.5 % sur 400 | rejeté |
| 218 | marginLethal 2.714 → 3.081 | 45.5 % sur 200 | rejeté |
| 219 | st_near 1.385 → 1.201, st_might 0.554 → 0.484 | 50.5 % sur 200 | rejeté |
| 220 | ev_drew 0.478 → 0.662, ev_ctrl 1.532 → 1.449 | 48.8 % sur 200 | rejeté |
| 221 | ev_units 0.287 → 0.48, uv_champ 1.161 → 1.227 | 45.0 % sur 200 | rejeté |
| 222 | ev_units 0.287 → 0.334, st_might 0.554 → 0.529 | 52.3 % sur 400 | rejeté |
| 223 | st_might 0.554 → 0.818, st_hand 1.134 → 1.458 | 47.8 % sur 200 | rejeté |
| 224 | uv_kw 0.707 → 0.853, uv_champ 1.161 → 0.931, ev_units 0.287 → 0.268 | 50.5 % sur 200 | rejeté |
| 225 | ev_drew 0.478 → 0.395, ev_ctrl 1.532 → 1.491 | 49.8 % sur 200 | rejeté |
| 226 | play 1.547 → 1.404 | 49.8 % sur 400 | rejeté |
| 227 | st_hand 1.134 → 1.8 | 52.8 % sur 600 | rejeté |
| 228 | st_hand 1.134 → 0.709 | 49.8 % sur 400 | rejeté |
| 229 | st_ctrl 2.035 → 2.48 | 49.8 % sur 200 | rejeté |
| 230 | uv_gank 0.789 → 0.695, bv_gank 0.599 → 0.633, uv_kw 0.707 → 0.745 | 48.9 % sur 400 | rejeté |
| 231 | uv_gank 0.789 → 0.604 | 51.0 % sur 400 | rejeté |
| 232 | ev_might 0.63 → 0.641, bv_gank 0.599 → 0.579 | 47.9 % sur 400 | rejeté |
| 233 | st_might 0.554 → 0.414, uv_kw 0.707 → 1.024, st_hand 1.134 → 2.023 | 52.4 % sur 400 | rejeté |
| 234 | bv_gank 0.599 → 0.731 | 51.3 % sur 400 | rejeté |
| 235 | st_might 0.554 → 0.599, ev_units 0.287 → 0.287 | 44.5 % sur 200 | rejeté |
| 236 | st_hand 1.134 → 0.718 | 48.8 % sur 200 | rejeté |
| 237 | bv_gank 0.599 → 0.488, ab 0.635 → 0.639, uv_adv 1.793 → 1.792 | 47.3 % sur 200 | rejeté |
| 238 | st_ctrl 2.035 → 3.122, uv_kw 0.707 → 0.754, ab 0.635 → 0.628 | 52.4 % sur 400 | rejeté |
| 239 | st_hand 1.134 → 0.517, margin 1.5 → 2.397 | 44.0 % sur 200 | rejeté |
| 240 | st_hand 1.134 → 1.241, ev_units 0.287 → 0.267 | 46.8 % sur 200 | rejeté |
| 241 | uv_gank 0.789 → 0.783, st_near 1.385 → 1.527, uv_adv 1.793 → 1.433 | 49.3 % sur 200 | rejeté |
| 242 | ev_drew 0.478 → 0.26, st_might 0.554 → 1.162, st_hand 1.134 → 0.738 | 49.0 % sur 200 | rejeté |
| 243 | bv_gank 0.599 → 0.389, marginLethal 2.714 → 2.446, margin 1.5 → 1.192 | 46.0 % sur 200 | rejeté |
| 244 | uv_kw 0.707 → 0.643, ev_ctrl 1.532 → 1.064 | 42.5 % sur 200 | rejeté |
| 245 | uv_champ 1.161 → 1.648, uv_ready 0.913 → 0.832, uv_gank 0.789 → 0.721 | 52.3 % sur 400 | rejeté |
| 246 | uv_champ 1.161 → 1.07 | 46.5 % sur 200 | rejeté |
| 247 | uv_gank 0.789 → 0.508, ev_drew 0.478 → 0.26, trap 0.272 → 0.218 | 45.3 % sur 200 | rejeté |
| 248 | remPen 0.617 → 0.658, uv_adv 1.793 → 1.602, uv_ready 0.913 → 1.079 | 50.4 % sur 400 | rejeté |
| 249 | ev_might 0.63 → 0.407, ev_units 0.287 → 0.264, bv_gank 0.599 → 0.682 | 50.5 % sur 400 | rejeté |
| 250 | ev_units 0.287 → 0.319, trap 0.272 → 0.275 | 50.6 % sur 400 | rejeté |
| 251 | trap 0.272 → 0.19, st_might 0.554 → 0.41, st_ctrl 2.035 → 2.423 | 53.3 % sur 600 | rejeté |
| 252 | trap 0.272 → 0.188, margin 1.5 → 1.347, st_might 0.554 → 0.655 | 50.0 % sur 400 | rejeté |
| 253 | trap 0.272 → 0.25, st_hand 1.134 → 1.012, ab 0.635 → 0.369 | 52.3 % sur 400 | rejeté |
| 254 | uv_champ 1.161 → 1.563 | 52.8 % sur 600 | rejeté |
| 255 | st_runes 0.491 → 0.4, uv_ready 0.913 → 0.388, play 1.547 → 1.466 | 51.1 % sur 400 | rejeté |
| 256 | margin 1.5 → 2.86 | 47.0 % sur 200 | rejeté |
| 257 | uv_ready 0.913 → 0.936 | 50.6 % sur 400 | rejeté |
| 258 | uv_kw 0.707 → 0.499, ev_ctrl 1.532 → 2.573, st_hand 1.134 → 1.266 | 48.8 % sur 200 | rejeté |
| 259 | uv_tank 1 → 1.349, uv_kw 0.707 → 0.742 | 50.0 % sur 200 | rejeté |
| 260 | ev_drew 0.478 → 0.397, uv_gank 0.789 → 0.62 | 48.8 % sur 200 | rejeté |
| 261 | st_ctrl 2.035 → 2.248, ev_might 0.63 → 0.658, uv_kw 0.707 → 0.451 | 45.8 % sur 200 | rejeté |
| 262 | ev_might 0.63 → 0.58, uv_champ 1.161 → 1.653 | 52.8 % sur 400 | rejeté |
| 263 | ev_ctrl 1.532 → 1.683, play 1.547 → 1.186, trap 0.272 → 0.218 | 47.5 % sur 200 | rejeté |
| 264 | st_runes 0.491 → 0.916, ab 0.635 → 0.582 | 48.5 % sur 200 | rejeté |
| 265 | uv_ready 0.913 → 1.105 | 50.9 % sur 400 | rejeté |
| 266 | st_might 0.554 → 0.611, st_ctrl 2.035 → 1.867 | 44.0 % sur 200 | rejeté |
| 267 | st_hand 1.134 → 1.268, st_near 1.385 → 1.321, play 1.547 → 2.156 | 47.0 % sur 200 | rejeté |
| 268 | uv_tank 1 → 0.787, uv_kw 0.707 → 0.65 | 50.9 % sur 400 | rejeté |
| 269 | st_hand 1.134 → 0.741, uv_gank 0.789 → 0.621 | 50.3 % sur 400 | rejeté |
| 270 | uv_champ 1.161 → 1.219, ev_ctrl 1.532 → 2.252 | 49.0 % sur 200 | rejeté |
| 271 | marginLethal 2.714 → 3.544, ev_ctrl 1.532 → 2.009, uv_gank 0.789 → 0.696 | 51.5 % sur 400 | rejeté |
| 272 | st_might 0.554 → 0.844 | 50.3 % sur 400 | rejeté |
| 273 | bv_gank 0.599 → 0.513, ev_ctrl 1.532 → 1.609, ev_might 0.63 → 0.432 | 52.3 % sur 400 | rejeté |
| 274 | uv_kw 0.707 → 0.468, bv_gank 0.599 → 0.516 | 53.5 % sur 600 | rejeté |
| 275 | ev_units 0.287 → 0.376 | 45.5 % sur 200 | rejeté |
| 276 | uv_champ 1.161 → 1.248 | 48.5 % sur 200 | rejeté |
| 277 | st_hand 1.134 → 0.697, remPen 0.617 → 0.595, play 1.547 → 2.016 | 49.5 % sur 200 | rejeté |
| 278 | ab 0.635 → 0.687, uv_champ 1.161 → 1.324 | 48.5 % sur 200 | rejeté |
| 279 | ev_might 0.63 → 0.54 | 49.3 % sur 200 | rejeté |
| 280 | uv_gank 0.789 → 0.899, margin 1.5 → 1.696 | 52.3 % sur 400 | rejeté |
| 281 | st_near 1.385 → 0.714 | 51.3 % sur 400 | rejeté |
| 282 | ev_drew 0.478 → 0.305 | 48.0 % sur 200 | rejeté |
| 283 | uv_champ 1.161 → 1.005, ev_drew 0.478 → 0.389, st_might 0.554 → 0.686 | 48.8 % sur 200 | rejeté |
| 284 | st_runes 0.491 → 0.645, bv_gank 0.599 → 0.711 | 49.3 % sur 200 | rejeté |
| 285 | ev_ctrl 1.532 → 1.087 | 45.0 % sur 200 | rejeté |
| 286 | st_runes 0.491 → 0.525, st_might 0.554 → 0.364 | 47.0 % sur 200 | rejeté |
| 287 | trap 0.272 → 0.439, st_might 0.554 → 0.423, uv_tank 1 → 0.577 | 51.8 % sur 400 | rejeté |
| 288 | st_near 1.385 → 1.64, st_hand 1.134 → 1.251 | 46.8 % sur 200 | rejeté |
| 289 | st_hand 1.134 → 1.677, ab 0.635 → 0.489, st_near 1.385 → 1.324 | 51.6 % sur 400 | rejeté |
| 290 | st_might 0.554 → 0.425, trap 0.272 → 0.317 | 48.0 % sur 200 | rejeté |
| 291 | play 1.547 → 1.957 | 49.9 % sur 400 | rejeté |
| 292 | ev_ctrl 1.532 → 1.829 | 51.9 % sur 400 | rejeté |
| 293 | ev_drew 0.478 → 0.516, play 1.547 → 2.466, ev_units 0.287 → 0.675 | 48.3 % sur 200 | rejeté |
| 294 | play 1.547 → 1.597, st_near 1.385 → 1.92, uv_champ 1.161 → 1.511 | 47.8 % sur 200 | rejeté |
| 295 | uv_adv 1.793 → 3.063, uv_gank 0.789 → 0.847 | 46.8 % sur 200 | rejeté |
| 296 | ev_drew 0.478 → 0.351, st_hand 1.134 → 1.155, ev_ctrl 1.532 → 1.122 | 46.0 % sur 200 | rejeté |
| 297 | st_hand 1.134 → 1.516, uv_champ 1.161 → 1.251, remPen 0.617 → 0.785 | 51.3 % sur 400 | rejeté |
| 298 | uv_kw 0.707 → 0.904, ev_drew 0.478 → 0.719 | 43.5 % sur 200 | rejeté |
| 299 | uv_kw 0.707 → 0.775 | 44.3 % sur 200 | rejeté |
| 300 | st_near 1.385 → 0.922, margin 1.5 → 1.304 | 45.5 % sur 200 | rejeté |
| 301 | play 1.547 → 1.32, ev_ctrl 1.532 → 2.165, st_ctrl 2.035 → 1.089 | 48.5 % sur 200 | rejeté |
| 302 | play 1.547 → 2.132, st_might 0.554 → 0.767, ev_ctrl 1.532 → 3.261 | 52.6 % sur 400 | rejeté |
| 303 | ev_ctrl 1.532 → 3.042, ev_might 0.63 → 0.645, play 1.547 → 1.495 | 50.9 % sur 400 | rejeté |
| 304 | trap 0.272 → 0.386, bv_gank 0.599 → 0.898, uv_tank 1 → 0.917 | 50.8 % sur 200 | rejeté |
| 305 | ev_might 0.63 → 1.037 | 47.5 % sur 200 | rejeté |
| 306 | uv_adv 1.793 → 2.197, st_ctrl 2.035 → 1.356 | 51.5 % sur 400 | rejeté |
| 307 | trap 0.272 → 0.246 | 46.3 % sur 200 | rejeté |
| 308 | ev_units 0.287 → 0.294 | 49.3 % sur 200 | rejeté |
| 309 | ev_might 0.63 → 0.605 | 45.5 % sur 200 | rejeté |
| 310 | marginLethal 2.714 → 3.208, uv_adv 1.793 → 2.637, uv_kw 0.707 → 0.494 | 47.3 % sur 200 | rejeté |
| 311 | ev_ctrl 1.532 → 1.539, st_hand 1.134 → 1.005 | 43.5 % sur 200 | rejeté |
| 312 | bv_gank 0.599 → 0.452, ev_might 0.63 → 0.478 | 46.8 % sur 200 | rejeté |
| 313 | st_runes 0.491 → 0.467, uv_adv 1.793 → 1.624 | 48.3 % sur 200 | rejeté |
| 314 | ab 0.635 → 0.542, uv_gank 0.789 → 0.778 | 50.8 % sur 400 | rejeté |
| 315 | st_ctrl 2.035 → 2.674, ev_ctrl 1.532 → 1.667, play 1.547 → 1.132 | 49.5 % sur 200 | rejeté |
| 316 | uv_ready 0.913 → 1.213, bv_gank 0.599 → 0.642 | 47.5 % sur 200 | rejeté |
| 317 | ev_ctrl 1.532 → 1.069 | 47.5 % sur 200 | rejeté |
| 318 | ev_might 0.63 → 1.005 | 50.3 % sur 400 | rejeté |
| 319 | remPen 0.617 → 0.718, st_runes 0.491 → 0.625, ev_might 0.63 → 0.93 | 49.8 % sur 200 | rejeté |
| 320 | bv_gank 0.599 → 0.674, ev_units 0.287 → 0.352, margin 1.5 → 0.531 | 49.0 % sur 200 | rejeté |
| 321 | st_runes 0.491 → 0.413 | 49.5 % sur 400 | rejeté |
| 322 | st_near 1.385 → 2.627, ev_drew 0.478 → 0.315 | 52.8 % sur 400 | rejeté |
| 323 | uv_tank 1 → 1.659 | 50.5 % sur 200 | rejeté |
| 324 | st_runes 0.491 → 0.73 | 48.8 % sur 400 | rejeté |
| 325 | st_runes 0.491 → 0.571, ev_units 0.287 → 0.339, ev_might 0.63 → 0.477 | 49.3 % sur 200 | rejeté |
| 326 | uv_adv 1.793 → 1.408, uv_tank 1 → 0.802, st_might 0.554 → 0.822 | 44.3 % sur 200 | rejeté |
| 327 | trap 0.272 → 0.382, st_runes 0.491 → 0.51, remPen 0.617 → 0.656 | 49.0 % sur 200 | rejeté |
| 328 | uv_ready 0.913 → 0.821, uv_adv 1.793 → 1.262 | 47.0 % sur 200 | rejeté |
| 329 | ev_units 0.287 → 0.364 | 48.3 % sur 200 | rejeté |
| 330 | remPen 0.617 → 0.457, uv_ready 0.913 → 0.705, play 1.547 → 0.867 | 45.3 % sur 200 | rejeté |
| 331 | trap 0.272 → 0.201, ev_might 0.63 → 0.924, bv_gank 0.599 → 0.385 | 50.0 % sur 400 | rejeté |
| 332 | ab 0.635 → 0.616, uv_champ 1.161 → 0.942, st_runes 0.491 → 0.499 | 48.3 % sur 200 | rejeté |
| 333 | margin 1.5 → 1.335, uv_kw 0.707 → 1.816 | 46.8 % sur 200 | rejeté |
| 334 | trap 0.272 → 0.243, margin 1.5 → 1.16 | 50.0 % sur 400 | rejeté |
| 335 | play 1.547 → 2.106, st_runes 0.491 → 0.313, st_hand 1.134 → 1.264 | 50.8 % sur 200 | rejeté |
| 336 | uv_tank 1 → 1.059, st_hand 1.134 → 0.959, ev_drew 0.478 → 0.451 | 53.2 % sur 600 | rejeté |
| 337 | uv_champ 1.161 → 1.203 | 49.5 % sur 400 | rejeté |
| 338 | uv_kw 0.707 → 0.662, ev_might 0.63 → 0.567, bv_gank 0.599 → 0.576 | 47.5 % sur 200 | rejeté |
| 339 | ev_might 0.63 → 0.938 | 49.1 % sur 400 | rejeté |
| 340 | ev_might 0.63 → 0.658 | 53.3 % sur 600 | rejeté |
| 341 | ev_drew 0.478 → 0.527 | 50.5 % sur 200 | rejeté |
| 342 | ev_ctrl 1.532 → 1.087, bv_gank 0.599 → 0.506, uv_kw 0.707 → 0.634 | 45.0 % sur 200 | rejeté |
| 343 | ab 0.635 → 0.731 | 46.8 % sur 200 | rejeté |
| 344 | ev_drew 0.478 → 0.357, margin 1.5 → 1.648 | 52.0 % sur 400 | rejeté |
| 345 | uv_kw 0.707 → 0.804, margin 1.5 → 1.679 | 50.3 % sur 200 | rejeté |
| 346 | trap 0.272 → 0.21, st_hand 1.134 → 0.91 | 47.5 % sur 200 | rejeté |
| 347 | st_ctrl 2.035 → 2.033, margin 1.5 → 3.356, uv_adv 1.793 → 1.982 | 43.0 % sur 200 | rejeté |
| 348 | st_near 1.385 → 3.109, st_hand 1.134 → 0.9 | 46.5 % sur 200 | rejeté |
| 349 | ev_units 0.287 → 0.325, margin 1.5 → 0.973 | 51.3 % sur 400 | rejeté |
| 350 | ev_units 0.287 → 0.233, ev_might 0.63 → 0.793 | 48.5 % sur 200 | rejeté |
| 351 | uv_champ 1.161 → 1.144, bv_gank 0.599 → 0.381 | 50.0 % sur 200 | rejeté |
| 352 | uv_champ 1.161 → 1.056, ev_might 0.63 → 0.329, uv_ready 0.913 → 1.284 | 43.5 % sur 200 | rejeté |
| 353 | uv_champ 1.161 → 0.821 | 52.9 % sur 400 | rejeté |
| 354 | uv_ready 0.913 → 1.187, ev_ctrl 1.532 → 1.583, uv_tank 1 → 0.997 | 45.0 % sur 200 | rejeté |
| 355 | ev_might 0.63 → 0.369, uv_adv 1.793 → 1.94 | 52.9 % sur 400 | rejeté |
| 356 | uv_ready 0.913 → 0.942, uv_tank 1 → 1.393, uv_champ 1.161 → 1.322 | 52.4 % sur 400 | rejeté |
| 357 | st_ctrl 2.035 → 2.699, uv_ready 0.913 → 1.296 | 46.5 % sur 200 | rejeté |
| 358 | st_might 0.554 → 0.705, play 1.547 → 1.748 | 47.5 % sur 200 | rejeté |
| 359 | ev_might 0.63 → 0.7, st_near 1.385 → 1.201, st_runes 0.491 → 0.471 | 48.5 % sur 200 | rejeté |
| 360 | ev_ctrl 1.532 → 1.288, st_ctrl 2.035 → 1.38, marginLethal 2.714 → 3.376 | 50.3 % sur 200 | rejeté |
| 361 | st_runes 0.491 → 0.593, play 1.547 → 0.988, ev_ctrl 1.532 → 1.928 | 48.5 % sur 200 | rejeté |
| 362 | ev_might 0.63 → 0.53, uv_tank 1 → 0.798 | 49.5 % sur 200 | rejeté |
| 363 | uv_kw 0.707 → 0.597, uv_gank 0.789 → 0.439, ab 0.635 → 0.716 | 50.6 % sur 400 | rejeté |
| 364 | st_hand 1.134 → 1.274 | 47.0 % sur 200 | rejeté |
| 365 | ev_drew 0.478 → 0.382 | 49.0 % sur 200 | rejeté |
| 366 | st_hand 1.134 → 0.96, ev_units 0.287 → 0.32, margin 1.5 → 1.102 | 52.4 % sur 400 | rejeté |
| 367 | ev_might 0.63 → 0.545, play 1.547 → 1.6 | 43.5 % sur 200 | rejeté |
| 368 | uv_kw 0.707 → 0.48, ev_drew 0.478 → 0.747, ev_might 0.63 → 0.577 | 49.3 % sur 200 | rejeté |
| 369 | ev_might 0.63 → 0.732, uv_adv 1.793 → 1.742, st_hand 1.134 → 0.74 | 50.1 % sur 400 | rejeté |
| 370 | ev_might 0.63 → 0.692 | 49.5 % sur 200 | rejeté |
| 371 | ev_might 0.63 → 0.802 | 45.0 % sur 200 | rejeté |
| 372 | ev_might 0.63 → 0.461 | 45.5 % sur 200 | rejeté |
| 373 | ev_might 0.63 → 0.677, ab 0.635 → 1.217 | 50.0 % sur 200 | rejeté |
| 374 | st_might 0.554 → 0.516, play 1.547 → 1.844 | 48.0 % sur 200 | rejeté |
| 375 | ev_might 0.63 → 0.586 | 49.1 % sur 400 | rejeté |
| 376 | remPen 0.617 → 0.386 | 52.0 % sur 400 | rejeté |
| 377 | st_near 1.385 → 1.296, st_ctrl 2.035 → 3.193, uv_tank 1 → 1.297 | 49.8 % sur 200 | rejeté |
| 378 | ev_ctrl 1.532 → 1.823, uv_tank 1 → 0.955 | 51.8 % sur 600 | rejeté |
| 379 | uv_ready 0.913 → 0.899, st_hand 1.134 → 1.293 | 51.4 % sur 400 | rejeté |
| 380 | uv_champ 1.161 → 0.789 | 47.8 % sur 200 | rejeté |
| 381 | uv_champ 1.161 → 1.34, st_ctrl 2.035 → 2.057 | 48.3 % sur 200 | rejeté |
| 382 | st_hand 1.134 → 1.034, ev_ctrl 1.532 → 1.158, uv_ready 0.913 → 0.892 | 50.5 % sur 200 | rejeté |
| 383 | uv_kw 0.707 → 0.602 | 46.5 % sur 200 | rejeté |
| 384 | ev_might 0.63 → 0.662 | 49.0 % sur 200 | rejeté |
| 385 | st_near 1.385 → 2.358, play 1.547 → 0.955 | 52.6 % sur 400 | rejeté |
| 386 | remPen 0.617 → 0.359 | 47.3 % sur 200 | rejeté |
| 387 | uv_ready 0.913 → 0.803 | 50.0 % sur 200 | rejeté |
| 388 | uv_kw 0.707 → 0.366, remPen 0.617 → 1.111, ev_ctrl 1.532 → 2.23 | 49.1 % sur 400 | rejeté |
| 389 | st_hand 1.134 → 2.129, st_runes 0.491 → 0.471, uv_gank 0.789 → 1.264 | 44.8 % sur 200 | rejeté |
| 390 | st_near 1.385 → 1.122, margin 1.5 → 1.482, bv_gank 0.599 → 0.77 | 53.2 % sur 600 | rejeté |
| 391 | st_might 0.554 → 0.4, ev_ctrl 1.532 → 1.346 | 49.5 % sur 200 | rejeté |
| 392 | ev_drew 0.478 → 0.699 | 49.0 % sur 400 | rejeté |
| 393 | ev_units 0.287 → 0.446 | 49.8 % sur 200 | rejeté |
| 394 | ev_might 0.63 → 0.42 | 52.5 % sur 400 | rejeté |
| 395 | st_runes 0.491 → 0.553, margin 1.5 → 2.437, uv_kw 0.707 → 0.631 | 50.0 % sur 200 | rejeté |
| 396 | st_hand 1.134 → 1.039, play 1.547 → 1.313, bv_gank 0.599 → 0.579 | 53.7 % sur 600 | rejeté |
| 397 | uv_gank 0.789 → 0.901, ev_ctrl 1.532 → 1.974 | 49.9 % sur 400 | rejeté |
| 398 | st_near 1.385 → 1.455, st_ctrl 2.035 → 2.077 | 48.8 % sur 200 | rejeté |
| 399 | st_hand 1.134 → 0.96, remPen 0.617 → 0.771 | 52.5 % sur 600 | rejeté |
| 400 | bv_gank 0.599 → 0.726, uv_adv 1.793 → 2.438 | 43.8 % sur 200 | rejeté |
| 401 | margin 1.5 → 1.236, ev_might 0.63 → 0.785 | 51.0 % sur 400 | rejeté |
| 402 | uv_gank 0.789 → 1.284, st_near 1.385 → 1.569 | 46.0 % sur 200 | rejeté |
| 403 | uv_adv 1.793 → 1.961, remPen 0.617 → 0.798, st_runes 0.491 → 0.464 | 47.9 % sur 400 | rejeté |
| 404 | ab 0.635 → 0.641, ev_units 0.287 → 0.2 | 51.9 % sur 400 | rejeté |
| 405 | ev_might 0.63 → 0.58, ab 0.635 → 0.313, marginLethal 2.714 → 4.592 | 48.5 % sur 200 | rejeté |
| 406 | trap 0.272 → 0.2, ev_might 0.63 → 0.694, ev_units 0.287 → 0.284 | 49.8 % sur 400 | rejeté |
| 407 | trap 0.272 → 0.367 | 50.1 % sur 400 | rejeté |
| 408 | st_near 1.385 → 1.606, ev_might 0.63 → 0.367 | 50.5 % sur 400 | rejeté |
| 409 | ev_might 0.63 → 0.848, st_near 1.385 → 1.449 | 48.5 % sur 200 | rejeté |
| 410 | uv_ready 0.913 → 0.952, ev_drew 0.478 → 0.535 | 52.3 % sur 600 | rejeté |
| 411 | bv_gank 0.599 → 0.725 | 48.8 % sur 200 | rejeté |
| 412 | marginLethal 2.714 → 2.038, ev_ctrl 1.532 → 2.126, ab 0.635 → 0.737 | 50.9 % sur 400 | rejeté |
| 413 | st_runes 0.491 → 0.839, trap 0.272 → 0.244, uv_champ 1.161 → 0.828 | 49.5 % sur 200 | rejeté |
| 414 | remPen 0.617 → 0.449, st_near 1.385 → 1.021, bv_gank 0.599 → 0.569 | 49.0 % sur 200 | rejeté |
| 415 | uv_gank 0.789 → 1.172, bv_gank 0.599 → 0.769 | 49.5 % sur 200 | rejeté |
| 416 | remPen 0.617 → 0.902, ev_might 0.63 → 0.617, ev_units 0.287 → 0.362 | 49.6 % sur 400 | rejeté |
| 417 | ev_drew 0.478 → 0.453 | 49.8 % sur 200 | rejeté |
| 418 | uv_champ 1.161 → 1.228, uv_adv 1.793 → 1.901, remPen 0.617 → 0.569 | 51.1 % sur 400 | rejeté |
| 419 | uv_ready 0.913 → 2.061 | 51.1 % sur 400 | rejeté |
| 420 | ev_might 0.63 → 0.364, ev_units 0.287 → 0.18, uv_kw 0.707 → 0.654 | 52.5 % sur 400 | rejeté |
| 421 | ab 0.635 → 0.7, ev_might 0.63 → 1.106, uv_tank 1 → 1.028 | 51.5 % sur 400 | rejeté |
| 422 | uv_adv 1.793 → 3.736 | 44.3 % sur 200 | rejeté |
| 423 | st_might 0.554 → 0.542, trap 0.272 → 0.336 | 47.0 % sur 200 | rejeté |
| 424 | play 1.547 → 0.88, st_might 0.554 → 0.387, uv_adv 1.793 → 1.177 | 49.5 % sur 200 | rejeté |
| 425 | remPen 0.617 → 0.623 | 50.0 % sur 200 | rejeté |
| 426 | ev_units 0.287 → 0.187 | 52.5 % sur 400 | rejeté |
| 427 | play 1.547 → 1.521, ev_might 0.63 → 0.786 | 47.3 % sur 200 | rejeté |
| 428 | st_near 1.385 → 2.353, uv_adv 1.793 → 1.987 | 52.3 % sur 600 | rejeté |
| 429 | st_might 0.554 → 0.631, play 1.547 → 1.733, uv_kw 0.707 → 0.563 | 48.5 % sur 200 | rejeté |
| 430 | st_ctrl 2.035 → 1.685, uv_tank 1 → 0.912 | 48.3 % sur 200 | rejeté |
| 431 | uv_gank 0.789 → 0.755, ev_drew 0.478 → 0.55 | 49.0 % sur 200 | rejeté |
| 432 | st_ctrl 2.035 → 2.58 | 48.5 % sur 200 | rejeté |
| 433 | ev_drew 0.478 → 0.471, margin 1.5 → 1.266 | 49.5 % sur 200 | rejeté |
| 434 | st_hand 1.134 → 0.783, ev_drew 0.478 → 0.284, st_runes 0.491 → 0.724 | 44.0 % sur 200 | rejeté |
| 435 | ev_might 0.63 → 0.728, st_ctrl 2.035 → 1.74 | 50.0 % sur 400 | rejeté |
| 436 | ev_ctrl 1.532 → 2.26, uv_tank 1 → 1.41, st_ctrl 2.035 → 1.427 | 46.8 % sur 200 | rejeté |
| 437 | uv_ready 0.913 → 1.104 | 46.8 % sur 200 | rejeté |
| 438 | bv_gank 0.599 → 0.724, uv_champ 1.161 → 0.761 | 51.8 % sur 400 | rejeté |
| 439 | marginLethal 2.714 → 3.342, ev_units 0.287 → 0.342, ev_drew 0.478 → 0.489 | 49.0 % sur 200 | rejeté |
| 440 | ev_might 0.63 → 0.56, ev_drew 0.478 → 0.527, play 1.547 → 1.294 | 48.8 % sur 200 | rejeté |
| 441 | ev_might 0.63 → 0.574, ev_units 0.287 → 0.22, play 1.547 → 1.682 | 50.0 % sur 200 | rejeté |
| 442 | ev_might 0.63 → 0.615, trap 0.272 → 0.257, st_near 1.385 → 0.891 | 47.3 % sur 200 | rejeté |
| 443 | st_runes 0.491 → 0.59 | 48.3 % sur 400 | rejeté |
| 444 | st_ctrl 2.035 → 1.678, trap 0.272 → 0.313, bv_gank 0.599 → 0.547 | 52.1 % sur 600 | rejeté |
| 445 | ev_drew 0.478 → 0.598, ev_might 0.63 → 0.91, bv_gank 0.599 → 0.442 | 48.5 % sur 200 | rejeté |
| 446 | ev_drew 0.478 → 0.588 | 52.1 % sur 400 | rejeté |
| 447 | ev_ctrl 1.532 → 1.782 | 51.9 % sur 400 | rejeté |
| 448 | st_ctrl 2.035 → 1.619, ev_might 0.63 → 0.64, st_near 1.385 → 1.293 | 50.8 % sur 200 | rejeté |
| 449 | trap 0.272 → 0.235, st_runes 0.491 → 0.496 | 51.6 % sur 400 | rejeté |
| 450 | ev_ctrl 1.532 → 1.454, st_runes 0.491 → 0.387, margin 1.5 → 1.273 | 52.9 % sur 400 | rejeté |
| 451 | ev_drew 0.478 → 0.544, st_ctrl 2.035 → 2.14, uv_champ 1.161 → 0.583 | 49.0 % sur 200 | rejeté |
| 452 | uv_gank 0.789 → 0.826, st_might 0.554 → 0.484, ev_drew 0.478 → 0.554 | 50.4 % sur 400 | rejeté |
| 453 | uv_adv 1.793 → 2.619, st_hand 1.134 → 1.562 | 53.8 % sur 600 | rejeté |
| 454 | st_might 0.554 → 0.488, bv_gank 0.599 → 0.68, ev_drew 0.478 → 0.68 | 46.0 % sur 200 | rejeté |
| 455 | ev_might 0.63 → 0.455 | 49.0 % sur 200 | rejeté |
| 456 | st_ctrl 2.035 → 2.119, st_might 0.554 → 0.424 | 50.0 % sur 200 | rejeté |
| 457 | ev_might 0.63 → 0.573 | 50.3 % sur 400 | rejeté |
| 458 | ev_units 0.287 → 0.265, st_runes 0.491 → 0.713, remPen 0.617 → 1.051 | 49.4 % sur 400 | rejeté |
| 459 | trap 0.272 → 0.166, st_near 1.385 → 1.726 | 48.0 % sur 200 | rejeté |
| 460 | st_might 0.554 → 0.66, ev_ctrl 1.532 → 2.101 | 41.5 % sur 200 | rejeté |
| 461 | ev_drew 0.478 → 0.357 | 48.8 % sur 200 | rejeté |
| 462 | uv_tank 1 → 1.302 | 45.0 % sur 200 | rejeté |
| 463 | margin 1.5 → 1.331, st_near 1.385 → 1.759 | 45.8 % sur 200 | rejeté |
| 464 | ev_might 0.63 → 0.689, bv_gank 0.599 → 0.742, st_might 0.554 → 0.621 | 51.5 % sur 400 | rejeté |
| 465 | uv_adv 1.793 → 0.543 | 51.3 % sur 400 | rejeté |
| 466 | margin 1.5 → 1.52, uv_adv 1.793 → 1.624, trap 0.272 → 0.287 | 52.1 % sur 400 | rejeté |
| 467 | uv_champ 1.161 → 1.146, uv_tank 1 → 1.253, uv_ready 0.913 → 0.945 | 47.5 % sur 200 | rejeté |
| 468 | uv_kw 0.707 → 0.798 | 45.3 % sur 200 | rejeté |
| 469 | st_near 1.385 → 1.775, st_ctrl 2.035 → 1.585 | 48.8 % sur 200 | rejeté |
| 470 | uv_kw 0.707 → 0.717, marginLethal 2.714 → 4.217, trap 0.272 → 0.194 | 50.8 % sur 200 | rejeté |
| 471 | uv_gank 0.789 → 0.529 | 50.5 % sur 200 | rejeté |
| 472 | bv_gank 0.599 → 0.765, st_hand 1.134 → 1.523, uv_ready 0.913 → 1.211 | 44.5 % sur 200 | rejeté |
| 473 | uv_champ 1.161 → 1.818 | 50.8 % sur 200 | rejeté |
| 474 | st_might 0.554 → 0.567, remPen 0.617 → 0.76 | 49.0 % sur 200 | rejeté |
| 475 | ev_drew 0.478 → 0.424, st_hand 1.134 → 1.254 | 50.8 % sur 200 | rejeté |
| 476 | st_ctrl 2.035 → 2.092 | 49.1 % sur 600 | rejeté |
| 477 | st_runes 0.491 → 0.338, uv_gank 0.789 → 0.783 | 48.0 % sur 200 | rejeté |
| 478 | ev_might 0.63 → 0.657, ev_units 0.287 → 0.336, uv_ready 0.913 → 0.86 | 46.0 % sur 200 | rejeté |
| 479 | st_hand 1.134 → 1.046, marginLethal 2.714 → 3.082, ev_ctrl 1.532 → 0.979 | 48.8 % sur 200 | rejeté |
| 480 | st_might 0.554 → 0.396 | 49.5 % sur 200 | rejeté |
| 481 | uv_adv 1.793 → 1.977, st_ctrl 2.035 → 1.887, ab 0.635 → 0.535 | 50.6 % sur 400 | rejeté |
| 482 | play 1.547 → 2.725 | 47.3 % sur 200 | rejeté |
| 483 | st_near 1.385 → 1.726, ev_might 0.63 → 0.739, uv_gank 0.789 → 0.735 | 49.0 % sur 200 | rejeté |
| 484 | st_runes 0.491 → 0.307, uv_kw 0.707 → 0.594, ev_ctrl 1.532 → 2.432 | 46.0 % sur 200 | rejeté |
| 485 | uv_tank 1 → 0.789, uv_adv 1.793 → 1.128, ab 0.635 → 0.547 | 42.8 % sur 200 | rejeté |
| 486 | ev_units 0.287 → 0.299 | 50.5 % sur 200 | rejeté |
| 487 | ev_might 0.63 → 0.266, st_ctrl 2.035 → 1.309 | 51.0 % sur 400 | rejeté |
| 488 | st_hand 1.134 → 1.197, ev_drew 0.478 → 0.411, uv_champ 1.161 → 1.616 | 48.8 % sur 200 | rejeté |
| 489 | play 1.547 → 1.77, ev_might 0.63 → 0.565 | 52.8 % sur 400 | rejeté |
| 490 | uv_adv 1.793 → 1.736, ev_ctrl 1.532 → 2.506 | 44.0 % sur 200 | rejeté |
| 491 | uv_gank 0.789 → 0.855, ev_drew 0.478 → 0.398, st_might 0.554 → 0.555 | 50.5 % sur 200 | rejeté |
| 492 | uv_champ 1.161 → 2.121, ev_might 0.63 → 0.969 | 51.6 % sur 400 | rejeté |
| 493 | marginLethal 2.714 → 3.23, st_might 0.554 → 0.865 | 51.6 % sur 400 | rejeté |
| 494 | ev_ctrl 1.532 → 1.712 | 49.0 % sur 200 | rejeté |
| 495 | st_near 1.385 → 1.212 | 49.5 % sur 200 | rejeté |
| 496 | uv_kw 0.707 → 0.523, ev_units 0.287 → 0.168, marginLethal 2.714 → 2.617 | 48.5 % sur 200 | rejeté |
| 497 | ev_units 0.287 → 0.24, st_might 0.554 → 0.681, ab 0.635 → 0.861 | 51.8 % sur 400 | rejeté |
| 498 | uv_ready 0.913 → 0.893, uv_champ 1.161 → 2.453 | 48.5 % sur 200 | rejeté |
| 499 | uv_tank 1 → 1.03, ev_might 0.63 → 0.473, ev_units 0.287 → 0.277 | 47.5 % sur 200 | rejeté |
| 500 | st_might 0.554 → 0.614, uv_gank 0.789 → 0.719 | 50.9 % sur 400 | rejeté |
| 501 | trap 0.272 → 0.256, marginLethal 2.714 → 2.259 | 52.6 % sur 600 | rejeté |
| 502 | st_hand 1.134 → 1.077, ev_drew 0.478 → 0.88 | 48.8 % sur 400 | rejeté |
| 503 | margin 1.5 → 1.679, st_might 0.554 → 0.448 | 47.5 % sur 200 | rejeté |
| 504 | uv_adv 1.793 → 1.86, play 1.547 → 1.597 | 50.5 % sur 400 | rejeté |
| 505 | st_ctrl 2.035 → 2.682, bv_gank 0.599 → 0.558, play 1.547 → 1.564 | 50.5 % sur 200 | rejeté |
| 506 | trap 0.272 → 0.163, ev_ctrl 1.532 → 1.234 | 48.5 % sur 200 | rejeté |
| 507 | st_runes 0.491 → 0.532, margin 1.5 → 2.278, st_hand 1.134 → 1.205 | 53.3 % sur 600 | rejeté |
| 508 | st_ctrl 2.035 → 1.6, st_hand 1.134 → 1.167 | 47.0 % sur 200 | rejeté |
| 509 | st_hand 1.134 → 1.93, ev_might 0.63 → 0.622 | 45.5 % sur 200 | rejeté |
| 510 | ev_might 0.63 → 0.359, ev_units 0.287 → 0.323 | 47.8 % sur 200 | rejeté |
| 511 | st_hand 1.134 → 1.236, uv_adv 1.793 → 1.519 | 50.0 % sur 200 | rejeté |
| 512 | ev_might 0.63 → 0.679 | 49.3 % sur 200 | rejeté |
| 513 | ev_ctrl 1.532 → 2.507, uv_adv 1.793 → 1.97 | 50.4 % sur 400 | rejeté |
| 514 | bv_gank 0.599 → 0.867, uv_tank 1 → 1.26 | 47.3 % sur 200 | rejeté |
| 515 | margin 1.5 → 1.21, uv_champ 1.161 → 1.301, ev_might 0.63 → 0.889 | 50.1 % sur 400 | rejeté |
| 516 | remPen 0.617 → 0.815, margin 1.5 → 1.766 | 48.8 % sur 400 | rejeté |
| 517 | st_might 0.554 → 0.581 | 48.5 % sur 400 | rejeté |
| 518 | uv_gank 0.789 → 0.818 | 45.0 % sur 200 | rejeté |
| 519 | ev_might 0.63 → 0.705 | 49.5 % sur 200 | rejeté |
| 520 | bv_gank 0.599 → 0.366, play 1.547 → 1.673, margin 1.5 → 1.258 | 52.0 % sur 400 | rejeté |
| 521 | ev_might 0.63 → 0.446 | 48.3 % sur 200 | rejeté |
| 522 | st_hand 1.134 → 1.971, st_runes 0.491 → 0.465, ev_units 0.287 → 0.289 | 48.0 % sur 200 | rejeté |
| 523 | st_might 0.554 → 0.553 | 51.8 % sur 400 | rejeté |
| 524 | play 1.547 → 2.288 | 52.9 % sur 400 | rejeté |
| 525 | st_near 1.385 → 1.383, ev_ctrl 1.532 → 1.112 | 53.1 % sur 600 | rejeté |
| 526 | ab 0.635 → 0.425 | 46.8 % sur 200 | rejeté |
| 527 | st_ctrl 2.035 → 2.374, marginLethal 2.714 → 3.399, st_near 1.385 → 3.163 | 49.8 % sur 200 | rejeté |
| 528 | ev_might 0.63 → 0.704, bv_gank 0.599 → 0.362, ev_ctrl 1.532 → 1.245 | 51.0 % sur 400 | rejeté |
| 529 | uv_champ 1.161 → 0.974, ev_might 0.63 → 0.469, st_might 0.554 → 0.364 | 45.8 % sur 200 | rejeté |
| 530 | ev_units 0.287 → 0.299, st_might 0.554 → 0.423, ev_might 0.63 → 0.717 | 49.5 % sur 200 | rejeté |
| 531 | ev_drew 0.478 → 0.327, uv_gank 0.789 → 0.603, play 1.547 → 3.658 | 46.3 % sur 200 | rejeté |
| 532 | uv_kw 0.707 → 0.595, st_hand 1.134 → 2.08 | 47.0 % sur 200 | rejeté |
| 533 | trap 0.272 → 0.188 | 49.0 % sur 200 | rejeté |
| 534 | st_hand 1.134 → 0.905 | 51.0 % sur 400 | rejeté |
| 535 | ab 0.635 → 0.667, uv_kw 0.707 → 0.587, uv_champ 1.161 → 1.36 | 55.4 % sur 600 | **adopté** |
| 536 | marginLethal 2.714 → 4.089, play 1.547 → 1.948, ab 0.667 → 0.908 | 49.5 % sur 400 | rejeté |
| 537 | marginLethal 2.714 → 2.222, ev_ctrl 1.532 → 1.032 | 45.0 % sur 200 | rejeté |
| 538 | ev_might 0.63 → 0.624, ev_units 0.287 → 0.268 | 51.1 % sur 400 | rejeté |
| 539 | uv_champ 1.36 → 1.105, ev_might 0.63 → 0.679 | 48.8 % sur 200 | rejeté |
| 540 | st_ctrl 2.035 → 1.903, uv_adv 1.793 → 2.126 | 49.5 % sur 200 | rejeté |
| 541 | st_near 1.385 → 1.353, uv_gank 0.789 → 0.727 | 48.0 % sur 200 | rejeté |
| 542 | uv_ready 0.913 → 1.133, trap 0.272 → 0.221 | 50.1 % sur 400 | rejeté |
| 543 | ev_might 0.63 → 0.639, uv_adv 1.793 → 1.457, uv_champ 1.36 → 1.134 | 47.0 % sur 200 | rejeté |
| 544 | ab 0.667 → 0.681, marginLethal 2.714 → 2.374, bv_gank 0.599 → 0.758 | 52.1 % sur 400 | rejeté |
| 545 | marginLethal 2.714 → 2.043, ev_ctrl 1.532 → 1.063, trap 0.272 → 0.42 | 51.5 % sur 400 | rejeté |
| 546 | trap 0.272 → 0.238 | 48.0 % sur 200 | rejeté |
| 547 | ev_might 0.63 → 0.655, bv_gank 0.599 → 0.855, trap 0.272 → 0.22 | 51.3 % sur 400 | rejeté |
| 548 | st_runes 0.491 → 0.346 | 50.6 % sur 400 | rejeté |
| 549 | uv_gank 0.789 → 0.654, ev_ctrl 1.532 → 1.63, play 1.547 → 1.541 | 52.9 % sur 600 | rejeté |
| 550 | ev_drew 0.478 → 0.912 | 49.5 % sur 200 | rejeté |
| 551 | ev_ctrl 1.532 → 2.071 | 48.8 % sur 200 | rejeté |
| 552 | ev_drew 0.478 → 0.553 | 51.8 % sur 600 | rejeté |
| 553 | st_hand 1.134 → 1.164, st_near 1.385 → 1.209 | 52.4 % sur 400 | rejeté |
| 554 | marginLethal 2.714 → 2.652, ev_units 0.287 → 0.367, uv_ready 0.913 → 0.822 | 50.0 % sur 200 | rejeté |
| 555 | st_hand 1.134 → 1.378, ab 0.667 → 0.655, remPen 0.617 → 0.457 | 44.3 % sur 200 | rejeté |
| 556 | marginLethal 2.714 → 2.132, ev_drew 0.478 → 0.534 | 52.9 % sur 400 | rejeté |
| 557 | ev_units 0.287 → 0.297 | 48.5 % sur 200 | rejeté |
| 558 | st_hand 1.134 → 1.163, margin 1.5 → 0.96 | 51.8 % sur 400 | rejeté |
| 559 | uv_tank 1 → 0.658, st_ctrl 2.035 → 1.134 | 44.8 % sur 200 | rejeté |
| 560 | st_hand 1.134 → 1.546, ev_drew 0.478 → 0.281, margin 1.5 → 1.176 | 50.3 % sur 400 | rejeté |
| 561 | st_near 1.385 → 0.698 | 41.0 % sur 200 | rejeté |
| 562 | margin 1.5 → 1.088, ev_units 0.287 → 0.244, ab 0.667 → 0.793 | 52.6 % sur 400 | rejeté |
| 563 | st_ctrl 2.035 → 2.346 | 46.3 % sur 200 | rejeté |
| 564 | trap 0.272 → 0.317, uv_adv 1.793 → 1.671 | 48.5 % sur 400 | rejeté |
| 565 | ev_might 0.63 → 0.488, uv_champ 1.36 → 1.832 | 48.8 % sur 200 | rejeté |
| 566 | st_might 0.554 → 0.37, uv_gank 0.789 → 0.711 | 52.6 % sur 400 | rejeté |
| 567 | st_near 1.385 → 0.871 | 50.5 % sur 200 | rejeté |
| 568 | ev_units 0.287 → 0.344, margin 1.5 → 1.402, ev_ctrl 1.532 → 1.234 | 48.0 % sur 200 | rejeté |
| 569 | ev_units 0.287 → 0.171 | 51.5 % sur 400 | rejeté |
| 570 | st_hand 1.134 → 1.514, ev_might 0.63 → 0.567 | 50.8 % sur 200 | rejeté |
| 571 | st_ctrl 2.035 → 2.073, uv_tank 1 → 0.97 | 51.4 % sur 400 | rejeté |
| 572 | uv_tank 1 → 0.958 | 51.7 % sur 600 | rejeté |
| 573 | uv_tank 1 → 0.777, st_ctrl 2.035 → 2.042, st_near 1.385 → 1.945 | 45.3 % sur 200 | rejeté |
| 574 | st_ctrl 2.035 → 2.017 | 47.8 % sur 200 | rejeté |
| 575 | ev_drew 0.478 → 0.5 | 50.3 % sur 400 | rejeté |
| 576 | ev_might 0.63 → 0.519, uv_kw 0.587 → 0.42 | 49.0 % sur 200 | rejeté |
| 577 | uv_champ 1.36 → 1.031, st_might 0.554 → 0.489 | 49.3 % sur 400 | rejeté |
| 578 | st_near 1.385 → 1.595, st_ctrl 2.035 → 1.317, remPen 0.617 → 1.088 | 52.6 % sur 400 | rejeté |
| 579 | ev_drew 0.478 → 0.486 | 48.5 % sur 200 | rejeté |
| 580 | st_might 0.554 → 0.42, margin 1.5 → 1.837, ev_units 0.287 → 0.289 | 53.0 % sur 600 | rejeté |
| 581 | st_near 1.385 → 1.408 | 44.8 % sur 200 | rejeté |
| 582 | st_ctrl 2.035 → 3.583, trap 0.272 → 0.33 | 49.8 % sur 200 | rejeté |
| 583 | bv_gank 0.599 → 0.64, st_runes 0.491 → 0.529, uv_adv 1.793 → 2.098 | 50.3 % sur 200 | rejeté |
| 584 | ev_drew 0.478 → 0.377, uv_champ 1.36 → 0.672 | 48.3 % sur 200 | rejeté |
| 585 | ev_might 0.63 → 0.758, uv_kw 0.587 → 0.56, st_hand 1.134 → 1.62 | 52.6 % sur 400 | rejeté |
| 586 | ev_might 0.63 → 1.308 | 48.5 % sur 200 | rejeté |
| 587 | uv_champ 1.36 → 1.173, ev_might 0.63 → 0.445, ab 0.667 → 0.783 | 50.4 % sur 400 | rejeté |
| 588 | ev_might 0.63 → 0.659 | 47.8 % sur 200 | rejeté |
| 589 | marginLethal 2.714 → 3.791 | 51.6 % sur 400 | rejeté |
| 590 | st_runes 0.491 → 0.694 | 48.8 % sur 200 | rejeté |
| 591 | ab 0.667 → 1.043 | 47.8 % sur 200 | rejeté |
| 592 | margin 1.5 → 1.492 | 50.5 % sur 400 | rejeté |
| 593 | uv_champ 1.36 → 0.927 | 47.5 % sur 200 | rejeté |
| 594 | ev_might 0.63 → 1.382, st_near 1.385 → 1.5 | 50.8 % sur 200 | rejeté |
| 595 | ev_might 0.63 → 0.606 | 49.3 % sur 200 | rejeté |
| 596 | ab 0.667 → 0.542, marginLethal 2.714 → 3.802, ev_ctrl 1.532 → 1.471 | 47.5 % sur 200 | rejeté |
| 597 | st_ctrl 2.035 → 1.94 | 48.5 % sur 200 | rejeté |
| 598 | ev_might 0.63 → 0.597, margin 1.5 → 2.053, ev_units 0.287 → 0.393 | 45.5 % sur 200 | rejeté |
| 599 | st_hand 1.134 → 0.939, ev_ctrl 1.532 → 2.292 | 50.5 % sur 400 | rejeté |
| 600 | play 1.547 → 1.911, st_ctrl 2.035 → 3.623, ev_drew 0.478 → 0.322 | 49.0 % sur 200 | rejeté |
| 601 | ev_ctrl 1.532 → 2.542 | 47.0 % sur 200 | rejeté |
| 602 | play 1.547 → 2.421, trap 0.272 → 0.24 | 49.3 % sur 200 | rejeté |
| 603 | marginLethal 2.714 → 2.989, uv_adv 1.793 → 1.466 | 49.3 % sur 200 | rejeté |
| 604 | ev_ctrl 1.532 → 1.502, bv_gank 0.599 → 0.634, st_hand 1.134 → 1.04 | 48.3 % sur 200 | rejeté |
| 605 | st_near 1.385 → 1.519 | 50.0 % sur 200 | rejeté |
| 606 | marginLethal 2.714 → 4.884, st_ctrl 2.035 → 1.841, ev_drew 0.478 → 0.568 | 52.0 % sur 400 | rejeté |
| 607 | ab 0.667 → 0.712, ev_ctrl 1.532 → 1.337, st_near 1.385 → 2.088 | 52.3 % sur 600 | rejeté |
| 608 | uv_ready 0.913 → 0.382, ab 0.667 → 0.493, trap 0.272 → 0.305 | 50.5 % sur 200 | rejeté |
| 609 | ev_ctrl 1.532 → 2.389, margin 1.5 → 1.495, st_hand 1.134 → 1.373 | 46.5 % sur 200 | rejeté |
| 610 | marginLethal 2.714 → 2.989, uv_adv 1.793 → 2.785, ab 0.667 → 0.81 | 46.8 % sur 200 | rejeté |
| 611 | uv_ready 0.913 → 1.117 | 47.3 % sur 200 | rejeté |
| 612 | st_hand 1.134 → 1.248 | 52.3 % sur 600 | rejeté |
| 613 | ab 0.667 → 0.688, st_hand 1.134 → 1.295 | 50.5 % sur 400 | rejeté |
| 614 | ev_drew 0.478 → 0.333, uv_champ 1.36 → 2.439, remPen 0.617 → 0.831 | 47.0 % sur 200 | rejeté |
| 615 | ev_drew 0.478 → 0.349, margin 1.5 → 1.58 | 47.0 % sur 200 | rejeté |
| 616 | remPen 0.617 → 0.561, uv_ready 0.913 → 1.045 | 48.5 % sur 200 | rejeté |
| 617 | ev_might 0.63 → 0.634, uv_champ 1.36 → 1.695 | 49.5 % sur 200 | rejeté |
| 618 | ab 0.667 → 1.131 | 48.0 % sur 200 | rejeté |
| 619 | st_might 0.554 → 0.331, bv_gank 0.599 → 0.615 | 49.0 % sur 200 | rejeté |
| 620 | uv_tank 1 → 1.195, uv_adv 1.793 → 1.785, trap 0.272 → 0.439 | 50.3 % sur 400 | rejeté |
| 621 | uv_ready 0.913 → 1.114, uv_champ 1.36 → 1.983, uv_kw 0.587 → 0.575 | 50.5 % sur 200 | rejeté |
| 622 | ev_ctrl 1.532 → 1.911, st_ctrl 2.035 → 2.099 | 50.1 % sur 400 | rejeté |
| 623 | margin 1.5 → 1.402, ev_drew 0.478 → 0.284 | 50.7 % sur 600 | rejeté |
| 624 | ev_units 0.287 → 0.185, uv_kw 0.587 → 0.848, ev_might 0.63 → 0.591 | 50.8 % sur 200 | rejeté |
| 625 | uv_ready 0.913 → 0.926 | 44.3 % sur 200 | rejeté |
| 626 | trap 0.272 → 0.154 | 50.5 % sur 400 | rejeté |
| 627 | st_ctrl 2.035 → 3.352, ev_drew 0.478 → 0.355, uv_adv 1.793 → 1.589 | 46.8 % sur 200 | rejeté |
| 628 | uv_champ 1.36 → 1.784, uv_ready 0.913 → 1.086 | 50.8 % sur 400 | rejeté |
| 629 | trap 0.272 → 0.241, ev_might 0.63 → 0.759, st_near 1.385 → 2.196 | 48.5 % sur 200 | rejeté |
| 630 | uv_adv 1.793 → 1.563, trap 0.272 → 0.311, uv_gank 0.789 → 0.596 | 44.0 % sur 200 | rejeté |
| 631 | uv_adv 1.793 → 1.418, trap 0.272 → 0.398 | 49.5 % sur 200 | rejeté |
| 632 | uv_champ 1.36 → 1.601, ev_might 0.63 → 0.672 | 50.1 % sur 400 | rejeté |
| 633 | margin 1.5 → 1.592, remPen 0.617 → 0.604 | 50.8 % sur 400 | rejeté |
| 634 | uv_kw 0.587 → 0.426, st_ctrl 2.035 → 1.667, st_might 0.554 → 1.142 | 52.0 % sur 400 | rejeté |
| 635 | marginLethal 2.714 → 2.179, st_runes 0.491 → 0.47, trap 0.272 → 0.23 | 49.8 % sur 400 | rejeté |
| 636 | st_might 0.554 → 0.93, st_ctrl 2.035 → 1.861, uv_gank 0.789 → 0.615 | 48.5 % sur 200 | rejeté |
| 637 | st_ctrl 2.035 → 3.264, ab 0.667 → 0.562 | 49.8 % sur 200 | rejeté |
| 638 | st_hand 1.134 → 0.971, st_runes 0.491 → 0.42, ev_ctrl 1.532 → 1.205 | 49.3 % sur 200 | rejeté |
| 639 | ev_might 0.63 → 0.907, uv_adv 1.793 → 1.925 | 50.1 % sur 400 | rejeté |
| 640 | st_might 0.554 → 0.527 | 48.3 % sur 200 | rejeté |
| 641 | ev_ctrl 1.532 → 1.428, ev_units 0.287 → 0.307, bv_gank 0.599 → 0.552 | 46.5 % sur 200 | rejeté |
| 642 | bv_gank 0.599 → 0.473 | 48.0 % sur 200 | rejeté |
| 643 | uv_ready 0.913 → 0.702, st_near 1.385 → 1.17 | 48.0 % sur 200 | rejeté |
| 644 | uv_kw 0.587 → 0.785, uv_adv 1.793 → 1.756 | 47.5 % sur 200 | rejeté |
| 645 | uv_adv 1.793 → 1.928 | 48.3 % sur 200 | rejeté |
| 646 | st_hand 1.134 → 0.898, ev_drew 0.478 → 0.448, ev_ctrl 1.532 → 2.771 | 47.0 % sur 200 | rejeté |
| 647 | ev_ctrl 1.532 → 2.081 | 42.0 % sur 200 | rejeté |
| 648 | ab 0.667 → 1.065, remPen 0.617 → 0.819, st_near 1.385 → 1.255 | 49.8 % sur 200 | rejeté |
| 649 | st_hand 1.134 → 1.165 | 48.4 % sur 400 | rejeté |
| 650 | st_might 0.554 → 0.416, uv_champ 1.36 → 0.827 | 50.5 % sur 200 | rejeté |
| 651 | margin 1.5 → 1.083 | 50.6 % sur 400 | rejeté |
| 652 | trap 0.272 → 0.245, marginLethal 2.714 → 2.427, play 1.547 → 1.193 | 51.0 % sur 400 | rejeté |
| 653 | ev_drew 0.478 → 0.324 | 49.0 % sur 400 | rejeté |
| 654 | st_ctrl 2.035 → 1.888, uv_ready 0.913 → 0.865 | 47.5 % sur 200 | rejeté |
| 655 | st_runes 0.491 → 0.368 | 49.5 % sur 200 | rejeté |
| 656 | bv_gank 0.599 → 0.439 | 48.3 % sur 200 | rejeté |
| 657 | bv_gank 0.599 → 0.699, uv_adv 1.793 → 1.233 | 47.3 % sur 200 | rejeté |
| 658 | uv_adv 1.793 → 1.764, ev_drew 0.478 → 0.598 | 48.8 % sur 400 | rejeté |
| 659 | st_near 1.385 → 1.467 | 53.1 % sur 600 | rejeté |
| 660 | bv_gank 0.599 → 0.588, ev_might 0.63 → 0.586 | 48.3 % sur 200 | rejeté |
| 661 | margin 1.5 → 2.257, uv_gank 0.789 → 0.833 | 50.6 % sur 400 | rejeté |
| 662 | remPen 0.617 → 0.566, ev_drew 0.478 → 0.585, ev_ctrl 1.532 → 0.832 | 49.3 % sur 200 | rejeté |
| 663 | marginLethal 2.714 → 2.511 | 46.0 % sur 200 | rejeté |

## Changements adoptés (40 derniers)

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

# Réglage de l’IA par auto-apprentissage — Adversaire confirmé (profil `hard`)

Dernière session : 2026-12-11 20:57 UTC · 1181 essais · 7 adoptés · 346600 parties · 300 min max · 4 processus.
Total depuis le début : 668000 parties.
Poids appris contre poids de départ : **44.9 %** de victoires sur 400 parties.

## Poids actuels (différents des valeurs de départ)

| Poids | Départ | Actuel |
|---|---|---|
| ev_might | 0.6 | 0.63 |
| ev_units | 0.3 | 0.287 |
| ev_ctrl | 1.5 | 1.597 |
| ev_drew | 0.8 | 0.627 |
| st_near | 2 | 1.385 |
| st_ctrl | 2.5 | 2.033 |
| st_might | 0.6 | 0.612 |
| st_hand | 0.8 | 0.966 |
| st_runes | 0.3 | 0.491 |
| uv_gank | 0.5 | 0.789 |
| bv_gank | 0.6 | 0.715 |
| uv_champ | 1 | 1.161 |
| uv_ready | 0.8 | 0.913 |
| marginLethal | 2.5 | 2.714 |
| remPen | 0.6 | 0.617 |
| play | 1.2 | 1.547 |
| trap | 0.5 | 0.26 |

## Qualité de jeu des poids actuels (toutes les parties de la session)

- Actions refusées par le moteur : 3164742 (9.13 par partie)
- Parties bloquées : 0
- Erreurs : 0

Cartes gardées en main en fin de tour alors qu’elles étaient payables (hors [Reaction]) — à vérifier à la main :

| Carte | Fins de tour payable en main | Fins de tour en main |
|---|---|---|
| Seal of Focus | 1742 | 2081 |
| Seal of Strength | 2428 | 3017 |
| Twilight Shroud | 33804 | 52280 |
| Charm | 70609 | 112932 |
| Bellows Breath | 64067 | 109366 |
| Seal of Rage | 2533 | 4356 |
| Steel Paws | 3202 | 6170 |
| Cleave | 17468 | 34526 |
| Temptation | 953 | 1935 |
| Blood Rush | 6466 | 13260 |
| Lightning Rush | 5095 | 10474 |
| Factory Recall | 7761 | 16112 |
| Punch First | 94812 | 210338 |
| Consuming Curse | 2153 | 4877 |
| Seal of Unity | 761 | 1728 |
| Showstopper, Sett | 4460 | 10217 |
| Ride the Wind | 21022 | 48930 |
| Vault Breaker | 5291 | 12390 |
| Acceptable Losses | 2516 | 5938 |
| Hextech Ray | 10286 | 25170 |

Ciblages suspects (un pump sur l’ennemi, un sort nuisible sur sa propre unité) — souvent un bug de l’IA :

| Carte : ciblage | Fois |
|---|---|
| Gust : hand sur ma propre unité (en combat) | 5182 |
| Gust : hand sur ma propre unité | 2633 |
| Blastcone Fae : might sur ma propre unité | 1643 |
| Fight or Flight : recall sur ma propre unité | 327 |
| War Scout : pump sur une unité ennemie | 287 |
| Solari Shieldbearer : stun sur ma propre unité | 233 |
| Fight or Flight : recall sur ma propre unité (en combat) | 220 |
| Piercing Light : dmg sur ma propre unité | 80 |
| Improvised Projectile : dmg sur ma propre unité | 52 |
| Rebuke : hand sur ma propre unité (en combat) | 27 |
| Wind and Ghosts : hand sur ma propre unité (en combat) | 7 |

## Essais de cette session

| # | Changement | Score du challenger | Résultat |
|---|---|---|---|
| 1 | ev_units 0.3 → 0.17, uv_champ 1 → 0.992 | 47.9 % sur 400 | rejeté |
| 2 | ev_drew 0.627 → 0.679, ev_might 0.446 → 0.56, trap 0.26 → 0.418 | 48.8 % sur 200 | rejeté |
| 3 | marginLethal 2.5 → 2.099 | 48.9 % sur 400 | rejeté |
| 4 | bv_gank 0.6 → 0.328, uv_champ 1 → 0.592 | 50.3 % sur 400 | rejeté |
| 5 | st_runes 0.491 → 0.459, uv_adv 1.5 → 1.222 | 45.5 % sur 200 | rejeté |
| 6 | st_hand 0.966 → 1.447, st_might 0.612 → 0.538, ab 0.5 → 0.728 | 51.5 % sur 400 | rejeté |
| 7 | uv_ready 0.947 → 0.868, ab 0.5 → 0.347 | 50.8 % sur 200 | rejeté |
| 8 | ev_ctrl 1.597 → 1.52, remPen 0.617 → 0.795 | 50.0 % sur 200 | rejeté |
| 9 | uv_champ 1 → 2.545, play 1.2 → 0.835, st_hand 0.966 → 1.118 | 51.1 % sur 400 | rejeté |
| 10 | margin 1.5 → 1.341, uv_ready 0.947 → 0.858 | 52.1 % sur 400 | rejeté |
| 11 | margin 1.5 → 1.411, uv_adv 1.5 → 1.399, play 1.2 → 1.154 | 49.5 % sur 200 | rejeté |
| 12 | st_ctrl 2.326 → 4.181 | 50.4 % sur 400 | rejeté |
| 13 | st_hand 0.966 → 0.908 | 52.3 % sur 400 | rejeté |
| 14 | ev_drew 0.627 → 0.527, uv_champ 1 → 1.627 | 52.0 % sur 400 | rejeté |
| 15 | uv_tank 1 → 0.928 | 48.0 % sur 200 | rejeté |
| 16 | ev_drew 0.627 → 0.636, st_hand 0.966 → 0.581, uv_gank 0.696 → 0.988 | 49.5 % sur 200 | rejeté |
| 17 | uv_tank 1 → 1.294, ab 0.5 → 0.341 | 50.1 % sur 400 | rejeté |
| 18 | st_runes 0.491 → 0.47, uv_kw 1.2 → 1.089, uv_tank 1 → 0.77 | 44.3 % sur 200 | rejeté |
| 19 | ev_drew 0.627 → 1.089, st_hand 0.966 → 1.434 | 48.0 % sur 200 | rejeté |
| 20 | ev_ctrl 1.597 → 1.417, uv_ready 0.947 → 0.65 | 52.1 % sur 400 | rejeté |
| 21 | bv_gank 0.6 → 0.736 | 50.3 % sur 200 | rejeté |
| 22 | ev_drew 0.627 → 0.722, ev_ctrl 1.597 → 1.808 | 49.5 % sur 200 | rejeté |
| 23 | st_might 0.612 → 0.291, st_hand 0.966 → 0.788, marginLethal 2.5 → 2.173 | 49.8 % sur 200 | rejeté |
| 24 | ev_might 0.446 → 0.626 | 54.6 % sur 600 | **adopté** |
| 25 | st_hand 0.966 → 1.347, ev_drew 0.627 → 0.503, uv_gank 0.696 → 0.743 | 50.5 % sur 200 | rejeté |
| 26 | uv_kw 1.2 → 1.055 | 49.5 % sur 200 | rejeté |
| 27 | st_hand 0.966 → 1.011, ab 0.5 → 0.62 | 49.5 % sur 200 | rejeté |
| 28 | bv_gank 0.6 → 0.477 | 42.3 % sur 200 | rejeté |
| 29 | st_hand 0.966 → 0.783, st_ctrl 2.326 → 2.255, trap 0.26 → 0.257 | 43.0 % sur 200 | rejeté |
| 30 | ev_might 0.626 → 0.861 | 50.0 % sur 400 | rejeté |
| 31 | st_hand 0.966 → 0.717, uv_tank 1 → 1.474, uv_kw 1.2 → 0.746 | 51.8 % sur 400 | rejeté |
| 32 | st_might 0.612 → 0.505, st_runes 0.491 → 0.393, uv_adv 1.5 → 0.997 | 50.0 % sur 200 | rejeté |
| 33 | ev_might 0.626 → 0.805 | 50.5 % sur 400 | rejeté |
| 34 | ab 0.5 → 0.617 | 52.6 % sur 400 | rejeté |
| 35 | play 1.2 → 1.482, uv_champ 1 → 0.992, ev_ctrl 1.597 → 2.345 | 52.2 % sur 600 | rejeté |
| 36 | uv_ready 0.947 → 0.935 | 50.5 % sur 200 | rejeté |
| 37 | ev_might 0.626 → 0.45, st_hand 0.966 → 1.21 | 46.5 % sur 200 | rejeté |
| 38 | uv_adv 1.5 → 2.171 | 52.3 % sur 600 | rejeté |
| 39 | st_runes 0.491 → 0.407, st_ctrl 2.326 → 1.579, uv_ready 0.947 → 1.073 | 48.5 % sur 200 | rejeté |
| 40 | play 1.2 → 0.788 | 53.9 % sur 600 | rejeté |
| 41 | ev_units 0.3 → 0.433, st_hand 0.966 → 0.904 | 51.5 % sur 400 | rejeté |
| 42 | st_near 2.066 → 2.586 | 52.8 % sur 400 | rejeté |
| 43 | st_near 2.066 → 1.203, st_hand 0.966 → 1.007 | 50.3 % sur 200 | rejeté |
| 44 | ev_drew 0.627 → 0.565, remPen 0.617 → 0.547, ev_units 0.3 → 0.293 | 50.6 % sur 400 | rejeté |
| 45 | ev_might 0.626 → 0.366, st_ctrl 2.326 → 2.186, trap 0.26 → 0.212 | 49.8 % sur 200 | rejeté |
| 46 | ev_drew 0.627 → 0.665 | 45.5 % sur 200 | rejeté |
| 47 | uv_champ 1 → 1.632 | 51.0 % sur 400 | rejeté |
| 48 | play 1.2 → 1.186, uv_adv 1.5 → 1.587 | 43.8 % sur 200 | rejeté |
| 49 | uv_champ 1 → 0.687 | 50.6 % sur 400 | rejeté |
| 50 | uv_tank 1 → 0.884, st_near 2.066 → 1.942 | 48.5 % sur 200 | rejeté |
| 51 | remPen 0.617 → 0.499 | 50.1 % sur 400 | rejeté |
| 52 | bv_gank 0.6 → 0.654 | 52.9 % sur 400 | rejeté |
| 53 | uv_tank 1 → 0.927, st_might 0.612 → 0.828, ev_units 0.3 → 0.252 | 48.0 % sur 200 | rejeté |
| 54 | ev_might 0.626 → 0.831 | 48.8 % sur 200 | rejeté |
| 55 | uv_adv 1.5 → 1.445, ab 0.5 → 0.475, ev_ctrl 1.597 → 1.387 | 52.6 % sur 400 | rejeté |
| 56 | st_ctrl 2.326 → 2.027 | 49.5 % sur 400 | rejeté |
| 57 | uv_tank 1 → 0.899, ev_drew 0.627 → 0.788, uv_adv 1.5 → 1.769 | 51.1 % sur 400 | rejeté |
| 58 | ev_ctrl 1.597 → 1.477 | 49.0 % sur 200 | rejeté |
| 59 | uv_gank 0.696 → 0.621, st_might 0.612 → 0.431, ab 0.5 → 0.683 | 50.5 % sur 200 | rejeté |
| 60 | uv_ready 0.947 → 1.172 | 50.0 % sur 200 | rejeté |
| 61 | st_hand 0.966 → 0.837 | 47.0 % sur 200 | rejeté |
| 62 | play 1.2 → 1.159, uv_gank 0.696 → 0.571 | 48.1 % sur 400 | rejeté |
| 63 | uv_tank 1 → 0.874 | 54.1 % sur 600 | rejeté |
| 64 | uv_ready 0.947 → 1.369, marginLethal 2.5 → 2.164 | 52.0 % sur 600 | rejeté |
| 65 | uv_kw 1.2 → 1.317 | 52.7 % sur 600 | rejeté |
| 66 | st_ctrl 2.326 → 1.861, st_hand 0.966 → 1.4, st_might 0.612 → 0.847 | 48.5 % sur 200 | rejeté |
| 67 | uv_adv 1.5 → 1.673 | 48.5 % sur 200 | rejeté |
| 68 | margin 1.5 → 2.126, trap 0.26 → 0.355 | 50.3 % sur 400 | rejeté |
| 69 | ev_might 0.626 → 0.932, uv_tank 1 → 0.799, uv_gank 0.696 → 1.172 | 49.0 % sur 200 | rejeté |
| 70 | uv_gank 0.696 → 0.797, uv_kw 1.2 → 0.789, trap 0.26 → 0.198 | 50.3 % sur 400 | rejeté |
| 71 | ev_drew 0.627 → 0.31, uv_tank 1 → 1.162, uv_gank 0.696 → 0.686 | 50.5 % sur 200 | rejeté |
| 72 | uv_kw 1.2 → 1.106 | 48.8 % sur 200 | rejeté |
| 73 | remPen 0.617 → 0.629 | 49.6 % sur 400 | rejeté |
| 74 | st_near 2.066 → 3.04, ab 0.5 → 0.379 | 52.0 % sur 400 | rejeté |
| 75 | marginLethal 2.5 → 2.632, uv_champ 1 → 1.159, st_might 0.612 → 0.469 | 49.3 % sur 200 | rejeté |
| 76 | uv_champ 1 → 0.797, uv_tank 1 → 0.706 | 49.5 % sur 200 | rejeté |
| 77 | trap 0.26 → 0.363, uv_ready 0.947 → 1.578 | 47.4 % sur 400 | rejeté |
| 78 | uv_tank 1 → 1.266 | 51.5 % sur 400 | rejeté |
| 79 | st_might 0.612 → 0.352, uv_adv 1.5 → 1.386 | 50.5 % sur 200 | rejeté |
| 80 | uv_champ 1 → 0.633 | 48.8 % sur 200 | rejeté |
| 81 | uv_champ 1 → 1.228, st_might 0.612 → 0.603 | 48.5 % sur 200 | rejeté |
| 82 | st_hand 0.966 → 1.282, uv_tank 1 → 0.975 | 47.8 % sur 200 | rejeté |
| 83 | ev_drew 0.627 → 0.787, uv_adv 1.5 → 0.912 | 50.5 % sur 200 | rejeté |
| 84 | ev_drew 0.627 → 0.613, ev_might 0.626 → 0.318, st_hand 0.966 → 0.967 | 51.3 % sur 600 | rejeté |
| 85 | margin 1.5 → 2.458 | 45.8 % sur 200 | rejeté |
| 86 | st_might 0.612 → 0.373 | 50.8 % sur 200 | rejeté |
| 87 | ev_ctrl 1.597 → 1.211, marginLethal 2.5 → 1.981, ev_units 0.3 → 0.291 | 50.4 % sur 400 | rejeté |
| 88 | uv_gank 0.696 → 0.846, st_ctrl 2.326 → 1.372, st_hand 0.966 → 0.623 | 49.5 % sur 200 | rejeté |
| 89 | uv_adv 1.5 → 1.509, ev_might 0.626 → 0.503 | 46.8 % sur 200 | rejeté |
| 90 | uv_kw 1.2 → 1.258, play 1.2 → 2.488, st_near 2.066 → 3.651 | 51.3 % sur 400 | rejeté |
| 91 | bv_gank 0.6 → 0.53, ev_might 0.626 → 0.712 | 51.8 % sur 400 | rejeté |
| 92 | ev_units 0.3 → 0.248, ev_drew 0.627 → 0.65 | 52.0 % sur 400 | rejeté |
| 93 | st_might 0.612 → 0.329, st_near 2.066 → 1.932 | 50.3 % sur 400 | rejeté |
| 94 | trap 0.26 → 0.288, uv_adv 1.5 → 1.832 | 46.5 % sur 200 | rejeté |
| 95 | ev_might 0.626 → 0.508, st_ctrl 2.326 → 2.766, ev_units 0.3 → 0.3 | 49.5 % sur 200 | rejeté |
| 96 | uv_kw 1.2 → 1.321, ev_might 0.626 → 0.444 | 52.6 % sur 400 | rejeté |
| 97 | st_ctrl 2.326 → 2.491 | 52.4 % sur 600 | rejeté |
| 98 | st_ctrl 2.326 → 3.157, st_might 0.612 → 0.849, st_near 2.066 → 2.081 | 45.5 % sur 200 | rejeté |
| 99 | st_runes 0.491 → 0.584, ev_ctrl 1.597 → 1.734 | 47.8 % sur 400 | rejeté |
| 100 | st_hand 0.966 → 0.72 | 45.0 % sur 200 | rejeté |
| 101 | uv_tank 1 → 1.306, uv_gank 0.696 → 0.849, uv_ready 0.947 → 0.702 | 52.8 % sur 400 | rejeté |
| 102 | ev_drew 0.627 → 0.393, margin 1.5 → 1.875 | 52.9 % sur 400 | rejeté |
| 103 | margin 1.5 → 0.918, ev_might 0.626 → 0.689 | 49.8 % sur 200 | rejeté |
| 104 | ev_might 0.626 → 0.572, ev_drew 0.627 → 0.465 | 49.3 % sur 200 | rejeté |
| 105 | ev_might 0.626 → 0.59, ev_ctrl 1.597 → 2.434, st_might 0.612 → 0.685 | 50.5 % sur 200 | rejeté |
| 106 | st_hand 0.966 → 0.547, margin 1.5 → 0.866 | 40.3 % sur 200 | rejeté |
| 107 | marginLethal 2.5 → 1.25, margin 1.5 → 1.056 | 50.0 % sur 200 | rejeté |
| 108 | uv_kw 1.2 → 1.307, ev_might 0.626 → 0.716, uv_tank 1 → 0.799 | 47.0 % sur 200 | rejeté |
| 109 | st_hand 0.966 → 1.306, ev_might 0.626 → 0.613 | 50.0 % sur 200 | rejeté |
| 110 | trap 0.26 → 0.263 | 51.0 % sur 400 | rejeté |
| 111 | st_runes 0.491 → 0.402, st_might 0.612 → 0.642, st_hand 0.966 → 0.658 | 49.0 % sur 200 | rejeté |
| 112 | uv_champ 1 → 1.493 | 50.9 % sur 400 | rejeté |
| 113 | st_hand 0.966 → 1.113 | 50.0 % sur 200 | rejeté |
| 114 | ev_might 0.626 → 0.745, ab 0.5 → 0.313, play 1.2 → 0.614 | 48.0 % sur 200 | rejeté |
| 115 | st_near 2.066 → 1.623, st_runes 0.491 → 0.32, uv_adv 1.5 → 1.766 | 49.8 % sur 200 | rejeté |
| 116 | play 1.2 → 0.958 | 49.5 % sur 200 | rejeté |
| 117 | uv_tank 1 → 1.513 | 52.1 % sur 400 | rejeté |
| 118 | st_runes 0.491 → 0.805 | 49.3 % sur 200 | rejeté |
| 119 | uv_adv 1.5 → 1.644, ev_might 0.626 → 0.63 | 50.5 % sur 400 | rejeté |
| 120 | marginLethal 2.5 → 3.111 | 50.0 % sur 200 | rejeté |
| 121 | ev_units 0.3 → 0.333, ev_might 0.626 → 0.546, uv_kw 1.2 → 1.116 | 51.6 % sur 400 | rejeté |
| 122 | ev_units 0.3 → 0.288, bv_gank 0.6 → 0.498 | 49.3 % sur 200 | rejeté |
| 123 | uv_kw 1.2 → 1.213, uv_adv 1.5 → 1.503 | 52.4 % sur 400 | rejeté |
| 124 | ev_drew 0.627 → 0.44, uv_tank 1 → 0.993 | 51.6 % sur 400 | rejeté |
| 125 | st_runes 0.491 → 0.461, uv_ready 0.947 → 1.005 | 50.0 % sur 400 | rejeté |
| 126 | play 1.2 → 1.041, st_hand 0.966 → 1.843 | 50.0 % sur 200 | rejeté |
| 127 | uv_tank 1 → 1.146 | 51.6 % sur 600 | rejeté |
| 128 | uv_champ 1 → 1.118 | 50.5 % sur 200 | rejeté |
| 129 | st_ctrl 2.326 → 2.033 | 54.8 % sur 600 | **adopté** |
| 130 | st_runes 0.491 → 0.669, ev_drew 0.627 → 1.109, margin 1.5 → 0.904 | 48.8 % sur 200 | rejeté |
| 131 | ev_drew 0.627 → 0.572, st_hand 0.966 → 1.066 | 49.3 % sur 200 | rejeté |
| 132 | remPen 0.617 → 0.639, st_near 2.066 → 2.907, margin 1.5 → 2.3 | 51.3 % sur 400 | rejeté |
| 133 | st_near 2.066 → 3.183, ev_units 0.3 → 0.282 | 46.5 % sur 200 | rejeté |
| 134 | ev_ctrl 1.597 → 1.174 | 50.0 % sur 400 | rejeté |
| 135 | st_ctrl 2.033 → 1.293 | 49.0 % sur 200 | rejeté |
| 136 | uv_ready 0.947 → 1.293, margin 1.5 → 1.807 | 41.0 % sur 200 | rejeté |
| 137 | remPen 0.617 → 0.608 | 49.3 % sur 200 | rejeté |
| 138 | uv_gank 0.696 → 0.907, uv_ready 0.947 → 1.113, ev_might 0.626 → 0.653 | 50.3 % sur 200 | rejeté |
| 139 | st_ctrl 2.033 → 2.714, remPen 0.617 → 0.398 | 48.5 % sur 200 | rejeté |
| 140 | play 1.2 → 1.518, uv_adv 1.5 → 1.973, uv_tank 1 → 0.661 | 46.3 % sur 200 | rejeté |
| 141 | bv_gank 0.6 → 0.604, ev_units 0.3 → 0.401 | 51.4 % sur 400 | rejeté |
| 142 | uv_kw 1.2 → 1.063 | 49.0 % sur 200 | rejeté |
| 143 | bv_gank 0.6 → 0.6, trap 0.26 → 0.385 | 49.8 % sur 400 | rejeté |
| 144 | remPen 0.617 → 0.998 | 51.5 % sur 400 | rejeté |
| 145 | uv_adv 1.5 → 1.573 | 47.8 % sur 200 | rejeté |
| 146 | st_hand 0.966 → 0.801 | 50.0 % sur 200 | rejeté |
| 147 | st_near 2.066 → 2.579, ev_might 0.626 → 0.843, play 1.2 → 1.162 | 52.6 % sur 400 | rejeté |
| 148 | uv_champ 1 → 1.152 | 50.8 % sur 200 | rejeté |
| 149 | st_hand 0.966 → 0.931, remPen 0.617 → 0.471, uv_kw 1.2 → 2.414 | 48.5 % sur 200 | rejeté |
| 150 | uv_adv 1.5 → 1.612, ev_ctrl 1.597 → 2.014, st_runes 0.491 → 0.798 | 44.3 % sur 200 | rejeté |
| 151 | ev_ctrl 1.597 → 3.566, remPen 0.617 → 0.436, st_ctrl 2.033 → 2.255 | 51.9 % sur 400 | rejeté |
| 152 | play 1.2 → 0.782, ev_drew 0.627 → 0.448, st_might 0.612 → 0.487 | 44.3 % sur 200 | rejeté |
| 153 | st_hand 0.966 → 0.848 | 52.0 % sur 600 | rejeté |
| 154 | ev_drew 0.627 → 0.536 | 49.0 % sur 200 | rejeté |
| 155 | margin 1.5 → 1.324 | 46.0 % sur 200 | rejeté |
| 156 | bv_gank 0.6 → 0.805, margin 1.5 → 2.148, st_ctrl 2.033 → 2.809 | 50.9 % sur 600 | rejeté |
| 157 | ev_might 0.626 → 0.504, play 1.2 → 2.747, st_ctrl 2.033 → 1.893 | 52.9 % sur 400 | rejeté |
| 158 | uv_kw 1.2 → 1.144, uv_adv 1.5 → 1.306 | 44.0 % sur 200 | rejeté |
| 159 | uv_adv 1.5 → 1.664 | 47.5 % sur 200 | rejeté |
| 160 | st_hand 0.966 → 0.689, uv_ready 0.947 → 0.956, st_might 0.612 → 0.807 | 50.3 % sur 200 | rejeté |
| 161 | bv_gank 0.6 → 0.606 | 51.9 % sur 400 | rejeté |
| 162 | ev_units 0.3 → 0.288, st_near 2.066 → 1.835, remPen 0.617 → 0.517 | 46.8 % sur 200 | rejeté |
| 163 | uv_ready 0.947 → 1.761, ev_units 0.3 → 0.335, uv_kw 1.2 → 1.316 | 50.0 % sur 200 | rejeté |
| 164 | ev_might 0.626 → 0.518, st_might 0.612 → 0.938 | 48.8 % sur 400 | rejeté |
| 165 | trap 0.26 → 0.378 | 49.5 % sur 200 | rejeté |
| 166 | uv_ready 0.947 → 0.956 | 48.8 % sur 200 | rejeté |
| 167 | st_ctrl 2.033 → 1.669, remPen 0.617 → 0.57 | 44.8 % sur 200 | rejeté |
| 168 | trap 0.26 → 0.237, ev_ctrl 1.597 → 1.158 | 49.9 % sur 400 | rejeté |
| 169 | st_hand 0.966 → 1.721, ev_units 0.3 → 0.615, uv_ready 0.947 → 1.631 | 50.5 % sur 200 | rejeté |
| 170 | uv_kw 1.2 → 2.329, ev_might 0.626 → 0.315, ab 0.5 → 0.519 | 50.8 % sur 200 | rejeté |
| 171 | st_hand 0.966 → 1.502, remPen 0.617 → 0.3 | 52.4 % sur 400 | rejeté |
| 172 | ev_drew 0.627 → 0.555, st_near 2.066 → 2.029 | 49.5 % sur 200 | rejeté |
| 173 | uv_champ 1 → 1.302, bv_gank 0.6 → 0.645, ev_might 0.626 → 0.613 | 48.5 % sur 200 | rejeté |
| 174 | uv_kw 1.2 → 1.302, trap 0.26 → 0.281, st_near 2.066 → 3.678 | 51.3 % sur 400 | rejeté |
| 175 | st_hand 0.966 → 1.717, st_might 0.612 → 1.18 | 50.9 % sur 400 | rejeté |
| 176 | ev_drew 0.627 → 0.591, remPen 0.617 → 0.57, st_runes 0.491 → 0.546 | 50.5 % sur 200 | rejeté |
| 177 | bv_gank 0.6 → 0.527, st_runes 0.491 → 0.398 | 50.4 % sur 400 | rejeté |
| 178 | st_ctrl 2.033 → 2.399 | 48.3 % sur 200 | rejeté |
| 179 | ev_might 0.626 → 0.537, uv_adv 1.5 → 1.934 | 50.6 % sur 400 | rejeté |
| 180 | uv_tank 1 → 0.865, margin 1.5 → 1.751 | 48.0 % sur 200 | rejeté |
| 181 | st_might 0.612 → 0.584 | 48.5 % sur 400 | rejeté |
| 182 | uv_ready 0.947 → 2.241, st_near 2.066 → 1.322 | 48.0 % sur 200 | rejeté |
| 183 | margin 1.5 → 1.738, st_might 0.612 → 1.06 | 48.6 % sur 400 | rejeté |
| 184 | margin 1.5 → 0.921, ev_drew 0.627 → 0.728 | 52.2 % sur 600 | rejeté |
| 185 | st_might 0.612 → 0.768 | 48.3 % sur 200 | rejeté |
| 186 | bv_gank 0.6 → 0.88 | 49.4 % sur 400 | rejeté |
| 187 | marginLethal 2.5 → 1.755, st_hand 0.966 → 0.622, st_near 2.066 → 1.916 | 49.5 % sur 200 | rejeté |
| 188 | ev_units 0.3 → 0.336 | 54.1 % sur 600 | rejeté |
| 189 | remPen 0.617 → 0.644, uv_gank 0.696 → 0.715 | 52.4 % sur 600 | rejeté |
| 190 | remPen 0.617 → 0.322, st_near 2.066 → 1.979 | 51.6 % sur 400 | rejeté |
| 191 | st_near 2.066 → 2.532, st_might 0.612 → 0.638, st_runes 0.491 → 0.438 | 53.6 % sur 600 | rejeté |
| 192 | st_near 2.066 → 1.531 | 50.5 % sur 200 | rejeté |
| 193 | st_might 0.612 → 0.731 | 45.8 % sur 200 | rejeté |
| 194 | uv_adv 1.5 → 1.014 | 45.5 % sur 200 | rejeté |
| 195 | uv_champ 1 → 1.697, st_might 0.612 → 0.676, play 1.2 → 1.637 | 48.8 % sur 200 | rejeté |
| 196 | uv_adv 1.5 → 1.338 | 45.0 % sur 200 | rejeté |
| 197 | uv_gank 0.696 → 0.638, trap 0.26 → 0.353, uv_tank 1 → 1.401 | 49.0 % sur 200 | rejeté |
| 198 | ev_ctrl 1.597 → 1.673 | 50.3 % sur 400 | rejeté |
| 199 | ev_might 0.626 → 0.412, uv_gank 0.696 → 0.582 | 52.4 % sur 400 | rejeté |
| 200 | bv_gank 0.6 → 1.076, ev_might 0.626 → 0.599, st_ctrl 2.033 → 2.688 | 52.0 % sur 400 | rejeté |
| 201 | st_runes 0.491 → 0.482 | 50.5 % sur 400 | rejeté |
| 202 | margin 1.5 → 1.531, play 1.2 → 0.621, uv_tank 1 → 1.427 | 50.5 % sur 200 | rejeté |
| 203 | st_runes 0.491 → 0.305, uv_kw 1.2 → 1.294, uv_tank 1 → 0.953 | 48.0 % sur 200 | rejeté |
| 204 | margin 1.5 → 1.546, marginLethal 2.5 → 2.098, uv_ready 0.947 → 0.835 | 49.4 % sur 400 | rejeté |
| 205 | uv_tank 1 → 0.789 | 50.0 % sur 200 | rejeté |
| 206 | st_near 2.066 → 1.378 | 52.4 % sur 400 | rejeté |
| 207 | uv_champ 1 → 1.634, uv_kw 1.2 → 0.782, ab 0.5 → 0.525 | 49.8 % sur 200 | rejeté |
| 208 | ev_might 0.626 → 0.833 | 48.8 % sur 200 | rejeté |
| 209 | trap 0.26 → 0.246, ab 0.5 → 0.451, ev_drew 0.627 → 0.691 | 50.0 % sur 400 | rejeté |
| 210 | st_near 2.066 → 1.432, bv_gank 0.6 → 0.674, remPen 0.617 → 0.57 | 52.0 % sur 400 | rejeté |
| 211 | bv_gank 0.6 → 0.581, remPen 0.617 → 0.737 | 52.5 % sur 400 | rejeté |
| 212 | uv_kw 1.2 → 1.812 | 49.0 % sur 200 | rejeté |
| 213 | ev_ctrl 1.597 → 1.365, play 1.2 → 1.751, st_might 0.612 → 0.535 | 50.5 % sur 200 | rejeté |
| 214 | ev_drew 0.627 → 0.384, st_runes 0.491 → 0.516, uv_ready 0.947 → 1.136 | 48.5 % sur 400 | rejeté |
| 215 | uv_ready 0.947 → 1.348, st_near 2.066 → 2.597, ev_might 0.626 → 0.418 | 49.0 % sur 400 | rejeté |
| 216 | uv_gank 0.696 → 0.479, st_runes 0.491 → 0.343 | 49.8 % sur 200 | rejeté |
| 217 | st_near 2.066 → 3.043 | 50.6 % sur 400 | rejeté |
| 218 | st_ctrl 2.033 → 1.979, ev_drew 0.627 → 1.03 | 47.8 % sur 200 | rejeté |
| 219 | uv_adv 1.5 → 1.843, st_near 2.066 → 1.076, trap 0.26 → 0.204 | 47.0 % sur 200 | rejeté |
| 220 | uv_kw 1.2 → 0.692, uv_adv 1.5 → 0.941, remPen 0.617 → 0.754 | 50.9 % sur 400 | rejeté |
| 221 | st_might 0.612 → 0.735, uv_champ 1 → 1.495 | 49.8 % sur 200 | rejeté |
| 222 | bv_gank 0.6 → 0.497 | 50.5 % sur 200 | rejeté |
| 223 | uv_tank 1 → 1.013, st_might 0.612 → 0.605 | 50.8 % sur 200 | rejeté |
| 224 | marginLethal 2.5 → 2.808 | 49.5 % sur 200 | rejeté |
| 225 | ev_drew 0.627 → 0.565, play 1.2 → 1.321, st_near 2.066 → 1.917 | 47.8 % sur 200 | rejeté |
| 226 | trap 0.26 → 0.282, ev_might 0.626 → 0.547 | 52.3 % sur 400 | rejeté |
| 227 | uv_gank 0.696 → 0.69, uv_kw 1.2 → 0.906, trap 0.26 → 0.279 | 49.0 % sur 200 | rejeté |
| 228 | st_might 0.612 → 0.59, st_ctrl 2.033 → 1.492 | 50.3 % sur 200 | rejeté |
| 229 | st_ctrl 2.033 → 2.67, st_near 2.066 → 2.711 | 50.9 % sur 400 | rejeté |
| 230 | uv_gank 0.696 → 0.918, ev_might 0.626 → 0.65, st_might 0.612 → 1.153 | 51.5 % sur 600 | rejeté |
| 231 | st_hand 0.966 → 1.169, uv_gank 0.696 → 0.697, uv_adv 1.5 → 1.586 | 48.8 % sur 200 | rejeté |
| 232 | ev_drew 0.627 → 0.505 | 49.5 % sur 200 | rejeté |
| 233 | remPen 0.617 → 0.661 | 49.5 % sur 200 | rejeté |
| 234 | remPen 0.617 → 0.858, uv_champ 1 → 0.945 | 50.0 % sur 400 | rejeté |
| 235 | remPen 0.617 → 0.85, marginLethal 2.5 → 2.532 | 52.4 % sur 400 | rejeté |
| 236 | ab 0.5 → 0.486, remPen 0.617 → 0.794 | 49.0 % sur 200 | rejeté |
| 237 | uv_kw 1.2 → 0.609, st_near 2.066 → 2.597 | 50.5 % sur 200 | rejeté |
| 238 | ev_units 0.3 → 0.323, uv_gank 0.696 → 0.923 | 52.9 % sur 400 | rejeté |
| 239 | ev_drew 0.627 → 0.583, bv_gank 0.6 → 0.611 | 47.0 % sur 200 | rejeté |
| 240 | uv_champ 1 → 0.659 | 50.0 % sur 200 | rejeté |
| 241 | uv_champ 1 → 1.369 | 45.0 % sur 200 | rejeté |
| 242 | st_runes 0.491 → 0.306 | 50.8 % sur 200 | rejeté |
| 243 | trap 0.26 → 0.184, ev_drew 0.627 → 0.439 | 51.1 % sur 400 | rejeté |
| 244 | ev_might 0.626 → 0.401, uv_tank 1 → 0.9 | 50.3 % sur 200 | rejeté |
| 245 | st_might 0.612 → 0.448, ab 0.5 → 0.642, remPen 0.617 → 0.543 | 47.3 % sur 200 | rejeté |
| 246 | margin 1.5 → 1.568 | 48.5 % sur 200 | rejeté |
| 247 | margin 1.5 → 1.486 | 52.0 % sur 400 | rejeté |
| 248 | uv_tank 1 → 1.142 | 48.5 % sur 200 | rejeté |
| 249 | ab 0.5 → 0.475, st_runes 0.491 → 0.387, uv_tank 1 → 1.03 | 51.0 % sur 400 | rejeté |
| 250 | st_hand 0.966 → 0.829, trap 0.26 → 0.149 | 50.4 % sur 400 | rejeté |
| 251 | marginLethal 2.5 → 2.106, uv_tank 1 → 1.381 | 47.0 % sur 200 | rejeté |
| 252 | marginLethal 2.5 → 2.574, uv_tank 1 → 1.243 | 48.3 % sur 200 | rejeté |
| 253 | remPen 0.617 → 0.419, ev_drew 0.627 → 0.343 | 47.5 % sur 200 | rejeté |
| 254 | uv_gank 0.696 → 0.924, trap 0.26 → 0.163, uv_adv 1.5 → 1.61 | 48.3 % sur 200 | rejeté |
| 255 | uv_adv 1.5 → 2.087, bv_gank 0.6 → 0.605 | 48.0 % sur 200 | rejeté |
| 256 | ev_units 0.3 → 0.328 | 49.8 % sur 200 | rejeté |
| 257 | bv_gank 0.6 → 0.744, st_runes 0.491 → 0.395 | 50.5 % sur 200 | rejeté |
| 258 | uv_tank 1 → 0.793 | 48.0 % sur 200 | rejeté |
| 259 | st_ctrl 2.033 → 3.822, uv_champ 1 → 1.297 | 46.8 % sur 200 | rejeté |
| 260 | st_near 2.066 → 2.654, ev_drew 0.627 → 0.603 | 46.5 % sur 200 | rejeté |
| 261 | st_hand 0.966 → 0.81, st_near 2.066 → 1.962 | 49.1 % sur 400 | rejeté |
| 262 | ev_drew 0.627 → 0.638, uv_tank 1 → 0.732 | 49.5 % sur 200 | rejeté |
| 263 | st_runes 0.491 → 0.52 | 45.0 % sur 200 | rejeté |
| 264 | st_near 2.066 → 1.897, ev_drew 0.627 → 0.668 | 50.4 % sur 400 | rejeté |
| 265 | uv_kw 1.2 → 1.116, ev_ctrl 1.597 → 1.404, margin 1.5 → 1.058 | 52.1 % sur 400 | rejeté |
| 266 | st_runes 0.491 → 0.417, ev_might 0.626 → 0.614, uv_champ 1 → 1.346 | 53.4 % sur 600 | rejeté |
| 267 | uv_tank 1 → 1.06, st_might 0.612 → 0.517 | 49.6 % sur 400 | rejeté |
| 268 | ev_drew 0.627 → 0.33, uv_ready 0.947 → 1.141 | 47.0 % sur 200 | rejeté |
| 269 | ev_might 0.626 → 0.53, uv_tank 1 → 0.754, margin 1.5 → 1.395 | 48.9 % sur 400 | rejeté |
| 270 | st_ctrl 2.033 → 1.974, bv_gank 0.6 → 0.392, st_near 2.066 → 2.501 | 43.5 % sur 200 | rejeté |
| 271 | ev_units 0.3 → 0.263 | 45.5 % sur 200 | rejeté |
| 272 | uv_adv 1.5 → 2.331, st_ctrl 2.033 → 1.505, play 1.2 → 1.691 | 46.5 % sur 200 | rejeté |
| 273 | st_runes 0.491 → 0.551 | 47.5 % sur 200 | rejeté |
| 274 | ev_might 0.626 → 0.851 | 52.5 % sur 600 | rejeté |
| 275 | ev_might 0.626 → 0.372, uv_adv 1.5 → 0.982, trap 0.26 → 0.263 | 48.0 % sur 200 | rejeté |
| 276 | st_hand 0.966 → 0.89, uv_ready 0.947 → 1.026, st_runes 0.491 → 0.421 | 43.3 % sur 200 | rejeté |
| 277 | ev_drew 0.627 → 0.861, uv_gank 0.696 → 0.983, ev_might 0.626 → 0.394 | 49.5 % sur 200 | rejeté |
| 278 | uv_ready 0.947 → 0.809, ev_units 0.3 → 0.304 | 43.8 % sur 200 | rejeté |
| 279 | uv_adv 1.5 → 1.364, ev_drew 0.627 → 0.7, margin 1.5 → 1.907 | 49.4 % sur 400 | rejeté |
| 280 | ev_drew 0.627 → 0.542 | 49.6 % sur 600 | rejeté |
| 281 | ev_units 0.3 → 0.372, bv_gank 0.6 → 0.387, uv_ready 0.947 → 1.097 | 48.0 % sur 200 | rejeté |
| 282 | uv_adv 1.5 → 1.083 | 49.9 % sur 400 | rejeté |
| 283 | bv_gank 0.6 → 0.856, ev_might 0.626 → 0.546, uv_adv 1.5 → 1.322 | 49.5 % sur 400 | rejeté |
| 284 | ev_might 0.626 → 0.944, remPen 0.617 → 0.544 | 48.0 % sur 400 | rejeté |
| 285 | uv_champ 1 → 1.184 | 48.8 % sur 200 | rejeté |
| 286 | play 1.2 → 0.906, ev_ctrl 1.597 → 0.623 | 45.0 % sur 200 | rejeté |
| 287 | remPen 0.617 → 0.583 | 52.6 % sur 400 | rejeté |
| 288 | uv_champ 1 → 0.544, ab 0.5 → 0.599, st_near 2.066 → 1.807 | 49.3 % sur 200 | rejeté |
| 289 | bv_gank 0.6 → 0.643 | 48.0 % sur 200 | rejeté |
| 290 | uv_tank 1 → 1.137, bv_gank 0.6 → 0.723 | 48.5 % sur 200 | rejeté |
| 291 | ev_might 0.626 → 0.628 | 50.8 % sur 400 | rejeté |
| 292 | uv_kw 1.2 → 1.113, uv_champ 1 → 1.224 | 46.0 % sur 200 | rejeté |
| 293 | ab 0.5 → 0.381, uv_gank 0.696 → 1.024, ev_might 0.626 → 0.582 | 48.6 % sur 400 | rejeté |
| 294 | bv_gank 0.6 → 0.5, uv_gank 0.696 → 0.577 | 50.8 % sur 200 | rejeté |
| 295 | marginLethal 2.5 → 1.547, uv_gank 0.696 → 0.806 | 49.0 % sur 200 | rejeté |
| 296 | ev_might 0.626 → 1.023, st_runes 0.491 → 0.31, marginLethal 2.5 → 3.188 | 46.3 % sur 200 | rejeté |
| 297 | uv_ready 0.947 → 1.962, ev_ctrl 1.597 → 2.688 | 50.8 % sur 400 | rejeté |
| 298 | uv_ready 0.947 → 1.269, bv_gank 0.6 → 0.66 | 52.0 % sur 400 | rejeté |
| 299 | st_ctrl 2.033 → 1.993, st_might 0.612 → 0.447, uv_gank 0.696 → 0.971 | 48.8 % sur 200 | rejeté |
| 300 | uv_ready 0.947 → 0.913 | 54.5 % sur 600 | **adopté** |
| 301 | uv_ready 0.913 → 0.733, ev_might 0.626 → 0.558, remPen 0.617 → 0.8 | 49.8 % sur 200 | rejeté |
| 302 | st_might 0.612 → 0.403 | 51.3 % sur 400 | rejeté |
| 303 | st_ctrl 2.033 → 2.449 | 52.9 % sur 400 | rejeté |
| 304 | st_runes 0.491 → 0.691, remPen 0.617 → 0.873 | 44.5 % sur 200 | rejeté |
| 305 | uv_ready 0.913 → 1.502, ev_might 0.626 → 0.507 | 48.5 % sur 200 | rejeté |
| 306 | uv_adv 1.5 → 1.301, st_might 0.612 → 0.553, st_ctrl 2.033 → 1.539 | 48.5 % sur 200 | rejeté |
| 307 | uv_kw 1.2 → 1.111, st_might 0.612 → 0.477 | 51.1 % sur 400 | rejeté |
| 308 | uv_adv 1.5 → 1.838 | 48.3 % sur 200 | rejeté |
| 309 | play 1.2 → 1.798 | 49.5 % sur 200 | rejeté |
| 310 | ev_might 0.626 → 0.784, ev_units 0.3 → 0.4 | 39.5 % sur 200 | rejeté |
| 311 | margin 1.5 → 1.148, st_might 0.612 → 0.847 | 48.8 % sur 200 | rejeté |
| 312 | uv_gank 0.696 → 0.721, bv_gank 0.6 → 0.462 | 45.0 % sur 200 | rejeté |
| 313 | ev_might 0.626 → 0.498, ev_ctrl 1.597 → 3.328, margin 1.5 → 1.799 | 50.0 % sur 200 | rejeté |
| 314 | bv_gank 0.6 → 0.656 | 50.8 % sur 200 | rejeté |
| 315 | bv_gank 0.6 → 0.621, uv_champ 1 → 1.318, marginLethal 2.5 → 2.304 | 49.3 % sur 200 | rejeté |
| 316 | ab 0.5 → 0.428, ev_drew 0.627 → 0.64, ev_ctrl 1.597 → 2.167 | 49.1 % sur 400 | rejeté |
| 317 | st_near 2.066 → 1.468, ev_might 0.626 → 0.343, trap 0.26 → 0.313 | 52.0 % sur 400 | rejeté |
| 318 | st_near 2.066 → 2.072 | 49.5 % sur 400 | rejeté |
| 319 | trap 0.26 → 0.191, uv_champ 1 → 1.138, ev_ctrl 1.597 → 1.961 | 48.0 % sur 200 | rejeté |
| 320 | ev_ctrl 1.597 → 1.323, uv_champ 1 → 1.738, ev_drew 0.627 → 0.911 | 50.0 % sur 200 | rejeté |
| 321 | uv_adv 1.5 → 1.355 | 47.8 % sur 200 | rejeté |
| 322 | ev_might 0.626 → 0.85 | 48.0 % sur 200 | rejeté |
| 323 | ev_might 0.626 → 0.694, st_ctrl 2.033 → 2.556, play 1.2 → 1.294 | 49.0 % sur 200 | rejeté |
| 324 | ev_units 0.3 → 0.403, ev_might 0.626 → 0.399, uv_champ 1 → 1.56 | 51.0 % sur 400 | rejeté |
| 325 | margin 1.5 → 1.039, uv_ready 0.913 → 0.922, ev_might 0.626 → 1.025 | 49.5 % sur 200 | rejeté |
| 326 | uv_kw 1.2 → 0.691 | 47.8 % sur 200 | rejeté |
| 327 | uv_gank 0.696 → 1.511, ev_drew 0.627 → 0.649 | 48.5 % sur 200 | rejeté |
| 328 | ab 0.5 → 0.395, ev_ctrl 1.597 → 1.278 | 50.1 % sur 400 | rejeté |
| 329 | st_might 0.612 → 0.661 | 49.3 % sur 200 | rejeté |
| 330 | st_hand 0.966 → 1.405 | 50.0 % sur 200 | rejeté |
| 331 | ev_might 0.626 → 0.777, ev_units 0.3 → 0.216, st_near 2.066 → 1.408 | 49.0 % sur 200 | rejeté |
| 332 | st_ctrl 2.033 → 2.768, ev_might 0.626 → 0.615, uv_kw 1.2 → 1.052 | 50.5 % sur 200 | rejeté |
| 333 | st_might 0.612 → 0.635, uv_ready 0.913 → 1.097, remPen 0.617 → 0.564 | 52.5 % sur 400 | rejeté |
| 334 | uv_champ 1 → 1.067 | 50.5 % sur 200 | rejeté |
| 335 | ev_might 0.626 → 0.874, st_ctrl 2.033 → 2.244 | 46.5 % sur 200 | rejeté |
| 336 | ab 0.5 → 0.641, st_near 2.066 → 2.067, ev_drew 0.627 → 0.812 | 50.1 % sur 400 | rejeté |
| 337 | uv_ready 0.913 → 0.838 | 49.8 % sur 200 | rejeté |
| 338 | ev_drew 0.627 → 0.846 | 46.5 % sur 200 | rejeté |
| 339 | margin 1.5 → 1.417, ev_might 0.626 → 0.697 | 48.5 % sur 400 | rejeté |
| 340 | ev_units 0.3 → 0.372, ev_drew 0.627 → 0.765 | 50.0 % sur 200 | rejeté |
| 341 | ev_ctrl 1.597 → 1.086, st_might 0.612 → 0.42 | 47.0 % sur 200 | rejeté |
| 342 | play 1.2 → 1.33, uv_gank 0.696 → 0.689, st_runes 0.491 → 0.331 | 50.9 % sur 400 | rejeté |
| 343 | ev_drew 0.627 → 0.704 | 46.3 % sur 200 | rejeté |
| 344 | st_ctrl 2.033 → 1.587 | 52.6 % sur 400 | rejeté |
| 345 | st_runes 0.491 → 0.792 | 44.5 % sur 200 | rejeté |
| 346 | uv_tank 1 → 0.806, uv_gank 0.696 → 0.736 | 48.5 % sur 200 | rejeté |
| 347 | uv_champ 1 → 1.645 | 49.0 % sur 200 | rejeté |
| 348 | ev_might 0.626 → 1.03 | 49.3 % sur 200 | rejeté |
| 349 | uv_ready 0.913 → 0.616 | 48.0 % sur 200 | rejeté |
| 350 | ev_might 0.626 → 0.644, ev_units 0.3 → 0.331, st_runes 0.491 → 0.511 | 52.3 % sur 400 | rejeté |
| 351 | bv_gank 0.6 → 0.503 | 44.5 % sur 200 | rejeté |
| 352 | uv_ready 0.913 → 0.648 | 49.0 % sur 200 | rejeté |
| 353 | ev_ctrl 1.597 → 1.142 | 51.0 % sur 400 | rejeté |
| 354 | ab 0.5 → 0.547, uv_adv 1.5 → 1.166 | 51.9 % sur 400 | rejeté |
| 355 | st_near 2.066 → 2.749, ev_drew 0.627 → 0.706 | 48.5 % sur 200 | rejeté |
| 356 | st_near 2.066 → 2.473, st_might 0.612 → 0.435 | 50.8 % sur 200 | rejeté |
| 357 | ev_might 0.626 → 0.429, bv_gank 0.6 → 0.456, ev_ctrl 1.597 → 2.328 | 49.0 % sur 200 | rejeté |
| 358 | uv_kw 1.2 → 0.865, ev_ctrl 1.597 → 1.52 | 52.8 % sur 600 | rejeté |
| 359 | st_near 2.066 → 2.095 | 49.0 % sur 200 | rejeté |
| 360 | ev_might 0.626 → 0.878, ev_units 0.3 → 0.229, st_near 2.066 → 2.002 | 52.7 % sur 600 | rejeté |
| 361 | uv_ready 0.913 → 0.956 | 51.0 % sur 400 | rejeté |
| 362 | remPen 0.617 → 0.942, uv_kw 1.2 → 1.003 | 49.0 % sur 200 | rejeté |
| 363 | remPen 0.617 → 0.477 | 52.8 % sur 400 | rejeté |
| 364 | ev_might 0.626 → 0.556 | 47.0 % sur 200 | rejeté |
| 365 | uv_gank 0.696 → 0.955, ev_might 0.626 → 0.65 | 47.8 % sur 200 | rejeté |
| 366 | remPen 0.617 → 0.678 | 49.3 % sur 400 | rejeté |
| 367 | ab 0.5 → 0.577, st_might 0.612 → 0.667 | 48.8 % sur 200 | rejeté |
| 368 | st_near 2.066 → 1.792 | 51.0 % sur 400 | rejeté |
| 369 | st_hand 0.966 → 0.545 | 49.8 % sur 200 | rejeté |
| 370 | st_hand 0.966 → 0.744 | 47.3 % sur 200 | rejeté |
| 371 | st_ctrl 2.033 → 2.56, uv_kw 1.2 → 0.964, marginLethal 2.5 → 4.6 | 50.0 % sur 200 | rejeté |
| 372 | ev_might 0.626 → 0.854 | 51.9 % sur 600 | rejeté |
| 373 | uv_adv 1.5 → 1.759, play 1.2 → 1.145 | 51.8 % sur 400 | rejeté |
| 374 | st_might 0.612 → 0.585 | 47.5 % sur 200 | rejeté |
| 375 | uv_ready 0.913 → 0.729 | 50.0 % sur 200 | rejeté |
| 376 | st_might 0.612 → 0.486 | 50.3 % sur 200 | rejeté |
| 377 | ev_ctrl 1.597 → 2.394, ab 0.5 → 0.474, ev_drew 0.627 → 0.562 | 48.9 % sur 400 | rejeté |
| 378 | ev_ctrl 1.597 → 2.928, uv_gank 0.696 → 0.648, st_might 0.612 → 0.578 | 51.9 % sur 400 | rejeté |
| 379 | ev_drew 0.627 → 0.508, uv_gank 0.696 → 0.827 | 49.8 % sur 200 | rejeté |
| 380 | ev_ctrl 1.597 → 1.671, uv_tank 1 → 0.775, st_might 0.612 → 0.399 | 46.5 % sur 200 | rejeté |
| 381 | ev_drew 0.627 → 0.463, uv_adv 1.5 → 1.206, ev_might 0.626 → 0.667 | 49.8 % sur 400 | rejeté |
| 382 | uv_adv 1.5 → 1.345, ev_units 0.3 → 0.186 | 43.5 % sur 200 | rejeté |
| 383 | uv_tank 1 → 0.835 | 47.8 % sur 200 | rejeté |
| 384 | uv_adv 1.5 → 1.173, st_near 2.066 → 3.257 | 50.8 % sur 200 | rejeté |
| 385 | uv_ready 0.913 → 1.156 | 46.8 % sur 200 | rejeté |
| 386 | uv_adv 1.5 → 1.956, uv_gank 0.696 → 0.818, st_near 2.066 → 2.256 | 49.3 % sur 200 | rejeté |
| 387 | trap 0.26 → 0.336, ev_ctrl 1.597 → 1.937, ev_units 0.3 → 0.271 | 50.0 % sur 400 | rejeté |
| 388 | trap 0.26 → 0.247, ev_might 0.626 → 1.125 | 51.0 % sur 400 | rejeté |
| 389 | uv_ready 0.913 → 0.635 | 51.8 % sur 400 | rejeté |
| 390 | st_ctrl 2.033 → 1.608 | 47.5 % sur 200 | rejeté |
| 391 | uv_ready 0.913 → 1.003, ev_ctrl 1.597 → 0.953, trap 0.26 → 0.189 | 50.5 % sur 200 | rejeté |
| 392 | st_ctrl 2.033 → 1.477, uv_kw 1.2 → 1.704, uv_tank 1 → 1.087 | 48.5 % sur 200 | rejeté |
| 393 | marginLethal 2.5 → 1.95 | 49.8 % sur 200 | rejeté |
| 394 | trap 0.26 → 0.218 | 51.8 % sur 400 | rejeté |
| 395 | st_near 2.066 → 1.795 | 46.0 % sur 200 | rejeté |
| 396 | st_ctrl 2.033 → 2.727, uv_champ 1 → 0.864, st_near 2.066 → 2.08 | 49.0 % sur 200 | rejeté |
| 397 | remPen 0.617 → 0.496, ev_units 0.3 → 0.453 | 49.3 % sur 200 | rejeté |
| 398 | ev_might 0.626 → 0.572, st_might 0.612 → 0.669, uv_gank 0.696 → 0.952 | 44.3 % sur 200 | rejeté |
| 399 | ev_might 0.626 → 0.629, st_hand 0.966 → 0.836 | 50.0 % sur 200 | rejeté |
| 400 | st_hand 0.966 → 1.191 | 52.3 % sur 400 | rejeté |
| 401 | uv_champ 1 → 0.855, st_hand 0.966 → 1.147, uv_ready 0.913 → 0.789 | 51.2 % sur 600 | rejeté |
| 402 | uv_gank 0.696 → 0.579, uv_adv 1.5 → 1.537, uv_champ 1 → 0.726 | 46.3 % sur 200 | rejeté |
| 403 | ev_might 0.626 → 0.571 | 49.8 % sur 400 | rejeté |
| 404 | uv_tank 1 → 0.757, uv_ready 0.913 → 1.355 | 48.5 % sur 200 | rejeté |
| 405 | st_might 0.612 → 0.562, st_runes 0.491 → 0.379 | 48.0 % sur 200 | rejeté |
| 406 | st_near 2.066 → 2.388, uv_ready 0.913 → 1.004, uv_champ 1 → 1.421 | 50.8 % sur 400 | rejeté |
| 407 | uv_kw 1.2 → 1.504 | 49.0 % sur 200 | rejeté |
| 408 | remPen 0.617 → 0.774, ev_drew 0.627 → 0.356, bv_gank 0.6 → 0.551 | 49.5 % sur 200 | rejeté |
| 409 | st_near 2.066 → 2.636, margin 1.5 → 1.708, ev_drew 0.627 → 0.565 | 48.3 % sur 200 | rejeté |
| 410 | trap 0.26 → 0.215, ev_might 0.626 → 0.556, uv_gank 0.696 → 0.648 | 52.4 % sur 400 | rejeté |
| 411 | remPen 0.617 → 0.54, bv_gank 0.6 → 0.86 | 49.3 % sur 200 | rejeté |
| 412 | margin 1.5 → 1.558, play 1.2 → 1.138 | 52.6 % sur 400 | rejeté |
| 413 | trap 0.26 → 0.171, ev_ctrl 1.597 → 2.183 | 46.5 % sur 200 | rejeté |
| 414 | st_might 0.612 → 0.921, uv_adv 1.5 → 1.264, margin 1.5 → 2.004 | 50.4 % sur 400 | rejeté |
| 415 | margin 1.5 → 1.511, st_ctrl 2.033 → 2.886 | 52.5 % sur 600 | rejeté |
| 416 | ev_drew 0.627 → 0.686, play 1.2 → 2.926 | 50.5 % sur 200 | rejeté |
| 417 | st_runes 0.491 → 0.334 | 51.9 % sur 400 | rejeté |
| 418 | uv_champ 1 → 0.782, ev_might 0.626 → 0.544, ev_units 0.3 → 0.191 | 49.5 % sur 200 | rejeté |
| 419 | uv_adv 1.5 → 2.277, ev_drew 0.627 → 0.531 | 49.5 % sur 200 | rejeté |
| 420 | uv_kw 1.2 → 1.69, st_ctrl 2.033 → 1.806 | 49.3 % sur 200 | rejeté |
| 421 | ev_ctrl 1.597 → 1.439, ev_units 0.3 → 0.262, st_hand 0.966 → 1.302 | 49.0 % sur 200 | rejeté |
| 422 | ev_drew 0.627 → 0.445, margin 1.5 → 1.597, uv_ready 0.913 → 0.865 | 48.8 % sur 200 | rejeté |
| 423 | ev_might 0.626 → 0.65, uv_ready 0.913 → 0.794 | 44.3 % sur 200 | rejeté |
| 424 | ab 0.5 → 0.568 | 53.8 % sur 600 | rejeté |
| 425 | uv_ready 0.913 → 0.824 | 48.8 % sur 400 | rejeté |
| 426 | ev_drew 0.627 → 0.604, trap 0.26 → 0.154, uv_gank 0.696 → 0.51 | 47.0 % sur 200 | rejeté |
| 427 | bv_gank 0.6 → 0.565, ev_might 0.626 → 0.438 | 49.5 % sur 200 | rejeté |
| 428 | ev_might 0.626 → 0.493, bv_gank 0.6 → 1.066 | 47.5 % sur 200 | rejeté |
| 429 | st_hand 0.966 → 0.769 | 46.5 % sur 200 | rejeté |
| 430 | uv_champ 1 → 0.739, uv_kw 1.2 → 1.448 | 49.8 % sur 200 | rejeté |
| 431 | uv_adv 1.5 → 1.839, remPen 0.617 → 0.675, bv_gank 0.6 → 0.639 | 48.5 % sur 400 | rejeté |
| 432 | ab 0.5 → 0.711, st_ctrl 2.033 → 1.992, st_near 2.066 → 0.91 | 50.0 % sur 400 | rejeté |
| 433 | remPen 0.617 → 0.363, st_runes 0.491 → 0.659 | 53.4 % sur 600 | rejeté |
| 434 | play 1.2 → 0.895, uv_tank 1 → 1.268 | 48.3 % sur 200 | rejeté |
| 435 | ev_might 0.626 → 0.423 | 42.5 % sur 200 | rejeté |
| 436 | uv_ready 0.913 → 1.166, st_might 0.612 → 0.499 | 47.5 % sur 200 | rejeté |
| 437 | st_near 2.066 → 1.385, ev_might 0.626 → 0.63, ev_units 0.3 → 0.287 | 54.5 % sur 600 | **adopté** |
| 438 | st_ctrl 2.033 → 1.489 | 50.5 % sur 200 | rejeté |
| 439 | uv_kw 1.2 → 1.427, st_near 1.385 → 1.513, uv_ready 0.913 → 0.693 | 45.0 % sur 200 | rejeté |
| 440 | uv_tank 1 → 0.805, ev_drew 0.627 → 0.523 | 47.5 % sur 200 | rejeté |
| 441 | st_ctrl 2.033 → 1.07, uv_tank 1 → 1.88 | 47.8 % sur 400 | rejeté |
| 442 | uv_ready 0.913 → 0.754, uv_champ 1 → 0.89, play 1.2 → 1.897 | 49.3 % sur 200 | rejeté |
| 443 | ev_ctrl 1.597 → 2.074, ev_might 0.63 → 0.755, ab 0.5 → 0.366 | 49.5 % sur 400 | rejeté |
| 444 | ev_might 0.63 → 0.444 | 51.9 % sur 400 | rejeté |
| 445 | margin 1.5 → 1.139, ev_might 0.63 → 0.908, uv_gank 0.696 → 0.718 | 45.0 % sur 200 | rejeté |
| 446 | ev_ctrl 1.597 → 1.011, st_runes 0.491 → 0.392, uv_adv 1.5 → 1.178 | 52.5 % sur 400 | rejeté |
| 447 | uv_champ 1 → 1.45, uv_adv 1.5 → 1.01, st_might 0.612 → 0.517 | 51.0 % sur 400 | rejeté |
| 448 | remPen 0.617 → 0.739, st_hand 0.966 → 0.776 | 52.9 % sur 400 | rejeté |
| 449 | uv_champ 1 → 1.146, st_might 0.612 → 0.698, ev_units 0.287 → 0.206 | 50.5 % sur 200 | rejeté |
| 450 | uv_champ 1 → 0.997, ev_might 0.63 → 0.985, ab 0.5 → 0.308 | 46.0 % sur 200 | rejeté |
| 451 | st_hand 0.966 → 0.821 | 46.5 % sur 200 | rejeté |
| 452 | remPen 0.617 → 0.442 | 52.2 % sur 600 | rejeté |
| 453 | uv_gank 0.696 → 0.677 | 52.8 % sur 600 | rejeté |
| 454 | ev_might 0.63 → 0.453, ev_units 0.287 → 0.287, ab 0.5 → 0.362 | 49.9 % sur 400 | rejeté |
| 455 | ev_drew 0.627 → 0.888, uv_adv 1.5 → 1.455, ev_ctrl 1.597 → 1.289 | 50.8 % sur 400 | rejeté |
| 456 | ev_ctrl 1.597 → 1.315, uv_champ 1 → 0.874 | 50.5 % sur 200 | rejeté |
| 457 | trap 0.26 → 0.267 | 51.8 % sur 400 | rejeté |
| 458 | uv_kw 1.2 → 1.203, ev_units 0.287 → 0.257 | 49.0 % sur 200 | rejeté |
| 459 | ev_ctrl 1.597 → 1.141 | 50.3 % sur 200 | rejeté |
| 460 | margin 1.5 → 1.714 | 50.0 % sur 200 | rejeté |
| 461 | uv_champ 1 → 1.123, st_hand 0.966 → 0.657, play 1.2 → 1.025 | 41.3 % sur 200 | rejeté |
| 462 | trap 0.26 → 0.346, st_near 1.385 → 1.237, ev_might 0.63 → 0.527 | 51.7 % sur 600 | rejeté |
| 463 | marginLethal 2.5 → 1.995, uv_adv 1.5 → 1.38 | 49.3 % sur 200 | rejeté |
| 464 | ev_drew 0.627 → 0.463 | 46.0 % sur 200 | rejeté |
| 465 | remPen 0.617 → 0.706, bv_gank 0.6 → 0.793 | 52.5 % sur 400 | rejeté |
| 466 | st_hand 0.966 → 0.865, uv_tank 1 → 0.591, ev_drew 0.627 → 0.997 | 48.5 % sur 200 | rejeté |
| 467 | marginLethal 2.5 → 3.39, play 1.2 → 1.503, ev_might 0.63 → 0.702 | 50.1 % sur 400 | rejeté |
| 468 | uv_adv 1.5 → 1.69, st_ctrl 2.033 → 1.735 | 48.8 % sur 200 | rejeté |
| 469 | bv_gank 0.6 → 0.745, ev_might 0.63 → 0.453, st_near 1.385 → 1.122 | 50.7 % sur 600 | rejeté |
| 470 | uv_ready 0.913 → 0.727, ev_drew 0.627 → 0.627 | 46.3 % sur 200 | rejeté |
| 471 | ev_units 0.287 → 0.317 | 49.0 % sur 200 | rejeté |
| 472 | st_near 1.385 → 1.413, ev_ctrl 1.597 → 1.598 | 51.3 % sur 400 | rejeté |
| 473 | st_ctrl 2.033 → 2.574 | 50.6 % sur 400 | rejeté |
| 474 | margin 1.5 → 1.498, st_runes 0.491 → 0.498 | 52.6 % sur 600 | rejeté |
| 475 | ev_ctrl 1.597 → 1.47, st_ctrl 2.033 → 2.192 | 47.3 % sur 200 | rejeté |
| 476 | play 1.2 → 1.234, ev_units 0.287 → 0.406, ev_drew 0.627 → 0.605 | 46.8 % sur 200 | rejeté |
| 477 | st_runes 0.491 → 0.475 | 50.3 % sur 400 | rejeté |
| 478 | st_might 0.612 → 0.723, ev_drew 0.627 → 1.135 | 51.7 % sur 600 | rejeté |
| 479 | uv_gank 0.696 → 1.172 | 49.6 % sur 400 | rejeté |
| 480 | ab 0.5 → 0.389, st_hand 0.966 → 2.094 | 43.3 % sur 200 | rejeté |
| 481 | uv_ready 0.913 → 0.735, st_ctrl 2.033 → 1.792 | 51.8 % sur 400 | rejeté |
| 482 | st_hand 0.966 → 1.298 | 49.5 % sur 400 | rejeté |
| 483 | ev_might 0.63 → 1.056 | 51.0 % sur 400 | rejeté |
| 484 | ev_units 0.287 → 0.243, uv_kw 1.2 → 1.878, marginLethal 2.5 → 2.692 | 52.3 % sur 400 | rejeté |
| 485 | ev_units 0.287 → 0.374, ev_might 0.63 → 0.604 | 49.0 % sur 200 | rejeté |
| 486 | uv_ready 0.913 → 0.783, ev_drew 0.627 → 1.135 | 53.1 % sur 600 | rejeté |
| 487 | ev_might 0.63 → 0.681, bv_gank 0.6 → 0.517, margin 1.5 → 1.864 | 47.0 % sur 200 | rejeté |
| 488 | ev_drew 0.627 → 0.479 | 48.0 % sur 200 | rejeté |
| 489 | uv_kw 1.2 → 1.585, ev_ctrl 1.597 → 1.745, uv_adv 1.5 → 1.761 | 51.1 % sur 400 | rejeté |
| 490 | ev_drew 0.627 → 0.619 | 51.1 % sur 400 | rejeté |
| 491 | st_might 0.612 → 0.656, trap 0.26 → 0.223 | 52.4 % sur 400 | rejeté |
| 492 | st_might 0.612 → 0.516, ev_ctrl 1.597 → 1.56, remPen 0.617 → 0.909 | 46.5 % sur 200 | rejeté |
| 493 | marginLethal 2.5 → 3.086, ev_ctrl 1.597 → 2.407, trap 0.26 → 0.346 | 48.5 % sur 200 | rejeté |
| 494 | bv_gank 0.6 → 1.317 | 45.5 % sur 200 | rejeté |
| 495 | trap 0.26 → 0.303, st_might 0.612 → 0.62, ev_units 0.287 → 0.286 | 46.0 % sur 200 | rejeté |
| 496 | ev_might 0.63 → 0.468, st_hand 0.966 → 0.761, uv_adv 1.5 → 0.99 | 47.5 % sur 200 | rejeté |
| 497 | st_hand 0.966 → 0.593, margin 1.5 → 1.047, uv_ready 0.913 → 0.712 | 49.8 % sur 400 | rejeté |
| 498 | marginLethal 2.5 → 2.568 | 46.5 % sur 200 | rejeté |
| 499 | st_near 1.385 → 0.82, ev_units 0.287 → 0.165 | 49.8 % sur 200 | rejeté |
| 500 | margin 1.5 → 2.345, uv_gank 0.696 → 0.789, uv_kw 1.2 → 0.888 | 46.5 % sur 200 | rejeté |
| 501 | trap 0.26 → 0.401, marginLethal 2.5 → 2.497, ev_ctrl 1.597 → 2.932 | 52.3 % sur 400 | rejeté |
| 502 | ev_units 0.287 → 0.394 | 48.0 % sur 200 | rejeté |
| 503 | marginLethal 2.5 → 2.026, bv_gank 0.6 → 0.798, uv_kw 1.2 → 1.434 | 47.0 % sur 200 | rejeté |
| 504 | uv_champ 1 → 1.115, ev_ctrl 1.597 → 1.347 | 51.0 % sur 400 | rejeté |
| 505 | uv_champ 1 → 0.904 | 51.3 % sur 400 | rejeté |
| 506 | trap 0.26 → 0.235, st_near 1.385 → 1.112 | 51.0 % sur 400 | rejeté |
| 507 | ev_might 0.63 → 1.152, ev_units 0.287 → 0.24, st_ctrl 2.033 → 1.881 | 49.3 % sur 200 | rejeté |
| 508 | ev_units 0.287 → 0.463, ev_ctrl 1.597 → 1.588, st_hand 0.966 → 1.062 | 47.5 % sur 200 | rejeté |
| 509 | st_hand 0.966 → 0.844, st_might 0.612 → 0.568, ab 0.5 → 0.858 | 45.5 % sur 200 | rejeté |
| 510 | uv_ready 0.913 → 0.96 | 47.0 % sur 200 | rejeté |
| 511 | uv_ready 0.913 → 0.652, st_hand 0.966 → 0.629 | 50.8 % sur 200 | rejeté |
| 512 | st_runes 0.491 → 0.344 | 45.5 % sur 200 | rejeté |
| 513 | st_ctrl 2.033 → 3.327, trap 0.26 → 0.197, ab 0.5 → 0.788 | 50.0 % sur 400 | rejeté |
| 514 | uv_gank 0.696 → 0.792, uv_champ 1 → 1.198 | 52.0 % sur 400 | rejeté |
| 515 | st_might 0.612 → 0.501, ev_drew 0.627 → 0.926, ab 0.5 → 0.708 | 44.0 % sur 200 | rejeté |
| 516 | st_might 0.612 → 0.457, ev_drew 0.627 → 0.607, uv_gank 0.696 → 0.683 | 50.3 % sur 200 | rejeté |
| 517 | st_might 0.612 → 0.677 | 49.0 % sur 200 | rejeté |
| 518 | st_near 1.385 → 1.4 | 51.3 % sur 400 | rejeté |
| 519 | ev_might 0.63 → 0.614, uv_ready 0.913 → 0.448, st_ctrl 2.033 → 1.288 | 47.3 % sur 200 | rejeté |
| 520 | uv_ready 0.913 → 0.961, marginLethal 2.5 → 2.007, ev_might 0.63 → 0.569 | 49.8 % sur 400 | rejeté |
| 521 | uv_gank 0.696 → 1.151, ev_units 0.287 → 0.38 | 46.0 % sur 200 | rejeté |
| 522 | ev_drew 0.627 → 0.566 | 51.5 % sur 400 | rejeté |
| 523 | ev_ctrl 1.597 → 1.495, st_hand 0.966 → 0.867 | 45.3 % sur 200 | rejeté |
| 524 | ev_drew 0.627 → 0.818, ev_might 0.63 → 0.582 | 51.4 % sur 400 | rejeté |
| 525 | uv_adv 1.5 → 1.77, ev_ctrl 1.597 → 2.09, ev_units 0.287 → 0.268 | 48.5 % sur 200 | rejeté |
| 526 | st_might 0.612 → 0.589, ev_ctrl 1.597 → 1.42 | 49.3 % sur 200 | rejeté |
| 527 | uv_adv 1.5 → 1.384 | 50.3 % sur 200 | rejeté |
| 528 | remPen 0.617 → 0.938, uv_adv 1.5 → 1.265, uv_champ 1 → 0.969 | 50.3 % sur 400 | rejeté |
| 529 | uv_adv 1.5 → 1.938, ev_drew 0.627 → 0.615, trap 0.26 → 0.254 | 52.3 % sur 400 | rejeté |
| 530 | st_ctrl 2.033 → 3.11, uv_tank 1 → 1.435, margin 1.5 → 1.151 | 48.5 % sur 200 | rejeté |
| 531 | st_near 1.385 → 2.006 | 46.5 % sur 200 | rejeté |
| 532 | st_near 1.385 → 1.639 | 52.2 % sur 600 | rejeté |
| 533 | uv_adv 1.5 → 0.997 | 52.3 % sur 400 | rejeté |
| 534 | st_near 1.385 → 1.395 | 49.8 % sur 200 | rejeté |
| 535 | remPen 0.617 → 0.579, st_might 0.612 → 0.816, trap 0.26 → 0.296 | 49.8 % sur 200 | rejeté |
| 536 | remPen 0.617 → 0.38 | 50.3 % sur 400 | rejeté |
| 537 | ev_might 0.63 → 0.974 | 45.3 % sur 200 | rejeté |
| 538 | uv_ready 0.913 → 0.905, ev_ctrl 1.597 → 1.12 | 47.5 % sur 200 | rejeté |
| 539 | st_runes 0.491 → 0.571, st_might 0.612 → 0.739, ab 0.5 → 0.36 | 47.0 % sur 200 | rejeté |
| 540 | play 1.2 → 1.043, st_might 0.612 → 0.595 | 50.6 % sur 400 | rejeté |
| 541 | ev_ctrl 1.597 → 1.882, ev_drew 0.627 → 0.652, st_near 1.385 → 0.901 | 49.4 % sur 400 | rejeté |
| 542 | uv_tank 1 → 0.894, uv_kw 1.2 → 1.089 | 53.1 % sur 600 | rejeté |
| 543 | play 1.2 → 1.433 | 48.9 % sur 400 | rejeté |
| 544 | st_near 1.385 → 1.01, ev_drew 0.627 → 0.632 | 47.3 % sur 200 | rejeté |
| 545 | ev_might 0.63 → 0.68 | 48.8 % sur 200 | rejeté |
| 546 | ev_drew 0.627 → 0.672 | 41.5 % sur 200 | rejeté |
| 547 | st_runes 0.491 → 0.862, st_ctrl 2.033 → 2.526, trap 0.26 → 0.211 | 45.3 % sur 200 | rejeté |
| 548 | st_hand 0.966 → 1.335, remPen 0.617 → 0.534 | 49.5 % sur 200 | rejeté |
| 549 | ev_might 0.63 → 0.477, ev_ctrl 1.597 → 1.511 | 40.5 % sur 200 | rejeté |
| 550 | uv_gank 0.696 → 1.299 | 49.3 % sur 200 | rejeté |
| 551 | st_might 0.612 → 0.632, uv_champ 1 → 1.185, uv_kw 1.2 → 1.303 | 51.6 % sur 400 | rejeté |
| 552 | uv_tank 1 → 0.643 | 49.0 % sur 200 | rejeté |
| 553 | uv_kw 1.2 → 0.831 | 45.8 % sur 200 | rejeté |
| 554 | ev_drew 0.627 → 0.525, st_ctrl 2.033 → 2.191, ev_ctrl 1.597 → 2.009 | 49.5 % sur 200 | rejeté |
| 555 | uv_kw 1.2 → 1.107, ev_units 0.287 → 0.35, ev_ctrl 1.597 → 1.958 | 49.9 % sur 400 | rejeté |
| 556 | ev_drew 0.627 → 0.417, uv_gank 0.696 → 0.61 | 50.1 % sur 400 | rejeté |
| 557 | st_might 0.612 → 0.593, margin 1.5 → 1.307 | 50.5 % sur 200 | rejeté |
| 558 | ev_ctrl 1.597 → 1.473, ev_units 0.287 → 0.219 | 46.0 % sur 200 | rejeté |
| 559 | uv_gank 0.696 → 0.527, margin 1.5 → 1.728 | 46.8 % sur 200 | rejeté |
| 560 | st_hand 0.966 → 1.482, ev_might 0.63 → 0.503, margin 1.5 → 1.414 | 51.9 % sur 400 | rejeté |
| 561 | st_might 0.612 → 0.798, bv_gank 0.6 → 1.012 | 50.5 % sur 200 | rejeté |
| 562 | st_runes 0.491 → 0.435, ev_ctrl 1.597 → 2.193 | 50.0 % sur 400 | rejeté |
| 563 | st_runes 0.491 → 0.394, margin 1.5 → 0.969 | 49.5 % sur 200 | rejeté |
| 564 | uv_adv 1.5 → 1.198 | 47.5 % sur 200 | rejeté |
| 565 | ev_drew 0.627 → 1.471, uv_gank 0.696 → 0.757, ev_might 0.63 → 0.953 | 46.8 % sur 200 | rejeté |
| 566 | ev_might 0.63 → 0.706 | 46.5 % sur 200 | rejeté |
| 567 | st_might 0.612 → 0.705 | 44.0 % sur 200 | rejeté |
| 568 | play 1.2 → 0.871, uv_champ 1 → 1.174, margin 1.5 → 2.014 | 50.5 % sur 200 | rejeté |
| 569 | ev_units 0.287 → 0.281, play 1.2 → 0.924 | 49.8 % sur 200 | rejeté |
| 570 | st_hand 0.966 → 1.202 | 46.3 % sur 200 | rejeté |
| 571 | ev_might 0.63 → 0.516, ev_units 0.287 → 0.381, remPen 0.617 → 0.55 | 49.3 % sur 200 | rejeté |
| 572 | ev_might 0.63 → 0.716, ev_units 0.287 → 0.281, remPen 0.617 → 0.438 | 50.5 % sur 200 | rejeté |
| 573 | ev_might 0.63 → 0.733, ev_drew 0.627 → 0.648 | 46.3 % sur 200 | rejeté |
| 574 | uv_tank 1 → 0.965, ev_drew 0.627 → 0.542, ab 0.5 → 0.609 | 51.1 % sur 400 | rejeté |
| 575 | st_hand 0.966 → 2.206, ev_ctrl 1.597 → 1.403, st_ctrl 2.033 → 1.599 | 51.6 % sur 400 | rejeté |
| 576 | uv_gank 0.696 → 0.535, bv_gank 0.6 → 0.543, ev_drew 0.627 → 0.416 | 46.5 % sur 200 | rejeté |
| 577 | ev_ctrl 1.597 → 2.528, st_hand 0.966 → 1.137, st_runes 0.491 → 0.811 | 52.9 % sur 600 | rejeté |
| 578 | uv_ready 0.913 → 1.032, st_hand 0.966 → 1.238, marginLethal 2.5 → 2.16 | 50.3 % sur 400 | rejeté |
| 579 | remPen 0.617 → 0.654, ev_drew 0.627 → 0.706, uv_champ 1 → 1.331 | 46.3 % sur 200 | rejeté |
| 580 | bv_gank 0.6 → 1.14, uv_ready 0.913 → 0.959 | 50.1 % sur 400 | rejeté |
| 581 | st_might 0.612 → 0.555, ev_might 0.63 → 0.432 | 50.3 % sur 200 | rejeté |
| 582 | st_near 1.385 → 0.994, ev_units 0.287 → 0.418 | 50.0 % sur 200 | rejeté |
| 583 | ev_drew 0.627 → 0.731, st_hand 0.966 → 0.644 | 52.9 % sur 400 | rejeté |
| 584 | uv_adv 1.5 → 1.25, uv_tank 1 → 1.015 | 46.5 % sur 200 | rejeté |
| 585 | st_hand 0.966 → 1.033, trap 0.26 → 0.217, st_might 0.612 → 0.565 | 47.3 % sur 200 | rejeté |
| 586 | st_runes 0.491 → 0.444 | 50.5 % sur 200 | rejeté |
| 587 | marginLethal 2.5 → 2.952, ev_drew 0.627 → 0.735, st_near 1.385 → 1.192 | 50.0 % sur 200 | rejeté |
| 588 | ev_ctrl 1.597 → 2.201 | 46.0 % sur 200 | rejeté |
| 589 | ev_drew 0.627 → 0.546, uv_champ 1 → 1.135 | 51.9 % sur 400 | rejeté |
| 590 | st_ctrl 2.033 → 1.73 | 52.1 % sur 400 | rejeté |
| 591 | uv_ready 0.913 → 1.047, st_hand 0.966 → 0.686, st_might 0.612 → 0.43 | 50.0 % sur 200 | rejeté |
| 592 | st_near 1.385 → 1.375, play 1.2 → 1.107, margin 1.5 → 1.848 | 47.0 % sur 200 | rejeté |
| 593 | st_near 1.385 → 1.892, bv_gank 0.6 → 0.469 | 47.0 % sur 200 | rejeté |
| 594 | play 1.2 → 1.563 | 50.3 % sur 200 | rejeté |
| 595 | uv_ready 0.913 → 1.225 | 51.9 % sur 400 | rejeté |
| 596 | ev_might 0.63 → 0.555, st_ctrl 2.033 → 1.952, marginLethal 2.5 → 1.794 | 50.5 % sur 200 | rejeté |
| 597 | ev_might 0.63 → 0.56 | 48.8 % sur 400 | rejeté |
| 598 | marginLethal 2.5 → 4.33 | 52.5 % sur 400 | rejeté |
| 599 | st_might 0.612 → 1.028, ev_might 0.63 → 0.584, ev_units 0.287 → 0.19 | 45.8 % sur 200 | rejeté |
| 600 | st_ctrl 2.033 → 1.822 | 51.5 % sur 400 | rejeté |
| 601 | st_might 0.612 → 0.819, ev_drew 0.627 → 0.548 | 51.6 % sur 400 | rejeté |
| 602 | st_hand 0.966 → 0.767, ev_might 0.63 → 0.99 | 46.0 % sur 200 | rejeté |
| 603 | uv_gank 0.696 → 0.851 | 50.0 % sur 200 | rejeté |
| 604 | st_near 1.385 → 2.173, ab 0.5 → 0.232, bv_gank 0.6 → 0.477 | 47.3 % sur 200 | rejeté |
| 605 | uv_gank 0.696 → 0.817 | 48.8 % sur 200 | rejeté |
| 606 | st_hand 0.966 → 0.962, ev_ctrl 1.597 → 1.558, uv_ready 0.913 → 0.712 | 50.0 % sur 400 | rejeté |
| 607 | uv_champ 1 → 0.933 | 46.3 % sur 200 | rejeté |
| 608 | uv_gank 0.696 → 0.465 | 52.6 % sur 400 | rejeté |
| 609 | uv_kw 1.2 → 1.308, ev_might 0.63 → 0.821 | 53.4 % sur 600 | rejeté |
| 610 | st_might 0.612 → 0.519, ev_units 0.287 → 0.251, uv_ready 0.913 → 0.89 | 53.8 % sur 600 | rejeté |
| 611 | ev_ctrl 1.597 → 1.733 | 51.4 % sur 600 | rejeté |
| 612 | ev_ctrl 1.597 → 0.762, st_ctrl 2.033 → 1.638, st_might 0.612 → 0.532 | 52.5 % sur 600 | rejeté |
| 613 | uv_kw 1.2 → 0.717, st_might 0.612 → 0.378, uv_adv 1.5 → 1.613 | 48.0 % sur 200 | rejeté |
| 614 | uv_adv 1.5 → 1.187, ev_might 0.63 → 0.494, st_ctrl 2.033 → 3.304 | 51.6 % sur 400 | rejeté |
| 615 | ev_drew 0.627 → 0.698 | 48.0 % sur 200 | rejeté |
| 616 | st_runes 0.491 → 0.62 | 42.0 % sur 200 | rejeté |
| 617 | ev_ctrl 1.597 → 1.395, margin 1.5 → 1.724, bv_gank 0.6 → 0.683 | 45.8 % sur 200 | rejeté |
| 618 | uv_ready 0.913 → 0.891, uv_tank 1 → 0.86 | 50.0 % sur 200 | rejeté |
| 619 | margin 1.5 → 1.205, ev_might 0.63 → 0.845, marginLethal 2.5 → 2.578 | 48.5 % sur 200 | rejeté |
| 620 | ev_drew 0.627 → 0.667 | 51.1 % sur 400 | rejeté |
| 621 | ev_might 0.63 → 0.735, uv_adv 1.5 → 1.661 | 48.3 % sur 200 | rejeté |
| 622 | ev_drew 0.627 → 0.371 | 50.3 % sur 200 | rejeté |
| 623 | uv_kw 1.2 → 0.926 | 48.8 % sur 200 | rejeté |
| 624 | st_hand 0.966 → 1.304 | 47.8 % sur 200 | rejeté |
| 625 | ev_drew 0.627 → 0.505, uv_adv 1.5 → 1.07 | 50.3 % sur 400 | rejeté |
| 626 | ev_might 0.63 → 0.786 | 46.8 % sur 200 | rejeté |
| 627 | st_near 1.385 → 0.783, bv_gank 0.6 → 0.497 | 50.3 % sur 400 | rejeté |
| 628 | st_ctrl 2.033 → 2.21, st_near 1.385 → 1.333 | 47.3 % sur 200 | rejeté |
| 629 | st_near 1.385 → 2.854, ev_ctrl 1.597 → 1.192, ab 0.5 → 1.017 | 50.0 % sur 200 | rejeté |
| 630 | uv_champ 1 → 1.106 | 50.5 % sur 400 | rejeté |
| 631 | margin 1.5 → 1.616 | 46.0 % sur 200 | rejeté |
| 632 | st_hand 0.966 → 0.868, ab 0.5 → 0.385 | 51.8 % sur 400 | rejeté |
| 633 | uv_ready 0.913 → 0.915, uv_tank 1 → 0.948, ab 0.5 → 0.495 | 47.0 % sur 200 | rejeté |
| 634 | bv_gank 0.6 → 0.612, uv_gank 0.696 → 0.86 | 47.8 % sur 400 | rejeté |
| 635 | ev_ctrl 1.597 → 1.127, remPen 0.617 → 0.804 | 50.5 % sur 200 | rejeté |
| 636 | ev_drew 0.627 → 0.364 | 50.0 % sur 200 | rejeté |
| 637 | uv_ready 0.913 → 1.061, uv_tank 1 → 1.02, uv_gank 0.696 → 0.46 | 46.0 % sur 200 | rejeté |
| 638 | st_near 1.385 → 1.12, margin 1.5 → 1.289, st_runes 0.491 → 0.407 | 51.1 % sur 400 | rejeté |
| 639 | st_hand 0.966 → 0.855 | 52.8 % sur 600 | rejeté |
| 640 | uv_ready 0.913 → 0.764, remPen 0.617 → 0.883, trap 0.26 → 0.237 | 43.0 % sur 200 | rejeté |
| 641 | st_hand 0.966 → 0.827, uv_ready 0.913 → 0.587 | 50.9 % sur 400 | rejeté |
| 642 | st_near 1.385 → 1.254, ev_ctrl 1.597 → 1.814, uv_ready 0.913 → 0.691 | 49.5 % sur 200 | rejeté |
| 643 | uv_tank 1 → 1.012, ab 0.5 → 0.55, ev_units 0.287 → 0.471 | 52.5 % sur 400 | rejeté |
| 644 | st_might 0.612 → 0.874 | 50.5 % sur 200 | rejeté |
| 645 | ev_drew 0.627 → 0.422, ev_units 0.287 → 0.41 | 50.0 % sur 400 | rejeté |
| 646 | st_near 1.385 → 1.269, ev_might 0.63 → 0.738 | 44.0 % sur 200 | rejeté |
| 647 | st_might 0.612 → 0.761, uv_champ 1 → 0.815 | 50.0 % sur 200 | rejeté |
| 648 | uv_ready 0.913 → 0.794, st_might 0.612 → 0.824, ev_might 0.63 → 0.537 | 50.3 % sur 400 | rejeté |
| 649 | uv_ready 0.913 → 1.452 | 50.3 % sur 200 | rejeté |
| 650 | st_hand 0.966 → 0.585, ev_units 0.287 → 0.247, uv_ready 0.913 → 1.272 | 47.0 % sur 200 | rejeté |
| 651 | play 1.2 → 1.363, st_might 0.612 → 0.473 | 49.5 % sur 200 | rejeté |
| 652 | ev_units 0.287 → 0.313, uv_kw 1.2 → 1.076 | 42.3 % sur 200 | rejeté |
| 653 | ev_might 0.63 → 0.566 | 49.0 % sur 200 | rejeté |
| 654 | ab 0.5 → 0.89, uv_ready 0.913 → 0.577 | 48.0 % sur 200 | rejeté |
| 655 | st_might 0.612 → 0.677 | 49.8 % sur 200 | rejeté |
| 656 | uv_champ 1 → 0.899 | 41.5 % sur 200 | rejeté |
| 657 | ev_might 0.63 → 0.722, ev_units 0.287 → 0.341 | 51.9 % sur 400 | rejeté |
| 658 | ev_drew 0.627 → 0.689 | 49.0 % sur 200 | rejeté |
| 659 | ev_drew 0.627 → 0.682, uv_ready 0.913 → 0.877 | 47.0 % sur 200 | rejeté |
| 660 | st_ctrl 2.033 → 1.712 | 49.3 % sur 200 | rejeté |
| 661 | remPen 0.617 → 0.483 | 50.0 % sur 400 | rejeté |
| 662 | uv_gank 0.696 → 0.909 | 51.5 % sur 400 | rejeté |
| 663 | st_ctrl 2.033 → 3.112 | 50.0 % sur 200 | rejeté |
| 664 | ab 0.5 → 0.468, ev_drew 0.627 → 0.523, uv_champ 1 → 0.797 | 47.0 % sur 200 | rejeté |
| 665 | uv_tank 1 → 0.754, ev_ctrl 1.597 → 2.053, ab 0.5 → 0.661 | 52.7 % sur 600 | rejeté |
| 666 | st_runes 0.491 → 0.397, uv_tank 1 → 1.616, remPen 0.617 → 0.493 | 48.0 % sur 200 | rejeté |
| 667 | uv_champ 1 → 1.075 | 49.8 % sur 200 | rejeté |
| 668 | uv_tank 1 → 1.327 | 43.8 % sur 200 | rejeté |
| 669 | st_near 1.385 → 1.708, ev_drew 0.627 → 0.646, ev_might 0.63 → 0.779 | 51.6 % sur 400 | rejeté |
| 670 | trap 0.26 → 0.176 | 50.9 % sur 400 | rejeté |
| 671 | st_might 0.612 → 0.386 | 51.9 % sur 400 | rejeté |
| 672 | st_hand 0.966 → 1.039, ev_drew 0.627 → 0.399 | 52.4 % sur 600 | rejeté |
| 673 | st_near 1.385 → 1.182, uv_kw 1.2 → 1.332 | 49.5 % sur 200 | rejeté |
| 674 | marginLethal 2.5 → 4.762 | 45.8 % sur 200 | rejeté |
| 675 | uv_ready 0.913 → 0.696, ev_drew 0.627 → 0.608 | 44.3 % sur 200 | rejeté |
| 676 | st_near 1.385 → 1.103 | 53.8 % sur 600 | rejeté |
| 677 | ev_ctrl 1.597 → 1.422, ev_drew 0.627 → 0.674 | 49.5 % sur 200 | rejeté |
| 678 | ev_units 0.287 → 0.187, marginLethal 2.5 → 2.039, uv_champ 1 → 1.027 | 45.3 % sur 200 | rejeté |
| 679 | margin 1.5 → 1.258, ev_might 0.63 → 0.998, st_hand 0.966 → 1.161 | 51.4 % sur 400 | rejeté |
| 680 | ev_might 0.63 → 0.461, uv_tank 1 → 0.628, ev_units 0.287 → 0.299 | 49.3 % sur 200 | rejeté |
| 681 | ev_units 0.287 → 0.288 | 51.3 % sur 400 | rejeté |
| 682 | ev_might 0.63 → 0.53, uv_kw 1.2 → 1.844 | 53.4 % sur 600 | rejeté |
| 683 | marginLethal 2.5 → 2.033 | 50.4 % sur 400 | rejeté |
| 684 | uv_ready 0.913 → 0.613, ev_drew 0.627 → 0.736, uv_tank 1 → 0.791 | 48.3 % sur 200 | rejeté |
| 685 | uv_ready 0.913 → 1.034 | 50.5 % sur 400 | rejeté |
| 686 | ev_units 0.287 → 0.235 | 48.5 % sur 200 | rejeté |
| 687 | uv_gank 0.696 → 0.789, uv_champ 1 → 1.161 | 55.8 % sur 600 | **adopté** |
| 688 | ev_ctrl 1.597 → 1.399 | 53.2 % sur 600 | rejeté |
| 689 | ev_ctrl 1.597 → 1.521, uv_ready 0.913 → 0.973, ev_drew 0.627 → 0.901 | 50.0 % sur 200 | rejeté |
| 690 | remPen 0.617 → 0.802, ev_might 0.63 → 0.508, st_hand 0.966 → 0.938 | 50.4 % sur 400 | rejeté |
| 691 | ev_ctrl 1.597 → 1.428, uv_kw 1.2 → 1.16 | 49.3 % sur 200 | rejeté |
| 692 | st_might 0.612 → 0.687, uv_adv 1.5 → 1.789 | 48.0 % sur 200 | rejeté |
| 693 | st_ctrl 2.033 → 1.98 | 50.0 % sur 200 | rejeté |
| 694 | ev_ctrl 1.597 → 2.078 | 50.8 % sur 400 | rejeté |
| 695 | st_hand 0.966 → 0.668 | 49.5 % sur 200 | rejeté |
| 696 | uv_adv 1.5 → 2.033 | 49.5 % sur 200 | rejeté |
| 697 | st_hand 0.966 → 1.353 | 48.8 % sur 200 | rejeté |
| 698 | ev_drew 0.627 → 0.714 | 50.1 % sur 400 | rejeté |
| 699 | uv_gank 0.789 → 0.718 | 52.3 % sur 400 | rejeté |
| 700 | uv_tank 1 → 1.347 | 47.8 % sur 200 | rejeté |
| 701 | ab 0.5 → 0.312 | 47.3 % sur 200 | rejeté |
| 702 | trap 0.26 → 0.267, ev_might 0.63 → 0.653, remPen 0.617 → 0.648 | 50.8 % sur 200 | rejeté |
| 703 | uv_tank 1 → 1.475, st_runes 0.491 → 0.307, ev_might 0.63 → 0.673 | 46.5 % sur 200 | rejeté |
| 704 | margin 1.5 → 1.97 | 49.9 % sur 400 | rejeté |
| 705 | uv_adv 1.5 → 1.363 | 47.3 % sur 200 | rejeté |
| 706 | st_runes 0.491 → 0.558, st_ctrl 2.033 → 1.021 | 51.8 % sur 400 | rejeté |
| 707 | trap 0.26 → 0.367, st_hand 0.966 → 0.95, uv_tank 1 → 0.881 | 45.8 % sur 200 | rejeté |
| 708 | ab 0.5 → 0.376, play 1.2 → 1.175, uv_ready 0.913 → 0.803 | 42.0 % sur 200 | rejeté |
| 709 | uv_adv 1.5 → 2.131 | 49.5 % sur 200 | rejeté |
| 710 | ab 0.5 → 0.315 | 50.0 % sur 200 | rejeté |
| 711 | st_might 0.612 → 0.797, uv_adv 1.5 → 1.229 | 47.5 % sur 200 | rejeté |
| 712 | st_runes 0.491 → 0.42, uv_adv 1.5 → 1.885, trap 0.26 → 0.15 | 42.5 % sur 200 | rejeté |
| 713 | st_ctrl 2.033 → 2.118, ev_might 0.63 → 0.913 | 50.5 % sur 400 | rejeté |
| 714 | st_near 1.385 → 0.637 | 51.4 % sur 400 | rejeté |
| 715 | st_might 0.612 → 0.799 | 47.0 % sur 200 | rejeté |
| 716 | uv_adv 1.5 → 1.845, st_might 0.612 → 0.492, uv_tank 1 → 0.648 | 50.8 % sur 200 | rejeté |
| 717 | st_near 1.385 → 1.322 | 51.1 % sur 400 | rejeté |
| 718 | margin 1.5 → 1.968, uv_adv 1.5 → 1.42, uv_champ 1.161 → 1.49 | 50.8 % sur 200 | rejeté |
| 719 | trap 0.26 → 0.249, st_might 0.612 → 0.514 | 46.0 % sur 200 | rejeté |
| 720 | st_hand 0.966 → 1.317 | 43.0 % sur 200 | rejeté |
| 721 | uv_champ 1.161 → 0.989, ab 0.5 → 0.576, uv_ready 0.913 → 0.599 | 46.8 % sur 200 | rejeté |
| 722 | ev_drew 0.627 → 0.433, ab 0.5 → 0.417, st_near 1.385 → 1.836 | 48.0 % sur 200 | rejeté |
| 723 | bv_gank 0.6 → 0.898, st_near 1.385 → 1.068 | 49.3 % sur 200 | rejeté |
| 724 | bv_gank 0.6 → 0.697 | 52.0 % sur 600 | rejeté |
| 725 | ev_units 0.287 → 0.225, ev_might 0.63 → 0.528 | 48.0 % sur 200 | rejeté |
| 726 | ev_units 0.287 → 0.266, bv_gank 0.6 → 0.58 | 47.0 % sur 200 | rejeté |
| 727 | ev_drew 0.627 → 1.321 | 50.4 % sur 400 | rejeté |
| 728 | st_hand 0.966 → 2.141, uv_kw 1.2 → 1.33, play 1.2 → 1.816 | 49.0 % sur 200 | rejeté |
| 729 | ev_ctrl 1.597 → 1.789, ev_units 0.287 → 0.255 | 49.0 % sur 200 | rejeté |
| 730 | ev_drew 0.627 → 0.495 | 46.8 % sur 200 | rejeté |
| 731 | ev_units 0.287 → 0.326, ev_drew 0.627 → 0.329 | 49.5 % sur 200 | rejeté |
| 732 | st_might 0.612 → 0.867 | 50.5 % sur 200 | rejeté |
| 733 | st_near 1.385 → 1.285, uv_ready 0.913 → 0.859 | 50.3 % sur 200 | rejeté |
| 734 | ev_units 0.287 → 0.258, remPen 0.617 → 0.577, margin 1.5 → 1.385 | 47.5 % sur 200 | rejeté |
| 735 | st_ctrl 2.033 → 2.481 | 51.8 % sur 400 | rejeté |
| 736 | st_near 1.385 → 1.922, uv_kw 1.2 → 1.23, trap 0.26 → 0.201 | 53.4 % sur 600 | rejeté |
| 737 | uv_champ 1.161 → 1.599 | 50.0 % sur 200 | rejeté |
| 738 | remPen 0.617 → 0.617, uv_kw 1.2 → 0.965, margin 1.5 → 1.575 | 49.0 % sur 200 | rejeté |
| 739 | ev_might 0.63 → 0.846, ev_drew 0.627 → 0.551 | 50.3 % sur 400 | rejeté |
| 740 | st_near 1.385 → 1.558, uv_tank 1 → 1.259 | 45.3 % sur 200 | rejeté |
| 741 | uv_kw 1.2 → 0.899, uv_tank 1 → 1.291, play 1.2 → 0.691 | 45.8 % sur 200 | rejeté |
| 742 | ev_drew 0.627 → 0.801, st_ctrl 2.033 → 1.569, remPen 0.617 → 0.654 | 49.5 % sur 200 | rejeté |
| 743 | uv_gank 0.789 → 0.686 | 41.8 % sur 200 | rejeté |
| 744 | uv_gank 0.789 → 0.551 | 51.6 % sur 400 | rejeté |
| 745 | ev_units 0.287 → 0.249 | 48.5 % sur 200 | rejeté |
| 746 | ev_ctrl 1.597 → 1.944, uv_adv 1.5 → 1.737 | 49.5 % sur 200 | rejeté |
| 747 | uv_ready 0.913 → 0.944 | 41.8 % sur 200 | rejeté |
| 748 | st_hand 0.966 → 1.166, ev_might 0.63 → 0.695 | 50.8 % sur 200 | rejeté |
| 749 | remPen 0.617 → 0.445, ab 0.5 → 0.499, bv_gank 0.6 → 0.439 | 51.3 % sur 400 | rejeté |
| 750 | st_ctrl 2.033 → 2.48, uv_adv 1.5 → 1.356 | 47.5 % sur 200 | rejeté |
| 751 | uv_adv 1.5 → 1.632, st_near 1.385 → 1.272, marginLethal 2.5 → 3.054 | 51.3 % sur 400 | rejeté |
| 752 | ev_might 0.63 → 0.597 | 48.5 % sur 200 | rejeté |
| 753 | uv_adv 1.5 → 1.057 | 46.0 % sur 200 | rejeté |
| 754 | ev_ctrl 1.597 → 2.65 | 48.5 % sur 200 | rejeté |
| 755 | st_might 0.612 → 0.501, bv_gank 0.6 → 0.821 | 49.4 % sur 400 | rejeté |
| 756 | ev_drew 0.627 → 0.843 | 48.8 % sur 200 | rejeté |
| 757 | uv_tank 1 → 0.608 | 48.5 % sur 200 | rejeté |
| 758 | uv_gank 0.789 → 1.742, st_hand 0.966 → 0.845 | 52.5 % sur 400 | rejeté |
| 759 | ev_ctrl 1.597 → 1.903, bv_gank 0.6 → 0.62, ev_drew 0.627 → 0.45 | 50.3 % sur 200 | rejeté |
| 760 | ev_drew 0.627 → 0.882, uv_champ 1.161 → 1.235, bv_gank 0.6 → 0.667 | 52.3 % sur 400 | rejeté |
| 761 | st_might 0.612 → 0.79 | 49.5 % sur 400 | rejeté |
| 762 | uv_ready 0.913 → 0.962, st_might 0.612 → 0.582 | 45.8 % sur 200 | rejeté |
| 763 | uv_gank 0.789 → 0.958 | 42.8 % sur 200 | rejeté |
| 764 | ev_ctrl 1.597 → 1.189, marginLethal 2.5 → 2.464, ev_units 0.287 → 0.343 | 50.8 % sur 200 | rejeté |
| 765 | uv_adv 1.5 → 1.205 | 47.3 % sur 200 | rejeté |
| 766 | st_hand 0.966 → 1.161, uv_kw 1.2 → 0.834, ev_ctrl 1.597 → 1.451 | 51.0 % sur 400 | rejeté |
| 767 | ev_drew 0.627 → 0.412, ev_ctrl 1.597 → 1.371, st_hand 0.966 → 1.372 | 49.9 % sur 400 | rejeté |
| 768 | bv_gank 0.6 → 0.791, uv_gank 0.789 → 0.57 | 49.5 % sur 200 | rejeté |
| 769 | ev_might 0.63 → 0.766, ev_units 0.287 → 0.354 | 52.6 % sur 400 | rejeté |
| 770 | uv_kw 1.2 → 1.52 | 43.0 % sur 200 | rejeté |
| 771 | st_might 0.612 → 0.712, st_ctrl 2.033 → 1.97 | 48.6 % sur 400 | rejeté |
| 772 | ev_might 0.63 → 1.009 | 48.0 % sur 200 | rejeté |
| 773 | uv_ready 0.913 → 0.876, ev_ctrl 1.597 → 0.935 | 43.3 % sur 200 | rejeté |
| 774 | trap 0.26 → 0.251, uv_adv 1.5 → 2.432, st_runes 0.491 → 0.594 | 43.8 % sur 200 | rejeté |
| 775 | uv_gank 0.789 → 0.627 | 46.8 % sur 200 | rejeté |
| 776 | ev_might 0.63 → 0.607, bv_gank 0.6 → 0.589 | 42.8 % sur 200 | rejeté |
| 777 | ev_drew 0.627 → 0.695, trap 0.26 → 0.234 | 49.9 % sur 400 | rejeté |
| 778 | st_near 1.385 → 1.903, st_runes 0.491 → 0.585 | 50.8 % sur 200 | rejeté |
| 779 | ev_might 0.63 → 0.487, bv_gank 0.6 → 0.371, ev_drew 0.627 → 0.656 | 43.5 % sur 200 | rejeté |
| 780 | bv_gank 0.6 → 0.725 | 48.0 % sur 200 | rejeté |
| 781 | margin 1.5 → 1.842, st_hand 0.966 → 0.924, ab 0.5 → 0.487 | 51.4 % sur 400 | rejeté |
| 782 | uv_kw 1.2 → 1.552 | 48.8 % sur 200 | rejeté |
| 783 | ev_drew 0.627 → 0.665, st_runes 0.491 → 0.464, marginLethal 2.5 → 2.45 | 46.5 % sur 200 | rejeté |
| 784 | ev_might 0.63 → 0.608, ev_units 0.287 → 0.265 | 52.6 % sur 400 | rejeté |
| 785 | bv_gank 0.6 → 0.826 | 52.5 % sur 400 | rejeté |
| 786 | uv_champ 1.161 → 2.044, st_might 0.612 → 0.576 | 48.9 % sur 400 | rejeté |
| 787 | st_ctrl 2.033 → 2.686, trap 0.26 → 0.236 | 48.0 % sur 200 | rejeté |
| 788 | uv_tank 1 → 0.669 | 50.0 % sur 200 | rejeté |
| 789 | uv_champ 1.161 → 1.218, uv_gank 0.789 → 0.793, uv_kw 1.2 → 1.149 | 46.0 % sur 200 | rejeté |
| 790 | uv_adv 1.5 → 2.176 | 52.8 % sur 600 | rejeté |
| 791 | uv_kw 1.2 → 0.904, margin 1.5 → 2.063 | 48.6 % sur 400 | rejeté |
| 792 | uv_adv 1.5 → 0.836 | 48.5 % sur 200 | rejeté |
| 793 | play 1.2 → 1.259, st_hand 0.966 → 0.727 | 52.8 % sur 600 | rejeté |
| 794 | bv_gank 0.6 → 0.686, st_might 0.612 → 0.508 | 47.0 % sur 200 | rejeté |
| 795 | uv_gank 0.789 → 0.666 | 49.9 % sur 400 | rejeté |
| 796 | st_ctrl 2.033 → 1.911, ab 0.5 → 0.505 | 51.3 % sur 400 | rejeté |
| 797 | uv_gank 0.789 → 0.581, ev_ctrl 1.597 → 1.602 | 48.5 % sur 200 | rejeté |
| 798 | ab 0.5 → 0.997, bv_gank 0.6 → 1.135 | 49.0 % sur 200 | rejeté |
| 799 | ev_might 0.63 → 0.75 | 52.5 % sur 400 | rejeté |
| 800 | uv_kw 1.2 → 1.421, ab 0.5 → 0.521, st_ctrl 2.033 → 1.493 | 49.0 % sur 200 | rejeté |
| 801 | ev_ctrl 1.597 → 1.884 | 49.5 % sur 200 | rejeté |
| 802 | uv_ready 0.913 → 0.677 | 49.0 % sur 200 | rejeté |
| 803 | st_might 0.612 → 0.448, uv_tank 1 → 1.58 | 52.9 % sur 400 | rejeté |
| 804 | ev_ctrl 1.597 → 1.479 | 48.8 % sur 200 | rejeté |
| 805 | ev_might 0.63 → 0.821, st_ctrl 2.033 → 1.707 | 52.1 % sur 400 | rejeté |
| 806 | trap 0.26 → 0.221, st_ctrl 2.033 → 2.806, st_runes 0.491 → 0.553 | 46.3 % sur 200 | rejeté |
| 807 | ab 0.5 → 0.479, uv_adv 1.5 → 1.589 | 47.3 % sur 200 | rejeté |
| 808 | ev_drew 0.627 → 0.693 | 49.6 % sur 400 | rejeté |
| 809 | st_near 1.385 → 1.762, uv_adv 1.5 → 1.975 | 46.0 % sur 200 | rejeté |
| 810 | uv_tank 1 → 1.232, bv_gank 0.6 → 0.659, st_might 0.612 → 0.497 | 50.9 % sur 400 | rejeté |
| 811 | uv_adv 1.5 → 1.787, uv_gank 0.789 → 0.542, uv_ready 0.913 → 1.183 | 48.5 % sur 200 | rejeté |
| 812 | uv_tank 1 → 1.009, uv_adv 1.5 → 1.623, uv_gank 0.789 → 0.993 | 49.5 % sur 400 | rejeté |
| 813 | st_runes 0.491 → 0.429 | 47.5 % sur 200 | rejeté |
| 814 | uv_ready 0.913 → 0.58 | 52.6 % sur 400 | rejeté |
| 815 | uv_gank 0.789 → 0.333 | 50.5 % sur 200 | rejeté |
| 816 | uv_champ 1.161 → 1.439, ev_units 0.287 → 0.255, ev_drew 0.627 → 0.677 | 50.0 % sur 200 | rejeté |
| 817 | ev_might 0.63 → 0.558, ev_units 0.287 → 0.182, uv_adv 1.5 → 1.569 | 52.3 % sur 600 | rejeté |
| 818 | uv_champ 1.161 → 1.305, st_might 0.612 → 0.31, ev_ctrl 1.597 → 1.434 | 48.0 % sur 200 | rejeté |
| 819 | ev_drew 0.627 → 0.593 | 46.3 % sur 200 | rejeté |
| 820 | st_hand 0.966 → 0.984 | 44.0 % sur 200 | rejeté |
| 821 | uv_champ 1.161 → 1.104, st_might 0.612 → 0.537, st_hand 0.966 → 0.764 | 52.8 % sur 600 | rejeté |
| 822 | ab 0.5 → 0.622 | 48.8 % sur 200 | rejeté |
| 823 | uv_ready 0.913 → 0.758, uv_adv 1.5 → 1.016 | 50.0 % sur 200 | rejeté |
| 824 | ev_ctrl 1.597 → 2.275 | 46.5 % sur 200 | rejeté |
| 825 | st_runes 0.491 → 0.407, ev_might 0.63 → 0.8, remPen 0.617 → 0.524 | 44.5 % sur 200 | rejeté |
| 826 | ev_drew 0.627 → 0.586, uv_ready 0.913 → 0.969 | 49.0 % sur 200 | rejeté |
| 827 | ev_might 0.63 → 0.506, uv_kw 1.2 → 1.169 | 50.3 % sur 200 | rejeté |
| 828 | st_might 0.612 → 0.728 | 47.8 % sur 200 | rejeté |
| 829 | ev_ctrl 1.597 → 1.737, st_might 0.612 → 0.468, uv_kw 1.2 → 1.11 | 48.0 % sur 200 | rejeté |
| 830 | ev_units 0.287 → 0.148 | 48.0 % sur 200 | rejeté |
| 831 | margin 1.5 → 1.879, uv_tank 1 → 0.948 | 46.0 % sur 200 | rejeté |
| 832 | st_ctrl 2.033 → 3.22, ev_ctrl 1.597 → 1.976 | 52.4 % sur 600 | rejeté |
| 833 | uv_kw 1.2 → 0.79 | 49.4 % sur 400 | rejeté |
| 834 | bv_gank 0.6 → 0.548, ev_units 0.287 → 0.32, uv_gank 0.789 → 0.435 | 50.1 % sur 400 | rejeté |
| 835 | st_might 0.612 → 0.822, ev_units 0.287 → 0.263 | 46.8 % sur 200 | rejeté |
| 836 | ev_drew 0.627 → 0.666 | 48.0 % sur 200 | rejeté |
| 837 | st_near 1.385 → 1.657, trap 0.26 → 0.443, ev_drew 0.627 → 0.867 | 46.3 % sur 200 | rejeté |
| 838 | ab 0.5 → 0.441, ev_might 0.63 → 0.685, uv_adv 1.5 → 1.226 | 50.8 % sur 200 | rejeté |
| 839 | ev_drew 0.627 → 0.522 | 47.5 % sur 200 | rejeté |
| 840 | marginLethal 2.5 → 2.148, uv_kw 1.2 → 0.886 | 46.8 % sur 200 | rejeté |
| 841 | ev_might 0.63 → 0.386 | 49.3 % sur 200 | rejeté |
| 842 | st_ctrl 2.033 → 1.738, play 1.2 → 1.868, st_near 1.385 → 0.989 | 46.8 % sur 200 | rejeté |
| 843 | ev_drew 0.627 → 0.403, st_hand 0.966 → 1.838 | 52.3 % sur 400 | rejeté |
| 844 | st_might 0.612 → 0.6, uv_adv 1.5 → 1.605 | 52.5 % sur 400 | rejeté |
| 845 | uv_champ 1.161 → 1.362, st_near 1.385 → 2.145, ev_units 0.287 → 0.329 | 47.5 % sur 200 | rejeté |
| 846 | uv_gank 0.789 → 1.037, uv_tank 1 → 0.86, st_ctrl 2.033 → 1.457 | 53.3 % sur 600 | rejeté |
| 847 | ev_might 0.63 → 0.616, st_hand 0.966 → 0.986 | 51.6 % sur 400 | rejeté |
| 848 | st_might 0.612 → 0.377, ev_drew 0.627 → 0.576, uv_ready 0.913 → 1.092 | 51.4 % sur 400 | rejeté |
| 849 | uv_ready 0.913 → 0.911 | 47.0 % sur 200 | rejeté |
| 850 | st_might 0.612 → 1.048, bv_gank 0.6 → 0.426 | 46.3 % sur 200 | rejeté |
| 851 | ev_might 0.63 → 1.053, st_might 0.612 → 0.673, uv_champ 1.161 → 1.724 | 50.5 % sur 200 | rejeté |
| 852 | trap 0.26 → 0.319, st_hand 0.966 → 1.052 | 51.3 % sur 400 | rejeté |
| 853 | uv_adv 1.5 → 1.774 | 50.5 % sur 400 | rejeté |
| 854 | st_might 0.612 → 0.607 | 54.3 % sur 600 | rejeté |
| 855 | uv_kw 1.2 → 2.023, st_hand 0.966 → 1.27, uv_champ 1.161 → 1.515 | 50.0 % sur 200 | rejeté |
| 856 | ev_might 0.63 → 0.739, uv_gank 0.789 → 1.139 | 49.0 % sur 200 | rejeté |
| 857 | bv_gank 0.6 → 0.283, ev_units 0.287 → 0.216, uv_gank 0.789 → 0.91 | 52.0 % sur 600 | rejeté |
| 858 | st_might 0.612 → 0.549 | 47.3 % sur 200 | rejeté |
| 859 | st_hand 0.966 → 1.217, st_might 0.612 → 0.585, play 1.2 → 0.917 | 46.5 % sur 200 | rejeté |
| 860 | uv_champ 1.161 → 1.333, uv_ready 0.913 → 0.572 | 43.0 % sur 200 | rejeté |
| 861 | uv_gank 0.789 → 0.929, uv_ready 0.913 → 0.598, ev_drew 0.627 → 0.51 | 52.4 % sur 400 | rejeté |
| 862 | st_ctrl 2.033 → 2.147 | 50.0 % sur 200 | rejeté |
| 863 | marginLethal 2.5 → 3.958, st_ctrl 2.033 → 2.022 | 52.1 % sur 400 | rejeté |
| 864 | uv_ready 0.913 → 0.757 | 52.5 % sur 400 | rejeté |
| 865 | uv_adv 1.5 → 1.243 | 48.5 % sur 200 | rejeté |
| 866 | st_hand 0.966 → 1.42 | 46.0 % sur 200 | rejeté |
| 867 | st_runes 0.491 → 0.315, ev_ctrl 1.597 → 2.369 | 53.3 % sur 600 | rejeté |
| 868 | st_might 0.612 → 1.066, ev_ctrl 1.597 → 2.394 | 48.3 % sur 400 | rejeté |
| 869 | uv_adv 1.5 → 1.264, trap 0.26 → 0.267 | 48.8 % sur 200 | rejeté |
| 870 | ev_ctrl 1.597 → 2.419, ev_drew 0.627 → 0.394, remPen 0.617 → 0.429 | 51.3 % sur 400 | rejeté |
| 871 | st_ctrl 2.033 → 1.618, ev_ctrl 1.597 → 1.417 | 51.5 % sur 400 | rejeté |
| 872 | marginLethal 2.5 → 2.714, play 1.2 → 1.547 | 54.8 % sur 600 | **adopté** |
| 873 | ev_ctrl 1.597 → 0.903, uv_ready 0.913 → 1.141, uv_kw 1.2 → 0.946 | 49.5 % sur 200 | rejeté |
| 874 | ev_ctrl 1.597 → 2.257 | 52.0 % sur 400 | rejeté |
| 875 | ev_drew 0.627 → 0.698 | 51.9 % sur 400 | rejeté |
| 876 | ev_drew 0.627 → 0.514 | 49.8 % sur 200 | rejeté |
| 877 | uv_tank 1 → 1.059, ev_drew 0.627 → 0.567, st_runes 0.491 → 0.686 | 49.5 % sur 200 | rejeté |
| 878 | margin 1.5 → 0.763, ev_might 0.63 → 0.558, marginLethal 2.714 → 3.61 | 52.9 % sur 400 | rejeté |
| 879 | st_ctrl 2.033 → 2.332, st_near 1.385 → 1.448, ab 0.5 → 0.387 | 51.8 % sur 600 | rejeté |
| 880 | ev_drew 0.627 → 0.896, uv_champ 1.161 → 0.973, margin 1.5 → 0.781 | 48.0 % sur 200 | rejeté |
| 881 | uv_gank 0.789 → 0.436 | 50.3 % sur 200 | rejeté |
| 882 | uv_adv 1.5 → 0.884 | 45.5 % sur 200 | rejeté |
| 883 | uv_adv 1.5 → 1.395, ev_ctrl 1.597 → 1.754 | 48.0 % sur 200 | rejeté |
| 884 | play 1.547 → 2.397 | 49.5 % sur 200 | rejeté |
| 885 | bv_gank 0.6 → 0.65, uv_adv 1.5 → 1.489 | 53.2 % sur 600 | rejeté |
| 886 | st_runes 0.491 → 0.508, uv_ready 0.913 → 1.075 | 48.9 % sur 400 | rejeté |
| 887 | st_near 1.385 → 0.978, uv_tank 1 → 1.051, trap 0.26 → 0.322 | 46.6 % sur 400 | rejeté |
| 888 | uv_gank 0.789 → 0.683, st_might 0.612 → 0.633, uv_champ 1.161 → 1.438 | 45.8 % sur 200 | rejeté |
| 889 | remPen 0.617 → 0.524 | 51.9 % sur 600 | rejeté |
| 890 | uv_champ 1.161 → 0.902, uv_tank 1 → 1.028, trap 0.26 → 0.331 | 50.3 % sur 200 | rejeté |
| 891 | ev_drew 0.627 → 0.886 | 47.5 % sur 200 | rejeté |
| 892 | ab 0.5 → 0.353, st_ctrl 2.033 → 2.171 | 50.3 % sur 200 | rejeté |
| 893 | st_hand 0.966 → 1.175 | 53.8 % sur 600 | rejeté |
| 894 | ev_units 0.287 → 0.189, ev_ctrl 1.597 → 0.939 | 48.0 % sur 200 | rejeté |
| 895 | uv_ready 0.913 → 1.17 | 51.3 % sur 600 | rejeté |
| 896 | play 1.547 → 2.909 | 51.9 % sur 400 | rejeté |
| 897 | st_ctrl 2.033 → 1.338, st_might 0.612 → 0.731, st_near 1.385 → 1.236 | 51.1 % sur 400 | rejeté |
| 898 | uv_ready 0.913 → 1.452, trap 0.26 → 0.255 | 50.9 % sur 400 | rejeté |
| 899 | ev_drew 0.627 → 0.633, uv_ready 0.913 → 0.76 | 46.5 % sur 200 | rejeté |
| 900 | ev_drew 0.627 → 0.561 | 47.0 % sur 200 | rejeté |
| 901 | ev_might 0.63 → 0.75, st_hand 0.966 → 1.256, uv_kw 1.2 → 1.155 | 50.0 % sur 200 | rejeté |
| 902 | st_ctrl 2.033 → 1.21, bv_gank 0.6 → 0.627 | 50.9 % sur 400 | rejeté |
| 903 | margin 1.5 → 1.428, st_near 1.385 → 1.813, uv_kw 1.2 → 0.933 | 49.3 % sur 200 | rejeté |
| 904 | ev_ctrl 1.597 → 1.804 | 48.8 % sur 200 | rejeté |
| 905 | trap 0.26 → 0.259, ev_ctrl 1.597 → 1.687 | 51.3 % sur 400 | rejeté |
| 906 | st_runes 0.491 → 0.434 | 48.5 % sur 200 | rejeté |
| 907 | st_might 0.612 → 0.373 | 52.0 % sur 400 | rejeté |
| 908 | ev_might 0.63 → 0.496 | 45.0 % sur 200 | rejeté |
| 909 | ev_might 0.63 → 0.707, trap 0.26 → 0.258, ev_units 0.287 → 0.399 | 49.0 % sur 400 | rejeté |
| 910 | ev_drew 0.627 → 0.582, play 1.547 → 1.42 | 52.6 % sur 400 | rejeté |
| 911 | uv_kw 1.2 → 0.772, ev_drew 0.627 → 0.744 | 50.0 % sur 200 | rejeté |
| 912 | trap 0.26 → 0.282, st_might 0.612 → 0.687 | 49.5 % sur 200 | rejeté |
| 913 | st_ctrl 2.033 → 1.954, bv_gank 0.6 → 0.624 | 45.5 % sur 200 | rejeté |
| 914 | uv_adv 1.5 → 1.326, ev_drew 0.627 → 0.862, st_runes 0.491 → 0.627 | 48.8 % sur 200 | rejeté |
| 915 | bv_gank 0.6 → 0.675 | 47.8 % sur 200 | rejeté |
| 916 | margin 1.5 → 1.153 | 50.5 % sur 200 | rejeté |
| 917 | st_might 0.612 → 0.635, st_hand 0.966 → 1.322 | 48.5 % sur 200 | rejeté |
| 918 | st_runes 0.491 → 0.523, ev_ctrl 1.597 → 1.702, uv_gank 0.789 → 0.773 | 49.8 % sur 200 | rejeté |
| 919 | bv_gank 0.6 → 0.433 | 48.0 % sur 200 | rejeté |
| 920 | st_near 1.385 → 1.518 | 50.0 % sur 200 | rejeté |
| 921 | ev_might 0.63 → 0.597 | 49.3 % sur 200 | rejeté |
| 922 | uv_adv 1.5 → 1.67 | 51.9 % sur 400 | rejeté |
| 923 | play 1.547 → 2.518 | 52.4 % sur 400 | rejeté |
| 924 | st_ctrl 2.033 → 2.385, uv_tank 1 → 0.751, st_near 1.385 → 1.001 | 49.5 % sur 200 | rejeté |
| 925 | ev_units 0.287 → 0.217, play 1.547 → 0.997, st_runes 0.491 → 0.386 | 47.5 % sur 200 | rejeté |
| 926 | uv_champ 1.161 → 2.446, st_might 0.612 → 0.509, ev_might 0.63 → 0.469 | 53.3 % sur 600 | rejeté |
| 927 | ev_drew 0.627 → 0.73, uv_ready 0.913 → 0.758, ev_might 0.63 → 0.715 | 52.3 % sur 400 | rejeté |
| 928 | st_hand 0.966 → 0.954, uv_gank 0.789 → 0.536 | 49.0 % sur 200 | rejeté |
| 929 | ev_might 0.63 → 0.715, uv_adv 1.5 → 1.784 | 51.3 % sur 400 | rejeté |
| 930 | st_near 1.385 → 1.285 | 49.8 % sur 200 | rejeté |
| 931 | uv_gank 0.789 → 0.778, uv_adv 1.5 → 1.991 | 46.8 % sur 200 | rejeté |
| 932 | st_hand 0.966 → 0.645, uv_tank 1 → 0.992 | 45.8 % sur 200 | rejeté |
| 933 | ev_ctrl 1.597 → 1.697, ev_drew 0.627 → 0.499 | 51.4 % sur 400 | rejeté |
| 934 | margin 1.5 → 0.978, ev_units 0.287 → 0.274, st_hand 0.966 → 1.027 | 52.8 % sur 400 | rejeté |
| 935 | uv_adv 1.5 → 1.847, uv_ready 0.913 → 0.986 | 47.8 % sur 200 | rejeté |
| 936 | st_might 0.612 → 0.489, ev_might 0.63 → 0.62, st_runes 0.491 → 0.927 | 50.8 % sur 200 | rejeté |
| 937 | ev_might 0.63 → 0.573 | 46.0 % sur 200 | rejeté |
| 938 | st_near 1.385 → 1.24 | 50.0 % sur 400 | rejeté |
| 939 | st_might 0.612 → 0.462 | 50.8 % sur 200 | rejeté |
| 940 | ev_might 0.63 → 0.509, ev_units 0.287 → 0.22, ev_ctrl 1.597 → 1.278 | 45.5 % sur 200 | rejeté |
| 941 | uv_kw 1.2 → 1.234, ev_units 0.287 → 0.208, margin 1.5 → 1.131 | 53.0 % sur 600 | rejeté |
| 942 | st_hand 0.966 → 1.548, st_might 0.612 → 0.856, play 1.547 → 1.531 | 50.0 % sur 200 | rejeté |
| 943 | st_runes 0.491 → 0.771, ev_might 0.63 → 0.976, remPen 0.617 → 0.85 | 51.4 % sur 400 | rejeté |
| 944 | st_hand 0.966 → 1.353, st_might 0.612 → 0.516 | 44.0 % sur 200 | rejeté |
| 945 | marginLethal 2.714 → 4.19, uv_champ 1.161 → 1.114 | 42.8 % sur 200 | rejeté |
| 946 | st_might 0.612 → 0.55, st_near 1.385 → 1.019, remPen 0.617 → 0.58 | 48.0 % sur 200 | rejeté |
| 947 | ev_drew 0.627 → 0.494 | 51.6 % sur 400 | rejeté |
| 948 | st_might 0.612 → 0.513, st_ctrl 2.033 → 2.548 | 51.8 % sur 400 | rejeté |
| 949 | bv_gank 0.6 → 0.553, remPen 0.617 → 0.616, st_near 1.385 → 0.861 | 52.6 % sur 400 | rejeté |
| 950 | uv_champ 1.161 → 0.903, ev_might 0.63 → 0.716 | 50.3 % sur 400 | rejeté |
| 951 | marginLethal 2.714 → 2.651 | 50.0 % sur 200 | rejeté |
| 952 | uv_champ 1.161 → 1.043 | 52.6 % sur 400 | rejeté |
| 953 | uv_ready 0.913 → 1.026, uv_adv 1.5 → 1.981 | 48.5 % sur 400 | rejeté |
| 954 | st_near 1.385 → 1.956, st_might 0.612 → 0.925 | 50.8 % sur 400 | rejeté |
| 955 | ev_ctrl 1.597 → 1.813, ev_units 0.287 → 0.256 | 49.8 % sur 400 | rejeté |
| 956 | ev_might 0.63 → 0.955 | 50.3 % sur 200 | rejeté |
| 957 | ev_drew 0.627 → 0.538 | 50.5 % sur 200 | rejeté |
| 958 | uv_champ 1.161 → 1.931, st_runes 0.491 → 0.514, remPen 0.617 → 0.624 | 50.3 % sur 400 | rejeté |
| 959 | st_ctrl 2.033 → 2.086 | 49.3 % sur 200 | rejeté |
| 960 | uv_champ 1.161 → 2.584, marginLethal 2.714 → 1.873, ev_ctrl 1.597 → 1.738 | 49.8 % sur 200 | rejeté |
| 961 | trap 0.26 → 0.293, uv_adv 1.5 → 2.28 | 49.3 % sur 200 | rejeté |
| 962 | ev_drew 0.627 → 0.65 | 49.3 % sur 200 | rejeté |
| 963 | remPen 0.617 → 0.93 | 48.3 % sur 400 | rejeté |
| 964 | remPen 0.617 → 0.543, uv_tank 1 → 1.101, st_hand 0.966 → 0.754 | 45.8 % sur 200 | rejeté |
| 965 | uv_kw 1.2 → 0.783 | 49.0 % sur 200 | rejeté |
| 966 | st_might 0.612 → 0.57, uv_adv 1.5 → 0.648 | 52.5 % sur 600 | rejeté |
| 967 | ev_drew 0.627 → 0.956 | 49.5 % sur 200 | rejeté |
| 968 | uv_adv 1.5 → 1.667, ab 0.5 → 0.474, st_ctrl 2.033 → 2.382 | 52.5 % sur 400 | rejeté |
| 969 | trap 0.26 → 0.242, uv_champ 1.161 → 1.133, ev_ctrl 1.597 → 2.664 | 48.5 % sur 200 | rejeté |
| 970 | ev_drew 0.627 → 0.434, uv_champ 1.161 → 1.235 | 50.0 % sur 200 | rejeté |
| 971 | st_near 1.385 → 1.778, ev_units 0.287 → 0.488 | 50.4 % sur 400 | rejeté |
| 972 | uv_champ 1.161 → 1.612 | 48.0 % sur 200 | rejeté |
| 973 | ev_units 0.287 → 0.234, st_runes 0.491 → 0.658, ab 0.5 → 0.867 | 49.3 % sur 200 | rejeté |
| 974 | ev_units 0.287 → 0.227 | 49.9 % sur 400 | rejeté |
| 975 | ev_units 0.287 → 0.491 | 48.8 % sur 400 | rejeté |
| 976 | ev_ctrl 1.597 → 1.072, uv_gank 0.789 → 0.59, remPen 0.617 → 0.669 | 50.8 % sur 600 | rejeté |
| 977 | st_near 1.385 → 2.512, remPen 0.617 → 0.56 | 49.5 % sur 200 | rejeté |
| 978 | uv_kw 1.2 → 1.439, ev_ctrl 1.597 → 1.547, st_near 1.385 → 1.486 | 46.8 % sur 200 | rejeté |
| 979 | play 1.547 → 1.517, ev_drew 0.627 → 0.736, uv_ready 0.913 → 1.237 | 50.9 % sur 400 | rejeté |
| 980 | margin 1.5 → 1.601, ev_might 0.63 → 0.748 | 46.5 % sur 200 | rejeté |
| 981 | st_hand 0.966 → 0.772, ev_might 0.63 → 0.497, st_runes 0.491 → 0.57 | 52.8 % sur 400 | rejeté |
| 982 | ev_units 0.287 → 0.246 | 51.3 % sur 400 | rejeté |
| 983 | uv_adv 1.5 → 1.495, st_hand 0.966 → 0.849, uv_kw 1.2 → 0.751 | 46.3 % sur 200 | rejeté |
| 984 | ev_ctrl 1.597 → 1.59 | 47.8 % sur 200 | rejeté |
| 985 | ev_drew 0.627 → 0.825 | 47.5 % sur 200 | rejeté |
| 986 | ev_drew 0.627 → 0.446, st_might 0.612 → 1.318 | 51.9 % sur 600 | rejeté |
| 987 | uv_gank 0.789 → 1.224 | 48.5 % sur 200 | rejeté |
| 988 | margin 1.5 → 1.14 | 50.5 % sur 400 | rejeté |
| 989 | uv_ready 0.913 → 0.811, ev_drew 0.627 → 0.417, st_hand 0.966 → 0.711 | 52.5 % sur 400 | rejeté |
| 990 | trap 0.26 → 0.188, st_hand 0.966 → 0.753, ev_ctrl 1.597 → 1.192 | 51.3 % sur 400 | rejeté |
| 991 | st_ctrl 2.033 → 2.396, uv_gank 0.789 → 1.261 | 47.0 % sur 200 | rejeté |
| 992 | st_hand 0.966 → 1.054, margin 1.5 → 2.105 | 50.4 % sur 400 | rejeté |
| 993 | trap 0.26 → 0.319 | 48.5 % sur 200 | rejeté |
| 994 | uv_adv 1.5 → 1.09 | 48.8 % sur 200 | rejeté |
| 995 | ab 0.5 → 0.572, bv_gank 0.6 → 0.888 | 54.3 % sur 600 | rejeté |
| 996 | marginLethal 2.714 → 2.187, ev_units 0.287 → 0.352, uv_adv 1.5 → 1.646 | 52.6 % sur 400 | rejeté |
| 997 | uv_tank 1 → 0.65, st_might 0.612 → 0.792, play 1.547 → 1.155 | 49.8 % sur 200 | rejeté |
| 998 | st_ctrl 2.033 → 1.608 | 47.8 % sur 200 | rejeté |
| 999 | st_runes 0.491 → 0.758, ev_drew 0.627 → 0.603 | 52.3 % sur 600 | rejeté |
| 1000 | trap 0.26 → 0.225, ab 0.5 → 0.331 | 48.8 % sur 200 | rejeté |
| 1001 | ev_might 0.63 → 0.502 | 50.0 % sur 200 | rejeté |
| 1002 | st_ctrl 2.033 → 2.075, remPen 0.617 → 0.522, st_near 1.385 → 1.181 | 48.3 % sur 200 | rejeté |
| 1003 | uv_gank 0.789 → 0.703, ab 0.5 → 0.647, st_hand 0.966 → 1.024 | 39.8 % sur 200 | rejeté |
| 1004 | bv_gank 0.6 → 0.557, uv_tank 1 → 1.225 | 47.5 % sur 200 | rejeté |
| 1005 | st_might 0.612 → 0.6, st_ctrl 2.033 → 2.335 | 46.0 % sur 200 | rejeté |
| 1006 | uv_champ 1.161 → 1.088, st_might 0.612 → 1.067, play 1.547 → 1.427 | 52.8 % sur 400 | rejeté |
| 1007 | uv_adv 1.5 → 1.809 | 50.3 % sur 600 | rejeté |
| 1008 | st_ctrl 2.033 → 2.387, uv_ready 0.913 → 0.537, ab 0.5 → 0.438 | 52.5 % sur 600 | rejeté |
| 1009 | st_near 1.385 → 1.975, trap 0.26 → 0.259 | 52.8 % sur 400 | rejeté |
| 1010 | ev_drew 0.627 → 1.115 | 52.6 % sur 600 | rejeté |
| 1011 | uv_kw 1.2 → 1.491 | 51.5 % sur 400 | rejeté |
| 1012 | uv_gank 0.789 → 0.554 | 50.8 % sur 400 | rejeté |
| 1013 | uv_tank 1 → 1.193 | 49.5 % sur 200 | rejeté |
| 1014 | st_hand 0.966 → 0.974, ev_ctrl 1.597 → 1.298 | 48.8 % sur 200 | rejeté |
| 1015 | uv_champ 1.161 → 1.206, remPen 0.617 → 0.365, uv_adv 1.5 → 1.202 | 48.0 % sur 200 | rejeté |
| 1016 | ev_might 0.63 → 0.755, ev_ctrl 1.597 → 2.113, ev_drew 0.627 → 0.605 | 52.1 % sur 400 | rejeté |
| 1017 | ab 0.5 → 0.529, uv_tank 1 → 1.017 | 50.1 % sur 400 | rejeté |
| 1018 | ev_might 0.63 → 0.954 | 48.8 % sur 200 | rejeté |
| 1019 | uv_champ 1.161 → 0.967, st_near 1.385 → 1.271 | 50.3 % sur 400 | rejeté |
| 1020 | bv_gank 0.6 → 0.341, ev_drew 0.627 → 0.775 | 46.3 % sur 200 | rejeté |
| 1021 | ev_ctrl 1.597 → 1.466 | 51.1 % sur 600 | rejeté |
| 1022 | ev_drew 0.627 → 0.389, st_might 0.612 → 0.442 | 49.5 % sur 200 | rejeté |
| 1023 | bv_gank 0.6 → 0.969, st_hand 0.966 → 0.91, play 1.547 → 1.36 | 48.5 % sur 400 | rejeté |
| 1024 | marginLethal 2.714 → 5.148, margin 1.5 → 1.031 | 47.0 % sur 200 | rejeté |
| 1025 | uv_adv 1.5 → 1.828 | 49.5 % sur 200 | rejeté |
| 1026 | st_hand 0.966 → 0.619, ev_units 0.287 → 0.38 | 47.5 % sur 200 | rejeté |
| 1027 | uv_tank 1 → 1.242, uv_champ 1.161 → 0.542, marginLethal 2.714 → 2.938 | 52.1 % sur 400 | rejeté |
| 1028 | ev_ctrl 1.597 → 1.448, st_runes 0.491 → 0.69 | 49.0 % sur 200 | rejeté |
| 1029 | ev_ctrl 1.597 → 1.581, ev_drew 0.627 → 0.534 | 47.0 % sur 200 | rejeté |
| 1030 | uv_adv 1.5 → 1.241, ev_might 0.63 → 0.86 | 47.0 % sur 200 | rejeté |
| 1031 | st_ctrl 2.033 → 2.875 | 49.8 % sur 400 | rejeté |
| 1032 | st_hand 0.966 → 1.241, ev_might 0.63 → 0.726, uv_tank 1 → 1.403 | 51.3 % sur 400 | rejeté |
| 1033 | margin 1.5 → 1.93, uv_champ 1.161 → 0.804 | 41.3 % sur 200 | rejeté |
| 1034 | uv_adv 1.5 → 1.306, remPen 0.617 → 0.345 | 49.8 % sur 200 | rejeté |
| 1035 | ev_might 0.63 → 0.587 | 49.5 % sur 200 | rejeté |
| 1036 | st_near 1.385 → 1.338, ev_might 0.63 → 0.655 | 52.3 % sur 600 | rejeté |
| 1037 | ev_might 0.63 → 0.36 | 47.0 % sur 200 | rejeté |
| 1038 | st_near 1.385 → 2.287 | 49.3 % sur 200 | rejeté |
| 1039 | st_near 1.385 → 0.958 | 48.0 % sur 200 | rejeté |
| 1040 | uv_tank 1 → 1.023, uv_ready 0.913 → 0.68 | 51.9 % sur 400 | rejeté |
| 1041 | ev_might 0.63 → 1.107, st_runes 0.491 → 0.341 | 52.6 % sur 400 | rejeté |
| 1042 | ev_might 0.63 → 0.524, uv_ready 0.913 → 0.558 | 48.0 % sur 200 | rejeté |
| 1043 | st_ctrl 2.033 → 2.384 | 52.0 % sur 400 | rejeté |
| 1044 | margin 1.5 → 0.911, uv_gank 0.789 → 1.021, marginLethal 2.714 → 2.124 | 47.8 % sur 200 | rejeté |
| 1045 | ev_drew 0.627 → 0.935, st_runes 0.491 → 0.724, st_hand 0.966 → 0.919 | 47.5 % sur 200 | rejeté |
| 1046 | ab 0.5 → 0.529, uv_kw 1.2 → 1.174 | 48.3 % sur 200 | rejeté |
| 1047 | ev_units 0.287 → 0.361 | 48.8 % sur 200 | rejeté |
| 1048 | st_near 1.385 → 1.687 | 49.5 % sur 200 | rejeté |
| 1049 | st_might 0.612 → 0.495, uv_kw 1.2 → 0.989 | 45.0 % sur 200 | rejeté |
| 1050 | ev_might 0.63 → 0.709, ab 0.5 → 0.532, uv_gank 0.789 → 0.611 | 50.5 % sur 200 | rejeté |
| 1051 | ev_might 0.63 → 0.619 | 49.4 % sur 400 | rejeté |
| 1052 | trap 0.26 → 0.335, uv_ready 0.913 → 0.617, uv_kw 1.2 → 1.185 | 47.0 % sur 200 | rejeté |
| 1053 | ev_ctrl 1.597 → 1.794, ev_drew 0.627 → 0.45 | 44.3 % sur 200 | rejeté |
| 1054 | trap 0.26 → 0.342, uv_gank 0.789 → 0.92 | 48.3 % sur 200 | rejeté |
| 1055 | st_hand 0.966 → 0.53, bv_gank 0.6 → 0.556 | 48.3 % sur 200 | rejeté |
| 1056 | st_hand 0.966 → 0.598 | 49.8 % sur 200 | rejeté |
| 1057 | ev_might 0.63 → 0.823 | 41.5 % sur 200 | rejeté |
| 1058 | ev_drew 0.627 → 0.631 | 46.5 % sur 200 | rejeté |
| 1059 | uv_champ 1.161 → 1.688 | 47.5 % sur 200 | rejeté |
| 1060 | uv_adv 1.5 → 1.757 | 45.8 % sur 400 | rejeté |
| 1061 | st_might 0.612 → 0.735, ev_ctrl 1.597 → 1.979, bv_gank 0.6 → 0.991 | 52.0 % sur 400 | rejeté |
| 1062 | ev_ctrl 1.597 → 1.985, ev_drew 0.627 → 0.383 | 50.6 % sur 400 | rejeté |
| 1063 | play 1.547 → 3.082 | 50.6 % sur 400 | rejeté |
| 1064 | ev_might 0.63 → 0.823 | 50.5 % sur 200 | rejeté |
| 1065 | st_hand 0.966 → 1.824, uv_kw 1.2 → 1.851, ab 0.5 → 0.297 | 50.5 % sur 200 | rejeté |
| 1066 | ab 0.5 → 0.794, st_near 1.385 → 1.217 | 49.5 % sur 200 | rejeté |
| 1067 | uv_adv 1.5 → 1.538 | 49.0 % sur 200 | rejeté |
| 1068 | uv_champ 1.161 → 1.49 | 46.8 % sur 200 | rejeté |
| 1069 | bv_gank 0.6 → 0.573, trap 0.26 → 0.187 | 43.8 % sur 200 | rejeté |
| 1070 | st_might 0.612 → 0.887 | 45.3 % sur 200 | rejeté |
| 1071 | marginLethal 2.714 → 3.884, ev_units 0.287 → 0.395, play 1.547 → 1.268 | 48.0 % sur 400 | rejeté |
| 1072 | ev_might 0.63 → 0.409 | 49.4 % sur 400 | rejeté |
| 1073 | ev_might 0.63 → 0.708, bv_gank 0.6 → 0.639 | 51.8 % sur 400 | rejeté |
| 1074 | ev_might 0.63 → 0.69, ev_units 0.287 → 0.201 | 43.3 % sur 200 | rejeté |
| 1075 | ev_might 0.63 → 0.486, ev_units 0.287 → 0.253 | 51.1 % sur 400 | rejeté |
| 1076 | bv_gank 0.6 → 0.715 | 56.2 % sur 600 | **adopté** |
| 1077 | uv_champ 1.161 → 1 | 49.0 % sur 200 | rejeté |
| 1078 | uv_ready 0.913 → 0.58, st_ctrl 2.033 → 4.827 | 49.8 % sur 200 | rejeté |
| 1079 | trap 0.26 → 0.206, ev_might 0.63 → 0.646 | 50.0 % sur 200 | rejeté |
| 1080 | uv_kw 1.2 → 2.213, play 1.547 → 2.087 | 49.0 % sur 200 | rejeté |
| 1081 | st_hand 0.966 → 0.851, st_near 1.385 → 1.054, ev_might 0.63 → 0.45 | 48.0 % sur 200 | rejeté |
| 1082 | ev_ctrl 1.597 → 1.666, bv_gank 0.715 → 0.578, st_ctrl 2.033 → 1.889 | 50.5 % sur 200 | rejeté |
| 1083 | st_ctrl 2.033 → 2.482, uv_adv 1.5 → 1.057 | 44.5 % sur 200 | rejeté |
| 1084 | st_runes 0.491 → 0.729, uv_tank 1 → 0.856 | 49.8 % sur 400 | rejeté |
| 1085 | st_might 0.612 → 0.689, ab 0.5 → 0.431 | 42.5 % sur 200 | rejeté |
| 1086 | ev_ctrl 1.597 → 1.519 | 45.5 % sur 200 | rejeté |
| 1087 | ev_might 0.63 → 0.576, ev_units 0.287 → 0.28 | 50.0 % sur 400 | rejeté |
| 1088 | ev_might 0.63 → 0.911, ev_ctrl 1.597 → 1.143, marginLethal 2.714 → 4.091 | 50.3 % sur 200 | rejeté |
| 1089 | uv_champ 1.161 → 1.547, uv_adv 1.5 → 1.978 | 46.8 % sur 200 | rejeté |
| 1090 | st_ctrl 2.033 → 3.11, st_might 0.612 → 0.716, bv_gank 0.715 → 0.535 | 48.5 % sur 200 | rejeté |
| 1091 | uv_tank 1 → 1.136, st_near 1.385 → 1.547, ab 0.5 → 0.585 | 48.8 % sur 400 | rejeté |
| 1092 | remPen 0.617 → 0.437, ev_ctrl 1.597 → 1.91, uv_champ 1.161 → 0.895 | 48.0 % sur 200 | rejeté |
| 1093 | st_might 0.612 → 0.532 | 47.3 % sur 200 | rejeté |
| 1094 | st_runes 0.491 → 0.942 | 47.5 % sur 200 | rejeté |
| 1095 | uv_champ 1.161 → 1.613 | 47.8 % sur 200 | rejeté |
| 1096 | remPen 0.617 → 0.765, st_might 0.612 → 0.568, uv_gank 0.789 → 0.799 | 51.5 % sur 400 | rejeté |
| 1097 | uv_gank 0.789 → 0.8, ev_units 0.287 → 0.202, ev_might 0.63 → 0.613 | 51.6 % sur 400 | rejeté |
| 1098 | ev_might 0.63 → 0.541, st_hand 0.966 → 0.851, ev_units 0.287 → 0.201 | 45.8 % sur 200 | rejeté |
| 1099 | ev_drew 0.627 → 0.542, ev_ctrl 1.597 → 3.522 | 52.3 % sur 400 | rejeté |
| 1100 | st_runes 0.491 → 0.411 | 50.5 % sur 200 | rejeté |
| 1101 | st_hand 0.966 → 0.831 | 49.0 % sur 200 | rejeté |
| 1102 | st_runes 0.491 → 0.296 | 51.4 % sur 400 | rejeté |
| 1103 | play 1.547 → 2.068 | 52.5 % sur 400 | rejeté |
| 1104 | ab 0.5 → 0.946, margin 1.5 → 2.054, ev_might 0.63 → 0.826 | 48.8 % sur 200 | rejeté |
| 1105 | uv_tank 1 → 0.676, marginLethal 2.714 → 2.182, ab 0.5 → 0.559 | 52.9 % sur 400 | rejeté |
| 1106 | ev_might 0.63 → 0.634 | 49.3 % sur 400 | rejeté |
| 1107 | uv_gank 0.789 → 0.88, ev_might 0.63 → 0.854, margin 1.5 → 1.755 | 49.0 % sur 200 | rejeté |
| 1108 | ev_drew 0.627 → 0.516, ev_might 0.63 → 0.563, marginLethal 2.714 → 2.243 | 47.5 % sur 200 | rejeté |
| 1109 | st_runes 0.491 → 0.584, uv_tank 1 → 0.886, uv_ready 0.913 → 1.242 | 48.8 % sur 400 | rejeté |
| 1110 | uv_tank 1 → 0.854, ev_drew 0.627 → 0.417, ev_might 0.63 → 0.771 | 51.1 % sur 600 | rejeté |
| 1111 | st_hand 0.966 → 1.065 | 47.5 % sur 200 | rejeté |
| 1112 | ev_might 0.63 → 0.413 | 50.0 % sur 200 | rejeté |
| 1113 | st_ctrl 2.033 → 2.962, trap 0.26 → 0.245 | 49.1 % sur 400 | rejeté |
| 1114 | trap 0.26 → 0.244, st_might 0.612 → 0.388, margin 1.5 → 1.155 | 51.1 % sur 400 | rejeté |
| 1115 | bv_gank 0.715 → 0.777, uv_gank 0.789 → 0.462, uv_ready 0.913 → 1.122 | 50.8 % sur 200 | rejeté |
| 1116 | uv_champ 1.161 → 1.014, st_near 1.385 → 2.128 | 52.8 % sur 400 | rejeté |
| 1117 | ev_might 0.63 → 0.608, ab 0.5 → 0.461 | 42.8 % sur 200 | rejeté |
| 1118 | ev_ctrl 1.597 → 2.121, margin 1.5 → 0.949 | 54.4 % sur 600 | rejeté |
| 1119 | uv_gank 0.789 → 0.628 | 45.5 % sur 200 | rejeté |
| 1120 | ev_units 0.287 → 0.373 | 46.5 % sur 200 | rejeté |
| 1121 | uv_tank 1 → 1.003 | 49.8 % sur 400 | rejeté |
| 1122 | uv_tank 1 → 1.091, ev_drew 0.627 → 0.724, bv_gank 0.715 → 1.271 | 52.5 % sur 600 | rejeté |
| 1123 | ev_drew 0.627 → 0.352, ev_ctrl 1.597 → 1.159, uv_kw 1.2 → 1.433 | 50.3 % sur 200 | rejeté |
| 1124 | ev_drew 0.627 → 0.541, trap 0.26 → 0.451, uv_adv 1.5 → 2.526 | 47.5 % sur 400 | rejeté |
| 1125 | st_hand 0.966 → 1.323, uv_tank 1 → 0.964, st_ctrl 2.033 → 2.218 | 45.5 % sur 200 | rejeté |
| 1126 | uv_champ 1.161 → 1.373, bv_gank 0.715 → 0.828, remPen 0.617 → 0.603 | 52.9 % sur 400 | rejeté |
| 1127 | uv_tank 1 → 0.784 | 46.3 % sur 200 | rejeté |
| 1128 | ev_drew 0.627 → 0.685 | 47.5 % sur 200 | rejeté |
| 1129 | play 1.547 → 2.512 | 49.5 % sur 200 | rejeté |
| 1130 | st_near 1.385 → 2.137, marginLethal 2.714 → 1.911, ab 0.5 → 0.507 | 49.3 % sur 200 | rejeté |
| 1131 | uv_adv 1.5 → 1.217, remPen 0.617 → 0.546 | 47.8 % sur 200 | rejeté |
| 1132 | ev_might 0.63 → 0.495 | 52.5 % sur 400 | rejeté |
| 1133 | st_hand 0.966 → 0.659, st_ctrl 2.033 → 1.625, uv_gank 0.789 → 1.356 | 50.8 % sur 400 | rejeté |
| 1134 | st_hand 0.966 → 1.005, ev_drew 0.627 → 0.657 | 48.5 % sur 200 | rejeté |
| 1135 | uv_tank 1 → 1.035, ev_ctrl 1.597 → 1.879 | 44.5 % sur 200 | rejeté |
| 1136 | ev_drew 0.627 → 0.712 | 49.3 % sur 200 | rejeté |
| 1137 | ev_might 0.63 → 0.533, st_might 0.612 → 0.524, st_ctrl 2.033 → 2.937 | 50.8 % sur 400 | rejeté |
| 1138 | st_ctrl 2.033 → 3.316 | 54.2 % sur 600 | rejeté |
| 1139 | play 1.547 → 1.352, uv_kw 1.2 → 1.157, ev_might 0.63 → 0.514 | 46.3 % sur 200 | rejeté |
| 1140 | ev_drew 0.627 → 0.455, bv_gank 0.715 → 0.716 | 48.3 % sur 200 | rejeté |
| 1141 | ev_might 0.63 → 0.775, ev_units 0.287 → 0.224 | 45.5 % sur 200 | rejeté |
| 1142 | ab 0.5 → 0.309, uv_tank 1 → 1.2, marginLethal 2.714 → 2.672 | 50.1 % sur 400 | rejeté |
| 1143 | remPen 0.617 → 0.537, bv_gank 0.715 → 0.974 | 50.5 % sur 400 | rejeté |
| 1144 | ev_drew 0.627 → 0.753, st_hand 0.966 → 0.904, margin 1.5 → 1.623 | 47.5 % sur 200 | rejeté |
| 1145 | st_near 1.385 → 1.566, ev_drew 0.627 → 0.629, st_runes 0.491 → 0.566 | 50.5 % sur 200 | rejeté |
| 1146 | uv_adv 1.5 → 1.417, ev_might 0.63 → 0.53 | 41.5 % sur 200 | rejeté |
| 1147 | margin 1.5 → 1.973, st_runes 0.491 → 0.267, st_might 0.612 → 0.397 | 48.8 % sur 400 | rejeté |
| 1148 | st_might 0.612 → 0.561 | 48.3 % sur 200 | rejeté |
| 1149 | uv_champ 1.161 → 1.836, remPen 0.617 → 0.531 | 47.5 % sur 200 | rejeté |
| 1150 | uv_champ 1.161 → 1.68, ev_drew 0.627 → 0.558, margin 1.5 → 1.017 | 51.3 % sur 400 | rejeté |
| 1151 | ev_ctrl 1.597 → 1.621 | 49.8 % sur 200 | rejeté |
| 1152 | st_runes 0.491 → 0.487, ev_ctrl 1.597 → 2.162 | 47.0 % sur 200 | rejeté |
| 1153 | trap 0.26 → 0.359, ev_might 0.63 → 0.7, bv_gank 0.715 → 0.644 | 50.3 % sur 400 | rejeté |
| 1154 | uv_adv 1.5 → 1.502, bv_gank 0.715 → 0.552, uv_tank 1 → 1.107 | 47.0 % sur 200 | rejeté |
| 1155 | uv_champ 1.161 → 0.861, trap 0.26 → 0.201 | 47.3 % sur 200 | rejeté |
| 1156 | uv_ready 0.913 → 1.467, ev_units 0.287 → 0.155, ev_might 0.63 → 0.714 | 49.5 % sur 200 | rejeté |
| 1157 | ev_might 0.63 → 0.485 | 50.6 % sur 400 | rejeté |
| 1158 | uv_tank 1 → 1.394 | 49.5 % sur 400 | rejeté |
| 1159 | bv_gank 0.715 → 0.635, st_runes 0.491 → 0.562 | 51.8 % sur 400 | rejeté |
| 1160 | marginLethal 2.714 → 3.099, ev_drew 0.627 → 0.504 | 46.5 % sur 200 | rejeté |
| 1161 | uv_gank 0.789 → 0.683 | 48.0 % sur 200 | rejeté |
| 1162 | uv_ready 0.913 → 0.815, uv_kw 1.2 → 1.199 | 50.3 % sur 200 | rejeté |
| 1163 | ab 0.5 → 0.363, uv_gank 0.789 → 0.717, st_near 1.385 → 2.316 | 49.5 % sur 200 | rejeté |
| 1164 | st_near 1.385 → 1.063, ev_ctrl 1.597 → 1.507, st_runes 0.491 → 0.365 | 53.4 % sur 600 | rejeté |
| 1165 | ev_might 0.63 → 0.836 | 47.8 % sur 200 | rejeté |
| 1166 | remPen 0.617 → 0.754, uv_tank 1 → 1.3, st_near 1.385 → 1.949 | 49.8 % sur 200 | rejeté |
| 1167 | margin 1.5 → 2.807, st_hand 0.966 → 0.686, st_ctrl 2.033 → 2.476 | 48.5 % sur 200 | rejeté |
| 1168 | uv_kw 1.2 → 0.924, ev_might 0.63 → 0.853, trap 0.26 → 0.205 | 49.0 % sur 400 | rejeté |
| 1169 | ev_drew 0.627 → 0.847 | 47.8 % sur 200 | rejeté |
| 1170 | st_hand 0.966 → 0.652, uv_adv 1.5 → 1.558 | 53.1 % sur 600 | rejeté |
| 1171 | ev_drew 0.627 → 0.655, bv_gank 0.715 → 0.727 | 46.3 % sur 200 | rejeté |
| 1172 | uv_gank 0.789 → 0.581 | 52.8 % sur 600 | rejeté |
| 1173 | st_runes 0.491 → 0.587 | 46.8 % sur 200 | rejeté |
| 1174 | uv_kw 1.2 → 1.427, ev_might 0.63 → 0.711, play 1.547 → 1.257 | 46.0 % sur 200 | rejeté |
| 1175 | st_hand 0.966 → 0.931, marginLethal 2.714 → 2.402 | 51.3 % sur 400 | rejeté |
| 1176 | play 1.547 → 1.862 | 50.0 % sur 200 | rejeté |
| 1177 | st_might 0.612 → 0.736 | 48.5 % sur 200 | rejeté |
| 1178 | uv_ready 0.913 → 0.88, ev_ctrl 1.597 → 1.811, ab 0.5 → 0.3 | 51.5 % sur 600 | rejeté |
| 1179 | st_hand 0.966 → 0.818, ev_drew 0.627 → 1.236 | 48.8 % sur 200 | rejeté |
| 1180 | ev_drew 0.627 → 0.627, st_ctrl 2.033 → 2.222 | 46.0 % sur 200 | rejeté |
| 1181 | ev_might 0.63 → 0.685, st_runes 0.491 → 0.443, trap 0.26 → 0.237 | 46.5 % sur 200 | rejeté |

## Changements adoptés (40 derniers)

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

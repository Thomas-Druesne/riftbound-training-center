# Réglage de l’IA par auto-apprentissage — Adversaire confirmé (profil `hard`)

Dernière session : 2026-12-16 00:55 UTC · 467 essais · 3 adoptés · 139800 parties · 300 min max · 4 processus.
Total depuis le début : 1207400 parties.
Poids appris contre poids de départ : **54.8 %** de victoires sur 400 parties.

## Poids actuels (différents des valeurs de départ)

| Poids | Départ | Actuel |
|---|---|---|
| ev_might | 0.6 | 0.705 |
| ev_units | 0.3 | 0.55 |
| ev_ctrl | 1.5 | 1.238 |
| ev_drew | 0.8 | 0.392 |
| st_near | 2 | 1.23 |
| st_ctrl | 2.5 | 2.035 |
| st_might | 0.6 | 0.394 |
| st_hand | 0.8 | 2.89 |
| st_runes | 0.3 | 0.491 |
| uv_kw | 1.2 | 0.925 |
| uv_tank | 1 | 1.212 |
| uv_gank | 0.5 | 0.688 |
| bv_gank | 0.6 | 0.599 |
| uv_champ | 1 | 1.389 |
| uv_ready | 0.8 | 0.467 |
| uv_adv | 1.5 | 1.864 |
| marginLethal | 2.5 | 2.714 |
| remPen | 0.6 | 0.617 |
| play | 1.2 | 1.547 |
| trap | 0.5 | 0.272 |
| ab | 0.5 | 0.667 |

## Qualité de jeu des poids actuels (toutes les parties de la session)

- Actions refusées par le moteur : 19305061 (138.09 par partie)
- Parties bloquées : 0
- Erreurs : 0

Cartes gardées en main en fin de tour alors qu’elles étaient payables (hors [Reaction]) — à vérifier à la main :

| Carte | Fins de tour payable en main | Fins de tour en main |
|---|---|---|
| Seal of Focus | 649 | 767 |
| Seal of Strength | 996 | 1219 |
| Seal of Discord | 860 | 1080 |
| Seal of Rage | 1504 | 2199 |
| Seal of Unity | 1143 | 1687 |
| Bellows Breath | 29546 | 46273 |
| Charm | 26176 | 42712 |
| Twilight Shroud | 9431 | 15759 |
| Factory Recall | 3483 | 6081 |
| Lightning Rush | 4167 | 7547 |
| Temptation | 370 | 703 |
| Cleave | 8522 | 16412 |
| Blood Rush | 3875 | 7593 |
| Steel Paws | 2842 | 5902 |
| Vault Breaker | 2070 | 4530 |
| Consuming Curse | 872 | 1929 |
| Punch First | 33879 | 77297 |
| Acceptable Losses | 964 | 2226 |
| Improvised Projectile | 1127 | 2616 |
| Death Mark | 2150 | 5013 |

Ciblages suspects (un pump sur l’ennemi, un sort nuisible sur sa propre unité) — souvent un bug de l’IA :

| Carte : ciblage | Fois |
|---|---|
| Gust : hand sur ma propre unité (en combat) | 1692 |
| Gust : hand sur ma propre unité | 859 |
| Blastcone Fae : might sur ma propre unité | 600 |
| War Scout : pump sur une unité ennemie | 140 |
| Solari Shieldbearer : stun sur ma propre unité | 102 |
| Fight or Flight : recall sur ma propre unité | 99 |
| Fight or Flight : recall sur ma propre unité (en combat) | 74 |
| Piercing Light : dmg sur ma propre unité | 43 |
| Improvised Projectile : dmg sur ma propre unité | 30 |
| Rebuke : hand sur ma propre unité (en combat) | 24 |
| Wind and Ghosts : hand sur ma propre unité (en combat) | 2 |

## Essais de cette session

| # | Changement | Score du challenger | Résultat |
|---|---|---|---|
| 1 | uv_adv 1.793 → 2.504, ev_might 0.705 → 1.039 | 48.5 % sur 200 | rejeté |
| 2 | ev_drew 0.409 → 0.411, st_ctrl 2.035 → 1.723, uv_gank 0.688 → 0.569 | 50.3 % sur 200 | rejeté |
| 3 | remPen 0.617 → 0.706, uv_kw 0.925 → 0.707 | 48.1 % sur 400 | rejeté |
| 4 | st_runes 0.491 → 0.736 | 49.5 % sur 200 | rejeté |
| 5 | uv_adv 1.793 → 1.225, st_hand 1.134 → 1.406 | 44.8 % sur 200 | rejeté |
| 6 | ev_ctrl 1.238 → 1.463, st_hand 1.134 → 0.949, uv_champ 1.389 → 0.927 | 46.0 % sur 200 | rejeté |
| 7 | uv_kw 0.925 → 0.783 | 49.8 % sur 200 | rejeté |
| 8 | margin 1.5 → 2.643, uv_adv 1.793 → 0.843 | 43.5 % sur 200 | rejeté |
| 9 | uv_champ 1.389 → 1.319, ev_ctrl 1.238 → 0.88, uv_adv 1.793 → 1.795 | 51.3 % sur 400 | rejeté |
| 10 | uv_adv 1.793 → 2.299, uv_ready 0.467 → 0.33 | 48.0 % sur 200 | rejeté |
| 11 | ab 0.667 → 0.659, ev_might 0.705 → 0.399 | 50.8 % sur 200 | rejeté |
| 12 | ev_ctrl 1.238 → 1.304, uv_gank 0.688 → 0.52 | 52.8 % sur 400 | rejeté |
| 13 | marginLethal 2.714 → 2.022, st_hand 1.134 → 1.598, play 1.547 → 2.211 | 50.0 % sur 200 | rejeté |
| 14 | ev_might 0.705 → 0.389, uv_champ 1.389 → 2.055, trap 0.272 → 0.22 | 51.4 % sur 400 | rejeté |
| 15 | uv_ready 0.467 → 0.745, st_might 0.554 → 0.427, uv_champ 1.389 → 1.331 | 44.5 % sur 200 | rejeté |
| 16 | bv_gank 0.599 → 0.353 | 47.5 % sur 200 | rejeté |
| 17 | bv_gank 0.599 → 0.493, uv_champ 1.389 → 1.806, uv_ready 0.467 → 0.39 | 51.9 % sur 400 | rejeté |
| 18 | ev_drew 0.409 → 0.333, play 1.547 → 1.312 | 47.8 % sur 200 | rejeté |
| 19 | play 1.547 → 2.283, st_might 0.554 → 0.743 | 51.3 % sur 400 | rejeté |
| 20 | ev_drew 0.409 → 0.221, ev_units 0.507 → 0.444 | 51.8 % sur 400 | rejeté |
| 21 | ev_drew 0.409 → 0.571, marginLethal 2.714 → 1.853, play 1.547 → 2.088 | 50.6 % sur 400 | rejeté |
| 22 | st_near 1.23 → 1.063 | 50.4 % sur 400 | rejeté |
| 23 | uv_ready 0.467 → 0.701, ab 0.667 → 0.823 | 48.3 % sur 200 | rejeté |
| 24 | bv_gank 0.599 → 0.532, uv_adv 1.793 → 3.249 | 49.8 % sur 200 | rejeté |
| 25 | bv_gank 0.599 → 0.855, margin 1.5 → 2.603 | 47.0 % sur 200 | rejeté |
| 26 | uv_adv 1.793 → 1.99, ev_drew 0.409 → 0.313, st_ctrl 2.035 → 1.581 | 50.5 % sur 200 | rejeté |
| 27 | remPen 0.617 → 0.797 | 50.5 % sur 200 | rejeté |
| 28 | ev_might 0.705 → 1.06, st_runes 0.491 → 0.296, uv_adv 1.793 → 1.278 | 49.3 % sur 200 | rejeté |
| 29 | st_hand 1.134 → 1.117, st_might 0.554 → 0.84 | 48.0 % sur 200 | rejeté |
| 30 | st_ctrl 2.035 → 2.35 | 52.9 % sur 600 | rejeté |
| 31 | uv_adv 1.793 → 1.313, st_hand 1.134 → 1.131, ab 0.667 → 0.397 | 49.0 % sur 200 | rejeté |
| 32 | st_ctrl 2.035 → 2.33 | 51.5 % sur 400 | rejeté |
| 33 | bv_gank 0.599 → 0.614, ev_ctrl 1.238 → 1.084, st_near 1.23 → 1.2 | 47.5 % sur 200 | rejeté |
| 34 | ev_ctrl 1.238 → 1.333, uv_ready 0.467 → 0.568 | 50.0 % sur 200 | rejeté |
| 35 | ev_might 0.705 → 0.534, ev_units 0.507 → 0.534 | 52.0 % sur 400 | rejeté |
| 36 | ev_drew 0.409 → 0.627, ab 0.667 → 0.75 | 48.8 % sur 200 | rejeté |
| 37 | uv_adv 1.793 → 1.683, bv_gank 0.599 → 0.383 | 47.0 % sur 200 | rejeté |
| 38 | uv_champ 1.389 → 2.086 | 49.3 % sur 200 | rejeté |
| 39 | uv_tank 1.212 → 1.223, bv_gank 0.599 → 0.533 | 44.3 % sur 200 | rejeté |
| 40 | st_near 1.23 → 1.748 | 49.0 % sur 200 | rejeté |
| 41 | uv_ready 0.467 → 0.474, ev_drew 0.409 → 0.485 | 52.3 % sur 600 | rejeté |
| 42 | bv_gank 0.599 → 0.388, ev_ctrl 1.238 → 1.153 | 46.3 % sur 200 | rejeté |
| 43 | uv_ready 0.467 → 0.483, uv_gank 0.688 → 0.536, play 1.547 → 1.792 | 48.3 % sur 200 | rejeté |
| 44 | st_might 0.554 → 0.503 | 47.8 % sur 200 | rejeté |
| 45 | ev_ctrl 1.238 → 0.76 | 45.5 % sur 200 | rejeté |
| 46 | ev_might 0.705 → 0.815, uv_ready 0.467 → 0.45 | 51.9 % sur 600 | rejeté |
| 47 | st_hand 1.134 → 0.709, ev_drew 0.409 → 0.524, uv_kw 0.925 → 0.626 | 54.2 % sur 600 | rejeté |
| 48 | ev_might 0.705 → 0.964 | 48.0 % sur 200 | rejeté |
| 49 | st_near 1.23 → 0.964, uv_adv 1.793 → 1.902 | 49.8 % sur 200 | rejeté |
| 50 | remPen 0.617 → 0.497, st_might 0.554 → 0.236, ev_might 0.705 → 0.497 | 48.3 % sur 200 | rejeté |
| 51 | st_near 1.23 → 1.171, ab 0.667 → 0.497, ev_drew 0.409 → 0.599 | 48.5 % sur 200 | rejeté |
| 52 | uv_tank 1.212 → 0.655, ev_might 0.705 → 0.603, ev_drew 0.409 → 0.485 | 50.0 % sur 200 | rejeté |
| 53 | remPen 0.617 → 0.574 | 50.8 % sur 200 | rejeté |
| 54 | margin 1.5 → 2.6, st_ctrl 2.035 → 3.389, ev_might 0.705 → 0.741 | 48.8 % sur 200 | rejeté |
| 55 | ab 0.667 → 1.194 | 50.4 % sur 400 | rejeté |
| 56 | uv_champ 1.389 → 1.062, ev_units 0.507 → 0.686, margin 1.5 → 1.014 | 49.6 % sur 400 | rejeté |
| 57 | st_runes 0.491 → 0.49, margin 1.5 → 1.485, ab 0.667 → 0.916 | 47.3 % sur 200 | rejeté |
| 58 | ev_drew 0.409 → 0.265 | 50.1 % sur 400 | rejeté |
| 59 | uv_kw 0.925 → 0.764, st_might 0.554 → 0.69, st_hand 1.134 → 0.68 | 50.8 % sur 400 | rejeté |
| 60 | ab 0.667 → 0.624 | 47.8 % sur 200 | rejeté |
| 61 | marginLethal 2.714 → 3.637, uv_tank 1.212 → 2.106 | 52.7 % sur 600 | rejeté |
| 62 | st_might 0.554 → 0.398, margin 1.5 → 1.179 | 52.4 % sur 400 | rejeté |
| 63 | uv_tank 1.212 → 1.404, st_runes 0.491 → 0.51, uv_adv 1.793 → 1.227 | 49.0 % sur 200 | rejeté |
| 64 | uv_adv 1.793 → 2.726, play 1.547 → 1.915, trap 0.272 → 0.298 | 48.5 % sur 200 | rejeté |
| 65 | st_runes 0.491 → 0.507 | 47.0 % sur 200 | rejeté |
| 66 | ev_might 0.705 → 1.089, st_ctrl 2.035 → 1.601 | 47.0 % sur 200 | rejeté |
| 67 | uv_champ 1.389 → 1.025 | 50.5 % sur 200 | rejeté |
| 68 | ev_might 0.705 → 0.606 | 52.9 % sur 400 | rejeté |
| 69 | ev_drew 0.409 → 0.298, margin 1.5 → 1.773 | 50.8 % sur 400 | rejeté |
| 70 | uv_tank 1.212 → 1.875, ev_ctrl 1.238 → 1.236 | 50.5 % sur 200 | rejeté |
| 71 | st_might 0.554 → 0.773, ev_drew 0.409 → 0.318 | 49.0 % sur 200 | rejeté |
| 72 | uv_ready 0.467 → 0.404 | 52.9 % sur 400 | rejeté |
| 73 | bv_gank 0.599 → 0.619 | 48.8 % sur 200 | rejeté |
| 74 | ev_drew 0.409 → 0.549, ev_units 0.507 → 0.346 | 49.5 % sur 200 | rejeté |
| 75 | st_near 1.23 → 1.555 | 50.0 % sur 200 | rejeté |
| 76 | uv_ready 0.467 → 0.423, remPen 0.617 → 0.492 | 49.3 % sur 200 | rejeté |
| 77 | ev_might 0.705 → 0.66, ev_units 0.507 → 0.476, ev_ctrl 1.238 → 1.415 | 50.0 % sur 200 | rejeté |
| 78 | ev_might 0.705 → 0.545, uv_kw 0.925 → 0.795 | 52.3 % sur 400 | rejeté |
| 79 | uv_tank 1.212 → 1.351 | 49.3 % sur 200 | rejeté |
| 80 | ev_units 0.507 → 0.465 | 52.1 % sur 400 | rejeté |
| 81 | ab 0.667 → 0.525, ev_might 0.705 → 0.678 | 51.3 % sur 400 | rejeté |
| 82 | play 1.547 → 1.505 | 52.0 % sur 400 | rejeté |
| 83 | ev_drew 0.409 → 0.392, ev_units 0.507 → 0.55, uv_adv 1.793 → 1.864 | 54.9 % sur 600 | **adopté** |
| 84 | ev_units 0.55 → 0.603, ev_drew 0.392 → 0.605, remPen 0.617 → 0.49 | 48.5 % sur 200 | rejeté |
| 85 | st_near 1.23 → 0.994, ev_might 0.705 → 0.579 | 47.3 % sur 200 | rejeté |
| 86 | bv_gank 0.599 → 0.445, ab 0.667 → 0.639 | 49.5 % sur 200 | rejeté |
| 87 | st_might 0.554 → 0.517, bv_gank 0.599 → 0.417, ev_ctrl 1.238 → 0.844 | 50.5 % sur 200 | rejeté |
| 88 | uv_ready 0.467 → 0.554, st_might 0.554 → 0.665 | 45.8 % sur 200 | rejeté |
| 89 | uv_ready 0.467 → 0.25, st_runes 0.491 → 0.423, remPen 0.617 → 0.569 | 50.0 % sur 200 | rejeté |
| 90 | ab 0.667 → 0.381 | 52.1 % sur 400 | rejeté |
| 91 | st_hand 1.134 → 1.584, ev_ctrl 1.238 → 1.436 | 48.5 % sur 200 | rejeté |
| 92 | st_near 1.23 → 1.478 | 50.5 % sur 200 | rejeté |
| 93 | margin 1.5 → 1.576, ev_might 0.705 → 0.559, ev_units 0.55 → 0.761 | 51.0 % sur 600 | rejeté |
| 94 | st_ctrl 2.035 → 2.755, ev_ctrl 1.238 → 1.464 | 48.3 % sur 200 | rejeté |
| 95 | uv_tank 1.212 → 0.944 | 46.0 % sur 200 | rejeté |
| 96 | st_runes 0.491 → 0.438 | 53.0 % sur 600 | rejeté |
| 97 | trap 0.272 → 0.356 | 50.5 % sur 400 | rejeté |
| 98 | ev_might 0.705 → 0.558, ev_ctrl 1.238 → 1.012 | 46.5 % sur 200 | rejeté |
| 99 | ev_drew 0.392 → 0.434 | 45.5 % sur 200 | rejeté |
| 100 | ev_drew 0.392 → 0.444, st_hand 1.134 → 1.319 | 47.3 % sur 200 | rejeté |
| 101 | st_near 1.23 → 1.379, ev_drew 0.392 → 0.406, uv_ready 0.467 → 0.332 | 48.0 % sur 200 | rejeté |
| 102 | ev_might 0.705 → 0.922 | 52.4 % sur 400 | rejeté |
| 103 | st_hand 1.134 → 1.624, ev_might 0.705 → 1.153, play 1.547 → 1.665 | 50.1 % sur 400 | rejeté |
| 104 | uv_kw 0.925 → 0.97, st_hand 1.134 → 1.23, uv_tank 1.212 → 1.138 | 52.6 % sur 400 | rejeté |
| 105 | st_hand 1.134 → 1.694, ev_drew 0.392 → 0.353 | 51.0 % sur 400 | rejeté |
| 106 | st_ctrl 2.035 → 1.68 | 48.3 % sur 200 | rejeté |
| 107 | st_runes 0.491 → 0.498 | 48.0 % sur 200 | rejeté |
| 108 | uv_gank 0.688 → 0.413, ev_ctrl 1.238 → 1.064, marginLethal 2.714 → 2.27 | 49.5 % sur 200 | rejeté |
| 109 | trap 0.272 → 0.358, st_near 1.23 → 1.587, ev_might 0.705 → 0.754 | 52.4 % sur 400 | rejeté |
| 110 | st_ctrl 2.035 → 1.806 | 52.8 % sur 600 | rejeté |
| 111 | st_near 1.23 → 1.409, play 1.547 → 1.751, ev_drew 0.392 → 0.501 | 51.6 % sur 400 | rejeté |
| 112 | ev_ctrl 1.238 → 0.95, marginLethal 2.714 → 3.584, st_near 1.23 → 1.88 | 50.3 % sur 400 | rejeté |
| 113 | st_near 1.23 → 1.111, ev_might 0.705 → 0.897 | 50.5 % sur 200 | rejeté |
| 114 | ev_drew 0.392 → 0.239, ev_might 0.705 → 0.611 | 49.9 % sur 400 | rejeté |
| 115 | remPen 0.617 → 0.433 | 46.5 % sur 200 | rejeté |
| 116 | uv_kw 0.925 → 0.664, st_ctrl 2.035 → 2.011, ev_drew 0.392 → 0.334 | 45.3 % sur 200 | rejeté |
| 117 | st_runes 0.491 → 0.406, st_ctrl 2.035 → 1.925 | 46.5 % sur 200 | rejeté |
| 118 | st_near 1.23 → 2.05, play 1.547 → 2.198, uv_ready 0.467 → 0.509 | 50.5 % sur 400 | rejeté |
| 119 | ab 0.667 → 0.373, st_near 1.23 → 1.233 | 50.4 % sur 400 | rejeté |
| 120 | margin 1.5 → 1.015 | 49.5 % sur 200 | rejeté |
| 121 | st_might 0.554 → 0.574, uv_kw 0.925 → 0.805 | 47.8 % sur 200 | rejeté |
| 122 | trap 0.272 → 0.21, uv_ready 0.467 → 0.413, uv_adv 1.864 → 2.214 | 52.5 % sur 400 | rejeté |
| 123 | uv_champ 1.389 → 2.413, margin 1.5 → 1.276, ev_might 0.705 → 0.83 | 52.9 % sur 400 | rejeté |
| 124 | margin 1.5 → 1.623, uv_tank 1.212 → 0.798 | 47.8 % sur 200 | rejeté |
| 125 | uv_kw 0.925 → 0.607, ev_drew 0.392 → 0.325, marginLethal 2.714 → 2.854 | 44.0 % sur 200 | rejeté |
| 126 | uv_kw 0.925 → 0.603, st_ctrl 2.035 → 3.081, remPen 0.617 → 0.58 | 48.5 % sur 200 | rejeté |
| 127 | st_hand 1.134 → 1.694 | 54.7 % sur 600 | **adopté** |
| 128 | ev_might 0.705 → 0.554, uv_adv 1.864 → 1.053 | 49.5 % sur 400 | rejeté |
| 129 | st_near 1.23 → 1.579 | 51.3 % sur 600 | rejeté |
| 130 | ev_ctrl 1.238 → 1.342 | 52.9 % sur 400 | rejeté |
| 131 | margin 1.5 → 0.927, st_hand 1.694 → 1.137 | 49.0 % sur 200 | rejeté |
| 132 | ev_might 0.705 → 0.545, trap 0.272 → 0.194, st_runes 0.491 → 0.381 | 48.8 % sur 200 | rejeté |
| 133 | ev_might 0.705 → 0.381, uv_gank 0.688 → 0.825 | 49.0 % sur 200 | rejeté |
| 134 | st_hand 1.694 → 1.733, uv_champ 1.389 → 1.099, ab 0.667 → 0.423 | 50.3 % sur 200 | rejeté |
| 135 | uv_adv 1.864 → 1.755, uv_champ 1.389 → 1.295, bv_gank 0.599 → 0.635 | 50.0 % sur 200 | rejeté |
| 136 | st_hand 1.694 → 1.739, bv_gank 0.599 → 0.606 | 49.3 % sur 200 | rejeté |
| 137 | ev_might 0.705 → 1.058 | 50.0 % sur 200 | rejeté |
| 138 | uv_tank 1.212 → 1.165, bv_gank 0.599 → 0.709, st_hand 1.694 → 1.252 | 49.0 % sur 200 | rejeté |
| 139 | st_might 0.554 → 0.685, uv_champ 1.389 → 1.773, remPen 0.617 → 0.575 | 49.5 % sur 200 | rejeté |
| 140 | uv_kw 0.925 → 1.402 | 47.0 % sur 200 | rejeté |
| 141 | st_ctrl 2.035 → 2.295, uv_adv 1.864 → 2.053 | 50.1 % sur 400 | rejeté |
| 142 | uv_ready 0.467 → 0.609, uv_adv 1.864 → 2.225 | 51.3 % sur 400 | rejeté |
| 143 | ev_ctrl 1.238 → 1.496, ev_drew 0.392 → 0.528 | 49.0 % sur 200 | rejeté |
| 144 | st_might 0.554 → 0.678, st_ctrl 2.035 → 1.923 | 51.3 % sur 400 | rejeté |
| 145 | ev_might 0.705 → 0.733, play 1.547 → 0.99 | 47.8 % sur 200 | rejeté |
| 146 | remPen 0.617 → 1, bv_gank 0.599 → 0.494, st_might 0.554 → 0.509 | 49.0 % sur 200 | rejeté |
| 147 | uv_adv 1.864 → 2.176, uv_tank 1.212 → 1.31, ev_might 0.705 → 1.732 | 46.5 % sur 200 | rejeté |
| 148 | ab 0.667 → 0.75, ev_drew 0.392 → 0.272, ev_ctrl 1.238 → 1.634 | 53.3 % sur 600 | rejeté |
| 149 | uv_tank 1.212 → 1.008, st_hand 1.694 → 1.296 | 50.5 % sur 200 | rejeté |
| 150 | st_hand 1.694 → 1.519 | 53.2 % sur 600 | rejeté |
| 151 | ab 0.667 → 0.688 | 52.2 % sur 600 | rejeté |
| 152 | uv_gank 0.688 → 0.911 | 48.8 % sur 400 | rejeté |
| 153 | uv_kw 0.925 → 1.451, ev_might 0.705 → 0.932 | 50.8 % sur 200 | rejeté |
| 154 | ev_might 0.705 → 1.006, marginLethal 2.714 → 3.158 | 50.1 % sur 400 | rejeté |
| 155 | uv_champ 1.389 → 1.079, st_ctrl 2.035 → 2.217 | 51.9 % sur 400 | rejeté |
| 156 | ev_drew 0.392 → 0.545, trap 0.272 → 0.267 | 50.5 % sur 200 | rejeté |
| 157 | uv_kw 0.925 → 1.189, ev_might 0.705 → 0.915, uv_gank 0.688 → 0.924 | 51.0 % sur 400 | rejeté |
| 158 | ev_drew 0.392 → 0.332 | 45.8 % sur 200 | rejeté |
| 159 | uv_kw 0.925 → 0.985 | 53.5 % sur 600 | rejeté |
| 160 | ev_ctrl 1.238 → 0.89, margin 1.5 → 1.47 | 52.3 % sur 400 | rejeté |
| 161 | ev_might 0.705 → 0.813, uv_champ 1.389 → 1.544, ev_units 0.55 → 0.649 | 50.1 % sur 400 | rejeté |
| 162 | ev_drew 0.392 → 0.236, bv_gank 0.599 → 0.638 | 47.0 % sur 200 | rejeté |
| 163 | st_might 0.554 → 0.505, uv_tank 1.212 → 1.316 | 51.7 % sur 600 | rejeté |
| 164 | uv_adv 1.864 → 1.675, ev_might 0.705 → 0.598 | 48.3 % sur 200 | rejeté |
| 165 | ev_units 0.55 → 0.404 | 47.5 % sur 200 | rejeté |
| 166 | st_might 0.554 → 0.711, st_runes 0.491 → 0.59, uv_champ 1.389 → 2.177 | 52.1 % sur 400 | rejeté |
| 167 | ev_units 0.55 → 0.872, uv_kw 0.925 → 1.219 | 51.0 % sur 400 | rejeté |
| 168 | uv_champ 1.389 → 1.4, ev_ctrl 1.238 → 0.699 | 50.8 % sur 200 | rejeté |
| 169 | uv_ready 0.467 → 0.365, uv_adv 1.864 → 2.368 | 48.0 % sur 200 | rejeté |
| 170 | ev_ctrl 1.238 → 0.79, trap 0.272 → 0.369 | 49.0 % sur 200 | rejeté |
| 171 | ev_might 0.705 → 1.09 | 47.8 % sur 200 | rejeté |
| 172 | uv_adv 1.864 → 1.269 | 47.0 % sur 200 | rejeté |
| 173 | trap 0.272 → 0.378, ev_might 0.705 → 0.593 | 48.5 % sur 200 | rejeté |
| 174 | uv_ready 0.467 → 0.564, uv_tank 1.212 → 2.4 | 47.8 % sur 200 | rejeté |
| 175 | ev_might 0.705 → 0.908, margin 1.5 → 1.764 | 51.8 % sur 400 | rejeté |
| 176 | st_might 0.554 → 0.321, uv_kw 0.925 → 0.702, uv_gank 0.688 → 0.664 | 50.3 % sur 200 | rejeté |
| 177 | uv_adv 1.864 → 0.855 | 48.3 % sur 200 | rejeté |
| 178 | st_hand 1.694 → 1.585 | 48.3 % sur 200 | rejeté |
| 179 | ev_drew 0.392 → 0.477 | 50.3 % sur 400 | rejeté |
| 180 | trap 0.272 → 0.23 | 49.5 % sur 400 | rejeté |
| 181 | st_near 1.23 → 2.097 | 45.3 % sur 200 | rejeté |
| 182 | uv_champ 1.389 → 1.803 | 49.5 % sur 200 | rejeté |
| 183 | uv_adv 1.864 → 1.918, play 1.547 → 2.099, uv_gank 0.688 → 0.524 | 50.3 % sur 200 | rejeté |
| 184 | uv_ready 0.467 → 0.588 | 49.0 % sur 200 | rejeté |
| 185 | st_hand 1.694 → 1.578 | 51.3 % sur 400 | rejeté |
| 186 | st_near 1.23 → 0.958 | 51.1 % sur 400 | rejeté |
| 187 | st_ctrl 2.035 → 2.667, uv_ready 0.467 → 0.365, trap 0.272 → 0.367 | 47.3 % sur 200 | rejeté |
| 188 | uv_adv 1.864 → 2.377, uv_ready 0.467 → 1.049 | 43.5 % sur 200 | rejeté |
| 189 | uv_gank 0.688 → 0.818, play 1.547 → 1.774, trap 0.272 → 0.307 | 49.8 % sur 200 | rejeté |
| 190 | margin 1.5 → 1.665 | 50.8 % sur 200 | rejeté |
| 191 | ev_units 0.55 → 0.38, uv_kw 0.925 → 0.493 | 50.0 % sur 200 | rejeté |
| 192 | st_might 0.554 → 0.471, uv_ready 0.467 → 0.401, margin 1.5 → 1.631 | 47.8 % sur 200 | rejeté |
| 193 | uv_tank 1.212 → 1.03, uv_adv 1.864 → 1.543, ev_might 0.705 → 0.704 | 52.9 % sur 400 | rejeté |
| 194 | st_hand 1.694 → 1.833 | 39.8 % sur 200 | rejeté |
| 195 | ab 0.667 → 0.542, ev_might 0.705 → 1.065 | 49.0 % sur 200 | rejeté |
| 196 | st_ctrl 2.035 → 2.672 | 52.6 % sur 400 | rejeté |
| 197 | trap 0.272 → 0.187, uv_champ 1.389 → 2.087 | 51.5 % sur 400 | rejeté |
| 198 | uv_champ 1.389 → 1.449 | 50.0 % sur 200 | rejeté |
| 199 | uv_gank 0.688 → 0.662, ev_units 0.55 → 0.501 | 42.8 % sur 200 | rejeté |
| 200 | st_runes 0.491 → 0.589, marginLethal 2.714 → 3.7, bv_gank 0.599 → 0.72 | 50.0 % sur 200 | rejeté |
| 201 | ev_drew 0.392 → 0.479, remPen 0.617 → 0.797 | 53.2 % sur 600 | rejeté |
| 202 | uv_champ 1.389 → 1.316 | 52.5 % sur 400 | rejeté |
| 203 | st_ctrl 2.035 → 1.135 | 49.8 % sur 200 | rejeté |
| 204 | st_runes 0.491 → 0.38, trap 0.272 → 0.211 | 49.1 % sur 400 | rejeté |
| 205 | uv_kw 0.925 → 0.527 | 48.1 % sur 400 | rejeté |
| 206 | st_near 1.23 → 0.682 | 46.8 % sur 200 | rejeté |
| 207 | ev_units 0.55 → 0.598 | 51.6 % sur 400 | rejeté |
| 208 | ev_ctrl 1.238 → 1.541, st_ctrl 2.035 → 3.444 | 50.1 % sur 400 | rejeté |
| 209 | ev_might 0.705 → 0.848, ev_units 0.55 → 0.43 | 49.8 % sur 200 | rejeté |
| 210 | uv_gank 0.688 → 0.502, st_ctrl 2.035 → 2.767, ab 0.667 → 0.67 | 51.5 % sur 400 | rejeté |
| 211 | remPen 0.617 → 0.345, ev_units 0.55 → 0.678 | 51.4 % sur 400 | rejeté |
| 212 | play 1.547 → 1.452, uv_kw 0.925 → 1.081, ev_drew 0.392 → 0.542 | 46.5 % sur 200 | rejeté |
| 213 | st_might 0.554 → 0.616 | 49.5 % sur 200 | rejeté |
| 214 | uv_gank 0.688 → 0.868, st_hand 1.694 → 2.062 | 47.0 % sur 200 | rejeté |
| 215 | st_hand 1.694 → 1.25, ev_ctrl 1.238 → 1.32, ev_units 0.55 → 0.522 | 48.0 % sur 200 | rejeté |
| 216 | st_runes 0.491 → 0.497, uv_kw 0.925 → 0.863 | 48.0 % sur 200 | rejeté |
| 217 | margin 1.5 → 2.122 | 48.8 % sur 200 | rejeté |
| 218 | st_hand 1.694 → 1.908, ev_might 0.705 → 0.59, remPen 0.617 → 0.782 | 49.8 % sur 200 | rejeté |
| 219 | uv_champ 1.389 → 2.285, ab 0.667 → 1.077 | 52.8 % sur 600 | rejeté |
| 220 | ev_might 0.705 → 0.866, remPen 0.617 → 0.413, bv_gank 0.599 → 0.406 | 48.8 % sur 400 | rejeté |
| 221 | st_near 1.23 → 1.622 | 50.0 % sur 200 | rejeté |
| 222 | uv_ready 0.467 → 0.531 | 53.3 % sur 600 | rejeté |
| 223 | ab 0.667 → 0.718, st_ctrl 2.035 → 2.308 | 50.8 % sur 200 | rejeté |
| 224 | uv_kw 0.925 → 0.861, ev_might 0.705 → 1.281, trap 0.272 → 0.33 | 46.8 % sur 200 | rejeté |
| 225 | ev_might 0.705 → 0.871, play 1.547 → 0.924, ab 0.667 → 0.596 | 52.6 % sur 400 | rejeté |
| 226 | ev_might 0.705 → 0.876 | 52.0 % sur 400 | rejeté |
| 227 | ev_might 0.705 → 0.433, marginLethal 2.714 → 2.194, ab 0.667 → 1.37 | 48.5 % sur 400 | rejeté |
| 228 | ev_drew 0.392 → 0.303 | 52.9 % sur 400 | rejeté |
| 229 | ev_might 0.705 → 0.892, margin 1.5 → 1.866, marginLethal 2.714 → 3.11 | 49.3 % sur 200 | rejeté |
| 230 | trap 0.272 → 0.281, uv_adv 1.864 → 1.128 | 46.0 % sur 200 | rejeté |
| 231 | uv_gank 0.688 → 0.674 | 53.5 % sur 600 | rejeté |
| 232 | marginLethal 2.714 → 3.27, st_hand 1.694 → 2.544, st_might 0.554 → 0.617 | 43.5 % sur 200 | rejeté |
| 233 | ev_might 0.705 → 0.607, uv_ready 0.467 → 0.598 | 47.5 % sur 200 | rejeté |
| 234 | uv_gank 0.688 → 0.624 | 47.8 % sur 200 | rejeté |
| 235 | st_near 1.23 → 1.599 | 51.9 % sur 400 | rejeté |
| 236 | ab 0.667 → 0.859, trap 0.272 → 0.322 | 50.5 % sur 200 | rejeté |
| 237 | ev_units 0.55 → 0.523 | 49.8 % sur 200 | rejeté |
| 238 | ab 0.667 → 1.063, uv_gank 0.688 → 0.794 | 47.0 % sur 200 | rejeté |
| 239 | uv_adv 1.864 → 1.127, remPen 0.617 → 0.863 | 51.0 % sur 600 | rejeté |
| 240 | ev_units 0.55 → 0.581 | 46.3 % sur 200 | rejeté |
| 241 | ev_might 0.705 → 0.931 | 51.0 % sur 400 | rejeté |
| 242 | ev_drew 0.392 → 0.543, st_might 0.554 → 0.638, remPen 0.617 → 0.51 | 50.5 % sur 200 | rejeté |
| 243 | st_ctrl 2.035 → 3.72, ev_might 0.705 → 0.461 | 45.5 % sur 200 | rejeté |
| 244 | uv_adv 1.864 → 1.233 | 51.4 % sur 400 | rejeté |
| 245 | ev_might 0.705 → 0.646, uv_ready 0.467 → 0.591 | 53.3 % sur 600 | rejeté |
| 246 | uv_adv 1.864 → 1.442 | 45.0 % sur 200 | rejeté |
| 247 | ab 0.667 → 0.594, st_hand 1.694 → 2.094, uv_adv 1.864 → 2.391 | 52.2 % sur 600 | rejeté |
| 248 | trap 0.272 → 0.272, st_near 1.23 → 1.379, uv_ready 0.467 → 0.356 | 49.5 % sur 200 | rejeté |
| 249 | uv_champ 1.389 → 2.245, trap 0.272 → 0.485, ev_drew 0.392 → 0.335 | 50.3 % sur 400 | rejeté |
| 250 | ev_might 0.705 → 0.952, st_near 1.23 → 1.126, margin 1.5 → 0.871 | 53.4 % sur 600 | rejeté |
| 251 | ev_ctrl 1.238 → 1.816, st_might 0.554 → 0.503 | 49.4 % sur 400 | rejeté |
| 252 | uv_ready 0.467 → 1.13, st_near 1.23 → 1.109, play 1.547 → 1.438 | 53.6 % sur 600 | rejeté |
| 253 | st_runes 0.491 → 0.259, remPen 0.617 → 0.46, uv_gank 0.688 → 0.827 | 51.6 % sur 400 | rejeté |
| 254 | uv_adv 1.864 → 2.515, uv_gank 0.688 → 0.695 | 51.3 % sur 400 | rejeté |
| 255 | play 1.547 → 1.688 | 50.5 % sur 200 | rejeté |
| 256 | uv_adv 1.864 → 2.703, ev_might 0.705 → 0.348 | 46.8 % sur 200 | rejeté |
| 257 | ev_ctrl 1.238 → 0.955, uv_champ 1.389 → 1.695 | 50.0 % sur 400 | rejeté |
| 258 | uv_adv 1.864 → 2.025, uv_ready 0.467 → 0.576, remPen 0.617 → 0.829 | 50.8 % sur 200 | rejeté |
| 259 | uv_gank 0.688 → 0.908, bv_gank 0.599 → 0.802, uv_ready 0.467 → 0.641 | 47.0 % sur 200 | rejeté |
| 260 | uv_ready 0.467 → 0.326, ev_units 0.55 → 0.366, uv_adv 1.864 → 1.584 | 51.1 % sur 400 | rejeté |
| 261 | uv_champ 1.389 → 1.354, ev_might 0.705 → 1.017 | 50.8 % sur 200 | rejeté |
| 262 | uv_champ 1.389 → 1.97, uv_kw 0.925 → 1.956, ev_drew 0.392 → 0.392 | 52.3 % sur 600 | rejeté |
| 263 | ev_drew 0.392 → 0.571 | 51.0 % sur 400 | rejeté |
| 264 | margin 1.5 → 2.648, uv_champ 1.389 → 2.218, remPen 0.617 → 0.801 | 50.5 % sur 200 | rejeté |
| 265 | st_might 0.554 → 0.373 | 47.8 % sur 200 | rejeté |
| 266 | st_hand 1.694 → 1.869, ev_might 0.705 → 0.651 | 52.4 % sur 400 | rejeté |
| 267 | st_near 1.23 → 1.301 | 48.0 % sur 200 | rejeté |
| 268 | ev_units 0.55 → 0.399, uv_kw 0.925 → 0.736 | 49.0 % sur 200 | rejeté |
| 269 | uv_champ 1.389 → 1.349 | 50.5 % sur 200 | rejeté |
| 270 | st_runes 0.491 → 0.67 | 49.3 % sur 200 | rejeté |
| 271 | ev_units 0.55 → 0.411 | 49.9 % sur 400 | rejeté |
| 272 | st_hand 1.694 → 2.071, remPen 0.617 → 0.601 | 52.1 % sur 400 | rejeté |
| 273 | uv_ready 0.467 → 0.512, uv_champ 1.389 → 1.638 | 41.5 % sur 200 | rejeté |
| 274 | margin 1.5 → 1.621, ev_might 0.705 → 1.054 | 46.5 % sur 200 | rejeté |
| 275 | ev_drew 0.392 → 0.477, ev_units 0.55 → 0.533 | 45.3 % sur 200 | rejeté |
| 276 | ev_drew 0.392 → 0.265, bv_gank 0.599 → 0.687, st_might 0.554 → 0.726 | 49.5 % sur 200 | rejeté |
| 277 | margin 1.5 → 1.784, st_near 1.23 → 1.398, bv_gank 0.599 → 0.497 | 53.2 % sur 600 | rejeté |
| 278 | uv_gank 0.688 → 0.596, trap 0.272 → 0.222 | 44.3 % sur 200 | rejeté |
| 279 | uv_gank 0.688 → 0.906, ev_ctrl 1.238 → 0.779 | 49.8 % sur 200 | rejeté |
| 280 | uv_adv 1.864 → 2.321 | 49.5 % sur 400 | rejeté |
| 281 | ev_ctrl 1.238 → 1.346, st_hand 1.694 → 1.793, uv_adv 1.864 → 2.889 | 47.8 % sur 200 | rejeté |
| 282 | ev_units 0.55 → 0.498 | 51.2 % sur 600 | rejeté |
| 283 | ab 0.667 → 0.817, uv_tank 1.212 → 0.813 | 50.5 % sur 200 | rejeté |
| 284 | remPen 0.617 → 0.674 | 48.0 % sur 200 | rejeté |
| 285 | ev_might 0.705 → 1.201, st_ctrl 2.035 → 2.614 | 50.3 % sur 200 | rejeté |
| 286 | ev_might 0.705 → 0.977, ab 0.667 → 0.504 | 50.4 % sur 400 | rejeté |
| 287 | ev_might 0.705 → 1.203 | 49.8 % sur 200 | rejeté |
| 288 | uv_adv 1.864 → 1.791 | 49.8 % sur 200 | rejeté |
| 289 | uv_adv 1.864 → 2.259 | 47.5 % sur 200 | rejeté |
| 290 | st_ctrl 2.035 → 2.369 | 49.5 % sur 200 | rejeté |
| 291 | ev_might 0.705 → 0.656, ev_units 0.55 → 1 | 52.0 % sur 600 | rejeté |
| 292 | marginLethal 2.714 → 2.783 | 48.8 % sur 200 | rejeté |
| 293 | play 1.547 → 2.072 | 48.8 % sur 200 | rejeté |
| 294 | bv_gank 0.599 → 0.557, st_ctrl 2.035 → 1.875 | 48.8 % sur 200 | rejeté |
| 295 | ev_drew 0.392 → 0.559, remPen 0.617 → 0.535, play 1.547 → 1.555 | 50.0 % sur 200 | rejeté |
| 296 | ev_units 0.55 → 0.335, uv_champ 1.389 → 0.852, trap 0.272 → 0.385 | 48.8 % sur 200 | rejeté |
| 297 | ev_might 0.705 → 0.719, uv_ready 0.467 → 0.593 | 50.5 % sur 200 | rejeté |
| 298 | uv_adv 1.864 → 1.497 | 45.0 % sur 200 | rejeté |
| 299 | margin 1.5 → 3.172, ev_might 0.705 → 0.987 | 44.8 % sur 200 | rejeté |
| 300 | st_near 1.23 → 1.687, st_hand 1.694 → 0.978, uv_ready 0.467 → 0.447 | 51.5 % sur 400 | rejeté |
| 301 | st_runes 0.491 → 0.522, st_hand 1.694 → 1.384, uv_champ 1.389 → 1.498 | 49.3 % sur 200 | rejeté |
| 302 | uv_adv 1.864 → 1.837 | 50.8 % sur 400 | rejeté |
| 303 | ev_ctrl 1.238 → 1.071 | 50.1 % sur 400 | rejeté |
| 304 | st_hand 1.694 → 1.035, bv_gank 0.599 → 0.73 | 50.0 % sur 200 | rejeté |
| 305 | st_hand 1.694 → 2.095, ev_drew 0.392 → 0.416, uv_champ 1.389 → 1.35 | 42.0 % sur 200 | rejeté |
| 306 | uv_ready 0.467 → 0.489, st_might 0.554 → 1.219 | 48.8 % sur 200 | rejeté |
| 307 | uv_champ 1.389 → 1.918, uv_adv 1.864 → 1.679 | 46.3 % sur 200 | rejeté |
| 308 | uv_adv 1.864 → 2.135, marginLethal 2.714 → 2.881, st_ctrl 2.035 → 3.198 | 52.9 % sur 400 | rejeté |
| 309 | ev_drew 0.392 → 0.323, play 1.547 → 2.175, ev_might 0.705 → 0.595 | 51.3 % sur 400 | rejeté |
| 310 | st_runes 0.491 → 0.531 | 52.6 % sur 400 | rejeté |
| 311 | ev_drew 0.392 → 0.585, st_runes 0.491 → 0.573, ev_ctrl 1.238 → 0.923 | 49.8 % sur 200 | rejeté |
| 312 | bv_gank 0.599 → 0.484, ev_drew 0.392 → 0.447 | 49.3 % sur 200 | rejeté |
| 313 | st_might 0.554 → 0.41 | 46.8 % sur 200 | rejeté |
| 314 | st_near 1.23 → 1.494 | 50.3 % sur 200 | rejeté |
| 315 | trap 0.272 → 0.375 | 49.8 % sur 400 | rejeté |
| 316 | st_ctrl 2.035 → 1.527, st_near 1.23 → 0.483 | 48.0 % sur 200 | rejeté |
| 317 | ab 0.667 → 0.662, st_runes 0.491 → 0.358, marginLethal 2.714 → 2.712 | 47.3 % sur 200 | rejeté |
| 318 | uv_champ 1.389 → 1.404, uv_kw 0.925 → 0.57, uv_ready 0.467 → 0.46 | 52.6 % sur 400 | rejeté |
| 319 | margin 1.5 → 1.434 | 48.8 % sur 200 | rejeté |
| 320 | st_runes 0.491 → 0.405, ab 0.667 → 0.651, uv_tank 1.212 → 1.847 | 50.3 % sur 200 | rejeté |
| 321 | st_near 1.23 → 1.293, ev_units 0.55 → 0.296, uv_champ 1.389 → 1.688 | 51.6 % sur 400 | rejeté |
| 322 | ev_units 0.55 → 0.508 | 49.0 % sur 200 | rejeté |
| 323 | st_might 0.554 → 0.766, uv_tank 1.212 → 1.278 | 49.8 % sur 200 | rejeté |
| 324 | ev_might 0.705 → 1.608, ev_units 0.55 → 0.522 | 52.9 % sur 400 | rejeté |
| 325 | st_runes 0.491 → 0.608 | 52.3 % sur 600 | rejeté |
| 326 | ev_drew 0.392 → 0.593 | 46.5 % sur 200 | rejeté |
| 327 | uv_gank 0.688 → 0.73 | 49.0 % sur 200 | rejeté |
| 328 | ev_units 0.55 → 0.702, st_ctrl 2.035 → 1.715, marginLethal 2.714 → 1.837 | 47.5 % sur 200 | rejeté |
| 329 | ab 0.667 → 0.583 | 47.8 % sur 200 | rejeté |
| 330 | marginLethal 2.714 → 3.171 | 48.3 % sur 200 | rejeté |
| 331 | st_hand 1.694 → 1.225, ev_might 0.705 → 0.785, uv_champ 1.389 → 0.896 | 51.1 % sur 400 | rejeté |
| 332 | st_near 1.23 → 1.179 | 49.5 % sur 200 | rejeté |
| 333 | st_might 0.554 → 0.705, st_runes 0.491 → 0.312, uv_gank 0.688 → 0.777 | 50.4 % sur 400 | rejeté |
| 334 | uv_tank 1.212 → 1.026, ev_drew 0.392 → 0.343 | 50.3 % sur 200 | rejeté |
| 335 | marginLethal 2.714 → 2.611, st_ctrl 2.035 → 1.268, uv_kw 0.925 → 0.936 | 44.5 % sur 200 | rejeté |
| 336 | ev_ctrl 1.238 → 1.221, play 1.547 → 2.26 | 52.1 % sur 400 | rejeté |
| 337 | uv_champ 1.389 → 0.946, ev_units 0.55 → 0.833 | 51.1 % sur 400 | rejeté |
| 338 | uv_adv 1.864 → 1.189, st_hand 1.694 → 1.113 | 50.5 % sur 200 | rejeté |
| 339 | st_might 0.554 → 1.127, uv_champ 1.389 → 1.486, uv_tank 1.212 → 1.938 | 52.9 % sur 400 | rejeté |
| 340 | uv_adv 1.864 → 1.916, uv_champ 1.389 → 1.55, ev_might 0.705 → 0.767 | 47.3 % sur 200 | rejeté |
| 341 | uv_kw 0.925 → 0.789, st_ctrl 2.035 → 3.23 | 45.3 % sur 200 | rejeté |
| 342 | play 1.547 → 1.988, uv_kw 0.925 → 0.948 | 50.3 % sur 200 | rejeté |
| 343 | ev_might 0.705 → 0.699, ev_units 0.55 → 0.795, uv_adv 1.864 → 3.006 | 50.5 % sur 400 | rejeté |
| 344 | uv_champ 1.389 → 0.988, ab 0.667 → 0.341, ev_might 0.705 → 1.347 | 47.3 % sur 200 | rejeté |
| 345 | st_might 0.554 → 0.438, ev_might 0.705 → 0.888 | 52.9 % sur 400 | rejeté |
| 346 | ev_drew 0.392 → 0.438 | 48.9 % sur 400 | rejeté |
| 347 | st_ctrl 2.035 → 2.629, uv_gank 0.688 → 0.27, margin 1.5 → 1.838 | 50.0 % sur 400 | rejeté |
| 348 | uv_ready 0.467 → 0.367 | 50.5 % sur 200 | rejeté |
| 349 | st_might 0.554 → 0.671 | 50.5 % sur 200 | rejeté |
| 350 | uv_adv 1.864 → 2.181, uv_champ 1.389 → 1.748, ev_drew 0.392 → 0.444 | 47.3 % sur 200 | rejeté |
| 351 | marginLethal 2.714 → 5.331, uv_kw 0.925 → 0.83 | 49.0 % sur 400 | rejeté |
| 352 | st_near 1.23 → 1.237, ev_might 0.705 → 1.115 | 52.0 % sur 600 | rejeté |
| 353 | trap 0.272 → 0.277, uv_gank 0.688 → 0.728 | 46.8 % sur 200 | rejeté |
| 354 | ev_ctrl 1.238 → 1.705 | 52.3 % sur 400 | rejeté |
| 355 | st_hand 1.694 → 3.809, st_near 1.23 → 1.111, uv_kw 0.925 → 0.764 | 50.3 % sur 200 | rejeté |
| 356 | uv_adv 1.864 → 1.343, st_ctrl 2.035 → 1.207, marginLethal 2.714 → 3.176 | 50.1 % sur 400 | rejeté |
| 357 | uv_champ 1.389 → 1.253, uv_ready 0.467 → 0.687, uv_adv 1.864 → 1.671 | 50.3 % sur 200 | rejeté |
| 358 | st_ctrl 2.035 → 1.922 | 49.0 % sur 400 | rejeté |
| 359 | ev_units 0.55 → 0.546 | 50.8 % sur 400 | rejeté |
| 360 | uv_tank 1.212 → 1.523 | 51.6 % sur 400 | rejeté |
| 361 | st_might 0.554 → 0.441, st_runes 0.491 → 0.357, uv_adv 1.864 → 1.017 | 49.3 % sur 200 | rejeté |
| 362 | st_ctrl 2.035 → 1.169 | 46.5 % sur 200 | rejeté |
| 363 | uv_tank 1.212 → 1.247 | 51.6 % sur 400 | rejeté |
| 364 | uv_adv 1.864 → 2.056, ev_might 0.705 → 0.918, margin 1.5 → 1.518 | 46.8 % sur 200 | rejeté |
| 365 | st_hand 1.694 → 1.817, bv_gank 0.599 → 0.604, st_ctrl 2.035 → 1.879 | 52.5 % sur 400 | rejeté |
| 366 | st_near 1.23 → 1.271 | 52.0 % sur 400 | rejeté |
| 367 | bv_gank 0.599 → 0.603 | 50.9 % sur 400 | rejeté |
| 368 | ev_ctrl 1.238 → 1.465, trap 0.272 → 0.169, st_hand 1.694 → 2.003 | 50.3 % sur 200 | rejeté |
| 369 | ev_drew 0.392 → 0.328, bv_gank 0.599 → 0.446, remPen 0.617 → 0.728 | 51.5 % sur 400 | rejeté |
| 370 | ev_units 0.55 → 0.451, ev_might 0.705 → 0.556 | 51.0 % sur 400 | rejeté |
| 371 | play 1.547 → 1.414, ev_might 0.705 → 0.635, uv_champ 1.389 → 2.032 | 50.5 % sur 200 | rejeté |
| 372 | uv_kw 0.925 → 1.732, uv_tank 1.212 → 1.525, trap 0.272 → 0.288 | 47.0 % sur 200 | rejeté |
| 373 | ev_units 0.55 → 0.516, st_ctrl 2.035 → 1.656 | 51.9 % sur 600 | rejeté |
| 374 | bv_gank 0.599 → 0.551, marginLethal 2.714 → 2.45 | 51.8 % sur 600 | rejeté |
| 375 | ev_might 0.705 → 0.681, ev_units 0.55 → 0.44 | 52.4 % sur 400 | rejeté |
| 376 | uv_adv 1.864 → 1.293, margin 1.5 → 2.444 | 46.8 % sur 200 | rejeté |
| 377 | uv_kw 0.925 → 0.783, ev_might 0.705 → 0.647 | 51.1 % sur 400 | rejeté |
| 378 | ev_ctrl 1.238 → 1.445 | 46.3 % sur 200 | rejeté |
| 379 | st_might 0.554 → 0.464, trap 0.272 → 0.197 | 51.4 % sur 600 | rejeté |
| 380 | uv_ready 0.467 → 0.291, uv_champ 1.389 → 2.176, ab 0.667 → 0.569 | 51.8 % sur 600 | rejeté |
| 381 | uv_gank 0.688 → 0.563 | 52.6 % sur 400 | rejeté |
| 382 | uv_champ 1.389 → 1.321, st_near 1.23 → 1.257, ev_might 0.705 → 0.373 | 40.5 % sur 200 | rejeté |
| 383 | st_near 1.23 → 1.005, bv_gank 0.599 → 0.44 | 47.8 % sur 200 | rejeté |
| 384 | ev_might 0.705 → 0.59, ev_ctrl 1.238 → 1.609, uv_ready 0.467 → 0.399 | 50.8 % sur 400 | rejeté |
| 385 | play 1.547 → 2.13 | 47.5 % sur 400 | rejeté |
| 386 | ev_might 0.705 → 0.657, bv_gank 0.599 → 0.491, ev_units 0.55 → 0.558 | 46.8 % sur 200 | rejeté |
| 387 | play 1.547 → 2.195, st_near 1.23 → 1.818 | 50.8 % sur 200 | rejeté |
| 388 | st_ctrl 2.035 → 1.261 | 52.5 % sur 400 | rejeté |
| 389 | st_might 0.554 → 0.639 | 47.0 % sur 200 | rejeté |
| 390 | uv_ready 0.467 → 0.571, st_hand 1.694 → 1.909, st_might 0.554 → 0.502 | 47.9 % sur 400 | rejeté |
| 391 | ev_ctrl 1.238 → 1.39, uv_adv 1.864 → 1.939, ev_units 0.55 → 0.488 | 49.5 % sur 200 | rejeté |
| 392 | st_hand 1.694 → 1.825, uv_gank 0.688 → 0.402 | 50.5 % sur 200 | rejeté |
| 393 | bv_gank 0.599 → 0.48, trap 0.272 → 0.202, st_ctrl 2.035 → 3.57 | 48.5 % sur 200 | rejeté |
| 394 | st_ctrl 2.035 → 1.586 | 49.1 % sur 400 | rejeté |
| 395 | marginLethal 2.714 → 2.037, play 1.547 → 0.906, trap 0.272 → 0.258 | 52.5 % sur 400 | rejeté |
| 396 | st_might 0.554 → 0.617, ev_ctrl 1.238 → 1.264 | 52.6 % sur 400 | rejeté |
| 397 | ev_ctrl 1.238 → 1.095, ab 0.667 → 0.895 | 50.3 % sur 400 | rejeté |
| 398 | st_hand 1.694 → 1.388, uv_champ 1.389 → 1.608 | 52.5 % sur 400 | rejeté |
| 399 | uv_champ 1.389 → 2.025, uv_kw 0.925 → 0.792 | 51.8 % sur 400 | rejeté |
| 400 | uv_adv 1.864 → 1.815, st_hand 1.694 → 1.813 | 44.5 % sur 200 | rejeté |
| 401 | trap 0.272 → 0.214 | 47.3 % sur 200 | rejeté |
| 402 | st_hand 1.694 → 2.466, uv_tank 1.212 → 1.053 | 50.0 % sur 200 | rejeté |
| 403 | st_near 1.23 → 1.377, ev_drew 0.392 → 0.412 | 46.3 % sur 200 | rejeté |
| 404 | ev_might 0.705 → 0.606, uv_adv 1.864 → 1.661 | 49.5 % sur 200 | rejeté |
| 405 | st_might 0.554 → 1.41, uv_gank 0.688 → 0.837 | 51.8 % sur 400 | rejeté |
| 406 | st_near 1.23 → 1, ev_might 0.705 → 0.777 | 47.5 % sur 200 | rejeté |
| 407 | st_hand 1.694 → 1.858 | 50.8 % sur 200 | rejeté |
| 408 | uv_ready 0.467 → 0.594 | 49.8 % sur 200 | rejeté |
| 409 | st_ctrl 2.035 → 2.118, uv_kw 0.925 → 1.703, uv_tank 1.212 → 1.539 | 44.5 % sur 200 | rejeté |
| 410 | uv_gank 0.688 → 1.199, uv_tank 1.212 → 1.501, ev_might 0.705 → 1.106 | 42.3 % sur 200 | rejeté |
| 411 | play 1.547 → 1.838, st_near 1.23 → 1.915 | 52.0 % sur 400 | rejeté |
| 412 | st_hand 1.694 → 1.312 | 50.3 % sur 200 | rejeté |
| 413 | st_might 0.554 → 0.461, ev_might 0.705 → 0.724, play 1.547 → 1.453 | 46.8 % sur 200 | rejeté |
| 414 | trap 0.272 → 0.365, ev_units 0.55 → 0.788, ev_might 0.705 → 0.675 | 49.3 % sur 200 | rejeté |
| 415 | ev_units 0.55 → 0.484, margin 1.5 → 1.293 | 47.0 % sur 200 | rejeté |
| 416 | st_hand 1.694 → 1.501 | 48.0 % sur 200 | rejeté |
| 417 | uv_ready 0.467 → 0.472 | 46.5 % sur 200 | rejeté |
| 418 | st_hand 1.694 → 2.89, st_might 0.554 → 0.394 | 54.5 % sur 600 | **adopté** |
| 419 | uv_adv 1.864 → 1.729 | 48.3 % sur 200 | rejeté |
| 420 | st_might 0.394 → 0.67, bv_gank 0.599 → 0.651, uv_ready 0.467 → 0.63 | 50.3 % sur 400 | rejeté |
| 421 | st_near 1.23 → 1.341, ev_units 0.55 → 0.653, remPen 0.617 → 0.555 | 46.0 % sur 200 | rejeté |
| 422 | uv_ready 0.467 → 0.47, st_near 1.23 → 1.501, ev_drew 0.392 → 0.229 | 43.8 % sur 200 | rejeté |
| 423 | ev_drew 0.392 → 0.611, st_might 0.394 → 0.408, st_ctrl 2.035 → 2.003 | 46.8 % sur 200 | rejeté |
| 424 | ev_might 0.705 → 0.652, margin 1.5 → 0.905 | 52.6 % sur 400 | rejeté |
| 425 | bv_gank 0.599 → 0.543 | 45.3 % sur 200 | rejeté |
| 426 | st_might 0.394 → 0.426 | 50.4 % sur 400 | rejeté |
| 427 | ev_ctrl 1.238 → 1.258 | 49.8 % sur 200 | rejeté |
| 428 | uv_kw 0.925 → 0.696 | 52.8 % sur 600 | rejeté |
| 429 | st_hand 2.89 → 3.689, uv_kw 0.925 → 1.208 | 47.3 % sur 200 | rejeté |
| 430 | st_near 1.23 → 1.16, uv_champ 1.389 → 1.062, uv_ready 0.467 → 0.338 | 46.3 % sur 200 | rejeté |
| 431 | st_near 1.23 → 1.473, ev_ctrl 1.238 → 1.461 | 48.3 % sur 200 | rejeté |
| 432 | ev_ctrl 1.238 → 0.719 | 49.8 % sur 200 | rejeté |
| 433 | st_hand 2.89 → 2.773 | 50.0 % sur 200 | rejeté |
| 434 | uv_gank 0.688 → 0.54 | 49.3 % sur 200 | rejeté |
| 435 | ev_might 0.705 → 0.683, ev_units 0.55 → 0.796, uv_champ 1.389 → 1.573 | 45.5 % sur 200 | rejeté |
| 436 | bv_gank 0.599 → 0.682, ev_units 0.55 → 0.655, st_ctrl 2.035 → 2.563 | 45.0 % sur 200 | rejeté |
| 437 | st_might 0.394 → 0.263, ab 0.667 → 0.7, trap 0.272 → 0.248 | 46.0 % sur 200 | rejeté |
| 438 | remPen 0.617 → 0.831 | 52.4 % sur 400 | rejeté |
| 439 | ev_units 0.55 → 0.449, play 1.547 → 1.702, uv_gank 0.688 → 0.534 | 50.8 % sur 400 | rejeté |
| 440 | marginLethal 2.714 → 1.895 | 50.4 % sur 400 | rejeté |
| 441 | remPen 0.617 → 0.667, ev_drew 0.392 → 0.298, ev_ctrl 1.238 → 0.767 | 52.2 % sur 600 | rejeté |
| 442 | ev_drew 0.392 → 0.255 | 53.2 % sur 600 | rejeté |
| 443 | uv_ready 0.467 → 0.496 | 51.5 % sur 400 | rejeté |
| 444 | uv_champ 1.389 → 2.268, remPen 0.617 → 1.114 | 48.3 % sur 200 | rejeté |
| 445 | st_might 0.394 → 0.269 | 52.3 % sur 600 | rejeté |
| 446 | ev_drew 0.392 → 0.517 | 52.0 % sur 400 | rejeté |
| 447 | st_might 0.394 → 0.457 | 50.0 % sur 200 | rejeté |
| 448 | ev_drew 0.392 → 0.405, trap 0.272 → 0.43, ev_might 0.705 → 0.387 | 52.0 % sur 600 | rejeté |
| 449 | bv_gank 0.599 → 0.674 | 48.3 % sur 200 | rejeté |
| 450 | uv_kw 0.925 → 1.245, st_ctrl 2.035 → 2.546 | 49.0 % sur 200 | rejeté |
| 451 | ev_drew 0.392 → 0.335, ab 0.667 → 0.472, uv_tank 1.212 → 1.552 | 52.4 % sur 400 | rejeté |
| 452 | ev_might 0.705 → 0.38, marginLethal 2.714 → 2.735 | 47.3 % sur 200 | rejeté |
| 453 | ev_units 0.55 → 0.481, ev_ctrl 1.238 → 1.405, margin 1.5 → 0.947 | 52.8 % sur 400 | rejeté |
| 454 | st_near 1.23 → 1.304, remPen 0.617 → 0.429, margin 1.5 → 1.795 | 53.1 % sur 600 | rejeté |
| 455 | st_ctrl 2.035 → 2.188, uv_ready 0.467 → 0.745, play 1.547 → 2.108 | 43.3 % sur 200 | rejeté |
| 456 | bv_gank 0.599 → 0.998, ev_might 0.705 → 0.736, st_near 1.23 → 2.055 | 47.8 % sur 200 | rejeté |
| 457 | uv_kw 0.925 → 1 | 43.0 % sur 200 | rejeté |
| 458 | ev_might 0.705 → 1.108, uv_champ 1.389 → 0.847, trap 0.272 → 0.232 | 49.5 % sur 200 | rejeté |
| 459 | st_ctrl 2.035 → 1.805, ev_units 0.55 → 0.859 | 52.6 % sur 400 | rejeté |
| 460 | marginLethal 2.714 → 2.602 | 49.3 % sur 400 | rejeté |
| 461 | ev_drew 0.392 → 0.642, marginLethal 2.714 → 4.086, ab 0.667 → 0.878 | 50.9 % sur 400 | rejeté |
| 462 | uv_gank 0.688 → 0.542 | 52.9 % sur 400 | rejeté |
| 463 | uv_adv 1.864 → 2.096 | 46.0 % sur 200 | rejeté |
| 464 | uv_tank 1.212 → 1.319, ev_ctrl 1.238 → 1.371, play 1.547 → 2.323 | 48.3 % sur 200 | rejeté |
| 465 | margin 1.5 → 1.522 | 49.5 % sur 200 | rejeté |
| 466 | ev_ctrl 1.238 → 0.869 | 49.1 % sur 400 | rejeté |
| 467 | st_hand 2.89 → 1.946, st_ctrl 2.035 → 2.046, remPen 0.617 → 0.628 | 50.8 % sur 200 | rejeté |

## Changements adoptés (40 derniers)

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

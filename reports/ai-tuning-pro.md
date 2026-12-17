# Réglage de l’IA par auto-apprentissage — Pro Player (profil `pro`)

Dernière session : 2026-12-17 11:28 UTC · 36 essais · 5 adoptés · 3904 parties · 300 min max · 4 processus.
Total depuis le début : 34304 parties.
Poids appris contre poids de départ : **50.0 %** de victoires sur 128 parties.

## Poids actuels (différents des valeurs de départ)

| Poids | Départ | Actuel |
|---|---|---|
| ev_might | 0.6 | 0.275 |
| ev_units | 0.3 | 0.376 |
| ev_ctrl | 1.5 | 1.151 |
| ev_drew | 0.8 | 0.351 |
| st_near | 2 | 2.278 |
| st_ctrl | 2.5 | 1.192 |
| st_might | 0.6 | 0.607 |
| st_hand | 0.8 | 0.602 |
| st_runes | 0.3 | 0.117 |
| uv_kw | 1.2 | 1.202 |
| uv_tank | 1 | 0.909 |
| uv_gank | 0.5 | 0.636 |
| bv_gank | 0.6 | 0.692 |
| uv_champ | 1 | 1.32 |
| uv_ready | 0.8 | 0.824 |
| uv_adv | 1.5 | 1.146 |
| play | 1 | 0.765 |
| trap | 1 | 1.923 |
| margin | 2 | 1.173 |
| ab | 0.4 | 0.386 |

## Qualité de jeu des poids actuels (toutes les parties de la session)

- Actions refusées par le moteur : 781671 (200.22 par partie)
- Parties bloquées : 0
- Erreurs : 0

Cartes gardées en main en fin de tour alors qu’elles étaient payables (hors [Reaction]) — à vérifier à la main :

| Carte | Fins de tour payable en main | Fins de tour en main |
|---|---|---|
| Seal of Focus | 62 | 66 |
| Seal of Discord | 108 | 119 |
| Seal of Rage | 133 | 157 |
| Seal of Strength | 33 | 39 |
| Seal of Unity | 66 | 84 |
| Charm | 944 | 1454 |
| Detonate | 183 | 291 |
| Bellows Breath | 827 | 1338 |
| Acceptable Losses | 34 | 56 |
| Factory Recall | 83 | 139 |
| Twilight Shroud | 215 | 365 |
| Steel Paws | 139 | 255 |
| Cleave | 246 | 481 |
| Bullet Time, Miss Fortune | 68 | 139 |
| Punch First | 1081 | 2243 |
| The List | 176 | 367 |
| Nazuman Ntofo | 98 | 206 |
| Hextech Ray | 119 | 256 |
| Sabotage | 347 | 768 |
| Blood Rush | 91 | 204 |

Ciblages suspects (un pump sur l’ennemi, un sort nuisible sur sa propre unité) — souvent un bug de l’IA :

| Carte : ciblage | Fois |
|---|---|
| Gust : hand sur ma propre unité (en combat) | 80 |
| Gust : hand sur ma propre unité | 10 |
| Blastcone Fae : might sur ma propre unité | 8 |
| War Scout : pump sur une unité ennemie | 5 |
| Fight or Flight : recall sur ma propre unité (en combat) | 4 |
| Fight or Flight : recall sur ma propre unité | 1 |
| Wind and Ghosts : hand sur ma propre unité (en combat) | 1 |
| Solari Shieldbearer : stun sur ma propre unité | 1 |
| Piercing Light : dmg sur ma propre unité | 1 |
| Rebuke : hand sur ma propre unité (en combat) | 1 |

## Essais de cette session

| # | Changement | Score du challenger | Résultat |
|---|---|---|---|
| 1 | ev_drew 0.443 → 0.553 | 50.0 % sur 64 | rejeté |
| 2 | ev_drew 0.443 → 0.329, ev_ctrl 1.14 → 1.041, marginLethal 2.5 → 1.83 | 50.0 % sur 64 | rejeté |
| 3 | st_near 2.278 → 2.309 | 50.8 % sur 64 | rejeté |
| 4 | ev_drew 0.443 → 0.676, uv_champ 1 → 0.683, uv_adv 1.146 → 1.091 | 48.4 % sur 64 | rejeté |
| 5 | ab 0.4 → 0.517, st_near 2.278 → 2.774, ev_drew 0.443 → 0.566 | 50.8 % sur 64 | rejeté |
| 6 | st_near 2.278 → 2.65, uv_champ 1 → 1.39, st_hand 0.728 → 1.387 | 51.2 % sur 128 | rejeté |
| 7 | ev_ctrl 1.14 → 1.497, ev_drew 0.443 → 0.351, ab 0.4 → 0.3 | 55.5 % sur 192 | **adopté** |
| 8 | play 1.059 → 0.765, st_might 0.602 → 0.742, st_ctrl 1.331 → 1.192 | 54.7 % sur 192 | **adopté** |
| 9 | ev_ctrl 1.497 → 1.151, st_might 0.742 → 0.607, uv_gank 0.5 → 0.636 | 55.7 % sur 192 | **adopté** |
| 10 | ev_might 0.231 → 0.143, ab 0.3 → 0.176 | 39.8 % sur 64 | rejeté |
| 11 | uv_gank 0.636 → 0.57, ev_might 0.231 → 0.133, margin 1.173 → 1.189 | 46.1 % sur 64 | rejeté |
| 12 | margin 1.173 → 1.011, bv_gank 0.692 → 0.785 | 41.4 % sur 64 | rejeté |
| 13 | st_hand 0.728 → 0.516, ev_drew 0.351 → 0.469, remPen 0.9 → 0.476 | 50.0 % sur 64 | rejeté |
| 14 | ab 0.3 → 0.444, margin 1.173 → 1.731 | 51.2 % sur 128 | rejeté |
| 15 | trap 1.923 → 1.506, uv_gank 0.636 → 0.451 | 50.8 % sur 64 | rejeté |
| 16 | uv_kw 1.202 → 1.135 | 43.8 % sur 64 | rejeté |
| 17 | uv_champ 1 → 1.12 | 46.9 % sur 64 | rejeté |
| 18 | st_hand 0.728 → 0.56 | 44.5 % sur 64 | rejeté |
| 19 | trap 1.923 → 1.2 | 50.4 % sur 128 | rejeté |
| 20 | trap 1.923 → 1.471 | 50.8 % sur 128 | rejeté |
| 21 | play 0.765 → 0.666, uv_tank 0.909 → 0.838 | 38.3 % sur 64 | rejeté |
| 22 | uv_champ 1 → 1.32 | 56.3 % sur 192 | **adopté** |
| 23 | bv_gank 0.692 → 0.73, st_hand 0.728 → 0.508 | 54.2 % sur 192 | rejeté |
| 24 | trap 1.923 → 2.738, ev_might 0.231 → 0.292 | 52.0 % sur 128 | rejeté |
| 25 | ev_drew 0.351 → 0.283, remPen 0.9 → 0.488, trap 1.923 → 4.252 | 47.7 % sur 128 | rejeté |
| 26 | ev_units 0.376 → 0.658, play 0.765 → 0.508 | 50.0 % sur 64 | rejeté |
| 27 | margin 1.173 → 0.943, uv_champ 1.32 → 1.23, st_hand 0.728 → 0.899 | 50.0 % sur 64 | rejeté |
| 28 | uv_adv 1.146 → 1.253, ev_might 0.231 → 0.137, st_ctrl 1.192 → 1.636 | 50.3 % sur 192 | rejeté |
| 29 | ev_drew 0.351 → 0.15, ev_ctrl 1.151 → 0.778, uv_adv 1.146 → 0.923 | 50.4 % sur 128 | rejeté |
| 30 | st_ctrl 1.192 → 1.345, st_near 2.278 → 3.839, ev_drew 0.351 → 0.396 | 41.4 % sur 64 | rejeté |
| 31 | bv_gank 0.692 → 0.839 | 48.4 % sur 64 | rejeté |
| 32 | st_might 0.607 → 0.992, ev_might 0.231 → 0.392, ev_drew 0.351 → 0.566 | 52.3 % sur 192 | rejeté |
| 33 | ev_might 0.231 → 0.302, uv_adv 1.146 → 2.737 | 44.5 % sur 64 | rejeté |
| 34 | ev_might 0.231 → 0.129 | 50.8 % sur 64 | rejeté |
| 35 | uv_ready 0.824 → 1.003, uv_gank 0.636 → 0.595, ev_might 0.231 → 0.248 | 46.1 % sur 64 | rejeté |
| 36 | ev_might 0.231 → 0.275, st_hand 0.728 → 0.602, ab 0.3 → 0.386 | 58.9 % sur 192 | **adopté** |

## Changements adoptés (40 derniers)

- 2026-12-17 : ev_might 0.231 → 0.275, st_hand 0.728 → 0.602, ab 0.3 → 0.386 (58.9 % sur 192)
- 2026-12-17 : uv_champ 1 → 1.32 (56.3 % sur 192)
- 2026-12-17 : ev_ctrl 1.497 → 1.151, st_might 0.742 → 0.607, uv_gank 0.5 → 0.636 (55.7 % sur 192)
- 2026-12-17 : play 1.059 → 0.765, st_might 0.602 → 0.742, st_ctrl 1.331 → 1.192 (54.7 % sur 192)
- 2026-12-17 : ev_ctrl 1.14 → 1.497, ev_drew 0.443 → 0.351, ab 0.4 → 0.3 (55.5 % sur 192)
- 2026-12-16 : trap 1.271 → 1.923 (55.2 % sur 192)
- 2026-12-14 : margin 1.287 → 1.173, ev_might 0.284 → 0.231, ev_units 0.3 → 0.376 (56.0 % sur 192)
- 2026-12-13 : ev_drew 0.542 → 0.443, ev_ctrl 0.956 → 1.14, uv_tank 1 → 0.909 (55.5 % sur 192)
- 2026-12-13 : uv_kw 1.2 → 1.202 (54.7 % sur 192)
- 2026-12-13 : st_runes 0.21 → 0.117, ev_drew 0.63 → 0.542 (55.7 % sur 192)
- 2026-12-12 : ev_might 0.45 → 0.284 (54.7 % sur 192)
- 2026-12-12 : uv_adv 1.375 → 1.146, trap 1 → 1.271 (54.7 % sur 192)
- 2026-12-11 : st_near 2.008 → 2.278, ev_drew 0.735 → 0.63 (55.2 % sur 192)
- 2026-12-11 : st_might 0.623 → 0.602, st_hand 0.597 → 0.728 (54.7 % sur 192)
- 2026-12-11 : st_runes 0.187 → 0.21, ev_might 0.763 → 0.45 (54.7 % sur 192)
- 2026-12-11 : st_ctrl 2.5 → 1.331, st_near 2.366 → 2.008, st_runes 0.291 → 0.187 (56.0 % sur 192)
- 2026-12-10 : st_might 1.08 → 0.623, uv_ready 0.8 → 0.824, margin 2.315 → 1.287 (55.7 % sur 192)
- 2026-12-10 : ev_ctrl 1.5 → 0.956, st_might 0.6 → 1.08, st_runes 0.254 → 0.291 (55.5 % sur 192)
- 2026-12-10 : uv_adv 1.5 → 1.375, play 1 → 1.059, margin 2 → 2.315 (55.2 % sur 192)
- 2026-12-09 : bv_gank 0.687 → 0.692, ev_drew 0.8 → 0.735, st_hand 0.8 → 0.597 (55.2 % sur 192)
- 2026-12-08 : st_near 2 → 2.366, ev_might 0.6 → 0.763 (55.2 % sur 192)
- 2026-12-08 : st_runes 0.3 → 0.254, bv_gank 0.6 → 0.687 (56.3 % sur 192)

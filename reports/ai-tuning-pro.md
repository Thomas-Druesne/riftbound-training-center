# Réglage de l’IA par auto-apprentissage — Pro Player (profil `pro`)

Dernière session : 2026-12-16 00:30 UTC · 40 essais · 0 adopté · 4032 parties · 300 min max · 4 processus.
Total depuis le début : 26112 parties.
Poids appris contre poids de départ : **50.4 %** de victoires sur 128 parties.

## Poids actuels (différents des valeurs de départ)

| Poids | Départ | Actuel |
|---|---|---|
| ev_might | 0.6 | 0.231 |
| ev_units | 0.3 | 0.376 |
| ev_ctrl | 1.5 | 1.14 |
| ev_drew | 0.8 | 0.443 |
| st_near | 2 | 2.278 |
| st_ctrl | 2.5 | 1.331 |
| st_might | 0.6 | 0.602 |
| st_hand | 0.8 | 0.728 |
| st_runes | 0.3 | 0.117 |
| uv_kw | 1.2 | 1.202 |
| uv_tank | 1 | 0.909 |
| bv_gank | 0.6 | 0.692 |
| uv_ready | 0.8 | 0.824 |
| uv_adv | 1.5 | 1.146 |
| play | 1 | 1.059 |
| trap | 1 | 1.271 |
| margin | 2 | 1.173 |

## Qualité de jeu des poids actuels (toutes les parties de la session)

- Actions refusées par le moteur : 612248 (151.85 par partie)
- Parties bloquées : 0
- Erreurs : 0

Cartes gardées en main en fin de tour alors qu’elles étaient payables (hors [Reaction]) — à vérifier à la main :

| Carte | Fins de tour payable en main | Fins de tour en main |
|---|---|---|
| Seal of Focus | 66 | 71 |
| Seal of Unity | 100 | 109 |
| Seal of Discord | 76 | 83 |
| Seal of Rage | 164 | 186 |
| Seal of Strength | 52 | 62 |
| Charm | 885 | 1407 |
| Bellows Breath | 801 | 1306 |
| Twilight Shroud | 242 | 399 |
| Steel Paws | 163 | 276 |
| Detonate | 111 | 192 |
| Cleave | 240 | 466 |
| Piercing Light | 96 | 190 |
| Runeblade Anvil | 71 | 142 |
| Punch First | 1013 | 2054 |
| The List | 178 | 370 |
| Factory Recall | 83 | 173 |
| Hextech Ray | 132 | 281 |
| Blood Rush | 89 | 190 |
| Nazuman Ntofo | 97 | 212 |
| Sabotage | 309 | 678 |

Ciblages suspects (un pump sur l’ennemi, un sort nuisible sur sa propre unité) — souvent un bug de l’IA :

| Carte : ciblage | Fois |
|---|---|
| Gust : hand sur ma propre unité (en combat) | 76 |
| Gust : hand sur ma propre unité | 21 |
| Blastcone Fae : might sur ma propre unité | 11 |
| Piercing Light : dmg sur ma propre unité | 4 |
| Solari Shieldbearer : stun sur ma propre unité | 3 |
| War Scout : pump sur une unité ennemie | 2 |
| Rebuke : hand sur ma propre unité (en combat) | 2 |
| Improvised Projectile : dmg sur ma propre unité | 1 |
| Fight or Flight : recall sur ma propre unité (en combat) | 1 |
| Fight or Flight : recall sur ma propre unité | 1 |

## Essais de cette session

| # | Changement | Score du challenger | Résultat |
|---|---|---|---|
| 1 | uv_champ 1 → 0.52, bv_gank 0.692 → 0.716, uv_tank 0.909 → 0.719 | 39.8 % sur 64 | rejeté |
| 2 | st_might 0.602 → 0.414, st_hand 0.728 → 1.223 | 47.7 % sur 64 | rejeté |
| 3 | uv_ready 0.824 → 0.943 | 46.9 % sur 128 | rejeté |
| 4 | uv_tank 0.909 → 1.129 | 50.0 % sur 64 | rejeté |
| 5 | st_runes 0.117 → 0.119 | 50.0 % sur 64 | rejeté |
| 6 | st_runes 0.117 → 0.096, st_might 0.602 → 0.708, uv_adv 1.146 → 1.447 | 46.1 % sur 64 | rejeté |
| 7 | uv_adv 1.146 → 0.848, st_hand 0.728 → 0.732 | 49.2 % sur 128 | rejeté |
| 8 | uv_champ 1 → 0.772, ev_ctrl 1.14 → 1.3, trap 1.271 → 2.155 | 50.3 % sur 192 | rejeté |
| 9 | uv_adv 1.146 → 1.333, ev_might 0.231 → 0.259 | 40.6 % sur 64 | rejeté |
| 10 | st_might 0.602 → 0.385 | 49.6 % sur 128 | rejeté |
| 11 | uv_kw 1.202 → 1.368, uv_gank 0.5 → 0.346 | 48.8 % sur 128 | rejeté |
| 12 | margin 1.173 → 0.793, ev_drew 0.443 → 0.463 | 46.9 % sur 64 | rejeté |
| 13 | st_hand 0.728 → 0.7, st_near 2.278 → 3.24, ev_drew 0.443 → 0.76 | 48.4 % sur 64 | rejeté |
| 14 | st_runes 0.117 → 0.153 | 47.7 % sur 64 | rejeté |
| 15 | uv_ready 0.824 → 0.775, st_runes 0.117 → 0.125, uv_champ 1 → 0.702 | 49.2 % sur 64 | rejeté |
| 16 | trap 1.271 → 1.73, ev_drew 0.443 → 0.333, ev_ctrl 1.14 → 1.722 | 53.6 % sur 192 | rejeté |
| 17 | st_runes 0.117 → 0.085 | 44.5 % sur 64 | rejeté |
| 18 | uv_gank 0.5 → 0.391 | 44.5 % sur 64 | rejeté |
| 19 | ev_might 0.231 → 0.21, uv_gank 0.5 → 0.378, uv_ready 0.824 → 1.047 | 50.8 % sur 128 | rejeté |
| 20 | uv_tank 0.909 → 0.903, ev_ctrl 1.14 → 0.805 | 49.2 % sur 64 | rejeté |
| 21 | st_hand 0.728 → 0.727, ev_might 0.231 → 0.269, ab 0.4 → 0.639 | 49.2 % sur 128 | rejeté |
| 22 | st_near 2.278 → 1.657, uv_tank 0.909 → 0.582, bv_gank 0.692 → 0.834 | 52.3 % sur 128 | rejeté |
| 23 | ev_drew 0.443 → 0.356 | 50.4 % sur 128 | rejeté |
| 24 | st_ctrl 1.331 → 0.888, uv_gank 0.5 → 0.346, trap 1.271 → 0.788 | 48.4 % sur 64 | rejeté |
| 25 | uv_gank 0.5 → 0.469 | 48.4 % sur 64 | rejeté |
| 26 | uv_adv 1.146 → 2.056, st_hand 0.728 → 0.52, uv_tank 0.909 → 1.014 | 49.2 % sur 64 | rejeté |
| 27 | ev_ctrl 1.14 → 1.615, st_hand 0.728 → 1.044 | 41.4 % sur 64 | rejeté |
| 28 | st_near 2.278 → 3.248, uv_kw 1.202 → 0.806 | 53.9 % sur 192 | rejeté |
| 29 | ev_drew 0.443 → 0.552, uv_kw 1.202 → 0.93 | 52.0 % sur 128 | rejeté |
| 30 | st_ctrl 1.331 → 1.396, st_hand 0.728 → 0.992 | 54.2 % sur 192 | rejeté |
| 31 | st_runes 0.117 → 0.082, uv_kw 1.202 → 1.111 | 50.0 % sur 64 | rejeté |
| 32 | margin 1.173 → 1.296 | 51.6 % sur 128 | rejeté |
| 33 | ev_drew 0.443 → 0.396 | 46.1 % sur 64 | rejeté |
| 34 | ev_units 0.376 → 0.557, ev_ctrl 1.14 → 1.055, uv_gank 0.5 → 0.393 | 49.2 % sur 64 | rejeté |
| 35 | uv_ready 0.824 → 1.299, margin 1.173 → 1.808, st_near 2.278 → 1.355 | 44.5 % sur 64 | rejeté |
| 36 | uv_gank 0.5 → 0.59 | 50.8 % sur 64 | rejeté |
| 37 | remPen 0.9 → 1.224, marginLethal 2.5 → 2.411 | 49.2 % sur 64 | rejeté |
| 38 | st_hand 0.728 → 0.66, trap 1.271 → 1.225 | 52.3 % sur 128 | rejeté |
| 39 | st_ctrl 1.331 → 1.452, st_near 2.278 → 3.078, ev_drew 0.443 → 0.217 | 43.0 % sur 64 | rejeté |
| 40 | ev_might 0.231 → 0.354, ev_units 0.376 → 0.306 | 53.4 % sur 192 | rejeté |

## Changements adoptés (40 derniers)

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

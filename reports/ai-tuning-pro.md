# Réglage de l’IA par auto-apprentissage — Pro Player (profil `pro`)

Dernière session : 2026-12-14 19:57 UTC · 33 essais · 1 adopté · 3584 parties · 300 min max · 4 processus.
Total depuis le début : 22208 parties.
Poids appris contre poids de départ : **57.0 %** de victoires sur 128 parties.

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

- Actions refusées par le moteur : 671860 (187.46 par partie)
- Parties bloquées : 0
- Erreurs : 0

Cartes gardées en main en fin de tour alors qu’elles étaient payables (hors [Reaction]) — à vérifier à la main :

| Carte | Fins de tour payable en main | Fins de tour en main |
|---|---|---|
| Seal of Focus | 53 | 55 |
| Seal of Discord | 67 | 71 |
| Seal of Strength | 38 | 43 |
| Seal of Unity | 68 | 81 |
| Seal of Rage | 87 | 106 |
| Charm | 973 | 1539 |
| Steel Paws | 142 | 228 |
| Bellows Breath | 764 | 1239 |
| Acceptable Losses | 44 | 72 |
| Twilight Shroud | 227 | 385 |
| Factory Recall | 89 | 182 |
| Blood Rush | 96 | 202 |
| Detonate | 101 | 213 |
| Punch First | 938 | 1983 |
| Vault Breaker | 52 | 110 |
| Hextech Ray | 123 | 263 |
| Nazuman Ntofo | 82 | 178 |
| The List | 137 | 302 |
| Cleave | 184 | 413 |
| Doran's Shield | 17 | 39 |

Ciblages suspects (un pump sur l’ennemi, un sort nuisible sur sa propre unité) — souvent un bug de l’IA :

| Carte : ciblage | Fois |
|---|---|
| Gust : hand sur ma propre unité (en combat) | 73 |
| Blastcone Fae : might sur ma propre unité | 26 |
| Gust : hand sur ma propre unité | 14 |
| War Scout : pump sur une unité ennemie | 8 |
| Solari Shieldbearer : stun sur ma propre unité | 4 |
| Piercing Light : dmg sur ma propre unité | 3 |
| Rebuke : hand sur ma propre unité (en combat) | 1 |
| Wind and Ghosts : hand sur ma propre unité (en combat) | 1 |
| Fight or Flight : recall sur ma propre unité (en combat) | 1 |
| Improvised Projectile : dmg sur ma propre unité | 1 |

## Essais de cette session

| # | Changement | Score du challenger | Résultat |
|---|---|---|---|
| 1 | margin 1.287 → 1.422, uv_champ 1 → 0.856, st_hand 0.728 → 0.968 | 49.2 % sur 64 | rejeté |
| 2 | ev_might 0.284 → 0.224, ev_units 0.3 → 0.203 | 47.7 % sur 64 | rejeté |
| 3 | margin 1.287 → 1.173, ev_might 0.284 → 0.231, ev_units 0.3 → 0.376 | 56.0 % sur 192 | **adopté** |
| 4 | ev_might 0.231 → 0.158 | 49.2 % sur 64 | rejeté |
| 5 | st_hand 0.728 → 1.159, st_near 2.278 → 5.962 | 46.1 % sur 64 | rejeté |
| 6 | uv_adv 1.146 → 0.977, uv_ready 0.824 → 1.471 | 46.1 % sur 64 | rejeté |
| 7 | uv_kw 1.202 → 1.406, ev_ctrl 1.14 → 1.556 | 49.2 % sur 64 | rejeté |
| 8 | ev_ctrl 1.14 → 1.753, ev_drew 0.443 → 0.38 | 51.2 % sur 128 | rejeté |
| 9 | bv_gank 0.692 → 1.054 | 50.8 % sur 128 | rejeté |
| 10 | ev_units 0.376 → 0.28, uv_gank 0.5 → 0.477, ev_ctrl 1.14 → 1.031 | 53.6 % sur 192 | rejeté |
| 11 | uv_adv 1.146 → 1.003, ab 0.4 → 0.4, uv_kw 1.202 → 1.122 | 52.3 % sur 128 | rejeté |
| 12 | bv_gank 0.692 → 0.837 | 49.2 % sur 64 | rejeté |
| 13 | ev_units 0.376 → 0.416, uv_adv 1.146 → 1.025 | 45.3 % sur 64 | rejeté |
| 14 | ab 0.4 → 0.545, bv_gank 0.692 → 0.834, ev_ctrl 1.14 → 1.833 | 52.0 % sur 128 | rejeté |
| 15 | st_near 2.278 → 1.951 | 46.1 % sur 64 | rejeté |
| 16 | trap 1.271 → 1.086, margin 1.173 → 1.264 | 48.4 % sur 64 | rejeté |
| 17 | play 1.059 → 0.806, ev_might 0.231 → 0.286, st_ctrl 1.331 → 1.398 | 49.2 % sur 64 | rejeté |
| 18 | ev_might 0.231 → 0.189, trap 1.271 → 2.199 | 47.7 % sur 64 | rejeté |
| 19 | uv_gank 0.5 → 0.346, play 1.059 → 1.213, uv_tank 0.909 → 1.019 | 52.7 % sur 128 | rejeté |
| 20 | uv_tank 0.909 → 1.377, uv_adv 1.146 → 1.249 | 41.4 % sur 64 | rejeté |
| 21 | st_near 2.278 → 1.801, ev_drew 0.443 → 0.42 | 52.0 % sur 128 | rejeté |
| 22 | play 1.059 → 0.81, ev_ctrl 1.14 → 1.061 | 51.3 % sur 192 | rejeté |
| 23 | st_near 2.278 → 1.801, remPen 0.9 → 0.805 | 50.0 % sur 64 | rejeté |
| 24 | ev_ctrl 1.14 → 0.776, uv_champ 1 → 1.318, ev_drew 0.443 → 0.648 | 52.3 % sur 192 | rejeté |
| 25 | ev_ctrl 1.14 → 1.301, uv_adv 1.146 → 0.66, uv_kw 1.202 → 1.571 | 48.4 % sur 64 | rejeté |
| 26 | uv_adv 1.146 → 1.465, marginLethal 2.5 → 3.331, uv_gank 0.5 → 0.406 | 50.0 % sur 64 | rejeté |
| 27 | ev_ctrl 1.14 → 1.132, uv_adv 1.146 → 0.97, st_hand 0.728 → 0.878 | 49.2 % sur 64 | rejeté |
| 28 | uv_tank 0.909 → 1, trap 1.271 → 3.106, ev_units 0.376 → 0.339 | 54.4 % sur 192 | rejeté |
| 29 | st_ctrl 1.331 → 1.221 | 52.7 % sur 128 | rejeté |
| 30 | remPen 0.9 → 0.839 | 51.6 % sur 128 | rejeté |
| 31 | st_hand 0.728 → 0.676, uv_kw 1.202 → 1.637, bv_gank 0.692 → 1.243 | 45.3 % sur 64 | rejeté |
| 32 | ev_drew 0.443 → 0.494, st_runes 0.117 → 0.083 | 51.6 % sur 128 | rejeté |
| 33 | st_near 2.278 → 2.066 | 51.3 % sur 192 | rejeté |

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

# Réglage de l’IA par auto-apprentissage — Pro Player (profil `pro`)

Dernière session : 2026-12-16 16:43 UTC · 48 essais · 1 adopté · 4544 parties · 300 min max · 4 processus.
Total depuis le début : 30528 parties.
Poids appris contre poids de départ : **55.5 %** de victoires sur 128 parties.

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
| trap | 1 | 1.923 |
| margin | 2 | 1.173 |

## Qualité de jeu des poids actuels (toutes les parties de la session)

- Actions refusées par le moteur : 786782 (173.15 par partie)
- Parties bloquées : 0
- Erreurs : 0

Cartes gardées en main en fin de tour alors qu’elles étaient payables (hors [Reaction]) — à vérifier à la main :

| Carte | Fins de tour payable en main | Fins de tour en main |
|---|---|---|
| Seal of Strength | 51 | 55 |
| Seal of Focus | 92 | 100 |
| Seal of Rage | 136 | 153 |
| Seal of Discord | 110 | 124 |
| Seal of Unity | 122 | 140 |
| Charm | 1010 | 1620 |
| Bellows Breath | 905 | 1486 |
| Twilight Shroud | 258 | 428 |
| Steel Paws | 163 | 292 |
| Detonate | 159 | 291 |
| Blood Rush | 150 | 288 |
| Cleave | 275 | 533 |
| Punch First | 1161 | 2284 |
| Shuriken Flip | 80 | 160 |
| Nazuman Ntofo | 57 | 114 |
| Hextech Ray | 198 | 406 |
| Piercing Light | 73 | 150 |
| Acceptable Losses | 33 | 68 |
| The List | 193 | 423 |
| Factory Recall | 90 | 198 |

Ciblages suspects (un pump sur l’ennemi, un sort nuisible sur sa propre unité) — souvent un bug de l’IA :

| Carte : ciblage | Fois |
|---|---|
| Gust : hand sur ma propre unité (en combat) | 71 |
| Blastcone Fae : might sur ma propre unité | 22 |
| Gust : hand sur ma propre unité | 14 |
| War Scout : pump sur une unité ennemie | 7 |
| Improvised Projectile : dmg sur ma propre unité | 3 |
| Fight or Flight : recall sur ma propre unité | 3 |
| Rebuke : hand sur ma propre unité (en combat) | 3 |
| Fight or Flight : recall sur ma propre unité (en combat) | 2 |
| Piercing Light : dmg sur ma propre unité | 2 |
| Solari Shieldbearer : stun sur ma propre unité | 1 |

## Essais de cette session

| # | Changement | Score du challenger | Résultat |
|---|---|---|---|
| 1 | ev_might 0.231 → 0.348, remPen 0.9 → 1.084 | 43.0 % sur 64 | rejeté |
| 2 | st_might 0.602 → 0.67, ev_might 0.231 → 0.35, margin 1.173 → 1.047 | 41.4 % sur 64 | rejeté |
| 3 | st_ctrl 1.331 → 0.931, uv_tank 0.909 → 0.821, play 1.059 → 1.234 | 50.8 % sur 64 | rejeté |
| 4 | st_near 2.278 → 2.635, remPen 0.9 → 0.713, st_ctrl 1.331 → 1.816 | 52.6 % sur 192 | rejeté |
| 5 | play 1.059 → 0.884, st_ctrl 1.331 → 1.123 | 49.2 % sur 128 | rejeté |
| 6 | margin 1.173 → 1.797 | 50.4 % sur 128 | rejeté |
| 7 | uv_ready 0.824 → 0.557 | 50.4 % sur 128 | rejeté |
| 8 | st_might 0.602 → 0.612 | 48.8 % sur 128 | rejeté |
| 9 | ev_might 0.231 → 0.183, ev_units 0.376 → 0.358 | 51.0 % sur 192 | rejeté |
| 10 | uv_tank 0.909 → 0.621, bv_gank 0.692 → 0.441 | 50.0 % sur 128 | rejeté |
| 11 | st_runes 0.117 → 0.245 | 51.6 % sur 128 | rejeté |
| 12 | ev_ctrl 1.14 → 1.079 | 46.9 % sur 64 | rejeté |
| 13 | st_ctrl 1.331 → 1.741 | 46.9 % sur 64 | rejeté |
| 14 | bv_gank 0.692 → 0.638, uv_adv 1.146 → 1.268 | 53.9 % sur 192 | rejeté |
| 15 | marginLethal 2.5 → 1.927 | 50.0 % sur 64 | rejeté |
| 16 | ab 0.4 → 0.443, ev_drew 0.443 → 0.426 | 46.1 % sur 64 | rejeté |
| 17 | remPen 0.9 → 0.88, uv_ready 0.824 → 0.771, uv_gank 0.5 → 0.484 | 44.5 % sur 64 | rejeté |
| 18 | uv_kw 1.202 → 1.238 | 46.9 % sur 64 | rejeté |
| 19 | uv_kw 1.202 → 2.086 | 44.5 % sur 64 | rejeté |
| 20 | st_runes 0.117 → 0.066 | 50.8 % sur 128 | rejeté |
| 21 | ev_ctrl 1.14 → 0.956, st_near 2.278 → 2.697 | 46.9 % sur 64 | rejeté |
| 22 | uv_champ 1 → 1.02, play 1.059 → 1.051 | 52.7 % sur 128 | rejeté |
| 23 | st_runes 0.117 → 0.095, play 1.059 → 2.318 | 50.0 % sur 64 | rejeté |
| 24 | ev_drew 0.443 → 0.597, uv_champ 1 → 0.649 | 44.5 % sur 64 | rejeté |
| 25 | remPen 0.9 → 0.711 | 46.1 % sur 128 | rejeté |
| 26 | uv_tank 0.909 → 0.985, uv_kw 1.202 → 1.444 | 50.8 % sur 64 | rejeté |
| 27 | ev_might 0.231 → 0.247 | 43.0 % sur 64 | rejeté |
| 28 | st_near 2.278 → 2.067, uv_gank 0.5 → 0.605, margin 1.173 → 1.514 | 46.1 % sur 64 | rejeté |
| 29 | ev_drew 0.443 → 0.247, st_hand 0.728 → 0.478, play 1.059 → 0.693 | 46.9 % sur 64 | rejeté |
| 30 | uv_tank 0.909 → 1.156, st_might 0.602 → 0.293 | 50.0 % sur 128 | rejeté |
| 31 | uv_champ 1 → 1.31 | 50.0 % sur 64 | rejeté |
| 32 | st_hand 0.728 → 0.741, ev_units 0.376 → 0.53, st_runes 0.117 → 0.158 | 43.0 % sur 64 | rejeté |
| 33 | uv_adv 1.146 → 1.239 | 49.0 % sur 192 | rejeté |
| 34 | ev_might 0.231 → 0.133, uv_tank 0.909 → 0.616 | 50.8 % sur 64 | rejeté |
| 35 | uv_gank 0.5 → 0.402 | 46.9 % sur 64 | rejeté |
| 36 | st_near 2.278 → 2.669, trap 1.271 → 0.8, ev_drew 0.443 → 0.551 | 50.8 % sur 64 | rejeté |
| 37 | ev_ctrl 1.14 → 0.867 | 50.0 % sur 64 | rejeté |
| 38 | remPen 0.9 → 0.871, st_hand 0.728 → 0.703, uv_tank 0.909 → 0.697 | 44.5 % sur 64 | rejeté |
| 39 | ev_ctrl 1.14 → 0.925, st_near 2.278 → 1.987 | 44.5 % sur 64 | rejeté |
| 40 | st_runes 0.117 → 0.147, ev_might 0.231 → 0.239 | 45.3 % sur 64 | rejeté |
| 41 | ev_might 0.231 → 0.243, st_runes 0.117 → 0.13 | 48.4 % sur 64 | rejeté |
| 42 | uv_tank 0.909 → 0.415, st_runes 0.117 → 0.165, trap 1.271 → 1.001 | 48.4 % sur 64 | rejeté |
| 43 | ev_ctrl 1.14 → 1.253, ev_drew 0.443 → 0.447 | 46.1 % sur 64 | rejeté |
| 44 | st_near 2.278 → 2.786 | 45.3 % sur 64 | rejeté |
| 45 | ev_drew 0.443 → 0.28, uv_tank 0.909 → 1.231 | 47.7 % sur 64 | rejeté |
| 46 | play 1.059 → 1.091, st_ctrl 1.331 → 1.43 | 45.3 % sur 64 | rejeté |
| 47 | st_hand 0.728 → 0.557 | 50.4 % sur 128 | rejeté |
| 48 | trap 1.271 → 1.923 | 55.2 % sur 192 | **adopté** |

## Changements adoptés (40 derniers)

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

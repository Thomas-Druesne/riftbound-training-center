# Réglage de l’IA par auto-apprentissage — Pro Player (profil `pro`)

Dernière session : 2026-12-18 10:55 UTC · 33 essais · 4 adoptés · 4160 parties · 300 min max · 4 processus.
Total depuis le début : 38336 parties.
Poids appris contre poids de départ : **50.4 %** de victoires sur 128 parties.

## Poids actuels (différents des valeurs de départ)

| Poids | Départ | Actuel |
|---|---|---|
| ev_might | 0.6 | 0.275 |
| ev_units | 0.3 | 0.376 |
| ev_ctrl | 1.5 | 1.063 |
| ev_drew | 0.8 | 0.351 |
| st_near | 2 | 2.278 |
| st_ctrl | 2.5 | 1.192 |
| st_might | 0.6 | 0.607 |
| st_hand | 0.8 | 0.536 |
| st_runes | 0.3 | 0.098 |
| uv_kw | 1.2 | 1.202 |
| uv_tank | 1 | 0.909 |
| uv_gank | 0.5 | 0.636 |
| bv_gank | 0.6 | 0.816 |
| uv_champ | 1 | 1.622 |
| uv_ready | 0.8 | 0.824 |
| uv_adv | 1.5 | 0.618 |
| play | 1 | 0.765 |
| trap | 1 | 1.923 |
| margin | 2 | 1.173 |
| ab | 0.4 | 0.349 |

## Qualité de jeu des poids actuels (toutes les parties de la session)

- Actions refusées par le moteur : 836005 (200.96 par partie)
- Parties bloquées : 0
- Erreurs : 0

Cartes gardées en main en fin de tour alors qu’elles étaient payables (hors [Reaction]) — à vérifier à la main :

| Carte | Fins de tour payable en main | Fins de tour en main |
|---|---|---|
| Seal of Rage | 122 | 137 |
| Seal of Strength | 53 | 60 |
| Seal of Focus | 62 | 71 |
| Seal of Unity | 68 | 82 |
| Seal of Discord | 46 | 57 |
| Charm | 1029 | 1618 |
| Steel Paws | 159 | 257 |
| Bellows Breath | 729 | 1215 |
| Twilight Shroud | 256 | 435 |
| Detonate | 128 | 227 |
| Factory Recall | 127 | 239 |
| Temptation | 11 | 21 |
| Hextech Ray | 181 | 354 |
| Cleave | 239 | 469 |
| Punch First | 1175 | 2350 |
| Shuriken Flip | 84 | 170 |
| Vault Breaker | 95 | 203 |
| The List | 175 | 376 |
| Bullet Time, Miss Fortune | 46 | 99 |
| Blood Rush | 110 | 239 |

Ciblages suspects (un pump sur l’ennemi, un sort nuisible sur sa propre unité) — souvent un bug de l’IA :

| Carte : ciblage | Fois |
|---|---|
| Gust : hand sur ma propre unité (en combat) | 72 |
| Blastcone Fae : might sur ma propre unité | 31 |
| Gust : hand sur ma propre unité | 17 |
| War Scout : pump sur une unité ennemie | 7 |
| Solari Shieldbearer : stun sur ma propre unité | 3 |
| Wind and Ghosts : hand sur ma propre unité (en combat) | 2 |
| Rebuke : hand sur ma propre unité (en combat) | 2 |
| Fight or Flight : recall sur ma propre unité | 2 |
| Fight or Flight : recall sur ma propre unité (en combat) | 2 |
| Piercing Light : dmg sur ma propre unité | 2 |
| Improvised Projectile : dmg sur ma propre unité | 1 |

## Essais de cette session

| # | Changement | Score du challenger | Résultat |
|---|---|---|---|
| 1 | ev_might 0.275 → 0.149, uv_kw 1.202 → 1.717 | 49.2 % sur 64 | rejeté |
| 2 | uv_adv 1.146 → 0.962, st_ctrl 1.192 → 1.698 | 50.8 % sur 64 | rejeté |
| 3 | ev_might 0.275 → 0.395, uv_ready 0.824 → 1.301, st_runes 0.117 → 0.12 | 46.1 % sur 64 | rejeté |
| 4 | ev_units 0.376 → 0.324, st_near 2.278 → 2.695 | 52.6 % sur 192 | rejeté |
| 5 | st_runes 0.117 → 0.136, st_ctrl 1.192 → 0.98, st_might 0.607 → 0.941 | 51.6 % sur 128 | rejeté |
| 6 | st_runes 0.117 → 0.098 | 55.2 % sur 192 | **adopté** |
| 7 | st_near 2.278 → 2.402, st_ctrl 1.192 → 1.055 | 48.7 % sur 192 | rejeté |
| 8 | uv_adv 1.146 → 0.927, ev_ctrl 1.151 → 1.063, ab 0.386 → 0.349 | 54.7 % sur 192 | **adopté** |
| 9 | bv_gank 0.692 → 0.597 | 51.8 % sur 192 | rejeté |
| 10 | remPen 0.9 → 0.784, st_runes 0.098 → 0.089 | 52.1 % sur 192 | rejeté |
| 11 | marginLethal 2.5 → 3.03, ev_might 0.275 → 0.279, ev_drew 0.351 → 0.223 | 52.7 % sur 128 | rejeté |
| 12 | bv_gank 0.692 → 0.511 | 50.0 % sur 64 | rejeté |
| 13 | ev_drew 0.351 → 0.395 | 35.2 % sur 64 | rejeté |
| 14 | st_ctrl 1.192 → 1.058, uv_kw 1.202 → 2.068 | 50.0 % sur 64 | rejeté |
| 15 | uv_tank 0.909 → 0.59 | 46.1 % sur 64 | rejeté |
| 16 | bv_gank 0.692 → 0.816 | 54.7 % sur 192 | **adopté** |
| 17 | st_near 2.278 → 1.996, st_runes 0.098 → 0.181 | 52.6 % sur 192 | rejeté |
| 18 | trap 1.923 → 2.423 | 51.2 % sur 128 | rejeté |
| 19 | st_ctrl 1.192 → 1.912, ev_drew 0.351 → 0.417 | 49.2 % sur 64 | rejeté |
| 20 | uv_adv 0.927 → 0.794, margin 1.173 → 1.08, st_ctrl 1.192 → 0.763 | 43.8 % sur 64 | rejeté |
| 21 | ev_drew 0.351 → 0.38 | 40.6 % sur 64 | rejeté |
| 22 | st_might 0.607 → 0.535, uv_kw 1.202 → 1.008 | 51.0 % sur 192 | rejeté |
| 23 | uv_champ 1.32 → 1.709, ev_might 0.275 → 0.188, st_hand 0.602 → 1.197 | 51.6 % sur 128 | rejeté |
| 24 | st_might 0.607 → 0.997, uv_ready 0.824 → 1.212, ev_drew 0.351 → 0.236 | 50.8 % sur 128 | rejeté |
| 25 | st_ctrl 1.192 → 1.295, uv_ready 0.824 → 1.162, bv_gank 0.816 → 0.614 | 51.6 % sur 128 | rejeté |
| 26 | uv_kw 1.202 → 1.056, ev_drew 0.351 → 0.499 | 50.8 % sur 192 | rejeté |
| 27 | uv_gank 0.636 → 1.175, ev_might 0.275 → 0.203 | 48.4 % sur 64 | rejeté |
| 28 | margin 1.173 → 1.544 | 47.7 % sur 64 | rejeté |
| 29 | st_hand 0.602 → 0.542, st_might 0.607 → 0.603, uv_tank 0.909 → 0.986 | 47.7 % sur 64 | rejeté |
| 30 | remPen 0.9 → 0.872 | 46.9 % sur 64 | rejeté |
| 31 | st_might 0.607 → 0.637, margin 1.173 → 1.109, uv_gank 0.636 → 0.428 | 50.8 % sur 64 | rejeté |
| 32 | st_runes 0.098 → 0.134, ev_units 0.376 → 0.33 | 52.1 % sur 192 | rejeté |
| 33 | uv_adv 0.927 → 0.618, uv_champ 1.32 → 1.622, st_hand 0.602 → 0.536 | 54.9 % sur 192 | **adopté** |

## Changements adoptés (40 derniers)

- 2026-12-18 : uv_adv 0.927 → 0.618, uv_champ 1.32 → 1.622, st_hand 0.602 → 0.536 (54.9 % sur 192)
- 2026-12-18 : bv_gank 0.692 → 0.816 (54.7 % sur 192)
- 2026-12-18 : uv_adv 1.146 → 0.927, ev_ctrl 1.151 → 1.063, ab 0.386 → 0.349 (54.7 % sur 192)
- 2026-12-18 : st_runes 0.117 → 0.098 (55.2 % sur 192)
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

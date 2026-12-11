# Réglage de l’IA par auto-apprentissage — Pro Player (profil `pro`)

Dernière session : 2026-12-11 20:40 UTC · 33 essais · 4 adoptés · 3328 parties · 300 min max · 4 processus.
Total depuis le début : 12160 parties.
Poids appris contre poids de départ : **44.9 %** de victoires sur 128 parties.

## Poids actuels (différents des valeurs de départ)

| Poids | Départ | Actuel |
|---|---|---|
| ev_might | 0.6 | 0.45 |
| ev_ctrl | 1.5 | 0.956 |
| ev_drew | 0.8 | 0.63 |
| st_near | 2 | 2.278 |
| st_ctrl | 2.5 | 1.331 |
| st_might | 0.6 | 0.602 |
| st_hand | 0.8 | 0.728 |
| st_runes | 0.3 | 0.21 |
| bv_gank | 0.6 | 0.692 |
| uv_ready | 0.8 | 0.824 |
| uv_adv | 1.5 | 1.375 |
| play | 1 | 1.059 |
| margin | 2 | 1.287 |

## Qualité de jeu des poids actuels (toutes les parties de la session)

- Actions refusées par le moteur : 14926 (4.48 par partie)
- Parties bloquées : 0
- Erreurs : 0

Cartes gardées en main en fin de tour alors qu’elles étaient payables (hors [Reaction]) — à vérifier à la main :

| Carte | Fins de tour payable en main | Fins de tour en main |
|---|---|---|
| Seal of Focus | 82 | 87 |
| Seal of Unity | 31 | 36 |
| Seal of Strength | 40 | 47 |
| Seal of Rage | 93 | 114 |
| Twilight Shroud | 306 | 458 |
| Charm | 880 | 1360 |
| Bellows Breath | 662 | 1116 |
| Detonate | 117 | 198 |
| Diana, Lunari | 4 | 7 |
| Nazuman Ntofo | 66 | 122 |
| Factory Recall | 106 | 199 |
| Steel Paws | 40 | 76 |
| Vault Breaker | 68 | 132 |
| Punch First | 959 | 1892 |
| Showstopper, Sett | 65 | 131 |
| The List | 115 | 248 |
| Cleave | 137 | 296 |
| Eye of the Herald | 34 | 74 |
| Acceptable Losses | 29 | 65 |
| Sabotage | 255 | 574 |

Ciblages suspects (un pump sur l’ennemi, un sort nuisible sur sa propre unité) — souvent un bug de l’IA :

| Carte : ciblage | Fois |
|---|---|
| Gust : hand sur ma propre unité (en combat) | 80 |
| Blastcone Fae : might sur ma propre unité | 21 |
| Gust : hand sur ma propre unité | 13 |
| War Scout : pump sur une unité ennemie | 5 |
| Fight or Flight : recall sur ma propre unité (en combat) | 3 |
| Piercing Light : dmg sur ma propre unité | 2 |
| Solari Shieldbearer : stun sur ma propre unité | 2 |
| Improvised Projectile : dmg sur ma propre unité | 1 |

## Essais de cette session

| # | Changement | Score du challenger | Résultat |
|---|---|---|---|
| 1 | ev_units 0.3 → 0.461, ab 0.4 → 0.292 | 42.2 % sur 64 | rejeté |
| 2 | st_hand 0.597 → 0.578, ev_drew 0.735 → 0.496 | 39.1 % sur 64 | rejeté |
| 3 | st_ctrl 2.5 → 3.202, uv_ready 0.824 → 0.645 | 45.3 % sur 64 | rejeté |
| 4 | remPen 0.9 → 0.675, ev_units 0.3 → 0.317 | 50.0 % sur 64 | rejeté |
| 5 | remPen 0.9 → 1.05, uv_champ 1 → 1.059, trap 1 → 1.156 | 48.4 % sur 64 | rejeté |
| 6 | margin 1.287 → 1.056 | 48.4 % sur 64 | rejeté |
| 7 | uv_tank 1 → 0.775, uv_kw 1.2 → 1.089, ab 0.4 → 0.492 | 48.4 % sur 64 | rejeté |
| 8 | st_hand 0.597 → 0.559, ev_might 0.763 → 1.287, margin 1.287 → 1.456 | 47.3 % sur 128 | rejeté |
| 9 | uv_ready 0.824 → 0.855, trap 1 → 0.884 | 45.3 % sur 64 | rejeté |
| 10 | st_ctrl 2.5 → 1.331, st_near 2.366 → 2.008, st_runes 0.291 → 0.187 | 56.0 % sur 192 | **adopté** |
| 11 | ev_ctrl 0.956 → 0.923, uv_adv 1.375 → 1.224 | 52.9 % sur 192 | rejeté |
| 12 | st_near 2.008 → 1.921, ev_ctrl 0.956 → 0.79, uv_gank 0.5 → 0.671 | 43.8 % sur 64 | rejeté |
| 13 | bv_gank 0.692 → 0.757 | 47.7 % sur 64 | rejeté |
| 14 | margin 1.287 → 1.211, st_hand 0.597 → 0.797 | 46.9 % sur 64 | rejeté |
| 15 | uv_gank 0.5 → 1.256 | 50.0 % sur 64 | rejeté |
| 16 | st_near 2.008 → 1.974, trap 1 → 1.574 | 48.4 % sur 64 | rejeté |
| 17 | uv_ready 0.824 → 0.798, uv_champ 1 → 1.356 | 50.0 % sur 64 | rejeté |
| 18 | margin 1.287 → 2.061 | 50.0 % sur 64 | rejeté |
| 19 | uv_adv 1.375 → 1.854, st_might 0.623 → 0.62, uv_champ 1 → 0.585 | 52.6 % sur 192 | rejeté |
| 20 | st_runes 0.187 → 0.21, ev_might 0.763 → 0.45 | 54.7 % sur 192 | **adopté** |
| 21 | bv_gank 0.692 → 0.974 | 48.4 % sur 64 | rejeté |
| 22 | st_might 0.623 → 0.602, st_hand 0.597 → 0.728 | 54.7 % sur 192 | **adopté** |
| 23 | uv_champ 1 → 0.485 | 46.9 % sur 64 | rejeté |
| 24 | ev_might 0.45 → 0.756, uv_ready 0.824 → 1.062, st_hand 0.728 → 0.994 | 35.9 % sur 64 | rejeté |
| 25 | uv_kw 1.2 → 1.675 | 45.3 % sur 64 | rejeté |
| 26 | st_hand 0.728 → 0.615, bv_gank 0.692 → 0.739 | 53.6 % sur 192 | rejeté |
| 27 | st_hand 0.728 → 0.675 | 46.1 % sur 64 | rejeté |
| 28 | ev_drew 0.735 → 0.605, ev_ctrl 0.956 → 1.026, trap 1 → 0.83 | 52.6 % sur 192 | rejeté |
| 29 | st_near 2.008 → 2.278, ev_drew 0.735 → 0.63 | 55.2 % sur 192 | **adopté** |
| 30 | ev_ctrl 0.956 → 0.95, bv_gank 0.692 → 0.564 | 43.8 % sur 64 | rejeté |
| 31 | marginLethal 2.5 → 2.158, st_near 2.278 → 2.134 | 46.1 % sur 64 | rejeté |
| 32 | uv_champ 1 → 0.682, st_ctrl 1.331 → 1.38, uv_ready 0.824 → 0.606 | 46.1 % sur 64 | rejeté |
| 33 | ev_drew 0.63 → 0.915 | 46.1 % sur 64 | rejeté |

## Changements adoptés (40 derniers)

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

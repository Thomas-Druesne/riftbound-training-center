# Réglage de l’IA par auto-apprentissage — Pro Player (profil `pro`)

Dernière session : 2026-12-10 19:37 UTC · 27 essais · 3 adoptés · 3136 parties · 300 min max · 4 processus.
Total depuis le début : 8960 parties.
Poids appris contre poids de départ : **48.8 %** de victoires sur 128 parties.

## Poids actuels (différents des valeurs de départ)

| Poids | Départ | Actuel |
|---|---|---|
| ev_might | 0.6 | 0.763 |
| ev_ctrl | 1.5 | 0.956 |
| ev_drew | 0.8 | 0.735 |
| st_near | 2 | 2.366 |
| st_might | 0.6 | 0.623 |
| st_hand | 0.8 | 0.597 |
| st_runes | 0.3 | 0.291 |
| bv_gank | 0.6 | 0.692 |
| uv_ready | 0.8 | 0.824 |
| uv_adv | 1.5 | 1.375 |
| play | 1 | 1.059 |
| margin | 2 | 1.287 |

## Qualité de jeu des poids actuels (toutes les parties de la session)

- Actions refusées par le moteur : 29700 (9.47 par partie)
- Parties bloquées : 0
- Erreurs : 0

Cartes gardées en main en fin de tour alors qu’elles étaient payables (hors [Reaction]) — à vérifier à la main :

| Carte | Fins de tour payable en main | Fins de tour en main |
|---|---|---|
| Seal of Rage | 110 | 120 |
| Seal of Focus | 40 | 50 |
| Seal of Strength | 25 | 33 |
| Charm | 1073 | 1529 |
| Bellows Breath | 671 | 967 |
| Seal of Unity | 27 | 41 |
| Nazuman Ntofo | 118 | 184 |
| Acceptable Losses | 55 | 87 |
| Twilight Shroud | 290 | 465 |
| Soul Sword | 20 | 35 |
| Punch First | 1127 | 1998 |
| Steel Paws | 46 | 83 |
| Detonate | 169 | 308 |
| Eye of the Herald | 25 | 46 |
| Hextech Ray | 135 | 252 |
| Bullet Time, Miss Fortune | 45 | 86 |
| Factory Recall | 83 | 163 |
| Doran's Shield | 25 | 50 |
| Facebreaker | 13 | 26 |
| Ziggs, Explosive | 6 | 12 |

Ciblages suspects (un pump sur l’ennemi, un sort nuisible sur sa propre unité) — souvent un bug de l’IA :

| Carte : ciblage | Fois |
|---|---|
| Gust : hand sur ma propre unité (en combat) | 73 |
| Gust : hand sur ma propre unité | 17 |
| Blastcone Fae : might sur ma propre unité | 13 |
| Fight or Flight : recall sur ma propre unité (en combat) | 6 |
| War Scout : pump sur une unité ennemie | 4 |
| Piercing Light : dmg sur ma propre unité | 2 |
| Solari Shieldbearer : stun sur ma propre unité | 1 |

## Essais de cette session

| # | Changement | Score du challenger | Résultat |
|---|---|---|---|
| 1 | marginLethal 2.5 → 2.608 | 42.2 % sur 64 | rejeté |
| 2 | uv_champ 1 → 0.54, uv_adv 1.5 → 2.621 | 45.3 % sur 64 | rejeté |
| 3 | ev_drew 0.735 → 0.566, uv_champ 1 → 1.082, st_hand 0.597 → 0.652 | 43.8 % sur 64 | rejeté |
| 4 | uv_kw 1.2 → 1.5, ev_drew 0.735 → 0.561, ev_ctrl 1.5 → 1.282 | 51.6 % sur 128 | rejeté |
| 5 | st_might 0.6 → 0.752, uv_tank 1 → 1.091, ab 0.4 → 0.347 | 46.9 % sur 64 | rejeté |
| 6 | uv_kw 1.2 → 1.027 | 50.0 % sur 128 | rejeté |
| 7 | trap 1 → 1.159, st_runes 0.254 → 0.169, uv_adv 1.5 → 1.3 | 50.8 % sur 128 | rejeté |
| 8 | uv_adv 1.5 → 1.375, play 1 → 1.059, margin 2 → 2.315 | 55.2 % sur 192 | **adopté** |
| 9 | ev_ctrl 1.5 → 2.73 | 43.8 % sur 64 | rejeté |
| 10 | ev_drew 0.735 → 0.867, st_near 2.366 → 3.071, play 1.059 → 1.157 | 48.4 % sur 128 | rejeté |
| 11 | st_might 0.6 → 0.449, trap 1 → 0.911, bv_gank 0.692 → 0.47 | 48.4 % sur 64 | rejeté |
| 12 | margin 2.315 → 2.294 | 46.1 % sur 64 | rejeté |
| 13 | ev_might 0.763 → 0.794, uv_ready 0.8 → 0.608 | 53.1 % sur 192 | rejeté |
| 14 | st_ctrl 2.5 → 2.346, st_near 2.366 → 2.759, bv_gank 0.692 → 0.583 | 40.6 % sur 64 | rejeté |
| 15 | ev_drew 0.735 → 0.481, ev_ctrl 1.5 → 0.898 | 43.8 % sur 64 | rejeté |
| 16 | ev_ctrl 1.5 → 1.352 | 43.8 % sur 64 | rejeté |
| 17 | uv_kw 1.2 → 1.738, uv_adv 1.375 → 1.553 | 49.2 % sur 64 | rejeté |
| 18 | ev_drew 0.735 → 0.834 | 50.8 % sur 128 | rejeté |
| 19 | ev_ctrl 1.5 → 0.956, st_might 0.6 → 1.08, st_runes 0.254 → 0.291 | 55.5 % sur 192 | **adopté** |
| 20 | st_might 1.08 → 1.991, st_ctrl 2.5 → 2.357 | 51.6 % sur 128 | rejeté |
| 21 | st_ctrl 2.5 → 2.201 | 53.6 % sur 192 | rejeté |
| 22 | st_hand 0.597 → 0.603 | 51.6 % sur 128 | rejeté |
| 23 | st_might 1.08 → 0.623, uv_ready 0.8 → 0.824, margin 2.315 → 1.287 | 55.7 % sur 192 | **adopté** |
| 24 | ev_drew 0.735 → 0.592 | 43.8 % sur 64 | rejeté |
| 25 | uv_champ 1 → 0.725 | 50.0 % sur 64 | rejeté |
| 26 | st_might 0.623 → 0.355, st_near 2.366 → 2.366, uv_tank 1 → 0.951 | 53.9 % sur 192 | rejeté |
| 27 | ev_might 0.763 → 1.14, st_hand 0.597 → 0.761 | 44.5 % sur 128 | rejeté |

## Changements adoptés (40 derniers)

- 2026-12-10 : st_might 1.08 → 0.623, uv_ready 0.8 → 0.824, margin 2.315 → 1.287 (55.7 % sur 192)
- 2026-12-10 : ev_ctrl 1.5 → 0.956, st_might 0.6 → 1.08, st_runes 0.254 → 0.291 (55.5 % sur 192)
- 2026-12-10 : uv_adv 1.5 → 1.375, play 1 → 1.059, margin 2 → 2.315 (55.2 % sur 192)
- 2026-12-09 : bv_gank 0.687 → 0.692, ev_drew 0.8 → 0.735, st_hand 0.8 → 0.597 (55.2 % sur 192)
- 2026-12-08 : st_near 2 → 2.366, ev_might 0.6 → 0.763 (55.2 % sur 192)
- 2026-12-08 : st_runes 0.3 → 0.254, bv_gank 0.6 → 0.687 (56.3 % sur 192)

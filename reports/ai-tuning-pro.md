# Réglage de l’IA par auto-apprentissage — Pro Player (profil `pro`)

Dernière session : 2026-12-12 19:56 UTC · 29 essais · 2 adoptés · 3456 parties · 300 min max · 4 processus.
Total depuis le début : 15488 parties.
Poids appris contre poids de départ : **50.0 %** de victoires sur 128 parties.

## Poids actuels (différents des valeurs de départ)

| Poids | Départ | Actuel |
|---|---|---|
| ev_might | 0.6 | 0.284 |
| ev_ctrl | 1.5 | 0.956 |
| ev_drew | 0.8 | 0.63 |
| st_near | 2 | 2.278 |
| st_ctrl | 2.5 | 1.331 |
| st_might | 0.6 | 0.602 |
| st_hand | 0.8 | 0.728 |
| st_runes | 0.3 | 0.21 |
| bv_gank | 0.6 | 0.692 |
| uv_ready | 0.8 | 0.824 |
| uv_adv | 1.5 | 1.146 |
| play | 1 | 1.059 |
| trap | 1 | 1.271 |
| margin | 2 | 1.287 |

## Qualité de jeu des poids actuels (toutes les parties de la session)

- Actions refusées par le moteur : 14810 (4.29 par partie)
- Parties bloquées : 0
- Erreurs : 0

Cartes gardées en main en fin de tour alors qu’elles étaient payables (hors [Reaction]) — à vérifier à la main :

| Carte | Fins de tour payable en main | Fins de tour en main |
|---|---|---|
| Seal of Unity | 30 | 33 |
| Seal of Rage | 71 | 85 |
| Seal of Focus | 93 | 112 |
| Seal of Strength | 25 | 32 |
| Steel Paws | 151 | 243 |
| Bellows Breath | 663 | 1068 |
| Temptation | 21 | 34 |
| Charm | 863 | 1405 |
| Detonate | 169 | 282 |
| Twilight Shroud | 317 | 541 |
| Vault Breaker | 52 | 103 |
| Punch First | 945 | 1901 |
| Acceptable Losses | 22 | 45 |
| Nazuman Ntofo | 52 | 107 |
| Hextech Ray | 144 | 301 |
| Bullet Time, Miss Fortune | 36 | 77 |
| Sky Splitter | 122 | 261 |
| Factory Recall | 61 | 131 |
| Cleave | 146 | 314 |
| Shuriken Flip | 51 | 110 |

Ciblages suspects (un pump sur l’ennemi, un sort nuisible sur sa propre unité) — souvent un bug de l’IA :

| Carte : ciblage | Fois |
|---|---|
| Gust : hand sur ma propre unité (en combat) | 73 |
| Blastcone Fae : might sur ma propre unité | 20 |
| Gust : hand sur ma propre unité | 19 |
| Improvised Projectile : dmg sur ma propre unité | 3 |
| War Scout : pump sur une unité ennemie | 3 |
| Solari Shieldbearer : stun sur ma propre unité | 2 |
| Fight or Flight : recall sur ma propre unité (en combat) | 2 |
| Rebuke : hand sur ma propre unité (en combat) | 2 |

## Essais de cette session

| # | Changement | Score du challenger | Résultat |
|---|---|---|---|
| 1 | uv_gank 0.5 → 0.508, ev_might 0.45 → 0.47 | 44.5 % sur 64 | rejeté |
| 2 | st_ctrl 1.331 → 0.911, st_near 2.278 → 1.744, trap 1 → 1.468 | 46.9 % sur 64 | rejeté |
| 3 | ev_might 0.45 → 0.528, st_runes 0.21 → 0.215, uv_champ 1 → 1.282 | 50.0 % sur 64 | rejeté |
| 4 | uv_gank 0.5 → 0.645, st_ctrl 1.331 → 1.178, uv_adv 1.375 → 1.242 | 51.6 % sur 128 | rejeté |
| 5 | trap 1 → 0.648 | 48.4 % sur 64 | rejeté |
| 6 | ev_might 0.45 → 0.486, ev_drew 0.63 → 0.658, remPen 0.9 → 1.326 | 53.1 % sur 192 | rejeté |
| 7 | ev_might 0.45 → 0.469 | 48.4 % sur 128 | rejeté |
| 8 | ev_might 0.45 → 0.735, ev_units 0.3 → 0.533 | 35.9 % sur 64 | rejeté |
| 9 | play 1.059 → 1.044, ev_drew 0.63 → 0.607 | 43.8 % sur 128 | rejeté |
| 10 | remPen 0.9 → 1.018, st_near 2.278 → 2.219, ab 0.4 → 0.356 | 45.3 % sur 64 | rejeté |
| 11 | ev_units 0.3 → 0.169, ev_ctrl 0.956 → 0.916 | 48.4 % sur 64 | rejeté |
| 12 | uv_adv 1.375 → 1.305, st_ctrl 1.331 → 1.347, ev_units 0.3 → 0.295 | 46.9 % sur 64 | rejeté |
| 13 | ev_ctrl 0.956 → 1.056, st_near 2.278 → 1.834 | 49.2 % sur 64 | rejeté |
| 14 | ev_might 0.45 → 0.485, play 1.059 → 0.611 | 52.9 % sur 192 | rejeté |
| 15 | st_might 0.602 → 0.789, ev_ctrl 0.956 → 0.841 | 54.4 % sur 192 | rejeté |
| 16 | ev_might 0.45 → 0.377, st_hand 0.728 → 0.576 | 47.7 % sur 64 | rejeté |
| 17 | uv_adv 1.375 → 1.146, trap 1 → 1.271 | 54.7 % sur 192 | **adopté** |
| 18 | ab 0.4 → 0.508, ev_might 0.45 → 0.866, st_ctrl 1.331 → 1.203 | 46.1 % sur 64 | rejeté |
| 19 | ev_might 0.45 → 0.43 | 45.3 % sur 64 | rejeté |
| 20 | ev_might 0.45 → 0.284 | 54.7 % sur 192 | **adopté** |
| 21 | ev_units 0.3 → 0.449 | 48.4 % sur 64 | rejeté |
| 22 | ab 0.4 → 0.261, st_might 0.602 → 0.619, st_hand 0.728 → 1.246 | 52.9 % sur 192 | rejeté |
| 23 | ev_units 0.3 → 0.265, ev_might 0.284 → 0.299, uv_tank 1 → 1.364 | 47.7 % sur 128 | rejeté |
| 24 | st_hand 0.728 → 1.127 | 45.3 % sur 64 | rejeté |
| 25 | uv_kw 1.2 → 1.277, uv_tank 1 → 1.599 | 51.0 % sur 192 | rejeté |
| 26 | st_ctrl 1.331 → 0.823 | 51.8 % sur 192 | rejeté |
| 27 | ev_might 0.284 → 0.333 | 46.9 % sur 128 | rejeté |
| 28 | st_hand 0.728 → 0.789 | 40.6 % sur 64 | rejeté |
| 29 | st_runes 0.21 → 0.26 | 51.0 % sur 192 | rejeté |

## Changements adoptés (40 derniers)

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

# Batterie de tests du Pro Player (13/12/2026)

Parties Pro contre Pro (niveau « Pro Player » du serveur : réseau best.pt + recherche 1,5 s), decks méta des tiers S/A/B,
listes à jour (RC Las Vegas, Convergence V). Script : `python ai/battery.py --games 72 --workers 12`.
Chaque décision est passée à des détecteurs des erreurs qu'un humain punit (le taux de victoire entre deux copies de
la même IA reste autour de 50 % et ne dit rien) :

- **attaque ratée** : le tour finit alors qu'une unité prête pourrait aller battre les unités ennemies d'un champ ;
- **unité / équipement gardé** : jouable, de l'énergie en trop, et pourtant gardé en main à la fin du tour ;
- **sort inutile** : une action que les filtres « humains » jugent inutile a quand même été choisie ;
- **attaque suicide** : un déplacement dans un combat qui ne fait que perdre l'unité.

| Mesure | Avant (72 parties) | Règle « finir son tour proprement » (72) | + attaque des cibles faciles (36) |
|---|---|---|---|
| Unités / équipements gardés jouables, par partie | ≥ 1,10 | 0,69 | 0,69 |
| Attaques ratées, par partie | 0,01 | 0,04 | 0,06 (dont un bug corrigé ensuite : Scuttle Crab à 0 de force) |
| Sorts inutiles joués | 1 | 1 | 0 |
| Attaques suicides | 0 | 0 | 0 |

Garder un sort [Reaction] / [Action] pour le tour adverse (Stupefy, Gust, Discipline…) est normal : compté à part
(3,7 par partie), pas corrigé.

## Corrections

- Fin de tour : avant de passer, le Pro joue l'unité ou l'équipement le plus cher qu'il peut payer, sauf si cet argent
  doit rester pour une [Reaction] de sa main pendant le tour adverse (`idle_end`, ai/actions.py). Les cartes [Ambush] /
  [Hidden] attendent exprès.
- Fin de tour : une unité de sa base qui bat à elle seule toutes les unités ennemies d'un champ de bataille y va.
- Charm / Isolate : renvoyer une unité ennemie en base n'est joué que si un champ de bataille peut être pris ce tour.

## Restes connus

- Les unités et équipements encore gardés le sont surtout pour payer une [Reaction] au tour adverse.
- Les attaques à plusieurs unités ne sont pas encore poussées (la règle ne fait attaquer qu'une unité qui gagne seule).
- Une petite unité attaque encore une plus grosse quand l'IA tient un sort de combat (Punch First…) : si l'adversaire
  répond, l'unité meurt.

## Dernière série (36 parties), détail

| Détecteur | Cas | Par partie |
|---|---|---|
| held (reactions, normal) | 133 | 3.69 |
| held | 25 | 0.69 |
| passive | 2 | 0.06 |

## Unités et équipements gardés en main alors que jouables (fins de tour)

- Wuju Apprentice : 4
- Gemhand Hunter : 2
- Forecaster : 2
- Ravenbloom Student : 2
- Strigian Oracle : 2
- Brutalizer : 2
- The Ball : 1
- Ezreal, Prodigy : 1
- Kinkou Initiate : 1
- Pit Rookie : 1
- Irresistible Faefolk : 1
- Bilgewater Tracker : 1
- Concert Poster : 1
- Vex, Apathetic : 1
- Scuttle Crab : 1
- Steel Paws : 1
- Frigid Jewel : 1

## passive (exemples)

- partie 25 (Seraphine vs Master Yi, Wuju Master) T7 p1: 2 unit(s) 3 might could hit ['Scuttle Crab'] (0) at bf 0
- partie 25 (Seraphine vs Master Yi, Wuju Master) T7 p1: 2 unit(s) 3 might could hit ['Gemhand Hunter'] (2) at bf 1

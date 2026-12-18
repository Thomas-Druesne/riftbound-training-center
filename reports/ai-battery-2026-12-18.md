# Batterie de tests du Pro Player (2026-12-18)

- 36 parties Pro contre Pro, decks méta (tiers S/A/B), 500 tours en tout, 125 s par partie

| Détecteur | Cas | Par partie |
|---|---|---|
| held (reactions, normal) | 127 | 3.53 |
| held | 11 | 0.31 |

## Unités et équipements gardés en main alors que jouables (fins de tour)

- Concert Poster : 3
- Scuttle Crab : 2
- Lonely Poro : 2
- Honest Broker : 1
- Hextech Gauntlets : 1
- The Good Stuff : 1
- Steel Paws : 1

## Lillia (24 parties Pro contre Pro, Lillia toujours d'un côté : `python ai/battery.py --legend Lillia`)

Plainte : la Pro Lillia fait un Sprite à chaque tour et l'envoie mourir sur des unités plus grosses sans jouer sa main.

- Cause 1 : le filtre anti-suicide était désactivé dès que l'IA tenait un sort [Action]/[Reaction] payable. Un deck
  Lillia en a presque toujours un (Defy, Consult the Past, Life from Stone...), donc aucune attaque n'était jugée.
  Maintenant le combat est simulé avec chaque sort de la main sur chaque unité présente : l'attaque n'est permise que si
  l'un d'eux la sauve. Attaques de Lillia qui perdent des unités sans rien tuer : 10 sur 30 avant, 5 à 6 sur 28-31 après.
- Cause 2 : un sort nuisible ciblant sa propre unité n'était pas filtré (Stupefy sur son Sprite attaquant, pour piocher,
  qui transformait un combat gagné 6 contre 5 en égalité). C'est maintenant inutile, l'IA vise une unité ennemie.
- Cause 3 : la fin de tour réservait l'énergie de toutes les [Reaction] de la main à la fois ; avec un deck de
  réactions, Frigid Jewel et les unités restaient en main. Une réaction encore payable suffit désormais.
- Taux de victoire de Lillia contre la même IA : 6, 4 puis 1 sur 24. Les deux camps reçoivent les correctifs, et les
  autres decks en profitent autant : ce chiffre ne mesure pas Lillia face à un humain.

# Entraînement intensif des IA Pro (16/12/2026)

Session de 4 h : `python ai/expert.py --hours 3.55 --games 240 --workers 12 --tournament-every 2 --eval-every 3`.
Deux Pro (réseau best.pt + recherche) s'affrontent sur tous les decks ; le réseau apprend les choix de la recherche.
Chaque décision passe par les détecteurs de bugs de `ai/battery.py`. Toutes les 2 itérations, un tournoi à 16 decks
méta (tiers S/A/B), élimination directe en BO3.

## Résultats

- 7 itérations, 1 680 parties d'entraînement (≈ 100 000 décisions), 3 tournois (135 parties).
- Réseau : aucune version n'a battu la précédente (scores 48%, 50%, 46%, 49%, 48%, 51%, 49% ; il faut 52 %). Le réseau du Pro ne change donc pas : il plafonne, la recherche (1,5 s par décision) fait l'essentiel de sa force.
- Contre l'IA à règles ai.js « hard » : 52%, 47%, 58% (96 parties chacune).

## Tournois

| Tournoi | Finale | Champion |
|---|---|---|
| après l'itération 2 | Kai'Sa contre Poppy | Poppy |
| après l'itération 4 | Jhin contre Kai'Sa | Kai'Sa |
| après l'itération 6 | Master Yi, Wuju Master contre Kai'Sa | Kai'Sa |

## Bugs cherchés (1 815 parties)

| Détecteur | Cas |
|---|---|
| Exception du moteur | 0 |
| Carte en double / disparue / équipement orphelin (carte mal résolue) | 0 |
| Action refusée par le moteur | 0 |
| Contre lancé sans sort sur la pile | 0 |
| Attaque suicide | 0 |
| Sort inutile (cible qui ne sert à rien) | 6 |
| Attaque ratée (unités prêtes qui battaient les défenseurs) | 44 |

Les détecteurs ont été vérifiés sur des cas forcés (carte en double, Defy sur pile vide) : ils se déclenchent.

## Corrections faites après la session

- Sorts inutiles (Cleave, Bellows Breath, Battle Preparations, Charm) : la recherche choisissait le sort pour une bonne cible, puis la cible déclarée était une autre. La cible déclarée doit maintenant rendre le sort utile ; sinon le Pro choisit une autre action (`act_declared`, ai/actions.py, utilisé par le serveur).
- Les sorts dont la cible était demandée à la résolution n'avaient pas de cible déclarée, donc pas de flèche : corrigé dans `declare_targets`.
- Attaques groupées : si plusieurs unités de la base battent ensemble les défenseurs, la plus forte attaque et les autres rejoignent le combat.
- Meticulous Restorationist était typée équipement : c'est une unité (cards.json, et `fix_type` pour les prochains imports).

## Taux de victoire par deck (parties d'entraînement, Pro contre Pro)

| Deck | Parties | Victoires |
|---|---|---|
| Kai'Sa | 59 | 85% |
| Mordekaiser | 58 | 81% |
| Fiora | 55 | 78% |
| Poppy | 55 | 78% |
| Sett | 59 | 76% |
| Rengar | 55 | 73% |
| Ivern | 49 | 71% |
| Lucian | 56 | 71% |
| Kha'Zix | 58 | 71% |
| Volibear | 51 | 71% |
| Jhin | 49 | 67% |
| Master Yi, Wuju Master | 57 | 67% |
| Ambessa | 61 | 66% |
| Draven | 58 | 66% |
| Vex | 60 | 65% |
| Diana | 62 | 65% |
| Nasus | 53 | 62% |
| Mel | 51 | 61% |
| Rumble | 65 | 58% |
| Zed | 67 | 58% |
| Rek'Sai | 59 | 58% |
| Ekko | 56 | 57% |
| Riven | 63 | 54% |
| Jax | 60 | 52% |
| Viktor | 65 | 51% |
| Master Yi, Wuju Bladesman | 64 | 50% |
| Ornn | 57 | 49% |
| K'Sante | 58 | 48% |
| Leona | 56 | 46% |
| Kennen | 50 | 46% |
| Orianna | 59 | 46% |
| Vi | 55 | 45% |
| Evelynn | 55 | 45% |
| Sivir | 56 | 45% |
| Renekton | 59 | 44% |
| Miss Fortune | 68 | 43% |
| Ahri | 50 | 42% |
| Seraphine | 62 | 42% |
| Akali | 55 | 42% |
| Renata Glasc | 53 | 42% |
| Lee Sin | 53 | 42% |
| Lux | 59 | 41% |
| Jarvan IV | 65 | 40% |
| Garen | 63 | 40% |
| Jinx | 56 | 39% |
| Shen | 59 | 39% |
| Annie | 55 | 38% |
| Ezreal | 61 | 38% |
| Azir | 55 | 36% |
| Pyke | 50 | 34% |
| Darius | 53 | 34% |
| Irelia | 54 | 26% |
| Yasuo | 56 | 25% |
| LeBlanc | 58 | 21% |
| Teemo | 63 | 21% |
| Lillia | 44 | 20% |
| Ziggs | 54 | 15% |
| Jayce | 48 | 4% |

## Vérification après les corrections

Batterie de 72 parties Pro contre Pro (`reports/ai-battery-2026-12-16.md`) : 0 exception, 0 carte mal résolue, 0 action
refusée, 0 contre sur pile vide, 0 sort inutile, 0 suicide ; 3 attaques ratées (0,04 par partie, surtout des unités déjà
sur un autre champ de bataille, que la règle de fin de tour ne déplace pas).

## Listes de decks

Aucun gros tournoi publié après le 13/12 : les listes RC Las Vegas (11-13 déc.) et Convergence V (6 déc.) importées le
13/12 sont les plus récentes. Kai'Sa, Nasus et Rengar n'ont pas été touchés.

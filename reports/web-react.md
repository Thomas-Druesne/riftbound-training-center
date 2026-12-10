# Phase 3 : client React + TypeScript (`web/`)

Date : 10 décembre 2026. Branche : `claude/suspicious-bun-cd978e`.

## Ce qui a été fait

Le client `public/` (app.js d'environ 2 000 lignes, style.css, i18n.js, index.html) a été reconstruit en React 19 + TypeScript, avec Vite 8, dans `web/`. Rien n'a été modifié en dehors de `web/` et de ce rapport : `public/`, `server.js`, le moteur JS, `engine/`, `server/` et `ai/` sont intacts.

Écrans et fonctions repris :

- écran titre (même logo, mêmes animations), menu, état de la base de cartes et mise à jour ;
- Jouer :
  - contre l'IA (débutant, confirmé, pro) ou contre un joueur avec un tag ;
  - choix des decks (avec 🎲 aléatoire) et du format BO1/BO3 ;
  - salle d'attente avec les adresses LAN ;
- Mes decks : liste, éditeur (quantités, sections, vérifications), recherche, import (fenêtre), export, dupliquer, supprimer ;
- avant-partie :
  - choix du champ de bataille ;
  - dés : pair ou impair, animation du lancer ;
  - mulligan ;
- plateau :
  - glisser-déposer : jouer une carte, la déplacer, la cacher sur un champ de bataille ; Maj pour un déplacement libre ;
  - double-clic pour épuiser ;
  - menus contextuels avec sous-menus : carte, pile, jeton, champ de bataille ;
  - visionneuse de pile ;
  - zoom au survol ;
  - raccourcis clavier ;
  - piste de score ;
  - flèches de ciblage ;
  - barre de visée (Lancer, Annuler, Deflect, Répéter) ;
  - pile (Résoudre, Sans effet) et affrontements ;
  - journal et chat ;
  - bannières de tour et de score, révélation de carte, intro du Baron ;
- toutes les invites : mode, confirm, predict, pick, discard, sacrifice, buff, target, bf, et la nouvelle invite `assign` (répartition des dégâts de combat) ;
- fin de partie : résultat, score BO3, Rejouer, Autres decks, Menu ; échange de sideboard entre les manches ;
- Options :
  - langue FR/EN ;
  - volumes ;
  - « Signaler un blocage » ;
  - mode auto par défaut ;
  - voir la main de l'IA ;
  - couper le son.

## Architecture

| Fichier | Rôle |
|---|---|
| `src/lib.ts` | État global `S` + petit store à compteur de version (`bump()` / `useApp()` via `useSyncExternalStore`), API, toasts, bannière, modale |
| `src/sync.tsx` | Connexion SSE (`/api/events`), `send()` des actions, `onState()` (sons, bannières, dés, Baron, fin de partie), fenêtre de fin et sideboard |
| `src/flip.ts` | Animations FLIP : positions relevées avant chaque nouvel état, cartes rejouées depuis leur ancienne place (arc pour les longs trajets, retournement face/dos) |
| `src/Board.tsx` | Plateau, HUD, pile, barre de visée, flèches, journal/chat |
| `src/Pregame.tsx` | Avant-partie et toutes les invites |
| `src/Screens.tsx` | Titre, menu, decks, salon |
| `src/actions.tsx` | Jouer/cibler/activer, coûts additionnels, menus contextuels, visionneuse |
| `src/input.ts` | Écouteurs globaux souris/clavier : glisser-déposer, zoom, menus, raccourcis |
| `src/ui.tsx` | Carte, modale, toast, aperçu, zoom, menu contextuel, options |
| `src/cards.ts`, `src/sfx.ts`, `src/i18n.ts`, `src/style.css` | Repris tels quels de `public/` (CSS identique au caractère près) |

Pour éviter tout clignotement, chaque carte est une clé React (`iid`) : React déplace les éléments au lieu de reconstruire le plateau. Les animations de mouvement passent par FLIP, dans un `useLayoutEffect`, avant l'affichage.

La traduction anglaise réutilise `i18n.js` sans le modifier : il observe le DOM et traduit les nœuds de texte. Les textes mêlant variables et texte fixe sont donc écrits en un seul nœud texte (gabarit) pour que ses expressions régulières les reconnaissent.

## Protocole

Le serveur actuel utilise HTTP + SSE, pas WebSocket. Le client garde exactement le même protocole :

- requêtes HTTP :
  - `GET /api/cards`, `POST /api/cards/refresh` ;
  - `GET /api/info` ;
  - `GET` et `POST /api/decks`, `DELETE /api/decks/:id` ;
  - `POST /api/room/create|join|next` ;
  - `POST /api/action`, `POST /api/report` ;
- flux d'état : `GET /api/events?room=&seat=&key=&aihand=1` (SSE).

Les clés `localStorage` (`rtc.*`) sont les mêmes que dans l'ancien client. Une partie en cours est retrouvée au rechargement, dans les deux clients.

## Lancer

```powershell
npm --prefix web install
```

Serveur de jeu sur le port 3001 (dans un autre terminal) :

```powershell
$env:PORT = 3001; node server.js
```

```powershell
npm --prefix web run dev
```

Ouvrir http://localhost:5173. Pour changer le port du serveur relayé, utiliser la variable `API_PORT`.

Production :

```powershell
npm --prefix web run build
```

Cette commande lance `tsc --noEmit` puis `vite build` et produit `web/dist/` : `index.html` plus les fichiers statiques, environ 372 kB de JS et 75 kB de CSS. Les chemins sont relatifs (`base: './'`) ; l'API est appelée en `/api/...` sur la même origine.

`server.js` sert toujours `public/`. Le faire servir `web/dist/`, ou faire servir `web/dist/` par le serveur Python, relève de la phase 2/5 ; ce n'était pas mon périmètre.

## Point technique : relais `/api` en dev

Sous Node 26, le proxy intégré de Vite 8 tronquait ou bloquait parfois `/api/cards` (783 218 octets reçus sur 804 148). Le navigateur restait alors sur « Chargement de la base… ».

Il est remplacé par un petit relais `http.request` dans `vite.config.ts`. Ce relais transmet le corps des requêtes, gère le SSE et coupe la requête amont quand le navigateur part.

Vérifications du relais :

- 8 réponses complètes sur 8 ;
- les POST passent ;
- le flux SSE fonctionne.

## Vérifié dans le navigateur

Tout a été vérifié contre le serveur Node (port 3001), avec l'ancien client ouvert à côté pour comparer.

- Écrans titre et menu : identiques à l'ancien client.
- Jouer : les niveaux, les menus déroulants (flèche décollée du bord droit, `padding-right: 40px`) et le lancement fonctionnent.
- Avant-partie complète : champ de bataille, pair/impair avec animation du dé, mulligan (le bouton passe à « Renvoyer 1 carte »).
- Une partie complète contre l'IA débutante, de 14 tours, jusqu'à la fenêtre « Défaite » :
  - jouer des unités par glisser-déposer ;
  - refus si les runes manquent (la carte revient en main) ;
  - déplacer des unités et conquérir un champ de bataille (+1 point) ;
  - fin de tour (bouton et touche N), bannières de tour ;
  - sort ciblé (Falling Star) : barre de visée, flèche, pile au centre, Résoudre, puis invite `target` ;
  - affrontement avec badges attaquant/défenseur et bouton « Passer (combat) » ;
  - fin de partie : « Voir le plateau », « Résultat », « Menu principal ».
- Menus contextuels :
  - menu d'unité, avec le sous-menu « Déplacer vers » qui s'ouvre au survol ;
  - menu de champ de bataille.
- Visionneuse de défausse.
- Options :
  - « Signaler un blocage » enregistre bien `reports/<date>.json`. Le fichier de test a été supprimé.
  - Passage en anglais : la page recharge et la partie reprend au même état. Retour au français ensuite.
- Mes decks : liste, éditeur, fenêtre d'import (ouverte puis annulée, rien n'a été enregistré).
- Comparaison des plateaux : même disposition, mêmes couleurs, mêmes badges (`08-plateau-react.jpg` / `08b-plateau-ancien-client.jpg`).

## Non vérifié / limites

- Ces invites n'ont pas été rencontrées pendant la partie :
  - `assign` (répartition des dégâts) ;
  - `mode`, `confirm`, `predict`, `pick`, `discard`, `sacrifice`, `buff`, `bf` ;
  - le sideboard BO3.
  
  Leur code est porté ligne à ligne depuis app.js, mais aucune n'a été cliquée pour de vrai.
- Le mode joueur contre joueur (tag, deux navigateurs) n'a pas été testé.
- Le Baron Pit et la révélation de carte n'ont pas été déclenchés.
- Le volet navigateur était caché pendant les tests, ce qui ralentit les transitions CSS. Les animations n'ont donc pas pu être jugées en vitesse réelle, et quelques captures montrent un fondu en cours.
- Dans les deux clients, quelques images de cartes s'affichent avec le cadre de secours dessiné : chargement paresseux pendant que l'onglet était caché.
- `web/dist` n'a pas été servi par un vrai serveur (aucun ne le sert encore). Le build a seulement été vérifié.
- Existe déjà dans l'ancien client, donc pas corrigé : les boutons fixes son/options (en haut à droite) chevauchent « Importer une liste » sur l'écran Mes decks. Le CSS est le même.
- Le journal laisse quelques lignes en français en mode anglais, par exemple « nomme ». Cela vient des expressions de `i18n.js`, qui n'a pas été modifié.

## Captures

Toutes les captures sont du client React, sauf `08b`, qui montre l'ancien client pour comparaison.

| | |
|---|---|
| Titre | ![](web-react/01-titre.jpg) |
| Menu | ![](web-react/02-menu.jpg) |
| Jouer | ![](web-react/03-jouer.jpg) |
| Mes decks | ![](web-react/04-decks.jpg) |
| Champ de bataille | ![](web-react/05-avant-partie-champ.jpg) |
| Dés | ![](web-react/06-avant-partie-des.jpg) |
| Mulligan | ![](web-react/07-mulligan.jpg) |
| Plateau (React) | ![](web-react/08-plateau-react.jpg) |
| Plateau (ancien client) | ![](web-react/08b-plateau-ancien-client.jpg) |
| Pile | ![](web-react/09-pile-sort.jpg) |
| Invite de cible | ![](web-react/10-choix-cible.jpg) |
| Affrontement | ![](web-react/11-affrontement.jpg) |
| Menu contextuel | ![](web-react/12-menu-contextuel.jpg) |
| Visionneuse de défausse | ![](web-react/13-defausse.jpg) |
| Options | ![](web-react/14-options.jpg) |
| Anglais | ![](web-react/15-anglais.jpg) |
| Fin de partie | ![](web-react/16-fin-de-partie.jpg) |

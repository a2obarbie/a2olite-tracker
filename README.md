# LITE Tracker — plateforme de fans A2O LITE (version 2)

Site en anglais, gratuit, hébergé sur GitHub Pages. Le contenu (membres, calendrier, tâches,
vidéos, posts, guides) est stocké dans le dossier `data/`, séparé du design et du code.
Vous le modifiez depuis l'espace administrateur, sans toucher au code.

## Nouveautés de la version 2

| Fonction | Détail |
|---|---|
| Menu latéral | Toutes les rubriques et sous-rubriques, catégories dépliables, page active en surbrillance, réductible en barre d'icônes (bouton ⟨ en haut), tiroir sur téléphone (bouton Menu) |
| Accueil | Barre d'alerte du vote le plus urgent, To-do du jour, votes ouverts, priorités de streaming, coin du bias, « On this day », dernières vidéos (onglets), performances, posts, colonne de droite : anniversaire et prochain cap (Day 100…), événements du jour, « Since yesterday », objectifs, mini-calendrier filtrable, annonces, conseil du jour, accès rapides |
| Choose Your Bias | Bouton en haut à droite, grille des membres + « All members », choix mémorisé sur l'appareil, contenus de la membre en priorité (sans rien masquer), cœur ♥ partout à côté de son nom |
| Support | Overview (centre de coordination), To-Do, Voting, Status, Streaming, Streaming goals, Album, Streaming tips, Cheer guide (fanchants + demandes radio), Fan events, Support guides, Streaming guides |
| To-Do | Tri par priorité / date limite / catégorie / fréquence, nouvelles catégories (votes awards, sorties, albums), activer / désactiver une tâche depuis l'admin |
| Voting | Music Shows / Awards, statut Upcoming / Open / Closed calculé automatiquement, compte à rebours, boutons Vote Now, Download App, App Store, Google Play, Voting Guide, Mark as Done ; tableau des émissions de la semaine (jour, appli, poids des points) |
| Status | Indicateurs, tableau par chanson (total, quotidien, écart et % par rapport à la veille, hausse en vert / baisse en rouge), graphique interactif (Spotify / YouTube, quotidien / cumulé, 24 h / 7 j / 30 j / depuis la sortie), objectifs, sources et dates |
| Streaming goals | Chanson, plateforme, objectif, valeur actuelle, reste, %, barre, date limite, compte à rebours, bouton ; priorités sur l'accueil ; archives |
| Album | Pochette, versions, date, tracklist, écoute, boutiques officielles, précommandes, ventes avec source, objectif de ventes, infos comeback, guide d'achat |
| Recherche | Touche « / » ou bouton Search : membres, chansons, albums, vidéos, fancams, photocards, événements, votes, guides, posts, annonces, conseils — suggestions pendant la saisie, résultats par catégorie |
| Notices & Alerts | Deux icônes avec compteur de non-lus ; annonces programmables, épinglables, avec date d'expiration ; alertes automatiques (vote qui se termine dans moins de 24 h, vote qui vient d'ouvrir, événement important imminent, objectif prioritaire proche de sa date limite) |
| Installer l'appli (PWA) | Icône personnalisée, manifeste, fonctionnement hors ligne (dernières données vues), bouton « Install app » : installation directe sur Android/Chrome, tutoriel Safari sur iPhone |
| Dernière mise à jour + visiteurs | « Last updated » dans l'en-tête et le pied de page ; « Today's visitors » réel dès que le compteur est installé (étape 6) |
| Brouillons | Chaque élément a une case « Published » : décochée = brouillon invisible sur le site |

## Contenu de la version 1 (toujours présent)

| Rubrique | Ce qui fonctionne |
|---|---|
| Accueil | Bannière, carrousel des membres, accès rapides, prochaines activités, anniversaires, votes et objectifs de streaming, dernières vidéos, dernières performances, derniers posts |
| Membres | Carrousel (glisser, flèches, points, clavier) + page par membre avec onglets Overview · Photos · Fancams · Videos · Posts · Photocards |
| Fan To-Do | Cartes de tâches (logo, priorité, consignes, date limite, compte à rebours, bouton, case à cocher), barre de progression, filtres quotidien / hebdo / ponctuel et par catégorie. Progression sauvegardée dans le navigateur ; tâches quotidiennes remises à zéro à minuit (heure coréenne), hebdomadaires le lundi |
| Calendrier | Vue mois / semaine, navigation, filtres par catégorie (12 couleurs), fiche détaillée au clic, prochains événements, comptes à rebours, bascule heure locale / heure coréenne, section anniversaires, abonnement (fichier .ics), ajout à Google Agenda |
| Vidéos | Bibliothèque en 11 catégories, filtres membre / catégorie / date, recherche, lecteur YouTube intégré |
| Réseaux sociaux | Fil chronologique, filtres plateforme / membre, lien vers chaque post original |
| Guides | 8 catégories + « About this site », une page par guide (intro, étapes, captures, liens, date de mise à jour) |
| Admin | `/admin/` : formulaires pour tout modifier, envoi de photos, ajout de vidéos et de posts par lien |

Ajouté automatiquement : anniversaires des membres (dès que la date est saisie), anniversaires
de début, « Day 100 / 200 / 300 / 500 / 1000 », dates limites des votes (depuis le Fan To-Do).

**Aucune donnée inventée** : les champs inconnus affichent une étiquette jaune « To be added » /
« Photo to add ». Les seuls événements pré-remplis sont publics et vérifiés : le debut show du
12/10/2026 (KINTEX), la sortie de « NEON » le 13/10/2026 à 18 h KST, la première scène au
M Countdown le 15/10/2026 (heures à confirmer). Les 4 tâches de départ (streamer NEON, regarder
le MV…) sont des exemples à modifier ou supprimer.

## 1. Mettre le site en ligne

1. Créez un compte gratuit sur https://github.com.
2. **New repository** → nom `a2olite-tracker` → **Public** → *Create repository*.
3. **Add file → Upload files** : glissez **tout le contenu** du dossier décompressé, y compris le
   dossier `.github` (sur Mac : `Cmd + Maj + .` affiche les dossiers cachés) → *Commit changes*.
4. **Settings → Pages** → *Deploy from a branch* → `main` / `(root)` → *Save*.
5. Après 1–2 minutes, le site est à `https://VOTRE-NOM.github.io/a2olite-tracker/`.

## 2. Activer l'espace administrateur

1. Dans le dépôt, ouvrez `admin/config.yml` → crayon → remplacez les **3** `YOUR-GITHUB-NAME`
   par votre nom GitHub → *Commit changes*.
2. Créez une clé d'accès : photo de profil GitHub → **Settings → Developer settings →
   Personal access tokens → Fine-grained tokens → Generate new token**
   - *Repository access* : **Only select repositories** → `a2olite-tracker`
   - *Permissions → Contents* : **Read and write**
   - Copiez la clé (gardez-la pour vous, ne la partagez jamais).
3. Ouvrez `https://VOTRE-NOM.github.io/a2olite-tracker/admin/` → **Sign In Using Access Token** →
   collez la clé.

Seules les personnes qui ont un accès en écriture au dépôt GitHub peuvent enregistrer des
modifications. Chaque enregistrement met le site à jour en 1–2 minutes.

## 3. Ajouter le contenu (dans l'admin)

- **Members** : photos (portrait 3:4 pour le carrousel), grande photo, signature, nom complet,
  date de naissance (format `2008-10-27`), position (cochez « officially confirmed » pour
  l'afficher), biographie, anecdotes avec source, photos, photocards.
- **Calendar** : un événement = titre, catégorie, date de début en heure coréenne
  (`2026-12-25T18:00:00+09:00`, ou `2026-12-25` pour la journée entière), fin éventuelle
  (pour les périodes de vote), case « Important » pour afficher un compte à rebours.
- **Fan To-Do** : ajouter, modifier, supprimer, réordonner (glisser-déposer ou champ *Order*),
  priorité, fréquence, date limite, lien, logo.
- **Videos** : collez un lien YouTube et choisissez la catégorie / les membres. Titre, chaîne et
  date se complètent seuls à la mise à jour suivante. Sert aussi à corriger une vidéo importée.
- **Social posts** : collez le lien d'un post officiel. Si vous laissez le texte et les images
  vides, le site affiche l'intégration officielle (X, Instagram, TikTok).
- **Guides** : rédigez chaque guide (étapes + captures). Cochez *Published* pour le mettre en ligne.
  Les catégories Support guides et Streaming guides sont déjà créées (16 catégories).
- **Voting** : une fiche par vote (Music Bank, awards…) avec ses dates, son appli, ses instructions
  et tous ses liens (vote, téléchargement, App Store, Google Play, guide). Chaque bouton n'apparaît
  que si son lien est rempli. Le tableau « Music shows this week » se complète dans la même section.
- **Status statistics** : les chansons suivies, et les totaux Spotify jour par jour avec leur source.
- **Streaming goals** : objectifs (cochez *Priority* pour l'accueil, statut *Archived* quand c'est fini).
  Pour un objectif YouTube, mettez l'identifiant de la vidéo : la progression devient automatique.
- **Streaming** : chanson à mettre en avant, plateformes (liens Stream Now, chansons, playlists, MV,
  conseils, guide), playlist du jour.
- **Albums**, **Streaming tips** (choisissez où chaque conseil apparaît), **Notices & alerts**
  (programmer avec une date future, épingler, date d'expiration), **Cheer guide**.
- **Site settings** : photo de la bannière, comptes officiels, chaînes YouTube à surveiller.

⚠️ Les liens des comptes officiels sont vides : je n'ai pas pu les confirmer de façon fiable.
Ajoutez-les dans *Site settings → Official accounts*.

## 4. Vidéos YouTube automatiques (clé gratuite)

1. https://console.cloud.google.com → nouveau projet → **APIs & Services → Library** →
   **YouTube Data API v3** → *Enable* → **Credentials → Create credentials → API key**.
2. GitHub : **Settings → Secrets and variables → Actions → New repository secret** →
   nom `YT_API_KEY`, valeur = la clé.
3. Admin → *Site settings → YouTube auto-import* → ajoutez les chaînes :
   - la chaîne officielle d'A2O LITE (type **official** : toutes ses vidéos sont importées) ;
   - la chaîne de l'agence (**company**), des émissions (**musicshow**, ex. `@MusicBank`,
     `@Mnet`, `@SBSKPOP`…), des médias (**media**) : seules les vidéos dont le titre cite
     le groupe sont gardées.
4. Onglet **Actions** → *Update data* → **Run workflow** pour un premier import immédiat.
   Ensuite : toutes les heures. Les fancams par membre sont recherchées toutes les 6 heures.

Catégories automatiques d'après le titre (MV, practice, fancam, music show, shorts…).
Une erreur de classement se corrige en ajoutant la vidéo dans *Videos* avec la bonne catégorie.

## 5. Réseaux sociaux : ce qui est possible

X et Instagram ne permettent plus de récupérer gratuitement les publications. Deux options :
- **manuel** (recommandé) : coller le lien du post dans l'admin, 10 secondes par post ;
- **automatique** : un service qui crée un flux RSS d'un compte (souvent payant), à coller
  dans *Site settings → RSS feeds*.
Aucun faux post n'est jamais généré.

## 6. Compteur de visiteurs (gratuit, respectueux de la vie privée)

Un site GitHub Pages ne peut pas compter seul ses visiteurs : il faut un petit service. Le dossier
`counter/` contient un compteur prêt à l'emploi pour **Cloudflare Workers + D1** (gratuit jusqu'à
100 000 visites/jour). Il compte les visiteurs uniques par jour **sans cookie et sans enregistrer
d'adresse IP** (seulement une empreinte chiffrée, renouvelée chaque jour). Remise à zéro à minuit,
heure de Séoul (modifiable avec `TIMEZONE` dans `counter/wrangler.toml`).

1. Créez un compte gratuit sur https://dash.cloudflare.com.
2. Sur votre ordinateur (Node.js installé), dans le dossier `counter` :
   ```
   npx wrangler login
   npx wrangler d1 create lite-counter          # copiez le database_id affiché dans wrangler.toml
   npx wrangler d1 execute lite-counter --remote --file=schema.sql
   npx wrangler secret put SALT                 # tapez un long texte au hasard
   npx wrangler secret put ADMIN_KEY            # votre mot de passe pour les statistiques
   npx wrangler deploy                          # affiche l'adresse https://…workers.dev
   ```
3. Admin → *Site settings → Visitor counter* → collez cette adresse. « Today's visitors »
   apparaît sur le site.
4. Statistiques détaillées : `https://VOTRE-NOM.github.io/a2olite-tracker/admin/stats.html`
   (adresse du compteur + votre ADMIN_KEY) : visiteurs uniques et pages vues par jour, moyenne,
   meilleur jour, sur 7 / 30 / 90 / 365 jours.

Tant que le compteur n'est pas installé, aucun chiffre n'est affiché (jamais de faux chiffre).

## 7. Ce qui demande un service supplémentaire (pas inclus)

- **Comptes utilisateurs** (synchroniser le bias et la progression entre appareils) : il faut un
  service d'authentification + base de données, par exemple Supabase (gratuit au départ).
  Aujourd'hui, le bias et les cases cochées sont enregistrés sur l'appareil du fan ; le code est
  organisé pour ajouter cette synchronisation plus tard.
- **Notifications push** sur téléphone (comme le bouton « Alerts » du site de référence, qui
  envoie des notifications) : il faut un serveur d'envoi (ex. Cloudflare Worker + Web Push).
  La rubrique Alerts affiche les alertes sur le site, sans notification.
- **Spotify** : pas d'API publique pour les nombres d'écoutes. Les totaux se saisissent dans
  l'admin (*Status statistics*), avec leur source. Les vues YouTube, elles, sont automatiques.
- **Instagram / X** : voir l'étape 5.

## Organisation des fichiers

```
index.html              structure de la page
assets/css/main.css     design (couleurs et polices en haut du fichier)
assets/js/              code (une page = un fichier dans views/)
assets/uploads/         photos envoyées depuis l'admin
data/                   tout le contenu (modifié par l'admin et par la mise à jour auto)
admin/                  espace administrateur
scripts/update.mjs      mise à jour automatique (YouTube, historique des vues, RSS, calendrier)
counter/                compteur de visiteurs (Cloudflare Worker)
admin/stats.html        statistiques de fréquentation
manifest.webmanifest    application installable (PWA)
sw.js                   fonctionnement hors ligne
```

Tester sur votre ordinateur : dans le dossier, lancez `python3 -m http.server 8000` puis
ouvrez http://localhost:8000.

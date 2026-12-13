# Victor Immobilier — Site vitrine

Site d'une seule page en HTML, CSS et JavaScript simples. Aucune installation, aucun serveur : double-cliquez sur `index.html` pour l'ouvrir.

## Contenu du dossier

```
victor-immobilier/
├── index.html          ← toutes les pages et tous les textes
├── css/style.css       ← couleurs, polices, mise en page
├── js/script.js        ← menu mobile, filtre des biens, formulaire
└── assets/images/      ← photos et visuels
```

## Photos et contenus

Les 7 photos fournies sont dans `assets/images/` : 1 pour l'accueil (`accueil-villa-piscine.jpg`) et 6 dans la galerie « Nos biens ».

Rien n'a été inventé sur l'agence. Il reste à compléter :

| Élément | Où le changer |
|---|---|
| Logo officiel | fichier `assets/images/logo-victor-immobilier.jpg`, utilisé dans l'en-tête et le pied de page (2 balises `<img>` dans `index.html`) |
| Localisation, prix, statut (à vendre / à louer) des biens | section `NOS BIENS` : pour l'instant « nous contacter » |
| Téléphone, WhatsApp, e-mail | section `CONTACT` (voir plus bas) |
| Textes des services et phrase d'accroche | propositions à faire valider par l'agence |

## Modifier les couleurs

Dans `css/style.css`, tout en haut, le bloc `:root` contient toutes les couleurs (`--vert-900`, `--vert-700`, `--fond`…). Changez une valeur : tout le site suit.

## Ajouter ou modifier un bien

Dans la section `NOS BIENS`, copiez un bloc `<article class="property"> … </article>` et collez-le à la suite. Modifiez :
- `data-type` : `maison` (villa ou maison) ou `terrain`, pour le filtre ;
- la photo : mettez votre fichier dans `assets/images/` (idéalement 1200 px de large, en .jpg) et changez `src` et `alt` ;
- le titre, la localisation (`Localisation : nous contacter`), le prix ou le loyer (`Prix et détails : nous contacter`) ;
- l'étiquette (`Villa`, `Maison`, `Terrain`, ou `À vendre` / `À louer`).

N'ajoutez que de **vrais** biens, avec l'accord de l'agence pour les photos.

## Renseigner les coordonnées

Dans la section `CONTACT` :
- Téléphone : remplacez `+242000000000` dans `tel:` et le texte affiché ;
- WhatsApp (contact général **et** boutons des annonces) : ouvrez `index.html`, cherchez `data-whatsapp` dans la balise `<body>` et remplacez `242000000000` par le numéro complet, sans `+` ni espaces (ex. `242061234567`). C'est le seul endroit à modifier ;
- E-mail : remplacez `contact@exemple.com`.

Supprimez ensuite l'attribut `data-placeholder="…"` de chaque lien modifié, sinon le site affichera encore « à renseigner » au clic.

## Carte Google Maps (section Contact)

La carte ne s'affiche que lorsque la position **exacte** de l'agence est renseignée (aucune carte générale, aucun point approximatif). Tant que ce n'est pas fait, le bloc « Nous trouver » est masqué ; l'adresse reste écrite dans la liste de contacts.

**Option A, coordonnées GPS** : sur Google Maps, clic droit (ordinateur) ou appui long (téléphone) exactement sur l'entrée de l'agence ; copiez les deux nombres affichés (latitude puis longitude). Dans `index.html`, cherchez `id="carte-agence"` et remplissez `data-lat="…" data-lng="…"`. La carte s'ouvre centrée et zoomée (`data-zoom`, de 1 à 21) avec un marqueur « Victor Immobilier », déplaçable et zoomable ; « Itinéraire » mène à ce point.

**Option B, fiche Google Maps de l'agence** : sur sa fiche, « Partager » → « Intégrer une carte » → copiez l'adresse qui suit `src="` (elle commence par `https://www.google.com/maps/embed`) dans `data-embed`, et le lien « Partager » de la fiche dans `data-itineraire`.

## Image d'accueil (hero)

La photo est le fond de la section d'accueil (`.hero-photo` dans `css/style.css`). Pour changer le cadrage, modifiez `object-position` ; pour la force du dégradé côté texte, modifiez le `linear-gradient` de `.hero-photo::after`.

## Contact lié à chaque annonce

Chaque bien a trois boutons : **Demander des informations**, **Organiser une visite** et **Contacter sur WhatsApp**.
- Les deux premiers ouvrent une fenêtre avec le nom du bien déjà affiché et un message prêt à l'emploi. Le visiteur n'a rien à recopier : il indique son nom, son e-mail, éventuellement son téléphone, et pour une visite une date et une heure.
- Chaque demande part vers Formspree avec le **nom du bien, sa catégorie, un lien vers la fiche**, le type de demande (informations ou visite) et un objet de mail clair, par exemple « Demande de visite : Villa avec piscine ».
- WhatsApp ouvre une conversation avec le message « Bonjour, je suis intéressé(e) par votre annonce concernant … ».
- Le nouveau bien que vous ajoutez (voir plus haut) reçoit automatiquement ces trois boutons si vous copiez un bloc existant.

**Référence et statut** : ils n'ont pas été fournis, donc ils ne sont pas envoyés. Pour les ajouter à un bien, mettez sur son `<article class="property" …>` : `data-ref="VI-001"` et `data-statut="À vendre"` (ou `À louer`). Ils apparaîtront alors dans la fenêtre et dans le mail reçu.

## Formulaire de contact

Le formulaire est relié à Formspree (`https://formspree.io/f/mnppygbz`, dans `index.html`, balise `<form id="form-contact">`). Chaque message arrive dans la boîte mail du compte Formspree, avec le sujet « Nouveau message depuis le site Victor Immobilier ». Champs transmis : nom, téléphone, e-mail, demande, message.

Pour changer l'adresse de réception, modifiez-la dans votre compte Formspree (pas dans le code).

## Publier gratuitement

Mettez le dossier sur GitHub, puis reliez le dépôt à Netlify (ou Cloudflare Pages) : chaque modification poussée sur GitHub met le site à jour automatiquement.

---

# Évolution de novembre 2026 : ce qui a changé et comment le gérer

## Nouvelle structure de la page (ordre des sections)
Accueil → Nos biens immobiliers → Notre approche → Confier mon bien en gestion → Nos services (accordéon) → Contact (+ carte) → À propos → Journal. Le menu (ordinateur et hamburger mobile) contient toutes ces entrées, dont **Journal**.

## Couleur moutarde et prix
- Variables dans `css/style.css` : `--moutarde` (jaune moutarde, éléments importants) et `--prix` (rouge des prix).
- Le logo officiel n'a pas été modifié.

## Biens : informations à renseigner (attributs de chaque `<article class="property">`)
| Attribut | Effet |
|---|---|
| `data-prix="350 000 FCFA"` | affiche « Prix : 350 000 FCFA » en rouge (sinon « Prix : nous contacter ») |
| `data-adresse="…"` | remplace « Localisation : nous contacter » |
| `data-statut="À vendre"` ou `"À louer"` | étiquette sur la photo ; c'est ce statut qu'utilisent les boutons « Acheter » et « Location » |
| `data-ref="…"` | référence, reprise dans les messages |
| `data-maps="https://maps.app.goo.gl/…"` (lien Google Maps) **ou** `data-lat` + `data-lng` | affiche le bouton « Voir la localisation » de CE bien. **Sans lien valide, le bouton reste masqué.** |
| `data-photos="assets/images/a.jpg, assets/images/b.jpg"` | photos supplémentaires de la galerie (agrandissement, zoom, flèches) |
Pour un bureau, un appartement ou un local : copier un bloc `<article>`, changer `data-type` (`villa`, `appartement`, `bureau`, `terrain`, `local`), le badge, le titre et la photo. Ne publier que de vrais biens.

## Vidéo d'accueil (5 secondes)
Placer le fichier dans `assets/videos/` (ex. `hero.mp4`, silencieuse, légère) puis renseigner `data-src="assets/videos/hero.mp4"` sur `<video id="hero-video">`. Tant que `data-src` est vide, la photo reste affichée. La vidéo ne se lance pas si le visiteur a demandé moins d'animations ou un mode économie de données.

## Formulaires et boîtes e-mail (à configurer)
- Les trois formulaires (contact, gestion, fenêtre d'un bien) partent vers Formspree (`https://formspree.io/f/mnppygbz` par défaut).
- Formspree envoie à l'adresse du compte propriétaire du formulaire. Pour répartir vers `contact@`, `commercial@`, `direction@` : créer **un formulaire Formspree par boîte** (adresse de réception différente), puis coller chaque adresse `https://formspree.io/f/…` dans l'objet `ROUTAGE` en haut de la partie « ROUTAGE » de `js/script.js`. Tant qu'il est vide, tout part par le formulaire par défaut. Vérifier les limites du plan Formspree utilisé.
- La répartition `BOITE_PAR_MOTIF` (qui reçoit quoi) est une **proposition à valider**. La boîte proposée est aussi jointe au message (champ `boite_proposee`).
- Formulaire intelligent : les champs affichés dépendent du motif (objet `MOTIFS` dans `js/script.js`).

## WhatsApp
Numéro lu dans `<body data-whatsapp="242044476438">`. Bouton flottant → panneau → « Continuer sur WhatsApp » avec le message prérempli (constante `MESSAGE_WA`).

## Carte de l'agence
Aperçu **provisoire** établi à partir de l'adresse (signalé sur la page). Pour un marqueur exact : renseigner `data-lat` / `data-lng` (ou `data-embed`) sur `#carte-agence`. Pour ne garder que le lien : `data-apercu="non"`.

## Journal et réseaux sociaux
- Journal : décommenter et adapter le modèle `<article class="journal-item">` dans `#journal-liste`. Aucun article n'est inventé. Le Journal ne contient plus ni vidéo ni réseaux sociaux.
- Réseaux sociaux : trois icônes (YouTube, TikTok, Facebook) dans le pied de page. Renseigner l'adresse officielle dans `data-url="https://…"` de chaque `<a class="social-btn">` (bas de `index.html`). Tant que `data-url` est vide, l'icône reste affichée mais ne mène nulle part. Un lien n'est accepté que s'il est en `https` et appartient au bon réseau (youtube.com / youtu.be, tiktok.com, facebook.com / fb.com / fb.me) ; sinon il est ignoré.

## Textes à faire valider par l'agence
Sections « Notre approche », descriptions des 6 services, types de gestion proposés, texte d'introduction des vidéos.


---

# Ajustements du 24 novembre 2026

- **Boutons d'accueil sur mobile :** les 3 boutons restent alignés sur une ligne (de 320 à 720 px de large) ; la taille du texte s'adapte à l'écran (règle `@media (max-width: 720px)` en bas de `css/style.css`). Présentation ordinateur inchangée.
- **Acheter : Je cherche à acheter / Location : Je cherche à louer :** ces deux boutons filtrent les annonces selon leur `data-statut` (`"À vendre"` ou `"À louer"`). Un bien sans statut renseigné n'apparaît dans aucun des deux résultats. Un second clic sur le bouton actif retire le filtre ; « Voir tous les biens » remet tout à zéro. Ils se combinent avec les filtres de catégorie. Tant qu'aucun bien n'a de statut, un message honnête « Aucun bien à vendre / à louer n'est présenté pour le moment » s'affiche.
- **Sections repliables :** Notre approche, Nos services, À propos et Journal de l'agence n'affichent d'abord que leur titre ; un clic ouvre, un second clic referme. Les sections sont indépendantes. Le contenu n'a pas été modifié (le libellé « À propos » qui précédait le grand titre est remplacé par le titre cliquable). Le menu fait seulement défiler vers la section ; le bouton « En savoir plus » de À propos ouvre Nos services.
- **Bouton WhatsApp :** remonté (44 px du bas sur ordinateur, 40 px sur mobile, plus la zone de sécurité des téléphones). Réglage : `.wa-widget` dans `css/style.css`.


---

# 3e série d'ajustements (24 novembre 2026)

## ⚠️ Données d'exemple (fictives et provisoires)
Les 6 annonces portent des valeurs **fictives** pour tester les filtres : `data-ville`, `data-statut`, `data-prix`, `data-adresse`, et `data-demo="oui"`. Un commentaire « DONNÉES FICTIVES ET PROVISOIRES » est placé juste au-dessus de la grille dans `index.html`.
Pour remplacer par les vraies informations de Victor Immobilier, sur chaque annonce :
1. corriger `data-ville` (`pointe-noire` ou `brazzaville`), `data-statut` (`À vendre` ou `À louer`), `data-prix`, `data-adresse` ;
2. **supprimer `data-demo="oui"`**  (repère technique uniquement : aucun avertissement n'est affiché au public).
Aucune coordonnée GPS ni lien Maps n'a été inventé : `data-lat`, `data-lng` et `data-maps` restent vides et le bouton « Voir la localisation » reste masqué tant qu'un vrai lien n'est pas fourni.
Les catégories (`data-type`) n'ont pas été changées : elles correspondent aux photos (villas, terrains). Il n'y a donc pas encore d'appartement, de bureau ni de local commercial ; ces filtres affichent le message « Aucun bien ne correspond… ».

## Filtres combinables
Opération (Acheter / Location) + Ville (Toutes / Pointe-Noire / Brazzaville) + Catégorie fonctionnent ensemble, sans rechargement. Un bien sans statut n'apparaît pas dans Acheter ni Location ; un bien sans ville n'apparaît pas quand une ville est choisie (mais reste visible sans filtre de ville). Le bouton « Réinitialiser les filtres » remet tout à zéro. La logique est dans `js/script.js` (section « Filtres combinables »).

## Autres changements
- **Boutons d'accueil mobile :** libellé court « Confier mon bien » sur téléphone (le libellé complet reste sur ordinateur et pour les lecteurs d'écran), texte de 11,5 à 14,5 px, boutons de 50 px de haut. Réglages dans le bloc « Boutons d'accueil mobile » de `css/style.css`.
- **Titres des 4 sections repliables :** cartes cliquables (bordure, coins arrondis, fond, flèche, survol, état ouvert).
- **Menu :** « Nos services », « À propos », « Journal » (et « Notre approche ») font défiler jusqu'à la section et l'ouvrent automatiquement ; l'adresse `…/#apropos` ouvre aussi la section.


---

# 4e série (24 novembre 2026)

- **Messages de précaution retirés de l'interface publique** : bandeau et étiquettes « Exemple », mentions « (exemple) » dans les quartiers, note « Emplacement provisoire » sous la carte, textes « Vidéo à venir » / « Lien … à venir ». Les données fictives des annonces restent (attribut `data-demo="oui"` = simple repère technique) ; les commentaires du code les signalent toujours.
- **Section « Nos vidéos » supprimée** (voir la 5e série : les cadres vidéo du Journal n'existent plus et les réseaux sociaux sont dans le pied de page).
- **Rectangles extensibles** : chaque section repliable (`.sect-acc`) contient un seul rectangle `.sect-box` qui englobe le titre (bouton `.sect-toggle`) et le contenu (`.sect-panel`). Le rectangle s'allonge avec son contenu, la flèche se retourne, contenu centré. Styles : bloc « 4e SÉRIE » en bas de `css/style.css`.
- **Titre CONTACT** : grand titre centré (`.titre-contact`) au-dessus du texte et du formulaire ; informations et formulaires inchangés.


---

# 5e série (27 novembre 2026)
- Suppression des 3 cadres vidéo du Journal (et de leurs icônes de lecture, styles et script).
- Réseaux sociaux déplacés dans le pied de page : logos SVG YouTube, TikTok, Facebook dans des cadres à bordure verte, effet au survol (uniquement quand un lien est renseigné), alignement centré sur ordinateur et mobile.


---

## Disponibilité de chaque bien
Chaque fiche affiche dans sa description « Disponibilité : Disponible / Déjà loué / Déjà vendu ». Elle se règle avec l'attribut `data-dispo` de l'`<article class="property">` : `disponible`, `loue` ou `vendu`. Sans cet attribut, rien n'est affiché. Les valeurs des six fiches d'exemple sont fictives, comme leurs prix. Le style est dans `css/ajouts.css`.

## Gestion locative et reçus automatiques
Voir **GUIDE-GESTION-LOCATIVE.md** (espace agence `gestion/`, base de données `supabase/`). Le lien « Espace agence » est dans le pied de page.

## Journal de l'agence (Vidéos / Posts)
Le journal a deux parties : **Vidéos** (liens YouTube) et **Posts** (photos, événements, texte).
Pour publier, éditez `js/journal-data.js` (modèles et explications en tête du fichier).

## Indicatifs téléphoniques (tous les pays)
- La liste des pays est dans `js/pays.js` (code, nom, indicatif) ; les drapeaux sont dans `assets/flags/`.
- Le sélecteur (`js/telephone.js`) s'applique à tout `<select name="pays_indicatif">` : formulaires Contact, Gestion et fenêtre d'une annonce. Il contient un champ de recherche (nom du pays ou indicatif).

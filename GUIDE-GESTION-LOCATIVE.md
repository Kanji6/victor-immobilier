# Gestion locative : reçus automatiques (WhatsApp + e-mail)

## Ce que ça fait
Un **espace agence** (`gestion/`, lien « Espace agence » en bas du site) réservé au personnel :
- connexion par e-mail + mot de passe, Google, Microsoft/Outlook ou Apple, avec « mot de passe oublié » ; seules les adresses autorisées par l'agence entrent ;
- **enregistrer un locataire** → une *attestation d'enregistrement* part automatiquement ;
- **enregistrer un paiement** (montant, mode, période, date) → un *reçu* part automatiquement ;
- chaque reçu a un numéro unique (`VI-REC-2026-000001`), un **lien public secret** (page imprimable / PDF) et un suivi d'envoi (WhatsApp / e-mail : envoyé ou échec) avec un bouton « Renvoyer » ;
- un reçu émis ne peut plus être modifié ni supprimé.

Si le locataire a un téléphone, il reçoit un WhatsApp ; s'il a un e-mail, un e-mail ; s'il a les deux, les deux.

## Mode démonstration (déjà actif)
Tant que `gestion/config.js` est vide, tout fonctionne **dans votre navigateur seulement** : rien n'est envoyé. Ouvrez `gestion/index.html` pour essayer.

## Mise en service réelle

### 1. Base de données (Supabase, gratuit)
1. Créez un projet sur supabase.com.
2. *SQL Editor* → collez tout `supabase/schema.sql` → *Run*.
3. *Authentication → Providers → Email* : **désactivez « Allow new users to sign up »** (sinon n'importe qui pourrait créer un compte).
4. *Authentication → Users → Add user* : créez un compte par agent (e-mail + mot de passe).
5. **Autorisez chaque agent** (indispensable, y compris pour Google / Microsoft / Apple) : dans le *SQL Editor*,
   `insert into public.agents (email) values ('prenom.nom@gmail.com');`
   Un compte Google, Microsoft ou Apple dont l'adresse n'est pas dans cette liste est refusé.
6. *Project Settings → API* : copiez l'**URL** et la clé **anon public** dans `gestion/config.js`.

### 1 bis. Options de connexion (*Authentication → Providers*)
- **E-mail + mot de passe** : activé par défaut.
- **Google** : créez des identifiants OAuth dans Google Cloud Console (type « Application Web »), copiez le *Client ID* et le *Secret* dans Supabase, et ajoutez dans Google l'adresse de retour affichée par Supabase.
- **Microsoft / Outlook** (« Azure » dans Supabase) : *Microsoft Entra ID → Inscriptions d'applications*, même principe (Client ID, Secret, adresse de retour).
- **Apple** (iPhone, Mac) : demande un compte **Apple Developer payant** (environ 99 $/an). Si l'agence n'en veut pas, laissez-le désactivé : le bouton affichera un message et l'agent utilisera son e-mail.
- *Authentication → URL Configuration* : indiquez l'adresse du site dans *Site URL* et ajoutez `https://votre-site.netlify.app/gestion/` dans *Redirect URLs* (nécessaire pour Google/Microsoft/Apple et pour le lien « mot de passe oublié »).
- Un bouton dont le fournisseur n'est pas activé affiche « Cette option n'est pas encore activée » : l'e-mail reste utilisable.

### Mot de passe oublié
Sur l'écran de connexion, « Mot de passe oublié ? » envoie un lien par e-mail ; l'agent choisit alors un nouveau mot de passe (8 caractères minimum). Le message est le même que le compte existe ou non. Les e-mails d'envoi de Supabase sont limités en test : pour un usage réel, branchez le SMTP de l'agence (*Project Settings → Auth → SMTP*, par exemple avec Resend).

### 2. Fonction d'envoi
Avec la CLI Supabase (`npm i -g supabase`) :
```
supabase login
supabase link --project-ref <votre-ref>
supabase functions deploy envoyer-recu
supabase secrets set SITE_URL=https://votre-site.netlify.app AGENCE_NOM="Victor Immobilier"
```

### 3. E-mail (Resend)
Créez un compte sur resend.com, **vérifiez le nom de domaine de l'agence** (impossible d'envoyer depuis une adresse @gmail.com), puis :
```
supabase secrets set RESEND_API_KEY=re_xxx MAIL_FROM="Victor Immobilier <recus@votredomaine.com>"
```

### 4. WhatsApp (API WhatsApp Business de Meta)
1. developers.facebook.com → créer une app *Business* → ajouter **WhatsApp**.
2. Ajouter et vérifier le numéro de l'agence (il ne peut pas rester utilisé dans l'application WhatsApp classique).
3. Créer un **modèle de message** (catégorie *Utilitaire*, langue *français*), nom `recu_victor_immobilier`, avec ce corps :
   `Bonjour {{1}}, Victor Immobilier confirme {{3}}. Document n° {{2}}. Consulter ou imprimer votre reçu : {{4}}`
   Meta doit l'approuver (quelques minutes à quelques jours).
4. Créer un **jeton d'accès permanent** (utilisateur système) puis :
```
supabase secrets set WHATSAPP_TOKEN=xxx WHATSAPP_PHONE_ID=xxx WHATSAPP_TEMPLATE=recu_victor_immobilier WHATSAPP_TEMPLATE_LANG=fr
```

### 5. Publier
Publiez le dossier comme d'habitude (Netlify) : `gestion/` est inclus.

## À savoir
- **Coûts :** Supabase et Resend ont une offre gratuite suffisante pour une agence ; WhatsApp Business facture chaque conversation (tarifs Meta, par pays) : vérifiez-les avant de lancer.
- **Numéros :** un numéro sans indicatif reçoit automatiquement `242` (Congo-Brazzaville). Pour un autre pays, saisir `+indicatif…`.
- **Non testé en réel :** l'interface, les reçus et la logique ont été testés en mode démonstration. La liaison avec Supabase, Resend et Meta n'a pas pu être testée sans vos comptes : faites un premier essai avec votre propre numéro et votre propre e-mail.
- **Légal :** ces reçus sont des justificatifs simples, sans mentions légales d'agence (RCCM, NIU, adresse…). À faire valider par l'agence avant usage officiel.

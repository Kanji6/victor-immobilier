/* =====================================================================
   VICTOR IMMOBILIER : comportements du site (JavaScript natif)
   ===================================================================== */
(function () {
  "use strict";

  var toast = document.getElementById("toast");
  var toastTimer;

  function afficherMessage(texte) {
    if (!toast) return;
    toast.textContent = texte;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove("show"); }, 4200);
  }

  /* ---------- Année du pied de page ---------- */
  var annee = document.getElementById("annee");
  if (annee) annee.textContent = new Date().getFullYear();

  /* ---------- Menu mobile ---------- */
  var bouton = document.querySelector(".menu-toggle");
  var menu = document.getElementById("menu");
  if (bouton && menu) {
    function fermerMenu() {
      menu.classList.remove("open");
      bouton.setAttribute("aria-expanded", "false");
      bouton.setAttribute("aria-label", "Ouvrir le menu");
    }
    bouton.addEventListener("click", function () {
      var ouvert = menu.classList.toggle("open");
      bouton.setAttribute("aria-expanded", ouvert ? "true" : "false");
      bouton.setAttribute("aria-label", ouvert ? "Fermer le menu" : "Ouvrir le menu");
    });
    menu.querySelectorAll("a").forEach(function (lien) { lien.addEventListener("click", fermerMenu); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") fermerMenu(); });
  }

  /* ---------- Lien actif pendant le défilement ---------- */
  var liens = Array.prototype.slice.call(document.querySelectorAll(".main-nav ul a"));
  var sections = liens.map(function (l) { return document.querySelector(l.getAttribute("href")); });
  if ("IntersectionObserver" in window) {
    var suivi = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (entree) {
        if (entree.isIntersecting) {
          liens.forEach(function (l) {
            l.classList.toggle("active", l.getAttribute("href") === "#" + entree.target.id);
          });
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (s) { if (s) suivi.observe(s); });
  }

  /* ---------- Apparition douce des blocs ---------- */
  var blocs = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var apparition = new IntersectionObserver(function (entrees, obs) {
      entrees.forEach(function (entree) {
        if (entree.isIntersecting) {
          entree.target.classList.add("visible");
          obs.unobserve(entree.target);
        }
      });
    }, { threshold: 0.12 });
    blocs.forEach(function (b) { apparition.observe(b); });
  } else {
    blocs.forEach(function (b) { b.classList.add("visible"); });
  }

  /* ---------- Biens : lecture des attributs data-* de chaque fiche ----------
     Rien n'est affiché tant que l'information n'est pas renseignée dans le HTML (voir README). */
  var biens = Array.prototype.slice.call(document.querySelectorAll(".property"));
  var urlMapsValide = function (u) {
    return /^https:\/\/(www\.google\.com\/maps|maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google\.com)/.test((u || "").trim());
  };
  var coordValides = function (lat, lng) {
    lat = parseFloat(lat); lng = parseFloat(lng);
    return isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);
  };

  biens.forEach(function (carte) {
    var prix = (carte.getAttribute("data-prix") || "").trim();
    var adresse = (carte.getAttribute("data-adresse") || "").trim();
    var statut = (carte.getAttribute("data-statut") || "").trim();
    var maps = (carte.getAttribute("data-maps") || "").trim();
    var lat = carte.getAttribute("data-lat"), lng = carte.getAttribute("data-lng");

    var elPrix = carte.querySelector(".prix");
    if (elPrix && prix) elPrix.textContent = "Prix : " + prix;
    var elLieu = carte.querySelector(".place-text");
    if (elLieu && adresse) elLieu.textContent = adresse;
    var tag = carte.querySelector(".statut-tag");
    if (tag && statut) { tag.textContent = statut; tag.hidden = false; }

    /* Disponibilité (data-dispo) : « Disponible », « Déjà loué » ou « Déjà vendu », affichée dans la description du bien.
       Sans data-dispo valide, rien n'est affiché (on n'invente pas la disponibilité). */
    var DISPOS = { "disponible": "Disponible", "loue": "Déjà loué", "vendu": "Déjà vendu" };
    var cleDispo = (carte.getAttribute("data-dispo") || "").trim().toLowerCase();
    var infoBien = carte.querySelector(".property-info");
    if (infoBien && DISPOS[cleDispo]) {
      var pDispo = document.createElement("p");
      pDispo.className = "dispo dispo-" + cleDispo;
      var val = document.createElement("strong");
      val.textContent = DISPOS[cleDispo];
      pDispo.appendChild(val);
      var lieu = infoBien.querySelector(".place");
      if (lieu && lieu.nextSibling) infoBien.insertBefore(pDispo, lieu.nextSibling); else infoBien.appendChild(pDispo);
    }

    /* « Voir la localisation » : seulement avec un lien Google Maps valide ou des coordonnées exactes */
    var btnLoc = carte.querySelector(".loc-btn");
    if (btnLoc) {
      if (urlMapsValide(maps)) { btnLoc.href = maps; btnLoc.hidden = false; }
      else if (coordValides(lat, lng)) {
        btnLoc.href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(parseFloat(lat) + "," + parseFloat(lng));
        btnLoc.hidden = false;
      } else { btnLoc.hidden = true; btnLoc.removeAttribute("href"); }
    }
  });

  /* ---------- Filtres combinables : Opération (Acheter / Louer) + Ville + Catégorie ----------
     - data-statut : « À vendre » ou « À louer » ; sans statut, le bien n'apparaît ni dans Acheter ni dans Location ;
     - data-ville  : pointe-noire ou brazzaville ; sans ville, le bien n'apparaît pas quand une ville est choisie
       (mais il reste visible tant qu'aucune ville n'est sélectionnée) ;
     - data-type   : villa, appartement, bureau, terrain, local ou entrepot.
     Rien n'est jamais deviné : une information absente n'est rattachée à aucun choix. */
  var filtres = Array.prototype.slice.call(document.querySelectorAll(".filter[data-filter]"));
  var filtresVille = Array.prototype.slice.call(document.querySelectorAll(".filter[data-ville-filter]"));
  var boutonsIntention = Array.prototype.slice.call(document.querySelectorAll(".intention[data-intention]"));
  var etatIntention = document.getElementById("intention-etat");
  var texteIntention = document.getElementById("intention-texte");
  var videBien = document.getElementById("aucun-bien");
  var videReset = document.getElementById("vide-reset");
  var videTextes = videBien ? videBien.querySelectorAll("p") : [];
  var filtreActif = { type: "tous", ville: "tous", intention: "", texte: "" }; /* intention : "", "vente" ou "location" */

  function normaliser(t) {
    return (t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim().replace(/[\s_]+/g, "-");
  }
  function operationDuBien(b) {
    var st = normaliser(b.getAttribute("data-statut"));
    if (/vend|vente/.test(st)) return "vente";
    if (/lou|locat/.test(st)) return "location";
    return "";
  }
  var LIBELLES = { vente: "À vendre", location: "À louer" };
  function libelleActif(groupe, attr) {
    var b = groupe.filter(function (x) { return x.classList.contains("is-active"); })[0];
    return b ? b.textContent.trim() : "";
  }

  /* Barre de recherche de l'accueil : reflète les filtres actifs (et inversement, voir plus bas) */
  var rechForm = document.getElementById("recherche-accueil");
  var rechOp = document.getElementById("rech-op"), rechVille = document.getElementById("rech-ville"), rechType = document.getElementById("rech-type");
  var rechTexte = document.getElementById("rech-texte"), rechReset = document.getElementById("rech-reset");
  function majRechercheAccueil() {
    if (!rechForm) return;
    rechOp.value = filtreActif.intention; rechVille.value = filtreActif.ville; rechType.value = filtreActif.type;
    if (document.activeElement !== rechTexte) rechTexte.value = filtreActif.texte;
    rechReset.hidden = !(filtreActif.intention || filtreActif.ville !== "tous" || filtreActif.type !== "tous" || filtreActif.texte);
  }
  /* Texte libre : tous les mots saisis doivent se retrouver dans la fiche du bien (titre, ville, adresse, référence, type…) */
  function simple(t) { return (t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  function texteDuBien(b) {
    if (b._texte) return b._texte;
    var attrs = ["data-ville", "data-adresse", "data-ref", "data-type", "data-statut", "data-prix"].map(function (k) { return b.getAttribute(k) || ""; }).join(" ");
    b._texte = simple(b.textContent + " " + attrs);
    return b._texte;
  }
  function correspondTexte(b) {
    var mots = simple(filtreActif.texte).split(/\s+/).filter(Boolean);
    if (!mots.length) return true;
    var t = texteDuBien(b);
    return mots.every(function (m) { return t.indexOf(m) !== -1; });
  }

  function appliquerFiltres() {
    var visibles = 0;
    biens.forEach(function (b) {
      var okType = filtreActif.type === "tous" || b.getAttribute("data-type") === filtreActif.type;
      var okOp = !filtreActif.intention || operationDuBien(b) === filtreActif.intention;
      var okVille = filtreActif.ville === "tous" || normaliser(b.getAttribute("data-ville")) === filtreActif.ville;
      b.hidden = !(okType && okOp && okVille && correspondTexte(b));
      if (!b.hidden) { b.classList.add("visible"); visibles++; }
    });
    boutonsIntention.forEach(function (x) {
      var actif = x.getAttribute("data-intention") === filtreActif.intention;
      x.classList.toggle("is-active", actif);
      x.setAttribute("aria-pressed", actif ? "true" : "false");
    });
    filtresVille.forEach(function (x) { x.classList.toggle("is-active", x.getAttribute("data-ville-filter") === filtreActif.ville); });
    filtres.forEach(function (x) { x.classList.toggle("is-active", x.getAttribute("data-filter") === filtreActif.type); });
    majRechercheAccueil();

    var criteres = [];
    if (filtreActif.intention) criteres.push(LIBELLES[filtreActif.intention]);
    if (filtreActif.ville !== "tous") criteres.push(libelleActif(filtresVille));
    if (filtreActif.type !== "tous") criteres.push(libelleActif(filtres));
    if (filtreActif.texte) criteres.push("« " + filtreActif.texte + " »");
    var actifs = criteres.length > 0;

    if (etatIntention) {
      etatIntention.hidden = !actifs;
      if (actifs && texteIntention) {
        texteIntention.textContent = "Filtre : " + criteres.join(" · ") + ".";
      }
    }
    if (videBien) {
      videBien.hidden = visibles > 0;
      if (visibles === 0 && videTextes.length) {
        videTextes[0].textContent = actifs
          ? "Aucun bien ne correspond aux critères sélectionnés (" + criteres.join(" · ") + ")."
          : "Aucun bien n'est présenté pour le moment.";
      }
      if (videReset) videReset.hidden = !actifs;
    }
  }
  function toutAfficher() {
    filtreActif.type = "tous"; filtreActif.ville = "tous"; filtreActif.intention = ""; filtreActif.texte = "";
    if (rechTexte) rechTexte.value = "";
    appliquerFiltres();
  }
  filtres.forEach(function (f) {
    f.addEventListener("click", function () { filtreActif.type = f.getAttribute("data-filter"); appliquerFiltres(); });
  });
  filtresVille.forEach(function (f) {
    f.addEventListener("click", function () { filtreActif.ville = f.getAttribute("data-ville-filter"); appliquerFiltres(); });
  });
  boutonsIntention.forEach(function (x) {
    x.addEventListener("click", function () {
      var choix = x.getAttribute("data-intention");
      /* Un second clic sur le bouton déjà actif retire le filtre ; l'autre bouton change directement de choix */
      filtreActif.intention = (filtreActif.intention === choix) ? "" : choix;
      appliquerFiltres();
    });
  });
  var resetIntention = document.getElementById("intention-reset");
  if (resetIntention) resetIntention.addEventListener("click", toutAfficher);
  if (videReset) videReset.addEventListener("click", toutAfficher);
  /* Cartes « Nos catégories de biens » : nombre de biens par catégorie + clic = filtre de Nos biens */
  var cartesCat = Array.prototype.slice.call(document.querySelectorAll(".cat-carte[data-cat]"));
  cartesCat.forEach(function (c) {
    var cat = c.getAttribute("data-cat");
    var n = biens.filter(function (b) { return b.getAttribute("data-type") === cat; }).length;
    var etiquette = c.querySelector(".cat-nb");
    if (etiquette) etiquette.textContent = n === 0 ? "Aucun bien" : n + (n > 1 ? " biens" : " bien");
    c.addEventListener("click", function () {
      filtreActif.type = cat; appliquerFiltres();
      var cible = document.getElementById("biens");
      if (cible) cible.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    });
  });

  if (rechForm) {
    rechForm.addEventListener("submit", function (e) {
      e.preventDefault();
      filtreActif.intention = rechOp.value; filtreActif.ville = rechVille.value; filtreActif.type = rechType.value;
      filtreActif.texte = rechTexte.value.trim();
      appliquerFiltres();
      var cible = document.getElementById("biens");
      if (cible) cible.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    });
    rechReset.addEventListener("click", toutAfficher);
  }
  appliquerFiltres();

  /* ---------- WhatsApp : numéro unique, lu dans <body data-whatsapp="…"> ---------- */
  function numeroWhatsApp() {
    var n = (document.body.getAttribute("data-whatsapp") || "").replace(/\D/g, "");
    var local = n.replace(/^242/, "");
    /* Numéro encore factice (que des zéros) ou trop court : considéré comme non renseigné */
    return (local.length >= 7 && !/^0+$/.test(local)) ? n : "";
  }

  var lienWaContact = document.getElementById("lien-whatsapp-contact");
  if (lienWaContact && numeroWhatsApp()) {
    lienWaContact.href = "https://wa.me/" + numeroWhatsApp();
    lienWaContact.removeAttribute("data-placeholder");
    var mention = lienWaContact.querySelector("small");
    if (mention) mention.remove();
  }

  /* ---------- Coordonnées pas encore renseignées ---------- */
  document.querySelectorAll("[data-placeholder]").forEach(function (lien) {
    lien.addEventListener("click", function (e) {
      if (!lien.hasAttribute("data-placeholder")) return;
      e.preventDefault();
      afficherMessage("Ajoutez d'abord " + lien.getAttribute("data-placeholder") + " de l'agence (voir le README).");
    });
  });

  /* ---------- Formulaires : validation + envoi via Formspree (utilisé par le formulaire général ET celui des annonces) ---------- */
  function messageErreur(reponse, donnees) {
    if (reponse.status === 429) return "Trop de tentatives en peu de temps. Merci de patienter une minute puis de réessayer.";
    if (reponse.status === 422 || reponse.status === 400) {
      var details = donnees && donnees.errors && donnees.errors.map(function (x) { return x.message; }).join(" ");
      return "Le message n'a pas pu être envoyé : " + (details || "merci de vérifier les informations saisies.");
    }
    return "Le message n'a pas pu être envoyé pour le moment. Merci de réessayer dans quelques instants ou de contacter l'agence par WhatsApp.";
  }

  function brancherFormulaire(form, options) {
    options = options || {};
    var statut = form.querySelector(".form-status");
    var succes = form.querySelector(".form-success");
    var autre = form.querySelector(".form-again");
    var bouton = form.querySelector("button[type=submit]");
    var libelle = bouton.textContent;
    var envoiEnCours = false;

    function message(texte, type) {
      statut.textContent = texte;
      statut.className = "form-status " + (type || "");
    }

    /* Remet le formulaire à zéro (affichage du formulaire, plus de confirmation ni d'erreur) */
    form.reinitialiserAffichage = function () {
      succes.hidden = true;
      form.classList.remove("is-sent");
      message("", "");
      form.querySelectorAll(".invalid").forEach(function (c) { c.classList.remove("invalid"); });
    };

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (envoiEnCours) return; /* empêche les envois multiples */
      message("", "");

      var erreurs = 0, premier = null;
      form.querySelectorAll("[required]").forEach(function (champ) {
        var vide = !champ.value.trim();
        var mauvaisEmail = champ.type === "email" && champ.value && !/^\S+@\S+\.\S+$/.test(champ.value.trim());
        var mauvaisTel = champ.type === "tel" && champ.value && champ.value.replace(/\D/g, "").length < 6;
        var invalide = vide || mauvaisEmail || mauvaisTel;
        champ.classList.toggle("invalid", invalide);
        champ.setAttribute("aria-invalid", invalide ? "true" : "false");
        if (invalide) { erreurs++; if (!premier) premier = champ; }
      });
      if (erreurs) {
        message("Merci de remplir correctement les champs obligatoires (*).", "err");
        premier.focus();
        return;
      }

      envoiEnCours = true;
      bouton.disabled = true;
      bouton.textContent = "Envoi en cours…";

      var donneesForm = new FormData(form);
      if (options.avantEnvoi) options.avantEnvoi(donneesForm);

      var cible = options.urlEnvoi ? (options.urlEnvoi() || form.action) : form.action;
      fetch(cible, { method: "POST", body: donneesForm, headers: { "Accept": "application/json" } })
        .then(function (reponse) {
          return reponse.json().catch(function () { return null; }).then(function (donnees) {
            if (reponse.ok) {
              form.reset();
              message("", "");
              form.classList.add("is-sent");
              succes.hidden = false;
              succes.focus();
              if (options.apresSucces) options.apresSucces();
            } else {
              message(messageErreur(reponse, donnees), "err");
            }
          });
        })
        .catch(function () {
          message("Connexion impossible : le message n'a pas été envoyé. Vérifiez votre connexion Internet puis réessayez.", "err");
        })
        .then(function () {
          envoiEnCours = false;
          bouton.disabled = false;
          bouton.textContent = libelle;
        });
    });

    form.querySelectorAll("input, textarea, select").forEach(function (champ) {
      var evt = champ.tagName === "SELECT" ? "change" : "input";
      champ.addEventListener(evt, function () {
        champ.classList.remove("invalid");
        champ.removeAttribute("aria-invalid");
      });
    });

    if (autre) {
      autre.addEventListener("click", function () {
        form.reinitialiserAffichage();
        var premierChamp = form.querySelector("input:not([type=hidden]):not(.hp):not([disabled])");
        if (premierChamp) premierChamp.focus();
      });
    }
  }

  /* ---------- Destinataire des demandes : une seule boîte, contact.victorimmobilier@gmail.com ----------
     Les formulaires partent vers le formulaire Formspree du HTML (action="…"). Il n'y a plus de boîtes
     « commercial » ni « direction ». */
  var ROUTAGE = { contact: "" };
  var BOITE_PAR_MOTIF = new Proxy({}, { get: function () { return "contact"; } });
  var ADRESSES = { contact: "contact.victorimmobilier@gmail.com" };

  function formaterDate(iso) {
    if (!iso) return iso;
    var jour = new Date(iso + "T12:00:00");
    return isNaN(jour) ? iso : jour.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }

  /* ---------- Formulaire de contact intelligent : champs affichés selon le motif ---------- */
  var MOTIFS = {
    acheter:      ["type_bien", "budget", "localisation", "criteres"],
    louer:        ["type_bien", "budget", "localisation", "criteres"],
    vendre:       ["type_bien", "localisation"],
    gestion:      ["type_bien", "localisation"],
    visite:       ["bien", "date_heure"],
    conseil:      [],
    construction: ["type_projet", "localisation", "budget"],
    investissement: ["budget", "localisation", "criteres"],
    recherche:    ["type_bien", "budget", "localisation", "criteres"],
    autre:        []
  };

  var formGeneral = document.getElementById("form-contact");
  var selectMotif = document.getElementById("objet");
  var zoneCond = document.getElementById("zone-conditionnelle");

  function cleMotif() {
    var opt = selectMotif && selectMotif.options[selectMotif.selectedIndex];
    return opt ? (opt.getAttribute("data-key") || "") : "";
  }

  function appliquerMotif() {
    if (!zoneCond) return;
    var actifs = MOTIFS[cleMotif()] || [];
    zoneCond.querySelectorAll("[data-champ]").forEach(function (bloc) {
      var visible = actifs.indexOf(bloc.getAttribute("data-champ")) !== -1;
      bloc.hidden = !visible;
      /* Un champ masqué est désactivé : il n'est donc ni validé ni envoyé */
      bloc.querySelectorAll("input, select, textarea").forEach(function (c) {
        c.disabled = !visible;
        if (!visible) c.value = "";
      });
    });
  }

  if (formGeneral && selectMotif) {
    /* Liste « Bien concerné » : construite à partir des fiches réellement présentes sur la page */
    var selectBien = document.getElementById("c-bien");
    if (selectBien) {
      var o0 = document.createElement("option"); o0.value = ""; o0.textContent = "Choisir…"; selectBien.appendChild(o0);
      biens.forEach(function (b) {
        var nom = b.querySelector("h3").textContent.trim();
        var ref = (b.getAttribute("data-ref") || "").trim();
        var o = document.createElement("option");
        o.value = nom + (ref ? " (réf. " + ref + ")" : "");
        o.textContent = nom + (ref ? " · réf. " + ref : "");
        selectBien.appendChild(o);
      });
      var oa = document.createElement("option"); oa.value = "Autre bien / pas encore choisi"; oa.textContent = "Autre bien / pas encore choisi"; selectBien.appendChild(oa);
    }
    var dateC = document.getElementById("c-date");
    if (dateC) dateC.min = dateDuJour();

    selectMotif.addEventListener("change", appliquerMotif);
    formGeneral.addEventListener("reset", function () { setTimeout(appliquerMotif, 0); });
    appliquerMotif();

    brancherFormulaire(formGeneral, {
      urlEnvoi: function () { return ROUTAGE[BOITE_PAR_MOTIF[cleMotif()]] || ""; },
      avantEnvoi: function (donnees) {
        var d = donnees.get("date_visite_souhaitee");
        if (d) donnees.set("date_visite_souhaitee", formaterDate(d));
        var boite = BOITE_PAR_MOTIF[cleMotif()];
        if (boite) donnees.set("boite_proposee", ADRESSES[boite]);
        var motif = donnees.get("objet");
        if (motif) donnees.set("_subject", "Site Victor Immobilier : " + motif);
      }
    });
  }

  /* Liens « Acheter / Louer / Vendre / Visite… » : ouvrent le formulaire avec le bon motif déjà choisi */
  document.querySelectorAll("a[data-motif]").forEach(function (lien) {
    lien.addEventListener("click", function () {
      if (!selectMotif) return;
      var cle = lien.getAttribute("data-motif");
      for (var i = 0; i < selectMotif.options.length; i++) {
        if (selectMotif.options[i].getAttribute("data-key") === cle) { selectMotif.selectedIndex = i; break; }
      }
      if (formGeneral && formGeneral.reinitialiserAffichage) formGeneral.reinitialiserAffichage();
      appliquerMotif();
      setTimeout(function () { try { selectMotif.focus({ preventScroll: true }); } catch (e) {} }, 600);
    });
  });

  /* Formulaire « Confier mon bien en gestion » */
  var formGestion = document.getElementById("form-gestion");
  if (formGestion) {
    brancherFormulaire(formGestion, {
      urlEnvoi: function () { return ROUTAGE.contact || ""; },
      avantEnvoi: function (donnees) { donnees.set("boite_proposee", ADRESSES.contact); }
    });
  }

  /* ---------- Contact lié à chaque annonce ---------- */
  var fenetre = document.getElementById("modal-bien");
  var formBien = document.getElementById("form-bien");
  var courant = null; /* annonce actuellement ouverte dans la fenêtre */

  function lienAnnonce(id) {
    /* Lien direct vers la fiche, utile à l'agence (uniquement quand le site est en ligne) */
    if (!/^https?:$/.test(location.protocol)) return "";
    return location.origin + location.pathname + "#" + id;
  }

  /* Lit les informations de l'annonce directement dans la fiche : rien n'est inventé ni recopié à la main */
  function infosBien(carte) {
    var badge = carte.querySelector(".badge");
    return {
      id: carte.id,
      nom: carte.querySelector("h3").textContent.trim(),
      categorie: badge ? badge.textContent.trim() : "",
      reference: (carte.getAttribute("data-ref") || "").trim(),
      statut: (carte.getAttribute("data-statut") || "").trim(),
      lien: lienAnnonce(carte.id)
    };
  }

  function urlWhatsApp(numero, bien) {
    var texte = "Bonjour, je suis intéressé(e) par votre annonce concernant « " + bien.nom + " ». " +
      "J'aimerais obtenir davantage d'informations et éventuellement organiser une visite.";
    if (bien.reference) texte += "\nRéférence : " + bien.reference;
    if (bien.lien) texte += "\nAnnonce : " + bien.lien;
    return "https://wa.me/" + numero + "?text=" + encodeURIComponent(texte);
  }

  function dateDuJour() {
    var d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }

  function ouvrirDemande(bien, mode) {
    var visite = mode === "visite";
    courant = { bien: bien, visite: visite };
    formBien.reinitialiserAffichage();

    var typeDemande = visite ? "Demande de visite" : "Demande d'informations";
    document.getElementById("modal-titre").textContent = visite ? "Organiser une visite" : "Demander des informations";
    document.getElementById("recap-nom").textContent = bien.nom;
    document.getElementById("recap-meta").textContent = [bien.categorie, bien.statut, bien.reference ? "Réf. " + bien.reference : ""]
      .filter(Boolean).join(" · ");

    /* Champs transmis à Formspree (vides = non envoyés) */
    var champs = {
      "b-type": typeDemande, "b-nom": bien.nom, "b-categorie": bien.categorie,
      "b-reference": bien.reference, "b-statut": bien.statut, "b-lien": bien.lien,
      "b-sujet": typeDemande + " : " + bien.nom + (bien.reference ? " (" + bien.reference + ")" : "")
    };
    Object.keys(champs).forEach(function (id) {
      var el = document.getElementById(id);
      el.value = champs[id];
      el.disabled = !champs[id];
    });

    /* Date et heure : seulement pour une visite */
    var blocVisite = document.getElementById("visit-fields");
    blocVisite.hidden = !visite;
    blocVisite.querySelectorAll("input").forEach(function (i) { i.disabled = !visite; i.required = visite; i.value = ""; });
    document.getElementById("b-date").min = dateDuJour();

    /* Message prêt à l'emploi, modifiable */
    document.getElementById("b-message").value = visite
      ? "Bonjour, je souhaite organiser une visite de « " + bien.nom + " ». Merci de me confirmer les possibilités."
      : "Bonjour, je suis intéressé(e) par « " + bien.nom + " ». J'aimerais obtenir davantage d'informations.";

    document.getElementById("b-succes").textContent = "Votre demande concernant « " + bien.nom + " » a bien été transmise. L'agence vous répondra dès que possible.";

    document.body.classList.add("modal-open");
    if (typeof fenetre.showModal === "function") fenetre.showModal(); else fenetre.setAttribute("open", "");
    document.getElementById("b-visiteur").focus();
  }

  if (fenetre && formBien) {
    brancherFormulaire(formBien, {
      avantEnvoi: function (donnees) {
        /* Date lisible pour l'agence : « samedi 14 novembre 2026 » */
        var d = donnees.get("date_visite_souhaitee");
        if (d) donnees.set("date_visite_souhaitee", formaterDate(d));
        donnees.set("boite_proposee", ADRESSES.contact);
      },
      urlEnvoi: function () { return ROUTAGE.contact || ""; }
    });

    fenetre.addEventListener("close", function () { document.body.classList.remove("modal-open"); });
    fenetre.addEventListener("click", function (e) {
      /* Clic sur le fond sombre ou sur un bouton « Fermer » */
      if (e.target === fenetre || (e.target.closest && e.target.closest("[data-close]"))) fenetre.close();
    });
  }

  document.querySelectorAll(".property").forEach(function (carte) {
    carte.querySelectorAll("[data-action]").forEach(function (bouton) {
      var action = bouton.getAttribute("data-action");

      if (action === "agrandir" || action === "localisation") return; /* gérés ailleurs (galerie / lien Maps) */
      if (action === "whatsapp") {
        /* Lien préparé dès le chargement, et recalculé au clic */
        if (numeroWhatsApp()) bouton.href = urlWhatsApp(numeroWhatsApp(), infosBien(carte));
        bouton.addEventListener("click", function (e) {
          var numero = numeroWhatsApp();
          if (!numero) {
            e.preventDefault();
            afficherMessage("Le numéro WhatsApp de l'agence n'est pas encore renseigné (voir le README).");
            return;
          }
          bouton.href = urlWhatsApp(numero, infosBien(carte));
        });
      } else {
        bouton.addEventListener("click", function () { ouvrirDemande(infosBien(carte), action); });
      }
    });
  });

  /* Carte de l'agence (section Contact).
     Priorité : 1) data-embed (lien « Intégrer une carte » de Google Maps) ; 2) data-lat + data-lng (position exacte) ;
     3) à défaut, aperçu PROVISOIRE établi à partir de l'adresse (data-requete, data-apercu="oui"), signalé comme tel ;
     le bouton « Voir l'agence sur Google Maps » est toujours présent. Pour retirer l'aperçu provisoire : data-apercu="non". */
  (function () {
    var bloc = document.getElementById("carte-agence");
    if (!bloc) return;
    var iframe = document.getElementById("map-iframe");
    var cadre = document.getElementById("map-frame");
    var lien = document.getElementById("map-link");
    var note = document.getElementById("map-note");
    var lat = parseFloat(bloc.getAttribute("data-lat"));
    var lng = parseFloat(bloc.getAttribute("data-lng"));
    var embed = (bloc.getAttribute("data-embed") || "").trim();
    var itineraire = (bloc.getAttribute("data-itineraire") || "").trim();
    var requete = (bloc.getAttribute("data-requete") || "").trim();
    var apercu = bloc.getAttribute("data-apercu") === "oui";
    var coordOk = isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
    var nom = bloc.getAttribute("data-nom") || "Victor Immobilier";
    var zoom = parseInt(bloc.getAttribute("data-zoom"), 10) || 18;
    var pos = coordOk ? lat + "," + lng : "";
    var exact = true;

    if (embed.indexOf("https://www.google.com/maps/embed") === 0) {
      iframe.src = embed;
    } else if (coordOk) {
      iframe.src = "https://www.google.com/maps?q=" + encodeURIComponent(pos + "(" + nom + ")") + "&z=" + zoom + "&output=embed";
    } else if (apercu && requete) {
      iframe.src = "https://www.google.com/maps?q=" + encodeURIComponent(requete) + "&z=" + zoom + "&output=embed";
      exact = false;
    } else {
      if (cadre) cadre.hidden = true; /* pas d'aperçu : seul le lien reste */
      exact = true;
    }
    if (note) note.hidden = exact;
    if (coordOk) lien.href = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(pos);
    else if (itineraire.indexOf("https://") === 0) lien.href = itineraire;
    /* sinon : on garde le lien de recherche déjà présent dans le HTML */
  })();

  /* ---------- Sections repliables : Notre approche, Nos services, À propos, Journal ----------
     Chaque section est indépendante : en ouvrir une n'ouvre ni ne ferme les autres. */
  var sectionsRepliables = Array.prototype.slice.call(document.querySelectorAll(".sect-acc"));
  function basculerSection(section, ouvrir) {
    var btn = section.querySelector(".sect-toggle");
    section.classList.toggle("is-open", ouvrir);
    if (btn) btn.setAttribute("aria-expanded", ouvrir ? "true" : "false");
    if (ouvrir) {
      /* Les blocs « reveal » cachés dans une section fermée ne se déclenchent pas tout seuls : on les affiche */
      section.querySelectorAll(".reveal").forEach(function (b) { b.classList.add("visible"); });
    }
  }
  sectionsRepliables.forEach(function (section) {
    var btn = section.querySelector(".sect-toggle");
    if (!btn) return;
    btn.addEventListener("click", function () {
      basculerSection(section, btn.getAttribute("aria-expanded") !== "true");
    });
  });
  /* Tout lien (menu compris) qui pointe vers une section repliable l'ouvre ; le rectangle s'allonge en s'animant. */
  function ouvrirDepuisLien(section) {
    if (!section.classList.contains("is-open")) basculerSection(section, true);
  }
  document.querySelectorAll('a[href^="#"]').forEach(function (lien) {
    var cible = document.getElementById((lien.getAttribute("href") || "").slice(1));
    if (cible && cible.classList.contains("sect-acc")) {
      lien.addEventListener("click", function () { ouvrirDepuisLien(cible); });
    }
  });
  /* Adresse avec #services, #apropos… (ouverture directe ou bouton Précédent) */
  function ouvrirDepuisAdresse() {
    var cible = location.hash ? document.getElementById(location.hash.slice(1)) : null;
    if (cible && cible.classList.contains("sect-acc")) {
      ouvrirDepuisLien(cible);
      setTimeout(function () { cible.scrollIntoView(); }, 120);
    }
  }
  window.addEventListener("hashchange", ouvrirDepuisAdresse);
  ouvrirDepuisAdresse();

  /* ---------- Accordéon des services (un seul ouvert à la fois) ---------- */
  var accBoutons = Array.prototype.slice.call(document.querySelectorAll(".acc-btn"));
  function basculerAcc(btn, ouvrir) {
    var item = btn.closest(".acc-item");
    btn.setAttribute("aria-expanded", ouvrir ? "true" : "false");
    if (item) item.classList.toggle("open", ouvrir);
    /* Effet « miroir » : le reste de la page se floute et le service ouvert fait un zoom */
    document.documentElement.classList.toggle("service-actif", !!document.querySelector(".acc-item.open"));
  }
  function fermerServices() { accBoutons.forEach(function (b) { basculerAcc(b, false); }); }
  var flouServices = document.getElementById("flou-services");
  if (flouServices) flouServices.addEventListener("click", fermerServices);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && document.querySelector(".acc-item.open")) fermerServices(); });
  accBoutons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var ouvrir = btn.getAttribute("aria-expanded") !== "true";
      accBoutons.forEach(function (b) { if (b !== btn) basculerAcc(b, false); });
      basculerAcc(btn, ouvrir);
      if (ouvrir && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setTimeout(function () { btn.closest(".acc-item").scrollIntoView({ block: "center", behavior: "smooth" }); }, 380);
      }
    });
  });
  /* Tout lien d'un service (ex. « Acheter un bien ») referme l'accordéon une fois la page défilée */
  document.querySelectorAll(".acc-lien").forEach(function (l) {
    l.addEventListener("click", function () { setTimeout(function () { accBoutons.forEach(function (b) { basculerAcc(b, false); }); }, 700); });
  });

  /* ---------- Galerie photos : agrandissement, zoom, navigation ----------
     Photos d'un bien : la photo de la fiche + celles listées dans data-photos="assets/images/a.jpg, assets/images/b.jpg". */
  var lb = document.getElementById("lightbox");
  if (lb) {
    var lbStage = document.getElementById("lb-stage");
    var lbImg = document.getElementById("lb-img");
    var lbLegende = document.getElementById("lb-legende");
    var lbCompteur = document.getElementById("lb-compteur");
    var lbNiveau = document.getElementById("lb-niveau");
    var photos = [], index = 0, zoom = 1, declencheur = null, largeurBase = 0;
    var ZOOM_MIN = 1, ZOOM_MAX = 4, ZOOM_PAS = 0.5;

    function majZoom() {
      lbNiveau.textContent = Math.round(zoom * 100) + " %";
      lbStage.classList.toggle("zoomed", zoom > 1);
      if (zoom > 1) {
        lbImg.style.width = Math.round(largeurBase * zoom) + "px";
        lbImg.style.height = "auto";
      } else {
        lbImg.style.width = ""; lbImg.style.height = "";
        lbStage.scrollLeft = 0; lbStage.scrollTop = 0;
      }
    }
    function changerZoom(nouveau) {
      nouveau = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, nouveau));
      if (nouveau === zoom) return;
      if (zoom === 1) {
        /* largeur réellement occupée par la photo ajustée à l'écran (et non celle de sa boîte) */
        var ratio = (lbImg.naturalWidth && lbImg.naturalHeight) ? lbImg.naturalWidth / lbImg.naturalHeight : 1.33;
        largeurBase = Math.min(lbStage.clientWidth - 24, (lbStage.clientHeight - 24) * ratio);
      }
      zoom = nouveau;
      majZoom();
    }
    function afficher(i) {
      if (!photos.length) return;
      index = (i + photos.length) % photos.length;
      zoom = 1; majZoom();
      lbImg.src = photos[index].src;
      lbImg.alt = photos[index].alt;
      lbLegende.textContent = photos[index].legende;
      lbCompteur.textContent = photos.length > 1 ? (index + 1) + " / " + photos.length : "";
      lb.querySelectorAll(".lb-nav").forEach(function (b) { b.hidden = photos.length < 2; });
      majVignettes();
    }
    function majVignettes() {
      var v = document.getElementById("lb-vignettes");
      if (!v) return;
      if (v.getAttribute("data-n") !== String(photos.length) || v.getAttribute("data-s") !== photos[0].src) {
        v.innerHTML = "";
        photos.forEach(function (ph, k) {
          var b = document.createElement("button"); b.type = "button"; b.className = "lb-vignette";
          b.setAttribute("aria-label", "Voir la photo " + (k + 1) + (k === 0 ? " (photo principale)" : ""));
          var im = document.createElement("img"); im.src = ph.src; im.alt = ""; b.appendChild(im);
          b.addEventListener("click", function () { afficher(k); });
          v.appendChild(b);
        });
        v.setAttribute("data-n", String(photos.length)); v.setAttribute("data-s", photos[0].src);
      }
      v.hidden = photos.length < 2;
      Array.prototype.forEach.call(v.children, function (b, k) {
        b.classList.toggle("is-actif", k === index);
        if (k === index && b.scrollIntoView) b.scrollIntoView({ block: "nearest", inline: "center" });
      });
    }
    function ouvrirGalerie(carte, bouton) {
      var nom = carte.querySelector("h3").textContent.trim();
      var img = carte.querySelector(".photo-open img");
      photos = [{ src: img.getAttribute("src"), alt: img.getAttribute("alt") || nom, legende: nom }];
      (carte.getAttribute("data-photos") || "").split(",").forEach(function (p) {
        p = p.trim();
        if (p && !photos.some(function (x) { return x.src === p; })) photos.push({ src: p, alt: nom + " : photo supplémentaire", legende: nom });
      });
      photos = photos.slice(0, 10); /* 10 photos au maximum : la photo principale + 9 autres */
      declencheur = bouton;
      afficher(0);
      document.body.classList.add("lb-open");
      if (typeof lb.showModal === "function") lb.showModal(); else lb.setAttribute("open", "");
    }
    function fermerGalerie() { if (lb.open) lb.close(); }

    document.querySelectorAll(".photo-open").forEach(function (b) {
      var c = b.closest(".property");
      var n = 1 + (c.getAttribute("data-photos") || "").split(",").filter(function (x) { return x.trim(); }).length;
      if (n > 1) {
        var badge = document.createElement("span"); badge.className = "photo-nb"; badge.setAttribute("aria-hidden", "true");
        badge.textContent = "📷 " + Math.min(n, 10); b.appendChild(badge);
        b.setAttribute("aria-label", b.getAttribute("aria-label") + " (" + Math.min(n, 10) + " photos)");
      }
      b.addEventListener("click", function () { ouvrirGalerie(b.closest(".property"), b); });
    });
    lb.addEventListener("close", function () {
      document.body.classList.remove("lb-open");
      zoom = 1; majZoom();
      if (declencheur) declencheur.focus();
    });
    lb.addEventListener("click", function (e) {
      var cmd = e.target.closest && e.target.closest("[data-lb]");
      var action = cmd && cmd.getAttribute("data-lb");
      if (action === "fermer") fermerGalerie();
      else if (action === "precedent") afficher(index - 1);
      else if (action === "suivant") afficher(index + 1);
      else if (action === "zoom-plus") changerZoom(zoom + ZOOM_PAS);
      else if (action === "zoom-moins") changerZoom(zoom - ZOOM_PAS);
      else if (action === "zoom-reset") changerZoom(1);
      else if (e.target === lbImg) { if (aBouge) { aBouge = false; return; } changerZoom(zoom > 1 ? 1 : 2); } /* clic sur la photo : zoom / retour */
      else if (e.target === lbStage || e.target === lb) { if (zoom === 1) fermerGalerie(); }
    });
    lb.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); afficher(index - 1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); afficher(index + 1); }
      else if (e.key === "+" || e.key === "=") changerZoom(zoom + ZOOM_PAS);
      else if (e.key === "-") changerZoom(zoom - ZOOM_PAS);
      else if (e.key === "0") changerZoom(1);
    });
    /* Balayage au doigt (photo non agrandie) + déplacement dans une photo agrandie */
    var depart = null, aBouge = false;
    lbStage.addEventListener("pointerdown", function (e) {
      depart = { x: e.clientX, y: e.clientY, sx: lbStage.scrollLeft, sy: lbStage.scrollTop, zoom: zoom, bouge: false };
    });
    lbStage.addEventListener("pointermove", function (e) {
      if (!depart || depart.zoom === 1) return;
      var dx = e.clientX - depart.x, dy = e.clientY - depart.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) depart.bouge = true;
      if (e.pointerType === "mouse") { lbStage.scrollLeft = depart.sx - dx; lbStage.scrollTop = depart.sy - dy; }
    });
    lbStage.addEventListener("pointerup", function (e) {
      if (!depart) return;
      var dx = e.clientX - depart.x, dy = e.clientY - depart.y;
      aBouge = depart.bouge; /* un glissement n'est pas un clic */
      if (depart.zoom === 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) afficher(index + (dx < 0 ? 1 : -1));
      depart = null;
    });
  }

  /* ---------- Bouton WhatsApp flottant + panneau personnalisé ---------- */
  var MESSAGE_WA = "Bonjour Victor Immobilier ! 👋 Je souhaite obtenir des informations concernant vos services immobiliers. Pourriez-vous m'accompagner dans ma démarche ?";
  var waFab = document.getElementById("wa-fab");
  var waPanel = document.getElementById("wa-panel");
  var waContinuer = document.getElementById("wa-continuer");
  var waFermer = document.getElementById("wa-fermer");
  var waWidget = document.getElementById("wa-widget");
  if (waFab && waPanel) {
    var numeroWa = numeroWhatsApp();
    if (numeroWa) {
      var lienWa = "https://wa.me/" + numeroWa + "?text=" + encodeURIComponent(MESSAGE_WA);
      if (waContinuer) waContinuer.href = lienWa;
      if (lienWaContact) lienWaContact.href = lienWa;
    } else if (waWidget) { waWidget.hidden = true; } /* numéro non renseigné : pas de bouton qui ne mène nulle part */

    function basculerWa(ouvrir) {
      waPanel.hidden = !ouvrir;
      waFab.setAttribute("aria-expanded", ouvrir ? "true" : "false");
    }
    waFab.addEventListener("click", function () { basculerWa(waPanel.hidden); });
    if (waFermer) waFermer.addEventListener("click", function () { basculerWa(false); waFab.focus(); });
    if (waContinuer) waContinuer.addEventListener("click", function () { setTimeout(function () { basculerWa(false); }, 200); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !waPanel.hidden) { basculerWa(false); waFab.focus(); } });
    document.addEventListener("click", function (e) {
      if (!waPanel.hidden && waWidget && !waWidget.contains(e.target)) basculerWa(false);
    });
  }

  /* ---------- Vidéo d'accueil (préparée) : s'active seulement si data-src est renseigné ---------- */
  (function () {
    var video = document.getElementById("hero-video");
    if (!video) return;
    var src = (video.getAttribute("data-src") || "").trim();
    if (!src) return;
    var reduit = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var econo = navigator.connection && navigator.connection.saveData;
    if (reduit || econo) return; /* on garde la photo */
    video.addEventListener("error", function () { video.hidden = true; });
    video.addEventListener("playing", function () { video.hidden = false; });
    video.src = src;
    video.preload = "auto";
    var essai = video.play();
    if (essai && essai.catch) essai.catch(function () { video.hidden = true; });
  })();

  /* ---------- Réseaux sociaux du pied de page ----------
     L'adresse officielle se renseigne dans data-url (index.html). Sans adresse valide, l'icône reste affichée mais n'a
     pas de lien (aucune fausse page). Un lien n'est accepté que s'il est en https et appartient au bon réseau. */
  var DOMAINES_RESEAUX = {
    youtube:  /(^|\.)(youtube\.com|youtu\.be)$/,
    tiktok:   /(^|\.)tiktok\.com$/,
    facebook: /(^|\.)(facebook\.com|fb\.com|fb\.me)$/
  };
  var NOMS_RESEAUX = { youtube: "YouTube", tiktok: "TikTok", facebook: "Facebook" };
  document.querySelectorAll(".social-btn").forEach(function (icone) {
    var reseau = icone.getAttribute("data-reseau");
    var brut = (icone.getAttribute("data-url") || "").trim();
    var valide = false, adresse = null;
    try {
      adresse = new URL(brut);
      valide = adresse.protocol === "https:" && DOMAINES_RESEAUX[reseau] && DOMAINES_RESEAUX[reseau].test(adresse.hostname);
    } catch (e) { valide = false; }
    if (valide) {
      icone.href = adresse.href; icone.target = "_blank"; icone.rel = "noopener noreferrer";
      icone.setAttribute("aria-label", NOMS_RESEAUX[reseau] + " de Victor Immobilier (s'ouvre dans un nouvel onglet)");
    } else {
      icone.removeAttribute("href"); icone.setAttribute("role", "img");
    }
  });

  /* ---------- Journal : deux parties (Vidéos / Posts), alimentées par js/journal-data.js ---------- */
  (function () {
    var D = window.JOURNAL_DATA || {};
    var gv = document.getElementById("journal-videos"), gp = document.getElementById("journal-posts");
    if (!gv || !gp) return;
    function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }
    function idYoutube(v) {
      var m = String(v || "").match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/) || String(v || "").match(/^([\w-]{11})$/);
      return m ? m[1] : "";
    }
    (D.videos || []).forEach(function (v) {
      var id = idYoutube(v.youtube); if (!id) return;
      var c = el("article", "video-carte"), cadre = el("div", "cadre"), f = document.createElement("iframe");
      f.src = "https://www.youtube-nocookie.com/embed/" + id; f.loading = "lazy"; f.title = v.titre || "Vidéo de l'agence";
      f.allow = "accelerometer; encrypted-media; gyroscope; picture-in-picture"; f.allowFullscreen = true;
      cadre.appendChild(f); c.appendChild(cadre);
      var corps = el("div", "corps"); if (v.titre) corps.appendChild(el("h3", "", v.titre)); if (v.description) corps.appendChild(el("p", "", v.description));
      c.appendChild(corps); gv.appendChild(c);
    });
    (D.posts || []).forEach(function (p) {
      var a = el("article", "journal-item");
      if (p.date) { var t = el("time"); t.setAttribute("datetime", p.date); var d = new Date(p.date + "T12:00:00"); t.textContent = isNaN(d) ? p.date : d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }); a.appendChild(t); }
      if (p.titre) a.appendChild(el("h3", "", p.titre));
      if (p.photos && p.photos.length) {
        var ph = el("div", "post-photos");
        p.photos.forEach(function (src) { var i = document.createElement("img"); i.src = src; i.alt = p.titre || "Photo de l'agence"; i.loading = "lazy"; ph.appendChild(i); });
        a.appendChild(ph);
      }
      if (p.texte) a.appendChild(el("p", "post-texte", p.texte));
      gp.appendChild(a);
    });
    document.getElementById("videos-vide").hidden = gv.children.length > 0;
    document.getElementById("posts-vide").hidden = gp.children.length > 0;
    var onglets = document.querySelectorAll(".journal-onglet");
    onglets.forEach(function (o) {
      o.addEventListener("click", function () {
        onglets.forEach(function (x) {
          var on = x === o;
          x.classList.toggle("is-actif", on); x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1;
          document.getElementById(x.getAttribute("aria-controls")).hidden = !on;
        });
      });
    });
  })();

  /* ---------- Formulaires de contact et de mise en gestion : l'arrière-plan se floute pendant la saisie (mobile / tablette) ---------- */
  (function () {
    var fond = document.getElementById("flou-fond");
    var forms = ["form-contact", "form-gestion"].map(function (id) { return document.getElementById(id); }).filter(Boolean);
    if (!fond || !forms.length) return;
    var racine = document.documentElement, mq = window.matchMedia("(max-width: 900px)"), minuteur;
    function desactiver() {
      racine.classList.remove("form-actif");
      forms.forEach(function (f) { f.classList.remove("est-actif"); });
    }
    forms.forEach(function (form) {
      form.addEventListener("focusin", function () {
        clearTimeout(minuteur);
        if (!mq.matches) return;
        forms.forEach(function (f) { f.classList.toggle("est-actif", f === form); });
        racine.classList.add("form-actif");
      });
      form.addEventListener("focusout", function () {
        minuteur = setTimeout(function () { if (!form.contains(document.activeElement)) desactiver(); }, 120);
      });
    });
    fond.addEventListener("click", function () {
      if (document.activeElement && forms.some(function (f) { return f.contains(document.activeElement); })) document.activeElement.blur();
      desactiver();
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") desactiver(); });
    mq.addEventListener && mq.addEventListener("change", desactiver);
  })();

  /* Lien direct vers une annonce (#bien-...) : on la met en évidence un instant */
  if (location.hash && /^#bien-/.test(location.hash)) {
    var cible = document.getElementById(location.hash.slice(1));
    if (cible) { cible.classList.add("visible"); }
  }
})();

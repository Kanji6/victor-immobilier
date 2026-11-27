/* =====================================================================
   ESPACE AGENCE : locataires, paiements, reçus automatiques
   Deux modes : réel (Supabase, si config.js est rempli) ou démonstration (navigateur seulement).
   ===================================================================== */
(function () {
  "use strict";
  var CFG = window.VI_CONFIG || {};
  var REEL = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY && window.supabase);
  var sb = REEL ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY) : null;

  var $ = function (id) { return document.getElementById(id); };
  var etat = { locataires: [], recus: [] };

  /* ---------- Utilitaires ---------- */
  function fcfa(n) { return n == null || n === "" ? "" : new Intl.NumberFormat("fr-FR").format(n).replace(/[  ]/g, " ") + " FCFA"; }
  function dateFr(iso) { var d = new Date((iso || "").slice(0, 10) + "T12:00:00"); return isNaN(d) ? iso : d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }); }
  function aujourdhui() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  var toastT;
  function toast(msg) { var t = $("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("show"); }, 5000); }
  function montrerErreur(id, msg) { var p = $(id); p.textContent = msg || ""; p.hidden = !msg; }
  function messageErreur(e) { return (e && e.message) ? e.message : "Une erreur est survenue. Réessayez."; }

  /* ---------- Couche données ---------- */
  var DEMO_KEY = "vi-demo-gestion";
  function demoLire() { try { return JSON.parse(localStorage.getItem(DEMO_KEY)) || { locataires: [], recus: [], seq: 0 }; } catch (e) { return { locataires: [], recus: [], seq: 0 }; } }
  function demoEcrire(d) { try { localStorage.setItem(DEMO_KEY, JSON.stringify(d)); } catch (e) {} }
  function uuid() { return (crypto.randomUUID ? crypto.randomUUID() : "id-" + Date.now() + "-" + Math.random().toString(16).slice(2)); }

  var data = {
    chargerLocataires: function () {
      if (!REEL) return Promise.resolve(demoLire().locataires.slice().sort(function (a, b) { return a.nom.localeCompare(b.nom); }));
      return sb.from("locataires").select("*").order("nom").then(function (r) { if (r.error) throw r.error; return r.data; });
    },
    chargerRecus: function () {
      if (!REEL) { var d = demoLire(); return Promise.resolve(d.recus.map(function (r) { r.locataires = d.locataires.filter(function (l) { return l.id === r.locataire_id; })[0] || {}; return r; }).reverse()); }
      return sb.from("recus").select("*, locataires(nom, telephone, email, bien)").order("created_at", { ascending: false }).limit(500)
        .then(function (r) { if (r.error) throw r.error; return r.data; });
    },
    ajouterLocataire: function (l) {
      if (!REEL) { var d = demoLire(); l.id = uuid(); l.created_at = new Date().toISOString(); d.locataires.push(l); demoEcrire(d); return Promise.resolve(l); }
      return sb.from("locataires").insert(l).select().single().then(function (r) { if (r.error) throw r.error; return r.data; });
    },
    ajouterRecu: function (rc) {
      if (!REEL) {
        var d = demoLire(); d.seq++;
        rc.id = uuid(); rc.token = uuid(); rc.created_at = new Date().toISOString();
        rc.numero = "VI-" + (rc.type === "paiement" ? "REC" : "ATT") + "-" + new Date().getFullYear() + "-" + ("000000" + d.seq).slice(-6);
        rc.envoi_email = "non_demande"; rc.envoi_whatsapp = "non_demande";
        d.recus.push(rc); demoEcrire(d); return Promise.resolve(rc);
      }
      return sb.from("recus").insert(rc).select().single().then(function (r) { if (r.error) throw r.error; return r.data; });
    },
    /* Envoi automatique : fonction serveur « envoyer-recu » (e-mail + WhatsApp) */
    envoyer: function (recu) {
      if (!REEL) {
        var d = demoLire(), l = d.locataires.filter(function (x) { return x.id === recu.locataire_id; })[0] || {};
        d.recus.forEach(function (r) { if (r.id === recu.id) { r.envoi_email = l.email ? "envoye" : "non_demande"; r.envoi_whatsapp = l.telephone ? "envoye" : "non_demande"; r.envoi_detail = "démonstration : rien n'a été réellement envoyé"; } });
        demoEcrire(d); return Promise.resolve({ demo: true });
      }
      return sb.functions.invoke("envoyer-recu", { body: { recu_id: recu.id } }).then(function (r) { if (r.error) throw r.error; return r.data; });
    }
  };

  /* ---------- Connexion ---------- */
  var REDIRECTION = location.origin + location.pathname; /* retour ici après Google / Microsoft / Apple et après le lien « mot de passe oublié » */
  var enRecuperation = /type=recovery/.test(location.hash) || /type=recovery/.test(location.search);

  function ecran(nom) {
    ["connexion", "oubli", "nouveau"].forEach(function (n) { $("ecran-" + n).hidden = n !== nom; });
  }
  function afficher(connecte) {
    $("vue-connexion").hidden = connecte;
    $("vue-app").hidden = !connecte;
    $("bandeau-demo").hidden = REEL;
    if (connecte) { $("p-date").value = aujourdhui(); rafraichir(); } else if (!enRecuperation) { ecran("connexion"); }
  }

  /* Seules les personnes autorisées par l'agence (table « agents ») entrent, même avec un compte Google, Microsoft ou Apple valide */
  function verifierAgent() {
    return sb.rpc("is_agent").then(function (r) {
      if (r.error || r.data !== true) {
        return sb.auth.signOut().then(function () {
          afficher(false);
          montrerErreur("erreur-connexion", "Ce compte n'est pas autorisé à accéder à l'espace agence. Contactez le responsable de l'agence.");
          return false;
        });
      }
      afficher(true); return true;
    });
  }

  $("form-connexion").addEventListener("submit", function (e) {
    e.preventDefault();
    montrerErreur("erreur-connexion", "");
    var mail = $("email").value.trim(), mdp = $("mdp").value;
    if (!mail || !mdp) return montrerErreur("erreur-connexion", "Saisissez votre e-mail et votre mot de passe.");
    if (!sb) return montrerErreur("erreur-connexion", "Mode démonstration : la connexion sera active après la configuration (voir le guide).");
    var btn = e.target.querySelector("button[type=submit]"); btn.disabled = true;
    sb.auth.signInWithPassword({ email: mail, password: mdp }).then(function (r) {
      if (r.error) return montrerErreur("erreur-connexion", "Adresse e-mail ou mot de passe incorrect.");
      $("mdp").value = ""; return verifierAgent();
    }).then(function () { btn.disabled = false; }, function () { btn.disabled = false; montrerErreur("erreur-connexion", "Connexion impossible. Vérifiez votre connexion Internet."); });
  });

  /* Google / Microsoft (Outlook) / Apple */
  document.querySelectorAll(".btn-social").forEach(function (b) {
    b.addEventListener("click", function () {
      montrerErreur("erreur-connexion", "");
      if (!sb) return montrerErreur("erreur-connexion", "Mode démonstration : cette option sera active après la configuration (voir le guide).");
      var f = b.getAttribute("data-fournisseur");
      b.disabled = true;
      sb.auth.signInWithOAuth({ provider: f, options: { redirectTo: REDIRECTION, scopes: f === "azure" ? "email" : undefined } }).then(function (r) {
        if (r.error) { b.disabled = false; montrerErreur("erreur-connexion", "Cette option n'est pas encore activée pour l'agence. Utilisez votre adresse e-mail."); }
      });
    });
  });

  /* Afficher / masquer le mot de passe */
  document.querySelectorAll(".voir-mdp").forEach(function (b) {
    b.addEventListener("click", function () {
      var champ = $(b.getAttribute("data-voir")), visible = champ.type === "text";
      champ.type = visible ? "password" : "text";
      b.textContent = visible ? "Afficher" : "Masquer";
      b.setAttribute("aria-label", visible ? "Afficher le mot de passe" : "Masquer le mot de passe");
    });
  });

  /* Mot de passe oublié */
  $("lien-oubli").addEventListener("click", function (e) {
    e.preventDefault(); montrerErreur("erreur-oubli", ""); $("info-oubli").hidden = true;
    $("oubli-email").value = $("email").value; ecran("oubli"); $("oubli-email").focus();
  });
  document.querySelectorAll("[data-retour-connexion]").forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); ecran("connexion"); }); });

  $("form-oubli").addEventListener("submit", function (e) {
    e.preventDefault();
    montrerErreur("erreur-oubli", ""); $("info-oubli").hidden = true;
    var mail = $("oubli-email").value.trim();
    if (!/^\S+@\S+\.\S+$/.test(mail)) return montrerErreur("erreur-oubli", "Saisissez une adresse e-mail valide.");
    if (!sb) return montrerErreur("erreur-oubli", "Mode démonstration : la réinitialisation sera active après la configuration (voir le guide).");
    var btn = e.target.querySelector("button[type=submit]"); btn.disabled = true;
    sb.auth.resetPasswordForEmail(mail, { redirectTo: REDIRECTION }).then(function (r) {
      if (r.error && r.error.status === 429) return montrerErreur("erreur-oubli", "Trop de demandes. Patientez quelques minutes puis réessayez.");
      /* Même message que le compte existe ou non (on ne révèle pas qui est inscrit) */
      $("info-oubli").textContent = "Si cette adresse correspond à un compte de l'agence, un e-mail avec le lien de réinitialisation vient d'être envoyé. Pensez à regarder dans les courriers indésirables.";
      $("info-oubli").hidden = false;
    }).then(function () { btn.disabled = false; }, function () { btn.disabled = false; montrerErreur("erreur-oubli", "Envoi impossible. Vérifiez votre connexion Internet."); });
  });

  /* Nouveau mot de passe (arrivée par le lien de l'e-mail) */
  $("form-nouveau").addEventListener("submit", function (e) {
    e.preventDefault();
    montrerErreur("erreur-nouveau", "");
    var m1 = $("nv-mdp").value, m2 = $("nv-mdp2").value;
    if (m1.length < 8) return montrerErreur("erreur-nouveau", "Le mot de passe doit contenir au moins 8 caractères.");
    if (m1 !== m2) return montrerErreur("erreur-nouveau", "Les deux mots de passe ne sont pas identiques.");
    var btn = e.target.querySelector("button[type=submit]"); btn.disabled = true;
    sb.auth.updateUser({ password: m1 }).then(function (r) {
      if (r.error) return montrerErreur("erreur-nouveau", "Impossible de changer le mot de passe : " + messageErreur(r.error) + " Redemandez un lien.");
      enRecuperation = false; history.replaceState(null, "", REDIRECTION);
      $("nv-mdp").value = ""; $("nv-mdp2").value = "";
      return verifierAgent().then(function (ok) { if (ok) toast("Mot de passe modifié."); });
    }).then(function () { btn.disabled = false; }, function () { btn.disabled = false; montrerErreur("erreur-nouveau", "Connexion impossible. Réessayez."); });
  });

  $("btn-deconnexion").addEventListener("click", function () {
    if (REEL) sb.auth.signOut().then(function () { afficher(false); }); else toast("Mode démonstration : pas de connexion à fermer.");
  });

  /* ---------- Navigation ---------- */
  function aller(vue) {
    ["accueil", "locataires", "paiements"].forEach(function (v) { $("v-" + v).hidden = v !== vue; });
    document.querySelectorAll(".onglet").forEach(function (b) { b.classList.toggle("actif", b.getAttribute("data-vue") === vue); });
    window.scrollTo(0, 0);
  }
  document.querySelectorAll(".onglet").forEach(function (b) { b.addEventListener("click", function () { aller(b.getAttribute("data-vue")); }); });
  document.querySelectorAll("[data-aller]").forEach(function (b) { b.addEventListener("click", function () { aller(b.getAttribute("data-aller")); }); });

  /* ---------- Affichage ---------- */
  function pastille(libelle, valeur) {
    var cls = valeur === "envoye" ? "pastille ok" : valeur === "echec" ? "pastille ko" : "pastille";
    var txt = valeur === "envoye" ? libelle + " envoyé" : valeur === "echec" ? libelle + " : échec" : libelle + " : non envoyé";
    return el("span", cls, txt);
  }

  function carteRecu(r) {
    var loc = r.locataires || {};
    var it = el("div", "item");
    var g = el("div");
    var titre = el("strong", null, loc.nom || "Locataire");
    g.appendChild(titre);
    g.appendChild(el("small", null, (r.type === "paiement" ? "Reçu " : "Attestation ") + r.numero + " · " + dateFr(r.date_operation) + (r.periode ? " · " + r.periode : "")));
    var pu = el("div");
    pu.appendChild(pastille("WhatsApp", r.envoi_whatsapp)); pu.appendChild(pastille("E-mail", r.envoi_email));
    g.appendChild(pu);
    if (r.envoi_detail) g.appendChild(el("small", null, r.envoi_detail));
    it.appendChild(g);
    var d = el("div", "item-actions");
    if (r.type === "paiement") d.appendChild(el("span", "montant", fcfa(r.montant)));
    var voir = el("a", "btn btn-clair btn-petit", "Voir le reçu"); voir.href = "recu.html?t=" + encodeURIComponent(r.token); voir.target = "_blank"; voir.rel = "noopener";
    d.appendChild(voir);
    var renv = el("button", "btn btn-clair btn-petit", "Renvoyer"); renv.type = "button";
    renv.addEventListener("click", function () {
      renv.disabled = true;
      data.envoyer(r).then(function () { toast("Reçu renvoyé."); return rafraichir(); }).catch(function (e) { toast("Envoi impossible : " + messageErreur(e)); }).then(function () { renv.disabled = false; });
    });
    d.appendChild(renv);
    it.appendChild(d);
    return it;
  }

  function remplir(conteneur, noeuds, vide) {
    conteneur.textContent = "";
    if (!noeuds.length) conteneur.appendChild(el("div", "vide", vide));
    noeuds.forEach(function (n) { conteneur.appendChild(n); });
  }
  function filtre(txt, champs) { txt = (txt || "").toLowerCase().trim(); return function (o) { return !txt || champs(o).join(" ").toLowerCase().indexOf(txt) !== -1; }; }

  function dessiner() {
    var debutMois = aujourdhui().slice(0, 7);
    var paiementsMois = etat.recus.filter(function (r) { return r.type === "paiement" && (r.date_operation || "").slice(0, 7) === debutMois; });
    $("st-mois").textContent = fcfa(paiementsMois.reduce(function (s, r) { return s + Number(r.montant || 0); }, 0)) || "0 FCFA";
    $("st-nb-paiements").textContent = paiementsMois.length;
    $("st-locataires").textContent = etat.locataires.length;
    remplir($("derniers-recus"), etat.recus.slice(0, 5).map(carteRecu), "Aucun reçu pour le moment.");

    var q = $("rech-recu").value;
    remplir($("liste-recus"), etat.recus.filter(filtre(q, function (r) { return [(r.locataires || {}).nom, r.numero]; })).map(carteRecu), "Aucun reçu trouvé.");

    var ql = $("rech-locataire").value;
    remplir($("liste-locataires"), etat.locataires.filter(filtre(ql, function (l) { return [l.nom, l.telephone, l.email, l.bien]; })).map(function (l) {
      var it = el("div", "item"), g = el("div");
      g.appendChild(el("strong", null, l.nom));
      g.appendChild(el("small", null, [l.bien, l.telephone, l.email].filter(Boolean).join(" · ") || "Aucune coordonnée"));
      it.appendChild(g);
      var d = el("div", "item-actions");
      if (l.loyer_mensuel) d.appendChild(el("span", "montant", fcfa(l.loyer_mensuel) + " / mois"));
      var b = el("button", "btn btn-petit", "Enregistrer un paiement"); b.type = "button";
      b.addEventListener("click", function () { aller("paiements"); $("p-locataire").value = l.id; if (l.loyer_mensuel) $("p-montant").value = l.loyer_mensuel; $("p-montant").focus(); });
      d.appendChild(b); it.appendChild(d); return it;
    }), "Aucun locataire enregistré.");

    var sel = $("p-locataire"), cur = sel.value;
    sel.textContent = "";
    var o0 = el("option", null, "Choisir un locataire…"); o0.value = ""; sel.appendChild(o0);
    etat.locataires.forEach(function (l) { var o = el("option", null, l.nom + (l.bien ? " · " + l.bien : "")); o.value = l.id; sel.appendChild(o); });
    sel.value = cur;
  }

  function rafraichir() {
    return Promise.all([data.chargerLocataires(), data.chargerRecus()]).then(function (r) { etat.locataires = r[0]; etat.recus = r[1]; dessiner(); })
      .catch(function (e) { toast("Chargement impossible : " + messageErreur(e)); });
  }
  $("rech-recu").addEventListener("input", dessiner);
  $("rech-locataire").addEventListener("input", dessiner);

  /* ---------- Envoi + retour d'information ---------- */
  function envoyerEtInformer(recu, nom) {
    return data.envoyer(recu).then(function (res) {
      toast(res && res.demo ? "Reçu " + recu.numero + " créé (démonstration : aucun message réel envoyé)." : "Reçu " + recu.numero + " envoyé à " + nom + ".");
    }).catch(function (e) {
      toast("Reçu " + recu.numero + " enregistré, mais l'envoi a échoué : " + messageErreur(e) + ". Utilisez « Renvoyer ».");
    }).then(rafraichir);
  }

  /* ---------- Formulaire : locataire ---------- */
  $("form-locataire").addEventListener("submit", function (e) {
    e.preventDefault();
    montrerErreur("err-locataire", "");
    var nom = $("l-nom").value.trim(), tel = $("l-tel").value.trim(), mail = $("l-email").value.trim();
    if (!nom) return montrerErreur("err-locataire", "Le nom du locataire est obligatoire.");
    if (mail && !/^\S+@\S+\.\S+$/.test(mail)) return montrerErreur("err-locataire", "L'adresse e-mail n'est pas valide.");
    if (tel && tel.replace(/\D/g, "").length < 8) return montrerErreur("err-locataire", "Le numéro de téléphone semble incomplet.");
    var btn = e.target.querySelector("button[type=submit]"); btn.disabled = true;
    var loc = { nom: nom, telephone: tel || null, email: mail || null, bien: $("l-bien").value.trim() || null, loyer_mensuel: $("l-loyer").value ? Number($("l-loyer").value) : null };
    var envoyer = $("l-attestation").checked && (tel || mail);
    data.ajouterLocataire(loc).then(function (l) {
      e.target.reset(); $("l-attestation").checked = true;
      if (!envoyer) { toast("Locataire enregistré."); return rafraichir(); }
      return data.ajouterRecu({ type: "enregistrement", locataire_id: l.id, date_operation: aujourdhui() }).then(function (rc) { return envoyerEtInformer(rc, nom); });
    }).catch(function (er) { montrerErreur("err-locataire", messageErreur(er)); }).then(function () { btn.disabled = false; });
  });

  /* ---------- Formulaire : paiement ---------- */
  $("form-paiement").addEventListener("submit", function (e) {
    e.preventDefault();
    montrerErreur("err-paiement", "");
    var locId = $("p-locataire").value, montant = Number($("p-montant").value);
    if (!locId) return montrerErreur("err-paiement", "Choisissez le locataire.");
    if (!(montant > 0)) return montrerErreur("err-paiement", "Saisissez un montant supérieur à 0.");
    if (!$("p-date").value) return montrerErreur("err-paiement", "Indiquez la date du paiement.");
    var loc = etat.locataires.filter(function (l) { return l.id === locId; })[0] || {};
    var btn = e.target.querySelector("button[type=submit]"); btn.disabled = true;
    data.ajouterRecu({
      type: "paiement", locataire_id: locId, montant: montant, mode_paiement: $("p-mode").value,
      periode: $("p-periode").value.trim() || null, date_operation: $("p-date").value, note: $("p-note").value.trim() || null
    }).then(function (rc) {
      e.target.reset(); $("p-date").value = aujourdhui();
      if (!loc.telephone && !loc.email) { toast("Paiement enregistré (reçu " + rc.numero + "). Ce locataire n'a ni téléphone ni e-mail : aucun envoi."); return rafraichir(); }
      return envoyerEtInformer(rc, loc.nom);
    }).catch(function (er) { montrerErreur("err-paiement", messageErreur(er)); }).then(function () { btn.disabled = false; });
  });

  /* ---------- Démarrage ---------- */
  if (REEL) {
    sb.auth.onAuthStateChange(function (evt) {
      if (evt === "PASSWORD_RECOVERY") { enRecuperation = true; $("vue-app").hidden = true; $("vue-connexion").hidden = false; ecran("nouveau"); }
    });
    if (enRecuperation) { $("vue-connexion").hidden = false; ecran("nouveau"); }
    else sb.auth.getSession().then(function (r) { if (r.data && r.data.session) verifierAgent(); else afficher(false); });
  } else if (/apercu=connexion/.test(location.search)) {
    afficher(false); /* aperçu de l'écran de connexion en mode démonstration */
  } else {
    afficher(true);
  }
})();

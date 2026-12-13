/* =====================================================================
   Téléphone : choix du pays (drapeau + indicatif), comme sur WhatsApp.
   - Tous les pays du monde (js/pays.js), avec un champ de recherche (nom du pays ou indicatif).
   - Le pays est proposé automatiquement d'après le fuseau horaire et la
     langue de l'appareil (aucune donnée envoyée, aucune autorisation demandée).
   - La personne peut toujours changer de pays dans la liste.
   - Utilisé par tous les formulaires : <select name="pays_indicatif"> (Contact, Gestion, fenêtre d'une annonce).
   ===================================================================== */
(function () {
  var FUSEAUX = {
    "Africa/Brazzaville": "CG", "Africa/Kinshasa": "CD", "Africa/Lubumbashi": "CD", "Africa/Libreville": "GA",
    "Africa/Douala": "CM", "Africa/Luanda": "AO", "Africa/Bangui": "CF", "Africa/Ndjamena": "TD",
    "Africa/Abidjan": "CI", "Africa/Dakar": "SN", "Africa/Casablanca": "MA", "Africa/Algiers": "DZ",
    "Africa/Tunis": "TN", "Europe/Paris": "FR", "Europe/Brussels": "BE", "Europe/Zurich": "CH",
    "Europe/Berlin": "DE", "Europe/London": "GB", "Europe/Madrid": "ES", "Europe/Rome": "IT",
    "Europe/Lisbon": "PT", "Asia/Shanghai": "CN", "Asia/Beirut": "LB", "Asia/Dubai": "AE",
    "America/Toronto": "CA", "America/Montreal": "CA", "America/Vancouver": "CA", "America/Edmonton": "CA",
    "America/Halifax": "CA", "America/Winnipeg": "CA", "America/New_York": "US", "America/Chicago": "US",
    "America/Denver": "US", "America/Los_Angeles": "US", "America/Phoenix": "US", "America/Anchorage": "US"
  };

  function paysDetecte() {
    try {
      var fuseau = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (FUSEAUX[fuseau]) return FUSEAUX[fuseau];
    } catch (e) {}
    var langues = navigator.languages || [navigator.language || ""];
    for (var i = 0; i < langues.length; i++) {
      var region = (langues[i].split("-")[1] || "").toUpperCase();
      if (region) return region;
    }
    return "";
  }

  var detecte = paysDetecte();

  var PAYS = window.PAYS || [];
  if (!PAYS.length) return;

  function drapeau(code) {
    return '<img class="drapeau" src="assets/flags/' + String(code).toLowerCase() + '.svg" alt="" width="30" height="20" loading="lazy" decoding="async" aria-hidden="true">';
  }
  /* Recherche sans tenir compte des accents ni des majuscules */
  function simple(t) { return String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[’']/g, "'"); }

  /* ---------- Sélecteur de pays : drapeau + indicatif, liste déroulante avec recherche ---------- */
  document.querySelectorAll('select[name="pays_indicatif"]').forEach(function (select) {
    /* Remplit le <select> avec tous les pays (il reste le champ envoyé avec le formulaire) */
    select.innerHTML = "";
    PAYS.forEach(function (p) {
      var o = document.createElement("option");
      o.value = p[2]; o.setAttribute("data-pays", p[0]); o.textContent = p[1] + " (" + p[2] + ")";
      select.appendChild(o);
    });
    var options = PAYS.map(function (p) { return { valeur: p[2], pays: p[0], nom: p[1], cle: simple(p[1]) }; });
    var parDefaut = 0;
    for (var d = 0; d < options.length; d++) if (options[d].pays === "CG") parDefaut = d;
    select.selectedIndex = parDefaut; select.options[parDefaut].defaultSelected = true;

    var boite = document.createElement("div");
    boite.className = "pays-choix";
    var bouton = document.createElement("button");
    bouton.type = "button"; bouton.className = "pays-affiche";
    bouton.setAttribute("aria-haspopup", "listbox"); bouton.setAttribute("aria-expanded", "false");
    var panneau = document.createElement("div");
    panneau.className = "pays-liste"; panneau.hidden = true;
    var champ = document.createElement("input");
    champ.type = "search"; champ.className = "pays-recherche"; champ.placeholder = "Rechercher un pays…";
    champ.setAttribute("aria-label", "Rechercher un pays"); champ.autocomplete = "off"; champ.spellcheck = false;
    var liste = document.createElement("ul");
    liste.className = "pays-items"; liste.setAttribute("role", "listbox"); liste.setAttribute("aria-label", "Choisir le pays");
    var vide = document.createElement("p");
    vide.className = "pays-vide"; vide.textContent = "Aucun pays trouvé"; vide.hidden = true;
    panneau.appendChild(champ); panneau.appendChild(liste); panneau.appendChild(vide);
    select.parentNode.insertBefore(boite, select);
    boite.appendChild(bouton); boite.appendChild(panneau); boite.appendChild(select);
    select.hidden = true; select.tabIndex = -1; select.setAttribute("aria-hidden", "true");

    var nbFrequents = window.PAYS_NB_FREQUENTS || 0;
    options.forEach(function (o, i) {
      var li = document.createElement("li");
      li.setAttribute("role", "option"); li.tabIndex = -1; li.dataset.i = i;
      if (nbFrequents && i === nbFrequents - 1) li.className = "pays-dernier-frequent";
      li.innerHTML = drapeau(o.pays) + '<span class="pays-nom"></span><span class="pays-ind"></span>';
      li.querySelector(".pays-nom").textContent = o.nom;
      li.querySelector(".pays-ind").textContent = o.valeur;
      liste.appendChild(li);
    });

    function visibles() { return Array.prototype.filter.call(liste.children, function (li) { return !li.hidden; }); }
    function filtrer() {
      var q = simple(champ.value.trim()), chiffres = q.replace(/[^\d]/g, "");
      var n = 0;
      Array.prototype.forEach.call(liste.children, function (li, i) {
        var o = options[i];
        var ok = !q || o.cle.indexOf(q) !== -1 || (chiffres && o.valeur.replace("+", "").indexOf(chiffres) === 0 && /^[+\d\s]+$/.test(q));
        li.hidden = !ok; if (ok) n++;
      });
      liste.classList.toggle("est-filtree", !!q);
      vide.hidden = n > 0;
    }
    function majAffichage() {
      var o = options[select.selectedIndex]; if (!o) return;
      bouton.innerHTML = drapeau(o.pays) + '<span class="pays-code"></span><span class="pays-fleche" aria-hidden="true"></span>';
      bouton.querySelector(".pays-code").textContent = o.valeur;
      bouton.setAttribute("aria-label", "Pays : " + o.nom + ", indicatif " + o.valeur + ". Changer de pays");
      Array.prototype.forEach.call(liste.children, function (li, i) { li.setAttribute("aria-selected", i === select.selectedIndex ? "true" : "false"); });
    }
    function ouvrir() {
      champ.value = ""; filtrer();
      panneau.hidden = false; bouton.setAttribute("aria-expanded", "true");
      var cur = liste.children[select.selectedIndex];
      if (cur) liste.scrollTop = Math.max(0, cur.offsetTop - liste.offsetTop - 60);
      champ.focus({ preventScroll: true });
    }
    function fermer(rendreFocus) {
      if (panneau.hidden) return;
      panneau.hidden = true; bouton.setAttribute("aria-expanded", "false"); if (rendreFocus) bouton.focus();
    }
    function choisir(i) {
      select.selectedIndex = i; majAffichage(); fermer(true);
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
    bouton.addEventListener("click", function () { panneau.hidden ? ouvrir() : fermer(); });
    champ.addEventListener("input", filtrer);
    liste.addEventListener("click", function (e) { var li = e.target.closest("li"); if (li) choisir(+li.dataset.i); });
    panneau.addEventListener("keydown", function (e) {
      var actif = document.activeElement, v = visibles(), pos = v.indexOf(actif);
      if (e.key === "ArrowDown") { e.preventDefault(); (v[pos + 1] || v[pos] || v[0] || champ).focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (pos <= 0) champ.focus(); else v[pos - 1].focus(); }
      else if (e.key === "Enter") {
        e.preventDefault();
        if (pos >= 0) choisir(+actif.dataset.i); else if (v[0]) choisir(+v[0].dataset.i);
      }
      else if (e.key === " " && pos >= 0) { e.preventDefault(); choisir(+actif.dataset.i); }
      else if (e.key === "Escape" || e.key === "Tab") { e.stopPropagation(); fermer(e.key === "Escape"); }
    });
    document.addEventListener("click", function (e) { if (!boite.contains(e.target)) fermer(); });

    /* Pays proposé automatiquement (modifiable) */
    if (detecte) {
      for (var i = 0; i < options.length; i++) {
        if (options[i].pays === detecte) {
          for (var k = 0; k < select.options.length; k++) select.options[k].defaultSelected = false;
          select.selectedIndex = i; select.options[i].defaultSelected = true;
          break;
        }
      }
    }
    majAffichage();
    select.addEventListener("change", majAffichage);
    if (select.form) select.form.addEventListener("reset", function () { setTimeout(majAffichage, 0); });
  });
})();

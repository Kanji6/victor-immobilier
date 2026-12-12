/* =====================================================================
   Téléphone : choix du pays (drapeau + indicatif), comme sur WhatsApp.
   - Le pays est proposé automatiquement d'après le fuseau horaire et la
     langue de l'appareil (aucune donnée envoyée, aucune autorisation demandée).
   - La personne peut toujours changer de pays dans la liste.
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

  /* ---------- Drapeaux dessinés (SVG) : s'affichent partout, y compris sous Windows ---------- */
  function etoile(cx, cy, R, fill, rot) {
    var r = R * 0.382, pts = [];
    for (var i = 0; i < 10; i++) {
      var a = Math.PI / 5 * i - Math.PI / 2 + (rot || 0), rr = i % 2 ? r : R;
      pts.push((cx + rr * Math.cos(a)).toFixed(2) + "," + (cy + rr * Math.sin(a)).toFixed(2));
    }
    return '<polygon fill="' + fill + '" points="' + pts.join(" ") + '"/>';
  }
  function rects(couleurs, vertical) {
    var n = couleurs.length, o = "";
    couleurs.forEach(function (c, i) {
      o += vertical ? '<rect x="' + (30 / n * i) + '" width="' + (30 / n + .2) + '" height="20" fill="' + c + '"/>'
                    : '<rect y="' + (20 / n * i) + '" width="30" height="' + (20 / n + .2) + '" fill="' + c + '"/>';
    });
    return o;
  }
  function croissant(cx, cy, R, couleur, fond, deplace) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="' + couleur + '"/><circle cx="' + (cx + deplace) + '" cy="' + cy + '" r="' + (R * .8) + '" fill="' + fond + '"/>';
  }
  var DRAPEAUX = {
    CG: '<rect width="30" height="20" fill="#fbde4a"/><polygon fill="#009543" points="0,0 20,0 0,20"/><polygon fill="#dc241f" points="30,0 30,20 10,20"/>',
    CD: '<rect width="30" height="20" fill="#007fff"/><path d="M-2 22 L32 -2" stroke="#f7d618" stroke-width="5.5"/><path d="M-2 22 L32 -2" stroke="#ce1021" stroke-width="3.2"/>' + etoile(6, 5.4, 3.4, "#f7d618"),
    GA: rects(["#009e60", "#fcd116", "#3a75c4"]),
    CM: rects(["#007a5e", "#ce1126", "#fcd116"], true) + etoile(15, 10, 3.6, "#fcd116"),
    AO: rects(["#cc092f", "#000"]) + '<circle cx="15" cy="10" r="4.2" fill="none" stroke="#ffcb00" stroke-width="1.4"/>' + etoile(15, 10, 2.2, "#ffcb00"),
    CF: rects(["#003082", "#fff", "#289728", "#ffce00"]) + '<rect x="12.5" width="5" height="20" fill="#d21034"/>' + etoile(4, 3, 2.2, "#ffce00"),
    TD: rects(["#002664", "#fecb00", "#c60c30"], true),
    CI: rects(["#f77f00", "#fff", "#009e60"], true),
    SN: rects(["#00853f", "#fdef42", "#e31b23"], true) + etoile(15, 10, 3.4, "#00853f"),
    MA: '<rect width="30" height="20" fill="#c1272d"/>' + etoile(15, 10.3, 5.6, "none").replace('fill="none"', 'fill="none" stroke="#006233" stroke-width="1"'),
    DZ: '<rect width="15" height="20" fill="#006233"/><rect x="15" width="15" height="20" fill="#fff"/>' + croissant(15.2, 10, 5.2, "#d21034", "#fff", 1.7) + etoile(17.6, 10, 2.6, "#d21034"),
    TN: '<rect width="30" height="20" fill="#e70013"/><circle cx="15" cy="10" r="6" fill="#fff"/>' + croissant(14.6, 10, 4, "#e70013", "#fff", 1.3) + etoile(15.8, 10, 1.9, "#e70013"),
    FR: rects(["#0055a4", "#fff", "#ef4135"], true),
    BE: rects(["#000", "#fae042", "#ed2939"], true),
    CH: '<rect width="30" height="20" fill="#d52b1e"/><rect x="13" y="4" width="4" height="12" fill="#fff"/><rect x="9" y="8" width="12" height="4" fill="#fff"/>',
    DE: rects(["#000", "#dd0000", "#ffce00"]),
    GB: '<rect width="30" height="20" fill="#012169"/><path d="M0 0 L30 20 M30 0 L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0 L30 20 M30 0 L0 20" stroke="#c8102e" stroke-width="1.6"/><path d="M15 0 V20 M0 10 H30" stroke="#fff" stroke-width="6.5"/><path d="M15 0 V20 M0 10 H30" stroke="#c8102e" stroke-width="3.6"/>',
    ES: '<rect width="30" height="20" fill="#aa151b"/><rect y="5" width="30" height="10" fill="#f1bf00"/>',
    IT: rects(["#009246", "#fff", "#ce2b37"], true),
    PT: '<rect width="30" height="20" fill="#ff0000"/><rect width="12" height="20" fill="#006600"/><circle cx="12" cy="10" r="3.8" fill="#ffe000"/><circle cx="12" cy="10" r="2.2" fill="#fff"/>',
    CA: '<rect width="30" height="20" fill="#fff"/><rect width="7.5" height="20" fill="#d52b1e"/><rect x="22.5" width="7.5" height="20" fill="#d52b1e"/><path fill="#d52b1e" d="M15 3.5l1.6 3.2 1.8-.7-.8 4 2.3-1.9.5 1.3 1.6-.4-.9 2.7 1.4.9-4 3.1.2 1.4-3.7-.4v2.6h-1.2v-2.6l-3.7.4.2-1.4-4-3.1 1.4-.9-.9-2.7 1.6.4.5-1.3 2.3 1.9-.8-4 1.8.7z"/>',
    US: (function () { var o = '<rect width="30" height="20" fill="#fff"/>', h = 20 / 13; for (var i = 0; i < 7; i++) o += '<rect y="' + (i * 2 * h).toFixed(2) + '" width="30" height="' + h.toFixed(2) + '" fill="#b22234"/>'; return o + '<rect width="13" height="10.8" fill="#3c3b6e"/>' + [2.5, 5.5, 8.5, 11].map(function (x) { return [2.4, 5.4, 8.4].map(function (y) { return '<circle cx="' + x + '" cy="' + y + '" r=".7" fill="#fff"/>'; }).join(""); }).join(""); })(),
    CN: '<rect width="30" height="20" fill="#de2910"/>' + etoile(5.5, 5.5, 3.2, "#ffde00") + etoile(11, 2.4, 1, "#ffde00") + etoile(13, 4.6, 1, "#ffde00") + etoile(13, 7.4, 1, "#ffde00") + etoile(11, 9.6, 1, "#ffde00"),
    LB: rects(["#ed1c24", "#fff", "#fff", "#ed1c24"]) .replace('height="5.2"', 'height="5.2"') + '<polygon fill="#00a651" points="15,5 18.6,12.4 16,12 17.4,14.6 15.8,14.4 15.8,15.8 14.2,15.8 14.2,14.4 12.6,14.6 14,12 11.4,12.4"/>',
    AE: '<rect width="30" height="20" fill="#fff"/><rect x="9" width="21" height="6.7" fill="#00732f"/><rect x="9" y="13.3" width="21" height="6.7" fill="#000"/><rect width="9" height="20" fill="#ff0000"/>'
  };
  function drapeau(code) {
    var d = DRAPEAUX[code] || '<rect width="30" height="20" fill="#cfd8d2"/>';
    return '<svg class="drapeau" viewBox="0 0 30 20" width="30" height="20" role="img" aria-hidden="true" focusable="false">' + d + '</svg>';
  }

  /* ---------- Sélecteur de pays : drapeau + indicatif, liste déroulante ---------- */
  document.querySelectorAll("#indicatif, #g-indicatif").forEach(function (select) {
    var options = Array.prototype.slice.call(select.options).map(function (o) {
      var texte = o.textContent.trim();
      var nom = texte.replace(/^\S+\s+/, "").replace(/\s*\(\+\d+\)\s*$/, "");
      return { valeur: o.value, pays: o.getAttribute("data-pays") || "", nom: nom };
    });
    var boite = document.createElement("div");
    boite.className = "pays-choix";
    var bouton = document.createElement("button");
    bouton.type = "button"; bouton.className = "pays-affiche";
    bouton.setAttribute("aria-haspopup", "listbox"); bouton.setAttribute("aria-expanded", "false");
    var liste = document.createElement("ul");
    liste.className = "pays-liste"; liste.setAttribute("role", "listbox"); liste.hidden = true;
    liste.setAttribute("aria-label", "Choisir le pays");
    select.parentNode.insertBefore(boite, select);
    boite.appendChild(bouton); boite.appendChild(liste); boite.appendChild(select);
    select.hidden = true; select.tabIndex = -1; select.setAttribute("aria-hidden", "true");

    options.forEach(function (o, i) {
      var li = document.createElement("li");
      li.setAttribute("role", "option"); li.tabIndex = -1; li.dataset.i = i;
      li.innerHTML = drapeau(o.pays) + '<span class="pays-nom"></span><span class="pays-ind"></span>';
      li.querySelector(".pays-nom").textContent = o.nom;
      li.querySelector(".pays-ind").textContent = o.valeur;
      liste.appendChild(li);
    });

    function majAffichage() {
      var o = options[select.selectedIndex]; if (!o) return;
      bouton.innerHTML = drapeau(o.pays) + '<span class="pays-code"></span><span class="pays-fleche" aria-hidden="true"></span>';
      bouton.querySelector(".pays-code").textContent = o.valeur;
      bouton.setAttribute("aria-label", "Pays : " + o.nom + ", indicatif " + o.valeur + ". Changer de pays");
      Array.prototype.forEach.call(liste.children, function (li, i) { li.setAttribute("aria-selected", i === select.selectedIndex ? "true" : "false"); });
    }
    function ouvrir() {
      liste.hidden = false; bouton.setAttribute("aria-expanded", "true");
      var cur = liste.children[select.selectedIndex]; if (cur) { cur.focus(); liste.scrollTop = cur.offsetTop - 60; }
    }
    function fermer(rendreFocus) {
      if (liste.hidden) return;
      liste.hidden = true; bouton.setAttribute("aria-expanded", "false"); if (rendreFocus) bouton.focus();
    }
    function choisir(i) {
      select.selectedIndex = i; majAffichage(); fermer(true);
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
    bouton.addEventListener("click", function () { liste.hidden ? ouvrir() : fermer(); });
    liste.addEventListener("click", function (e) { var li = e.target.closest("li"); if (li) choisir(+li.dataset.i); });
    liste.addEventListener("keydown", function (e) {
      var li = document.activeElement, i = +li.dataset.i;
      if (e.key === "ArrowDown") { e.preventDefault(); (liste.children[i + 1] || li).focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); (liste.children[i - 1] || li).focus(); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choisir(i); }
      else if (e.key === "Escape" || e.key === "Tab") { e.stopPropagation(); fermer(e.key === "Escape"); }
      else if (e.key.length === 1) {
        var l = e.key.toLowerCase();
        for (var k = 1; k <= options.length; k++) { var n = (i + k) % options.length; if (options[n].nom.toLowerCase().indexOf(l) === 0) { liste.children[n].focus(); break; } }
      }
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

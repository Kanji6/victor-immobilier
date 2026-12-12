/* =====================================================================
   JOURNAL : « J'aime » et « Partager » sous chaque post.
   - J'aime : le visiteur aime / n'aime plus. Son choix est retenu sur son appareil.
     Le compteur commun (visible par tous) s'active dès que Supabase est
     configuré dans gestion/config.js et que supabase/schema.sql a été exécuté.
   - Partager : Facebook, WhatsApp, LinkedIn, X, Telegram, Instagram, e-mail,
     copier le lien, et le menu de partage du téléphone (toutes les autres applis).
   ===================================================================== */
(function () {
  var D = window.JOURNAL_DATA || {}, posts = D.posts || [];
  var liste = document.getElementById("journal-posts");
  if (!liste || !posts.length) return;

  var CFG = window.VI_CONFIG || {};
  var URL_SB = (CFG.SUPABASE_URL || "").replace(/\/$/, ""), CLE = CFG.SUPABASE_ANON_KEY || "";
  var partage = !!(URL_SB && CLE);
  var CLE_LOCALE = "vi-journal-jaime";

  function lireAimes() { try { return JSON.parse(localStorage.getItem(CLE_LOCALE)) || {}; } catch (e) { return {}; } }
  function ecrireAimes(o) { try { localStorage.setItem(CLE_LOCALE, JSON.stringify(o)); } catch (e) {} }
  var aimes = lireAimes();

  function slug(t) {
    return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
  }
  function message(t) {
    var toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = t; toast.classList.add("show");
    clearTimeout(message.m); message.m = setTimeout(function () { toast.classList.remove("show"); }, 3500);
  }
  function api(chemin, options) {
    options = options || {};
    options.headers = { apikey: CLE, Authorization: "Bearer " + CLE, "Content-Type": "application/json" };
    return fetch(URL_SB + "/rest/v1/" + chemin, options).then(function (r) { if (!r.ok) throw r; return r.json(); });
  }

  var ICONES = {
    coeur: '<path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.5h2c.7-1.3 2.2-2.5 4.3-2.5 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/>',
    partager: '<path d="M18 16a3 3 0 0 0-2.4 1.2l-6.7-3.4a3 3 0 0 0 0-1.6l6.7-3.4A3 3 0 1 0 15 7l-6.7 3.4a3 3 0 1 0 0 3.2L15 17a3 3 0 1 0 3-1z"/>',
    facebook: '<path d="M14 8V6.3c0-.8.2-1.3 1.4-1.3H17V2h-2.6C11.3 2 10 3.7 10 6.2V8H8v3h2v11h4V11h2.7l.4-3z"/>',
    whatsapp: '<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.6 14.1c-.2.7-1.4 1.3-1.9 1.3-.5.1-1.1.1-1.8-.1a16 16 0 0 1-1.6-.6c-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.2-1.6-1.2-3s.8-2.2 1-2.5c.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.6 2.1 1.1 1 2.1 1.3 2.4 1.4.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/>',
    linkedin: '<path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zm7 0h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6.1V21h-4v-5.1c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4z"/>',
    x: '<path d="M17.8 2.5h3.2l-7 8 8.2 11h-6.4l-5-6.6-5.8 6.6H1.8l7.5-8.6L1.5 2.5H8l4.6 6.1zm-1.1 17.1h1.8L7.4 4.3H5.5z"/>',
    telegram: '<path d="M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.7.8l-4.8-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2l-11 6.9-4.7-1.5c-1-.3-1-1 .2-1.5L20.5 3c.9-.3 1.6.2 1.4 1.3z"/>',
    instagram: '<path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 8.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4zM17.3 5.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zM12 2c-2.7 0-3 0-4.1.1C4.3 2.2 2.2 4.3 2.1 7.9 2 9 2 9.3 2 12s0 3 .1 4.1c.1 3.6 2.2 5.7 5.8 5.8 1.1.1 1.4.1 4.1.1s3 0 4.1-.1c3.6-.1 5.7-2.2 5.8-5.8.1-1.1.1-1.4.1-4.1s0-3-.1-4.1c-.1-3.6-2.2-5.7-5.8-5.8C15 2 14.7 2 12 2zm0 1.8c2.7 0 3 0 4 .1 2.6.1 3.9 1.4 4 4 .1 1 .1 1.3.1 4s0 3-.1 4c-.1 2.6-1.4 3.9-4 4-1 .1-1.3.1-4 .1s-3 0-4-.1c-2.6-.1-3.9-1.4-4-4-.1-1-.1-1.3-.1-4s0-3 .1-4c.1-2.6 1.4-3.9 4-4 1-.1 1.3-.1 4-.1z"/>',
    email: '<path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5z"/>',
    lien: '<path d="M10.6 13.4a1 1 0 0 1 0-1.4l3.5-3.5a1 1 0 1 1 1.4 1.4L12 13.4a1 1 0 0 1-1.4 0zM8.5 19a4.5 4.5 0 0 1-3.2-7.7l2.1-2.1a1 1 0 1 1 1.4 1.4l-2.1 2.1a2.5 2.5 0 0 0 3.5 3.5l2.1-2.1a1 1 0 0 1 1.4 1.4l-2.1 2.1A4.5 4.5 0 0 1 8.5 19zm7.4-3.8a1 1 0 0 1-.7-1.7l2.1-2.1a2.5 2.5 0 1 0-3.5-3.5l-2.1 2.1a1 1 0 0 1-1.4-1.4l2.1-2.1a4.5 4.5 0 0 1 6.4 6.4l-2.1 2.1a1 1 0 0 1-.8.2z"/>',
    plus: '<path d="M6 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>'
  };
  function icone(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + ICONES[n].replace(/<path /g, '<path fill="currentColor" ') + "</svg>"; }

  var articles = liste.querySelectorAll(".journal-item");
  var compteurs = {};

  posts.forEach(function (p, i) {
    var a = articles[i]; if (!a) return;
    var id = slug(p.id || ((p.date || "") + "-" + (p.titre || "post-" + (i + 1))));
    a.id = "post-" + id;

    var titre = p.titre || "Actualité de Victor Immobilier";
    var lien = location.href.split("#")[0] + "#post-" + id;
    var texte = titre + " | Victor Immobilier";
    var u = encodeURIComponent(lien), t = encodeURIComponent(texte);

    var barre = document.createElement("div");
    barre.className = "post-actions";

    /* J'aime */
    var jaime = document.createElement("button");
    jaime.type = "button"; jaime.className = "post-jaime";
    jaime.innerHTML = icone("coeur") + '<span class="post-jaime-lib">J\'aime</span><span class="post-jaime-nb"></span>';
    var nb = jaime.querySelector(".post-jaime-nb");
    compteurs[id] = { nb: nb, total: 0 };
    function majJaime() {
      var on = !!aimes[id];
      jaime.classList.toggle("is-on", on);
      jaime.setAttribute("aria-pressed", on ? "true" : "false");
      nb.textContent = partage && compteurs[id].total > 0 ? compteurs[id].total : "";
      jaime.setAttribute("aria-label", "J'aime" + (partage ? " (" + compteurs[id].total + ")" : ""));
    }
    jaime.addEventListener("click", function () {
      var on = !aimes[id];
      if (on) aimes[id] = 1; else delete aimes[id];
      ecrireAimes(aimes);
      if (partage) compteurs[id].total = Math.max(0, compteurs[id].total + (on ? 1 : -1));
      majJaime();
      if (on) { jaime.classList.remove("pop"); void jaime.offsetWidth; jaime.classList.add("pop"); }
      if (partage) {
        api("rpc/like_post", { method: "POST", body: JSON.stringify({ p_id: id, p_delta: on ? 1 : -1 }) })
          .then(function (n) { compteurs[id].total = n; majJaime(); }).catch(function () {});
      }
    });
    majJaime();
    compteurs[id].maj = majJaime;

    /* Partager */
    var bouton = document.createElement("button");
    bouton.type = "button"; bouton.className = "post-partager";
    bouton.setAttribute("aria-expanded", "false");
    bouton.innerHTML = icone("partager") + "<span>Partager</span>";
    var menu = document.createElement("div");
    menu.className = "post-partage"; menu.hidden = true;
    menu.setAttribute("role", "group"); menu.setAttribute("aria-label", "Partager « " + titre + " »");

    var reseaux = [
      ["facebook", "Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + u],
      ["whatsapp", "WhatsApp", "https://wa.me/?text=" + t + "%20" + u],
      ["linkedin", "LinkedIn", "https://www.linkedin.com/sharing/share-offsite/?url=" + u],
      ["x", "X", "https://twitter.com/intent/tweet?text=" + t + "&url=" + u],
      ["telegram", "Telegram", "https://t.me/share/url?url=" + u + "&text=" + t],
      ["instagram", "Instagram", ""],
      ["email", "E-mail", "mailto:?subject=" + t + "&body=" + encodeURIComponent(texte + "\n\n" + lien)],
      ["lien", "Copier le lien", ""]
    ];
    if (navigator.share) reseaux.push(["plus", "Autres applis", ""]);

    function copier(apres) {
      var fini = function () { message(apres); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(lien).then(fini, function () { window.prompt("Copiez ce lien :", lien); });
      else window.prompt("Copiez ce lien :", lien);
    }

    reseaux.forEach(function (r) {
      var el;
      if (r[2]) {
        el = document.createElement("a");
        el.href = r[2];
        if (r[0] !== "email") { el.target = "_blank"; el.rel = "noopener noreferrer"; }
      } else {
        el = document.createElement("button"); el.type = "button";
      }
      el.className = "partage-item partage-" + r[0];
      el.innerHTML = '<span class="partage-ico">' + icone(r[0]) + "</span><span>" + r[1] + "</span>";
      if (r[0] === "lien") el.addEventListener("click", function () { copier("Lien copié : vous pouvez le coller où vous voulez."); });
      if (r[0] === "instagram") el.addEventListener("click", function () {
        if (navigator.share) navigator.share({ title: texte, url: lien }).catch(function () {});
        else copier("Lien copié : collez-le dans votre story ou votre message Instagram.");
      });
      if (r[0] === "plus") el.addEventListener("click", function () { navigator.share({ title: texte, text: texte, url: lien }).catch(function () {}); });
      menu.appendChild(el);
    });

    bouton.addEventListener("click", function () {
      var ouvrir = menu.hidden;
      document.querySelectorAll(".post-partage").forEach(function (m) { m.hidden = true; });
      document.querySelectorAll(".post-partager").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
      menu.hidden = !ouvrir; bouton.setAttribute("aria-expanded", ouvrir ? "true" : "false");
    });

    barre.appendChild(jaime); barre.appendChild(bouton);
    a.appendChild(barre); a.appendChild(menu);
  });

  /* Compteurs communs (si Supabase est configuré) */
  if (partage) {
    api("journal_likes?select=post_id,total").then(function (lignes) {
      lignes.forEach(function (l) { if (compteurs[l.post_id]) { compteurs[l.post_id].total = l.total; compteurs[l.post_id].maj(); } });
    }).catch(function () {});
  }

  /* Lien partagé (#post-...) : ouvrir le Journal, l'onglet Posts, puis la publication */
  function ouvrirPost() {
    if (!/^#post-/.test(location.hash)) return;
    var cible = document.getElementById(location.hash.slice(1)); if (!cible) return;
    var section = document.getElementById("journal");
    var toggle = section && section.querySelector(".sect-toggle");
    if (toggle && toggle.getAttribute("aria-expanded") !== "true") toggle.click();
    var onglet = document.getElementById("onglet-posts"); if (onglet) onglet.click();
    cible.classList.add("post-cible");
    setTimeout(function () { cible.scrollIntoView({ behavior: "smooth", block: "start" }); }, 250);
  }
  window.addEventListener("hashchange", ouvrirPost);
  ouvrirPost();
})();

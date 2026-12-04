/* Effet « focus » : quand on touche un formulaire ou qu'on déplie la description d'un service, l'élément
   monte et grossit légèrement, et tout le reste de la page devient flou. Un clic ailleurs (ou Échap, ou un
   second clic sur le service) remet tout en place. Aucun contenu n'est modifié : seules des classes CSS sont
   ajoutées puis retirées (.flou, .focus-cible, .fx-trans : voir css/revision.css). */
(function () {
  "use strict";
  var actif = null, minuteur = null;
  var IGNORES = /^(SCRIPT|STYLE|LINK|META|NOSCRIPT|HEAD|TEMPLATE)$/;

  function retirerClasses() {
    Array.prototype.forEach.call(document.querySelectorAll(".flou, .focus-cible"), function (e) {
      e.classList.remove("flou", "focus-cible");
    });
  }
  function desactiver() {
    if (!actif) return;
    actif = null;
    retirerClasses();                                   /* la transition ramène tout à la normale en douceur */
    clearTimeout(minuteur);
    minuteur = setTimeout(function () {
      Array.prototype.forEach.call(document.querySelectorAll(".fx-trans"), function (e) { e.classList.remove("fx-trans"); });
    }, 500);
  }
  function activer(cible) {
    if (!cible || actif === cible) return;
    clearTimeout(minuteur);
    retirerClasses();
    actif = cible;
    /* On remonte jusqu'à <html> : à chaque niveau, tout ce qui n'est pas sur le chemin de la cible devient flou. */
    var n = cible;
    while (n && n.parentElement) {
      var parent = n.parentElement;
      Array.prototype.forEach.call(parent.children, function (frere) {
        if (frere === n || IGNORES.test(frere.tagName)) return;
        frere.classList.add("fx-trans", "flou");
      });
      n = parent;
    }
    cible.classList.add("fx-trans", "focus-cible");
  }

  /* 1. Formulaires : dès qu'un champ reçoit le curseur */
  Array.prototype.forEach.call(document.querySelectorAll("form.contact-form"), function (form) {
    form.addEventListener("focusin", function () { activer(form); });
    form.addEventListener("focusout", function (e) {
      if (e.relatedTarget && !form.contains(e.relatedTarget)) desactiver();
    });
  });

  /* 2. Services : quand on déplie la description d'un service (un second clic la referme et remet tout normal) */
  Array.prototype.forEach.call(document.querySelectorAll("#accordeon-services .acc-btn"), function (btn) {
    btn.addEventListener("click", function () {
      setTimeout(function () {
        var item = btn.closest(".acc-item");
        if (!item) return;
        if (item.classList.contains("open")) activer(item);
        else if (actif === item) desactiver();
      }, 60);
    });
  });

  /* 3. Sortie : un clic ou un toucher en dehors, ou la touche Échap */
  document.addEventListener("pointerdown", function (e) {
    if (actif && !actif.contains(e.target)) desactiver();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") desactiver(); });
})();

(function () {
  var btns = document.querySelectorAll(".lang-btn");
  var blocks = document.querySelectorAll("[data-lang-content]");
  var inlines = document.querySelectorAll("[data-lang-inline]");
  function show(lang) {
    document.documentElement.setAttribute("lang", lang);
    btns.forEach(function (b) {
      var on = b.dataset.lang === lang;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    blocks.forEach(function (el) { el.classList.toggle("is-visible", el.dataset.langContent === lang); });
    inlines.forEach(function (el) { el.classList.toggle("is-visible-inline", el.dataset.langInline === lang); });
  }
  btns.forEach(function (b) {
    b.addEventListener("click", function () {
      show(b.dataset.lang);
      try { localStorage.setItem("lang", b.dataset.lang); } catch (e) {}
    });
  });
  var saved;
  try { saved = localStorage.getItem("lang"); } catch (e) {}
  show(saved === "en" ? "en" : "id");
})();

(function () {
  var t = document.getElementById("tema");
  if (!t) return;
  t.addEventListener("click", function () {
    var akar = document.documentElement;
    akar.dataset.tema = akar.dataset.tema === "malam" ? "siang" : "malam";
    try { localStorage.setItem("tema", akar.dataset.tema); } catch (e) {}
  });
})();

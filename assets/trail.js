/* trail.js: finding your way back.
   Every page loads this. When someone opens a breakdown, it remembers the page and the
   spot they left. "Back" on the breakdown takes them to that exact spot. */
var Trail = (function () {
  try { console.log("trail-js v2"); } catch (e) {}
  var DOWN = ["onset.html", "greenscreen.html", "overload.html", "storyboards.html", "duck.html", "method.html"];
  var NAMES = { "index.html": "Back to home", "reel.html": "Back to the reel", "images.html": "Back to images" };
  var file = function (path) { return path.split("/").pop() || "index.html"; };
  function get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } }
  function set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var here = file(location.pathname), from = get("pf-from"), nav = (performance.getEntriesByType && performance.getEntriesByType("navigation")[0]) || {};

  if (DOWN.indexOf(here) > -1) {
    /* on a breakdown: point Back at wherever they came from */
    document.querySelectorAll(".trail .back").forEach(function (a) {
      if (from && NAMES[from.page] && from.page !== "index.html") { a.textContent = NAMES[from.page]; a.href = from.page + (from.hash || ""); }
      a.addEventListener("click", function () { set("pf-back", !!(from && from.target === here)); });
    });
    var on = document.querySelector(".trail [aria-current]"), row = document.querySelector(".trail ul");
    if (on && row) row.scrollLeft = on.offsetLeft - row.offsetLeft - 12;
    return { returning: false };
  }

  /* on a normal page: remember the spot whenever a breakdown is opened */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]"); if (!a || a.target === "_blank") return;
    var to = file(a.pathname || ""); if (DOWN.indexOf(to) < 0) return;
    set("pf-from", { page: here, target: to, y: scrollY, w: innerWidth, hash: location.hash });
  }, true);

  var returning = !!(from && from.page === here && (get("pf-back") || nav.type === "back_forward"));
  set("pf-back", false);
  if (returning && Math.abs(from.w - innerWidth) < 60) {
    var t0 = Date.now(), stop = false;
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach(function (n) { addEventListener(n, function () { stop = true; }, { once: true, passive: true }); });
    (function go() {                                   /* wait for lists that load late */
      if (stop) return;
      if (Math.abs(scrollY - from.y) > 2) scrollTo({ top: from.y, behavior: "instant" });
      if (Date.now() - t0 < 1200) setTimeout(go, 80);
    })();
  }
  return { returning: returning };
})();

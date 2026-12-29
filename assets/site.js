/* site.js: shared by every page that loads site.css.

   PLACEHOLDERS
   Gray countdown frames on the site mark a picture or video that is still to be made.
   Upload the file it names and it appears by itself, no code changes.
   To hide every unfilled one before you send the link to anybody, change true to
   false on the next line. */
var SHOW_PLACEHOLDERS = true;

var SITE_VERSION = "portfolio-v57";
try { console.log("%c" + SITE_VERSION, "background:#fff;color:#000;font-weight:bold;padding:2px 6px"); } catch (e) {}

var Site = (function () {
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var each = function (sel, fn, root) { Array.prototype.forEach.call((root || document).querySelectorAll(sel), fn); };
  function el(tag, props, kids) {
    var n = document.createElement(tag);
    for (var k in props || {}) { if (k in n) n[k] = props[k]; else n.setAttribute(k, props[k]); }
    (kids || []).forEach(function (c) { n.append(c); });
    return n;
  }

  /* ---- links that leave the site open in a new tab ---- */
  function outbound(root) {
    each('a[href^="http"],a[href$=".pdf"]', function (a) {
      if (a.host === location.host && !/\.pdf$/.test(a.pathname)) return;
      a.target = "_blank"; a.rel = "noopener noreferrer";
    }, root);
  }

  /* ---- the wipe. <div class="wipe" data-l="Plate" data-r="Final"><img><img class="b"></div> ---- */
  function wipe(box) {
    var from = box.dataset.from || "50";
    box.append(el("i", { className: "bar" }), el("i", { className: "grip" }));
    if (box.dataset.l) box.append(el("span", { className: "tag l", textContent: box.dataset.l }), el("span", { className: "tag r", textContent: box.dataset.r }));
    var range = el("input", { type: "range", min: 0, max: 100, value: from });
    range.setAttribute("aria-label", "Compare " + box.dataset.l + " and " + box.dataset.r);
    box.append(range);
    var tags = box.querySelectorAll(".tag"), touched = false;
    function set(v) {
      v = Math.max(0, Math.min(100, v));
      box.style.setProperty("--x", v + "%"); range.value = v;
      if (tags[0]) { tags[0].style.opacity = v < 14 ? 0 : 1; tags[1].style.opacity = v > 86 ? 0 : 1; }
    }
    function move(e) {
      var r = box.getBoundingClientRect(); touched = true;
      set((e.clientX - r.left) / r.width * 100);
    }
    box.addEventListener("pointerdown", function (e) { if (e.target.closest("a,button")) return; box.setPointerCapture(e.pointerId); move(e); });
    box.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse" ? "hover" in box.dataset || e.buttons : box.hasPointerCapture(e.pointerId)) move(e); });
    range.addEventListener("input", function () { touched = true; set(+range.value); });
    set(+from);
    /* one sweep when it first comes into view, so it's clear that it moves */
    if ("sweep" in box.dataset && !still) {
      set(100);
      seen(box, function () {
        var t0 = null, to = +from;
        requestAnimationFrame(function step(t) {
          if (touched) return;
          t0 = t0 || t; var p = Math.min(1, Math.max(0, (t - t0 - 500) / 1900)), q = 1 - Math.pow(1 - p, 4);
          set(100 + (to - 100) * q);
          if (p < 1) requestAnimationFrame(step);
        });
      });
    }
  }
  function seen(node, fn) {
    if (!("IntersectionObserver" in window)) return fn();
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); fn(); } }, { threshold: 0.35 });
    io.observe(node);
  }

  /* ---- silent loops play only while they are on screen ---- */
  var loops = "IntersectionObserver" in window && new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) { var p = e.target.play(); if (p && p.catch) p.catch(function () {}); } else e.target.pause();
    });
  }, { threshold: 0.2 });
  function loop(v) { v.muted = true; if (still) { v.controls = true; return; } if (loops) loops.observe(v); else v.play(); }

  /* ---- placeholders ----
     <div class="slot" data-src="assets/x.jpg" data-alt="..."><b>title</b><span>what it needs</span></div>
     A video also takes data-poster. .jpg falls back to .webp and .png. */
  function slot(box) {
    var src = box.dataset.src, video = /\.mp4$/.test(src), tries = video ? [src] : [src, src.replace(/\.\w+$/, ".webp"), src.replace(/\.\w+$/, ".png")];
    if (SHOW_PLACEHOLDERS) box.append(el("code", { textContent: src }));
    else (box.closest("[data-slot-wrap]") || box).hidden = true;
    (function next() {
      var u = tries.shift(); if (!u) return;
      var m = el(video ? "video" : "img", { className: "filled" });
      m.style.cssText = box.style.cssText;
      m[video ? "onloadedmetadata" : "onload"] = function () {
        m.onloadedmetadata = m.onload = null;
        (box.closest("[data-slot-wrap]") || box).hidden = false; box.replaceWith(m);
      };
      m.onerror = next;
      if (video) { m.controls = true; m.playsInline = true; m.preload = "metadata"; if (box.dataset.poster) m.poster = box.dataset.poster; m.setAttribute("aria-label", box.dataset.alt || ""); }
      else m.alt = box.dataset.alt || "";
      m.src = u;
    })();
  }

  /* ---- plain text lists: assets/images/*.txt ---- */
  function text(path) { return fetch(path).then(function (r) { if (!r.ok) throw new Error(path); return r.text(); }); }
  function lines(t) { return t.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(function (s) { return s && s[0] !== "#"; }); }
  function boards() {
    return text("assets/images/boards.txt").then(function (t) {
      var out = [], cur = null;
      lines(t).forEach(function (s) {
        var m = s.match(/^==\s*(.+?)\s*==$/);
        if (m) return out.push(cur = { name: m[1], panels: [] });
        if (/^intro:/.test(s) || !cur) return;
        var p = s.split("|").map(function (x) { return x.trim(); });
        cur.panels.push({ src: "assets/images/" + p[0], num: p[1], say: p.slice(2).join(" | "), text: p[1] + "  " + p.slice(2).join(" | "), alt: "Storyboard " + p[1] + ", " + (p[2] || "") });
      });
      return out;
    });
  }

  /* ---- lightbox over a list of { src, text, alt } ---- */
  var lb, at = 0, list = [];
  function show(i) {
    at = (i + list.length) % list.length; var it = list[at], old = lb.querySelector("img,video"), vid = /\.mp4$/.test(it.src);
    var m = el(vid ? "video" : "img", vid ? { src: it.src, controls: true, loop: true, playsInline: true, autoplay: true } : { src: it.src, alt: it.alt || it.text || "" });
    if (old) old.replaceWith(m); else lb.prepend(m);
    lb.querySelector("p").textContent = it.text || "";
  }
  function open(items, i) {
    if (!lb) {
      lb = el("dialog", { className: "lb" }, [el("div", {}, [el("p"), el("span", { className: "btns" }, [
        el("button", { className: "btn", textContent: "Previous", onclick: function () { show(at - 1); } }),
        el("button", { className: "btn", textContent: "Next", onclick: function () { show(at + 1); } }),
        el("button", { className: "btn full", textContent: "Close", onclick: function () { lb.close(); } })])])]);
      lb.classList.add("dark");
      lb.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") show(at + 1); if (e.key === "ArrowLeft") show(at - 1); });
      lb.addEventListener("click", function (e) { if (e.target.tagName === "IMG") lb.close(); });
      lb.addEventListener("close", function () { var v = lb.querySelector("video"); if (v) v.pause(); });
      document.body.append(lb);
    }
    list = items; show(i); lb.showModal();
  }

  outbound(document);
  each(".wipe", wipe);
  each("video[data-loop]", loop);
  each(".slot[data-src]", slot);
  each("[data-email]", function (n) {
    var a = ["Dan.Oravasaari", "gmail.com"].join("@");
    n.append(el("a", { href: "mailto:" + a, textContent: a }));
  });
  return { el: el, each: each, still: still, seen: seen, loop: loop, text: text, lines: lines, boards: boards, open: open, outbound: outbound };
})();

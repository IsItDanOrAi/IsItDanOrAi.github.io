/* home.js: the opening cut, the layer stack, the relight and the storyboard pile */
try { console.log("home-js v7"); } catch (e) {}

/* ---------- the opening: the cut, its strip of color, and the name of each shot ---------- */
(function () {
  var v = document.getElementById("hero"), btn = document.getElementById("hero-pause"), list = document.getElementById("cues");
  var c = document.getElementById("strip"), ctx = c.getContext("2d"), now = document.getElementById("strip-now"), cues = [], notes = [], note = document.getElementById("hero-note"), stopped = Site.still;
  var len = function () { return isFinite(v.duration) && v.duration > 0 ? v.duration : 12; };

  var small = Site.el("canvas", { width: 16, height: 48 }), sx = small.getContext("2d"); sx.imageSmoothingQuality = ctx.imageSmoothingQuality = "high";
  /* the strip is a saved picture, hero-strip.jpg. If that file is gone, every frame that
     plays is squeezed to a line and painted in its place, so a new cut draws its own */
  var base = new Image(), live = false;
  base.onload = function () { ctx.drawImage(base, 0, 0, c.width, c.height); }; base.onerror = function () { live = true; };
  base.src = "assets/home/hero-strip.jpg";
  function mark() {
    var p = v.currentTime / len(); now.style.transform = "translateX(" + (p * c.clientWidth).toFixed(1) + "px)";
    if (live && !v.paused && v.readyState > 1) try {
      sx.drawImage(v, 0, 0, 16, 48);
      ctx.drawImage(small, 1, 0, 14, 48, Math.floor(p * c.width), 0, Math.ceil(c.width / len() / 20), c.height);
    } catch (e) {}
    var on = -1; cues.forEach(function (q, i) { if (q.at <= v.currentTime + 0.05) on = i; });
    Site.each("li", function (li, i) { li.classList.toggle("now", i === on); li.classList.toggle("off", !!li.dataset.solo && i !== on); }, list);
    var say = "", look = "", from = on > -1 ? cues[on].at : 0;
    notes.forEach(function (q) { if (q.at <= v.currentTime + 0.05) { say = q.say; look = q.at >= from ? q.focus : ""; } });
    if (note.textContent !== say) { note.textContent = say; note.hidden = !say; }
    v.style.objectPosition = (look || on > -1 && cues[on].focus || 50) + "% 30%"; /* where a narrow screen looks */
  }
  (function tick() { if (!v.paused) mark(); requestAnimationFrame(tick); })();
  c.addEventListener("click", function (e) { v.currentTime = (e.clientX - c.getBoundingClientRect().left) / c.clientWidth * len(); mark(); });

  Site.text("assets/home/hero.txt").then(function (t) {
    var all = Site.lines(t), plus = function (s) { return s.charAt(0) === "+"; };
    notes = all.filter(plus).map(function (s) { var p = s.slice(1).split("|"); return { at: +p[0], say: (p[1] || "").trim(), focus: (p[2] || "").trim() }; });
    cues = all.filter(function (s) { return !plus(s); }).map(function (s) { var p = s.split("|").map(function (x) { return x.trim(); }); return { at: +p[0], name: p[1], href: p[2] || "#breakdowns", focus: p[3] }; });
    function build() {
      list.replaceChildren.apply(list, cues.map(function (q) { return Site.el("li", {}, [Site.el("a", { href: q.href, textContent: q.name })]); })); mark(); fit();
    }
    build(); v.addEventListener("loadedmetadata", build);
  }).catch(function () {});

  /* names sit under their shots, never touching each other or the Pause button */
  function fit() {
    var li = [].slice.call(list.children); if (!li.length || li.length !== cues.length) return;
    var L, box = document.querySelector(".title-row").getBoundingClientRect(), end = btn.getBoundingClientRect().left - 6, gap = 20; L = box.left;
    var w = li.map(function (e) { return e.offsetWidth; }), x = [], room = true, i;
    for (i = li.length - 1; i >= 0; i--) { x[i] = Math.min(Math.max(L, cues[i].at / len() * c.clientWidth), end - w[i]); end = x[i] - gap; }
    if (x[0] < L - 1) room = false;                       /* too narrow for all of them: show only the current one */
    li.forEach(function (e, i) { e.style.transform = "translateX(" + (room ? x[i] : L) + "px)"; e.dataset.solo = room ? "" : "1"; });
    mark();
  }
  addEventListener("resize", fit); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);

  function sync() { btn.textContent = v.paused ? "Play" : "Pause"; }
  v.addEventListener("play", sync); v.addEventListener("pause", sync); v.addEventListener("seeked", mark);
  btn.addEventListener("click", function () { stopped = !v.paused; if (v.paused) v.play(); else v.pause(); });
  if (Site.still) { v.removeAttribute("autoplay"); v.pause(); }
  /* rest while it's off screen */
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) {
    if (!es[0].isIntersecting) v.pause(); else if (!stopped) { var p = v.play(); if (p && p.catch) p.catch(sync); }
  }, { threshold: 0.05 }).observe(v);
  /* the menu floats over the opening, then turns solid */
  function past() { document.body.classList.toggle("past", document.querySelector(".title h1").getBoundingClientRect().top < 70); }
  addEventListener("scroll", past, { passive: true }); past();
})();

/* ---------- On-Set Studio: the list plays each clip in turn; pick one to jump to it ---------- */
(function () {
  var v = document.getElementById("oss-video"), list = document.getElementById("oss-list"), say = document.getElementById("oss-say"), b = [].slice.call(list.children), at = 0, seen = false;
  function go(n, play) {
    b[at].style.setProperty("--p", 0); b[at].setAttribute("aria-pressed", "false"); at = n; b[at].setAttribute("aria-pressed", "true");
    say.textContent = b[at].dataset.say; v.poster = "assets/onset/" + b[at].dataset.clip + ".jpg"; v.src = "assets/onset/" + b[at].dataset.clip + ".mp4";
    if (play) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  }
  list.addEventListener("click", function (e) { var t = e.target.closest("button"); if (t) go(b.indexOf(t), true); });
  v.addEventListener("ended", function () { if (!Site.still) go((at + 1) % b.length, seen); });
  (function bar() { if (seen && v.duration) b[at].style.setProperty("--p", (v.currentTime / v.duration).toFixed(3)); requestAnimationFrame(bar); })();
  if (Site.still) { v.controls = true; return; }
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) {
    seen = es[0].isIntersecting; if (seen) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
  }, { threshold: 0.25 }).observe(v);
})();

/* ---------- one shot, taken apart: it opens by itself once it's in view, no scrolling needed ---------- */
(function () {
  var stack = document.getElementById("stack"), box = document.getElementById("layers"), all = box.querySelector("[data-layer=all]");
  var picked = null, open = false;
  function draw() {
    stack.style.setProperty("--p", open ? 1 : 0);
    if (picked) stack.dataset.on = picked; else delete stack.dataset.on;
    all.textContent = open ? "Put it back together" : "Take it apart";
    Site.each(".layer", function (l) { l.classList.toggle("is", l.dataset.layer === picked); }, stack);
    Site.each("button:not([data-layer=all])", function (b) { var on = b.dataset.layer === picked; b.parentNode.classList.toggle("on", on); b.setAttribute("aria-expanded", on); }, box);
  }
  box.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b === all) { open = !open; picked = null; } else { open = true; picked = picked === b.dataset.layer ? null : b.dataset.layer; }
    draw();
  });
  draw();
  if (Site.still || Trail.returning || !("IntersectionObserver" in window)) { open = true; draw(); return; }
  var io = new IntersectionObserver(function (es) {
    if (!es[0].isIntersecting) return; io.disconnect();
    setTimeout(function () { open = true; draw(); }, 650);      /* a beat on the finished frame first */
  }, { threshold: 0.6 });
  io.observe(stack.parentNode);
})();

/* ---------- relight: a filmed close-up with its light taken out, lit again in the browser ----------
   relight-shot.jpg     his own skin, cloth and wall with the filmed light divided out
   relight-normals.jpg  which way every pixel faces: red is x, green is y, blue is the actor's matte */
(function () {
  var c = document.getElementById("light"), gl = c.getContext("webgl", { antialias: false, alpha: false }), W = 1600, H = 844;
  if (!gl) { c.replaceWith(Site.el("img", { src: "assets/overload/poster_closeups.jpg", alt: "The close-up from Overload, before and after", className: "filled" })); return; }
  var FS = "precision highp float;uniform sampler2D shot,nrm;uniform vec2 L;uniform vec3 col;uniform float raw;varying vec2 v;\n" +
    "float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\n" +
    "void main(){vec2 uv=vec2(v.x,1.-v.y);vec3 A=pow(texture2D(shot,uv).rgb,vec3(2.2))/3.,t=texture2D(nrm,uv).rgb;float man=t.b;\n" +
    "vec2 xy=t.rg*2.-1.;vec3 Nm=normalize(vec3(xy,sqrt(max(1.-dot(xy,xy),.02))));vec3 N=normalize(mix(vec3(0.,0.,1.),Nm,man));\n" +
    /* the wall stands behind him, so the light reaches it later and softer */
    "vec3 P=vec3(v.x*1.896,v.y,mix(-.55,0.,man)),D=vec3(L.x*1.896,L.y,.34)-P;float r=length(D);D/=r;\n" +
    "float d=max((dot(N,D)+.1)/1.1,0.),a=1./(.075+4.6*r*r);vec3 Hv=normalize(D+vec3(0.,0.,1.));\n" +
    "float skin=smoothstep(.012,.05,A.r-A.b);float sp=pow(max(dot(N,Hv),0.),30.)*(.02+.05*skin)*man;\n" +
    "vec3 o=A*col*d*a+col*sp*a+A*vec3(.03,.045,.08)*(N.z*.5+.5);\n" +
    "float g=length(vec2(v.x*1.896,v.y)-vec2(L.x*1.896,L.y));o+=col*(.0011/(.004+g*g*2.2));o+=vec3(1.)*smoothstep(.011,.003,g);\n" +
    "o=1.-exp(-o*3.1);o=pow(o,vec3(1./2.2));o=o*o*(3.-2.*o)*.45+o*.55;o+=(hash(floor(gl_FragCoord.xy))-.5)*.035;\n" +
    "vec3 show=mix(vec3(.5,.5,1.)*.18,Nm*.5+.5,man);gl_FragColor=vec4(mix(o,show,raw),1.);}";
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  var pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}"));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(pr, 0, "p"); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  var U = function (n) { return gl.getUniformLocation(pr, n); }, uL = U("L"), uC = U("col"), uR = U("raw");
  gl.uniform1i(U("shot"), 0); gl.uniform1i(U("nrm"), 1);
  var L = [0.6, 0.42], col = [0.35, 0.62, 1.7], raw = 0, loaded = 0, onscreen = false, touched = false, queued = false;
  function paint() { queued = false; if (loaded < 2) return; gl.uniform2f(uL, L[0], L[1]); gl.uniform3f(uC, col[0], col[1], col[2]); gl.uniform1f(uR, raw); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  function ask() { if (!queued) { queued = true; requestAnimationFrame(paint); } }
  ["assets/home/relight-shot.jpg", "assets/home/relight-normals.jpg"].forEach(function (src, i) {
    var img = new Image();
    img.onload = function () {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (w) { gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); });
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); loaded++; ask();
    };
    img.src = src;
  });
  /* map the pointer back through object-fit: cover */
  c.addEventListener("pointermove", function (e) {
    var r = c.getBoundingClientRect(), s = Math.max(r.width / W, r.height / H), pos = getComputedStyle(c).objectPosition.split(" ").map(parseFloat);
    var ox = (r.width - W * s) * pos[0] / 100, oy = (r.height - H * s) * pos[1] / 100;
    touched = true; L = [(e.clientX - r.left - ox) / (W * s), 1 - (e.clientY - r.top - oy) / (H * s)]; ask();
  });
  /* until someone takes over, the light drifts so it's clear this is live */
  function drift(t) { if (touched || !onscreen) return; L = [0.60 + 0.15 * Math.cos(t / 1600), 0.50 + 0.24 * Math.sin(t / 1600)]; paint(); requestAnimationFrame(drift); }
  if (!Site.still && "IntersectionObserver" in window) new IntersectionObserver(function (es) {
    var was = onscreen; onscreen = es[0].isIntersecting; if (onscreen && !was) requestAnimationFrame(drift);
  }, { threshold: 0.2 }).observe(c);
  document.getElementById("swatches").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if ("raw" in b.dataset) { raw = raw ? 0 : 1; b.setAttribute("aria-pressed", !!raw); b.textContent = raw ? "Show the shot" : "Show the layer"; }
    else { col = b.dataset.col.split(",").map(Number); raw = 0; Site.each("button", function (x) { x.setAttribute("aria-pressed", x === b); if ("raw" in x.dataset) x.textContent = "Show the layer"; }, this); }
    ask();
  });
})();

/* ---------- storyboards: one scene lies on top of the pile; the button puts it back and pulls out the next ---------- */
(function () {
  var row = document.getElementById("deal"), home = document.getElementById("storyboards"), pull = document.getElementById("pull"), scenes, at = -1, turn = 0;
  var still = Site.still || !row.animate;
  /* the same small mess every visit */
  function mess(i, by) { var v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return ((v - Math.floor(v)) * 2 - 1) * by; }
  /* somewhere in the pile: smaller, darker and thrown at an angle */
  function lost(i) { var w = Math.min(home.clientWidth * 0.3, 420); return { transform: "translate(" + mess(i, w) + "px," + mess(i + 31, 190) + "px) rotate(" + mess(i + 63, 34) + "deg) scale(.55)", filter: "brightness(.45)", opacity: 1 }; }
  function back() {
    var o = home.getBoundingClientRect();
    Site.each(".print", function (c, i) {
      var b = c.parentNode.getBoundingClientRect(), f = c.cloneNode(true); f.className = "print flyer"; f.setAttribute("aria-hidden", "true");
      f.style.left = (b.left - o.left) + "px"; f.style.top = (b.top - o.top) + "px"; f.style.width = b.width + "px"; home.append(f);
      var end = lost(i + at * 6 + 200), gone = Object.assign({}, end, { opacity: 0 }); end.offset = 0.75;
      f.animate([{ transform: "rotate(" + mess(i + at * 9, 0.8) + "deg)", filter: "brightness(1)", opacity: 1 }, end, gone], { duration: 700, delay: i * 30, easing: "cubic-bezier(.4,0,.5,1)", fill: "both" }).onfinish = function () { f.remove(); };
    }, row);
  }
  function out(wait) {
    if (still) return;
    var me = ++turn, cards = row.querySelectorAll(".print"), last; row.classList.add("moving");
    cards.forEach(function (c, i) {
      var from = lost(i + at * 6 + 90), dark = Object.assign({}, from, { opacity: 0 }); from.offset = 0.12;
      last = c.animate([dark, from, { transform: "rotate(" + mess(i + at * 9, 0.8) + "deg)", filter: "brightness(1)", opacity: 1 }], { duration: 850, delay: wait + i * 90, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" });
    });
    last.onfinish = function () { if (me === turn) row.classList.remove("moving"); };
  }
  function lay(n) {
    var s = scenes[n]; at = n; row.scrollLeft = 0; row.setAttribute("aria-label", "Storyboards, " + s.name);
    row.replaceChildren.apply(row, s.panels.map(function (p, i) {
      var c = Site.el("div", { className: "print" }, [Site.el("img", { src: p.src, alt: p.alt, width: 188, height: 396 }), Site.el("figcaption", {}, [Site.el("b", { textContent: p.num }), Site.el("span", { textContent: p.say })])]);
      c.style.setProperty("--r", mess(i + n * 9, 0.8) + "deg"); return Site.el("figure", {}, [c]);
    }));
    /* have the next handful ready before it's asked for */
    scenes[(n + 1) % scenes.length].panels.forEach(function (p) { new Image().src = p.src; });
  }
  Site.boards().then(function (all) {
    scenes = all.filter(function (s) { return s.panels.length; });
    var first = Math.max(0, scenes.findIndex(function (s) { return s.panels[0].num.indexOf(row.dataset.start) === 0; }));
    pull.addEventListener("click", function () { row.classList.remove("wait"); if (!still) back(); lay((at + 1) % scenes.length); out(220);
      if (row.getBoundingClientRect().bottom > innerHeight - 50) row.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });   /* on a phone the prints start below the fold */
    });
    if (still || !("IntersectionObserver" in window)) return lay(first);
    row.classList.add("wait"); at = first;
    var io = new IntersectionObserver(function (es) {   /* loads as it comes near, deals once it's in view */
      if (!es[0].isIntersecting) return; if (!row.firstChild) lay(first);
      if (es[0].intersectionRatio < 0.3 || !row.classList.contains("wait")) return; io.disconnect(); row.classList.remove("wait"); out(0);
    }, { rootMargin: "0px", threshold: [0, 0.3] }); io.observe(home);
  }).catch(function () { row.remove(); pull.remove(); });
})();

/* ---------- trailers open in the lightbox ---------- */
Site.each("[data-film]", function (a) {
  a.addEventListener("click", function (e) { e.preventDefault(); Site.open([{ src: a.getAttribute("href"), text: a.dataset.film }], 0); });
});

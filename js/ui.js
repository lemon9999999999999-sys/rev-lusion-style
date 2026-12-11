(function () {
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // ---- project cards with letter-roll titles
  const cards = $("#cards");
  (window.PROJECTS || []).forEach(function (p) {
    const a = document.createElement("a");
    a.href = "#work"; a.className = "card reveal";
    const letters = p.title.split("").map(function (c, i) {
      return '<i style="--i:' + i + '" data-c="' + (c === " " ? " " : c) + '">' + (c === " " ? " " : c) + "</i>";
    }).join("");
    const rolled = p.title.split("").map(function (c, i) {
      return '<span class="roll"><i style="--i:' + i + '" data-c="' + (c === " " ? "&nbsp;" : c) + '">' + (c === " " ? "&nbsp;" : c) + "</i></span>";
    }).join("");
    a.innerHTML =
      '<div class="card-img"><img src="' + p.img + '" alt="' + p.title + '"></div>' +
      '<div class="card-meta"><span class="card-title">' + rolled + '</span><span class="card-tags">' + p.tags + "</span></div>";
    cards.appendChild(a);
  });

  // ---- reveal on scroll
  const io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  $$(".reveal").forEach(function (el) { io.observe(el); });

  // ---- count up
  const co = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      const el = e.target, to = +el.dataset.count, t0 = performance.now();
      (function tick(t) {
        const k = Math.min((t - t0) / 1600, 1), ease = 1 - Math.pow(1 - k, 4);
        el.textContent = Math.round(to * ease) + (k >= 1 ? "+" : "");
        if (k < 1) requestAnimationFrame(tick);
      })(t0);
      co.unobserve(el);
    });
  }, { threshold: 0.6 });
  $$("[data-count]").forEach(function (el) { co.observe(el); });

  // ---- big words highlight tied to scroll
  const bw = $("#bigWords");
  const words = bw.textContent.trim().split(/\s+/);
  bw.innerHTML = words.map(function (w) { return '<span class="w">' + w + "</span>"; }).join(" ");
  const ws = $$(".w", bw);
  function bigWords() {
    const r = bw.getBoundingClientRect(), h = innerHeight;
    const k = Math.min(Math.max((h * 0.85 - r.top) / (r.height + h * 0.35), 0), 1);
    const n = Math.round(k * ws.length);
    ws.forEach(function (w, i) { w.classList.toggle("on", i < n); });
  }

  // ---- header: hide on scroll down, invert on dark sections
  const header = $("#header");
  const dark = $$(".about,.contact");
  let last = 0;
  function headerState() {
    const y = window.scrollY;
    if (!document.body.classList.contains("menu-open")) header.classList.toggle("hide", y > last && y > 160);
    last = y;
    const hy = 40;
    const over = dark.some(function (s) { const r = s.getBoundingClientRect(); return r.top < hy && r.bottom > hy; });
    header.classList.toggle("light", over);
  }

  addEventListener("scroll", function () { bigWords(); headerState(); }, { passive: true });
  bigWords(); headerState();

  // ---- menu
  const menuBtn = $("#menuBtn");
  menuBtn.addEventListener("click", function () {
    const open = document.body.classList.toggle("menu-open");
    document.body.classList.toggle("lock", open);
    header.classList.remove("hide");
  });
  $$("#menu a").forEach(function (a) {
    a.addEventListener("click", function () {
      document.body.classList.remove("menu-open", "lock");
    });
  });

  // ---- anchor smooth scroll
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      const id = a.getAttribute("href");
      const t = id.length > 1 && $(id);
      if (t) { e.preventDefault(); t.scrollIntoView({ behavior: "smooth", block: "start" }); }
    });
  });

  // ---- custom cursor
  const cur = $("#cursor"), label = $("span", cur);
  let cx = 0, cy = 0, tx = 0, ty = 0;
  addEventListener("pointermove", function (e) { tx = e.clientX; ty = e.clientY; cur.style.opacity = 1; });
  (function loop() {
    cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2;
    cur.style.transform = "translate(" + cx + "px," + cy + "px)";
    requestAnimationFrame(loop);
  })();
  function bind(sel, text) {
    $$(sel).forEach(function (el) {
      el.addEventListener("pointerenter", function () { label.textContent = text; cur.classList.add("big"); });
      el.addEventListener("pointerleave", function () { cur.classList.remove("big"); });
    });
  }
  bind("#reelFrame", "Play");
  bind(".card", "View");
  bind("#lets", "Go");

  // ---- reel click: tiny feedback
  $("#reelFrame").addEventListener("click", function () {
    const l = $(".reel-label"); l.textContent = "Reel coming soon";
    setTimeout(function () { l.textContent = "Showreel 2026"; }, 2200);
  });
})();

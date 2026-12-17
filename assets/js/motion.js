/* Nimbu — scroll-linked motion, hero effects, the infinite screenshot reel and theme-aware
   screenshots. Vanilla, no dependencies. One requestAnimationFrame loop drives everything. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const out = (t) => 1 - Math.pow(1 - t, 3);
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const root = document.documentElement;

  /* ── Screenshots follow the page theme ─────────────────────────────── */
  const isLight = () => (root.dataset.theme ? root.dataset.theme === "light" : window.matchMedia("(prefers-color-scheme: light)").matches);
  const syncShots = () => {
    root.classList.toggle("is-light", isLight()); // lets the built-in app mock and the closing card follow the theme
    const suffix = isLight() ? "-light" : "";
    $$("img[data-shot]").forEach((img) => {
      const src = `assets/screens/${img.dataset.shot}${suffix}.webp`;
      if (img.getAttribute("src") !== src) img.setAttribute("src", src);
    });
  };
  syncShots();
  new MutationObserver(syncShots).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", syncShots);

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  root.classList.add("fx");
  const tasks = [];

  /* ── Hero: letters, particles, scroll lean, magnetic button ────────── */
  const hero = $(".hero"), h1 = $(".hero h1");
  if (h1) {
    let n = 0;
    const split = (node) => Array.from(node.childNodes).forEach((c) => {
      if (c.nodeType === 3) {
        const f = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach((word) => {
          if (!word.trim()) { if (word) f.append(" "); return; }
          const wd = document.createElement("span"); wd.className = "wd"; // letters animate, but a word never breaks across lines
          for (const chr of word) { const i = document.createElement("i"); i.className = "ch"; i.style.setProperty("--i", n++); i.textContent = chr; wd.append(i); }
          f.append(wd);
        });
        c.replaceWith(f);
      } else split(c);
    });
    h1.setAttribute("aria-label", h1.textContent.replace(/\s+/g, " ").trim());
    split(h1);
  }

  const cv = $("#heroFx"), phone = $("#heroPhone");
  if (cv && hero && phone) {
    const ctx = cv.getContext("2d");
    const COLORS = ["#cbf24a", "#cbf24a", "#f5b33c", "#3b82f6", "#a78bfa", "#2dd4bf", "#f472b6", "#8ce01e"];
    let w = 0, h = 0, dpr = 1, dots = [], seen = true;
    const rnd = Math.random;
    const spawn = (d, fresh) => {
      const ang = rnd() * Math.PI * 2, far = .55 + rnd() * .55;
      d.sx = Math.cos(ang) * far; d.sy = Math.sin(ang) * far; // start, as a fraction of the hero's size, around the phone
      d.t = fresh ? rnd() : 0; d.life = 3.2 + rnd() * 4.5; d.curve = (rnd() - .5) * .5; d.r = 1.1 + rnd() * 2.4; d.col = COLORS[(rnd() * COLORS.length) | 0];
      return d;
    };
    const size = () => {
      w = hero.clientWidth; h = hero.clientHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = w * dpr; cv.height = h * dpr;
      const n = w < 700 ? 46 : 110;
      dots = Array.from({ length: n }, () => spawn({}, true));
    };
    size(); window.addEventListener("resize", size);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(hero);
    let last = performance.now();
    tasks.push((now) => {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (!seen) return;
      const hr = hero.getBoundingClientRect(), pr = phone.getBoundingClientRect();
      const tx = pr.left + pr.width / 2 - hr.left, ty = pr.top + pr.height * .16 - hr.top, span = Math.max(w, h);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      for (const d of dots) {
        d.t += dt / d.life; if (d.t >= 1) spawn(d, false);
        const e = d.t * d.t * (3 - 2 * d.t), sx = tx + d.sx * span, sy = ty + d.sy * span;
        const bend = Math.sin(Math.PI * e) * d.curve * span * .35;
        const x = lerp(sx, tx, e) + (sy - ty) / span * bend, y = lerp(sy, ty, e) - (sx - tx) / span * bend;
        if (x < -10 || x > w + 10 || y < -10 || y > h + 10) continue;
        const a = Math.pow(Math.sin(Math.PI * d.t), .7), r = d.r * (1.25 - e * .7);
        ctx.globalAlpha = a * .85; ctx.fillStyle = d.col;
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
        if (r > 2) { ctx.globalAlpha = a * .16; ctx.beginPath(); ctx.arc(x, y, r * 3, 0, 6.283); ctx.fill(); }
      }
    });
  }

  const copy = $(".hero-copy"), stage = $("#stage"), blobs = $$(".blob"), line = $("#scrollLine");
  const cta = $(".hero .btn-primary");
  if (cta && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    window.addEventListener("pointermove", (e) => {
      const r = cta.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const near = Math.hypot(dx, dy) < 150;
      cta.style.translate = near ? `${dx * .16}px ${dy * .22}px` : "0 0";
      cta.style.transition = "translate .35s cubic-bezier(.22,1,.36,1), transform .3s, box-shadow .3s";
    }, { passive: true });
  }

  /* ── Scroll-linked: progress line, hero lean, headings, cards, email phone ── */
  const heads = $$(".section-head h2, .mailsec h2, .privacy h2").map((el) => {
    const walk = (node) => Array.from(node.childNodes).forEach((c) => {
      if (c.nodeType === 3) {
        const f = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach((t) => { if (!t.trim()) f.append(t); else { const s = document.createElement("span"); s.className = "w"; s.textContent = t; f.append(s); } });
        c.replaceWith(f);
      } else walk(c);
    });
    walk(el);
    return { el, ws: $$(".w", el) };
  });
  const cards = $$(".card.reveal"), mailStage = $(".mail-stage");
  const mailAlert = $("#mailAlert");
  if (mailAlert) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { mailAlert.classList.add("lit"); io.disconnect(); } }, { threshold: .8 }).observe(mailAlert);
  let sy = window.scrollY, lastY = sy, vel = 0;
  tasks.push(() => {
    const vh = window.innerHeight, y = window.scrollY;
    vel = y - lastY; lastY = y;
    sy += (y - sy) * (Math.abs(y - sy) > 1800 ? 1 : .14);
    if (line) line.style.setProperty("--sp", clamp(sy / (root.scrollHeight - vh)).toFixed(4));
    const k = clamp(sy / (vh * .9));
    if (k < 1.05) {
      if (copy) { copy.style.transform = `translate3d(0,${-k * 90}px,0)`; copy.style.opacity = (1 - k * 1.15).toFixed(3); }
      if (stage) stage.style.transform = `translate3d(0,${k * 70}px,0) rotateX(${k * 28}deg) scale(${1 - k * .12})`;
    }
    blobs.forEach((b, i) => { b.style.transform = `translate3d(0,${sy * (i ? -.12 : .18)}px,0)`; });
    heads.forEach(({ el, ws }) => {
      const r = el.getBoundingClientRect(); if (r.bottom < -80 || r.top > vh + 80) return;
      const p = clamp((vh * .95 - r.top) / (vh * .48));
      ws.forEach((w, i) => { const o = seg(p, (i / ws.length) * .7, (i / ws.length) * .7 + .3); w.style.opacity = lerp(.1, 1, o).toFixed(3); w.style.transform = `translate3d(0,${((1 - o) * .4).toFixed(3)}em,0) rotate(${((1 - o) * 4).toFixed(2)}deg)`; });
    });
    cards.forEach((c) => {
      const r = c.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 320) return;
      const cur = parseFloat(c.style.getPropertyValue("--rp")) || 0, top = r.top - (1 - cur) * 64;
      const v = out(clamp((vh * 1.03 - top) / (vh * .34))).toFixed(3);
      if (v !== c.style.getPropertyValue("--rp")) c.style.setProperty("--rp", v);
    });
    if (mailStage) {
      const r = mailStage.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh) {
        const p = clamp((vh - r.top) / (vh + r.height));
        mailStage.style.setProperty("--ry", lerp(-34, 22, p).toFixed(2) + "deg");
        mailStage.style.setProperty("--rx", lerp(14, -4, p).toFixed(2) + "deg");
        mailStage.style.setProperty("--ty", lerp(50, -30, p).toFixed(1) + "px");
        mailStage.style.setProperty("--tx", lerp(-90, 40, clamp(p * 1.6)).toFixed(1) + "px");
      }
    }
  });

  /* ── Infinite reel: drifts on its own, follows the page scroll, drags with inertia ── */
  const reel = $("#reel");
  if (reel) {
    let shots = $$(".shot", reel);
    const base = shots.length;
    // Enough copies that the loop is always wider than the screen.
    while (shots.length < 14) { shots.slice(0, base).forEach((s) => { const c = s.cloneNode(true); c.setAttribute("aria-hidden", "true"); reel.appendChild(c); }); shots = $$(".shot", reel); }
    syncShots();
    let step = 320, total = 0, vw = window.innerWidth, x = 0, v = 0, nudge = 0, drag = null, hover = false, seen = false, last = performance.now();
    const measure = () => {
      vw = reel.clientWidth;
      const ph = $(".phone", shots[0]), pw = ph.offsetWidth;
      step = pw + clamp(vw * .045, 26, 64); total = step * shots.length;
      shots.forEach((s) => { s.style.width = pw + "px"; s.style.marginLeft = -pw / 2 + "px"; });
      reel.style.setProperty("--reel-h", Math.max(...shots.slice(0, base).map((s) => s.offsetHeight)) + 64 + "px");
    };
    measure(); window.addEventListener("resize", measure); window.addEventListener("load", measure);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { rootMargin: "200px" }).observe(reel);
    reel.addEventListener("pointerenter", () => { hover = true; }); reel.addEventListener("pointerleave", () => { hover = false; });
    reel.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, x0: x, moved: 0, t: performance.now(), lx: e.clientX }; v = 0; nudge = 0; reel.classList.add("dragging"); reel.setPointerCapture(e.pointerId); });
    reel.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const now = performance.now(), dt = Math.max(1, now - drag.t);
      x = drag.x0 + (e.clientX - drag.x); drag.moved = Math.max(drag.moved, Math.abs(e.clientX - drag.x));
      v = lerp(v, ((e.clientX - drag.lx) / dt) * 1000, .5); drag.t = now; drag.lx = e.clientX;
    });
    const end = () => { if (!drag) return; drag = null; reel.classList.remove("dragging"); };
    reel.addEventListener("pointerup", end); reel.addEventListener("pointercancel", end);
    reel.addEventListener("wheel", (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); x -= e.deltaX; } }, { passive: false });
    reel.addEventListener("dragstart", (e) => e.preventDefault());
    const go = (dir) => { nudge += -dir * step; };
    $("#rPrev")?.addEventListener("click", () => go(-1)); $("#rNext")?.addEventListener("click", () => go(1));
    reel.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") { e.preventDefault(); go(1); } if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); } });
    tasks.push((now) => {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (!seen) return;
      if (!drag) {
        const cruise = hover ? 0 : -34;                       // px per second, drifting left
        v = lerp(v, cruise, 1 - Math.exp(-dt * 2.4));         // inertia after a drag eases back to the cruise speed
        x += v * dt - vel * .45;                              // the page scroll pushes the reel along
        if (Math.abs(nudge) > .5) { const m = nudge * (1 - Math.exp(-dt * 9)); x += m; nudge -= m; }
      }
      const half = total / 2;
      shots.forEach((s, i) => {
        let dx = (i * step + x) % total; if (dx < -half) dx += total; if (dx >= half) dx -= total;
        if (Math.abs(dx) > vw / 2 + step) { if (s.style.visibility !== "hidden") s.style.visibility = "hidden"; return; }
        const d = clamp(dx / (vw * .5), -1.5, 1.5), ad = Math.abs(d);
        s.style.visibility = "visible";
        s.style.transform = `translate3d(${dx.toFixed(1)}px,${(ad * ad * 26).toFixed(1)}px,${(-ad * 190).toFixed(1)}px) rotateY(${(d * -30).toFixed(2)}deg) scale(${(1.04 - ad * .1).toFixed(3)})`;
        s.style.opacity = (1 - ad * .42).toFixed(3);
        s.style.zIndex = String(100 - Math.round(ad * 40));
        s.style.setProperty("--cap", clamp(1 - ad * 3.2).toFixed(3));
      });
    });
  }

  // ?y=0.4 opens the page 40% of the way down (design review and screenshots).
  const jump = new URLSearchParams(location.search).get("y");
  if (jump !== null) window.addEventListener("load", () => { root.style.scrollBehavior = "auto"; window.scrollTo(0, +jump * (root.scrollHeight - window.innerHeight)); });

  const loop = (now) => { for (const t of tasks) t(now); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
})();

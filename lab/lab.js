/* Tiny scroll engine for the prototypes: each pinned scene gets a smoothed progress 0..1. */
window.Lab = (() => {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const out = (t) => 1 - Math.pow(1 - t, 3);
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const scenes = [], every = [];
  const pin = (el, fn) => { if (el) scenes.push({ el, fn, p: -1 }); };
  const frame = (fn) => every.push(fn);
  const tick = (now) => {
    const vh = window.innerHeight;
    for (const s of scenes) {
      const r = s.el.getBoundingClientRect(), total = r.height - vh;
      const t = total > 0 ? clamp(-r.top / total) : clamp((vh - r.top) / (vh + r.height));
      if (s.p < 0) s.p = t;
      s.p += (t - s.p) * .1;
      if (Math.abs(t - s.p) < .0002) s.p = t;
      if (r.bottom > -vh * .5 && r.top < vh * 1.5) s.fn(s.p, s.el, now / 1000);
    }
    for (const f of every) f(now / 1000);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  // Split a heading into words so they can light up one by one.
  const words = (el) => {
    const walk = (node) => {
      for (const n of Array.from(node.childNodes)) {
        if (n.nodeType === 3) {
          const f = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((t) => { if (!t.trim()) f.append(t); else { const s = document.createElement("span"); s.className = "w"; s.textContent = t; f.append(s); } });
          n.replaceWith(f);
        } else walk(n);
      }
    };
    walk(el);
    return Array.from(el.querySelectorAll(".w"));
  };
  const light = (ws, p, a, b, dim = .13) => ws.forEach((w, i) => {
    const o = seg(p, lerp(a, b, i / ws.length), lerp(a, b, i / ws.length) + (b - a) / ws.length * 2.2);
    w.style.opacity = lerp(dim, 1, o); w.style.transform = `translateY(${(1 - o) * .18}em)`;
  });

  // Theme + screenshots: a screenshot follows the page theme wherever a light capture exists.
  const LIGHT = new Set(["home"]);
  const root = document.documentElement;
  const isLight = () => (root.dataset.theme ? root.dataset.theme === "light" : window.matchMedia("(prefers-color-scheme: light)").matches);
  const shots = () => document.querySelectorAll("img[data-shot]").forEach((img) => {
    const n = img.dataset.shot, src = `../assets/screens/${n}${isLight() && LIGHT.has(n) ? "-light" : ""}.webp`;
    if (!img.src.endsWith(src.slice(2))) img.src = src;
  });
  const toggle = () => { root.dataset.theme = isLight() ? "dark" : "light"; try { localStorage.setItem("nimbu-theme", root.dataset.theme); } catch (e) {} shots(); };
  document.addEventListener("DOMContentLoaded", () => { shots(); document.querySelectorAll("[data-theme-toggle]").forEach((b) => b.addEventListener("click", toggle)); });
  window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", shots);
  // ?y=0.4 opens the page 40% of the way down (for review and screenshots).
  const y = new URLSearchParams(location.search).get("y");
  if (y !== null) window.addEventListener("load", () => window.scrollTo({ top: +y * (document.documentElement.scrollHeight - window.innerHeight), behavior: "instant" }));
  return { pin, frame, clamp, lerp, ease, out, seg, words, light, shots };
})();

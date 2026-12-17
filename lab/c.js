/* Prototype C: scroll-linked motion layered on the current page. */
(() => {
  const { frame, clamp, lerp, out, seg, words } = Lab, $ = (s) => document.querySelector(s), $$ = (s) => Array.from(document.querySelectorAll(s));
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.documentElement.classList.add("c-live");
  const prog = $("#cProg"), copy = $(".hero-copy"), stage = $("#stage"), blobs = $$(".blob");
  const heads = $$(".section-head h2").map((h) => ({ h, ws: words(h) }));
  const cards = $$(".card.reveal"), shots = $$(".shot"), gallery = $(".gallery") || (shots[0] && shots[0].parentElement);
  let sy = window.scrollY;
  frame(() => {
    const vh = window.innerHeight, vw = window.innerWidth;
    sy += (window.scrollY - sy) * (Math.abs(window.scrollY - sy) > 2000 ? 1 : .12);
    prog.style.setProperty("--sp", clamp(sy / (document.documentElement.scrollHeight - vh)).toFixed(4));
    // Hero: copy drifts up and fades, the phone leans back and sinks as you leave
    const h = clamp(sy / (vh * .9));
    if (copy) { copy.style.transform = `translateY(${-h * 90}px)`; copy.style.opacity = 1 - h * 1.15; }
    if (stage) stage.style.transform = `translateY(${h * 60}px) rotateX(${h * 26}deg) scale(${1 - h * .12})`;
    blobs.forEach((b, i) => { b.style.transform = `translate3d(0, ${sy * (i ? -.12 : .18)}px, 0)`; });
    // Headings light up word by word as they cross the lower half of the screen
    heads.forEach(({ h: el, ws }) => {
      const r = el.getBoundingClientRect(); if (r.bottom < -100 || r.top > vh + 100) return;
      const p = clamp((vh * .94 - r.top) / (vh * .5));
      ws.forEach((w, i) => { const o = seg(p, i / ws.length * .7, i / ws.length * .7 + .3); w.style.opacity = lerp(.12, 1, o); w.style.transform = `translateY(${(1 - o) * .35}em) rotate(${(1 - o) * 4}deg)`; w.style.filter = o < 1 ? `blur(${(1 - o) * 5}px)` : "none"; });
    });
    // Cards tip up into place, tied to where they are on screen
    cards.forEach((c) => {
      const r = c.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 300) return;
      const top = r.top - (1 - (parseFloat(c.style.getPropertyValue("--rp")) || 0)) * 70;
      c.style.setProperty("--rp", out(clamp((vh * 1.02 - top) / (vh * .36))).toFixed(3));
    });
    // Gallery: coverflow — screenshots turn towards the centre of the screen
    shots.forEach((s) => {
      const r = s.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return;
      const d = clamp((r.left + r.width / 2 - vw / 2) / (vw * .5), -1.4, 1.4);
      s.style.transform = `rotateY(${d * -34}deg) translateZ(${-Math.abs(d) * 120}px) scale(${1 - Math.abs(d) * .06})`;
    });
  });
})();

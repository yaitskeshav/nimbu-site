/* Nimbu — the scroll journey. One pinned 3D scene driven by scroll position:
   bank SMS and emails fly in from depth, land in the phone as transactions, the phone comes
   apart into layers, then a ring closes around it. Vanilla, no dependencies. */
(() => {
  "use strict";
  const J = document.getElementById("journey");
  if (!J) return;
  const $ = (s, r = J) => r.querySelector(s);
  const $$ = (s, r = J) => Array.from(r.querySelectorAll(s));
  const icon = (n) => `<svg class="icon"><use href="#i-${n}"/></svg>`;
  const inr = (n) => "₹" + Math.round(Math.abs(n)).toLocaleString("en-IN");

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = (t) => t * t * (3 - 2 * t);
  const win = (p, a, b) => clamp((p - a) / (b - a));
  const band = (p, a, b, c, d) => Math.min(win(p, a, b), 1 - win(p, c, d));
  const kf = (p, stops) => {
    if (p <= stops[0][0]) return stops[0][1];
    for (let i = 1; i < stops.length; i++) {
      if (p <= stops[i][0]) { const [p0, v0] = stops[i - 1], [p1, v1] = stops[i]; return lerp(v0, v1, ss((p - p0) / (p1 - p0))); }
    }
    return stops[stops.length - 1][1];
  };

  /* ── Story data (invented alerts in the usual shapes) ──────────────── */
  const MSGS = [
    { kind: "sms", from: "AX-HDFCBK", body: `<b>Rs.349.00</b> debited from A/c XX4521 to <b>SWIGGY</b> via UPI. Ref 426512093311.`,
      a: .15, b: .215, start: [.44, -.24, -1500], rot: [18, -34, -9],
      row: { name: "Swiggy", sub: "HDFC ••4521", icon: "food", tint: "#f5b33c", amt: -349, src: "sms" } },
    { kind: "sms", from: "VM-KOTAKB", body: `Sent <b>Rs.1,250.00</b> from Kotak Bank AC X4470 to <b>ZEPTO</b>. UPI Ref 426598114420.`,
      a: .20, b: .265, start: [.02, -.3, -1900], rot: [-22, 28, 7],
      row: { name: "Zepto", sub: "Kotak ••4470", icon: "cart", tint: "#8ce01e", amt: -1250, src: "sms" } },
    { kind: "sms", from: "JD-ICICIT", body: `<b>INR 612.00</b> spent on ICICI Bank Card XX9012 at <b>UBER INDIA</b>.`,
      a: .25, b: .315, start: [.4, .3, -1300], rot: [14, 40, 11],
      row: { name: "Uber", sub: "ICICI ••9012", icon: "car", tint: "#3b82f6", amt: -612, src: "sms" } },
    { kind: "sms", small: true, from: "AX-HDFCBK", body: `<b>Rs.40.00</b> debited from A/c XX4521 to <b>CHAI POINT</b> via UPI.`,
      a: .365, b: .455, start: [.46, -.2, -1300], rot: [10, -30, -8] },
    { kind: "sms", small: true, from: "VM-KOTAKB", body: `Sent <b>Rs.120.00</b> from Kotak Bank AC X4470 to <b>AUTO RIDE</b>.`,
      a: .39, b: .48, start: [.42, .32, -1400], rot: [-12, 26, 9] },
    { kind: "mail", from: "HDFC Bank Alerts", subj: "UPI transaction alert", body: `<b>Rs.40.00</b> has been debited from account 4521 to <b>CHAI POINT</b>.`,
      a: .455, b: .52, start: [.05, .36, -1700], rot: [-16, -38, 6],
      row: { name: "Chai Point", sub: "HDFC ••4521", icon: "food", tint: "#f5b33c", amt: -40, src: "mail" } },
    { kind: "mail", from: "Kotak Mahindra Bank", subj: "Payment successful", body: `<b>Rs.120.00</b> paid from your Kotak account X4470 to <b>AUTO RIDE</b>.`,
      a: .505, b: .57, start: [.47, .05, -1600], rot: [20, 30, -10],
      row: { name: "Auto ride", sub: "Kotak ••4470", icon: "car", tint: "#3b82f6", amt: -120, src: "mail" } },
  ];
  const BASE = [
    { name: "Blue Tokai Coffee", sub: "HDFC ••4521", icon: "food", tint: "#f5b33c", amt: -280, src: "sms" },
    { name: "BESCOM", sub: "ICICI ••9012", icon: "bolt", tint: "#a78bfa", amt: -1640, src: "sms", leave: .57 },
    { name: "Acme Corp", sub: "HDFC ••4521", icon: "salary", tint: "#8ce01e", amt: 85000, src: "sms", leave: .52 },
  ];
  const START_SPENT = 16029;

  /* ── Build rows (also used by the static layout) ───────────────────── */
  const list = $("#jList"), spentEl = $("#jSpent");
  const rowEl = (r) => {
    const w = document.createElement("div"); w.className = "j-row";
    const badge = r.src === "mail" ? `<span class="auto-badge mail">${icon("mail")}EMAIL</span>` : `<span class="auto-badge">${icon("sms")}SMS</span>`;
    w.innerHTML = `<div class="app-row"><span class="tile sm" style="--t:${r.tint}">${icon(r.icon)}</span>
      <div class="meta"><b>${r.name}</b><small>${r.sub} ${badge}</small></div>
      <div class="amt ${r.amt > 0 ? "inc" : "exp"} num">${r.amt > 0 ? "+" : "−"}${inr(r.amt)}</div></div>`;
    return w;
  };
  const arriving = MSGS.filter((m) => m.row);
  arriving.slice().reverse().forEach((m) => { m.rowEl = rowEl(m.row); list.appendChild(m.rowEl); });
  BASE.forEach((r) => { r.el = rowEl(r); list.appendChild(r.el); });

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) { spentEl.textContent = inr(START_SPENT + 349 + 1250 + 612 + 40 + 120); return; }

  /* ── Live scene ────────────────────────────────────────────────────── */
  J.classList.add("live");
  const sticky = $(".j-sticky"), phone = $(".jp"), caps = $$(".j-cap"), rail = $$(".j-rail button");
  const orbits = $$(".j-orbit"), msgBox = $(".j-msgs");
  const donut = $$(".jp-insight circle[data-v]");
  const CAPS = [[-1, 0, .1, .14], [.16, .2, .32, .36], [.38, .42, .565, .6], [.62, .66, .78, .82], [.84, .88, 2, 3]];
  const STOPS = [.25, .47, .71, .93];

  MSGS.forEach((m, i) => {
    const e = document.createElement("div");
    e.className = "j-msg " + m.kind;
    e.innerHTML = `<div class="hd"><span class="ic">${icon(m.kind === "mail" ? "mail" : "sms")}</span>${m.from}<time>now</time></div>` +
      (m.subj ? `<div class="subj">${m.subj}</div>` : "") + `<div>${m.body}</div>` +
      (m.small ? `<span class="stamp">No SMS for ₹500 or less</span>` : "");
    msgBox.appendChild(e); m.el = e; m.i = i;
  });

  // Donut segments: each circle draws its share, one after another.
  let acc = 0;
  const C = 2 * Math.PI * 38;
  donut.forEach((c) => { c._from = acc; c._v = +c.dataset.v; acc += c._v; c.style.strokeDashoffset = -(c._from / 100) * C; });

  /* Particles: category-coloured dots in real 3D, projected by hand onto two canvases
     (behind and in front of the phone). */
  const cvB = $(".j-canvas.back"), cvF = $(".j-canvas.front");
  const ctxB = cvB.getContext("2d"), ctxF = cvF.getContext("2d");
  const COLORS = ["#cbf24a", "#cbf24a", "#f5b33c", "#3b82f6", "#a78bfa", "#2dd4bf", "#f472b6", "#8ce01e"];
  let vw = 0, vh = 0, dpr = 1, F = 1200, mobile = false;
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const DOTS = Array.from({ length: 150 }, (_, i) => ({ a: rnd(), b: rnd(), c: rnd(), d: rnd(), col: COLORS[i % COLORS.length], r: 1.2 + rnd() * 2.6 }));

  const resize = () => {
    vw = sticky.clientWidth; vh = sticky.clientHeight; mobile = vw <= 860;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    [cvB, cvF].forEach((c) => { c.width = vw * dpr; c.height = vh * dpr; });
    DOTS.length = mobile ? 80 : 150;
  };
  resize();
  window.addEventListener("resize", resize);

  let target = 0, p = 0, active = true, mx = 0, my = 0, smx = 0, smy = 0;
  const readScroll = () => {
    const r = J.getBoundingClientRect();
    target = clamp(-r.top / (r.height - window.innerHeight));
  };
  // ?jp=0.47 freezes the scene at that point of the story (for design review and screenshots).
  const frozen = new URLSearchParams(location.search).get("jp");
  if (frozen !== null) { J.style.height = "100vh"; target = clamp(+frozen); }
  else { window.addEventListener("scroll", readScroll, { passive: true }); readScroll(); }
  p = target;
  new IntersectionObserver(([e]) => { active = e.isIntersecting; if (active) requestAnimationFrame(frame); }).observe(J);
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    window.addEventListener("pointermove", (e) => { mx = e.clientX / window.innerWidth - .5; my = e.clientY / window.innerHeight - .5; }, { passive: true });
  }
  // Own scroll tween: the browser's smooth scrolling is unreliable over a distance this long
  // (and is skipped entirely on some setups), so the rail drives the scroll position itself.
  let tween = 0;
  const glideTo = (y) => {
    cancelAnimationFrame(tween);
    const from = window.scrollY, dist = y - from, dur = clamp(Math.abs(dist) / 2.2, 500, 1400), t0 = performance.now();
    const step = (now) => {
      const t = clamp((now - t0) / dur), e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      window.scrollTo({ top: from + dist * e, behavior: "instant" });
      if (t < 1) tween = requestAnimationFrame(step);
    };
    tween = requestAnimationFrame(step);
  };
  ["wheel", "touchstart", "keydown"].forEach((ev) => window.addEventListener(ev, () => cancelAnimationFrame(tween), { passive: true }));
  rail.forEach((b, i) => b.addEventListener("click", () => {
    if (frozen !== null) { target = STOPS[i]; return; }
    const top = J.getBoundingClientRect().top + window.scrollY;
    glideTo(top + STOPS[i] * (J.offsetHeight - window.innerHeight));
  }));

  let last = 0;
  function frame(now) {
    if (!active) return;
    requestAnimationFrame(frame);
    const time = now / 1000;
    p += (target - p) * .11;
    if (Math.abs(target - p) < .00005) p = target;
    smx += (mx - smx) * .06; smy += (my - smy) * .06;

    /* Phone pose */
    const s = mobile ? Math.min(.7, (vh * .47) / 650) : Math.min(1, (vh - 120) / 680);
    const px = mobile ? kf(p, [[.6, 0], [.71, -.17], [.82, -.1], [.93, 0]]) * vw : kf(p, [[0, .25], [.25, .2], [.47, .19], [.71, .1], [.93, .2]]) * vw;
    const py = (mobile ? kf(p, [[0, .3], [.18, .25], [1, .25]]) * vh : 14) + Math.sin(time * .8) * 7;
    const rotY = kf(p, [[0, -27], [.25, -13], [.47, 10], [.71, 44], [.82, 30], [.93, -9]]) + Math.sin(time * .5) * 2.2 + smx * 9;
    const rotX = kf(p, [[0, 11], [.25, 6], [.47, 5], [.71, 17], [.93, 5]]) - smy * 7;
    const rotZ = kf(p, [[0, 4], [.25, 0], [.6, 0], [.71, -5], [.86, 0]]);
    const ex = ss(band(p, .6, .69, .775, .845));
    phone.style.transform = `translate3d(${px}px,${py}px,0) rotateX(${rotX}deg) rotateY(${rotY}deg) rotateZ(${rotZ}deg) scale(${s * (1 - ex * .1)})`;
    phone.style.setProperty("--ex", ex.toFixed(4));
    phone.classList.toggle("apart", ex > .05);
    sticky.style.setProperty("--gx", (50 + (px / vw) * 100).toFixed(1) + "%");

    /* Donut */
    const d = win(p, .655, .76) * 100;
    donut.forEach((c) => { const v = clamp(d - c._from, 0, c._v); c.style.strokeDasharray = `${(v / 100) * C} ${C}`; });

    /* Rows + running total */
    let spent = START_SPENT;
    arriving.forEach((m) => {
      const o = ss(win(p, m.b - .012, m.b + .012));
      m.rowEl.style.setProperty("--o", o.toFixed(3));
      m.rowEl.style.setProperty("--f", (o * (1 - win(p, m.b + .012, m.b + .07))).toFixed(3));
      spent += -m.row.amt * o;
    });
    BASE.forEach((r) => { if (r.leave) r.el.style.setProperty("--o", (1 - ss(win(p, r.leave - .012, r.leave + .012))).toFixed(3)); });
    const txt = inr(spent); if (spentEl.textContent !== txt) spentEl.textContent = txt;

    /* Messages */
    const tx = px, ty = py - 170 * s, tz = 60;
    MSGS.forEach((m) => {
      const t = win(p, m.a, m.b);
      const sx = m.start[0] * vw, sy = m.start[1] * vh + Math.sin(time * .6 + m.i * 1.7) * 12, sz = m.start[2] + p * 500;
      let x, y, z, o, sc = 1, rx, ry, rz;
      if (m.small) {
        const go = ss(win(t, 0, .46)) * .62, fall = win(t, .66, 1);
        x = lerp(sx, tx, go) + (mobile ? 0 : 70); y = lerp(sy, ty, go) + fall * fall * vh * .75; z = lerp(sz, tz, go);
        rx = m.rot[0] * (1 - go); ry = m.rot[1] * (1 - go) + rotY * go * .5; rz = m.rot[2] * (1 - go) + fall * 38 * (m.i % 2 ? 1 : -1);
        o = Math.min(win(t, 0, .1), 1 - win(t, .86, 1));
        m.el.classList.toggle("blocked", t > .44);
      } else {
        const e = ss(t), far = m.kind === "mail" ? win(p, .3, .4) * .6 : (mobile ? .28 : .6);
        x = lerp(sx, tx, e) + Math.sin(Math.PI * e) * vw * .07 * (m.i % 2 ? 1 : -1);
        y = lerp(sy, ty, e); z = lerp(sz, tz, e);
        rx = lerp(m.rot[0], rotX, e); ry = lerp(m.rot[1], rotY, e); rz = lerp(m.rot[2], rotZ, e);
        sc = lerp(1, .45, win(t, .72, 1));
        o = lerp(far, 1, win(t, 0, .18)) * (1 - win(t, .88, 1));
      }
      m.el.style.opacity = o.toFixed(3);
      if (o > .001) m.el.style.transform = `translate3d(${x}px,${y}px,${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${(sc * (mobile ? .9 : 1)).toFixed(3)})`;
    });

    /* Privacy ring */
    const oo = ss(win(p, .845, .91));
    orbits.forEach((o) => {
      o.style.setProperty("--oo", oo.toFixed(3));
      o.style.setProperty("--spin", (time * 14).toFixed(2) + "deg");
      o.style.transform = `translate3d(${px}px,${py}px,0) rotateX(74deg) scale(${(s * lerp(1.5, 1, oo)).toFixed(3)})`;
    });

    /* Captions, rail, scroll hint */
    let cur = 0;
    caps.forEach((c, i) => {
      const [a, b, c2, d2] = CAPS[i], o = ss(band(p, a, b, c2, d2));
      c.style.setProperty("--o", o.toFixed(3));
      c.classList.toggle("on", o > .02);
      if (p >= a) cur = i;
    });
    rail.forEach((b, i) => b.classList.toggle("on", cur === i + 1));
    sticky.style.setProperty("--ro", win(p, .08, .16).toFixed(3));
    sticky.style.setProperty("--so", (1 - win(p, .01, .05)).toFixed(3));

    /* Particles */
    ctxB.setTransform(dpr, 0, 0, dpr, 0, 0); ctxF.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctxB.clearRect(0, 0, vw, vh); ctxF.clearRect(0, 0, vw, vh);
    const wB = ss(band(p, .12, .2, .56, .63)), wC = ss(win(p, .83, .91)), wA = Math.max(0, 1 - Math.max(wB, wC));
    const cx = vw / 2, cy = vh / 2, COS = Math.cos(74 * Math.PI / 180), SIN = Math.sin(74 * Math.PI / 180);
    for (let i = 0; i < DOTS.length; i++) {
      const q = DOTS[i];
      // A: drifting cloud that slides past as you scroll
      const az = -1900 + ((q.c * 2500 + p * 5200 + time * 26) % 2500);
      const ax = (q.a - .5) * vw * 1.7, ay = (q.b - .5) * vh * 1.5 + Math.sin(time * .35 + i) * 14;
      let alphaA = Math.min(1, (az + 1900) / 500) * Math.min(1, (600 - az) / 300);
      // B: streaming into the phone
      const u = (q.c + time * .09 * (.5 + q.d)) % 1, k = u * u;
      const bx = lerp(ax * 1.1, px, k), by = lerp(ay * 1.1, py - 40 * s, k), bz = lerp(-1900, 20, k);
      const alphaB = Math.sin(Math.PI * Math.min(1, u * 1.05));
      // C: orbiting the phone on the ring
      const ang = q.a * Math.PI * 2 + time * (.22 + .25 * q.d), R = (250 + q.b * 95) * s;
      const ox = px + Math.cos(ang) * R, oy = py + Math.sin(ang) * R * COS + (q.d - .5) * 26, oz = Math.sin(ang) * R * SIN;
      const x = ax * wA + bx * wB + ox * wC, y = ay * wA + by * wB + oy * wC, z = az * wA + bz * wB + oz * wC;
      const alpha = alphaA * wA * .8 + alphaB * wB + wC * .95;
      const sc = F / (F - z);
      if (sc <= 0 || alpha <= .01) continue;
      const X = cx + x * sc, Y = cy + y * sc, rad = q.r * sc;
      if (X < -20 || X > vw + 20 || Y < -20 || Y > vh + 20) continue;
      const ctx = z > 10 && wC > .5 ? ctxF : ctxB;
      ctx.globalAlpha = clamp(alpha * Math.min(1, .25 + sc * .7));
      ctx.fillStyle = q.col;
      ctx.beginPath(); ctx.arc(X, Y, rad, 0, 6.283); ctx.fill();
      if (rad > 2.4) { ctx.globalAlpha *= .22; ctx.beginPath(); ctx.arc(X, Y, rad * 2.6, 0, 6.283); ctx.fill(); }
    }
    last = now;
  }
  requestAnimationFrame(frame);
})();

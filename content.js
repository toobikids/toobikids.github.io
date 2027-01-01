// Loads content/site.json (edited from the admin panel) and puts it on the page.
// If the file can't load, the text already in index.html stays as it is.
window.contentReady = (async () => {
  const C = window.SITE_CONFIG;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // **bold** -> <b>bold</b>, everything else escaped
  const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  const has = v => v !== undefined && v !== null && v !== "";

  let S;
  try {
    const r = await fetch("content/site.json?t=" + Date.now(), { cache: "no-store" });
    if (!r.ok) return;
    S = await r.json();
  } catch (e) { return; }

  const text = (sel, v) => { const el = $(sel); if (el && has(v)) el.textContent = v; };
  const html = (sel, v) => { const el = $(sel); if (el && has(v)) el.innerHTML = md(v); };
  const src = (sel, v, attr = "src") => { const el = $(sel); if (el && has(v)) el.setAttribute(attr, v); };

  /* ---------- Hero ---------- */
  const h = S.hero || {};
  text(".hero h1", h.title);
  html(".hero .lead", h.lead);
  src("#demoVideo", h.video);
  src("#demoVideo", h.poster, "poster");
  $$("[data-face]").forEach(img => has(h.face_image) && (img.src = h.face_image));
  if (Array.isArray(h.plate_names) && h.plate_names.length) {
    window.PLATE_NAMES = h.plate_names.map(n => String(n).toUpperCase().slice(0, 10));
  }
  text(".upload-text", h.button_title === "Photo to cartoon" ? "Video character preview" : h.button_title);

  /* ---------- How it works ---------- */
  const watch = S.watch || {};
  text("#watch h2", watch.title);
  [["points", ".watch-points span"], ["clips", ".watch-clips span"]].forEach(([k, sel]) => document.querySelectorAll(sel).forEach((el, i) => { const t = (watch[k] || [])[i]; if (has(t)) el.textContent = t; }));
  const how = S.how || {};
  text("#how h2", how.title);
  (how.steps || []).slice(0, 3).forEach((t, i) => { text(`.hs-${i + 1} .hs-t b`, t.title); text(`.hs-${i + 1} .hs-t span`, t.text); });

  /* ---------- Sample + photo to cartoon ---------- */
  text("#sample h2", (S.sample || {}).title);
  text("#sample .section-sub", (S.sample || {}).subtitle);
  text("#magic h2", (S.magic || {}).title);
  text("#magic .section-sub", (S.magic || {}).subtitle);

  /* ---------- The videos ---------- */
  const st = S.stories || {};
  text("#stories h2", st.title);
  text("#stories .section-sub", st.subtitle);
  (st.items || []).slice(0, 3).forEach((t, i) => { const el = $$("#stories .story")[i]; if (!el) return; if (has(t.title)) $("h3", el).textContent = t.title; if (has(t.text)) $("h3 + p", el).textContent = t.text; });
  if (Array.isArray(S.sample && S.sample.moments) && S.sample.moments.length) $("#moments").innerHTML = S.sample.moments.filter(m => has(m.image)).map(m =>
    `<li><img src="${esc(m.image)}" alt="" width="480" height="270" loading="lazy" draggable="false"><span>${esc(m.caption)}</span></li>`).join("");

  /* ---------- Pricing (numbers feed app.js) ---------- */
  const p = S.pricing || {};
  text("#pricing h2", p.title);
  text("#pricing .section-sub", p.subtitle);
  if (has(p.india_price)) C.MARKETS.india.price = Number(p.india_price);
  if (has(p.india_was)) C.MARKETS.india.was = Number(p.india_was);
  if (has(p.usd_price)) C.MARKETS.intl.price = Number(p.usd_price);
  if (has(p.usd_was)) C.MARKETS.intl.was = Number(p.usd_was);
  if (has(p.offer_ends) && /^\d{4}-\d{2}-\d{2}$/.test(p.offer_ends)) C.OFFER_ENDS = p.offer_ends + "T23:59:59+05:30";
  if (Array.isArray(p.features)) C.PRICE_FEATURES = p.features;

  /* ---------- Order ---------- */
  const od = S.order || {};
  if (Array.isArray(od.photo_good)) $(".pg-good").innerHTML = od.photo_good.map(t => `<li>${esc(t)}</li>`).join("");

  /* ---------- Reviews ---------- */
  const rv = S.reviews || {};
  text("#reviews h2", rv.title);
  if (Array.isArray(rv.items)) C.REVIEWS = rv.items.filter(r => has(r.text) && has(r.name));

  /* ---------- Privacy ---------- */
  const pv = S.privacy || {};
  text("#privacy h2", pv.title);
  text("#privacy .privacy-note", pv.note);
  if (Array.isArray(pv.items)) {
    const icons = $$("#privacy .pr-icon").map(el => el.outerHTML);
    if (icons.length) $("#privacy .promise").innerHTML = pv.items.map((it, i) =>
      `<li>${icons[i % icons.length]}<b>${esc(it.title)}</b><small>${esc(it.text)}</small></li>`).join("");
  }

  /* ---------- FAQ ---------- */
  const fq = S.faq || {};
  text("#faq h2", fq.title);
  if (Array.isArray(fq.items)) {
    $$("#faq details").forEach(d => d.remove());
    $("#faq .faq-list").insertAdjacentHTML("beforeend", fq.items.map((q, i) =>
      `<details${i ? "" : " open"}><summary>${esc(q.question)}</summary><p>${md(q.answer)}</p></details>`).join(""));
  }

  /* ---------- Guidelines ---------- */
  const gl = S.guidelines || {};
  text("#guidelines .gl-title", gl.title);
  text("#guidelines .section-sub", gl.subtitle);
  if (Array.isArray(gl.items)) $("#guidelines .gl-list").innerHTML = gl.items.map(g =>
    `<li><span class="gl-ic" aria-hidden="true">${esc(g.icon || "⭐")}</span><span><b>${esc(g.title)}</b><small>${md(g.text)}</small></span></li>`).join("");

  /* ---------- Contact (feeds app.js) ---------- */
  const ct = S.contact || {};
  text("#contact h2", ct.title);
  text("#contact .contact-sub", ct.subtitle);
  if (has(ct.email)) C.CONTACT_EMAIL = ct.email.trim();
  if (has(ct.whatsapp)) C.WHATSAPP_NUMBER = String(ct.whatsapp).replace(/\D/g, "");
  if (has(ct.instagram)) C.INSTAGRAM = ct.instagram.replace(/^@/, "").trim();
  if (has(ct.youtube)) C.YOUTUBE = ct.youtube.trim();

  /* ---------- Footer ---------- */
  const ft = S.footer || {};
  text(".foot-tag", ft.tagline);
  text("#stickyCta .sticky-text", ft.sticky_button === "Photo to cartoon" ? "Video character preview" : ft.sticky_button);

  /* ---------- Section order + show/hide ---------- */
  if (Array.isArray(S.layout) && S.layout.length) {
    const main = $("main");
    const listed = new Set();
    S.layout.forEach(({ section, show }) => {
      const el = document.getElementById(section);
      if (!el || listed.has(section)) return;
      listed.add(section);
      el.hidden = show === false;
      main.appendChild(el);
    });
    const last = $(".last");
    if (last) main.appendChild(last);
  }
})();

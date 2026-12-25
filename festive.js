/* Christmas + New Year look. Everything here switches itself off when the offer ends (OFFER_ENDS in config.js).
   To remove it for good: delete festive.js + festive.css and their two lines in index.html and thanks.html. */
(() => {
  const C = window.SITE_CONFIG || {};
  if (!(Date.now() < new Date(C.OFFER_ENDS).getTime())) return;
  const root = document.documentElement;
  root.classList.add("xmas");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = s => document.querySelector(s);
  const add = (parent, where, html) => { const p = typeof parent === "string" ? $(parent) : parent; if (p) p.insertAdjacentHTML(where, html); };

  const HAT = '<svg class="fx-hat" viewBox="0 0 100 74" aria-hidden="true"><path d="M14 56C18 24 40 6 62 8c16 2 26 14 28 30-8-8-14-9-20-6 6 8 10 16 12 24z" fill="#E8403A"/><path d="M62 8c16 2 26 14 28 30-8-8-14-9-20-6-2-9-5-17-8-24z" fill="#C8302C"/><rect x="6" y="52" width="82" height="18" rx="9" fill="#fff"/><circle cx="90" cy="42" r="9" fill="#fff"/></svg>';
  const SANTA = `<svg class="fx-santa" viewBox="0 0 170 104" aria-hidden="true">
    <rect x="14" y="26" width="18" height="18" rx="3" fill="#3DB8F5" transform="rotate(-12 23 35)"/><path d="M22 24l3 19" stroke="#FFC93C" stroke-width="4"/>
    <rect x="36" y="20" width="17" height="20" rx="3" fill="#3CC47C"/><path d="M44.500 20v20M36 29h17" stroke="#fff" stroke-width="3"/>
    <path d="M10 62c-4-16 2-26 10-28h30c10 4 14 14 10 28z" fill="#B9793F"/><path d="M18 35c10 4 22 4 32 0" stroke="#8E5626" stroke-width="3" fill="none"/>
    <path d="M70 62c-2-14 4-22 14-22s17 8 16 22z" fill="#E8403A"/><circle cx="86" cy="30" r="13" fill="#FFD9BF"/>
    <path d="M72 31c0 15 6 21 14 21s14-6 14-21c-4 5-9 4-14 4s-10 1-14-4z" fill="#fff"/><circle cx="82" cy="27" r="1.800" fill="#1E2A4A"/><circle cx="91" cy="27" r="1.800" fill="#1E2A4A"/><circle cx="87" cy="32" r="2.600" fill="#F2A07B"/>
    <path d="M73 21c1-13 9-19 17-18 9 1 14 7 15 14-5-3-8-2-9 0l3 5z" fill="#E8403A"/><rect x="70" y="18" width="32" height="7" rx="3.500" fill="#fff"/><circle cx="106" cy="19" r="4.500" fill="#fff"/>
    <path d="M108 60l10-14h10l12 15z" fill="#BDE6FB"/><path d="M6 76c0-10 6-16 16-16h108c16 1 28 6 30 18v5c0 3-2 5-5 5H12c-3 0-6-2-6-5z" fill="#E8403A"/><path d="M6 72h30" stroke="#FFC93C" stroke-width="4" stroke-linecap="round"/><circle cx="154" cy="74" r="4" fill="#FFE9A8"/>
    <g fill="#1E2A4A"><circle cx="40" cy="88" r="13"/><circle cx="128" cy="88" r="13"/></g><g fill="#C9D1E0"><circle cx="40" cy="88" r="5"/><circle cx="128" cy="88" r="5"/></g></svg>`;
  const GIFT = (box, lid, bow) => `<svg class="fx-gift" viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="28" width="44" height="32" rx="4" fill="${box}"/><rect x="6" y="19" width="52" height="12" rx="3" fill="${lid}"/><path d="M28 19h8v41h-8z" fill="${bow}"/><path d="M32 19c-4-10-18-12-18-4 0 5 10 5 18 4zM32 19c4-10 18-12 18-4 0 5-10 5-18 4z" fill="none" stroke="${bow}" stroke-width="4" stroke-linejoin="round"/></svg>`;
  const TREE = '<svg class="fx-tree" viewBox="0 0 80 110" aria-hidden="true"><rect x="34" y="92" width="12" height="16" fill="#8E5626"/><path d="M40 10l22 30H50l18 26H54l20 28H6l20-28H12l18-26H18z" fill="#2E9E62"/><path d="M40 1l3 7 7 .6-5.400 4.600 1.700 7L40 16.400 33.700 20.200l1.700-7L30 8.600 37 8z" fill="#FFC93C"/><circle cx="34" cy="38" r="3.500" fill="#E8403A"/><circle cx="48" cy="54" r="3.500" fill="#FFC93C"/><circle cx="28" cy="62" r="3.500" fill="#3DB8F5"/><circle cx="54" cy="82" r="3.500" fill="#E8403A"/><circle cx="24" cy="86" r="3.500" fill="#FFC93C"/><circle cx="40" cy="74" r="3.500" fill="#fff"/></svg>';
  const FLAKE = '<svg viewBox="0 0 24 24"><path d="M12 2v20M3.300 7l17.400 10M20.700 7L3.300 17M12 6l-2.500-2M12 6l2.500-2M12 18l-2.500 2M12 18l2.500 2" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" fill="none"/></svg>';

  function snow(parent, n) {
    if (calm) return;
    let out = "";
    for (let i = 0; i < n; i++) {
      const size = 9 + Math.random() * 13, t = 9 + Math.random() * 10;
      out += `<i style="left:${(i + Math.random()) * 100 / n}%;width:${size}px;animation-duration:${t}s;animation-delay:-${Math.random() * t}s;--dx:${Math.random() * 60 - 30}px">${FLAKE}</i>`;
    }
    add(parent, "beforeend", `<div class="fx-snow" aria-hidden="true">${out}</div>`);
  }
  const LIGHTS = '<div class="fx-lights" aria-hidden="true"></div>';
  const day = new Date(C.OFFER_ENDS).toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "Asia/Kolkata" });
  const flakes = innerWidth < 760 ? 12 : 24;

  /* ---------- Home page ---------- */
  if ($("#orderWin")) {
    add("body", "afterbegin", `<a class="fx-strip" href="#pricing">🎄 <b>Christmas &amp; New Year offer</b> · till ${day}</a>`);
    add("main", "afterbegin", LIGHTS);
    add(".hero .phone", "beforeend", HAT);
    add(".hero-media", "beforeend", `<span class="fx-gifts" aria-hidden="true">${GIFT("#3CC47C", "#2E9E62", "#FFC93C")}${GIFT("#E8403A", "#C8302C", "#fff")}</span>`);
    add(".footer", "beforebegin", `<div class="fx-hill" aria-hidden="true">${TREE}${TREE}${TREE}<span class="fx-drive">${SANTA}</span><svg class="fx-ground" viewBox="0 0 1200 60" preserveAspectRatio="none"><path d="M0 34C160 4 300 10 460 28s300 26 460 4 200-20 280-6v34H0z" fill="#fff"/></svg></div>`);
    add(".ow-main", "afterbegin", LIGHTS);
    add(".ow-art", "beforeend", LIGHTS);
    snow("body", flakes);

    /* Photo added: a gift opens and the child's picture jumps out. Never blocks a tap. */
    window.toobiGift = photo => {
      if (calm) return;
      const old = $(".fx-pop"); if (old) old.remove();
      const bits = Array.from({ length: 22 }, (_, i) => {
        const a = Math.PI * 2 * i / 22, d = 110 + Math.random() * 90;
        return `<i style="--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d - 40}px;background:${["#E8403A", "#3CC47C", "#FFC93C", "#3DB8F5"][i % 4]}"></i>`;
      }).join("");
      add(".ow-main", "beforeend", `<div class="fx-pop" role="status"><div class="fx-stage">${bits}
        <span class="fx-face"><img alt="">${HAT}</span>
        <svg class="fx-box" viewBox="0 0 120 100" aria-hidden="true"><rect x="16" y="34" width="88" height="62" rx="8" fill="#E8403A"/><rect x="52" y="34" width="16" height="62" fill="#FFC93C"/><g class="fx-lid"><rect x="8" y="22" width="104" height="20" rx="6" fill="#C8302C"/><rect x="52" y="22" width="16" height="20" fill="#FFC93C"/><path d="M60 22c-8-20-34-22-34-8 0 9 18 10 34 8zM60 22c8-20 34-22 34-8 0 9-18 10-34 8z" fill="none" stroke="#FFC93C" stroke-width="7" stroke-linejoin="round"/></g></svg>
        </div><b>Ho ho ho! Photo added 🎁</b></div>`);
      const pop = $(".fx-pop");
      pop.querySelector("img").src = photo;
      setTimeout(() => pop.classList.add("bye"), 1700);
      setTimeout(() => pop.remove(), 2050);
    };
    /* Payment went through: Santa drives across while the thank-you page opens */
    window.toobiPaid = box => add(box.firstElementChild, "afterbegin", `<span class="fx-paid">${SANTA}</span>`);
  }

  /* ---------- Thank-you page ---------- */
  if ($(".yay")) {
    add("body", "afterbegin", LIGHTS);
    add(".yay-pic", "beforeend", HAT + `<span class="fx-gifts" aria-hidden="true">${GIFT("#3CC47C", "#2E9E62", "#FFC93C")}${GIFT("#E8403A", "#C8302C", "#fff")}</span>`);
    add("body", "beforeend", `<span class="fx-fly" aria-hidden="true">${SANTA}</span>`);
    const car = $(".build-top .car"); if (car) car.outerHTML = `<span class="fx-mini">${SANTA}</span>`;
    snow("body", flakes);
    window.TOOBI_STAGES = [
      [12, "Santa is warming up the little red car… 🎅"],
      [30, "The elves are painting the giant letters A to Z…"],
      [48, "Fitting the shiny number plate…"],
      [66, "Teaching the letters to dance…"],
      [80, "Hanging the lights at the finish line…"],
      [90, "Adding a sprinkle of Christmas magic… ✨"],
    ];
  }
})();

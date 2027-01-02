(() => {
  const C = window.SITE_CONFIG;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // home = the price of the place this visitor is in; market = the price of this order
  const state = { home: guessMarket(), photo: null, step: 1 };
  state.market = state.home;
  const offerEnd = () => new Date(C.OFFER_ENDS);
  const offerLive = () => Date.now() < offerEnd().getTime();

  // Rupees only when the time zone, the internet connection and the WhatsApp number are all Indian. Anything else -> US dollars.
  // No manual switch. The order server checks it again, and a card from another country never starts a rupee order.
  function guessMarket() {
    let tz = "";
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
    return /Kolkata|Calcutta/.test(tz) ? "india" : "intl";
  }

  function setMarket(k) {
    if (k === state.market) return;
    state.market = k;
    $('[data-for="consent"]').textContent = "";
    $("#payBtn").onclick = null;                              // a rupee payment window left open before must not come back
    renderPrices();
  }
  // Asks Cloudflare (functions/where.js) once in which country the connection is. Prices stay hidden until then, 2 seconds at most.
  async function checkPlace() {
    const show = () => document.documentElement.classList.add("priced");
    if (state.home !== "india") return show();
    setTimeout(show, 2000);
    try { placeSeen(String((await (await fetch("/where", { cache: "no-store" })).json()).state || "")); } catch (e) {}
    show();
  }
  let uaePhone = false;
  function phoneHint(place) {
    uaePhone = place === "Outside India (AE)";
    if (!place) {
      try { uaePhone = Intl.DateTimeFormat().resolvedOptions().timeZone === "Asia/Dubai"; } catch (e) {}
    }
    const india = !uaePhone && state.home === "india";
    $("#whatsapp").placeholder = uaePhone ? "+971 50 123 4567" : india ? "+91 98765 43210" : "+ country code and number";
    $("#phoneHint").textContent = uaePhone ? "UAE: 050 or +971 50. Elsewhere, include + country code." : "We send the video here";
  }
  function placeSeen(place) {
    const abroad = /^Outside India/.test(place) && state.home === "india";
    if (abroad) state.home = "intl";
    if (place) phoneHint(place);
    if (!abroad) return;
    setMarket("intl");
    if (state.step === 4) renderSummary();
  }
  const m = () => C.MARKETS[state.market];
  const price = (mk = m()) => (offerLive() ? mk.price : mk.was);
  const fmt = (mk, n) => mk.currency + n;

  /* ---------- Payment badges (simple drawn marks) ---------- */
  const PAY_ICONS = {
    visa: `<span class="pm" title="Visa"><svg viewBox="0 0 60 24" role="img" aria-label="Visa"><text x="30" y="18" text-anchor="middle" font-family="Arial, sans-serif" font-size="17" font-weight="900" font-style="italic" fill="#1A1F71" letter-spacing="-.5">VISA</text></svg></span>`,
    mastercard: `<span class="pm" title="Mastercard"><svg viewBox="0 0 60 24" role="img" aria-label="Mastercard"><circle cx="24" cy="12" r="9" fill="#EB001B"/><circle cx="36" cy="12" r="9" fill="#F79E1B"/><path d="M30 5.3a9 9 0 0 1 0 13.4 9 9 0 0 1 0-13.4z" fill="#FF5F00"/></svg></span>`,
    rupay: `<span class="pm" title="RuPay"><svg viewBox="0 0 60 24" role="img" aria-label="RuPay"><text x="26" y="17" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="900" font-style="italic" fill="#1B3A6B">RuPay</text><path d="M48 6l6 6-6 6z" fill="#F47920"/><path d="M45 6l6 6-6 6z" fill="#00965E" opacity=".9"/></svg></span>`,
    amex: `<span class="pm" title="American Express"><svg viewBox="0 0 60 24" role="img" aria-label="American Express"><rect x="8" y="2" width="44" height="20" rx="3" fill="#2E77BC"/><text x="30" y="16.5" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="900" fill="#fff">AMEX</text></svg></span>`,
    upi: `<span class="pm" title="UPI"><svg viewBox="0 0 60 24" role="img" aria-label="UPI"><text x="25" y="18" text-anchor="middle" font-family="Arial, sans-serif" font-size="17" font-weight="900" font-style="italic" fill="#5F6368">UPI</text><path d="M43 4l6 8-6 8z" fill="#F47920"/><path d="M48 4l6 8-6 8z" fill="#00965E"/></svg></span>`,
  };

  const DEFAULT_FEATURES = [
    "2-minute animated A to Z adventure",
    "Your little one's face behind the wheel",
    "Their name on the number plate and the winning photo card",
    "Fun English narration",
    "On your WhatsApp in about 30 minutes",
  ];

  /* ---------- Price ---------- */
  function renderPrices() {
    const mk = m(), live = offerLive();
    const day = offerEnd().toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "Asia/Kolkata" });
    $("#payBtn").textContent = "Pay " + fmt(mk, price());
    $("#providerName").textContent = mk.provider === "razorpay" ? "Razorpay" : "Dodo Payments";
    const pills = (mk.methods || []).map(k => PAY_ICONS[k]).join("");
    $("#payMethods").innerHTML = pills;
    $$("[data-pay]").forEach(el => (el.innerHTML = pills));
    // The price is shown in this one box only (and at the last order step), nowhere else on the page: user, 30 Dec 2026
    $("#priceCard").innerHTML = `
      <p class="price-name">A to Z Ride</p>
      <p class="price-now"><span class="big">${fmt(mk, price())}</span>${live ? `<s>${fmt(mk, mk.was)}</s><em>You save ${fmt(mk, mk.was - price())}</em>` : ""}</p>${live ? `
      <p class="offer">New Year offer till ${day}</p>` : ""}
      <ul>${(C.PRICE_FEATURES || DEFAULT_FEATURES).map(f => `<li>${esc(f)}</li>`).join("")}</ul>
      <a class="btn btn-pay btn-block" href="#order">Order now</a>
      <p class="price-free">${ready() ? "Your preview is ready. Now bring the whole video to life." : "Preview your child’s video character for free, or order the full video directly."}</p>
`;
    // The offer ends while the page is open: show the new price at once
    const left = offerEnd().getTime() - Date.now();
    if (left > 0 && left < 2e9) setTimeout(renderPrices, left + 500);
  }

  const small = () => window.innerWidth < 640;
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Sample video ---------- */
  function setupVideo() {
    const v = $("#demoVideo"), b = $("#playBtn");
    // Phones get a lighter copy of our own sample (a video chosen in the edit panel is left as it is)
    if (small() && /assets\/n\/sample\.mp4$/.test(v.getAttribute("src"))) v.src = v.dataset.small;
    if (small() && /assets\/n\/m-map\.webp$/.test(v.poster)) v.poster = "assets/n/m-map-s.webp";
    // Near the screen: fetch the start of the video, so a tap plays at once
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(en => { if (en[0].isIntersecting) { io.disconnect(); if (v.paused) v.preload = small() ? "metadata" : "auto"; } }, { rootMargin: "300px" });
      io.observe(v);
    }
    b.addEventListener("click", () => { b.hidden = true; v.controls = true; $("#player").classList.add("wait"); v.play().catch(() => $("#player").classList.remove("wait")); v.focus(); });
    v.addEventListener("waiting", () => $("#player").classList.add("wait"));
    ["playing", "pause", "ended", "error"].forEach(e => v.addEventListener(e, () => $("#player").classList.remove("wait")));
    v.addEventListener("ended", () => { v.controls = false; b.hidden = false; v.load(); });
  }

  /* ---------- Photo to cartoon slider ---------- */
  function setupWipe() {
    const w = $("#wipe"), i = $("input", w);
    let touched = false;
    const set = v => { touched = true; i.value = v; w.style.setProperty("--x", v + "%"); };
    i.addEventListener("input", () => set(i.value));
    // Touch or press anywhere on the picture and slide (a phone's own slider only answers on the round knob)
    let on = false, moved = false, x0 = 0, y0 = 0;
    const at = e => { const r = w.getBoundingClientRect(); set(Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)).toFixed(1)); };
    w.addEventListener("pointerdown", e => { on = true; moved = e.pointerType === "mouse"; x0 = e.clientX; y0 = e.clientY; touched = true; try { w.setPointerCapture(e.pointerId); } catch (err) {} if (e.pointerType === "mouse") at(e); });
    w.addEventListener("pointermove", e => { if (!on) return;
      const dx = Math.abs(e.clientX - x0), dy = Math.abs(e.clientY - y0);
      if (!moved && dy > 6 && dy >= dx) { on = false; return; }
      if (moved || dx > 4) { moved = true; at(e); } });
    w.addEventListener("pointerup", e => { if (on && !moved) at(e); on = false; });
    w.addEventListener("pointercancel", () => { on = false; });
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    // Seen for the first time: the line slides once by itself, so parents know it moves
    const io = new IntersectionObserver(en => {
      if (!en[0].isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const go = t => {
        const k = (t - t0) / 2600;
        if (touched) return;
        if (k >= 1) return w.style.setProperty("--x", "50%");
        w.style.setProperty("--x", (50 + 34 * Math.sin(k * Math.PI * 2) * (1 - k * .3)).toFixed(1) + "%");
        requestAnimationFrame(go);
      };
      requestAnimationFrame(go);
    }, { threshold: .6 });
    io.observe(w);
  }

  /* ---------- Hero: pick a video, see it with their name ---------- */
  function setupPicks() {
    const names = { birthday: "Birthday", hero: "Superhero" };
    const show = w => {
      const ready = w === "az" || w === "all";
      $("#hero").dataset.world = w;
      $$("#picks button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.pick === w)));
      $("#heroUpload").hidden = !ready;
      $("#heroWait").hidden = $("#heroSoon").hidden = ready;
      if (!ready) { $("#heroWait").dataset.wait = names[w]; setWait($("#heroWait")); }
    };
    $$("#picks button").forEach(b => b.addEventListener("click", () => {
      show(b.getAttribute("aria-pressed") === "true" ? "all" : b.dataset.pick);
      // the picture is above the stories on a phone: bring it back into view
      if (small()) $("#hero").scrollIntoView({ behavior: still() ? "auto" : "smooth" });
    }));
    // Not ready yet: the parent asks on WhatsApp, we tell them when it is
    const setWait = el => (el.href = `https://wa.me/${C.WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hi Toobi! Please tell me when the ${el.dataset.wait} video is ready.`)}`);
    $$("[data-wait]").forEach(setWait);
    dragScroll($("#moments"));
    // On a phone the three stories take turns by themselves until the parent touches one or types a name. The order button never changes by itself.
    if (!small() || still()) return;
    const hero = $("#hero"), turn = [["all", 7000], ["birthday", 3200], ["hero", 3200]];
    let k = 0, timer = setTimeout(function next() {
      if (!document.hidden && scrollY < innerHeight) hero.dataset.world = turn[k = (k + 1) % 3][0];
      timer = setTimeout(next, turn[k][1]);
    }, 7000);
    const stop = back => { if (!timer) return; clearTimeout(timer); timer = 0; if (back) hero.dataset.world = "all"; };
    $("#picks").addEventListener("click", () => stop(false), true);
    $(".screen").addEventListener("pointerdown", () => stop(false));
    $("#heroName").addEventListener("focus", () => stop(true));
  }

  /* ---------- Photo ---------- */
  const input = $("#photo");
  function setupPhoto() {
    $("#heroUpload").addEventListener("click", () => (locked() ? openStep(3) : input.click()));
    input.addEventListener("change", () => input.files[0] && takePhoto(input.files[0]));
    $("#photoPick").addEventListener("click", () => input.click());
    $("#photoChange").addEventListener("click", () => (locked() ? window.open(askUrl("Hi Toobi! I added the wrong photo for the free cartoon. Can you help me?"), "_blank", "noopener") : input.click()));
    const drop = $("#drop");
    ["dragenter", "dragover"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("drag"); }));
    ["dragleave", "drop"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("drag"); }));
    drop.addEventListener("drop", e => e.dataTransfer.files[0] && takePhoto(e.dataTransfer.files[0]));
  }

  async function takePhoto(file) {
    if (locked()) return openStep(3);                         // one photo, one cartoon
    const err = $('[data-for="photo"]');
    err.textContent = "";
    // A photo we can't use: open the photo step with the message
    const fail = text => { openStep(1); err.textContent = text; };
    if (!file.type.startsWith("image/") && !/\.(heic|heif)$/i.test(file.name)) {
      return fail("Please choose a photo (JPG or PNG).");
    }
    if (file.size > 15 * 1024 * 1024) {
      return fail("That photo is too big. Please choose one under 15 MB.");
    }
    try {
      state.photo = await resize(file, 1600);
    } catch (e) {
      return fail("We couldn't open that photo. Please choose a JPG or PNG (on iPhone: share as 'Most Compatible').");
    }
    const img = $("#photoPreview");
    img.src = state.photo; img.alt = "Your child's photo"; img.hidden = false;
    $("#dropEmpty").hidden = true;
    $("#photoGuide").hidden = true;
    $("#photoMini").src = state.photo;
    $("#photoNext").hidden = false;
    const pick = $("#photoPick");
    pick.textContent = "Change photo"; pick.classList.replace("btn-pay", "btn-ghost");
    $("#owPhoto").src = state.photo; $("#owPrint").hidden = false;
    $("#owNote").textContent = "This seat is theirs.";
    if (window.toobiGift) window.toobiGift(state.photo);
    step("photo");
    openStep(2); // photo is in: straight to the details, no scrolling
  }

  function resize(file, max) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/jpeg", 0.88));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("decode")); };
      img.src = url;
    });
  }

  /* ---------- Steps ---------- */
  function goStep(n) {
    state.step = n;
    $$(".panel[data-step]").forEach(p => (p.hidden = Number(p.dataset.step) !== n));
    $$(".progress li").forEach((li, i) => {
      li.classList.toggle("on", i + 1 === n);
      li.classList.toggle("done", i + 1 < n);
    });
    $("#stepNum").textContent = n;
    $("#stepName").textContent = ["Photo", "Details", "Cartoon", "Pay"][n - 1];
    if (n > 1) setPlates(cleanName());
    if (n === 2) showDetails();
    if (n === 3) showFree();
    if (n === 4) { setMarket(state.home === "india" && /^91/.test(phoneDigits()) ? "india" : "intl"); renderSummary(); prepareOrder(); }
  }

  /* ---------- Order window ----------
     Every step is one entry in the browser history, so the phone's own Back goes one step back
     and never leaves the site with a half-filled form. */
  const win = $("#orderWin");
  let opener = null;
  function openStep(n, direct = false) {
    const now = win.hidden ? 0 : state.step;
    if (n < now && now === 4 && history.state?.direct && n >= 2) return history.back();
    if (n < now) return history.go(n - now);            // popstate shows the step
    for (let s = locked() ? Math.max(now + 1, 2) : now + 1; s <= n; s++) {      // the photo step is over once there is a cartoon
      const depth = ((history.state && history.state.depth) || 0) + 1;
      if (direct && s === 3) continue; // Back from direct checkout must never request a cartoon.
      history.pushState({ win: s, depth, direct }, "");
    }
    showStep(n);
  }
  function showStep(n) {
    if (win.hidden) {
      opener = document.activeElement;
      win.hidden = false;
      step("order");
      document.documentElement.classList.add("win-open");
      $$(".topbar, main, .footer, .sticky-cta, .wa-fab").forEach(el => (el.inert = true));
      fitWin();
    }
    goStep(n);
    $("#orderForm").scrollTop = 0;
    win.focus({ preventScroll: true });
  }
  function hideWin() {
    if (win.hidden) return;
    win.hidden = true;
    document.documentElement.classList.remove("win-open");
    $$(".topbar, main, .footer, .sticky-cta, .wa-fab").forEach(el => (el.inert = false));
    if (opener && opener.focus) opener.focus({ preventScroll: true });
  }
  // Keep the window inside the part of the screen the phone keyboard leaves free
  function fitWin() {
    const v = window.visualViewport;
    if (!v || win.hidden || v.scale > 1.01) return;
    win.style.height = v.height + "px";
    win.style.top = v.offsetTop + "px";
    const box = document.activeElement;
    if (box && box.matches("#orderForm .field input")) box.scrollIntoView({ block: "center" });
  }
  function setupWin() {
    $$('a[href="#order"]').forEach(a => a.addEventListener("click", e => { e.preventDefault(); openStep(locked() ? 3 : state.photo ? 2 : 1); }));
    const close = () => history.go(-((history.state && history.state.depth) || 1));
    $("#orderClose").addEventListener("click", close);
    win.addEventListener("keydown", e => e.key === "Escape" && close());
    window.addEventListener("popstate", e => {
      const n = e.state && e.state.win;
      if (n) showStep(locked() ? Math.max(n, 2) : state.photo ? n : 1); else hideWin();
    });
    if (window.visualViewport) ["resize", "scroll"].forEach(ev => visualViewport.addEventListener(ev, fitWin));
    // "Make my video" on the policy pages links to index.html#order
    if (location.hash === "#order" && !history.state) openStep(locked() ? 3 : 1);
    if (state.free && state.free.link) openStep(3);          // came from the link in our WhatsApp message
  }

  const validName = name => /^[A-Za-z][A-Za-z .'-]*$/.test(name);
  const cleanName = () => $("#childName").value.trim().replace(/\s+/g, " ");
  /* ---------- WhatsApp number: the right count of digits for its country ----------
     code: [name, fewest digits, most digits after the code, what a mobile starts with] */
  const PHONE = {
    91: ["India", 10, 10, /^[6-9]/], 971: ["UAE", 9, 9, /^5/], 966: ["Saudi", 9, 9, /^5/], 974: ["Qatar", 8, 8], 965: ["Kuwait", 8, 8],
    968: ["Oman", 8, 8], 973: ["Bahrain", 8, 8], 1: ["US / Canada", 10, 10, /^[2-9]/], 44: ["UK", 10, 10, /^7/], 353: ["Ireland", 9, 9, /^8/],
    61: ["Australia", 9, 9, /^4/], 64: ["New Zealand", 8, 10, /^2/], 65: ["Singapore", 8, 8, /^[89]/], 60: ["Malaysia", 9, 10, /^1/],
    49: ["Germany", 10, 11, /^1/], 33: ["France", 9, 9, /^[67]/], 39: ["Italy", 9, 10, /^3/], 34: ["Spain", 9, 9, /^[67]/], 31: ["Netherlands", 9, 9, /^6/],
    41: ["Switzerland", 9, 9, /^7/], 46: ["Sweden", 9, 9, /^7/], 47: ["Norway", 8, 8], 45: ["Denmark", 8, 8], 92: ["Pakistan", 10, 10, /^3/],
    94: ["Sri Lanka", 9, 9, /^7/], 880: ["Bangladesh", 10, 10, /^1/], 977: ["Nepal", 10, 10, /^9/], 27: ["South Africa", 9, 9], 254: ["Kenya", 9, 9],
    234: ["Nigeria", 10, 10], 81: ["Japan", 10, 10], 82: ["South Korea", 9, 10], 86: ["China", 11, 11, /^1/], 852: ["Hong Kong", 8, 8],
    62: ["Indonesia", 9, 12, /^8/], 63: ["Philippines", 10, 10, /^9/], 66: ["Thailand", 9, 9],
  };
  // -> { digits: "919876543210", show: "+91 9876543210" } or { error: "..." }
  function readPhone() {
    const raw = $("#whatsapp").value.replace(/[\u200e\u200f\u061c]/g, "")
      .replace(/[٠-٩۰-۹]/g, ch => String(ch.charCodeAt(0) & 15)).trim();
    let d = raw.replace(/\D/g, "");
    if (!d) return { error: "Please type your WhatsApp number." };
    if (/[^\d\s()+.\-]/.test(raw)) return { error: "Please use only digits in the WhatsApp number." };
    const abroad = /^(\+|00)/.test(raw);
    d = abroad ? d.replace(/^00/, "") : d;
    if (uaePhone && !abroad && /^0?5[0-9]{8}$/.test(d)) {
      d = "971" + d.slice(-9);
    } else if (!abroad && state.home === "india") {
      // Indian parents type 10 digits, sometimes with 0 or 91 in front
      d = "91" + (d.length === 12 && d.startsWith("91") ? d.slice(2) : d.replace(/^0/, ""));
    }
    const code = [3, 2, 1].map(n => d.slice(0, n)).find(c => PHONE[c]);
    if (!code) {
      return abroad && d.length >= 10 && d.length <= 15 ? { digits: d, show: "+" + d }
        : { error: "Please start with + and your country code, for example +971 50 123 4567." };
    }
    const [name, min, max, start] = PHONE[code];
    const rest = d.slice(code.length).replace(/^0/, "");
    const need = min === max ? min : min + " to " + max;
    if (rest.length < min) return { error: `This number is too short. Numbers in ${name} have ${need} digits, you typed ${rest.length}.` };
    if (rest.length > max) return { error: `This number is too long. Numbers in ${name} have ${need} digits, you typed ${rest.length}.` };
    if ((start && !start.test(rest)) || /^(\d)\1+$/.test(rest)) return { error: "This doesn't look like a real mobile number. Please check it." };
    return { digits: code + rest, show: "+" + code + " " + rest };
  }
  const phoneDigits = () => readPhone().digits || "";

  /* ---------- Email: catches missing .com, typing slips and addresses that don't exist ---------- */
  const MAILS = ["gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "icloud.com", "rediffmail.com"];
  const KNOWN = [...MAILS, "ymail.com", "mail.com", "email.com", "live.com", "msn.com", "me.com", "mac.com", "aol.com", "googlemail.com", "yahoo.co.in", "yahoo.in", "yahoo.co.uk", "hotmail.co.uk", "outlook.in", "proton.me", "protonmail.com", "zoho.com", "gmx.com"];
  // One slip apart: a letter missing, extra, wrong, or two swapped
  function oneSlip(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    const A = a.slice(i), B = b.slice(i);
    return A.slice(1) === B.slice(1) || A.slice(1) === B || A === B.slice(1) || (A[0] === B[1] && A[1] === B[0] && A.slice(2) === B.slice(2));
  }
  function readEmail() {
    const v = $("#email").value.trim(), at = v.lastIndexOf("@");
    if (!v) return { error: "Please type your email address." };
    if (at < 1) return { error: "The email needs an @, for example name@gmail.com." };
    const user = v.slice(0, at), dom = v.slice(at + 1).toLowerCase();
    if (!KNOWN.includes(dom)) {
      const base = dom.split(".")[0];
      const guess = MAILS.find(x => oneSlip(dom, x) || (base === "gmail" && x === "gmail.com") || (!dom.includes(".") && (x.split(".")[0] === dom || oneSlip(dom, x.split(".")[0]))));
      if (guess) return { error: `Please check the email. Did you mean ${user}@${guess}?`, fix: user + "@" + guess };
    }
    if (!/^[A-Za-z0-9._%+'-]+$/.test(user) || /^\.|\.$|\.\./.test(user) || !/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(dom)) {
      return { error: "This email is not complete. It should look like name@gmail.com." };
    }
    if (dom === "gmail.com" && user.split("+")[0].replace(/\./g, "").length < 6) return { error: "This Gmail address is too short. Please check it." };
    return { email: user + "@" + dom, dom };
  }
  // Does this mail domain exist? Only the part after @ is looked up. No answer in time = let them pass.
  const domains = {};
  function domainExists(dom) {
    if (KNOWN.includes(dom)) return Promise.resolve(true);
    const ask = type => fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(dom)}&type=${type}`, { headers: { accept: "application/dns-json" } }).then(r => r.json());
    return domains[dom] = domains[dom] || Promise.race([
      ask("MX").then(async r => r.Status === 3 ? false : r.Status !== 0 || (r.Answer || []).some(a => a.type === 15 && !/^0 \.$/.test(a.data)) || ((await ask("A")).Answer || []).length > 0),
      new Promise(ok => setTimeout(() => ok(true), 3000)),
    ]).catch(() => true);
  }

  // Shows what is wrong and marks the box
  function detailsError(box, r) {
    const e = $('[data-for="details"]');
    e.textContent = r.error;
    if (r.fix) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "fix"; b.textContent = "Yes, use it";
      b.addEventListener("click", () => { $("#email").value = r.fix; clearDetails(); });
      e.append(" ", b);
    }
    box.setAttribute("aria-invalid", "true");
    box.focus({ preventScroll: true });
    box.scrollIntoView({ block: "center" });
    return false;
  }
  function clearDetails() {
    $('[data-for="details"]').textContent = "";
    $$("#childName, #whatsapp, #email, #consentParent").forEach(b => b.removeAttribute("aria-invalid"));
    $("#consentBox").classList.remove("miss");
  }
  // Validate the same details and consent for either route.
  async function detailsNext(direct = false) {
    const preview = $("#detailsNext"), video = $("#directVideo");
    if (preview.disabled || !validate(2)) return;
    const { email, dom } = readEmail();
    preview.disabled = video.disabled = true;
    let real;
    try { real = await domainExists(dom); }
    finally { preview.disabled = video.disabled = false; }
    if (state.step !== 2 || win.hidden || readEmail().email !== email || !validate(2)) return;
    if (!real) return detailsError($("#email"), { error: `We can't find “${dom}”. Please check the part after @.` });
    step("details");
    if (locked()) keepFree();
    if (direct || (locked() && toPay)) { toPay = false; return openStep(4, true); }
    if (state.none?.why === "failed") state.none = null;
    openStep(3);
  }

  function validate(step) {
    if (step === 1) {
      if (!state.photo && !ready()) { $('[data-for="photo"]').textContent = "Please add your child's photo first."; return false; }
      return true;
    }
    if (step === 2) {
      clearDetails();
      const name = cleanName();
      if (!validName(name)) return detailsError($("#childName"), { error: "Please type your child's name in English letters (A–Z)." });
      const ph = readPhone();
      if (ph.error) return detailsError($("#whatsapp"), ph);
      const em = readEmail();
      if (em.error) return detailsError($("#email"), em);
      if (!$("#consentParent").checked) { $("#consentBox").classList.add("miss"); return detailsError($("#consentParent"), { error: "Please tick the box to say you are the parent." }); }
      return true;
    }
  }

  function esc(s) { return s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

  function renderSummary() {
    const mk = m(), live = offerLive();
    $("#summary").innerHTML = `
      <div class="sum-who"><img src="${ready() ? state.free.image : state.photo}" alt=""><span><b>${esc(cleanName())}'s A to Z Ride</b><small>A 2-minute video</small></span></div>
      <dl>
        ${live ? `<dt>Price</dt><dd>${fmt(mk, mk.was)}</dd><dt>New Year offer</dt><dd>−${fmt(mk, mk.was - price())}</dd>` : ""}
        <dt class="total">Total</dt><dd class="total">${fmt(mk, price())}</dd>
      </dl>
      ${state.home === "india" && state.market !== "india" ? '<p class="sum-usd">Your WhatsApp number is from outside India, so the price is in US dollars.</p>' : ""}
      <p class="sum-to"><span>We send it to <b>${esc(readPhone().show || "")}</b> on WhatsApp and to ${esc(readEmail().email || "")}</span> <button type="button" class="fix" id="sumEdit">Change</button></p>`;
    $("#onlyFor").textContent = cleanName();
    $("#sumEdit").addEventListener("click", () => openStep(2));
  }

  /* Roughly which state the order comes from (functions/where.js). Never waited for: without an answer the order goes out as usual. */
  let homeState = "";
  function findState() {
    try { if (localStorage.getItem("toobiNoAds") === "1") return; } catch (err) {}   // switched off on the Privacy page
    fetch("/where", { cache: "no-store" }).then(r => r.json()).then(d => { homeState = String(d.state || "").slice(0, 60); placeSeen(homeState); }).catch(() => {});
  }

  function setupForm() {
    const form = $("#orderForm");
    // Speed: as soon as the parent starts the form, wake the order server (it sleeps when idle)
    // and load Razorpay's checkout, so "Pay" opens the payment quickly.
    let warmed = false;
    const warm = () => {
      if (warmed || !C.ORDER_ENDPOINT) return;
      warmed = true;
      fetch(C.ORDER_ENDPOINT, { mode: "no-cors", cache: "no-store" }).catch(() => {});
      findState();
      if (state.market === "india") loadCheckout().catch(() => {});
    };
    ["pointerdown", "focusin", "change"].forEach(ev => form.addEventListener(ev, warm, { once: true, passive: true }));
    $("#childName").addEventListener("input", () => ($("#nameCount").textContent = cleanName().length));
    $$("[data-next]").forEach(b => b.addEventListener("click", () => (state.step === 2 ? detailsNext() : validate(state.step) && openStep(state.step + 1))));
    $$("[data-back]").forEach(b => b.addEventListener("click", () => openStep(state.step - 1)));
    $$("#childName, #whatsapp, #email").forEach(b => b.addEventListener("input", clearDetails));
    // "Next" / "Go" on the phone keyboard: next box, and after the last one the next step
    const boxes = [$("#childName"), $("#whatsapp"), $("#email")];
    boxes.forEach((b, i) => b.addEventListener("keydown", e => {
      if (e.key !== "Enter" || e.isComposing) return;
      e.preventDefault();
      if (boxes[i + 1]) return boxes[i + 1].focus();
      b.blur(); $("#consentParent").focus();
    }));
    $("#directVideo").addEventListener("click", () => detailsNext(true));
    $("#consentParent").addEventListener("change", clearDetails);
    $("#freeRetry").addEventListener("click", () => {
      if (locked() || !state.none || state.none.why !== "failed") return;
      if (!state.photo) return openStep(1);
      if (!validate(2)) return openStep(2);
      state.none = null;
      showFree();
    });
    $("#freeNext").addEventListener("click", () => {
      if (!validate(2)) { toPay = true; $('[data-for="details"]').dataset.keep = "1"; return openStep(2); }      // opened from our WhatsApp link: the number is not known here
      openStep(4);
    });
    boxesTyped();

    form.addEventListener("submit", async e => {
      e.preventDefault();
      if (state.step !== 4) return;
      if (!validate(1)) return openStep(1);
      if (!validate(2)) return openStep(2);
      const mk = m();
      const order = {
        childName: cleanName(),
        language: "english",
        market: state.market,
        amount: price(),
        currency: mk.currency.trim(),
        whatsapp: "+" + phoneDigits(),
        email: readEmail().email,
        consentParent: true,
        consentPrivacy: true,
        consentAt: new Date().toISOString(),
        state: homeState,
        from: window.toobiFrom || "", // which ad or site brought the parent (pixel.js)
        ...(ready() ? { preview: { key: state.free.key } } : { photo: state.photo, ...(locked() ? { pendingPreview: { key: state.free.key } } : {}) }), // keep the pending preview linked to the order
      };

      // The thanks page greets the child by name. Only the name is kept, never the photo.
      try { sessionStorage.setItem("toobiChild", order.childName); } catch (err) {}

      if (!C.ORDER_ENDPOINT) { window.location.href = "thanks.html?demo=1"; return; }

      const btn = $("#payBtn");
      btn.disabled = true; btn.textContent = "Saving your order…";
      try {
        // text/plain avoids a CORS preflight, which Google Apps Script does not answer.
        const again = state.market !== "india" && openPay && openPay.key === payKey(order) && Date.now() - openPay.at < 20 * 36e5;
        if (again) { btn.textContent = "Opening payment…"; window.location.href = openPay.url; return; }
        const ready = mk.provider === "razorpay" && await prepareOrder();
        if (ready) return openCheckout(ready.orderId, ready.razorpay, order, btn, mk, () => saveOrder(order, ready));
        const res = await fetch(C.ORDER_ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(state.market === "india" ? order : Object.assign({ dodo: 1 }, order)) });
        const data = await res.json();
        if (!data.ok || !data.orderId) throw new Error(data.error || "save failed");
        if (data.razorpay) return openCheckout(data.orderId, data.razorpay, order, btn, mk);
        if (data.dodo && isPayPage(data.dodo.url)) {
          // Dodo's own payment page. The parent comes back to thanks?order=…&pay=dodo, or here with pay=back.
          openPay = { key: payKey(order), url: data.dodo.url, at: Date.now() };
          keepOrder({ id: data.orderId, rzp: data.dodo.session, url: data.dodo.url, name: order.childName, at: Date.now(), amount: order.amount * 100, currency: "USD" });
          try { sessionStorage.setItem("toobiWa", C.WHATSAPP_NUMBER || ""); } catch (err) {}
          btn.textContent = "Opening payment…";
          if (window.fbq) {                                    // only where ads are measured; a moment so it is sent before we leave
            window.toobiTrack("InitiateCheckout", { value: order.amount, currency: "USD", num_items: 1 }, data.orderId + "-start");
            await new Promise(r => setTimeout(r, 350));
          }
          step("pay");
          window.location.href = data.dodo.url;
          return;
        }
        const payUrl = buildPayUrl(mk, data.orderId, order);
        if (!payUrl) return showDone(data.orderId, false);
        btn.textContent = "Opening payment…";
        window.location.href = payUrl;
      } catch (err) {
        btn.disabled = false; btn.textContent = "Pay " + fmt(mk, price());
        $('[data-for="consent"]').textContent = "Sorry, something went wrong saving your order. Please try again, or message us on WhatsApp.";
      }
    });
  }

  /* Outside India: the payment page of the order just saved, so a second tap on Pay never saves the order twice */
  let openPay = null;
  const payKey = o => [o.childName, o.whatsapp, o.email, state.photo || (o.preview ? o.preview.key : o.pendingPreview ? o.pendingPreview.key : o.photo)].join("|");
  const isPayPage = u => { try { const x = new URL(u); return x.protocol === "https:" && /(^|\.)dodopayments\.com$/.test(x.hostname); } catch (err) { return false; } };

  /* Speed: at the last step the server makes an order number and a Razorpay order in advance (no personal data is
     sent), so "Pay" opens the payment at once. The details and photo go out when Pay is tapped, behind the payment. */
  let prepared = null;
  function prepareOrder() {
    if (state.market !== "india" || !C.ORDER_ENDPOINT) return Promise.resolve(null);
    if (prepared && Date.now() - prepared.at < 30 * 60000) return prepared.order;
    const mine = prepared = { at: Date.now() };
    mine.order = post({ action: "prepare" }).then(d => (d.ok && d.razorpay ? d : null)).catch(() => null)
      .then(d => { if (!d && prepared === mine) prepared = null; return d; });
    return mine.order;
  }
  function post(data) {
    return fetch(C.ORDER_ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(data) }).then(r => r.json());
  }
  // True once the server has the order. Tries again on a bad connection; the server ignores repeats.
  async function saveOrder(order, p) {
    const data = Object.assign({}, order, { prepared: { orderId: p.orderId, rzpOrder: p.razorpay.orderId, proof: p.proof } });
    for (let i = 0; i < 4; i++) {
      if (i) await new Promise(r => setTimeout(r, 1500 * i));
      try { if ((await post(data)).ok) return true; } catch (err) {}
    }
    return false;
  }

  /* Razorpay Checkout opens on this page. The server made the Razorpay order and checks the signature. */
  function loadCheckout() {
    if (window.Razorpay) return Promise.resolve();
    return new Promise((ok, fail) => {
      const s = document.createElement("script");
      s.src = "https://checkout.razorpay.com/v1/checkout.js";
      s.onload = ok; s.onerror = fail;
      document.head.appendChild(s);
    });
  }

  /* The browser inside Instagram and Facebook cannot open the extra window that netbanking and some cards need, so Razorpay
     hides them there. In those browsers the bank page opens in this same window and Razorpay sends the parent to /paid (functions/paid.js). */
  const inApp = () => /Instagram|FBAN|FBAV|FB_IAB/i.test(navigator.userAgent);

  async function openCheckout(orderId, rz, o, btn, mk, save) {
    const bar = btn.closest(".unpaid");                       // "Pay now" on the home page, after coming back without paying
    const reset = msg => {
      btn.disabled = false; btn.textContent = bar ? "Pay now" : "Pay " + fmt(mk, price());
      if (!bar) $('[data-for="consent"]').textContent = msg || "";
      else if (msg) $("p", bar).textContent = msg;
    };
    const sameWindow = inApp();
    // The parent may leave this page for the bank, so here the order must be with us before the payment opens.
    if (sameWindow && save) {
      if (!(await save())) { prepared = null; return reset("Sorry, we couldn't save your order. Please check your internet and tap Pay again."); }
      save = null;
    }
    try { await loadCheckout(); } catch (err) { return reset("Payment page didn't load. Please check your internet and try again."); }
    btn.textContent = "Opening payment…";
    let paid = false, saveFailed = false, left = false;
    keepOrder({ id: orderId, rzp: rz.orderId, name: o.childName, at: Date.now(), amount: rz.amount, currency: rz.currency, key: sameWindow ? rz.key : "" });
    // Back from Google Pay or another payment app: ask our server, which asks Razorpay. Often faster than the checkout itself.
    const back = async () => {
      if (document.hidden) { left = true; return; }
      if (!left) return;
      left = false;
      for (let i = 0; i < 20 && !paid && !document.hidden; i++) {
        const s = await askPaid(orderId, rz.orderId);
        if (s.paid && !paid) {
          paid = true; prepared = null; btn.onclick = null;
          try { rzp.close(); } catch (err) {}
          return goThanks(orderId, s.busy);
        }
        await new Promise(r => setTimeout(r, 3000));
      }
    };
    document.addEventListener("visibilitychange", back);
    // Back from the bank page with the phone's Back button: start the home page again, which checks the payment and offers "Pay now".
    if (sameWindow) window.addEventListener("pageshow", e => { if (e.persisted && !paid) location.replace("./?pay=back"); });
    const thanks = "thanks?order=" + encodeURIComponent(orderId);
    try { sessionStorage.setItem("toobiWa", C.WHATSAPP_NUMBER || ""); } catch (err) {}
    [thanks, "assets/n/car-empty.webp"].forEach(href => {          // so the thank-you page is there at once
      const l = document.createElement("link"); l.rel = "prefetch"; l.href = href; document.head.appendChild(l);
    });
    const rzp = new window.Razorpay({
      ...(sameWindow ? { callback_url: location.origin + "/paid?order=" + encodeURIComponent(orderId), redirect: true } : {}),
      key: rz.key,
      order_id: rz.orderId,
      amount: rz.amount,
      currency: rz.currency,
      name: "Toobi",
      description: "A to Z Ride for " + o.childName,
      image: new URL("assets/favicon.svg", location.href).href,
      prefill: { email: o.email, contact: o.whatsapp },
      notes: { order_id: orderId },
      theme: { color: "#1B2747" },
      handler: async r => {
        if (paid) return;
        paid = true;
        prepared = null; btn.onclick = null;                   // the next order gets its own number
        showPaid();
        // Go to the thanks page at once. It confirms the payment with the server in the background
        // (the server check is slow; the parent shouldn't wait on it).
        const verify = JSON.stringify({ action: "verify", orderId, ...r });
        try { sessionStorage.setItem("toobiVerify", verify); } catch (err) {}
        // The order must be with us before leaving this page (it nearly always is by now).
        if (save && !(await saved)) await save();
        try { fetch(C.ORDER_ENDPOINT, { method: "POST", keepalive: true, headers: { "Content-Type": "text/plain;charset=utf-8" }, body: verify }); } catch (err) {}
        goThanks(orderId);
      },
      modal: { ondismiss: () => !paid && !saveFailed && reset("Payment not finished. Tap Pay to try again. Your order " + orderId + " is saved.") },
    });
    rzp.on("payment.failed", () => reset("The payment didn't go through. Please try again or use another method."));
    // Retry reuses the same Razorpay order instead of saving a new one.
    btn.onclick = ev => { if (!btn.disabled) { ev.preventDefault(); btn.disabled = true; rzp.open(); } };
    rzp.open();
    step("pay");
    if (window.toobiTrack) window.toobiTrack("InitiateCheckout", { value: rz.amount / 100, currency: rz.currency, num_items: 1 }, orderId + "-start");
    const saved = save ? save() : null;
    if (saved && !(await saved) && !paid) {                    // never take money for an order we don't have
      saveFailed = true; prepared = null; btn.onclick = null;
      try { rzp.close(); } catch (err) {}
      reset("Sorry, we couldn't save your order. Please check your internet and tap Pay again.");
    }
  }

  /* ---------- The parent's last order, remembered on this phone (number and first name only) ---------- */
  function keepOrder(o) { try { localStorage.setItem("toobiOrder", JSON.stringify(o)); } catch (err) {} }
  function lastOrder() { try { return JSON.parse(localStorage.getItem("toobiOrder")); } catch (err) { return null; } }
  const askPaid = (orderId, rzpOrder) => post({ action: "status", orderId, rzpOrder }).catch(() => ({}));
  function goThanks(orderId, busy) {
    const o = lastOrder();
    if (o && o.id === orderId) keepOrder(Object.assign({}, o, { paid: Date.now() }));
    forgetFree();                                            // the next order is for another child
    try { if (busy) sessionStorage.setItem("toobiBusy:" + orderId, "1"); } catch (err) {}
    if (!$(".paid-now")) showPaid();
    window.location.href = "thanks?order=" + encodeURIComponent(orderId);
  }
  // Paid in another app, then opened the website again: find the payment and show the waiting page.
  async function resumeOrder() {
    const o = lastOrder(), pay = new URLSearchParams(location.search).get("pay"), back = pay === "back";
    if (pay) history.replaceState(null, "", location.pathname);   // the address must not keep the payment details
    if (!C.ORDER_ENDPOINT || !o || !o.rzp || o.paid || Date.now() - o.at > 864e5) return;
    if (back) showUnpaid(o);
    let note;
    if (!back && Date.now() - o.at < 30 * 60000) {
      note = document.createElement("p");
      note.className = "pay-check"; note.setAttribute("role", "status"); note.textContent = "Checking your payment…";
      document.body.appendChild(note);
    }
    for (let i = 0; i < 4; i++) {
      if (i) await new Promise(r => setTimeout(r, 4000));
      const now = lastOrder();
      if (state.photo || !now || now.id !== o.id || now.paid) break;   // they are busy with something new
      if ((await askPaid(o.id, o.rzp).then(s => { if (s.paid && !state.photo) { goThanks(o.id, s.busy); return true; } }))) return;
      if (pay !== "wait" && (isPayPage(o.url) || (back && o.key)) && !state.photo) { if (note) note.remove(); showUnpaid(o); }   // offer Pay again at once, keep asking
    }
    if (note) note.remove();
    const now = lastOrder();
    if (!state.photo && now && now.id === o.id && !now.paid) showUnpaid(o);
  }
  // Left the payment page (Dodo, or a bank page from Instagram and Facebook) without paying. The order is saved, so one tap opens the same payment again.
  function showUnpaid(o) {
    if (!(isPayPage(o.url) || o.key) || $(".unpaid") || Date.now() - o.at > 23 * 36e5) return;   // Dodo closes the page after 24 hours
    const d = document.createElement("div");
    d.className = "unpaid"; d.setAttribute("role", "status");
    d.innerHTML = `<p><b>Payment not finished</b>Your order ${esc(o.id)} is saved.</p>${o.key ? '<a class="btn btn-pay" href="#" role="button">Pay now</a>' : `<a class="btn btn-pay" href="${esc(o.url)}">Pay now</a>`}<button type="button" aria-label="Close">×</button>`;
    if (o.key) $(".btn-pay", d).onclick = e => {              // Razorpay's own order again: it can be paid only once
      const b = e.currentTarget;
      e.preventDefault();
      if (b.disabled) return;
      b.disabled = true; b.textContent = "Opening payment…";
      openCheckout(o.id, { key: o.key, orderId: o.rzp, amount: o.amount, currency: o.currency }, { childName: o.name, email: "", whatsapp: "" }, b, m());
    };
    $("[aria-label=Close]", d).addEventListener("click", () => { d.remove(); const n = lastOrder(); if (n && n.id === o.id) keepOrder(Object.assign({}, n, { url: "", key: "" })); });
    document.body.appendChild(d);
  }

  /* ---------- Free cartoon ----------
     One photo and the details go to our server once and the cartoon comes back. After that the photo cannot be changed on the site and no
     second cartoon can be made: anything else is done by us on WhatsApp. The secret key of the cartoon and the details stay on this phone
     for 6 days, so the form fills itself. The photo and the picture are never stored here: the picture is fetched again with the key. */
  const FREE = "toobiFree", FREE_DAYS = 6;
  let toPay = false;                                          // "Create their video" was tapped, but the number is still missing
  const locked = () => !!state.free;                          // a cartoon is being made or is there
  const ready = () => !!(state.free && state.free.image);
  function lastFree() {
    try { const f = JSON.parse(localStorage.getItem(FREE)); return f && Date.now() - f.at < FREE_DAYS * 864e5 ? f : null; } catch (err) { return null; }
  }
  function keepFree() {
    if (!state.free) return;
    try { localStorage.setItem(FREE, JSON.stringify({ key: state.free.key, at: state.free.at, name: cleanName(), whatsapp: $("#whatsapp").value.trim(), email: $("#email").value.trim(), parent: $("#consentParent").checked })); } catch (err) {}
  }
  function forgetFree() { state.free = null; try { localStorage.removeItem(FREE); } catch (err) {} freeButtons(); }

  /* On page load: a cartoon made on this phone, or the one in our WhatsApp link */
  function setupFree() {
    const link = window.toobiCartoon, mine = lastFree();
    const f = mine && (!link || mine.key === link) ? mine : null;
    if ((!link && !f) || !C.ORDER_ENDPOINT) return;
    state.free = { key: link || f.key, at: f ? f.at : Date.now(), link: !!link, old: true };
    if (f) {
      $("#childName").value = f.name || ""; $("#heroName").value = f.name || ""; $("#whatsapp").value = f.whatsapp || ""; $("#email").value = f.email || "";
      $("#consentParent").checked = f.parent === true;
      $("#nameCount").textContent = cleanName().length;
    }
    waitFree(state.free);
  }

  function askFree() {
    const phone = phoneDigits();
    if (state.none && state.none.phone === phone) return;     // already answered for this number
    state.none = null;
    if (!C.ORDER_ENDPOINT) { state.none = { why: "full", phone }; return; }
    const f = state.free = { key: [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join(""), at: Date.now() };
    keepFree();                                               // before sending: closing the page now must not lose the cartoon
    const data = { action: "preview", key: f.key, childName: cleanName(), whatsapp: "+" + phone, email: readEmail().email, market: state.home === "india" && /^91/.test(phone) ? "india" : "intl",
      consentParent: true, consentPrivacy: true, consentAt: new Date().toISOString(), state: homeState, from: window.toobiFrom || "", photo: state.photo };
    (async () => {
      for (let i = 0; i < 3 && state.free === f; i++) {       // the same key: sending again never makes a second one
        if (i) await new Promise(r => setTimeout(r, 2500 * i));
        const d = await post(data).catch(() => null);
        if (state.free !== f) return;
        if (!d) continue;
        if (d.ok && d.wait) return waitFree(f);
        return noFree(d.none || "failed");
      }
      if (state.free === f) noFree("failed");
    })();
  }

  /* Asks every 4 seconds until the cartoon is there */
  async function waitFree(f) {
    const until = Date.now() + 5 * 60000;
    let bad = 0;
    while (state.free === f && Date.now() < until && bad < 12) {
      const d = await post({ action: "previewGet", key: f.key }).catch(() => null);
      if (state.free !== f) return;
      if (d && d.ok && d.image) {
        f.image = d.image; f.id = d.id;
        if (!cleanName()) { $("#childName").value = $("#heroName").value = d.name; $("#nameCount").textContent = cleanName().length; }
        setPlates(cleanName());
        if (!f.old) step("cartoon");
        renderPrices(); freeButtons();
        if (!win.hidden && state.step === 3) showFree();
        if (!win.hidden && state.step === 2) showDetails();
        return;
      }
      if (d && d.ok && d.gone) return f.old ? dropFree() : noFree("failed");
      if (d && d.ok && d.none) return noFree(d.none);
      if (!d || !d.ok) bad++;
      await new Promise(r => setTimeout(r, 4000));
    }
    if (state.free === f) noFree("failed");
  }
  /* The cartoon was deleted after 7 days: start again with a photo, the details stay filled */
  function dropFree() { forgetFree(); renderPrices(); if (!win.hidden && !state.photo) goStep(1); }
  function noFree(why) {
    state.none = { why, phone: phoneDigits() };
    forgetFree(); renderPrices();
    if (win.hidden) return;
    if (!state.photo) return goStep(1);
    if (state.step === 3) showFree();
  }

  const askUrl = text => `https://wa.me/${encodeURIComponent(C.WHATSAPP_NUMBER)}?text=${encodeURIComponent(text)}`;
  const LINES = ["Looking at that lovely smile…", "Drawing the hair…", "Finding the right clothes…", "Adding a little sparkle to the eyes…", "Almost there…"];
  let barTimer = 0;
  function showFree() {
    if (!locked()) askFree();
    const name = cleanName() || "your child", box = $("#free"), is = ready() ? "ready" : locked() ? "making" : "none";
    box.dataset.is = is;
    box.querySelector(".free-pic").hidden = is === "none";
    $("#freeRetry").hidden = !(is === "none" && state.none.why === "failed");
    $("#freePhoto").hidden = is !== "making" || !state.photo; if (state.photo) $("#freePhoto").src = state.photo;
    $("#freeImg").hidden = is !== "ready";
    $("#freeNext").hidden = is === "making" && !state.photo;
    $("#freeWaitNote").hidden = is !== "making" || !state.photo;
    clearInterval(barTimer);
    const text = t => ($("#freeText").textContent = t);
    if (is === "ready") {
      const img = $("#freeImg");
      if (img.src !== state.free.image) img.src = state.free.image;
      img.alt = name + " as a cartoon";
      $("#freeTitle").textContent = "Meet " + name + "!";
      text("Next, " + name + " drives the little red car from A to Z. No payment yet: you see the price first.");
      $("#freeNext").textContent = "Make " + name + "'s video";
      $("#freeHelp").textContent = "Not right?";
      $("#freeWa").href = askUrl(`Hi Toobi! I saw ${name}'s cartoon (${state.free.id}) and something is not right. Can you help me?`);
    } else if (is === "making") {
      $("#freeTitle").textContent = "Making " + name + "'s cartoon";
      $("#freeNext").textContent = "Skip wait and order video";
      const bar = $(".free-bar"), go = () => {
        const t = (Date.now() - state.free.at) / 1000, v = Math.round(96 * (1 - Math.exp(-t / 40)));
        $("i", bar).style.width = v + "%"; bar.setAttribute("aria-valuenow", v);
        const line = LINES[Math.min(LINES.length - 1, Math.floor(t / 14))] + " It takes 1 to 2 minutes.";
        if (!$("#freeText").firstChild || (window.toobiOriginalText ? window.toobiOriginalText($("#freeText").firstChild) : $("#freeText").textContent) !== line) text(line);
      };
      go(); barTimer = setInterval(() => (locked() && !ready() ? go() : clearInterval(barTimer)), 500);
      $("#freeHelp").textContent = "Any question?";
      $("#freeWa").href = askUrl("Hi Toobi! I have a question about the free cartoon.");
    } else {
      const why = state.none.why;
      $("#freeTitle").textContent = why === "used" ? "This number had its free cartoon" : why === "full" ? "No more free cartoons today" : "The cartoon didn't come this time";
      text(why === "failed" ? "We couldn’t make the cartoon this time. Your free preview is still available. Please try again later or message us on WhatsApp." : why === "used" ? "Every WhatsApp number gets one. You can order the video now, or message us and we help you there."
        : "You can order the video now. Or send us the photo on WhatsApp and we help you there.");
      $("#freeNext").textContent = "Make " + name + "'s video";
      $("#freeHelp").textContent = "Want to see it first?";
      $("#freeWa").href = askUrl("Hi Toobi! I'd like to see my child as a cartoon before I order. Can I send you a photo?");
    }
  }
  /* The details step: with a cartoon the photo is fixed, the typed details can still be put right */
  function showDetails() {
    const l = locked();
    $("#photoMini").src = ready() ? state.free.image : state.photo || "";
    $("#photoMini").hidden = !ready() && !state.photo;
    $("#photoOk").textContent = l ? "Cartoon photo" : "Photo added";
    $("#photoTip").textContent = l ? "This photo can't be changed here. Wrong photo? Message us on WhatsApp." : "Is the face clear? If not, change it now. You can't change it later.";
    $("#photoChange").textContent = l ? "WhatsApp" : "Change";
    $("#detailsBack").hidden = l;
    $("#directVideo").hidden = l && (toPay || !state.photo);
    $("#detailsNext").innerHTML = l ? (toPay ? "Continue to checkout" : "View video preview") : 'Preview video character <i class="free-pill">Free</i>';
    const e = $('[data-for="details"]');
    if (e.dataset.keep) { delete e.dataset.keep; } else clearDetails();
  }
  function freeButtons() {
    document.documentElement.classList.toggle("has-toon", ready());      // hides "Free" and the small line
    $$(".cta-l").forEach(el => {
      if (!el.dataset.was) el.dataset.was = "Video character preview";
      el.textContent = ready() ? "Create their video" : el.dataset.was;
    });
  }

  /* ---------- Where people stop ----------
     Only the name of the step goes to our own list, once per visit: no name, no number, nothing that tells who it is. */
  function step(s) {
    try {
      if (!C.ORDER_ENDPOINT || localStorage.getItem("toobiNoAds") === "1" || sessionStorage.getItem("toobiStep:" + s)) return;
      if (s !== "open") step("open");                         // somebody who taps at once has opened the site too
      sessionStorage.setItem("toobiStep:" + s, "1");
      fetch(C.ORDER_ENDPOINT, { method: "POST", mode: "no-cors", keepalive: true, headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "step", s }) }).catch(() => {});
    } catch (err) {}
  }
  function boxesTyped() { $$("#childName, #whatsapp, #email").forEach(b => b.addEventListener("input", () => step("typing"), { once: true })); }
  function setupSteps() {
    let t = 0;
    const seen = () => { clearTimeout(t); if (!document.hidden) t = setTimeout(() => step("open"), 2000); };
    document.addEventListener("visibilitychange", seen); seen();
  }

  // Back from the thank-you page: start fresh, never show the paid order again.
  window.addEventListener("pageshow", e => { if (e.persisted && $(".paid-now")) location.reload(); });
  // Back from Dodo's payment page with the phone's Back button: the form is still filled in, so Pay must work again.
  window.addEventListener("pageshow", e => {
    if (!e.persisted || !openPay) return;
    const btn = $("#payBtn");
    btn.disabled = false; btn.textContent = "Pay " + fmt(m(), price());
    $('[data-for="consent"]').textContent = "Payment not finished. Tap Pay to try again. Your order is saved.";
  });
  function showPaid() {
    const d = document.createElement("div");
    d.className = "paid-now"; d.setAttribute("role", "status");
    d.innerHTML = "<div><h2>Payment received</h2><p>One moment, please keep this page open…</p></div>";
    document.body.appendChild(d);
    if (window.toobiPaid) window.toobiPaid(d);
  }

  function buildPayUrl(mk, orderId, o) {
    if (!mk.payUrl) return "";
    const u = new URL(mk.payUrl);
    if (mk.provider === "razorpay") {
      u.searchParams.set("full_name", o.childName + " (parent)");
      u.searchParams.set("email", o.email);
      u.searchParams.set("phone", o.whatsapp.replace("+", ""));
      u.searchParams.set("order_id", orderId); // must match the custom field name on the Razorpay Payment Page
    } else {
      u.searchParams.set("client_reference_id", orderId);
      u.searchParams.set("prefilled_email", o.email);
    }
    return u.toString();
  }

  function showDone(orderId, demo) {
    $$(".panel[data-step]").forEach(p => (p.hidden = true));
    $$(".progress li").forEach(li => { li.classList.remove("on"); li.classList.add("done"); });
    const done = $("#done");
    done.hidden = false;
    if (demo) {
      $("#doneTitle").textContent = "Demo mode: nothing was sent";
      $("#doneText").innerHTML = "This site is not connected to orders and payments yet, so your photo stayed on this phone. <br><br>When it is live, this button saves the order and opens the payment page. After payment you'll see: <b>“Your video is on its way! We'll send it to your WhatsApp and email the moment it's ready.”</b>";
    } else {
      $("#doneTitle").textContent = "Order saved!";
      $("#doneText").innerHTML = `Your order number is<br><span class="order-id">${esc(orderId)}</span><br>We'll message you on WhatsApp with the payment link.`;
    }
  }

  /* ---------- Sticky CTA + contact ---------- */
  /* Silent clips: load and play only while on screen. No motion if the visitor turned motion off. */
  function setupLoops() {
    const all = $$("video[data-loop]");
    const size = (v, u) => (small() && v.dataset.poster ? u.replace(/\.(webp|mp4)$/, "-s.$1") : u);
    const picture = v => { if (v.dataset.poster && !v.poster) v.poster = size(v, v.dataset.poster); };
    if (!("IntersectionObserver" in window)) return all.forEach(picture);
    const near = new IntersectionObserver(en => en.forEach(e => { if (e.isIntersecting) { picture(e.target); near.unobserve(e.target); } }), { rootMargin: "800px" });
    all.forEach(v => near.observe(v));
    if (still()) return;
    const io = new IntersectionObserver(en => en.forEach(({ target: v, isIntersecting }) => {
      if (!isIntersecting) return v.pause();
      if (!v.src) v.src = size(v, v.dataset.src);
      v.play().catch(() => {});
    }), { threshold: 0.25 });
    all.forEach(v => { v.muted = true; io.observe(v); });
  }

  function setupSticky() {
    const cta = $("#stickyCta");
    // Hidden only while the order card, the price or the last button can be seen
    const watch = [$(".hero-action"), $("#sample"), $("#pricing"), $("#stories"), $(".last")];
    const seen = new Set();
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => (en.isIntersecting ? seen.add(en.target) : seen.delete(en.target)));
      cta.classList.toggle("hide", seen.size > 0);
    }, { threshold: 0.05 });
    watch.forEach(el => io.observe(el));
  }

  const SOCIAL_ICONS = {
    email: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/></svg>',
    whatsapp: '<svg viewBox="0 0 24 24"><path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/><path d="M9 9c0 3 3 6 6 6l1-1.5-2-1-1 1c-1-.5-2-1.5-2.5-2.5l1-1-1-2z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
    youtube: '<svg viewBox="0 0 24 24"><rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.5v5l4.5-2.5z" fill="currentColor"/></svg>',
  };

  function socialLinks() {
    const yt = C.YOUTUBE || "";
    return [
      ["email", "Email", C.CONTACT_EMAIL, C.CONTACT_EMAIL && `mailto:${C.CONTACT_EMAIL}`],
      ["whatsapp", "WhatsApp", C.WHATSAPP_NUMBER && "+" + C.WHATSAPP_NUMBER, C.WHATSAPP_NUMBER && `https://wa.me/${encodeURIComponent(C.WHATSAPP_NUMBER)}`],
      ["instagram", "Instagram", C.INSTAGRAM && "@" + C.INSTAGRAM, C.INSTAGRAM && `https://instagram.com/${encodeURIComponent(C.INSTAGRAM)}`],
      ["youtube", "YouTube", yt && (/^https?:/.test(yt) ? "Watch our videos" : "@" + yt.replace(/^@/, "")), yt && (/^https?:/.test(yt) ? yt : `https://youtube.com/@${encodeURIComponent(yt.replace(/^@/, ""))}`)],
    ];
  }

  /* The WhatsApp button: opens a small box with ready questions. Each one opens WhatsApp in a new window, so a half-filled order stays. */
  function setupAsk() {
    const box = $("#askBox"), num = C.WHATSAPP_NUMBER;
    if (!num || !box.showModal) return;
    $$("[data-ask-text]", box).forEach(a => {
      a.href = `https://wa.me/${encodeURIComponent(num)}?text=${encodeURIComponent(a.dataset.askText)}`;
      a.addEventListener("click", () => box.close());
    });
    $$("[data-ask], [data-ask-line]").forEach(b => (b.hidden = false));
    $$("[data-ask]").forEach(b => b.addEventListener("click", () => box.showModal()));
    $("#askClose").addEventListener("click", () => box.close());
    box.addEventListener("click", e => e.target === box && box.close());   // a tap outside the box
  }

  function setupContact() {
    const links = socialLinks();
    $("#contactTiles").innerHTML = links.map(([k, label, value, href]) => {
      const inner = `<span class="ct-ic ct-${k}" aria-hidden="true">${SOCIAL_ICONS[k]}</span><span class="ct-txt"><b>${label}</b><small>${value ? esc(value) : ""}</small></span>`;
      return `<li${href ? "" : " hidden"}>${href ? `<a class="ct" href="${esc(href)}" target="_blank" rel="noopener">${inner}</a>` : `<span class="ct ct-off">${inner}</span>`}</li>`;
    }).join("");
    $("#socials").innerHTML = links.filter(l => l[3]).map(([k, label, , href]) =>
      `<a href="${esc(href)}" aria-label="${label}" target="_blank" rel="noopener">${SOCIAL_ICONS[k]}</a>`).join("");
  }

  /* ---------- Reviews (from the admin panel). "sample" ones carry a visible Sample tag. ---------- */
  function setupReviews() {
    const list = C.REVIEWS || [];
    if (!list.length) { $("#reviews").hidden = true; return; }
    $("#reviewList").innerHTML = list.map(r => {
      const stars = Math.max(1, Math.min(5, Math.round(Number(r.stars) || 5)));
      return `
      <figure class="review">
        ${r.sample ? '<span class="sample-tag">Sample review</span>' : ""}
        <div class="stars" aria-label="${stars} out of 5">${"★".repeat(stars)}</div>
        <blockquote>“${esc(r.text)}”</blockquote>
        <figcaption>${r.photo ? `<img src="${esc(r.photo)}" alt="" width="40" height="40">` : `<span class="avatar">${esc(r.name[0] || "")}</span>`}<span><b>${esc(r.name)}</b>${r.place ? `<small>${esc(r.place)}</small>` : ""}</span></figcaption>
      </figure>`;
    }).join("");
    dragScroll($("#reviewList"));
    if (list.length > 3) {   // phones: three first, the rest on a tap
      const more = document.createElement("button");
      more.type = "button"; more.className = "btn btn-ghost more-reviews"; more.textContent = "More reviews";
      more.addEventListener("click", () => { $("#reviewList").classList.add("open"); more.remove(); });
      $("#reviewList").after(more);
    }
  }

  /* Drag sideways with the mouse (touch already swipes) */
  function dragScroll(el) {
    let down = false, x0 = 0, s0 = 0, moved = false;
    el.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse") return; down = true; moved = false; x0 = e.clientX; s0 = el.scrollLeft; el.classList.add("dragging"); });
    window.addEventListener("pointermove", e => { if (!down) return; const dx = e.clientX - x0; if (Math.abs(dx) > 4) moved = true; el.scrollLeft = s0 - dx; });
    window.addEventListener("pointerup", () => { if (!down) return; down = false; el.classList.remove("dragging"); });
    el.addEventListener("click", e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    el.addEventListener("dragstart", e => e.preventDefault());
  }

  /* ---------- Number plate: the car carries the name the parent types ---------- */
  function setPlates(name) {
    const invalid = name && !validName(name);
    for (const id of ["heroNameNote", "childNameNote"]) {
      const note = $("#" + id);
      note.hidden = !invalid;
      note.textContent = invalid ? "Use English letters, e.g. Zoya." : "";
    }
    const n = invalid ? "" : (name || "").toUpperCase().slice(0, 12);
    $$("[data-name]").forEach(el => (el.textContent = n));
    $$("[data-plate]").forEach(t => {
      t.textContent = n;
      const title = t.classList.contains("t-title"), size = parseFloat(getComputedStyle(t).fontSize) || 74;
      const len = t.getComputedTextLength() || n.length * size * .7;   // hidden pictures can't be measured
      const k = Math.min(1, (Number(t.dataset.w) || 246) / len);
      t.setAttribute("transform", title ? `scale(${k.toFixed(3)})` : `scale(${(k * .86).toFixed(3)} ${Math.max(k, .62).toFixed(3)})`);
    });
  }
  function setupPlate() {
    const names = window.PLATE_NAMES || ["AYAAN", "AARAV", "NOAH", "ADAM", "IVAN"];
    const hero = $("#heroName"), field = $("#childName");
    let i = 0;
    setPlates(names[0]);
    const timer = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0
      : setInterval(() => { if (!document.hidden && !hero.value && !field.value) setPlates(names[i = (i + 1) % names.length]); }, 2600);
    const typed = (from, to) => {
      clearInterval(timer);
      to.value = from.value;
      $("#nameCount").textContent = cleanName().length;
      setPlates(cleanName());
    };
    hero.addEventListener("input", () => typed(hero, field));
    hero.addEventListener("keydown", e => { if (e.key === "Enter") hero.blur(); });
    field.addEventListener("input", () => { clearInterval(timer); hero.value = field.value; setPlates(cleanName()); });
    if (field.value) setPlates(field.value);
    if (document.fonts) document.fonts.ready.then(() => setPlates(cleanName() || names[i]));   // measure again with the real letters
  }

  (window.contentReady || Promise.resolve()).catch(() => {}).then(start);

  function start() {
    setupFree();
    resumeOrder();
  setupPlate();
  renderPrices();
  phoneHint("");
  checkPlace();
  setupWipe();
  setupPicks();
  setupVideo();
  setupPhoto();
  setupForm();
  setupWin();
  setupSticky(); setupLoops();
  setupContact(); setupAsk();
  setupReviews(); setupSteps();
  }
})();

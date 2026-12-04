(() => {
  const C = window.SITE_CONFIG;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  const state = { market: guessMarket(), photo: null, step: 1 };
  const offerEnd = new Date(C.OFFER_ENDS);
  const offerLive = () => Date.now() < offerEnd.getTime();

  function guessMarket() {
    let tz = "";
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
    if (/Kolkata|Calcutta/.test(tz)) return "india";
    if (/Dubai|Muscat|Qatar|Riyadh|Kuwait|Bahrain/.test(tz)) return "gulf";
    if (/^America|^Europe\/London|^Europe\/Dublin/.test(tz)) return "us";
    return "india";
  }

  const m = () => C.MARKETS[state.market];
  const price = (mk = m()) => (offerLive() ? mk.price : mk.was);
  const fmt = (mk, n) => mk.currency + n;

  /* ---------- Prices everywhere ---------- */
  function renderPrices() {
    const mk = m();
    $("#nowPrice").textContent = fmt(mk, price());
    $("#wasPrice").textContent = fmt(mk, mk.was);
    $("#wasPrice").hidden = !offerLive();
    $("#stickyPrice").textContent = fmt(mk, price());
    $("#payBtn").textContent = "Pay " + fmt(mk, price());
    $("#providerName").textContent = mk.provider === "razorpay" ? "Razorpay" : "Stripe";
    $(".secure").lastChild.textContent = mk.provider === "razorpay" ? ". UPI, cards and wallets." : ". Cards, Apple Pay and Google Pay.";

    $$("#marketTabs button").forEach(b => b.setAttribute("aria-selected", b.dataset.m === state.market));
    $("#marketSelect").value = state.market;

    $("#priceCard").innerHTML = `
      ${offerLive() ? '<span class="ribbon">Launch offer</span>' : ""}
      <p class="price-name">[Name]'s A to Z Ride</p>
      <div><span class="big">${fmt(mk, price())}</span>${offerLive() ? `<s>${fmt(mk, mk.was)}</s>` : ""}</div>
      <ul>
        <li>3-minute animated A to Z video</li>
        <li>Your child's face and name on the car</li>
        <li>${mk.note}</li>
        <li>Checked by a real person</li>
        <li>WhatsApp + email delivery, usually ~1 hour</li>
      </ul>
      <a class="btn btn-block" href="#order">Make my video</a>`;
  }

  function setupMarkets() {
    const tabs = $("#marketTabs");
    const sel = $("#marketSelect");
    Object.entries(C.MARKETS).forEach(([key, mk]) => {
      const b = document.createElement("button");
      b.type = "button"; b.setAttribute("role", "tab"); b.dataset.m = key;
      b.textContent = `${mk.flag} ${mk.label}`;
      b.addEventListener("click", () => { state.market = key; renderPrices(); });
      tabs.appendChild(b);
      sel.add(new Option(`${mk.flag} ${mk.label} (${fmt(mk, price(mk))})`, key));
    });
    sel.addEventListener("change", () => { state.market = sel.value; renderPrices(); });
  }

  /* ---------- Countdown (fixed end date) ---------- */
  function setupCountdown() {
    const box = $("#countdown");
    const units = { d: $('[data-u="d"]', box), h: $('[data-u="h"]', box), m: $('[data-u="m"]', box), s: $('[data-u="s"]', box) };
    $("#offerEnd").textContent = "Launch offer ends " + offerEnd.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    const tick = () => {
      const left = offerEnd.getTime() - Date.now();
      if (left <= 0) {
        $(".offer").hidden = true;
        renderPrices();
        return clearInterval(timer);
      }
      const s = Math.floor(left / 1000);
      units.d.textContent = String(Math.floor(s / 86400)).padStart(2, "0");
      units.h.textContent = String(Math.floor(s / 3600) % 24).padStart(2, "0");
      units.m.textContent = String(Math.floor(s / 60) % 60).padStart(2, "0");
      units.s.textContent = String(s % 60).padStart(2, "0");
    };
    const timer = setInterval(tick, 1000);
    tick();
  }

  /* ---------- Video sound ---------- */
  function setupVideo() {
    const v = $("#demoVideo"), b = $("#soundBtn");
    if (!v || !b) return;
    b.addEventListener("click", () => {
      v.muted = !v.muted;
      if (!v.muted) { v.currentTime = 0; v.play(); }
      b.textContent = v.muted ? "🔇 Tap for sound" : "🔊 Sound on";
      b.setAttribute("aria-pressed", String(!v.muted));
    });
  }

  /* ---------- Photo ---------- */
  const input = $("#photo");
  function setupPhoto() {
    $("#heroUpload").addEventListener("click", () => input.click());
    input.addEventListener("change", () => input.files[0] && takePhoto(input.files[0], true));
    const drop = $("#drop");
    ["dragenter", "dragover"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("drag"); }));
    ["dragleave", "drop"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("drag"); }));
    drop.addEventListener("drop", e => e.dataTransfer.files[0] && takePhoto(e.dataTransfer.files[0], false));
  }

  async function takePhoto(file, scroll) {
    const err = $('[data-for="photo"]');
    err.textContent = "";
    if (!file.type.startsWith("image/") && !/\.(heic|heif)$/i.test(file.name)) {
      err.textContent = "Please choose a photo (JPG or PNG).";
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      err.textContent = "That photo is too big. Please choose one under 15 MB.";
      return;
    }
    try {
      state.photo = await resize(file, 1600);
    } catch (e) {
      state.photo = null;
      err.textContent = "We couldn't open that photo. Please choose a JPG or PNG (on iPhone: share as 'Most Compatible').";
      return;
    }
    const img = $("#photoPreview");
    img.src = state.photo; img.alt = "Your child's photo"; img.hidden = false;
    $("#dropEmpty").hidden = true;
    if (scroll) {
      goStep(1);
      $("#order").scrollIntoView({ behavior: "smooth" });
    }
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
    if (n === 3) renderSummary();
  }

  const cleanName = () => $("#childName").value.trim().replace(/\s+/g, " ");
  const phoneDigits = () => $("#whatsapp").value.replace(/[^\d]/g, "");

  function validate(step) {
    if (step === 1) {
      if (!state.photo) { $('[data-for="photo"]').textContent = "Please add your child's photo first."; return false; }
      return true;
    }
    if (step === 2) {
      const e = $('[data-for="details"]');
      const name = cleanName();
      if (!name || !/^[\p{L}\p{M} .'-]+$/u.test(name)) { e.textContent = "Please type your child's name (letters only)."; $("#childName").focus(); return false; }
      const d = phoneDigits();
      if (d.length < 8 || d.length > 15) { e.textContent = "Please check the WhatsApp number."; $("#whatsapp").focus(); return false; }
      const em = $("#email");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em.value.trim())) { e.textContent = "Please check the email address."; em.focus(); return false; }
      e.textContent = "";
      return true;
    }
    if (step === 3) {
      const e = $('[data-for="consent"]');
      if (!$("#consentParent").checked || !$("#consentPrivacy").checked) { e.textContent = "Please tick both boxes to continue."; return false; }
      e.textContent = "";
      return true;
    }
  }

  function esc(s) { return s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

  function renderSummary() {
    const lang = { malayalam: "Malayalam", english: "English", both: "Malayalam + English" }[$('input[name="language"]:checked').value];
    $("#summary").innerHTML = `
      <img src="${state.photo}" alt="">
      <dl>
        <dt>Name</dt><dd>${esc(cleanName())}</dd>
        <dt>Language</dt><dd>${lang}</dd>
        <dt>WhatsApp</dt><dd>${esc($("#whatsapp").value.trim())}</dd>
        <dt>Price</dt><dd>${fmt(m(), price())}</dd>
      </dl>`;
  }

  function setupForm() {
    const form = $("#orderForm");
    $("#childName").addEventListener("input", () => ($("#nameCount").textContent = cleanName().length));
    $$("[data-next]").forEach(b => b.addEventListener("click", () => validate(state.step) && goStep(state.step + 1)));
    $$("[data-back]").forEach(b => b.addEventListener("click", () => goStep(state.step - 1)));
    $$("#consentParent, #consentPrivacy").forEach(c => c.addEventListener("change", () => ($('[data-for="consent"]').textContent = "")));

    form.addEventListener("submit", async e => {
      e.preventDefault();
      if (!validate(1)) return goStep(1);
      if (!validate(2)) return goStep(2);
      if (!validate(3)) return;

      const mk = m();
      const order = {
        childName: cleanName(),
        language: $('input[name="language"]:checked').value,
        market: state.market,
        amount: price(),
        currency: mk.currency.trim(),
        whatsapp: "+" + phoneDigits(),
        email: $("#email").value.trim(),
        consentParent: true,
        consentPrivacy: true,
        consentAt: new Date().toISOString(),
        photo: state.photo, // data:image/jpeg;base64,...
      };

      if (!C.ORDER_ENDPOINT) return showDone(null, true);

      const btn = $("#payBtn");
      btn.disabled = true; btn.textContent = "Saving your order…";
      try {
        // text/plain avoids a CORS preflight, which Google Apps Script does not answer.
        const res = await fetch(C.ORDER_ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(order) });
        const data = await res.json();
        if (!data.ok || !data.orderId) throw new Error(data.error || "save failed");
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
      $("#doneText").innerHTML = "This site is not connected to orders and payments yet, so your photo stayed on this phone. <br><br>When it is live, this button saves the order and opens the payment page. After payment you'll see: <b>“Your video is on its way! It usually arrives on WhatsApp and email within 1 hour.”</b>";
    } else {
      $("#doneTitle").textContent = "Order saved!";
      $("#doneText").innerHTML = `Your order number is<br><span class="order-id">${esc(orderId)}</span><br>We'll message you on WhatsApp with the payment link.`;
    }
    done.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  /* ---------- Sticky CTA + contact ---------- */
  function setupSticky() {
    const cta = $("#stickyCta");
    const watch = [$("#order"), $(".hero .upload-hero")];
    const seen = new Set();
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => (en.isIntersecting ? seen.add(en.target) : seen.delete(en.target)));
      cta.classList.toggle("hide", seen.size > 0);
    }, { threshold: 0.05 });
    watch.forEach(el => io.observe(el));
  }

  function setupContact() {
    const line = $("#contactLine");
    const parts = [];
    if (C.WHATSAPP_NUMBER) parts.push(`<a href="https://wa.me/${C.WHATSAPP_NUMBER}">WhatsApp us</a>`);
    if (C.CONTACT_EMAIL) parts.push(`<a href="mailto:${C.CONTACT_EMAIL}">${C.CONTACT_EMAIL}</a>`);
    if (parts.length) line.innerHTML = "Questions? " + parts.join(" · ");
  }

  /* ---------- Hero number plate: shows that any name fits ---------- */
  function setupPlate() {
    const plate = $("#plate");
    if (!plate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const names = ["AYAAN", "ZARA", "AARAV", "MEERA", "NOAH", "IVAN", "DIYA"];
    let i = 0;
    setInterval(() => {
      i = (i + 1) % names.length;
      plate.textContent = names[i];
      plate.classList.remove("flip"); void plate.offsetWidth; plate.classList.add("flip");
    }, 2200);
  }

  setupPlate();
  setupMarkets();
  renderPrices();
  setupCountdown();
  setupVideo();
  setupPhoto();
  setupForm();
  setupSticky();
  setupContact();
})();

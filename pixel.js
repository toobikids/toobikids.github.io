/* Meta Pixel: tells Meta only that a page was seen, a payment was started or an order was paid.
   Never pass names, phone numbers, emails or photos to toobiTrack: only a value, a currency and the order number. */
(() => {
  // The link in our WhatsApp message opens the parent's own cartoon (#c=...). It is taken out of the address first, so nobody else ever gets it.
  const mine = location.hash.match(/^#c=([0-9a-f]{32})$/);
  if (mine) { window.toobiCartoon = mine[1]; history.replaceState(null, "", location.pathname + location.search); }
  const ID = "2389850228431228", OFF = "toobiNoAds", FROM = "toobiFrom";
  const read = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const write = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
  // Only where we advertise: India, the Gulf and the USA. On until the parent switches it off on the Privacy page; no question is asked.
  // Nowhere else (Europe and the UK need permission first), and never in a browser that asks not to be tracked.
  const HERE = /^(Asia\/(Kolkata|Calcutta|Dubai|Muscat|Riyadh|Qatar|Bahrain|Kuwait)|America\/(New_York|Detroit|Chicago|Denver|Boise|Phoenix|Los_Angeles|Anchorage|Juneau|Indiana\/\w+|Indianapolis|Kentucky\/\w+|Louisville|Menominee|North_Dakota\/\w+)|Pacific\/Honolulu|US\/\w+)$/;
  let blocked = true;
  try {
    blocked = !HERE.test(Intl.DateTimeFormat().resolvedOptions().timeZone || "") || !!navigator.globalPrivacyControl || navigator.doNotTrack === "1";
    localStorage.getItem(OFF);
  } catch (e) { blocked = true; }
  const isOn = () => !blocked && read(OFF) !== "1";

  // Privacy page: the on/off button
  const sw = document.getElementById("adsOff");
  if (sw) {
    const show = () => (sw.textContent = isOn() ? "Turn off ad measurement" : "Ad measurement is off. Turn it on");
    sw.addEventListener("click", () => {
      if (isOn()) {
        write(OFF, "1");
        write(FROM, null);
        ["_fbp", "_fbc"].forEach(c => ["", "; domain=" + location.hostname, "; domain=." + location.hostname].forEach(d => (document.cookie = c + "=; path=/; max-age=0" + d)));
      } else write(OFF, null);
      show();
    });
    if (blocked) { sw.textContent = "Ad measurement is off for you"; sw.disabled = true; } else show();
    return;                                                    // nothing is measured on the Privacy page itself
  }

  window.toobiTrack = () => {};

  /* Which ad or site brought the parent. Goes only into our own order list (app.js), nowhere else.
     Our ads carry utm_campaign and utm_content (the ad name). An ad is remembered for 7 days, the same as Meta counts.
     When it is switched off nothing is remembered: only the address of this visit is used. */
  const source = () => {
  try {
    const q = new URLSearchParams(location.search), get = k => (q.get(k) || "").trim().slice(0, 80);
    const host = document.referrer ? new URL(document.referrer).hostname.replace(/^(www|m|l|lm)\./, "") : "";
    let from = "", ad = false;
    if (get("utm_content") || get("utm_campaign")) { ad = true; from = "Ad: " + [get("utm_content"), get("utm_campaign")].filter(Boolean).join(" / "); }
    else if (q.get("fbclid")) from = "Facebook or Instagram (ad or post)";
    else if (host && host !== location.hostname && !/razorpay|dodopayments/.test(host)) from = host;
    if (!isOn()) { window.toobiFrom = from; return; }
    let old = null;
    try { old = JSON.parse(localStorage.getItem(FROM)); } catch (e) {}
    if (old && Date.now() - old.at > 7 * 86400000) old = null;
    if (from && (ad || !old || !old.ad)) localStorage.setItem(FROM, JSON.stringify(old = { from, ad, at: Date.now() }));
    window.toobiFrom = old ? old.from : "Direct (no link)";
  } catch (e) {}
  };

  const start = () => {

  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
  if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];
  s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
  fbq.disablePushState = true;                                 // the order steps are not new pages
  fbq("set", "autoConfig", false, ID);                         // Meta must not read buttons, forms or page text by itself
  fbq("init", ID);
  fbq("track", "PageView");
  window.toobiTrack = (name, data, eventID) => fbq("track", name, data || {}, eventID ? { eventID } : undefined);

  // Home page: ViewContent once, when the price is seen or the order window opens
  const pricing = document.getElementById("pricing"), win = document.getElementById("orderWin");
  if (pricing && win) {
    let seen = false;
    const view = () => {
      if (seen) return;
      seen = true; io.disconnect(); mo.disconnect();
      window.toobiTrack("ViewContent", { content_name: "A to Z Ride", content_type: "product", content_ids: ["a-to-z-ride"] });
    };
    const io = new IntersectionObserver(es => es.some(e => e.isIntersecting) && view(), { threshold: 0.3 });
    const mo = new MutationObserver(() => !win.hidden && view());
    io.observe(pricing); mo.observe(win, { attributes: true, attributeFilter: ["hidden"] });
  }

  // Thank-you page: Purchase once per order, only after our server says Razorpay or Dodo has the money, with the amount really charged
  const orderId = new URLSearchParams(location.search).get("order");
  if (!document.getElementById("orderLine") || !orderId) return;
  const DONE = "toobiPurchase:" + orderId;
  const purchase = async () => {
    for (let i = 0; i < 20; i++) {
      if (i) await new Promise(r => setTimeout(r, 3000));
      let o = null;
      try { if (localStorage.getItem(DONE)) return; o = JSON.parse(localStorage.getItem("toobiOrder")); } catch (e) { return; }
      if (!o || o.id !== orderId || !o.rzp || !o.amount || !o.currency) return;
      const s = await fetch(window.SITE_CONFIG.ORDER_ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "status", orderId, rzpOrder: o.rzp }) }).then(r => r.json()).catch(() => ({}));
      if (!s.paid) continue;
      try { if (localStorage.getItem(DONE)) return; localStorage.setItem(DONE, "1"); } catch (e) { return; }
      return window.toobiTrack("Purchase", { value: o.amount / 100, currency: o.currency, content_type: "product", content_ids: ["a-to-z-ride"] }, orderId);
    }
  };
  purchase();
  };

  source();
  if (isOn()) start();
})();

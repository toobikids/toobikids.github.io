// Technical settings. Texts, pictures, prices and reviews are edited in content/site.json (admin panel).
// Empty URLs = demo mode: the form works on screen but nothing is sent and no payment opens.
window.SITE_CONFIG = {
  // Google Apps Script web app URL (part 2). Receives the order + photo, returns { ok, orderId }.
  ORDER_ENDPOINT: "https://script.google.com/macros/s/AKfycbwr9-z43VaqnNSAKYSDiIMYtj4vb8y2VQOsArOIio-VVUdlSZA1frzQwhhP_sMRB8vmPA/exec",

  // Christmas + New Year offer end (fixed date, never resets). India time.
  OFFER_ENDS: "2027-01-07T23:59:59+05:30",

  // Owner's WhatsApp for questions, digits only with country code, e.g. "919876543210".
  WHATSAPP_NUMBER: "916282865048",
  CONTACT_EMAIL: "hellotoobi@gmail.com",
  INSTAGRAM: "", // handle without @, e.g. "toobikids"
  YOUTUBE: "", // channel handle without @, or full link

  // Real parent reviews only (with their permission). While this is empty,
  // the site shows "Be one of our first families" instead.
  // Example: { name: "Anjali", place: "Kochi", stars: 5, text: "She watched it 10 times!" }
  REVIEWS: [],

  // Price is picked automatically from the visitor's time zone. No selector is shown.
  // India -> rupees only. Everyone else (UAE, UK, US, ...) -> US dollars only.
  MARKETS: {
    india: {
      currency: "₹",
      price: 1199,
      was: 1500,
      // Razorpay Payment Page long URL, e.g. https://pages.razorpay.com/pl_XXXX/view
      payUrl: "",
      provider: "razorpay",
      methods: ["visa", "mastercard", "rupay", "upi"],
    },
    intl: {
      currency: "$",
      price: 29,
      was: 39,
      // Payment link for international cards (Razorpay international or Stripe)
      payUrl: "",
      provider: "stripe",
      methods: ["visa", "mastercard", "amex"],
    },
  },
};
// Safety: a test copy of the site (any address other than toobikids.com) never sends an order or opens a payment.
if (!/(^|\.)toobikids\.com$/.test(location.hostname)) window.SITE_CONFIG.ORDER_ENDPOINT = "";

// All settings the owner may need to change live here.
// Empty URLs = demo mode: the form works on screen but nothing is sent and no payment opens.
window.SITE_CONFIG = {
  // Google Apps Script web app URL (part 2). Receives the order + photo, returns { ok, orderId }.
  ORDER_ENDPOINT: "",

  // Launch offer end (fixed date, never resets). India time.
  OFFER_ENDS: "2026-12-31T23:59:59+05:30",

  // Owner's WhatsApp for questions, digits only with country code, e.g. "919876543210".
  WHATSAPP_NUMBER: "",
  CONTACT_EMAIL: "",
  CONTACT_HOURS: "Mon – Sat · 10 AM – 7 PM",
  CONTACT_PLACE: "Kerala, India · delivering worldwide",
  INSTAGRAM: "", // handle without @, e.g. "toobikids"

  // Real parent reviews only (with their permission). While this is empty,
  // the site shows "Be one of our first families" instead.
  // Example: { name: "Anjali", place: "Kochi", stars: 5, text: "She watched it 10 times!" }
  REVIEWS: [],

  MARKETS: {
    india: {
      label: "India",
      flag: "🇮🇳",
      currency: "₹",
      price: 499,
      was: 749,
      note: "English narration",
      // Razorpay Payment Page long URL, e.g. https://pages.razorpay.com/pl_XXXX/view
      payUrl: "",
      provider: "razorpay",
    },
    gulf: {
      label: "UAE & Gulf",
      flag: "🇦🇪",
      currency: "AED ",
      price: 69,
      was: 99,
      note: "English narration",
      // Stripe Payment Link, e.g. https://buy.stripe.com/XXXX
      payUrl: "",
      provider: "stripe",
    },
    us: {
      label: "US / UK",
      flag: "🇺🇸",
      currency: "$",
      price: 29,
      was: 39,
      note: "English narration",
      payUrl: "",
      provider: "stripe",
    },
  },
};

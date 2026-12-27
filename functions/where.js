/* toobikids.com/where : the state this visitor's internet connection seems to be in, e.g. {"state":"Kerala"}.
   Cloudflare works it out from the connection. Only the state (or the country, outside India) is given: never the IP address, city or map position. */
export function onRequestGet({ request }) {
  const cf = request.cf || {};
  let state = "";
  if (cf.country === "IN") state = /delhi/i.test(cf.region || "") ? "Delhi" : cf.region || "";
  else if (cf.country) state = "Outside India (" + cf.country + ")";
  return new Response(JSON.stringify({ state }), { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
}

/* toobikids.com/paid : Razorpay sends the parent back here after paying on a bank page (Instagram and Facebook browsers, see app.js).
   Nothing is trusted or kept: it only chooses the next page. Our server asks Razorpay itself if the money came. */
const go = (request, path) => new Response(null, { status: 303, headers: { Location: new URL(path, request.url).href, "Cache-Control": "no-store" } });

export async function onRequestPost({ request }) {
  const id = new URL(request.url).searchParams.get("order") || "";
  let f = null;
  try { f = await request.formData(); } catch (e) {}
  const paid = f && f.get("razorpay_payment_id") && f.get("razorpay_signature") && /^TB-\d{1,8}$/.test(id);
  return go(request, paid ? "/thanks?order=" + id + "&pay=razorpay&status=succeeded" : "/?pay=back");
}
// Opened again by hand or with Back: the home page checks the payment.
export const onRequestGet = ({ request }) => go(request, "/?pay=back");

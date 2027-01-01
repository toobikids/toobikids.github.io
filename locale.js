/* Local, human-written UI translations; no remote translation service or personal data. */
(() => {
  const dict = window.TOOBI_TRANSLATIONS || {};
  let lang = "en";
  const langs = ["en","ar","hi"], attrs = ["placeholder","aria-label","alt","title"];
  const values = new WeakMap(), attributes = new WeakMap();
  function stored() { try { return localStorage.getItem("toobiLanguage"); } catch (_) { return null; } }
  function preferred() {
    const q = new URLSearchParams(location.search).get("lang");
    if (langs.includes(q)) return q;
    const saved=stored(); if (langs.includes(saved)) return saved;
    const l = (navigator.language || "en").split("-")[0];
    return langs.includes(l) ? l : "en";
  }
  const tx = (ar,hi) => lang==="ar"?ar:hi;
  function translate(value) {
    if (lang==="en") return value;
    const s=value.trim().replace(/\s+/g," ");
    if (!s) return value;
    const withSpace=t=>value.match(/^\s*/)[0]+t+value.match(/\s*$/)[0];
    let pair = dict[s], m;
    if (pair) return withSpace(pair[lang==="ar"?0:1]);
    // Dynamic UI messages keep parameters (names, prices, order IDs) intact.
    if ((m=s.match(/^on WhatsApp and to (.+)$/))) return withSpace(tx("عبر واتساب وإلى "+m[1],"WhatsApp पर और "+m[1]+" पर भेजेंगे"));
    if ((m=s.match(/^Pay ([₹$][\d,.]+)$/))) return withSpace(tx("ادفع "+m[1],m[1]+" भुगतान करें"));
    if ((m=s.match(/^You save (.+)$/))) return withSpace(tx("توفر "+m[1],m[1]+" की बचत"));
    if ((m=s.match(/^New Year offer till (.+)$/))) return withSpace(tx("عرض السنة الجديدة حتى "+m[1].replace("January","يناير"),m[1].replace("January","जनवरी")+" तक नए साल का ऑफ़र"));
    if ((m=s.match(/^(.+)'s A to Z Ride$/))) return withSpace(tx("رحلة "+m[1]+" من A إلى Z",m[1]+" की A से Z सवारी"));
    if ((m=s.match(/^Meet (.+)!$/))) return withSpace(tx("تعرّف على "+m[1]+"!",m[1]+" से मिलिए!"));
    if ((m=s.match(/^Making (.+)'s cartoon$/))) return withSpace(tx("نجهز معاينة شخصية "+m[1],m[1]+" का वीडियो किरदार बन रहा है"));
    if ((m=s.match(/^Make (.+)'s video$/))) return withSpace(tx("اصنع فيديو "+m[1],m[1]+" का वीडियो बनाएं"));
    if ((m=s.match(/^Next, (.+) drives the little red car from A to Z\. No payment yet: you see the price first\.$/))) return withSpace(tx("بعد ذلك يقود "+m[1]+" السيارة الحمراء من A إلى Z. لا دفع الآن، سترى السعر أولًا.", "अब "+m[1]+" छोटी लाल कार A से Z तक चलाएगा। अभी भुगतान नहीं, पहले कीमत देखें।"));
    if ((m=s.match(/^(.+?) as a cartoon$/))) return withSpace(tx(m[1]+" كشخصية كرتونية",m[1]+" कार्टून के रूप में"));
    if (s.endsWith(" It takes 1 to 2 minutes.")) return withSpace(translate(s.slice(0,-" It takes 1 to 2 minutes.".length))+" "+translate("It takes 1 to 2 minutes."));
    if ((m=s.match(/^This number is too (short|long)\. Numbers in (.+) have (.+) digits, you typed (\d+)\.$/))) return withSpace(tx("رقم الهاتف "+(m[1]==="short"?"قصير":"طويل")+" جدًا. العدد المطلوب "+m[3]+"، وأدخلت "+m[4]+".","नंबर "+(m[1]==="short"?"बहुत छोटा":"बहुत लंबा")+" है। "+m[3]+" अंक चाहिए, आपने "+m[4]+" लिखे।"));
    if ((m=s.match(/^Please check the email\. Did you mean (.+)\?$/))) return withSpace(tx("تحقق من البريد. هل تقصد "+m[1]+"؟","ईमेल जांचें। क्या आपका मतलब "+m[1]+" है?"));
    if ((m=s.match(/^We can't find “(.+)”\. Please check the part after @\.$/))) return withSpace(tx("لم نجد «"+m[1]+"». تحقق من الجزء بعد @.","“"+m[1]+"” नहीं मिला। @ के बाद का हिस्सा जांचें।"));
    if ((m=s.match(/^Your order (TB-\d+) is saved\.$/))) return withSpace(tx("تم حفظ طلبك "+m[1]+".","आपका ऑर्डर "+m[1]+" सेव है।"));
    if ((m=s.match(/^Payment not finished\. Tap Pay to try again\. Your order (TB-\d+) is saved\.$/))) return withSpace(tx("لم يكتمل الدفع. حاول مجددًا. طلبك "+m[1]+" محفوظ.","भुगतान अधूरा है। फिर कोशिश करें। ऑर्डर "+m[1]+" सेव है।"));
    if ((m=s.match(/^Opening WhatsApp in (\d+)…$/))) return withSpace(tx("فتح واتساب خلال "+m[1]+"…",m[1]+" में WhatsApp खुल रहा है…"));
    if ((m=s.match(/^(\d+) out of 5$/))) return withSpace(tx(m[1]+" من 5", "5 में से "+m[1]));
    if ((m=s.match(/^Other videos are being made right now, so yours will take about (\d+) minutes\.$/))) return withSpace(tx("نعمل حاليًا على فيديوهات أخرى، لذا سيستغرق فيديوك نحو "+m[1]+" دقيقة.","अन्य वीडियो बन रहे हैं, इसलिए आपका लगभग "+m[1]+" मिनट लेगा।"));
    if ((m=s.match(/^We make videos in the order they come in, so yours will take about (\d+) minutes\.$/))) return withSpace(tx("نصنع الفيديوهات بترتيب وصولها، لذا سيستغرق فيديو طفلك نحو "+m[1]+" دقيقة.","वीडियो ऑर्डर के क्रम में बनते हैं, इसलिए आपका लगभग "+m[1]+" मिनट लेगा।"));
    if (s.startsWith("“") && s.endsWith("”") && dict[s.slice(1,-1)]) return withSpace("“"+translate(s.slice(1,-1))+"”");
    return value;
  }
  // Keep original text per node so changing language never changes form values or order state.
  function original(n) { const old=values.get(n); return old && n.nodeValue===old.rendered ? old.original : n.nodeValue; }
  window.toobiOriginalText = original;
  const skip = el => !el || !!el.closest("script,style,svg,textarea,select,option,[data-no-translate],[data-name],[data-plate],#onlyFor,#orderId,#yaySub b,.review figcaption,.ct-txt small");
  function node(n) {
    if (skip(n.parentElement)) return;
    const o=original(n);
    const rendered=translate(o);
    values.set(n,{original:o,rendered});
    if (n.nodeValue!==rendered) n.nodeValue=rendered;
  }
  function element(e) {
    if (skip(e) && !e.matches("select[data-language]")) return;
    let record=attributes.get(e);
    if (!record) attributes.set(e,record={});
    for (const key of attrs) {
      if (!e.hasAttribute(key)) continue;
      const current=e.getAttribute(key), old=record[key], o=old && current===old.rendered?old.original:current;
      const rendered=translate(o);
      record[key]={original:o,rendered};
      if(current!==rendered)e.setAttribute(key,rendered);
    }
  }
  function walk(root) {
    if (root.nodeType===3) return node(root);
    if (root.nodeType!==1) return;
    element(root);
    const w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
    while(w.nextNode()) (w.currentNode.nodeType===3?node:element)(w.currentNode);
  }
  function select() {
    if (document.querySelector("[data-language]")) return;
    const control=document.createElement("label");
    control.className="locale-control locale-secondary";
    control.innerHTML='<span aria-hidden="true">🌐</span><select data-language aria-label="Language"><option value="en">English</option><option value="ar">العربية</option><option value="hi">हिन्दी</option></select>';
    const header=document.querySelector("header");
    if (header) header.append(control); else document.body.prepend(control);
  }
  function set(next) {
    if(!langs.includes(next))return;
    lang=next; document.documentElement.lang=lang; document.documentElement.dir=lang==="ar"?"rtl":"ltr";
    document.querySelectorAll("[data-language]").forEach(s=>s.value=lang);
    walk(document.documentElement);
  }
  select();
  // If available, select remembered or browser language. An explicit selector overrides browser preference.
  set(preferred());
  document.addEventListener("change", e=>{
    if(!e.target.matches("[data-language]"))return;
    const next=e.target.value;
    try {localStorage.setItem("toobiLanguage",next);} catch(_){}
    if(new URLSearchParams(location.search).has("lang")) {
      const u=new URL(location.href); u.searchParams.set("lang",next); history.replaceState(history.state,"",u);
    }
    set(next);
  });
  // CMS and order status messages arrive after page load; translate each updated node.
  const observer=new MutationObserver(records=>{
    for (const rec of records) {
      if(rec.type==="characterData")node(rec.target);
      else if(rec.type==="attributes")element(rec.target);
      else rec.addedNodes.forEach(walk);
    }
  });
  observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
})();

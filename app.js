(() => {
  "use strict";
  const supa = window.supabase && window.GEOVEX_SUPABASE_URL && window.GEOVEX_SUPABASE_ANON_KEY
    ? window.supabase.createClient(window.GEOVEX_SUPABASE_URL, window.GEOVEX_SUPABASE_ANON_KEY) : null;
  const $ = id => document.getElementById(id);
  const node = (tag, value) => { const el=document.createElement(tag); el.textContent=value||""; return el; };
  const safeImage = value => { try { const u=new URL(value); return u.protocol==="https:"?u.href:""; } catch { return ""; } };

  async function loadRows(table, hostId, fields, renderer) {
    if (!supa) return;
    const host=$(hostId); if(!host) return;
    try {
      const {data,error}=await supa.from(table).select(fields).order("created_at",{ascending:false});
      if(error) throw error;
      if(!data || !data.length) return; // Keep the reviewed fallback cards if no records exist.
      host.replaceChildren(); data.forEach(item=>host.appendChild(renderer(item)));
    } catch(error) { console.warn("GEOVEX "+table+" could not load:",error.message||error); }
  }
  function serviceCard(item) {
    const card=node("article",""); card.className="info-card";
    card.append(node("h3",item.title),node("p",item.description)); return card;
  }
  function projectCard(item) {
    const card=node("article",""); card.className="info-card";
    const src=safeImage(item.image_url);
    if(src){const img=node("img","");img.src=src;img.alt=item.title||"GEOVEX project";img.loading="lazy";img.className="project-image";card.appendChild(img);}
    card.append(node("h3",item.title),node("small",item.category),node("p",item.description)); return card;
  }
  function courseCard(item) {
    const card=node("article","");card.className="info-card";
    card.append(node("h3",item.title),node("p",item.description));
    if(item.fee!==null&&item.fee!==undefined)card.append(node("p","Course fee: ৳"+Number(item.fee).toLocaleString("en-BD")));
    return card;
  }
  function init() {
    const year=$("year");if(year)year.textContent=new Date().getFullYear();
    const toggle=$("menuToggle"),nav=$("mainNav");
    if(toggle&&nav)toggle.addEventListener("click",()=>{const open=nav.classList.toggle("open");toggle.setAttribute("aria-expanded",String(open));});
    if(nav)nav.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>nav.classList.remove("open")));
    loadRows("services","servicesList","title,description,created_at",serviceCard);
    loadRows("projects","projectsList","title,category,description,image_url,created_at",projectCard);
    loadRows("courses","coursesList","title,description,fee,created_at",courseCard);
    const form=$("inquiryForm");
    if(form)form.addEventListener("submit",async event=>{
      event.preventDefault();
      if($("website")?.value) return; // Basic honeypot spam check.
      const name=$("inqName").value.trim(),phone=$("inqPhone").value.trim();
      const service=$("inqService").value,message=$("inqMessage").value.trim(),note=$("formNote");
      if(!name||!phone){note.textContent="Please enter your name and phone number.";return;}
      const payload={name,phone,service,message};
      if(supa){const {error}=await supa.from("inquiries").insert(payload);if(error)console.warn("Inquiry database save failed:",error.message);}
      const body=["GEOVEX Website Inquiry","Name: "+name,"Phone: "+phone,"Service: "+service,"Details: "+(message||"Not provided")].join("\n");
      note.textContent="WhatsApp is opening. Please review the message and press Send.";
      window.open("https://wa.me/8801608489646?text="+encodeURIComponent(body),"_blank","noopener,noreferrer");
      form.reset();
    });
  }
  document.addEventListener("DOMContentLoaded",init);
})();
let db=null,activeTab="services",editingId=null;
const $=id=>document.getElementById(id);
function status(t){$("panelStatus").textContent=t||"";}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
const configs={
 services:{title:"Services",table:"services",fields:["title","description"]},
 projects:{title:"Projects",table:"projects",fields:["title","category","description","image_url"]},
 courses:{title:"Courses",table:"courses",fields:["title","description","fee"]}
};
function init(){
 if(window.GEOVEX_SUPABASE_URL&&window.GEOVEX_SUPABASE_ANON_KEY&&window.supabase){db=window.supabase.createClient(window.GEOVEX_SUPABASE_URL,window.GEOVEX_SUPABASE_ANON_KEY);}
 else{$("loginStatus").textContent="Setup needed: add Supabase URL and publishable key in config.js, then redeploy.";}
}
window.addEventListener("DOMContentLoaded",()=>{
 init();
 $("loginForm").addEventListener("submit",async e=>{e.preventDefault();if(!db){$("loginStatus").textContent="Supabase is not configured yet.";return;}$("loginStatus").textContent="Signing in…";const {error}=await db.auth.signInWithPassword({email:$("email").value,password:$("password").value});if(error){$("loginStatus").textContent=error.message;return;}await showDashboard();});
 $("logout").addEventListener("click",async()=>{await db.auth.signOut();$("dashboard").classList.add("hidden");$("loginBox").classList.remove("hidden");$("logout").classList.add("hidden");});
 document.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>{activeTab=b.dataset.tab;editingId=null;document.querySelectorAll("[data-tab]").forEach(x=>x.classList.toggle("active",x===b));loadTab();}));
 if(db)db.auth.getSession().then(async({data})=>{if(data.session)await showDashboard();});
});
async function showDashboard(){
 const {data:{user}}=await db.auth.getUser();if(!user)return;
 const {data:profile,error}=await db.from("profiles").select("role").eq("id",user.id).single();
 if(error||profile?.role!=="admin"){await db.auth.signOut();$("loginStatus").textContent="Access denied. This account is not an authorized GEOVEX admin.";return;}
 $("loginBox").classList.add("hidden");$("dashboard").classList.remove("hidden");$("logout").classList.remove("hidden");loadTab();
}
function fieldMarkup(key,value=""){
 const label=key.replaceAll("_"," ");
 if(key==="description")return `<label>${label}<textarea name="${key}" rows="3">${esc(value)}</textarea></label>`;
 const type=key==="fee"?"number":key==="image_url"?"url":"text";
 const extra=key==="fee"?'min="0" step="0.01"':key==="image_url"?'placeholder="https://example.com/image.jpg"':'';
 return `<label>${label}<input name="${key}" type="${type}" ${extra} value="${esc(value)}" ${key==="fee"?'required':''} ${key==="title"?'required':''}></label>`;
}
async function loadTab(){
 status("Loading…");const panel=$("panel");
 if(activeTab==="inquiries"){
  const {data,error}=await db.from("inquiries").select("*").order("created_at",{ascending:false}).limit(100);
  if(error){status(error.message);return;}
  panel.innerHTML=`<h3>Customer Inquiries</h3>${(data||[]).map(x=>`<div class="item"><div><b>${esc(x.name)}</b><small>${esc(x.phone)} · ${esc(x.service||"General")} · ${new Date(x.created_at).toLocaleString()}</small><p>${esc(x.message)}</p></div><button class="adminBtn danger" data-del="${esc(x.id)}">Delete</button></div>`).join("")||"<p>No inquiries yet.</p>"}`;
  panel.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>removeRow("inquiries",b.dataset.del));status("");return;
 }
 const cfg=configs[activeTab];
 const {data,error}=await db.from(cfg.table).select("*").order("created_at",{ascending:false});
 if(error){status(error.message);return;}
 const current=(data||[]).find(x=>String(x.id)===String(editingId));
 panel.innerHTML=`<h3>Manage ${cfg.title}</h3>
 <form id="contentForm" class="adminForm">${cfg.fields.map(k=>fieldMarkup(k,current?.[k]??(k==="fee"?"0":""))).join("")}
 <div class="wide"><button class="adminBtn" type="submit">${current?"Update":"Add"} ${cfg.title.slice(0,-1)}</button>${current?'<button class="adminBtn secondary" type="button" id="cancelEdit">Cancel Edit</button>':''}</div></form>
 <hr><h3>Existing ${cfg.title}</h3>
 ${(data||[]).map(x=>`<div class="item"><div><b>${esc(x.title)}</b><small>${esc(x.category||"")}${x.description?" · "+esc(x.description):""}${x.fee!==undefined?" · ৳"+esc(x.fee):""}${x.image_url?" · Image added":""}</small></div><div class="itemActions"><button class="adminBtn secondary" data-edit="${esc(x.id)}">Edit</button><button class="adminBtn danger" data-del="${esc(x.id)}">Delete</button></div></div>`).join("")||"<p>No records yet.</p>"}`;
 $("contentForm").onsubmit=async e=>{
  e.preventDefault();const obj=Object.fromEntries(new FormData(e.target).entries());
  if(obj.fee!==undefined)obj.fee=Number(obj.fee);
  status(current?"Updating…":"Saving…");
  const result=current?await db.from(cfg.table).update(obj).eq("id",current.id):await db.from(cfg.table).insert(obj);
  if(result.error){status(result.error.message);return;}
  editingId=null;status(current?"Updated successfully.":"Added successfully.");await loadTab();
 };
 if(current)$("cancelEdit").onclick=()=>{editingId=null;loadTab();};
 panel.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>{editingId=b.dataset.edit;loadTab();window.scrollTo({top:0,behavior:"smooth"});});
 panel.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>removeRow(cfg.table,b.dataset.del));
 status("");
}
async function removeRow(table,id){if(!confirm("Delete this record? This cannot be undone."))return;const {error}=await db.from(table).delete().eq("id",id);if(error){status(error.message);return;}if(String(editingId)===String(id))editingId=null;status("Deleted.");loadTab();}

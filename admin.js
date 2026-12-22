(() => {
"use strict";
let db=null,activeTab="services",editingId=null;
const $=id=>document.getElementById(id);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const config={
 services:{title:"Services",table:"services",fields:[{key:"title",label:"Service title",type:"text",required:true},{key:"description",label:"Description",type:"textarea",wide:true}]},
 projects:{title:"Projects",table:"projects",fields:[{key:"title",label:"Project title",type:"text",required:true},{key:"category",label:"Category",type:"text"},{key:"description",label:"Description",type:"textarea",wide:true},{key:"image_url",label:"Image URL (HTTPS)",type:"url",wide:true}]},
 courses:{title:"Courses",table:"courses",fields:[{key:"title",label:"Course title",type:"text",required:true},{key:"description",label:"Description",type:"textarea",wide:true},{key:"fee",label:"Course fee (BDT)",type:"number",required:true}]}
};
const status=(msg,login=false)=>{($(login?"loginStatus":"panelStatus")).textContent=msg||"";};
function safeHttps(v){try{return new URL(v).protocol==="https:";}catch{return false;}}
async function isAdmin(){
 const {data:{user},error:userErr}=await db.auth.getUser();if(userErr||!user)return false;
 const {data,error}=await db.from("profiles").select("role").eq("id",user.id).single();
 if(error||data?.role!=="admin"){await db.auth.signOut();status("Access denied: this account is not an authorized administrator.",true);return false;}
 $("adminIdentity").textContent="Signed in: "+(user.email||"Admin");$("loginPanel").hidden=true;$("dashboard").hidden=false;$("logoutBtn").hidden=false;return true;
}
function setTab(tab){activeTab=tab;editingId=null;document.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));loadTab();}
async function start(){
 if(!window.supabase||!window.GEOVEX_SUPABASE_URL||!window.GEOVEX_SUPABASE_ANON_KEY){status("Supabase configuration missing. Check config.js.",true);return;}
 db=window.supabase.createClient(window.GEOVEX_SUPABASE_URL,window.GEOVEX_SUPABASE_ANON_KEY);
 $("loginForm").addEventListener("submit",async e=>{e.preventDefault();status("Signing in…",true);const {error}=await db.auth.signInWithPassword({email:$("loginEmail").value.trim(),password:$("loginPassword").value});if(error){status(error.message,true);return;}if(await isAdmin())setTab("services");});
 $("logoutBtn").addEventListener("click",async()=>{await db.auth.signOut();location.reload();});
 document.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>setTab(b.dataset.tab)));
 const {data}=await db.auth.getSession();if(data.session&&await isAdmin())setTab("services");
}
function formFields(c,row){return c.fields.map(f=>{const val=row?.[f.key]??"",cls=f.wide?"wide":"";if(f.type==="textarea")return `<label class="${cls}">${esc(f.label)}<textarea name="${f.key}" rows="3">${esc(val)}</textarea></label>`;return `<label class="${cls}">${esc(f.label)}<input name="${f.key}" type="${f.type}" value="${esc(val)}" ${f.required?"required":""} ${f.type==="number"?'min="0" step="0.01"':""}></label>`;}).join("");}
async function loadTab(){
 status("Loading…");const host=$("editor");
 if(activeTab==="inquiries"){await loadInquiries(host);return;}
 const c=config[activeTab],{data,error}=await db.from(c.table).select("*").order("created_at",{ascending:false});
 if(error){status("Load failed: "+error.message);return;}
 const rows=data||[],row=rows.find(x=>String(x.id)===String(editingId));
 host.innerHTML=`<h3>Manage ${esc(c.title)}</h3><form id="recordForm" class="admin-form">${formFields(c,row)}<div class="wide"><button class="admin-btn" type="submit">${row?"Update":"Add"} ${esc(c.title.slice(0,-1))}</button>${row?'<button class="admin-btn alt" type="button" id="cancelEdit">Cancel</button>':""}</div></form><hr><h3>Existing ${esc(c.title)}</h3>${rows.map(x=>`<article class="record"><div><b>${esc(x.title)}</b><p>${esc(x.category||"")}${x.fee!==undefined?" · ৳"+esc(x.fee):""}</p><p>${esc(x.description||"")}</p></div><div><button class="admin-btn alt" data-edit="${esc(x.id)}" type="button">Edit</button><button class="admin-btn danger" data-delete="${esc(x.id)}" type="button">Delete</button></div></article>`).join("")||'<p class="muted">No records yet.</p>'}`;
 $("recordForm").addEventListener("submit",saveRecord);$("cancelEdit")?.addEventListener("click",()=>{editingId=null;loadTab();});
 host.querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>{editingId=b.dataset.edit;loadTab();}));
 host.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>deleteRow(c.table,b.dataset.delete)));
 status(rows.length+" record(s) loaded.");
}
async function saveRecord(e){
 e.preventDefault();const c=config[activeTab],fd=new FormData(e.currentTarget),values={};
 for(const f of c.fields){let v=String(fd.get(f.key)||"").trim();if(f.required&&!v){status(f.label+" is required.");return;}
 if(f.key==="fee"){const n=Number(v);if(!Number.isFinite(n)||n<0){status("Enter a valid course fee.");return;}values[f.key]=n;}
 else if(f.key==="image_url"){if(v&&!safeHttps(v)){status("Image URL must start with HTTPS.");return;}values[f.key]=v||null;}
 else values[f.key]=v||null;}
 status("Saving…");const result=editingId?await db.from(c.table).update(values).eq("id",editingId):await db.from(c.table).insert(values);
 if(result.error){status("Save failed: "+result.error.message);return;}editingId=null;status("Saved.");await loadTab();
}
async function deleteRow(table,id){if(!confirm("Delete this record? This cannot be undone."))return;const {error}=await db.from(table).delete().eq("id",id);if(error){status("Delete failed: "+error.message);return;}status("Deleted.");await loadTab();}
async function loadInquiries(host){
 const {data,error}=await db.from("inquiries").select("*").order("created_at",{ascending:false}).limit(200);if(error){status("Could not load inquiries: "+error.message);return;}
 const rows=data||[];host.innerHTML=`<h3>Customer inquiries</h3><p class="muted">Latest ${rows.length} inquiry record(s).</p><div class="table-wrap"><table><thead><tr><th>Name / Phone</th><th>Service</th><th>Message</th><th>Received</th><th>Action</th></tr></thead><tbody>${rows.map(r=>`<tr><td><b>${esc(r.name)}</b><br>${esc(r.phone)}</td><td>${esc(r.service||"General")}</td><td>${esc(r.message||"")}</td><td>${r.created_at?esc(new Date(r.created_at).toLocaleString()):""}</td><td><button class="admin-btn danger" data-inquiry-delete="${esc(r.id)}" type="button">Delete</button></td></tr>`).join("")||'<tr><td colspan="5">No inquiries yet.</td></tr>'}</tbody></table></div>`;
 host.querySelectorAll("[data-inquiry-delete]").forEach(b=>b.addEventListener("click",()=>deleteRow("inquiries",b.dataset.inquiryDelete)));status("Inquiry list loaded.");
}
document.addEventListener("DOMContentLoaded",start);
})();
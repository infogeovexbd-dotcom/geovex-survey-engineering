(() => {
"use strict";
let db = null;
let activeTab = "services";
let editingId = null;
const $ = id => document.getElementById(id);
const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
}[ch]));
const configs = {
  services: {
    title:"Services", table:"services",
    fields:[
      {key:"title",label:"Service title",type:"text",required:true},
      {key:"description",label:"Description",type:"textarea",wide:true}
    ]
  },
  projects: {
    title:"Projects", table:"projects",
    fields:[
      {key:"title",label:"Project title",type:"text",required:true},
      {key:"category",label:"Category",type:"text"},
      {key:"description",label:"Description",type:"textarea",wide:true},
      {key:"image_url",label:"Image URL (HTTPS only)",type:"url",wide:true}
    ]
  },
  courses: {
    title:"Courses", table:"courses",
    fields:[
      {key:"title",label:"Course title",type:"text",required:true},
      {key:"description",label:"Description",type:"textarea",wide:true},
      {key:"fee",label:"Course fee (BDT)",type:"number",required:true}
    ]
  }
};

function setStatus(message, login=false) {
  (login ? $("loginStatus") : $("panelStatus")).textContent = message || "";
}
function safeImageUrl(value) {
  if (!value) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch { return ""; }
}
function setTab(tab) {
  activeTab = tab;
  editingId = null;
  document.querySelectorAll("[data-tab]").forEach(button =>
    button.classList.toggle("active", button.dataset.tab === tab)
  );
  loadTab();
}
async function requireAdmin() {
  const { data: { user }, error: userError } = await db.auth.getUser();
  if (userError || !user) return false;
  const { data: profile, error } = await db.from("profiles")
    .select("role").eq("id", user.id).single();
  if (error || profile?.role !== "admin") {
    await db.auth.signOut();
    $("loginStatus").textContent = "Access denied. This account is not an authorized GEOVEX administrator.";
    return false;
  }
  $("adminIdentity").textContent = "Signed in: " + (user.email || "Admin");
  $("loginPanel").hidden = true;
  $("dashboard").hidden = false;
  $("logoutBtn").hidden = false;
  return true;
}
async function start() {
  if (!window.supabase || !window.GEOVEX_SUPABASE_URL || !window.GEOVEX_SUPABASE_ANON_KEY) {
    $("loginStatus").textContent = "Supabase configuration is missing. Check config.js.";
    return;
  }
  db = window.supabase.createClient(window.GEOVEX_SUPABASE_URL, window.GEOVEX_SUPABASE_ANON_KEY);
  $("loginForm").addEventListener("submit", async event => {
    event.preventDefault();
    setStatus("Signing in…", true);
    const { error } = await db.auth.signInWithPassword({
      email: $("loginEmail").value.trim(),
      password: $("loginPassword").value
    });
    if (error) { setStatus(error.message, true); return; }
    if (await requireAdmin()) setTab("services");
  });
  $("logoutBtn").addEventListener("click", async () => {
    await db.auth.signOut();
    location.reload();
  });
  document.querySelectorAll("[data-tab]").forEach(button =>
    button.addEventListener("click", () => setTab(button.dataset.tab))
  );
  const { data } = await db.auth.getSession();
  if (data.session && await requireAdmin()) setTab("services");
}
function formMarkup(config, record) {
  return config.fields.map(field => {
    const value = record?.[field.key] ?? "";
    const cls = field.wide ? "wide" : "";
    if (field.type === "textarea") {
      return `<label class="${cls}">${esc(field.label)}<textarea name="${field.key}" rows="3">${esc(value)}</textarea></label>`;
    }
    return `<label class="${cls}">${esc(field.label)}<input name="${field.key}" type="${field.type}" value="${esc(value)}" ${field.required ? "required" : ""} ${field.type === "number" ? 'min="0" step="0.01"' : ""}></label>`;
  }).join("");
}
async function loadTab() {
  if (!db) return;
  setStatus("Loading records…");
  const host = $("editor");
  if (activeTab === "inquiries") return loadInquiries(host);
  const config = configs[activeTab];
  const { data, error } = await db.from(config.table).select("*").order("created_at", {ascending:false});
  if (error) { setStatus("Could not load records: " + error.message); return; }
  const rows = data || [];
  const record = rows.find(row => String(row.id) === String(editingId));
  host.innerHTML = `
    <h3>Manage ${esc(config.title)}</h3>
    <form id="recordForm" class="admin-form">
      ${formMarkup(config, record)}
      <div class="wide"><button class="admin-btn" type="submit">${record ? "Update" : "Add"} ${esc(config.title.slice(0,-1))}</button>
      ${record ? '<button class="admin-btn alt" type="button" id="cancelEdit">Cancel</button>' : ""}</div>
    </form>
    <hr><h3>Existing ${esc(config.title)}</h3>
    <div id="recordList">${rows.map(row => `
      <article class="record"><div><b>${esc(row.title)}</b>
        <p>${esc(row.category || "")}${row.fee !== undefined ? " · ৳" + esc(row.fee) : ""}</p>
        <p>${esc(row.description || "")}</p></div>
      <div class="record-actions"><button class="admin-btn alt" type="button" data-edit="${esc(row.id)}">Edit</button>
      <button class="admin-btn danger" type="button" data-delete="${esc(row.id)}">Delete</button></div></article>`).join("") || '<p class="muted">No records yet.</p>'}</div>`;
  $("recordForm").addEventListener("submit", saveRecord);
  const cancel = $("cancelEdit");
  if (cancel) cancel.addEventListener("click", () => { editingId = null; loadTab(); });
  host.querySelectorAll("[data-edit]").forEach(button =>
    button.addEventListener("click", () => { editingId = button.dataset.edit; loadTab(); })
  );
  host.querySelectorAll("[data-delete]").forEach(button =>
    button.addEventListener("click", () => deleteRecord(config.table, button.dataset.delete))
  );
  setStatus(`${rows.length} record(s) loaded.`);
}
async function saveRecord(event) {
  event.preventDefault();
  const config = configs[activeTab];
  const formData = new FormData(event.currentTarget);
  const values = {};
  for (const field of config.fields) {
    let value = String(formData.get(field.key) ?? "").trim();
    if (field.required && !value) { setStatus(`${field.label} is required.`); return; }
    if (field.key === "fee") {
      const number = Number(value);
      if (!Number.isFinite(number) || number < 0) { setStatus("Enter a valid non-negative course fee."); return; }
      values[field.key] = number;
    } else if (field.key === "image_url") {
      if (value && !safeImageUrl(value)) { setStatus("Project image URL must use HTTPS."); return; }
      values[field.key] = value || null;
    } else {
      values[field.key] = value;
    }
  }
  setStatus("Saving…");
  const result = editingId
    ? await db.from(config.table).update(values).eq("id", editingId)
    : await db.from(config.table).insert(values);
  if (result.error) { setStatus("Save failed: " + result.error.message); return; }
  editingId = null;
  setStatus("Saved successfully.");
  await loadTab();
}
async function deleteRecord(table, id) {
  if (!confirm("Delete this record? This cannot be undone.")) return;
  setStatus("Deleting…");
  const { error } = await db.from(table).delete().eq("id", id);
  if (error) { setStatus("Delete failed: " + error.message); return; }
  editingId = null;
  setStatus("Record deleted.");
  await loadTab();
}
async function loadInquiries(host) {
  const { data, error } = await db.from("inquiries").select("*").order("created_at", {ascending:false}).limit(200);
  if (error) { setStatus("Could not load inquiries: " + error.message); return; }
  const rows = data || [];
  host.innerHTML = `<h3>Customer inquiries</h3><p class="muted">Latest ${rows.length} inquiry record(s).</p>
  <div class="table-wrap"><table><thead><tr><th>Name / Phone</th><th>Service</th><th>Message</th><th>Received</th><th>Action</th></tr></thead><tbody>
  ${rows.map(row => `<tr><td><b>${esc(row.name)}</b><br>${esc(row.phone)}</td><td>${esc(row.service || "General")}</td><td>${esc(row.message || "")}</td><td>${row.created_at ? esc(new Date(row.created_at).toLocaleString()) : ""}</td><td><button class="admin-btn danger" type="button" data-delete-inquiry="${esc(row.id)}">Delete</button></td></tr>`).join("") || '<tr><td colspan="5">No inquiries yet.</td></tr>'}
  </tbody></table></div>`;
  host.querySelectorAll("[data-delete-inquiry]").forEach(button =>
    button.addEventListener("click", () => deleteRecord("inquiries", button.dataset.deleteInquiry))
  );
  setStatus("Inquiry list loaded.");
}
window.addEventListener("DOMContentLoaded", start);
})();
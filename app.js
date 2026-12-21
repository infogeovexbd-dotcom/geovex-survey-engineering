document.addEventListener("DOMContentLoaded", () => {
  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  const menu = document.getElementById("menuBtn");
  const nav = document.getElementById("nav");
  if (menu && nav) {
    menu.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      menu.setAttribute("aria-expanded", String(open));
    });
    nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
      nav.classList.remove("open");
      menu.setAttribute("aria-expanded", "false");
    }));
  }

  const supa = (window.GEOVEX_SUPABASE_URL && window.GEOVEX_SUPABASE_ANON_KEY && window.supabase)
    ? window.supabase.createClient(window.GEOVEX_SUPABASE_URL, window.GEOVEX_SUPABASE_ANON_KEY)
    : null;

  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[ch]));

  async function loadServices() {
    if (!supa) return;
    const { data, error } = await supa.from("services").select("title,description").order("created_at");
    if (error || !data?.length) return;
    const host = document.getElementById("servicesList");
    if (!host) return;
    const icons = ["⌖","◎","▧","⌗","▤","⌘"];
    host.innerHTML = data.map((item, i) =>
      `<article class="service-card"><span class="service-icon">${icons[i % icons.length]}</span><h3>${esc(item.title)}</h3><p>${esc(item.description)}</p></article>`
    ).join("");
  }

  async function loadProjects() {
    if (!supa) return;
    const { data, error } = await supa.from("projects").select("title,category,description,image_url").order("created_at", {ascending:false});
    if (error || !data?.length) return;
    const host = document.getElementById("projectsList");
    if (!host) return;
    const classes = ["project-one","project-two","project-three"];
    host.innerHTML = data.map((item, i) => {
      const image = item.image_url && /^https:\/\/[^\s"'<>]+$/i.test(item.image_url)
        ? ` style="background-image:linear-gradient(0deg,rgba(5,20,40,.82),rgba(5,20,40,.12)),url('${esc(item.image_url)}');background-size:cover;background-position:center"`
        : "";
      return `<article class="project-card ${classes[i % classes.length]}"${image}><span>${esc(item.category || "PROJECT")}</span><h3>${esc(item.title)}</h3></article>`;
    }).join("");
  }

  loadServices();
  loadProjects();

  const form = document.getElementById("inquiryForm");
  if (form) form.addEventListener("submit", async event => {
    event.preventDefault();
    const value = id => document.getElementById(id).value.trim();
    const item = {
      name: value("inqName"),
      phone: value("inqPhone"),
      service: value("inqService"),
      message: value("inqMessage")
    };
    if (!item.name || !item.phone) return;
    const note = document.getElementById("formNote");
    if (note) note.textContent = "Opening WhatsApp with your inquiry…";

    if (supa) {
      try {
        const { error } = await supa.from("inquiries").insert(item);
        if (error) console.warn("Inquiry could not be saved to database:", error.message);
      } catch (err) {
        console.warn("Inquiry database save failed:", err);
      }
    }

    const message = [
      "GEOVEX Survey & Engineering Inquiry",
      `Name: ${item.name}`,
      `Phone: ${item.phone}`,
      `Service: ${item.service}`,
      `Project details: ${item.message || "Not provided"}`
    ].join("\n");
    const url = "https://wa.me/8801608489646?text=" + encodeURIComponent(message);
    window.open(url, "_blank", "noopener,noreferrer");
  });
});

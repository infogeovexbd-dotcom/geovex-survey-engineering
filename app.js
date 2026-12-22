document.addEventListener("DOMContentLoaded", () => {
  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  const supa = (
    window.GEOVEX_SUPABASE_URL &&
    window.GEOVEX_SUPABASE_ANON_KEY &&
    window.supabase
  )
    ? window.supabase.createClient(
        window.GEOVEX_SUPABASE_URL,
        window.GEOVEX_SUPABASE_ANON_KEY
      )
    : null;

  async function loadSiteSettings() {
    if (!supa) return;

    try {
      const { data, error } = await supa
        .from("site_settings")
        .select("company_name, phone, whatsapp, email, address")
        .eq("id", 1)
        .maybeSingle();

      if (error) throw error;
      if (!data) return;

      const contact = document.querySelector("#contact .contact > div");
      if (!contact) return;

      const paragraphs = contact.querySelectorAll("p");
      const phoneLine = paragraphs[1];
      const emailLine = paragraphs[2];
      const addressLine = paragraphs[3];

      const phone = (data.phone || "").trim();
      const whatsapp = (data.whatsapp || "").replace(/\D/g, "");
      const email = (data.email || "").trim();
      const address = (data.address || "").trim();

      if (phoneLine && phone) {
        const link = phoneLine.querySelector("a");
        if (link) {
          link.textContent = phone;
          link.href = whatsapp
            ? "https://wa.me/" + whatsapp
            : "tel:" + phone;
        } else {
          phoneLine.textContent = "Phone / WhatsApp: " + phone;
        }
      }

      if (emailLine && email) {
        const link = emailLine.querySelector("a");
        if (link) {
          link.textContent = email;
          link.href = "mailto:" + email;
        } else {
          emailLine.textContent = "Email: " + email;
        }
      }

      if (addressLine && address) {
        addressLine.textContent = address;
      }

      document.querySelectorAll('a[href*="wa.me/8801608489646"]')
        .forEach(link => {
          if (whatsapp) {
            link.href = "https://wa.me/" + whatsapp;
          }
        });

    } catch (err) {
      console.warn("Could not load GEOVEX site settings:", err.message || err);
    }
  }

  loadSiteSettings();

  const form = document.getElementById("inquiryForm");

  if (form) {
    form.addEventListener("submit", async event => {
      event.preventDefault();

      const item = {
        name: document.getElementById("inqName").value.trim(),
        phone: document.getElementById("inqPhone").value.trim(),
        service: document.getElementById("inqService").value,
        message: document.getElementById("inqMessage").value.trim()
      };

      if (!item.name || !item.phone) return;

      const note = document.getElementById("formNote");
      if (note) note.textContent = "Preparing WhatsApp message…";

      if (supa) {
        try {
          const { error } = await supa.from("inquiries").insert(item);
          if (error) {
            console.warn("Inquiry was not saved:", error.message);
          }
        } catch (err) {
          console.warn("Inquiry save failed:", err);
        }
      }

      const msg = [
        "GEOVEX Survey & Engineering Inquiry",
        `Name: ${item.name}`,
        `Phone: ${item.phone}`,
        `Service: ${item.service}`,
        `Details: ${item.message || "Not provided"}`
      ].join("\n");

      window.open(
        "https://wa.me/8801608489646?text=" + encodeURIComponent(msg),
        "_blank",
        "noopener,noreferrer"
      );

      if (note) {
        note.textContent =
          "WhatsApp opened. Please press Send to submit your inquiry.";
      }
    });
  }
});

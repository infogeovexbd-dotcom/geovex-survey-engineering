async function loadProjects() {
    if (!supa) return;

    const container = document.getElementById("projectsList");
    if (!container) return;

    try {
      const { data, error } = await supa
        .from("projects")
        .select("title, category, description, image_url")
        .order("created_at", { ascending: false });

      if (error) throw error;

      if (!data || !data.length) return;

      container.replaceChildren();

      data.forEach(project => {
        const card = document.createElement("article");

        const title = document.createElement("h3");
        title.textContent = project.title;

        const category = document.createElement("small");
        category.textContent = project.category || "";

        const description = document.createElement("p");
        description.textContent = project.description || "";

        card.append(title, category, description);
        container.appendChild(card);
      });

    } catch (error) {
      console.error("Projects loading failed:", error);
    }
  }

  loadProjects();

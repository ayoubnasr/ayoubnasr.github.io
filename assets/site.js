/* Shared header, footer, scroll reveal. Loaded with `defer` on every page. */
(function () {
  const root = document.body.dataset.root || "";
  const section = document.body.dataset.section || "index.html";
  const pages = [
    ["index.html", "Home"],
    ["research.html", "Research"],
    ["fyp.html", "FYP"],
    ["experience.html", "Internship"],
    ["projects.html", "Projects"],
    ["highlights.html", "Highlights"],
    ["growth.html", "Reflection"],
  ];
  const burger = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';

  const header = document.createElement("header");
  header.className = "site-header";
  header.innerHTML = `
    <a class="skip" href="#main">Skip to content</a>
    <div class="wrap">
      <a class="brand" href="${root}index.html" aria-label="Ayoub Nasr, home">
        <span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
        <span class="brand-name">Ayoub Nasr</span>
      </a>
      <div style="display:flex;align-items:center">
        <nav class="nav" id="nav" aria-label="Main">
          ${pages.map(([href, label], i) => `<a href="${root}${href}" class="${section === href ? "active" : ""}"><span class="ix">0${i}</span>${label}</a>`).join("")}
        </nav>
        <button class="icon-btn menu-btn" id="menu" aria-label="Open menu" aria-expanded="false">${burger}</button>
      </div>
    </div>`;
  document.body.prepend(header);

  const footer = document.createElement("footer");
  footer.className = "site-footer";
  footer.innerHTML = `
    <div class="wrap">
      <div class="cols">
        <div>
          <div class="eyebrow">Contact</div>
          <h4>Working on scientific ML or computational physics? I’d like to hear about it.</h4>
        </div>
        <div class="links">
          <a href="mailto:asn18@mail.aub.edu">asn18@mail.aub.edu</a>
          <a href="https://github.com/ayoubnasr" target="_blank" rel="noopener">github.com/ayoubnasr ↗</a>
          <span class="muted">American University of Beirut · MSFEA</span>
        </div>
      </div>
      <div class="fine">
        <span>© ${new Date().getFullYear()} Ayoub Nasr · Beirut</span>
        <span>Built by hand in HTML, CSS and JS. No templates, no frameworks.</span>
      </div>
    </div>`;
  document.body.append(footer);

  const mbtn = document.getElementById("menu"), nav = document.getElementById("nav");
  mbtn.addEventListener("click", () => mbtn.setAttribute("aria-expanded", nav.classList.toggle("open")));

  const els = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach((el) => io.observe(el));
  } else els.forEach((el) => el.classList.add("in"));

  document.querySelectorAll("[data-count]").forEach((el) => {
    const target = parseFloat(el.dataset.count), dec = (el.dataset.count.split(".")[1] || "").length;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; io.disconnect();
      const t0 = performance.now();
      const step = (t) => { const p = Math.min(1, (t - t0) / 1200), k = 1 - Math.pow(1 - p, 3); el.textContent = (target * k).toFixed(dec); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
    io.observe(el);
  });
})();
window.cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

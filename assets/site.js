/* Shared header, footer, theme, scroll reveal. Loaded with `defer` on every page. */
(function () {
  const root = document.body.dataset.root || "";
  const here = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  const section = document.body.dataset.section || here;

  const pages = [
    ["index.html", "Home"],
    ["research.html", "Research"],
    ["fyp.html", "FYP"],
    ["experience.html", "Internship"],
    ["projects.html", "Projects"],
    ["highlights.html", "Highlights"],
    ["growth.html", "Reflection"],
  ];

  const sun = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  const moon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';
  const burger = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';

  const header = document.createElement("header");
  header.className = "site-header";
  header.innerHTML = `
    <a class="skip" href="#main">Skip to content</a>
    <div class="wrap">
      <a class="brand" href="${root}index.html" aria-label="Ayoub Nasr, home">
        <span class="brand-mark">∂u</span><span class="brand-name">Ayoub Nasr</span>
      </a>
      <div style="display:flex;align-items:center">
        <nav class="nav" id="nav" aria-label="Main">
          ${pages.map(([href, label]) => `<a href="${root}${href}" class="${section === href ? "active" : ""}">${label}</a>`).join("")}
        </nav>
        <button class="icon-btn" id="theme" aria-label="Toggle dark mode"></button>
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
          <div class="eyebrow">Get in touch</div>
          <h4>Interested in scientific machine learning? Let’s talk.</h4>
        </div>
        <div class="links">
          <a href="mailto:asn18@mail.aub.edu">asn18@mail.aub.edu</a>
          <a href="https://github.com/ayoubnasr" target="_blank" rel="noopener">github.com/ayoubnasr</a>
          <span class="muted">American University of Beirut · MSFEA</span>
        </div>
      </div>
      <div class="fine">
        <span>© ${new Date().getFullYear()} Ayoub Nasr</span>
        <span>Hand-built in HTML, CSS &amp; JS. The home-page figure is a live finite-volume Burgers solver.</span>
      </div>
    </div>`;
  document.body.append(footer);

  // theme
  const tbtn = document.getElementById("theme");
  const setIcon = () => (tbtn.innerHTML = document.documentElement.dataset.theme === "dark" ? sun : moon);
  setIcon();
  tbtn.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) {}
    setIcon();
    window.dispatchEvent(new Event("themechange"));
  });

  // mobile menu
  const mbtn = document.getElementById("menu"), nav = document.getElementById("nav");
  mbtn.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    mbtn.setAttribute("aria-expanded", open);
  });

  // reveal on scroll
  const els = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    els.forEach((el) => io.observe(el));
  } else els.forEach((el) => el.classList.add("in"));

  // count-up stats
  document.querySelectorAll("[data-count]").forEach((el) => {
    const target = parseFloat(el.dataset.count), dec = (el.dataset.count.split(".")[1] || "").length;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; io.disconnect();
      const t0 = performance.now();
      const step = (t) => {
        const p = Math.min(1, (t - t0) / 1100), k = 1 - Math.pow(1 - p, 3);
        el.textContent = (target * k).toFixed(dec);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    io.observe(el);
  });
})();

/* helper used by canvases: read a CSS variable */
window.cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

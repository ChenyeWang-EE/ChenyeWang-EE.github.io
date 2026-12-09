(() => {
  const header = document.querySelector(".site-header");
  const menuButton = document.querySelector(".menu-toggle");
  const nav = document.getElementById("site-nav");
  const navLinks = [...nav.querySelectorAll("a")];
  const sections = navLinks.map(link => document.querySelector(link.hash)).filter(Boolean);

  /* Mobile menu */
  function setMenu(open) {
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  menuButton.hidden = false;
  menuButton.addEventListener("click", () => setMenu(menuButton.getAttribute("aria-expanded") !== "true"));
  nav.addEventListener("click", event => { if (event.target.closest("a")) setMenu(false); });
  document.addEventListener("click", event => { if (!header.contains(event.target)) setMenu(false); });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      menuButton.focus();
    }
  });
  window.matchMedia("(min-width: 1001px)").addEventListener("change", () => setMenu(false));

  /* Highlight the section being read */
  let frameRequested = false;
  function updateCurrentSection() {
    frameRequested = false;
    const readingLine = header.offsetHeight + Math.min(160, window.innerHeight * .25);
    let current = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= readingLine) current = section;
    }
    const root = document.documentElement;
    if (window.scrollY + root.clientHeight >= root.scrollHeight - 2) current = sections[sections.length - 1];
    for (const link of navLinks) {
      if (link.hash === "#" + current.id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
    header.classList.toggle("scrolled", window.scrollY > 4);
  }
  function scheduleUpdate() {
    if (frameRequested) return;
    frameRequested = true;
    requestAnimationFrame(updateCurrentSection);
  }
  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate);
  updateCurrentSection();

  /* Fade sections and papers in as they enter the viewport.
     Anything already on screen is shown at once, and everything is shown
     if the observer never answers, so content can never stay hidden. */
  const revealed = [...document.querySelectorAll(".reveal")];
  const show = element => element.classList.add("is-visible");
  const pending = new Set();
  if ("IntersectionObserver" in window) {
    let answered = false;
    const observer = new IntersectionObserver(entries => {
      answered = true;
      for (const entry of entries) {
        if (entry.isIntersecting) {
          show(entry.target);
          observer.unobserve(entry.target);
        }
      }
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0 });
    for (const element of revealed) {
      if (element.getBoundingClientRect().top < window.innerHeight) show(element);
      else {
        observer.observe(element);
        pending.add(element);
      }
    }
    setTimeout(() => { if (!answered) revealed.forEach(show); }, 2000);
  } else {
    revealed.forEach(show);
  }

  /* Safety net: shortly after any scroll (including jumps from the menu),
     show whatever is on screen, in case the observer is late. */
  let checkQueued = false;
  function revealOnScreen() {
    checkQueued = false;
    for (const element of pending) {
      if (element.classList.contains("is-visible") || element.getBoundingClientRect().top < window.innerHeight) {
        show(element);
        pending.delete(element);
      }
    }
    if (!pending.size) window.removeEventListener("scroll", queueRevealCheck);
  }
  function queueRevealCheck() {
    if (checkQueued) return;
    checkQueued = true;
    setTimeout(revealOnScreen, 150);
  }
  if (pending.size) window.addEventListener("scroll", queueRevealCheck, { passive: true });

  /* Publication filter: Selected (default) / All / Journal / Conference */
  const filterBar = document.querySelector(".pub-filters");
  const pubList = document.getElementById("pub-list");
  if (filterBar && pubList) {
    const buttons = [...filterBar.querySelectorAll("button")];
    const status = document.getElementById("filter-status");
    filterBar.hidden = false;
    for (const button of buttons) {
      button.addEventListener("click", () => {
        pubList.dataset.filter = button.dataset.filter;
        for (const other of buttons) other.setAttribute("aria-pressed", String(other === button));
        const shown = [...pubList.children].filter(item => item.getClientRects().length > 0);
        shown.forEach(show);
        status.textContent = shown.length + (shown.length === 1 ? " publication shown." : " publications shown.");
        scheduleUpdate();
      });
    }
  }

  /* Enlarge a figure */
  const viewer = document.getElementById("figure-viewer");
  if (typeof viewer.showModal === "function") {
    const image = document.getElementById("figure-image");
    const title = document.getElementById("figure-title");
    for (const thumb of document.querySelectorAll(".pub-thumb")) {
      thumb.addEventListener("click", event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        image.src = thumb.href;
        image.alt = thumb.querySelector("img").alt;
        title.textContent = thumb.closest(".pub").querySelector(".pub-title").textContent.trim();
        viewer.showModal();
      });
    }
    viewer.addEventListener("click", event => {
      if (event.target !== viewer) return;
      const box = viewer.getBoundingClientRect();
      const outside = event.clientX < box.left || event.clientX > box.right ||
                      event.clientY < box.top || event.clientY > box.bottom;
      if (outside) viewer.close();
    });
  }
})();

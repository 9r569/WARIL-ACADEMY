(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const themeButton = $("#theme-toggle");
  const menuButton = $("#menu-toggle");
  const searchOverlay = $("#search-overlay");
  const searchInput = $("#search-input");
  const searchResults = $("#search-results");
  const toast = $("#toast");
  let selectedResult = 0;
  let resultLinks = [];

  const showToast = (message) => {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    window.setTimeout(() => toast.classList.remove("show"), 1900);
  };

  themeButton?.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("waril-theme", next); } catch (_) {}
    themeButton.setAttribute("aria-label", next === "dark" ? "Switch to light theme" : "Switch to dark theme");
    const glyph = $(".theme-glyph", themeButton);
    if (glyph) glyph.textContent = next === "dark" ? "☼" : "☾";
  });

  const closeMenu = () => {
    document.body.classList.remove("menu-open");
    menuButton?.setAttribute("aria-expanded", "false");
    menuButton?.setAttribute("aria-label", "Open navigation");
  };
  menuButton?.addEventListener("click", () => {
    const open = document.body.classList.toggle("menu-open");
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  });
  $$(".nav-link").forEach(link => link.addEventListener("click", closeMenu));

  const openSearch = () => {
    searchOverlay.hidden = false;
    searchInput?.focus();
    renderResults("");
  };
  const closeSearch = () => {
    searchOverlay.hidden = true;
    $("#search-trigger")?.focus();
  };
  $("#search-trigger")?.addEventListener("click", openSearch);
  searchOverlay?.addEventListener("click", event => {
    if (event.target === searchOverlay) closeSearch();
  });
  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      openSearch();
    }
    if (event.key === "Escape" && !searchOverlay.hidden) closeSearch();
    if (event.key === "ArrowDown" && !searchOverlay.hidden) {
      event.preventDefault();
      selectedResult = Math.min(selectedResult + 1, resultLinks.length - 1);
      updateSelected();
    }
    if (event.key === "ArrowUp" && !searchOverlay.hidden) {
      event.preventDefault();
      selectedResult = Math.max(0, selectedResult - 1);
      updateSelected();
    }
    if (event.key === "Enter" && !searchOverlay.hidden && resultLinks[selectedResult]) {
      resultLinks[selectedResult].click();
    }
  });

  function updateSelected() {
    resultLinks.forEach((link, index) => link.classList.toggle("selected", index === selectedResult));
    resultLinks[selectedResult]?.scrollIntoView({ block: "nearest" });
  }

  function renderResults(query) {
    if (!searchResults) return;
    const normalized = query.trim().toLowerCase();
    const items = $$(".nav-link").filter(link => {
      const haystack = (link.textContent + " " + (link.dataset.search || "")).toLowerCase();
      return !normalized || haystack.includes(normalized);
    }).slice(0, 12);
    searchResults.replaceChildren();
    if (!items.length) {
      const empty = document.createElement("p");
      empty.className = "search-hint";
      empty.textContent = "No matching topics. Try another search.";
      searchResults.append(empty);
    } else {
      items.forEach(item => {
        const result = document.createElement("a");
        result.className = "search-result";
        result.href = item.getAttribute("href");
        const label = document.createElement("span");
        label.textContent = item.textContent.trim();
        const hint = document.createElement("small");
        hint.textContent = "Open topic ↗";
        result.append(label, hint);
        result.addEventListener("click", () => {
          closeSearch();
          closeMenu();
        });
        searchResults.append(result);
      });
    }
    resultLinks = $$(".search-result", searchResults);
    selectedResult = 0;
    updateSelected();
  }
  searchInput?.addEventListener("input", () => renderResults(searchInput.value));

  $("#copy-example")?.addEventListener("click", async event => {
    const code = 'const message = "Hello, WARIL!";\ndisplay(message)';
    try {
      await navigator.clipboard.writeText(code);
      event.currentTarget.textContent = "Copied";
      showToast("Code copied to clipboard");
      window.setTimeout(() => { event.currentTarget.textContent = "Copy code"; }, 1600);
    } catch (_) {
      showToast("Clipboard access is unavailable in this browser");
    }
  });

  const navLinks = $$(".nav-link");
  const sections = navLinks.map(link => $(link.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const match = navLinks.find(link => link.getAttribute("href") === "#" + entry.target.id);
        if (match) {
          navLinks.forEach(link => link.classList.toggle("active", link === match));
        }
      });
    }, { rootMargin: "-20% 0px -70% 0px" });
    sections.forEach(section => observer.observe(section));
  }
})();
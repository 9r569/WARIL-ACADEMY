(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const navRoot = $("#module-navigation");
  const directoryRoot = $("#module-directory-list");
  const moduleRoot = $("#module-content");
  const tocRoot = $("#page-toc-links");
  const searchOverlay = $("#search-overlay");
  const searchInput = $("#search-input");
  const searchResults = $("#search-results");
  const menuButton = $("#menu-toggle");

  let modules = [];
  let selectedResult = 0;
  let resultLinks = [];

  const linkTo = (item, hash = "") =>
    `module.html?id=${encodeURIComponent(item.id)}${hash ? "#" + encodeURIComponent(hash) : ""}`;

  const escapeText = value => String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  function closeMenu() {
    document.body.classList.remove("menu-open");
    menuButton?.setAttribute("aria-expanded", "false");
    menuButton?.setAttribute("aria-label", "Open navigation");
  }

  function renderNavigation(currentId) {
    if (!navRoot) return;
    navRoot.replaceChildren();

    const groups = new Map();
    modules.forEach(item => {
      if (!groups.has(item.group)) groups.set(item.group, []);
      groups.get(item.group).push(item);
    });

    groups.forEach((items, group) => {
      const section = document.createElement("section");
      section.className = "nav-group";

      const heading = document.createElement("div");
      heading.className = "nav-group-title";
      heading.textContent = group;
      section.append(heading);

      items.forEach(item => {
        const a = document.createElement("a");
        a.className = "module-nav-link" + (item.id === currentId ? " active" : "");
        a.href = linkTo(item);
        if (item.id === currentId) a.setAttribute("aria-current", "page");

        const number = document.createElement("span");
        number.className = "nav-number";
        number.textContent = item.number;

        const label = document.createElement("span");
        label.textContent = item.shortTitle;

        a.append(number, label);
        a.addEventListener("click", closeMenu);
        section.append(a);
      });

      navRoot.append(section);
    });
  }

  function renderDirectory() {
    if (!directoryRoot) return;
    directoryRoot.replaceChildren();

    const groups = new Map();
    modules.forEach(item => {
      if (!groups.has(item.group)) groups.set(item.group, []);
      groups.get(item.group).push(item);
    });

    groups.forEach((items, group) => {
      const heading = document.createElement("h3");
      heading.className = "directory-group-title";
      heading.textContent = group;
      directoryRoot.append(heading);

      items.forEach(item => {
        const a = document.createElement("a");
        a.className = "directory-item";
        a.href = linkTo(item);

        const number = document.createElement("span");
        number.className = "directory-number";
        number.textContent = item.number;

        const copy = document.createElement("span");
        copy.className = "directory-copy";

        const title = document.createElement("strong");
        title.textContent = item.title;

        const summary = document.createElement("span");
        summary.textContent = item.summary;

        copy.append(title, summary);

        const open = document.createElement("span");
        open.className = "directory-open";
        open.setAttribute("aria-hidden", "true");
        open.textContent = ">";

        a.append(number, copy, open);
        directoryRoot.append(a);
      });
    });
  }

  function renderModule() {
    if (!moduleRoot) return;

    const id = new URLSearchParams(location.search).get("id") || "introduction";
    const index = modules.findIndex(item => item.id === id);
    const item = modules[index];

    if (!item) {
      const error = document.createElement("section");
      error.className = "module-hero";
      error.innerHTML =
        '<div class="module-label">DOCUMENTATION</div><h1>Module not found</h1>' +
        '<p class="module-summary">The requested module could not be found. Return to the Academy documentation library.</p>' +
        '<p><a class="primary-button" href="index.html">Back to documentation</a></p>';
      moduleRoot.replaceChildren(error);
      document.title = "Module not found | WARIL Academy";
      return;
    }

    document.title = item.title + " | WARIL Academy";

    const fragment = document.createDocumentFragment();

    const breadcrumb = document.createElement("div");
    breadcrumb.className = "breadcrumbs";
    breadcrumb.innerHTML =
      '<a href="index.html">WARIL ACADEMY</a><span>/</span><span>MODULE ' +
      escapeText(item.number) + '</span>';

    const hero = document.createElement("section");
    hero.className = "module-hero";
    hero.innerHTML =
      '<div class="module-label">' + escapeText(item.label) + '</div>' +
      '<h1>' + escapeText(item.title) + '</h1>' +
      '<p class="module-summary">' + escapeText(item.summary) + '</p>' +
      '<div class="module-meta"><span>Module ' + escapeText(item.number) +
      ' of ' + modules.length + '</span><span>' + escapeText(item.group) +
      '</span><span class="status-label">' + escapeText(item.status) + '</span></div>';

    const intro = document.createElement("section");
    intro.className = "module-intro";
    intro.id = "introduction";
    intro.innerHTML = '<h2>Introduction</h2><p>' + escapeText(item.introduction) + '</p>';

    const notice = document.createElement("aside");
    notice.className = "accuracy-note";
    notice.innerHTML =
      '<strong>Documentation status and accuracy</strong>' +
      '<p>Approved design, implemented functionality and tested behavior are different states. ' +
      'Treat examples as illustrative unless they are explicitly marked and verified as executable. ' +
      'Normative technical details must be traced to the approved WARIL source specification.</p>';

    fragment.append(breadcrumb, hero, intro, notice);

    if (Array.isArray(item.learningObjectives) && item.learningObjectives.length) {
      const objectives = document.createElement("section");
      objectives.className = "learning-objectives";
      const heading = document.createElement("h2");
      heading.textContent = "What you will learn";
      const list = document.createElement("ul");
      item.learningObjectives.forEach(objective => {
        const li = document.createElement("li");
        li.textContent = objective;
        list.append(li);
      });
      objectives.append(heading, list);
      fragment.append(objectives);
    }

    const guide = document.createElement("section");
    guide.className = "module-guide";
    const prerequisite = document.createElement("p");
    const prerequisiteLabel = document.createElement("strong");
    prerequisiteLabel.textContent = "Prerequisites: ";
    prerequisite.append(prerequisiteLabel, document.createTextNode(item.prerequisites || "No prerequisite specified."));
    const focus = document.createElement("p");
    const focusLabel = document.createElement("strong");
    focusLabel.textContent = "Study focus: ";
    focus.append(focusLabel, document.createTextNode(item.studyFocus || ""));
    guide.append(prerequisite, focus);
    fragment.append(guide);

    (item.sections || []).forEach((section, sectionIndex) => {
      const article = document.createElement("section");
      article.className = "module-section";
      article.id = section.anchor || "section-" + (sectionIndex + 1);

      const h2 = document.createElement("h2");
      h2.textContent = section.title;

      const p = document.createElement("p");
      p.textContent = section.body;

      article.append(h2, p);

      if (section.reviewQuestion) {
        const review = document.createElement("p");
        review.className = "review-question";
        const label = document.createElement("strong");
        label.textContent = "Check your understanding: ";
        review.append(label, document.createTextNode(section.reviewQuestion));
        article.append(review);
      }
      fragment.append(article);
    });

    const pagination = document.createElement("nav");
    pagination.className = "module-pagination";
    pagination.setAttribute("aria-label", "Module navigation");

    if (modules[index - 1]) {
      const previous = document.createElement("a");
      previous.href = linkTo(modules[index - 1]);
      previous.innerHTML = '<small>PREVIOUS MODULE</small>&lt; ' +
        escapeText(modules[index - 1].shortTitle);
      pagination.append(previous);
    } else {
      pagination.append(document.createElement("span"));
    }

    if (modules[index + 1]) {
      const next = document.createElement("a");
      next.href = linkTo(modules[index + 1]);
      next.style.textAlign = "right";
      next.innerHTML = '<small>NEXT MODULE</small>' +
        escapeText(modules[index + 1].shortTitle) + ' &gt;';
      pagination.append(next);
    }

    fragment.append(pagination);
    moduleRoot.replaceChildren(fragment);

    if (tocRoot) {
      tocRoot.replaceChildren();

      const tocItems = [
        ["Introduction", "introduction"],
        ...(item.sections || []).map((section, i) => [
          section.title,
          section.anchor || "section-" + (i + 1)
        ])
      ];

      tocItems.forEach(([label, target], i) => {
        const a = document.createElement("a");
        a.className = "toc-link" + (i === 0 ? " active" : "");
        a.href = "#" + target;
        a.textContent = label;
        tocRoot.append(a);
      });
    }
  }

  function collectSearchEntries() {
    return modules.flatMap(item => {
      const entries = [{
        item,
        title: item.title,
        description: item.summary,
        target: "",
        type: "MODULE",
        searchable: [item.title, item.summary, item.introduction, item.group, item.label].join(" ")
      }];

      (item.sections || []).forEach((section, index) => {
        entries.push({
          item,
          title: section.title,
          description: section.body,
          target: section.anchor || "section-" + (index + 1),
          type: "TOPIC",
          searchable: [section.title, section.body, item.title, item.group].join(" ")
        });
      });

      return entries;
    });
  }

  function renderSearch(query) {
    if (!searchResults) return;

    const term = query.trim().toLowerCase();
    const entries = collectSearchEntries();
    const matches = (term
      ? entries.filter(entry => entry.searchable.toLowerCase().includes(term))
      : modules.map(item => ({
          item,
          title: item.title,
          description: item.summary,
          target: "",
          type: "MODULE"
        }))
    ).slice(0, 15);

    searchResults.replaceChildren();

    if (!matches.length) {
      const empty = document.createElement("p");
      empty.textContent = "No matching modules or topics. Try another search term.";
      searchResults.append(empty);
    } else {
      matches.forEach(entry => {
        const a = document.createElement("a");
        a.className = "search-result";
        a.href = linkTo(entry.item, entry.target);

        const copy = document.createElement("span");
        copy.textContent = entry.item.number + "  " + entry.title;

        const label = document.createElement("small");
        label.textContent = entry.type + " · " + entry.item.shortTitle;

        a.append(copy, label);
        searchResults.append(a);
      });
    }

    resultLinks = $$(".search-result", searchResults);
    selectedResult = 0;
    updateSelected();
  }

  function updateSelected() {
    resultLinks.forEach((a, i) => {
      a.classList.toggle("selected", i === selectedResult);
      if (i === selectedResult) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
    resultLinks[selectedResult]?.scrollIntoView({ block: "nearest" });
  }

  function openSearch() {
    if (!searchOverlay) return;
    searchOverlay.hidden = false;
    if (searchInput) {
      searchInput.value = "";
      searchInput.focus();
    }
    renderSearch("");
  }

  function closeSearch() {
    if (!searchOverlay) return;
    searchOverlay.hidden = true;
    $("#search-trigger")?.focus();
  }

  menuButton?.addEventListener("click", () => {
    const open = document.body.classList.toggle("menu-open");
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  });

  $("#search-trigger")?.addEventListener("click", openSearch);
  searchOverlay?.addEventListener("click", event => {
    if (event.target === searchOverlay) closeSearch();
  });
  searchInput?.addEventListener("input", () => renderSearch(searchInput.value));

  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      openSearch();
    }

    if (event.key === "Escape") {
      if (searchOverlay && !searchOverlay.hidden) closeSearch();
      if (document.body.classList.contains("menu-open")) closeMenu();
    }

    if (!searchOverlay || searchOverlay.hidden || !resultLinks.length) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      selectedResult = Math.min(selectedResult + 1, resultLinks.length - 1);
      updateSelected();
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      selectedResult = Math.max(0, selectedResult - 1);
      updateSelected();
    }

    if (event.key === "Enter" && resultLinks[selectedResult]) {
      location.href = resultLinks[selectedResult].href;
    }
  });

  async function init() {
    try {
      const response = await fetch("assets/data/modules.json");
      if (!response.ok) throw new Error("Could not load module catalogue");

      const catalogue = await response.json();
      if (!Array.isArray(catalogue.modules) || catalogue.modules.length === 0) {
        throw new Error("The module catalogue is empty or invalid");
      }

      modules = catalogue.modules;
      const currentId = new URLSearchParams(location.search).get("id") || "";
      renderNavigation(currentId);
      renderDirectory();
      renderModule();

      const count = $(".module-count");
      if (count) count.textContent = modules.length + " MODULES";

      if ("IntersectionObserver" in window && tocRoot) {
        const observer = new IntersectionObserver(entries => {
          entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            $$(".toc-link", tocRoot).forEach(a => {
              a.classList.toggle("active", a.hash === "#" + entry.target.id);
            });
          });
        }, { rootMargin: "-18% 0px -72% 0px" });

        $$("[id='introduction'], .module-section").forEach(section => observer.observe(section));
      }
    } catch (error) {
      const message = "The module catalogue could not be loaded. Please refresh the page.";
      if (navRoot) navRoot.textContent = message;
      if (directoryRoot) directoryRoot.textContent = message;
      if (moduleRoot) moduleRoot.textContent = message;
      if (searchResults) searchResults.textContent = message;
    }
  }

  init();
})();

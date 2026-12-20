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
  const moduleContentCache = new Map();
  let searchRequestId = 0;
  let selectedResult = 0;
  let resultLinks = [];

  const PROGRESS_KEY = "waril-academy-progress-v1";

  function readProgress() {
    try {
      const value = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "{}");
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch (error) {
      return {};
    }
  }

  function completedLessons(moduleId) {
    const value = readProgress()[moduleId];
    return Array.isArray(value) ? value : [];
  }

  function saveLessonProgress(moduleId, lessonId, completed) {
    const progress = readProgress();
    const lessons = new Set(Array.isArray(progress[moduleId]) ? progress[moduleId] : []);
    if (completed) lessons.add(lessonId);
    else lessons.delete(lessonId);
    progress[moduleId] = [...lessons];
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
      return true;
    } catch (error) {
      return false;
    }
  }

  function updateProgressDisplay(moduleId, total) {
    const done = Math.min(completedLessons(moduleId).length, total);
    const percent = total ? Math.round(done / total * 100) : 0;
    $('[data-progress-module="' + moduleId + '"]').forEach(node => {
      node.querySelector(".progress-count").textContent = done + " of " + total + " lessons complete";
      node.querySelector(".progress-fill").style.width = percent + "%";
      node.querySelector(".progress-track").setAttribute("aria-valuenow", String(percent));
    });
  }


  function makeIcon(name, className = "ui-icon") {
    const paths = {
      search: "M21 21l-4.34-4.34M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0Z",
      chevron: "m9 18 6-6-6-6",
      book: "M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22V5.5Zm0 0V19",
      file: "M7 3h7l5 5v13H7z M14 3v5h5 M10 13h6 M10 17h6",
      menu: "M4 6h16M4 12h16M4 18h16",
      close: "m6 6 12 12M18 6 6 18",
      info: "M12 8h.01M11 12h1v5h1 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z"
    };
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", className);
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", paths[name] || paths.file);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "1.8");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    svg.append(path);
    return svg;
  }

  const linkTo = (item, hash = "") =>
    `module.html?id=${encodeURIComponent(item.id)}${hash ? "#" + encodeURIComponent(hash) : ""}`;

  async function loadModuleContent(module) {
    if (moduleContentCache.has(module.id)) return { ...module, ...moduleContentCache.get(module.id) };
    const response = await fetch("assets/data/modules/" + encodeURIComponent(module.id) + ".json");
    if (!response.ok) throw new Error("Could not load content for module " + module.number);
    const content = await response.json();
    if (content.id !== module.id || !Array.isArray(content.sections)) throw new Error("The content file for module " + module.number + " is invalid");
    moduleContentCache.set(module.id, content);
    return { ...module, ...content };
  }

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

      const heading = document.createElement("button");
      heading.type = "button";
      heading.className = "nav-group-toggle";
      heading.setAttribute("aria-expanded", String(items.some(item => item.id === currentId)));
      heading.setAttribute("aria-controls", "nav-items-" + items[0].id);
      const groupIcon = makeIcon("book", "nav-group-icon");
      const title = document.createElement("span");
      title.className = "nav-group-label";
      title.textContent = group;
      const count = document.createElement("span");
      count.className = "nav-group-count";
      count.textContent = String(items.length);
      const chevron = makeIcon("chevron", "nav-chevron");
      heading.append(groupIcon, title, count, chevron);

      const list = document.createElement("div");
      list.className = "nav-group-items";
      list.id = "nav-items-" + items[0].id;
      list.hidden = !items.some(item => item.id === currentId);

      heading.addEventListener("click", () => {
        const expanded = heading.getAttribute("aria-expanded") === "true";
        heading.setAttribute("aria-expanded", String(!expanded));
        list.hidden = expanded;
      });

      items.forEach(item => {
        const a = document.createElement("a");
        a.className = "module-nav-link" + (item.id === currentId ? " active" : "");
        a.href = linkTo(item);
        if (item.id === currentId) a.setAttribute("aria-current", "page");

        const number = document.createElement("span");
        number.className = "nav-number";
        number.textContent = item.number;

        const label = document.createElement("span");
        label.className = "nav-link-label";
        label.textContent = item.shortTitle;

        a.append(number, label);
        a.addEventListener("click", closeMenu);
        list.append(a);
      });

      section.append(heading, list);
      navRoot.append(section);
    });
  }

  async function renderDirectory() {
    if (!directoryRoot) return;
    directoryRoot.replaceChildren();
    directoryRoot.classList.add("course-grid");

    for (const item of modules) {
      const card = document.createElement("a");
      card.className = "course-card";
      card.href = linkTo(item);

      const illustrations = {
        "introduction": "assets/images/hero/hero-learning.svg",
        "language-overview": "assets/images/learning/syntax-flow.svg",
        "language-specification": "assets/images/learning/syntax-flow.svg",
        "compiler-architecture": "assets/images/learning/compiler-pipeline.svg",
        "runtime-architecture": "assets/images/learning/runtime-flow.svg",
        "execution-virtual-machine": "assets/images/learning/runtime-flow.svg",
        "security-architecture": "assets/images/learning/security-layers.svg",
        "standard-library": "assets/images/learning/memory-model.svg",
        "error-diagnostics": "assets/images/learning/compiler-pipeline.svg",
        "memory-resources": "assets/images/learning/memory-model.svg",
        "async-concurrency": "assets/images/learning/concurrency-flow.svg",
        "modules-packages": "assets/images/learning/syntax-flow.svg",
        "developer-tools": "assets/images/learning/compiler-pipeline.svg",
        "testing-quality": "assets/images/learning/syntax-flow.svg",
        "host-interface": "assets/images/learning/network-flow.svg",
        "networking-distributed": "assets/images/learning/network-flow.svg",
        "platform-portability": "assets/images/learning/runtime-flow.svg",
        "data-scientific": "assets/images/learning/memory-model.svg",
        "security-governance": "assets/images/learning/security-layers.svg",
        "performance-optimization": "assets/images/learning/compiler-pipeline.svg",
        "documentation-learning": "assets/images/hero/hero-learning.svg",
        "ecosystem-community": "assets/images/hero/hero-learning.svg",
        "implementation-releases": "assets/images/learning/compiler-pipeline.svg"
      };
      const artwork = document.createElement("img");
      artwork.className = "course-card-image";
      artwork.src = illustrations[item.id] || "assets/images/hero/hero-learning.svg";
      artwork.alt = item.title + " course illustration";
      artwork.loading = "lazy";
      artwork.decoding = "async";

      const body = document.createElement("div");
      body.className = "course-card-body";

      const top = document.createElement("div");
      top.className = "course-card-top";
      const category = document.createElement("span");
      category.className = "course-category";
      category.textContent = item.group;
      const number = document.createElement("span");
      number.className = "course-number";
      number.textContent = "MODULE " + item.number;
      top.append(category, number);

      const title = document.createElement("h3");
      title.textContent = item.title;
      const summary = document.createElement("p");
      summary.textContent = item.summary;
      const bottom = document.createElement("div");
      bottom.className = "course-card-bottom";
      const lessons = document.createElement("span");
      lessons.textContent = (item.sections || []).length + " lessons";
      const open = document.createElement("span");
      open.className = "course-card-open";
      open.append(makeIcon("chevron", "directory-chevron"));
      bottom.append(lessons, open);
      body.append(top, title, summary, bottom);
      const progressWrap = document.createElement("div");
      progressWrap.className = "course-progress";
      progressWrap.dataset.progressModule = item.id;
      progressWrap.innerHTML = '<div class="progress-meta"><span class="progress-count"></span></div><div class="progress-track" role="progressbar" aria-label="Course completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span class="progress-fill"></span></div>';
      card.append(artwork, body, progressWrap);
      directoryRoot.append(card);
      const detail = await loadModuleContent(item);
      updateProgressDisplay(item.id, (detail.sections || []).length);
    }
  }

  function getLessonIllustration(moduleId, title) {
    const key = (title || "").toLowerCase();
    const maps = [
      ["language-overview", "syntax-flow.svg", "declarations|types|expressions|operators|blocks|naming|principles"],
      ["language-specification", "syntax-flow.svg", "lexical|bindings|numeric|operator|output|testing|grammar"],
      ["compiler-architecture", "compiler-pipeline.svg", "compiler|front-end|intermediate|optimization|diagnostics|verification"],
      ["runtime-architecture", "runtime-flow.svg", "runtime|lifecycle|execution|services"],
      ["execution-vm", "runtime-flow.svg", "execution|virtual machine|instruction|process"],
      ["security-architecture", "security-layers.svg", "security|integrity|isolation|resource|device|audit|protection"],
      ["memory-resource-management", "memory-model.svg", "memory|resource|allocation|ownership|lifetime|cleanup"],
      ["async-concurrency", "concurrency-flow.svg", "async|concurr|task|parallel|synchron"],
      ["networking-distributed-systems", "network-flow.svg", "network|request|response|distributed|protocol"]
    ];
    const match = maps.find(([id, file, terms]) => id === moduleId && new RegExp(terms, "i").test(key));
    return match ? "assets/images/learning/" + match[1] : "";
  }

  async function renderModule() {
    if (!moduleRoot) return;
    const id = new URLSearchParams(location.search).get("id") || "introduction";
    const index = modules.findIndex(item => item.id === id);
    const metadata = modules[index];

    if (!metadata) {
      moduleRoot.innerHTML = '<section class="course-hero"><h1>Course not found</h1><p>Choose a course from the Academy catalogue.</p><a class="primary-button" href="index.html">Browse courses</a></section>';
      document.title = "Course not found | WARIL Academy";
      return;
    }

    moduleRoot.innerHTML = '<p class="loading-text module-loading" role="status">Loading module content...</p>';
    let item;
    try {
      item = await loadModuleContent(metadata);
    } catch (error) {
      moduleRoot.innerHTML = '<section class="course-hero"><h1>Content unavailable</h1><p>This module could not be loaded. Check your connection and try again.</p><a class="primary-button" href="index.html#module-directory">Browse courses</a></section>';
      return;
    }
    document.title = item.title + " | WARIL Academy";
    const fragment = document.createDocumentFragment();

    const breadcrumb = document.createElement("div");
    breadcrumb.className = "breadcrumbs";
    breadcrumb.innerHTML = '<a href="index.html">WARIL ACADEMY</a><span>/</span><a href="index.html#module-directory">COURSES</a><span>/</span><span>MODULE ' + escapeText(item.number) + '</span>';

    const hero = document.createElement("section");
    hero.className = "course-hero";
    hero.innerHTML = '<div class="course-category">' + escapeText(item.group) + ' · MODULE ' + escapeText(item.number) + '</div>' +
      '<h1>' + escapeText(item.title) + '</h1><p class="course-description">' + escapeText(item.summary) + '</p>' +
      '<div class="course-stats"><span>' + (item.sections || []).length + ' lessons</span><span>' + escapeText(item.status) + '</span></div>' +
      '<div class="course-progress module-progress" data-progress-module="' + escapeText(item.id) + '"><div class="progress-meta"><strong>Your progress</strong><span class="progress-count"></span></div><div class="progress-track" role="progressbar" aria-label="Course completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span class="progress-fill"></span></div></div>' +
      '<a class="primary-button" href="#course-lessons">Start learning</a>';

    const overview = document.createElement("section");
    overview.className = "course-overview";
    overview.innerHTML = '<h2>About this course</h2><p>' + escapeText(item.introduction) + '</p>';

    const outcomes = document.createElement("section");
    outcomes.className = "course-outcomes";
    outcomes.innerHTML = '<h2>What you will learn</h2>';
    const outcomeList = document.createElement("ul");
    (item.learningObjectives || []).forEach(value => {
      const li = document.createElement("li");
      li.textContent = value;
      outcomeList.append(li);
    });
    outcomes.append(outcomeList);

    const courseInfo = document.createElement("div");
    courseInfo.className = "course-info";
    courseInfo.innerHTML = '<p><strong>Prerequisites:</strong> ' + escapeText(item.prerequisites || "No prerequisite specified.") + '</p>' +
      '<p><strong>Study focus:</strong> ' + escapeText(item.studyFocus || "") + '</p>';

    const lessons = document.createElement("section");
    lessons.className = "course-lessons";
    lessons.id = "course-lessons";
    const lessonHeading = document.createElement("div");
    lessonHeading.className = "course-lessons-heading";
    lessonHeading.innerHTML = '<div><span class="section-kicker">COURSE CURRICULUM</span><h2>Course Lessons</h2></div><span class="lesson-total">' + (item.sections || []).length + ' LESSONS</span>';
    lessons.append(lessonHeading);

    (item.sections || []).forEach((section, lessonIndex) => {
      const lesson = document.createElement("article");
      lesson.className = "course-lesson";
      lesson.id = section.anchor || "section-" + (lessonIndex + 1);

      const lessonLink = document.createElement("a");
      lessonLink.className = "lesson-row";
      lessonLink.href = "#" + lesson.id;
      const lessonNo = document.createElement("span");
      lessonNo.className = "lesson-number";
      lessonNo.textContent = "LESSON " + String(lessonIndex + 1).padStart(2, "0");
      const lessonTitle = document.createElement("strong");
      lessonTitle.textContent = section.title;
      const lessonIcon = makeIcon("chevron", "lesson-chevron");
      lessonLink.append(lessonNo, lessonTitle, lessonIcon);

      const body = document.createElement("div");
      body.className = "lesson-content";
      const paragraph = document.createElement("p");
      paragraph.textContent = section.body;
      body.append(paragraph);
      const illustrationPath = getLessonIllustration(item.id, section.title);
      if (illustrationPath) {
        const figure = document.createElement("figure");
        figure.className = "lesson-illustration";
        const image = document.createElement("img");
        image.src = illustrationPath;
        image.alt = "Learning diagram: " + section.title;
        image.loading = "lazy";
        image.decoding = "async";
        const caption = document.createElement("figcaption");
        caption.textContent = "Learning diagram · Conceptual illustration to support this lesson.";
        figure.append(image, caption);
        body.append(figure);
      }
      if (section.reviewQuestion) {
        const review = document.createElement("div");
        review.className = "lesson-review";
        const label = document.createElement("strong");
        label.textContent = "Check your understanding";
        const question = document.createElement("p");
        question.textContent = section.reviewQuestion;
        review.append(label, question);
        body.append(review);
      }
      const lessonId = section.anchor || "section-" + (lessonIndex + 1);
      const isComplete = completedLessons(item.id).includes(lessonId);
      const completeButton = document.createElement("button");
      completeButton.type = "button";
      completeButton.className = "lesson-complete-button" + (isComplete ? " is-complete" : "");
      completeButton.setAttribute("aria-pressed", String(isComplete));
      completeButton.textContent = isComplete ? "Completed" : "Mark lesson complete";
      completeButton.addEventListener("click", () => {
        const nextState = completeButton.getAttribute("aria-pressed") !== "true";
        const saved = saveLessonProgress(item.id, lessonId, nextState);
        if (!saved) {
          completeButton.textContent = "Storage unavailable";
          return;
        }
        completeButton.setAttribute("aria-pressed", String(nextState));
        completeButton.classList.toggle("is-complete", nextState);
        completeButton.textContent = nextState ? "Completed" : "Mark lesson complete";
        updateProgressDisplay(item.id, (item.sections || []).length);
      });
      body.append(completeButton);
      lesson.append(lessonLink, body);
      lessons.append(lesson);
    });

    const accuracy = document.createElement("aside");
    accuracy.className = "accuracy-note";
    accuracy.innerHTML = '<strong>Content and implementation status</strong><p>Approved design, implemented functionality and tested behavior are different states. Examples are illustrative unless explicitly verified as executable.</p>';

    const pagination = document.createElement("nav");
    pagination.className = "module-pagination";
    pagination.setAttribute("aria-label", "Course navigation");
    if (modules[index - 1]) {
      const previous = document.createElement("a");
      previous.href = linkTo(modules[index - 1]);
      previous.innerHTML = '<small>PREVIOUS COURSE</small>';
      previous.append(makeIcon("chevron", "pagination-chevron pagination-chevron-back"), document.createTextNode(modules[index - 1].shortTitle));
      pagination.append(previous);
    } else pagination.append(document.createElement("span"));
    if (modules[index + 1]) {
      const next = document.createElement("a");
      next.href = linkTo(modules[index + 1]);
      next.style.textAlign = "right";
      next.innerHTML = '<small>NEXT COURSE</small>';
      next.append(document.createTextNode(modules[index + 1].shortTitle), makeIcon("chevron", "pagination-chevron"));
      pagination.append(next);
    }

    fragment.append(breadcrumb, hero, overview, outcomes, courseInfo, lessons, accuracy, pagination);
    moduleRoot.replaceChildren(fragment);
    if (tocRoot) tocRoot.replaceChildren();
  }

  async function collectSearchEntries() {
    const detailedModules = await Promise.all(modules.map(module => loadModuleContent(module)));
    return detailedModules.flatMap(item => {
      const entries = [{
        item, title: item.title, description: item.summary, target: "", type: "MODULE",
        searchable: [item.title, item.summary, item.introduction, item.group, item.label].join(" ")
      }];
      (item.sections || []).forEach((section, index) => {
        entries.push({
          item, title: section.title, description: section.body,
          target: section.anchor || "section-" + (index + 1), type: "LESSON",
          searchable: [section.title, section.body, item.title, item.group].join(" ")
        });
      });
      return entries;
    });
  }

  async function renderSearch(query) {
    if (!searchResults) return;
    const requestId = ++searchRequestId;
    const term = query.trim().toLowerCase();
    searchResults.replaceChildren();
    if (term) {
      const loading = document.createElement("p");
      loading.textContent = "Searching course and lesson content...";
      searchResults.append(loading);
    }
    let entries;
    if (term) {
      try { entries = await collectSearchEntries(); }
      catch (error) {
        if (requestId !== searchRequestId) return;
        searchResults.textContent = "Search content could not be loaded. Please try again.";
        return;
      }
    } else {
      entries = modules.map(item => ({ item, title: item.title, description: item.summary, target: "", type: "MODULE" }));
    }
    if (requestId !== searchRequestId) return;
    const matches = (term ? entries.filter(entry => entry.searchable.toLowerCase().includes(term)) : entries).slice(0, 15);
    searchResults.replaceChildren();
    if (!matches.length) {
      const empty = document.createElement("p");
      empty.textContent = "No matching modules or lessons. Try another search term.";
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

  function initHeroSlider() {
    const hero = $(".academy-hero");
    if (!hero) return;

    const slides = $(".hero-slide", hero);
    const dots = $(".hero-dot", hero);
    const previous = $('[data-direction="-1"]', hero);
    const next = $('[data-direction="1"]', hero);
    if (slides.length < 2) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let activeIndex = 0;
    let timer = null;
    let pointerStartX = null;

    function showSlide(index) {
      activeIndex = (index + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        const active = i === activeIndex;
        slide.classList.toggle("is-active", active);
        slide.setAttribute("aria-hidden", String(!active));
        slide.inert = !active;
      });
      dots.forEach((dot, i) => {
        const active = i === activeIndex;
        dot.classList.toggle("is-active", active);
        dot.setAttribute("aria-pressed", String(active));
      });
    }

    function stopAutoPlay() {
      if (timer) window.clearInterval(timer);
      timer = null;
    }

    function startAutoPlay() {
      stopAutoPlay();
      if (reducedMotion.matches || document.hidden) return;
      timer = window.setInterval(() => showSlide(activeIndex + 1), 6500);
    }

    previous?.addEventListener("click", () => {
      showSlide(activeIndex - 1);
      startAutoPlay();
    });
    next?.addEventListener("click", () => {
      showSlide(activeIndex + 1);
      startAutoPlay();
    });
    dots.forEach(dot => dot.addEventListener("click", () => {
      showSlide(Number(dot.dataset.goTo));
      startAutoPlay();
    }));

    hero.addEventListener("mouseenter", stopAutoPlay);
    hero.addEventListener("mouseleave", startAutoPlay);
    hero.addEventListener("focusin", stopAutoPlay);
    hero.addEventListener("focusout", event => {
      if (!hero.contains(event.relatedTarget)) startAutoPlay();
    });
    hero.addEventListener("keydown", event => {
      if (event.key === "ArrowLeft") {
        showSlide(activeIndex - 1);
        startAutoPlay();
      } else if (event.key === "ArrowRight") {
        showSlide(activeIndex + 1);
        startAutoPlay();
      }
    });
    hero.addEventListener("pointerdown", event => {
      pointerStartX = event.clientX;
    });
    hero.addEventListener("pointerup", event => {
      if (pointerStartX === null) return;
      const distance = event.clientX - pointerStartX;
      pointerStartX = null;
      if (Math.abs(distance) > 55) {
        showSlide(activeIndex + (distance < 0 ? 1 : -1));
        startAutoPlay();
      }
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopAutoPlay();
      else startAutoPlay();
    });
    reducedMotion.addEventListener?.("change", startAutoPlay);

    showSlide(0);
    startAutoPlay();
  }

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
      await renderDirectory();
      await renderModule();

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

  initHeroSlider();
  init();
})();

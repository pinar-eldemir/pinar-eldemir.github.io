(function () {
  const SUPPORTED_LANGS = ["en", "tr", "it", "de"];
  const state = {
    lang: "en",
    portfolioFilter: "all",
    pubFilter: "all",
    confFilter: "all",
    printMode: "academic",
    theme: "light"
  };

  function el(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function initLang() {
    const params = new URLSearchParams(window.location.search);
    const urlLang = (params.get("lang") || "").toLowerCase();
    const saved = (localStorage.getItem("pe_cv_lang") || "").toLowerCase();
    if (SUPPORTED_LANGS.includes(urlLang)) {
      state.lang = urlLang;
    } else if (SUPPORTED_LANGS.includes(saved)) {
      state.lang = saved;
    }
  }

  function initTheme() {
    const saved = localStorage.getItem("pe_cv_theme");
    if (saved === "dark" || saved === "light") {
      state.theme = saved;
    }
    applyTheme();
  }

  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.theme);
    const icon = el("theme-icon");
    if (icon) {
      icon.textContent = state.theme === "dark" ? "☀" : "☾";
    }
  }

  function renderPortfolio(d) {
    const filterBar = el("portfolio-filters");
    const keys = ["all", "research", "digital", "art"];
    filterBar.innerHTML = keys
      .map(
        (key) =>
          `<button type="button" class="filter-btn ${state.portfolioFilter === key ? "active" : ""}" data-pfilter="${key}">${escapeHtml(
            d.sections.portfolioFilters[key]
          )}</button>`
      )
      .join("");

    filterBar.querySelectorAll("[data-pfilter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.portfolioFilter = btn.getAttribute("data-pfilter");
        renderPortfolio(d);
      });
    });

    const items =
      state.portfolioFilter === "all"
        ? d.portfolio
        : d.portfolio.filter((item) => item.categories.includes(state.portfolioFilter));

    el("portfolio-grid").innerHTML = items
      .map(
        (item) => `
      <article class="work-card">
        <div class="work-meta">
          <span class="work-cat">${escapeHtml(item.categoryLabel)}</span>
          <span class="work-year">${escapeHtml(item.year)}</span>
        </div>
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.description)}</p>
        <div class="tag-row">
          ${item.tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join("")}
        </div>
        ${
          item.links && item.links.length
            ? `<div class="work-links">
                ${item.links
                  .map(
                    (lk) =>
                      `<a href="${escapeHtml(lk.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(lk.label)} ↗</a>`
                  )
                  .join("")}
              </div>`
            : ""
        }
      </article>`
      )
      .join("");
  }

  function buildApaCitation(pub) {
    const cleanVenue = pub.venue.replace(/\.$/, "");
    const urlPart = pub.url ? ` ${pub.url}` : "";
    return `${pub.authors} (${pub.year}). ${pub.title}. ${cleanVenue}.${urlPart}`;
  }

  function buildBibtex(pub) {
    const keySlug = pub.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "")
      .split("_")
      .slice(0, 3)
      .join("_");
    const entryType =
      pub.type === "chapter" ? "incollection" : pub.type === "article" ? "article" : "misc";
    const urlLine = pub.url ? `,\n  url = {${pub.url}}` : "";
    return `@${entryType}{eldemir${pub.year}_${keySlug},\n  author = {${pub.authors}},\n  title = {${pub.title}},\n  year = {${pub.year}},\n  note = {${pub.venue}}${urlLine}\n}`;
  }

  function copyWithFeedback(btn, text, copiedLabel) {
    const original = btn.textContent;
    const done = () => {
      btn.textContent = copiedLabel;
      btn.classList.add("copied");
      setTimeout(() => {
        btn.textContent = original;
        btn.classList.remove("copied");
      }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(done);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch (e) {}
      document.body.removeChild(ta);
      done();
    }
  }

  function renderPublications(d) {
    const filterBar = el("pub-filters");
    const keys = ["all", "manuscript", "chapter", "article", "communication"];
    filterBar.innerHTML = keys
      .map(
        (key) =>
          `<button type="button" class="filter-btn ${state.pubFilter === key ? "active" : ""}" data-pubfilter="${key}">${escapeHtml(
            d.sections.pubFilters[key]
          )}</button>`
      )
      .join("");

    filterBar.querySelectorAll("[data-pubfilter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.pubFilter = btn.getAttribute("data-pubfilter");
        renderPublications(d);
      });
    });

    const items =
      state.pubFilter === "all"
        ? d.publications
        : d.publications.filter((item) => item.type === state.pubFilter);

    el("publications-list").innerHTML = items
      .map(
        (pub, idx) => `
      <article class="swiss-row">
        <div class="row-date">${escapeHtml(pub.year)}</div>
        <div>
          <span class="row-kicker">${escapeHtml(pub.typeLabel)}</span>
          <h3 class="row-title">${escapeHtml(pub.title)}</h3>
          <p class="row-authors">${escapeHtml(pub.authors)}</p>
          <p class="row-venue">${escapeHtml(pub.venue)}</p>
          <div class="pub-actions">
            ${
              pub.url
                ? `<a class="row-link" href="${escapeHtml(pub.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(
                    pub.linkLabel || pub.url
                  )} ↗</a>`
                : ""
            }
            <button type="button" class="cite-btn" data-cite-apa="${idx}">${escapeHtml(d.controls.copyApa)}</button>
            <button type="button" class="cite-btn" data-cite-bib="${idx}">${escapeHtml(d.controls.copyBibtex)}</button>
          </div>
        </div>
      </article>`
      )
      .join("");

    el("publications-list").querySelectorAll("[data-cite-apa]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pub = items[Number(btn.getAttribute("data-cite-apa"))];
        if (pub) copyWithFeedback(btn, buildApaCitation(pub), d.controls.copied);
      });
    });

    el("publications-list").querySelectorAll("[data-cite-bib]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pub = items[Number(btn.getAttribute("data-cite-bib"))];
        if (pub) copyWithFeedback(btn, buildBibtex(pub), d.controls.copied);
      });
    });
  }

  function renderConferences(d) {
    const allConfs = window.CV_CONFERENCES_SHARED || [];
    const filterBar = el("conf-filters");
    const keys = ["all", "conference", "seminar"];

    const filtered =
      state.confFilter === "all"
        ? allConfs
        : allConfs.filter((c) => c.kind === state.confFilter);

    filterBar.innerHTML =
      keys
        .map(
          (key) =>
            `<button type="button" class="filter-btn ${state.confFilter === key ? "active" : ""}" data-cfilter="${key}">${escapeHtml(
              d.sections.confFilters[key]
            )}</button>`
        )
        .join("") +
      `<span class="conf-count">${filtered.length} / ${allConfs.length}</span>`;

    filterBar.querySelectorAll("[data-cfilter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.confFilter = btn.getAttribute("data-cfilter");
        renderConferences(d);
      });
    });

    el("conferences-list").innerHTML = filtered
      .map((c) => {
        const roleText = (c.role && (c.role[state.lang] || c.role.en)) || "";
        return `
      <article class="conf-row">
        <div class="row-date">${escapeHtml(c.date)}</div>
        <div>
          <div class="conf-head">
            <span class="conf-event">${escapeHtml(c.event)}</span>
            <span class="conf-loc">${escapeHtml(c.location)}</span>
            ${roleText ? `<span class="conf-role">${escapeHtml(roleText)}</span>` : ""}
          </div>
          <p class="conf-title">${escapeHtml(c.title)}</p>
        </div>
      </article>`;
      })
      .join("");
  }

  function renderPrintCV(d) {
    const links = window.CV_LINKS;
    const p = d.printLabels;
    const allConfs = window.CV_CONFERENCES_SHARED || [];
    const isCompact = state.printMode === "compact";
    const confsToShow = isCompact
      ? allConfs.filter((c) => c.kind === "conference").slice(0, 6)
      : allConfs;

    const skillsBlock = `
      <section class="pcv-section">
        <h2 class="pcv-section-title">${escapeHtml(p.methods)}</h2>
        <div class="pcv-two-col">
          <div>
            <p class="pcv-subhead">${escapeHtml(p.ai)}</p>
            <ul class="pcv-compact-list">
              ${d.methods.ai.map((m) => `<li>${escapeHtml(m)}</li>`).join("")}
            </ul>
            <p class="pcv-subhead" style="margin-top:6px;">${escapeHtml(p.quant)}</p>
            <ul class="pcv-compact-list">
              ${d.methods.quant.map((m) => `<li>${escapeHtml(m)}</li>`).join("")}
            </ul>
          </div>
          <div>
            <p class="pcv-subhead">${escapeHtml(p.it)}</p>
            <ul class="pcv-compact-list">
              ${d.methods.it.map((m) => `<li>${escapeHtml(m)}</li>`).join("")}
            </ul>
            <p class="pcv-subhead" style="margin-top:6px;">${escapeHtml(p.qual)}</p>
            <ul class="pcv-compact-list">
              ${d.methods.qual.map((m) => `<li>${escapeHtml(m)}</li>`).join("")}
            </ul>
            <p class="pcv-subhead" style="margin-top:6px;">${escapeHtml(p.languages)}</p>
            <p class="pcv-interests">${d.methods.languages
              .map((l) => `${escapeHtml(l.name)} (${escapeHtml(l.level)})`)
              .join(" · ")}</p>
          </div>
        </div>
      </section>`;

    const trainingBlock = isCompact
      ? ""
      : `
      <section class="pcv-section">
        <h2 class="pcv-section-title">${escapeHtml(p.training)}</h2>
        <ul class="pcv-compact-list">
          ${d.training.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}
        </ul>
        <p class="pcv-subhead" style="margin-top:6px;">${escapeHtml(p.pedagogy)}</p>
        <ul class="pcv-compact-list">
          ${d.pedagogy.map((pg) => `<li>${escapeHtml(pg)}</li>`).join("")}
        </ul>
      </section>`;

    el("print-cv").innerHTML = `
      <header class="pcv-header">
        <div>
          <h1 class="pcv-name">${escapeHtml(d.hero.name)}</h1>
          <p class="pcv-sub">${escapeHtml(p.subtitle)} · ${escapeHtml(d.hero.role)}</p>
          <p class="pcv-affil">${escapeHtml(d.hero.affiliation)}, Università della Svizzera italiana (USI), Lugano, Switzerland</p>
          <p class="pcv-contact">
            ${escapeHtml(links.emailText)} &nbsp;·&nbsp;
            ORCID: ${escapeHtml(links.orcidId)} &nbsp;·&nbsp;
            github.com/pinar-eldemir &nbsp;·&nbsp;
            linkedin.com/in/pınar-eldemir-008362143
          </p>
        </div>
        <img class="pcv-photo" src="assets/portrait.jpg" alt="Pınar Eldemir" />
      </header>

      <section class="pcv-section">
        <h2 class="pcv-section-title">${escapeHtml(p.profile)}</h2>
        <p class="pcv-profile">${escapeHtml(d.sections.aboutParagraphs[0])} ${escapeHtml(d.sections.aboutParagraphs[1])}</p>
        <p class="pcv-interests"><strong>${escapeHtml(d.sections.interestsTitle)}:</strong> ${d.sections.interests
          .map((i) => escapeHtml(i))
          .join(" · ")}</p>
      </section>

      ${isCompact ? skillsBlock : ""}

      <section class="pcv-section">
        <h2 class="pcv-section-title">${escapeHtml(p.education)}</h2>
        ${d.education
          .map(
            (e) => `
          <div class="pcv-row">
            <div class="pcv-date">${escapeHtml(e.period)}</div>
            <div>
              <p class="pcv-entry-title">${escapeHtml(e.degree)}</p>
              <p class="pcv-entry-org">${escapeHtml(e.institution)}</p>
              <ul class="pcv-bullets">
                ${e.details.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}
              </ul>
            </div>
          </div>`
          )
          .join("")}
      </section>

      <section class="pcv-section">
        <h2 class="pcv-section-title">${escapeHtml(p.experience)}</h2>
        ${(isCompact ? d.experience.slice(0, 5) : d.experience)
          .map(
            (x) => `
          <div class="pcv-row">
            <div class="pcv-date">${escapeHtml(x.period)}</div>
            <div>
              <p class="pcv-entry-title">${escapeHtml(x.role)}</p>
              <p class="pcv-entry-org">${escapeHtml(x.organization)}</p>
              <ul class="pcv-bullets">
                ${x.bullets.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}
              </ul>
            </div>
          </div>`
          )
          .join("")}
      </section>

      <section class="pcv-section">
        <h2 class="pcv-section-title">${escapeHtml(p.publications)}</h2>
        ${d.publications
          .map(
            (pub) => `
          <div class="pcv-pub">
            <div class="pcv-date">${escapeHtml(pub.year)}</div>
            <div>
              <strong>${escapeHtml(pub.authors)}</strong> ${escapeHtml(pub.title)}. <em>${escapeHtml(pub.venue)}</em>
              ${pub.url ? `<span> [${escapeHtml(pub.linkLabel || pub.url)}]</span>` : ""}
            </div>
          </div>`
          )
          .join("")}
      </section>

      <section class="pcv-section">
        <h2 class="pcv-section-title">${escapeHtml(p.conferences)}</h2>
        ${confsToShow
          .map((c) => {
            const roleText = (c.role && (c.role[state.lang] || c.role.en)) || "";
            return `
          <div class="pcv-conf">
            <div class="pcv-date">${escapeHtml(c.date)}</div>
            <div>
              <strong>${escapeHtml(c.event)}</strong> (${escapeHtml(c.location)})${roleText ? ` — ${escapeHtml(roleText)}` : ""}: ${escapeHtml(c.title)}.
            </div>
          </div>`;
          })
          .join("")}
      </section>

      ${isCompact ? "" : skillsBlock}
      ${trainingBlock}

      <section class="pcv-section">
        <h2 class="pcv-section-title">${escapeHtml(p.service)}</h2>
        ${d.service
          .map(
            (s) => `
          <div class="pcv-row">
            <div class="pcv-date">${escapeHtml(s.period)}</div>
            <div>${escapeHtml(s.text)}</div>
          </div>`
          )
          .join("")}
      </section>
    `;
  }

  function renderAll() {
    const d = window.CV_DATA[state.lang] || window.CV_DATA.en;
    const links = window.CV_LINKS;

    document.documentElement.lang = state.lang;
    document.title = d.metaTitle;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute("content", d.metaDesc);

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-lang") === state.lang);
    });

    document.querySelectorAll("[data-nav]").forEach((a) => {
      const key = a.getAttribute("data-nav");
      if (d.nav[key]) a.textContent = d.nav[key];
    });

    el("print-label").textContent = d.controls.print;
    el("back-to-top").textContent = "↑ " + d.controls.backToTop;

    // Hero
    el("hero-eyebrow").textContent = d.hero.eyebrow;
    el("hero-name").textContent = d.hero.name;
    el("hero-role").textContent = d.hero.role;
    el("hero-affiliation").textContent = d.hero.affiliation;
    el("hero-summary").textContent = d.hero.summary;
    el("hero-print-btn").textContent = d.controls.printAcademic;
    el("hero-print-compact-btn").textContent = d.controls.printCompact;
    el("cta-email").textContent = d.hero.ctaEmail;
    el("cta-email").setAttribute("href", links.email);
    el("cta-portfolio").textContent = d.hero.ctaPortfolio;

    el("hero-links").innerHTML = `
      <a href="${links.email}">${escapeHtml(links.emailText)}</a>
      <a href="${links.orcid}" target="_blank" rel="noopener noreferrer">ORCID ${escapeHtml(links.orcidId)} ↗</a>
      <a href="${links.scholar}" target="_blank" rel="noopener noreferrer">Google Scholar ↗</a>
      <a href="${links.usiProfile}" target="_blank" rel="noopener noreferrer">USI Profile ↗</a>
      <a href="${links.linkedin}" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
      <a href="${links.github}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
      <a href="${links.helvetiaPulse}" target="_blank" rel="noopener noreferrer">Helvetia Pulse ↗</a>
    `;

    // 01 Profile
    el("about-num").textContent = d.sections.aboutNum;
    el("about-title").textContent = d.sections.aboutTitle;
    el("about-paragraphs").innerHTML = d.sections.aboutParagraphs
      .map((para) => `<p>${escapeHtml(para)}</p>`)
      .join("");
    el("about-highlights").innerHTML = (d.sections.highlights || [])
      .map(
        (h) => `
      <div class="highlight-card">
        <p class="highlight-kicker">${escapeHtml(h.kicker)}</p>
        <h3 class="highlight-title">${escapeHtml(h.title)}</h3>
        <p class="highlight-text">${escapeHtml(h.text)}</p>
      </div>`
      )
      .join("");
    el("interests-title").textContent = d.sections.interestsTitle;
    el("interests-list").innerHTML = d.sections.interests
      .map((item) => `<span class="interest-tag">${escapeHtml(item)}</span>`)
      .join("");

    // 02 Portfolio
    el("portfolio-num").textContent = d.sections.portfolioNum;
    el("portfolio-title").textContent = d.sections.portfolioTitle;
    el("portfolio-subtitle").textContent = d.sections.portfolioSubtitle;
    renderPortfolio(d);

    // 03 Publications
    el("publications-num").textContent = d.sections.publicationsNum;
    el("publications-title").textContent = d.sections.publicationsTitle;
    el("publications-subtitle").textContent = d.sections.publicationsSubtitle;
    renderPublications(d);

    // 04 Education & Experience
    el("edu-exp-num").textContent = d.sections.eduExpNum;
    el("edu-exp-title").textContent = d.sections.eduExpTitle;
    el("edu-title").textContent = d.sections.eduTitle;
    el("exp-title").textContent = d.sections.expTitle;

    el("edu-timeline").innerHTML = d.education
      .map(
        (item) => `
      <article class="cv-entry">
        <div class="cv-period">${escapeHtml(item.period)}</div>
        <div>
          <h4 class="cv-heading">${escapeHtml(item.degree)}</h4>
          <p class="cv-org">${escapeHtml(item.institution)}</p>
          <ul class="cv-bullets">
            ${item.details.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}
          </ul>
        </div>
      </article>`
      )
      .join("");

    el("exp-timeline").innerHTML = d.experience
      .map(
        (item) => `
      <article class="cv-entry">
        <div class="cv-period">${escapeHtml(item.period)}</div>
        <div>
          <h4 class="cv-heading">${escapeHtml(item.role)}</h4>
          <p class="cv-org">${escapeHtml(item.organization)}</p>
          <ul class="cv-bullets">
            ${item.bullets.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}
          </ul>
        </div>
      </article>`
      )
      .join("");

    // 05 Conferences
    el("conferences-num").textContent = d.sections.conferencesNum;
    el("conferences-title").textContent = d.sections.conferencesTitle;
    el("conferences-subtitle").textContent = d.sections.conferencesSubtitle;
    renderConferences(d);

    // 06 Methods, AI, IT & Languages
    el("methods-num").textContent = d.sections.methodsNum;
    el("methods-title").textContent = d.sections.methodsTitle;
    el("methods-ai-title").textContent = d.sections.methodsAiTitle;
    el("methods-quant-title").textContent = d.sections.methodsQuantTitle;
    el("methods-it-title").textContent = d.sections.methodsItTitle;
    el("methods-qual-title").textContent = d.sections.methodsQualTitle;
    el("methods-ai-list").innerHTML = d.methods.ai.map((m) => `<li>${escapeHtml(m)}</li>`).join("");
    el("methods-quant-list").innerHTML = d.methods.quant.map((m) => `<li>${escapeHtml(m)}</li>`).join("");
    el("methods-it-list").innerHTML = d.methods.it.map((m) => `<li>${escapeHtml(m)}</li>`).join("");
    el("methods-qual-list").innerHTML = d.methods.qual.map((m) => `<li>${escapeHtml(m)}</li>`).join("");
    el("languages-list").innerHTML = d.methods.languages
      .map(
        (l) => `
      <div class="lang-box">
        <div class="lang-name">${escapeHtml(l.name)}</div>
        <div class="lang-level">${escapeHtml(l.level)}</div>
        <div class="lang-bar"><div class="lang-fill" style="width:${l.pct}%"></div></div>
      </div>`
      )
      .join("");

    // 07 Service & Training
    el("training-service-num").textContent = d.sections.trainingServiceNum;
    el("training-service-title").textContent = d.sections.trainingServiceTitle;
    el("service-title").textContent = d.sections.serviceTitle;
    el("training-title").textContent = d.sections.trainingTitle;
    el("pedagogy-title").textContent = d.sections.pedagogyTitle;

    el("service-list").innerHTML = d.service
      .map(
        (s) => `
      <div class="service-row">
        <div class="cv-period">${escapeHtml(s.period)}</div>
        <p class="service-text">${escapeHtml(s.text)}</p>
      </div>`
      )
      .join("");

    el("training-list").innerHTML = d.training.map((t) => `<li>${escapeHtml(t)}</li>`).join("");
    el("pedagogy-list").innerHTML = d.pedagogy.map((pg) => `<li>${escapeHtml(pg)}</li>`).join("");

    // Contact Strip & Footer
    el("contact-title").textContent = d.sections.contactTitle;
    el("contact-text").textContent = d.sections.contactText;
    el("contact-actions").innerHTML = `
      <a class="btn btn-primary" href="${links.email}">${escapeHtml(links.emailText)}</a>
      <a class="btn btn-secondary" href="${links.orcid}" target="_blank" rel="noopener noreferrer">ORCID ↗</a>
      <a class="btn btn-secondary" href="${links.scholar}" target="_blank" rel="noopener noreferrer">Google Scholar ↗</a>
      <a class="btn btn-secondary" href="${links.linkedin}" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
      <a class="btn btn-secondary" href="${links.github}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
    `;

    el("footer-note").textContent = `© ${new Date().getFullYear()} Pınar Eldemir · ${d.sections.footerNote}`;

    // Always keep the dedicated Print/PDF Academic CV synced to current language
    renderPrintCV(d);
  }

  function bindEvents() {
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lang = btn.getAttribute("data-lang");
        if (SUPPORTED_LANGS.includes(lang)) {
          state.lang = lang;
          localStorage.setItem("pe_cv_lang", lang);
          renderAll();
        }
      });
    });

    el("theme-toggle").addEventListener("click", () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      localStorage.setItem("pe_cv_theme", state.theme);
      applyTheme();
    });

    const triggerPrint = (mode) => {
      state.printMode = mode || "academic";
      const d = window.CV_DATA[state.lang] || window.CV_DATA.en;
      renderPrintCV(d);
      window.print();
    };
    el("print-btn").addEventListener("click", () => triggerPrint("academic"));
    el("hero-print-btn").addEventListener("click", () => triggerPrint("academic"));
    el("hero-print-compact-btn").addEventListener("click", () => triggerPrint("compact"));

    const menuBtn = el("mobile-menu-btn");
    const navLinks = el("nav-links");
    menuBtn.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });

    navLinks.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => {
        navLinks.classList.remove("open");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });

    const sections = Array.from(document.querySelectorAll("main section[id]"));
    const navAnchors = Array.from(navLinks.querySelectorAll("a[data-nav]"));
    const onScroll = () => {
      const scrollPos = window.scrollY + 120;
      let currentId = sections[0]?.id || "";
      for (const sec of sections) {
        if (sec.offsetTop <= scrollPos) {
          currentId = sec.id;
        }
      }
      navAnchors.forEach((a) => {
        a.classList.toggle("active", a.getAttribute("href") === `#${currentId}`);
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  initLang();
  initTheme();
  bindEvents();
  renderAll();
})();

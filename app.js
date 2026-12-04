(function () {
  "use strict";

  const root = document.getElementById("app");
  const storageKey = "steadyPlannerPortfolioDataV4";
  window.DEFAULT_PORTFOLIO_DATA = JSON.parse(JSON.stringify(window.PORTFOLIO_DATA));

  try {
    const savedData = localStorage.getItem(storageKey);
    if (savedData) {
      const saved = JSON.parse(savedData);
      // Refresh only the resume when its published source changes; retain other local edits.
      if (saved.resume?.revision !== window.DEFAULT_PORTFOLIO_DATA.resume.revision) {
        saved.resume = JSON.parse(JSON.stringify(window.DEFAULT_PORTFOLIO_DATA.resume));
      }
      if (saved.portfolio?.revision !== window.DEFAULT_PORTFOLIO_DATA.portfolio.revision) {
        saved.portfolio = JSON.parse(JSON.stringify(window.DEFAULT_PORTFOLIO_DATA.portfolio));
      }
      window.PORTFOLIO_DATA = saved;
    }
  } catch (error) {
    console.warn("저장된 포트폴리오 데이터를 불러오지 못했습니다.", error);
  }

  const escapeHTML = (value) => String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

  const pad = (index) => String(index + 1).padStart(2, "0");
  const lines = (items) => items.map(escapeHTML).join("<br>");
  const contactLabels = {
    email: "이메일",
    phone: "전화",
    location: "지역",
    military: "병역",
    university: "학력",
    birth: "생년월일"
  };

  const resumeStart = (meta) => {
    const match = /^\s*(\d{4})(?:\s*[.\-/]\s*(0?[1-9]|1[0-2])\b|\s*년\s*(0?[1-9]|1[0-2])\s*월)?/.exec(meta ?? "");
    return match ? Number(match[1]) * 100 + Number(match[2] ?? match[3] ?? 0) : 0;
  };

  const resumeSkillIcons = new Map([
    ["unity엔진", [["assets/unity-logo.png", ""]]],
    ["문서작성", [
      ["assets/resume-excel.png", "Excel"],
      ["assets/resume-figma.png", "Figma"],
      ["assets/resume-powerpoint.png", "PowerPoint"]
    ]],
    ["c#,c++", [
      ["assets/resume-cpp.png", "C++"],
      ["assets/resume-csharp.png", "C#"]
    ]],
    ["aitools", [
      ["assets/resume-chatgpt.png", "ChatGPT"],
      ["assets/resume-claude.png", "Claude"],
      ["assets/resume-meshy.png", "Meshy"],
      ["assets/resume-gemini.png", "Gemini"]
    ]]
  ]);

  const resumeItem = (item) => `
    <h4>${escapeHTML(item.title)}</h4>
    ${item.meta ? `<p class="resume-meta">${escapeHTML(item.meta)}</p>` : ""}
    ${item.description ? `<p class="resume-item-description">${escapeHTML(item.description)}</p>` : ""}`;

  const resumeCertificate = (item) => {
    const metadata = String(item.meta ?? "").trim();
    const parts = metadata.split(/\s+[-–—]\s+(?=\d{4}(?!\d))/, 2);
    const date = parts.length > 1 ? parts[1] : metadata;
    return `<h4>${escapeHTML(item.title)}</h4><time>${escapeHTML(date)}</time>`;
  };

  const projectTitle = (title) => title === "제로 게이트" ? "제로 게이트 : 헌터즈" : title;

  const projectGalleryItems = (items) => {
    const defaults = window.DEFAULT_PORTFOLIO_DATA.projects.items;
    if (!Array.isArray(items)) return defaults;
    const savedByTitle = new Map(items.map((item) => [projectTitle(item.title), item]));
    const defaultTitles = new Set(defaults.map((item) => item.title));
    const updated = defaults.map((item) => {
      const saved = savedByTitle.get(item.title);
      if (!saved) return item;
      const period = item.title === "보드게임 페스타" && saved.period === "2023년" ? item.period : saved.period || item.period;
      return { ...item, ...saved, title: item.title, period, details: { ...item.details, ...saved.details } };
    });
    return updated.concat(items.filter((item) => !defaultTitles.has(projectTitle(item.title))));
  };

  const projectGalleryCard = (item) => {
    const details = item.details || {};
    const [role, savedPeriod] = (item.role || "").split(/\s*·\s*(?=\d{4}(?:\.|년|\b))/);
    const displayRole = role.replace(/^팀원\s*·.*$/, "팀원");
    const tasks = [
      details.planning,
      details.development,
      ...(Array.isArray(details.tasks) ? details.tasks : [])
    ].filter(Boolean).join(" · ");
    const facts = [
      ["담당업무", tasks],
      ["결과", details.result],
      ["회고", details.lesson]
    ];

    return `
      <article class="experience-card glow-card${item.image ? "" : " experience-card-text"}">
        ${item.image ? `<img class="experience-image${item.imageFit === "contain" ? " experience-image-contained" : ""}" src="${escapeHTML(item.image)}" alt="${escapeHTML(item.title)} 플레이 화면" loading="lazy" decoding="async">` : ""}
        <div class="experience-copy">
          <p class="experience-role">${escapeHTML(displayRole || "—")}</p>
          <p class="experience-period">${escapeHTML(item.period || savedPeriod || "—")}</p>
          <h3>${escapeHTML(item.title)}</h3>
          <p class="experience-summary">${escapeHTML(item.description || details.overview || item.keyExperience || item.CoreExperience)}</p>
          <dl class="experience-facts">${facts.map(([label, value]) => `
            <div><dt>${label}</dt><dd>${escapeHTML(value || "—")}</dd></div>`).join("")}</dl>
        </div>
      </article>`;
  };

  const portfolioCard = (item, index) => {
    const target = item.pdf || item.link;
    const tag = target ? "a" : "article";
    const link = item.pdf
      ? ` href="${escapeHTML(item.pdf)}" data-portfolio-pdf="${index}" aria-haspopup="dialog" aria-controls="portfolio-pdf-dialog"`
      : item.link ? ` href="${escapeHTML(item.link)}" target="_blank" rel="noopener"` : "";
    const imageClass = item.image ? " has-image" : "";
    return `
      <${tag} class="portfolio-card glow-card"${link}>
        <div class="portfolio-visual${imageClass}" data-portfolio-image="${index}" aria-hidden="true">
          ${item.image ? `<img src="${escapeHTML(item.image)}" alt="" loading="lazy" decoding="async">` : `<span>${pad(index)}</span><i></i><i></i><i></i>`}
        </div>
        <div class="portfolio-info">
          <span class="status-badge ${escapeHTML(item.tone || "violet")}">${escapeHTML(item.type)}</span>
          <h3>${escapeHTML(item.title)}</h3>
          <p>${escapeHTML(item.description)}</p>
          <span class="view-link">${item.pdf ? "PDF 보기" : item.link ? "VIEW CASE" : "LINK READY"}<b aria-hidden="true">${item.pdf ? "＋" : "↗"}</b></span>
        </div>
      </${tag}>`;
  };

  const renderPortfolio = () => {
    const data = window.PORTFOLIO_DATA;
    if (!data || !root) {
      document.body.innerHTML = '<p class="load-error">content.js 파일을 확인해 주세요.</p>';
      return;
    }

    document.title = data.site.title;
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) metaDescription.content = data.site.description;

    const isTimelineGroup = (group) => group.key === "career" || group.key === "education";
    const resumeTimeline = data.resume.groups.filter(isTimelineGroup)
      .flatMap((group) => group.items.map((item) => ({ item, label: group.label, start: resumeStart(item.meta) })))
      .sort((a, b) => a.start - b.start);
    const resumeSkills = data.resume.groups.find((group) => group.key === "skill")?.items || [];
    const resumeCertificates = data.resume.groups.find((group) => group.key === "certificate")?.items || [];
    const resumeTraining = data.resume.groups.find((group) => group.key === "training")?.items || [];
    const resumeProjects = data.resume.projects || window.DEFAULT_PORTFOLIO_DATA.resume.projects;
    const letter = window.COVER_LETTER_DATA;


  root.innerHTML = `
    <main id="main">
      <header class="site-header">
        <a class="brand" href="page.html?section=main" aria-label="메인으로 이동">
          <span class="brand-mark" aria-hidden="true">T</span>
          <span>${escapeHTML(data.site.brand)}</span>
        </a>
        <nav aria-label="주요 메뉴">
          <a href="page.html?section=main">메인</a>
          <a href="page.html?section=resume">이력서</a>
          <a href="page.html?section=cover-letter">자기소개서</a>
          <a href="page.html?section=experience">프로젝트 경험</a>
          <a href="page.html?section=portfolio">포트폴리오</a>
        </nav>
        <a class="header-cta" href="#portfolio">작업 보기</a>
      </header>

      <section class="hero" aria-labelledby="hero-title">
        <div class="hero-slides" aria-hidden="true">
          ${data.hero.slides.map((slide, index) => `<div class="hero-slide${index === 0 ? " is-active" : ""}" data-hero-slide="${index}">${slide.video ? `<video src="${escapeHTML(slide.video)}" poster="${escapeHTML(slide.image)}" autoplay muted loop playsinline preload="auto"></video>` : ""}</div>`).join("")}
        </div>
        <div class="hero-captions">
          ${data.hero.slides.map((slide, index) => `
            <div class="hero-caption${index === 0 ? " is-active" : ""}"${index === 0 ? "" : " aria-hidden=\"true\""}>
              <img class="hero-caption-logo" src="${escapeHTML(slide.logo)}" alt="${escapeHTML(projectTitle(slide.title))}">
              <div class="hero-caption-details">${slide.details.map((detail) => `<p>${escapeHTML(detail)}</p>`).join("")}</div>
            </div>`).join("")}
        </div>
        <div class="hero-content">
          <p class="eyebrow">${escapeHTML(data.hero.eyebrow)}</p>
          <h1 id="hero-title">${data.hero.firstLine ? `${escapeHTML(data.hero.firstLine)}<br>` : ""}<span>${escapeHTML(data.hero.highlight)}</span> ${escapeHTML(data.hero.lastWord)}</h1>
          <p class="hero-copy">${escapeHTML(data.hero.description)}</p>
          <div class="hero-actions">
            <a class="button primary" href="#story">소개 읽기 <b aria-hidden="true">↘</b></a>

          </div>
        </div>
        <a class="scroll-cue" href="#story" aria-label="소개로 스크롤"><span>SCROLL</span><i aria-hidden="true"></i></a>
      </section>

      <section id="story" class="story section-shell" aria-labelledby="story-title">
        <div class="story-heading">
          ${data.story.eyebrow ? `<p class="eyebrow">${escapeHTML(data.story.eyebrow)}</p>` : ""}
          <h2 id="story-title">${lines(data.story.titleLines)}</h2>
        </div>
        <div class="story-copy">
          <span class="quote-mark" aria-hidden="true">“</span>
          ${data.story.paragraphs.map((paragraph) => `<p>${escapeHTML(paragraph)}</p>`).join("")}
          <div class="story-line"><i></i><span>STEADY PROGRESS</span></div>
        </div>
      </section>

      <section id="resume" class="section-shell resume-sheet" aria-labelledby="resume-title">
        <aside class="resume-sidebar" aria-label="프로필과 학력·경력">
          <header class="resume-profile">
            <img class="resume-avatar" src="assets/KakaoTalk_20260911_125731636.jpg" width="160" height="200" alt="김재원 증명사진">
            <p class="resume-kicker">${escapeHTML(data.resume.role)}</p>
            <h2 id="resume-title">${escapeHTML(data.resume.name)}</h2>
            <p class="resume-tagline">${escapeHTML(data.resume.tagline || data.resume.intro)}</p>
          </header>
          <dl class="resume-contacts">
            ${Object.entries(data.resume.contacts).filter(([,value]) => value).map(([key, value]) => {
              const href = key === "email" ? `mailto:${value}` : key === "phone" ? `tel:${value.replace(/[^+0-9]/g, "")}` : "";
              return `<div><dt>${escapeHTML(contactLabels[key] || key)}</dt><dd>${href ? `<a href="${escapeHTML(href)}">${escapeHTML(value)}</a>` : escapeHTML(value)}</dd></div>`;
            }).join("")}
          </dl>
          <section class="resume-history" aria-labelledby="resume-history-title">
            <h3 id="resume-history-title">학력 · 경력</h3>
            <ol class="resume-timeline">
              ${resumeTimeline.map(({item,label}) => `<li><p class="resume-kind">${escapeHTML(label)}</p>${resumeItem(item)}</li>`).join("")}
            </ol>
          </section>
          ${resumeTraining.length ? `<details class="resume-training"><summary>교육 이력</summary><ul>${resumeTraining.map((item) => `<li>${resumeItem(item)}</li>`).join("")}</ul></details>` : ""}
        </aside>
        <div class="resume-main">
          <section class="resume-projects" aria-labelledby="resume-projects-title">
            <h3 id="resume-projects-title">프로젝트</h3>
            <ol class="resume-project-list">
              ${resumeProjects.map((item) => `<li class="resume-project${item.image ? " resume-project-illustrated" : ""}">
                <div class="resume-project-copy">
                  <h4>${escapeHTML(item.title)}</h4>
                  <p class="resume-project-meta"><span>${escapeHTML(item.role)}</span><time>${escapeHTML(item.meta)}</time></p>
                  <ul class="resume-project-tasks">${String(item.description || "").split("\n").filter(Boolean).map((task) => `<li>${escapeHTML(task)}</li>`).join("")}</ul>
                </div>
                ${item.image ? `<figure class="resume-project-art"><img class="resume-project-image" src="${escapeHTML(item.image)}" alt="${escapeHTML(item.game)} 게임 이미지" loading="lazy">${item.logo ? `<img class="resume-project-logo" src="${escapeHTML(item.logo)}" alt="${escapeHTML(item.game)}" loading="lazy">` : ""}</figure>` : ""}
              </li>`).join("")}
            </ol>
          </section>
          <section class="resume-skills" aria-labelledby="resume-skills-title">
            <h3 id="resume-skills-title">보유 기술</h3>
            <ul class="resume-skill-grid">
              ${resumeSkills.map((item) => {
                const key = String(item.title).replace(/\s+/g, "").toLowerCase();
                const icons = resumeSkillIcons.get(key) || [];
                return `<li><div class="resume-skill-heading"><h4>${escapeHTML(item.title)}</h4><div class="resume-item-icons" aria-hidden="true">${icons.map(([src]) => `<img class="resume-item-icon" src="${escapeHTML(src)}" alt="" width="28" height="28" loading="lazy">`).join("")}</div></div><p class="resume-item-description">${escapeHTML(item.description)}</p></li>`;
              }).join("")}
            </ul>
          </section>
          <section class="resume-certificates" aria-labelledby="resume-certificates-title">
            <h3 id="resume-certificates-title">자격증</h3>
            <ul class="resume-certificate-list">${resumeCertificates.map((item) => `<li>${resumeCertificate(item)}</li>`).join("")}</ul>
          </section>
        </div>
      </section>


      <section id="cover-letter" class="section-shell cover-letter-sheet" aria-labelledby="cover-letter-title">
        <aside class="letter-sidebar">
          <p class="letter-name">${escapeHTML(letter.name)}</p>
          <p class="letter-role">${escapeHTML(letter.role)}</p>
          <h1 id="cover-letter-title">자기소개서</h1>
          <nav class="letter-toc" aria-label="자기소개서 목차">
            ${letter.chapters.map((chapter, index) => `<button type="button" data-letter-chapter="${index}" aria-pressed="${index === 0}" aria-controls="letter-panel-${index}"><span aria-hidden="true">${pad(index)}</span><span>${escapeHTML(chapter.title)}</span></button>`).join("")}
          </nav>
        </aside>
        <div class="letter-main" aria-live="polite">
          ${letter.chapters.map((chapter, index) => `<article class="letter-panel" id="letter-panel-${index}" aria-labelledby="letter-heading-${index}"${index ? " hidden" : ""}>
            <p class="letter-kicker">자기소개서</p>
            <header class="letter-heading"><h2 id="letter-heading-${index}">${escapeHTML(chapter.title)}</h2><span aria-hidden="true">${pad(index)}</span></header>
            <div class="letter-prose">${chapter.paragraphs.map(paragraph => `<p>${escapeHTML(paragraph)}</p>`).join("")}</div>
            <footer class="letter-footer"><span>${escapeHTML(letter.name)} · ${escapeHTML(letter.role)}</span><span>${pad(index)} / ${String(letter.chapters.length).padStart(2, "0")}</span></footer>
          </article>`).join("")}
        </div>
      </section>

      <section id="experience" class="section-shell section-block" aria-labelledby="experience-title">
        <header class="section-header">
          <div><p class="eyebrow">02 · PROJECT EXPERIENCE</p><h2 id="experience-title">프로젝트 경험</h2></div>
          <p>${escapeHTML(data.projects.intro)}</p>
        </header>
        <div class="experience-gallery">
          ${projectGalleryItems(data.projects.items).map(projectGalleryCard).join("")}
        </div>
      </section>

      <section id="portfolio" class="section-shell section-block" aria-labelledby="portfolio-title">
        <header class="section-header">
          <div><p class="eyebrow">03 · SELECTED WORK</p><h2 id="portfolio-title">포트폴리오</h2></div>
          <p>${escapeHTML(data.portfolio.intro)}</p>
        </header>
        <div class="portfolio-grid">${data.portfolio.items.map(portfolioCard).join("")}</div>
      </section>


      <footer class="site-footer section-shell">
        <div><p class="eyebrow">${escapeHTML(data.footer.eyebrow)}</p><h2>${escapeHTML(data.footer.titleLines[0])}<br><span>${escapeHTML(data.footer.titleLines[1])}</span></h2></div>
        <address class="footer-contact">
          <strong>김재원</strong>
          <span>이메일 : <a href="mailto:ky74123@gmail.com">ky74123@gmail.com</a></span>
        </address>
        <p class="copyright">${escapeHTML(data.site.copyright)}</p>
      </footer>
    </main>`;

  document.querySelectorAll("[data-hero-slide]").forEach((element) => {
    const slide = data.hero.slides[Number(element.dataset.heroSlide)];
    element.style.backgroundImage = `url("${slide.image}")`;
  });

  };

  window.PORTFOLIO_STORAGE_KEY = storageKey;
  window.renderPortfolio = renderPortfolio;
  renderPortfolio();

  const pdfDialog = document.createElement("dialog");
  pdfDialog.id = "portfolio-pdf-dialog";
  pdfDialog.className = "portfolio-pdf-dialog";
  pdfDialog.setAttribute("aria-labelledby", "portfolio-pdf-title");
  pdfDialog.innerHTML = `
    <div class="portfolio-pdf-shell">
      <header class="portfolio-pdf-header">
        <h2 id="portfolio-pdf-title"></h2>
        <button class="portfolio-pdf-close" type="button" aria-label="PDF 팝업 닫기" autofocus>×</button>
      </header>
      <p class="portfolio-pdf-help">PDF가 표시되지 않으면 <a target="_blank" rel="noopener">새 창에서 PDF 열기 ↗</a></p>
      <iframe class="portfolio-pdf-frame" title="제안서 PDF"></iframe>
    </div>`;
  document.body.appendChild(pdfDialog);
  let pdfTrigger;
  pdfDialog.querySelector("button").addEventListener("click", () => pdfDialog.close());
  pdfDialog.addEventListener("click", (event) => {
    if (event.target !== pdfDialog) return;
    const bounds = pdfDialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) pdfDialog.close();
  });
  pdfDialog.addEventListener("close", () => {
    document.body.classList.remove("portfolio-pdf-is-open");
    pdfDialog.querySelector("iframe").removeAttribute("src");
    pdfTrigger?.focus();
  });
  root.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-portfolio-pdf]");
    if (!trigger || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const item = window.PORTFOLIO_DATA.portfolio.items[Number(trigger.dataset.portfolioPdf)];
    if (!item?.pdf || typeof pdfDialog.showModal !== "function") return;
    event.preventDefault();
    pdfTrigger = trigger;
    pdfDialog.querySelector("h2").textContent = item.title;
    pdfDialog.querySelector("a").href = item.pdf;
    const frame = pdfDialog.querySelector("iframe");
    frame.title = `${item.title} PDF`;
    frame.src = `${item.pdf}#view=FitH`;
    pdfDialog.showModal();
    document.body.classList.add("portfolio-pdf-is-open");
  });

  root.addEventListener("click", (event) => {
    const button = event.target.closest("[data-letter-chapter]");
    if (!button) return;
    const selected = Number(button.dataset.letterChapter);
    root.querySelectorAll("[data-letter-chapter]").forEach((item) => {
      item.setAttribute("aria-pressed", String(Number(item.dataset.letterChapter) === selected));
    });
    root.querySelectorAll(".letter-panel").forEach((panel, index) => {
      panel.hidden = index !== selected;
    });
  });

})();


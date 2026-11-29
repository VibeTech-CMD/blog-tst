import {
  STORAGE_KEYS,
  SITE_CONFIG,
  loadProfile,
  saveProfile,
  loadOwnerAuth,
  saveOwnerAuth,
  verifyOwnerCredentials,
  hashSecret,
  loadAdsenseConfig,
  saveAdsenseConfig,
  loadCategories,
  addCategory,
  sanitizeRichHtml,
  blocksToRichHtml,
  isPostPublishedNow,
  loadAllPosts,
  loadPublicPosts,
  saveCustomPost,
  deletePostById,
  loadAnalyticsConfig,
  saveAnalyticsConfig,
  calculateReadTime,
  computeRealMetrics
} from "./data.js";

const SESSION_OWNER_KEY = "cleilson_tst_owner_session_v2";

const COVER_PRESETS = [
  { image: "assets/images/hero-offshore.jpg", title: "Plataforma Offshore" },
  { image: "assets/images/onshore-industry.jpg", title: "Planta Industrial Onshore" },
  { image: "assets/images/nr35-height.jpg", title: "Trabalho em Altura NR-35" }
];

const state = {
  allPosts: [],
  publicPosts: [],
  categories: [],
  profile: loadProfile(),
  category: "all",
  search: "",
  manageSearch: "",
  quickCoverTargetPostId: null,
  savedEditorRange: null,
  ownerAuthenticated: sessionStorage.getItem(SESSION_OWNER_KEY) === "1"
};

const els = {
  readingProgress: document.getElementById("reading-progress"),
  ownerSessionBar: document.getElementById("owner-session-bar"),
  ownerLoggedEmail: document.getElementById("owner-logged-email"),
  ownerOpenStudioBtn: document.getElementById("owner-open-studio-btn"),
  ownerLogoutBtn: document.getElementById("owner-logout-btn"),
  brandLogo: document.getElementById("brand-logo"),
  footerSecretBrand: document.getElementById("footer-secret-brand"),

  heroFeatured: document.getElementById("hero-featured"),
  homeCategoryTabs: document.getElementById("home-category-tabs"),
  postsGrid: document.getElementById("posts-grid"),
  feedStatus: document.getElementById("feed-status"),
  recentList: document.getElementById("recent-list"),
  sidebarAdSlot: document.getElementById("sidebar-ad-slot"),

  sidebarAuthorAvatar: document.getElementById("sidebar-author-avatar"),
  sidebarAuthorName: document.getElementById("sidebar-author-name"),
  sidebarAuthorRole: document.getElementById("sidebar-author-role"),
  sidebarAuthorBio: document.getElementById("sidebar-author-bio"),
  aboutAuthorAvatar: document.getElementById("about-author-avatar"),
  aboutAuthorBadgeName: document.getElementById("about-author-badge-name"),
  aboutAuthorBadgeRole: document.getElementById("about-author-badge-role"),
  aboutHeadline: document.getElementById("about-headline"),
  aboutBioText: document.getElementById("about-bio-text"),
  aboutHistoryText: document.getElementById("about-history-text"),
  aboutStats: document.getElementById("about-stats"),

  searchInput: document.getElementById("search-input"),
  themeToggle: document.getElementById("theme-toggle"),
  mobileMenuBtn: document.getElementById("mobile-menu-btn"),
  mainNav: document.getElementById("main-nav"),

  ownerLoginModal: document.getElementById("owner-login-modal"),
  ownerLoginForm: document.getElementById("owner-login-form"),
  ownerLoginError: document.getElementById("owner-login-error"),

  editorModal: document.getElementById("editor-modal"),
  editorForm: document.getElementById("editor-form"),
  edId: document.getElementById("ed-id"),
  edTitle: document.getElementById("ed-title"),
  edCategory: document.getElementById("ed-category"),
  edPostFormat: document.getElementById("ed-post-format"),
  edSchedule: document.getElementById("ed-schedule"),
  edVideoUrl: document.getElementById("ed-video-url"),
  toggleNewCatBtn: document.getElementById("toggle-new-cat-btn"),
  newCategoryRow: document.getElementById("new-category-row"),
  newCategoryInput: document.getElementById("new-category-input"),
  saveNewCatBtn: document.getElementById("save-new-cat-btn"),
  edSubtitle: document.getElementById("ed-subtitle"),
  edSummary: document.getElementById("ed-summary"),
  edTip: document.getElementById("ed-tip"),
  edRichBody: document.getElementById("ed-rich-body"),
  richEditorWrapper: document.getElementById("rich-editor-wrapper"),
  toggleExpandEditor: document.getElementById("toggle-expand-editor"),
  insertInlineImageBtn: document.getElementById("insert-inline-image-btn"),
  inlineImageFile: document.getElementById("inline-image-file"),
  edImageValue: document.getElementById("ed-image-value"),
  edCoverUpload: document.getElementById("ed-cover-upload"),
  quickCoverFile: document.getElementById("quick-cover-file"),
  coverThumbnails: document.getElementById("cover-thumbnails"),
  coverPreviewImg: document.getElementById("cover-preview-img"),
  coverPreviewLabel: document.getElementById("cover-preview-label"),
  edCancelEdit: document.getElementById("ed-cancel-edit"),
  edSubmitBtn: document.getElementById("ed-submit-btn"),
  managePostsList: document.getElementById("manage-posts-list"),
  managePostsSearch: document.getElementById("manage-posts-search"),
  managePostsCount: document.getElementById("manage-posts-count"),

  profileConfigForm: document.getElementById("profile-config-form"),
  profAvatarPreview: document.getElementById("prof-avatar-preview"),
  profAvatarUpload: document.getElementById("prof-avatar-upload"),
  profAvatarValue: document.getElementById("prof-avatar-value"),
  ownerSecurityForm: document.getElementById("owner-security-form"),
  analyticsConfigForm: document.getElementById("analytics-config-form"),

  privacyModal: document.getElementById("privacy-modal"),
  toast: document.getElementById("toast")
};

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.hidden = false;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    els.toast.hidden = true;
  }, 3600);
}

function articleUrl(slug) {
  return `artigo.html?post=${encodeURIComponent(slug)}`;
}

function readAndCompressImage(file, maxW = 1200) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Não foi possível ler a imagem."));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.84));
      };
      img.onerror = () => resolve(reader.result);
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// =========================================================================
// ACESSO RESTRITO AO PROPRIETÁRIO
// =========================================================================
function updateOwnerBar() {
  const auth = loadOwnerAuth();
  if (state.ownerAuthenticated) {
    els.ownerSessionBar.hidden = false;
    els.ownerLoggedEmail.textContent = auth.email;
  } else {
    els.ownerSessionBar.hidden = true;
  }
}

function requestOwnerAccess(defaultTab = "write") {
  if (state.ownerAuthenticated) {
    openEditor(defaultTab);
    return;
  }
  els.ownerLoginError.hidden = true;
  els.ownerLoginForm.reset();
  els.ownerLoginModal.hidden = false;
  setTimeout(() => document.getElementById("login-owner-email")?.focus(), 80);
}

function setupSecretTrigger(element) {
  if (!element) return;
  let clicks = 0;
  let timer = null;
  element.addEventListener("click", (e) => {
    clicks += 1;
    clearTimeout(timer);
    if (clicks >= 5) {
      e.preventDefault();
      clicks = 0;
      requestOwnerAccess("write");
      return;
    }
    timer = setTimeout(() => {
      clicks = 0;
    }, 2200);
  });
}

// =========================================================================
// RENDERIZAÇÃO DA HOME
// =========================================================================
function renderProfile() {
  const p = state.profile;
  els.sidebarAuthorAvatar.src = p.avatar;
  els.sidebarAuthorName.textContent = p.name;
  els.sidebarAuthorRole.textContent = p.role;
  els.sidebarAuthorBio.textContent = p.shortBio;

  els.aboutAuthorAvatar.src = p.avatar;
  els.aboutAuthorBadgeName.textContent = `${p.name} TST`;
  els.aboutAuthorBadgeRole.textContent = p.role;
  els.aboutHeadline.textContent = p.aboutHeadline;
  els.aboutBioText.textContent = p.bio;
  els.aboutHistoryText.textContent = p.history || "";
  els.aboutHistoryText.hidden = !p.history;
}

function renderRealIndicators() {
  const m = computeRealMetrics(state.allPosts);
  const cards = [
    {
      value: String(m.articlesCount),
      label: m.articlesCount === 1 ? "Conteúdo Técnico Publicado" : "Conteúdos Técnicos Publicados"
    }
  ];

  if (m.showMonthlyReaders) {
    cards.push({
      value: m.monthlyReaders.toLocaleString("pt-BR"),
      label: "Leitores Mensais Verificados"
    });
  }

  cards.push({
    value: m.specialties.length > 0 ? m.specialties.join(" • ") : "Em construção",
    label: "Especialidades (baseadas nos textos publicados)"
  });

  els.aboutStats.style.gridTemplateColumns = `repeat(${cards.length}, minmax(0, 1fr))`;
  els.aboutStats.innerHTML = cards
    .map(
      (c) => `
      <div class="stat-card">
        <strong>${escapeHtml(c.value)}</strong>
        <span>${escapeHtml(c.label)}</span>
      </div>`
    )
    .join("");
}

function renderAdSlotsVisibility() {
  const ads = loadAdsenseConfig();
  if (els.sidebarAdSlot) {
    els.sidebarAdSlot.hidden = !ads.enabled;
  }
}

function renderCategories() {
  state.categories = loadCategories();

  // Na Home, mostra APENAS os tópicos principais que possuem pelo menos 1 publicação ativa (zero botão vazio!)
  const activeCatIds = new Set(state.publicPosts.map((p) => p.category));
  const populatedCategories = state.categories.filter((c) => activeCatIds.has(c.id));

  // Se o filtro atual não tiver mais posts, volta para 'all'
  if (state.category !== "all" && !activeCatIds.has(state.category)) {
    state.category = "all";
  }

  const tabsHtml = [
    `<button type="button" class="cat-tab ${state.category === "all" ? "active" : ""}" data-category="all">Todas as Áreas</button>`,
    ...populatedCategories.map(
      (c) => `<button type="button" class="cat-tab ${state.category === c.id ? "active" : ""}" data-category="${escapeHtml(c.id)}">${escapeHtml(c.label)}</button>`
    )
  ].join("");
  if (els.homeCategoryTabs) els.homeCategoryTabs.innerHTML = tabsHtml;

  // No Editor, lista todas as áreas cadastradas para o Cleilson escolher ao criar novos textos
  const currentVal = els.edCategory.value;
  els.edCategory.innerHTML = state.categories
    .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.label)}</option>`)
    .join("");
  if (currentVal && state.categories.some((c) => c.id === currentVal)) {
    els.edCategory.value = currentVal;
  }
}

function renderHero() {
  const featured = state.publicPosts.find((p) => p.featured) || state.publicPosts[0];
  if (!featured) {
    els.heroFeatured.innerHTML = `<div style="padding:36px">Nenhuma publicação disponível ainda.</div>`;
    return;
  }

  const href = articleUrl(featured.slug);
  const readTime = calculateReadTime(featured);

  els.heroFeatured.innerHTML = `
    <a href="${href}" target="_blank" rel="noopener" class="hero-media">
      <img src="${escapeHtml(featured.image)}" alt="${escapeHtml(featured.title)}" />
      <div class="hero-media-badges">
        <span class="badge-amber">${escapeHtml(featured.badge || "Destaque")}</span>
        <span class="badge-dark">${escapeHtml(featured.categoryLabel)}</span>
      </div>
    </a>
    <div class="hero-content">
      <div class="hero-meta">
        <span>Por <strong>${escapeHtml(state.profile.name)}</strong></span>
        <span>•</span>
        <span>${escapeHtml(featured.date)}</span>
        <span>•</span>
        <span>${escapeHtml(readTime)}</span>
      </div>
      <h1><a href="${href}" target="_blank" rel="noopener">${escapeHtml(featured.title)}</a></h1>
      <p>${escapeHtml(featured.subtitle)}</p>
      <div class="hero-actions">
        <a href="${href}" target="_blank" rel="noopener" class="btn btn-primary">Abrir Leitura Completa ↗</a>
        <a href="ferramentas.html" class="btn btn-dark">Calculadoras SST ↗</a>
      </div>
    </div>
  `;
}

function renderFeed() {
  const q = state.search.trim().toLowerCase();
  const filtered = state.publicPosts.filter((post) => {
    const matchCat = state.category === "all" || post.category === state.category;
    const matchSearch =
      !q ||
      post.title.toLowerCase().includes(q) ||
      post.subtitle.toLowerCase().includes(q) ||
      post.categoryLabel.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  if (q || state.category !== "all") {
    els.feedStatus.hidden = false;
    els.feedStatus.textContent = `Exibindo ${filtered.length} publicação(ões) encontrada(s).`;
  } else {
    els.feedStatus.hidden = true;
  }

  if (filtered.length === 0) {
    els.postsGrid.innerHTML = `
      <div class="sidebar-card" style="grid-column: 1 / -1; text-align:center; padding: 36px;">
        <h3>Nenhuma publicação encontrada nesta área</h3>
        <p style="color:var(--text-muted)">Clique em "Todas as Áreas" ou limpe a busca para ver todos os conteúdos.</p>
      </div>`;
    return;
  }

  els.postsGrid.innerHTML = filtered
    .map((post) => {
      const href = articleUrl(post.slug);
      const readTime = calculateReadTime(post);
      const formatLabel = post.videoUrl
        ? "🎬 Vídeo + Texto"
        : post.postFormat || "📄 Artigo Técnico";

      return `
      <article class="post-card">
        <a href="${href}" target="_blank" rel="noopener" class="post-card-media">
          <img src="${escapeHtml(post.image)}" alt="${escapeHtml(post.title)}" loading="lazy" />
          <span class="card-type-pill">${escapeHtml(formatLabel)}</span>
        </a>
        <div class="post-card-body">
          <div class="post-card-meta">
            <span class="post-card-cat">${escapeHtml(post.categoryLabel)}</span>
            <span>${escapeHtml(readTime)}</span>
          </div>
          <h3 class="post-card-title"><a href="${href}" target="_blank" rel="noopener">${escapeHtml(post.title)}</a></h3>
          <p class="post-card-excerpt">${escapeHtml(post.subtitle)}</p>
          <div class="post-card-footer">
            <a href="${href}" target="_blank" rel="noopener" class="card-action-link">Abrir em nova aba ↗</a>
          </div>
        </div>
      </article>`;
    })
    .join("");
}

function renderRecentList() {
  const recent = state.publicPosts.slice(0, 5);
  els.recentList.innerHTML = recent
    .map(
      (p, i) => `
      <li class="trending-item">
        <span class="trending-num">0${i + 1}</span>
        <a href="${articleUrl(p.slug)}" target="_blank" rel="noopener">
          <h4>${escapeHtml(p.title)}</h4>
          <small>${escapeHtml(p.categoryLabel)} • ${escapeHtml(p.date)}</small>
        </a>
      </li>`
    )
    .join("");
}

// =========================================================================
// ÁREA DO EDITOR (EXCLUSIVA DO PROPRIETÁRIO)
// =========================================================================
function openEditor(tab = "write") {
  if (!state.ownerAuthenticated) {
    requestOwnerAccess(tab);
    return;
  }
  els.editorModal.hidden = false;
  switchStudioTab(tab);
  renderCoverThumbnails();
  renderManageLists();
  syncProfileAndIntegrationForms();
}

function switchStudioTab(tabName) {
  document.querySelectorAll(".studio-tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.studioTab === tabName);
  });
  document.querySelectorAll(".studio-panel").forEach((p) => {
    p.hidden = p.id !== `studio-panel-${tabName}`;
  });
}

function setSelectedCover(imgSrc, label = "Capa selecionada") {
  els.edImageValue.value = imgSrc;
  els.coverPreviewImg.src = imgSrc;
  els.coverPreviewLabel.textContent = label;
  document.querySelectorAll(".cover-thumb").forEach((btn) => {
    btn.classList.toggle("selected", btn.dataset.coverSrc === imgSrc);
  });
}

function renderCoverThumbnails() {
  els.coverThumbnails.innerHTML = COVER_PRESETS.map(
    (item) => `
      <button type="button" class="cover-thumb ${els.edImageValue.value === item.image ? "selected" : ""}" data-cover-src="${escapeHtml(item.image)}" title="${escapeHtml(item.title)}">
        <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" />
      </button>`
  ).join("");
}

function renderManageLists() {
  const q = state.manageSearch.trim().toLowerCase();
  const filteredPosts = state.allPosts.filter((p) => {
    if (!q) return true;
    return (
      (p.title || "").toLowerCase().includes(q) ||
      (p.date || "").toLowerCase().includes(q) ||
      (p.categoryLabel || "").toLowerCase().includes(q)
    );
  });

  if (els.managePostsCount) {
    els.managePostsCount.textContent = q
      ? `${filteredPosts.length} de ${state.allPosts.length}`
      : String(state.allPosts.length);
  }

  if (filteredPosts.length === 0) {
    els.managePostsList.innerHTML = `<div style="padding:18px; text-align:center; color:var(--text-muted); font-size:0.88rem">Nenhuma publicação encontrada para "${escapeHtml(state.manageSearch)}".</div>`;
    return;
  }

  els.managePostsList.innerHTML = filteredPosts
    .map((p) => {
      const scheduled = !isPostPublishedNow(p);
      const schedTag = scheduled
        ? `<span class="badge-scheduled">⏰ Agendado: ${new Date(p.scheduledFor).toLocaleString("pt-BR")}</span>`
        : "";
      return `
      <div class="manage-row">
        <div class="manage-img-info">
          <img src="${escapeHtml(p.image)}" alt="" />
          <div>
            <strong>${escapeHtml(p.title)}</strong>
            <small>${escapeHtml(p.categoryLabel)} • ${escapeHtml(p.date)} ${schedTag}</small>
          </div>
        </div>
        <div class="manage-row-actions">
          <button type="button" class="card-listen-btn" data-quick-cover="${escapeHtml(p.id)}">🖼️ Trocar Capa</button>
          <button type="button" class="card-listen-btn" data-edit-post="${escapeHtml(p.id)}">Editar</button>
          <button type="button" class="card-listen-btn btn-danger-soft" data-delete-post="${escapeHtml(p.id)}">Excluir</button>
        </div>
      </div>`;
    })
    .join("");
}

function resetEditorForm() {
  els.editorForm.reset();
  els.edId.value = "";
  els.edRichBody.innerHTML = "";
  els.edCancelEdit.hidden = true;
  els.edSubmitBtn.textContent = "✓ Publicar / Salvar Agora";
  setSelectedCover("assets/images/hero-offshore.jpg", "Capa padrão selecionada");
}

function loadPostIntoEditor(id) {
  const post = state.allPosts.find((p) => p.id === id);
  if (!post) return;
  els.edId.value = post.id;
  els.edTitle.value = post.title;
  if (!state.categories.some((c) => c.id === post.category) && post.categoryLabel) {
    addCategory(post.categoryLabel);
    renderCategories();
  }
  els.edCategory.value = post.category || state.categories[0]?.id || "prevencao";
  els.edPostFormat.value = post.postFormat || "Artigo Técnico";
  els.edSchedule.value = post.scheduledFor || "";
  els.edVideoUrl.value = post.videoUrl || "";
  els.edSubtitle.value = post.subtitle || "";
  els.edSummary.value = (post.summary || []).join("\n");
  els.edTip.value = post.practicalTip || "";
  els.edRichBody.innerHTML = post.contentHtml ? sanitizeRichHtml(post.contentHtml) : blocksToRichHtml(post.content || []);
  setSelectedCover(post.image || "assets/images/hero-offshore.jpg", "Capa atual do artigo");
  els.edCancelEdit.hidden = false;
  els.edSubmitBtn.textContent = "✓ Salvar Alterações";
  els.editorModal.querySelector(".modal-dialog").scrollTo({ top: 0, behavior: "smooth" });
}

function syncProfileAndIntegrationForms() {
  const p = loadProfile();
  els.profAvatarPreview.src = p.avatar;
  els.profAvatarValue.value = p.avatar;
  document.getElementById("prof-name").value = p.name;
  document.getElementById("prof-role").value = p.role;
  document.getElementById("prof-headline").value = p.aboutHeadline;
  document.getElementById("prof-bio").value = p.bio;
  document.getElementById("prof-history").value = p.history || "";
  document.getElementById("prof-short-bio").value = p.shortBio;

  const auth = loadOwnerAuth();
  document.getElementById("sec-email").value = auth.email;
  document.getElementById("sec-pass").value = "";

  const ga = loadAnalyticsConfig();
  document.getElementById("ga-id").value = ga.gaMeasurementId || "";
  document.getElementById("real-readers").value = ga.monthlyReaders || 0;

  const ads = loadAdsenseConfig();
  document.getElementById("ads-pub-id").value = ads.publisherId || "";
  document.getElementById("ads-enabled").checked = Boolean(ads.enabled);
}

function refreshAllViews() {
  state.allPosts = loadAllPosts();
  state.publicPosts = loadPublicPosts();
  state.profile = loadProfile();
  updateOwnerBar();
  renderCategories();
  renderProfile();
  renderAdSlotsVisibility();
  renderHero();
  renderFeed();
  renderRecentList();
  renderRealIndicators();
  renderManageLists();
  renderCoverThumbnails();
}

// =========================================================================
// EVENTOS
// =========================================================================
function initTheme() {
  const saved = localStorage.getItem(STORAGE_KEYS.theme) || "light";
  document.documentElement.setAttribute("data-theme", saved);
  els.themeToggle.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(STORAGE_KEYS.theme, next);
  });
}

function bindEvents() {
  setupSecretTrigger(els.brandLogo);
  setupSecretTrigger(els.footerSecretBrand);

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "e") {
      e.preventDefault();
      requestOwnerAccess("write");
    }
  });

  els.ownerLoginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(els.ownerLoginForm);
    const ok = await verifyOwnerCredentials(fd.get("email"), fd.get("passcode"));
    if (!ok) {
      els.ownerLoginError.hidden = false;
      return;
    }
    state.ownerAuthenticated = true;
    sessionStorage.setItem(SESSION_OWNER_KEY, "1");
    els.ownerLoginModal.hidden = true;
    updateOwnerBar();
    openEditor("write");
    showToast("✓ Acesso autorizado! Bem-vindo à Área do Editor.");
  });

  els.ownerOpenStudioBtn.addEventListener("click", () => openEditor("write"));
  els.ownerLogoutBtn.addEventListener("click", () => {
    state.ownerAuthenticated = false;
    sessionStorage.removeItem(SESSION_OWNER_KEY);
    els.editorModal.hidden = true;
    updateOwnerBar();
    showToast("Você saiu do Modo Proprietário.");
  });

  document.getElementById("open-privacy-btn").addEventListener("click", () => (els.privacyModal.hidden = false));

  document.querySelectorAll(".studio-tab").forEach((tab) => {
    tab.addEventListener("click", () => switchStudioTab(tab.dataset.studioTab));
  });

  // Trilha Estudantes & Iniciantes (direciona ao feed sem prender o usuário)
  document.querySelectorAll("[data-track]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.category = "all";
      renderCategories();
      renderFeed();
      document.getElementById("feed")?.scrollIntoView({ behavior: "smooth" });
      showToast("Exibindo conteúdos recomendados — você pode explorar qualquer área livremente!");
    });
  });

  document.addEventListener("click", (e) => {
    const closeBtn = e.target.closest("[data-close-modal]");
    if (closeBtn) {
      document.getElementById(closeBtn.dataset.closeModal).hidden = true;
      return;
    }

    const coverBtn = e.target.closest("[data-cover-src]");
    if (coverBtn) {
      setSelectedCover(coverBtn.dataset.coverSrc, "Imagem selecionada");
      return;
    }

    const quickCoverBtn = e.target.closest("[data-quick-cover]");
    if (quickCoverBtn) {
      state.quickCoverTargetPostId = quickCoverBtn.dataset.quickCover;
      els.quickCoverFile.value = "";
      els.quickCoverFile.click();
      return;
    }

    const editPostBtn = e.target.closest("[data-edit-post]");
    if (editPostBtn) {
      loadPostIntoEditor(editPostBtn.dataset.editPost);
      return;
    }

    const delPostBtn = e.target.closest("[data-delete-post]");
    if (delPostBtn) {
      if (confirm("Deseja remover esta publicação do site?")) {
        deletePostById(delPostBtn.dataset.deletePost);
        refreshAllViews();
        showToast("Publicação removida. Indicadores atualizados.");
      }
      return;
    }

    const catTab = e.target.closest(".cat-tab");
    if (catTab && catTab.dataset.category) {
      state.category = catTab.dataset.category;
      document.querySelectorAll(".cat-tab").forEach((b) => b.classList.toggle("active", b === catTab));
      renderFeed();
      return;
    }
  });

  // Toolbar estilo Word
  const syncWordToolbarState = () => {
    if (document.activeElement !== els.edRichBody) return;
    document.querySelectorAll(".word-btn[data-cmd]").forEach((btn) => {
      const cmd = btn.dataset.cmd;
      if (["bold", "italic", "underline", "insertUnorderedList", "insertOrderedList"].includes(cmd)) {
        try {
          btn.classList.toggle("active", document.queryCommandState(cmd));
        } catch {}
      }
    });
  };
  document.addEventListener("selectionchange", syncWordToolbarState);
  els.edRichBody.addEventListener("keyup", syncWordToolbarState);
  els.edRichBody.addEventListener("mouseup", syncWordToolbarState);

  document.querySelectorAll(".word-btn").forEach((btn) => {
    if (btn.id === "insert-inline-image-btn") return;
    btn.addEventListener("mousedown", (e) => {
      e.preventDefault();
      els.edRichBody.focus();

      if (btn.dataset.cmd) {
        document.execCommand(btn.dataset.cmd, false, null);
        syncWordToolbarState();
        return;
      }
      if (btn.dataset.formatBlock) {
        document.execCommand("formatBlock", false, btn.dataset.formatBlock);
        return;
      }
      if (btn.dataset.insertCallout) {
        const sel = window.getSelection();
        const selectedText = sel && sel.toString().trim() ? sel.toString().trim() : "Escreva aqui uma orientação de destaque...";
        document.execCommand(
          "insertHTML",
          false,
          `<blockquote class="article-callout"><strong>Destaque:</strong> ${escapeHtml(selectedText)}</blockquote><p><br></p>`
        );
      }
    });
  });

  // Inserir Imagem ou Gráfico EXATAMENTE no meio do texto (onde o cursor estiver)
  els.insertInlineImageBtn.addEventListener("mousedown", (e) => {
    e.preventDefault();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && els.edRichBody.contains(sel.anchorNode)) {
      state.savedEditorRange = sel.getRangeAt(0).cloneRange();
    } else {
      state.savedEditorRange = null;
    }
    els.inlineImageFile.value = "";
    els.inlineImageFile.click();
  });

  els.inlineImageFile.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImage(file, 1100);
      els.edRichBody.focus();
      if (state.savedEditorRange) {
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(state.savedEditorRange);
      }
      const figureHtml = `<figure class="inline-article-figure"><img src="${dataUrl}" alt="${escapeHtml(file.name)}" class="inline-article-img" /><figcaption>Legenda da imagem ou gráfico (clique aqui para editar)</figcaption></figure><p><br></p>`;
      document.execCommand("insertHTML", false, figureHtml);
      showToast("✓ Imagem / gráfico inserido no meio do texto!");
    } catch {
      showToast("Não foi possível inserir a imagem.");
    }
  });

  // Colagem inteligente
  els.edRichBody.addEventListener("paste", (e) => {
    e.preventDefault();
    const htmlData = e.clipboardData?.getData("text/html");
    const plainData = e.clipboardData?.getData("text/plain") || "";

    let cleanHtml = "";
    if (htmlData && htmlData.trim()) {
      cleanHtml = sanitizeRichHtml(htmlData);
    } else {
      cleanHtml = plainData
        .split(/\r?\n\s*\r?\n/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => `<p>${escapeHtml(p).replace(/\r?\n/g, "<br>")}</p>`)
        .join("");
    }
    if (cleanHtml) document.execCommand("insertHTML", false, cleanHtml);
  });

  els.toggleExpandEditor.addEventListener("click", () => {
    const expanded = els.richEditorWrapper.classList.toggle("expanded");
    els.toggleExpandEditor.textContent = expanded ? "⤡ Reduzir Tela" : "⤢ Ampliar Tela";
  });

  els.toggleNewCatBtn.addEventListener("click", () => {
    els.newCategoryRow.hidden = !els.newCategoryRow.hidden;
    if (!els.newCategoryRow.hidden) els.newCategoryInput.focus();
  });

  const handleSaveNewCategory = () => {
    const created = addCategory(els.newCategoryInput.value);
    if (!created) {
      showToast("Digite o nome da nova área.");
      return;
    }
    renderCategories();
    els.edCategory.value = created.id;
    els.newCategoryInput.value = "";
    els.newCategoryRow.hidden = true;
    showToast(`✓ Área "${created.label}" adicionada!`);
  };

  els.saveNewCatBtn.addEventListener("click", handleSaveNewCategory);
  els.newCategoryInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSaveNewCategory();
    }
  });

  els.managePostsSearch.addEventListener("input", (e) => {
    state.manageSearch = e.target.value;
    renderManageLists();
  });

  els.quickCoverFile.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file || !state.quickCoverTargetPostId) return;
    const post = state.allPosts.find((p) => p.id === state.quickCoverTargetPostId);
    if (!post) return;
    try {
      const dataUrl = await readAndCompressImage(file);
      saveCustomPost({ ...post, image: dataUrl });
      refreshAllViews();
      showToast("✓ Imagem de capa substituída com sucesso!");
    } catch {
      showToast("Não foi possível trocar a imagem.");
    }
    state.quickCoverTargetPostId = null;
  });

  els.edCoverUpload.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImage(file);
      setSelectedCover(dataUrl, `Foto enviada: ${file.name}`);
      showToast("Foto de capa carregada!");
    } catch {
      showToast("Não foi possível carregar a imagem.");
    }
  });

  // Publicar ou Agendar Artigo
  els.editorForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = els.edTitle.value.trim();
    const richHtml = sanitizeRichHtml(els.edRichBody.innerHTML);
    if (!richHtml.replace(/<[^>]+>/g, "").trim()) {
      showToast("Escreva ou cole o texto completo antes de publicar.");
      els.edRichBody.focus();
      return;
    }

    const category = els.edCategory.value;
    const catObj = state.categories.find((c) => c.id === category);
    const catLabel = catObj ? catObj.label : "Segurança do Trabalho";

    const existingId = els.edId.value;
    const existing = existingId ? state.allPosts.find((p) => p.id === existingId) : null;

    const slug = existing
      ? existing.slug
      : title
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "") +
        "-" +
        Date.now().toString().slice(-4);

    const scheduledFor = els.edSchedule.value || "";
    const displayDate = scheduledFor
      ? new Date(scheduledFor).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })
      : existing
      ? existing.date
      : new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });

    const postObj = {
      id: existing ? existing.id : `post-${Date.now()}`,
      slug,
      type: "article",
      postFormat: els.edPostFormat.value || "Artigo Técnico",
      category,
      categoryLabel: catLabel,
      badge: existing ? existing.badge : "Nova Publicação",
      title,
      subtitle: els.edSubtitle.value.trim(),
      date: displayDate,
      scheduledFor,
      videoUrl: els.edVideoUrl.value.trim(),
      featured: existing ? Boolean(existing.featured) : false,
      image: els.edImageValue.value || "assets/images/hero-offshore.jpg",
      imageCaption: `Publicação técnica de ${state.profile.name} TST — ${catLabel}`,
      summary: els.edSummary.value
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      practicalTip: els.edTip.value.trim(),
      contentHtml: richHtml,
      content: []
    };

    saveCustomPost(postObj);
    resetEditorForm();
    els.richEditorWrapper.classList.remove("expanded");
    els.toggleExpandEditor.textContent = "⤢ Ampliar Tela";
    refreshAllViews();
    els.editorModal.hidden = true;

    const isFuture = !isPostPublishedNow(postObj);
    showToast(
      isFuture
        ? "⏰ Publicação agendada! Ficará visível ao público automaticamente na data escolhida."
        : "✓ Publicado! Os indicadores reais e especialidades foram atualizados."
    );
  });

  els.edCancelEdit.addEventListener("click", resetEditorForm);

  // Perfil & Segurança
  els.profAvatarUpload.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImage(file, 600);
      els.profAvatarPreview.src = dataUrl;
      els.profAvatarValue.value = dataUrl;
      showToast("Foto de perfil pronta! Clique em Salvar Perfil.");
    } catch {
      showToast("Não foi possível carregar a foto.");
    }
  });

  els.profileConfigForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(els.profileConfigForm);
    saveProfile({
      avatar: String(fd.get("avatar") || state.profile.avatar),
      name: String(fd.get("name") || "Cleilson").trim(),
      role: String(fd.get("role") || "").trim(),
      aboutHeadline: String(fd.get("aboutHeadline") || "").trim(),
      bio: String(fd.get("bio") || "").trim(),
      history: String(fd.get("history") || "").trim(),
      shortBio: String(fd.get("shortBio") || "").trim()
    });
    refreshAllViews();
    showToast("✓ Perfil atualizado em todo o site!");
  });

  els.ownerSecurityForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(els.ownerSecurityForm);
    const current = loadOwnerAuth();
    const newEmail = String(fd.get("ownerEmail") || "").trim().toLowerCase();
    const newPass = String(fd.get("newPasscode") || "").trim();
    const passcodeHash = newPass ? await hashSecret(newPass) : current.passcodeHash;
    saveOwnerAuth({ email: newEmail, passcodeHash });
    document.getElementById("sec-pass").value = "";
    updateOwnerBar();
    showToast("✓ E-mail autorizado e chave de acesso atualizados!");
  });

  els.analyticsConfigForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(els.analyticsConfigForm);
    const readers = Math.max(0, Number(fd.get("monthlyReaders") || 0));
    const adsEnabled = document.getElementById("ads-enabled").checked;
    saveAnalyticsConfig({
      gaMeasurementId: String(fd.get("gaMeasurementId") || "").trim(),
      monthlyReaders: readers
    });
    saveAdsenseConfig({
      publisherId: String(fd.get("publisherId") || "").trim(),
      enabled: adsEnabled
    });
    refreshAllViews();
    showToast("✓ Configurações salvas!");
  });

  els.searchInput.addEventListener("input", (e) => {
    state.search = e.target.value;
    renderFeed();
  });

  els.mobileMenuBtn.addEventListener("click", () => els.mainNav.classList.toggle("open"));

  document.getElementById("sidebar-newsletter-form").addEventListener("submit", (e) => {
    e.preventDefault();
    e.target.reset();
    showToast("✓ E-mail cadastrado! Você receberá as atualizações e materiais SST.");
  });

  document.getElementById("contact-suggestion-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const name = String(fd.get("name") || "").trim();
    const contact = String(fd.get("contact") || "").trim();
    const subject = String(fd.get("subject") || "").trim();
    const message = String(fd.get("message") || "").trim();
    const waText = `Olá Cleilson! Meu nome é ${name} (${contact}).\nAssunto: ${subject}\n\n${message}`;
    window.open(`https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(waText)}`, "_blank", "noopener");
    e.target.reset();
    showToast("✓ Abrindo WhatsApp (22) 99821-6220 com sua mensagem pronta!");
  });

  window.addEventListener("scroll", () => {
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100)) : 0;
    els.readingProgress.style.width = `${pct}%`;
  });
}

function init() {
  initTheme();
  refreshAllViews();
  bindEvents();

  const params = new URLSearchParams(window.location.search);
  if (params.get("acesso") === "editor") {
    requestOwnerAccess("write");
  }
}

init();

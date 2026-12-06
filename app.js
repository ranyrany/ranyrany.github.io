const GITHUB_USERNAME = 'ranyrany';
const HUB_REPO_NAME = `${GITHUB_USERNAME}.github.io`.toLowerCase();
const GH_CACHE_TTL_MS = 5 * 60 * 1000;

const DEFAULT_APPS = [
  {
    id: 'text-extractor-app',
    name: 'TextLens',
    subtitle: '이미지 & PDF 텍스트 추출·번역',
    description:
      '이미지 OCR, 일반·스캔 PDF 텍스트 추출, 원하는 영역만 드래그 추출 및 바로 번역을 지원합니다.',
    url: 'https://ranyrany.github.io/text-extractor-app/',
    repo: 'https://github.com/ranyrany/text-extractor-app',
    category: '문서·PDF',
    emoji: '🔎',
    accent: '#4f46e5',
    tags: ['OCR', 'PDF', '번역', '영역선택'],
  },
  {
    id: 'pdf-image',
    name: 'PDF ↔ 이미지',
    subtitle: 'PDF·이미지 변환 도구',
    description:
      'PDF 문서를 이미지로 저장하거나 여러 이미지를 PDF 파일로 간편하게 변환합니다.',
    url: 'https://ranyrany.github.io/pdf-image/',
    repo: 'https://github.com/ranyrany/pdf-image',
    category: '문서·PDF',
    emoji: '📄',
    accent: '#e11d48',
    tags: ['PDF', '이미지변환'],
  },
  {
    id: 'photo_Resizer',
    name: 'Photo Resizer',
    subtitle: '사진 크기·해상도 조절',
    description: '사진의 가로·세로 크기와 파일 용량을 웹에서 빠르고 깔끔하게 조절합니다.',
    url: 'https://ranyrany.github.io/photo_Resizer/',
    repo: 'https://github.com/ranyrany/photo_Resizer',
    category: '이미지',
    emoji: '🖼️',
    accent: '#0284c7',
    tags: ['사진', '리사이즈', '이미지'],
  },
  {
    id: 'EasyRemote',
    name: 'EasyRemote',
    subtitle: '간편 원격 지원·연결',
    description: '원격 제어 및 연결 작업을 쉽고 빠르게 도와주는 유틸리티입니다.',
    url: 'https://ranyrany.github.io/EasyRemote/',
    repo: 'https://github.com/ranyrany/EasyRemote',
    category: '유틸리티',
    emoji: '🖥️',
    accent: '#059669',
    tags: ['원격', '유틸리티'],
  },
  {
    id: 'maldonghaeng',
    name: '말동행',
    subtitle: '말동행 웹앱',
    description: '일상과 소통을 함께하는 말동행 서비스 바로가기입니다.',
    url: 'https://ranyrany.github.io/maldonghaeng/',
    repo: 'https://github.com/ranyrany/maldonghaeng',
    category: '유틸리티',
    emoji: '💬',
    accent: '#d97706',
    tags: ['소통', '웹앱'],
  },
];

const STORAGE_KEYS = {
  theme: 'rany-hub-theme',
  newTab: 'rany-hub-newtab',
  pinned: 'rany-hub-pinned',
  hidden: 'rany-hub-hidden',
  overrides: 'rany-hub-overrides',
  customApps: 'rany-hub-custom-apps',
  ghCache: 'rany-hub-gh-cache-v1',
};

const ACCENT_PALETTE = ['#4f46e5', '#0284c7', '#059669', '#d97706', '#e11d48', '#7c3aed', '#0d9488'];

const state = {
  baseApps: [...DEFAULT_APPS],
  githubApps: [],
  overrides: loadJson(STORAGE_KEYS.overrides, {}),
  customApps: loadJson(STORAGE_KEYS.customApps, []),
  pinnedIds: new Set(loadJson(STORAGE_KEYS.pinned, [])),
  hiddenIds: new Set(loadJson(STORAGE_KEYS.hidden, [])),
  category: '전체',
  search: '',
  openNewTab: localStorage.getItem(STORAGE_KEYS.newTab) !== 'false',
};

const els = {
  grid: document.getElementById('appsGrid'),
  emptyState: document.getElementById('emptyState'),
  filters: document.getElementById('categoryFilters'),
  searchInput: document.getElementById('searchInput'),
  openNewTabToggle: document.getElementById('openNewTabToggle'),
  themeToggleBtn: document.getElementById('themeToggleBtn'),
  themeIcon: document.getElementById('themeIcon'),
  syncBtn: document.getElementById('syncBtn'),
  syncIcon: document.getElementById('syncIcon'),
  syncStatusText: document.getElementById('syncStatusText'),
  appCountLabel: document.getElementById('appCountLabel'),
  restoreHiddenBtn: document.getElementById('restoreHiddenBtn'),
  resetFilterBtn: document.getElementById('resetFilterBtn'),
  addAppBtn: document.getElementById('addAppBtn'),
  modal: document.getElementById('appModal'),
  modalTitle: document.getElementById('modalTitle'),
  closeModalBtn: document.getElementById('closeModalBtn'),
  cancelModalBtn: document.getElementById('cancelModalBtn'),
  deleteAppBtn: document.getElementById('deleteAppBtn'),
  appForm: document.getElementById('appForm'),
  editingAppId: document.getElementById('editingAppId'),
  editingIsCustom: document.getElementById('editingIsCustom'),
  fieldName: document.getElementById('fieldName'),
  fieldUrl: document.getElementById('fieldUrl'),
  fieldDesc: document.getElementById('fieldDesc'),
  fieldCategory: document.getElementById('fieldCategory'),
  fieldEmoji: document.getElementById('fieldEmoji'),
  fieldRepo: document.getElementById('fieldRepo'),
  toast: document.getElementById('toast'),
};

let toastTimer = null;

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.add('hidden'), 2600);
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem(STORAGE_KEYS.theme, theme);
  els.themeIcon.innerHTML =
    theme === 'dark'
      ? '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path>'
      : '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path>';
}

function pickAutoEmoji(name, desc = '') {
  const s = `${name} ${desc}`.toLowerCase();
  if (s.includes('pdf')) return '📄';
  if (s.includes('photo') || s.includes('image') || s.includes('img') || s.includes('gallery')) return '🖼️';
  if (s.includes('ocr') || s.includes('text') || s.includes('scan')) return '🔎';
  if (s.includes('calc') || s.includes('math')) return '🧮';
  if (s.includes('book') || s.includes('note') || s.includes('memo') || s.includes('wiki')) return '📚';
  if (s.includes('remote') || s.includes('pc') || s.includes('control')) return '🖥️';
  if (s.includes('chat') || s.includes('talk') || s.includes('mail')) return '💬';
  if (s.includes('music') || s.includes('audio') || s.includes('sound')) return '🎵';
  if (s.includes('video') || s.includes('movie')) return '🎬';
  if (s.includes('game') || s.includes('quiz')) return '🎮';
  if (s.includes('todo') || s.includes('task') || s.includes('plan')) return '✅';
  return '✨';
}

function pickAutoCategory(name, desc = '') {
  const s = `${name} ${desc}`.toLowerCase();
  if (s.includes('pdf') || s.includes('ocr') || s.includes('doc') || s.includes('text')) return '문서·PDF';
  if (s.includes('photo') || s.includes('image') || s.includes('img') || s.includes('art')) return '이미지';
  return '유틸리티';
}

function hashColor(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return ACCENT_PALETTE[hash % ACCENT_PALETTE.length];
}

function formatRepoTitle(name) {
  return name.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function mapGithubRepoToApp(repo) {
  const cleanHomepage = (repo.homepage || '').trim();
  const hasValidHomepage = /^https?:\/\//i.test(cleanHomepage);
  const url = hasValidHomepage
    ? cleanHomepage
    : repo.has_pages
      ? `https://${GITHUB_USERNAME}.github.io/${repo.name}/`
      : repo.html_url;

  const updatedDate = repo.pushed_at ? new Date(repo.pushed_at).toLocaleDateString('ko-KR') : '';

  return {
    id: repo.name,
    name: formatRepoTitle(repo.name),
    subtitle: repo.has_pages || hasValidHomepage ? 'GitHub Pages 자동 감지 앱' : 'GitHub 저장소',
    description: repo.description || `GitHub 저장소(${repo.name})에서 자동으로 불러온 앱입니다.`,
    url,
    repo: repo.html_url,
    category: pickAutoCategory(repo.name, repo.description || ''),
    emoji: pickAutoEmoji(repo.name, repo.description || ''),
    accent: hashColor(repo.name),
    tags: [
      ...(Array.isArray(repo.topics) ? repo.topics.slice(0, 3) : []),
      ...(updatedDate ? [`업데이트 ${updatedDate}`] : []),
    ],
    autoDiscovered: true,
    hasLiveSite: Boolean(repo.has_pages || hasValidHomepage),
  };
}

async function syncGithubRepos(force = false) {
  if (!force) {
    const cached = loadJson(STORAGE_KEYS.ghCache, null);
    if (cached && Date.now() - cached.savedAt < GH_CACHE_TTL_MS && Array.isArray(cached.apps)) {
      state.githubApps = cached.apps;
      els.syncStatusText.textContent = 'GitHub 자동 연동됨';
      render();
      return;
    }
  }

  els.syncIcon.classList.add('spin');
  els.syncStatusText.textContent = '동기화 중...';

  try {
    const res = await fetch(
      `https://api.github.com/users/${GITHUB_USERNAME}/repos?sort=pushed&per_page=100`,
      { headers: { Accept: 'application/vnd.github+json' } }
    );
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const repos = await res.json();
    if (!Array.isArray(repos)) throw new Error('Invalid response');

    // Automatically include any public repo (excluding this hub repo itself) that has Pages or a live homepage
    const discovered = repos
      .filter((r) => {
        if (!r || !r.name) return false;
        if (r.name.toLowerCase() === HUB_REPO_NAME) return false;
        if (r.archived || r.disabled) return false;
        const hasHomepage = /^https?:\/\//i.test((r.homepage || '').trim());
        return Boolean(r.has_pages || hasHomepage);
      })
      .map(mapGithubRepoToApp);

    state.githubApps = discovered;
    localStorage.setItem(
      STORAGE_KEYS.ghCache,
      JSON.stringify({ savedAt: Date.now(), apps: discovered })
    );

    els.syncStatusText.textContent = `자동 연동 (${discovered.length})`;
    render();
    if (force) {
      showToast(`GitHub에서 배포된 앱 ${discovered.length}개를 동기화했습니다!`);
    }
  } catch {
    const cached = loadJson(STORAGE_KEYS.ghCache, null);
    if (cached && Array.isArray(cached.apps)) {
      state.githubApps = cached.apps;
    }
    els.syncStatusText.textContent = '오프라인 목록';
    if (force) {
      showToast('GitHub 동기화에 실패했습니다. 잠시 후 다시 시도해 주세요.');
    }
    render();
  } finally {
    els.syncIcon.classList.remove('spin');
  }
}

function getAllApps() {
  const byId = new Map();

  // 1. Start with curated metadata from apps.json / DEFAULT_APPS
  for (const app of state.baseApps) {
    byId.set(app.id.toLowerCase(), { ...app, isCustom: false, autoDiscovered: false });
  }

  // 2. Merge auto-discovered GitHub Pages repos (preserving curated Korean metadata if already listed)
  for (const ghApp of state.githubApps) {
    const key = ghApp.id.toLowerCase();
    if (byId.has(key)) {
      const existing = byId.get(key);
      byId.set(key, {
        ...existing,
        url: existing.url || ghApp.url,
        repo: existing.repo || ghApp.repo,
      });
    } else {
      byId.set(key, { ...ghApp, isCustom: false, autoDiscovered: true });
    }
  }

  // 3. Apply user local overrides & filter hidden apps
  const merged = [];
  for (const app of byId.values()) {
    if (state.hiddenIds.has(app.id)) continue;
    merged.push({
      ...app,
      ...(state.overrides[app.id] || {}),
    });
  }

  // 4. Add manual custom shortcuts
  for (const custom of state.customApps) {
    merged.push({ ...custom, isCustom: true, autoDiscovered: false });
  }

  return merged.sort((a, b) => {
    const aPinned = state.pinnedIds.has(a.id) ? 1 : 0;
    const bPinned = state.pinnedIds.has(b.id) ? 1 : 0;
    return bPinned - aPinned;
  });
}

function getShortHost(url) {
  try {
    const u = new URL(url);
    const path = u.pathname === '/' ? '' : u.pathname.replace(/\/$/, '');
    return `${u.host}${path}`;
  } catch {
    return url;
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderCategories(allApps) {
  const categories = ['전체', ...new Set(allApps.map((a) => a.category || '기타'))];
  if (!categories.includes(state.category)) {
    state.category = '전체';
  }

  els.filters.innerHTML = categories
    .map(
      (cat) => `
      <button
        type="button"
        class="filter-pill ${state.category === cat ? 'active' : ''}"
        data-category="${escapeHtml(cat)}"
      >${escapeHtml(cat)}</button>
    `
    )
    .join('');
}

function render() {
  const allApps = getAllApps();
  renderCategories(allApps);
  els.appCountLabel.textContent = `총 ${allApps.length}개 앱`;
  els.restoreHiddenBtn.classList.toggle('hidden', state.hiddenIds.size === 0);

  const query = state.search.trim().toLowerCase();
  const visibleApps = allApps.filter((app) => {
    if (state.category !== '전체' && (app.category || '기타') !== state.category) {
      return false;
    }
    if (!query) return true;
    const haystack = [
      app.name,
      app.subtitle,
      app.description,
      app.category,
      app.url,
      ...(app.tags || []),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(query);
  });

  if (visibleApps.length === 0) {
    els.grid.innerHTML = '';
    els.emptyState.classList.remove('hidden');
    return;
  }

  els.emptyState.classList.add('hidden');
  const targetAttr = state.openNewTab ? 'target="_blank" rel="noreferrer"' : '';

  els.grid.innerHTML = visibleApps
    .map((app) => {
      const pinned = state.pinnedIds.has(app.id);
      const accent = app.accent || '#4f46e5';
      const tagsHtml = (app.tags || [])
        .map((t) => `<span class="tag">#${escapeHtml(t)}</span>`)
        .join('');

      const autoBadge = app.autoDiscovered
        ? `<span class="auto-badge">자동추가</span>`
        : '';

      const repoHtml = app.repo
        ? `<a class="card-tool-btn" href="${escapeHtml(app.repo)}" target="_blank" rel="noreferrer" title="GitHub 저장소 열기" aria-label="GitHub 저장소">
             <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
               <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"></path>
               <path d="M9 18c-4.51 2-5-2-7-2"></path>
             </svg>
           </a>`
        : '';

      return `
        <article class="app-card" style="--card-accent: ${escapeHtml(accent)}">
          <div class="app-card-top">
            <div class="app-icon-box" aria-hidden="true">${escapeHtml(app.emoji || '🚀')}</div>
            <div class="card-tools">
              <button
                type="button"
                class="card-tool-btn ${pinned ? 'pinned' : ''}"
                data-action="pin"
                data-id="${escapeHtml(app.id)}"
                title="${pinned ? '즐겨찾기 해제' : '상단 고정'}"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="${pinned ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                </svg>
              </button>
              <button
                type="button"
                class="card-tool-btn"
                data-action="edit"
                data-id="${escapeHtml(app.id)}"
                title="이름·주소 수정 또는 숨기기"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"></path>
                </svg>
              </button>
              ${repoHtml}
            </div>
          </div>

          <div class="app-card-body">
            <div class="app-title-row">
              <h2 class="app-name">${escapeHtml(app.name)}</h2>
              <span class="app-category">${escapeHtml(app.category || '기타')}</span>
              ${autoBadge}
            </div>
            ${app.subtitle ? `<p class="app-subtitle">${escapeHtml(app.subtitle)}</p>` : ''}
            <p class="app-desc">${escapeHtml(app.description || '')}</p>
            ${tagsHtml ? `<div class="app-tags">${tagsHtml}</div>` : ''}
          </div>

          <a class="app-launch-btn" href="${escapeHtml(app.url)}" ${targetAttr}>
            <span>앱 열기 →</span>
            <span class="app-launch-url">${escapeHtml(getShortHost(app.url))}</span>
          </a>
        </article>
      `;
    })
    .join('');
}

function openModal(appToEdit = null) {
  if (appToEdit) {
    els.modalTitle.textContent = '바로가기 수정';
    els.editingAppId.value = appToEdit.id;
    els.editingIsCustom.value = appToEdit.isCustom ? 'true' : 'false';
    els.fieldName.value = appToEdit.name || '';
    els.fieldUrl.value = appToEdit.url || '';
    els.fieldDesc.value = appToEdit.description || '';
    els.fieldCategory.value = appToEdit.category || '유틸리티';
    els.fieldEmoji.value = appToEdit.emoji || '🚀';
    els.fieldRepo.value = appToEdit.repo || '';
    els.deleteAppBtn.textContent = appToEdit.isCustom ? '삭제' : '허브에서 숨기기';
    els.deleteAppBtn.classList.remove('hidden');
  } else {
    els.modalTitle.textContent = '새 바로가기 추가';
    els.editingAppId.value = '';
    els.editingIsCustom.value = 'true';
    els.appForm.reset();
    els.fieldEmoji.value = '🚀';
    els.deleteAppBtn.classList.add('hidden');
  }

  els.modal.classList.remove('hidden');
  els.fieldName.focus();
}

function closeModal() {
  els.modal.classList.add('hidden');
}

// Event bindings
els.openNewTabToggle.checked = state.openNewTab;
els.openNewTabToggle.addEventListener('change', (e) => {
  state.openNewTab = e.target.checked;
  localStorage.setItem(STORAGE_KEYS.newTab, String(state.openNewTab));
  render();
});

els.themeToggleBtn.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

els.syncBtn.addEventListener('click', () => {
  void syncGithubRepos(true);
});

els.restoreHiddenBtn.addEventListener('click', () => {
  state.hiddenIds.clear();
  localStorage.setItem(STORAGE_KEYS.hidden, '[]');
  render();
  showToast('숨겨둔 앱을 모두 다시 표시했습니다.');
});

els.searchInput.addEventListener('input', (e) => {
  state.search = e.target.value;
  render();
});

els.filters.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-category]');
  if (!btn) return;
  state.category = btn.getAttribute('data-category');
  render();
});

els.resetFilterBtn.addEventListener('click', () => {
  state.category = '전체';
  state.search = '';
  els.searchInput.value = '';
  render();
});

els.grid.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.getAttribute('data-action');
  const id = btn.getAttribute('data-id');

  if (action === 'pin') {
    if (state.pinnedIds.has(id)) {
      state.pinnedIds.delete(id);
      showToast('즐겨찾기를 해제했습니다.');
    } else {
      state.pinnedIds.add(id);
      showToast('상단에 고정했습니다.');
    }
    localStorage.setItem(STORAGE_KEYS.pinned, JSON.stringify([...state.pinnedIds]));
    render();
  } else if (action === 'edit') {
    const target = getAllApps().find((a) => a.id === id);
    if (target) openModal(target);
  }
});

els.addAppBtn.addEventListener('click', () => openModal(null));
els.closeModalBtn.addEventListener('click', closeModal);
els.cancelModalBtn.addEventListener('click', closeModal);

els.modal.addEventListener('click', (e) => {
  if (e.target === els.modal) closeModal();
});

els.deleteAppBtn.addEventListener('click', () => {
  const id = els.editingAppId.value;
  const isCustom = els.editingIsCustom.value === 'true';
  if (!id) return;

  if (isCustom) {
    state.customApps = state.customApps.filter((a) => a.id !== id);
    localStorage.setItem(STORAGE_KEYS.customApps, JSON.stringify(state.customApps));
    showToast('바로가기를 삭제했습니다.');
  } else {
    state.hiddenIds.add(id);
    localStorage.setItem(STORAGE_KEYS.hidden, JSON.stringify([...state.hiddenIds]));
    showToast('허브에서 숨겼습니다. 하단 [숨긴 앱 복원]으로 언제든 되돌릴 수 있어요.');
  }

  state.pinnedIds.delete(id);
  localStorage.setItem(STORAGE_KEYS.pinned, JSON.stringify([...state.pinnedIds]));
  closeModal();
  render();
});

els.appForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const id = els.editingAppId.value;
  const isCustom = els.editingIsCustom.value === 'true';
  const payload = {
    name: els.fieldName.value.trim(),
    url: els.fieldUrl.value.trim(),
    description: els.fieldDesc.value.trim(),
    category: els.fieldCategory.value,
    emoji: els.fieldEmoji.value.trim() || '🚀',
    repo: els.fieldRepo.value.trim(),
  };

  if (id) {
    if (!isCustom) {
      state.overrides[id] = payload;
      localStorage.setItem(STORAGE_KEYS.overrides, JSON.stringify(state.overrides));
    } else {
      state.customApps = state.customApps.map((a) => (a.id === id ? { ...a, ...payload } : a));
      localStorage.setItem(STORAGE_KEYS.customApps, JSON.stringify(state.customApps));
    }
    showToast('바로가기 정보를 수정했습니다.');
  } else {
    const newApp = {
      id: `custom-${Date.now()}`,
      ...payload,
      accent: ACCENT_PALETTE[state.customApps.length % ACCENT_PALETTE.length],
      tags: ['사용자추가'],
    };
    state.customApps.push(newApp);
    localStorage.setItem(STORAGE_KEYS.customApps, JSON.stringify(state.customApps));
    showToast('새 바로가기를 추가했습니다.');
  }

  closeModal();
  render();
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !els.modal.classList.contains('hidden')) {
    closeModal();
    return;
  }
  if (
    e.key === '/' &&
    document.activeElement.tagName !== 'INPUT' &&
    document.activeElement.tagName !== 'TEXTAREA'
  ) {
    e.preventDefault();
    els.searchInput.focus();
  }
});

// Init
applyTheme(localStorage.getItem(STORAGE_KEYS.theme) === 'dark' ? 'dark' : 'light');

fetch('./apps.json')
  .then((res) => (res.ok ? res.json() : null))
  .then((data) => {
    if (Array.isArray(data) && data.length > 0) {
      state.baseApps = data;
    }
  })
  .catch(() => {})
  .finally(() => {
    render();
    void syncGithubRepos(false);
  });

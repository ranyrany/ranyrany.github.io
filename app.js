const GITHUB_USERNAME = 'ranyrany';
const HUB_REPO = `${GITHUB_USERNAME}.github.io`;
const HUB_REPO_NAME = HUB_REPO.toLowerCase();
const GH_CACHE_TTL_MS = 5 * 60 * 1000;
const AUTH_IDLE_TIMEOUT_MS = 10 * 60 * 1000;
const PBKDF2_ITERATIONS = 200000;
const MAX_UNLOCK_ATTEMPTS = 5;
const LOCKOUT_MS = 30 * 1000;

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
  legacyPlainToken: 'rany-hub-gh-token',
  encryptedVault: 'rany-hub-gh-vault-v1',
};

// Immediately wipe any legacy plaintext token from previous versions
try {
  localStorage.removeItem(STORAGE_KEYS.legacyPlainToken);
} catch {
  // ignore
}

const ACCENT_PALETTE = ['#4f46e5', '#0284c7', '#059669', '#d97706', '#e11d48', '#7c3aed', '#0d9488'];

function normalizeId(id) {
  return String(id || '').trim().toLowerCase();
}

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function loadNormalizedOverrides() {
  const raw = loadJson(STORAGE_KEYS.overrides, {});
  const normalized = {};
  if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw)) {
      if (v && typeof v === 'object') {
        normalized[normalizeId(k)] = v;
      }
    }
  }
  return normalized;
}

function loadNormalizedSet(key) {
  const arr = loadJson(key, []);
  return new Set(Array.isArray(arr) ? arr.map(normalizeId) : []);
}

// Memory-only authenticated session (never written to disk in plaintext)
const authSession = {
  token: null,
  login: null,
  mode: null, // 'vault' | 'session'
  lockTimer: null,
  failedAttempts: 0,
  lockedUntil: 0,
};

const state = {
  baseApps: [...DEFAULT_APPS],
  githubApps: [],
  overrides: loadNormalizedOverrides(),
  customApps: loadJson(STORAGE_KEYS.customApps, []),
  pinnedIds: loadNormalizedSet(STORAGE_KEYS.pinned),
  hiddenIds: loadNormalizedSet(STORAGE_KEYS.hidden),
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
  persistBtn: document.getElementById('persistBtn'),
  persistLockIcon: document.getElementById('persistLockIcon'),
  unsavedDot: document.getElementById('unsavedDot'),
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
  fieldSubtitle: document.getElementById('fieldSubtitle'),
  fieldUrl: document.getElementById('fieldUrl'),
  fieldDesc: document.getElementById('fieldDesc'),
  fieldCategory: document.getElementById('fieldCategory'),
  fieldEmoji: document.getElementById('fieldEmoji'),
  fieldRepo: document.getElementById('fieldRepo'),
  persistModal: document.getElementById('persistModal'),
  closePersistModalBtn: document.getElementById('closePersistModalBtn'),
  authStatusBadge: document.getElementById('authStatusBadge'),
  authSetupView: document.getElementById('authSetupView'),
  authSetupForm: document.getElementById('authSetupForm'),
  setupTokenInput: document.getElementById('setupTokenInput'),
  setupPassphraseGroup: document.getElementById('setupPassphraseGroup'),
  setupPassInput: document.getElementById('setupPassInput'),
  setupPassConfirmInput: document.getElementById('setupPassConfirmInput'),
  setupAuthBtn: document.getElementById('setupAuthBtn'),
  authUnlockView: document.getElementById('authUnlockView'),
  authUnlockForm: document.getElementById('authUnlockForm'),
  unlockPassInput: document.getElementById('unlockPassInput'),
  unlockBtn: document.getElementById('unlockBtn'),
  unlockErrorMsg: document.getElementById('unlockErrorMsg'),
  resetVaultBtn: document.getElementById('resetVaultBtn'),
  authUnlockedView: document.getElementById('authUnlockedView'),
  unlockedUserLabel: document.getElementById('unlockedUserLabel'),
  unlockedModeLabel: document.getElementById('unlockedModeLabel'),
  lockSessionBtn: document.getElementById('lockSessionBtn'),
  commitSummaryText: document.getElementById('commitSummaryText'),
  pushGithubBtn: document.getElementById('pushGithubBtn'),
  resetVaultUnlockedBtn: document.getElementById('resetVaultUnlockedBtn'),
  copyAppsJsonBtn: document.getElementById('copyAppsJsonBtn'),
  exportJsonBtn: document.getElementById('exportJsonBtn'),
  importJsonBtn: document.getElementById('importJsonBtn'),
  importJsonInput: document.getElementById('importJsonInput'),
  toast: document.getElementById('toast'),
};

let toastTimer = null;

function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.add('hidden'), 3000);
}

function normalizeUrlInput(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

// --- Web Crypto AES-256-GCM + PBKDF2 Encrypted Token Vault ---
function bytesToBase64(bytes) {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function base64ToBytes(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function deriveAesKey(passphrase, saltBytes) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function encryptTokenToVault(token, passphrase) {
  if (!window.crypto?.subtle) {
    throw new Error('이 브라우저는 암호화 기능(HTTPS Web Crypto)을 지원하지 않습니다.');
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(passphrase, salt);
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(token)
  );
  const vault = {
    v: 1,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ct: bytesToBase64(new Uint8Array(ciphertext)),
    createdAt: Date.now(),
  };
  localStorage.setItem(STORAGE_KEYS.encryptedVault, JSON.stringify(vault));
}

async function decryptTokenFromVault(passphrase) {
  const vault = loadJson(STORAGE_KEYS.encryptedVault, null);
  if (!vault || !vault.salt || !vault.iv || !vault.ct) {
    throw new Error('저장된 암호화 보관함이 없습니다.');
  }
  const key = await deriveAesKey(passphrase, base64ToBytes(vault.salt));
  try {
    const plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: base64ToBytes(vault.iv) },
      key,
      base64ToBytes(vault.ct)
    );
    return new TextDecoder().decode(plainBuf);
  } catch {
    throw new Error('비밀번호가 일치하지 않습니다.');
  }
}

function hasEncryptedVault() {
  const vault = loadJson(STORAGE_KEYS.encryptedVault, null);
  return Boolean(vault && vault.salt && vault.iv && vault.ct);
}

async function verifyGithubTokenOwnership(token) {
  const res = await fetch('https://api.github.com/user', {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
    },
  });

  if (res.status === 401) {
    throw new Error('유효하지 않거나 만료된 GitHub 토큰입니다.');
  }
  if (!res.ok) {
    throw new Error(`GitHub 인증 확인 실패 (HTTP ${res.status})`);
  }

  const user = await res.json();
  if (!user || !user.login) {
    throw new Error('GitHub 계정 정보를 확인할 수 없습니다.');
  }
  if (user.login.toLowerCase() !== GITHUB_USERNAME.toLowerCase()) {
    throw new Error(
      `권한 없는 계정(@${user.login})입니다. @${GITHUB_USERNAME} 본인 계정의 토큰만 사용할 수 있습니다.`
    );
  }

  return user.login;
}

function setUnlockedSession(token, login, mode) {
  authSession.token = token;
  authSession.login = login;
  authSession.mode = mode;
  authSession.failedAttempts = 0;
  authSession.lockedUntil = 0;
  resetAutoLockTimer();
  updateHeaderLockIndicator();
  renderPersistModalState();
}

function resetAutoLockTimer() {
  if (authSession.lockTimer) clearTimeout(authSession.lockTimer);
  if (!authSession.token) return;
  authSession.lockTimer = setTimeout(() => {
    lockAuthSession(true);
  }, AUTH_IDLE_TIMEOUT_MS);
}

function lockAuthSession(isAuto = false) {
  authSession.token = null;
  authSession.login = null;
  authSession.mode = null;
  if (authSession.lockTimer) {
    clearTimeout(authSession.lockTimer);
    authSession.lockTimer = null;
  }
  updateHeaderLockIndicator();
  renderPersistModalState();
  if (isAuto) {
    showToast('보안을 위해 10분 경과로 GitHub 인증이 자동 잠금되었습니다.');
  }
}

function updateHeaderLockIndicator() {
  const unlocked = Boolean(authSession.token);
  els.persistLockIcon.innerHTML = unlocked
    ? '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path>'
    : '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path>';
  els.persistBtn.classList.toggle('btn-unlocked', unlocked);
}

function renderPersistModalState() {
  const unlocked = Boolean(authSession.token);
  const vaultExists = hasEncryptedVault();

  els.authSetupView.classList.add('hidden');
  els.authUnlockView.classList.add('hidden');
  els.authUnlockedView.classList.add('hidden');
  els.unlockErrorMsg.classList.add('hidden');

  if (unlocked) {
    els.authStatusBadge.textContent = `🔓 인증됨 (@${authSession.login})`;
    els.authStatusBadge.className = 'auth-badge auth-unlocked';
    els.authUnlockedView.classList.remove('hidden');
    els.unlockedUserLabel.textContent = `@${authSession.login} 본인 인증 완료`;
    els.unlockedModeLabel.textContent =
      authSession.mode === 'vault'
        ? '암호화 보관함 잠금 해제됨 · 10분 후 자동 잠금'
        : '일회용 세션 인증됨 · 탭을 닫거나 10분 경과 시 자동 잠금';
    const totalCount = getAllApps().length;
    els.commitSummaryText.textContent = `현재 총 ${totalCount}개 앱을 main 브랜치 apps.json에 안전하게 저장합니다.`;
    els.resetVaultUnlockedBtn.classList.toggle('hidden', !vaultExists);
  } else if (vaultExists) {
    els.authStatusBadge.textContent = '🔒 잠금됨 (인증 필요)';
    els.authStatusBadge.className = 'auth-badge auth-locked';
    els.authUnlockView.classList.remove('hidden');
  } else {
    els.authStatusBadge.textContent = '🔒 인증 필요';
    els.authStatusBadge.className = 'auth-badge auth-locked';
    els.authSetupView.classList.remove('hidden');
  }
}

// --- Theme & App Discovery ---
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
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const repos = await res.json();
    if (!Array.isArray(repos)) throw new Error('Invalid response');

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

function hasLocalEdits() {
  return (
    Object.keys(state.overrides).length > 0 ||
    state.customApps.length > 0 ||
    state.hiddenIds.size > 0
  );
}

function getAllApps() {
  const byId = new Map();

  for (const app of state.baseApps) {
    byId.set(normalizeId(app.id), { ...app, isCustom: false, autoDiscovered: false });
  }

  for (const ghApp of state.githubApps) {
    const key = normalizeId(ghApp.id);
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

  const merged = [];
  for (const [key, app] of byId.entries()) {
    if (state.hiddenIds.has(key)) continue;
    const override = state.overrides[key];
    merged.push(override ? { ...app, ...override } : app);
  }

  for (const custom of state.customApps) {
    if (byId.has(normalizeId(custom.id))) continue;
    merged.push({ ...custom, isCustom: true, autoDiscovered: false });
  }

  return merged.sort((a, b) => {
    const aPinned = state.pinnedIds.has(normalizeId(a.id)) ? 1 : 0;
    const bPinned = state.pinnedIds.has(normalizeId(b.id)) ? 1 : 0;
    return bPinned - aPinned;
  });
}

function buildPersistableAppsJson() {
  const list = getAllApps().map((app) => ({
    id: app.id,
    name: app.name,
    subtitle: app.subtitle || '',
    description: app.description || '',
    url: app.url,
    repo: app.repo || '',
    category: app.category || '유틸리티',
    emoji: app.emoji || '🚀',
    accent: app.accent || hashColor(app.id),
    tags: Array.isArray(app.tags) ? app.tags : [],
  }));
  return JSON.stringify(list, null, 2);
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
  els.unsavedDot.classList.toggle('hidden', !hasLocalEdits());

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
      const key = normalizeId(app.id);
      const pinned = state.pinnedIds.has(key);
      const accent = app.accent || '#4f46e5';
      const tagsHtml = (app.tags || [])
        .map((t) => `<span class="tag">#${escapeHtml(t)}</span>`)
        .join('');

      const autoBadge = app.autoDiscovered ? `<span class="auto-badge">자동추가</span>` : '';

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
    els.fieldSubtitle.value = appToEdit.subtitle || '';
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
    els.fieldCategory.value = '외부도구';
    els.deleteAppBtn.classList.add('hidden');
  }

  els.modal.classList.remove('hidden');
  els.fieldName.focus();
}

function closeModal() {
  els.modal.classList.add('hidden');
}

function openPersistModal() {
  els.setupTokenInput.value = '';
  els.setupPassInput.value = '';
  els.setupPassConfirmInput.value = '';
  els.unlockPassInput.value = '';
  renderPersistModalState();
  els.persistModal.classList.remove('hidden');

  if (!authSession.token && hasEncryptedVault()) {
    els.unlockPassInput.focus();
  } else if (!authSession.token) {
    els.setupTokenInput.focus();
  }
}

function closePersistModal() {
  els.persistModal.classList.add('hidden');
  els.setupTokenInput.value = '';
  els.setupPassInput.value = '';
  els.setupPassConfirmInput.value = '';
  els.unlockPassInput.value = '';
}

function encodeUtf8ToBase64(str) {
  return bytesToBase64(new TextEncoder().encode(str));
}

async function pushAppsJsonToGithub() {
  // Hard guard: strictly require active authenticated session
  if (!authSession.token || !authSession.login) {
    showToast('먼저 본인 인증을 완료해 주세요.');
    renderPersistModalState();
    return;
  }

  const originalText = els.pushGithubBtn.textContent;
  els.pushGithubBtn.disabled = true;
  els.pushGithubBtn.textContent = 'GitHub 저장 중...';

  const apiUrl = `https://api.github.com/repos/${GITHUB_USERNAME}/${HUB_REPO}/contents/apps.json`;
  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${authSession.token}`,
    'Content-Type': 'application/json',
  };

  try {
    let sha = undefined;
    const getRes = await fetch(apiUrl, { headers });
    if (getRes.ok) {
      const existing = await getRes.json();
      sha = existing.sha;
    } else if (getRes.status === 401 || getRes.status === 403) {
      throw new Error('토큰 권한이 부족하거나 만료되었습니다. (Contents: Read & Write 권한 확인)');
    } else if (getRes.status !== 404) {
      const errBody = await getRes.json().catch(() => ({}));
      throw new Error(errBody.message || `GitHub 오류 (HTTP ${getRes.status})`);
    }

    const jsonContent = `${buildPersistableAppsJson()}\n`;
    const putRes = await fetch(apiUrl, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        message: 'Update apps.json from Rany App Hub',
        content: encodeUtf8ToBase64(jsonContent),
        sha,
        branch: 'main',
      }),
    });

    if (!putRes.ok) {
      const errBody = await putRes.json().catch(() => ({}));
      throw new Error(errBody.message || `저장 실패 (HTTP ${putRes.status})`);
    }

    state.baseApps = JSON.parse(jsonContent);
    state.overrides = {};
    state.customApps = [];
    localStorage.setItem(STORAGE_KEYS.overrides, '{}');
    localStorage.setItem(STORAGE_KEYS.customApps, '[]');

    resetAutoLockTimer();
    render();
    closePersistModal();
    showToast('인증된 계정으로 GitHub apps.json에 영구 저장 완료! 약 30초 뒤 모든 기기에 반영됩니다.');
  } catch (err) {
    showToast(`GitHub 저장 실패: ${err.message}`);
  } finally {
    els.pushGithubBtn.disabled = false;
    els.pushGithubBtn.textContent = originalText;
  }
}

// --- Auth Form Handlers ---
document.querySelectorAll('input[name="tokenStorageMode"]').forEach((radio) => {
  radio.addEventListener('change', (e) => {
    const isVault = e.target.value === 'vault';
    els.setupPassphraseGroup.classList.toggle('hidden', !isVault);
    els.setupPassInput.required = isVault;
    els.setupPassConfirmInput.required = isVault;
  });
});

els.authSetupForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const token = els.setupTokenInput.value.trim();
  const mode = document.querySelector('input[name="tokenStorageMode"]:checked')?.value || 'vault';

  if (!token) {
    showToast('GitHub 토큰을 입력해 주세요.');
    return;
  }

  if (mode === 'vault') {
    const pass = els.setupPassInput.value;
    const confirm = els.setupPassConfirmInput.value;
    if (pass.length < 4) {
      showToast('잠금 비밀번호는 4자 이상 입력해 주세요.');
      return;
    }
    if (pass !== confirm) {
      showToast('비밀번호 확인이 일치하지 않습니다.');
      return;
    }
  }

  const origLabel = els.setupAuthBtn.textContent;
  els.setupAuthBtn.disabled = true;
  els.setupAuthBtn.textContent = '계정 확인 중...';

  try {
    const login = await verifyGithubTokenOwnership(token);
    if (mode === 'vault') {
      await encryptTokenToVault(token, els.setupPassInput.value);
      showToast(`@${login} 인증 및 AES-256 암호화 보관 완료!`);
    } else {
      showToast(`@${login} 일회용 세션 인증 완료!`);
    }

    els.setupTokenInput.value = '';
    els.setupPassInput.value = '';
    els.setupPassConfirmInput.value = '';
    setUnlockedSession(token, login, mode);
  } catch (err) {
    showToast(`인증 실패: ${err.message}`);
  } finally {
    els.setupAuthBtn.disabled = false;
    els.setupAuthBtn.textContent = origLabel;
  }
});

els.authUnlockForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const now = Date.now();
  if (now < authSession.lockedUntil) {
    const remain = Math.ceil((authSession.lockedUntil - now) / 1000);
    els.unlockErrorMsg.textContent = `오입력 횟수 초과로 ${remain}초 후에 다시 시도할 수 있습니다.`;
    els.unlockErrorMsg.classList.remove('hidden');
    return;
  }

  const pass = els.unlockPassInput.value;
  if (!pass) return;

  const origLabel = els.unlockBtn.textContent;
  els.unlockBtn.disabled = true;
  els.unlockBtn.textContent = '확인 중...';
  els.unlockErrorMsg.classList.add('hidden');

  try {
    const decryptedToken = await decryptTokenFromVault(pass);
    const login = await verifyGithubTokenOwnership(decryptedToken);
    els.unlockPassInput.value = '';
    setUnlockedSession(decryptedToken, login, 'vault');
    showToast(`@${login} 인증 성공! 이제 GitHub에 저장할 수 있습니다.`);
  } catch (err) {
    authSession.failedAttempts += 1;
    if (authSession.failedAttempts >= MAX_UNLOCK_ATTEMPTS) {
      authSession.lockedUntil = Date.now() + LOCKOUT_MS;
      authSession.failedAttempts = 0;
      els.unlockErrorMsg.textContent = '비밀번호를 5회 틀려 30초간 잠금되었습니다.';
    } else {
      els.unlockErrorMsg.textContent = `${err.message} (${authSession.failedAttempts}/${MAX_UNLOCK_ATTEMPTS})`;
    }
    els.unlockErrorMsg.classList.remove('hidden');
  } finally {
    els.unlockBtn.disabled = false;
    els.unlockBtn.textContent = origLabel;
  }
});

function handleResetVault() {
  localStorage.removeItem(STORAGE_KEYS.encryptedVault);
  localStorage.removeItem(STORAGE_KEYS.legacyPlainToken);
  lockAuthSession(false);
  showToast('암호화 보관함을 삭제했습니다. 새 토큰으로 다시 인증해 주세요.');
}

els.resetVaultBtn.addEventListener('click', handleResetVault);
els.resetVaultUnlockedBtn.addEventListener('click', handleResetVault);
els.lockSessionBtn.addEventListener('click', () => {
  lockAuthSession(false);
  showToast('GitHub 인증을 즉시 잠갔습니다.');
});

// Clear memory token automatically when closing page
window.addEventListener('beforeunload', () => {
  authSession.token = null;
});

// --- General Event Bindings ---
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

els.persistBtn.addEventListener('click', openPersistModal);
els.closePersistModalBtn.addEventListener('click', closePersistModal);
els.persistModal.addEventListener('click', (e) => {
  if (e.target === els.persistModal) closePersistModal();
});

els.pushGithubBtn.addEventListener('click', () => {
  void pushAppsJsonToGithub();
});

els.copyAppsJsonBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(`${buildPersistableAppsJson()}\n`);
    showToast('apps.json 내용을 복사했습니다! GitHub 웹 편집 화면에 붙여넣기 하세요.');
  } catch {
    showToast('복사에 실패했습니다. 백업 저장을 이용해 주세요.');
  }
});

els.exportJsonBtn.addEventListener('click', () => {
  const blob = new Blob([`${buildPersistableAppsJson()}\n`], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'apps.json';
  a.click();
  URL.revokeObjectURL(url);
  showToast('apps.json 백업 파일을 저장했습니다.');
});

els.importJsonBtn.addEventListener('click', () => els.importJsonInput.click());
els.importJsonInput.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed)) throw new Error('배열 형식이 아닙니다.');

    const baseKeySet = new Set(state.baseApps.map((a) => normalizeId(a.id)));
    const nextOverrides = {};
    const nextCustom = [];

    for (const item of parsed) {
      if (!item || !item.id || !item.name || !item.url) continue;
      const key = normalizeId(item.id);
      if (baseKeySet.has(key)) {
        nextOverrides[key] = item;
      } else {
        nextCustom.push(item);
      }
    }

    state.overrides = nextOverrides;
    state.customApps = nextCustom;
    localStorage.setItem(STORAGE_KEYS.overrides, JSON.stringify(state.overrides));
    localStorage.setItem(STORAGE_KEYS.customApps, JSON.stringify(state.customApps));

    render();
    closePersistModal();
    showToast(`백업 파일에서 ${parsed.length}개 앱 설정을 불러왔습니다.`);
  } catch {
    showToast('올바른 apps.json 백업 파일이 아닙니다.');
  } finally {
    e.target.value = '';
  }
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
  const key = normalizeId(id);

  if (action === 'pin') {
    if (state.pinnedIds.has(key)) {
      state.pinnedIds.delete(key);
      showToast('즐겨찾기를 해제했습니다.');
    } else {
      state.pinnedIds.add(key);
      showToast('상단에 고정했습니다.');
    }
    localStorage.setItem(STORAGE_KEYS.pinned, JSON.stringify([...state.pinnedIds]));
    render();
  } else if (action === 'edit') {
    const target = getAllApps().find((a) => normalizeId(a.id) === key);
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
  const key = normalizeId(id);
  const isCustom = els.editingIsCustom.value === 'true';
  if (!id) return;

  if (isCustom) {
    state.customApps = state.customApps.filter((a) => normalizeId(a.id) !== key);
    localStorage.setItem(STORAGE_KEYS.customApps, JSON.stringify(state.customApps));
    showToast('바로가기를 삭제했습니다.');
  } else {
    state.hiddenIds.add(key);
    localStorage.setItem(STORAGE_KEYS.hidden, JSON.stringify([...state.hiddenIds]));
    showToast('허브에서 숨겼습니다. 영구 반영하려면 상단 [GitHub 저장]에서 인증 후 저장하세요.');
  }

  state.pinnedIds.delete(key);
  localStorage.setItem(STORAGE_KEYS.pinned, JSON.stringify([...state.pinnedIds]));
  closeModal();
  render();
});

els.appForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const id = els.editingAppId.value;
  const key = normalizeId(id);
  const isCustom = els.editingIsCustom.value === 'true';
  const payload = {
    name: els.fieldName.value.trim(),
    subtitle: els.fieldSubtitle.value.trim(),
    url: normalizeUrlInput(els.fieldUrl.value),
    description: els.fieldDesc.value.trim(),
    category: els.fieldCategory.value,
    emoji: els.fieldEmoji.value.trim() || '🚀',
    repo: normalizeUrlInput(els.fieldRepo.value),
  };

  if (!payload.name || !payload.url) {
    showToast('앱 이름과 주소를 입력해 주세요.');
    return;
  }

  if (id) {
    if (!isCustom) {
      state.overrides[key] = payload;
      localStorage.setItem(STORAGE_KEYS.overrides, JSON.stringify(state.overrides));
    } else {
      state.customApps = state.customApps.map((a) =>
        normalizeId(a.id) === key ? { ...a, ...payload } : a
      );
      localStorage.setItem(STORAGE_KEYS.customApps, JSON.stringify(state.customApps));
    }
    showToast('수정 완료! 영구 반영하려면 상단 [GitHub 저장]에서 인증 후 저장하세요.');
  } else {
    const newApp = {
      id: `custom-${Date.now()}`,
      ...payload,
      accent: ACCENT_PALETTE[state.customApps.length % ACCENT_PALETTE.length],
      tags: ['직접추가'],
    };
    state.customApps.push(newApp);
    localStorage.setItem(STORAGE_KEYS.customApps, JSON.stringify(state.customApps));
    showToast('추가 완료! 영구 저장하려면 상단 [GitHub 저장]에서 인증 후 저장하세요.');
  }

  closeModal();
  render();
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!els.modal.classList.contains('hidden')) closeModal();
    if (!els.persistModal.classList.contains('hidden')) closePersistModal();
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
updateHeaderLockIndicator();

fetch(`./apps.json?t=${Date.now()}`)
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

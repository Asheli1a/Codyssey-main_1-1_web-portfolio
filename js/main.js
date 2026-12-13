// ==========================================================================
// 포트폴리오 인터랙션 (3단계 인터랙션, 4단계 폼 검증, 5단계 GitHub API)
// 흐름: 이벤트 → 상태(state) 변경 → render 함수가 DOM을 갱신
// 기준값은 아래 CONFIG에서만 바꾼다(README에 명시).
// ==========================================================================

const CONFIG = {
  navScrolledY: 60, // 이 값(px) 이상 스크롤하면 내비게이션 배경 변경
  scrollTopY: 300, // 이 값(px) 이상 스크롤하면 맨 위로 버튼 표시
  revealThreshold: 0.2, // 요소가 20% 보이면 스크롤 애니메이션 시작
  desktopMin: 768, // 이 폭(px) 이상이면 햄버거 대신 가로 메뉴
  themeKey: 'portfolio-theme', // localStorage 키
  messageMinLength: 10, // 문의 메시지 최소 글자 수
  githubUser: 'Asheli1a', // Projects에 보여 줄 GitHub 계정
  apiTimeoutMs: 10000, // GitHub API 응답을 기다리는 최대 시간
  cacheKey: 'portfolio-repos-cache', // 저장소 목록을 잠시 저장하는 localStorage 키
  cacheTtlMs: 10 * 60 * 1000, // 저장한 목록을 새 응답처럼 쓰는 시간(10분)
  formTimeoutMs: 10000, // 문의 전송 응답을 기다리는 최대 시간
  typingStartDelayMs: 400, // 타이핑 효과를 시작하기 전 기다리는 시간
  typingIntervalMs: 70, // 글자 하나를 더 보여 주는 간격
};

// ---- 요소 선택 ------------------------------------------------------------
const root = document.documentElement;
const header = document.querySelector('#site-header');
const navToggle = document.querySelector('#nav-toggle');
const navMenu = document.querySelector('#nav-menu');
const themeToggle = document.querySelector('#theme-toggle');
const themeIcon = document.querySelector('.theme-toggle__icon');
const scrollTopBtn = document.querySelector('#scroll-top');
const anchorLinks = document.querySelectorAll('a[href^="#"]');
const revealTargets = document.querySelectorAll('.reveal');

// ---- 상태 ----------------------------------------------------------------
const state = {
  theme: 'light', // 'light' | 'dark'
  menuOpen: false, // 모바일 햄버거 메뉴
  scrolled: false, // 내비게이션 스타일 변경 여부
  showTop: false, // 맨 위로 버튼 표시 여부
};

// ---- 저장소(localStorage) ---------------------------------------------------
// 브라우저 설정이나 환경에 따라 접근이 막힐 수 있으므로 try/catch로 감싼다.
const loadTheme = () => {
  try {
    const saved = localStorage.getItem(CONFIG.themeKey);
    return saved === 'dark' || saved === 'light' ? saved : null;
  } catch (error) {
    return null;
  }
};

const saveTheme = (theme) => {
  try {
    localStorage.setItem(CONFIG.themeKey, theme);
  } catch (error) {
    // 저장에 실패해도 현재 화면의 테마 전환은 그대로 동작한다.
  }
};

// 저장된 값이 없으면 운영체제의 다크 모드 설정을 따른다(보너스).
const getInitialTheme = () => {
  const saved = loadTheme();
  if (saved) return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

// ---- 렌더링: 상태 → DOM -----------------------------------------------------
const renderTheme = () => {
  const isDark = state.theme === 'dark';
  root.setAttribute('data-theme', state.theme);
  themeToggle.setAttribute('aria-pressed', String(isDark));
  themeToggle.setAttribute('aria-label', isDark ? '라이트 모드로 전환' : '다크 모드로 전환');
  themeIcon.textContent = isDark ? '☀️' : '🌙';
};

const renderMenu = () => {
  navMenu.classList.toggle('active', state.menuOpen);
  navToggle.classList.toggle('active', state.menuOpen);
  navToggle.setAttribute('aria-expanded', String(state.menuOpen));
  navToggle.setAttribute('aria-label', state.menuOpen ? '메뉴 닫기' : '메뉴 열기');
};

const renderScroll = () => {
  header.classList.toggle('scrolled', state.scrolled);
  scrollTopBtn.classList.toggle('visible', state.showTop);
};

// ---- 상태 변경 함수(상태를 바꾼 뒤 해당 render를 호출) ------------------------
const setTheme = (theme) => {
  state.theme = theme;
  renderTheme();
};

const setMenuOpen = (isOpen) => {
  state.menuOpen = isOpen;
  renderMenu();
};

// ---- 이벤트 처리 ----------------------------------------------------------
// 사용자가 모션 줄이기를 켰다면 부드러운 스크롤을 쓰지 않는다.
const getScrollBehavior = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

// 다크 모드 토글: click → state.theme 변경 → 저장 → 화면 갱신
themeToggle.addEventListener('click', () => {
  const nextTheme = state.theme === 'dark' ? 'light' : 'dark';
  setTheme(nextTheme);
  saveTheme(nextTheme);
});

// 햄버거 메뉴 토글
navToggle.addEventListener('click', () => {
  setMenuOpen(!state.menuOpen);
});

// Esc 키로 메뉴 닫기
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && state.menuOpen) {
    setMenuOpen(false);
    navToggle.focus();
  }
});

// 화면이 넓어져 가로 메뉴로 바뀌면 열림 상태를 초기화한다.
const desktopQuery = window.matchMedia(`(min-width: ${CONFIG.desktopMin}px)`);
desktopQuery.addEventListener('change', (event) => {
  if (event.matches) setMenuOpen(false);
});

// 앵커 링크: 해당 섹션으로 부드럽게 이동하고, 열려 있던 메뉴는 닫는다.
anchorLinks.forEach((link) => {
  link.addEventListener('click', (event) => {
    const targetId = link.getAttribute('href');
    if (targetId.length < 2) return;
    const target = document.querySelector(targetId);
    if (!target) return;

    event.preventDefault();
    target.scrollIntoView({ behavior: getScrollBehavior(), block: 'start' });
    history.replaceState(null, '', targetId);
    setMenuOpen(false);
  });
});

// 맨 위로 버튼
scrollTopBtn.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: getScrollBehavior() });
});

// 스크롤: scroll 이벤트는 매우 자주 발생하므로 프레임당 한 번만 처리한다.
let scrollTicking = false;

const handleScroll = () => {
  const { scrollY } = window;
  state.scrolled = scrollY >= CONFIG.navScrolledY;
  state.showTop = scrollY >= CONFIG.scrollTopY;
  renderScroll();
  scrollTicking = false;
};

window.addEventListener(
  'scroll',
  () => {
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(handleScroll);
    }
  },
  { passive: true }
);

// ---- 스크롤 애니메이션(Intersection Observer) --------------------------------
const initReveal = () => {
  // 이 클래스가 붙어야 CSS가 .reveal 요소를 숨긴다. JS가 실패하면 내용은 그대로 보인다.
  root.classList.add('js');

  if (!('IntersectionObserver' in window)) {
    revealTargets.forEach((el) => el.classList.add('visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(({ isIntersecting, target }) => {
        if (!isIntersecting) return;
        target.classList.add('visible');
        observer.unobserve(target); // 한 번 나타나면 더 이상 관찰하지 않는다.
      });
    },
    { threshold: CONFIG.revealThreshold }
  );

  revealTargets.forEach((el) => observer.observe(el));
};

// ---- 문의 폼 유효성 검사 ------------------------------------------------------
// 흐름: 입력/제출 이벤트 → formState(오류, 성공 여부) 변경 → renderForm이 DOM 갱신
const contactForm = document.querySelector('#contact-form');
const formSuccess = document.querySelector('#form-success');
const submitButton = document.querySelector('#contact-submit');
const fieldNames = ['name', 'email', 'message'];

const formState = {
  errors: { name: '', email: '', message: '' }, // 빈 문자열이면 오류 없음
  touched: { name: false, email: false, message: false }, // 사용자가 한 번이라도 입력/이탈한 필드
  status: 'idle', // 'idle' | 'sending' | 'success' | 'failed'
  notice: '', // 전송 결과 안내 문구
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 필드 값 하나를 검사해 오류 메시지를 돌려준다(오류가 없으면 빈 문자열).
const validateField = (name, rawValue) => {
  const value = rawValue.trim();

  if (name === 'name') {
    return value ? '' : '이름을 입력해 주세요.';
  }
  if (name === 'email') {
    if (!value) return '이메일을 입력해 주세요.';
    return EMAIL_PATTERN.test(value) ? '' : '올바른 이메일 형식이 아닙니다. 예: name@example.com';
  }
  if (name === 'message') {
    if (!value) return '메시지를 입력해 주세요.';
    return value.length >= CONFIG.messageMinLength
      ? ''
      : `메시지는 ${CONFIG.messageMinLength}자 이상 입력해 주세요.`;
  }
  return '';
};

const getField = (name) => contactForm.querySelector(`#contact-${name}`);
const getErrorBox = (name) => contactForm.querySelector(`#contact-${name}-error`);

// 상태 → DOM: 오류 메시지는 입력칸 바로 아래에 표시하고, 성공 메시지는 하단에 표시한다.
const renderForm = () => {
  fieldNames.forEach((name) => {
    const message = formState.errors[name];
    const field = getField(name);
    field.classList.toggle('is-invalid', Boolean(message));
    field.setAttribute('aria-invalid', String(Boolean(message)));
    getErrorBox(name).textContent = message;
  });
  const sending = formState.status === 'sending';
  formSuccess.textContent = formState.notice;
  formSuccess.classList.toggle('is-error', formState.status === 'failed');
  formSuccess.classList.toggle('is-sending', sending);
  submitButton.disabled = sending; // 전송 중에는 다시 누를 수 없게 한다.
  submitButton.textContent = sending ? '보내는 중...' : '보내기';
  contactForm.setAttribute('aria-busy', String(sending));
};

// 입력이 바뀌면 이전 전송 결과 안내를 지운다(전송 중에는 그대로 둔다).
const clearNotice = () => {
  if (formState.status === 'sending') return;
  formState.status = 'idle';
  formState.notice = '';
};

// 서버에 문의를 보낸다. 성공(2xx)이 아니면 상태 코드를 담은 오류를 던진다.
const sendMessage = async () => {
  const controller = new AbortController();
  const timerId = window.setTimeout(() => controller.abort(), CONFIG.formTimeoutMs);
  try {
    const response = await fetch(contactForm.action, {
      method: 'POST',
      headers: { Accept: 'application/json' }, // 없으면 Formspree가 페이지 이동용 응답을 준다.
      body: new FormData(contactForm),
      signal: controller.signal,
    });
    if (!response.ok) {
      const error = new Error(`HTTP ${response.status}`);
      error.status = response.status;
      throw error;
    }
  } finally {
    window.clearTimeout(timerId);
  }
};

const KEEP_NOTE = '작성한 내용은 그대로 남아 있습니다.';
const getSendErrorMessage = (error) => {
  if (error.status === 429) {
    return `접수 한도를 넘어 지금은 보낼 수 없습니다. 잠시 뒤 다시 시도하거나 GitHub로 연락해 주세요. ${KEEP_NOTE}`;
  }
  if (error.status === 400 || error.status === 422) {
    return `서버가 입력 내용을 받아들이지 않았습니다. 내용을 확인한 뒤 다시 보내 주세요. ${KEEP_NOTE}`;
  }
  if (error.name === 'AbortError') {
    return `응답이 늦어 보내지 못했습니다. 잠시 뒤 다시 시도해 주세요. ${KEEP_NOTE}`;
  }
  if (error.status) {
    return `메시지를 보내지 못했습니다(오류 ${error.status}). 잠시 뒤 다시 시도해 주세요. ${KEEP_NOTE}`;
  }
  return `네트워크 연결을 확인한 뒤 다시 시도해 주세요. ${KEEP_NOTE}`;
};

const checkField = (name) => {
  formState.errors[name] = validateField(name, getField(name).value);
};

const initForm = () => {
  // input: 이미 만졌던 필드만 입력하는 즉시 다시 검사한다(처음부터 빨갛게 보이지 않게).
  contactForm.addEventListener('input', (event) => {
    const { name } = event.target;
    if (!fieldNames.includes(name)) return;
    clearNotice();
    if (formState.touched[name]) checkField(name);
    renderForm();
  });

  // blur(포커스 이탈): 필드를 떠나는 순간 한 번 검사한다.
  contactForm.addEventListener(
    'blur',
    (event) => {
      const { name } = event.target;
      if (!fieldNames.includes(name)) return;
      formState.touched[name] = true;
      checkField(name);
      renderForm();
    },
    true
  );

  // submit: 기본 동작(페이지 이동)을 막고, 모든 필드를 검사한 뒤 통과하면 서버로 보낸다.
  contactForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (formState.status === 'sending') return; // 전송 중 중복 제출 방지

    fieldNames.forEach((name) => {
      formState.touched[name] = true;
      checkField(name);
    });

    const firstInvalid = fieldNames.find((name) => formState.errors[name]);
    if (firstInvalid) {
      clearNotice();
      renderForm();
      getField(firstInvalid).focus(); // 첫 오류 칸으로 포커스를 옮긴다.
      return;
    }

    formState.status = 'sending';
    formState.notice = '메시지를 보내는 중입니다...';
    renderForm();

    try {
      await sendMessage();
      contactForm.reset();
      fieldNames.forEach((name) => {
        formState.errors[name] = '';
        formState.touched[name] = false;
      });
      formState.status = 'success';
      formState.notice = '메시지를 보냈습니다. 감사합니다.';
    } catch (error) {
      formState.status = 'failed'; // 실패하면 입력 내용을 지우지 않는다.
      formState.notice = getSendErrorMessage(error);
    }
    renderForm();
  });
};

// ---- Projects: GitHub API 연동 ------------------------------------------------
// 흐름: 호출 시작/완료/실패 → projectsState.status 변경 → renderProjects가 화면 갱신
// status: 'loading'(요청 중) | 'success'(카드 표시) | 'error'(실패, 재시도 버튼) | 'empty'(목록 없음)
const projectsStatus = document.querySelector('#projects-status');
const projectsList = document.querySelector('#projects-list');
const projectsFilter = document.querySelector('#projects-filter');

const FILTER_ALL = '전체';
const FILTER_OTHER = '기타'; // 언어 정보가 없는 저장소

const projectsState = {
  status: 'loading',
  repos: [],
  errorDetail: '',
  filter: FILTER_ALL, // 선택한 언어(원본 repos는 그대로 두고 화면에 그릴 때만 거른다)
  source: 'network', // 목록의 출처: 'network'(방금 받음) | 'cache'(저장한 목록) | 'stale'(받기 실패해 옛 저장본 사용)
  savedAt: 0, // 목록을 저장한 시각(밀리초)
  requesting: false, // 요청이 진행 중인지(중복 호출 방지용)
};

// 저장소 이름과 설명은 외부 데이터이므로 innerHTML에 넣기 전에 반드시 이스케이프한다.
const escapeHtml = (text) =>
  String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const formatDate = (isoString) => {
  const date = new Date(isoString);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('ko-KR');
};

// 저장소 한 개를 카드 HTML로 만든다(구조분해 할당 + 템플릿 리터럴).
const createRepoCard = (repo) => {
  const { name, description, html_url: url, language, stargazers_count: stars, pushed_at: pushedAt } = repo;
  // GitHub 주소가 아닌 링크는 쓰지 않는다.
  const safeUrl = typeof url === 'string' && url.startsWith('https://github.com/') ? url : '#';
  const updated = formatDate(pushedAt);

  return `
    <article class="project-card">
      <h3 class="project-card__name">
        <a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(name)}</a>
      </h3>
      <p class="project-card__desc">${description ? escapeHtml(description) : '설명이 없습니다.'}</p>
      <div class="project-card__meta">
        ${language ? `<span class="project-card__lang">${escapeHtml(language)}</span>` : ''}
        <span>★ ${escapeHtml(stars)}</span>
        ${updated ? `<span>업데이트 ${escapeHtml(updated)}</span>` : ''}
      </div>
    </article>
  `;
};

// ---- 응답 저장(localStorage) ---------------------------------------------------
// 같은 IP에서 시간당 60회 제한을 넘기면 403이 오므로, 받은 목록을 잠시 저장해 두고 재사용한다.
// 저장소가 막혀 있거나 값이 깨져 있어도 페이지가 멈추지 않도록 try/catch로 감싼다.
const readCache = () => {
  try {
    const raw = localStorage.getItem(CONFIG.cacheKey);
    if (!raw) return null;
    const cache = JSON.parse(raw);
    const isValid =
      cache &&
      cache.user === CONFIG.githubUser && // 다른 계정의 저장본은 쓰지 않는다
      Array.isArray(cache.repos) &&
      typeof cache.savedAt === 'number' &&
      cache.savedAt <= Date.now(); // 시계가 어긋나 미래 시각이 적힌 저장본은 쓰지 않는다
    return isValid ? cache : null;
  } catch (error) {
    return null;
  }
};

const writeCache = (repos) => {
  try {
    // 카드에 필요한 값만 저장한다.
    const slim = repos.map(
      ({ name, description, html_url, language, stargazers_count, pushed_at }) => ({
        name,
        description,
        html_url,
        language,
        stargazers_count,
        pushed_at,
      })
    );
    localStorage.setItem(
      CONFIG.cacheKey,
      JSON.stringify({ user: CONFIG.githubUser, savedAt: Date.now(), repos: slim })
    );
  } catch (error) {
    // 저장하지 못해도 화면 표시에는 영향이 없다.
  }
};

const clearCache = () => {
  try {
    localStorage.removeItem(CONFIG.cacheKey);
  } catch (error) {
    // 무시한다.
  }
};

const formatAge = (savedAt) => {
  const minutes = Math.max(1, Math.floor((Date.now() - savedAt) / 60000));
  return minutes < 60 ? `${minutes}분 전` : `${Math.floor(minutes / 60)}시간 전`;
};

const getLanguage = (repo) => repo.language ?? FILTER_OTHER;

// 저장소 언어를 중복 없이 모아 버튼 목록(전체 + 언어별 개수)을 만든다.
const getFilterOptions = (repos) => {
  const counts = new Map();
  repos.forEach((repo) => {
    const lang = getLanguage(repo);
    counts.set(lang, (counts.get(lang) ?? 0) + 1);
  });
  return [{ lang: FILTER_ALL, count: repos.length }, ...[...counts].map(([lang, count]) => ({ lang, count }))];
};

// 상태 → DOM (필터 버튼)
const renderFilter = () => {
  const { status, repos, filter } = projectsState;
  if (status !== 'success') {
    projectsFilter.innerHTML = '';
    return;
  }
  projectsFilter.innerHTML = getFilterOptions(repos)
    .map(
      ({ lang, count }) => `
        <button class="projects__filter-btn" type="button" data-lang="${escapeHtml(lang)}" aria-pressed="${lang === filter}">
          ${escapeHtml(lang)} <span class="projects__filter-count">${count}</span>
        </button>`
    )
    .join('');
};

// 상태 → DOM
const renderProjects = () => {
  const { status, repos, errorDetail, filter, source, savedAt } = projectsState;
  renderFilter();

  if (status === 'loading') {
    projectsList.innerHTML = '';
    projectsStatus.innerHTML = `
      <span class="projects__spinner" aria-hidden="true"></span>
      <p class="projects__message">프로젝트를 불러오는 중...</p>
    `;
    return;
  }

  if (status === 'error') {
    projectsList.innerHTML = '';
    projectsStatus.innerHTML = `
      <p class="projects__message projects__message--error">프로젝트를 불러올 수 없습니다.</p>
      <p class="projects__message">${escapeHtml(errorDetail)}</p>
      <button class="btn btn--secondary projects__retry" type="button">다시 시도</button>
    `;
    return;
  }

  if (status === 'empty') {
    projectsList.innerHTML = '';
    projectsStatus.innerHTML = '<p class="projects__message">표시할 프로젝트가 없습니다.</p>';
    return;
  }

  // success: 저장한 목록을 보여 주는 경우에는 그 사실과 새로 불러오기 버튼을 먼저 알린다.
  if (source === 'network') {
    projectsStatus.innerHTML = '';
  } else {
    const notice =
      source === 'stale'
        ? `최신 목록을 불러오지 못해 ${formatAge(savedAt)}에 저장한 목록을 보여 줍니다.`
        : `${formatAge(savedAt)}에 저장한 목록입니다.`;
    projectsStatus.innerHTML = `
      <p class="projects__message projects__notice">
        ${escapeHtml(notice)}
        <button class="projects__retry projects__linkbtn" type="button">${source === 'stale' ? '다시 시도' : '새로 불러오기'}</button>
      </p>
    `;
  }
  // map으로 저장소 배열을 카드 HTML 배열로 바꿔 한 번에 넣는다.
  const visibleRepos = filter === FILTER_ALL ? repos : repos.filter((repo) => getLanguage(repo) === filter);
  projectsList.innerHTML = visibleRepos.map(createRepoCard).join('');
};

// HTTP 오류 코드별로 사용자에게 보여 줄 안내를 정한다.
const createHttpError = (response) => {
  const error = new Error(`HTTP ${response.status}`);
  if (response.status === 403 || response.status === 429) {
    error.userMessage =
      'GitHub API 요청 한도를 초과했습니다(인증 없이는 시간당 60회). 잠시 후 다시 시도해 주세요.';
  } else if (response.status === 404) {
    error.userMessage = 'GitHub 계정을 찾을 수 없습니다. 계정 이름 설정을 확인해 주세요.';
  } else {
    error.userMessage = `GitHub 서버에서 오류가 발생했습니다(HTTP ${response.status}).`;
  }
  return error;
};

const getErrorDetail = (error) => {
  if (error.userMessage) return error.userMessage;
  if (error.name === 'AbortError') return '응답이 너무 오래 걸려 요청을 중단했습니다.';
  return '네트워크 연결을 확인한 뒤 다시 시도해 주세요.';
};

// 목록을 상태에 넣는다(받아 온 것이든 저장해 둔 것이든 같은 방식으로 처리한다).
const showRepos = (repos, source, savedAt) => {
  projectsState.repos = repos;
  projectsState.source = source;
  projectsState.savedAt = savedAt;
  projectsState.filter = FILTER_ALL; // 목록이 바뀌면 필터를 처음 상태로 되돌린다.
  projectsState.status = repos.length > 0 ? 'success' : 'empty';
};

// force가 true이면 저장한 목록을 건너뛰고 항상 새로 요청한다(새로 불러오기, 다시 시도).
const loadProjects = async ({ force = false } = {}) => {
  if (projectsState.requesting) return; // 요청 중에 재시도 버튼을 연타해도 중복 호출하지 않는다.

  const cache = readCache();
  if (!force && cache && Date.now() - cache.savedAt < CONFIG.cacheTtlMs) {
    showRepos(cache.repos, 'cache', cache.savedAt); // 10분 안에 받은 목록이면 요청하지 않는다.
    renderProjects();
    return;
  }

  projectsState.status = 'loading';
  projectsState.requesting = true;
  renderProjects();

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), CONFIG.apiTimeoutMs);

  try {
    const url = `https://api.github.com/users/${CONFIG.githubUser}/repos?per_page=100`;
    const response = await fetch(url, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    });

    if (!response.ok) throw createHttpError(response);

    const data = await response.json();
    if (!Array.isArray(data)) throw new Error('예상하지 못한 응답 형식');

    // 포크한 저장소는 내가 만든 프로젝트가 아니므로 제외하고, filter는 원본을 바꾸지 않고 새 배열을 돌려준다.
    // 최근에 업데이트한 저장소가 먼저 오도록 정렬한다.
    const repos = data
      .filter((repo) => !repo.fork)
      .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at));

    showRepos(repos, 'network', Date.now());
    if (repos.length > 0) writeCache(repos);
    else clearCache(); // 빈 목록은 저장하지 않는다(저장소를 만들면 바로 보이게).
  } catch (error) {
    if (cache) {
      // 받지 못했지만 이전에 저장한 목록이 있으면 빈 화면 대신 그것을 보여 준다.
      showRepos(cache.repos, 'stale', cache.savedAt);
    } else {
      projectsState.repos = [];
      projectsState.errorDetail = getErrorDetail(error);
      projectsState.status = 'error';
    }
  } finally {
    window.clearTimeout(timeoutId);
    projectsState.requesting = false;
    renderProjects();
  }
};

const initProjects = () => {
  // 재시도 버튼은 화면이 바뀔 때마다 새로 만들어지므로 이벤트 위임으로 처리한다.
  projectsStatus.addEventListener('click', (event) => {
    if (event.target.closest('.projects__retry')) loadProjects({ force: true });
  });
  // 필터 버튼도 다시 그려질 때마다 새로 만들어지므로 이벤트 위임으로 처리한다.
  projectsFilter.addEventListener('click', (event) => {
    const button = event.target.closest('.projects__filter-btn');
    if (!button) return;
    projectsState.filter = button.dataset.lang;
    renderProjects();
  });
  loadProjects();
};

// ---- 타이핑 효과(선택 과제) -----------------------------------------------
// 히어로 소개 문장을 한 글자씩 보여 준다. 글자 수는 정해져 있으므로 setTimeout을 이어서 쓴다.
// - 모션 줄이기 설정이면 효과 없이 원래 문장을 그대로 둔다.
// - 보이는 글자는 aria-hidden으로 가리고, 전체 문장은 화면 밖 텍스트로 한 번에 읽히게 한다.
// - 아직 나오지 않은 글자는 투명하게 두어 줄바꿈 위치와 높이가 변하지 않게 한다.
const initTyping = () => {
  const tagline = document.querySelector('#hero-tagline');
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!tagline || motionQuery.matches) return;

  const fullText = tagline.textContent.trim();
  const chars = Array.from(fullText);

  const makeSpan = (className, text, hidden) => {
    const span = document.createElement('span');
    span.className = className;
    span.textContent = text;
    if (hidden) span.setAttribute('aria-hidden', 'true');
    return span;
  };
  const typed = makeSpan('typing__typed', '', true);
  const rest = makeSpan('typing__rest', fullText, true);
  tagline.replaceChildren(makeSpan('visually-hidden', fullText, false), typed, rest);
  tagline.classList.add('is-typing');

  let count = 0;
  let timerId = 0;

  const render = () => {
    typed.textContent = chars.slice(0, count).join('');
    rest.textContent = chars.slice(count).join('');
    // 마지막 글자까지 나오면 깜박이는 커서 클래스를 뗀다.
    if (count >= chars.length) tagline.classList.remove('is-typing');
  };

  const step = () => {
    count += 1;
    render();
    if (count < chars.length) timerId = window.setTimeout(step, CONFIG.typingIntervalMs);
  };

  // 효과 도중 모션 줄이기가 켜지거나 페이지를 떠나면 타이머를 멈춘다.
  const finishNow = () => {
    window.clearTimeout(timerId);
    count = chars.length;
    render();
  };
  motionQuery.addEventListener('change', (event) => {
    if (event.matches) finishNow();
  });
  window.addEventListener('pagehide', () => window.clearTimeout(timerId), { once: true });

  timerId = window.setTimeout(step, CONFIG.typingStartDelayMs);
};

// ---- 초기화 ---------------------------------------------------------------
const init = () => {
  setTheme(getInitialTheme());
  renderMenu();
  handleScroll(); // 새로고침 후 스크롤 위치가 남아 있어도 상태를 맞춘다.
  initReveal();
  initForm();
  initProjects();
  initTyping();
};

init();

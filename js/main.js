// ==========================================================================
// 포트폴리오 인터랙션 (3단계)
// 흐름: 이벤트 → 상태(state) 변경 → render 함수가 DOM을 갱신
// 기준값은 아래 CONFIG에서만 바꾼다(README에 명시).
// ==========================================================================

const CONFIG = {
  navScrolledY: 60, // 이 값(px) 이상 스크롤하면 내비게이션 배경 변경
  scrollTopY: 300, // 이 값(px) 이상 스크롤하면 맨 위로 버튼 표시
  revealThreshold: 0.2, // 요소가 20% 보이면 스크롤 애니메이션 시작
  desktopMin: 768, // 이 폭(px) 이상이면 햄버거 대신 가로 메뉴
  themeKey: 'portfolio-theme', // localStorage 키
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

// ---- 초기화 ---------------------------------------------------------------
const init = () => {
  setTheme(getInitialTheme());
  renderMenu();
  handleScroll(); // 새로고침 후 스크롤 위치가 남아 있어도 상태를 맞춘다.
  initReveal();
};

init();

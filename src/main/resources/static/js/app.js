/**
 * Main Application Bootstrapper for HemoMatch
 * Orchestrates state, router, UI overlays, and page modules.
 */

document.addEventListener('DOMContentLoaded', () => {
  AppState.init();
  if (window.LedgerMotion) LedgerMotion.init();

  Toast.init();
  Drawer.init();
  CommandPalette.init();
  DemoGuide.init();

  bindHeaderEvents();
  bindKeyboardTabNavigation();

  Router.init();
});

function bindHeaderEvents() {
  const themeToggleBtn = document.getElementById('btnThemeToggle');
  if (themeToggleBtn) {
    updateThemeIcon(AppState.theme);
    themeToggleBtn.addEventListener('click', () => {
      AppState.toggleTheme();
      updateThemeIcon(AppState.theme);
      Toast.info(`Ledger mode: ${AppState.theme === 'dark' ? 'DARK INVERSION' : 'PAPER LIGHT'}`);
    });
  }

  const btnLayerUser = document.getElementById('btnLayerUser');
  const btnLayerMath = document.getElementById('btnLayerMath');

  if (btnLayerUser && btnLayerMath) {
    updateLayerButtons(AppState.layer);

    btnLayerUser.addEventListener('click', () => {
      AppState.setLayer('user');
      updateLayerButtons('user');
      Router.navigate('dashboard');
    });

    btnLayerMath.addEventListener('click', () => {
      AppState.setLayer('math');
      updateLayerButtons('math');
      Router.navigate('math-set-lab');
    });

    AppState.subscribe((event, layer) => {
      if (event === 'layer') {
        updateLayerButtons(layer);
      }
    });
  }

  const headerAddBtn = document.getElementById('btnHeaderAdd');
  if (headerAddBtn) {
    headerAddBtn.addEventListener('click', () => {
      Drawer.open('add-donor');
    });
  }
}

function bindKeyboardTabNavigation() {
  const handleHorizontalTabKeys = (container, itemSelector) => {
    if (!container) return;
    container.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      const items = Array.from(container.querySelectorAll(itemSelector));
      const idx = items.indexOf(document.activeElement);
      if (idx === -1) return;

      e.preventDefault();
      let nextIdx = idx;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % items.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + items.length) % items.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = items.length - 1;

      items[nextIdx].focus();
    });
  };

  handleHorizontalTabKeys(document.querySelector('.layer-switcher'), '.layer-btn');
  handleHorizontalTabKeys(document.getElementById('navMenuUser'), 'a');
  handleHorizontalTabKeys(document.getElementById('navMenuMath'), 'a');
}

function updateThemeIcon(theme) {
  const iconContainer = document.getElementById('themeToggleIcon');
  const btn = document.getElementById('btnThemeToggle');
  if (!iconContainer) return;
  const isDark = theme === 'dark';
  iconContainer.textContent = isDark ? 'PAPER' : 'INVERT';
  if (btn) {
    btn.setAttribute('aria-pressed', String(isDark));
    btn.setAttribute('title', isDark ? 'Switch to Paper Light Mode' : 'Switch to Ink Dark Inversion');
  }
}

function updateLayerButtons(layer) {
  const btnUser = document.getElementById('btnLayerUser');
  const btnMath = document.getElementById('btnLayerMath');
  if (!btnUser || !btnMath) return;

  if (layer === 'math') {
    btnUser.classList.remove('active');
    btnUser.setAttribute('aria-selected', 'false');
    btnMath.classList.add('active');
    btnMath.setAttribute('aria-selected', 'true');
  } else {
    btnUser.classList.add('active');
    btnUser.setAttribute('aria-selected', 'true');
    btnMath.classList.remove('active');
    btnMath.setAttribute('aria-selected', 'false');
  }

  const userNav = document.getElementById('navMenuUser');
  const mathNav = document.getElementById('navMenuMath');
  if (userNav && mathNav) {
    userNav.style.display = layer === 'user' ? 'flex' : 'none';
    mathNav.style.display = layer === 'math' ? 'flex' : 'none';
  }
}

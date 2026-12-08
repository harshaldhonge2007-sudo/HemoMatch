/**
 * Main Application Bootstrapper for HemoMatch
 * Orchestrates MotionRuntime, Three.js BloodCellScene, state, router, and overlays.
 */

document.addEventListener('DOMContentLoaded', () => {
  AppState.init();

  if (window.MotionRuntime) MotionRuntime.init();
  if (window.BloodCellScene) BloodCellScene.init();
  if (window.LandingPage) LandingPage.init();

  Toast.init();
  Drawer.init();
  CommandPalette.init();
  DemoGuide.init();

  bindGlobalHeaderEvents();
  Router.init();
});

function bindGlobalHeaderEvents() {
  const navAddBtn = document.getElementById('btnNavAddDonor');
  if (navAddBtn) {
    navAddBtn.addEventListener('click', () => Drawer.open('add-donor'));
  }

  const navReqBtn = document.getElementById('btnNavRequestBlood');
  if (navReqBtn) {
    navReqBtn.addEventListener('click', () => Drawer.open('add-patient'));
  }

  const navMathBtn = document.getElementById('btnNavToggleLayer');
  if (navMathBtn) {
    navMathBtn.addEventListener('click', () => {
      AppState.toggleLayer();
      updateLayerPill(AppState.layer);
    });
    updateLayerPill(AppState.layer);
    AppState.subscribe((event, layer) => {
      if (event === 'layer') updateLayerPill(layer);
    });
  }

  const navCmdBtn = document.getElementById('btnCmdTrigger');
  if (navCmdBtn) {
    navCmdBtn.addEventListener('click', () => CommandPalette.open());
  }
}

function updateLayerPill(layer) {
  const btn = document.getElementById('btnNavToggleLayer');
  if (!btn) return;
  if (layer === 'math') {
    btn.textContent = 'Operations';
    btn.classList.add('active');
  } else {
    btn.textContent = 'Math Lab [M]';
    btn.classList.remove('active');
  }
}

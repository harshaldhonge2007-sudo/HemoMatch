/**
 * Toast Notification Component
 * Fluid animations, stacked, accessible with ARIA live region.
 */

window.Toast = {
  container: null,

  init() {
    this.container = document.getElementById('toastStackContainer');
    if (!this.container) {
      this.container = document.createElement('div');
      this.container.id = 'toastStackContainer';
      this.container.setAttribute('aria-live', 'polite');
      this.container.style.cssText = `
        position: fixed;
        bottom: 24px;
        right: 24px;
        z-index: 9999;
        display: flex;
        flex-direction: column;
        gap: 8px;
        pointer-events: none;
      `;
      document.body.appendChild(this.container);
    }
  },

  show(message, type = 'info', duration = 4000) {
    if (!this.container) this.init();

    const toast = document.createElement('div');
    toast.className = `toast-item toast-${type}`;
    toast.style.cssText = `
      min-width: 280px;
      max-width: 420px;
      padding: 12px 16px;
      border-radius: var(--radius-md);
      background: var(--bg-surface-elevated);
      color: var(--text-main);
      box-shadow: var(--shadow-lg);
      border: 1px solid var(--border-color);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-size: 0.9rem;
      pointer-events: auto;
      animation: toastSlideIn 0.25s var(--ease-out) forwards;
    `;

    let borderColor = 'var(--color-primary-600)';
    let iconSvg = Icons.info();
    if (type === 'success') {
      borderColor = 'var(--color-success-500)';
      iconSvg = Icons.check();
    } else if (type === 'error') {
      borderColor = 'var(--color-danger-500)';
      iconSvg = Icons.alertTriangle();
    }

    toast.style.borderLeft = `4px solid ${borderColor}`;

    toast.innerHTML = `
      <div style="display: flex; align-items: center; gap: 10px;">
        <span style="color: ${borderColor}; display: flex;">${iconSvg}</span>
        <span style="line-height: 1.4;">${escapeHtml(message)}</span>
      </div>
      <button class="toast-close-btn" style="background: none; border: none; color: var(--text-muted); cursor: pointer; display: flex;" aria-label="Close">
        ${Icons.x()}
      </button>
    `;

    const closeBtn = toast.querySelector('.toast-close-btn');
    closeBtn.onclick = () => this.dismiss(toast);

    this.container.appendChild(toast);

    setTimeout(() => {
      this.dismiss(toast);
    }, duration);
  },

  dismiss(toast) {
    if (!toast || !toast.parentElement) return;
    toast.style.animation = 'toastSlideOut 0.2s var(--ease-out) forwards';
    setTimeout(() => {
      if (toast.parentElement) {
        toast.remove();
      }
    }, 200);
  },

  success(msg) { this.show(msg, 'success'); },
  error(msg) { this.show(msg, 'error', 6000); },
  info(msg) { this.show(msg, 'info'); }
};

function escapeHtml(text) {
  if (!text) return '';
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

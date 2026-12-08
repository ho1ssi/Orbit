(() => {
  const root = document.documentElement;
  root.classList.add('orbit-starting');
  let finished = false, accountReady = false, assetsReady = false;
  const failed = () => {
    if (finished) return;
    const message = document.getElementById('startup-message');
    const retry = document.getElementById('startup-retry');
    if (message) { message.textContent = '연결을 확인하고 다시 시도해 주세요.'; message.hidden = false; }
    if (retry) retry.hidden = false;
  };
  const timer = setTimeout(failed, 15000);
  function reveal() {
    if (finished || !accountReady || !assetsReady) return;
    finished = true;
    clearTimeout(timer);
    root.classList.remove('orbit-starting');
    document.getElementById('startup-screen')?.remove();
    window.dispatchEvent(new Event('resize'));
  }
  window.orbitStartup = {
    finish() { accountReady = true; reveal(); },
    fail: failed
  };
  async function prepareAssets() {
    try {
      const faces = await document.fonts.load('16px Dovemayo');
      if (!faces.length) throw new Error('App font unavailable');
      await document.fonts.ready;
      root.classList.add('orbit-font-ready');
      const logo = document.getElementById('startup-planet');
      if (logo) await logo.decode();
      assetsReady = true;
      reveal();
    } catch { failed(); }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', prepareAssets, { once: true });
  } else prepareAssets();
})();
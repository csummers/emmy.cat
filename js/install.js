// "Add to Home Screen". One tap where the browser lets a page ask, three short steps where it does not (every browser on an iPhone).
const NAMES = { more: 'three dots', dots: 'three dots', bars: 'three lines' };
const I = n => `<svg viewBox="0 0 24 24" ${NAMES[n] ? `role="img" aria-label="${NAMES[n]}"` : 'aria-hidden="true"'}><use href="#i-${n}"/></svg>`;

export function offerInstall({ $, click, show, coarse }) {
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const installed = navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  const inApp = ios ? !/Safari\//.test(ua) : /; wv\)/.test(ua); // a page opened inside another app cannot be added
  let ask = null;
  addEventListener('beforeinstallprompt', e => { if (!coarse) return; e.preventDefault(); ask = e; });
  addEventListener('appinstalled', () => { $('installBtn').hidden = true; if (api.open) api.close(); });
  const steps = inApp ? [`Open <b>emmy.cat</b> in ${ios ? 'Safari' : 'Chrome'} first. This app’s own browser cannot add icons.`]
    : ios ? [`Tap ${I('share')} <b>Share</b>. On newer iPhones it is behind the ${I('more')} button.`, `Scroll down and tap ${I('add')} <b>Add to Home Screen</b>.`, 'Tap <b>Add</b>.']
      : [`Open your browser’s menu, ${I('dots')} or ${I('bars')}.`, 'Tap <b>Install app</b> or <b>Add to Home screen</b>.', 'Say yes.'];
  const api = {
    get open() { return $('install').classList.contains('show'); },
    ready() { $('installBtn').hidden = !(coarse || ios) || !!installed; },
    close() { show('title'); $('installBtn').focus({ preventScroll: true }); },
  };
  click('installBtn', async () => {
    if (ask) { const e = ask; ask = null; e.prompt(); if ((await e.userChoice).outcome === 'accepted') $('installBtn').hidden = true; return; }
    $('installSteps').innerHTML = steps.map(s => `<li><span>${s}</span></li>`).join('');
    $('installNote').textContent = ios && !inApp ? 'The icon keeps its own progress, so her tree tour starts fresh there.' : ''; // iPhones store it apart from Safari
    show('install'); $('installBack').focus({ preventScroll: true });
  });
  click('installBack', () => api.close());
  return api;
}

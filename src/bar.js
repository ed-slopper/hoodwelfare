// iPhone: Safari never gives a game the whole screen. Its bar goes away when the page scrolls, or for good when the game is opened from the Home Screen.
import { phone } from './touch.js';
const forced = new URLSearchParams(location.search).get('touch') === 'iphone'; export const iphone = phone && (forced || /iPhone|iPod/.test(navigator.userAgent) && !document.fullscreenEnabled);
export const inApp = navigator.standalone === true || matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches;
const KEY = 'hw_bar', on = iphone && !inApp, wide = () => innerWidth > innerHeight, barred = () => wide() && Math.min(screen.width, screen.height) - innerHeight >= 24;
if (on) document.documentElement.classList.add('tall'); // the page is longer than the screen, everything you see is pinned over it
let card = null, asked = false; const seen = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } }, mark = () => { try { localStorage.setItem(KEY, '1'); } catch { } };
const close = () => { card?.remove(); card = null; };
export function fullCard() {
  if (card) return; card = document.createElement('div'); card.id = 'bar'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'Full screen');
  const S = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 10H5v11h14V10h-2" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  card.innerHTML = `<div class="sw"><svg viewBox="0 0 40 90" aria-hidden="true"><path d="M20 84V8M6 24L20 8l14 16" fill="none" stroke="currentColor" stroke-width="5"/></svg><b>Swipe up</b><p>Anywhere on this screen. The browser tucks its bar away.</p></div>
  <div class="hs"><b>Or lose the bar for good</b><ol><li>Tap Share ${S} in the browser. On newer iPhones it is behind the three dots.</li><li>Pick Add to Home Screen. Leave Open as Web App on.</li><li>Start the game from its new icon.</li></ol><p>The icon starts with a fresh profile. Bring your level over with Options, Move my profile. To join a friend from there, type the room code.</p></div><button type="button">Not now</button>`;
  for (const n of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click']) card.addEventListener(n, e => e.stopPropagation(), { passive: true });
  card.querySelector('button').addEventListener('click', () => { mark(); close(); }); document.body.append(card);
}
function look() { if (card && !card.dataset.keep && !barred()) return close(); if (!asked && !seen() && barred() && !document.body.classList.contains('playing')) { asked = true; fullCard(); } }
export const showCard = () => { fullCard(); card.dataset.keep = wide() && !barred() ? '1' : ''; };
if (on) { let t; const go = () => { clearTimeout(t); t = setTimeout(look, 350); }; addEventListener('resize', go); addEventListener('orientationchange', go); setTimeout(look, 2500); }

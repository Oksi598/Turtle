// Маршрутизатор: справжні адреси сторінок (History API) без перезавантаження.
import { errorView, loadingView } from './ui.js';

const routes = [];
let fallback = null;
let cleanup = null;
let renderId = 0;

/** Реєструє сторінку. Шаблон: '/r/:slug' — параметри потрапляють у ctx.params. */
export function route(pattern, page, { nav = '' } = {}) {
  if (pattern === '*') { fallback = { page, nav, params: {} }; return; }
  const keys = [];
  const regex = new RegExp('^' + pattern.replace(/\/:([a-zA-Z]+)/g, (_, k) => { keys.push(k); return '/([^/]+)'; }) + '/?$');
  routes.push({ regex, keys, page, nav });
}

export function navigate(url, { replace = false } = {}) {
  history[replace ? 'replaceState' : 'pushState']({}, '', url);
  render('fwd');
}

function match(pathname) {
  for (const r of routes) {
    const m = pathname.match(r.regex);
    if (m) return { ...r, params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) };
  }
  return fallback;
}

export async function render(direction = 'fwd') {
  const id = ++renderId;
  try { cleanup?.(); } catch { /* сторінка вже прибрана */ }
  cleanup = null;

  // Кожна сторінка отримує новий контейнер — обробники подій старої сторінки зникають разом із ним
  const app = document.getElementById('app');
  const root = document.createElement('div');
  app.replaceChildren(root);
  const found = match(location.pathname);
  document.querySelectorAll('[data-nav]').forEach(a =>
    a.dataset.nav === found.nav ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));

  root.innerHTML = loadingView();
  window.scrollTo({ top: 0 });

  try {
    const result = await found.page({
      root,
      params: found.params || {},
      query: new URLSearchParams(location.search),
      isCurrent: () => id === renderId
    });
    if (id !== renderId) { if (typeof result === 'function') result(); return; }
    cleanup = typeof result === 'function' ? result : null;
  } catch (err) {
    if (id === renderId) root.innerHTML = errorView(err);
    console.error(err);
  }

  if (id === renderId) root.classList.add(direction === 'back' ? 'page-enter-back' : 'page-enter-fwd');
}

export function startRouter() {
  // Перехоплюємо кліки по внутрішніх посиланнях — сторінка не перезавантажується
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || a.target || a.hasAttribute('download') || e.defaultPrevented) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname.startsWith('/api')) return;
    e.preventDefault();
    if (url.pathname + url.search !== location.pathname + location.search) navigate(url.pathname + url.search);
  });
  window.addEventListener('popstate', () => render('back'));
  render('fwd');
}

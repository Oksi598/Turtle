// Пошук і фільтри.
import { api } from '../api.js';
import { icon, esc, restaurantCard, emptyState, plural } from '../ui.js';

const FILTERS = [
  ['fast', 'До 30 хв'],
  ['free', 'Безкоштовна доставка'],
  ['top', 'Рейтинг 4.6+'],
  ['group', 'Можна разом']
];

export default async function search({ root, query }) {
  document.title = 'Пошук — Turtle';
  let q = query.get('q') || '';
  const active = new Set(FILTERS.map(([k]) => k).filter(k => query.get(k) === '1'));
  let requestId = 0;
  let debounce;

  root.innerHTML = `<div class="container page stack g5">
    <a class="backlink" href="/">${icon('back')} Усі заклади</a>
    <label class="search" style="max-width:none">${icon('search')}<span class="sr-only">Пошук</span>
      <input id="q" placeholder="Страви, заклади, кухні" autocomplete="off" value="${esc(q)}"></label>
    <div class="chips" role="group" aria-label="Фільтри">
      ${FILTERS.map(([k, label]) => `<button class="chip" type="button" data-filter="${k}" aria-pressed="${active.has(k)}">${label}</button>`).join('')}
    </div>
    <div id="results" aria-live="polite"></div>
  </div>`;

  const input = root.querySelector('#q');
  const results = root.querySelector('#results');
  input.focus();
  input.setSelectionRange(q.length, q.length);

  async function load() {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    active.forEach(k => params.set(k, '1'));
    const qs = params.toString();
    history.replaceState({}, '', '/search' + (qs ? '?' + qs : ''));

    const id = ++requestId;
    const list = await api('/restaurants' + (qs ? '?' + qs.replaceAll('=1', '=true') : ''));
    if (id !== requestId) return;

    results.innerHTML = list.length
      ? `<p class="muted" style="margin-bottom:16px">Знайдено ${list.length} ${plural(list.length, 'заклад', 'заклади', 'закладів')}${q.trim() ? ` за запитом «${esc(q.trim())}»` : ''}</p>
         <div class="grid">${list.map(restaurantCard).join('')}</div>`
      : emptyState({
          iconName: 'search',
          title: 'Нічого не знайшли',
          text: `${q.trim() ? `За запитом «${q.trim()}»` : 'З цими фільтрами'} закладів немає. Спробуйте іншу страву або приберіть фільтри.`,
          action: '<button class="btn btn--primary" type="button" data-reset>Скинути фільтри</button>'
        });
  }

  input.addEventListener('input', () => {
    q = input.value;
    clearTimeout(debounce);
    debounce = setTimeout(load, 250);
  });

  root.addEventListener('click', e => {
    const chip = e.target.closest('[data-filter]');
    if (chip) {
      const k = chip.dataset.filter;
      active.has(k) ? active.delete(k) : active.add(k);
      chip.setAttribute('aria-pressed', String(active.has(k)));
      load();
    }
    if (e.target.closest('[data-reset]')) {
      active.clear();
      q = '';
      input.value = '';
      root.querySelectorAll('[data-filter]').forEach(c => c.setAttribute('aria-pressed', 'false'));
      load();
    }
  });

  await load();
  return () => clearTimeout(debounce);
}

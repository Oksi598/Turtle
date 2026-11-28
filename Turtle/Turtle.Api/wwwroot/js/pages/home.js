// Головна: пошук, категорії, банер групового замовлення, каталог закладів.
import { api } from '../api.js';
import { icon, esc, restaurantCard, emptyState } from '../ui.js';
import { navigate } from '../router.js';

export const CATEGORIES = [
  ['Піца', '🍕'], ['Суші', '🍣'], ['Бургери', '🍔'], ['Шаурма', '🌯'],
  ['Здорова', '🥗'], ['Українська', '🥟'], ['Десерти', '🍰'], ['Напої', '🥤']
];

export default async function home({ root, query }) {
  document.title = 'Turtle — доставка їжі й групові замовлення';
  const category = query.get('category') || '';
  const restaurants = await api('/restaurants' + (category ? `?category=${encodeURIComponent(category)}` : ''));

  root.innerHTML = `<div class="container page stack g6">
    <form class="topbar" role="search" id="searchForm">
      <label class="search">${icon('search')}<span class="sr-only">Пошук</span>
        <input name="q" placeholder="Страви, заклади, кухні" autocomplete="off"></label>
      <button class="btn btn--primary" type="submit">Знайти</button>
    </form>

    <nav class="cats" aria-label="Категорії">
      ${CATEGORIES.map(([name, emoji]) => `<a class="cat" href="${category === name ? '/' : '/?category=' + encodeURIComponent(name)}"
        aria-current="${category === name}"><span class="cat__circle" aria-hidden="true">${emoji}</span>${name}</a>`).join('')}
    </nav>

    ${category ? '' : `<section class="banner">
      <div class="stack g2"><h2>Замовляйте разом — платіть окремо</h2>
        <p>Створіть групове замовлення, і кожен оплатить лише свою частину</p></div>
      <a class="btn btn--secondary" href="/help">Як це працює</a></section>`}

    <section class="stack g5">
      <div class="row between wrap g3"><h3>${category ? esc(category) + ' поруч' : 'Заклади поруч'}</h3>
        ${category ? '<a class="btn btn--text" href="/">Усі заклади</a>' : ''}</div>
      ${restaurants.length
        ? `<div class="grid">${restaurants.map(restaurantCard).join('')}</div>`
        : emptyState({ iconName: 'search', title: 'Поки немає закладів', text: 'У цій категорії ще немає закладів поруч з вами.',
            action: '<a class="btn btn--primary" href="/">Усі заклади</a>' })}
    </section>
  </div>`;

  root.querySelector('#searchForm').addEventListener('submit', e => {
    e.preventDefault();
    const q = new FormData(e.target).get('q').toString().trim();
    navigate('/search' + (q ? '?q=' + encodeURIComponent(q) : ''));
  });
}

import { emptyState } from '../ui.js';

export default async function notFound({ root }) {
  document.title = 'Сторінку не знайдено — Turtle';
  root.innerHTML = `<div class="container page narrow">${emptyState({
    iconName: 'search', title: 'Такої сторінки немає',
    text: 'Можливо, посилання застаріло або в ньому помилка.',
    action: '<a class="btn btn--primary" href="/">На головну</a>' })}</div>`;
}

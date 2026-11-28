// Відстеження замовлення: етапи доставки й карта (оновлюється кожні 3 секунди).
import { api } from '../api.js';
import { icon, esc, money, time, dateTime, participantRow } from '../ui.js';

const TITLES = ['Замовлення прийнято', 'Готуємо ваше замовлення', 'Кур’єр уже в дорозі', 'Смачного!'];
const COURIER = [[18, 76], [32, 64], [60, 42], [82, 24]];

export default async function orderPage({ root, params }) {
  let order = await api(`/orders/${encodeURIComponent(params.id)}`);
  let timer;

  root.innerHTML = `<div class="container page stack g5">
    <a class="backlink" href="/profile">${icon('back')} Мої замовлення</a>
    <div class="stack g2"><h1 id="title"></h1><p class="muted" id="subtitle"></p></div>
    <div class="layout layout--half">
      <div class="map" role="img" aria-label="Карта доставки">
        <svg class="route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="M18 76 C 32 64, 46 56, 60 42 S 78 28, 82 24" stroke="#1E5B23" stroke-width=".8" fill="none" stroke-dasharray="2 2"/>
        </svg>
        <span class="map__pin" id="courier" aria-hidden="true">🛵</span>
        <span class="map__pin map__pin--home" style="left:82%;top:24%" aria-hidden="true">🏠</span>
      </div>
      <section class="card card--pad stack g4" id="details"></section>
    </div>
  </div>`;

  function render() {
    document.title = `${TITLES[order.step]} — Turtle`;
    root.querySelector('#title').textContent = TITLES[order.step];
    root.querySelector('#subtitle').textContent =
      `${order.restaurant.name} · ${order.isGroup ? 'групове замовлення' : 'особисте замовлення'} · ${dateTime(order.createdAt)}`;
    const [x, y] = COURIER[order.step];
    const courier = root.querySelector('#courier');
    courier.style.left = x + '%';
    courier.style.top = y + '%';

    root.querySelector('#details').innerHTML = `<h4>Статус</h4>
      <div class="steps" aria-live="polite">${order.steps.map(s => `<div class="step step--${s.state}">
        <span class="step__dot">${s.state === 'done' ? icon('check', 18, '#fff', 3) : s.state === 'current' ? icon('bike', 18) : ''}</span>
        <span class="stack"><span class="h6">${esc(s.title)}</span><span class="body-s muted">${s.at ? time(s.at) : 'очікуємо'}</span></span></div>`).join('')}</div>

      <div class="stack g2"><span class="h6">Доставка</span>
        <span class="row g2 muted">${icon('pin', 18)} ${esc(order.deliveryAddress)}</span></div>

      <div><span class="h6">Страви</span>
        ${order.items.map(i => `<div class="line"><span class="muted">${esc(i.name)}${i.quantity > 1 ? ' ×' + i.quantity : ''}
          ${i.memberName ? `<span class="caption"> · ${esc(i.memberName)}</span>` : ''}</span><b>${money(i.price * i.quantity)}</b></div>`).join('')}
        <div class="line"><span class="muted">Доставка</span><b>${money(order.deliveryFee)}</b></div>
        <div class="line"><span class="h5">Разом</span><span class="h5">${money(order.total)}</span></div></div>

      ${order.isGroup ? `<span class="h6">Учасники · усі оплатили свою частину</span>${order.members.map(m => participantRow(m)).join('')}` : ''}
      ${order.step === 3 ? `<a class="btn btn--primary btn--block" href="/r/${esc(order.restaurant.slug)}">Замовити ще</a>` : ''}`;
  }

  async function poll() {
    try {
      order = await api(`/orders/${encodeURIComponent(params.id)}`);
      render();
    } catch { /* спробуємо наступного разу */ }
    if (order.step < 3) timer = setTimeout(poll, 3000);
  }

  render();
  if (order.step < 3) timer = setTimeout(poll, 3000);
  return () => clearTimeout(timer);
}

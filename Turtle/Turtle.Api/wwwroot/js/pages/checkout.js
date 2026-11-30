// Оформлення особистого замовлення: адреса, страви, картка, оплата.
import { api } from '../api.js';
import { state, subscribe, defaultAddress, changeCartQuantity, clearCart, cartTotal } from '../store.js';
import { icon, esc, money, emptyState, alertBox, cardOptions, busy, togetherCallout } from '../ui.js';
import { openAddressPicker } from '../address.js';
import { navigate } from '../router.js';

export default async function checkout({ root }) {
  document.title = 'Оформлення замовлення — Turtle';

  if (!state.cart.items.length) {
    root.innerHTML = `<div class="container page narrow">${emptyState({ iconName: 'cart', title: 'Кошик порожній',
      text: 'Оберіть заклад і додайте страви — вони з’являться тут.', action: '<a class="btn btn--primary" href="/">Обрати заклад</a>' })}</div>`;
    return subscribe(() => {});
  }

  const { restaurant: r } = await api(`/restaurants/${encodeURIComponent(state.cart.restaurant.slug)}`);
  let card = state.profile?.cards[0]?.last4 || '4417';
  let error = '';

  function render() {
    if (!state.cart.items.length) { navigate(`/r/${r.slug}`, { replace: true }); return; }
    const address = defaultAddress();
    const itemsTotal = cartTotal();
    const total = itemsTotal + r.deliveryFee;
    const lack = r.minOrder - itemsTotal;

    root.innerHTML = `<div class="container page"><div class="card card--pad-l stack g4 narrow">
      <a class="backlink" href="/r/${esc(r.slug)}">${icon('back')} До меню</a>
      <h2>Оформлення замовлення</h2>
      <p class="muted">${esc(r.name)} · особисте замовлення</p>

      <div class="opt opt--static"><span class="row g3">${icon('pin')}<span class="stack">
        ${address ? `<span class="h6">${esc(address.label)}</span><span class="body-s muted">${esc(address.street)}${address.note ? ' · ' + esc(address.note) : ''}</span>`
                  : `<span class="h6" style="color:var(--warning)">Вкажіть адресу доставки</span><span class="body-s muted">Без неї кур’єр не знайде вас</span>`}
        </span></span><button class="btn btn--text" type="button" data-address>${address ? 'Змінити' : 'Вказати'}</button></div>

      <div>${state.cart.items.map(i => `<div class="line"><span class="muted">${esc(i.name)}</span>
          <span class="row g3"><span class="qty"><button type="button" data-qty="${i.dishId}" data-d="-1" aria-label="Менше">−</button>${i.quantity}
          <button type="button" data-qty="${i.dishId}" data-d="1" aria-label="Більше" ${i.quantity >= 20 ? 'disabled' : ''}>+</button></span>
          <b>${money(i.price * i.quantity)}</b></span></div>`).join('')}
        <div class="line"><span class="muted">Доставка</span><b>${r.deliveryFee ? money(r.deliveryFee) : 'безкоштовно'}</b></div>
        <div class="line"><span class="h5">До оплати</span><span class="h5">${money(total)}</span></div></div>

      ${lack > 0 ? alertBox(`Мінімальне замовлення — ${money(r.minOrder)}. Додайте страв ще на ${money(lack)}.`, 'warning') : ''}

      ${r.allowsGroupOrders ? togetherCallout({
        text: 'Це особисте замовлення — платите ви одні. Перенесіть страви в спільний кошик: друзі додадуть свої, і кожен оплатить лише свою частину.',
        href: `/r/${r.slug}?together=1` }) : ''}

      <fieldset class="stack g3" style="border:0;padding:0;margin:0"><legend class="h6" style="margin-bottom:12px">Картка</legend>
        ${cardOptions(state.profile.cards, card)}</fieldset>

      ${error ? alertBox(error) : ''}
      <button class="btn btn--primary btn--block" type="button" data-pay ${lack > 0 ? 'disabled' : ''}>Оплатити ${money(total)}</button>
      <a class="btn btn--text" href="/r/${esc(r.slug)}" style="align-self:center">Змінити страви</a>
    </div></div>`;
  }

  root.addEventListener('click', e => {
    if (e.target.closest('[data-address]')) openAddressPicker();
    const qty = e.target.closest('[data-qty]');
    if (qty) { error = ''; changeCartQuantity(Number(qty.dataset.qty), Number(qty.dataset.d)); }

    const pay = e.target.closest('[data-pay]');
    if (pay) {
      const address = defaultAddress();
      if (!address) { openAddressPicker(); return; }
      busy(pay, 'Оплачуємо…', async () => {
        try {
          const { id } = await api('/orders', {
            method: 'POST',
            body: {
              restaurantSlug: r.slug,
              items: state.cart.items.map(i => ({ dishId: i.dishId, quantity: i.quantity })),
              addressId: address.id,
              cardLast4: card
            }
          });
          navigate(`/orders/${id}`, { replace: true });
          clearCart();
        } catch (err) {
          error = err.message;
          render();
        }
      });
    }
  });

  root.addEventListener('change', e => {
    if (e.target.name === 'card') { card = e.target.value; error = ''; render(); }
  });

  render();
  return subscribe(render);
}

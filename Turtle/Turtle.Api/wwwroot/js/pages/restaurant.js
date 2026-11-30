// Сторінка закладу: меню з вкладками, особистий кошик і кнопка «Замовити разом».
import { api } from '../api.js';
import { state, subscribe, addToCart, changeCartQuantity, cartIsFromOther, cartTotal } from '../store.js';
import { icon, esc, money, dishCard, restaurantMeta, emptyState, toast, alertBox, togetherCallout } from '../ui.js';
import { openDishModal, confirmModal, openCreateGroup } from '../modals.js';

export default async function restaurantPage({ root, params, query }) {
  const [data, myGroups] = await Promise.all([
    api(`/restaurants/${encodeURIComponent(params.slug)}`),
    api('/profile/groups').catch(() => [])
  ]);
  const r = data.restaurant;
  document.title = `${r.name} — Turtle`;
  const activeGroup = myGroups.find(g => g.status === 'collecting' && g.restaurantName === r.name);
  let tab = 'Популярне';

  root.innerHTML = `<div class="container page stack g5">
    <a class="backlink" href="/">${icon('back')} Усі заклади</a>
    <div class="rhead">
      <div class="stack g2"><h1>${esc(r.name)}</h1>${restaurantMeta(r)}</div>
      ${r.allowsGroupOrders ? `<button class="btn btn--primary" type="button" data-create-group>${icon('users')} Замовити разом</button>` : ''}
    </div>
    ${activeGroup ? `<div class="alert alert--info" style="align-items:center;justify-content:space-between;flex-wrap:wrap">
        <span class="row g2">${icon('users', 20)} У вас уже є групове замовлення «${esc(activeGroup.name)}» у цьому закладі</span>
        <a class="btn btn--text" href="/g/${esc(activeGroup.code)}">Перейти до групи</a></div>` : ''}
    ${r.allowsGroupOrders ? '' : '<p class="body-s muted">Цей заклад приймає лише особисті замовлення.</p>'}
    <div class="layout">
      <div class="stack g5">
        <div class="chips" role="tablist" aria-label="Розділи меню">
          ${data.tabs.map(t => `<button class="chip" type="button" role="tab" data-tab="${esc(t)}" aria-selected="${t === tab}">${esc(t)}</button>`).join('')}
        </div>
        <h3 id="tabTitle">${esc(tab)}</h3>
        <div class="dgrid" id="menu"></div>
      </div>
      <aside class="panel" id="cartPanel" aria-label="Ваш кошик"></aside>
    </div>
  </div>`;

  const menu = root.querySelector('#menu');
  const panel = root.querySelector('#cartPanel');

  function renderMenu() {
    const dishes = tab === 'Популярне' ? data.dishes.filter(d => d.isPopular) : data.dishes.filter(d => d.category === tab);
    const mine = state.cart.restaurant?.slug === r.slug ? state.cart.items : [];
    menu.innerHTML = dishes.map(d => dishCard(d, { count: mine.find(i => i.dishId === d.id)?.quantity || 0 })).join('');
    root.querySelector('#tabTitle').textContent = tab;
  }

  function renderCart() {
    const fromHere = state.cart.restaurant?.slug === r.slug && state.cart.items.length > 0;
    if (!fromHere) {
      const other = state.cart.items.length ? state.cart.restaurant?.name : null;
      panel.innerHTML = `<h4>Ваш кошик</h4>
        ${emptyState({ iconName: 'cart', title: 'Кошик поки порожній',
          text: other ? `Зараз у кошику страви з ${other}. Якщо додати страву звідси, почнеться новий кошик.`
                      : 'Додайте страви з меню або замовте разом із друзями.' })}
        ${r.allowsGroupOrders ? togetherCallout() : ''}`;
      return;
    }

    const itemsTotal = cartTotal();
    const total = itemsTotal + r.deliveryFee;
    const lack = r.minOrder - itemsTotal;
    panel.innerHTML = `<h4>Ваш кошик</h4>
      <div>${state.cart.items.map(i => `<div class="line"><span class="body-s">${esc(i.name)}</span>
        <span class="row g3"><span class="qty"><button type="button" data-qty="${i.dishId}" data-d="-1" aria-label="Менше ${esc(i.name)}">−</button>${i.quantity}
        <button type="button" data-qty="${i.dishId}" data-d="1" aria-label="Більше ${esc(i.name)}" ${i.quantity >= 20 ? 'disabled' : ''}>+</button></span>
        <b class="body-s">${money(i.price * i.quantity)}</b></span></div>`).join('')}
        <div class="line"><span class="muted">Доставка</span><b>${r.deliveryFee ? money(r.deliveryFee) : 'безкоштовно'}</b></div>
        <div class="line"><span class="h5">Разом</span><span class="h5">${money(total)}</span></div></div>
      ${lack > 0 ? alertBox(`Мінімальне замовлення — ${money(r.minOrder)}. Додайте страв ще на ${money(lack)}.`, 'warning') : ''}
      ${r.allowsGroupOrders ? togetherCallout({ text: 'Перенесемо ці страви в спільний кошик — друзі додадуть свої, і кожен оплатить лише свою частину.' }) : ''}
      ${lack > 0 ? `<button class="btn btn--primary btn--block" type="button" disabled>Оформити · ${money(total)}</button>`
                 : `<a class="btn btn--primary btn--block" href="/checkout">Оформити · ${money(total)}</a>`}
`;
  }

  async function add(dish) {
    openDishModal(dish, async quantity => {
      if (cartIsFromOther(r)) {
        const ok = await confirmModal({
          title: 'Почати новий кошик?',
          text: `У кошику вже є страви з ${state.cart.restaurant.name}. Якщо додати страву з ${r.name}, попередній кошик очиститься.`,
          confirmLabel: 'Почати новий'
        });
        if (!ok) return;
      }
      addToCart(r, dish, quantity);
      toast(`${dish.name} — додано в кошик`);
    });
  }

  root.addEventListener('click', e => {
    const tabBtn = e.target.closest('[data-tab]');
    if (tabBtn) {
      tab = tabBtn.dataset.tab;
      root.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', String(b === tabBtn)));
      renderMenu();
    }
    const dishBtn = e.target.closest('[data-dish]');
    if (dishBtn) add(data.dishes.find(d => d.id === Number(dishBtn.dataset.dish)));
    const qtyBtn = e.target.closest('[data-qty]');
    if (qtyBtn) changeCartQuantity(Number(qtyBtn.dataset.qty), Number(qtyBtn.dataset.d));
    if (e.target.closest('[data-create-group]')) {
      if (activeGroup) toast('У вас уже є група в цьому закладі — можна створити ще одну', 'info');
      openCreateGroup(r);
    }
  });

  renderMenu();
  renderCart();
  // Перехід з оформлення «Замовити разом» (ЛР4, проблема 2): одразу відкриваємо вікно групи зі стравами з кошика
  if (query?.get('together') === '1' && r.allowsGroupOrders) {
    history.replaceState({}, '', `/r/${r.slug}`);
    openCreateGroup(r);
  }
  return subscribe(() => { renderMenu(); renderCart(); });
}

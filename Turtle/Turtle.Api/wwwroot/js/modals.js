// Модальні вікна: страва, підтвердження, створення групи, запрошення друзів.
import { api } from './api.js';
import { state, defaultAddress, clearCart, loadProfile } from './store.js';
import { openModal, closeModal, esc, icon, money, time, fieldError, busy, toast, alertBox } from './ui.js';
import { navigate } from './router.js';
import { openAddressPicker } from './address.js';

/** Картка страви з вибором кількості. onAdd(quantity) викликається після «Додати». */
export function openDishModal(dish, onAdd) {
  let quantity = 1;
  openModal(`<div style="height:200px;border-radius:16px;background:var(--secondary-100) url('${esc(dish.imageUrl)}') center/cover"
      role="img" aria-label="${esc(dish.name)}"></div>
    <div class="stack g2"><h3>${esc(dish.name)}</h3><p class="muted">${esc(dish.description)}</p></div>
    <div class="row between"><span class="qty"><button type="button" data-q="-1" aria-label="Менше">−</button>
      <span class="h5" data-qv>1</span><button type="button" data-q="1" aria-label="Більше">+</button></span>
      <span class="h5" data-sum>${money(dish.price)}</span></div>
    <div class="dialog__actions"><button class="btn btn--text" type="button" data-close>Скасувати</button>
      <button class="btn btn--primary" type="button" data-add>Додати · <span data-btn-sum>${money(dish.price)}</span></button></div>`,
  dialog => {
    const update = () => {
      dialog.querySelector('[data-qv]').textContent = quantity;
      dialog.querySelector('[data-sum]').textContent = money(dish.price * quantity);
      dialog.querySelector('[data-btn-sum]').textContent = money(dish.price * quantity);
      dialog.querySelector('[data-q="-1"]').disabled = quantity <= 1;
      dialog.querySelector('[data-q="1"]').disabled = quantity >= 20;
    };
    dialog.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => {
      quantity = Math.min(20, Math.max(1, quantity + Number(b.dataset.q)));
      update();
    }));
    dialog.querySelector('[data-add]').addEventListener('click', () => { closeModal(); onAdd(quantity); });
    update();
  }, { label: dish.name });
}

/** Підтвердження дії. Повертає Promise<boolean>. */
export function confirmModal({ title, text, confirmLabel, danger = false }) {
  return new Promise(resolve => {
    let answered = false;
    openModal(`<h3>${esc(title)}</h3><p class="muted">${esc(text)}</p>
      <div class="dialog__actions"><button class="btn btn--text" type="button" data-no>Скасувати</button>
        <button class="btn ${danger ? 'btn--secondary' : 'btn--primary'}" type="button" data-yes>${esc(confirmLabel)}</button></div>`,
    dialog => {
      const answer = value => { answered = true; closeModal(); resolve(value); };
      dialog.querySelector('[data-no]').addEventListener('click', () => answer(false));
      dialog.querySelector('[data-yes]').addEventListener('click', () => answer(true));
      dialog.querySelector('[data-close]').addEventListener('click', () => { if (!answered) resolve(false); });
    }, { label: title });
  });
}

const DEADLINES = [30, 60, 90, 120];

/** Створення групового замовлення. draft зберігає введене, якщо користувач відходив змінити адресу. */
export function openCreateGroup(restaurant, draft = {}) {
  const needName = !state.profile?.name;
  const cartItems = state.cart.restaurant?.slug === restaurant.slug ? state.cart.items : [];
  const address = defaultAddress();
  const deadline = draft.deadline || 30;
  const deadlineLabel = m => `${m >= 60 ? (m / 60).toString().replace('.', ',') + ' год' : m + ' хв'} · до ${time(Date.now() + m * 60000)}`;

  openModal(`<h3>Замовити разом</h3>
    <p class="muted">Ви — організатор. Друзі додадуть свої страви за посиланням, і кожен оплатить лише свою частину.</p>
    <div class="field"><label for="cg-name">Назва групи</label>
      <input id="cg-name" class="input" maxlength="60" placeholder="Наприклад, Піца в п’ятницю" aria-describedby="cg-name-err" value="${esc(draft.name || '')}">
      <span id="cg-name-err" class="err" hidden></span></div>
    ${needName ? `<div class="field"><label for="cg-me">Ваше ім’я</label>
      <input id="cg-me" class="input" maxlength="40" placeholder="Наприклад, Оксана" autocomplete="given-name" aria-describedby="cg-me-err" value="${esc(draft.me || '')}">
      <span id="cg-me-err" class="err" hidden></span></div>` : ''}
    <fieldset class="stack g2" style="border:0;padding:0;margin:0"><legend class="field__label" style="margin-bottom:8px">Час збору замовлень</legend>
      <div class="chips">${DEADLINES.map(m => `<button type="button" class="chip" data-min="${m}" aria-pressed="${m === deadline}">${deadlineLabel(m)}</button>`).join('')}</div></fieldset>
    <div class="field"><span class="field__label">Адреса доставки</span>
      <div class="opt opt--static"><span class="row g3">${icon('pin')}<span class="stack">
        ${address ? `<span class="h6">${esc(address.label)}</span><span class="body-s muted">${esc(address.street)}${address.note ? ' · ' + esc(address.note) : ''}</span>`
                  : `<span class="h6" style="color:var(--warning)">Адресу не вказано</span><span class="body-s muted">Її побачать усі учасники групи</span>`}
      </span></span><button class="btn btn--text" type="button" data-address>${address ? 'Змінити' : 'Вказати'}</button></div>
      <span id="cg-addr-err" class="err" hidden></span></div>
    ${cartItems.length ? alertBox(`Страви з вашого кошика (${cartItems.reduce((s, i) => s + i.quantity, 0)}) одразу потраплять у спільний кошик`, 'info') : ''}
    <label class="check"><input type="checkbox" id="cg-split" ${draft.split === false ? '' : 'checked'}> Поділити доставку порівну</label>
    <label class="toggle"><input type="checkbox" id="cg-remind" ${draft.remind === false ? '' : 'checked'}><span>Автоматично нагадувати учасникам про оплату</span></label>
    <div class="dialog__actions"><button class="btn btn--text" type="button" data-close>Скасувати</button>
      <button class="btn btn--primary" type="button" data-create>Створити групу</button></div>`,
  dialog => {
    const $ = s => dialog.querySelector(s);
    const chips = dialog.querySelectorAll('[data-min]');
    chips.forEach(c => c.addEventListener('click', () => chips.forEach(x => x.setAttribute('aria-pressed', String(x === c)))));

    const collect = () => ({
      name: $('#cg-name').value,
      me: $('#cg-me')?.value,
      deadline: Number(dialog.querySelector('[data-min][aria-pressed=true]').dataset.min),
      split: $('#cg-split').checked,
      remind: $('#cg-remind').checked
    });

    $('[data-address]').addEventListener('click', () => {
      const saved = collect();
      openAddressPicker({ onDone: () => openCreateGroup(restaurant, saved), onCancel: () => openCreateGroup(restaurant, saved) });
    });

    const create = $('[data-create]');
    create.addEventListener('click', () => {
      const d = collect();
      if (d.name.trim().length < 2) return fieldError($('#cg-name'), 'Дайте групі назву, щоб друзі зрозуміли, куди їх запрошують');
      if (needName && d.me.trim().length < 2) return fieldError($('#cg-me'), 'Введіть ім’я, щоб друзі вас впізнали');
      if (!defaultAddress()) {
        const err = $('#cg-addr-err');
        err.hidden = false;
        err.innerHTML = `${icon('alert', 16)}<span>Вкажіть адресу доставки — її побачать усі учасники</span>`;
        return;
      }

      busy(create, 'Створюємо…', async () => {
        try {
          const { code } = await api('/groups', {
            method: 'POST',
            body: {
              restaurantSlug: restaurant.slug,
              name: d.name.trim(),
              deadlineMinutes: d.deadline,
              splitDeliveryEqually: d.split,
              autoRemind: d.remind,
              displayName: needName ? d.me.trim() : null,
              items: cartItems.map(i => ({ dishId: i.dishId, quantity: i.quantity }))
            }
          });
          const moved = cartItems.reduce((sum, i) => sum + i.quantity, 0);
          if (cartItems.length) clearCart();
          if (needName) await loadProfile();
          closeModal();
          navigate(`/g/${code}?invite=1`);
          // ЛР4, проблема 2: явно кажемо, що страви не треба додавати заново
          if (moved) toast(`Страви з вашого кошика (${moved}) уже в спільному кошику — додавати їх заново не потрібно`, 'info');
        } catch (err) {
          fieldError($('#cg-name'), err.message);
        }
      });
    });
  }, { label: 'Замовити разом' });
}

/** Посилання-запрошення для друзів. */
export function openInvite(group) {
  const url = `${location.origin}/g/${group.code}`;
  openModal(`<h3>Запросіть друзів</h3>
    <p class="muted">Надішліть посилання в чат компанії. Кожен додасть свої страви й оплатить лише свою частину.</p>
    <div class="row g3 wrap"><span class="linkbox">${icon('link')}<span data-url>${esc(url)}</span></span>
      <button class="btn btn--secondary" type="button" data-copy>Копіювати</button></div>
    <p class="row g2 body-s muted">${icon('clock', 16)} Збір замовлень до ${time(group.deadline)}</p>
    <div class="dialog__actions"><button class="btn btn--text" type="button" data-close>Пізніше</button>
      <button class="btn btn--primary" type="button" data-close>Готово</button></div>`,
  dialog => {
    const copyBtn = dialog.querySelector('[data-copy]');
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        // Запасний варіант для браузерів без доступу до буфера обміну
        const ta = document.createElement('textarea');
        ta.value = url; document.body.appendChild(ta); ta.select();
        document.execCommand('copy'); ta.remove();
      }
      copyBtn.textContent = 'Скопійовано';
      toast('Посилання скопійовано');
      setTimeout(() => { if (copyBtn.isConnected) copyBtn.textContent = 'Копіювати'; }, 1500);
    });
  }, { label: 'Запросіть друзів' });
}

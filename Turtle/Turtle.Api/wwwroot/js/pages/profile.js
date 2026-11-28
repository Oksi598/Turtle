// Профіль: особисті дані, адреси, картки, історія замовлень.
import { api } from '../api.js';
import { state, loadProfile, setProfile, subscribe } from '../store.js';
import { icon, esc, money, dateTime, emptyState, alertBox, busy, fieldError, toast } from '../ui.js';
import { openNewAddress } from '../address.js';
import { confirmModal } from '../modals.js';

export default async function profilePage({ root }) {
  document.title = 'Профіль — Turtle';
  const [, orders] = await Promise.all([loadProfile(), api('/profile/orders')]);
  let formError = '';

  function render() {
    const p = state.profile;
    root.innerHTML = `<div class="container page stack g5">
      <h1>Профіль</h1>
      <div class="layout">
        <div class="stack g5">
          <section class="card card--pad stack g4" aria-labelledby="personal">
            <div class="row g4"><span class="avatar avatar--xl">${esc(p.name ? p.name[0].toUpperCase() : '?')}</span>
              <div class="stack g1"><span class="h5" id="personal">${esc(p.name || 'Гість')}</span>
                <span class="muted">${p.phone || p.email ? esc([p.phone, p.email].filter(Boolean).join(' · '))
                  : p.name ? 'Додайте телефон, щоб кур’єр міг зв’язатися з вами' : 'Додайте ім’я, щоб друзі впізнавали вас у групі'}</span></div></div>
            <form class="stack g4" id="profileForm" novalidate>
              <div class="form-grid">
                <div class="field"><label for="pf-name">Ім’я</label>
                  <input id="pf-name" class="input" maxlength="40" value="${esc(p.name)}" placeholder="Наприклад, Оксана" autocomplete="name" aria-describedby="pf-name-err">
                  <span id="pf-name-err" class="err" hidden></span></div>
                <div class="field"><label for="pf-phone">Телефон</label>
                  <input id="pf-phone" class="input" type="tel" value="${esc(p.phone)}" placeholder="+380 67 123 45 67" autocomplete="tel" aria-describedby="pf-phone-err">
                  <span id="pf-phone-err" class="err" hidden></span></div>
                <div class="field"><label for="pf-email">Email</label>
                  <input id="pf-email" class="input" type="email" value="${esc(p.email)}" placeholder="name@gmail.com" autocomplete="email" aria-describedby="pf-email-err">
                  <span id="pf-email-err" class="err" hidden></span></div>
              </div>
              ${formError ? alertBox(formError) : ''}
              <button class="btn btn--primary" type="submit" style="align-self:flex-start">Зберегти зміни</button>
            </form>
          </section>

          <section class="card card--pad stack g3">
            <div class="row between"><h4>Адреси доставки</h4><button class="btn btn--text" type="button" data-add-address>${icon('plus', 18)} Додати</button></div>
            ${p.addresses.length ? `<div>${p.addresses.map(a => `<div class="pitem">
                <span class="row g3" style="align-items:flex-start">${icon('pin')}<span class="stack g1">
                  <span class="h6">${esc(a.label)} ${a.isDefault ? '<span class="badge badge--paid">основна</span>' : ''}</span>
                  <span class="body-s muted">${esc(a.street)}${a.note ? ' · ' + esc(a.note) : ''}</span></span></span>
                <span class="row g2">${a.isDefault ? '' : `<button class="btn btn--text" type="button" data-default="${a.id}">Зробити основною</button>`}
                  <button class="btn btn--text btn--danger" type="button" data-delete="${a.id}" aria-label="Видалити адресу ${esc(a.label)}">Видалити</button></span>
              </div>`).join('')}</div>`
              : emptyState({ iconName: 'pin', title: 'Адрес поки немає', text: 'Додайте адресу — без неї кур’єр не знайде вас.' })}
          </section>

          <section class="card card--pad stack g3">
            <h4>Способи оплати</h4>
            <div>${p.cards.map((c, i) => `<div class="pitem"><span class="row g3">${icon('card')} ${esc(c.brand)} •••• ${esc(c.last4)}</span>
              ${i === 0 ? '<span class="badge badge--paid">основна</span>' : `<span class="body-s muted">${esc(c.label)}</span>`}</div>`).join('')}</div>
            <p class="body-s muted">Це демонстраційні картки: справжні гроші не списуються. Картка •••• 0002 завжди повертає відмову — щоб показати помилку оплати.</p>
          </section>
        </div>

        <aside class="panel">
          <h4>Історія замовлень</h4>
          ${orders.length ? `<div>${orders.map(o => `<div class="pitem"><a class="stack g1" href="/orders/${o.id}">
              <span class="h6">${esc(o.restaurantName)}</span>
              <span class="body-s muted">${dateTime(o.createdAt)} · ${o.isGroup ? `групове · ${o.membersCount} учасн.` : 'особисте'}</span>
              <span class="caption muted">${esc(o.statusText)}</span></a>
              <span class="stack" style="align-items:flex-end"><b>${money(o.total)}</b>${o.isGroup ? '<span class="caption muted">ваша частина</span>' : ''}</span></div>`).join('')}</div>`
            : emptyState({ iconName: 'receipt', title: 'Замовлень ще немає', text: 'Тут з’являться ваші особисті й групові замовлення.' })}
          <a class="btn btn--secondary btn--block" href="/groups">${icon('users')} Мої групи</a>
          <button class="btn btn--text btn--danger" type="button" data-logout style="align-self:center">${icon('logout', 18)} Вийти з профілю</button>
        </aside>
      </div>
    </div>`;
  }

  root.addEventListener('submit', e => {
    if (e.target.id !== 'profileForm') return;
    e.preventDefault();
    const name = root.querySelector('#pf-name');
    const phone = root.querySelector('#pf-phone');
    const email = root.querySelector('#pf-email');
    if (name.value.trim().length < 2) return fieldError(name, 'Ім’я має містити від 2 до 40 символів');
    if (phone.value.trim() && !/^\+?[0-9\s()\-]{10,18}$/.test(phone.value.trim())) return fieldError(phone, 'Перевірте номер телефону, наприклад +380 67 123 45 67');
    if (email.value.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.value.trim())) return fieldError(email, 'Перевірте email, наприклад name@gmail.com');

    busy(e.target.querySelector('[type=submit]'), 'Зберігаємо…', async () => {
      try {
        setProfile(await api('/profile', { method: 'PUT', body: { name: name.value, phone: phone.value, email: email.value } }));
        formError = '';
        toast('Зміни збережено');
      } catch (err) {
        formError = err.message;
        render();
      }
    });
  });

  root.addEventListener('click', async e => {
    if (e.target.closest('[data-add-address]')) openNewAddress();

    const def = e.target.closest('[data-default]');
    if (def) busy(def, '', async () => {
      try { setProfile(await api(`/profile/addresses/${def.dataset.default}/default`, { method: 'PUT' })); toast('Основну адресу змінено'); }
      catch (err) { toast(err.message, 'error'); }
    });

    const del = e.target.closest('[data-delete]');
    if (del) busy(del, '', async () => {
      try { setProfile(await api(`/profile/addresses/${del.dataset.delete}`, { method: 'DELETE' })); toast('Адресу видалено', 'info'); }
      catch (err) { toast(err.message, 'error'); }
    });

    if (e.target.closest('[data-logout]')) {
      const ok = await confirmModal({
        title: 'Вийти з профілю?',
        text: 'На цьому пристрої почнеться новий профіль. Адреси й історія залишаться в старому профілі.',
        confirmLabel: 'Вийти', danger: true
      });
      if (!ok) return;
      try { localStorage.removeItem('turtle.token'); localStorage.removeItem('turtle.cart'); } catch { /* приватний режим */ }
      location.href = '/';
    }
  });

  render();
  // Не перемальовуємо форму, поки людина вводить дані, — лише після змін адрес чи збереження
  return subscribe(() => { if (!root.contains(document.activeElement) || document.activeElement.tagName !== 'INPUT') render(); });
}

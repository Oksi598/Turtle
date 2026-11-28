// Оплата своєї частини в груповому замовленні.
import { api } from '../api.js';
import { state } from '../store.js';
import { icon, esc, money, alertBox, cardOptions, busy, participantRow } from '../ui.js';
import { navigate } from '../router.js';

export default async function groupPay({ root, params }) {
  const code = params.code.toUpperCase();
  let group = await api(`/groups/${encodeURIComponent(code)}`);
  let card = state.profile?.cards[0]?.last4 || '4417';
  let error = '';
  document.title = `Оплата частини — група «${group.name}» — Turtle`;

  const me = () => group.members.find(m => m.isMe);
  if (!me()) { navigate(`/g/${code}`, { replace: true }); return; }

  function render() {
    const my = me();

    if (my.status === 'paid') {
      root.innerHTML = `<div class="container page"><div class="card card--pad-l stack g4 narrow" style="text-align:center;align-items:center">
        <span class="success-mark">${icon('check', 36, '#fff', 3)}</span>
        <h2>Ви оплатили свою частину</h2>
        <p class="muted">Списано ${money(my.total)}. Замовлення оформить ${group.isOrganizer ? 'ви, щойно' : 'організатор, щойно'} всі оплатять —
          оплатили ${group.paidCount} з ${group.payersCount}.</p>
        <div class="stack g3" style="width:100%;text-align:left">${group.members.map(m => participantRow(m)).join('')}</div>
        <a class="btn btn--primary btn--block" href="/g/${code}">До спільного кошика</a>
      </div></div>`;
      return;
    }

    const closed = group.isDeadlinePassed || group.status === 'placed';
    root.innerHTML = `<div class="container page"><div class="card card--pad-l stack g4 narrow">
      <a class="backlink" href="/g/${code}">${icon('back')} До спільного кошика</a>
      <h2>Ваша частина</h2>
      <p class="muted">${esc(group.restaurant.name)} · група «${esc(group.name)}»</p>
      <div>${my.items.map(i => `<div class="line"><span class="muted">${esc(i.name)}${i.quantity > 1 ? ' ×' + i.quantity : ''}</span><b>${money(i.price * i.quantity)}</b></div>`).join('')}
        <div class="line"><span class="muted">Частка доставки ${group.splitDeliveryEqually ? '(ділиться порівну)' : '(пропорційно до замовлення)'}</span><b>${money(my.deliveryShare)}</b></div>
        <div class="line"><span class="h5">До оплати</span><span class="h5">${money(my.total)}</span></div></div>
      ${closed ? alertBox('Збір замовлень завершено — оплатити вже не можна.', 'warning')
        : my.itemsTotal === 0 ? alertBox('Спочатку додайте хоча б одну страву.', 'warning')
        : `<fieldset class="stack g3" style="border:0;padding:0;margin:0"><legend class="h6" style="margin-bottom:12px">Картка</legend>
            ${cardOptions(state.profile.cards, card)}</fieldset>
          ${error ? alertBox(error) : ''}
          <button class="btn btn--primary btn--block" type="button" data-pay>Оплатити ${money(my.total)}</button>`}
      <a class="btn btn--text" href="/g/${code}" style="align-self:center">Змінити страви</a>
    </div></div>`;
  }

  root.addEventListener('change', e => {
    if (e.target.name === 'card') { card = e.target.value; error = ''; render(); }
  });

  root.addEventListener('click', e => {
    const pay = e.target.closest('[data-pay]');
    if (!pay) return;
    busy(pay, 'Оплачуємо…', async () => {
      try {
        group = await api(`/groups/${code}/pay`, { method: 'POST', body: { cardLast4: card } });
      } catch (err) {
        error = err.message;
        try { group = await api(`/groups/${code}`); } catch { /* показуємо стару суму */ }
      }
      render();
    });
  });

  render();

  // Коли організатор оформить замовлення, екран оновиться сам
  const onNotification = async () => {
    try { group = await api(`/groups/${code}`); if (!root.querySelector('[data-busy=true]')) render(); } catch { /* наступного разу */ }
  };
  window.addEventListener('turtle:notification', onNotification);
  return () => window.removeEventListener('turtle:notification', onNotification);
}

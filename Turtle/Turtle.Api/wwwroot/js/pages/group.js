// Групове замовлення: приєднання за посиланням, спільний кошик, статуси оплат, дії організатора.
import { api } from '../api.js';
import { state, loadProfile } from '../store.js';
import {
  icon, esc, money, time, timeLeft, dishCard, participantRow, emptyState, alertBox,
  toast, busy, fieldError
} from '../ui.js';
import { openInvite, confirmModal, openDishModal } from '../modals.js';
import { navigate } from '../router.js';

const POLL_MS = 3000;

export default async function groupPage({ root, params, query }) {
  const code = params.code.toUpperCase();
  let group = await api(`/groups/${encodeURIComponent(code)}`);
  const menu = await api(`/restaurants/${encodeURIComponent(group.restaurant.slug)}`);
  let tab = 'Популярне';
  let timer = null;
  let inFlight = false;
  let lastJson = JSON.stringify(group);
  let lastAdded = null; // ЛР4, проблема 3: підсвітка щойно доданої страви

  const me = () => group.members.find(m => m.isMe);
  const closed = () => group.isDeadlinePassed || group.status === 'placed';
  const locked = () => closed() || me()?.status === 'paid';

  // ---------- Екран приєднання (для тих, хто відкрив посилання вперше) ----------
  function renderJoin() {
    document.title = `Запрошення в групу «${group.name}» — Turtle`;
    const cannotJoin = group.status === 'placed'
      ? alertBox('Організатор уже оформив це замовлення. Попросіть створити нову групу.', 'info')
      : group.isDeadlinePassed ? alertBox('Збір замовлень у цій групі вже завершено. Попросіть організатора створити нову групу.', 'warning') : '';

    root.innerHTML = `<div class="container page"><div class="card card--pad-l stack g4 narrow">
      <span class="badge badge--org" style="align-self:flex-start">організатор · ${esc(group.organizerName)}</span>
      <h3>${esc(group.organizerName)} запрошує вас до групового замовлення</h3>
      <p class="muted">«${esc(group.name)}» · ${esc(group.restaurant.name)}</p>
      <div class="opt opt--static"><span class="row g3">${icon('pin')}<span class="stack">
        <span class="body-s muted">Доставка на адресу</span><span class="h6">${esc(group.deliveryAddress)}</span></span></span></div>
      <p class="row g2 body-s muted">${icon('clock', 16)} Збір замовлень до ${time(group.deadline)}${group.isDeadlinePassed ? '' : ' · ' + timeLeft(group.deadline)} · уже ${group.members.length} учасн.</p>
      ${cannotJoin || `
        <div class="field"><label for="jname">Ваше ім’я</label>
          <input id="jname" class="input" maxlength="40" placeholder="Наприклад, Андрій" autocomplete="given-name"
            aria-describedby="jerr" value="${esc(state.profile?.name || '')}">
          <span id="jerr" class="err" hidden></span></div>
        <button class="btn btn--primary btn--block" type="button" data-join>Приєднатися</button>
        <p class="body-s muted" style="text-align:center">Реєстрація не потрібна. Ви оплатите лише свої страви та частку доставки.</p>`}
      ${cannotJoin ? '<a class="btn btn--secondary" href="/">До закладів</a>' : ''}
    </div></div>`;
  }

  async function join(button) {
    const input = root.querySelector('#jname');
    const name = input.value.trim();
    if (!name) return fieldError(input, 'Введіть ім’я, щоб друзі вас впізнали');
    if (name.length < 2) return fieldError(input, 'Ім’я має містити щонайменше 2 символи');
    await busy(button, 'Приєднуємо…', async () => {
      try {
        group = await api(`/groups/${code}/join`, { method: 'POST', body: { displayName: name } });
        await loadProfile();
        toast(`Ви в групі «${group.name}». Додайте свої страви`);
        renderMember();
      } catch (err) {
        fieldError(input, err.message);
      }
    });
  }

  // ---------- Екран учасника: меню + спільний кошик ----------
  function renderMember() {
    document.title = `Група «${group.name}» — Turtle`;
    root.innerHTML = `<div class="container page stack g5">
      <a class="backlink" href="/r/${esc(group.restaurant.slug)}">${icon('back')} ${esc(group.restaurant.name)}</a>
      <div class="group-banner">
        <div class="stack g2"><h1>${esc(group.name)}</h1><p class="row g4 wrap muted" id="groupMeta"></p></div>
        ${group.isOrganizer ? `<button class="btn btn--secondary" type="button" data-invite>${icon('link')} Запросити друзів</button>` : ''}
      </div>
      <div id="statusBanner"></div>
      <div class="layout">
        <div class="stack g5">
          <div class="chips" role="tablist" aria-label="Розділи меню">
            ${menu.tabs.map(t => `<button class="chip" type="button" role="tab" data-tab="${esc(t)}" aria-selected="${t === tab}">${esc(t)}</button>`).join('')}
          </div>
          <h3 id="tabTitle">${esc(tab)}</h3>
          <div class="dgrid" id="menu"></div>
        </div>
        <aside class="panel" id="groupPanel" aria-label="Спільний кошик"></aside>
      </div>
    </div>`;
    renderDynamic();
  }

  function renderDynamic() {
    if (!me()) return renderJoin();
    renderMeta();
    renderBanner();
    renderMenu();
    renderPanel();
  }

  function renderMeta() {
    const soon = !group.isDeadlinePassed && new Date(group.deadline) - Date.now() < 15 * 60000;
    root.querySelector('#groupMeta').innerHTML = `
      <span class="deadline ${group.isDeadlinePassed ? 'deadline--passed' : soon ? 'deadline--soon' : ''}">${icon('clock', 18)}
        ${group.isDeadlinePassed ? `Збір завершено о ${time(group.deadline)}` : `Збір до ${time(group.deadline)} · ${timeLeft(group.deadline)}`}</span>
      <span class="row g2">${icon('pin', 18)} ${esc(group.deliveryAddress)}</span>
      <span class="row g2">${icon('users', 18)} організатор — ${esc(group.organizerName)}</span>`;
    const box = root.querySelector('#panelTimer');
    if (box) box.outerHTML = countdown();
  }

  // ЛР4, проблема 4: помітний відлік часу до кінця збору в панелі спільного кошика
  function countdown() {
    if (group.status === 'placed') return '<div id="panelTimer" hidden></div>';
    const soon = !group.isDeadlinePassed && new Date(group.deadline) - Date.now() < 15 * 60000;
    const cls = group.isDeadlinePassed ? 'countdown--passed' : soon ? 'countdown--soon' : '';
    const text = group.isDeadlinePassed
      ? `Збір завершено о ${time(group.deadline)}`
      : `До кінця збору: ${timeLeft(group.deadline).replace('залишилось ', '')} · до ${time(group.deadline)}`;
    return `<div class="countdown ${cls}" id="panelTimer" role="timer" aria-live="off">${icon('clock', 18)} ${text}</div>`;
  }

  function renderBanner() {
    const box = root.querySelector('#statusBanner');
    const my = me();
    if (group.status === 'placed') {
      box.innerHTML = my.status === 'paid'
        ? `<div class="alert alert--info" style="align-items:center;justify-content:space-between;flex-wrap:wrap">
            <span class="row g2">${icon('check', 20)} Замовлення передано в заклад</span>
            ${group.orderId ? `<a class="btn btn--primary btn--m" href="/orders/${group.orderId}">Відстежити замовлення</a>` : ''}</div>`
        : alertBox('Замовлення оформлено без вас: ви не встигли оплатити свою частину.', 'warning');
    } else if (group.isDeadlinePassed) {
      box.innerHTML = alertBox(group.isOrganizer
        ? 'Збір завершено. Оформіть замовлення — до закладу підуть страви тих, хто оплатив.'
        : 'Збір замовлень завершено — змінювати кошик і платити вже не можна.', 'warning');
    } else {
      box.innerHTML = '';
    }
  }

  function renderMenu() {
    const dishes = tab === 'Популярне' ? menu.dishes.filter(d => d.isPopular) : menu.dishes.filter(d => d.category === tab);
    const mine = me()?.items || [];
    root.querySelector('#menu').innerHTML = dishes
      .map(d => dishCard(d, { count: mine.find(i => i.dishId === d.id)?.quantity || 0, disabled: locked() })).join('');
    root.querySelector('#tabTitle').textContent = tab;
  }

  function renderPanel() {
    const my = me();
    const isLocked = locked();
    const canPay = !closed() && my.status !== 'paid';

    const myItems = my.items.length
      ? `<div>${my.items.map(i => `<div class="line ${i.dishId === lastAdded ? 'line--new' : ''}"><span class="body-s">${esc(i.name)}</span>
          <span class="row g3"><span class="qty">
            <button type="button" data-set="${i.dishId}" data-q="${i.quantity - 1}" aria-label="Менше ${esc(i.name)}" ${isLocked ? 'disabled' : ''}>−</button>${i.quantity}
            <button type="button" data-set="${i.dishId}" data-q="${i.quantity + 1}" aria-label="Більше ${esc(i.name)}" ${isLocked || i.quantity >= 20 ? 'disabled' : ''}>+</button></span>
          <b class="body-s">${money(i.price * i.quantity)}</b></span></div>`).join('')}</div>`
      : `<div class="empty" style="padding:24px 16px">${''}<span class="empty__icon">${icon('cart', 28)}</span>
          <span class="h6">Ваш кошик поки порожній</span>
          <p class="body-s muted">${closed() ? 'Збір завершено.' : 'Додайте страви з меню — друзі побачать їх у спільному кошику.'}</p></div>`;

    let actions = '';
    if (my.status === 'paid') {
      actions = `<div class="row g2 body-s" style="color:var(--success)">${icon('check', 18)} Ви оплатили свою частину · ${money(my.total)}</div>`;
    } else if (canPay) {
      actions = my.itemsTotal > 0
        ? `<a class="btn btn--primary btn--block" href="/g/${code}/pay">Оплатити свою частину · ${money(my.total)}</a>`
        : `<button class="btn btn--primary btn--block" type="button" disabled>Оплатити свою частину</button>
           <p class="body-s muted" style="text-align:center">Спочатку додайте хоча б одну страву</p>`;
    }

    let organizer = '';
    if (group.isOrganizer && group.status !== 'placed') {
      organizer = `<hr style="border:0;border-top:1px solid var(--neutral-300);margin:8px 0">
        <span class="h6">Керування групою</span>
        ${group.isDeadlinePassed ? '' : `<label class="toggle"><input type="checkbox" data-autoremind ${group.autoRemind ? 'checked' : ''}>
          <span class="body-s">Нагадувати про оплату автоматично</span></label>
          <p class="body-s muted">Система нагадає тим, хто не оплатив, за 15 хв до кінця збору.</p>
          <button class="btn btn--secondary btn--block" type="button" data-remind>Нагадати зараз</button>`}
        <button class="btn ${group.canPlace ? 'btn--primary' : 'btn--secondary'} btn--block" type="button" data-place ${group.canPlace ? '' : 'disabled'}>Оформити замовлення</button>
        <p class="body-s muted" style="text-align:center">${esc(group.placeHint)}</p>`;
    }

    const leave = !group.isOrganizer && my.status !== 'paid' && !closed()
      ? `<button class="btn btn--text btn--danger" type="button" data-leave style="align-self:center">Вийти з групи</button>` : '';

    root.querySelector('#groupPanel').innerHTML = `
      <div class="row between g3"><h4>Спільний кошик</h4><span class="body-s muted">оплатили ${group.paidCount} з ${group.payersCount}</span></div>
      ${countdown()}
      ${group.members.map(m => participantRow(m)).join('')}
      <span class="h6" style="margin-top:8px">Ваші страви</span>
      ${myItems}
      <div>
        <div class="line"><span class="muted">Ваша частка доставки${group.splitDeliveryEqually ? ' (порівну)' : ' (пропорційно)'}</span><b>${money(my.deliveryShare)}</b></div>
        <div class="line"><span class="muted">Разом на компанію</span><b>${money(group.total)}</b></div>
      </div>
      ${actions}${organizer}${leave}`;
  }

  // ---------- Дії ----------

  async function setQuantity(dishId, quantity, button, successText) {
    await busy(button, '', async () => {
      try {
        group = await api(`/groups/${code}/cart`, { method: 'PUT', body: { dishId, quantity } });
        lastJson = JSON.stringify(group);
        lastAdded = successText ? dishId : null;
        renderDynamic();
        if (successText) {
          toast(successText);
          flashPanel();
        }
      } catch (err) {
        toast(err.message, 'error');
        await refresh();
      }
    });
  }

  // ЛР4, проблема 3: панель коротко підсвічується, щоб було видно, куди потрапила страва
  function flashPanel() {
    const panel = root.querySelector('#groupPanel');
    if (!panel) return;
    panel.classList.remove('panel--flash');
    void panel.offsetWidth; // перезапуск анімації
    panel.classList.add('panel--flash');
    if (panel.getBoundingClientRect().top > window.innerHeight) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => { lastAdded = null; }, 1500);
  }

  async function refresh() {
    if (inFlight) return;
    inFlight = true;
    try {
      const fresh = await api(`/groups/${code}`);
      const json = JSON.stringify(fresh);
      group = fresh;
      // На екрані приєднання не перемальовуємо — інакше зітреться введене ім’я
      if (!me()) return;
      if (json !== lastJson) { lastJson = json; if (root.querySelector('#groupPanel')) renderDynamic(); }
      else if (root.querySelector('#groupMeta')) renderMeta();
    } catch { /* мережа — наступна спроба за 3 с */ }
    finally { inFlight = false; }
  }

  root.addEventListener('click', async e => {
    const t = e.target;
    if (t.closest('[data-join]')) return join(t.closest('[data-join]'));
    if (t.closest('[data-invite]')) return openInvite(group);

    const tabBtn = t.closest('[data-tab]');
    if (tabBtn) {
      tab = tabBtn.dataset.tab;
      root.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', String(b === tabBtn)));
      return renderMenu();
    }

    const dishBtn = t.closest('[data-dish]');
    if (dishBtn) {
      const dish = menu.dishes.find(d => d.id === Number(dishBtn.dataset.dish));
      // ЛР4, проблема 3: як і на сторінці закладу — вікно з кількістю, а не мовчазне додавання одним кліком
      return openDishModal(dish, quantity => {
        const current = me().items.find(i => i.dishId === dish.id)?.quantity || 0;
        setQuantity(dish.id, Math.min(20, current + quantity), dishBtn,
          `${dish.name}${quantity > 1 ? ' ×' + quantity : ''} — додано до ваших страв у спільному кошику`);
      });
    }

    const setBtn = t.closest('[data-set]');
    if (setBtn) return setQuantity(Number(setBtn.dataset.set), Number(setBtn.dataset.q), setBtn);

    const remind = t.closest('[data-remind]');
    if (remind) {
      return busy(remind, 'Надсилаємо…', async () => {
        try {
          const before = group.members.filter(m => m.status !== 'paid' && !m.isOrganizer && m.itemsTotal > 0).map(m => m.name);
          group = await api(`/groups/${code}/remind`, { method: 'POST' });
          lastJson = JSON.stringify(group);
          toast(`Нагадали про оплату: ${before.join(', ')}`, 'info');
          renderDynamic();
        } catch (err) { toast(err.message, 'error'); }
      });
    }

    const place = t.closest('[data-place]');
    if (place) {
      return busy(place, 'Оформлюємо…', async () => {
        try {
          const { id } = await api(`/groups/${code}/place`, { method: 'POST' });
          toast('Замовлення передано в заклад');
          navigate(`/orders/${id}`);
        } catch (err) { toast(err.message, 'error'); await refresh(); }
      });
    }

    if (t.closest('[data-leave]')) {
      const ok = await confirmModal({
        title: 'Вийти з групи?',
        text: 'Ваші страви приберуться зі спільного кошика. Повернутися можна за тим самим посиланням, поки триває збір.',
        confirmLabel: 'Вийти', danger: true
      });
      if (!ok) return;
      try {
        await api(`/groups/${code}/leave`, { method: 'POST' });
        toast(`Ви вийшли з групи «${group.name}»`, 'info');
        navigate('/');
      } catch (err) { toast(err.message, 'error'); }
    }
  });

  root.addEventListener('change', async e => {
    if (!e.target.matches('[data-autoremind]')) return;
    try {
      group = await api(`/groups/${code}/auto-remind`, { method: 'PUT', body: { enabled: e.target.checked } });
      lastJson = JSON.stringify(group);
      toast(group.autoRemind ? 'Автоматичні нагадування увімкнено' : 'Автоматичні нагадування вимкнено', 'info');
    } catch (err) { toast(err.message, 'error'); e.target.checked = !e.target.checked; }
  });

  root.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.id === 'jname') join(root.querySelector('[data-join]'));
  });

  // ---------- Старт ----------
  if (me()) {
    renderMember();
    if (query.get('invite') === '1' && group.isOrganizer) {
      history.replaceState({}, '', `/g/${code}`);
      openInvite(group);
    }
  } else {
    renderJoin();
  }

  timer = setInterval(() => { if (!document.hidden) refresh(); }, POLL_MS);
  const onNotification = () => refresh();
  window.addEventListener('turtle:notification', onNotification);

  return () => {
    clearInterval(timer);
    window.removeEventListener('turtle:notification', onNotification);
  };
}

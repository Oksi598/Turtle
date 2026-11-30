// UI-компоненти дизайн-системи Turtle: іконки, кнопки, картки, бейджі, toast, модальні вікна.
import { navigate } from './router.js';

// ---------- Іконки (24 px, лінійні, заокруглені — як компоненти icon/… у Figma) ----------
const ICONS = {
  cart: '<circle cx="6" cy="19" r="2"/><circle cx="17" cy="19" r="2"/><path d="M17 17h-11v-14h-2"/><path d="M6 5l14 1l-1 7h-13"/>',
  bell: '<path d="M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6"/><path d="M9 17v1a3 3 0 0 0 6 0v-1"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="M21 21l-6 -6"/>',
  pin: '<circle cx="12" cy="11" r="3"/><path d="M17.657 16.657l-4.243 4.243a2 2 0 0 1 -2.827 0l-4.244 -4.243a8 8 0 1 1 11.314 0z"/>',
  star: '<path d="M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
  bike: '<circle cx="5" cy="18" r="3"/><circle cx="19" cy="18" r="3"/><path d="M12 19l0 -4l-3 -3l5 -4l2 3l3 0"/><circle cx="17" cy="5" r="1"/>',
  link: '<path d="M9 15l6 -6"/><path d="M11 6l.463 -.536a5 5 0 0 1 7.071 7.072l-.534 .464"/><path d="M13 18l-.397 .534a5.068 5.068 0 0 1 -7.127 0a4.972 4.972 0 0 1 0 -7.071l.524 -.463"/>',
  check: '<path d="M5 12l5 5l10 -10"/>',
  users: '<circle cx="9" cy="7" r="4"/><path d="M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/><path d="M21 21v-2a4 4 0 0 0 -3 -3.85"/>',
  back: '<path d="M15 6l-6 6l6 6"/>',
  alert: '<path d="M12 9v4"/><path d="M12 16v.01"/><path d="M10.24 3.957l-8.422 14.06a1.989 1.989 0 0 0 1.7 2.983h16.845a1.989 1.989 0 0 0 1.7 -2.983l-8.423 -14.06a1.989 1.989 0 0 0 -3.4 0z"/>',
  x: '<path d="M18 6l-12 12"/><path d="M6 6l12 12"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8v-2a2 2 0 0 0 -2 -2h-8a2 2 0 0 0 -2 2v8a2 2 0 0 0 2 2h2"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18"/><path d="M7 15h2"/>',
  receipt: '<path d="M5 21v-16a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v16l-3 -2l-2 2l-2 -2l-2 2l-2 -2l-3 2"/><path d="M9 7h6"/><path d="M9 11h6"/>',
  logout: '<path d="M14 8v-2a2 2 0 0 0 -2 -2h-7a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2 -2v-2"/><path d="M9 12h12l-3 -3"/><path d="M18 15l3 -3"/>'
};

export function icon(name, size = 20, color = 'currentColor', width = 2) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

/** Підставляє іконки в елементи з атрибутом data-icon (у статичному HTML шапки). */
export function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon, 22); });
}

// ---------- Форматування ----------

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export const money = n => `${n} ₴`;

export function time(iso) {
  return new Date(iso).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
}

export function dateTime(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' }) + ', ' + time(iso);
}

/** «залишилось 25 хв» / «залишилось 1 год 10 хв» */
export function timeLeft(iso) {
  const minutes = Math.max(0, Math.ceil((new Date(iso) - Date.now()) / 60000));
  if (minutes >= 60) return `залишилось ${Math.floor(minutes / 60)} год ${minutes % 60} хв`;
  return `залишилось ${minutes} хв`;
}

export function plural(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

// ---------- Toast (сповіщення внизу екрана) ----------

export function toast(text, kind = 'success', { link, action } = {}) {
  const box = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = 'toast';
  const iconName = { success: 'check', info: 'bell', warning: 'bell', error: 'alert' }[kind] || 'check';
  el.innerHTML = `<span class="toast__icon toast__icon--${kind}">${icon(iconName, 14, '#fff', 3)}</span>
    <span>${esc(text)}</span><button type="button">${link ? esc(action || 'Відкрити') : 'Сховати'}</button>`;
  const close = () => { el.classList.add('toast--out'); setTimeout(() => el.remove(), 200); };
  el.querySelector('button').addEventListener('click', () => { close(); if (link) navigate(link); });
  box.appendChild(el);
  while (box.children.length > 3) box.firstElementChild.remove();
  setTimeout(close, 4500);
}

// ---------- Модальне вікно ----------

let lastFocus = null;

/** Відкриває модальне вікно. onMount(dialogEl, close) прив’язує обробники. */
export function openModal(html, onMount, { label = 'Діалог' } = {}) {
  closeModal();
  lastFocus = document.activeElement;
  const root = document.getElementById('modalRoot');
  root.innerHTML = `<div class="overlay" data-overlay><div class="dialog" role="dialog" aria-modal="true" aria-label="${esc(label)}">
    <button class="iconbtn dialog__close" type="button" data-close aria-label="Закрити">${icon('x')}</button>${html}</div></div>`;
  const overlay = root.firstElementChild;
  const dialog = overlay.firstElementChild;
  overlay.addEventListener('mousedown', e => { if (e.target === overlay) closeModal(); });
  dialog.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeModal));
  onMount?.(dialog, closeModal);
  (dialog.querySelector('input:not([type=radio]):not([type=checkbox]), .btn--primary') || dialog).focus();
  return closeModal;
}

export function closeModal() {
  const root = document.getElementById('modalRoot');
  if (!root.firstChild) return;
  root.innerHTML = '';
  lastFocus?.focus?.();
}

document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

// ---------- Кнопки й поля ----------

/** Показує спінер на кнопці, поки виконується дія, і блокує повторне натискання. */
export async function busy(button, label, action) {
  if (button.dataset.busy === 'true') return;
  const original = button.innerHTML;
  button.dataset.busy = 'true';
  button.disabled = true;
  button.innerHTML = `<span class="spin"></span> ${esc(label)}`;
  try {
    return await action();
  } finally {
    if (button.isConnected) {
      button.dataset.busy = 'false';
      button.disabled = false;
      button.innerHTML = original;
    }
  }
}

/** Помилка під полем: червона рамка, текст, легке струшування. */
export function fieldError(input, message) {
  const err = document.getElementById(input.getAttribute('aria-describedby'));
  input.setAttribute('aria-invalid', 'true');
  if (err) { err.hidden = false; err.innerHTML = `${icon('alert', 16)}<span>${esc(message)}</span>`; }
  input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake');
  input.focus();
}

// Помилка зникає, щойно користувач почав виправляти поле
document.addEventListener('input', e => {
  const input = e.target;
  if (input.getAttribute?.('aria-invalid') !== 'true') return;
  input.removeAttribute('aria-invalid');
  const err = document.getElementById(input.getAttribute('aria-describedby'));
  if (err) err.hidden = true;
});

export function alertBox(message, kind = 'error') {
  const role = kind === 'error' ? 'alert' : 'status';
  return `<div class="alert alert--${kind}" role="${role}">${icon(kind === 'info' ? 'check' : 'alert', 20)}<span>${esc(message)}</span></div>`;
}

// ---------- Компоненти ----------

/**
 * Помітна пропозиція створити групове замовлення (ЛР4, проблема 1).
 * Кнопка має data-create-group — сторінка сама відкриває вікно «Замовити разом».
 */
export function togetherCallout({ text = 'Кожен обере собі страви й оплатить лише свою частину.', href = '' } = {}) {
  const button = href
    ? `<a class="btn btn--secondary btn--block" href="${esc(href)}">${icon('users', 18)} Замовити разом</a>`
    : `<button class="btn btn--secondary btn--block" type="button" data-create-group>${icon('users', 18)} Замовити разом</button>`;
  return `<div class="together"><span class="together__head">${icon('users', 20)} Замовляєте на компанію?</span>
    <p class="together__text">${esc(text)}</p>${button}</div>`;
}

export function badge(status) {
  const map = { paid: ['paid', 'оплачено'], waiting: ['waiting', 'очікує'], unpaid: ['unpaid', 'не оплатив'] };
  const [cls, text] = map[status] || ['waiting', status];
  return `<span class="badge badge--${cls}">${text}</span>`;
}

export function restaurantCard(r) {
  return `<a class="rcard" href="/r/${esc(r.slug)}">
    <div class="rcard__cover" style="background-image:url('${esc(r.imageUrl)}')">${r.allowsGroupOrders ? '<span class="rcard__tag">Можна разом</span>' : ''}</div>
    <div class="rcard__body"><span class="h5">${esc(r.name)}</span>
      <span class="meta"><span>${icon('star', 16)}<b>${r.rating.toFixed(1)}</b></span><span>${icon('clock', 16)}${esc(r.deliveryTime)}</span>
      <span>${icon('bike', 16)}${r.deliveryFee ? money(r.deliveryFee) : 'Безкоштовно'}</span></span></div></a>`;
}

export function restaurantMeta(r) {
  return `<p class="meta" style="font-size:16px;line-height:24px"><span>${icon('star', 18)}<b>${r.rating.toFixed(1)}</b></span>
    <span>${icon('clock', 18)}${esc(r.deliveryTime)}</span>
    <span>${icon('bike', 18)}доставка ${r.deliveryFee ? money(r.deliveryFee) : 'безкоштовна'}</span>
    <span>мінімальне замовлення ${money(r.minOrder)}</span></p>`;
}

export function dishCard(d, { count = 0, disabled = false } = {}) {
  return `<article class="dish">
    <div class="dish__photo" style="background-image:url('${esc(d.imageUrl)}')" role="img" aria-label="${esc(d.name)}"></div>
    <div class="dish__body"><span class="h5">${esc(d.name)}</span><span class="body-s muted">${esc(d.description)}</span>
      <div class="dish__foot"><span class="row g2"><span class="h5">${money(d.price)}</span>${count ? `<span class="dish__count">×${count}</span>` : ''}</span>
      <button class="btn btn--primary btn--m" type="button" data-dish="${d.id}" ${disabled ? 'disabled' : ''}>+ Додати</button></div></div></article>`;
}

export function participantRow(m, { showDish = true } = {}) {
  const dishes = m.items.length
    ? m.items.map(i => i.name.replace(/^Піца /, '') + (i.quantity > 1 ? ' ×' + i.quantity : '')).join(', ')
    : 'ще обирає';
  return `<div class="prow ${m.isMe ? 'prow--me' : ''}">
    <span class="prow__who"><span class="avatar avatar--sm">${esc(m.name[0]?.toUpperCase() || '?')}</span>
      <span class="prow__text"><span class="h6 ellipsis">${esc(m.name)}${m.isMe ? ' (ви)' : ''}</span>
      ${showDish ? `<span class="body-s muted ellipsis">${m.isOrganizer ? 'організатор · ' : ''}${esc(dishes)}</span>` : ''}</span></span>
    <span class="prow__sum"><span class="h5">${m.total ? money(m.total) : '—'}</span>${badge(m.status)}</span></div>`;
}

export function emptyState({ iconName = 'cart', title, text, action = '' }) {
  return `<div class="empty"><span class="empty__icon">${icon(iconName, 32)}</span><h4>${esc(title)}</h4>
    ${text ? `<p class="muted">${esc(text)}</p>` : ''}${action}</div>`;
}

export function cardOptions(cards, selected) {
  return cards.map(c => `<label class="opt"><span class="row g3"><input type="radio" name="card" value="${esc(c.last4)}" ${c.last4 === selected ? 'checked' : ''}>
    ${icon('card', 20)} ${esc(c.brand)} •••• ${esc(c.last4)}</span><span class="body-s muted">${esc(c.label)}</span></label>`).join('');
}

export function errorView(err) {
  return `<div class="container page">${emptyState({ iconName: 'alert', title: 'Не вдалося завантажити сторінку', text: err.message,
    action: '<a class="btn btn--primary" href="/">На головну</a>' })}</div>`;
}

export function loadingView() {
  return `<div class="container page stack g5" aria-busy="true"><div class="skeleton" style="height:56px;width:50%"></div>
    <div class="grid">${'<div class="skeleton" style="height:240px"></div>'.repeat(4)}</div></div>`;
}

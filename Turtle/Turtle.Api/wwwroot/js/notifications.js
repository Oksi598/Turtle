// Сповіщення: опитування сервера, toast для нових подій і панель під дзвіночком.
import { api } from './api.js';
import { toast, esc, dateTime, emptyState } from './ui.js';

const POLL_MS = 4000;
let lastId = 0;

export async function initNotifications() {
  const bell = document.getElementById('bellBtn');
  const panel = document.getElementById('notifPanel');

  try {
    const data = await api('/notifications');
    lastId = Math.max(0, ...data.items.map(n => n.id));
    setUnread(data.unreadCount);
  } catch { /* сервер недоступний — спробуємо пізніше */ }

  setInterval(poll, POLL_MS);

  bell.addEventListener('click', async e => {
    e.stopPropagation();
    if (!panel.hidden) return closePanel();
    await openPanel();
  });
  document.addEventListener('click', e => { if (!panel.hidden && !panel.contains(e.target)) closePanel(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closePanel(); });
  window.addEventListener('popstate', closePanel);
  panel.addEventListener('click', e => { if (e.target.closest('a')) closePanel(); });
}

async function poll() {
  if (document.hidden) return;
  try {
    const data = await api(`/notifications?afterId=${lastId}`);
    for (const n of data.items) {
      lastId = Math.max(lastId, n.id);
      // Якщо користувач уже на сторінці, про яку сповіщення, кнопка «Відкрити» не потрібна
      const here = n.link && n.link === location.pathname;
      toast(n.text, n.kind === 'warning' ? 'warning' : n.kind === 'success' ? 'success' : 'info',
        n.link && !here ? { link: n.link, action: 'Відкрити' } : {});
      window.dispatchEvent(new CustomEvent('turtle:notification', { detail: n }));
    }
    setUnread(data.unreadCount);
  } catch { /* тимчасова помилка мережі */ }
}

function setUnread(count) {
  const dot = document.getElementById('bellDot');
  dot.hidden = count === 0;
  dot.textContent = count > 9 ? '9+' : count;
  document.getElementById('bellBtn').setAttribute('aria-label', count ? `Сповіщення: ${count} нових` : 'Сповіщення');
}

async function openPanel() {
  const panel = document.getElementById('notifPanel');
  const bell = document.getElementById('bellBtn');
  panel.className = 'notif-panel';
  panel.hidden = false;
  bell.setAttribute('aria-expanded', 'true');
  panel.innerHTML = '<div class="skeleton" style="height:120px"></div>';

  try {
    const data = await api('/notifications');
    panel.innerHTML = `<h4>Сповіщення</h4>` + (data.items.length
      ? data.items.map(n => `<a class="notif" href="${esc(n.link || location.pathname)}">
          <span class="notif__dot ${n.isRead ? 'notif__dot--read' : ''}"></span>
          <span class="stack g1"><span class="body-s">${esc(n.text)}</span><span class="caption muted">${dateTime(n.createdAt)}</span></span></a>`).join('')
      : emptyState({ iconName: 'bell', title: 'Поки тихо', text: 'Тут з’являтимуться оплати друзів, нагадування й статус замовлень.' }));
    if (data.unreadCount) {
      await api('/notifications/read', { method: 'POST' });
      setUnread(0);
    }
  } catch (err) {
    panel.innerHTML = `<p class="body-s" style="padding:12px">${esc(err.message)}</p>`;
  }
}

function closePanel() {
  const panel = document.getElementById('notifPanel');
  if (panel.hidden) return;
  panel.hidden = true;
  document.getElementById('bellBtn').setAttribute('aria-expanded', 'false');
}

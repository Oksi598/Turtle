// Мої групи: активні та завершені групові замовлення.
import { api } from '../api.js';
import { esc, time, dateTime, emptyState } from '../ui.js';

const STATUS = {
  collecting: ['waiting', 'Збираємо'],
  closed: ['closed', 'Збір завершено'],
  placed: ['paid', 'Оформлено']
};

export default async function groupsPage({ root }) {
  document.title = 'Мої групи — Turtle';
  const groups = await api('/profile/groups');

  root.innerHTML = `<div class="container page stack g5">
    <h1>Мої групи</h1>
    ${groups.length ? `<div class="glist">${groups.map(g => {
      const [cls, label] = STATUS[g.status];
      return `<a class="gcard" href="/g/${esc(g.code)}">
        <span class="gcard__img" style="background-image:url('${esc(g.restaurantImage)}')"></span>
        <span class="stack g1" style="min-width:0;flex:1">
          <span class="row between g2"><span class="h6 ellipsis">${esc(g.name)}</span><span class="badge badge--${cls}">${label}</span></span>
          <span class="body-s muted ellipsis">${esc(g.restaurantName)} · ${g.membersCount} учасн.</span>
          <span class="caption muted">${g.status === 'collecting' ? `збір до ${time(g.deadline)}` : dateTime(g.deadline)} ·
            ${g.isOrganizer ? 'ви організатор' : 'ви учасник'}${g.iPaid ? ' · ви оплатили' : ''}</span>
        </span></a>`;
    }).join('')}</div>`
    : emptyState({ iconName: 'users', title: 'Груп поки немає',
        text: 'Створіть групове замовлення в будь-якому закладі з позначкою «Можна разом» або відкрийте посилання від друга.',
        action: '<a class="btn btn--primary" href="/search?group=1">Заклади, де можна разом</a>' })}
  </div>`;
}

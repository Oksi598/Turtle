// Шапка сайту: адреса доставки, лічильник кошика, аватар профілю.
import { state, subscribe, defaultAddress, cartCount } from './store.js';
import { hydrateIcons, icon, esc } from './ui.js';
import { openAddressPicker } from './address.js';

export function initHeader() {
  hydrateIcons(document.querySelector('.header'));
  document.getElementById('addressPill').addEventListener('click', () => openAddressPicker());
  subscribe(update);
  update();
}

function update() {
  const pill = document.getElementById('addressPill');
  const address = defaultAddress();
  pill.classList.toggle('pill-address--empty', !address);
  pill.innerHTML = `${icon('pin', 18)}<span class="pill-address__text">${address ? esc(address.street) : 'Вкажіть адресу'}</span>`;
  pill.setAttribute('aria-label', address ? `Адреса доставки: ${address.street}. Змінити` : 'Вказати адресу доставки');

  const count = cartCount();
  const dot = document.getElementById('cartDot');
  dot.hidden = count === 0;
  dot.textContent = count;

  const avatar = document.getElementById('avatarLink');
  const name = state.profile?.name || '';
  avatar.textContent = name ? name[0].toUpperCase() : '?';
  avatar.setAttribute('aria-label', name ? `Профіль: ${name}` : 'Профіль');
}

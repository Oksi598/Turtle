// Спільний стан фронтенду: профіль користувача й особистий кошик (зберігається в браузері).
import { api } from './api.js';

const CART_KEY = 'turtle.cart';
const listeners = new Set();

export const state = {
  profile: null,
  cart: readCart()
};

/** Підписка на зміни стану. Повертає функцію відписки. */
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function emit() { listeners.forEach(fn => fn(state)); }

export async function loadProfile() {
  state.profile = await api('/profile');
  emit();
  return state.profile;
}

export function setProfile(profile) {
  state.profile = profile;
  emit();
}

export function defaultAddress() {
  return state.profile?.addresses.find(a => a.isDefault) || null;
}

// ---------- Особистий кошик ----------

function readCart() {
  try {
    const raw = JSON.parse(localStorage.getItem(CART_KEY) || 'null');
    if (raw && raw.restaurant && Array.isArray(raw.items)) return raw;
  } catch { /* пошкоджені дані — починаємо з порожнього */ }
  return { restaurant: null, items: [] };
}

function saveCart() {
  try { localStorage.setItem(CART_KEY, JSON.stringify(state.cart)); } catch { /* приватний режим */ }
  emit();
}

export function cartCount() {
  return state.cart.items.reduce((sum, i) => sum + i.quantity, 0);
}

export function cartTotal() {
  return state.cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
}

/** Чи кошик належить іншому закладу (тоді перед додаванням треба спитати). */
export function cartIsFromOther(restaurant) {
  return state.cart.items.length > 0 && state.cart.restaurant?.slug !== restaurant.slug;
}

export function addToCart(restaurant, dish, quantity) {
  if (cartIsFromOther(restaurant)) state.cart = { restaurant: null, items: [] };
  state.cart.restaurant = { slug: restaurant.slug, name: restaurant.name, deliveryFee: restaurant.deliveryFee, minOrder: restaurant.minOrder };
  const existing = state.cart.items.find(i => i.dishId === dish.id);
  if (existing) existing.quantity = Math.min(20, existing.quantity + quantity);
  else state.cart.items.push({ dishId: dish.id, name: dish.name, price: dish.price, imageUrl: dish.imageUrl, quantity });
  saveCart();
}

export function changeCartQuantity(dishId, delta) {
  const item = state.cart.items.find(i => i.dishId === dishId);
  if (!item) return;
  item.quantity = Math.min(20, item.quantity + delta);
  if (item.quantity <= 0) state.cart.items = state.cart.items.filter(i => i !== item);
  if (state.cart.items.length === 0) state.cart.restaurant = null;
  saveCart();
}

export function clearCart() {
  state.cart = { restaurant: null, items: [] };
  saveCart();
}

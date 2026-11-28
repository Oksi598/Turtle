// Модальні вікна вибору й додавання адреси доставки.
import { api } from './api.js';
import { state, setProfile, loadProfile, defaultAddress } from './store.js';
import { openModal, closeModal, esc, icon, fieldError, busy, toast } from './ui.js';

const LABELS = ['Дім', 'Робота', 'Друзі', 'Інше'];

/**
 * Вибір адреси зі збережених. onDone — після вибору, onCancel — якщо користувач передумав
 * (наприклад, щоб повернутися до попереднього вікна).
 */
export function openAddressPicker({ onDone, onCancel } = {}) {
  const addresses = state.profile?.addresses || [];
  if (addresses.length === 0) return openNewAddress({ onDone, onCancel });

  openModal(`<h3>Адреса доставки</h3>
    <fieldset class="stack g3" style="border:0;padding:0;margin:0"><legend class="sr-only">Збережені адреси</legend>
      ${addresses.map(a => `<label class="opt"><span class="row g3" style="align-items:flex-start">
        <input type="radio" name="addr" value="${a.id}" ${a.isDefault ? 'checked' : ''}>
        <span class="stack"><span class="h6">${esc(a.label)}</span><span class="body-s muted">${esc(a.street)}${a.note ? ' · ' + esc(a.note) : ''}</span></span>
      </span></label>`).join('')}
    </fieldset>
    <button class="btn btn--text" type="button" data-new style="align-self:flex-start">${icon('plus', 18)} Додати нову адресу</button>
    <div class="dialog__actions"><button class="btn btn--text" type="button" data-cancel>Скасувати</button>
      <button class="btn btn--primary" type="button" data-save>Доставляти сюди</button></div>`,
  dialog => {
    dialog.querySelector('[data-cancel]').addEventListener('click', () => onCancel ? onCancel() : closeModal());
    dialog.querySelector('[data-new]').addEventListener('click', () =>
      openNewAddress({ onDone, onCancel: () => openAddressPicker({ onDone, onCancel }), backLabel: 'Назад' }));

    dialog.querySelector('[data-save]').addEventListener('click', e => {
      const id = Number(dialog.querySelector('input[name=addr]:checked').value);
      if (id === defaultAddress()?.id) { closeModal(); onDone?.(); return; }
      busy(e.currentTarget, 'Зберігаємо…', async () => {
        try {
          setProfile(await api(`/profile/addresses/${id}/default`, { method: 'PUT' }));
          closeModal();
          toast(`Адресу доставки змінено: ${defaultAddress().street}`);
          onDone?.();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }, { label: 'Адреса доставки' });
}

/** Нова адреса з перевіркою: обов’язкові вулиця й номер будинку. */
export function openNewAddress({ onDone, onCancel, backLabel = 'Скасувати' } = {}) {
  const firstAddress = (state.profile?.addresses || []).length === 0;

  openModal(`<h3>Нова адреса</h3>
    <div class="field"><label for="na-street">Вулиця і будинок</label>
      <input id="na-street" class="input" placeholder="Наприклад, вул. Франка, 5" autocomplete="street-address" aria-describedby="na-err">
      <span id="na-err" class="err" hidden></span></div>
    <div class="field"><label for="na-note">Квартира, поверх, коментар кур’єру</label>
      <input id="na-note" class="input" placeholder="Необов’язково" maxlength="120"></div>
    <fieldset class="stack g2" style="border:0;padding:0;margin:0"><legend class="field__label" style="margin-bottom:8px">Назва</legend>
      <div class="chips">${LABELS.map((l, i) => `<button type="button" class="chip" data-label="${l}" aria-pressed="${i === 0}">${l}</button>`).join('')}</div></fieldset>
    ${firstAddress ? '' : `<label class="check"><input type="checkbox" id="na-default" checked> Зробити основною адресою</label>`}
    <div class="dialog__actions"><button class="btn btn--text" type="button" data-cancel>${esc(backLabel)}</button>
      <button class="btn btn--primary" type="button" data-save>Зберегти адресу</button></div>`,
  dialog => {
    const street = dialog.querySelector('#na-street');
    const note = dialog.querySelector('#na-note');
    const chips = dialog.querySelectorAll('[data-label]');
    chips.forEach(c => c.addEventListener('click', () => chips.forEach(x => x.setAttribute('aria-pressed', String(x === c)))));
    dialog.querySelector('[data-cancel]').addEventListener('click', () => onCancel ? onCancel() : closeModal());

    const save = dialog.querySelector('[data-save]');
    const submit = () => {
      const value = street.value.trim();
      if (!value) return fieldError(street, 'Введіть вулицю й номер будинку');
      if (!/\d/.test(value)) return fieldError(street, 'Додайте номер будинку, щоб кур’єр знайшов вас');

      busy(save, 'Зберігаємо…', async () => {
        try {
          await api('/profile/addresses', {
            method: 'POST',
            body: {
              label: dialog.querySelector('[data-label][aria-pressed=true]').dataset.label,
              street: value,
              note: note.value.trim(),
              makeDefault: dialog.querySelector('#na-default')?.checked ?? true
            }
          });
          await loadProfile();
          closeModal();
          toast(`Адресу збережено: ${value}`);
          onDone?.();
        } catch (err) {
          fieldError(street, err.message);
        }
      });
    };
    save.addEventListener('click', submit);
    dialog.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') submit(); });
  }, { label: 'Нова адреса' });
}

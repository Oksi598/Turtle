// Клієнт API: додає токен сесії до кожного запиту й перетворює помилки на ApiError.

const TOKEN_KEY = 'turtle.token';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function readToken() {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}
function writeToken(value) {
  try { value ? localStorage.setItem(TOKEN_KEY, value) : localStorage.removeItem(TOKEN_KEY); } catch { /* приватний режим */ }
}

let token = readToken();
let sessionPromise = null;

async function ensureSession() {
  if (token) return token;
  if (!sessionPromise) {
    sessionPromise = fetch('/api/session', { method: 'POST' })
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(d => { token = d.token; writeToken(token); return token; })
      .catch(() => { throw new ApiError('Немає зв’язку з сервером. Перевірте, чи запущено сайт.', 0); })
      .finally(() => { sessionPromise = null; });
  }
  return sessionPromise;
}

export async function api(path, { method = 'GET', body } = {}, retried = false) {
  await ensureSession();

  let response;
  try {
    response = await fetch('/api' + path, {
      method,
      headers: {
        'X-Turtle-Token': token,
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {})
      },
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new ApiError('Немає зв’язку з сервером. Перевірте інтернет і спробуйте ще раз.', 0);
  }

  // Сесію видалено (наприклад, базу скинули) — отримуємо нову й повторюємо запит один раз
  if (response.status === 401 && !retried) {
    token = null;
    writeToken(null);
    return api(path, { method, body }, true);
  }

  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(data?.message || 'Щось пішло не так. Спробуйте ще раз.', response.status);
  }
  return data;
}

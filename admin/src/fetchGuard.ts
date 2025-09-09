// Глобальный перехват fetch: если бэкенд вернул неавторизован/нет пользователя,
// чистим сессию и уводим на /login, вместо падения приложения.
const origFetch = window.fetch.bind(window);

function handleUnauth() {
  try {
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('userId');
  } catch {}
  if (location.pathname !== '/login') {
    location.assign('/login');
  }
}

window.fetch = async (...args: Parameters<typeof fetch>): Promise<Response> => {
  const res = await origFetch(...args);
  try {
    if (res.status === 401) {
      handleUnauth();
    } else if (res.status === 404) {
      const ct = res.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        const clone = res.clone();
        const body: any = await clone.json().catch(() => null);
        if (body && (body.error === 'User not found' || body.message === 'User not found')) {
          handleUnauth();
        }
      }
    }
  } catch {
    // глушим любые ошибки парсинга/клонирования
  }
  return res;
};

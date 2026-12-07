function errorMessage(status, data) {
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    const text = data.errors
      .map((item) => item.defaultMessage || item.message)
      .filter(Boolean)
      .join(' ');
    if (text) return text;
  }
  if (status === 400) return 'Проверьте заполнение полей.';
  if (status === 404) return 'Запись не найдена. Обновите страницу.';
  if (status === 500) return 'Сервер не смог выполнить операцию.';
  return data?.message || data?.error || `Ошибка ${status}`;
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
  } catch {
    throw new Error('Сервер недоступен. Запустите бэкенд на порту 8080.');
  }

  if (response.status === 204) return null;

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) {
    throw new Error(errorMessage(response.status, data));
  }
  return data;
}

function collection(path) {
  return {
    list: () => request(path),
    create: (body) => request(path, { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) => request(`${path}/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    remove: (id) => request(`${path}/${id}`, { method: 'DELETE' }),
  };
}

export const api = {
  categories: collection('/api/categories'),
  transactions: collection('/api/transactions'),
  budgets: collection('/api/budgets'),
};

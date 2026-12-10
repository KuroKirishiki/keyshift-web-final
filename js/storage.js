export function storage(key, defaults, validate, onError) {
  function fallback() {
    return structuredClone(defaults);
  }

  return {
    read() {
      try {
        const raw = localStorage.getItem(key);
        if (raw === null) return fallback();
        const value = JSON.parse(raw);
        if (!validate(value)) throw new Error('Invalid saved state');
        return value;
      } catch {
        onError('Сохранённые данные недоступны. Загружены демонстрационные настройки.');
        return fallback();
      }
    },
    write(value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch {
        onError('Хранилище недоступно. Изменения действуют до обновления страницы.');
        return false;
      }
    }
  };
}
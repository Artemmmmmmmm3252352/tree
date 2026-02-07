const USED_KEYS_STORAGE_KEY = 'used_registration_keys';

/**
 * Получает список использованных ключей из localStorage
 */
function getUsedKeys(): Set<string> {
  try {
    const stored = localStorage.getItem(USED_KEYS_STORAGE_KEY);
    if (stored) {
      return new Set(JSON.parse(stored));
    }
  } catch (error) {
    console.error('Error reading used keys from localStorage:', error);
  }
  return new Set();
}

/**
 * Сохраняет ключ как использованный в localStorage
 */
function saveUsedKey(key: string): void {
  try {
    const usedKeys = getUsedKeys();
    usedKeys.add(key.trim());
    localStorage.setItem(USED_KEYS_STORAGE_KEY, JSON.stringify(Array.from(usedKeys)));
  } catch (error) {
    console.error('Error saving used key to localStorage:', error);
  }
}

/**
 * Проверяет, является ли ключ валидным и не использованным
 * @param key - Ключ для проверки
 * @returns true если ключ валиден и не использован, false в противном случае
 */
export async function validateKey(key: string): Promise<{ valid: boolean; error?: string }> {
  if (!key || key.trim().length === 0) {
    return { valid: false, error: 'Ключ не может быть пустым' };
  }

  const trimmedKey = key.trim();

  // Проверяем, не использован ли уже этот ключ в localStorage
  const usedKeys = getUsedKeys();
  if (usedKeys.has(trimmedKey)) {
    return { valid: false, error: 'Этот ключ уже использован' };
  }

  // Проверяем, есть ли ключ в списке доступных ключей
  try {
    const response = await fetch('/keys.txt');
    if (!response.ok) {
      return { valid: false, error: 'Не удалось загрузить список ключей' };
    }
    
    const keysText = await response.text();
    const availableKeys = keysText
      .split('\n')
      .map(k => k.trim())
      .filter(k => k.length > 0);

    const keyExists = availableKeys.includes(trimmedKey);
    
    if (!keyExists) {
      return { valid: false, error: 'Неверный ключ' };
    }

    return { valid: true };
  } catch (error) {
    console.error('Error loading keys:', error);
    return { valid: false, error: 'Ошибка при загрузке списка ключей' };
  }
}

/**
 * Отмечает ключ как использованный и удаляет его из файла
 * @param key - Ключ для отметки
 */
export async function markKeyAsUsed(key: string): Promise<{ success: boolean; error?: string }> {
  try {
    const trimmedKey = key.trim();

    // Сохраняем ключ в localStorage как использованный
    saveUsedKey(trimmedKey);

    // Удаляем ключ из файла через API
    try {
      await removeKeyFromFile(trimmedKey);
    } catch (error) {
      console.warn('Failed to remove key from file (non-critical):', error);
    }

    return { success: true };
  } catch (error) {
    console.error('Error marking key as used:', error);
    return { success: false, error: 'Ошибка при сохранении ключа' };
  }
}

/**
 * Удаляет ключ из файла keys.txt через API endpoint
 * @param key - Ключ для удаления
 */
async function removeKeyFromFile(key: string): Promise<void> {
  try {
    const response = await fetch('/api/remove-key', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ key }),
    });

    if (!response.ok) {
      throw new Error('Failed to remove key from file');
    }
  } catch (error) {
    // Это не критичная ошибка - ключ уже помечен как использованный в localStorage
    console.warn('Could not remove key from file:', error);
  }
}

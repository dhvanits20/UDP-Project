/** Escapes user input before constructing a MongoDB/JS RegExp. */
const escapeRegex = (str) => String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Validates basic email format. */
const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());

/** Checks that an optional external URL uses http(s) or a safe local relative path. */
const isSafeAssetOrWebUrl = (value) => {
  if (!value) return true;
  const trimmed = String(value).trim();
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

module.exports = { escapeRegex, isValidEmail, isSafeAssetOrWebUrl };

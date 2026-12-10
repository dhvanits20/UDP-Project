export const API_BASE =
  import.meta.env.VITE_API_URL !== undefined
    ? import.meta.env.VITE_API_URL
    : (import.meta.env.DEV ||
        (typeof window !== 'undefined' &&
          window.location?.port !== '4173' &&
          window.location?.port !== '5173')
      ? ''
      : `${window.location.protocol}//${window.location.hostname}:5000`);

/** Resolves backend-hosted /uploads/... asset URLs while leaving public/external URLs intact. */
export const resolveAssetUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('/uploads/')) return `${API_BASE}${url}`;
  return url;
};

/** Maps built-in games to their dedicated React routes and uploaded games to /play/:id. */
export const getGamePlayPath = (game) => {
  if (!game) return '/games';
  const title = (game.title || '').trim().toLowerCase();
  if (title === 'tic tac toe') return '/tictactoe';
  if (title === 'chess') return '/chess';
  return game._id ? `/play/${game._id}` : '/games';
};

/** Safely reads the stored user object from localStorage. */
export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem('user');
    if (!raw || raw === 'undefined') return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

/** Saves auth session and notifies listeners (e.g. Header) without needing a full page reload. */
export const saveAuthSession = (token, user) => {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
  window.dispatchEvent(new Event('auth-change'));
};

/** Clears auth session and notifies listeners. */
export const clearAuthSession = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.dispatchEvent(new Event('auth-change'));
};

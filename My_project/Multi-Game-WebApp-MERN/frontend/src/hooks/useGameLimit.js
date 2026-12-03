export const useGameLimit = () => {
  const checkLimitAndIncrement = () => {
    const token = localStorage.getItem('token');
    const gamePlays = parseInt(localStorage.getItem('gamePlays') || '0', 10);

    if (!token && gamePlays >= 5) {
      window.dispatchEvent(new CustomEvent('guest-limit-reached', { detail: { plays: gamePlays } }));
      return false; // Limit reached, cannot play
    }

    if (!token) {
      localStorage.setItem('gamePlays', (gamePlays + 1).toString());
    }

    return true; // OK to play
  };

  return { checkLimitAndIncrement };
};

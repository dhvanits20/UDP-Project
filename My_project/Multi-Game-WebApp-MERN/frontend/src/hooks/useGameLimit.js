export const useGameLimit = () => {
  const canPlay = () => {
    const token = localStorage.getItem('token');
    const gamePlays = parseInt(localStorage.getItem('gamePlays') || '0', 10);

    if (!token && gamePlays >= 5) {
      window.dispatchEvent(new CustomEvent('guest-limit-reached', { detail: { plays: gamePlays } }));
      return false;
    }

    return true;
  };

  const checkLimitAndIncrement = () => {
    const token = localStorage.getItem('token');
    const gamePlays = parseInt(localStorage.getItem('gamePlays') || '0', 10);

    if (!token && gamePlays >= 5) {
      window.dispatchEvent(new CustomEvent('guest-limit-reached', { detail: { plays: gamePlays } }));
      return false;
    }

    if (!token) {
      localStorage.setItem('gamePlays', (gamePlays + 1).toString());
    }

    return true;
  };

  return { canPlay, checkLimitAndIncrement };
};

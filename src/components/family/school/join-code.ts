// The school's connect code while a parent signs in (C689). It comes in the link after the #, so no server and no log
// ever sees it there, and it waits in this tab only: a closed tab forgets it, and the code works once.
const KEY = 'ncf_join';
const CODE = /^[A-Z0-9]{4}-?[A-Z0-9]{4}$/i;

export function takeJoinCode(): string | null {
  try {
    const sent = decodeURIComponent(window.location.hash.slice(1)).trim();
    if (CODE.test(sent)) {
      window.sessionStorage.setItem(KEY, sent);
      window.history.replaceState(null, '', window.location.pathname);
    }
    return window.sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}
export const waitingJoinCode = (): boolean => {
  try {
    return window.sessionStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
};
export const forgetJoinCode = (): void => {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // Nothing was kept.
  }
};

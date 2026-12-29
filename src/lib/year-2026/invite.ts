const KEY = "year-2026-seen";

/** Whether this visitor has been in the city, or closed the card that leads to it. */
export function hasSeenYear(): boolean {
  try {
    return window.localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}

export function rememberYearSeen(): void {
  try {
    window.localStorage.setItem(KEY, "1");
  } catch {
    // Storage can be blocked. Then the card simply shows again next time.
  }
}

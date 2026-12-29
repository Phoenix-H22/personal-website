const VISITED_KEY = "year-2026-visited";
const CLOSED_KEY = "year-2026-closed-at";

/** How long the card stays away after someone closes it. */
export const CLOSED_FOR_MS = 7 * 24 * 60 * 60 * 1000;

/** Whether to leave the card out: the city was opened in this tab, or the card was closed this week. */
export function isInviteHidden(now = Date.now()): boolean {
  try {
    if (window.sessionStorage.getItem(VISITED_KEY) !== null) return true;
    const closedAt = window.localStorage.getItem(CLOSED_KEY);
    return closedAt !== null && now - Number(closedAt) < CLOSED_FOR_MS;
  } catch {
    return false;
  }
}

/** The city was opened: no card for the rest of this visit. */
export function rememberYearVisited(): void {
  try {
    window.sessionStorage.setItem(VISITED_KEY, "1");
  } catch {
    // Storage can be blocked. Then the card simply shows again.
  }
}

/** The card was closed: none for a week. */
export function rememberInviteClosed(now = Date.now()): void {
  try {
    window.localStorage.setItem(CLOSED_KEY, String(now));
  } catch {
    // Storage can be blocked. Then the card simply shows again.
  }
}

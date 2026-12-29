import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CLOSED_FOR_MS, isInviteHidden, rememberInviteClosed, rememberYearVisited } from "@/lib/year-2026/invite";

const NOW = Date.UTC(2026, 11, 30);

function storage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
}

let localStorage = storage();

/** A visit keeps what the browser stored, but starts with the tab's own storage empty. */
const comeBack = () => vi.stubGlobal("window", { localStorage, sessionStorage: storage() });

describe("the card that leads to the city", () => {
  beforeEach(() => {
    localStorage = storage();
    comeBack();
  });

  afterEach(() => vi.unstubAllGlobals());

  it("shows to a new visitor", () => {
    expect(isInviteHidden(NOW)).toBe(false);
  });

  it("stays away for the visit after the city was opened, and returns on the next one", () => {
    rememberYearVisited();
    expect(isInviteHidden(NOW)).toBe(true);
    comeBack();
    expect(isInviteHidden(NOW)).toBe(false);
  });

  it("stays away for a week after it was closed", () => {
    rememberInviteClosed(NOW);
    comeBack();
    expect(isInviteHidden(NOW + CLOSED_FOR_MS - 1)).toBe(true);
    expect(isInviteHidden(NOW + CLOSED_FOR_MS)).toBe(false);
  });
});

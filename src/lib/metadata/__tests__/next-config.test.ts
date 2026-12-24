import { afterEach, describe, expect, it, vi } from "vitest";

async function loadRedirects(nodeEnv: "production" | "development") {
  vi.stubEnv("NODE_ENV", nodeEnv);
  vi.resetModules();
  const { default: config } = await import("../../../../next.config");
  return config.redirects!();
}

afterEach(() => vi.unstubAllEnvs());

describe("redirects", () => {
  it("sends the old /v2 address to the home page for good", async () => {
    expect(await loadRedirects("production")).toContainEqual({
      source: "/v2",
      destination: "/",
      permanent: true,
    });
  });

  it("sends the uncut introduction video to the current cut", async () => {
    expect(await loadRedirects("production")).toContainEqual({
      source: "/promo/promo4k.mp4",
      destination: "/promo/intro-1080.mp4",
      permanent: false,
    });
  });

  it("closes the internal design pages on the live site only", async () => {
    const internal = { source: "/design-system/:path*", destination: "/", permanent: false };

    expect(await loadRedirects("production")).toContainEqual(internal);
    expect(await loadRedirects("development")).not.toContainEqual(internal);
  });
});

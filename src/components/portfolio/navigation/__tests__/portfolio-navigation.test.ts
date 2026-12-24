import { createElement as h } from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { PortfolioNavigation } from "@/components/portfolio/navigation/portfolio-navigation";

const hrefs = (html: string) =>
  new Set([...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]));

describe("portfolio navigation", () => {
  it("keeps in-page anchors and the progress rail on the home page", () => {
    const html = render(h(PortfolioNavigation));
    expect(hrefs(html)).toEqual(
      new Set(["#main-content", "#experience", "#education", "#work", "#contact"]),
    );
    expect(html).toContain("data-section-rail");
  });

  it("leads back to the home sections from the system pages", () => {
    const html = render(h(PortfolioNavigation, { page: "system" }));
    expect(hrefs(html)).toEqual(
      new Set(["/", "/#experience", "/#education", "/#work", "/#contact"]),
    );
    expect(html).not.toContain("data-section-rail");
    expect(html).not.toContain("aria-current");
  });
});

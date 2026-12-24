import { createElement as h } from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Button } from "@/components/ui/button";
import { ContactActions } from "@/components/ui/contact-actions";
import { ExternalLink } from "@/components/ui/external-link";
import { ProjectPicture } from "@/components/ui/project-picture";
import { SignalSteps } from "@/components/ui/signal-steps";
import { RECRUITER_PROFILE } from "@/lib/portfolio/recruiter-profile";

describe("shared UI", () => {
  it("renders a link when Button has an href and a button otherwise", () => {
    expect(render(h(Button, { href: "/projects", children: "Go" }))).toMatch(/^<a [^>]*href="\/projects"/);
    expect(render(h(Button, { href: RECRUITER_PROFILE.resume, children: "Resume" }))).toMatch(/^<a /);
    expect(render(h(Button, { children: "Play" }))).toMatch(/^<button type="button"/);
  });

  it("tells screen readers when a link opens a new tab", () => {
    const html = render(h(ExternalLink, { href: "https://example.com", children: "Visit" }));
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("(opens in a new tab)");
  });

  it("keeps every contact action reachable without JavaScript, except copy", () => {
    const html = render(h(ContactActions, { showCopy: false }));
    expect(html).toContain(`href="mailto:${RECRUITER_PROFILE.email}"`);
    expect(html).toContain(`href="${RECRUITER_PROFILE.resume}"`);
    expect(html).not.toContain("<button");
  });

  it("serves a visible image and drops the figure when there is none", () => {
    const image = {
      src: "/portfolio/projects/warqah-store/screenshot-01.webp",
      width: 1600,
      height: 900,
      alt: "The storefront",
      kind: "screenshot" as const,
      fit: "cover" as const,
    };
    const props = { name: "Warqah Store", sizes: "100vw" };
    expect(render(h(ProjectPicture, { ...props, image }))).toContain('data-state="idle"');
    expect(render(h(ProjectPicture, { ...props, image: undefined }))).toBe("");
  });

  it("lists steps in order and names the ones other people built", () => {
    const html = render(
      h(SignalSteps, {
        label: "How it runs",
        steps: [
          { id: "scan", label: "Scan" },
          { id: "decide", label: "Backend decides", owner: "other" },
        ],
      }),
    );
    expect(html).toContain('<ol aria-label="How it runs"');
    expect(html.indexOf("Scan")).toBeLessThan(html.indexOf("Backend decides"));
    expect(html.match(/Built by others/g)).toHaveLength(1);
  });
});

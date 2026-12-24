import { createElement as h } from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ContactSignalHub } from "@/components/portfolio/contact/contact-signal-hub";
import { RECRUITER_PROFILE } from "@/lib/portfolio/recruiter-profile";

describe("contact section", () => {
  const html = render(h(ContactSignalHub));

  it("lists email first with its full address as text, then the resume", () => {
    const order = [...html.matchAll(/data-endpoint="([^"]+)"/g)].map((match) => match[1]);
    expect(order.slice(0, 2)).toEqual(["email", "resume"]);
    expect(order).toHaveLength(7);
    expect(html).toContain(`>${RECRUITER_PROFILE.email}</span>`);
    expect(html).toContain(`href="${RECRUITER_PROFILE.resume}"`);
  });

  it("is served without the state that waits for the reveal", () => {
    expect(html).not.toMatch(/data-armed|data-revealed/);
  });
});

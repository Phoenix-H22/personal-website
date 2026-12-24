import { createElement as h } from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { getBriefChapters } from "@/components/portfolio/recruiter/recruiter-brief-chapters";
import { RecruiterBriefDialog } from "@/components/portfolio/recruiter/recruiter-brief-dialog";
import { RECRUITER_PROFILE } from "@/lib/portfolio/recruiter-profile";

const chapters = getBriefChapters({
  total: 16,
  live: 9,
  ownProducts: ["Autopay EG", "Your Obour Guide", "Cashly", "NABD"],
});

describe("60-second brief", () => {
  it("opens with role and availability, then proof, and ends with contact", () => {
    expect(chapters).toHaveLength(6);
    expect(chapters[0].title).toBe("Software Engineer in Egypt.");
    expect(chapters[0].lines).toContain(RECRUITER_PROFILE.mobility + ".");
    expect(chapters[1].title).toBe("16 systems built, 9 live today.");
    expect(chapters[1].lines).toEqual([
      "Four of them are my own products: Autopay EG, Your Obour Guide, Cashly and NABD.",
    ]);
    expect(chapters.map((chapter) => chapter.kind)).toEqual([
      undefined, undefined, "proof", undefined, undefined, "cta",
    ]);
  });

  it("offers Email and Resume before the last beat and never disables a control", () => {
    const html = render(h(RecruiterBriefDialog, { chapters, proofPoints: [] }));
    expect(html).toContain(`href="mailto:${RECRUITER_PROFILE.email}"`);
    expect(html).toContain(`href="${RECRUITER_PROFILE.resume}"`);
    expect(html).toMatch(/aria-label="Previous" aria-disabled="true"/);
    expect(html).not.toMatch(/ disabled=/);
    expect(html).toContain('role="status"');
  });
});

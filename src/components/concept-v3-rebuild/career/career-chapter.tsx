import type { CareerEra, ExperienceEntry } from "@/content/experience";
import { PortfolioChapter } from "@/components/concept-v3-rebuild/chapters/portfolio-chapter";
import { ChapterMarker } from "@/components/concept-v3-rebuild/chapters/chapter-marker";
import { CareerReel } from "./career-reel";

interface CareerChapterProps {
  eras: CareerEra[];
  primary: ExperienceEntry[];
  independent: ExperienceEntry[];
}

export function CareerChapter({
  eras,
  primary,
  independent,
}: CareerChapterProps) {
  return (
    <PortfolioChapter
      id="experience"
      variant="career"
      aria-labelledby="career-heading"
      transitionFromHero
    >
      <ChapterMarker label="Where I have worked" headingId="career-heading" />

      <CareerReel
        eras={eras}
        primary={primary}
        independent={independent}
      />
    </PortfolioChapter>
  );
}

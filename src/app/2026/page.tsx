import { Year2026Page } from "@/components/year-2026/year-2026-page";
import { getYear2026Metadata } from "@/lib/metadata/year-2026";

export const dynamic = "force-static";

export const metadata = getYear2026Metadata();

export default function Page() {
  return <Year2026Page />;
}

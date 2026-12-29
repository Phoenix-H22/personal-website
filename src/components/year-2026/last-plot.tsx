import styles from "@/styles/portfolio/year-2026.module.scss";

/**
 * The city at sunrise, with one building still going up. The same view with that
 * building finished lies on top, cut out around it, and is uncovered from below.
 * Both load as soon as the city stands (see CityStage): waiting for the scroll left a
 * hole here, and loading with the page would hold the city up.
 */
const UPRIGHT = "(orientation: portrait)";

export function LastPlot() {
  return (
    <div className={styles.dawn} aria-hidden="true">
      <picture>
        <source media={UPRIGHT} type="image/avif" srcSet="/2026/dawn-phone.avif" />
        <source media={UPRIGHT} srcSet="/2026/dawn-phone.webp" />
        <source type="image/avif" srcSet="/2026/dawn-wide.avif" />
        <img src="/2026/dawn-wide.webp" alt="" width={2048} height={1152} loading="lazy" data-after-city="" decoding="async" />
      </picture>
      <picture className={styles.built}>
        <source media={UPRIGHT} srcSet="/2026/dawn-phone-built.webp" />
        <img src="/2026/dawn-wide-built.webp" alt="" width={2048} height={1152} loading="lazy" data-after-city="" decoding="async" />
      </picture>
    </div>
  );
}

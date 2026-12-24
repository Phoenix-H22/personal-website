import { LazyMedia } from "@/components/portfolio/media/lazy-media";
import type { ProjectImage } from "@/types/portfolio-ui";
import styles from "@/styles/ui/project-picture.module.scss";

interface ProjectPictureProps {
  /** With no image, nothing is rendered. */
  image: ProjectImage | undefined;
  /** Shown centred if the file fails to load. */
  name: string;
  sizes: string;
  /** Only for the image that is visible when the page opens. */
  priority?: boolean;
  showCaption?: boolean;
  /** CSS `aspect-ratio`, for example "16 / 10". Defaults to the file's own. */
  ratio?: string;
  className?: string;
}

export function ProjectPicture({
  image,
  name,
  sizes,
  priority = false,
  showCaption = false,
  ratio,
  className,
}: ProjectPictureProps) {
  if (!image) return null;

  return (
    <figure className={[styles.figure, className].filter(Boolean).join(" ")}>
      <div
        className={styles.well}
        style={{ aspectRatio: ratio ?? `${image.width} / ${image.height}` }}
      >
        <LazyMedia
          src={image.src}
          alt={image.alt}
          errorLabel={name}
          fill
          sizes={sizes}
          preload={priority}
          fetchPriority={priority ? "high" : undefined}
          style={{ objectFit: image.fit, objectPosition: image.focal }}
        />
      </div>
      {showCaption && image.caption ? (
        <figcaption className={styles.caption}>{image.caption}</figcaption>
      ) : null}
    </figure>
  );
}

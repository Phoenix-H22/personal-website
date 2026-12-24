"use client";

import Image, { type ImageProps } from "next/image";
import { useLayoutEffect, useRef, useState } from "react";

import styles from "@/styles/portfolio/lazy-media.module.scss";

export type LazyMediaProps = ImageProps & {
  frameClassName?: string;
};

export function LazyMedia({
  className,
  frameClassName,
  fill,
  alt,
  src,
  onLoad,
  onError,
  ...props
}: LazyMediaProps) {
  // Null until mounted, so server HTML shows the picture without the shimmer.
  const [ready, setReady] = useState<boolean | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  useLayoutEffect(() => {
    const img = imgRef.current;
    setReady(Boolean(img?.complete));
  }, [src]);

  const onImageLoad: NonNullable<ImageProps["onLoad"]> = (event) => {
    setReady(true);
    onLoad?.(event);
  };

  const onImageError: NonNullable<ImageProps["onError"]> = (event) => {
    setReady(true);
    onError?.(event);
  };

  return (
    <span
      className={[styles.frame, fill ? styles.fill : styles.flow, frameClassName]
        .filter(Boolean)
        .join(" ")}
      data-ready={ready !== false}
      aria-busy={ready === false || undefined}
    >
      <span className={styles.skeleton} aria-hidden="true" />
      <Image
        {...props}
        ref={imgRef}
        src={src}
        alt={alt}
        fill={fill}
        className={className}
        onLoad={onImageLoad}
        onError={onImageError}
      />
    </span>
  );
}

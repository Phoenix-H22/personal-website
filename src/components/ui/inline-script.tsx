"use client";

/**
 * Runs from the server HTML, before the first paint. When the page is opened by
 * client navigation React never runs scripts and warns about them, so there the
 * tag is plain data. Whatever the code sets must also be set by an effect.
 */
export function InlineScript({ code }: { code: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: code }}
    />
  );
}

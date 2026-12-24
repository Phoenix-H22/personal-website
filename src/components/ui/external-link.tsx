import { ExternalLink as ExternalIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Button, type ButtonVariant } from "@/components/ui/button";
import styles from "@/styles/ui/external-link.module.scss";

interface ExternalLinkProps {
  href: string;
  children: ReactNode;
  /** Leave out for a link inside a sentence. */
  variant?: ButtonVariant;
  className?: string;
}

/** Any link that opens a new tab. */
export function ExternalLink({ href, children, variant, className }: ExternalLinkProps) {
  const content = (
    <>
      <span>{children}</span>
      <ExternalIcon size={16} strokeWidth={1.75} aria-hidden="true" />
      <span className={styles.hint}> (opens in a new tab)</span>
    </>
  );

  if (variant) {
    return (
      <Button
        href={href}
        variant={variant}
        className={className}
        target="_blank"
        rel="noopener noreferrer"
      >
        {content}
      </Button>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={[styles.link, className].filter(Boolean).join(" ")}
    >
      {content}
    </a>
  );
}

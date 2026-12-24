"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";

import { Button, type ButtonVariant } from "@/components/ui/button";
import styles from "@/styles/ui/copy-button.module.scss";

interface CopyButtonProps {
  value: string;
  /** Visible text at rest, for example "Copy address". */
  label: string;
  variant?: ButtonVariant;
  failureText?: string;
  className?: string;
}

type CopyState = "rest" | "copied" | "failed";

const COPIED_MS = 2000;

export function CopyButton({
  value,
  label,
  variant = "secondary",
  failureText = "Could not copy. Select the address instead.",
  className,
}: CopyButtonProps) {
  const [state, setState] = useState<CopyState>("rest");

  useEffect(() => {
    if (state !== "copied") return;
    const timer = window.setTimeout(() => setState("rest"), COPIED_MS);
    return () => window.clearTimeout(timer);
  }, [state]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
  };

  const copied = state === "copied";

  return (
    <span className={[styles.wrap, className].filter(Boolean).join(" ")}>
      <Button variant={variant} onClick={() => void copy()} className={styles.button}>
        {/* Both faces share one grid cell, so the width never changes. */}
        <span className={styles.face} data-shown={!copied}>
          <Copy size={16} strokeWidth={1.75} aria-hidden="true" />
          {label}
        </span>
        <span className={styles.face} data-shown={copied}>
          <Check size={16} strokeWidth={1.75} aria-hidden="true" />
          Copied
        </span>
      </Button>
      <span role="status" className={state === "failed" ? styles.failure : styles.announce}>
        {state === "failed" ? failureText : copied ? "Copied" : ""}
      </span>
    </span>
  );
}

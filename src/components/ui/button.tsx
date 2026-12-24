import Link from "next/link";
import type { ComponentPropsWithRef } from "react";

import styles from "@/styles/ui/button.module.scss";

export type ButtonVariant = "primary" | "secondary" | "text";

type ButtonProps =
  | ({ variant?: ButtonVariant; href: string } & Omit<ComponentPropsWithRef<"a">, "href">)
  | ({ variant?: ButtonVariant; href?: undefined } & ComponentPropsWithRef<"button">);

/** Pages of this site. Files such as the resume are not routes. */
const isRoute = (href: string) => /^\/(?!\/)[^.]*$/.test(href);

/**
 * A link when it has `href`, otherwise a button. `aria-disabled` only styles
 * the control: the caller must ignore the click, and focus stays on it.
 */
export function Button({ variant = "secondary", className, ...props }: ButtonProps) {
  const classes = [styles.button, styles[variant], className].filter(Boolean).join(" ");

  if (props.href === undefined) {
    return <button type="button" {...props} className={classes} />;
  }
  if (isRoute(props.href)) {
    return <Link {...props} className={classes} />;
  }
  return <a {...props} className={classes} />;
}

import type { CSSProperties } from "react";

import { PauseOffscreen } from "@/components/ui/pause-offscreen";
import type { ArchitectureStep } from "@/types/portfolio-ui";
import styles from "@/styles/ui/signal-steps.module.scss";

interface SignalStepsProps {
  steps: readonly ArchitectureStep[];
  /** `auto` runs across on desktop when there are five steps or fewer. */
  orientation?: "vertical" | "auto";
  /** Names the list for screen readers. */
  label: string;
}

const MAX_HORIZONTAL_STEPS = 5;

const OWNER_NOTES = {
  mine: null,
  team: "Built with the team",
  other: "Built by others",
} as const;

export function SignalSteps({ steps, orientation = "auto", label }: SignalStepsProps) {
  if (steps.length === 0) return null;
  const horizontal = orientation === "auto" && steps.length <= MAX_HORIZONTAL_STEPS;

  return (
    <PauseOffscreen>
      <div
        className={styles.steps}
        data-horizontal={horizontal}
        style={{ "--steps": steps.length } as CSSProperties}
      >
        {steps.length > 1 ? (
          <div className={styles.track} aria-hidden="true">
            <span className={styles.carrier} />
          </div>
        ) : null}
        <ol aria-label={label} className={styles.list}>
          {steps.map((step) => {
            const note = OWNER_NOTES[step.owner ?? "mine"];
            return (
              <li key={step.id} className={styles.step}>
                <span className={styles.label}>{step.label}</span>
                {step.detail ? <span className={styles.detail}>{step.detail}</span> : null}
                {note ? <span className={styles.note}>{note}</span> : null}
              </li>
            );
          })}
        </ol>
      </div>
    </PauseOffscreen>
  );
}

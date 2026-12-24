import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { RECRUITER_PROFILE } from "@/lib/portfolio/recruiter-profile";
import styles from "@/styles/ui/contact-actions.module.scss";

interface ContactActionsProps {
  resumeLabel?: string;
  showCopy?: boolean;
}

export function ContactActions({
  resumeLabel = "Resume (PDF)",
  showCopy = true,
}: ContactActionsProps) {
  return (
    <div className={styles.actions}>
      <Button variant="primary" href={`mailto:${RECRUITER_PROFILE.email}`}>
        Email me
      </Button>
      {showCopy ? <CopyButton value={RECRUITER_PROFILE.email} label="Copy address" /> : null}
      <Button href={RECRUITER_PROFILE.resume}>{resumeLabel}</Button>
    </div>
  );
}

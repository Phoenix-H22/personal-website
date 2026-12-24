import { RECRUITER_PROFILE } from "@/lib/portfolio/recruiter-profile";
import styles from "@/styles/portfolio/recruiter-experience.module.scss";

export function RecruiterCompletionSections() {
  return (
    <section className={styles.socialProof} aria-labelledby="social-proof-title">
      <div>
        <p>FREELANCE WORK ON UPWORK</p>
        <h2 id="social-proof-title">Top Rated. 100% Job Success Score.</h2>
        <p>
          I have freelanced on Upwork since 2023. Alongside it I have built systems for
          commerce, messaging, connected hardware and payments, and my own products.
        </p>
        <a href={RECRUITER_PROFILE.upwork} target="_blank" rel="noreferrer">
          View my Upwork profile <span aria-hidden="true">↗</span>
        </a>
      </div>
      <dl>
        <div>
          <dt>EGP 21M+</dt>
          <dd>Warqah Store sales</dd>
        </div>
        <div>
          <dt>100K+</dt>
          <dd>Warqah Store orders</dd>
        </div>
        <div>
          <dt>5,000+</dt>
          <dd>NABD messages a week</dd>
        </div>
      </dl>
    </section>
  );
}

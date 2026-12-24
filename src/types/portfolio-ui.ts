/**
 * Shapes shared by the project data and every component that shows it.
 * Values live in `src/lib/portfolio/projects/*`; this file holds types only.
 */

export type ProjectStatusLabel = "Live" | "Completed";

export type ProjectOwnershipLabel =
  | "My own product"
  | "Client project"
  | "Built at Theqah.sa"
  | "Built at Mohssilh";

export interface ProjectLink {
  kind:
    | "site"
    | "app-store"
    | "google-play"
    | "appgallery"
    | "listing"
    | "code"
    | "client-site";
  /** Exact visible text, for example "Visit waraqah-store.com". */
  label: string;
  href: string;
}

export interface ProjectResult {
  value: string;
  label: string;
}

export interface ProjectImage {
  src: string;
  width: number;
  height: number;
  alt: string;
  kind: "screenshot" | "photo" | "illustration";
  caption?: string;
  fit: "cover" | "contain";
  /** CSS `object-position`. */
  focal?: string;
}

/** One step of a real sequence, drawn by `SignalSteps`. */
export interface ArchitectureStep {
  id: string;
  /** At most 32 characters. */
  label: string;
  /** At most 90 characters. */
  detail?: string;
  /** Who built this step. Leave out when it is his. */
  owner?: "mine" | "team" | "other";
}

export interface ProjectMechanism {
  /** Diagram key. Never displayed. */
  code: string;
  title: string;
  front: string;
  how: string;
}

/** A missing optional value means the row is not shown. */
export interface ProjectFacts {
  role: string;
  madeFor?: string;
  team?: string;
  period?: string;
  stack: readonly string[];
}

/** Always derived from the project list, never typed by hand. */
export interface ProjectCounts {
  total: number;
  live: number;
  own: number;
  completed: number;
}

/** How a case study is being shown on `/projects/<slug>`. */
export type CaseStudyMode = "page" | "dialog";

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";

import { PROJECTS_INDEX_TITLE, projectPageTitle } from "@/lib/metadata/page-copy";
import {
  ORBIT_DOMAINS,
  ORBIT_SYSTEMS,
  getOrbitSystemBySlug,
  isFounderBuilt,
  type OrbitDomainKey,
  type OrbitSystem,
} from "@/lib/portfolio/projects/orbit-systems";
import {
  PROJECTS_INDEX_PATH,
  forgetListOrigin,
  isProjectsPathname,
  projectPath,
  projectSlugFromPathname,
  resolveProjectsView,
  syncProjectsLocation,
} from "@/lib/portfolio/projects/project-routes";

export type DomainFilter = "all" | OrbitDomainKey;
export type OwnerFilter = "all" | "own" | "others";

const OWNER_LABELS: Record<OwnerFilter, string> = {
  all: "All work",
  own: "My own products",
  others: "Client and company work",
};

export interface FilterChip<TValue extends string> {
  value: TValue;
  label: string;
  /** Projects left if this chip is pressed, with the other filter as it is. */
  count: number;
  active: boolean;
}

function countMatches(domain: DomainFilter, owner: OwnerFilter): number {
  return filterSystems(domain, owner).length;
}

export function filterSystems(
  domain: DomainFilter,
  owner: OwnerFilter,
): readonly OrbitSystem[] {
  return ORBIT_SYSTEMS.filter(
    (system) =>
      (domain === "all" || system.domains.includes(domain)) &&
      (owner === "all" || isFounderBuilt(system) === (owner === "own")),
  );
}

export function domainChips(
  domain: DomainFilter,
  owner: OwnerFilter,
): FilterChip<DomainFilter>[] {
  const options: { value: DomainFilter; label: string }[] = [
    { value: "all", label: "All" },
    ...ORBIT_DOMAINS.map(({ key, short }) => ({ value: key, label: short })),
  ];
  return options.map(({ value, label }) => ({
    value,
    label,
    count: countMatches(value, owner),
    active: value === domain,
  }));
}

export function ownerChips(
  domain: DomainFilter,
  owner: OwnerFilter,
): FilterChip<OwnerFilter>[] {
  return (["all", "own", "others"] as const).map((value) => ({
    value,
    label: OWNER_LABELS[value],
    count: countMatches(domain, value),
    active: value === owner,
  }));
}

/** The project after this one in the filtered wall, or in the whole list. */
export function nextInList(
  slug: string,
  systems: readonly OrbitSystem[],
): OrbitSystem {
  const inWall = systems.some((system) => system.slug === slug);
  const list = inWall && systems.length > 1 ? systems : ORBIT_SYSTEMS;
  const index = list.findIndex((system) => system.slug === slug);
  return list[(index + 1) % list.length];
}

/** Tab title and canonical link of whatever is showing. */
function describeDocument(system: OrbitSystem | null) {
  document.title = system ? projectPageTitle(system) : PROJECTS_INDEX_TITLE;
  // Phone browsers share the canonical address, not the one in the bar.
  const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) return;
  const path = system ? projectPath(system.slug) : PROJECTS_INDEX_PATH;
  canonical.href = new URL(path, canonical.href).toString();
}

function openedFromList(): boolean {
  const { location, history } = window;
  return resolveProjectsView(location.pathname, history.state).mode === "dialog";
}

/** Filters, hover and the open dossier. The address bar records the dossier. */
export function useProjectsOrbit() {
  const pathname = usePathname();
  const [domain, setDomainState] = useState<DomainFilter>("all");
  const [owner, setOwnerState] = useState<OwnerFilter>("all");
  const [hoverSlug, setHoverSlug] = useState<string | null>(null);
  const [openSlug, setOpenSlug] = useState<string | null>(() =>
    projectSlugFromPathname(pathname),
  );
  const closingRef = useRef(false);

  useEffect(forgetListOrigin, []);

  useEffect(() => {
    const syncFromLocation = () => {
      closingRef.current = false;
      const path = window.location.pathname;
      if (isProjectsPathname(path)) setOpenSlug(projectSlugFromPathname(path));
    };
    syncFromLocation();
    window.addEventListener("popstate", syncFromLocation);
    return () => window.removeEventListener("popstate", syncFromLocation);
  }, [pathname]);

  const openSystem = openSlug ? (getOrbitSystemBySlug(openSlug) ?? null) : null;

  useEffect(() => {
    describeDocument(openSystem);
  }, [openSystem]);

  const systems = useMemo(() => filterSystems(domain, owner), [domain, owner]);
  const nextSystem = openSystem ? nextInList(openSystem.slug, systems) : null;

  const setDomain = useCallback((value: DomainFilter) => {
    setDomainState(value);
    setHoverSlug(null);
  }, []);

  const setOwner = useCallback((value: OwnerFilter) => {
    setOwnerState(value);
    setHoverSlug(null);
  }, []);

  const showAll = useCallback(() => {
    setDomain("all");
    setOwner("all");
  }, [setDomain, setOwner]);

  const openDossier = useCallback((slug: string) => {
    setHoverSlug(null);
    setOpenSlug(slug);
    syncProjectsLocation(projectPath(slug), "push", true);
  }, []);

  const closeDossier = useCallback(() => {
    if (openedFromList()) {
      // A second Escape before the browser has gone back must not leave the site.
      if (closingRef.current) return;
      closingRef.current = true;
      window.history.back();
      return;
    }
    setOpenSlug(null);
    syncProjectsLocation(PROJECTS_INDEX_PATH, "replace");
  }, []);

  const showProject = useCallback((slug: string) => {
    setOpenSlug(slug);
    syncProjectsLocation(projectPath(slug), "replace", openedFromList());
  }, []);

  return {
    systems,
    domainChips: domainChips(domain, owner),
    ownerChips: ownerChips(domain, owner),
    hoverSlug,
    openSystem,
    nextSystem,
    setDomain,
    setOwner,
    showAll,
    setHover: setHoverSlug,
    openDossier,
    closeDossier,
    showProject,
  };
}

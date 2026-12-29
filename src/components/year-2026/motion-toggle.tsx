"use client";

import { Wind } from "lucide-react";

import { useMotionPreference } from "@/lib/motion-preference-context";

/** `short` leaves only the icon where the screen has no room for the words. */
export function MotionToggle({ className, short = false }: { className?: string; short?: boolean }) {
  const { preference, setPreference } = useMotionPreference();
  const still = preference === "reduced";
  const label = still ? "Turn motion on" : "Turn motion off";
  return (
    <button
      type="button"
      className={className}
      aria-label={short ? label : undefined}
      title={short ? label : undefined}
      onClick={() => setPreference(still ? "full" : "reduced")}
    >
      {short && <Wind size={18} aria-hidden="true" data-off={still} />}
      <span>{label}</span>
    </button>
  );
}

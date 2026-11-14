"use client";

import * as React from "react";

const QUERY = "(min-width: 48rem)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

const wideNow = () => window.matchMedia(QUERY).matches;
const unknownOnServer = () => null;

// The header search listens for its shortcut on window, so only one copy may stay mounted once the width is known.
export function BreakpointSlot({
  at,
  children,
}: {
  at: "md-up" | "below-md";
  children: React.ReactNode;
}) {
  const wide = React.useSyncExternalStore(subscribe, wideNow, unknownOnServer);
  if (wide === null) return children;
  return (at === "md-up") === wide ? children : null;
}

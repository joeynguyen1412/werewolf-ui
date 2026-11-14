"use client";

import * as React from "react";
import { createPortal } from "react-dom";

import { FavoriteButton } from "@/components/library/favorite-button";
import { useStickyPageBar } from "@/components/sticky-page-bar";
import type { Favorite } from "@/lib/favorites";

// A library item's page inside its panel (Joey, 2026-11-03). From md its bar (the actions and the favorite) stays under
// the site header while the page scrolls: once it sticks, the item's name joins it and a rule sets it apart from the
// content. Below md the phone bar already names the page as a breadcrumb, so this bar scrolls away with the page and the
// favorite moves to the end of the phone bar (Joey, 2026-11-14). Under the bar the header height grows by the bar's, so
// sticky parts (On this page) and anchor targets clear both.
export function LibraryPage({
  title,
  actions,
  favorite,
  saveLabel,
  removeLabel,
  children,
}: {
  title: string;
  actions?: React.ReactNode;
  favorite: Omit<Favorite, "savedAt">;
  saveLabel: string;
  removeLabel: string;
  children: React.ReactNode;
}) {
  const barRef = React.useRef<HTMLDivElement>(null);
  const bodyRef = React.useRef<HTMLDivElement>(null);
  const stuck = useStickyPageBar(barRef, bodyRef);
  const [phoneSlot, setPhoneSlot] = React.useState<HTMLElement | null>(null);

  React.useEffect(
    () =>
      setPhoneSlot(
        document.querySelector<HTMLElement>("[data-slot=docs-bar-end]"),
      ),
    [],
  );

  const heart = (
    <FavoriteButton
      entry={favorite}
      saveLabel={saveLabel}
      removeLabel={removeLabel}
    />
  );

  return (
    <div
      data-slot="library-page"
      className="flex flex-col gap-xl px-md pb-2xl md:px-xl"
    >
      <div
        ref={barRef}
        data-slot="library-page-bar"
        data-stuck={stuck ? "" : undefined}
        className="group/bar -mx-md flex items-center gap-sm rounded-t-page border-b border-transparent bg-background-page px-md py-md transition-[border-color] duration-fast ease-standard data-stuck:border-border md:sticky md:top-(--site-header-height) md:z-sticky md:-mx-xl md:px-xl"
      >
        <p
          aria-hidden
          className="min-w-0 flex-1 truncate text-heading-3 text-text-primary opacity-0 transition-opacity duration-fast ease-standard md:group-data-stuck/bar:opacity-100"
        >
          {title}
        </p>
        {actions ? (
          <div className="flex shrink-0 items-center gap-sm">{actions}</div>
        ) : null}
        <span className={phoneSlot ? "hidden md:contents" : "contents"}>
          {heart}
        </span>
      </div>
      {phoneSlot && createPortal(heart, phoneSlot)}
      <div ref={bodyRef} className="flex flex-col gap-xl">
        {children}
      </div>
    </div>
  );
}

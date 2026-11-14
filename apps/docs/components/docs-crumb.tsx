"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/registry/werewolf/ui/breadcrumb";

export function DocsCrumb({
  section,
  label,
}: {
  section: string;
  label: string;
}) {
  const pathname = usePathname();
  const ref = React.useRef<HTMLElement>(null);
  const [title, setTitle] = React.useState("");

  React.useEffect(() => {
    const bar = ref.current?.closest<HTMLElement>("[data-slot=docs-bar]");
    const article = document.querySelector<HTMLElement>("[data-docs-content]");
    if (!bar || !article) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const heading = article.querySelector("h1");
      const covered = heading
        ? heading.getBoundingClientRect().bottom <=
          bar.getBoundingClientRect().bottom
        : false;
      const text = covered ? (heading?.textContent?.trim() ?? "") : "";
      const next = text === section ? "" : text;
      setTitle((current) => (current === next ? current : next));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    const observer = new MutationObserver(schedule);
    observer.observe(article, {
      subtree: true,
      childList: true,
      characterData: true,
    });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [pathname, section]);

  return (
    <Breadcrumb
      ref={ref}
      aria-label={label}
      data-slot="docs-crumb"
      className="min-w-0 flex-1"
    >
      <BreadcrumbList className="flex-nowrap">
        <BreadcrumbItem className="shrink-0 font-medium">
          {section}
        </BreadcrumbItem>
        {title && (
          <>
            <BreadcrumbSeparator className="transition-opacity duration-fast ease-enter starting:opacity-0" />
            <BreadcrumbItem className="min-w-0 transition-[opacity,translate] duration-fast ease-enter starting:opacity-0 motion-safe:starting:translate-y-(--spacing-xs)">
              <BreadcrumbPage className="truncate">{title}</BreadcrumbPage>
            </BreadcrumbItem>
          </>
        )}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

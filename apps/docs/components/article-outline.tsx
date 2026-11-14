"use client";

import * as React from "react";

import { cn } from "@/registry/werewolf/lib/utils";
import { useReading, type Outline } from "@/components/on-this-page";

const linkClassName = [
  "block rounded-inner py-xs text-sm text-text-secondary transition-control duration-fast ease-standard",
  "outline-hidden hover:text-text-primary focus-visible:focus-ring",
  "aria-[current=true]:text-text-accent",
].join(" ");

export function ArticleOutline({
  sections,
  label,
}: {
  sections: Outline;
  label: string;
}) {
  const entries = React.useMemo(
    () =>
      sections.flatMap((s) => [
        { id: s.id, title: s.title, nested: false },
        ...(s.children ?? []).map((c) => ({
          id: c.id,
          title: c.title,
          nested: true,
        })),
      ]),
    [sections],
  );
  const ids = React.useMemo(() => entries.map((e) => e.id), [entries]);
  const { active } = useReading(ids);
  const [clicked, setClicked] = React.useState<string | undefined>();
  const current = clicked ?? ids[active];

  React.useEffect(() => setClicked(undefined), [active]);

  return (
    <nav aria-label={label}>
      <ul className="flex flex-col">
        {entries.map((e) => (
          <li key={e.id}>
            <a
              href={`#${e.id}`}
              aria-current={current === e.id ? "true" : undefined}
              onClick={() => setClicked(e.id)}
              className={cn(linkClassName, e.nested && "ps-md")}
            >
              {e.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

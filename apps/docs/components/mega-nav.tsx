"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconArrowRight, IconChevronDown } from "@tabler/icons-react";

import { cn } from "@/registry/werewolf/lib/utils";
import { LinkPending } from "@/components/nav-pending";
import { GROUP_ICONS } from "@/lib/group-icons";
import { parsePathname, writeLangCookie, type Lang } from "@/lib/i18n";
import type { ComponentGroup, NavGroup } from "@/lib/nav";
import { publicPath } from "@/lib/site-zone";
import { Separator } from "@/registry/werewolf/ui/separator";
import { LogoMark } from "./logo-mark";

export type MegaNavComponentGroup = {
  group: ComponentGroup;
  label: string;
  count: string;
  href: string;
  items: { title: string; href: string }[];
};

export type MegaNavProps = {
  lang: Lang;
  label: string;
  home: { href: string; label: string };
  docs: { label: string; groups: NavGroup[] };
  components: {
    label: string;
    groups: MegaNavComponentGroup[];
    all: { label: string; href: string };
  };
  pro: { label: string; href: string };
  actions?: React.ReactNode;
};

type Section = "docs" | "components";
type Size = { width: number; height: number };

const OPEN_DELAY = 60;
const CLOSE_DELAY = 160;

const itemClassName = [
  "relative inline-flex h-element-md items-center gap-xs rounded-element px-md font-sans text-sm font-medium text-text-secondary",
  "transition-control duration-fast ease-standard",
  "outline-hidden hover:overlay-hover hover:text-text-primary focus-visible:focus-ring",
  "data-current:text-text-primary aria-expanded:text-text-primary aria-expanded:overlay-hover",
].join(" ");

const panelLinkClassName = [
  "relative flex min-h-element-md items-center rounded-element px-sm text-sm text-text-secondary",
  "transition-control duration-fast ease-standard",
  "outline-hidden hover:overlay-hover hover:text-text-primary focus-visible:focus-ring",
  "aria-[current=page]:text-text-primary aria-[current=page]:font-medium",
].join(" ");

function useSize(ref: React.RefObject<HTMLElement | null>) {
  const [size, setSize] = React.useState<Size>({ width: 0, height: 0 });
  React.useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const next = { width: element.offsetWidth, height: element.offsetHeight };
      setSize((current) =>
        current.width === next.width && current.height === next.height
          ? current
          : next,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}

export function MegaNav({
  lang,
  label,
  home,
  docs,
  components,
  pro,
  actions,
}: MegaNavProps) {
  const pathname = usePathname() ?? "/";
  const { path } = parsePathname(publicPath(pathname));
  const [open, setOpen] = React.useState<Section | null>(null);
  const [shown, setShown] = React.useState<Section>("docs");
  const timer = React.useRef<number | undefined>(undefined);
  const root = React.useRef<HTMLElement>(null);
  const bar = React.useRef<HTMLDivElement>(null);
  const docsPanel = React.useRef<HTMLDivElement>(null);
  const componentsPanel = React.useRef<HTMLDivElement>(null);
  const triggers = {
    docs: React.useRef<HTMLButtonElement>(null),
    components: React.useRef<HTMLButtonElement>(null),
  };
  const barSize = useSize(bar);
  const panelSizes = {
    docs: useSize(docsPanel),
    components: useSize(componentsPanel),
  };
  const panelId = React.useId();

  const clearTimer = () => window.clearTimeout(timer.current);
  const show = (section: Section) => {
    setShown(section);
    setOpen(section);
  };
  const openSoon = (section: Section) => {
    clearTimer();
    timer.current = window.setTimeout(
      () => show(section),
      open ? 0 : OPEN_DELAY,
    );
  };
  const closeSoon = () => {
    clearTimer();
    timer.current = window.setTimeout(() => setOpen(null), CLOSE_DELAY);
  };
  const close = (focusTrigger = false) => {
    clearTimer();
    const section = open;
    setOpen(null);
    if (focusTrigger && section) triggers[section].current?.focus();
  };

  React.useEffect(() => setOpen(null), [pathname]);
  React.useEffect(() => clearTimer, []);

  React.useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const panel = panelSizes[shown];
  const size: Size = open
    ? {
        width: Math.max(barSize.width, panel.width),
        height: barSize.height + panel.height,
      }
    : barSize;

  const current = (match: string) =>
    path === match || path.startsWith(`${match}/`);
  const trigger = (section: Section, text: string) => (
    <button
      ref={triggers[section]}
      type="button"
      aria-expanded={open === section}
      aria-controls={`${panelId}-${section}`}
      data-current={current(`/${section}`) ? "" : undefined}
      className={itemClassName}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") openSoon(section);
      }}
      onClick={() => (open === section ? close() : show(section))}
    >
      {text}
      <IconChevronDown
        size={16}
        aria-hidden
        className={cn(
          "text-icon-secondary transition-[rotate] duration-medium ease-standard motion-reduce:transition-none",
          open === section && "rotate-180",
        )}
      />
    </button>
  );

  return (
    <nav
      ref={root}
      aria-label={label}
      className="relative"
      style={{
        width: barSize.width || undefined,
        height: barSize.height || undefined,
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") closeSoon();
      }}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse" && open) clearTimer();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          close(true);
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setOpen(null);
      }}
    >
      <div
        data-slot="mega-nav-shell"
        data-open={open ? "" : undefined}
        className={cn(
          "absolute top-0 left-1/2 flex -translate-x-1/2 flex-col overflow-clip material-thick shadow-low",
          "box-content rounded-[calc(var(--radius-element)+var(--spacing-xs)+var(--border-width))]",
          "transition-[width,height,box-shadow] duration-medium ease-enter motion-reduce:transition-none",
          "data-open:shadow-high",
        )}
        style={size.width ? size : undefined}
      >
        <div
          ref={bar}
          data-slot="mega-nav-bar"
          className="mx-auto flex w-max shrink-0 items-center gap-2xs p-xs"
        >
          <Link
            href={home.href}
            aria-label={home.label}
            className="relative flex size-element-md items-center justify-center rounded-element outline-hidden focus-visible:focus-ring"
          >
            <LogoMark className="size-6" />
          </Link>
          {trigger("docs", docs.label)}
          {trigger("components", components.label)}
          <a
            href={pro.href}
            className={itemClassName}
            onClick={() => writeLangCookie(lang)}
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse" && open) closeSoon();
            }}
          >
            {pro.label}
          </a>
          {actions && (
            <>
              <Separator orientation="vertical" className="mx-xs h-4 self-center" />
              <div data-slot="mega-nav-actions" className="flex items-center gap-2xs">
                {actions}
              </div>
            </>
          )}
        </div>

        <MegaPanel
          ref={docsPanel}
          id={`${panelId}-docs`}
          active={open === "docs"}
          top={barSize.height}
          label={docs.label}
        >
          <div className="grid w-[40rem] grid-cols-4 gap-md">
            {docs.groups.map((group) => (
              <div key={group.label} className="flex flex-col gap-xs">
                <p className="px-sm text-xs font-medium text-text-tertiary">
                  {group.label}
                </p>
                <ul className="flex flex-col">
                  {group.items.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={
                          pathname === item.href ? "page" : undefined
                        }
                        className={panelLinkClassName}
                      >
                        {item.title}
                        <LinkPending href={item.href} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </MegaPanel>

        <MegaPanel
          ref={componentsPanel}
          id={`${panelId}-components`}
          active={open === "components"}
          top={barSize.height}
          label={components.label}
        >
          <div className="flex w-[44rem] flex-col gap-md">
            <ul className="grid grid-cols-4 gap-x-md gap-y-lg">
              {components.groups.map((group) => {
                const Icon = GROUP_ICONS[group.group];
                return (
                  <li key={group.group} className="flex flex-col gap-xs">
                    <Link
                      href={group.href}
                      className={cn(
                        panelLinkClassName,
                        "gap-sm font-medium text-text-primary",
                      )}
                    >
                      <Icon
                        size={16}
                        aria-hidden
                        className="text-icon-secondary"
                      />
                      {group.label}
                    </Link>
                    <ul className="flex flex-col">
                      {group.items.map((item) => (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            aria-current={
                              pathname === item.href ? "page" : undefined
                            }
                            className={cn(
                              panelLinkClassName,
                              "min-h-element-sm",
                            )}
                          >
                            {item.title}
                            <LinkPending href={item.href} />
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <p className="px-sm text-xs text-text-tertiary">
                      {group.count}
                    </p>
                  </li>
                );
              })}
            </ul>
            <Link
              href={components.all.href}
              className={cn(
                panelLinkClassName,
                "justify-between rounded-element bg-background-sunken px-md text-text-primary",
              )}
            >
              {components.all.label}
              <IconArrowRight
                size={16}
                aria-hidden
                className="text-icon-secondary rtl:rotate-180"
              />
            </Link>
          </div>
        </MegaPanel>
      </div>
    </nav>
  );
}

function MegaPanel({
  ref,
  id,
  active,
  top,
  label,
  children,
}: {
  ref: React.Ref<HTMLDivElement>;
  id: string;
  active: boolean;
  top: number;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div
      ref={ref}
      id={id}
      role="region"
      aria-label={label}
      inert={!active}
      data-active={active ? "" : undefined}
      className={cn(
        "absolute left-1/2 w-max -translate-x-1/2 p-xs",
        "opacity-0 transition-[opacity,translate] duration-medium ease-enter motion-reduce:transition-none",
        "motion-safe:translate-y-[calc(var(--spacing-sm)*-1)]",
        "data-active:translate-y-0 data-active:opacity-100",
        !active && "pointer-events-none",
      )}
      style={{ top }}
    >
      {children}
    </div>
  );
}

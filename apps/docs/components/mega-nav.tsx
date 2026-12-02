"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconArrowRight,
  IconBolt,
  IconChevronDown,
  IconChevronRight,
  IconLayoutDashboard,
  IconPuzzle,
  IconSparkles,
  type TablerIcon,
} from "@tabler/icons-react";

import { cn } from "@/registry/werewolf/lib/utils";
import { LinkPending } from "@/components/nav-pending";
import { GROUP_ICONS } from "@/lib/group-icons";
import { parsePathname, writeLangCookie, type Lang } from "@/lib/i18n";
import type { ComponentGroup, NavGroup } from "@/lib/nav";
import { publicPath } from "@/lib/site-zone";
import type { ZoneKind, ZoneLink } from "@/lib/zone-menu";
import { Button } from "@/registry/werewolf/ui/button";
import { Separator } from "@/registry/werewolf/ui/separator";
import { LogoMark } from "./logo-mark";
import { menuShellRadiusClassName } from "@/site-kit/chrome";

export type MegaNavComponentGroup = {
  group: ComponentGroup;
  label: string;
  href: string;
  items: { title: string; href: string }[];
};

/** What the connected Pro zone's menu adds to the "Pro" item (see lib/zone-menu.ts). */
export type MegaNavProMenu = {
  all: ZoneLink;
  kinds: ZoneKind[];
  buy: { label: string; href: string };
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
  pro: { label: string; href: string; menu?: MegaNavProMenu | null };
  actions?: React.ReactNode;
};

type Section = "docs" | "components" | "pro";
type Size = { width: number; height: number };

const OPEN_DELAY = 60;
const CLOSE_DELAY = 160;
/** Lines of one detail pane (group names count), three columns of at most ten. Past it the "all" link takes over. */
const PANE_LINES = 30;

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

// The panel is centered on the bar, so both sides use the larger safe inset or a notch still covers it.
const submenuWidthClassName =
  "max-w-[calc(100vw-2*(max(var(--spacing-safe-left),var(--spacing-safe-right))+var(--spacing-md)+var(--spacing-xs)))]";
const submenuHeightClassName =
  "max-h-[calc(100dvh-var(--site-header-height,3.5rem)-var(--spacing-safe-bottom)-var(--spacing-md))] overflow-y-auto overscroll-contain";

// The pane beside a folder follows hover and focus.
const railClassName = [
  "relative flex min-h-element-md items-center gap-md rounded-element px-md font-sans text-sm font-medium text-text-primary",
  "transition-control duration-fast ease-standard",
  "outline-hidden hover:overlay-hover focus-visible:focus-ring",
  "data-active:overlay-hover",
].join(" ");

const KIND_ICONS: Record<string, TablerIcon> = {
  screens: IconLayoutDashboard,
  blocks: IconPuzzle,
  effects: IconSparkles,
};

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

type RailGroup = { label?: string; items: { title: string; href: string }[] };
type RailRow = {
  id: string;
  label: string;
  href: string;
  icon: React.ReactNode;
  /** The link at the end of the pane's heading, when the row's own page is not enough. */
  all?: ZoneLink;
  groups: RailGroup[];
};

type NavLinkProps = Omit<React.ComponentProps<typeof Link>, "href"> & { href: string; zone: boolean };

// Docs and components are this app (pending state included); the Pro zone is another app, so those are plain anchors.
function NavLink({ zone, href, children, ...props }: NavLinkProps) {
  return zone ? (
    <a href={href} {...props}>
      {children}
    </a>
  ) : (
    <Link href={href} {...props}>
      {children}
      <LinkPending href={href} />
    </Link>
  );
}

/** The lines of one pane, cut at PANE_LINES. A group name never ends a column alone, so it goes with its first item. */
function paneLines(groups: RailGroup[]) {
  const lines: ({ kind: "label"; text: string } | { kind: "item"; title: string; href: string })[] = [];
  for (const group of groups) {
    if (lines.length + (group.label ? 2 : 1) > PANE_LINES) break;
    if (group.label) lines.push({ kind: "label", text: group.label });
    for (const item of group.items) {
      if (lines.length >= PANE_LINES) break;
      lines.push({ kind: "item", ...item });
    }
  }
  return lines;
}

/**
 * Big folders on the left, what is in the one under the pointer on the right. Every pane stays in the markup
 * (`hidden` while it is not shown) so the links exist before the first hover and the keyboard skips the rest.
 */
function RailPanel({
  rows,
  zone,
  open,
  pathname,
  onNavigate,
  footer,
}: {
  rows: RailRow[];
  zone: boolean;
  open: boolean;
  pathname: string;
  onNavigate: () => void;
  footer: React.ReactNode;
}) {
  const [active, setActive] = React.useState(0);
  const rail = React.useRef<HTMLUListElement>(null);
  const detail = React.useRef<HTMLDivElement>(null);
  // Reset while rendering, not in an effect, so no frame shows the old folder when the panel opens again.
  const [wasOpen, setWasOpen] = React.useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) setActive(0);
  }

  const move = (event: React.KeyboardEvent, from: number) => {
    const to = event.key === "ArrowDown" ? from + 1 : event.key === "ArrowUp" ? from - 1 : null;
    if (to !== null) {
      event.preventDefault();
      rail.current?.querySelectorAll<HTMLElement>("a")[(to + rows.length) % rows.length]?.focus();
    } else if (event.key === "ArrowRight") {
      const first = detail.current?.querySelector<HTMLElement>("[data-pane]:not([hidden]) a");
      if (first) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  return (
    <div className={cn("flex w-[52rem] flex-col gap-xs", submenuWidthClassName)}>
      <div className="flex min-h-72">
        <ul ref={rail} className="flex w-56 shrink-0 flex-col gap-2xs border-e border-border pe-xs">
          {rows.map((row, index) => (
            <li key={row.id}>
              <NavLink
                zone={zone}
                href={row.href}
                onClick={onNavigate}
                data-active={active === index ? "" : undefined}
                className={railClassName}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") setActive(index);
                }}
                onFocus={() => setActive(index)}
                onKeyDown={(event) => move(event, index)}
              >
                <span aria-hidden className="text-icon-secondary">
                  {row.icon}
                </span>
                <span className="flex-1">{row.label}</span>
                <IconChevronRight
                  size={16}
                  aria-hidden
                  className={cn("text-icon-secondary rtl:rotate-180", active !== index && "opacity-0")}
                />
              </NavLink>
            </li>
          ))}
        </ul>
        <div ref={detail} className="min-w-0 flex-1 ps-md">
          {rows.map((row, index) => {
            const lines = paneLines(row.groups);
            return (
              <div key={row.id} data-pane={row.id} hidden={active !== index} className="flex flex-col gap-sm">
                <div className="flex min-h-element-md items-center justify-between gap-md px-sm">
                  <p className="text-sm font-medium text-text-primary">{row.label}</p>
                  {row.all && (
                    <NavLink
                      zone={zone}
                      href={row.all.href}
                      onClick={onNavigate}
                      className="relative inline-flex items-center gap-xs rounded-element text-xs text-text-secondary outline-hidden hover:text-text-primary focus-visible:focus-ring"
                    >
                      {row.all.title}
                      <IconArrowRight size={16} aria-hidden className="rtl:rotate-180" />
                    </NavLink>
                  )}
                </div>
                <ul className="columns-3 gap-x-sm">
                  {lines.map((line) =>
                    line.kind === "label" ? (
                      <li key={`label-${line.text}`} className="break-after-avoid px-sm pt-sm pb-2xs text-xs font-medium text-text-tertiary first:pt-0">
                        {line.text}
                      </li>
                    ) : (
                      <li key={line.href} className="break-inside-avoid">
                        <NavLink
                          zone={zone}
                          href={line.href}
                          onClick={onNavigate}
                          aria-current={pathname === line.href ? "page" : undefined}
                          className={cn(panelLinkClassName, "min-h-element-sm")}
                        >
                          {line.title}
                        </NavLink>
                      </li>
                    ),
                  )}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
      {footer}
    </div>
  );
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
  const proPanel = React.useRef<HTMLDivElement>(null);
  const triggers = {
    docs: React.useRef<HTMLButtonElement>(null),
    components: React.useRef<HTMLButtonElement>(null),
    pro: React.useRef<HTMLButtonElement>(null),
  };
  const barSize = useSize(bar);
  const panelSizes = {
    docs: useSize(docsPanel),
    components: useSize(componentsPanel),
    pro: useSize(proPanel),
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
          // Closed: a solid pill, so it does not stack a second backdrop blur on the header fade.
          // Open: the panel hangs below the bar and uses the thick material.
          "absolute top-0 left-1/2 flex -translate-x-1/2 flex-col overflow-clip shadow-low",
          open ? "material-thick" : "border border-border bg-background-surface",
          "max-w-[calc(100vw-2*(max(var(--spacing-safe-left),var(--spacing-safe-right))+var(--spacing-md)))]",
          "box-content",
          menuShellRadiusClassName,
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
            <LogoMark followRadius className="size-6" />
          </Link>
          {trigger("docs", docs.label)}
          {trigger("components", components.label)}
          {pro.menu ? (
            trigger("pro", pro.label)
          ) : (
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
          )}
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
          <div className={cn("grid w-[40rem] grid-cols-4 gap-md", submenuWidthClassName)}>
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
          <RailPanel
            rows={components.groups.map((group) => {
              const Icon = GROUP_ICONS[group.group];
              return {
                id: group.group,
                label: group.label,
                href: group.href,
                icon: <Icon size={20} />,
                groups: [{ items: group.items }],
              };
            })}
            zone={false}
            open={open === "components"}
            pathname={pathname}
            onNavigate={() => close()}
            footer={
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
            }
          />
        </MegaPanel>

        {pro.menu && (
          <MegaPanel
            ref={proPanel}
            id={`${panelId}-pro`}
            active={open === "pro"}
            top={barSize.height}
            label={pro.label}
          >
            <RailPanel
              rows={pro.menu.kinds.map((kind) => {
                const Icon = KIND_ICONS[kind.id] ?? IconPuzzle;
                return {
                  id: kind.id,
                  label: kind.label,
                  href: kind.all.href,
                  icon: <Icon size={20} />,
                  all: kind.all,
                  groups: kind.groups,
                };
              })}
              zone
              open={open === "pro"}
              pathname={pathname}
              onNavigate={() => {
                writeLangCookie(lang);
                close();
              }}
              footer={
                <div className="flex items-center gap-sm">
                  <a
                    href={pro.menu.all.href}
                    onClick={() => writeLangCookie(lang)}
                    className={cn(
                      panelLinkClassName,
                      "flex-1 justify-between rounded-element bg-background-sunken px-md text-text-primary",
                    )}
                  >
                    {pro.menu.all.title}
                    <IconArrowRight
                      size={16}
                      aria-hidden
                      className="text-icon-secondary rtl:rotate-180"
                    />
                  </a>
                  <Button asChild size="md" variant="glossy">
                    <a href={pro.menu.buy.href} onClick={() => writeLangCookie(lang)}>
                      <IconBolt size={16} />
                      {pro.menu.buy.label}
                    </a>
                  </Button>
                </div>
              }
            />
          </MegaPanel>
        )}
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
        submenuHeightClassName,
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

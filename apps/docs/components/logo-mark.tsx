import { cn } from "@/registry/werewolf/lib/utils"

/**
 * Werewolf logo mark: a dot-matrix wolf head in white on a black rounded tile.
 * The tile is always black and the dots always white, in both themes, so the mark reads the same everywhere.
 * Keep it identical to app/icon.svg. On hover or keyboard focus of its link the dots pop out and back in
 * (`[data-slot="logo-mark"]` in app/globals.css); at rest and under reduced motion it stands still.
 * `followRadius` is the header tile: a square clipped by radius-element, so the preset changes the corner.
 * Everywhere else keeps the icon's fixed corner.
 */
export function LogoMark({ className, followRadius = false }: { className?: string; followRadius?: boolean }) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      data-slot="logo-mark"
      className={cn("size-5 shrink-0", followRadius && "overflow-hidden rounded-element", className)}
    >
      <rect width="100" height="100" rx={followRadius ? 0 : 22} fill="#000000" />
      <g fill="#ffffff">
        <circle cx="24.26" cy="19.97" r="3.3" />
        <circle cx="75.74" cy="19.97" r="3.3" />
        <circle cx="24.26" cy="28.55" r="3.3" />
        <circle cx="32.84" cy="28.55" r="3.3" />
        <circle cx="67.16" cy="28.55" r="3.3" />
        <circle cx="75.74" cy="28.55" r="3.3" />
        <circle cx="24.26" cy="37.13" r="3.3" />
        <circle cx="32.84" cy="37.13" r="3.3" />
        <circle cx="41.42" cy="37.13" r="3.3" />
        <circle cx="50" cy="37.13" r="3.3" />
        <circle cx="58.58" cy="37.13" r="3.3" />
        <circle cx="67.16" cy="37.13" r="3.3" />
        <circle cx="75.74" cy="37.13" r="3.3" />
        <circle cx="24.26" cy="45.71" r="3.3" />
        <circle cx="41.42" cy="45.71" r="3.3" />
        <circle cx="50" cy="45.71" r="3.3" />
        <circle cx="58.58" cy="45.71" r="3.3" />
        <circle cx="75.74" cy="45.71" r="3.3" />
        <circle cx="24.26" cy="54.29" r="3.3" />
        <circle cx="32.84" cy="54.29" r="3.3" />
        <circle cx="41.42" cy="54.29" r="3.3" />
        <circle cx="50" cy="54.29" r="3.3" />
        <circle cx="58.58" cy="54.29" r="3.3" />
        <circle cx="67.16" cy="54.29" r="3.3" />
        <circle cx="75.74" cy="54.29" r="3.3" />
        <circle cx="32.84" cy="62.87" r="3.3" />
        <circle cx="41.42" cy="62.87" r="3.3" />
        <circle cx="50" cy="62.87" r="3.3" />
        <circle cx="58.58" cy="62.87" r="3.3" />
        <circle cx="67.16" cy="62.87" r="3.3" />
        <circle cx="41.42" cy="71.45" r="3.3" />
        <circle cx="50" cy="71.45" r="3.3" />
        <circle cx="58.58" cy="71.45" r="3.3" />
        <circle cx="50" cy="80.03" r="3.3" />
      </g>
    </svg>
  )
}

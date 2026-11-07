"use client"

import * as React from "react"
import { IconHeart, IconHeartFilled } from "@tabler/icons-react"

import { Button } from "@/registry/werewolf/ui/button"
import { cn } from "@/registry/werewolf/lib/utils"
import { prefersReducedMotion, motionTokens } from "@/lib/card-motion"
import { toggleFavorite, useIsFavorite, type Favorite } from "@/lib/favorites"
import { toastFavorite } from "@/lib/action-toasts"

/**
 * Saves a component or Pro item to the favorites, or removes it. A toggle button (aria-pressed) named for its item, so
 * a row of cards reads "Save Button", "Save Card". The filled heart is the on state.
 */
export function FavoriteButton({
  entry,
  saveLabel,
  removeLabel,
  size = "md",
  className,
}: {
  entry: Omit<Favorite, "savedAt">
  /** "Save Button to favorites" */
  saveLabel: string
  /** "Remove Button from favorites" */
  removeLabel: string
  size?: "sm" | "md" | "lg"
  className?: string
}) {
  const saved = useIsFavorite(entry.id)
  const iconRef = React.useRef<HTMLSpanElement>(null)
  const onClick = (event: React.MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    const nowSaved = toggleFavorite(entry)
    // Undo presses the heart again for the user, so a save or remove made by mistake is one press away.
    toastFavorite({ saved: nowSaved, title: entry.title, undo: () => void toggleFavorite(entry) })
    // A saved item answers with a small pop of the heart; a keyboard press on the same button does too, since saving
    // is not something done many times a minute.
    if (nowSaved && !prefersReducedMotion() && iconRef.current) {
      const t = motionTokens()
      iconRef.current.animate([{ transform: "scale(1)" }, { transform: "scale(1.3)" }, { transform: "scale(1)" }], {
        duration: t.medium,
        easing: t.standard,
      })
    }
  }
  return (
    <Button
      type="button"
      variant="secondary"
      size={size}
      iconOnly
      aria-pressed={saved}
      aria-label={saved ? removeLabel : saveLabel}
      onClick={onClick}
      className={cn("relative", saved && "[&_svg]:text-icon-accent", className)}
    >
      <span ref={iconRef} className="inline-flex">
        {saved ? <IconHeartFilled size={16} aria-hidden /> : <IconHeart size={16} aria-hidden />}
      </span>
    </Button>
  )
}

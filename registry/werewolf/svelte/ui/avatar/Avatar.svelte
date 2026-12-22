<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import {
    STATUS,
    avatarImageClassName,
    avatarStatusClassName,
    avatarStatusDotClassName,
    avatarStatusRimClassName,
    avatarVariants,
    hueFromName,
    initialsFromName,
    type AvatarProps,
  } from "."

  let { variant = "soft", color, shape = "circle", size = "md", src, alt, name, delayMs, status, statusLabel, class: className, children, ...rest }: AvatarProps = $props()

  const hue = $derived(color ?? (name ? hueFromName(name) : "gray"))
  const statusName = $derived(status ? (statusLabel ?? STATUS[status].label) : "")
  const label = $derived(alt && status ? `${alt}, ${statusName}` : alt)
  // An empty alt hides the avatar, but a status is not written next to it, so it stays readable on its own.
  const hidden = $derived(!alt && !status)

  // The photo shows once it has loaded; until then, and when it fails, the fallback does. With delayMs the fallback
  // waits that long, so a fast photo never flashes the initials.
  let loaded = $state(false)
  let waited = $state(false)
  $effect(() => {
    loaded = false
    if (!src) return
    const image = new Image()
    image.onload = () => (loaded = true)
    image.src = src
    return () => (image.onload = null)
  })
  $effect(() => {
    waited = !src || delayMs === undefined
    if (waited) return
    const timer = setTimeout(() => (waited = true), delayMs)
    return () => clearTimeout(timer)
  })
</script>

<!-- The name sits on the root, so it is the same for the photo and the initials, and the initials are never read out
     letter by letter. alt="" hides the avatar instead. -->
<span
  data-slot="avatar"
  {...rest}
  data-variant={variant}
  data-color={hue}
  data-shape={shape}
  data-size={size}
  data-status={status}
  role={alt ? "img" : undefined}
  aria-label={label || undefined}
  aria-hidden={hidden || undefined}
  class={cn(avatarVariants({ variant, color: hue, shape, size }), className)}
>
  {#if src && loaded}
    <img data-slot="avatar-image" {src} alt="" role="presentation" class={avatarImageClassName} />
  {:else if waited}
    <span data-slot="avatar-fallback" aria-hidden={!alt && status ? true : undefined} class="inline-flex size-full items-center justify-center overflow-hidden rounded-[inherit]">
      {#if children}{@render children()}{:else if name}{initialsFromName(name)}{/if}
    </span>
  {/if}
  {#if status}
    <span data-slot="avatar-status" aria-hidden="true" class={avatarStatusClassName}>
      <span class={avatarStatusRimClassName}></span>
      <span class={cn(avatarStatusDotClassName, STATUS[status].className)}></span>
    </span>
  {/if}
  {#if status && !alt}<span class="sr-only">{statusName}</span>{/if}
</span>

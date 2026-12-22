<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { Avatar, avatarVariants } from "@/registry/werewolf/svelte/ui/avatar"
  import { OVERLAP, avatarStackItemClassName, avatarStackRootClassName, type AvatarStackProps } from "."

  let { avatars, avatar, max = 3, size: sizeProp, label, class: className, ...rest }: AvatarStackProps = $props()

  const layout = $derived.by(() => {
    const first = avatars[0]?.size
    const size: "sm" | "md" | "lg" = sizeProp ?? (first === "sm" || first === "lg" ? first : "md")
    const shown = avatars.slice(0, Math.max(1, max)).map((props, index) => ({ props, index }))
    return { size, shown: shown.reverse(), rest: avatars.length - shown.length }
  })
</script>

<div
  data-slot="avatar-stack"
  {...rest}
  data-size={layout.size}
  role={label ? "img" : undefined}
  aria-label={label || undefined}
  aria-hidden={label ? undefined : true}
  class={cn(avatarStackRootClassName, className)}
>
  {#if layout.rest > 0}
    <span data-slot="avatar-stack-item" class={cn(avatarStackItemClassName, OVERLAP[layout.size])}>
      <span data-slot="avatar-stack-more" class={cn(avatarVariants({ size: layout.size, color: "gray" }), "tabular-nums")}>+{layout.rest}</span>
    </span>
  {/if}
  {#each layout.shown as { props, index } (index)}
    <span data-slot="avatar-stack-item" class={cn(avatarStackItemClassName, OVERLAP[layout.size])}>
      {#if avatar}{@render avatar(props, index)}{:else}<Avatar size={layout.size} {...props} />{/if}
    </span>
  {/each}
</div>

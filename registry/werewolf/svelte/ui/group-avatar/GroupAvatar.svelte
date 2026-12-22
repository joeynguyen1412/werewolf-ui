<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { avatarImageClassName, avatarVariants } from "@/registry/werewolf/svelte/ui/avatar"
  import { DEFAULT_HUES, PLACE, RING, SIZES, WHOLE_TEXT, firstLetter, groupAvatarRootClassName, groupAvatarTileClassName, type GroupAvatarProps } from "."

  let { members, alt, size = "md", class: className, ...rest }: GroupAvatarProps = $props()
  const many = $derived(members.length > 4)
  const shown = $derived(members.slice(0, many ? 3 : 4))
  const tiles = $derived(shown.length + (many ? 1 : 0))
  // In the 24px square a small circle is narrower than a letter, so it shows its color alone.
  const letters = $derived(size !== "sm" || tiles === 1)
  // A small circle in the 40px square holds two characters, in the 32px one a single digit.
  const more = $derived.by(() => {
    const left = members.length - 3
    if (!letters) return ""
    if (size === "lg") return left > 9 ? "9+" : `+${left}`
    return left > 9 ? "+" : String(left)
  })
</script>

<div
  {...rest}
  data-slot="group-avatar"
  data-size={size}
  data-count={tiles}
  role={alt ? "img" : undefined}
  aria-label={alt || undefined}
  aria-hidden={alt ? undefined : true}
  class={cn(groupAvatarRootClassName, SIZES[size], className)}
>
  {#each shown as member, index (`${index}${member.name}`)}
    <span
      data-slot="group-avatar-tile"
      class={cn(
        avatarVariants({ color: member.color ?? DEFAULT_HUES[index % DEFAULT_HUES.length], size }),
        groupAvatarTileClassName,
        PLACE[tiles][index],
        tiles === 1 ? WHOLE_TEXT[size] : RING,
      )}
    >
      {#if member.src}<img src={member.src} alt="" class={avatarImageClassName} />{:else if letters}{firstLetter(member)}{/if}
    </span>
  {/each}
  {#if many}
    <span data-slot="group-avatar-tile" data-more="" class={cn(avatarVariants({ color: "gray", size }), groupAvatarTileClassName, PLACE[4][3], RING, "tabular-nums")}>{more}</span>
  {/if}
</div>

<script lang="ts">
  import IconX from "@tabler/icons-svelte-runes/icons/x"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { tokenAvatarClassName, tokenDisabledClassName, tokenRemoveClassName, tokenSwatchClassName, tokenVariants, type TokenProps } from "."

  let { color = "pink", swatch, disabled, removeLabel, onRemove, class: className, children, avatar, ...rest }: TokenProps = $props()
</script>

<span
  {...rest}
  data-slot="token"
  data-color={color}
  data-disabled={disabled ? "" : undefined}
  aria-disabled={disabled || undefined}
  class={cn(tokenVariants({ color }), disabled && tokenDisabledClassName, className)}
>
  {#if avatar}<span data-slot="token-avatar" aria-hidden="true" class={tokenAvatarClassName}>{@render avatar()}</span>{/if}
  {#if swatch}<span data-slot="token-swatch" aria-hidden="true" class={tokenSwatchClassName} style:background-color={swatch}></span>{/if}
  {@render children?.()}
  {#if removeLabel && !disabled}
    <button type="button" data-slot="token-remove" aria-label={removeLabel} class={tokenRemoveClassName} onclick={(event) => onRemove?.(event)}>
      <IconX size={12} />
    </button>
  {/if}
</span>

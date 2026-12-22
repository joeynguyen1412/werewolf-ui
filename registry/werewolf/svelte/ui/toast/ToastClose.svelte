<script lang="ts">
  import { getContext } from "svelte"
  import type { ClassValue, HTMLButtonAttributes } from "svelte/elements"
  import IconX from "@tabler/icons-svelte-runes/icons/x"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { DEFAULT_LABELS, toastCloseClassName, toastCloseKey, toastLabelsKey, type ToastLabelsContext } from "."

  let { class: className, onclick, ...rest }: Omit<HTMLButtonAttributes, "class" | "children"> & { class?: ClassValue } = $props()
  const labels = getContext<ToastLabelsContext | undefined>(toastLabelsKey)
  const close = getContext<(() => void) | undefined>(toastCloseKey)

  function press(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
    onclick?.(event)
    if (!event.defaultPrevented) close?.()
  }
</script>

<!-- Left out of what screen readers hear when the toast arrives: its name is a word, not news. -->
<button data-slot="toast-close" {...rest} type="button" data-toast-announce-exclude="" class={cn(toastCloseClassName, className)} onclick={press}>
  <IconX size={16} aria-hidden="true" />
  <span class="sr-only">{labels?.words.dismiss ?? DEFAULT_LABELS.dismiss}</span>
</button>

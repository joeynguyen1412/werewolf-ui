<script lang="ts">
  import IconLoader2 from "@tabler/icons-svelte-runes/icons/loader-2"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { SPINNER_ICON_SIZE, spinnerVariants, type SpinnerProps } from "."

  let { tone = "secondary", size = "md", label = "Loading", class: className, ...rest }: SpinnerProps = $props()
</script>

<span {...rest} role="status" data-slot="spinner" data-size={size} class={cn(spinnerVariants({ tone, size }), className)}>
  <IconLoader2 size={SPINNER_ICON_SIZE[size]} aria-hidden="true" class="motion-safe:animate-spin" />
  <span class="sr-only">{label}</span>
</span>

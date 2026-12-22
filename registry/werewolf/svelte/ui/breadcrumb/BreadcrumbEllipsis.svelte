<script lang="ts">
  import IconDots from "@tabler/icons-svelte-runes/icons/dots"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { breadcrumbEllipsisClassName, type BreadcrumbPartProps } from "."

  // Stands for the steps left out of a long path. Put it in a menu trigger to list them; the trigger takes the name.
  let { class: className, ...rest }: BreadcrumbPartProps = $props()
</script>

<span {...rest} data-slot="breadcrumb-ellipsis" aria-hidden="true" class={cn(breadcrumbEllipsisClassName, className)}>
  <IconDots size={16} />
</span>

<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { breadcrumbPageClassName, type BreadcrumbPartProps } from "."

  // The page the user is on: text, not a link.
  let { class: className, children, ...rest }: BreadcrumbPartProps = $props()
</script>

<span data-slot="breadcrumb-page" {...rest} aria-current="page" class={cn(breadcrumbPageClassName, className)}>{@render children?.()}</span>

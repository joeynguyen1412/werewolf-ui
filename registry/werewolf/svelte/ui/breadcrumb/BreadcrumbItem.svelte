<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { breadcrumbItemClassName, type BreadcrumbPartProps } from "."

  let { class: className, children, ...rest }: BreadcrumbPartProps = $props()
</script>

<li {...rest} data-slot="breadcrumb-item" class={cn(breadcrumbItemClassName, className)}>{@render children?.()}</li>

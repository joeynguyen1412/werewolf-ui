<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { breadcrumbItemClassName, type BreadcrumbPartProps } from "."

  let { class: className, children, ...rest }: BreadcrumbPartProps = $props()
</script>

<li data-slot="breadcrumb-item" {...rest} class={cn(breadcrumbItemClassName, className)}>{@render children?.()}</li>

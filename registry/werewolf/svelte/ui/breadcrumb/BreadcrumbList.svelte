<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { breadcrumbListClassName, type BreadcrumbPartProps } from "."

  let { class: className, children, ...rest }: BreadcrumbPartProps = $props()
</script>

<ol {...rest} data-slot="breadcrumb-list" class={cn(breadcrumbListClassName, className)}>{@render children?.()}</ol>

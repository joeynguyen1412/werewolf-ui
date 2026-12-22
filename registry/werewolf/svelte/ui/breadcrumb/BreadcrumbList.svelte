<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { breadcrumbListClassName, type BreadcrumbPartProps } from "."

  let { class: className, children, ...rest }: BreadcrumbPartProps = $props()
</script>

<ol data-slot="breadcrumb-list" {...rest} class={cn(breadcrumbListClassName, className)}>{@render children?.()}</ol>

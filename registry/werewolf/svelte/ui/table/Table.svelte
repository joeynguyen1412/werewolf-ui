<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { tableClassName, tableContainerClassName, tableContainerPendingClassName, tablePendingStatusClassName, type TableProps } from "."

  // Attributes go on the <table>, not on the scrolling box around it.
  let { pending = false, pendingLabel = "Loading", class: className, children, ...rest }: TableProps = $props()
</script>

<!-- Next to the table, not inside it, because some screen readers hold back what changes inside an aria-busy region.
     Always there, empty until pending, so screen readers are already listening when the label arrives. -->
<span data-slot="table-pending-status" role="status" aria-live="polite" class={tablePendingStatusClassName}>{pending ? pendingLabel : ""}</span>
<div data-slot="table-container" data-pending={pending || undefined} aria-busy={pending || undefined} class={cn(tableContainerClassName, tableContainerPendingClassName)}>
  <table data-slot="table" {...rest} class={cn(tableClassName, className)}>{@render children?.()}</table>
</div>

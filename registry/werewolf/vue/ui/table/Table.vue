<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { tableClassName, tableContainerClassName, tableContainerPendingClassName, tablePendingStatusClassName, type TableProps } from "."

defineOptions({ inheritAttrs: false })
const { pending = false, pendingLabel = "Loading", class: className } = defineProps<TableProps>()
</script>

<template>
  <!-- Next to the table, not inside it, because some screen readers hold back what changes inside an aria-busy region.
       Always there, empty until pending, so screen readers are already listening when the label arrives. -->
  <span data-slot="table-pending-status" role="status" aria-live="polite" :class="tablePendingStatusClassName">{{ pending ? pendingLabel : "" }}</span>
  <div
    data-slot="table-container"
    :data-pending="pending || undefined"
    :aria-busy="pending || undefined"
    :class="cn(tableContainerClassName, tableContainerPendingClassName)"
  >
    <table data-slot="table" v-bind="$attrs" :class="cn(tableClassName, className)"><slot /></table>
  </div>
</template>

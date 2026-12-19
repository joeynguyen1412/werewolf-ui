<script setup lang="ts">
import type { TreeItemProps } from "."

// One item of a Tree. It renders nothing on its own: the Tree reads it, with any nested TreeItems, into rows.
defineProps<TreeItemProps>()
defineSlots<{ default?(): unknown; label?(): unknown; icon?(): unknown; trailing?(): unknown }>()
</script>

<template>
  <template v-if="false"><slot /></template>
</template>

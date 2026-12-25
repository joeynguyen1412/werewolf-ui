<script setup lang="ts">
import { NumberInput } from "@/registry/werewolf/vue/ui/number-input"
</script>

<template>
  <NumberInput :default-value="0" :min="-3" :max="3" />
</template>

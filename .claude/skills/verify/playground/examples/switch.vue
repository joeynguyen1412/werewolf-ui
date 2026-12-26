<script setup lang="ts">
import { ref } from "vue"
import { Switch } from "@/registry/werewolf/vue/ui/switch"

const on = ref<boolean>()
</script>

<template>
  <form class="flex flex-col gap-md">
    <Switch v-model:checked="on" label="Wi-Fi" />
    <output data-testid="state">{{ String(on) }}</output>
  </form>
</template>

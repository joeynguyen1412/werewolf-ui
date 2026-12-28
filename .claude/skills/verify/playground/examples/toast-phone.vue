<script setup lang="ts">
import { h, ref } from "vue"
import { Toaster, ToastAction, toast } from "@/registry/werewolf/vue/ui/toast"

const pressed = ref("none")
const show = () =>
  toast({
    title: "Saved",
    action: () =>
      h(ToastAction, { altText: "Undo from History" }, () => "Undo"),
  })
</script>

<template>
  <div class="flex min-h-dvh flex-col items-start gap-md p-md">
    <output data-testid="pressed">{{ pressed }}</output>
    <button type="button" @click="show">Show toast</button>
    <button
      type="button"
      class="fixed inset-x-0 bottom-0 h-element-xl bg-background-surface"
      @click="pressed = 'nav'"
    >
      Bottom bar
    </button>
    <Toaster
      position="bottom-center"
      class="pb-[calc(var(--spacing-lg)+var(--size-element-xl))]"
    />
  </div>
</template>

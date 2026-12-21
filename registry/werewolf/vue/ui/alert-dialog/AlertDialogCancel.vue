<script setup lang="ts">
import { AlertDialogCancel } from "reka-ui"

import { Button, type ButtonProps } from "@/registry/werewolf/vue/ui/button"

// Only closes. It gets focus when the dialog opens, so a stray Enter loses nothing.
const { variant = "secondary", ...rest } = defineProps<ButtonProps>()
</script>

<template>
  <AlertDialogCancel as-child>
    <Button data-slot="alert-dialog-cancel" v-bind="rest" :variant="variant">
      <template v-for="(_, name) in $slots" #[name]="scope"><slot :name="name" v-bind="scope ?? {}" /></template>
    </Button>
  </AlertDialogCancel>
</template>

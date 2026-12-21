<script setup lang="ts">
import { AlertDialogAction } from "reka-ui"

import { Button, type ButtonProps } from "@/registry/werewolf/vue/ui/button"

// The button that does the destructive thing. Label it with the action ("Delete project"), never "Continue" or "OK".
const { variant = "destructive", ...rest } = defineProps<ButtonProps>()
</script>

<template>
  <AlertDialogAction as-child>
    <Button data-slot="alert-dialog-action" v-bind="rest" :variant="variant">
      <template v-for="(_, name) in $slots" #[name]="scope"><slot :name="name" v-bind="scope ?? {}" /></template>
    </Button>
  </AlertDialogAction>
</template>

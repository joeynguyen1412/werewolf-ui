<script setup lang="ts">
import { inject } from "vue"
import { Slot } from "reka-ui"

import { fieldKey } from "."

// Passes the field's id, name, state and messages to the one control inside it: an Input, a SelectTrigger, a native
// element. Attributes set on the control itself win.
const field = inject(fieldKey)
if (!field) throw new Error("FieldControl must be inside a Field")
</script>

<template>
  <Slot
    :id="field.id"
    :name="field.name"
    :required="field.required || undefined"
    :disabled="field.disabled || undefined"
    :aria-invalid="field.invalid || undefined"
    :aria-describedby="field.describedBy"
  >
    <slot />
  </Slot>
</template>

<script setup lang="ts">
import { ref } from "vue"
import { DatePicker } from "@/registry/werewolf/vue/ui/date-picker"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/registry/werewolf/vue/ui/dialog"
import { datePickerProps, handleDateChange } from "../../../../../apps/docs/test/helpers/date-picker-app"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

const initial: Record<string, unknown> = (window as any).scenarioProps ?? {}
const held = ref<Record<string, unknown>>(initial)
const set = (next: Record<string, unknown>) => { held.value = { ...held.value, ...next } }
const app = createScenarioApp(set)
Object.assign(window, { scenarioApp: app, set })
</script>

<template>
  <div>
    <template v-if="held.mounted !== false">
      <Dialog
        v-if="held.inDialog"
        :open="Boolean(held.dialogOpen)"
        @update:open="(open: boolean | undefined) => app.change('dialogOpen', Boolean(open))"
      >
        <DialogTrigger id="dialog-trigger">Open dialog</DialogTrigger>
        <DialogContent>
          <DialogTitle>Booking</DialogTitle>
          <DialogDescription>Choose dates</DialogDescription>
          <DatePicker
            v-bind="datePickerProps(held, initial)"
            @update:value="(value: unknown) => handleDateChange(held, app, value)"
          />
        </DialogContent>
      </Dialog>
      <DatePicker
        v-else
        v-bind="datePickerProps(held, initial)"
        @update:value="(value: unknown) => handleDateChange(held, app, value)"
      />
    </template>
    <button type="button" id="next">Next</button>
    <p id="outside" style="margin-top: 320px">Outside</p>
  </div>
</template>

<style>
  [data-slot="popover-content"], [data-slot="dialog-content"], [data-slot="calendar"] * { animation: none !important; transition: none !important }
</style>

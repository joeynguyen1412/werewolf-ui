<script lang="ts">
  import IconAlertTriangle from "@tabler/icons-svelte-runes/icons/alert-triangle"
  import IconCheck from "@tabler/icons-svelte-runes/icons/check"

  import { cn } from "@/registry/werewolf/lib/utils"
  import {
    stepperDescriptionClassName,
    stepperDescriptionSizeClassNames,
    stepperIconSize,
    stepperIndicatorClassNames,
    stepperIndicatorSizeClassNames,
    stepperLabelClassNames,
    stepperLabelSizeClassNames,
    stepperMarkClassName,
    stepperVerticalLabelSizeClassNames,
    type StepStatus,
    type StepperSize,
    type StepperStatusLabels,
    type StepperStep,
  } from "."

  // The indicator, label and description of one step: inside the back button of a completed step, or a plain block.
  let { step, index, status, size, horizontal, labels }: { step: StepperStep; index: number; status: StepStatus; size: StepperSize; horizontal: boolean; labels: Required<StepperStatusLabels> } = $props()
</script>

<!-- Hidden from screen readers: the list gives the position and the label says the state in words. -->
<span data-slot="stepper-indicator" aria-hidden="true" class={cn(stepperIndicatorClassNames[status], stepperIndicatorSizeClassNames[size])}>
  {#if status === "completed"}
    <IconCheck size={stepperIconSize[size]} class={stepperMarkClassName} />
  {:else if status === "error"}
    <IconAlertTriangle size={stepperIconSize[size]} class={stepperMarkClassName} />
  {:else if step.icon}
    {@render step.icon()}
  {:else}
    <span class={stepperMarkClassName}>{index + 1}</span>
  {/if}
</span>
<span class={cn("flex min-w-0 flex-col", horizontal && "max-w-full items-center")}>
  <span
    data-slot="stepper-label"
    class={cn(stepperLabelClassNames[status], stepperLabelSizeClassNames[size], horizontal ? "max-w-full wrap-break-word" : cn("flex items-center", stepperVerticalLabelSizeClassNames[size]))}
    >{step.label}<span class="sr-only">, {labels[status]}{status === "completed" ? `, ${labels.goBack}` : ""}</span></span
  >
  {#if step.description}
    <span data-slot="stepper-description" class={cn(stepperDescriptionClassName, stepperDescriptionSizeClassNames[size], horizontal && "max-w-full wrap-break-word")}>{step.description}</span>
  {/if}
</span>

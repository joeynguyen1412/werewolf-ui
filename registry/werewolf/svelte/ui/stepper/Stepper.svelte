<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import StepperContent from "./StepperContent.svelte"
  import {
    defaultStepperStatusLabels,
    stepperActionClassName,
    stepperConnectorBaseClassName,
    stepperConnectorClassName,
    stepperConnectorCoverClassNames,
    stepperConnectorDelayClassNames,
    stepperContentClassNames,
    stepperContentGapClassNames,
    stepperCoverDelayClassNames,
    stepperHorizontalConnectorClassNames,
    stepperHorizontalContentMinWidthClassNames,
    stepperIconClassNames,
    stepperRootClassName,
    stepperRootOrientationClassNames,
    stepperStatusFor,
    stepperStepClassNames,
    stepperStepSpacingClassNames,
    stepperVerticalConnectorClassNames,
    type StepperProps,
  } from "."

  let { steps, current, orientation = "horizontal", size = "md", statusLabels, onStepSelect, class: className, ...rest }: StepperProps = $props()

  const statuses = $derived(steps.map((step, index) => stepperStatusFor(step, index, current)))
  $effect.pre(() => {
    if (steps.length === 0) throw new RangeError("Stepper requires at least one step")
    if (!Number.isInteger(current) || current < 0 || current >= steps.length) throw new RangeError("Stepper current must be an index in steps")
    if (statuses.includes("completed") && !onStepSelect) throw new TypeError("Stepper requires onStepSelect when a completed step is present")
  })

  const labels = $derived({ ...defaultStepperStatusLabels, ...statusLabels })
  const horizontal = $derived(orientation === "horizontal")
  const contentClassName = $derived(
    cn(stepperContentClassNames[orientation], stepperContentGapClassNames[orientation][size], horizontal && stepperHorizontalContentMinWidthClassNames[size]),
  )
</script>

<ol data-slot="stepper" {...rest} data-orientation={orientation} class={cn(stepperRootClassName, stepperRootOrientationClassNames[orientation], className)}>
  {#each steps as step, index (step.id)}
    <li
      data-slot="stepper-step"
      data-completed={statuses[index] === "completed" || undefined}
      data-current={index === current || undefined}
      data-error={statuses[index] === "error" || undefined}
      aria-current={index === current ? "step" : undefined}
      class={cn(stepperStepClassNames[orientation], stepperIconClassNames[statuses[index]], !horizontal && index < steps.length - 1 && stepperStepSpacingClassNames[size])}
    >
      {#if statuses[index] === "completed"}
        <button type="button" data-slot="stepper-back-button" class={cn(contentClassName, stepperActionClassName)} onclick={() => onStepSelect?.(index)}>
          <StepperContent {step} {index} status={statuses[index]} {size} {horizontal} {labels} />
        </button>
      {:else}
        <div class={contentClassName}>
          <StepperContent {step} {index} status={statuses[index]} {size} {horizontal} {labels} />
        </div>
      {/if}
      <!-- The half line before the indicator belongs to the previous step, so it follows that step's state. -->
      {#if horizontal && index > 0}
        <span
          data-slot="stepper-connector"
          data-filled={statuses[index - 1] === "completed" || undefined}
          aria-hidden="true"
          class={cn(
            stepperConnectorBaseClassName,
            "h-0.5 -translate-y-1/2",
            stepperHorizontalConnectorClassNames[size].before,
            stepperConnectorDelayClassNames.before,
            statuses[index - 1] === "completed" && "bg-accent",
          )}
        >
          <span data-slot="stepper-connector-cover" class={cn(stepperConnectorCoverClassNames.horizontal, stepperCoverDelayClassNames.before)}></span>
        </span>
      {/if}
      {#if horizontal && index < steps.length - 1}
        <span
          data-slot="stepper-connector"
          data-filled={statuses[index] === "completed" || undefined}
          aria-hidden="true"
          class={cn(stepperConnectorClassName, "h-0.5 -translate-y-1/2", stepperHorizontalConnectorClassNames[size].after, stepperConnectorDelayClassNames.after)}
        >
          <span data-slot="stepper-connector-cover" class={cn(stepperConnectorCoverClassNames.horizontal, stepperCoverDelayClassNames.after)}></span>
        </span>
      {/if}
      {#if !horizontal && index < steps.length - 1}
        <span
          data-slot="stepper-connector"
          data-filled={statuses[index] === "completed" || undefined}
          aria-hidden="true"
          class={cn(stepperConnectorClassName, "w-0.5 -translate-x-1/2 rtl:translate-x-1/2", stepperVerticalConnectorClassNames[size], stepperConnectorDelayClassNames.vertical)}
        >
          <span data-slot="stepper-connector-cover" class={stepperConnectorCoverClassNames.vertical}></span>
        </span>
      {/if}
    </li>
  {/each}
</ol>

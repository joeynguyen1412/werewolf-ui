<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import {
    RING_STROKE,
    barFillClassName,
    barFullClassName,
    barIdleFillClassName,
    dashOf,
    progressArcClassName,
    progressArcMotionClassName,
    progressIndicatorClassName,
    progressTrackClassName,
    progressValueClassName,
    progressVariants,
    ringGeometry,
    ringSpans,
    progressState,
    type ProgressProps,
  } from "."

  // The progressbar itself, without the label row: Progress wraps it when there is a label or a value above it.
  let {
    variant = "bar",
    size = "md",
    value,
    max = 100,
    showValue = false,
    labelledby,
    class: className,
    ...rest
  }: Omit<ProgressProps, "label"> & { labelledby?: string } = $props()

  const uid = $props.id()
  const hatch = `progress-hatch-${uid}`.replace(/[^a-zA-Z0-9_-]/g, "")
  const current = $derived(progressState(value, max))
  const percent = $derived(current.percent)
  const semicircle = $derived(variant === "semicircle")
  const ring = $derived.by(() => {
    const { box, r, cx, cy, height } = ringGeometry(size, semicircle)
    const spans = ringSpans(r, semicircle, percent)
    return {
      box,
      r,
      cx,
      cy,
      height,
      d: `M ${RING_STROKE / 2} ${cy} A ${r} ${r} 0 0 1 ${box - RING_STROKE / 2} ${cy}`,
      gray: dashOf(spans.gray),
      accent: spans.accent ? dashOf([spans.accent]) : null,
    }
  })
  // The empty rest of a ring is three strokes on one dash: a 1px border, a raised base, then the hatch on top of it.
  const grayStrokes = $derived([
    { width: RING_STROKE, slot: "progress-track", class: cn(progressArcMotionClassName, "stroke-border"), stroke: undefined },
    { width: RING_STROKE - 2, slot: undefined, class: progressArcMotionClassName, stroke: "var(--color-background-raised)" },
    { width: RING_STROKE - 2, slot: undefined, class: progressArcMotionClassName, stroke: `url(#${hatch})` },
  ])
  const shapeProps = $derived(semicircle ? { d: ring.d } : { cx: ring.cx, cy: ring.cy, r: ring.r })
</script>

{#if variant === "bar"}
  <div
    {...rest}
    role="progressbar"
    data-slot="progress"
    data-variant="bar"
    data-size={size}
    data-state={current.state}
    aria-labelledby={labelledby ?? rest["aria-labelledby"]}
    aria-valuemin={0}
    aria-valuemax={max}
    aria-valuenow={current.valueNow}
    aria-valuetext={current.valueText}
    class={cn(progressVariants({ size }), className)}
    style:--progress={percent === undefined ? undefined : `${percent}%`}
  >
    <div data-slot="progress-track" class={progressTrackClassName}>
      <div class="relative size-full">
        {#if percent === undefined || percent > 0}
          <div
            data-slot="progress-indicator"
            data-state={current.state}
            class={[progressIndicatorClassName, percent === undefined ? barIdleFillClassName : percent === 100 ? barFullClassName : barFillClassName].join(" ")}
          ></div>
        {/if}
      </div>
    </div>
  </div>
{:else}
  <div
    {...rest}
    role="progressbar"
    data-slot="progress"
    data-variant={semicircle ? "semicircle" : "circle"}
    data-size={size}
    data-state={current.state}
    aria-labelledby={labelledby ?? rest["aria-labelledby"]}
    aria-valuemin={0}
    aria-valuemax={max}
    aria-valuenow={current.valueNow}
    aria-valuetext={current.valueText}
    class={cn("relative inline-flex w-fit shrink-0", className)}
  >
    <svg aria-hidden="true" viewBox={`0 0 ${ring.box} ${ring.height}`} class={cn("h-auto overflow-visible rtl:[transform:scaleX(-1)]", size === "sm" ? "w-20" : "w-28")}>
      <defs>
        <pattern id={hatch} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M 0 0 V 6" class="stroke-border" stroke-width="1" />
        </pattern>
      </defs>
      <g transform={semicircle ? undefined : `rotate(${-90} ${ring.cx} ${ring.cy})`}>
        {#if ring.gray}
          {#each grayStrokes as stroke, i (i)}
            <svelte:element
              this={semicircle ? "path" : "circle"}
              {...shapeProps}
              fill="none"
              stroke-width={stroke.width}
              stroke-linecap={ring.gray.cap}
              pathLength="100"
              stroke-dasharray={ring.gray.array}
              stroke-dashoffset={ring.gray.offset}
              data-slot={stroke.slot}
              class={stroke.class}
              style:stroke={stroke.stroke}
            />
          {/each}
        {/if}
        {#if ring.accent}
          <svelte:element
            this={semicircle ? "path" : "circle"}
            {...shapeProps}
            fill="none"
            stroke-width={RING_STROKE}
            stroke-linecap={ring.accent.cap}
            pathLength="100"
            stroke-dasharray={ring.accent.array}
            stroke-dashoffset={ring.accent.offset}
            data-slot="progress-indicator"
            data-state={current.state}
            class={progressArcClassName}
          />
        {/if}
      </g>
    </svg>
    {#if showValue && current.valueText}
      <span
        data-slot="progress-value"
        aria-hidden="true"
        class={cn(progressValueClassName, "pointer-events-none absolute", semicircle ? "inset-x-0 bottom-0 text-center" : "inset-0 flex items-center justify-center")}
        >{current.valueText}</span
      >
    {/if}
  </div>
{/if}

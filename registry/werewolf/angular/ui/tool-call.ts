import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, ElementRef, TemplateRef, computed, contentChild, inject, input, model, signal, viewChild, type OnInit } from "@angular/core"
import IconAlertTriangle from "@tabler/icons-angular/icons/IconAlertTriangle"
import IconChevronRight from "@tabler/icons-angular/icons/IconChevronRight"
import IconCircleCheck from "@tabler/icons-angular/icons/IconCircleCheck"

import { ContentState, NoContent, hasContent, isTemplate, type Content } from "@/registry/werewolf/angular/lib/content"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { MarkSwap } from "@/registry/werewolf/angular/lib/mark-swap"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { useInitial, usePresence } from "@/registry/werewolf/angular/lib/presence"
import { Spinner } from "@/registry/werewolf/angular/ui/spinner"
import { cn } from "@/registry/werewolf/lib/utils"

export type ToolCallStatus = "running" | "success" | "error"

export type ToolCallLabels = {
  input?: string
  output?: string
  running?: string
  success?: string
  error?: string
}

// Token bindings mirror components/tool-call.spec.json. Sunken fill with border avoids nested-card shadows in chat streams.
export const toolCallRootClassName =
  "w-full min-w-0 rounded-container border border-border bg-background-sunken font-sans text-text-primary"

export const toolCallHeaderBaseClassName =
  "flex min-h-(--size-element-md) w-full min-w-0 items-center gap-sm px-md py-sm text-start"

export const toolCallTriggerClassName = cn(
  toolCallHeaderBaseClassName,
  // Hit area: a transparent ::before ensures size-target-min (44px on touch) without inflating the compact row.
  "relative cursor-pointer rounded-container outline-hidden",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
  "data-[state=open]:rounded-b-none"
)

export const toolCallStatusClassNames: Record<ToolCallStatus, string> = {
  running: "inline-flex shrink-0 items-center justify-center text-icon-secondary transition-[color] duration-fast ease-standard",
  success: "inline-flex shrink-0 items-center justify-center text-text-success transition-[color] duration-fast ease-standard",
  error: "inline-flex shrink-0 items-center justify-center text-text-danger transition-[color] duration-fast ease-standard",
}

export const toolCallTitleClassName = "min-w-0 truncate text-sm font-medium text-text-primary"

export const toolCallToolClassName = "min-w-0 truncate font-mono text-xs text-text-tertiary"

export const toolCallDurationClassName = "shrink-0 font-mono text-xs text-text-tertiary tabular-nums"

export const toolCallChevronClassName =
  "inline-flex shrink-0 items-center text-icon-secondary [&_svg]:text-icon-secondary [&_svg]:transition-none [&_svg]:motion-safe:transition-transform [&_svg]:duration-medium [&_svg]:ease-standard data-[state=open]:[&_svg]:rotate-90 rtl:-scale-x-100 rtl:data-[state=open]:[&_svg]:-rotate-90"

// Border and padding sit on the inner body so the collapsing container can shrink to zero height without clipping borders.
export const toolCallContentClassName = [
  "overflow-hidden font-sans text-sm text-text-secondary",
  "[interpolate-size:allow-keywords] transition-[height,opacity] duration-medium ease-enter",
  "not-data-initial:starting:opacity-0 motion-safe:not-data-initial:starting:h-0",
  "data-[state=closed]:animate-exit-collapse",
].join(" ")

export const toolCallBodyClassName = "flex flex-col gap-sm border-t border-border p-md"

export const toolCallLabelClassName = "text-xs font-medium text-text-secondary"

export const toolCallPayloadClassName =
  "min-w-0 overflow-x-auto rounded-inner border border-border bg-background-page px-sm py-xs font-mono text-xs text-text-secondary whitespace-pre-wrap wrap-break-word"

export const toolCallPayloadErrorClassName = "border-border-danger bg-background-danger text-text-danger"

export const defaultToolCallLabels: Required<ToolCallLabels> = {
  input: "Input",
  output: "Output",
  running: "Running",
  success: "Completed",
  error: "Failed",
}

/** One step an agent took with a tool: `<ww-tool-call title="Search documentation" tool="search_docs" input="…" output="…" />`. */
@Component({
  selector: "ww-tool-call",
  imports: [Icon, MarkSwap, NgTemplateOutlet, NoContent, Rest, Spinner],
  template: `
    <ng-content select="ng-template" />
    <ng-template #body><ng-content><ng-container wwNoContent /></ng-content></ng-template>
    <ng-template #header>
      <span data-slot="tool-call-status" [attr.data-status]="status()" [class]="statusClasses()">
        <span [wwMarkSwap]="status()">
          <ng-template let-mark>
            @switch (mark) {
              @case ("running") {<ww-spinner size="sm" tone="current" [label]="words().running" />}
              @case ("error") {<svg [wwIcon]="IconAlertTriangle" size="16" aria-hidden="true"></svg>}
              @default {<svg [wwIcon]="IconCircleCheck" size="16" aria-hidden="true"></svg>}
            }
          </ng-template>
        </span>
        @if (status() !== "running") {<span class="sr-only">{{ words()[status()] }}</span>}
      </span>
      <span class="flex min-w-0 flex-1 items-baseline gap-sm">
        @let heading = titleTemplate() ?? title();
        <span data-slot="tool-call-title" [class]="titleClasses">@if (isTemplate(heading)) {<ng-container [ngTemplateOutlet]="heading" />} @else {{{ heading }}}</span>
        @if (tool()) {<span data-slot="tool-call-tool" [class]="toolClasses">{{ tool() }}</span>}
      </span>
      @if (duration() || expandable()) {
        <span class="ms-auto flex shrink-0 items-center gap-sm">
          @if (duration()) {<span data-slot="tool-call-duration" [class]="durationClasses">{{ duration() }}</span>}
          @if (expandable()) {<span data-slot="tool-call-chevron" aria-hidden="true" [attr.data-state]="dataState()" [class]="chevronClasses"><svg [wwIcon]="IconChevronRight" size="16" aria-hidden="true"></svg></span>}
        </span>
      }
    </ng-template>
    <div data-slot="tool-call" [attr.data-status]="status()" [attr.data-state]="expandable() ? dataState() : null" [class]="classes()" [wwRest]="rest">
      @if (expandable()) {
        <button type="button" data-slot="tool-call-header" [id]="triggerId" [attr.data-state]="dataState()" [attr.aria-expanded]="isOpen()" [attr.aria-controls]="contentId" [class]="triggerClasses" (click)="open.set(!open())"><ng-container [ngTemplateOutlet]="header" /></button>
      } @else {
        <div data-slot="tool-call-header" [class]="headerClasses"><ng-container [ngTemplateOutlet]="header" /></div>
      }
      <!-- Stays on the page until its closing animation ends. -->
      @if (expandable() && present()) {
        @let sent = inputTemplate() ?? input();
        @let got = outputTemplate() ?? output();
        <div #panel role="region" data-slot="tool-call-content" [id]="contentId" [attr.aria-labelledby]="triggerId" [attr.data-state]="dataState()" [attr.data-initial]="initial() || null" [class]="contentClasses">
          <div data-slot="tool-call-body" [class]="bodyClasses">
            @if (sent) {
              <div data-slot="tool-call-section" class="flex flex-col gap-xs">
                <span data-slot="tool-call-label" [class]="labelClasses">{{ words().input }}</span>
                <div data-slot="tool-call-payload" [class]="payloadClasses">@if (isTemplate(sent)) {<ng-container [ngTemplateOutlet]="sent" />} @else {{{ sent }}}</div>
              </div>
            }
            @if (got) {
              <div data-slot="tool-call-section" class="flex flex-col gap-xs">
                <span data-slot="tool-call-label" [class]="labelClasses">{{ words().output }}</span>
                <div data-slot="tool-call-payload" [attr.data-status]="status() === 'error' ? 'error' : null" [class]="outputClasses()">@if (isTemplate(got)) {<ng-container [ngTemplateOutlet]="got" />} @else {{{ got }}}</div>
              </div>
            }
            @if (hasBody()) {<div data-slot="tool-call-custom" class="min-w-0 text-sm text-text-secondary"><ng-container [ngTemplateOutlet]="body" /></div>}
          </div>
        </div>
      }
    </div>
  `,
  providers: [ContentState],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToolCall extends Part implements OnInit {
  /** Whether the details show: bind it with [(open)], or pass it with onOpenChange. */
  readonly open = model(false)
  /** Human-readable summary of the step, such as "Search documentation". An <ng-template #title> takes richer content. */
  readonly title = input<Content>()
  /** Technical or function identifier shown in monospace tertiary text, such as "search_docs". */
  readonly tool = input<string>()
  readonly status = input<ToolCallStatus>("success")
  /** Formatted elapsed time shown at the trailing edge, such as "420ms". */
  readonly duration = input<string>()
  /** Arguments or query payload shown when expanded. */
  readonly input = input<Content>()
  /** Result or error message shown when expanded. */
  readonly output = input<Content>()
  readonly labels = input<ToolCallLabels>()
  /** Human-readable summary of the step, such as "Search documentation". An <ng-template #title> takes richer content. */
  readonly titleTemplate = contentChild("title", { read: TemplateRef, descendants: false })
  /** Arguments or query payload shown when expanded. */
  readonly inputTemplate = contentChild("input", { read: TemplateRef, descendants: false })
  /** Result or error message shown when expanded. */
  readonly outputTemplate = contentChild("output", { read: TemplateRef, descendants: false })

  private readonly body = viewChild.required("body", { read: TemplateRef })
  private readonly panel = viewChild<ElementRef<HTMLElement>>("panel")
  private readonly contentState = inject(ContentState)
  /** There are details of your own inside the tag. */
  protected readonly hasBody = signal(false)
  protected readonly expandable = computed(() => Boolean(this.inputTemplate() ?? this.input()) || Boolean(this.outputTemplate() ?? this.output()) || this.hasBody())
  protected readonly isOpen = computed(() => this.expandable() && this.open())
  protected readonly initial = useInitial(this.isOpen)
  protected readonly present = usePresence(this.isOpen, () => this.panel()?.nativeElement)
  protected readonly dataState = computed(() => (this.isOpen() ? "open" : "closed"))
  protected readonly triggerId = useId("tool-call-trigger")
  protected readonly contentId = useId("tool-call-content")
  protected readonly words = computed(() => ({ ...defaultToolCallLabels, ...this.labels() }))
  protected readonly classes = computed(() => cn(toolCallRootClassName, this.class()))
  protected readonly statusClasses = computed(() => toolCallStatusClassNames[this.status()])
  protected readonly outputClasses = computed(() => cn(toolCallPayloadClassName, this.status() === "error" && toolCallPayloadErrorClassName))
  protected readonly headerClasses = toolCallHeaderBaseClassName
  protected readonly triggerClasses = toolCallTriggerClassName
  protected readonly titleClasses = toolCallTitleClassName
  protected readonly toolClasses = toolCallToolClassName
  protected readonly durationClasses = toolCallDurationClassName
  protected readonly chevronClasses = toolCallChevronClassName
  protected readonly contentClasses = toolCallContentClassName
  protected readonly bodyClasses = toolCallBodyClassName
  protected readonly labelClasses = toolCallLabelClassName
  protected readonly payloadClasses = toolCallPayloadClassName
  protected readonly isTemplate = isTemplate
  protected readonly IconAlertTriangle = IconAlertTriangle
  protected readonly IconChevronRight = IconChevronRight
  protected readonly IconCircleCheck = IconCircleCheck

  ngOnInit() {
    this.hasBody.set(hasContent(this.body(), this.contentState))
  }
}

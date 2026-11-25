"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/registry/werewolf/lib/utils";
import { composeRefs, useAgentField } from "@/registry/werewolf/lib/agent-control";
import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldFocusClassName,
  fieldHasFocusClassName,
} from "@/registry/werewolf/lib/field-surface";

// Token bindings mirror components/textarea.spec.json. Input's field box over several lines: same fill, border,
// text and states, with container corners so pill presets stay finite. One line plus padding matches the Input
// height of the same size; min-h keeps a resized textarea from getting shorter. No ::before hit area on a textarea.
const textareaCva = cva(
  [
    "flex w-full min-w-0",
    "rounded-container",
    fieldSurfaceClassName,
    "font-sans text-input leading-(--body-leading) text-text-primary",
    // Not transition-colors: it includes outline-color, so the focus ring would fade in from the text color.
    "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
    "outline-hidden",
    fieldHoverClassName,
    fieldFocusClassName,
    "placeholder:text-text-secondary",
    // No pointer-events-none, unlike Input: a disabled textarea may hold more text than it shows, and must still scroll.
    "disabled:cursor-not-allowed disabled:border-dashed disabled:border-border-strong disabled:bg-transparent disabled:shadow-none disabled:text-text-disabled",
    "aria-invalid:border-border-danger",
  ],
  {
    variants: {
      size: {
        sm: "min-h-(--size-element-sm) px-md py-xs",
        md: "min-h-(--size-element-md) px-md py-xs",
        lg: "min-h-(--size-element-lg) px-md py-sm",
        xl: "min-h-(--size-element-xl) px-lg py-md",
      },
      resize: {
        none: "resize-none",
        vertical: "resize-y",
        both: "resize",
      },
    },
    defaultVariants: {
      size: "md",
      resize: "vertical",
    },
  },
);

const textareaVariants = (...args: Parameters<typeof textareaCva>) =>
  cn(textareaCva(...args));

// With showCount, the group is the field box and the count sits at its bottom end, inside the border. The textarea's
// own states show on the group through :has(), as with Input's icons.
const textareaGroupCva = cva(
  [
    "flex w-full min-w-0 cursor-text flex-col gap-xs",
    "rounded-container border border-border-strong bg-background-raised shadow-low",
    "font-sans text-input leading-(--body-leading) text-text-primary",
    "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
    fieldHoverClassName,
    fieldHasFocusClassName,
    "has-disabled:cursor-not-allowed has-disabled:border-dashed has-disabled:border-border-strong has-disabled:bg-transparent has-disabled:shadow-none has-disabled:text-text-disabled",
    "has-aria-invalid:border-border-danger",
  ],
  {
    variants: {
      size: {
        sm: "px-md py-xs",
        md: "px-md py-xs",
        lg: "px-md py-sm",
        xl: "px-lg py-md",
      },
    },
    defaultVariants: {
      size: "md",
    },
  },
);

const textareaGroupVariants = (...args: Parameters<typeof textareaGroupCva>) =>
  cn(textareaGroupCva(...args));

const textareaInGroupCva = cva(
  [
    "w-full min-w-0 bg-transparent p-0",
    "font-sans text-input leading-(--body-leading) text-text-primary",
    "outline-hidden placeholder:text-text-secondary",
    "disabled:cursor-not-allowed disabled:text-text-disabled",
  ],
  {
    variants: {
      resize: {
        none: "resize-none",
        vertical: "resize-y",
        both: "resize",
      },
    },
    defaultVariants: {
      resize: "vertical",
    },
  },
);

const textareaCountClassName =
  "self-end font-mono text-xs text-text-tertiary tabular-nums";

// Announced once typing pauses, and only near the limit, so a screen reader is not read a number on every key.
const ANNOUNCE_DELAY_MS = 1000;
const announceFrom = (maxLength: number) =>
  Math.max(10, Math.ceil(maxLength * 0.1));
const defaultCountLabel = (remaining: number) =>
  remaining === 1 ? "1 character left" : `${remaining} characters left`;

type TextareaProps = React.ComponentProps<"textarea"> &
  VariantProps<typeof textareaCva> & {
    /** Shows the number of characters typed, out of maxLength when it is set ("34 / 160"), at the bottom end of the field. */
    showCount?: boolean;
    /** Sets aria-invalid, which draws the danger border. Pair it with error text linked through aria-describedby. */
    invalid?: boolean;
    /** What a screen reader hears near the limit, for a translated page. Defaults to "12 characters left". */
    countLabel?: (remaining: number) => string;
  };

// The group is the visible field, so a press on its padding or the count focuses the textarea.
function focusTextarea(event: React.PointerEvent<HTMLDivElement>) {
  const textarea = event.currentTarget.querySelector("textarea");
  if (!textarea || textarea.disabled || event.target === textarea) return;
  event.preventDefault();
  textarea.focus();
}

function Textarea({
  className,
  size = "md",
  resize = "vertical",
  rows = 3,
  showCount = false,
  countLabel = defaultCountLabel,
  invalid = false,
  "aria-invalid": ariaInvalid,
  maxLength,
  value,
  defaultValue,
  onChange,
  "aria-describedby": describedBy,
  ref,
  ...props
}: TextareaProps) {
  const countId = React.useId();
  const fieldRef = React.useRef<HTMLTextAreaElement>(null);
  const setRefs = React.useMemo(() => composeRefs(fieldRef, ref), [ref]);
  useAgentField(fieldRef, { kind: "textarea" });
  const [typedLength, setTypedLength] = React.useState(
    () => String(defaultValue ?? "").length,
  );
  const length = value === undefined ? typedLength : String(value).length;
  const [announcement, setAnnouncement] = React.useState("");

  const remaining = maxLength === undefined ? undefined : maxLength - length;
  React.useEffect(() => {
    if (
      !showCount ||
      remaining === undefined ||
      maxLength === undefined ||
      remaining > announceFrom(maxLength)
    ) {
      setAnnouncement("");
      return;
    }
    const timer = setTimeout(
      () => setAnnouncement(countLabel(remaining)),
      ANNOUNCE_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [showCount, remaining, maxLength, countLabel]);

  const shared = {
    "data-slot": "textarea",
    "data-size": size,
    rows,
    maxLength,
    value,
    defaultValue,
    ...props,
    ref: setRefs,
    "aria-invalid": invalid ? true : ariaInvalid,
  };

  if (!showCount) {
    return (
      <textarea
        {...shared}
        aria-describedby={describedBy}
        onChange={onChange}
        className={cn(textareaVariants({ size, resize }), className)}
      />
    );
  }

  return (
    <div
      data-slot="textarea-group"
      data-size={size}
      className={cn(textareaGroupVariants({ size }), className)}
      onPointerDown={focusTextarea}
    >
      <textarea
        {...shared}
        aria-describedby={[describedBy, countId].filter(Boolean).join(" ")}
        onChange={(event) => {
          if (value === undefined) setTypedLength(event.target.value.length);
          onChange?.(event);
        }}
        className={textareaInGroupCva({ resize })}
      />
      <span
        data-slot="textarea-count"
        id={countId}
        className={textareaCountClassName}
      >
        {maxLength === undefined ? length : `${length} / ${maxLength}`}
      </span>
      <span data-slot="textarea-count-status" role="status" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}

export {
  Textarea,
  textareaCountClassName,
  textareaGroupVariants,
  textareaVariants,
  type TextareaProps,
};

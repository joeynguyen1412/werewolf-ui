<script lang="ts">
  import { Popover as PopoverPrimitive } from "bits-ui"
  import IconExternalLink from "@tabler/icons-svelte-runes/icons/external-link"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { omitProps } from "@/registry/werewolf/svelte/lib/props"
  import { POPOVER_COLLISION_PADDING, POPOVER_SIDE_OFFSET, popoverContentClassName } from "@/registry/werewolf/svelte/ui/popover"
  import { citationContentClassName, citationDomainClassName, citationLinkClassName, citationSnippetClassName, citationTriggerClassName, deriveDomain, safeHref, type CitationProps } from "."

  // An inline source pill that opens a keyboard- and touch-accessible preview card.
  let {
    index,
    title,
    href,
    domain,
    snippet,
    showDomain = false,
    open = $bindable(),
    defaultOpen = false,
    onOpenChange,
    "aria-label": ariaLabel,
    class: className,
    ...rest
  }: CitationProps = $props()
  const uid = $props.id()
  const titleId = `${uid}-title`
  // svelte-ignore state_referenced_locally
  let own = $state(defaultOpen)
  const isOpen = $derived(open ?? own)
  function setOpen(next: boolean) {
    own = next
    open = next
    onOpenChange?.(next)
  }
  const resolvedDomain = $derived(domain ?? deriveDomain(href))
  const hasIndex = $derived(index !== undefined && index !== null && index !== "")
</script>

<PopoverPrimitive.Root open={isOpen} onOpenChange={setOpen}>
  <PopoverPrimitive.Trigger>
    {#snippet child({ props })}
      <button
        {...omitProps(props, ["data-popover-trigger"])}
        data-slot="citation"
        {...rest}
        type="button"
        data-show-domain={showDomain || undefined}
        aria-label={ariaLabel ?? (resolvedDomain ? `${title} (${resolvedDomain})` : title)}
        class={cn(citationTriggerClassName, className)}
      >
        {#if hasIndex}<span data-slot="citation-index">[{index}]</span>{/if}
        {#if (showDomain || !hasIndex) && resolvedDomain}<span data-slot="citation-pill-domain">{resolvedDomain}</span>{/if}
      </button>
    {/snippet}
  </PopoverPrimitive.Trigger>
  <PopoverPrimitive.Portal>
    <PopoverPrimitive.Content side="bottom" align="center" sideOffset={POPOVER_SIDE_OFFSET} collisionPadding={POPOVER_COLLISION_PADDING} trapFocus={false}>
      <!-- As a child, so the panel is named by the source's title, not by the pill. -->
      {#snippet child({ props, wrapperProps })}
        <div {...wrapperProps}>
          <div {...props} data-slot="popover-content" aria-labelledby={titleId} class={cn(popoverContentClassName, citationContentClassName)}>
            <div data-slot="citation-domain" class={citationDomainClassName}>
              <span class="truncate">{resolvedDomain}</span>
              <IconExternalLink size={16} aria-hidden="true" />
            </div>
            <a id={titleId} data-slot="citation-title" href={safeHref(href)} target="_blank" rel="noopener noreferrer" class={citationLinkClassName}>{title}</a>
            {#if snippet}
              <div data-slot="citation-snippet" class={citationSnippetClassName}>{#if typeof snippet === "function"}{@render snippet()}{:else}{snippet}{/if}</div>
            {/if}
          </div>
        </div>
      {/snippet}
    </PopoverPrimitive.Content>
  </PopoverPrimitive.Portal>
</PopoverPrimitive.Root>

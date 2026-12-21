<script setup lang="ts">
import { Comment, Fragment, Text, computed, useId, type VNode } from "vue"
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from "reka-ui"
import { IconExternalLink } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { POPOVER_COLLISION_PADDING, POPOVER_SIDE_OFFSET, popoverContentClassName } from "@/registry/werewolf/vue/ui/popover"
import { citationContentClassName, citationDomainClassName, citationLinkClassName, citationSnippetClassName, citationTriggerClassName, deriveDomain, safeHref, type CitationProps } from "."

// An inline source pill that opens a keyboard- and touch-accessible preview card.
defineOptions({ inheritAttrs: false })
const { index, title, href, domain, snippet, showDomain = false, defaultOpen, ariaLabel, class: className } = defineProps<CitationProps>()
const open = defineModel<boolean | undefined>("open", { default: undefined })
const slots = defineSlots<{ snippet?(): unknown }>()
const titleId = useId()
const resolvedDomain = computed(() => domain ?? deriveDomain(href))
const hasIndex = computed(() => index !== undefined && index !== null && index !== "")

function hasNodes(nodes: unknown): boolean {
  if (!Array.isArray(nodes)) return nodes != null
  return (nodes as VNode[]).some((node) =>
    node.type === Fragment ? hasNodes(node.children) : node.type !== Comment && !(node.type === Text && String(node.children).trim() === ""),
  )
}
const hasSnippet = () => Boolean(snippet) || Boolean(slots.snippet && hasNodes(slots.snippet()))
</script>

<template>
  <PopoverRoot v-model:open="open" :default-open="defaultOpen" :modal="false">
    <PopoverTrigger as-child>
      <button
        type="button"
        data-slot="citation"
        v-bind="$attrs"
        :data-show-domain="showDomain || undefined"
        :aria-label="ariaLabel ?? (resolvedDomain ? `${title} (${resolvedDomain})` : title)"
        :class="cn(citationTriggerClassName, className)"
      >
        <span v-if="hasIndex" data-slot="citation-index">[{{ index }}]</span>
        <span v-if="(showDomain || !hasIndex) && resolvedDomain" data-slot="citation-pill-domain">{{ resolvedDomain }}</span>
      </button>
    </PopoverTrigger>
    <PopoverPortal>
      <!-- As a child, so the panel is named by the source's title, not by the pill. -->
      <PopoverContent as-child side="bottom" align="center" :side-offset="POPOVER_SIDE_OFFSET" :collision-padding="POPOVER_COLLISION_PADDING">
        <div data-slot="popover-content" :aria-labelledby="titleId" :class="cn(popoverContentClassName, citationContentClassName)">
          <div data-slot="citation-domain" :class="citationDomainClassName">
            <span class="truncate">{{ resolvedDomain }}</span>
            <IconExternalLink :size="16" aria-hidden="true" />
          </div>
          <a :id="titleId" data-slot="citation-title" :href="safeHref(href)" target="_blank" rel="noopener noreferrer" :class="citationLinkClassName">{{ title }}</a>
          <div v-if="hasSnippet()" data-slot="citation-snippet" :class="citationSnippetClassName"><slot name="snippet">{{ snippet }}</slot></div>
        </div>
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>

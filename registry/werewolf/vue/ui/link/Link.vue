<script setup lang="ts">
import { Primitive } from "reka-ui"
import { IconExternalLink } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { linkClassName, linkColors, safeRel, type LinkProps } from "."

const { variant = "default", external = false, asChild = false, href, target, rel, class: className } = defineProps<LinkProps>()
</script>

<!-- A link that opens a new tab gets noopener and noreferrer, whatever rel says. -->
<template>
  <Primitive
    :as="asChild ? undefined : 'a'"
    :as-child="asChild"
    data-slot="link"
    :data-variant="variant"
    :data-external="external || undefined"
    :href="href"
    :target="target"
    :rel="safeRel(target, rel)"
    :class="cn(linkClassName, linkColors[variant], className)"
  >
    <slot />
    <IconExternalLink v-if="external" :size="16" aria-hidden="true" />
  </Primitive>
</template>

<script setup lang="ts">
import { computed } from "vue"

import { PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious, paginationRange, type PaginationProps } from "."

const { pageCount, siblingCount = 1, getHref } = defineProps<Omit<PaginationProps, "page">>()
/** The 1-based page on screen, with v-model:page. */
const page = defineModel<number>("page")
const items = computed(() => (page.value === undefined || pageCount === undefined ? [] : paginationRange(page.value, pageCount, siblingCount)))
// With getHref every page is a link; without it each is a button that sets the page.
const to = (target: number) => (getHref ? { href: getHref(target) } : { onClick: () => (page.value = target) })
</script>

<template>
  <nav data-slot="pagination" aria-label="Pagination">
    <slot v-if="page === undefined || pageCount === undefined" />
    <PaginationContent v-else>
      <PaginationItem><PaginationPrevious :disabled="page <= 1" v-bind="to(page - 1)" /></PaginationItem>
      <PaginationItem v-for="(item, index) in items" :key="item === 'ellipsis' ? -index : item">
        <PaginationEllipsis v-if="item === 'ellipsis'" />
        <PaginationLink v-else :is-active="item === page" :aria-label="`Page ${item}`" v-bind="to(item)">{{ item }}</PaginationLink>
      </PaginationItem>
      <PaginationItem><PaginationNext :disabled="page >= pageCount" v-bind="to(page + 1)" /></PaginationItem>
    </PaginationContent>
  </nav>
</template>

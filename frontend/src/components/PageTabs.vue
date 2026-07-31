<template>
  <!-- Shared tab strip used to group related beneficiary pages under a
       single nav entry. Each tab is just a route link, so the underlying
       pages keep their own data loading and state — no component surgery
       needed to merge two pages into one nav item. -->
  <nav class="flex gap-1 border-b border-gray-200 mb-6" role="tablist">
    <RouterLink
      v-for="tab in tabs"
      :key="tab.href"
      :to="tab.href"
      role="tab"
      class="inline-flex items-center min-h-[48px] px-4 text-base font-medium border-b-2 -mb-px transition-colors"
      :class="isActive(tab.href)
        ? 'border-purple-600 text-purple-700'
        : 'border-transparent text-gray-500 hover:text-gray-800 hover:border-gray-300'"
      :aria-selected="isActive(tab.href)"
    >
      {{ tab.label }}
    </RouterLink>
  </nav>
</template>

<script setup>
import { useRoute } from 'vue-router'

const props = defineProps({
  // [{ label: 'All Events', href: '/eventcalendar' }, ...]
  tabs: { type: Array, required: true },
})

const route = useRoute()

function isActive(href) {
  // Exact match on the base path, plus prefix match so detail routes
  // (e.g. /courses/12) keep their parent tab highlighted.
  return route.path === href || route.path.startsWith(href + '/')
}
</script>

<template>
  <!-- Shared tab strip used to group related beneficiary pages under a
       single nav entry. Each tab is just a route link, so the underlying
       pages keep their own data loading and state — no component surgery
       needed to merge two pages into one nav item. -->
  <nav class="mb-6 inline-flex gap-1 rounded-full border-2 border-line/10 bg-white/70 p-1 backdrop-blur-xl" role="tablist">
    <RouterLink
      v-for="tab in tabs"
      :key="tab.href"
      :to="tab.href"
      role="tab"
      class="ps-navpill"
      :class="isActive(tab.href) ? 'ps-navpill-active' : ''"
      :aria-selected="isActive(tab.href)"
      :aria-current="isActive(tab.href) ? 'page' : undefined"
    >
      <span
        v-if="isActive(tab.href)"
        class="h-2 w-2 shrink-0 rounded-full bg-teal-deep"
        aria-hidden="true"
      ></span>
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

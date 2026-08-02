<template>
  <!-- Minimal chrome for logged-out visitors. Deliberately NOT the app
       Header: that renders role-specific navigation and a language picker
       tied to a session this reader doesn't have. -->
  <header class="border-b-2 border-line/12 bg-white">
    <div class="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-4 md:px-6">
      <RouterLink to="/blog" class="ps-display text-lg">Passion to Serve</RouterLink>
      <nav class="flex items-center gap-2">
        <RouterLink to="/blog" class="ps-navpill">Stories</RouterLink>
        <RouterLink to="/" class="ps-btn ps-btn-primary !min-h-10 !px-4 !text-sm">
          Join us
        </RouterLink>
      </nav>
    </div>
  </header>
</template>

<script setup>
import { RouterLink } from 'vue-router'
</script>

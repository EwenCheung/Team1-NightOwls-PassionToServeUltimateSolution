<template>
  <footer class="mt-16 border-t-2 border-line/12 bg-white">
    <div class="mx-auto w-full max-w-6xl px-4 py-10 text-center md:px-6">
      <h2 class="ps-display text-2xl">Want to be at the next one?</h2>
      <p class="mx-auto mt-2 max-w-lg text-sm leading-6 text-ink-soft">
        Whether you'd like to join an event or help run one, there's a place for you.
      </p>
      <div class="mt-5 flex flex-wrap justify-center gap-3">
        <RouterLink to="/" class="ps-btn ps-btn-primary">Sign up</RouterLink>
        <RouterLink to="/" class="ps-btn ps-btn-ghost">Volunteer with us</RouterLink>
      </div>
      <p class="mt-8 text-xs text-ink-soft">
        Photos are shared with the permission of the people in them.
      </p>
    </div>
  </footer>
</template>

<script setup>
import { RouterLink } from 'vue-router'
</script>

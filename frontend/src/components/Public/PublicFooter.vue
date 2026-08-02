<template>
  <footer class="mt-16 border-t-2 border-line/12 bg-white">
    <div class="mx-auto w-full max-w-6xl px-4 py-10 text-center md:px-6">
      <h2 class="ps-display text-2xl">Want to be at the next one?</h2>
      <p class="mx-auto mt-2 max-w-lg text-sm leading-6 text-ink-soft">
        Whether you'd like to join an event or help run one, there's a place for you.
      </p>
      <!-- Both buttons used to point at bare "/", which dropped the reader on
           the landing page to work out which door was theirs. ?login= opens
           the form they asked for. -->
      <div class="mt-5 flex flex-wrap justify-center gap-3">
        <RouterLink :to="{ path: '/', query: { login: 'member' } }" class="ps-btn ps-btn-primary">
          Sign up as a member
        </RouterLink>
        <RouterLink :to="{ path: '/', query: { login: 'volunteer' } }" class="ps-btn ps-btn-ghost">
          Volunteer with us
        </RouterLink>
      </div>
      <p class="mt-4 text-sm text-ink-soft">
        Or
        <RouterLink to="/browse" class="font-semibold text-teal-deep underline-offset-4 hover:underline">
          see what's coming up
        </RouterLink>
        first — no account needed.
      </p>
      <p class="mt-8 text-xs text-ink-soft">
        Photos are shared with the permission of the people in them.
      </p>
    </div>
  </footer>
</template>

<script setup>
import { RouterLink } from 'vue-router'
</script>

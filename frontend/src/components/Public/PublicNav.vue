<template>
  <!-- One chrome for every logged-out page: the landing page, the public
       event browser, and the blog.

       This started life as its own minimal bar, deliberately not the app
       Header, because the Header rendered member navigation to people with
       no session. That reason is gone: Header.navItems now has a logged-out
       branch (Home / Events / Blog), so reusing it gives public pages the
       same logo, nav pills, mobile drawer and language switcher as the rest
       of the app — and the switcher matters most to exactly these readers,
       who have to get through the public pages before they can log in. -->
  <Header :show-profile="false">
    <template #actions>
      <!-- Login is reachable from every tab, not just home: people arrive on
           a blog post from Facebook or on an event from a printed QR code,
           and shouldn't have to find their way back to the front page to
           sign in. Each door carries ?login= so the landing page opens the
           right form on arrival. -->
      <div class="relative" ref="menuWrap">
        <button
          class="ps-btn ps-btn-primary !min-h-10 !px-3.5 !text-sm"
          @click="open = !open"
          :aria-expanded="open"
          aria-haspopup="menu"
        >
          Log in
          <svg
            class="h-3.5 w-3.5 transition-transform duration-200"
            :class="open ? 'rotate-180' : ''"
            viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"
          >
            <path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 10.585l3.71-3.354a.75.75 0 111.02 1.1l-4.22 3.815a.75.75 0 01-1.02 0L5.21 8.33a.75.75 0 01.02-1.12z" clip-rule="evenodd"/>
          </svg>
        </button>

        <div
          v-show="open"
          class="ps-card absolute right-0 z-[60] mt-3 w-60 overflow-hidden !rounded-2xl p-1.5"
          role="menu"
          @keydown.esc.prevent.stop="open = false"
        >
          <RouterLink
            v-for="door in DOORS"
            :key="door.role"
            :to="{ path: '/', query: { login: door.role } }"
            class="flex min-h-11 flex-col justify-center rounded-xl px-3 py-1.5 transition-colors hover:bg-brand-tint"
            role="menuitem"
            @click="open = false"
          >
            <span class="text-sm font-bold text-ink">{{ door.label }}</span>
            <span class="text-xs text-ink-soft">{{ door.hint }}</span>
          </RouterLink>
        </div>
      </div>
    </template>
  </Header>
</template>

<script setup>
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { onClickOutside } from '@vueuse/core'
import Header from '@/components/Header/Header.vue'

const DOORS = [
  { role: 'member',    label: 'Member',    hint: 'Join events and take courses' },
  { role: 'volunteer', label: 'Volunteer', hint: 'Give your time at an event' },
  { role: 'staff',     label: 'Staff',     hint: 'Passion To Serve organisers' },
]

const open = ref(false)
const menuWrap = ref(null)
onClickOutside(menuWrap, () => { open.value = false })
</script>

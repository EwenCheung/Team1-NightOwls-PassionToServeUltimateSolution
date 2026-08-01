<template>
  <header class="sticky top-0 z-50 h-16 w-full bg-white shadow px-4 md:px-6">
    <div class="h-full flex items-center justify-between">
      <!-- Left: Logo -->
      <RouterLink v-if="showLogo" :to="homeHref" class="flex items-center">
        <span class="text-lg font-bold text-purple-600">Passion To Serve</span>
      </RouterLink>

      <!-- Center (desktop only): Navbar -->
      <nav v-if="showNav" class="hidden lg:flex flex-1">
        <ul class="w-full flex justify-center gap-8 font-medium">
          <li v-for="item in navItems" :key="item.href">
            <RouterLink
              :to="item.href"
              :class="[
                'inline-flex items-center min-h-[48px] px-1 text-gray-400 hover:text-gray-900',
                $route.path.startsWith('/operatorevents') && item.href === '/operatorevents' ? '!text-black font-medium' : ''
              ]"
              active-class="!text-black font-medium"
            >
              {{ item.name }}
              <span
                v-if="item.badgeCount > 0"
                class="ml-1.5 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-purple-600 text-white text-xs font-semibold"
                :title="$t('announcements.unreadTitle', { count: item.badgeCount })"
              >{{ item.badgeCount }}</span>
            </RouterLink>
          </li>
        </ul>
      </nav>

        <!-- Right actions -->
        <div class="flex items-center gap-4">

        <!-- Language switcher.
             Shown to beneficiaries, and to anyone not yet logged in.
             The logged-out case matters: a beneficiary who doesn't read
             English has to get through the landing page and login before
             they reach the app, so gating the language control behind
             login puts it on the far side of the barrier it removes.
             Operators and volunteers are staff/local volunteers, so once
             they're signed in the switcher is hidden to keep their
             header uncluttered. -->
        <div v-if="role === 'beneficiary' || !role" class="relative">
          <select
            :value="locale"
            @change="onLocaleChange"
            class="appearance-none text-sm border border-gray-300 rounded-md pl-8 pr-6 py-1.5 text-gray-700 bg-white hover:border-gray-400 cursor-pointer"
            :aria-label="$t('nav.language')"
          >
            <option v-for="(name, code) in SUPPORTED_LANGUAGES" :key="code" :value="code">{{ name }}</option>
          </select>
          <svg class="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10" />
            <path d="M2 12h20M12 2a15 15 0 010 20M12 2a15 15 0 000 20" />
          </svg>
        </div>

        <!-- Profile: show on MD+, but LG will show username inline -->
        <div v-if="showProfile" class="relative hidden md:block" ref="profileWrap">
          <button
            ref="profileBtn"
            class="inline-flex items-center gap-2 rounded-md px-2 py-1 hover:bg-black/5"
            @click="profileOpen = !profileOpen"
            :aria-expanded="profileOpen"
            aria-haspopup="menu"
          >

            <img
              :src="avatarUrl"
              :key="avatarUrl"
              alt="Profile picture"
              class="h-8 w-8 rounded-full object-cover"
            />
            <span class="md:inline text-sm md:text-base">{{ displayName }}</span>
            <svg class="ml-1 h-4 w-4 text-gray-500 hidden md:block" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 10.585l3.71-3.354a.75.75 0 111.02 1.1l-4.22 3.815a.75.75 0 01-1.02 0L5.21 8.33a.75.75 0 01.02-1.12z" clip-rule="evenodd"/>
            </svg>
          </button>

          <!-- Dropdown -->
          <div
            v-show="profileOpen"
            ref="profileMenu"
            class="absolute right-0 mt-2 w-44 rounded-lg border bg-white shadow-lg ring-1 ring-black/5 z-[60]"
            role="menu"
            @keydown.esc.prevent.stop="profileOpen = false"
          >
            <template v-for="item in profileHref" :key="item.id || item.href">
              <!-- Link items -->
              <RouterLink
                v-if="item.href"
                :to="item.href"
                class="block px-3 py-2 text-sm hover:bg-black/5"
                role="menuitem"
                @click="profileOpen = false"
              >
                {{ item.text }}
              </RouterLink>

              <!-- Action items -->
              <button
                v-else
                class="block w-full text-left px-3 py-2 text-sm hover:bg-black/5"
                role="menuitem"
                @click="() => { profileOpen = false; handleAction(item) }"
              >
                {{ item.text }}
              </button>
            </template>
          </div>
        </div>
        <!-- Hamburger: show on SM + MD -->
        <button
            v-if="showNav"
            class="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-md hover:bg-black/5"
            @click="open = !open"
            :aria-expanded="open"
            aria-controls="mobile-menu"
            aria-label="Open menu"
        >
            <svg v-if="!open" xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/>
            </svg>
            <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
            </svg>
        </button>
        </div>
    </div>

    <!-- Drawer overlay (shared) -->
    <div v-show="open" class="fixed inset-0 z-[60] lg:hidden">
      <div class="absolute inset-0 bg-black/40" @click="open = false"></div>

      <!-- Drawer panel -->
      <aside
        class="absolute right-0 top-0 h-full w-56 bg-white shadow-xl p-6
               transform transition-transform duration-300"
        :class="open ? 'translate-x-0' : 'translate-x-full'"
      >
        <button class="ml-auto mb-4 block text-2xl" @click="open = false" aria-label="Close">×</button>

        <!-- MD-only content: nav links ONLY -->
        <nav v-if="showNav" class="hidden md:block lg:hidden">
          <ul class="flex flex-col gap-3 font-medium">
            <li v-for="item in navItems" :key="item.href">
              <RouterLink
              class="block px-2 py-2 hover:bg-black/5 rounded"
              :to="item.href"
              :class="[
                'text-gray-400 hover:text-gray-900',
                $route.path.startsWith('/operatorevents') && item.href === '/operatorevents' ? '!text-black font-medium' : ''
              ]"
              active-class="!text-black font-medium"
              >
                {{ item.name }}
                <span
                  v-if="item.badgeCount > 0"
                  class="ml-2 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-purple-600 text-white text-xs font-semibold"
                >{{ item.badgeCount }}</span>
              </RouterLink>
            </li>
          </ul>
        </nav>

        <!-- SM-only content: EVERYTHING in drawer -->
        <nav v-if="showNav" class="md:hidden">
          <ul class="flex flex-col gap-3 font-medium">
            <li v-for="item in navItems" :key="item.href">
              <RouterLink
                class="flex items-center min-h-[48px] px-3 text-base hover:bg-black/5 rounded"
                :to="item.href"
                :class="[
                  'text-gray-400 hover:text-gray-900',
                  $route.path === item.href ? '!text-black font-medium' : ''
                ]"
                active-class="!text-black font-medium"
                @click="open = false"
              >
                {{ item.name }}
                <span
                  v-if="item.badgeCount > 0"
                  class="ml-2 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-purple-600 text-white text-xs font-semibold"
                >{{ item.badgeCount }}</span>
              </RouterLink>
            </li>

            <!-- Dynamic profile menu -->
            <li v-for="item in profileHref" :key="item.id || item.href">
              <RouterLink
                v-if="item.href"
                class="flex items-center min-h-[48px] px-3 text-base hover:bg-black/5 rounded"
                :to="item.href"
                :class="[
                  'text-gray-400 hover:text-gray-900',
                  $route.path.startsWith(item.href) ? '!text-black font-medium' : ''
                ]"
                @click="open = false"
              >
                {{ item.text }}
              </RouterLink>

              <button
                v-else
                class="flex items-center w-full min-h-[48px] text-left px-3 text-base hover:bg-black/5 rounded"
                @click="() => { open = false; handleAction(item) }"
              >
                {{ item.text }}
              </button>
            </li>
          </ul>
        </nav>
      </aside>
    </div>
  </header>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuth } from '@/composables/useAuth';
import { setLocale } from '@/i18n';
import { SUPPORTED_LANGUAGES } from '@/data/languages';
import { useUnreadAnnouncements } from '@/composables/useUnreadAnnouncements';

const { displayName, avatarUrl, role, logout } = useAuth();
const { t, locale } = useI18n();

function onLocaleChange(e) {
  setLocale(e.target.value);
}

// Unread announcement badge. Module-level state shared with the
// Announcements page, so marking things read there updates this badge
// without an event bus. Beneficiaries only — operators and volunteers
// have their own announcement surfaces (or none yet).
const { unreadCount, refreshUnreadCount } = useUnreadAnnouncements();

const props = defineProps({
  showLogo:           { type: Boolean, default: true },
  showNav:            { type: Boolean, default: true },
  showProfile:        { type: Boolean, default: true },
});

const navItems = computed(() => {
  // Beneficiary nav is deliberately kept to 4 items. Courses/My Notes and
  // Event Calendar/My Calendar are each grouped behind one entry, with a
  // PageTabs strip on the pages themselves. Six top-level choices was a lot
  // of cognitive load for users who may be reading in a second language.
  const base = [
    { name: t('nav.home'), href: '/home'},
    { name: t('nav.courses'), href: '/courses'},
    { name: t('nav.calendar'), href: '/eventcalendar'},
    // badgeCount is rendered as a small pill next to the label; only the
    // Announcements entry uses it today.
    { name: t('nav.announcement'), href: '/announcement', badgeCount: unreadCount },
  ];

  if (role.value === 'operator') {
    return [
      { name: 'Home',         href: '/operator' },
      { name: 'My Events',    href: '/operatorevents' },
      { name: 'Event Calendar', href: '/operatorcalendar' },
      { name: 'Announcement', href: '/operatorannouncement' },
    ];
  }
  if (role.value === 'volunteer') {
    return [
      { name: 'Opportunities', href: '/volunteer/opportunities' },
      { name: 'My Shifts',     href: '/volunteer/shifts' },
      { name: 'Announcements', href: '/volunteer/announcements', badgeCount: unreadCount },
      { name: 'Hours & Certs', href: '/volunteer/certificates' },
    ];
  }
  return base;
})
const homeHref = computed(() => {
  if (role.value === 'operator')  return '/operator'
  if (role.value === 'volunteer') return '/volunteer/opportunities'
  return '/home'
})
const profileHref = computed(() => {
  const base = [
    { id: 'profile', text: t('nav.myProfile'), href: '/profile' },
    { id: 'logout',  text: t('nav.logOut'),    onClick: 'logout' },
  ];

  if (role.value === 'operator') {
    return base.map(item =>
      item.id === 'profile' ? { ...item, href: '/operatordashboard' } : item
    );
  }
  if (role.value === 'volunteer') {
    return base.map(item =>
      item.id === 'profile' ? { ...item, href: '/volunteer/portal' } : item
    );
  }
  return base;
});

const emit = defineEmits(['action']);

const open = ref(false);          // mobile drawer

const profileOpen = ref(false);   // md+ profile dropdown
const profileWrap = ref(null);
const profileBtn  = ref(null);
const profileMenu = ref(null);
const api = import.meta.env.VITE_API_URL;

async function handleAction(item) {
  if (item.onClick === 'logout') {
    await logout();
    await fetch(`${api}/auth/logout`, { credentials: 'include' }).catch(() => {});
    window.location.href = '/';
    return;
  }
  if (item.onClick) emit('action', item.onClick);
}

function onEscape(e) {
  if (e.key === 'Escape') {
    open.value = false;
    profileOpen.value = false;
  }
}

function onDocClick(e) {
  // Profile
  if (profileOpen.value) {
    const els = [profileWrap.value, profileBtn.value, profileMenu.value];
    if (!els.some(el => el && el.contains(e.target))) {
      profileOpen.value = false;
    }
  }
}

onMounted(() => {
  window.addEventListener('keydown', onEscape);
  document.addEventListener('click', onDocClick, true); // capture for reliability

  // Only beneficiaries have an announcements surface with read tracking so
  // far; volunteers get theirs in stage 2. Fails silently — no badge is a
  // better outcome than an error for supplementary UI.
  // Beneficiaries and volunteers both receive announcements; operators
  // post them rather than receive them, so the composable no-ops for them.
  refreshUnreadCount(role.value);
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onEscape);
  document.removeEventListener('click', onDocClick, true);
})
</script>

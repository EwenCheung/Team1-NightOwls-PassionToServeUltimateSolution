<template>
  <!-- The <header> stays sticky and in-flow so pages keep pushing content
       below it exactly as before; the visible chrome is the floating glass
       bar inside it, not the header band itself. -->
  <header class="sticky top-0 z-50 w-full px-3 pt-3 pb-2 md:px-5 md:pt-4">
    <div class="ps-glass mx-auto flex h-16 max-w-[1400px] items-center gap-3 rounded-full px-3 md:px-4">
      <!-- Left: logo -->
      <RouterLink
        v-if="showLogo"
        :to="homeHref"
        class="group flex shrink-0 items-center gap-2.5 rounded-full pr-2"
      >
        <span
          class="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-2 border-line bg-white transition-transform duration-300 ease-out group-hover:-rotate-12"
        >
          <img src="/utils/Passion%20to%20Serve%20Logo.webp" alt="" class="h-9 w-9 object-contain" />
        </span>
        <span class="hidden leading-none sm:block">
          <span class="ps-display block text-[1.0625rem]">Passion to Serve</span>
          <span class="ps-eyebrow mt-0.5 text-[0.5625rem] text-teal-deep">Singapore</span>
        </span>
      </RouterLink>

      <!-- Center (desktop): nav. Active item is a raised white pill; the dot
           is a second signal so state never rests on colour alone, and
           aria-current carries it to assistive tech. -->
      <nav v-if="showNav" class="hidden flex-1 lg:flex" :aria-label="$t('nav.home')">
        <ul class="flex w-full justify-center gap-1">
          <li v-for="item in navItems" :key="item.href">
            <RouterLink
              :to="item.href"
              class="ps-navpill"
              :class="isNavActive(item.href) ? 'ps-navpill-active' : ''"
              :aria-current="isNavActive(item.href) ? 'page' : undefined"
            >
              <span
                v-if="isNavActive(item.href)"
                class="h-2 w-2 shrink-0 rounded-full bg-teal-deep"
                aria-hidden="true"
              ></span>
              {{ item.name }}
              <span
                v-if="item.badgeCount > 0"
                class="ml-0.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full border-2 border-line bg-coral px-1.5 text-xs font-bold text-ink"
                :title="$t('announcements.unreadTitle', { count: item.badgeCount })"
              >{{ item.badgeCount }}</span>
            </RouterLink>
          </li>
        </ul>
      </nav>

      <!-- Right actions -->
      <div class="ml-auto flex min-w-0 items-center gap-2">
        <!-- Language switcher.
             Shown to beneficiaries, and to anyone not yet logged in.
             The logged-out case matters: a beneficiary who doesn't read
             English has to get through the landing page and login before
             they reach the app, so gating the language control behind
             login puts it on the far side of the barrier it removes.
             Operators and volunteers are staff/local volunteers, so once
             they're signed in the switcher is hidden to keep their
             header uncluttered. -->
        <!-- Capped width: the select sizes itself to its widest option, and a
             long endonym (e.g. বাংলা spelled out) pushed the whole bar past
             320px. It truncates instead; the full name stays in the dropdown. -->
        <div v-if="role === 'beneficiary' || !role" class="relative min-w-0">
          <select
            :value="locale"
            @change="onLocaleChange"
            class="ps-input min-h-11 w-auto max-w-[7.5rem] appearance-none truncate rounded-full border-line/20 bg-white/80 pl-9 pr-8 text-sm font-semibold sm:max-w-none"
            :aria-label="$t('nav.language')"
          >
            <option v-for="(name, code) in SUPPORTED_LANGUAGES" :key="code" :value="code">{{ name }}</option>
          </select>
          <svg class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-deep" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10" />
            <path d="M2 12h20M12 2a15 15 0 010 20M12 2a15 15 0 000 20" />
          </svg>
          <svg class="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-soft" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 10.585l3.71-3.354a.75.75 0 111.02 1.1l-4.22 3.815a.75.75 0 01-1.02 0L5.21 8.33a.75.75 0 01.02-1.12z" clip-rule="evenodd"/>
          </svg>
        </div>

        <!-- Right-hand slot for pages that put their own control where the
             account menu normally sits — the landing page uses it for staff
             sign-in, which shouldn't share the row of public login buttons. -->
        <slot name="actions" />

        <!-- Account control: lime, carries both the person and their role. -->
        <div v-if="showProfile" class="relative hidden md:block" ref="profileWrap">
          <button
            ref="profileBtn"
            class="ps-btn ps-btn-lime !px-1.5 !pr-3"
            @click="profileOpen = !profileOpen"
            :aria-expanded="profileOpen"
            aria-haspopup="menu"
          >
            <img
              :src="avatarUrl"
              :key="avatarUrl"
              alt=""
              class="h-8 w-8 rounded-full border-2 border-line object-cover"
            />
            <span class="flex flex-col items-start leading-none">
              <span class="text-sm font-bold">{{ displayName }}</span>
              <span v-if="roleLabel" class="mt-0.5 text-[0.5625rem] font-bold uppercase tracking-[0.14em] opacity-70">
                {{ roleLabel }}
              </span>
            </span>
            <svg class="h-4 w-4 shrink-0 transition-transform duration-200" :class="profileOpen ? 'rotate-180' : ''" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 10.585l3.71-3.354a.75.75 0 111.02 1.1l-4.22 3.815a.75.75 0 01-1.02 0L5.21 8.33a.75.75 0 01.02-1.12z" clip-rule="evenodd"/>
            </svg>
          </button>

          <!-- Dropdown -->
          <div
            v-show="profileOpen"
            ref="profileMenu"
            class="ps-card absolute right-0 z-[60] mt-3 w-52 overflow-hidden !rounded-2xl p-1.5"
            role="menu"
            @keydown.esc.prevent.stop="profileOpen = false"
          >
            <template v-for="item in profileHref" :key="item.id || item.href">
              <!-- Link items -->
              <RouterLink
                v-if="item.href"
                :to="item.href"
                class="flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-ink transition-colors hover:bg-brand-tint"
                role="menuitem"
                @click="profileOpen = false"
              >
                {{ item.text }}
              </RouterLink>

              <!-- Action items -->
              <button
                v-else
                class="flex min-h-11 w-full items-center rounded-xl px-3 text-left text-sm font-semibold text-coral-deep transition-colors hover:bg-coral/15"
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
          class="ps-btn-circle lg:hidden"
          @click="open = !open"
          :aria-expanded="open"
          aria-controls="mobile-menu"
          aria-label="Open menu"
        >
          <svg v-if="!open" xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 7h16M4 12h16M4 17h16"/>
          </svg>
          <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </button>
      </div>
    </div>

    <!-- Mobile drawer: full-height, opaque, oversized targets. -->
    <div v-show="open" id="mobile-menu" class="fixed inset-0 z-[60] lg:hidden">
      <div class="absolute inset-0 bg-ink/45 backdrop-blur-sm" @click="open = false"></div>

      <aside
        class="ps-dots absolute right-0 top-0 flex h-full w-[86%] max-w-sm transform flex-col border-l-2 border-line bg-canvas shadow-2xl transition-transform duration-300"
        :class="open ? 'translate-x-0' : 'translate-x-full'"
      >
        <div class="flex items-center justify-between border-b-2 border-line/10 px-5 py-4">
          <span class="ps-eyebrow">Menu</span>
          <button class="ps-btn-circle" @click="open = false" aria-label="Close">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <div class="flex-1 overflow-y-auto px-4 py-5">
          <!-- MD-only content: nav links ONLY -->
          <nav v-if="showNav" class="hidden md:block lg:hidden">
            <ul class="flex flex-col gap-2">
              <li v-for="item in navItems" :key="item.href">
                <RouterLink
                  :to="item.href"
                  class="flex min-h-[52px] items-center gap-3 rounded-2xl px-4 text-lg font-bold text-ink-soft transition-colors hover:bg-white"
                  :class="isNavActive(item.href) ? '!text-ink bg-white border-2 border-line' : ''"
                  :aria-current="isNavActive(item.href) ? 'page' : undefined"
                  @click="open = false"
                >
                  <span class="h-2.5 w-2.5 shrink-0 rounded-full" :class="isNavActive(item.href) ? 'bg-teal-deep' : 'bg-line/15'" aria-hidden="true"></span>
                  {{ item.name }}
                  <span
                    v-if="item.badgeCount > 0"
                    class="ml-auto inline-flex h-6 min-w-[24px] items-center justify-center rounded-full border-2 border-line bg-coral px-2 text-xs font-bold text-ink"
                    :title="$t('announcements.unreadTitle', { count: item.badgeCount })"
                  >{{ item.badgeCount }}</span>
                </RouterLink>
              </li>
            </ul>
          </nav>

          <!-- SM-only content: EVERYTHING in drawer -->
          <nav v-if="showNav" class="md:hidden">
            <ul class="flex flex-col gap-2">
              <li v-for="item in navItems" :key="item.href">
                <RouterLink
                  :to="item.href"
                  class="flex min-h-[52px] items-center gap-3 rounded-2xl px-4 text-lg font-bold text-ink-soft transition-colors hover:bg-white"
                  :class="isNavActive(item.href) ? '!text-ink bg-white border-2 border-line' : ''"
                  :aria-current="isNavActive(item.href) ? 'page' : undefined"
                  @click="open = false"
                >
                  <span class="h-2.5 w-2.5 shrink-0 rounded-full" :class="isNavActive(item.href) ? 'bg-teal-deep' : 'bg-line/15'" aria-hidden="true"></span>
                  {{ item.name }}
                  <span
                    v-if="item.badgeCount > 0"
                    class="ml-auto inline-flex h-6 min-w-[24px] items-center justify-center rounded-full border-2 border-line bg-coral px-2 text-xs font-bold text-ink"
                    :title="$t('announcements.unreadTitle', { count: item.badgeCount })"
                  >{{ item.badgeCount }}</span>
                </RouterLink>
              </li>
            </ul>

            <!-- Account block. Gated as a whole: the avatar card was already
                 behind showProfile, but the My Profile / Log Out list below it
                 wasn't, so a logged-out visitor on a public page was offered
                 both. -->
            <template v-if="showProfile">
            <hr class="my-5 border-t-2 border-line/10" />

            <div class="mb-3 flex items-center gap-3 rounded-2xl border-2 border-line bg-lime px-3 py-2.5">
              <img :src="avatarUrl" :key="avatarUrl" alt="" class="h-10 w-10 rounded-full border-2 border-line object-cover" />
              <span class="flex flex-col leading-none">
                <span class="text-sm font-bold text-ink">{{ displayName }}</span>
                <span v-if="roleLabel" class="mt-1 text-[0.5625rem] font-bold uppercase tracking-[0.14em] text-ink/70">{{ roleLabel }}</span>
              </span>
            </div>

            <ul class="flex flex-col gap-2">
              <li v-for="item in profileHref" :key="item.id || item.href">
                <RouterLink
                  v-if="item.href"
                  :to="item.href"
                  class="flex min-h-[52px] items-center rounded-2xl px-4 text-base font-bold text-ink-soft transition-colors hover:bg-white"
                  :class="$route.path.startsWith(item.href) ? '!text-ink bg-white' : ''"
                  @click="open = false"
                >
                  {{ item.text }}
                </RouterLink>

                <button
                  v-else
                  class="flex min-h-[52px] w-full items-center rounded-2xl px-4 text-left text-base font-bold text-coral-deep transition-colors hover:bg-coral/15"
                  @click="() => { open = false; handleAction(item) }"
                >
                  {{ item.text }}
                </button>
              </li>
            </ul>
            </template>
            <!-- Nothing here when logged out on purpose: the Log in menu sits
                 in the top bar at every width, so the drawer would only be
                 repeating it. -->
          </nav>
        </div>
      </aside>
    </div>
  </header>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { useAuth } from '@/composables/useAuth';
import { setLocale } from '@/i18n';
import { SUPPORTED_LANGUAGES } from '@/data/languages';
import { useUnreadAnnouncements } from '@/composables/useUnreadAnnouncements';

const { displayName, avatarUrl, role, logout } = useAuth();
const { t, locale } = useI18n();
const route = useRoute();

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
  // All Events/My Events are grouped behind one Events entry, with a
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
  // Logged out. Three public doors, and only these three: a visitor with no
  // session would otherwise get the member nav (/home, /courses…), every
  // item of which bounces them to the login page. `match` covers the detail
  // routes that belong to a tab but don't sit under its path.
  if (!role.value) {
    return [
      { name: 'Home',   href: '/' },
      { name: 'Events', href: '/browse', match: ['/browse', '/events'] },
      { name: 'Blog',   href: '/blog' },
    ];
  }
  return base;
})

// Active state was previously three near-duplicate expressions (one per
// breakpoint) plus a special case for /operatorevents/:id. Folding the
// prefix match in here covers that case and every future detail route.
function isNavActive(href) {
  const item = navItems.value.find((i) => i.href === href);
  const prefixes = item?.match ?? [href];
  return prefixes.some((p) => route.path === p || route.path.startsWith(p + '/'));
}

const roleLabel = computed(() => {
  const labels = { operator: 'Organiser', volunteer: 'Volunteer', beneficiary: 'Member' };
  return labels[role.value] || '';
});

const homeHref = computed(() => {
  if (role.value === 'operator')  return '/operator'
  if (role.value === 'volunteer') return '/volunteer/opportunities'
  if (!role.value)                return '/'
  return '/home'
})
const profileHref = computed(() => {
  const base = [
    { id: 'profile', text: t('nav.myProfile'), href: '/profile' },
    { id: 'logout',  text: t('nav.logOut'),    onClick: 'logout' },
  ];

  if (role.value === 'operator') {
    const mapped = base.map(item =>
      item.id === 'profile' ? { ...item, href: '/operatordashboard' } : item
    );
    // Configuration rather than day-to-day work, so it lives in the account
    // menu instead of taking a slot in the main nav beside Events and
    // Announcements. Inserted before Log Out, which stays last.
    mapped.splice(mapped.findIndex(i => i.id === 'logout'), 0, {
      id: 'aisettings', text: 'AI Settings', href: '/operatoraisettings',
    });
    return mapped;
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

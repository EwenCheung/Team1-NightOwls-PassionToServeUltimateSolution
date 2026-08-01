<template>
  <!-- Header -->
  <Header v-if="!loadingUser"/>

  <!-- Loading state -->
  <div
    v-if="loadingUser || loading"
    class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 text-ink-soft"
  >
    <LoadingScreen />
  </div>

  <!-- Auth / load error -->
  <div v-else-if="authError || errorMsg" class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
    <StateBlock variant="error" title="We couldn't load your profile" :description="authError || errorMsg" />
  </div>

  <!-- Page content -->
  <div v-else class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
    <PageHero
      eyebrow="Your account"
      title="Profile &"
      highlight="progress"
      lede="Keep your details, interests and languages up to date so we can point you at the right events and courses."
      accent="lime"
      class="mt-4"
    />
    <div class="mt-6 grid grid-cols-1 gap-6 md:grid-cols-12">
      <!-- Sidebar -->
      <aside class="md:col-span-5 lg:col-span-5 md:sticky md:top-6 h-fit">
        <!-- Profile card -->
        <FlipCard :flipped="showQR" class="w-full h-auto" style="min-height: 500px">
          <template #default>

            <section class="ps-card relative h-full p-5">
              <!-- QR button-->
                  <button
                    class="ps-btn-circle absolute right-3 top-3 z-10 !h-10 !w-10"
                    aria-label="Show profile QR"
                    @click="showQR = true"
                  >
                    <!-- QR icon -->
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 text-ink-soft">
                      <rect x="3" y="3" width="6" height="6"></rect>
                      <rect x="15" y="3" width="6" height="6"></rect>
                      <rect x="3" y="15" width="6" height="6"></rect>
                      <path d="M15 15h2v2h-2zM19 15h2M15 19h2M19 19h2"></path>
                    </svg>
                  </button>
              <div class="flex flex-col items-center">
                <div class="relative">
                  <!-- large avatar -->
                  <img
                    :src="profileAvatarUrl"
                    :key="profileAvatarUrl"
                    alt="Profile picture"
                    class="h-32 w-32 rounded-full object-cover"
                  />
                  <button
                    class="ps-btn-circle absolute bottom-0 right-0 !h-10 !w-10"
                    aria-label="Change profile picture"
                    @click="showEdit = true"
                  >
                    <!-- pencil icon -->
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"
                      fill="none" stroke="currentColor" stroke-width="2"
                      stroke-linecap="round" stroke-linejoin="round"
                      class="w-4 h-4 text-ink-soft">
                      <path d="M12 20h9" />
                      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>
                    </svg>
                  </button>
                </div>
    
                <div class="mt-3 text-center max-w-full">
                  <p class="font-semibold text-ink">{{ userData.name }}</p>
                  <p
                    class="text-sm text-ink-soft max-w-[220px] md:max-w-full truncate inline-block align-top"
                    :title="userData.email"
                  >
                    {{ userData.email }}
                  </p>
                </div>
              </div>
    
              <!-- quick stats -->
              <dl class="mt-5 grid grid-cols-3 gap-3 text-center">
              <!-- Signed up -->
              <div
                role="button"
                tabindex="0"
                class="flex cursor-pointer flex-col items-center justify-center rounded-2xl py-2 transition-colors hover:bg-brand-tint/60"
                @click="openPopup('events')"
                @keydown.enter="openPopup('events')"
                @keydown.space.prevent="openPopup('events')"
                aria-label="Open My Events"
              >
                <dt class="ps-eyebrow !text-[0.625rem] whitespace-nowrap">Signed up</dt>
                <dd class="ps-display mt-1 text-3xl">{{ counts.events }}</dd>
              </div>

              <!-- Favourites -->
              <div
                role="button"
                tabindex="0"
                class="flex cursor-pointer flex-col items-center justify-center rounded-2xl py-2 transition-colors hover:bg-brand-tint/60"
                @click="openPopup('faves')"
                @keydown.enter="openPopup('faves')"
                @keydown.space.prevent="openPopup('faves')"
                aria-label="Open Favourites"
              >
                <dt class="ps-eyebrow !text-[0.625rem] whitespace-nowrap">Favourites</dt>
                <dd class="ps-display mt-1 text-3xl">{{ counts.favourites }}</dd>
              </div>

              <!-- Following -->
              <div
                role="button"
                tabindex="0"
                class="flex cursor-pointer flex-col items-center justify-center rounded-2xl py-2 transition-colors hover:bg-brand-tint/60"
                @click="openPopup('follows')"
                @keydown.enter="openPopup('follows')"
                @keydown.space.prevent="openPopup('follows')"
                aria-label="Open Following"
              >
                <dt class="ps-eyebrow !text-[0.625rem] whitespace-nowrap">Following</dt>
                <dd class="ps-display mt-1 text-3xl">{{ counts.following }}</dd>
              </div>
            </dl>
    
    
              <!-- quick links -->
              <ul class="mt-5 space-y-1">
                <!-- Collapsible: Basic information-->
                <li class="md:hidden">
                  <button
                    type="button"
                    class="flex min-h-11 w-full items-center justify-between rounded-2xl px-3 text-left font-semibold text-ink transition-colors hover:bg-brand-tint/60"
                    @click="toggleBasics"
                    :aria-expanded="showBasics ? 'true' : 'false'"
                    aria-controls="basic-info-inline"
                  >
                    <span>Basic information</span>
                    <!-- chevron -->
                    <svg class="w-4 h-4 transition-transform"
                      :class="showBasics ? 'rotate-180' : ''"
                      xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
                      stroke="currentColor" stroke-width="2">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/>
                    </svg>
                  </button>
    
                  <!-- Inline expansion  -->
                  <transition name="fade" appear>
                    <div
                      v-show="showBasics"
                      id="basic-info-inline"
                      class="mt-2 p-4"
                    >
                      <div v-if="!editingBasics" class="space-y-3 text-sm">
                        <div class="grid grid-cols-3 gap-2">
                          <span class="text-ink-soft">Name</span>
                          <span class="col-span-2 break-words">{{ userData.name || '—' }}</span>
                        </div>
                        <div class="grid grid-cols-3 gap-2">
                          <span class="text-ink-soft">Email</span>
                          <span class="col-span-2 break-all">{{ userData.email || '—' }}</span>
                        </div>
                        <div class="grid grid-cols-3 gap-2">
                          <span class="text-ink-soft">Telegram</span>
                          <span class="col-span-2 break-words">{{ userData.telegram || '—' }}</span>
                        </div>
                        <div class="grid grid-cols-3 gap-2">
                          <span class="text-ink-soft">Matric No.</span>
                          <span class="col-span-2 break-words">{{ userData.matri_number || '—' }}</span>
                        </div>
                        <div class="grid grid-cols-3 gap-2">
                          <span class="text-ink-soft">Matric Year</span>
                          <span class="col-span-2 break-words">{{ userData.matri_year || '—' }}</span>
                        </div>
                        <div class="grid grid-cols-3 gap-2">
                          <span class="text-ink-soft">Faculty</span>
                          <span class="col-span-2 break-words">{{ userData.faculty || '—' }}</span>
                        </div>
    
                        <div class="pt-2 flex justify-end">
                          <button
                            type="button"
                            class="rounded border bg-brand-tint text-brand hover:bg-brand-tint text-sm px-3 py-1.5"
                            @click="startInlineEdit"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
    
                      <!-- Cancel + Save -->
                      <div v-else>
                        <ProfileDetails
                          :items="userData"
                          :editable="false"
                          :start-in-edit="true"
                          :use-external-actions="true"
                          @save="onSaveBasicsInline"
                        >
                          <template #actions="{ save }">
                            <div class="mt-2 flex justify-end gap-2">
                              <button
                                type="button"
                                class="ps-btn ps-btn-ghost !min-h-10"
                                @click="cancelInlineEdit"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                class="rounded-full bg-ink text-white text-sm px-3 py-1.5"
                                @click="save()"
                              >
                                Save
                              </button>
                            </div>
                          </template>
                        </ProfileDetails>
                      </div>
                    </div>
                  </transition>
                </li>
    
                <!-- My Events -> open popup -->
                <li>
                  <a
                    class="group flex min-h-11 items-center rounded-2xl px-3 font-semibold text-ink transition-colors hover:cursor-pointer hover:bg-brand-tint/60"
                    @click.prevent="openPopup('events')"
                  >
                    <div class="flex items-center justify-between">
                      <span>My Events</span>
                    </div>
                  </a>
                </li>
                
                <!-- Favourites -> open popup -->
                <li>
                  <a
                    class="group flex min-h-11 items-center rounded-2xl px-3 font-semibold text-ink transition-colors hover:cursor-pointer hover:bg-brand-tint/60"
                    @click.prevent="openPopup('faves')"
                  >
                    <div class="flex items-center justify-between">
                      <span>Favourites</span>
                    </div>
                  </a>
                </li>
    
                <!-- Following -> open popup -->
                <li>
                  <a
                    class="group flex min-h-11 items-center rounded-2xl px-3 font-semibold text-ink transition-colors hover:cursor-pointer hover:bg-brand-tint/60"
                    @click.prevent="openPopup('follows')"
                  >
                    <div class="flex items-center justify-between">
                      <span>Following</span>
                    </div>
                  </a>
                </li>
              </ul>
            </section>
          </template>
          <template #back>
            <QrCodeModal
                :value="userData.beneficiary_id != null ? String(userData.beneficiary_id).padStart(3, '0') : ''"
                :name="userData.name || ''"
                @close="showQR = false"
                @downloaded="showSuccess('Your QR Code is ready!')"
              />
          </template>
        </FlipCard>
      </aside>

      <!-- Main -->
      <main class="md:col-span-7 lg:col-span-7">
        <Transition tag="div" name="fade" appear>
          <section
            id="basic-info"
            class="hidden md:block mx-auto rounded-2xl border border-line/15 bg-white p-6 md:p-8 shadow-sm"
          >
            <div class="mb-4">
              <h2 class="text-base font-semibold text-ink">Basic information</h2>
              <p class="text-sm text-ink-soft">Update your profile details.</p>
            </div>
            <ProfileDetails :items="userData" @save="onSaveBasics" />
          </section>
        </Transition>
      </main>
    </div>

    <!-- Edit avatar modal -->
    <Teleport to="body">
      <EditProfilePicture
        v-if="showEdit"
        :initial-src="profileAvatarUrl"
        @close="onClose"
        @save="onSaveAvatar"
      />
    </Teleport>

    <!-- Events popup -->
    <EventsPopup
      v-model="showEventsPopup"
      title="My Events"
      :items="myEvents"
      :loading="eventsLoading"
      :query="eventsQuery"
      :has-overlay-modal="showEventDetailsModal"
      @search="(q) => eventsQuery = q"
      @toggle-fav="(ev) => toggleFavInList(ev)"
      @view="openEventDetails"
      @register="handleRegisterFromPopup"
    />
    <!-- Favourites popup -->
    <EventsPopup
      v-model="showFavesPopup"
      title="Favourites"
      :items="myFaves"
      :loading="favesLoading"
      :query="favesQuery"
      :has-overlay-modal="showEventDetailsModal"
      @search="(q) => favesQuery = q"
      @toggle-fav="(ev) => toggleFavInList(ev)"
      @view="openEventDetails"
      @register="handleRegisterFromPopup"
    />
    <!-- Followers popup -->
    <FollowersPopUp
      v-model="showFollowersPopup"
      title="Following"
      :items="myFollows"
      :loading="followsLoading"
      :query="followsQuery"
      @search="(q) => followsQuery = q"
      @unfollow="unfollowInList"
    />

    <!-- Event details modal -->
    <EventDetailsModal
      v-if="showEventDetailsModal && selectedEvent"
      :event="selectedEvent"
      :has-overlay-modal="showRegFormModalFromDetails"
      @close="showEventDetailsModal = false"
      @toggle-fav="toggleFavFromDetails"
      @register="registerFromDetails"
      @toggle-follow="followFromDetails"
      @show-registration-form="showRegistrationFormFromDetails"
    />

    <Transition name="fade-backdrop" appear>
      <div v-if="showEventsPopup || showFavesPopup || showFollowersPopup || showEdit" class="fixed inset-0 z-51 bg-ink/45 backdrop-blur-sm"></div>
    </Transition>
    <Transition name="fade-backdrop" appear>
      <div v-if="showEventDetailsModal && selectedEvent" class="fixed inset-0 z-53 bg-ink/45 backdrop-blur-sm"></div>
    </Transition>

    <!-- Registration Form Modal (from EventDetailsModal) -->
    <Transition name="fade-backdrop" appear>
      <div v-if="showRegFormModalFromDetails" class="fixed inset-0 z-[110] bg-ink/45 backdrop-blur-sm"></div>
    </Transition>
    <RegistrationFormModal
      v-if="showRegFormModalFromDetails && selectedEvent"
      :event-id="selectedEvent.id"
      :event-title="selectedEvent.title"
      :form-id="selectedEvent.formId"
      :is-unregistering="selectedEvent.registered"
      @close="closeRegFormModalFromDetails"
      @submitted="handleRegistrationFromDetailsSubmitted"
      @unregistered="handleUnregistrationFromDetails"
    />

    <!-- CBD Confetti Effect -->
    <CbdEffects
      v-if="showConfetti && confettiCbd"
      :cbd="confettiCbd"
      @complete="handleConfettiComplete"
    />

  </div>
</template>

<script setup>
import { ref, onMounted, computed, reactive } from 'vue';
import { apiClient } from '@/utils/api';
import { useAuth } from '@/composables/useAuth';
import { useToast } from '@/composables/useToast';
import { useModalScrollLock } from '@/composables/useModalScrollLock';
import Header from '@/components/Header/Header.vue'
import PageHero from '@/components/PageHero.vue'
import StateBlock from '@/components/StateBlock.vue';
import EditProfilePicture from '@/components/Modal/EditProfilePicture.vue';
import ProfileDetails from '@/components/Card/ProfileDetails.vue';
import LoadingScreen from '@/components/LoadingScreen.vue';
import EventsPopup from '@/components/Modal/EventsPopUp.vue';
import FollowersPopUp from '@/components/Modal/FollowersPopUp.vue';
import EventDetailsModal from '@/components/Modal/EventDetailsModal.vue';
import RegistrationFormModal from '@/components/Modal/RegistrationFormModal.vue';
import QrCodeModal from '@/components/Modal/QrCodeModal.vue';
import FlipCard from '@/components/ui/flip-card/FlipCard.vue';
import CbdEffects from '@/components/Animations/CbdEffects.vue';

const showQR = ref(false);
const { loading: loadingUser, error: authError, loadOnce, updateAvatar } = useAuth();
const { showSuccess, showError } = useToast();
const loading    = ref(true);
const errorMsg   = ref('');
const profileRow = ref(null);
const showEdit   = ref(false);

const counts = reactive({
  events: 0,
  favourites: 0,
  following: 0
});

const showBasics = ref(false);
const editingBasics = ref(false);
const showEventsPopup    = ref(false);
const showFavesPopup     = ref(false);
const showFollowersPopup = ref(false);
const eventsLoading = ref(false);
const favesLoading  = ref(false);
const followsLoading= ref(false);
const eventsQuery  = ref('');
const favesQuery   = ref('');
const followsQuery = ref('');
const myEvents  = ref([]);
const myFaves   = ref([]);
const myFollows = ref([]);
const showEventDetailsModal = ref(false);
const selectedEvent = ref(null);
const showRegFormModalFromDetails = ref(false);
const showConfetti = ref(false);
const confettiCbd = ref(null);

onMounted(async () => {
  try { await loadOnce(); } catch {};
  await loadProfile();
  await loadCountsAndLists();
});

function updateCounts() {
  counts.events = myEvents.value.length;
  counts.favourites = myFaves.value.length;
  counts.following = myFollows.value.length;
}

async function loadProfile () {
  loading.value = true;
  errorMsg.value = '';
  try {
    const resp = await apiClient.get('/beneficiary/profPg');
    profileRow.value = Array.isArray(resp) ? resp[0] : resp;
  } catch (e) {I
    errorMsg.value = e?.message || 'Failed to load profile';
  } finally {
    loading.value = false;
  }
};

const fallbackAvatar = new URL('../assets/profile_picture.png', import.meta.url).href;
const profileAvatarUrl = computed(() => profileRow.value?.picture || fallbackAvatar);

const userData = computed(() => ({
  name:           profileRow.value?.name,
  email:          profileRow.value?.email,
  telegram:       profileRow.value?.telegram,
  beneficiary_id: profileRow.value?.beneficiary_id,
}));

async function onSaveBasics (form) {
  const body = {
    telegram: form.telegram ?? null,
  };
  try {
    await apiClient.patch('/beneficiary/profPg', body);
    await loadProfile();
    showSuccess('Your information has been updated successfully!')
  } catch (e) {
    console.error('Update failed:', e);
    showError('Failed to update profile information');
  }
};

function onClose () { showEdit.value = false; };

async function onSaveAvatar (file) {
  try {
    const formData = new FormData();
    formData.append('file', file);
    await apiClient.patch('/beneficiary/profPg', formData);

    const dataUrl = await fileToDataURL(file);
    const newPictureUrl = `${dataUrl}#${Date.now()}`;
    profileRow.value = { ...(profileRow.value || {}), picture: newPictureUrl };
    updateAvatar(newPictureUrl);
    showSuccess('Profile picture updated successfully!')
    showEdit.value = false;
  } catch (e) {
    console.error('Avatar update failed:', e);
    showError('Failed to update profile picture');
  }
};

function fileToDataURL (file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

function toggleBasics () { showBasics.value = !showBasics.value; };
function startInlineEdit () { editingBasics.value = true; };
function cancelInlineEdit () { editingBasics.value = false; };
async function onSaveBasicsInline (form) {
  await onSaveBasics(form);
  editingBasics.value = false;
};

function normalizeEventFromBackend(row) {
  return {
    id: row.event_id ?? row.id,
    operator_id: row.operator_id,
    title: row.title,
    subheader: row.subheader ?? row.description ?? '',
    description: row.description,
    where: row.location,
    tag: row.cbd,
    organizer: row.operator_name,
    start: row.start_ts,
    end: row.end_ts,
    poster: row.poster,
    isFollowingOrganizer: !!row.followed_at,
    isFavorite: !!row.favourited_at,
    registered: !!row.registered_at,
    numSignups: row.num_signups,
    maxSignups: row.max_signups,
    formId: row.form_id,
  };
};

function extractRows(res) {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res?.rows)) return res.rows;
  return [];
};

async function loadCountsAndLists() {
  try {
    const registeredRes = await apiClient.get('/beneficiary/profPg/registeredEvents');
    const registeredRows = extractRows(registeredRes);
    // console.log(registeredRows[0])
    myEvents.value = registeredRows.map(normalizeEventFromBackend);

    const favedRes = await apiClient.get('/beneficiary/profPg/favouritedEvents');
    const favedRows = extractRows(favedRes);
    //console.log(favedRows[0])
    myFaves.value = favedRows.map(normalizeEventFromBackend);
    const followedRes = await apiClient.get('/beneficiary/profPg/followedOperators');
    const followedRows = extractRows(followedRes);
    myFollows.value = followedRows.map(normalizeFollowRow);
    updateCounts();
  } catch (e) {
    console.error('Failed to load counts/lists:', e);
  }
}

function normalizeFollowRow(row) {
  return {
    operator_id: Number(row.operator_id ?? row.id),
    name: row.name ?? 'Unknown Operator',
    picture: row.picture ?? '',
    email: row.email ?? ''
  };
}

async function openPopup(type) {
  const map = {
    events: {
      show: showEventsPopup,
      data: myEvents,
      loading: eventsLoading
    },
    faves: {
      show: showFavesPopup,
      data: myFaves,
      loading: favesLoading
    },
    follows: {
      show: showFollowersPopup,
      data: myFollows,
      loading: followsLoading
    }
  };
  const entry = map[type];
  if (!entry) return;
  entry.show.value = true;
  if (!entry.data.value.length) {
    entry.loading.value = true;
    try { await loadCountsAndLists(); } finally { entry.loading.value = false; };
  }
};

async function toggleFavInList(ev) {
  if (!ev) return;

  const next = !ev.isFavorite;
  ev.isFavorite = next;

  try {
    if (next) {
      await apiClient.post('/beneficiary/events/favourite', { eventID: ev.id });
      if (!myFaves.value.some(e => e.id === ev.id)) {
        myFaves.value = [{ ...ev }, ...myFaves.value];
      }
    } else {
      await apiClient.delete('/beneficiary/events/unfavourite', { eventID: ev.id });
      myFaves.value = myFaves.value.filter(e => e.id !== ev.id);
    }
    myEvents.value = myEvents.value.map(e =>
      e.id === ev.id ? { ...e, isFavorite: next } : e
    );
    updateCounts();
  } catch (e) {
    console.error('Failed to toggle favourite:', e);
    ev.isFavorite = !next;
  }
}
async function unfollowInList(club) {
  if (!club?.operator_id) return;
  try {
    await apiClient.delete('/beneficiary/follows/unfollow', { operatorID: Number(club.operator_id) });
    myFollows.value = myFollows.value.filter(c => c.operator_id !== club.operator_id);
    myEvents.value.forEach(ev => { if (ev.operator_id === club.operator_id) ev.isFollowingOrganizer = false; });
    myFaves.value.forEach(ev => { if (ev.operator_id === club.operator_id) ev.isFollowingOrganizer = false; });
  } catch (e) {
    console.error('Failed to unfollow:', e);
  }
  updateCounts();
};

function openEventDetails(ev) {
  if (!ev) return;

  // Check if this event is in myEvents (registered events) and merge the data
  const registeredVersion = myEvents.value.find(e => e.id === ev.id);
  if (registeredVersion) {
    // Use registered version which has accurate registration status
    selectedEvent.value = { ...ev, ...registeredVersion };
  } else {
    selectedEvent.value = ev;
  }

  showEventDetailsModal.value = true;
};

async function toggleFavFromDetails() {
  const ev = selectedEvent.value;
  if (!ev) return;

  const next = !ev.isFavorite;
  ev.isFavorite = next;

  try {
    if (next) {
      await apiClient.post('/beneficiary/events/favourite', { eventID: ev.id });
      if (!myFaves.value.some(e => e.id === ev.id)) {
        myFaves.value = [{ ...ev }, ...myFaves.value];
      }
    } else {
      await apiClient.delete('/beneficiary/events/unfavourite', { eventID: ev.id });
      myFaves.value = myFaves.value.filter(e => e.id !== ev.id);
    }
    myEvents.value = myEvents.value.map(e =>
      e.id === ev.id ? { ...e, isFavorite: next } : e
    );
    updateCounts();
  } catch (e) {
    ev.isFavorite = !next;
    console.error('Failed to toggle favourite:', e);
  }
}

async function followFromDetails() {
  const ev = selectedEvent.value;
  if (!ev) return;

  const isFollowing = !!ev.isFollowingOrganizer;
  const operatorIdNum = Number(ev.operator_id);
  if (!Number.isFinite(operatorIdNum) || operatorIdNum <= 0) {
    console.error('Bad operator id', { operatorIdNum, ev });
    return;
  }
  ev.isFollowingOrganizer = !isFollowing;
  try {
    if (isFollowing) {
      await apiClient.delete('/beneficiary/follows/unfollow', { operatorID: operatorIdNum });
      myFollows.value = myFollows.value.filter(c => c.operator_id !== operatorIdNum);
    } else {
      await apiClient.post('/beneficiary/follows/follow', { operatorID: operatorIdNum });

      if (!myFollows.value.some(c => c.operator_id === operatorIdNum)) {
        myFollows.value = [
          { operator_id: operatorIdNum, name: ev.organizer ?? 'Unknown Operator' },
          ...myFollows.value
        ];
      }
    }
    myEvents.value = myEvents.value.map(e =>
      e.operator_id === operatorIdNum ? { ...e, isFollowingOrganizer: !isFollowing } : e
    );

    myFaves.value = myFaves.value.map(e =>
      e.operator_id === operatorIdNum ? { ...e, isFollowingOrganizer: !isFollowing } : e
    );
    updateCounts();
  } catch (e) {
    ev.isFollowingOrganizer = isFollowing;
    console.error('Failed to toggle follow:', e);
  }
}

async function registerFromDetails() {
  const ev = selectedEvent.value;
  if (!ev) return;
  const willRegister = !ev.registered;
  const eventId = ev.id;
  const tag = ev.tag;

  ev.registering = true;
  try {
    if (willRegister) {
      await apiClient.post('/beneficiary/events/registration', { eventID: eventId });
    } else {
      await apiClient.delete('/beneficiary/events/unregistration', { eventID: eventId });
    }

    // Refetch from backend to get accurate data
    await loadCountsAndLists();

    // Update selectedEvent with fresh data
    const updatedInEvents = myEvents.value.find(e => e.id === eventId);
    const updatedInFaves = myFaves.value.find(e => e.id === eventId);

    if (updatedInEvents) {
      selectedEvent.value = updatedInEvents;
    } else if (updatedInFaves) {
      selectedEvent.value = updatedInFaves;
    }

    // Show confetti if registering and has a CBD tag
    if (willRegister && tag) {
      confettiCbd.value = tag;
      showConfetti.value = true;
    }
  } catch (e) {
    console.error('Failed to (un)register:', e);
  } finally {
    if (selectedEvent.value) {
      selectedEvent.value.registering = false;
    }
  }
}

async function handleRegisterFromPopup(ev) {
  if (!ev) return;
  
  const willRegister = !ev.registered;
  
  try {
    if (!ev.formId) {
      if (willRegister) {
        await apiClient.post('/beneficiary/events/registration', { eventID: ev.id });
      } else {
        await apiClient.delete('/beneficiary/events/unregistration', { eventID: ev.id });
      }
    }
    
    if (willRegister) {
      ev.registered = true;
      ev.numSignups = (Number(ev.numSignups) || 0) + 1;
      
      if (!myEvents.value.some(e => e.id === ev.id)) {
        myEvents.value = [{ ...ev }, ...myEvents.value];
      }
    } else {
      ev.registered = false;
      ev.numSignups = Math.max(0, (Number(ev.numSignups) || 0) - 1);
      myEvents.value = myEvents.value.filter(e => e.id !== ev.id);
    }
    myFaves.value = myFaves.value.map(e =>
      e.id === ev.id ? { ...e, registered: ev.registered, numSignups: ev.numSignups } : e
    );
    
    updateCounts();
  } catch (e) {
    console.error('Failed to update registration status:', e);
    ev.registered = !willRegister;
  }
}

function showRegistrationFormFromDetails() {
  if (!selectedEvent.value) return;
  showRegFormModalFromDetails.value = true;
}

function closeRegFormModalFromDetails() {
  showRegFormModalFromDetails.value = false;
}

async function handleRegistrationFromDetailsSubmitted() {
  const eventId = selectedEvent.value?.id;
  const tag = selectedEvent.value?.tag;

  if (selectedEvent.value) {
    // Refetch from backend to get accurate data
    await loadCountsAndLists();

    // Update selectedEvent with fresh data
    const updatedInEvents = myEvents.value.find(e => e.id === eventId);
    const updatedInFaves = myFaves.value.find(e => e.id === eventId);

    if (updatedInEvents) {
      selectedEvent.value = updatedInEvents;
    } else if (updatedInFaves) {
      selectedEvent.value = updatedInFaves;
    }

    // Show confetti if there's a CBD tag
    if (tag) {
      confettiCbd.value = tag;
      showConfetti.value = true;
    }
  }
  closeRegFormModalFromDetails();
}

async function handleUnregistrationFromDetails() {
  const eventId = selectedEvent.value?.id;

  if (selectedEvent.value) {
    // Refetch from backend to get accurate data
    await loadCountsAndLists();

    // Update selectedEvent with fresh data from myFaves (it won't be in myEvents anymore)
    const updatedInFaves = myFaves.value.find(e => e.id === eventId);

    if (updatedInFaves) {
      selectedEvent.value = updatedInFaves;
    }
  }
  closeRegFormModalFromDetails();
}

function handleConfettiComplete() {
  showConfetti.value = false;
  confettiCbd.value = null;
}

const isAnyModalOpen = computed(() =>
  showEventsPopup.value || showFavesPopup.value || showFollowersPopup.value || showEventDetailsModal.value || showRegFormModalFromDetails.value
);
useModalScrollLock(isAnyModalOpen);
</script>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity 0.4s ease, transform 0.4s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; transform: scale(0.95);}
.fade-enter-to,
.fade-leave-from {
  opacity: 1;
  transform: scale(1);
}

.fade-backdrop-enter-active,
.fade-backdrop-leave-active {
  transition: opacity 0.4s ease;
}

.fade-backdrop-enter-from,
.fade-backdrop-leave-to {
  opacity: 0;
}

.fade-backdrop-enter-to,
.fade-backdrop-leave-from {
  opacity: 1;
}
</style>
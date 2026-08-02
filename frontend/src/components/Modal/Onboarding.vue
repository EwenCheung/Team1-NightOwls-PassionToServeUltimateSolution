<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[71] flex justify-center items-center px-4 py-7 overflow-y-auto">
      <!-- Uses the app's own kit (ps-card / ps-input / ps-btn). This is the
           first screen a new member ever sees, so it should not look like a
           different product from the one they just signed up for. -->
      <div class="ps-card w-full max-w-md overflow-hidden">
        <transition name="fade" mode="out-in">
          <div :key="pageNum" class="px-6 py-7 sm:px-8" :class="pageNum >= 2 && pageNum <= 4 ? 'min-h-[440px]' : ''">
            <div v-if="pageNum === 1">
              <p class="ps-eyebrow mb-3 text-teal-deep">
                <span class="h-1.5 w-1.5 rounded-full bg-teal-deep" aria-hidden="true"></span>
                {{ t('onboarding.eyebrow') }}
              </p>
              <h2 class="ps-display text-3xl">
                {{ firstName ? t('onboarding.welcomeTitle', { name: firstName }) : t('onboarding.welcomeTitleAnon') }}
              </h2>
              <p class="mt-4 text-sm leading-relaxed text-ink-soft">
                {{ t('onboarding.welcomeBody') }}
              </p>
            </div>

            <div v-else-if="pageNum === 2">
              <h2 class="ps-display text-2xl">{{ t('onboarding.aboutYouTitle') }}</h2>
              <p class="mt-2 mb-6 text-sm leading-relaxed text-ink-soft">
                {{ t('onboarding.aboutYouBody') }}
              </p>

              <form class="space-y-4">
                <div>
                  <label class="ps-label">{{ t('onboarding.nameLabel') }}</label>
                  <div class="ps-input flex items-center !bg-canvas text-ink-soft">{{ displayName }}</div>
                </div>

                <div>
                  <label for="phone" class="ps-label">{{ t('onboarding.phoneLabel') }}</label>
                  <input
                    type="tel"
                    v-model="form.phone"
                    id="phone"
                    placeholder="+65 1234 5678"
                    class="ps-input"
                    :class="errors.phone ? '!border-coral-deep' : ''"
                  />
                  <p v-if="errors.phone" class="mt-1.5 text-xs font-semibold text-coral-deep">{{ errors.phone }}</p>
                </div>

                <div>
                  <label for="picture" class="ps-label">
                    {{ t('onboarding.photoLabel') }} <span class="font-normal normal-case tracking-normal">{{ t('onboarding.optional') }}</span>
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    id="picture"
                    @change="onPictureChange"
                    class="block w-full max-w-full text-sm text-ink-soft
                           file:mr-3 file:min-h-10 file:cursor-pointer file:rounded-full file:border-2
                           file:border-line file:bg-lime file:px-4 file:text-sm file:font-bold file:text-ink"
                  />
                </div>
              </form>
            </div>

            <div v-else-if="pageNum === 3">
              <h2 class="ps-display text-2xl">{{ t('onboarding.interestsTitle') }}</h2>
              <p class="mt-2 mb-5 text-sm leading-relaxed text-ink-soft">{{ t('onboarding.interestsBody') }}</p>
              <p v-if="errors.interests" class="mb-4 text-xs font-semibold text-coral-deep">{{ errors.interests }}</p>

              <div class="mb-6">
                <p class="ps-label">{{ t('onboarding.coursesLabel') }}</p>
                <div class="flex flex-wrap gap-2.5">
                  <CBD
                    v-for="track in courseTracks"
                    :key="track.value"
                    :label="track.label"
                    :active="selectedInterests.includes(track.value)"
                    @click="toggleSelection(selectedInterests, track.value)"
                  />
                </div>
              </div>

              <div>
                <p class="ps-label">{{ t('onboarding.activitiesLabel') }}</p>
                <div class="flex flex-wrap gap-2.5">
                  <CBD
                    v-for="tag in activityTags"
                    :key="tag.value"
                    :label="tag.label"
                    :active="selectedActivityTags.includes(tag.value)"
                    @click="toggleSelection(selectedActivityTags, tag.value)"
                  />
                </div>
              </div>
            </div>

            <div v-else-if="pageNum === 4">
              <h2 class="ps-display text-2xl">{{ t('onboarding.goalTitle') }}</h2>
              <p class="mt-2 mb-5 text-sm leading-relaxed text-ink-soft">{{ t('onboarding.goalBody') }}</p>

              <div class="mb-5">
                <label for="learning_goal" class="ps-label">{{ t('onboarding.goalLabel') }}</label>
                <textarea
                  v-model="form.learning_goal"
                  id="learning_goal"
                  rows="3"
                  :placeholder="t('onboarding.goalPlaceholder')"
                  class="ps-input resize-none py-2.5"
                />
              </div>

              <div v-if="selectedInterests.length">
                <p class="ps-label">
                  {{ t('onboarding.knowledgeLabel') }} <span class="font-normal normal-case tracking-normal">{{ t('onboarding.optional') }}</span>
                </p>
                <div class="space-y-3">
                  <div v-for="track in interestedTracks" :key="track.value">
                    <p class="mb-1.5 text-xs font-semibold text-ink-soft">{{ track.label }}</p>
                    <div class="flex flex-wrap gap-2">
                      <button
                        v-for="level in skillLevels"
                        :key="level.value"
                        type="button"
                        @click="setKnowledgeLevel(track.value, level.value)"
                        class="ps-btn !min-h-9 !px-3.5 !text-xs"
                        :class="form.starting_knowledge[track.value] === level.value ? 'ps-btn-lime' : 'ps-btn-ghost'"
                      >
                        {{ t(`onboarding.level_${level.value}`) }}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div v-else-if="pageNum === 5" class="text-center">
              <span class="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full border-2 border-line bg-lime text-3xl" aria-hidden="true">🎉</span>
              <h2 class="ps-display text-2xl">{{ t('onboarding.doneTitle') }}</h2>
              <!-- Reflect back what they just told us, rather than generic
                   "make the most of your experience" filler. -->
              <p class="mt-3 text-sm leading-relaxed text-ink-soft">
                {{ firstTrackLabel ? t('onboarding.doneBodyTrack', { track: firstTrackLabel }) : t('onboarding.doneBody') }}
              </p>
              <p v-if="generalError" class="mt-4 rounded-2xl border-2 border-coral/40 bg-coral/10 px-4 py-3 text-sm font-semibold text-coral-deep">
                {{ generalError }}
              </p>
            </div>
          </div>
        </transition>

        <div class="px-6 pb-6 sm:px-8">
          <div v-if="pageNum === 1">
            <button @click="nextPage" class="ps-btn ps-btn-primary w-full">{{ t('onboarding.start') }}</button>
          </div>

          <div v-else-if="pageNum === maxPage">
            <button @click="nextPage" :disabled="loading" class="ps-btn ps-btn-lime w-full">
              {{ loading ? t('onboarding.submitting') : t('onboarding.finish') }}
            </button>
          </div>

          <div v-else class="flex items-center justify-between gap-3">
            <button
              @click="previousPage"
              class="ps-btn ps-btn-ghost !px-4"
              :disabled="pageNum === 2"
            >{{ t('onboarding.back') }}</button>

            <div class="flex gap-2" aria-hidden="true">
              <button
                v-for="page in (maxPage - pagesNotInSlider)"
                :key="page"
                @click="navigateToPage(page + 1)"
                class="h-2.5 rounded-full border-2 border-line transition-all duration-300"
                :class="pageNum === page + 1 ? 'w-8 bg-lime' : 'w-2.5 bg-white'"
                :aria-label="`Go to page ${page + 1}`"
              />
            </div>

            <button @click="nextPage" class="ps-btn ps-btn-primary !px-4">{{ t('onboarding.next') }}</button>
          </div>

          <!-- The goal step used to hard-block anyone who couldn't put a
               learning goal into words — which is exactly the person this
               platform exists for. It's a prompt now, not a gate. -->
          <button
            v-if="pageNum === 4"
            @click="pageNum = maxPage"
            class="mt-3 w-full text-center text-xs font-semibold text-ink-soft underline-offset-4 hover:underline"
          >{{ t('onboarding.skip') }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>


<script setup>
import { reactive, ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { apiClient } from '@/utils/api';
import { useAuth } from '@/composables/useAuth';
import { COURSE_TRACKS, ACTIVITY_TAGS } from '@/constants/interests';
import CBD from '../Button/CBD.vue';

const emit = defineEmits(['close']);

const router = useRouter();
const { t } = useI18n();

const { loading: loadingUser, error: authError, displayName, loadOnce } = useAuth();

// Greeting someone by name costs nothing and is the difference between a form
// and a welcome.
const firstName = computed(() => (displayName.value || '').trim().split(/\s+/)[0] || '');
const loading = ref(false);
const pageNum = ref(1);
const maxPage = 5;
const pagesNotInSlider = 2;

const courseTracks = COURSE_TRACKS;
const activityTags = ACTIVITY_TAGS;

const skillLevels = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'some_experience', label: 'Some experience' },
  { value: 'confident', label: 'Confident' },
];

const form = reactive({
  phone: '',
  learning_goal: '',
  starting_knowledge: {},
});

const errors = reactive({
  phone: '',
  interests: '',
});

const generalError = ref('');
const pictureFile = ref(null);

const selectedInterests = ref([]);
const selectedActivityTags = ref([]);

const interestedTracks = computed(() =>
  courseTracks.filter((track) => selectedInterests.value.includes(track.value))
);

const firstTrackLabel = computed(() => interestedTracks.value[0]?.label || '');

function toggleSelection(list, value) {
  const index = list.indexOf(value);
  if (index > -1) {
    list.splice(index, 1);
  } else {
    list.push(value);
  }
}

function setKnowledgeLevel(track, level) {
  form.starting_knowledge[track] = form.starting_knowledge[track] === level ? undefined : level;
}

function onPictureChange(e) {
  pictureFile.value = e.target.files?.[0] || null;
}

async function nextPage(){
  if (pageNum.value === 2 && !validatePage2()) {
    return;
  }
  if (pageNum.value === 3 && !validatePage3()) {
    return;
  }

  if (pageNum.value === maxPage) {
    const success = await submitDetails();
    if (success) {
      router.push('/home');
      emit('close');
    }
    return;
  }

  if(pageNum.value < maxPage) pageNum.value++;
}
function previousPage(){
  if(pageNum.value > 1) pageNum.value --;
}

function navigateToPage(targetPage) {
  if (targetPage <= pageNum.value) {
    pageNum.value = targetPage;
    return;
  }

  if (pageNum.value === 2 && !validatePage2()) return;
  if (pageNum.value === 3 && targetPage > 3 && !validatePage3()) return;

  pageNum.value = targetPage;
}

function validatePage2(){
  errors.phone = '';

  const digits = form.phone.replace(/[^\d]/g, '');
  if (!form.phone || digits.length < 8) {
    // Tells them what a good answer looks like instead of just rejecting.
    errors.phone = t('onboarding.phoneError');
    return false;
  }

  return true;
}

function validatePage3(){
  errors.interests = '';

  if (selectedInterests.value.length === 0 && selectedActivityTags.value.length === 0) {
    errors.interests = t('onboarding.interestsError');
    return false;
  }

  return true;
}

// The learning goal is deliberately no longer validated — see the Skip button.

async function submitDetails() {
  if (!validatePage2() || !validatePage3()) {
    return false;
  }

  loading.value = true;
  generalError.value = '';

  try {
    const body = new FormData();
    body.append('phone', form.phone);
    body.append('interests', JSON.stringify(selectedInterests.value));
    body.append('activity_tags', JSON.stringify(selectedActivityTags.value));
    body.append('learning_goal', form.learning_goal);
    body.append('starting_knowledge', JSON.stringify(form.starting_knowledge));
    if (pictureFile.value) {
      body.append('file', pictureFile.value);
    }

    const res = await apiClient.patch('/beneficiary/profPg/', body);

    if (res.message === 'Profile updated successfully') {
      return true;
    } else {
      generalError.value = t('onboarding.saveFailed');
      return false;
    }
  } catch (e) {
    generalError.value = e?.message || t('onboarding.saveFailed');
    return false;
  } finally {
    loading.value = false;
  }
}
</script>


<style scoped>

.fade-enter-active,
.fade-leave-active {
  transition: all 0.35s ease;
}
.fade-enter-from {
  opacity: 0;
  transform: translateY(10px);
}
.fade-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

input:focus,
select:focus,
textarea:focus {
  transform: scale(1.01);
  transition: 0.15s ease;
}
</style>

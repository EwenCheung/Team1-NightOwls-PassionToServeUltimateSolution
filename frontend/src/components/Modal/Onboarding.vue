<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[71] flex justify-center items-center py-7 overflow-y-auto">
      <div class="max-w-sm w-full rounded overflow-hidden shadow-lg relative bg-white">
        <transition name="fade" mode="out-in">
          <div :key="pageNum" :class="pageNum >= 2 && pageNum <= 4 ? 'min-h-[480px]' : ''">
            <div v-if="pageNum === 1" class="px-8 py-6">
              <div class="font-bold text-3xl mb-4 text-center text-purple-600">Welcome!</div>
              <p class="text-gray-600 text-sm mb-6 mt-6">
                Your all-in-one space to discover, join, and keep track of events. Build your profile to stay connected with what's happening.
              </p>
            </div>

            <div v-else-if="pageNum === 2" class="px-8 py-6">
              <div class="font-bold text-3xl mb-4 text-center text-purple-600">
                Complete your profile
              </div>

              <p class="text-gray-600 text-sm mb-6">
                This information helps operators validate your attendance for events.
              </p>

              <form class="space-y-4">
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1">Name</label>
                  <div class="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-600">
                    {{ displayName }}
                  </div>
                </div>

                <div>
                  <label for="phone" class="block text-sm font-medium text-gray-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    v-model="form.phone"
                    id="phone"
                    placeholder="+65 1234 5678"
                    :class="['w-full rounded-lg border hover:border-purple-400 px-3 py-2 focus:ring-2 focus:ring-purple-600 focus:outline-none text-sm', errors.phone ? 'border-red-500' : 'border-gray-300']"
                  />
                  <p v-if="errors.phone" class="text-red-600 text-xs mt-1">{{ errors.phone }}</p>
                </div>

                <div>
                  <label for="picture" class="block text-sm font-medium text-gray-700 mb-1">
                    Profile Photo <span class="text-gray-400 font-normal">(optional)</span>
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    id="picture"
                    @change="onPictureChange"
                    class="w-full text-sm text-gray-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-purple-100 file:text-purple-700 hover:file:bg-purple-200"
                  />
                </div>
              </form>
            </div>

            <div v-else-if="pageNum === 3" class="px-8 py-6 flex flex-col justify-center">
              <div class="font-bold text-3xl mb-4 text-center text-purple-600">Almost there!</div>
              <p class="text-gray-600 text-center text-sm mb-2">
                Choose what you're interested in!
              </p>
              <p v-if="errors.interests" class="text-red-600 text-xs text-center mb-4">{{ errors.interests }}</p>

              <div class="mb-6">
                <p class="text-xs font-semibold text-gray-500 uppercase mb-2">Courses</p>
                <div class="flex flex-wrap gap-3">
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
                <p class="text-xs font-semibold text-gray-500 uppercase mb-2">Activities</p>
                <div class="flex flex-wrap gap-3">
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

            <div v-else-if="pageNum === 4" class="px-8 py-6">
              <div class="font-bold text-3xl mb-4 text-center text-purple-600">Your goals</div>

              <div class="mb-5">
                <label for="learning_goal" class="block text-sm font-medium text-gray-700 mb-1">
                  What do you want to learn?
                </label>
                <textarea
                  v-model="form.learning_goal"
                  id="learning_goal"
                  rows="3"
                  placeholder="e.g. I want to learn basic computer skills to apply for jobs online"
                  :class="['w-full rounded-lg border hover:border-purple-400 px-3 py-2 focus:ring-2 focus:ring-purple-600 focus:outline-none text-sm resize-none', errors.learning_goal ? 'border-red-500' : 'border-gray-300']"
                />
                <p v-if="errors.learning_goal" class="text-red-600 text-xs mt-1">{{ errors.learning_goal }}</p>
              </div>

              <div v-if="selectedInterests.length">
                <p class="block text-sm font-medium text-gray-700 mb-1">
                  What do you already know? <span class="text-gray-400 font-normal">(optional)</span>
                </p>
                <div class="space-y-3">
                  <div v-for="track in interestedTracks" :key="track.value">
                    <p class="text-xs text-gray-600 mb-1">{{ track.label }}</p>
                    <div class="flex flex-wrap gap-2">
                      <button
                        v-for="level in skillLevels"
                        :key="level.value"
                        type="button"
                        @click="setKnowledgeLevel(track.value, level.value)"
                        :class="['text-xs rounded-full border px-3 py-1', form.starting_knowledge[track.value] === level.value ? 'bg-purple-500 text-white border-purple-500' : 'border-gray-300 text-gray-600 hover:border-purple-400']"
                      >
                        {{ level.label }}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div v-else-if="pageNum === 5" class="px-8 py-6">
              <div class="font-bold text-3xl mb-4 text-center text-purple-600">You're all set!</div>
              <p class="text-gray-600 text-center text-sm mb-4">
                Welcome aboard! Start exploring events and make the most of your experience.
              </p>
              <div v-if="generalError" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded text-sm text-center">
                {{ generalError }}
              </div>
            </div>
          </div>
        </transition>

        <div v-if="pageNum === 1" class="flex justify-center px-5 mt-2">
          <button
            @click="nextPage"
            class="bg-purple-500 hover:bg-purple-700 text-white font-bold py-2 px-6 rounded mb-5"
          >
            Start
          </button>
        </div>

        <div v-else-if="pageNum === maxPage" class="flex justify-center px-5 mt-2">
          <button
            @click="nextPage"
            :disabled="loading"
            class="bg-purple-500 hover:bg-purple-700 text-white font-bold py-2 px-6 rounded mb-5 disabled:bg-purple-300 disabled:cursor-not-allowed">
            {{ loading ? 'Submitting...' : 'Finish' }}
          </button>
        </div>

        <div v-else class="flex justify-between items-center px-5 mt-2">
          <button
            @click="previousPage"
            class="bg-purple-500 hover:bg-purple-700 text-white font-bold py-1 px-3 rounded mb-5 disabled:bg-purple-200 disabled:cursor-default"
            :disabled="pageNum===2"
          >
            Back
          </button>

          <div class="flex gap-2 mb-5 relative z-10">
            <button
              v-for="page in (maxPage - pagesNotInSlider)"
              :key="page"
              @click="navigateToPage(page + 1)"
              class="w-2.5 h-2.5 rounded-full transition-all duration-300 cursor-pointer"
              :class="pageNum === page + 1 ? 'bg-purple-600 w-8' : 'bg-purple-300 hover:bg-purple-400'"
              :aria-label="`Go to page ${page + 1}`"
            />
          </div>

          <button
            @click="nextPage"
            class="bg-purple-500 hover:bg-purple-700 text-white font-bold py-1 px-3 rounded mb-5"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>


<script setup>
import { reactive, ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { apiClient } from '@/utils/api';
import { useAuth } from '@/composables/useAuth';
import CBD from '../Button/CBD.vue';

const emit = defineEmits(['close']);

const router = useRouter();

const { loading: loadingUser, error: authError, displayName, loadOnce } = useAuth();
const loading = ref(false);
const pageNum = ref(1);
const maxPage = 5;
const pagesNotInSlider = 2;

// Matches courses.track values exactly (migration_beneficiary_courses.sql)
// so Planning/recommendations can key straight off `interests`.
const courseTracks = [
  { value: 'computer_literacy', label: 'Computer Literacy' },
  { value: 'language_literacy', label: 'Language Literacy' },
  { value: 'financial_literacy', label: 'Financial Literacy' },
];

const activityTags = [
  { value: 'sports_fitness', label: 'Sports & Fitness' },
  { value: 'health_wellness', label: 'Health & Wellness' },
  { value: 'social_activities', label: 'Social Activities' },
  { value: 'arts_creativity', label: 'Arts & Creativity' },
];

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
  learning_goal: '',
});

const generalError = ref('');
const pictureFile = ref(null);

const selectedInterests = ref([]);
const selectedActivityTags = ref([]);

const interestedTracks = computed(() =>
  courseTracks.filter((track) => selectedInterests.value.includes(track.value))
);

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
  if (pageNum.value === 4 && !validatePage4()) {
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
  if (pageNum.value === 4 && targetPage > 4 && !validatePage4()) return;

  pageNum.value = targetPage;
}

function validatePage2(){
  errors.phone = '';

  const digits = form.phone.replace(/[^\d]/g, '');
  if (!form.phone || digits.length < 8) {
    errors.phone = 'Enter a valid phone number';
    return false;
  }

  return true;
}

function validatePage3(){
  errors.interests = '';

  if (selectedInterests.value.length === 0 && selectedActivityTags.value.length === 0) {
    errors.interests = 'Pick at least one course or activity';
    return false;
  }

  return true;
}

function validatePage4(){
  errors.learning_goal = '';

  if (!form.learning_goal || !form.learning_goal.trim()) {
    errors.learning_goal = 'Let us know what you want to learn';
    return false;
  }

  return true;
}

async function submitDetails() {
  if (!validatePage2() || !validatePage3() || !validatePage4()) {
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
      generalError.value = 'Failed to update profile';
      return false;
    }
  } catch (e) {
    generalError.value = e?.message || 'Failed to submit form';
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

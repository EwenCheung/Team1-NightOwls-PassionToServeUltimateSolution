<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[71] flex justify-center items-center py-7 overflow-y-auto">
      <div class="max-w-sm w-full rounded overflow-hidden shadow-lg relative bg-white">
        <transition name="fade" mode="out-in">
          <div :key="pageNum" :class="pageNum === 2 || pageNum === 3 ? 'min-h-[480px]' : ''">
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
                  <label for="tele_handle" class="block text-sm font-medium text-gray-700 mb-1">
                    Telegram Handle
                  </label>
                  <input
                    type="text"
                    v-model="form.telegram"
                    id="tele_handle"
                    placeholder="@tele_handle (include the @)"
                    :class="['w-full rounded-lg border hover:border-purple-400 px-3 py-2 focus:ring-2 focus:ring-purple-600 focus:outline-none text-sm', errors.telegram ? 'border-red-500' : 'border-gray-300']"
                  />
                  <p v-if="errors.telegram" class="text-red-600 text-xs mt-1">{{ errors.telegram }}</p>
                </div>
              </form>
            </div>

            <div v-else-if="pageNum === 3" class="px-8 py-6 flex flex-col justify-center">
              <div class="font-bold text-3xl mb-4 text-center text-purple-600">Almost there!</div>
              <p class="text-gray-600 text-center text-sm mb-8">
                Choose categories that you are interested in!
              </p>
              <div class="flex flex-wrap gap-3 justify-center">
                <CBD
                  v-for="cbd in cbds"
                  :key="cbd"
                  :label="cbd"
                  :active="selectedCBDs.includes(cbd)"
                  @click="toggleCBD(cbd)"
                />
              </div>
            </div>

            <div v-else-if="pageNum === 4" class="px-8 py-6">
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

        <div v-else-if="pageNum === 4" class="flex justify-center px-5 mt-2">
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
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { apiClient } from '@/utils/api';
import { useAuth } from '@/composables/useAuth';
import CBD from '../Button/CBD.vue';

const emit = defineEmits(['close']);

const router = useRouter();

const { loading: loadingUser, error: authError, displayName, avatarUrl, loadOnce } = useAuth();
const loading = ref(false);
const pageNum = ref(1);
const maxPage = 4;
const pagesNotInSlider = 2;

const form = reactive({
  telegram: '',
})

const errors = reactive({
  telegram: '',
})

const generalError = ref('');

const selectedCBDs = ref([]);
const cbds = [];

function toggleCBD(cbd) {
  const index = selectedCBDs.value.indexOf(cbd);
  if (index > -1) {
    selectedCBDs.value.splice(index, 1);
  } else {
    selectedCBDs.value.push(cbd);
  }
}

async function nextPage(){
  if (pageNum.value === 2 && !validateForm()) {
    return;
  }

  if (pageNum.value === 4) {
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

  if (targetPage > 2 && pageNum.value === 2) {
    if (!validateForm()) {
      return;
    }
    pageNum.value = targetPage;
    return;
  }

  if (targetPage <= 2) {
    pageNum.value = targetPage;
    return;
  }
  pageNum.value = targetPage;
}

function validateForm(){
  errors.telegram = '';

  let isValid = true;

  if (!form.telegram || !form.telegram.startsWith('@') || form.telegram.length < 6) {
    errors.telegram = 'Must start with @ and be at least 5 characters';
    isValid = false;
  } else {
    const handle = form.telegram.slice(1);
    const isValidHandle = handle.split('').every(char => {
      return (char >= 'a' && char <= 'z') ||
             (char >= 'A' && char <= 'Z') ||
             (char >= '0' && char <= '9') ||
             char === '_';
    });

    if (!isValidHandle) {
      errors.telegram = 'Only letters, numbers, and underscores allowed';
      isValid = false;
    }
  }

  return isValid;
}

async function submitDetails() {
  if (!validateForm()) {
    return false;
  }

  loading.value = true;
  generalError.value = '';

  try {
    const body = {
      telegram: form.telegram,
      interests: selectedCBDs.value,
    };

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
select:focus {
  transform: scale(1.01);
  transition: 0.15s ease;
}
</style>

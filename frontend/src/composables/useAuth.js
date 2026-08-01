import { ref, computed } from 'vue'
import { apiClient } from '@/utils/api'
import defaultAvatar from '@/assets/profile_picture.png'

const AUTH_DISABLED = import.meta.env.VITE_AUTH_DISABLED === 'true'
const DEV_ROLE = import.meta.env.VITE_AUTH_ROLE || 'beneficiary'
const DEV_USERS = {
  beneficiary: { type: 'beneficiary', role: 'beneficiary', beneficiary_id: 0, phone: '+6500000000', name: 'Dev Beneficiary' },
  operator:    { type: 'operator',    role: 'operator',    operator_id: 0,    email: 'dev@example.com', name: 'Dev Operator' },
  volunteer:   { type: 'volunteer',   role: 'volunteer',   volunteer_id: 0,   phone: '+6500000001', name: 'Dev Volunteer' },
}

const user = ref(AUTH_DISABLED ? (DEV_USERS[DEV_ROLE] ?? DEV_USERS.beneficiary) : null);
const loading = ref(false);
const error = ref(null);
let loadPromise = null;
// The landing-page auth check can still be in flight when sign-in completes.
// A monotonically increasing version prevents that older response from
// overwriting the newer, authenticated state.
let authRequestVersion = 0;

const CACHE_KEY = 'auth_user_cache';

const displayName = computed(() =>
  user.value?.name || user.value?.email || 'Username'
);

const avatarUrl = computed(() =>
  user.value?.picture || defaultAvatar
);

const role = computed(() => user.value?.role ?? null);

function normalizeUser(raw) {
  if (!raw) return null;
  return { ...raw, role: raw.type };
}

function loadFromCache() {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      // 1 hour expiry from inactiveness
      if (parsed.cachedAt && Date.now() - parsed.cachedAt < 3600000) {
        return parsed.user;
      } else {
        localStorage.removeItem(CACHE_KEY);
      }
    }
  } catch (e) {
    console.warn('Failed to load cached user:', e);
    localStorage.removeItem(CACHE_KEY);
  }
  return null;
}

function saveToCache(userData) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({
      user: userData,
      cachedAt: Date.now()
    }));
  } catch (e) {
    console.warn('Failed to cache user:', e);
  }
}

function clearCache() {
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch (e) {
    console.warn('Failed to clear cache:', e);
  }
}

async function logout() {
  authRequestVersion += 1;
  const { supabase } = await import('@/lib/supabase.js');
  await supabase.auth.signOut().catch(() => {});
  user.value = null;
  error.value = null;
  clearCache();
  loadPromise = null;
}

function updateAvatar(newPictureUrl) {
  if (user.value) {
    user.value = { ...user.value, picture: newPictureUrl };
    saveToCache(user.value);
  }
}

async function loadOnce() {
  if (AUTH_DISABLED) return user.value;
  if (user.value) return user.value;
  if (loadPromise) return loadPromise;

  const cachedUser = loadFromCache();
  if (cachedUser) {
    user.value = cachedUser;
  }
  loading.value = true;
  error.value = null;

  const version = ++authRequestVersion;
  const request = apiClient.get('/auth/me')
    .then((raw) => {
      const nextUser = normalizeUser(raw);
      if (version === authRequestVersion) {
        user.value = nextUser;
        saveToCache(nextUser); // Cache for next time
      }
      return nextUser;
    })
    .catch((e) => {
      if (version === authRequestVersion) {
        error.value = e?.message || String(e);
        user.value = null;
        clearCache(); // Clear cache on auth failure
      }
      throw e;
    })
    .finally(() => {
      if (loadPromise === request) loadPromise = null;
      if (version === authRequestVersion) loading.value = false;
    });
  loadPromise = request;
  return request;
}

async function refresh() {
  if (AUTH_DISABLED) return user.value;
  const version = ++authRequestVersion;
  loadPromise = null;
  loading.value = true;
  error.value = null;

  try {
    const raw = await apiClient.get('/auth/me');
    const nextUser = normalizeUser(raw);
    if (version === authRequestVersion) {
      user.value = nextUser;
      saveToCache(nextUser); // Update cache
    }
    return nextUser;
  } catch (e) {
    if (version === authRequestVersion) {
      error.value = e?.message || String(e);
      user.value = null;
      clearCache(); // Clear cache on error
    }
    throw e;
  } finally {
    if (version === authRequestVersion) loading.value = false;
  }
}


export function useAuth() {
  return {
    user, loading, error,
    displayName, avatarUrl, role,
    loadOnce, refresh, logout, updateAvatar,
  }
};

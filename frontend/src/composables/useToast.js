import { reactive } from 'vue';

const toasts = reactive([]);
let toastId = 0;

export function useToast() {
  const showToast = (text, type = 'success', duration = 3000) => {
    const id = toastId++;
    const toast = {
      id,
      text,
      type, // 'success', 'error', 'info', 'warning'
      show: true
    };

    toasts.push(toast);

    setTimeout(() => {
      const index = toasts.findIndex(t => t.id === id);
      if (index > -1) {
        toasts.splice(index, 1);
      }
    }, duration);
  };

  const showSuccess = (text, duration = 3000) => {
    showToast(text, 'success', duration);
  };

  const showError = (text, duration = 3000) => {
    showToast(text, 'error', duration);
  };

  const showInfo = (text, duration = 2000) => {
    showToast(text, 'info', duration);
  };

  const showWarning = (text, duration = 3000) => {
    showToast(text, 'warning', duration);
  };

  return {
    toasts,
    showToast,
    showSuccess,
    showError,
    showInfo,
    showWarning
  };
}

import { watch } from 'vue';

export function useModalScrollLock(isOpenRef) {
  let scrollY = 0;

  watch(
    isOpenRef,
    (isOpen) => {
      if (isOpen) {
        // Save current scroll position
        scrollY = window.scrollY;

        // Calculate scrollbar width
        const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

        // Lock scroll and maintain position
        document.body.style.position = 'fixed';
        document.body.style.top = `-${scrollY}px`;
        document.body.style.width = '100%';
        document.body.style.paddingRight = `${scrollbarWidth}px`;
      } else {
        // Restore scroll
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.width = '';
        document.body.style.paddingRight = '';
        window.scrollTo(0, scrollY);
      }
    },
    { immediate: true }
  );
}

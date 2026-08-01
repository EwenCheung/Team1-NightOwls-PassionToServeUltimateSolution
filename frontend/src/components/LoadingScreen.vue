<template>
  <div
    class="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-canvas/70 backdrop-blur-sm"
    role="status"
    aria-live="polite"
  >
    <!-- Orbital loader: three rings echoing the logo mark. This replaced a
         300x300 Lottie streamed from lottie.host — a third-party network
         request on every load, which also meant the app's own loading screen
         failed when offline. Pure CSS has no such dependency. -->
    <div class="relative h-28 w-28" aria-hidden="true">
      <span class="absolute inset-0 rounded-full border-2 border-brand/20"></span>
      <span class="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-brand [animation-duration:1.1s]"></span>
      <span class="absolute inset-4 animate-spin rounded-full border-2 border-transparent border-b-teal-deep [animation-duration:1.7s]"></span>
      <span class="absolute inset-[38%] rounded-full bg-lime"></span>
    </div>

    <p class="ps-eyebrow text-teal-deep">Loading</p>
  </div>
</template>

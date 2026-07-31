<template>
    <ToastContainer />
    <PwaInstallPrompt />
    <main>
      <RouterView />
    </main>
</template>

<script setup>
import ToastContainer from '@/components/ToastContainer.vue'
import PwaInstallPrompt from '@/components/PwaInstallPrompt.vue'
</script> 
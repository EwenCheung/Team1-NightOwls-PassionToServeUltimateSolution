<template>
  <div class="fixed inset-0 flex flex-col items-center justify-center backdrop-blur-sm z-50">
    <div class="flex flex-col items-center -space-y-25 -mt-20">
      <DotLottieVue
        src="https://lottie.host/3a2a35a6-88c8-4e00-9a4d-661e5b6ddc40/EbHyy6G36b.lottie"
        style="width: 300px; height: 300px"
        autoplay
        loop
        :speed="3"
      />
      <SplitText
        text="Loading..."
        class-name="text-2xl font-semibold text-center"
        :delay="100"
        :duration="0.4"
        ease="power3.out"
        split-type="chars"
        :from="{ opacity: 0, y: 40 }"
        :to="{ opacity: 1, y: 0 }"
        :threshold="0.1"
        root-margin="-100px"
        :repeat="-1"
      />
    </div>
  </div>
</template>

<script setup>
import { DotLottieVue } from '@lottiefiles/dotlottie-vue';
import SplitText from './ui/SplitText.vue';
</script>
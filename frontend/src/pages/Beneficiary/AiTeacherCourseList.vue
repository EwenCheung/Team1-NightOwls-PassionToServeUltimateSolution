<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import Header from '@/components/Header/Header.vue'
import LoadingScreen from '@/components/LoadingScreen.vue'
import { aiTeacherClient } from './aiTeacher/client.js'

const router = useRouter()
const courses = ref([])
const loading = ref(true)
const errored = ref(false)

onMounted(async () => {
  const { status, data } = await aiTeacherClient.getCourses()
  loading.value = false
  if (status !== 200) {
    errored.value = true
    return
  }
  courses.value = data.courses
})

function openCourse(courseId) {
  router.push({ name: 'aiteacherplayer', params: { courseId } })
}
</script>

<template>
  <Header />
  <div v-if="loading" class="mx-auto max-w-[1200px] px-4 md:px-6 mt-8">
    <LoadingScreen />
  </div>

  <div v-else-if="errored" class="mx-auto max-w-[1200px] px-4 md:px-6 mt-8 text-red-600">
    Couldn't load courses right now. Please try again later.
  </div>

  <section v-else class="mx-auto max-w-[1200px] px-4 md:px-6 mt-8">
    <h1 class="text-2xl font-bold mb-6">AI Teacher</h1>
    <div class="grid gap-6 [grid-template-columns:repeat(auto-fill,minmax(280px,1fr))]">
      <button
        v-for="course in courses"
        :key="course.id"
        type="button"
        class="text-left border rounded-lg p-4 shadow hover:shadow-md transition-shadow"
        @click="openCourse(course.id)"
      >
        <p class="font-medium">{{ course.title }}</p>
      </button>
    </div>
  </section>
</template>

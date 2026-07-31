<template>
<div id="smooth-wrapper">
<div id="smooth-content">
  <div class="min-h-screen flex flex-col">
    <Header class="relative" :show-profile="false" :show-nav="false" />

      <!-- First Section -->
        <section id="section-1" class="min-h-screen bg-white relative flex snap-section first-section">
          <!-- Grid background -->
          <div class="absolute inset-0 z-0">
            <GridEffects
            direction="down"
            :speed="0.5"
            :squareSize="40"
            borderColor="#F3E8FF"
            hoverFillColor="#C084FC"
          />
        </div>
          <div class="flex flex-1 flex-col justify-center items-center relative z-10 px-4 sm:px-6 lg:px-8" style="pointer-events: none;">
            <WordReveal
              class="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-center first-section-text"
              :words="'Passion To Serve'"
              :filter="false"
              :duration="0.6"
              :delay="0"
              style="pointer-events: auto;"
            />
            <div class="text-sm sm:text-base md:text-lg lg:text-xl mt-3 font-medium text-center flex flex-wrap justify-center max-w-2xl" style="pointer-events: auto;">
              <WordReveal
                class="first-section-text"
                :words="'Cut through noise.'"
                :duration="0.6"
                :delay="600"
              />
              <WordReveal
                class="first-section-text"
                :words="'Stay on top of events that matter.'"
                :duration="0.6"
                :delay="1600"
              />
            </div>
            <div class="flex flex-col sm:flex-row gap-3 sm:gap-4 md:gap-6 mt-4 sm:mt-6 md:mt-8 opacity-0 translate-y-8 animate-fadeIn delay-2100 justify-center items-center first-section-buttons w-full max-w-md sm:max-w-none px-4 sm:px-0" style="pointer-events: auto;">
              <button @click="showBeneficiaryModal = true" class="rounded-xl bg-purple-600 text-white hover:bg-purple-700 transition-colors w-full sm:w-40 md:w-44 lg:w-48 px-4 py-2.5 sm:py-3 font-medium text-sm sm:text-base floating">
                Beneficiary Login
              </button>
              <button @click="showVolunteerModal = true" class="rounded-xl bg-purple-100 text-purple-700 border border-purple-300 hover:bg-purple-200 transition-colors w-full sm:w-40 md:w-44 lg:w-48 px-4 py-2.5 sm:py-3 font-medium text-sm sm:text-base floating">
                Volunteer Login
              </button>
              <button @click="showOperatorModal = true" class="rounded-xl bg-white text-purple-600 border border-purple-600 hover:bg-purple-50 transition-colors w-full sm:w-40 md:w-44 lg:w-48 px-4 py-2.5 sm:py-3 font-medium text-sm sm:text-base floating">
                Operator Login
              </button>
            </div>
            <div class="flex flex-col items-center mt-12 sm:mt-16 md:mt-20 opacity-0 translate-y-8 animate-fadeIn delay-2500 first-section-text" style="pointer-events: auto;">
              <span class="text-xs sm:text-sm font-medium text-gray-600 mb-2">Scroll to find out more</span>
              <div class="text-xl sm:text-2xl text-gray-600 animate-bounce">↓</div>
            </div>
          </div>
        </section>

      <!-- section 2 -->
      <section ref="frame2" class="relative min-h-screen flex items-center overflow-hidden text-white snap-section">
      <Iridescence
        class="absolute inset-0 w-full h-full"
        :color="[0.6, 0.4, 1]"
        :speed="0.8"
        :amplitude="0.15"
        :mouseReact="true"
      />
      <div class="flex flex-col justify-center font-bold px-4 sm:px-8 md:px-12 lg:px-15 relative z-10">
        <h1 class="text-2xl sm:text-3xl md:text-4xl xl:text-5xl font-family: 'Satoshi'">
          <span class="block mt-2 reveal-line">Passion To Serve keeps you in the</span>
          <span class="block mt-2 reveal-line">loop with all beneficiary and operator</span>
          <span class="block mt-2 reveal-line">events — no more missed activities,</span>
          <span class="block mt-2 reveal-line">no more clutter.</span>
          <span class="block mt-2 reveal-line">Discover, track, and enjoy the events</span>
          <span class="block mt-2 reveal-line">that matter most to you.</span>
        </h1>
      </div>
    </section>

      <!-- Third section with Particles -->
      <section ref="frame3" class="relative min-h-screen bg-white snap-section overflow-hidden">
        <Particles
          :particle-count="300"
          :particle-spread="7"
          :speed="0.1"
          :particle-colors="['#A855F7']"
          :move-particles-on-hover="true"
          :particle-hover-factor="1"
          :alpha-particles="false"
          :particle-base-size="70"
          :size-randomness="1.5"
          :camera-distance="20"
          :disable-rotation="false"
          class="w-full h-full"
        />
        <div class="flex flex-col justify-between min-h-screen font-bold text-black px-4 sm:px-8 md:px-12 lg:px-20 py-10 sm:py-15 md:py-20 relative z-10 pointer-events-none font-family: 'Satoshi'">
          <div class="text-center md:text-left">
            <p class="text-2xl sm:text-3xl md:text-4xl 2xl:text-5xl px-2 sm:px-6 md:px-10 py-4 sm:py-6 md:py-8 mt-2 sm:mt-4 md:mt-5 font-medium reveal-element">
            Search
            </p>
          </div>
          <div class="flex px-2 sm:px-6 md:px-10 my-4 sm:my-6 md:my-8 reveal-element justify-center md:justify-start">
            <img :src="FilterPhoto" class="border rounded-lg border-gray-400 w-full max-w-xs sm:max-w-sm md:max-w-lg lg:max-w-3xl">
          </div>
          <div class="flex justify-center md:justify-end">
            <p class="text-2xl sm:text-3xl md:text-4xl 2xl:text-5xl mt-2 py-4 sm:py-6 md:py-8 px-2 sm:px-6 md:px-10 font-medium reveal-element text-center md:text-right">Save</p>
          </div>
          <div class="flex justify-center md:justify-end px-2 sm:px-6 md:px-10 my-4 sm:my-6 md:my-10 reveal-element">
            <img :src="EventCard" class="w-3/4 max-w-[250px] sm:w-3/4 sm:max-w-[280px] md:max-w-[320px] lg:max-w-[360px]">
          </div>
          <div class="text-2xl sm:text-3xl md:text-4xl 2xl:text-5xl font-medium reveal-element my-4 sm:my-6 md:my-8 pb-5 sm:pb-10 md:pb-20 text-center md:text-left px-2">
            and sign up for events in just a few clicks.
          </div>
        </div>
      </section>
      <!-- section 4 -->
      <section ref="frame4" class="min-h-screen flex flex-col items-center justify-center py-10 sm:py-15 md:py-20 px-4 sm:px-6 bg-white relative">
        <!-- Date cards at the top of section - hidden on mobile -->
        <div class="absolute top-4 sm:top-6 md:top-8 left-0 right-0 w-full max-w-6xl mx-auto px-4 sm:px-6 md:px-8 hidden md:block">
          <div class="relative w-full h-32">
            <img ref="date1" :src="Date1" class="absolute date-card w-16 sm:w-20 md:w-24 lg:w-auto top-0 left-[5%] sm:left-[10%]">
            <img ref="date14" :src="Date14" class="absolute date-card w-16 sm:w-20 md:w-24 lg:w-auto top-[200px] sm:top-[300px] left-[2%] sm:left-[5%]">
            <img ref="date16" :src="Date16" class="absolute date-card w-16 sm:w-20 md:w-24 lg:w-auto top-[5px] sm:top-[10px] right-[5%] sm:right-0">
            <img ref="date29" :src="Date29" class="absolute date-card w-16 sm:w-20 md:w-24 lg:w-auto top-[220px] sm:top-[330px] right-[2%] sm:right-[5%]">
          </div>
        </div>

        <div class="text-center mb-6 sm:mb-8 mt-32 sm:mt-40 md:mt-130 px-4">
          <h1 class="text-3xl sm:text-4xl md:text-5xl font-bold mb-3 sm:mb-4 md:mb-5">
            The calendar that <br class="hidden sm:block">works for you
          </h1>
          <p class="text-sm sm:text-base md:text-lg text-gray-700 mb-3 sm:mb-4 md:mb-5 max-w-3xl mx-auto">
            Passion To Serve brings all upcoming activities into one place.<br class="hidden sm:block">
            Discover events, sign up with ease, and keep track of<br class="hidden sm:block">
            everything happening — all from a single platform.
          </p>
        </div>

        <div class="relative mb-6 sm:mb-8 md:mb-10 mt-4 sm:mt-6 md:mt-8 w-full max-w-xs sm:max-w-md md:max-w-2xl lg:max-w-4xl px-4">
          <!-- Calendar -->
          <img :src="CalendarLogin" alt="Calendar" class="w-full">
        </div>

      </section>
      <section id="faq" class="min-h-screen flex flex-col items-center justify-center text-center px-4 sm:px-6 md:px-10 bg-gray-900 section py-10 sm:py-15">
            <h2 class="text-2xl sm:text-3xl md:text-4xl font-bold text-purple-400 mb-6 sm:mb-8 reveal-title">FAQ</h2>
            <div class="tab mb-4 sm:mb-6 w-full max-w-2xl flex border rounded-xl overflow-hidden">
                <button v-for="tab in tabs" :key="tab" @click="activeTab = tab" :class="['flex-1 py-2 sm:py-3 text-center transition font-semibold text-sm sm:text-base', activeTab === tab ? 'bg-purple-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-purple-500']">
                    {{ tab }}
                </button>
            </div>
            <transition name="fade-slide" mode="out-in">
                <div :key="activeTab" class="max-w-2xl w-full space-y-3 sm:space-y-4 text-left">
                    <div v-for="(faq, index) in faqs.filter(f => f.type === activeTab)" :key="index" class="bg-gray-800 rounded-xl sm:rounded-2xl p-4 sm:p-5 reveal-card transition-all duration-300">
                        <button class="w-full flex justify-between items-center text-left" @click="toggleFAQ(index, activeTab)">
                            <h3 class="text-base sm:text-lg font-semibold text-purple-300 pr-2">{{ faq.question }}</h3>
                            <svg :class="['w-4 h-4 sm:w-5 sm:h-5 text-purple-300 transform transition-transform duration-300 ease-in-out flex-shrink-0', faq.open ? 'rotate-180 scale-110' : 'scale-100']" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                            </svg>
                        </button>
                        <transition name="accordion">
                            <div v-show="faq.open" class="mt-2 sm:mt-3 text-gray-300 text-xs sm:text-sm leading-relaxed">{{ faq.answer }}</div>
                        </transition>
                    </div>
                </div>
            </transition>
            <button @click="scrollToTop" class="mt-8 sm:mt-12 bg-purple-600 hover:bg-purple-700 text-white px-6 sm:px-8 py-3 sm:py-4 rounded-xl shadow-lg transition-all duration-300 hover:scale-105 flex items-center gap-2 font-semibold text-sm sm:text-base">
                <svg class="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 10l7-7m0 0l7 7m-7-7v18" />
                </svg>Back to Top</button>
        </section>

        <footer class="bg-gray-900 text-gray-300 w-full">
            <div class="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 md:py-12 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8">
                <div>
                    <h3 class="text-purple-400 font-bold text-base sm:text-lg mb-3 sm:mb-4">About Passion To Serve</h3>
                    <p class="text-xs sm:text-sm">Passion To Serve helps beneficiaries discover events and helps operators manage registrations and announcements efficiently.</p>
                </div>
                <div>
                    <h3 class="text-purple-400 font-bold text-base sm:text-lg mb-3 sm:mb-4">The Team</h3>
                    <ul class="text-xs sm:text-sm">
                        <li class="flex items-center gap-2"><img src="https://media.licdn.com/dms/image/v2/D4E03AQFIhBzSSI4JHA/profile-displayphoto-shrink_800_800/profile-displayphoto-shrink_800_800/0/1730995858403?e=1762992000&v=beta&t=wUDY7wpgCNNvDtfFpXBd4aHHSBXT29JiehavPwCpTpQ" class="rounded-full max-w-[18px] max-h-[18px]"><a href="https://www.linkedin.com/in/yiternglee/">Yi Terng</a></li>
                        <li class="flex items-center gap-2"><img src="https://media.licdn.com/dms/image/v2/D5603AQFoXaAYpy-x6A/profile-displayphoto-shrink_400_400/profile-displayphoto-shrink_400_400/0/1726656918289?e=1762992000&v=beta&t=RKCGbd2QiomnnSvHjy094SIkD-gA3r7AXZy_x41Ehx4" class="rounded-full max-w-[18px] max-h-[18px]"><a href="https://www.linkedin.com/in/ernest-tantantantan/">Ernest</a></li>
                        <li class="flex items-center gap-2"><img src="https://media.licdn.com/dms/image/v2/D5603AQGWYIQ9SqqYrA/profile-displayphoto-shrink_400_400/B56Zdkt9.AG0Ao-/0/1749741462161?e=1762992000&v=beta&t=iz5bb9BvpTfzspZcWex-0l5ewDDdcQ5sPnrOBc_o08s" class="rounded-full max-w-[18px] max-h-[18px]"><a href="https://www.linkedin.com/in/cassiatay/">Cassia</a></li>
                        <li class="flex items-center gap-2"><img src="https://media.licdn.com/dms/image/v2/D5603AQFsDGxtvLWH9A/profile-displayphoto-shrink_400_400/B56ZR48vwWHwAg-/0/1737195978294?e=1762992000&v=beta&t=8vCMCJx8KNJZTtLt14QsMbtZtVJ4x8c96wvtCJnNCOY" class="rounded-full max-w-[18px] max-h-[18px]"><a href="https://www.linkedin.com/in/xav-ou/">Xavier</a></li>
                        <li class="flex items-center gap-2"><img src="https://media.licdn.com/dms/image/v2/D5603AQFLqsk7j3WKiw/profile-displayphoto-shrink_400_400/profile-displayphoto-shrink_400_400/0/1720686414400?e=1762992000&v=beta&t=JiFQF8RVCnpRyeTJfvcKjUrazj-lUKbyneM04NpJt0A" class="rounded-full max-w-[18px] max-h-[18px]"><a href="https://www.linkedin.com/in/joanne-sin-shu-jing/">Joanne</a></li>
                        <li class="flex items-center gap-2"><img src="https://media.licdn.com/dms/image/v2/D5603AQHft_OgHqpFcQ/profile-displayphoto-shrink_400_400/B56ZXMPz2wHQAs-/0/1742888454686?e=1762992000&v=beta&t=tw7DD2bw6vq9kdppZnR-NhXx4EcG9VvYnoR-xzNQ7m4" class="rounded-full max-w-[18px] max-h-[18px]"><a href="https://www.linkedin.com/in/michelle-tan-ting-yee/">Michelle</a></li>
                    </ul>
                </div>
                <div>
                    <h3 class="text-purple-400 font-bold text-base sm:text-lg mb-3 sm:mb-4">Contact</h3>
                    <p class="text-xs sm:text-sm mb-1 sm:mb-2">Email: <a class="hover:text-purple-400 transition break-all">contact@example.com</a></p>
                    <p class="text-xs sm:text-sm">Phone: <span class="hover:text-purple-400 transition">+65 1234 5678</span></p>
                </div>
                <div>
                    <h3 class="text-purple-400 font-bold text-base sm:text-lg mb-3 sm:mb-4">Follow Us</h3>
                    <div class="flex space-x-3 sm:space-x-4">
                        <a href="https://youtu.be/dQw4w9WgXcQ?si=cxwlxs0UuZlBJl1E" target="_blank" class="hover:text-purple-400 transition">
                        <svg class="w-5 h-5 sm:w-6 sm:h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M22.46 6c-.77.35-1.6.58-2.46.69a4.26 4.26 0 001.88-2.35 8.48 8.48 0 01-2.7 1.03 4.23 4.23 0 00-7.21 3.86A12 12 0 013 4.73a4.23 4.23 0 001.31 5.65 4.2 4.2 0 01-1.92-.53v.05a4.24 4.24 0 003.39 4.15 4.26 4.26 0 01-1.91.07 4.24 4.24 0 003.95 2.94 8.5 8.5 0 01-5.27 1.82A8.62 8.62 0 012 19.53a12 12 0 006.29 1.84c7.55 0 11.68-6.26 11.68-11.68 0-.18 0-.36-.01-.54A8.36 8.36 0 0024 4.56a8.2 8.2 0 01-2.36.65 4.13 4.13 0 001.82-2.27z"/></svg>
                        </a>
                        <a href="https://youtu.be/aAkMkVFwAoo?si=6_rt2xwl4S0hxQkI" target="_blank" class="hover:text-purple-400 transition">
                        <svg class="w-5 h-5 sm:w-6 sm:h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.04c-5.52 0-10 4.48-10 10 0 4.42 2.87 8.16 6.84 9.49.5.09.68-.22.68-.48 0-.24-.01-.87-.01-1.7-2.78.61-3.37-1.34-3.37-1.34-.45-1.14-1.11-1.45-1.11-1.45-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.95 0-1.09.39-1.99 1.03-2.69-.1-.25-.45-1.26.1-2.64 0 0 .84-.27 2.75 1.03a9.52 9.52 0 012.5-.34c.85 0 1.7.11 2.5.34 1.9-1.3 2.74-1.03 2.74-1.03.55 1.38.2 2.39.1 2.64.64.7 1.03 1.6 1.03 2.69 0 3.85-2.34 4.7-4.57 4.95.36.31.68.92.68 1.86 0 1.34-.01 2.42-.01 2.74 0 .27.18.58.69.48A10.01 10.01 0 0022 12.04c0-5.52-4.48-10-10-10z"/></svg>
                        </a>
                    </div>
                </div>
            </div>
            <div class="border-t border-gray-700 mt-2 sm:mt-4 py-3 sm:py-4 text-center text-xs sm:text-sm text-gray-500">© 2025 Passion To Serve. All rights reserved.</div>
        </footer>
    </div>
  </div>
  </div>

  <!-- Beneficiary Login Modal -->
  <Teleport to="body">
    <div v-if="showBeneficiaryModal" class="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 px-4" @click.self="closeBeneficiaryModal">
      <div class="bg-white rounded-2xl shadow-xl p-6 w-full max-w-sm">
        <h2 class="text-xl font-bold text-gray-900 mb-4">Beneficiary Login</h2>

        <div class="flex rounded-lg overflow-hidden border border-gray-200 mb-5">
          <button
            @click="benefTab = 'signin'"
            :class="['flex-1 py-2 text-sm font-medium transition', benefTab === 'signin' ? 'bg-purple-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50']"
          >Sign In</button>
          <button
            @click="benefTab = 'register'"
            :class="['flex-1 py-2 text-sm font-medium transition', benefTab === 'register' ? 'bg-purple-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50']"
          >Register</button>
        </div>

        <!-- Sign In tab -->
        <div v-if="benefTab === 'signin'">
          <div class="mb-3">
            <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input v-model="benefEmail" type="email" placeholder="you@example.com"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              @keydown.enter="beneficiarySignIn" />
          </div>
          <div class="mb-1">
            <label class="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input v-model="benefPassword" type="password" placeholder="••••••••"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              @keydown.enter="beneficiarySignIn" />
          </div>
          <p v-if="benefError" class="text-red-500 text-sm mt-2">{{ benefError }}</p>
          <p v-if="benefMessage" class="text-green-600 text-sm mt-2">{{ benefMessage }}</p>
          <div class="flex gap-3 mt-4">
            <button @click="closeBeneficiaryModal" class="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Cancel</button>
            <button @click="beneficiarySignIn" :disabled="benefLoading" class="flex-1 rounded-lg bg-purple-600 text-white px-4 py-2 text-sm font-medium hover:bg-purple-700 disabled:opacity-50">
              {{ benefLoading ? 'Signing in…' : 'Sign In' }}
            </button>
          </div>
        </div>

        <!-- Register tab -->
        <div v-if="benefTab === 'register'">
          <div class="mb-3">
            <label class="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
            <input v-model="benefName" type="text" placeholder="Jane Doe"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
          </div>
          <div class="mb-3">
            <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input v-model="benefEmail" type="email" placeholder="you@example.com"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
          </div>
          <div class="mb-1">
            <label class="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input v-model="benefPassword" type="password" placeholder="At least 6 characters"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              @keydown.enter="beneficiaryRegister" />
          </div>
          <p v-if="benefError" class="text-red-500 text-sm mt-2">{{ benefError }}</p>
          <p v-if="benefMessage" class="text-green-600 text-sm mt-2">{{ benefMessage }}</p>
          <div class="flex gap-3 mt-4">
            <button @click="closeBeneficiaryModal" class="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Cancel</button>
            <button @click="beneficiaryRegister" :disabled="benefLoading" class="flex-1 rounded-lg bg-purple-600 text-white px-4 py-2 text-sm font-medium hover:bg-purple-700 disabled:opacity-50">
              {{ benefLoading ? 'Registering…' : 'Register' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>

  <!-- Volunteer Login Modal -->
  <Teleport to="body">
    <div v-if="showVolunteerModal" class="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 px-4" @click.self="closeVolunteerModal">
      <div class="bg-white rounded-2xl shadow-xl p-6 w-full max-w-sm">
        <h2 class="text-xl font-bold text-gray-900 mb-4">Volunteer Login</h2>

        <div class="flex rounded-lg overflow-hidden border border-gray-200 mb-5">
          <button
            @click="volTab = 'signin'"
            :class="['flex-1 py-2 text-sm font-medium transition', volTab === 'signin' ? 'bg-purple-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50']"
          >Sign In</button>
          <button
            @click="volTab = 'register'"
            :class="['flex-1 py-2 text-sm font-medium transition', volTab === 'register' ? 'bg-purple-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50']"
          >Register</button>
        </div>

        <!-- Sign In tab -->
        <div v-if="volTab === 'signin'">
          <div class="mb-3">
            <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input v-model="volEmail" type="email" placeholder="you@example.com"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              @keydown.enter="volunteerSignIn" />
          </div>
          <div class="mb-1">
            <label class="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input v-model="volPassword" type="password" placeholder="••••••••"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              @keydown.enter="volunteerSignIn" />
          </div>
          <p v-if="volError" class="text-red-500 text-sm mt-2">{{ volError }}</p>
          <p v-if="volMessage" class="text-green-600 text-sm mt-2">{{ volMessage }}</p>
          <div class="flex gap-3 mt-4">
            <button @click="closeVolunteerModal" class="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Cancel</button>
            <button @click="volunteerSignIn" :disabled="volLoading" class="flex-1 rounded-lg bg-purple-600 text-white px-4 py-2 text-sm font-medium hover:bg-purple-700 disabled:opacity-50">
              {{ volLoading ? 'Signing in…' : 'Sign In' }}
            </button>
          </div>
        </div>

        <!-- Register tab -->
        <div v-if="volTab === 'register'">
          <div class="mb-3">
            <label class="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
            <input v-model="volName" type="text" placeholder="Jane Doe"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
          </div>
          <div class="mb-3">
            <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input v-model="volEmail" type="email" placeholder="you@example.com"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
          </div>
          <div class="mb-1">
            <label class="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input v-model="volPassword" type="password" placeholder="At least 6 characters"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              @keydown.enter="volunteerRegister" />
          </div>
          <p v-if="volError" class="text-red-500 text-sm mt-2">{{ volError }}</p>
          <p v-if="volMessage" class="text-green-600 text-sm mt-2">{{ volMessage }}</p>
          <div class="flex gap-3 mt-4">
            <button @click="closeVolunteerModal" class="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Cancel</button>
            <button @click="volunteerRegister" :disabled="volLoading" class="flex-1 rounded-lg bg-purple-600 text-white px-4 py-2 text-sm font-medium hover:bg-purple-700 disabled:opacity-50">
              {{ volLoading ? 'Registering…' : 'Register' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>

  <!-- Operator Login Modal -->
  <Teleport to="body">
    <div v-if="showOperatorModal" class="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 px-4" @click.self="closeOperatorModal">
      <div class="bg-white rounded-2xl shadow-xl p-6 w-full max-w-sm">
        <h2 class="text-xl font-bold text-gray-900 mb-4">Operator Login</h2>

        <!-- Tabs -->
        <div class="flex rounded-lg overflow-hidden border border-gray-200 mb-5">
          <button
            @click="operatorTab = 'signin'"
            :class="['flex-1 py-2 text-sm font-medium transition', operatorTab === 'signin' ? 'bg-purple-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50']"
          >Sign In</button>
          <button
            @click="operatorTab = 'register'"
            :class="['flex-1 py-2 text-sm font-medium transition', operatorTab === 'register' ? 'bg-purple-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50']"
          >Register</button>
        </div>

        <!-- Sign In tab -->
        <div v-if="operatorTab === 'signin'">
          <div class="mb-3">
            <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input v-model="opEmail" type="email" placeholder="you@example.com"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              @keydown.enter="operatorSignIn" />
          </div>
          <div class="mb-1">
            <label class="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input v-model="opPassword" type="password" placeholder="••••••••"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              @keydown.enter="operatorSignIn" />
          </div>
          <p v-if="opError" class="text-red-500 text-sm mt-2">{{ opError }}</p>
          <p v-if="opMessage" class="text-green-600 text-sm mt-2">{{ opMessage }}</p>
          <div class="flex gap-3 mt-4">
            <button @click="closeOperatorModal" class="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Cancel</button>
            <button @click="operatorSignIn" :disabled="opLoading" class="flex-1 rounded-lg bg-purple-600 text-white px-4 py-2 text-sm font-medium hover:bg-purple-700 disabled:opacity-50">
              {{ opLoading ? 'Signing in…' : 'Sign In' }}
            </button>
          </div>
        </div>

        <!-- Register tab -->
        <div v-if="operatorTab === 'register'">
          <div class="mb-3">
            <label class="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
            <input v-model="opName" type="text" placeholder="Jane Doe"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
          </div>
          <div class="mb-3">
            <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input v-model="opEmail" type="email" placeholder="you@example.com"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
          </div>
          <div class="mb-1">
            <label class="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input v-model="opPassword" type="password" placeholder="At least 6 characters"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              @keydown.enter="operatorRegister" />
          </div>
          <p v-if="opError" class="text-red-500 text-sm mt-2">{{ opError }}</p>
          <p v-if="opMessage" class="text-green-600 text-sm mt-2">{{ opMessage }}</p>
          <div class="flex gap-3 mt-4">
            <button @click="closeOperatorModal" class="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Cancel</button>
            <button @click="operatorRegister" :disabled="opLoading" class="flex-1 rounded-lg bg-purple-600 text-white px-4 py-2 text-sm font-medium hover:bg-purple-700 disabled:opacity-50">
              {{ opLoading ? 'Registering…' : 'Register' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import Header from "../components/Header/Header.vue"
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import gsap from "gsap"
import ScrollTrigger from "gsap/ScrollTrigger"
import ScrollSmoother from "gsap/ScrollSmoother"
import FilterPhoto from "@/assets/filtercard.png"
import EventCard from "@/assets/Event Card.png"
import Iridescence from "@/components/Animations/Iridescence.vue"
import WordReveal from "@/components/Animations/WordReveal.vue"
import GridEffects from "@/components/Animations/GridEffect.vue"
import Particles from "@/components/Animations/Particles.vue"
import Date1 from "@/assets/Date1.png"
import Date14 from "@/assets/Date14.png"
import Date16 from "@/assets/Date16.png"
import Date29 from "@/assets/Date29.png"
import CalendarLogin from "@/assets/CalendarLogin.png"
import { supabase } from '@/lib/supabase.js'
import { useAuth } from '@/composables/useAuth'
import { apiClient } from '@/utils/api'

gsap.registerPlugin(ScrollTrigger, ScrollSmoother)

const router = useRouter()
const { refresh: refreshAuth } = useAuth()

const frame2 = ref(null)
const frame3 = ref(null)
const frame4 = ref(null)
const date1 = ref(null)
const date14 = ref(null)
const date16 = ref(null)
const date29 = ref(null)

// ── Beneficiary modal ──────────────────────────────────────────────────────
const showBeneficiaryModal = ref(false)
const benefTab      = ref('signin')
const benefEmail    = ref('')
const benefPassword = ref('')
const benefName     = ref('')
const benefError    = ref('')
const benefMessage  = ref('')
const benefLoading  = ref(false)

function closeBeneficiaryModal() {
  showBeneficiaryModal.value = false
  benefTab.value = 'signin'
  benefEmail.value = ''
  benefPassword.value = ''
  benefName.value = ''
  benefError.value = ''
  benefMessage.value = ''
}

async function beneficiarySignIn() {
  benefError.value = ''
  benefMessage.value = ''
  if (!benefEmail.value || !benefPassword.value) {
    benefError.value = 'Email and password are required.'
    return
  }
  benefLoading.value = true
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: benefEmail.value.trim(),
      password: benefPassword.value,
    })
    if (error) throw error
    const token = data.session?.access_token
    if (!token) throw new Error('No session returned.')
    await apiClient.post('/auth/verify', { supabaseToken: token, role: 'beneficiary' })
    await refreshAuth()
    closeBeneficiaryModal()
    router.push('/home')
  } catch (e) {
    benefError.value = e.message || 'Sign in failed. Check your credentials.'
  } finally {
    benefLoading.value = false
  }
}

async function beneficiaryRegister() {
  benefError.value = ''
  benefMessage.value = ''
  if (!benefName.value || !benefEmail.value || !benefPassword.value) {
    benefError.value = 'All fields are required.'
    return
  }
  benefLoading.value = true
  try {
    const { data, error } = await supabase.auth.signUp({
      email: benefEmail.value.trim(),
      password: benefPassword.value,
      options: { data: { full_name: benefName.value.trim() } },
    })
    if (error) throw error
    if (data.session) {
      const token = data.session.access_token
      await apiClient.post('/auth/verify', { supabaseToken: token, role: 'beneficiary' })
      await refreshAuth()
      closeBeneficiaryModal()
      router.push('/home')
    } else {
      benefMessage.value = 'Account created! Check your email to confirm, then sign in.'
      benefTab.value = 'signin'
    }
  } catch (e) {
    benefError.value = e.message || 'Registration failed. Please try again.'
  } finally {
    benefLoading.value = false
  }
}

// ── Volunteer modal (same email/password flow, role: 'volunteer') ─────────
const showVolunteerModal = ref(false)
const volTab      = ref('signin')
const volEmail    = ref('')
const volPassword = ref('')
const volName     = ref('')
const volError    = ref('')
const volMessage  = ref('')
const volLoading  = ref(false)

function closeVolunteerModal() {
  showVolunteerModal.value = false
  volTab.value = 'signin'
  volEmail.value = ''
  volPassword.value = ''
  volName.value = ''
  volError.value = ''
  volMessage.value = ''
}

async function volunteerSignIn() {
  volError.value = ''
  volMessage.value = ''
  if (!volEmail.value || !volPassword.value) {
    volError.value = 'Email and password are required.'
    return
  }
  volLoading.value = true
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: volEmail.value.trim(),
      password: volPassword.value,
    })
    if (error) throw error
    const token = data.session?.access_token
    if (!token) throw new Error('No session returned.')
    await apiClient.post('/auth/verify', { supabaseToken: token, role: 'volunteer' })
    await refreshAuth()
    closeVolunteerModal()
    router.push('/volunteer/opportunities')
  } catch (e) {
    volError.value = e.message || 'Sign in failed. Check your credentials.'
  } finally {
    volLoading.value = false
  }
}

async function volunteerRegister() {
  volError.value = ''
  volMessage.value = ''
  if (!volName.value || !volEmail.value || !volPassword.value) {
    volError.value = 'All fields are required.'
    return
  }
  volLoading.value = true
  try {
    const { data, error } = await supabase.auth.signUp({
      email: volEmail.value.trim(),
      password: volPassword.value,
      options: { data: { full_name: volName.value.trim() } },
    })
    if (error) throw error
    if (data.session) {
      const token = data.session.access_token
      await apiClient.post('/auth/verify', { supabaseToken: token, role: 'volunteer' })
      await refreshAuth()
      closeVolunteerModal()
      router.push('/volunteer/opportunities')
    } else {
      volMessage.value = 'Account created! Check your email to confirm, then sign in.'
      volTab.value = 'signin'
    }
  } catch (e) {
    volError.value = e.message || 'Registration failed. Please try again.'
  } finally {
    volLoading.value = false
  }
}

// ── Operator modal ─────────────────────────────────────────────────────────
const showOperatorModal = ref(false)
const operatorTab = ref('signin')
const opEmail    = ref('')
const opPassword = ref('')
const opName     = ref('')
const opError    = ref('')
const opMessage  = ref('')
const opLoading  = ref(false)

function closeOperatorModal() {
  showOperatorModal.value = false
  operatorTab.value = 'signin'
  opEmail.value = ''
  opPassword.value = ''
  opName.value = ''
  opError.value = ''
  opMessage.value = ''
}

async function operatorSignIn() {
  opError.value = ''
  opMessage.value = ''
  if (!opEmail.value || !opPassword.value) {
    opError.value = 'Email and password are required.'
    return
  }
  opLoading.value = true
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: opEmail.value.trim(),
      password: opPassword.value,
    })
    if (error) throw error
    const token = data.session?.access_token
    if (!token) throw new Error('No session returned.')
    await apiClient.post('/auth/verify', { supabaseToken: token, role: 'operator' })
    await refreshAuth()
    closeOperatorModal()
    router.push('/operator')
  } catch (e) {
    opError.value = e.message || 'Sign in failed. Check your credentials.'
  } finally {
    opLoading.value = false
  }
}

async function operatorRegister() {
  opError.value = ''
  opMessage.value = ''
  if (!opName.value || !opEmail.value || !opPassword.value) {
    opError.value = 'All fields are required.'
    return
  }
  opLoading.value = true
  try {
    const { data, error } = await supabase.auth.signUp({
      email: opEmail.value.trim(),
      password: opPassword.value,
      options: { data: { full_name: opName.value.trim() } },
    })
    if (error) throw error
    if (data.session) {
      const token = data.session.access_token
      await apiClient.post('/auth/verify', { supabaseToken: token, role: 'operator' })
      await refreshAuth()
      closeOperatorModal()
      router.push('/operator')
    } else {
      opMessage.value = 'Account created! Check your email to confirm, then sign in.'
      operatorTab.value = 'signin'
    }
  } catch (e) {
    opError.value = e.message || 'Registration failed. Please try again.'
  } finally {
    opLoading.value = false
  }
}

const isScrollingToTop = ref(false)

const scrollToTop = () => {
  isScrollingToTop.value = true

  snapTriggers.forEach(trigger => trigger.disable())

  if (smoother) {
    gsap.to(smoother, {
      scrollTop: 0,
      duration: 1.5,
      ease: 'power2.inOut',
      onComplete: () => {
        snapTriggers.forEach(trigger => trigger.enable())

        setTimeout(() => {
          isScrollingToTop.value = false
        }, 200)
      }
    })
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setTimeout(() => {
      snapTriggers.forEach(trigger => trigger.enable())
      isScrollingToTop.value = false
    }, 1000)
  }
}

const tabs = ['General', 'Beneficiary', 'Operator']
const activeTab = ref('General')

const faqs = ref([
        { type: 'General', question: "Why Passion To Serve?", answer: "Passion To Serve is a platform that consolidates beneficiary and operator events, helping beneficiaries never miss important activities while giving operators more visibility for their events.", open: false },
        { type: 'General', question: "Is Passion To Serve available on mobile?", answer: "Yes, Passion To Serve is fully responsive and works on mobile browsers.", open: false },
        { type: 'Beneficiary', question: "How do I log in as a beneficiary?", answer: "Click the 'Beneficiary Login' button and sign in using your credentials.", open: false },
        { type: 'Beneficiary', question: "Can I favorite or bookmark events?", answer: "Yes. You can mark events as favorites to easily access them later.", open: false },
        { type: 'Beneficiary', question: "Do I need to RSVP to attend an event?", answer: "RSVPing is recommended for events that require registration, but some events are open to all without RSVP.", open: false },
        { type: 'Operator', question: "How do I log in as an operator?", answer: "Click the 'Operator Login' button and sign in with your operator account credentials.", open: false },
        { type: 'Operator', question: "Can operators post their own events?", answer: "Yes, via Operator Login you can create and manage events for your organization.", open: false },
        { type: 'Operator', question: "How do I track attendance?", answer: "Use the Take Attendance feature in the operator dashboard to mark beneficiaries as present or absent.", open: false },
        { type: 'Operator', question: "Can I edit or cancel an event after posting?", answer: "Yes. Log in, go to your event, and choose 'Edit' or 'Cancel.' Updates will notify registered attendees.", open: false },
    ])
const toggleFAQ = (index, type) => {
  const faq = faqs.value.filter(f => f.type === type)[index]
  if (faq) {
    faq.open = !faq.open
  }
}

let smoother = null
let snapTriggers = []

onMounted(async () => {
  const sections = document.querySelectorAll('section, main')
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      entry.isIntersecting
        ? entry.target.classList.add('section-visible')
        : entry.target.classList.remove('section-visible')
    })
  }, { threshold: 0 })
  sections.forEach(s => observer.observe(s))

  smoother = ScrollSmoother.create({
    wrapper: '#smooth-wrapper',
    content: '#smooth-content',
    smooth: 1.1,
    effects: true,
    normalizeScroll: true,
    smoothTouch: 0.1,
  })

  await nextTick()

  const snapSections = gsap.utils.toArray('.snap-section')
  const firstSection = snapSections[0]
  const secondSection = snapSections[1]

  if (firstSection && secondSection) {
  const snapTrigger1 = ScrollTrigger.create({
    trigger: firstSection,
    start: 'top top',
    end: 'bottom top',
    onUpdate: (self) => {
      if (self.progress > 0.05 && self.direction > 0 && !isScrollingToTop.value) {
        smoother?.scrollTo(secondSection, true, 'top top')
      }
    }
  })
  snapTriggers.push(snapTrigger1)
}

  snapSections.slice(1).forEach((section, i) => {
    const isFrame3 = section === frame3.value
    const snapTrigger = ScrollTrigger.create({
      trigger: section,
      start: 'top bottom-=100',
      end: 'bottom top+=100',
      onEnter: () => {
        if (smoother && !isScrollingToTop.value) {
          smoother.scrollTo(section, true, 'top top')
        }
      },
      onEnterBack: () => {
        if (smoother && !isFrame3 && !isScrollingToTop.value) {
          smoother.scrollTo(section, true, 'top top')
        }
      }
    })
    snapTriggers.push(snapTrigger)
  })

  if (frame2.value) {
    const lines = gsap.utils.toArray('.reveal-line')
    gsap.set(lines, { opacity: 0, y: 40 })

    let lastScrollY = 0
    let scrollSpeed = 0

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: frame2.value,
        start: 'top top',
        end: '+=150%',
        pin: true,
        pinSpacing: true,
        scrub: 1,
        anticipatePin: 1,
        onUpdate: (self) => {
          const currentScrollY = self.scroll()
          scrollSpeed = Math.abs(currentScrollY - lastScrollY)
          lastScrollY = currentScrollY

          if (scrollSpeed > 30 && self.pin) {
            self.pin.pinSpacing = false
            gsap.set(frame2.value, { position: 'relative' })
          } else if (scrollSpeed <= 30 && self.pin) {
            gsap.set(frame2.value, { position: '' })
          }
        }
      }
    })
    tl.to(lines, {
      opacity: 1,
      y: 0,
      ease: 'power2.out',
      duration: 1,
      stagger: 0.15
    })
    tl.to(lines, {
      y: 0,
      opacity: 1,
      duration: 1,
      ease: 'none'
    })
    tl.to(lines, {
      opacity: 0,
      y: -50,
      ease: 'power2.in',
      duration: 1,
      stagger: 0.1
    })
    tl.to({}, { duration: 0.4 })
  }

  if (frame3.value) {
    const elements = frame3.value.querySelectorAll('.reveal-element')

    elements.forEach((element) => {
      gsap.fromTo(element,
        {
          opacity: 0,
          y: 80
        },
        {
          opacity: 1,
          y: 0,
          duration: 1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: element,
            start: 'top 80%',
            end: 'top 30%',
            scrub: 1,
            toggleActions: 'play none none reverse'
          }
        }
      )
    })
  }

  if (frame4.value) {
    const dateCards = [date1.value, date14.value, date16.value, date29.value]
    dateCards.forEach((card) => {
      if (card) {
        gsap.fromTo(card,
          {
            y: 0,
            opacity: 1
          },
          {
            y: 700,
            opacity: 0,
            duration: 1,
            ease: 'power2.in',
            scrollTrigger: {
              trigger: frame4.value,
              start: 'top 90%',
              end: 'bottom bottom',
              scrub: 1,
              toggleActions: 'play none none reverse'
            }
          }
        )
      }
    })
  }

  ScrollTrigger.refresh()
})

onBeforeUnmount(() => {
  if (smoother) {
    smoother.kill()
    smoother = null
  }
  ScrollTrigger.getAll().forEach(trigger => trigger.kill())
})
</script>

<style scoped>
section, main { opacity: 0; transition: opacity 0.8s ease; }
.section-visible { opacity: 1; }
.bg-black { opacity: 1 !important; }
.floating {
  animation: float 3s ease-in-out infinite;
  will-change: transform;
}
@keyframes fadeIn { to {opacity:1; transform:translateY(0);} }
.animate-fadeIn { animation: fadeIn 0.8s forwards; }
.delay-400 { animation-delay: 0.4s; }
.delay-2100 { animation-delay: 2.9s; }
.delay-2500 { animation-delay: 3.3s; }
@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-5px); }
}
#smooth-wrapper { position: fixed; inset: 0; overflow: hidden; }
#smooth-content { will-change: transform; min-height: 100vh; }
@keyframes gt-slide {
  0%   { background-position: 0% 50%; }
  50%  { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}
.gradient-text {
  background-image: linear-gradient(to right, #ffaa40, #9c40ff, #ffaa40);
  background-size: 300% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: gt-slide var(--gt-duration, 8s) linear infinite;
}
.date-card {
  will-change: transform, opacity;
}
.fade-slide-enter-active, .fade-slide-leave-active {
  transition: all 0.3s ease;
}
.fade-slide-enter-from {
  opacity: 0;
  transform: translateY(10px);
}
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
.accordion-enter-active, .accordion-leave-active {
  transition: all 0.3s ease;
  overflow: hidden;
}
.accordion-enter-from, .accordion-leave-to {
  max-height: 0;
  opacity: 0;
}
.accordion-enter-to, .accordion-leave-from {
  max-height: 500px;
  opacity: 1;
}
</style>

<template>
<div id="smooth-wrapper">
<div id="smooth-content">
  <div class="min-h-screen flex flex-col">
    <!-- Staff sign-in lives up here, away from the two public doors below.
         Operators are NGO staff who sign in from the office; members and
         volunteers are the public. Putting all three side by side asked every
         visitor to work out which of three they were. -->
    <Header class="relative" :show-profile="false" :show-nav="false">
      <template #actions>
        <button
          @click="showOperatorModal = true"
          class="ps-btn ps-btn-ghost !min-h-10 !px-3.5 !text-xs"
          title="For Passion To Serve staff"
        >
          <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fill-rule="evenodd" d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z" clip-rule="evenodd" />
          </svg>
          <span class="hidden sm:inline">Staff login</span>
          <span class="sm:hidden">Staff</span>
        </button>
      </template>
    </Header>

      <!-- First Section -->
        <section id="section-1" class="ps-dots min-h-screen bg-canvas relative flex snap-section first-section overflow-hidden">
          <!-- Orbital geometry, echoing the circular logo mark. Decorative. -->
          <div class="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
            <div class="ps-orbit ps-spin-slow left-1/2 top-1/2 h-[42rem] w-[42rem] -translate-x-1/2 -translate-y-1/2"></div>
            <div class="ps-orbit left-1/2 top-1/2 h-[62rem] w-[62rem] -translate-x-1/2 -translate-y-1/2 opacity-60"></div>
            <span class="absolute left-[8%] top-[22%] hidden h-28 w-28 rounded-full bg-lime/70 md:block"></span>
            <span class="absolute right-[10%] top-[30%] hidden h-16 w-16 rounded-full bg-teal-tint md:block"></span>
            <span class="absolute bottom-[16%] right-[22%] hidden h-10 w-10 rounded-full bg-sun md:block"></span>
          </div>

          <div class="flex flex-1 flex-col justify-center items-center relative z-10 px-4 sm:px-6 lg:px-8" style="pointer-events: none;">
            <span class="ps-eyebrow mb-6 rounded-full border-2 border-line bg-white px-4 py-2 text-teal-deep" style="pointer-events: auto;">
              <span class="h-1.5 w-1.5 rounded-full bg-teal-deep" aria-hidden="true"></span>
              Singapore · With our community
            </span>

            <WordReveal
              class="ps-display text-[clamp(2.75rem,10vw,6.5rem)] text-center first-section-text"
              :words="'Passion To Serve'"
              :filter="false"
              :duration="0.6"
              :delay="0"
              style="pointer-events: auto;"
            />
            <div class="mt-5 flex max-w-2xl flex-wrap justify-center gap-x-2 text-center text-base font-medium text-ink-soft sm:text-lg md:text-xl" style="pointer-events: auto;">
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

            <!-- Two doors, both public. Each is tinted differently so the
                 choice reads at a glance rather than as identical CTAs. Staff
                 sign-in is deliberately not here — see the header above. -->
            <div class="flex flex-col sm:flex-row gap-3 sm:gap-4 mt-9 animate-fadeIn-up delay-2100 justify-center items-center first-section-buttons w-full max-w-md sm:max-w-none px-4 sm:px-0" style="pointer-events: auto;">
              <button @click="showBeneficiaryModal = true" class="ps-btn ps-btn-lime w-full sm:w-auto sm:min-w-48">
                Member Login
              </button>
              <button @click="showVolunteerModal = true" class="ps-btn ps-btn-teal w-full sm:w-auto sm:min-w-48">
                Volunteer Login
              </button>
            </div>
            <p class="mt-4 text-xs font-medium text-ink-soft opacity-0 animate-fadeIn delay-2100" style="pointer-events: auto;">
              Join an event or learn a new skill · Give your time as a volunteer
            </p>

            <!-- Browse without an account first — the QR-code / Facebook-post
                 funnel lands here too. Deliberately secondary (text links, not
                 buttons) so the login CTAs above stay the primary action. -->
            <div class="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-1 text-sm font-semibold opacity-0 animate-fadeIn delay-2100" style="pointer-events: auto;">
              <RouterLink to="/browse" class="text-teal-deep underline-offset-4 hover:underline">
                Browse events without an account
              </RouterLink>
            </div>

            <div class="flex flex-col items-center mt-14 sm:mt-16 animate-fadeIn-up delay-2500 first-section-text" style="pointer-events: auto;">
              <span class="ps-eyebrow mb-2">Scroll to find out more</span>
              <div class="animate-bounce text-2xl text-teal-deep" aria-hidden="true">↓</div>
            </div>
          </div>
        </section>

      <!-- section 2 -->
      <!-- Editorial statement block. This replaced a full-screen WebGL
           iridescence shader: it was a per-frame GPU scene carrying no
           information, which is exactly the "expensive real-time 3D" the
           design direction rules out. The type does the work instead. -->
      <section ref="frame2" class="relative min-h-screen flex items-center overflow-hidden bg-brand-deep text-white snap-section">
        <div class="ps-dots pointer-events-none absolute inset-0 opacity-[0.18]" aria-hidden="true"></div>
        <div class="pointer-events-none absolute inset-0" aria-hidden="true">
          <div class="ps-orbit right-[-12rem] top-1/2 h-[40rem] w-[40rem] -translate-y-1/2 !border-white/20"></div>
          <span class="absolute left-[-4rem] bottom-[-4rem] h-64 w-64 rounded-full bg-teal-deep/40"></span>
        </div>

        <div class="relative z-10 flex flex-col justify-center px-4 sm:px-8 md:px-12 lg:px-20">
          <p class="ps-eyebrow mb-8 text-lime">
            <span class="h-1.5 w-1.5 rounded-full bg-lime" aria-hidden="true"></span>
            Why this exists
          </p>
          <h2 class="ps-display max-w-5xl text-[clamp(1.75rem,4.6vw,3.5rem)] !text-white">
            <span class="block reveal-line">Passion To Serve keeps you in the</span>
            <span class="block reveal-line">loop with everything our community</span>
            <span class="block reveal-line">runs — <span class="text-lime">no more missed activities,</span></span>
            <span class="block reveal-line">no more clutter.</span>
            <span class="block reveal-line">Discover, track, and enjoy the events</span>
            <span class="block reveal-line">that matter most to you.</span>
          </h2>
        </div>
    </section>

      <!-- Third section with Particles -->
      <section ref="frame3" class="relative min-h-screen bg-white snap-section overflow-hidden">
        <Particles
          :particle-count="140"
          :particle-spread="7"
          :speed="0.1"
          :particle-colors="['#0B63C5', '#0E9E93', '#C8F04A']"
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
            <p class="ps-display px-2 sm:px-6 md:px-10 py-4 sm:py-6 md:py-8 mt-2 sm:mt-4 md:mt-5 text-[clamp(2rem,6vw,4rem)] reveal-element">
            Search
            </p>
          </div>
          <div class="flex px-2 sm:px-6 md:px-10 my-4 sm:my-6 md:my-8 reveal-element justify-center md:justify-start">
            <img :src="FilterPhoto" class="ps-card w-full max-w-xs sm:max-w-sm md:max-w-lg lg:max-w-3xl overflow-hidden">
          </div>
          <div class="flex justify-center md:justify-end">
            <p class="ps-display mt-2 py-4 sm:py-6 md:py-8 px-2 sm:px-6 md:px-10 text-[clamp(2rem,6vw,4rem)] reveal-element text-center md:text-right">Save</p>
          </div>
          <div class="flex justify-center md:justify-end px-2 sm:px-6 md:px-10 my-4 sm:my-6 md:my-10 reveal-element">
            <img :src="EventCard" class="w-3/4 max-w-[250px] sm:w-3/4 sm:max-w-[280px] md:max-w-[320px] lg:max-w-[360px]">
          </div>
          <div class="ps-display reveal-element my-4 sm:my-6 md:my-8 pb-5 sm:pb-10 md:pb-20 text-center md:text-left px-2 text-[clamp(1.5rem,3.6vw,2.5rem)]">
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
          <h1 class="ps-display mb-4 text-[clamp(2rem,6vw,3.5rem)]">
            The calendar that <br class="hidden sm:block">works for you
          </h1>
          <p class="mx-auto mb-5 max-w-3xl text-base leading-relaxed text-ink-soft sm:text-lg">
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
      <section id="faq" class="ps-dots min-h-screen flex flex-col items-center justify-center text-center px-4 sm:px-6 md:px-10 bg-ink section py-16">
            <h2 class="ps-display mb-8 text-[clamp(2rem,6vw,3.5rem)] !text-lime reveal-title">FAQ</h2>
            <div class="tab mb-6 flex w-full max-w-2xl gap-1 overflow-hidden rounded-full border-2 border-white/15 p-1">
                <button v-for="tab in tabs" :key="tab" @click="activeTab = tab" :class="['flex-1 py-2 sm:py-3 text-center transition font-semibold text-sm sm:text-base', activeTab === tab ? 'bg-lime text-ink' : 'bg-white/5 text-white/70 hover:bg-white/15 hover:text-white']">
                    {{ tab }}
                </button>
            </div>
            <transition name="fade-slide" mode="out-in">
                <div :key="activeTab" class="max-w-2xl w-full space-y-3 sm:space-y-4 text-left">
                    <div v-for="(faq, index) in faqs.filter(f => f.type === activeTab)" :key="index" class="rounded-2xl border-2 border-white/15 bg-white/5 p-5 reveal-card transition-all duration-300 hover:border-white/30">
                        <button class="w-full flex justify-between items-center text-left" @click="toggleFAQ(index, activeTab)">
                            <h3 class="pr-2 text-base font-bold text-white sm:text-lg">{{ faq.question }}</h3>
                            <svg :class="['w-4 h-4 sm:w-5 sm:h-5 text-lime transform transition-transform duration-300 ease-in-out flex-shrink-0', faq.open ? 'rotate-180 scale-110' : 'scale-100']" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                            </svg>
                        </button>
                        <transition name="accordion">
                            <div v-show="faq.open" class="mt-3 text-sm leading-relaxed text-white/75">{{ faq.answer }}</div>
                        </transition>
                    </div>
                </div>
            </transition>
            <button @click="scrollToTop" class="ps-btn ps-btn-lime mt-12">
                <svg class="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 10l7-7m0 0l7 7m-7-7v18" />
                </svg>Back to Top</button>
        </section>

        <footer class="w-full bg-ink text-white/70">
            <div class="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 md:py-12 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8">
                <div>
                    <h3 class="ps-eyebrow mb-4 !text-lime">About Passion To Serve</h3>
                    <p class="text-sm">Passion To Serve is a volunteer-run nonprofit in Singapore. We run events with and for our community — the workers who help build and care for this city — through distribution of essential and pre-loved items, wellness sessions, and skill-enhancement programmes.</p>
                    <p class="text-sm mt-2">This platform brings event coordination, volunteer matching, and self-paced learning into one place.</p>
                </div>
                <div>
                    <h3 class="ps-eyebrow mb-4 !text-lime">Who It's For</h3>
                    <ul class="text-sm space-y-1.5">
                        <li><span class="text-white">Members</span> — join events and learn new skills at your own pace</li>
                        <li><span class="text-white">Volunteers</span> — find roles that match your skills and availability</li>
                        <li><span class="text-white">Organisers</span> — plan events and track everything in one place</li>
                    </ul>
                </div>
                <div>
                    <h3 class="ps-eyebrow mb-4 !text-lime">Built By</h3>
                    <ul class="text-sm space-y-1">
                        <li>Yan Yee</li>
                        <li>Bryan</li>
                        <li>Michelle</li>
                        <li>Ewen</li>
                        <li>Ada</li>
                    </ul>
                </div>
                <div>
                    <h3 class="ps-eyebrow mb-4 !text-lime">Code to Give 2026</h3>
                    <p class="text-sm">Built for the Morgan Stanley Code to Give hackathon, in partnership with Passion To Serve.</p>
                </div>
            </div>
            <div class="mt-4 border-t border-white/15 py-4 text-center text-sm text-white/60">© 2026 Passion To Serve. All rights reserved.</div>
        </footer>
    </div>
  </div>
  </div>

  <!-- Member Login Modal -->
  <Teleport to="body">
    <div v-if="showBeneficiaryModal" class="fixed inset-0 z-[200] flex items-center justify-center bg-ink/55 px-4 backdrop-blur-md" @click.self="closeBeneficiaryModal">
      <div class="ps-card w-full max-w-sm p-6">
        <h2 class="ps-display mb-5 text-2xl">Member Login</h2>

        <div class="mb-5 flex gap-1 rounded-full border-2 border-line/10 bg-canvas p-1">
          <button
            @click="benefTab = 'signin'"
            :class="['ps-navpill flex-1 justify-center', benefTab === 'signin' ? 'ps-navpill-active' : '']"
          >Sign In</button>
          <button
            @click="benefTab = 'register'"
            :class="['ps-navpill flex-1 justify-center', benefTab === 'register' ? 'ps-navpill-active' : '']"
          >Register</button>
        </div>

        <!-- Sign In tab -->
        <div v-if="benefTab === 'signin'">
          <div class="mb-3">
            <label class="ps-label">Email</label>
            <input v-model="benefEmail" type="email" placeholder="you@example.com"
              class="ps-input"
              @keydown.enter="beneficiarySignIn" />
          </div>
          <div class="mb-1">
            <label class="ps-label">Password</label>
            <input v-model="benefPassword" type="password" placeholder="••••••••"
              class="ps-input"
              @keydown.enter="beneficiarySignIn" />
          </div>
          <p v-if="benefError" class="mt-2 text-sm font-semibold text-coral-deep">{{ benefError }}</p>
          <p v-if="benefMessage" class="mt-2 text-sm font-semibold text-teal-deep">{{ benefMessage }}</p>
          <div class="flex gap-3 mt-4">
            <button @click="closeBeneficiaryModal" class="ps-btn ps-btn-ghost flex-1">Cancel</button>
            <button @click="beneficiarySignIn" :disabled="benefLoading" class="ps-btn ps-btn-primary flex-1">
              {{ benefLoading ? 'Signing in…' : 'Sign In' }}
            </button>
          </div>
        </div>

        <!-- Register tab -->
        <div v-if="benefTab === 'register'">
          <div class="mb-3">
            <label class="ps-label">Full Name</label>
            <input v-model="benefName" type="text" placeholder="Jane Doe"
              class="ps-input" />
          </div>
          <div class="mb-3">
            <label class="ps-label">Email</label>
            <input v-model="benefEmail" type="email" placeholder="you@example.com"
              class="ps-input" />
          </div>
          <div class="mb-1">
            <label class="ps-label">Password</label>
            <input v-model="benefPassword" type="password" placeholder="At least 6 characters"
              class="ps-input"
              @keydown.enter="beneficiaryRegister" />
          </div>
          <p v-if="benefError" class="mt-2 text-sm font-semibold text-coral-deep">{{ benefError }}</p>
          <p v-if="benefMessage" class="mt-2 text-sm font-semibold text-teal-deep">{{ benefMessage }}</p>
          <div class="flex gap-3 mt-4">
            <button @click="closeBeneficiaryModal" class="ps-btn ps-btn-ghost flex-1">Cancel</button>
            <button @click="beneficiaryRegister" :disabled="benefLoading" class="ps-btn ps-btn-primary flex-1">
              {{ benefLoading ? 'Registering…' : 'Register' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>

  <!-- Volunteer Login Modal -->
  <Teleport to="body">
    <div v-if="showVolunteerModal" class="fixed inset-0 z-[200] flex items-center justify-center bg-ink/55 px-4 backdrop-blur-md" @click.self="closeVolunteerModal">
      <div class="ps-card w-full max-w-sm p-6">
        <h2 class="ps-display mb-5 text-2xl">Volunteer Login</h2>

        <div class="mb-5 flex gap-1 rounded-full border-2 border-line/10 bg-canvas p-1">
          <button
            @click="volTab = 'signin'"
            :class="['ps-navpill flex-1 justify-center', volTab === 'signin' ? 'ps-navpill-active' : '']"
          >Sign In</button>
          <button
            @click="volTab = 'register'"
            :class="['ps-navpill flex-1 justify-center', volTab === 'register' ? 'ps-navpill-active' : '']"
          >Register</button>
        </div>

        <!-- Sign In tab -->
        <div v-if="volTab === 'signin'">
          <div class="mb-3">
            <label class="ps-label">Email</label>
            <input v-model="volEmail" type="email" placeholder="you@example.com"
              class="ps-input"
              @keydown.enter="volunteerSignIn" />
          </div>
          <div class="mb-1">
            <label class="ps-label">Password</label>
            <input v-model="volPassword" type="password" placeholder="••••••••"
              class="ps-input"
              @keydown.enter="volunteerSignIn" />
          </div>
          <p v-if="volError" class="mt-2 text-sm font-semibold text-coral-deep">{{ volError }}</p>
          <p v-if="volMessage" class="mt-2 text-sm font-semibold text-teal-deep">{{ volMessage }}</p>
          <div class="flex gap-3 mt-4">
            <button @click="closeVolunteerModal" class="ps-btn ps-btn-ghost flex-1">Cancel</button>
            <button @click="volunteerSignIn" :disabled="volLoading" class="ps-btn ps-btn-primary flex-1">
              {{ volLoading ? 'Signing in…' : 'Sign In' }}
            </button>
          </div>
        </div>

        <!-- Register tab -->
        <div v-if="volTab === 'register'">
          <div class="mb-3">
            <label class="ps-label">Full Name</label>
            <input v-model="volName" type="text" placeholder="Jane Doe"
              class="ps-input" />
          </div>
          <div class="mb-3">
            <label class="ps-label">Email</label>
            <input v-model="volEmail" type="email" placeholder="you@example.com"
              class="ps-input" />
          </div>
          <div class="mb-1">
            <label class="ps-label">Password</label>
            <input v-model="volPassword" type="password" placeholder="At least 6 characters"
              class="ps-input"
              @keydown.enter="volunteerRegister" />
          </div>
          <p v-if="volError" class="mt-2 text-sm font-semibold text-coral-deep">{{ volError }}</p>
          <p v-if="volMessage" class="mt-2 text-sm font-semibold text-teal-deep">{{ volMessage }}</p>
          <div class="flex gap-3 mt-4">
            <button @click="closeVolunteerModal" class="ps-btn ps-btn-ghost flex-1">Cancel</button>
            <button @click="volunteerRegister" :disabled="volLoading" class="ps-btn ps-btn-primary flex-1">
              {{ volLoading ? 'Registering…' : 'Register' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>

  <!-- Operator Login Modal -->
  <Teleport to="body">
    <div v-if="showOperatorModal" class="fixed inset-0 z-[200] flex items-center justify-center bg-ink/55 px-4 backdrop-blur-md" @click.self="closeOperatorModal">
      <div class="ps-card w-full max-w-sm p-6">
        <h2 class="ps-display mb-5 text-2xl">Staff Login</h2>

        <!-- Tabs -->
        <div class="mb-5 flex gap-1 rounded-full border-2 border-line/10 bg-canvas p-1">
          <button
            @click="operatorTab = 'signin'"
            :class="['ps-navpill flex-1 justify-center', operatorTab === 'signin' ? 'ps-navpill-active' : '']"
          >Sign In</button>
          <button
            @click="operatorTab = 'register'"
            :class="['ps-navpill flex-1 justify-center', operatorTab === 'register' ? 'ps-navpill-active' : '']"
          >Register</button>
        </div>

        <!-- Sign In tab -->
        <div v-if="operatorTab === 'signin'">
          <div class="mb-3">
            <label class="ps-label">Email</label>
            <input v-model="opEmail" type="email" placeholder="you@example.com"
              class="ps-input"
              @keydown.enter="operatorSignIn" />
          </div>
          <div class="mb-1">
            <label class="ps-label">Password</label>
            <input v-model="opPassword" type="password" placeholder="••••••••"
              class="ps-input"
              @keydown.enter="operatorSignIn" />
          </div>
          <p v-if="opError" class="mt-2 text-sm font-semibold text-coral-deep">{{ opError }}</p>
          <p v-if="opMessage" class="mt-2 text-sm font-semibold text-teal-deep">{{ opMessage }}</p>
          <div class="flex gap-3 mt-4">
            <button @click="closeOperatorModal" class="ps-btn ps-btn-ghost flex-1">Cancel</button>
            <button @click="operatorSignIn" :disabled="opLoading" class="ps-btn ps-btn-primary flex-1">
              {{ opLoading ? 'Signing in…' : 'Sign In' }}
            </button>
          </div>
        </div>

        <!-- Register tab -->
        <div v-if="operatorTab === 'register'">
          <div class="mb-3">
            <label class="ps-label">Full Name</label>
            <input v-model="opName" type="text" placeholder="Jane Doe"
              class="ps-input" />
          </div>
          <div class="mb-3">
            <label class="ps-label">Email</label>
            <input v-model="opEmail" type="email" placeholder="you@example.com"
              class="ps-input" />
          </div>
          <div class="mb-1">
            <label class="ps-label">Password</label>
            <input v-model="opPassword" type="password" placeholder="At least 6 characters"
              class="ps-input"
              @keydown.enter="operatorRegister" />
          </div>
          <p v-if="opError" class="mt-2 text-sm font-semibold text-coral-deep">{{ opError }}</p>
          <p v-if="opMessage" class="mt-2 text-sm font-semibold text-teal-deep">{{ opMessage }}</p>
          <div class="flex gap-3 mt-4">
            <button @click="closeOperatorModal" class="ps-btn ps-btn-ghost flex-1">Cancel</button>
            <button @click="operatorRegister" :disabled="opLoading" class="ps-btn ps-btn-primary flex-1">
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
import { useRoute, useRouter } from 'vue-router'
import gsap from "gsap"
import ScrollTrigger from "gsap/ScrollTrigger"
import ScrollSmoother from "gsap/ScrollSmoother"
import FilterPhoto from "@/assets/filtercard.png"
import EventCard from "@/assets/Event Card.png"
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

const route = useRoute()
const router = useRouter()
const { refresh: refreshAuth } = useAuth()

// A QR code or a shared link can land someone on a role-gated page (e.g. the
// public event detail page's "Sign up" button) before they've logged in —
// the router guard sends them here with ?redirect=<path>. Once they log in,
// send them back there instead of the generic per-role landing page, but
// only if that path actually belongs to the role they just signed in as
// (a beneficiary's redirect target shouldn't be honoured after an operator
// login, e.g. from a different tab/flow).
function postLoginDestination(role, fallback) {
  const redirect = route.query.redirect
  if (typeof redirect === 'string' && redirect.startsWith('/')) {
    const rolePrefixes = {
      beneficiary: ['/events/', '/home', '/eventcalendar', '/courses', '/profile', '/announcement', '/notes', '/personalcalendar'],
      volunteer: ['/events/', '/volunteer/'],
      operator: ['/events/', '/operator'],
    }
    const allowed = rolePrefixes[role] || []
    if (allowed.some((p) => redirect.startsWith(p))) {
      return redirect
    }
  }
  return fallback
}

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
    router.push(postLoginDestination('beneficiary', '/home'))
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
      router.push(postLoginDestination('beneficiary', '/home'))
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
    router.push(postLoginDestination('volunteer', '/volunteer/opportunities'))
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
      router.push(postLoginDestination('volunteer', '/volunteer/opportunities'))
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
    router.push(postLoginDestination('operator', '/operator'))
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
      router.push(postLoginDestination('operator', '/operator'))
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

const tabs = ['General', 'Member', 'Volunteer', 'Staff']
const activeTab = ref('General')

const faqs = ref([
        { type: 'General', question: "What is Passion To Serve?", answer: "Passion To Serve is a volunteer-run nonprofit in Singapore. We run events with and for our community — the workers who help build and care for this city — through distribution of essential and pre-loved items, wellness sessions such as yoga and zumba, and skill-enhancement programmes.", open: false },
        { type: 'General', question: "What does this platform do?", answer: "It brings event coordination, volunteer matching and self-paced learning into one place, so organisers spend less time chasing information across WhatsApp, email and spreadsheets.", open: false },
        { type: 'General', question: "Is it available in my language?", answer: "Yes. Use the language selector at the top of the page to switch between English, Tamil, Bengali, Mandarin, Bahasa Indonesia and Burmese. Course notes are generated in your chosen language too.", open: false },
        { type: 'General', question: "Does it work on a phone?", answer: "Yes. The platform is designed mobile-first and can be added to your home screen like an app, with no download needed.", open: false },
        { type: 'Member', question: "How do I sign in?", answer: "Tap 'Member Login'. If it's your first time, use the Register tab to create an account with your email address and a password. After that, sign in with the same details.", open: false },
        { type: 'Member', question: "How do I join an event?", answer: "Browse events on the Home page or Calendar, open one you're interested in, and register. Registered events appear in My Calendar.", open: false },
        { type: 'Member', question: "What are courses?", answer: "Short video lessons grouped into tracks such as computer literacy, English, financial literacy, digital safety and cooking. Finish one course to unlock the next in that track.", open: false },
        { type: 'Member', question: "What are AI notes?", answer: "For each course you can generate detailed written notes from the video, with an overview, explained sections, key terms and a practice tip. They're saved so you can read them again anytime without rewatching.", open: false },
        { type: 'Volunteer', question: "How do I sign in as a volunteer?", answer: "Tap 'Volunteer Login'. Use the Register tab the first time to create an account with your email address and a password, then sign in with the same details.", open: false },
        { type: 'Volunteer', question: "How do I find opportunities?", answer: "Browse open volunteer roles and see how well each one matches your interests, skills, languages and availability.", open: false },
        { type: 'Volunteer', question: "Can I get a certificate for my hours?", answer: "Yes. Your service hours are tracked as you complete shifts, and you can print a certificate once you reach the threshold.", open: false },
        { type: 'Staff', question: "How do I log in as staff?", answer: "Use the 'Staff login' button in the top corner and sign in with your email and password. Organiser accounts are created by your team.", open: false },
        { type: 'Staff', question: "Can I post and manage events?", answer: "Yes. Create events, set volunteer and participant limits, and manage everything from the organiser dashboard.", open: false },
        { type: 'Staff', question: "How do I track attendance?", answer: "Use the attendance tools in the organiser dashboard to mark participants present or absent on the day.", open: false },
        { type: 'Staff', question: "Can I edit or cancel an event after posting?", answer: "Yes. Open the event and choose Edit or Cancel. You can post an announcement to let registered attendees know what changed.", open: false },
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
  // Arriving from "Help out as volunteer" on a public event page. The visitor
  // already said which way in they wanted, so open that door rather than
  // showing two buttons and making them repeat themselves.
  if (route.query.as === 'volunteer') showVolunteerModal.value = true
  else if (route.query.as === 'member') showBeneficiaryModal.value = true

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
.animate-fadeIn-up {
  opacity: 0;
  transform: translateY(2rem);
  animation: fadeIn 0.8s forwards;
}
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

<template>
<div id="smooth-wrapper">
<div id="smooth-content">
  <div class="min-h-screen flex flex-col">
    <!-- Same chrome as the other two public tabs, so Home / Events / Blog
         read as one site rather than three. The hero below still carries
         the two big public doors; the nav's Log in menu is the way in from
         wherever else someone landed. -->
    <PublicNav class="relative" />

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
              :words="'Passion to Serve'"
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
              <RouterLink to="/blog" class="text-teal-deep underline-offset-4 hover:underline">
                Read what our events are like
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
            <span class="block reveal-line">Passion to Serve keeps you in the</span>
            <span class="block reveal-line">loop with everything our community</span>
            <span class="block reveal-line">runs — <span class="text-lime">no more missed activities,</span></span>
            <span class="block reveal-line">no more clutter.</span>
            <span class="block reveal-line">Discover, track, and enjoy the events</span>
            <span class="block reveal-line">that matter most to you.</span>
          </h2>
        </div>
    </section>

      <!-- Third section — what the product actually looks like.
           This used to be two giant words with SMUVents-era screenshots
           floating between them. The screenshots showed a product that no
           longer exists (club filters, campus events), so the preview here is
           built from the real components a member sees: the same search field
           and interest chips as the events page, and a live EventCard. -->
      <section ref="frame3" class="relative min-h-screen bg-white snap-section overflow-hidden flex items-center">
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
        <div class="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-12 px-4 py-16 sm:px-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)] lg:gap-16 lg:px-16">
          <!-- Left: the three steps, numbered because they genuinely run in
               order — you can't save an event you haven't found. -->
          <div class="reveal-element">
            <p class="ps-eyebrow mb-6">
              <span class="h-1.5 w-1.5 rounded-full bg-teal-deep" aria-hidden="true"></span>
              For members
            </p>
            <h2 class="ps-display text-[clamp(2.25rem,5.5vw,4rem)] leading-[0.95]">
              Search.<br>Save.<br>Show up.
            </h2>
            <p class="mt-5 max-w-md text-base leading-relaxed text-ink-soft sm:text-lg">
              No more scrolling back through group chats to find out when the next session is.
            </p>

            <ol class="mt-9 space-y-7 border-l-2 border-line/15 pl-8">
              <li v-for="(step, i) in browseSteps" :key="step.title" class="relative">
                <span
                  class="absolute -left-[3.05rem] grid h-9 w-9 place-items-center rounded-full border-2 border-line bg-white text-xs font-bold text-ink"
                  style="box-shadow: var(--shadow-pop-sm)"
                  aria-hidden="true"
                >{{ String(i + 1).padStart(2, '0') }}</span>
                <h3 class="text-lg font-bold text-ink">{{ step.title }}</h3>
                <p class="mt-1 max-w-sm text-sm leading-relaxed text-ink-soft">{{ step.body }}</p>
              </li>
            </ol>
          </div>

          <!-- Right: real components, frozen. Pointer events are off so the
               card's router link and the chips stay inert on a public page. -->
          <div class="reveal-element pointer-events-none select-none" aria-hidden="true">
            <div class="ps-card -rotate-[1.5deg] bg-white p-5 sm:p-6">
              <div class="relative">
                <div class="ps-input !min-h-12 flex items-center pl-11 text-ink">computer</div>
                <svg class="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-teal-deep"
                     xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                        d="M21 21l-4.35-4.35M10 18a8 8 0 110-16 8 8 0 010 16z"/>
                </svg>
              </div>
              <p class="ps-label mt-4 mb-2.5">Filter by interest</p>
              <div class="flex flex-wrap gap-2">
                <CBD
                  v-for="tag in previewTags"
                  :key="tag.value"
                  :label="tag.label"
                  :active="tag.value === 'computer_literacy'"
                  class="text-xs"
                />
              </div>
              <p class="mt-4 text-sm font-semibold text-ink-soft">2 events match</p>
            </div>

            <div class="mx-auto -mt-5 w-[19rem] rotate-[2deg] sm:mr-8 sm:ml-auto">
              <EventCard v-bind="previewEvent" />
            </div>
          </div>
        </div>
      </section>
      <!-- section 4 -->
      <section ref="frame4" class="min-h-screen flex flex-col items-center justify-center py-10 sm:py-15 md:py-20 px-4 sm:px-6 bg-white relative">
        <!-- Loose day cards that fall away as the real calendar scrolls in.
             Built from the same demo events the calendar below shows, so the
             two agree — the old PNGs were screenshots of campus events. -->
        <div class="absolute top-4 sm:top-6 md:top-8 left-0 right-0 w-full max-w-6xl mx-auto px-4 sm:px-6 md:px-8 hidden md:block">
          <div class="relative w-full h-20">
            <div
              v-for="card in floatingDays"
              :key="card.day"
              class="date-card ps-card absolute w-44 bg-white p-3"
              :class="card.position"
              :style="{ transform: `rotate(${card.tilt}deg)` }"
            >
              <p class="text-xs font-bold uppercase tracking-[0.08em] text-ink-soft">{{ card.weekday }}</p>
              <p class="ps-display text-2xl leading-none">{{ card.day }}</p>
              <span class="mt-2 block truncate rounded-lg px-2 py-1 text-[0.6875rem] font-bold" :class="card.pill">
                {{ card.time }} {{ card.title }}
              </span>
            </div>
          </div>
        </div>

        <div class="text-center mb-6 sm:mb-8 mt-24 md:mt-[15rem] px-4">
          <h1 class="ps-display mb-4 text-[clamp(2rem,6vw,3.5rem)]">
            The calendar that <br class="hidden sm:block">works for you
          </h1>
          <p class="mx-auto mb-5 max-w-3xl text-base leading-relaxed text-ink-soft sm:text-lg">
            Passion to Serve brings all upcoming activities into one place.<br class="hidden sm:block">
            Discover events, sign up with ease, and keep track of<br class="hidden sm:block">
            everything happening — all from a single platform.
          </p>
        </div>

        <!-- The member calendar itself, not a picture of it. Padding and the
             full-page height of the component are stripped back so it sits
             inside this section. -->
        <div class="calendar-preview w-full max-w-5xl px-2 sm:px-4">
          <Calendar
            :events="previewCalendarEvents"
            :current-date="previewMonth"
            @next-month="shiftPreviewMonth(1)"
            @prev-month="shiftPreviewMonth(-1)"
          />
        </div>

      </section>

      <!-- Fifth section — the learning side, which the old landing page never
           mentioned at all. Two things are shown because they answer two
           different questions: the ladder shows what to learn next (courses
           unlock in order), and the AI teacher shows what learning is like. -->
      <section ref="frame5" class="ps-dots relative min-h-screen bg-canvas snap-section overflow-hidden flex items-center py-12">
        <div class="pointer-events-none absolute inset-0" aria-hidden="true">
          <div class="ps-orbit left-[-16rem] top-1/2 h-[46rem] w-[46rem] -translate-y-1/2 opacity-60"></div>
        </div>

        <div class="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-8 lg:px-16">
          <div class="max-w-3xl reveal-element">
            <p class="ps-eyebrow mb-6">
              <span class="h-1.5 w-1.5 rounded-full bg-teal-deep" aria-hidden="true"></span>
              Learn, don't just attend
            </p>
            <h2 class="ps-display text-[clamp(2rem,4.4vw,3.25rem)] leading-[1.05]">
              A course you can <span class="text-teal-deep">ask questions</span> back to.
            </h2>
            <p class="mt-4 max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg">
              Short video lessons in computer, language and financial literacy, each with an AI
              teacher that explains in your own language and writes your notes afterwards.
            </p>
          </div>

          <div class="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
            <!-- The track ladder. Order is the whole point here: this is the
                 course-dependency problem the nonprofit said was unsolved. -->
            <div class="reveal-element pointer-events-none select-none" aria-hidden="true">
              <p class="ps-label mb-3">Computer Literacy · your route</p>
              <ol class="space-y-3">
                <li v-for="course in previewCourses" :key="course.title" class="ps-card flex items-start gap-4 bg-white p-4" :class="course.status === 'locked' ? 'opacity-60' : ''">
                  <span class="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-line" :class="course.badge">
                    <svg v-if="course.status === 'completed'" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                      <path fill-rule="evenodd" d="M16.7 5.3a1 1 0 010 1.4l-7.5 7.5a1 1 0 01-1.4 0L3.3 9.7a1 1 0 111.4-1.4l3.8 3.8 6.8-6.8a1 1 0 011.4 0z" clip-rule="evenodd"/>
                    </svg>
                    <svg v-else-if="course.status === 'locked'" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M6 10V7a6 6 0 1112 0v3" /><rect x="4" y="10" width="16" height="11" rx="2" />
                    </svg>
                    <span v-else class="text-sm font-bold">▶</span>
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="block text-base font-bold text-ink">{{ course.title }}</span>
                    <span class="mt-0.5 block text-sm text-ink-soft">{{ course.description }}</span>
                    <span class="mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-bold" :class="course.badge">{{ course.label }}</span>
                  </span>
                </li>
              </ol>
              <p class="mt-3 text-sm text-ink-soft">Lesson 3 unlocks when Lesson 2 is done.</p>
            </div>

            <!-- The AI teacher panel, the real component with a frozen chat. -->
            <div class="reveal-element pointer-events-none select-none" aria-hidden="true">
              <p class="ps-label mb-3">While you watch the lesson</p>
              <AiTeacherChat :chat="previewChat" />
              <div class="mt-4 flex flex-wrap gap-2">
                <span v-for="f in aiFeatures" :key="f" class="ps-card bg-white px-3.5 py-2 text-sm font-bold text-ink">{{ f }}</span>
              </div>
            </div>
          </div>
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
                    <h3 class="ps-eyebrow mb-4 !text-lime">About Passion to Serve</h3>
                    <p class="text-sm">Passion to Serve is a volunteer-run nonprofit in Singapore. We run events with and for our community — the workers who help build and care for this city — through distribution of essential and pre-loved items, wellness sessions, and skill-enhancement programmes.</p>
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
                    <p class="text-sm">Built for the Morgan Stanley Code to Give hackathon, in partnership with Passion to Serve.</p>
                </div>
            </div>
            <div class="mt-4 border-t border-white/15 py-4 text-center text-sm text-white/60">© 2026 Passion to Serve. All rights reserved.</div>
        </footer>
    </div>
  </div>
  </div>

  <!-- Member Login Modal -->
  <Teleport to="body">
    <div v-if="showBeneficiaryModal" class="fixed inset-0 z-[200] flex items-center justify-center bg-ink/55 px-4 backdrop-blur-md" @click.self="closeBeneficiaryModal">
      <div class="ps-card w-full max-w-sm p-6">
        <h2 class="ps-display mb-5 text-2xl">{{ t('auth.memberLogin') }}</h2>

        <div class="mb-5 flex gap-1 rounded-full border-2 border-line/10 bg-canvas p-1">
          <button
            @click="benefTab = 'signin'"
            :class="['ps-navpill flex-1 justify-center', benefTab === 'signin' ? 'ps-navpill-active' : '']"
          >{{ t('auth.signIn') }}</button>
          <button
            @click="benefTab = 'register'"
            :class="['ps-navpill flex-1 justify-center', benefTab === 'register' ? 'ps-navpill-active' : '']"
          >{{ t('auth.register') }}</button>
        </div>

        <!-- Sign In tab -->
        <div v-if="benefTab === 'signin'">
          <div class="mb-3">
            <label class="ps-label">{{ t('auth.email') }}</label>
            <input v-model="benefEmail" type="email" placeholder="you@example.com"
              class="ps-input"
              @keydown.enter="beneficiarySignIn" />
          </div>
          <div class="mb-1">
            <label class="ps-label">{{ t('auth.password') }}</label>
            <input v-model="benefPassword" type="password" placeholder="••••••••"
              class="ps-input"
              @keydown.enter="beneficiarySignIn" />
          </div>
          <p v-if="benefError" class="mt-2 text-sm font-semibold text-coral-deep">{{ benefError }}</p>
          <p v-if="benefMessage" class="mt-2 text-sm font-semibold text-teal-deep">{{ benefMessage }}</p>
          <div class="flex gap-3 mt-4">
            <button @click="closeBeneficiaryModal" class="ps-btn ps-btn-ghost flex-1">{{ t('auth.cancel') }}</button>
            <button @click="beneficiarySignIn" :disabled="benefLoading" class="ps-btn ps-btn-primary flex-1">
              {{ benefLoading ? t('auth.signingIn') : t('auth.signIn') }}
            </button>
          </div>
        </div>

        <!-- Register tab -->
        <div v-if="benefTab === 'register'">
        <!-- Framing above the form: an unexplained three-field form asks
             for trust it hasn't earned yet. Says what it costs and what
             they get. -->
        <p class="mb-4 text-xs leading-relaxed text-ink-soft">{{ t('auth.registerBlurb') }}</p>
          <div class="mb-3">
            <label class="ps-label">{{ t('auth.fullName') }}</label>
            <input v-model="benefName" type="text" placeholder="Jane Doe"
              class="ps-input" />
          </div>
          <div class="mb-3">
            <label class="ps-label">{{ t('auth.email') }}</label>
            <input v-model="benefEmail" type="email" placeholder="you@example.com"
              class="ps-input" />
          </div>
          <div class="mb-1">
            <label class="ps-label">{{ t('auth.password') }}</label>
            <input v-model="benefPassword" type="password" :placeholder="t('auth.passwordHint')"
              class="ps-input"
              @keydown.enter="beneficiaryRegister" />
          </div>
          <p v-if="benefError" class="mt-2 text-sm font-semibold text-coral-deep">{{ benefError }}</p>
          <p v-if="benefMessage" class="mt-2 text-sm font-semibold text-teal-deep">{{ benefMessage }}</p>
          <div class="flex gap-3 mt-4">
            <button @click="closeBeneficiaryModal" class="ps-btn ps-btn-ghost flex-1">{{ t('auth.cancel') }}</button>
            <button @click="beneficiaryRegister" :disabled="benefLoading" class="ps-btn ps-btn-primary flex-1">
              {{ benefLoading ? t('auth.registering') : t('auth.register') }}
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
        <h2 class="ps-display mb-5 text-2xl">{{ t('auth.volunteerLogin') }}</h2>

        <div class="mb-5 flex gap-1 rounded-full border-2 border-line/10 bg-canvas p-1">
          <button
            @click="volTab = 'signin'"
            :class="['ps-navpill flex-1 justify-center', volTab === 'signin' ? 'ps-navpill-active' : '']"
          >{{ t('auth.signIn') }}</button>
          <button
            @click="volTab = 'register'"
            :class="['ps-navpill flex-1 justify-center', volTab === 'register' ? 'ps-navpill-active' : '']"
          >{{ t('auth.register') }}</button>
        </div>

        <!-- Sign In tab -->
        <div v-if="volTab === 'signin'">
          <div class="mb-3">
            <label class="ps-label">{{ t('auth.email') }}</label>
            <input v-model="volEmail" type="email" placeholder="you@example.com"
              class="ps-input"
              @keydown.enter="volunteerSignIn" />
          </div>
          <div class="mb-1">
            <label class="ps-label">{{ t('auth.password') }}</label>
            <input v-model="volPassword" type="password" placeholder="••••••••"
              class="ps-input"
              @keydown.enter="volunteerSignIn" />
          </div>
          <p v-if="volError" class="mt-2 text-sm font-semibold text-coral-deep">{{ volError }}</p>
          <p v-if="volMessage" class="mt-2 text-sm font-semibold text-teal-deep">{{ volMessage }}</p>
          <div class="flex gap-3 mt-4">
            <button @click="closeVolunteerModal" class="ps-btn ps-btn-ghost flex-1">{{ t('auth.cancel') }}</button>
            <button @click="volunteerSignIn" :disabled="volLoading" class="ps-btn ps-btn-primary flex-1">
              {{ volLoading ? t('auth.signingIn') : t('auth.signIn') }}
            </button>
          </div>
        </div>

        <!-- Register tab -->
        <div v-if="volTab === 'register'">
        <!-- Framing above the form: an unexplained three-field form asks
             for trust it hasn't earned yet. Says what it costs and what
             they get. -->
        <p class="mb-4 text-xs leading-relaxed text-ink-soft">{{ t('auth.registerBlurb') }}</p>
          <div class="mb-3">
            <label class="ps-label">{{ t('auth.fullName') }}</label>
            <input v-model="volName" type="text" placeholder="Jane Doe"
              class="ps-input" />
          </div>
          <div class="mb-3">
            <label class="ps-label">{{ t('auth.email') }}</label>
            <input v-model="volEmail" type="email" placeholder="you@example.com"
              class="ps-input" />
          </div>
          <div class="mb-1">
            <label class="ps-label">{{ t('auth.password') }}</label>
            <input v-model="volPassword" type="password" :placeholder="t('auth.passwordHint')"
              class="ps-input"
              @keydown.enter="volunteerRegister" />
          </div>
          <p v-if="volError" class="mt-2 text-sm font-semibold text-coral-deep">{{ volError }}</p>
          <p v-if="volMessage" class="mt-2 text-sm font-semibold text-teal-deep">{{ volMessage }}</p>
          <div class="flex gap-3 mt-4">
            <button @click="closeVolunteerModal" class="ps-btn ps-btn-ghost flex-1">{{ t('auth.cancel') }}</button>
            <button @click="volunteerRegister" :disabled="volLoading" class="ps-btn ps-btn-primary flex-1">
              {{ volLoading ? t('auth.registering') : t('auth.register') }}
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
        <h2 class="ps-display mb-5 text-2xl">{{ t('auth.staffLogin') }}</h2>

        <!-- Tabs -->
        <div class="mb-5 flex gap-1 rounded-full border-2 border-line/10 bg-canvas p-1">
          <button
            @click="operatorTab = 'signin'"
            :class="['ps-navpill flex-1 justify-center', operatorTab === 'signin' ? 'ps-navpill-active' : '']"
          >{{ t('auth.signIn') }}</button>
          <button
            @click="operatorTab = 'register'"
            :class="['ps-navpill flex-1 justify-center', operatorTab === 'register' ? 'ps-navpill-active' : '']"
          >{{ t('auth.register') }}</button>
        </div>

        <!-- Sign In tab -->
        <div v-if="operatorTab === 'signin'">
          <div class="mb-3">
            <label class="ps-label">{{ t('auth.email') }}</label>
            <input v-model="opEmail" type="email" placeholder="you@example.com"
              class="ps-input"
              @keydown.enter="operatorSignIn" />
          </div>
          <div class="mb-1">
            <label class="ps-label">{{ t('auth.password') }}</label>
            <input v-model="opPassword" type="password" placeholder="••••••••"
              class="ps-input"
              @keydown.enter="operatorSignIn" />
          </div>
          <p v-if="opError" class="mt-2 text-sm font-semibold text-coral-deep">{{ opError }}</p>
          <p v-if="opMessage" class="mt-2 text-sm font-semibold text-teal-deep">{{ opMessage }}</p>
          <div class="flex gap-3 mt-4">
            <button @click="closeOperatorModal" class="ps-btn ps-btn-ghost flex-1">{{ t('auth.cancel') }}</button>
            <button @click="operatorSignIn" :disabled="opLoading" class="ps-btn ps-btn-primary flex-1">
              {{ opLoading ? t('auth.signingIn') : t('auth.signIn') }}
            </button>
          </div>
        </div>

        <!-- Register tab -->
        <div v-if="operatorTab === 'register'">
        <!-- Framing above the form: an unexplained three-field form asks
             for trust it hasn't earned yet. Says what it costs and what
             they get. -->
        <p class="mb-4 text-xs leading-relaxed text-ink-soft">{{ t('auth.registerBlurb') }}</p>
          <div class="mb-3">
            <label class="ps-label">{{ t('auth.fullName') }}</label>
            <input v-model="opName" type="text" placeholder="Jane Doe"
              class="ps-input" />
          </div>
          <div class="mb-3">
            <label class="ps-label">{{ t('auth.email') }}</label>
            <input v-model="opEmail" type="email" placeholder="you@example.com"
              class="ps-input" />
          </div>
          <div class="mb-1">
            <label class="ps-label">{{ t('auth.password') }}</label>
            <input v-model="opPassword" type="password" :placeholder="t('auth.passwordHint')"
              class="ps-input"
              @keydown.enter="operatorRegister" />
          </div>
          <p v-if="opError" class="mt-2 text-sm font-semibold text-coral-deep">{{ opError }}</p>
          <p v-if="opMessage" class="mt-2 text-sm font-semibold text-teal-deep">{{ opMessage }}</p>
          <div class="flex gap-3 mt-4">
            <button @click="closeOperatorModal" class="ps-btn ps-btn-ghost flex-1">{{ t('auth.cancel') }}</button>
            <button @click="operatorRegister" :disabled="opLoading" class="ps-btn ps-btn-primary flex-1">
              {{ opLoading ? t('auth.registering') : t('auth.register') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import PublicNav from "@/components/Public/PublicNav.vue"
import { ref, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import gsap from "gsap"
import ScrollTrigger from "gsap/ScrollTrigger"
import ScrollSmoother from "gsap/ScrollSmoother"
import WordReveal from "@/components/Animations/WordReveal.vue"
import Particles from "@/components/Animations/Particles.vue"
import EventCard from "@/components/Card/EventCard.vue"
import CBD from "@/components/Button/CBD.vue"
import Calendar from "@/components/Calendar/Calendar.vue"
import AiTeacherChat from "@/components/Course/AiTeacherChat.vue"
import { ALL_INTEREST_TAGS } from '@/constants/interests'
import { supabase } from '@/lib/supabase.js'
import { useAuth } from '@/composables/useAuth'
import { apiClient } from '@/utils/api'

gsap.registerPlugin(ScrollTrigger, ScrollSmoother)

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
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
const frame5 = ref(null)

// ── Landing-page previews ──────────────────────────────────────────────────
// Demo data only. It mirrors the seeded events (seed_demo_events.sql) so what
// a visitor sees here is what they find after signing in, and it is dated
// relative to today so the calendar is never empty.
const browseSteps = [
  { title: 'Search', body: 'Filter by interest, date or location. Every session Passion to Serve runs, in one list.' },
  { title: 'Save', body: 'Tap the heart on anything you like. Saved events wait for you in your calendar.' },
  { title: 'Show up', body: 'Register in two taps and get a reminder. Nothing to print, no thread to chase.' },
]

const previewTags = ALL_INTEREST_TAGS.filter((t) =>
  ['computer_literacy', 'language_literacy', 'financial_literacy', 'health_wellness'].includes(t.value)
)

function offsetDate(days, time) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  const [h, m] = time.split(':')
  d.setHours(Number(h), Number(m), 0, 0)
  return d
}

const previewEventStart = offsetDate(1, '14:00')
const previewEvent = {
  title: 'Basic Computer Skills Workshop',
  subheader: 'Using a computer from scratch',
  where: 'Penjuru Recreation Centre',
  organizer: 'Passion to Serve',
  interestTags: ['computer_literacy'],
  start: previewEventStart.toISOString(),
  end: offsetDate(1, '16:00').toISOString(),
  registered: true,
  isFavorite: true,
  favoriteCount: 24,
  numSignups: 18,
  maxSignups: 30,
}

const previewMonth = ref(new Date())
function shiftPreviewMonth(delta) {
  const d = new Date(previewMonth.value)
  d.setMonth(d.getMonth() + delta)
  previewMonth.value = d
}

const DEMO_EVENTS = [
  { title: 'Pre-Loved Clothes Distribution', location: 'Kranji Recreation Centre',      day: -6, start: '10:00', end: '15:00' },
  { title: 'Sunday Morning Yoga',            location: 'Tuas South Recreation Centre',  day: -3, start: '08:30', end: '09:30' },
  { title: 'Basic Computer Skills Workshop', location: 'Penjuru Recreation Centre',     day:  1, start: '14:00', end: '16:00' },
  { title: 'English Conversation Class',     location: 'Soon Lee Recreation Centre',    day:  3, start: '19:00', end: '20:30' },
  { title: 'Zumba Fitness Session',          location: 'Kranji Recreation Centre',      day:  5, start: '18:30', end: '19:30' },
  { title: 'Financial Literacy: Saving Money', location: 'Westlite Dormitory, Toh Guan', day: 9, start: '19:00', end: '20:30' },
  { title: 'Essential Supplies Distribution', location: 'Terusan Recreation Centre',    day: 11, start: '10:00', end: '14:00' },
  { title: 'Guided Meditation and Rest',     location: 'Tuas South Recreation Centre',  day: 13, start: '20:00', end: '21:00' },
  { title: 'Smartphone and Online Safety',   location: 'Penjuru Recreation Centre',     day: 18, start: '19:00', end: '20:30' },
  { title: 'Health Screening Day',           location: 'Kranji Recreation Centre',      day: 22, start: '09:00', end: '15:00' },
]

const previewCalendarEvents = DEMO_EVENTS.map((e, i) => {
  const date = offsetDate(e.day, e.start).toLocaleDateString('en-CA')
  return { id: `demo-${i}`, title: e.title, location: e.location, startDate: date, endDate: date, startTime: e.start, endTime: e.end }
})

// The real computer-literacy track (migration_beneficiary_courses.sql), shown
// mid-progress so the lock on lesson 3 is visible.
const previewCourses = [
  { status: 'completed', label: 'Completed', badge: 'bg-lime text-ink',
    title: 'Computer Training for Beginners — Lesson 1',
    description: 'What a computer is and its basic components.' },
  { status: 'available', label: 'Continue', badge: 'bg-brand-tint text-brand-deep',
    title: 'Computer Literacy — Introduction & Basics',
    description: 'Using windows, keyboard shortcuts, and everyday navigation.' },
  { status: 'locked', label: 'Locked', badge: 'bg-canvas-deep text-ink-soft',
    title: 'Computer & Technology Basics Course',
    description: 'A fuller walkthrough for anyone brand new to computers.' },
]

const aiFeatures = ['Ask by voice', 'Any language', 'Notes written for you']

// A frozen conversation for the real AiTeacherChat component. The no-op
// handlers stand in for the composable the course page passes in.
const previewChat = {
  status: 'ready',
  chatPending: false,
  chatError: false,
  chatInput: '',
  askQuestion: () => {},
  retryLastRequest: () => {},
  messages: [
    { role: 'assistant', proactive: true, content: 'We just covered what a folder is. Want me to explain it again more slowly?' },
    { role: 'user', content: 'What is the difference between a folder and a file?' },
    { role: 'assistant', content: 'A file is one thing you saved — a photo, a document. A folder is a box that holds files, so you can find them later. You can put folders inside folders too.' },
  ],
}

// Four of the same events, torn off the calendar and scattered around it.
const FLOAT_STYLES = [
  { position: 'top-0 left-[8%]',              tilt: -6, pill: 'bg-brand-tint text-brand-deep' },
  { position: 'top-[230px] left-[3%]',        tilt:  5, pill: 'bg-lime-tint text-teal-deep' },
  { position: 'top-[10px] right-[2%]',        tilt:  7, pill: 'bg-sun/30 text-sun-deep' },
  { position: 'top-[260px] right-[4%]',       tilt: -4, pill: 'bg-coral/15 text-coral-deep' },
]
const floatingDays = [DEMO_EVENTS[2], DEMO_EVENTS[4], DEMO_EVENTS[6], DEMO_EVENTS[8]].map((e, i) => {
  const d = offsetDate(e.day, e.start)
  return {
    ...FLOAT_STYLES[i],
    day: d.getDate(),
    weekday: d.toLocaleDateString(undefined, { weekday: 'short' }),
    time: e.start,
    title: e.title,
  }
})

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
    benefError.value = t('auth.needBoth')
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
    benefError.value = e.message || t('auth.signInFailed')
  } finally {
    benefLoading.value = false
  }
}

async function beneficiaryRegister() {
  benefError.value = ''
  benefMessage.value = ''
  if (!benefName.value || !benefEmail.value || !benefPassword.value) {
    benefError.value = t('auth.needAll')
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
      benefMessage.value = t('auth.checkEmail')
      benefTab.value = 'signin'
    }
  } catch (e) {
    benefError.value = e.message || t('auth.registerFailed')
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
    volError.value = t('auth.needBoth')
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
    volError.value = e.message || t('auth.signInFailed')
  } finally {
    volLoading.value = false
  }
}

async function volunteerRegister() {
  volError.value = ''
  volMessage.value = ''
  if (!volName.value || !volEmail.value || !volPassword.value) {
    volError.value = t('auth.needAll')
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
      volMessage.value = t('auth.checkEmail')
      volTab.value = 'signin'
    }
  } catch (e) {
    volError.value = e.message || t('auth.registerFailed')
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

// The nav's Log in menu is on every public tab, but the three sign-in forms
// only exist on this page. Each menu item links to /?login=<door>; this opens
// the matching one on arrival. Declared after the three modal refs because
// the immediate run reads them. The query is cleared once the modal is up, so
// closing it and reloading doesn't reopen the same form.
const LOGIN_DOORS = {
  member:    showBeneficiaryModal,
  volunteer: showVolunteerModal,
  staff:     showOperatorModal,
}

watch(() => route.query.login, (door) => {
  const modal = LOGIN_DOORS[door]
  if (!modal) return
  modal.value = true
  router.replace({ path: '/', query: { ...route.query, login: undefined } })
}, { immediate: true })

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
    opError.value = t('auth.needBoth')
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
    opError.value = e.message || t('auth.signInFailed')
  } finally {
    opLoading.value = false
  }
}

async function operatorRegister() {
  opError.value = ''
  opMessage.value = ''
  if (!opName.value || !opEmail.value || !opPassword.value) {
    opError.value = t('auth.needAll')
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
      opMessage.value = t('auth.checkEmail')
      operatorTab.value = 'signin'
    }
  } catch (e) {
    opError.value = e.message || t('auth.registerFailed')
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

const tabs = ['General', 'Member', 'Volunteer', 'Organiser']
const activeTab = ref('General')

const faqs = ref([
        { type: 'General', question: "What is Passion to Serve?", answer: "Passion to Serve is a volunteer-run nonprofit in Singapore. We run events with and for our community — the workers who help build and care for this city — through distribution of essential and pre-loved items, wellness sessions such as yoga and zumba, and skill-enhancement programmes.", open: false },
        { type: 'General', question: "What does this platform do?", answer: "It brings event coordination, volunteer matching and self-paced learning into one place, so organisers spend less time chasing information across WhatsApp, email and spreadsheets.", open: false },
        { type: 'General', question: "Is it available in my language?", answer: "Use the language selector at the top of the page to switch between English, Tamil, Bengali, Mandarin, Bahasa Indonesia and Burmese. Signing up, your home page, your courses and your notes all follow that choice — including AI-generated course notes. Volunteer and organiser screens are English only.", open: false },
        { type: 'General', question: "Does it work on a phone?", answer: "Yes. The platform is designed mobile-first and can be added to your home screen like an app, with no download needed.", open: false },
        { type: 'Member', question: "How do I sign in?", answer: "Tap 'Member Login'. If it's your first time, use the Register tab to create an account with your email address and a password. After that, sign in with the same details.", open: false },
        { type: 'Member', question: "How do I join an event?", answer: "Browse events on the Home page or Events, open one you're interested in, and register. Registered events appear in My Events.", open: false },
        { type: 'Member', question: "What are courses?", answer: "Short video lessons grouped into tracks such as computer literacy, English, financial literacy, digital safety and cooking. Finish one course to unlock the next in that track.", open: false },
        { type: 'Member', question: "What are AI notes?", answer: "For each course you can generate detailed written notes from the video, with an overview, explained sections, key terms and a practice tip. They're saved so you can read them again anytime without rewatching.", open: false },
        { type: 'Volunteer', question: "How do I sign in as a volunteer?", answer: "Tap 'Volunteer Login'. Use the Register tab the first time to create an account with your email address and a password, then sign in with the same details.", open: false },
        { type: 'Volunteer', question: "How do I find opportunities?", answer: "Browse open volunteer roles and see how well each one matches your interests, skills, languages and availability.", open: false },
        { type: 'Volunteer', question: "Can I get a certificate for my hours?", answer: "Yes. Your service hours are tracked as you complete shifts, and you can print a certificate once you reach the threshold.", open: false },
        { type: 'Organiser', question: "How do I log in as staff?", answer: "Use the 'Organiser' option in the Log in menu and sign in with your email and password. Organiser accounts are created by your team.", open: false },
        { type: 'Organiser', question: "Can I post and manage events?", answer: "Yes. Create events, set volunteer and participant limits, and manage everything from the organiser dashboard.", open: false },
        { type: 'Organiser', question: "How do I track attendance?", answer: "Use the attendance tools in the organiser dashboard to mark participants present or absent on the day.", open: false },
        { type: 'Organiser', question: "Can I edit or cancel an event after posting?", answer: "Yes. Open the event and choose Edit or Cancel. You can post an announcement to let registered attendees know what changed.", open: false },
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

  for (const frame of [frame3.value, frame5.value]) {
    if (!frame) continue
    const elements = frame.querySelectorAll('.reveal-element')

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
    const dateCards = frame4.value.querySelectorAll('.date-card')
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
/* The member Calendar is a full-page component. Inside this section it is a
   preview, so the page chrome (full viewport height, page gutters) comes off
   and the day cells shrink to fit a month on one screen. */
.calendar-preview :deep(.min-h-screen) { min-height: 0; }
.calendar-preview :deep(main) { padding: 0; }
/* Day cells only — the first seven children are the weekday headings. */
.calendar-preview :deep(.grid-cols-7 > div:nth-child(n + 8)) {
  min-height: 4rem !important;
  height: auto !important;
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

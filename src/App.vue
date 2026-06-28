<script setup lang="ts">
import PlumGrowthBackground from './generative/plum-growth/PlumGrowthBackground.vue'

const links = ['Home', 'Notes', 'Archive', 'About']

const notes = [
  {
    title: 'Watching Branches Accumulate',
    meta: 'Field Note 001',
    summary:
      'A soft landing page used to inspect how recursive growth behaves beneath readable content.',
  },
  {
    title: 'Balancing Motion and Reading',
    meta: 'Field Note 002',
    summary:
      'A background can stay alive without stealing the eye if hierarchy, fog, and spacing are doing their job.',
  },
  {
    title: 'Canvas as Atmosphere',
    meta: 'Field Note 003',
    summary:
      'The page is intentionally sparse so the growth system can be judged in context instead of isolation.',
  },
  {
    title: 'Quiet Frames for Generative Work',
    meta: 'Field Note 004',
    summary:
      'Thin borders, translucent cards, and restrained contrast keep the animation present but not noisy.',
  },
]
</script>

<template>
  <div class="page-shell">
    <PlumGrowthBackground />
    <div class="page-noise"></div>

    <main class="page-content">
      <header class="site-header panel">
        <a class="brand" href="/">Plum Growth Study</a>
        <nav class="site-nav" aria-label="Primary">
          <a v-for="link in links" :key="link" href="/">{{ link }}</a>
        </nav>
      </header>

      <section class="hero panel">
        <p class="eyebrow">Generative background preview</p>
        <h1>
          A lightweight blog shell for observing recursive growth in a real
          reading layout.
        </h1>
        <p class="hero-copy">
          This page is intentionally neutral. The point is to see whether the
          living background still feels calm when navigation, copy blocks, and
          note cards begin to stack above it.
        </p>
      </section>

      <section class="notes-section">
        <div class="section-heading">
          <p class="eyebrow">Reading surface</p>
          <h2>Sample notes placed over the animation</h2>
        </div>

        <div class="notes-grid">
          <article
            v-for="note in notes"
            :key="note.title"
            class="note-card panel"
          >
            <p class="note-meta">{{ note.meta }}</p>
            <h3>{{ note.title }}</h3>
            <p>{{ note.summary }}</p>
          </article>
        </div>
      </section>
    </main>
  </div>
</template>

/**
 * XPLOITX 2027 — Motion Web Animation Controller
 * Powered by Motion (Vanilla JS / Browser)
 */

(function () {
  'use strict';

  function initMotionCyber() {
    if (typeof Motion === 'undefined') {
      console.warn('[Motion Web] Motion library not loaded yet, retrying...');
      setTimeout(initMotionCyber, 100);
      return;
    }

    const { animate, inView, stagger, scroll } = Motion;

    // 1. Hero Section Entrance Animation
    try {
      const heroTag = document.querySelector('.arena-hero-tag');
      const heroTitleX = document.querySelector('.hero-title-xploit');
      const heroTitle2027 = document.querySelector('.hero-title-year');
      const heroSlogan = document.querySelector('.hero-slogan-block');
      const heroDesc = document.querySelector('.arena-hero-desc');
      const heroDetails = document.querySelector('.arena-event-details-row');
      const heroBtns = document.querySelector('.arena-hero-cta-group');
      const heroMonolith = document.querySelector('.arena-monolith-visual');
      const heroHudMeta = document.querySelector('.arena-hud-meta-badge');

      if (heroTag) {
        animate(heroTag, { opacity: [0, 1], y: [-15, 0] }, { duration: 0.6, easing: 'ease-out' });
      }

      if (heroTitleX && heroTitle2027) {
        animate(
          [heroTitleX, heroTitle2027],
          { opacity: [0, 1], y: [30, 0], scale: [0.95, 1] },
          { delay: stagger(0.12), duration: 0.8, easing: [0.16, 1, 0.3, 1] }
        );
      }

      if (heroSlogan) {
        animate(
          heroSlogan.querySelectorAll('.slogan-item'),
          { opacity: [0, 1], x: [-20, 0] },
          { delay: stagger(0.1, { start: 0.35 }), duration: 0.6, easing: 'ease-out' }
        );
      }

      if (heroDesc) {
        animate(heroDesc, { opacity: [0, 1], y: [20, 0] }, { delay: 0.45, duration: 0.7, easing: 'ease-out' });
      }

      if (heroDetails) {
        animate(heroDetails, { opacity: [0, 1], y: [15, 0] }, { delay: 0.55, duration: 0.6, easing: 'ease-out' });
      }

      if (heroBtns) {
        animate(
          heroBtns.children,
          { opacity: [0, 1], y: [20, 0] },
          { delay: stagger(0.08, { start: 0.65 }), duration: 0.6, easing: [0.16, 1, 0.3, 1] }
        );
      }

      if (heroMonolith) {
        animate(
          heroMonolith,
          { opacity: [0, 1], scale: [0.92, 1], rotate: [-2, 0] },
          { delay: 0.3, duration: 1.1, easing: [0.16, 1, 0.3, 1] }
        );

        // Continuous subtle floating kinetic animation
        animate(
          heroMonolith,
          { y: [0, -10, 0] },
          { duration: 6, repeat: Infinity, easing: 'ease-in-out' }
        );
      }

      if (heroHudMeta) {
        animate(heroHudMeta, { opacity: [0, 1], x: [20, 0] }, { delay: 0.7, duration: 0.6, easing: 'ease-out' });
      }
    } catch (err) {
      console.warn('[Motion Web] Hero animation error:', err);
    }

    // 2. Stats Counters Animation (Triggered when scrolled into view)
    try {
      const statsBar = document.querySelector('.arena-metrics-hud');
      if (statsBar) {
        inView(statsBar, () => {
          const statItems = statsBar.querySelectorAll('.metrics-hud-item');
          animate(
            statItems,
            { opacity: [0, 1], y: [25, 0] },
            { delay: stagger(0.12), duration: 0.7, easing: [0.16, 1, 0.3, 1] }
          );

          // Numeric count-up for numbers
          statItems.forEach((item) => {
            const numEl = item.querySelector('.metrics-hud-value');
            if (!numEl) return;
            const targetText = numEl.textContent.trim();
            const numMatch = targetText.match(/\d[\d,]*/);
            if (!numMatch) return;

            const targetVal = parseInt(numMatch[0].replace(/,/g, ''), 10);
            const prefix = targetText.startsWith('₹') ? '₹ ' : '';
            const suffix = targetText.includes('+') ? '+' : '';

            let startVal = 0;
            const startTime = performance.now();
            const duration = 1400;

            function step(now) {
              const progress = Math.min((now - startTime) / duration, 1);
              const eased = 1 - Math.pow(1 - progress, 3);
              const current = Math.floor(targetVal * eased);
              numEl.textContent = prefix + current.toLocaleString('en-IN') + suffix;
              if (progress < 1) {
                requestAnimationFrame(step);
              } else {
                numEl.textContent = targetText;
              }
            }
            requestAnimationFrame(step);
          });
        });
      }
    } catch (err) {
      console.warn('[Motion Web] Stats animation error:', err);
    }

    // 3. Speaker Lineup Cards Animation
    try {
      const speakersCard = document.querySelector('.arena-card-speakers');
      if (speakersCard) {
        inView(speakersCard, () => {
          const cards = speakersCard.querySelectorAll('.cyber-speaker-thumb');
          animate(
            cards,
            { opacity: [0, 1], y: [20, 0], scale: [0.96, 1] },
            { delay: stagger(0.08), duration: 0.6, easing: [0.16, 1, 0.3, 1] }
          );
        });
      }
    } catch (err) {
      console.warn('[Motion Web] Speakers animation error:', err);
    }

    // 4. Schedule Phases Animation
    try {
      const scheduleCard = document.querySelector('.arena-card-schedule');
      if (scheduleCard) {
        inView(scheduleCard, () => {
          const rows = scheduleCard.querySelectorAll('.sched-phase-row');
          animate(
            rows,
            { opacity: [0, 1], x: [-15, 0] },
            { delay: stagger(0.05), duration: 0.5, easing: 'ease-out' }
          );
        });
      }
    } catch (err) {
      console.warn('[Motion Web] Schedule animation error:', err);
    }

    // 5. The Competition Card Animation
    try {
      const compCard = document.querySelector('.arena-card-competition');
      if (compCard) {
        inView(compCard, () => {
          const headings = compCard.querySelectorAll('.comp-lead-line');
          const artwork = compCard.querySelector('.comp-artwork-box');
          if (headings.length) {
            animate(
              headings,
              { opacity: [0, 1], x: [-20, 0] },
              { delay: stagger(0.1), duration: 0.6, easing: [0.16, 1, 0.3, 1] }
            );
          }
          if (artwork) {
            animate(artwork, { opacity: [0, 1], scale: [0.95, 1] }, { delay: 0.3, duration: 0.8, easing: 'ease-out' });
          }
        });
      }
    } catch (err) {
      console.warn('[Motion Web] Competition card animation error:', err);
    }
  }

  // Auto-init on DOMContentLoaded or immediate if already ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMotionCyber);
  } else {
    initMotionCyber();
  }
})();

// Floating Register Button Scroll Visibility
window.addEventListener('scroll', () => {
  const btn = document.getElementById('floating-reg-btn');
  if (btn) {
    if (window.scrollY > 450) {
      btn.classList.add('visible');
    } else {
      btn.classList.remove('visible');
    }
  }
}, { passive: true });

// =====================================================
// MOTION/REVEAL.JS
// Scroll-driven motion with GSAP + ScrollTrigger (vendored in
// assets/js/vendor/). Everything here is decoration on top of a page
// that already works without it: if this file fails or the visitor
// prefers reduced motion, every element stays exactly where the CSS
// puts it.
//
//   1. Hero intro: headline, copy, button and stats rise in, the NFT
//      card swings in from the side.
//   2. Hero card turns a full 360° as the hero scrolls away (its back
//      face shows the NFT's real price and highest bid).
//   3. Section headings and cards fade up as they enter the viewport,
//      staggered. Cards that arrive later from the API are picked up
//      automatically.
//   4. The Spotlight banner's artwork drifts slower than the page
//      (parallax).
// =====================================================

(function reveal() {
  if (!window.gsap || !window.ScrollTrigger) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);

  // ---------- 1. Hero intro ----------
  const hero = document.querySelector('.hero');
  if (hero) {
    // fromTo with explicit end values, not from(): elements such as the CTA
    // carry a CSS `transition: all`, which makes from() read a half-faded
    // value as its "end" state and leave the button invisible.
    const IN = { y: 0, opacity: 1, clearProps: 'transform,opacity' };
    gsap.timeline({ defaults: { ease: 'power3.out' } })
      .fromTo('.hero__title', { y: 40, opacity: 0 }, { ...IN, duration: 0.9 })
      .fromTo('.hero__desc', { y: 24, opacity: 0 }, { ...IN, duration: 0.7 }, '-=0.55')
      .fromTo('.hero__cta', { y: 20, opacity: 0 }, { ...IN, duration: 0.6 }, '-=0.45')
      .fromTo('.hero__stats .stat', { y: 20, opacity: 0 }, { ...IN, duration: 0.6, stagger: 0.08 }, '-=0.4')
      .fromTo('.hero__card-3d', { rotationY: -28, x: 60, opacity: 0 }, { rotationY: 0, x: 0, opacity: 1, duration: 1.2 }, 0.15);

    // ---------- 2. 360° card turn on scroll ----------
    const card = document.querySelector('.hero__card-3d');
    if (card && window.matchMedia('(min-width: 491px)').matches) {
      // fromTo + immediateRender:false so this doesn't capture the intro's
      // starting -28° as its own start, and doesn't fight the intro.
      gsap.fromTo(card, { rotationY: 0 }, {
        rotationY: 360,
        ease: 'none',
        immediateRender: false,
        scrollTrigger: {
          trigger: hero,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.8,
        },
      });

      // Small pointer tilt while hovering, on the X axis only so it never
      // fights the scroll-driven Y rotation.
      const tiltX = gsap.quickTo(card, 'rotationX', { duration: 0.5, ease: 'power2.out' });
      const anchor = card.closest('.hero__image-card');
      anchor?.addEventListener('pointermove', (e) => {
        const rect = anchor.getBoundingClientRect();
        tiltX(((e.clientY - rect.top) / rect.height - 0.5) * -10);
      });
      anchor?.addEventListener('pointerleave', () => tiltX(0));
    }
  }

  // ---------- 3. Headings and cards fade up ----------
  const HEADINGS = [
    '.top-categories__header', '.top-creators__header', '.browse-categories__title',
    '.discover-more__header', '.how-it-works__header', '.join-us__card',
    '.marketplace-hero__inner', '.rankings-hero__inner', '.nft-detail__more-header',
    '.artist-header__name', '.artist-header__stats', '.connect-wallet__headline',
  ].join(',');

  gsap.utils.toArray(HEADINGS).forEach((el) => {
    gsap.fromTo(el, { y: 40, opacity: 0 }, {
      y: 0,
      opacity: 1,
      clearProps: 'transform,opacity',
      duration: 0.9,
      ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  });

  // Cards: many are rendered later from API data, so new ones are
  // collected as they appear in the DOM and handed to ScrollTrigger.batch.
  const CARDS = '.category-card, .creator, .category, .nft-card, .how-it-works__card, .rankings-table tbody tr, .connect-wallet__option';

  function animateCards(cards) {
    if (!cards.length) return;
    cards.forEach((c) => c.setAttribute('data-motion', ''));
    gsap.set(cards, { y: 50, opacity: 0 });
    ScrollTrigger.batch(cards, {
      start: 'top 92%',
      once: true,
      onEnter: (batch) => gsap.to(batch, {
        y: 0, opacity: 1, duration: 0.8, ease: 'power3.out', stagger: 0.08, overwrite: true,
        clearProps: 'transform,opacity', // hand hover transforms back to CSS afterwards
      }),
    });
  }

  const pending = () => [...document.querySelectorAll(CARDS)].filter((c) => !c.hasAttribute('data-motion'));
  animateCards(pending());

  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      animateCards(pending());
      ScrollTrigger.refresh();
    });
  }).observe(document.body, { childList: true, subtree: true });

  // ---------- 4. Spotlight parallax ----------
  const spotlightImg = document.querySelector('.spotlight__back-image img');
  if (spotlightImg) {
    gsap.fromTo(spotlightImg, { yPercent: -8, scale: 1.12 }, {
      yPercent: 8,
      scale: 1.0,
      ease: 'none',
      scrollTrigger: { trigger: '.spotlight', start: 'top bottom', end: 'bottom top', scrub: true },
    });
  }
})();

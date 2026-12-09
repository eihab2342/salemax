'use client';

import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

const HEADINGS = '.section-heading h2, .wall-copy h2, .spot-copy h2, .story-copy h2';
const CARDS = '.service-grid-card, .work-showcase-card, .solution-card, .managed-card, .resource-card, .journey-steps li, .story-step';
const IMAGES = '.project-card-media>img, .work-showcase-banner img';

/** Titles use `white-space: pre-line`; SplitText only understands <br>, so turn raw newlines into real breaks first. */
function breakLines(element: Element) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) if ((walker.currentNode as Text).data.includes('\n')) nodes.push(walker.currentNode as Text);
  nodes.forEach(node => {
    const parts = node.data.split('\n');
    const fragment = document.createDocumentFragment();
    parts.forEach((part, i) => { if (i) fragment.append(document.createElement('br')); if (part) fragment.append(part); });
    node.replaceWith(fragment);
  });
}

/**
 * Cinematic motion engine: GSAP ScrollTrigger / SplitText choreography on native scrolling.
 * Pure progressive enhancement — every animation starts from the visible state if JS never runs.
 */
export function CinematicMotion() {
  useEffect(() => {
    const site = document.querySelector<HTMLElement>('.website[data-design=cinematic]');
    if (!site || window.matchMedia('(prefers-reduced-motion: reduce)').matches || site.dataset.motion === 'reduced') return;
    gsap.registerPlugin(ScrollTrigger, SplitText);
    site.dataset.gsap = 'on';

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const splits: SplitText[] = [];
    const cleanups: Array<() => void> = [];
    const media = gsap.matchMedia();

    const ctx = gsap.context(() => {
      /* 1 — Hero intro: masked line reveal, staged copy, device rig rising out of the fold. */
      const hero = site.querySelector<HTMLElement>('.cxh');
      if (hero) {
        const title = hero.querySelector('h1');
        const intro = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: 0.1 });
        if (title?.hasAttribute('data-rotating')) intro.from(title, { y: 50, autoAlpha: 0, duration: 1.4 }, 0);
        else if (title) {
          breakLines(title);
          const split = SplitText.create(title, { type: 'lines', mask: 'lines', linesClass: 'cx-line' });
          splits.push(split);
          intro.from(split.lines, { yPercent: 115, rotate: 2.5, duration: 1.5, stagger: 0.14 }, 0);
        }
        intro.from(hero.querySelectorAll('.cxh-eyebrow, .cxh-description, .cxh-actions, .cxh-notes'), { y: 34, autoAlpha: 0, duration: 1.2, stagger: 0.09 }, 0.25)
          .from(hero.querySelector('.cxh-stage'), { y: 220, rotateX: 28, autoAlpha: 0, transformPerspective: 1600, duration: 1.9 }, 0.35)
          .from(hero.querySelectorAll('.cxh-chip'), { autoAlpha: 0, duration: 0.9, stagger: 0.14, ease: 'power2.out' }, 1.2);
        gsap.to(hero.querySelector('.cxh-copy'), { yPercent: -28, autoAlpha: 0.15, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom 30%', scrub: true } });
        const marquee = hero.querySelector('.cx-marquee');
        if (marquee) gsap.fromTo(marquee, { xPercent: 6 }, { xPercent: -6, ease: 'none', scrollTrigger: { trigger: marquee, start: 'top bottom', end: 'bottom top', scrub: true } });
      }

      /* 2 — Every section title: lines rise from behind a mask as they enter. */
      site.querySelectorAll<HTMLElement>(HEADINGS).forEach(heading => {
        breakLines(heading);
        SplitText.create(heading, {
          type: 'lines', mask: 'lines', linesClass: 'cx-line', autoSplit: true,
          onSplit(self) {
            if (!splits.includes(self)) splits.push(self);
            return gsap.from(self.lines, { yPercent: 118, rotate: 2, duration: 1.25, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: heading, start: 'top 88%', once: true } });
          },
        });
      });
      gsap.utils.toArray<HTMLElement>('.section-heading .eyebrow, .section-heading>p, .project-stack-heading>p, .wall-eyebrow, .wall-copy>p').forEach(node => {
        gsap.from(node, { y: 30, autoAlpha: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: node, start: 'top 92%', once: true } });
      });

      /* 3 — Cards cascade in with depth, batched per row. */
      const cards = gsap.utils.toArray<HTMLElement>(CARDS).filter(card => !card.closest('.cxh'));
      gsap.set(cards, { y: 110, rotateX: -18, autoAlpha: 0, transformPerspective: 1100, transformOrigin: '50% 0%' });
      ScrollTrigger.batch(cards, {
        start: 'top 90%', once: true,
        onEnter: batch => gsap.to(batch, { y: 0, rotateX: 0, autoAlpha: 1, duration: 1.3, stagger: 0.11, ease: 'expo.out', overwrite: true, clearProps: 'transform,opacity,visibility' }),
      });

      /* 4 — Project imagery: clip-path window opens once as the picture enters (time-based, never per scroll frame). */
      gsap.utils.toArray<HTMLElement>(IMAGES).forEach(image => {
        gsap.fromTo(image, { clipPath: 'inset(14% 12% 14% 12% round 30px)', scale: 1.18 }, {
          clipPath: 'inset(0% 0% 0% 0% round 0px)', scale: 1, duration: 1.4, ease: 'expo.out', clearProps: 'clipPath,transform',
          scrollTrigger: { trigger: image.parentElement || image, start: 'top 85%', once: true },
        });
      });

      /* 5 — Showcase wall: pinned "fly-through" — the tilted wall flattens and swallows the viewport. */
      site.querySelectorAll<HTMLElement>('.wall-section').forEach(section => {
        const stage = section.querySelector('.wall-stage'), copy = section.querySelector('.wall-copy'), veil = section.querySelector('.wall-veil');
        if (!stage || !copy) return;
        media.add('(min-width: 768px)', () => {
          const flight = gsap.timeline({ scrollTrigger: { trigger: section, start: 'top top', end: '+=70%', scrub: 0.3, pin: true, anticipatePin: 1 } });
          // Explicit start values: an unset custom property would otherwise tween from 0 (a collapsed wall).
          const tilt = getComputedStyle(stage);
          flight.fromTo(stage, { '--wall-x': tilt.getPropertyValue('--wall-x').trim() || '24deg', '--wall-z': tilt.getPropertyValue('--wall-z').trim() || '-14deg', '--wall-s': 1 },
            { '--wall-x': '0deg', '--wall-z': '0deg', '--wall-s': 1.45, ease: 'power2.inOut', immediateRender: false }, 0)
            .to(copy, { scale: 1.6, autoAlpha: 0, filter: 'blur(14px)', ease: 'power2.in' }, 0)
            .to(veil, { autoAlpha: 0.25, ease: 'none' }, 0);
        });
      });

      /* 6 — Heavy looping visuals only run while on screen. */
      site.querySelectorAll<HTMLElement>('.wall-section, .story-section, .spot-section, .cxh').forEach(section => {
        ScrollTrigger.create({ trigger: section, start: 'top bottom', end: 'bottom top', onToggle: self => { section.dataset.live = String(self.isActive); } });
      });

      /* 7 — Footer: oversized sign-off slides up. */
      const footer = site.querySelector('.footer-main');
      if (footer) gsap.from(footer, { y: 80, autoAlpha: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: footer, start: 'top 92%', once: true } });
    }, site);

    /* 8 — Velocity skew: marquees and the wall lean into fast scrolling. */
    const skewTargets = site.querySelectorAll<HTMLElement>('.cx-marquee-group');
    const skew = gsap.quickTo(skewTargets, 'skewX', { duration: 0.6, ease: 'power3' });
    const velocity = ScrollTrigger.create({ onUpdate: self => skew(gsap.utils.clamp(-12, 12, self.getVelocity() / -260)) });
    cleanups.push(() => velocity.kill());

    /* 9 — Magnetic buttons + cursor follower (fine pointers only). */
    if (finePointer) {
      const cursor = document.createElement('div');
      cursor.className = 'cx-pointer';
      cursor.innerHTML = '<span class="cx-pointer-label"></span>';
      site.appendChild(cursor);
      const label = cursor.firstElementChild as HTMLElement;
      const moveX = gsap.quickTo(cursor, 'x', { duration: 0.45, ease: 'power3' }), moveY = gsap.quickTo(cursor, 'y', { duration: 0.45, ease: 'power3' });
      let magnet: HTMLElement | null = null;
      const pointer = (event: PointerEvent) => {
        moveX(event.clientX); moveY(event.clientY);
        const target = event.target as Element;
        const button = target.closest<HTMLElement>('.button, .project-card-button, .service-grid-button, .menu-toggle');
        const media = target.closest('.project-card-media, .work-showcase-banner, .wall-item, .project-showcase-card, .device, .spot-stage');
        cursor.dataset.state = button ? 'link' : media ? 'view' : target.closest('a, button, summary, input, textarea, select') ? 'link' : '';
        label.textContent = !button && media ? (site.getAttribute('lang') === 'en' ? 'View' : 'شوف') : '';
        if (magnet && magnet !== button) { gsap.to(magnet, { '--mag-x': '0px', '--mag-y': '0px', duration: 0.7, ease: 'elastic.out(1,0.4)' }); magnet = null; }
        if (button && !button.closest('.site-header')) {
          magnet = button;
          const box = button.getBoundingClientRect();
          gsap.to(button, { '--mag-x': `${(event.clientX - box.left - box.width / 2) * 0.32}px`, '--mag-y': `${(event.clientY - box.top - box.height / 2) * 0.45}px`, duration: 0.5, ease: 'power3' });
        }
      };
      const hide = () => { cursor.dataset.state = 'hidden'; };
      site.addEventListener('pointermove', pointer, { passive: true });
      document.addEventListener('pointerleave', hide);
      cleanups.push(() => { site.removeEventListener('pointermove', pointer); document.removeEventListener('pointerleave', hide); cursor.remove(); });
    }

    /* Layout settles after fonts and lazy images: keep trigger positions honest. */
    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh);
    window.addEventListener('load', refresh);
    let settle = 0, lastHeight = 0;
    const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
      clearTimeout(settle);
      settle = window.setTimeout(() => { const height = document.body.scrollHeight; if (Math.abs(height - lastHeight) > 2) { lastHeight = height; ScrollTrigger.refresh(); } }, 350);
    }) : null;
    resize?.observe(site.querySelector('main') || site);

    return () => {
      window.removeEventListener('load', refresh);
      resize?.disconnect(); clearTimeout(settle);
      cleanups.forEach(fn => fn());
      media.revert(); ctx.revert(); splits.forEach(split => split.revert());
      delete site.dataset.gsap;
    };
  }, []);
  return null;
}

'use client';

import { useEffect, useRef } from 'react';
import type { MotionSettings } from '@/lib/types';
import { motionOptions } from '@/lib/motion';

/** Progressive enhancement only: all content is visible without JavaScript. */
export function ExperienceEffects({ settings }: { settings?: MotionSettings }) {
  const marker = useRef<HTMLDivElement>(null);
  const configuration = JSON.stringify(motionOptions(settings));
  useEffect(() => {
    const bar = marker.current;
    const site = bar?.closest<HTMLElement>('.website');
    if (!site) return;
    const options = JSON.parse(configuration) as ReturnType<typeof motionOptions>;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const small = window.matchMedia('(max-width: 767px)');
    const disabled = () => !options.enabled || motion.matches || (!options.mobile && small.matches);
    const revealSelector = '.section-heading, .solution-card, .service-grid-card, .service-grid-heading>p, .service-grid-about, .work-showcase-card, .resource-card, .story-step, .logos-grid, .cta-box, .feature-card, .managed-card, .agency-hero-copy, .digital-scene, .testimonials-grid figure, .team-grid article, .stats-row>div, .contact-form-wrap, .footer-main, .motion-marquee';
    const seen = new WeakSet<Element>();
    let observer: IntersectionObserver | undefined;
    let frame = 0, pointerFrame = 0, scanFrame = 0;
    let active: HTMLElement | null = null;
    let bounds: DOMRect | null = null;
    let pointerX = 0, pointerY = 0;
    const resetPointer = () => {
      active?.style.removeProperty('--motion-x'); active?.style.removeProperty('--motion-y');
      active?.style.removeProperty('--spot-x'); active?.style.removeProperty('--spot-y');
      active = null; bounds = null;
      cancelAnimationFrame(pointerFrame); pointerFrame = 0;
    };
    const updatePointer = () => {
      pointerFrame = 0;
      if (!active || !bounds) return;
      const x = Math.max(-1, Math.min(1, (pointerX - bounds.left) / Math.max(bounds.width, 1) * 2 - 1));
      const y = Math.max(-1, Math.min(1, (pointerY - bounds.top) / Math.max(bounds.height, 1) * 2 - 1));
      active.style.setProperty('--motion-x', String(x)); active.style.setProperty('--motion-y', String(y));
      active.style.setProperty('--spot-x', `${(x + 1) * 50}%`); active.style.setProperty('--spot-y', `${(y + 1) * 50}%`);
    };
    const move = (event: PointerEvent) => {
      if (disabled() || !pointer.matches || event.pointerType === 'touch') return;
      const target = (event.target as Element).closest<HTMLElement>('.button, .solution-card, .feature-card, .price-card, .managed-card, .digital-scene, .service-grid-card, .work-showcase-card, .hero-service-preview-card, .builder-node, .journey-canvas');
      if (target?.closest('[data-section-motion="none"]') || (target?.matches('.button') ? !options.magnetic : !options.hover)) { resetPointer(); return; }
      if (target !== active) { resetPointer(); active = target; bounds = target?.getBoundingClientRect() || null; }
      if (!active) return;
      pointerX = event.clientX; pointerY = event.clientY;
      if (!pointerFrame) pointerFrame = requestAnimationFrame(updatePointer);
    };
    const hero = site.querySelector<HTMLElement>('.hero');
    let scrollDistance = 0;
    let wasScrolled: boolean | undefined;
    const measure = () => { scrollDistance = Math.max(0, document.documentElement.scrollHeight - window.innerHeight); scroll(); };
    const draw = () => {
      frame = 0;
      const distance = scrollDistance;
      // Scoped to the bar itself: a custom property on .website would restyle the whole page every scroll frame.
      if (options.progress) bar?.style.setProperty('--reading-progress', distance > 0 ? String(Math.min(1, Math.max(0, window.scrollY / distance))) : '0');
      const scrolled = window.scrollY > 20;
      if (scrolled !== wasScrolled) { site.dataset.scrolled = String(scrolled); wasScrolled = scrolled; }
      if (hero && !disabled() && options.parallax && pointer.matches && hero.dataset.sectionMotion !== 'none') {
        site.style.setProperty('--hero-scroll', `${Math.min(26, Math.max(0, -hero.getBoundingClientRect().top * .055))}px`);
      }
    };
    const scroll = () => { resetPointer(); if (!frame) frame = requestAnimationFrame(draw); };
    const scan = () => {
      scanFrame = 0;
      site.querySelectorAll<HTMLElement>(revealSelector).forEach(node => {
        const sectionMotion = node.closest('[data-section-motion]')?.getAttribute('data-section-motion');
        if (sectionMotion === 'none' || ((!sectionMotion || sectionMotion === 'inherit') && options.reveal === 'none')) {
          observer?.unobserve(node); seen.delete(node); node.classList.remove('motion-reveal', 'in-view'); return;
        }
        if (seen.has(node)) return;
        seen.add(node);
        const siblings = node.parentElement ? Array.from(node.parentElement.children) : [];
        node.style.setProperty('--reveal-delay', `${options.stagger ? Math.max(0, siblings.indexOf(node) % 4) * 65 : 0}ms`);
        node.classList.add('motion-reveal'); observer?.observe(node);
      });
    };
    const configure = () => {
      observer?.disconnect();
      resetPointer();
      site.dataset.motion = disabled() ? 'reduced' : 'full';
      if (disabled() || !('IntersectionObserver' in window)) return;
      observer = new IntersectionObserver(entries => entries.forEach(entry => {
        const repeat = entry.target.closest('[data-section-index]')?.getAttribute('data-motion-once') === 'false';
        if (!entry.isIntersecting) { if (repeat) entry.target.classList.remove('in-view'); return; }
        entry.target.classList.add('in-view');
        if (!repeat) observer?.unobserve(entry.target);
      }), { threshold: 0.08, rootMargin: '0px 0px -25px 0px' });
      // Reattach existing nodes when a visitor changes their motion preference.
      site.querySelectorAll('.motion-reveal:not(.in-view)').forEach(node => observer?.observe(node));
      scan();
    };
    configure(); measure();
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', measure);
    motion.addEventListener('change', configure);
    small.addEventListener('change', configure);
    pointer.addEventListener('change', resetPointer);
    site.addEventListener('pointermove', move, { passive: true });
    site.addEventListener('pointerleave', resetPointer);
    site.addEventListener('pointercancel', resetPointer);
    const mutation = new MutationObserver(records => {
      records.filter(record => record.type === 'attributes').forEach(record => {
        const root = record.target as Element;
        const nodes = [root, ...root.querySelectorAll(revealSelector)];
        nodes.forEach(node => { seen.delete(node); observer?.unobserve(node); node.classList.remove('in-view'); });
      });
      records.forEach(record => record.removedNodes.forEach(node => {
        if (!(node instanceof Element)) return;
        observer?.unobserve(node);
        node.querySelectorAll('.motion-reveal').forEach(child => observer?.unobserve(child));
      }));
      if (disabled() || scanFrame || !records.some(record => record.type === 'attributes' || Array.from(record.addedNodes).some(node => node instanceof Element))) return;
      scanFrame = requestAnimationFrame(scan);
    });
    mutation.observe(site, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-section-motion', 'data-motion-once'] });
    const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : undefined;
    resize?.observe(site);
    return () => {
      observer?.disconnect(); resize?.disconnect(); mutation.disconnect(); resetPointer(); cancelAnimationFrame(frame); cancelAnimationFrame(scanFrame);
      window.removeEventListener('scroll', scroll); window.removeEventListener('resize', measure);
      motion.removeEventListener('change', configure);
      small.removeEventListener('change', configure);
      pointer.removeEventListener('change', resetPointer);
      site.removeEventListener('pointermove', move); site.removeEventListener('pointerleave', resetPointer); site.removeEventListener('pointercancel', resetPointer);
      delete site.dataset.scrolled;
      delete site.dataset.motion;
      site.querySelectorAll<HTMLElement>('.motion-reveal').forEach(node => { node.classList.remove('motion-reveal', 'in-view'); node.style.removeProperty('--reveal-delay'); });
      bar?.style.removeProperty('--reading-progress');
      site.style.removeProperty('--hero-scroll');
    };
  }, [configuration]);
  return <div ref={marker} className="reading-progress" aria-hidden="true" />;
}

'use client';

import { useEffect } from 'react';

/** Keep decorative loops local to visible sections; ExperienceEffects owns reveals. */
export function CinematicMotion() {
  useEffect(() => {
    const site = document.querySelector<HTMLElement>('.website[data-design=cinematic]');
    if (!site || !('IntersectionObserver' in window)) return;
    const sections = site.querySelectorAll<HTMLElement>('.wall-section, .story-section, .spot-section, .cxh');
    const visible = new Set<HTMLElement>();
    const update = () => sections.forEach(section => {
      const live = visible.has(section) && !document.hidden;
      if (section.dataset.live !== String(live)) section.dataset.live = String(live);
    });
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        const section = entry.target as HTMLElement;
        if (entry.isIntersecting) visible.add(section);
        else visible.delete(section);
      });
      update();
    });
    sections.forEach(section => observer.observe(section));
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
      sections.forEach(section => { delete section.dataset.live; });
    };
  }, []);
  return null;
}

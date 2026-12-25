'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { Content, SiteContext } from '@/lib/types';
import { safeUrl } from '@/lib/links';
import { ProjectViewer } from './project-viewer';

export function ProjectShowcase({ content, context, enabled, mobile }: { content: Content; context: SiteContext; enabled: boolean; mobile: boolean }) {
  const items = (content.items || []).filter(item => { const url = safeUrl(item.image); return url && /^(https?:\/\/|\/)/i.test(url); });
  const viewport = useRef<HTMLDivElement>(null);
  const firstGroup = useRef<HTMLDivElement>(null);
  const interactionUntil = useRef(0);
  const scrollDrive = useRef(0);
  const touchStart = useRef({ x: 0, y: 0 });
  const drag = useRef({ active: false, moved: false, x: 0, position: 0 });
  const [dragging, setDragging] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touching, setTouching] = useState(false);
  const [copies, setCopies] = useState(2);
  const [viewing, setViewing] = useState<number | null>(null);
  const en = context.locale === 'en';
  const running = allowed && viewing === null && !(content.pause_on_hover === true && hovering) && !focused && !touching && !dragging;

  const navigate = (direction: number) => {
    const node = viewport.current, group = firstGroup.current;
    if (!node || !group) return;
    interactionUntil.current = performance.now() + 2000;
    scrollDrive.current = 0;
    const card = group.firstElementChild as HTMLElement | null;
    const distance = (card?.getBoundingClientRect().width || node.clientWidth) + parseFloat(getComputedStyle(group).columnGap || '0');
    const width = group.getBoundingClientRect().width;
    let start = node.scrollLeft;
    if (allowed && width > 0) {
      start = ((start % width) + width) % width;
      if (direction < 0 && start < distance) start += width;
      node.scrollLeft = start;
    }
    const maximum = node.scrollWidth - node.clientWidth;
    let target = start + direction * distance;
    if (!allowed) target = target > maximum + 1 ? 0 : target < -1 ? maximum : target;
    node.scrollTo({ left: target, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const small = window.matchMedia('(max-width: 767px)');
    const update = () => setAllowed(enabled && content.autoplay === true && items.length > 1 && !reduced.matches && (mobile || !small.matches));
    update(); reduced.addEventListener('change', update); small.addEventListener('change', update);
    return () => { reduced.removeEventListener('change', update); small.removeEventListener('change', update); };
  }, [enabled, content.autoplay, items.length, mobile]);

  useEffect(() => {
    const node = viewport.current, group = firstGroup.current;
    if (!node || !group || !running) return;
    let frame = 0, previous = 0, width = group.getBoundingClientRect().width;
    let position = node.scrollLeft, visible = true;
    const measure = () => { width = group.getBoundingClientRect().width; position = node.scrollLeft; if (width > 0) setCopies(Math.max(1, Math.ceil(node.clientWidth / width))); };
    const observer = new ResizeObserver(measure);
    observer.observe(group); observer.observe(node); measure();
    const intersection = new IntersectionObserver(entries => { visible = entries[0]?.isIntersecting ?? true; previous = 0; });
    intersection.observe(node);
    const velocity = (content.speed === 'fast' ? 65 : content.speed === 'slow' ? 22 : 40) * (content.direction === 'right' ? -1 : 1);
    let lastScroll = window.scrollY;
    const scroll = () => {
      const distance = window.scrollY - lastScroll; lastScroll = window.scrollY;
      if (visible && content.scroll_reactive === true && !document.hidden) scrollDrive.current = Math.max(-700, Math.min(700, scrollDrive.current + distance * .75));
    };
    window.addEventListener('scroll', scroll, { passive: true });
    const step = (time: number) => {
      const delta = previous ? Math.min(64, time - previous) : 0; previous = time;
      if (width > 0 && visible && !document.hidden && time > interactionUntil.current) {
        const pull = scrollDrive.current * (1 - Math.exp(-delta / 100));
        scrollDrive.current -= pull;
        position = ((position + velocity * delta / 1000 + pull * (velocity < 0 ? -1 : 1)) % width + width) % width;
        node.scrollLeft = position;
      } else position = node.scrollLeft;
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); intersection.disconnect(); window.removeEventListener('scroll', scroll); scrollDrive.current = 0; };
  }, [running, content.speed, content.direction, content.scroll_reactive, items.length]);

  if (!items.length) return context.preview ? <div className="container project-showcase-empty">{en ? 'Add project images from this section’s Content tab to display the slider.' : 'أضف صور المشاريع من تبويب المحتوى في هذا القسم لعرض السلايدر.'}</div> : null;
  const group = (duplicate: boolean, copy = 0) => <div className="project-showcase-group" key={duplicate ? `copy-${copy}` : 'original'} ref={duplicate ? undefined : firstGroup} aria-hidden={duplicate || undefined}>
    {items.map((item, index) => {
      const name = item.alt || item.title || (en ? `Project ${index + 1}` : `مشروع ${index + 1}`);
      return <div className="project-showcase-card" dir={context.locale === 'ar' ? 'rtl' : 'ltr'} key={index}>
        <button type="button" className="project-showcase-open" tabIndex={duplicate ? -1 : undefined} aria-label={duplicate ? undefined : (en ? `View ${name}` : `اعرض ${name}`)} aria-haspopup="dialog" onClick={() => setViewing(index)}>
          <img src={safeUrl(item.image)} alt={duplicate ? '' : name} loading="lazy" draggable={false} />
        </button>
      </div>;
    })}
  </div>;
  return <div className="project-showcase" data-automatic={allowed} data-slide-width={content.slide_width || 'normal'} data-slide-ratio={content.slide_ratio || 'wide'} data-image-fit={content.image_fit || 'contain'}>
    {items.length > 1 && <div className="container project-showcase-navigation" dir={en ? 'ltr' : 'rtl'}>
      <div className="project-showcase-navigation-group" role="group" aria-label={en ? 'Project navigation' : 'التنقل بين المشاريع'}>
        <button type="button" aria-label={en ? 'Previous project' : 'المشروع السابق'} onClick={() => navigate(en ? -1 : 1)}>{en ? <ArrowLeft aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}</button>
        <span className="project-showcase-navigation-divider" aria-hidden="true" />
        <button type="button" aria-label={en ? 'Next project' : 'المشروع التالي'} onClick={() => navigate(en ? 1 : -1)}>{en ? <ArrowRight aria-hidden="true" /> : <ArrowLeft aria-hidden="true" />}</button>
      </div>
    </div>}
    <div className="project-showcase-window" ref={viewport} dir="ltr" role="region" aria-label={content.title || (en ? 'Our projects' : 'مشاريعنا')} tabIndex={0}
      data-dragging={dragging || undefined}
      onDragStart={event => event.preventDefault()}
      onPointerDown={event => {
        if (event.pointerType !== 'mouse' || event.button !== 0) return;
        interactionUntil.current = performance.now() + 2000;
        drag.current = { active: true, moved: false, x: event.clientX, position: event.currentTarget.scrollLeft };
        setDragging(true);
      }}
      onPointerMove={event => {
        if (!drag.current.active) return;
        const delta = event.clientX - drag.current.x;
        if (!drag.current.moved && Math.abs(delta) < 6) return;
        const node = event.currentTarget, width = firstGroup.current?.getBoundingClientRect().width || 0;
        // Recentre the looping track only once a real drag starts: doing it on press moved a different copy under the pointer and swallowed plain clicks.
        if (!drag.current.moved && allowed && width > 0) drag.current.position = node.scrollLeft = ((node.scrollLeft % width) + width) % width + width;
        drag.current.moved = true;
        node.setPointerCapture(event.pointerId);
        setDragging(true);
        let position = drag.current.position - delta;
        if (allowed && width > 0) {
          while (position < width / 2) { position += width; drag.current.position += width; }
          while (position > width * 1.5) { position -= width; drag.current.position -= width; }
        }
        event.currentTarget.scrollLeft = position;
      }}
      onPointerUp={event => {
        if (!drag.current.active) return;
        drag.current.active = false;
        interactionUntil.current = performance.now() + 1800;
        setDragging(false);
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      }}
      onPointerCancel={() => { drag.current.active = false; setDragging(false); }}
      onLostPointerCapture={() => { drag.current.active = false; setDragging(false); }}
      onClickCapture={event => { if (drag.current.moved) { event.preventDefault(); event.stopPropagation(); drag.current.moved = false; } }}
      onPointerEnter={event => { if (event.pointerType === 'mouse') setHovering(true); }} onPointerLeave={() => { setHovering(false); if (!drag.current.moved) { drag.current.active = false; setDragging(false); } }}
      onFocusCapture={event => setFocused(event.target.matches(':focus-visible'))} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false); }}
      onKeyDown={() => setFocused(true)}
      onTouchStart={event => { setTouching(true); interactionUntil.current = performance.now() + 2000; touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; }}
      onTouchMove={event => { const dx = Math.abs(event.touches[0].clientX - touchStart.current.x), dy = Math.abs(event.touches[0].clientY - touchStart.current.y); if (dx > 8 && dx > dy) setTouching(true); }}
      onTouchEnd={() => { if (touching) interactionUntil.current = performance.now() + 1500; setTouching(false); }} onTouchCancel={() => setTouching(false)}
      onWheel={event => { if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) interactionUntil.current = performance.now() + 1500; }}>
      <div className="project-showcase-track">{group(false)}{allowed && Array.from({ length: copies }, (_, index) => group(true, index))}</div>
    </div>
    {viewing !== null && <ProjectViewer items={items} start={viewing} context={context} onClose={() => setViewing(null)} />}
  </div>;
}

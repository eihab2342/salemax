'use client';

import { useEffect, useRef, useState } from 'react';
import type { Content, SiteContext } from '@/lib/types';
import { AccentTitle, Buttons } from './ui';
import { Icon } from './icon';
import { DeviceFrame, deviceKind, mediaSource } from './device-frame';

/**
 * A title written as `نبني [متاجر|تطبيقات|منصات] بتبيع.` cycles the bracketed words in place.
 * Without brackets it renders exactly like AccentTitle.
 */
function HeroTitle({ text, accent }: { text?: string | null; accent?: string | null }) {
  const match = text?.match(/^([\s\S]*?)\[([^\]]+\|[^\]]+)\]([\s\S]*)$/);
  const words = match ? match[2].split('|').map(word => word.trim()).filter(Boolean) : [];
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (words.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => setIndex(current => (current + 1) % words.length), 2600);
    return () => window.clearInterval(timer);
  }, [words.length]);
  if (!match || words.length < 2) return <AccentTitle text={text} accent={accent} />;
  return <>{match[1]}<span className="cxh-rotator" aria-live="off"><span className="visually-hidden">{words.join('، ')}</span><span className="cxh-rotator-word accent-text" key={index} aria-hidden="true">{words[index]}</span></span>{match[3]}</>;
}

/** Centred headline above a 3D composition of real screens that rises, straightens and follows the pointer. */
export function CinematicHeroStage({ content, context, marquee }: { content: Content; context: SiteContext; marquee: string[] }) {
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    let frame = 0, mx = 0, my = 0;
    const paint = () => {
      frame = 0;
      const p = reduced.matches ? 1 : Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * .75)));
      node.style.setProperty('--p', p.toFixed(4));
      node.style.setProperty('--mx', (reduced.matches ? 0 : mx).toFixed(3));
      node.style.setProperty('--my', (reduced.matches ? 0 : my).toFixed(3));
    };
    const request = () => { if (!frame) frame = requestAnimationFrame(paint); };
    const move = (event: PointerEvent) => {
      if (!pointer.matches || event.pointerType === 'touch') return;
      mx = event.clientX / window.innerWidth * 2 - 1; my = event.clientY / window.innerHeight * 2 - 1; request();
    };
    paint();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    window.addEventListener('pointermove', move, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', request); window.removeEventListener('resize', request); window.removeEventListener('pointermove', move); };
  }, []);
  const screens = (content.screens || []).filter(item => mediaSource(item.image)).slice(0, 3);
  const [main, ...sides] = screens;
  const chips = (content.preview_tabs || []).filter(tab => tab.label).slice(0, 4);
  return <>
    <div className="container cxh-copy">
      {content.eyebrow && <span className="cxh-eyebrow">{content.eyebrow}</span>}
      <h1 data-rotating={/\[[^\]]+\|[^\]]+\]/.test(content.title || '') || undefined}><HeroTitle text={content.title} accent={content.title_accent} /></h1>
      {content.description && <p className="cxh-description">{content.description}</p>}
      <Buttons buttons={content.buttons} context={context} className="cxh-actions" />
      {!!content.notes?.length && <ul className="cxh-notes">{content.notes.map((note, i) => <li key={i}><Icon name="check" size={15} />{note.text}</li>)}</ul>}
    </div>
    <div className="cxh-stage" ref={stage} aria-hidden="true">
      <span className="cxh-halo" />
      <div className="cxh-rig">
        {main && <DeviceFrame kind={deviceKind(main.frame || 'browser')} src={mediaSource(main.image)} domain={main.domain} scroll={!!main.scroll_screen} className="cxh-main" eager />}
        {sides.map((item, i) => <DeviceFrame key={i} kind={deviceKind(item.frame)} src={mediaSource(item.image)} domain={item.domain} scroll={!!item.scroll_screen} className={`cxh-side cxh-side-${i}`} eager />)}
        {chips.map((chip, i) => <span className={`cxh-chip cxh-chip-${i}`} key={i}><span className="cxh-chip-icon"><Icon name={chip.icon || 'code'} size={18} /></span>{chip.label}</span>)}
      </div>
    </div>
    {marquee.length > 0 && <div className="cx-marquee cxh-marquee" aria-hidden="true"><div className="cx-marquee-track">{[0, 1].map(copy => <div className="cx-marquee-group" key={copy}>{marquee.map((text, i) => <span key={i}>{text}<i>✦</i></span>)}</div>)}</div></div>}
  </>;
}

'use client';

import type { CSSProperties } from 'react';
import type { SiteData } from '@/lib/types';
import { validColor } from '@/lib/links';
import { motionOptions, revealAnimation } from '@/lib/motion';
import { Header, Footer } from './shell';
import { SectionRenderer } from './sections';
import { ExperienceEffects } from './experience-effects';
import { VisitTracker } from './visit-tracker';
import { useVisitorTheme } from './visitor-theme';
import { CinematicBackdrop } from './cinematic-backdrop';
import { CinematicMotion } from './cinematic-motion';

export function Website({ site }: { site: SiteData }) {
  const theme = site.settings.theme;
  const { mode } = useVisitorTheme(site.settings, site.context.preview);
  const changedMode = mode !== (theme?.mode || 'light');
  const motion = motionOptions(site.settings.motion);
  const font = theme?.font_family;
  const design = theme?.design === 'cinematic' ? 'cinematic' : 'classic';
  const compactPage = ['website-development', 'mobile-app-development', 'solutions', 'features', 'about', 'contact'].includes(site.page.slug);
  const primary = validColor(theme?.primary_color) || '#e60046';
  const rgb = [1, 3, 5].map(index => parseInt(primary.slice(index, index + 2), 16) / 255).map(channel => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4);
  const luminance = rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
  const styles = {
    '--motion-duration': `${motion.duration}ms`, '--reveal-animation': revealAnimation(motion.reveal), '--motion-distance': motion.intensity === 'subtle' ? '14px' : motion.intensity === 'expressive' ? '42px' : '28px', '--motion-strength': motion.intensity === 'subtle' ? .5 : motion.intensity === 'expressive' ? 1.4 : 1,
    '--primary': validColor(theme?.primary_color), '--secondary': validColor(theme?.secondary_color),
    '--page-background': validColor(changedMode ? mode === 'dark' ? theme?.dark_background_color : theme?.light_background_color : theme?.background_color) || (design === 'cinematic' ? mode === 'dark' ? '#0b0608' : '#fbf6f7' : mode === 'dark' ? '#141416' : '#fafafa'), '--ink': validColor(changedMode ? mode === 'dark' ? theme?.dark_text_color : theme?.light_text_color : theme?.text_color) || (design === 'cinematic' ? mode === 'dark' ? '#f6eef0' : '#1b0f13' : mode === 'dark' ? '#f1f1f3' : '#171719'),
    '--on-primary': luminance > .179 ? '#171719' : '#ffffff',
    '--site-font': font === 'Alexandria' || (design === 'cinematic' && (!font || font === 'system')) ? 'Alexandria, var(--font-arabic)' : font === 'Cairo' ? 'Cairo, var(--font-arabic)' : font === 'Tajawal' ? 'Tajawal, var(--font-arabic)' : font === 'Inter' ? 'Inter, var(--font-latin)' : site.context.locale === 'en' ? 'var(--font-latin)' : 'var(--font-arabic)',
  } as CSSProperties;
  const effects = Object.fromEntries(Object.entries(motion).filter(([, value]) => typeof value === 'boolean').map(([key, value]) => [`data-effect-${key}`, String(value)]));
  return <div id="top" className="website" {...effects} data-page-density={compactPage ? 'compact' : undefined} data-reveal={motion.reveal} data-site-theme={mode} data-design={design} lang={site.context.locale} dir={site.settings.brand?.direction === 'ltr' ? 'ltr' : 'rtl'} style={styles}>
    <a className="skip-link" href="#main-content">{site.settings.interface?.skip_link}</a>
    {design === 'cinematic' && <CinematicBackdrop />}
    <ExperienceEffects settings={site.settings.motion} />
    {!site.context.preview && <VisitTracker locale={site.context.locale} />}
    <Header settings={site.settings} context={site.context} />
    <main id="main-content">{!site.page.sections.some(section => section.type === 'hero' || section.type === 'project_detail') && <h1 className="visually-hidden">{site.page.title}</h1>}{site.page.sections.map((section, index) => section.is_visible === false ? null : <SectionRenderer key={`${section.type}-${index}`} section={section} index={index} site={site} />)}</main>
    <Footer settings={site.settings} context={site.context} />
    {design === 'cinematic' && !site.context.preview && <CinematicMotion key={`${site.context.locale}:${site.page.title}`} />}
    {site.context.preview && site.settings.interface?.preview_label && <div className="draft-indicator"><i />{site.settings.interface.preview_label}</div>}
  </div>;
}

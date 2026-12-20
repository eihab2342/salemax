'use client';

import Link from 'next/link';
import type { ComponentProps } from 'react';
import { navigateToContactForm } from '@/lib/contact-navigation';

/** Repeat contact clicks must work even when Next already has the same URL. */
export function SiteLink({ onClick, ...props }: ComponentProps<typeof Link>) {
  return <Link {...props} onClick={event => {
    onClick?.(event);
    navigateToContactForm(event);
  }} />;
}

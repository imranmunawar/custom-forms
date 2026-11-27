'use client';

import Link from 'next/link';
import { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

const iconBase =
  'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border shadow-sm transition focus:outline-none focus:ring-2 focus:ring-brand-500/25';

export const iconVariants = {
  default: cn(iconBase, 'border-slate-200/90 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900'),
  muted: cn(iconBase, 'border-transparent bg-transparent text-slate-500 shadow-none hover:bg-white hover:text-slate-800 hover:shadow-sm hover:border-slate-200/90'),
  builder: cn(
    iconBase,
    'border-indigo-100 bg-indigo-50/80 text-indigo-700 hover:border-indigo-200 hover:bg-indigo-100 hover:text-indigo-900 focus:ring-indigo-500/20',
  ),
  fill: cn(
    iconBase,
    'border-brand-500/20 bg-brand-600 text-white hover:border-brand-600 hover:bg-brand-700 focus:ring-brand-500/30',
  ),
  fillDisabled: cn(iconBase, 'cursor-not-allowed border-slate-200/60 bg-slate-100 text-slate-400 opacity-80 shadow-none'),
  edit: cn(
    iconBase,
    'border-slate-200/90 bg-white text-slate-600 hover:border-brand-200 hover:bg-brand-50/60 hover:text-brand-800',
  ),
} as const;

export type IconVariant = keyof typeof iconVariants;

export function IconButton({
  label,
  variant = 'default',
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; variant?: IconVariant }) {
  const resolved = variant in iconVariants ? iconVariants[variant as IconVariant] : iconVariants.default;
  return (
    <button type="button" aria-label={label} title={label} className={cn(resolved, className)} {...props}>
      {children}
    </button>
  );
}

export function IconLink({
  href,
  label,
  variant = 'default',
  className,
  children,
}: {
  href: string;
  label: string;
  variant?: IconVariant;
  className?: string;
  children: ReactNode;
}) {
  const resolved = variant in iconVariants ? iconVariants[variant as IconVariant] : iconVariants.default;
  return (
    <Link href={href} aria-label={label} title={label} className={cn(resolved, className)}>
      {children}
    </Link>
  );
}

/** @deprecated Prefer IconLink with variant */
export const iconActionClassName = iconVariants.default;
/** @deprecated Prefer IconLink with variant="fill" */
export const iconActionPrimaryClassName = iconVariants.fill;

export function PencilIcon() {
  return (
    <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931zm0 0L19.5 7.125"
      />
    </svg>
  );
}

/** Form builder — column layout */
export function BuilderIcon() {
  return (
    <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 4v16M4 8h4M4 12h4M4 16h4M15 4v16M20 8h-4M20 12h-4M20 16h-4" />
    </svg>
  );
}

/** Fill / submit form at runtime */
export function ConfigureIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M10.3 4.3a1.7 1.7 0 0 1 3.4 0l.2 1.2a6.8 6.8 0 0 1 1.5.9l1.1-.6a1.7 1.7 0 0 1 2.4 2.4l-.6 1.1c.4.5.7 1 .9 1.5l1.2.2a1.7 1.7 0 0 1 0 3.4l-1.2.2a6.8 6.8 0 0 1-.9 1.5l.6 1.1a1.7 1.7 0 0 1-2.4 2.4l-1.1-.6a6.8 6.8 0 0 1-1.5.9l-.2 1.2a1.7 1.7 0 0 1-3.4 0l-.2-1.2a6.8 6.8 0 0 1-1.5-.9l-1.1.6a1.7 1.7 0 0 1-2.4-2.4l.6-1.1a6.8 6.8 0 0 1-.9-1.5l-1.2-.2a1.7 1.7 0 0 1 0-3.4l1.2-.2c.2-.5.5-1 .9-1.5l-.6-1.1a1.7 1.7 0 0 1 2.4-2.4l1.1.6c.5-.4 1-.7 1.5-.9l.2-1.2Z"
      />
      <circle cx="12" cy="12" r="2.4" />
    </svg>
  );
}

export function TrashSectionIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M14.74 9h-.46l-.45-1.61a1 1 0 0 0-.96-.74H10.23a1 1 0 0 0-.96.74L8.82 9h-.46a1 1 0 0 0 0 2h.26v8.1a1.5 1.5 0 0 0 1.5 1.5h4.96a1.5 1.5 0 0 0 1.5-1.5V11h.26a1 1 0 0 0 0-2ZM10 11.5v7M14 11.5v7"
      />
    </svg>
  );
}

export function FormFillIcon() {
  return (
    <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M11.5 2.75H7.5A2 2 0 0 0 5.5 4.75V19.25A2 2 0 0 0 7.5 21.25H16.5A2 2 0 0 0 18.5 19.25V8.25L11.5 2.75Z"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="M11.5 2.75V8.25H18.5" />
      <path strokeLinecap="round" strokeLinejoin="round" d="m9 14.25 1.75 1.75L15 12" />
    </svg>
  );
}
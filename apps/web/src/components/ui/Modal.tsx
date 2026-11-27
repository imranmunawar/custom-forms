'use client';

import { useEffect } from 'react';
import { Button } from './Button';
import { cardClass } from './styles';
import { cn } from '@/lib/cn';

export function Modal({
  title,
  description,
  children,
  onClose,
  footer,
  size = 'md',
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  onClose: () => void;
  footer?: React.ReactNode;
  size?: 'md' | 'lg' | 'xl';
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-4 backdrop-blur-[2px] sm:items-center"
      onClick={onClose}
    >
      <div
        className={cn(
          cardClass,
          'w-full overflow-hidden shadow-xl ring-1 ring-slate-900/5',
          size === 'xl'
            ? 'max-h-[min(92vh,880px)] max-w-5xl'
            : size === 'lg'
              ? 'max-h-[min(90vh,720px)] max-w-2xl'
              : 'max-h-[min(90vh,720px)] max-w-lg',
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-100 bg-gradient-to-r from-white to-slate-50/80 px-6 py-4">
          <div>
            <h2 id="modal-title" className="text-lg font-semibold text-slate-900">
              {title}
            </h2>
            {description ? <p className="mt-1 text-sm text-slate-500">{description}</p> : null}
          </div>
          <Button variant="ghost" size="sm" aria-label="Close" onClick={onClose}>
            ✕
          </Button>
        </div>
        <div className={cn('overflow-y-auto px-6 py-5', size === 'xl' ? 'max-h-[min(74vh,760px)]' : 'max-h-[min(60vh,560px)]')}>{children}</div>
        {footer ? (
          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50/90 px-6 py-4">{footer}</div>
        ) : null}
      </div>
    </div>
  );
}
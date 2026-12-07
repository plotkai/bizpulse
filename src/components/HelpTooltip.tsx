import React, { useEffect, useRef, useState } from 'react';
import { HelpCircle } from 'lucide-react';

interface HelpTooltipProps {
  title?: string;
  body: string;
  tip?: string;
  align?: 'left' | 'right' | 'center';
  placement?: 'top' | 'bottom';
}

export const HelpTooltip: React.FC<HelpTooltipProps> = ({
  title,
  body,
  tip,
  align = 'center',
  placement = 'top',
}) => {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  const posClass =
    align === 'right'
      ? 'right-0'
      : align === 'left'
      ? 'left-0'
      : 'left-1/2 -translate-x-1/2';

  const vertClass =
    placement === 'bottom' ? 'top-full mt-2' : 'bottom-full mb-2';

  return (
    <span
      ref={wrapRef}
      className="relative inline-flex items-center align-middle"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        aria-label={title ? `Explain ${title}` : 'Help explanation'}
        className="inline-flex h-4 w-4 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-indigo-50 hover:text-indigo-600 focus:outline-none dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-indigo-400 cursor-pointer"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>

      {open && (
        <span
          role="tooltip"
          onClick={(e) => e.stopPropagation()}
          className={`absolute z-50 w-64 max-w-[80vw] rounded-xl border border-slate-700 bg-slate-900 p-3 text-left text-[11px] font-normal normal-case tracking-normal text-slate-100 shadow-xl dark:border-slate-600 dark:bg-slate-800 ${vertClass} ${posClass}`}
        >
          {title && (
            <span className="mb-1 block text-xs font-bold text-white">
              {title}
            </span>
          )}
          <span className="block leading-relaxed text-slate-200">{body}</span>
          {tip && (
            <span className="mt-1.5 block rounded-lg bg-slate-800/90 px-2 py-1 text-[10px] leading-snug text-indigo-300 dark:bg-slate-900/80">
              {tip}
            </span>
          )}
        </span>
      )}
    </span>
  );
};

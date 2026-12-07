import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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
  const [coords, setCoords] = useState<{ top: number; left: number; ready: boolean }>({
    top: 0,
    left: 0,
    ready: false,
  });

  const btnRef = useRef<HTMLButtonElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleClose = () => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
    }, 90);
  };

  const updatePosition = useCallback(() => {
    const btn = btnRef.current;
    const tipEl = tipRef.current;
    if (!btn || !tipEl) return;

    const r = btn.getBoundingClientRect();
    const tw = tipEl.offsetWidth || 256;
    const th = tipEl.offsetHeight || 96;
    const pad = 10;

    let left: number;
    if (align === 'right') {
      left = r.right - tw;
    } else if (align === 'left') {
      left = r.left;
    } else {
      left = r.left + r.width / 2 - tw / 2;
    }
    left = Math.max(pad, Math.min(window.innerWidth - tw - pad, left));

    const spaceAbove = r.top - pad;
    const spaceBelow = window.innerHeight - r.bottom - pad;
    const preferBottom = placement === 'bottom';

    let top: number;
    if (preferBottom) {
      top =
        spaceBelow >= th || spaceBelow >= spaceAbove
          ? r.bottom + 8
          : r.top - th - 8;
    } else {
      top =
        spaceAbove >= th || spaceAbove >= spaceBelow
          ? r.top - th - 8
          : r.bottom + 8;
    }
    top = Math.max(pad, Math.min(window.innerHeight - th - pad, top));

    setCoords({ top, left, ready: true });
  }, [align, placement]);

  useLayoutEffect(() => {
    if (!open) {
      setCoords((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }
    updatePosition();
  }, [open, updatePosition, title, body, tip]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        btnRef.current &&
        !btnRef.current.contains(target) &&
        (!tipRef.current || !tipRef.current.contains(target))
      ) {
        setOpen(false);
      }
    };
    const onViewportChange = () => updatePosition();
    const onScroll = () => setOpen(false);

    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('touchstart', onDocClick as unknown as EventListener);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('touchstart', onDocClick as unknown as EventListener);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open, updatePosition]);

  useEffect(() => () => clearCloseTimer(), []);

  return (
    <span
      className="inline-flex items-center align-middle"
      onMouseEnter={() => {
        if (typeof window !== 'undefined' && !window.matchMedia('(hover: hover)').matches) {
          return;
        }
        clearCloseTimer();
        setOpen(true);
      }}
      onMouseLeave={() => {
        if (typeof window !== 'undefined' && !window.matchMedia('(hover: hover)').matches) {
          return;
        }
        scheduleClose();
      }}
    >
      <button
        ref={btnRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          clearCloseTimer();
          setOpen((v) => !v);
        }}
        aria-label={title ? `Explain ${title}` : 'Help explanation'}
        className="inline-flex h-5 w-5 -m-0.5 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-indigo-50 hover:text-indigo-600 focus:outline-none dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-indigo-400 cursor-pointer"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={tipRef}
            role="tooltip"
            onMouseEnter={clearCloseTimer}
            onMouseLeave={scheduleClose}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              opacity: coords.ready ? 1 : 0,
            }}
            className="z-[9999] w-64 max-w-[85vw] rounded-xl border border-slate-700 bg-slate-900 p-3 text-left text-[11px] font-normal normal-case tracking-normal text-slate-100 shadow-2xl transition-opacity duration-75 dark:border-slate-600 dark:bg-slate-800"
          >
            {title && (
              <div className="mb-1 text-xs font-bold text-white">{title}</div>
            )}
            <div className="leading-relaxed text-slate-200">{body}</div>
            {tip && (
              <div className="mt-1.5 rounded-lg bg-slate-800/90 px-2 py-1 text-[10px] leading-snug text-indigo-300 dark:bg-slate-900/80">
                {tip}
              </div>
            )}
          </div>,
          document.body
        )}
    </span>
  );
};

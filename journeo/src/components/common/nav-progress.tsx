'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';

// A thin bar at the top of the window that starts the moment a link is
// clicked and finishes when the new page arrives. Without it, a page that
// has not been visited before gives no sign that the click registered.

const START_EVENT = 'jn:navstart';

/** Start the bar for a navigation made in code (router.push, location). */
export function startNavProgress() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(START_EVENT));
  }
}

function isPlainLeftClick(e: MouseEvent) {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}

function Bar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [width, setWidth] = useState(0);
  const [visible, setVisible] = useState(false);
  const loading = useRef(false);
  const tick = useRef<ReturnType<typeof setInterval>>();
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearAll = () => {
    clearInterval(tick.current);
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const finish = useCallback(() => {
    if (!loading.current) return;
    loading.current = false;
    clearAll();
    setWidth(100);
    timers.current.push(
      setTimeout(() => setVisible(false), 200),
      setTimeout(() => setWidth(0), 450),
    );
  }, []);

  const start = useCallback(() => {
    clearAll();
    loading.current = true;
    setVisible(true);
    setWidth(10);
    // Creep towards 90% so the bar keeps moving on a slow first visit.
    tick.current = setInterval(() => {
      setWidth((w) => w + (90 - w) * 0.12);
    }, 200);
    // Never leave the bar stuck if a navigation is cancelled.
    timers.current.push(setTimeout(() => finish(), 12000));
  }, [finish]);

  useEffect(() => {
    finish();
  }, [pathname, searchParams, finish]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!isPlainLeftClick(e)) return;
      const anchor = (e.target as Element | null)?.closest?.('a');
      if (!anchor || !anchor.href || anchor.hasAttribute('download')) return;
      if (anchor.target && anchor.target !== '_self') return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      const here = window.location;
      if (url.pathname === here.pathname && url.search === here.search) return;
      start();
    };
    window.addEventListener(START_EVENT, start);
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener(START_EVENT, start);
      document.removeEventListener('click', onClick, true);
      clearAll();
    };
  }, [start]);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px] transition-opacity duration-200"
      style={{ opacity: visible ? 1 : 0 }}
    >
      <div
        className="h-full bg-primary shadow-[0_0_8px_hsl(var(--primary)/0.4)] transition-[width] duration-200 ease-out"
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

export function NavProgress() {
  // useSearchParams needs a Suspense boundary in the root layout.
  return (
    <Suspense fallback={null}>
      <Bar />
    </Suspense>
  );
}

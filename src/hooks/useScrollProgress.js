import { useCallback, useEffect, useRef } from 'react';

export function getScrollBehavior() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'smooth';
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

export function clamp(val, min = 0, max = 1) {
  return Math.min(max, Math.max(min, val));
}

export function rangeProgress(value, start, end, smooth = true) {
  const t = clamp((value - start) / (end - start), 0, 1);
  if (!smooth) return t;
  return t * t * (3 - 2 * t);
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function useScrollProgress({ trackRef, onFrame, onThemeChange }) {
  const subscribersRef = useRef(new Set());
  const onFrameRef = useRef(onFrame);
  const onThemeChangeRef = useRef(onThemeChange);
  const requestFrameRef = useRef(() => {});

  useEffect(() => {
    onFrameRef.current = onFrame;
    onThemeChangeRef.current = onThemeChange;
  }, [onFrame, onThemeChange]);

  const subscribe = useCallback((fn) => {
    subscribersRef.current.add(fn);
    return () => subscribersRef.current.delete(fn);
  }, []);

  const requestFrame = useCallback(() => {
    requestFrameRef.current();
  }, []);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = null;
    let currentTrack = 0;
    let targetTrack = 0;
    let currentScrollY = window.scrollY || 0;
    let targetScrollY = currentScrollY;
    let lastTheme = '';
    let isRunning = true;

    const computeTargets = () => {
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const vh = window.innerHeight || 1;
      targetScrollY = scrollY;

      if (trackRef?.current) {
        const rect = trackRef.current.getBoundingClientRect();
        const totalScrollable = trackRef.current.offsetHeight - vh;
        const scrolledIntoTrack = -rect.top;
        targetTrack =
          totalScrollable <= 1
            ? rect.bottom > 0
              ? 0
              : 1
            : clamp(scrolledIntoTrack / totalScrollable, 0, 1);
      }
    };

    const emitFrame = (time) => {
      const payload = {
        progress: currentTrack,
        rawProgress: targetTrack,
        scrollY: currentScrollY,
        vh: window.innerHeight || 1,
        vw: window.innerWidth || 1,
        time,
        reducedMotion: prefersReducedMotion,
      };

      if (onFrameRef.current) {
        onFrameRef.current(payload);
      }

      subscribersRef.current.forEach((fn) => fn(payload));

      if (onThemeChangeRef.current) {
        let nextTheme = 'hero';
        const trackEnd = trackRef?.current
          ? trackRef.current.offsetTop + trackRef.current.offsetHeight
          : 0;

        if (currentScrollY < 80) {
          nextTheme = 'hero';
        } else if (currentTrack < 0.22) {
          nextTheme = 'sky';
        } else if (currentTrack < 0.88 && currentScrollY < trackEnd - 100) {
          nextTheme = 'cinematic-dark';
        } else {
          const lightStartEl = document.getElementById('products');
          const footerEl = document.getElementById('contact');
          const lightTop = lightStartEl ? lightStartEl.offsetTop - 90 : Infinity;
          const footerTop = footerEl ? footerEl.offsetTop - 90 : Infinity;

          if (currentScrollY >= footerTop) {
            nextTheme = 'footer-dark';
          } else if (currentScrollY >= lightTop) {
            nextTheme = 'light-surface';
          } else {
            nextTheme = 'cinematic-dark';
          }
        }

        if (nextTheme !== lastTheme) {
          lastTheme = nextTheme;
          onThemeChangeRef.current(nextTheme);
        }
      }
    };

    const tick = (time) => {
      rafId = null;
      if (!isRunning) return;

      const damping = prefersReducedMotion ? 1 : 0.14;
      currentTrack += (targetTrack - currentTrack) * damping;
      currentScrollY += (targetScrollY - currentScrollY) * damping;

      if (Math.abs(targetTrack - currentTrack) < 0.0004) {
        currentTrack = targetTrack;
      }
      if (Math.abs(targetScrollY - currentScrollY) < 0.35) {
        currentScrollY = targetScrollY;
      }

      emitFrame(time);

      if (currentTrack !== targetTrack || currentScrollY !== targetScrollY) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const requestTick = () => {
      if (!isRunning || rafId !== null) return;
      rafId = window.requestAnimationFrame(tick);
    };
    requestFrameRef.current = requestTick;

    const handleScroll = () => {
      computeTargets();
      requestTick();
    };
    const handleResize = () => {
      computeTargets();
      requestTick();
    };

    computeTargets();
    currentTrack = targetTrack;
    currentScrollY = targetScrollY;
    emitFrame(typeof performance !== 'undefined' ? performance.now() : 0);

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      isRunning = false;
      requestFrameRef.current = () => {};
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [trackRef]);

  return { subscribe, requestFrame };
}

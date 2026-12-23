import { createElement, useEffect, useLayoutEffect, useRef, useState } from 'react';

function getPrefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getVisibleRatio(element) {
  const rect = element.getBoundingClientRect();
  const area = rect.width * rect.height;

  if (area <= 0) return 1;

  const visibleWidth = Math.max(0, Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0));
  const visibleHeight = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0));
  return (visibleWidth * visibleHeight) / area;
}

function useInView({ threshold = 0.01 } = {}) {
  const ref = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(() => getPrefersReducedMotion());
  const [inView, setInView] = useState(true);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event) => setReducedMotion(event.matches);
    mediaQuery.addEventListener('change', handleChange);

    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  useLayoutEffect(() => {
    const el = ref.current;

    if (!el || reducedMotion || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight || 1;
    const isBelowFold = rect.top > vh - 24;

    if (!isBelowFold || getVisibleRatio(el) >= threshold) {
      return undefined;
    }

    const frame = window.requestAnimationFrame(() => {
      setArmed(true);
      setInView(false);
    });

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting || entry.boundingClientRect.top <= (window.innerHeight || 1)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '80px 0px 80px 0px', threshold }
    );

    observer.observe(el);
    const fallbackTimer = window.setTimeout(() => {
      setInView(true);
      observer.disconnect();
    }, 1500);

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.clearTimeout(fallbackTimer);
    };
  }, [reducedMotion, threshold]);

  return { ref, inView: reducedMotion || inView, armed: !reducedMotion && armed, reducedMotion };
}

function useReveal(delay, style) {
  const { ref, inView, armed, reducedMotion } = useInView();
  const transitionDelay = Math.min(Math.max(delay, 0), 0.6);
  const mergedStyle = {
    ...style,
    ...(transitionDelay && !reducedMotion ? { transitionDelay: `${transitionDelay}s` } : {}),
  };

  return { ref, inView, armed, mergedStyle };
}

export function FadeIn({ children, delay = 0, className = '', as = 'div', style, replay = true, ...props }) {
  void replay;
  const { ref, inView, armed, mergedStyle } = useReveal(delay, style);

  return createElement(
    as,
    {
      ...props,
      ref,
      className: `anim-fade-in${armed ? ' anim-armed' : ''} ${inView ? 'anim-visible' : ''} ${className}`.trim(),
      style: mergedStyle,
    },
    children,
  );
}

export function SlideInLeft({ children, delay = 0, className = '', as = 'div', style, replay = true, ...props }) {
  void replay;
  const { ref, inView, armed, mergedStyle } = useReveal(delay, style);

  return createElement(
    as,
    {
      ...props,
      ref,
      className: `anim-slide-left${armed ? ' anim-armed' : ''} ${inView ? 'anim-visible' : ''} ${className}`.trim(),
      style: mergedStyle,
    },
    children,
  );
}

export function SlideInRight({ children, delay = 0, className = '', as = 'div', style, replay = true, ...props }) {
  void replay;
  const { ref, inView, armed, mergedStyle } = useReveal(delay, style);

  return createElement(
    as,
    {
      ...props,
      ref,
      className: `anim-slide-right${armed ? ' anim-armed' : ''} ${inView ? 'anim-visible' : ''} ${className}`.trim(),
      style: mergedStyle,
    },
    children,
  );
}

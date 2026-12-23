import { useEffect } from 'react';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smoothstep = (e0, e1, v) => {
  const x = clamp((v - e0) / (e1 - e0));
  return x * x * (3 - 2 * x);
};
const lerp = (a, b, t) => a + (b - a) * t;

export function useLandingMotion(containerRef, scrollBus) {
  const subscribe = scrollBus?.subscribe;
  const requestFrame = scrollBus?.requestFrame;

  useEffect(() => {
    const root = containerRef?.current;
    if (!root || typeof window === 'undefined') return undefined;

    const reduceMotion =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : { matches: false };
    const touchDevice =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(hover: none)')
        : { matches: false };

    let targetScroll = 0;
    let smoothScroll = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;
    let mouseX = 0;
    let mouseY = 0;
    let initialized = false;
    let disposed = false;

    const sectionProgress = new WeakMap();
    const revealedSections = new WeakSet();

    const getElements = () => ({
      heroTrack: root.querySelector('.cinematic-track') || root.querySelector('[data-motion="bg"]'),
      bg: root.querySelector('[data-motion="bg"]'),
      title: root.querySelector('[data-motion="title"]'),
      titleLeft: root.querySelector('[data-motion="title-left"]'),
      titleRight: root.querySelector('[data-motion="title-right"]'),
      intros: root.querySelectorAll('[data-motion="intro"]'),
      cards: root.querySelectorAll('[data-motion="cards"]'),
      sections: root.querySelectorAll('[data-motion="section"]'),
    });

    const resetReducedMotion = (els) => {
      const all = [
        els.bg,
        els.title,
        els.titleLeft,
        els.titleRight,
        ...els.intros,
        ...els.cards,
        ...els.sections,
      ].filter(Boolean);

      all.forEach((el) => {
        el.style.removeProperty('--mx-x');
        el.style.removeProperty('--mx-y');
        el.style.removeProperty('--mx-s');
        el.style.removeProperty('--mx-o');
        el.style.removeProperty('--mx-blur');
      });
    };

    const update = () => {
      if (disposed) return;

      const els = getElements();

      if (reduceMotion.matches) {
        targetMouseX = 0;
        targetMouseY = 0;
        mouseX = 0;
        mouseY = 0;
        resetReducedMotion(els);
        return;
      }

      const heroHeight = window.innerHeight || 1;
      if (els.heroTrack) {
        targetScroll = clamp(-els.heroTrack.getBoundingClientRect().top, 0, heroHeight);
      } else {
        targetScroll = clamp(window.scrollY || 0, 0, heroHeight);
      }

      if (!initialized) {
        smoothScroll = targetScroll;
        initialized = true;
      } else {
        smoothScroll = lerp(smoothScroll, targetScroll, 0.14);
      }

      if (Math.abs(smoothScroll - targetScroll) < 0.08) {
        smoothScroll = targetScroll;
      }

      if (touchDevice.matches) {
        targetMouseX = 0;
        targetMouseY = 0;
        mouseX = 0;
        mouseY = 0;
      } else {
        mouseX = lerp(mouseX, targetMouseX, 0.12);
        mouseY = lerp(mouseY, targetMouseY, 0.12);
        if (Math.abs(mouseX - targetMouseX) < 0.0005) mouseX = targetMouseX;
        if (Math.abs(mouseY - targetMouseY) < 0.0005) mouseY = targetMouseY;
      }

      const p = smoothstep(0, heroHeight * 0.9, smoothScroll);

      if (els.bg) {
        els.bg.style.setProperty('--mx-x', `${(mouseX * -12).toFixed(2)}px`);
        els.bg.style.setProperty('--mx-y', `${(p * 120 + mouseY * -4).toFixed(2)}px`);
        els.bg.style.setProperty('--mx-s', (1 + p * 0.18).toFixed(4));
        els.bg.style.setProperty('--mx-blur', `${(p * 10).toFixed(2)}px`);
      }

      if (els.title) {
        els.title.style.setProperty('--mx-x', `${(mouseX * 22).toFixed(2)}px`);
        els.title.style.setProperty('--mx-y', `${(-p * 210 + mouseY * 10).toFixed(2)}px`);
        els.title.style.setProperty('--mx-s', (1 - p * 0.08).toFixed(4));
        els.title.style.setProperty('--mx-o', (1 - p).toFixed(4));
      }

      if (els.titleLeft) {
        els.titleLeft.style.setProperty(
          '--mx-x',
          `calc(${(-p * 40).toFixed(3)}vw + ${(mouseX * 22).toFixed(2)}px)`
        );
        els.titleLeft.style.setProperty('--mx-y', `${(-p * 90 + mouseY * 10).toFixed(2)}px`);
        els.titleLeft.style.setProperty('--mx-s', (1 - p * 0.08).toFixed(4));
        els.titleLeft.style.setProperty('--mx-o', (1 - p).toFixed(4));
      }

      if (els.titleRight) {
        els.titleRight.style.setProperty(
          '--mx-x',
          `calc(${(p * 40).toFixed(3)}vw + ${(mouseX * 22).toFixed(2)}px)`
        );
        els.titleRight.style.setProperty('--mx-y', `${(-p * 90 + mouseY * 10).toFixed(2)}px`);
        els.titleRight.style.setProperty('--mx-s', (1 - p * 0.08).toFixed(4));
        els.titleRight.style.setProperty('--mx-o', (1 - p).toFixed(4));
      }

      els.intros.forEach((el) => {
        el.style.setProperty('--mx-x', '0px');
        el.style.setProperty('--mx-y', `${(p * 90).toFixed(2)}px`);
        el.style.setProperty('--mx-o', clamp(1 - p * 1.2).toFixed(4));
      });

      els.cards.forEach((el) => {
        el.style.setProperty('--mx-x', `${(mouseX * 18).toFixed(2)}px`);
        el.style.setProperty('--mx-y', `${(p * 120 + mouseY * 8).toFixed(2)}px`);
        el.style.setProperty('--mx-o', clamp(1 - p * 1.2).toFixed(4));
      });

      let anySectionEasing = false;
      const vh = window.innerHeight || 1;
      els.sections.forEach((sec) => {
        if (revealedSections.has(sec)) {
          sec.style.setProperty('--mx-y', '0px');
          sec.style.setProperty('--mx-o', '1');
          return;
        }

        const rect = sec.getBoundingClientRect();
        const targetReveal = 1 - smoothstep(vh * 0.6, vh * 0.95, rect.top);
        let current = sectionProgress.has(sec) ? sectionProgress.get(sec) : targetReveal;
        current = Math.max(current, lerp(current, targetReveal, 0.14));

        if (Math.abs(targetReveal - current) < 0.002) {
          current = Math.max(current, targetReveal);
        }

        sectionProgress.set(sec, current);

        if (current >= 0.998) {
          revealedSections.add(sec);
          sec.style.setProperty('--mx-y', '0px');
          sec.style.setProperty('--mx-o', '1');
        } else {
          sec.style.setProperty('--mx-y', `${((1 - current) * 58).toFixed(2)}px`);
          sec.style.setProperty('--mx-o', current.toFixed(4));
          if (Math.abs(targetReveal - current) >= 0.002) {
            anySectionEasing = true;
          }
        }
      });

      if (
        anySectionEasing ||
        Math.abs(smoothScroll - targetScroll) > 0.08 ||
        Math.abs(mouseX - targetMouseX) > 0.0005 ||
        Math.abs(mouseY - targetMouseY) > 0.0005
      ) {
        requestFrame?.();
      }
    };

    const onPointerMove = (e) => {
      if (reduceMotion.matches || touchDevice.matches) return;
      targetMouseX = e.clientX / (window.innerWidth || 1) - 0.5;
      targetMouseY = e.clientY / (window.innerHeight || 1) - 0.5;
      requestFrame?.();
    };

    const unsubscribe = subscribe ? subscribe(update) : () => {};
    const onLoad = () => requestFrame?.();
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('load', onLoad, { passive: true });

    update();
    requestFrame?.();

    const fallbackTimer = window.setTimeout(() => {
      if (disposed) return;
      const els = getElements();
      els.sections.forEach((sec) => {
        if (!revealedSections.has(sec)) {
          revealedSections.add(sec);
          sec.style.setProperty('--mx-y', '0px');
          sec.style.setProperty('--mx-o', '1');
        }
      });
    }, 1500);

    return () => {
      disposed = true;
      window.clearTimeout(fallbackTimer);
      unsubscribe();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('load', onLoad);
    };
  }, [containerRef, subscribe, requestFrame]);
}


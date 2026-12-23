import { useEffect, useRef } from 'react';
import { rangeProgress, lerp, getScrollBehavior } from '@/hooks/useScrollProgress.js';
import HeroProductSlider from './HeroProductSlider.jsx';
import HeroNewsCard from './HeroNewsCard.jsx';
import '@/styles/landing/Hero.css';

export default function Hero({ subscribe }) {
  const skyRef = useRef(null);
  const sunRef = useRef(null);
  const fogRef = useRef(null);
  const uiRef = useRef(null);

  useEffect(() => {
    const unsubscribe = subscribe(({ progress, time, reducedMotion }) => {
      const stage1Out = rangeProgress(progress, 0.06, 0.42);
      const sunRise = rangeProgress(progress, 0.0, 0.62);

      const driftX = reducedMotion ? 0 : Math.sin(time * 0.00018) * 14;
      const driftY = reducedMotion ? 0 : Math.cos(time * 0.00014) * 8;

      if (skyRef.current) {
        const skyScale = lerp(1.02, 1.24, rangeProgress(progress, 0, 0.56));
        const skyOpacity = 1 - rangeProgress(progress, 0.38, 0.68);
        skyRef.current.style.transform = `translate3d(${driftX}px, ${driftY}px, 0) scale(${skyScale})`;
        skyRef.current.style.opacity = `${skyOpacity}`;
      }

      if (sunRef.current) {
        const sunY = lerp(8, -110, sunRise);
        const sunScale = lerp(0.88, 1.55, sunRise);
        const sunOpacity = lerp(0.82, 1.0, sunRise) * (1 - rangeProgress(progress, 0.84, 1.0));
        sunRef.current.style.transform = `translate3d(-50%, calc(-50% + ${sunY}px), 0) scale(${sunScale})`;
        sunRef.current.style.opacity = `${sunOpacity}`;
      }

      if (fogRef.current) {
        fogRef.current.style.opacity = `${1 - rangeProgress(progress, 0.45, 0.78)}`;
      }

      if (uiRef.current) {
        const uiY = lerp(0, -110, stage1Out);
        const uiOpacity = 1 - rangeProgress(progress, 0.05, 0.36);
        const uiBlur = lerp(0, 8, stage1Out);
        uiRef.current.style.setProperty('--hero-ui-y', `${uiY}px`);
        uiRef.current.style.setProperty('--hero-ui-opacity', `${uiOpacity}`);
        uiRef.current.style.setProperty('--hero-ui-blur', `${uiBlur.toFixed(1)}px`);
        uiRef.current.style.pointerEvents = uiOpacity > 0.25 ? 'auto' : 'none';
      }
    });

    return unsubscribe;
  }, [subscribe]);

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: getScrollBehavior(), block: 'start' });
  };

  return (
    <div className="hero-stage" id="top">
      <div className="hero-ui" ref={uiRef}>
        <HeroProductSlider onViewProduct={scrollToSection} />
        <HeroNewsCard />
      </div>
    </div>
  );
}


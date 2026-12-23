import { useEffect, useRef, useState } from 'react';
import Navbar from '@/components/landing/Navbar.jsx';
import Hero from '@/components/landing/Hero.jsx';
import {
  DiscoverProductsSection,
  NewArrivalsSection,
  ShopByCategorySection,
  WhyShopSection,
} from '@/components/landing/LandingMarketplaceSections.jsx';
import FAQ from '@/components/landing/FAQ.jsx';
import ContactSection from '@/components/landing/ContactSection.jsx';
import Footer from '@/components/landing/Footer.jsx';
import { LandingThemeProvider, useLandingTheme } from '@/context/LandingThemeContext.jsx';
import { useLandingMotion } from '@/hooks/useLandingMotion.js';
import { useSectionReveal } from '@/hooks/useSectionReveal.js';
import { getScrollBehavior, useScrollProgress } from '@/hooks/useScrollProgress.js';
import '@/styles/landing/landing-base.css';
import '@/styles/landing/landing-app.css';
import '@/styles/landing/CinematicScene.css';
import '@/styles/landing/Solutions.css';
import '@/styles/landing/GlassTheme.css';
import '@/styles/landing/motion.css';

function BackToTop({ subscribe }) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (subscribe) {
      return subscribe(({ scrollY }) => {
        const next = scrollY > 400;
        setIsVisible((prev) => (prev === next ? prev : next));
      });
    }
    let frame = null;
    const handleScroll = () => {
      if (frame !== null) return;
      frame = window.requestAnimationFrame(() => {
        frame = null;
        setIsVisible((window.scrollY || 0) > 400);
      });
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (frame !== null) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, [subscribe]);

  return (
    <div
      className={`back-to-top ${isVisible ? 'back-to-top--visible' : ''}`}
      aria-hidden={!isVisible}
    >
      <button
        type="button"
        className="back-to-top__button"
        aria-label="Back to top"
        disabled={!isVisible}
        onClick={() => window.scrollTo({ top: 0, behavior: getScrollBehavior() })}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 19V5m-7 7 7-7 7 7"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <span className="back-to-top__label">Top</span>
    </div>
  );
}

function LandingPageContent() {
  const appRef = useRef(null);
  const trackRef = useRef(null);
  const { theme } = useLandingTheme();
  const [navTheme, setNavTheme] = useState('hero');
  const [contactOpen, setContactOpen] = useState(false);

  const { subscribe, requestFrame } = useScrollProgress({
    trackRef,
    onThemeChange: setNavTheme,
  });

  useLandingMotion(appRef, { subscribe, requestFrame });
  useSectionReveal(appRef);

  return (
    <div className="green-hour-app" data-theme={theme} ref={appRef}>
      <Navbar theme={navTheme} onContactClick={() => setContactOpen(true)} />

      {/* Hero */}
      <section className="cinematic-track" ref={trackRef} aria-label="Hero">
        <div className="cinematic-sticky">
          <Hero subscribe={subscribe} />
        </div>
      </section>

      {/* Main content sections */}
      <div className="bg-group-b">
        <ShopByCategorySection />
        <NewArrivalsSection />
        <DiscoverProductsSection />
        <WhyShopSection />
        <FAQ />
        <ContactSection onOpenContact={() => setContactOpen(true)} />
      </div>

      {/* Footer outside the main content wrapper */}
      <Footer
        contactOpen={contactOpen}
        onCloseContact={() => setContactOpen(false)}
      />
      <BackToTop subscribe={subscribe} />
    </div>
  );
}

export function LandingPage() {
  return (
    <LandingThemeProvider>
      <LandingPageContent />
    </LandingThemeProvider>
  );
}
export default LandingPage;


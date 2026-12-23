import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { fetchPublicLandingBanners } from '@/api/banners.js';
import HERO_SLIDES from '@/data/landing/heroSlides.js';
import { gsap, useGSAP } from '@/lib/motion/gsap-setup.js';
import { MOTION_DURATIONS, MOTION_EASINGS } from '@/lib/motion/motion-config.js';

export function sanitizeBannerTargetUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  // eslint-disable-next-line no-control-regex
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed) || trimmed.includes('\\')) {
    return null;
  }
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//') ? { kind: 'internal', href: trimmed } : null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return { kind: 'external', href: parsed.toString() };
    }
  } catch {
    return null;
  }
  return null;
}

const MAX_IMAGE_RETRIES = 1;
const IMAGE_RETRY_COOLDOWN_MS = 30_000;

export default function HeroProductSlider({ onViewProduct }) {
  const containerRef = useRef(null);
  const navigate = useNavigate();

  const [activeKey, setActiveKey] = useState(null);
  const [transitionState, setTransitionState] = useState({
    fromKey: null,
    direction: 'next',
    seq: 0,
  });
  const [lastIndex, setLastIndex] = useState(0);
  const [manualPaused, setManualPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [failedImages, setFailedImages] = useState({});
  const [retryTick, setRetryTick] = useState(0);
  const [isPageHidden, setIsPageHidden] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  // Touch swipe tracking (never interferes with vertical scrolling)
  const touchStartRef = useRef(null);
  const justSwipedRef = useRef(false);

  const bannersQuery = useQuery({
    queryKey: ['banners', 'landing'],
    queryFn: fetchPublicLandingBanners,
    staleTime: 15_000,
    refetchInterval: () => (typeof document !== 'undefined' && document.hidden ? false : 30_000),
    refetchOnWindowFocus: true,
    retry: 1,
  });

  // Periodically clear single-attempt retry cooldowns for transient network blips
  useEffect(() => {
    const entries = Object.values(failedImages);
    if (entries.length === 0) return undefined;
    const hasRetryable = entries.some((entry) => entry.count <= MAX_IMAGE_RETRIES);
    if (!hasRetryable) return undefined;
    const timer = window.setTimeout(() => {
      setRetryTick((t) => t + 1);
    }, IMAGE_RETRY_COOLDOWN_MS);
    return () => window.clearTimeout(timer);
  }, [failedImages]);

  const slides = useMemo(() => {
    const now = Date.now();
    const dynamicItems = !bannersQuery.isError ? bannersQuery.data?.items || [] : [];
    const usableDynamic = dynamicItems.slice(0, 10).filter((b) => {
      if (!b?.imageUrl) return false;
      const failKey = `${b.id}:${b.version || ''}`;
      const record = failedImages[failKey];
      if (!record) return true;
      if (record.count > MAX_IMAGE_RETRIES) return false;
      return now >= record.nextRetryAt;
    });

    if (usableDynamic.length > 0) {
      return usableDynamic.map((b) => ({
        identity: `banner-${b.id}`,
        renderKey: `banner-${b.id}-v${b.version || '1'}`,
        failKey: `${b.id}:${b.version || ''}`,
        image: b.imageUrl,
        alt: b.altText || b.title || 'Green Hour Energy advertisement banner',
        width: b.width || 2880,
        height: b.height || 900,
        target: sanitizeBannerTargetUrl(b.targetUrl),
        isDynamic: true,
      }));
    }

    return HERO_SLIDES.map((s) => ({
      identity: `static-${s.image}`,
      renderKey: `static-${s.image}`,
      failKey: null,
      image: s.image,
      alt: s.alt,
      width: s.width,
      height: s.height,
      target: { kind: 'fallback', sectionId: 'products' },
      isDynamic: false,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bannersQuery.isError, bannersQuery.data, failedImages, retryTick]);

  const slideCount = slides.length;
  const isSingleSlide = slideCount <= 1;

  const safeActiveIndex = useMemo(() => {
    if (slideCount === 0) return 0;
    if (activeKey) {
      const found = slides.findIndex((s) => s.identity === activeKey);
      if (found !== -1) return found;
    }
    return Math.min(lastIndex, slideCount - 1);
  }, [slides, slideCount, activeKey, lastIndex]);

  const activeSlide = slides[safeActiveIndex] || null;
  const activeIdentity = activeSlide?.identity || null;

  useEffect(() => {
    if (activeIdentity && activeIdentity !== activeKey) {
      setActiveKey(activeIdentity);
      setLastIndex(safeActiveIndex);
    }
  }, [activeIdentity, activeKey, safeActiveIndex]);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const onVisibility = () => setIsPageHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const isPaused = manualPaused || isHovered || isFocused || isPageHidden || reducedMotion || isSingleSlide;

  useEffect(() => {
    if (!transitionState.fromKey) return undefined;
    const timer = window.setTimeout(() => {
      setTransitionState((prev) => ({ ...prev, fromKey: null }));
    }, 580);
    return () => window.clearTimeout(timer);
  }, [transitionState.seq, transitionState.fromKey]);

  const goToSlide = useCallback(
    (targetIdx, dirOverride) => {
      if (slideCount <= 1) return;
      const normalized = ((targetIdx % slideCount) + slideCount) % slideCount;
      const nextSlide = slides[normalized];
      if (!nextSlide || nextSlide.identity === activeIdentity) return;
      const direction = dirOverride || (targetIdx > safeActiveIndex ? 'next' : 'prev');
      setTransitionState((prev) => ({
        fromKey: activeIdentity,
        direction,
        seq: prev.seq + 1,
      }));
      setActiveKey(nextSlide.identity);
      setLastIndex(normalized);
    },
    [slideCount, slides, activeIdentity, safeActiveIndex]
  );

  useEffect(() => {
    if (isPaused) return undefined;
    const interval = window.setInterval(() => {
      const nextIdx = (safeActiveIndex + 1) % slideCount;
      const nextSlide = slides[nextIdx];
      if (!nextSlide) return;
      setTransitionState((prev) => ({
        fromKey: activeIdentity,
        direction: 'next',
        seq: prev.seq + 1,
      }));
      setActiveKey(nextSlide.identity);
      setLastIndex(nextIdx);
    }, 3500);
    return () => window.clearInterval(interval);
  }, [isPaused, safeActiveIndex, slideCount, slides, activeIdentity]);

  // Direction-aware GSAP horizontal side-scrolling transition
  useGSAP(
    () => {
      if (reducedMotion || !transitionState.fromKey || !containerRef.current) return;
      const enterEl = containerRef.current.querySelector('.hero-slide--enter');
      const exitEl = containerRef.current.querySelector('.hero-slide--exit');
      const enterStart = transitionState.direction === 'prev' ? -100 : 100;
      const exitEnd = transitionState.direction === 'prev' ? 100 : -100;

      if (enterEl) {
        gsap.killTweensOf(enterEl);
        gsap.fromTo(
          enterEl,
          { xPercent: enterStart, opacity: 0.85 },
          {
            xPercent: 0,
            opacity: 1,
            duration: MOTION_DURATIONS.signature,
            ease: MOTION_EASINGS.entrance,
            clearProps: 'transform,opacity',
          }
        );
      }
      if (exitEl) {
        gsap.killTweensOf(exitEl);
        gsap.fromTo(
          exitEl,
          { xPercent: 0, opacity: 1 },
          {
            xPercent: exitEnd,
            opacity: 0,
            duration: MOTION_DURATIONS.signature,
            ease: MOTION_EASINGS.entrance,
            clearProps: 'transform,opacity',
          }
        );
      }
    },
    { scope: containerRef, dependencies: [transitionState.seq, reducedMotion] }
  );

  const handleBlurCapture = (e) => {
    if (containerRef.current && !containerRef.current.contains(e.relatedTarget)) {
      setIsFocused(false);
    }
  };

  const handleImageError = (failKey) => {
    if (!failKey) return;
    setFailedImages((prev) => {
      const existing = prev[failKey] || { count: 0, nextRetryAt: 0 };
      const nextCount = existing.count + 1;
      return {
        ...prev,
        [failKey]: {
          count: nextCount,
          nextRetryAt: Date.now() + IMAGE_RETRY_COOLDOWN_MS,
        },
      };
    });
  };

  const handleTouchStart = (e) => {
    if (isSingleSlide || e.touches.length !== 1) return;
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e) => {
    if (isSingleSlide || !touchStartRef.current || e.changedTouches.length === 0) return;
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      justSwipedRef.current = true;
      window.setTimeout(() => {
        justSwipedRef.current = false;
      }, 260);
      if (dx < 0) {
        goToSlide(safeActiveIndex + 1, 'next');
      } else {
        goToSlide(safeActiveIndex - 1, 'prev');
      }
    }
  };

  const guardSwipeClick = (e) => {
    if (justSwipedRef.current) {
      e.preventDefault();
      e.stopPropagation();
      return true;
    }
    return false;
  };

  const nextPreloadIndex = slideCount > 1 ? (safeActiveIndex + 1) % slideCount : -1;

  return (
    <div
      ref={containerRef}
      className="hero-product-card glossy-card glass"
      role="region"
      aria-roledescription={isSingleSlide ? undefined : 'carousel'}
      aria-label="Featured renewable energy advertisements"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setIsFocused(true)}
      onBlurCapture={handleBlurCapture}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className="hero-slider__viewport hero-slider__media"
        aria-live={isPaused ? 'polite' : 'off'}
      >
        {slides.map((slide, idx) => {
          const isActive = idx === safeActiveIndex;
          const isExiting =
            !isSingleSlide &&
            transitionState.fromKey === slide.identity &&
            slide.identity !== activeIdentity;
          const slideState = isActive
            ? transitionState.fromKey && !isSingleSlide
              ? 'hero-slide--enter'
              : 'hero-slide--active'
            : isExiting
              ? 'hero-slide--exit'
              : 'hero-slide--idle';

          const shouldEagerLoad = idx === 0 || isActive || idx === nextPreloadIndex;

          const imgElement = (
            <img
              src={slide.image}
              alt={slide.alt}
              className={`hero-slide__img${slide.isDynamic ? ' hero-slide__img--dynamic' : ''}`}
              width={slide.width}
              height={slide.height}
              loading={shouldEagerLoad ? 'eager' : 'lazy'}
              fetchPriority={idx === 0 || isActive ? 'high' : 'auto'}
              decoding="async"
              onError={() => handleImageError(slide.failKey)}
            />
          );

          let content;
          if (slide.target?.kind === 'external') {
            content = (
              <a
                href={slide.target.href}
                target="_blank"
                rel="noopener noreferrer"
                className="hero-slide__trigger"
                aria-label={slide.alt}
                tabIndex={isActive ? 0 : -1}
                onClick={(e) => guardSwipeClick(e)}
              >
                {imgElement}
              </a>
            );
          } else if (slide.target?.kind === 'internal') {
            content = (
              <button
                type="button"
                className="hero-slide__trigger"
                aria-label={slide.alt}
                tabIndex={isActive ? 0 : -1}
                onClick={(e) => {
                  if (!guardSwipeClick(e)) navigate(slide.target.href);
                }}
              >
                {imgElement}
              </button>
            );
          } else if (slide.target?.kind === 'fallback') {
            content = (
              <button
                type="button"
                className="hero-slide__trigger"
                aria-label={`View ${slide.alt}`}
                tabIndex={isActive ? 0 : -1}
                onClick={(e) => {
                  if (!guardSwipeClick(e)) onViewProduct?.(slide.target.sectionId);
                }}
              >
                {imgElement}
              </button>
            );
          } else {
            content = <div className="hero-slide__trigger hero-slide__trigger--static">{imgElement}</div>;
          }

          return (
            <div
              key={slide.renderKey}
              className={`hero-slide ${slideState}`}
              role={isSingleSlide ? undefined : 'group'}
              aria-roledescription={isSingleSlide ? undefined : 'slide'}
              aria-label={isSingleSlide ? slide.alt : `${idx + 1} of ${slideCount}: ${slide.alt}`}
              aria-hidden={!isActive}
            >
              {content}
            </div>
          );
        })}

        {!isSingleSlide && (
          <>
            <button
              type="button"
              className="hero-slider__pause-btn"
              aria-label={manualPaused ? 'Resume slideshow' : 'Pause slideshow'}
              aria-pressed={manualPaused}
              onClick={() => setManualPaused((p) => !p)}
            >
              {manualPaused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
              <span className="sr-only">{manualPaused ? 'Resume' : 'Pause'}</span>
            </button>
            <button
              type="button"
              className="hero-slider__nav-btn hero-slider__nav-btn--prev"
              aria-label="Previous slide"
              onClick={() => goToSlide(safeActiveIndex - 1, 'prev')}
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="hero-slider__nav-btn hero-slider__nav-btn--next"
              aria-label="Next slide"
              onClick={() => goToSlide(safeActiveIndex + 1, 'next')}
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
            <div className="hero-slider__dots" role="tablist" aria-label="Select banner slide">
              {slides.map((slide, idx) => (
                <button
                  key={`${slide.renderKey}-dot`}
                  type="button"
                  role="tab"
                  aria-selected={idx === safeActiveIndex}
                  aria-label={`Go to slide ${idx + 1}`}
                  className={`hero-slider__dot${idx === safeActiveIndex ? ' is-active' : ''}`}
                  onClick={() => goToSlide(idx, idx > safeActiveIndex ? 'next' : 'prev')}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

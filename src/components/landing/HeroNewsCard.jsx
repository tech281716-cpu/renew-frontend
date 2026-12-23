import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Pause, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  fetchNewsTicker,
  formatRelativeTime,
  getPublicArticlePath,
  publicContentKeys,
} from '@/api/publicContent.js';

const NEWS_SCROLL_SPEED = 24;

function formatToday() {
  return new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function NewsSectionItems({ items, variant, duplicate = false }) {
  if (!items.length) return null;
  const label = variant === 'trending' ? 'TRENDING NEWS' : 'LATEST NEWS';

  return (
    <div className={`hero-news__group hero-news__group--${variant}`}>
      <span
        className={`hero-news__section-badge hero-news__section-badge--${variant}`}
      >
        {label}
      </span>
      <ul
        className="hero-news__list"
        aria-live={duplicate ? undefined : 'off'}
      >
        {items.map((item) => {
          const href = getPublicArticlePath(item);
          const sourceOrAuthor =
            item.category?.name || item.authorDisplayName || 'Green Hour Energy';
          const relative = formatRelativeTime(item.publishedAt);

          return (
            <li
              key={`${duplicate ? 'dup-' : ''}${variant}-${item.id}`}
              className="hero-news__item"
            >
              <h3 className="hero-news__headline">
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hero-news__link"
                  tabIndex={duplicate ? -1 : undefined}
                >
                  {item.headline || item.title}
                  <ArrowUpRight
                    size={13}
                    className="hero-news__link-icon"
                    aria-hidden="true"
                  />
                </a>
              </h3>
              <p className="hero-news__meta">
                {sourceOrAuthor}
                {relative ? ` · ${relative}` : ''}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function HeroNewsCard() {
  const todayLabel = formatToday();
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const primaryGroupRef = useRef(null);
  const [tickerDuration, setTickerDuration] = useState(null);
  const [shouldAnimate, setShouldAnimate] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [isTouched, setIsTouched] = useState(false);
  const [isManuallyPaused, setIsManuallyPaused] = useState(false);

  const tickerQuery = useQuery({
    queryKey: publicContentKeys.ticker(),
    queryFn: () => fetchNewsTicker({ latestLimit: 10, trendingLimit: 5 }),
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
    staleTime: 15_000,
  });

  const trending = useMemo(() => tickerQuery.data?.trending || [], [tickerQuery.data]);
  const latest = useMemo(() => {
    const trendingIds = new Set(trending.map((t) => t.id));
    return (tickerQuery.data?.latest || []).filter((item) => !trendingIds.has(item.id));
  }, [tickerQuery.data, trending]);

  const hasAnyNews = trending.length > 0 || latest.length > 0;

  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    const primary = primaryGroupRef.current;

    const isMobile = typeof window !== 'undefined' && window.innerWidth < 1024;
    const canAnimateCss =
      typeof window !== 'undefined' &&
      Boolean(window.CSS) &&
      typeof window.CSS.supports === 'function' &&
      window.CSS.supports('animation-name', 'heroNewsTicker');

    let frame = 0;
    const measureTicker = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        if (!viewport || !track || !primary || !hasAnyNews || isMobile || !canAnimateCss) {
          setShouldAnimate(false);
          setTickerDuration(null);
          return;
        }
        const viewportHeight = viewport.clientHeight;
        const contentHeight = primary.getBoundingClientRect().height;
        const overflows = contentHeight > viewportHeight + 16;
        setShouldAnimate(overflows);
        if (overflows) {
          track.style.setProperty('--hero-news-list-min-height', `${viewportHeight}px`);
          setTickerDuration(contentHeight / NEWS_SCROLL_SPEED);
        } else {
          setTickerDuration(null);
        }
      });
    };

    measureTicker();
    const resizeObserver =
      !viewport || !primary || !hasAnyNews || isMobile || !canAnimateCss || typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(measureTicker);

    if (resizeObserver) {
      resizeObserver.observe(viewport);
      resizeObserver.observe(primary);
    } else if (!isMobile && canAnimateCss) {
      window.addEventListener('resize', measureTicker);
    }

    return () => {
      window.cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', measureTicker);
    };
  }, [hasAnyNews, latest, trending]);

  const handleBlurCapture = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setHasFocus(false);
    }
  };

  const tickerReady = shouldAnimate && tickerDuration !== null;
  const isPaused = isHovered || hasFocus || isTouched || isManuallyPaused;

  return (
    <section
      className="hero-news-card glossy-card glass"
      aria-label="Today's top news"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setHasFocus(true)}
      onBlurCapture={handleBlurCapture}
      onTouchStart={() => setIsTouched(true)}
      onTouchEnd={() => setIsTouched(false)}
    >
      <header className="hero-news__header">
        <div>
          <h2 className="hero-news__title">Today&apos;s Top News</h2>
          <p className="hero-news__date">{todayLabel}</p>
        </div>
        {tickerReady && (
          <button
            type="button"
            className="hero-news__pause-btn"
            onClick={() => setIsManuallyPaused((p) => !p)}
            aria-label={isManuallyPaused ? 'Resume news scroll' : 'Pause news scroll'}
          >
            {isManuallyPaused ? <Play size={11} aria-hidden="true" /> : <Pause size={11} aria-hidden="true" />}
          </button>
        )}
      </header>

      <div
        className={`hero-news__viewport${tickerReady ? ' hero-news__viewport--animated' : ''}`}
        ref={viewportRef}
      >
        {tickerQuery.isLoading && (
          <p className="hero-news__state" role="status">Loading latest energy news…</p>
        )}

        {tickerQuery.isError && (
          <div className="hero-news__state" role="alert">
            <p>Unable to load news updates right now.</p>
          </div>
        )}

        {!tickerQuery.isLoading && !tickerQuery.isError && !hasAnyNews && (
          <div className="hero-news__state">
            <p>No published news updates yet. Check back soon for solar policy, market, and clean energy stories.</p>
          </div>
        )}

        {hasAnyNews && (
          <div
            ref={trackRef}
            className={`hero-news__track${tickerReady ? ' hero-news__track--animated' : ''}${tickerReady && isPaused ? ' hero-news__track--paused' : ''}`}
            style={tickerReady ? { '--hero-news-duration': `${tickerDuration}s` } : undefined}
          >
            <div ref={primaryGroupRef}>
              <NewsSectionItems items={trending} variant="trending" />
              <NewsSectionItems items={latest} variant="latest" />
            </div>

            {tickerReady && (
              <div className="hero-news__list--duplicate" aria-hidden="true">
                <NewsSectionItems items={trending} variant="trending" duplicate />
                <NewsSectionItems items={latest} variant="latest" duplicate />
              </div>
            )}
          </div>
        )}
      </div>

      <footer className="hero-news__footer">
        <Link to="/news" className="hero-news__view-all">
          View All News →
        </Link>
      </footer>
    </section>
  );
}

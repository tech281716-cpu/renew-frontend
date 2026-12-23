import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FadeIn } from './ScrollAnimations.jsx';
import TRENDING_PRODUCTS from '@/data/landing/trendingProducts.js';
import '@/styles/landing/TrendingProducts.css';

const VISIBLE_COUNT = 10;
const PRODUCTS_SPEED = 40;
const visibleProducts = TRENDING_PRODUCTS.slice(0, VISIBLE_COUNT);

function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const PRODUCT_ICONS = {
  'solar-panel': (
    <g>
      <circle cx="49" cy="14" r="5" />
      <path d="M49 4v3M49 21v3M39 14h3M56 14h3" />
      <path d="m8 24 40 0-5 25H13L8 24Z" />
      <path d="m18 24 3 25M28 24l1 25M38 24l-1 25M10 36h36M13 44h34" />
      <path d="M29 49v7M21 57h17" />
    </g>
  ),
  'hybrid-inverter': (
    <g>
      <rect x="14" y="8" width="36" height="48" rx="5" />
      <path d="M22 18h20v12H22zM26 39h12M32 35v8" />
      <path d="m35 18-7 12h7l-5 9" />
      <circle cx="43" cy="43" r="2" />
    </g>
  ),
  'lithium-battery': (
    <g>
      <path d="M21 14V8h22v6M15 14h34v42H15z" />
      <path d="M22 24h20v22H22zM29 29l-4 7h5l-2 6 8-10h-5l2-3" />
      <path d="M25 51h14" />
    </g>
  ),
  'small-wind-turbine': (
    <g>
      <path d="M32 26v31M24 57h16" />
      <circle cx="32" cy="23" r="3" />
      <path d="m30 20-5-14 7 11M35 24l15-3-13 7M30 25 19 36l10-7" />
    </g>
  ),
  'solar-street-light': (
    <g>
      <path d="M20 17h27l-3 10H17zM30 27v30M24 57h13" />
      <path d="M31 34h17l5 4H31M49 38v8" />
      <path d="m18 13 3-5M31 12V6M44 13l4-5" />
    </g>
  ),
  'solar-water-heater': (
    <g>
      <circle cx="18" cy="18" r="7" />
      <path d="M18 5v3M18 28v3M5 18h3M28 18h3" />
      <rect x="31" y="13" width="19" height="42" rx="8" />
      <path d="M36 21h9M36 29h9M36 37h9M31 47H17V34" />
      <path d="m13 38 4-5 4 5" />
    </g>
  ),
  'charge-controller': (
    <g>
      <rect x="13" y="9" width="38" height="47" rx="5" />
      <rect x="20" y="16" width="24" height="13" rx="2" />
      <path d="m32 18-4 6h5l-2 4M23 39h18M23 46h8" />
      <circle cx="39" cy="46" r="2" />
    </g>
  ),
  'water-pump': (
    <g>
      <path d="M10 40h12l5-9h13l6 9h8v12H10z" />
      <path d="M27 31v-9h15v9M34 22v-8h14" />
      <path d="M49 14v-5M55 14v-5M52 22v-5" />
      <path d="M17 46h6M34 46h7" />
    </g>
  ),
  'rooftop-solar-kit': (
    <g>
      <path d="m7 31 25-21 25 21M13 27v29h38V27" />
      <path d="m19 27 3-13h20l3 13zM24 14l-2 13M31 14v13M38 14l2 13M19 21h27" />
      <path d="M28 56V41h9v15" />
    </g>
  ),
  'garden-light': (
    <g>
      <path d="M31 28v29M24 57h14" />
      <path d="M22 11h20l-3 15H25zM25 17h14M31 11v15M22 30h20" />
      <path d="M11 47c6-1 9-5 10-11-6 1-10 5-10 11ZM53 47c-6-1-9-5-10-11 6 1 10 5 10 11Z" />
    </g>
  ),
  'flood-light': (
    <g>
      <path d="m16 15 34 8-4 18-34-8zM27 38l-4 17M39 41l6 17M21 52h-5M45 56h6" />
      <path d="m13 10-5-4M29 9V4M48 13l5-4M54 31h6M11 40l-6 2" />
      <path d="m21 20 24 6M19 27l24 6" />
    </g>
  ),
  'mounting-structure': (
    <g>
      <path d="m9 20 42-8 5 21-42 8zM14 41l-4 16M50 34l5 23M16 49h35" />
      <path d="m22 18 4 21M34 16l4 21M46 14l4 21M12 30l42-8" />
    </g>
  ),
  'energy-meter': (
    <g>
      <rect x="13" y="7" width="38" height="50" rx="5" />
      <rect x="20" y="14" width="24" height="14" rx="2" />
      <path d="M23 24h4M30 24h4M37 24h4M22 45v-7M29 45V33M36 45v-9M43 45V30" />
      <path d="M23 51h18" />
    </g>
  ),
  'ev-charger': (
    <g>
      <rect x="12" y="8" width="29" height="48" rx="5" />
      <rect x="19" y="14" width="15" height="13" rx="2" />
      <path d="m28 16-5 7h5l-3 4M41 19h6l6 7v17h-7" />
      <path d="M17 47h19M48 43v6M46 49h4" />
    </g>
  ),
  'cable-connectors': (
    <g>
      <path d="M12 42c0-15 10-24 23-24h8M12 42c0 7 5 12 12 12h17" />
      <rect x="42" y="12" width="10" height="13" rx="2" />
      <rect x="41" y="48" width="11" height="9" rx="2" />
      <path d="M47 8v4M51 8v4M45 57v4M49 57v4M19 42h7" />
    </g>
  ),
  'power-bank': (
    <g>
      <rect x="13" y="14" width="38" height="39" rx="6" />
      <path d="M26 14V9h12v5M24 43h16M32 34v18" />
      <path d="m35 22-8 11h7l-4 9 10-13h-7l2-7Z" />
    </g>
  ),
  'vertical-wind-turbine': (
    <g>
      <path d="M32 18v39M23 57h18" />
      <path d="M32 18c-12 0-17-7-17-12 9 0 15 4 17 12ZM32 18c6-10 15-10 19-7-4 8-10 11-19 7ZM32 18c6 10 3 18-1 21-6-7-7-14 1-21Z" />
      <circle cx="32" cy="18" r="3" />
    </g>
  ),
  'biogas-plant': (
    <g>
      <path d="M13 31c0-12 8-20 19-20s19 8 19 20v24H13z" />
      <path d="M13 31h38M22 31v24M42 31v24M32 11V5h13v9M45 8h7v13" />
      <path d="M20 42h24M25 48h14" />
    </g>
  ),
};

function ProductIcon({ name }) {
  return (
    <svg
      className="trending-product-icon-svg"
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PRODUCT_ICONS[name]}
    </svg>
  );
}

function ProductVisual({ image, icon, name }) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <span className={`trending-product-visual${imageFailed ? ' trending-product-visual--icon' : ' trending-product-visual--photo'}`}>
      {imageFailed ? (
        <ProductIcon name={icon} />
      ) : (
        <img
          src={image}
          alt={name}
          className="trending-product-image"
          loading="lazy"
          decoding="async"
          width="104"
          height="104"
          onError={() => setImageFailed(true)}
        />
      )}
    </span>
  );
}

function ProductCards({ products, duplicate = false }) {
  return products.map((product) => (
    <a
      key={`${duplicate ? 'duplicate-' : ''}${product.name}`}
      href={product.url || '#contact'}
      aria-label={`View ${product.name}`}
      tabIndex={duplicate ? -1 : undefined}
      className="trending-product-card trending-product-reveal glass"
    >
      <ProductVisual image={product.image} icon={product.icon} name={product.name} />
      <h3 className="trending-product-name">{product.name}</h3>
      <span className="trending-product-explore" aria-hidden="true">Explore →</span>
    </a>
  ));
}

export default function TrendingProducts() {
  const rowRef = useRef(null);
  const copyRef = useRef(null);
  const touchTimerRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion);
  const [copyWidth, setCopyWidth] = useState(0);
  const [manuallyPaused, setManuallyPaused] = useState(false);
  const [touchPaused, setTouchPaused] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const duration = copyWidth / PRODUCTS_SPEED;

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event) => setReducedMotion(event.matches);
    mediaQuery.addEventListener('change', handleChange);

    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  useLayoutEffect(() => {
    if (reducedMotion || !copyRef.current) {
      return undefined;
    }

    const copy = copyRef.current;
    const measure = () => setCopyWidth(copy.getBoundingClientRect().width);
    const frame = window.requestAnimationFrame(measure);

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => {
        window.cancelAnimationFrame(frame);
        window.removeEventListener('resize', measure);
      };
    }

    const observer = new ResizeObserver(measure);
    observer.observe(copy);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [reducedMotion]);

  useEffect(() => () => window.clearTimeout(touchTimerRef.current), []);

  const handleTouchStart = (event) => {
    if (event.pointerType !== 'touch') return;
    window.clearTimeout(touchTimerRef.current);
    setTouchPaused(true);
  };

  const handleTouchEnd = (event) => {
    if (event.pointerType !== 'touch') return;
    window.clearTimeout(touchTimerRef.current);
    touchTimerRef.current = window.setTimeout(() => setTouchPaused(false), 2000);
  };

  const handleFocus = (event) => {
    const card = event.target.closest('.trending-product-card');
    if (!card || !event.currentTarget.contains(card)) return;
    setFocusWithin(true);
    window.requestAnimationFrame(() => {
      const row = rowRef.current;
      if (!row || !row.contains(card)) return;
      const cardRect = card.getBoundingClientRect();
      const rowRect = row.getBoundingClientRect();
      if (cardRect.left < rowRect.left) row.scrollLeft += cardRect.left - rowRect.left;
      else if (cardRect.right > rowRect.right) row.scrollLeft += cardRect.right - rowRect.right;
    });
  };

  const handleBlur = (event) => {
    if (event.currentTarget.contains(event.relatedTarget)) return;
    setFocusWithin(false);
    rowRef.current?.scrollTo?.({ left: 0 });
  };

  const isAnimated = !reducedMotion && copyWidth > 0;
  const rowClassName = [
    'trending-products-row',
    isAnimated && 'trending-products-row--animated',
    focusWithin && 'trending-products-row--focus',
    (manuallyPaused || touchPaused) && 'trending-products-row--paused',
  ].filter(Boolean).join(' ');

  return (
    <section
      id="products"
      className="trending-products-section"
      aria-labelledby="trending-products-title"
    >
      <div className="container">
        <FadeIn className="trending-products-header">
          <h2 id="trending-products-title" className="trending-products-title">
            Trending Renewable Products
          </h2>
        </FadeIn>

        <div
          className={rowClassName}
          onPointerDown={handleTouchStart}
          onPointerUp={handleTouchEnd}
          onPointerCancel={handleTouchEnd}
          onFocusCapture={handleFocus}
          onBlurCapture={handleBlur}
        >
          <div
            className="trending-products-viewport"
            ref={rowRef}
            style={duration ? { '--products-duration': `${duration}s` } : undefined}
          >
            <div className="trending-products-track">
              <div className="trending-products-copy" ref={copyRef}>
                <ProductCards products={visibleProducts} />
              </div>
              {!reducedMotion && (
                <div className="trending-products-copy" aria-hidden="true">
                  <ProductCards products={visibleProducts} duplicate />
                </div>
              )}
            </div>
          </div>
          {!reducedMotion && (
            <button
              type="button"
              className="trending-products-toggle back-to-top__button"
              aria-label={manuallyPaused ? 'Play products' : 'Pause products'}
              onClick={() => setManuallyPaused((paused) => !paused)}
            >
              {manuallyPaused ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="m8 5 11 7-11 7V5Z" fill="currentColor" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M8 5h3v14H8zM15 5h3v14h-3z" fill="currentColor" />
                </svg>
              )}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

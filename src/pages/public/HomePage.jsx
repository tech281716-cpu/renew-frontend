import { createElement, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Check,
  Layers,
  Plug,
  ShieldCheck,
  ShoppingBag,
  Store,
  Sun,
  Zap,
} from 'lucide-react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { Link, useNavigate } from 'react-router-dom'
import { fetchCatalogProducts } from '@/api/catalog.js'
import { AnimationReveal } from '@/components/shared/AnimationReveal.jsx'
import { CategoryCard } from '@/components/shared/CategoryCard.jsx'
import { CatalogueState } from '@/components/shared/CatalogueState.jsx'
import { SectionHeading } from '@/components/shared/SectionHeading.jsx'
import { SiteFooter } from '@/components/shared/SiteFooter.jsx'
import { SiteHeader } from '@/components/shared/SiteHeader.jsx'
import { ProductCard } from '@/components/shop/ProductCard.jsx'
import { Button } from '@/components/ui/button.jsx'
import { useAuth } from '@/context/AuthContext.jsx'
import { buildBuyerLoginPath } from '@/features/auth/redirectSafety.js'
import batteryImage from '@/assets/category-battery.svg'
import inverterImage from '@/assets/category-inverter.svg'
import accessoriesImage from '@/assets/category-accessories.svg'
import solarImage from '@/assets/category-solar.svg'
import heroImage from '@/assets/solar-horizon-home.svg'
import energyFlow from '@/assets/energy-flow.svg'

const categories = [
  { id: '01', slug: 'solar-panels', title: 'Solar panels', description: 'Capture daylight with high-efficiency PV modules.', image: solarImage, imageAlt: 'Original illustration of a contemporary home with rooftop solar panels' },
  { id: '02', slug: 'inverters', title: 'Inverters', description: 'On-grid, hybrid, and off-grid power conversion.', image: inverterImage, imageAlt: 'Original illustration of a residential solar inverter' },
  { id: '03', slug: 'batteries', title: 'Batteries', description: 'LiFePO4 and tubular storage for reliable backup.', image: batteryImage, imageAlt: 'Original illustration of a home energy storage battery' },
  { id: '04', slug: 'accessories', title: 'Accessories', description: 'DCDB, ACDB, connectors, rails, and telemetry.', image: accessoriesImage, imageAlt: 'Original illustration of solar system monitoring and connection accessories' },
]

const DISCOVERY_TABS = [
  { slug: 'solar-panels', label: 'Solar Panels' },
  { slug: 'batteries', label: 'Energy Storage' },
  { slug: 'inverters', label: 'Inverters' },
  { slug: 'accessories', label: 'Accessories' },
]

const TRUST_PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Admin KYC & Category Approval',
    text: 'Sellers must pass business KYC review and category-level authorization before listing hardware.',
  },
  {
    icon: Store,
    title: 'Multiple Independent Sellers',
    text: 'Compare offerings from distinct sellers in one marketplace. Demo sellers are clearly labelled.',
  },
  {
    icon: Layers,
    title: 'Structured Technical Specs',
    text: 'Every product lists capacity, warranty months, INR pricing, and verified technical parameters.',
  },
  {
    icon: ShoppingBag,
    title: 'Multi-Seller Shopping Cart',
    text: 'Combine panels, inverters, batteries, and accessories across sellers with server-checked totals.',
  },
]

const steps = [
  { icon: Sun, number: '01', title: 'Discover', text: 'Preview featured hardware and categories on the public storefront.' },
  { icon: Check, number: '02', title: 'Sign in & Compare', text: 'Sign in as a customer to open full filters, specs, and stock levels.' },
  { icon: Plug, number: '03', title: 'Build Your Cart', text: 'Add products across independent sellers with live stock and price checks.' },
  { icon: ArrowUpRight, number: '04', title: 'Track Fulfilment', text: 'Review order splits and follow seller fulfilment inside your account.' },
]

function HeroSection({ shopTarget }) {
  const artRef = useRef(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: artRef, offset: ['start end', 'end start'] })
  const imageY = useTransform(scrollYProgress, [0, 1], ['-2%', '5%'])

  return (
    <section className="hero-section" aria-labelledby="hero-title">
      <div className="page-container hero-layout">
        <div className="hero-copy">
          <motion.p className="hero-eyebrow" initial={reduceMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
            <span className="eyebrow-mark"><Sun size={15} /></span> Clean energy marketplace for India
          </motion.p>
          <motion.h1 id="hero-title" initial={reduceMotion ? false : { opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.56, delay: 0.03, ease: [0.22, 1, 0.36, 1] }}>
            Power a better <br /><span>tomorrow.</span>
          </motion.h1>
          <motion.p className="hero-description" initial={reduceMotion ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.08 }}>
            Discover solar panels, inverters, energy storage, and balance-of-system hardware from category-authorized sellers—with transparent INR pricing and technical specs.
          </motion.p>
          <motion.div className="hero-actions" initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.14 }}>
            <Button asChild className="button button-amber">
              <Link {...shopTarget('/products')}>
                Shop Now <ArrowRight size={17} />
              </Link>
            </Button>
            <Link className="button-text-link" to="/subsidies">Explore subsidies <ArrowUpRight size={15} /></Link>
          </motion.div>
          <p className="hero-caption"><span className="caption-rule" /> Demo marketplace · Synthetic sellers & demo products are clearly labelled.</p>
        </div>
        <div className="hero-visual" ref={artRef}>
          <motion.div className="hero-image-motion" style={reduceMotion ? undefined : { y: imageY }} initial={reduceMotion ? false : { opacity: 0, scale: 1.035 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
            <img className="hero-image" src={heroImage} alt="Original architectural illustration of a modern home with rooftop solar at a warm evening horizon" width="1800" height="1220" fetchPriority="high" />
          </motion.div>
          <div className="hero-visual-shade" />
          <div className="hero-image-caption"><span>Solar Horizon</span><span>Energy, in a new light</span></div>
          <a className="hero-scroll-cue" href="#categories" aria-label="Scroll to explore energy solutions"><ArrowDown size={16} /></a>
        </div>
      </div>
    </section>
  )
}

function TechnologySection() {
  return (
    <section className="technology-section" aria-labelledby="technology-title">
      <div className="page-container technology-layout">
        <AnimationReveal className="technology-copy">
          <p className="section-eyebrow section-eyebrow-on-dark">A system that works together</p>
          <h2 id="technology-title">One brighter<br />energy story.</h2>
          <p>Solar panels generate electricity from daylight. An inverter converts that output for compatible household use. A battery can store energy for later, depending on the system design.</p>
          <p className="technology-caveat">Equipment compatibility and system configuration vary. Review product specifications with a qualified professional.</p>
        </AnimationReveal>
        <AnimationReveal className="energy-flow-panel" delay={0.08}>
          <div className="flow-topline"><span>THE ENERGY PATH</span><span>01 — 04</span></div>
          <img src={energyFlow} alt="Diagram showing sunlight moving through a solar panel, inverter, battery and home" width="900" height="360" loading="lazy" />
          <div className="flow-labels"><span>Sunlight</span><span>Solar panel</span><span>Inverter</span><span>Battery</span><span>Home</span></div>
          <div className="flow-battery-label">System design and equipment compatibility vary</div>
        </AnimationReveal>
      </div>
    </section>
  )
}

export function HomePage() {
  const navigate = useNavigate()
  const { isAuthenticated, role } = useAuth()
  const isBuyer = isAuthenticated && role === 'buyer'
  const [activeTab, setActiveTab] = useState('solar-panels')

  const shopTarget = (dest) =>
    isBuyer
      ? { to: dest }
      : { to: buildBuyerLoginPath(dest), state: { from: dest, notice: 'Sign in to continue shopping.' } }

  const productsQuery = useQuery({
    queryKey: ['catalog', 'homepage-featured'],
    queryFn: () => fetchCatalogProducts({ page: 1, pageSize: 30, sort: 'latest' }),
    staleTime: 30_000,
  })
  const allProducts = useMemo(() => productsQuery.data?.items || [], [productsQuery.data])
  const featuredProducts = useMemo(() => allProducts.slice(0, 8), [allProducts])
  const categoryProducts = useMemo(
    () => allProducts.filter((p) => p.categorySlug === activeTab).slice(0, 4),
    [allProducts, activeTab],
  )

  function handleSearch(query) {
    const dest = `/products?q=${encodeURIComponent(query)}`
    if (!isBuyer) {
      navigate(buildBuyerLoginPath(dest), { state: { from: dest, notice: 'Sign in to continue shopping.' } })
    } else {
      navigate(dest)
    }
  }

  return (
    <div className="solar-horizon-page">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <SiteHeader onSearch={handleSearch} />
      <main id="main-content">
        <HeroSection shopTarget={shopTarget} />

        <section className="categories-section section-light" id="categories" aria-labelledby="categories-title">
          <div className="page-container">
            <AnimationReveal className="section-intro-row">
              <SectionHeading id="categories-title" eyebrow="Explore the ecosystem" title="Shop by category." description="Select a hardware category to sign in and browse verified listings." />
              <span className="section-aside">01 <span>/</span> 04</span>
            </AnimationReveal>
            <div className="category-grid">
              {categories.map((category, index) => (
                <AnimationReveal key={category.title} delay={index * 0.06}>
                  <CategoryCard {...category} />
                </AnimationReveal>
              ))}
            </div>
          </div>
        </section>

        <section className="products-section section-light" id="products" aria-labelledby="products-title">
          <div className="page-container">
            <AnimationReveal className="products-heading-row">
              <SectionHeading id="products-title" eyebrow="Featured catalogue" title="Good energy starts with good choices." description="Live renewable energy hardware from our demo marketplace database." />
              <Link className="button button-outline" {...shopTarget('/products')}>
                View all products <ArrowRight size={15} />
              </Link>
            </AnimationReveal>
            {productsQuery.isPending ? (
              <CatalogueState state="loading" title="Loading marketplace products" message="Checking verified renewable energy listings." />
            ) : productsQuery.isError ? (
              <CatalogueState state="error" title="Could not load products" message={productsQuery.error?.message || 'Unable to reach the catalogue right now.'} actionLabel="Retry" onAction={() => productsQuery.refetch()} />
            ) : featuredProducts.length ? (
              <div className="product-grid">
                {featuredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <AnimationReveal>
                <CatalogueState state="empty" title="Product listings are on the way." message="No verified products are published yet. Check back as approved sellers publish listings." actionLabel="Explore marketplace" actionHref="/products" />
              </AnimationReveal>
            )}
          </div>
        </section>

        {allProducts.length > 0 && (
          <section className="discovery-section section-light" aria-labelledby="discovery-title">
            <div className="page-container">
              <div className="discovery-header">
                <SectionHeading id="discovery-title" eyebrow="Category spotlight" title="Browse by system component." description="Switch categories to preview live inventory across panels, storage, inverters, and accessories." />
                <div className="discovery-tabs" role="tablist" aria-label="Category discovery tabs">
                  {DISCOVERY_TABS.map((tab) => (
                    <button
                      key={tab.slug}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === tab.slug}
                      className={`discovery-tab${activeTab === tab.slug ? ' is-active' : ''}`}
                      onClick={() => setActiveTab(tab.slug)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="product-grid" role="tabpanel">
                {categoryProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              <div className="discovery-footer-cta">
                <Link className="button button-navy" {...shopTarget(`/products?category=${activeTab}`)}>
                  View all {DISCOVERY_TABS.find((t) => t.slug === activeTab)?.label} <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          </section>
        )}

        <TechnologySection />

        <section className="trust-section section-light" aria-labelledby="trust-title">
          <div className="page-container">
            <SectionHeading
              id="trust-title"
              eyebrow="Built for transparency"
              title="Marketplace standards."
              description="Clear seller governance and structured product specifications—with demo sellers and demo listings honestly identified."
            />
            <div className="trust-grid">
              {TRUST_PILLARS.map(({ icon, title, text }) => (
                <article className="trust-card" key={title}>
                  <span className="trust-icon">{createElement(icon, { size: 20, 'aria-hidden': 'true' })}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </article>
              ))}
            </div>
            <p className="trust-demo-note">
              <BadgeCheck size={15} aria-hidden="true" />
              <span>Demo release notice: Demo sellers and demo products are synthetic fixtures and have not undergone real-world commercial verification.</span>
            </p>
          </div>
        </section>

        <section className="subsidy-section section-light" id="subsidies" aria-labelledby="subsidy-title">
          <div className="page-container subsidy-layout">
            <AnimationReveal className="subsidy-orbit" aria-hidden="true">
              <div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit-sun"><Sun size={34} strokeWidth={1.3} /></div>
              <span className="orbit-caption orbit-caption-top">National guidance</span><span className="orbit-caption orbit-caption-bottom">Check current requirements</span>
            </AnimationReveal>
            <AnimationReveal className="subsidy-copy" delay={0.08}>
              <p className="section-eyebrow">A clearer starting point</p>
              <h2 id="subsidy-title">Understand the scheme.<br /><span>Then make your plan.</span></h2>
              <p>Indian residential rooftop solar support may be available through government programmes. Eligibility, process and applicable benefits depend on current official requirements and your circumstances.</p>
              <p className="subsidy-disclaimer">Green Hour Energy does not determine eligibility or guarantee approval. Confirm current details directly with the relevant authority before making a purchase decision.</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
                <Link className="button button-navy" to="/subsidies">View active subsidy schemes <ArrowRight size={16} /></Link>
                <a className="button-text-link" href="https://pmsuryaghar.gov.in/" target="_blank" rel="noreferrer">Official PM Surya Ghar portal <ArrowUpRight size={15} /></a>
              </div>
              <span className="external-note">Opens the Government of India portal</span>
            </AnimationReveal>
          </div>
        </section>

        <section className="steps-section section-light" id="how-it-works" aria-labelledby="steps-title">
          <div className="page-container">
            <AnimationReveal className="steps-heading"><SectionHeading id="steps-title" eyebrow="A simpler journey" title="Energy. Made simpler." description="From hardware discovery to multi-seller cart and fulfilment tracking." /></AnimationReveal>
            <div className="steps-grid">
              {steps.map(({ icon, number, title, text }, index) => (
                <AnimationReveal className="step-item" key={number} delay={index * 0.07}>
                  <span className="step-number">{number}</span>
                  <span className="step-icon">{createElement(icon, { size: 20, strokeWidth: 1.65 })}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </AnimationReveal>
              ))}
            </div>
            <p className="journey-preview-note"><span className="preview-dot" /> Demo marketplace preview: test-mode payment gateway verification remains disabled until final launch checks.</p>
          </div>
        </section>

        <section className="seller-section" id="seller" aria-labelledby="seller-title">
          <div className="seller-ornament" aria-hidden="true"><div /><div /><div /></div>
          <div className="page-container seller-layout">
            <AnimationReveal className="seller-copy">
              <p className="section-eyebrow section-eyebrow-on-dark">For the people powering change</p>
              <h2 id="seller-title">Powering businesses.<br /><span>Connecting possibilities.</span></h2>
              <p>Join Green Hour Energy as a verified renewable energy seller with category-level approvals, inventory tracking, and structured product listings.</p>
              <Link className="button button-amber" to="/seller/register">Become a seller <ArrowRight size={16} /></Link>
              <span className="seller-status" id="seller-status">Register your business to begin seller verification.</span>
            </AnimationReveal>
            <AnimationReveal className="seller-mark" delay={0.1} aria-hidden="true"><Zap size={104} strokeWidth={0.7} /><span>BUILT FOR WHAT’S NEXT</span></AnimationReveal>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}

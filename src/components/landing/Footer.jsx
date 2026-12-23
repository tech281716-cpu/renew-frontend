import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FadeIn } from './ScrollAnimations.jsx';
import { getScrollBehavior } from '@/hooks/useScrollProgress.js';
import '@/styles/landing/Footer.css';

export default function Footer({ contactOpen, onCloseContact }) {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const scrollTo = (e, selector) => {
    e.preventDefault();
    const target = document.querySelector(selector);
    target?.scrollIntoView({ behavior: getScrollBehavior(), block: 'start' });
  };

  return (
    <>
      <footer className="site-footer">
        <div className="container">
          <div className="footer-top">
            <FadeIn delay={0}>
              <div>
                <div className="footer-brand">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d="M4 17C8.5 17 11.5 14 13.5 9.5C15.2 5.8 18.2 4 21 4C21 9.5 17.5 14.5 11.5 16.8C9.2 17.7 6.5 18.2 4 17Z"
                      stroke="var(--theme-footer-highlight)"
                      strokeWidth="1.8"
                    />
                  </svg>
                  <span className="footer-brand-copy">
                    <span className="footer-brand-name">Green Hour Energy</span>
                    <span className="footer-brand-sub">Renewable Energy</span>
                  </span>
                </div>
                <p className="footer-desc">Powering the world through clean energy.</p>
                <div className="footer-socials" role="group" aria-label="Social media">
                  <span className="footer-social-btn" role="img" aria-label="LinkedIn">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M16 8C17.59 8 19.12 8.63 20.24 9.76C21.37 10.88 22 12.41 22 14V21H18V14C18 13.47 17.79 12.96 17.41 12.59C17.04 12.21 16.53 12 16 12C15.47 12 14.96 12.21 14.59 12.59C14.21 12.96 14 13.47 14 14V21H10V14C10 12.41 10.63 10.88 11.76 9.76C12.88 8.63 14.41 8 16 8Z"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <rect x="2" y="9" width="4" height="12" stroke="currentColor" strokeWidth="1.8" />
                      <circle cx="4" cy="4" r="2" stroke="currentColor" strokeWidth="1.8" />
                    </svg>
                  </span>
                  <span className="footer-social-btn" role="img" aria-label="Instagram">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.8" />
                      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
                      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
                    </svg>
                  </span>
                  <span className="footer-social-btn" role="img" aria-label="X">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path d="M4 4L20 20M20 4L4 20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    </svg>
                  </span>
                  <span className="footer-social-btn" role="img" aria-label="YouTube">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <rect x="3" y="6" width="18" height="12" rx="3" stroke="currentColor" strokeWidth="1.8" />
                      <path d="m10 9 5 3-5 3V9Z" fill="currentColor" />
                    </svg>
                  </span>
                  <span className="footer-social-btn" role="img" aria-label="Facebook">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M14 8h3V4h-3c-3.3 0-5 2-5 5v2H6v4h3v6h4v-6h3l1-4h-4V9c0-.7.3-1 1-1Z"
                        fill="currentColor"
                      />
                    </svg>
                  </span>
                </div>
              </div>
            </FadeIn>

            <FadeIn delay={0.08}>
              <div>
                <h3 className="footer-col-title">Quick Links</h3>
                <ul className="footer-list">
                  <li>
                    <a href="#top" className="footer-link" onClick={(e) => scrollTo(e, '#top')}>Home</a>
                  </li>
                  <li>
                    <Link to="/products" className="footer-link">Marketplace</Link>
                  </li>
                  <li>
                    <a href="#new-arrivals" className="footer-link" onClick={(e) => scrollTo(e, '#new-arrivals')}>
                      New Arrivals
                    </a>
                  </li>
                  <li>
                    <Link to="/subsidies" className="footer-link">Subsidies</Link>
                  </li>
                  <li>
                    <a href="#faq" className="footer-link" onClick={(e) => scrollTo(e, '#faq')}>FAQ</a>
                  </li>
                  <li>
                    <a href="#contact" className="footer-link" onClick={(e) => scrollTo(e, '#contact')}>Contact</a>
                  </li>
                </ul>
              </div>
            </FadeIn>

            <FadeIn delay={0.16}>
              <div>
                <h3 className="footer-col-title">Categories</h3>
                <ul className="footer-list">
                  {[
                    { label: 'Solar Panels', slug: 'solar-panels' },
                    { label: 'Inverters', slug: 'inverters' },
                    { label: 'Batteries', slug: 'batteries' },
                    { label: 'Accessories', slug: 'accessories' },
                  ].map((cat) => (
                    <li key={cat.slug}>
                      <Link to={`/category/${cat.slug}`} className="footer-link">
                        {cat.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </FadeIn>

            <FadeIn delay={0.24}>
              <div>
                <h3 className="footer-col-title">Contact</h3>
                <ul className="footer-list">
                  <li>
                    <a href="https://greenhourenergy.com/" className="footer-link">
                      greenhourenergy.com
                    </a>
                  </li>
                  <li>
                    <a href="tel:+18005550194" className="footer-link">+1 (800) 555-0194</a>
                  </li>
                  <li>
                    <span className="footer-detail">Mon–Fri · 24/7 Grid Telemetry</span>
                  </li>
                </ul>
              </div>
            </FadeIn>
          </div>

          <FadeIn delay={0.32}>
            <div className="footer-bottom">
              <p className="footer-copy">
                &copy; {new Date().getFullYear()} Green Hour Energy. All rights reserved.
              </p>
            </div>
          </FadeIn>
        </div>
      </footer>

      {contactOpen && (
        <div
          className="contact-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSubmitted(false);
              onCloseContact();
            }
          }}
        >
          <div className="contact-modal glossy-card glossy-card--dark glass">
            <div className="contact-modal__head">
              <h3 id="contact-modal-title" className="contact-modal__title">
                Talk to Our Team
              </h3>
              <button
                type="button"
                className="contact-modal__close"
                aria-label="Close contact dialog"
                onClick={() => {
                  setSubmitted(false);
                  onCloseContact();
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M6 6L18 18M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            {submitted ? (
              <div className="contact-modal__success">
                Thank you for reaching out to Green Hour Energy. Our clean energy team will connect with you
                shortly.
              </div>
            ) : (
              <form className="contact-modal__form" onSubmit={handleSubmit}>
                <input
                  type="text"
                  required
                  placeholder="Your Name"
                  className="contact-modal__input"
                />
                <input
                  type="email"
                  required
                  placeholder="Work Email"
                  className="contact-modal__input"
                />
                <textarea
                  rows="3"
                  required
                  placeholder="Tell us about your clean energy goals..."
                  className="contact-modal__input"
                />
                <button type="submit" className="btn-primary-lime" style={{ justifyContent: 'center' }}>
                  <span>Send Inquiry</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}


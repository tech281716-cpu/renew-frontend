import { useState } from 'react';
import { FadeIn, SlideInLeft, SlideInRight } from './ScrollAnimations.jsx';
import '@/styles/landing/Footer.css';

export default function ContactSection({ onOpenContact }) {
  const [inlineSent, setInlineSent] = useState(false);

  const handleInlineSubmit = (e) => {
    e.preventDefault();
    setInlineSent(true);
  };

  return (
    <section className="final-cta-section" id="contact" data-motion="section">
      <FadeIn as="div" className="container final-cta-inner">
        <span className="final-cta-pill mono-label">Partner With Green Hour Energy</span>
        <h2 className="final-cta-title">Let&apos;s Build a Greener Future Together.</h2>
        <p className="final-cta-text">
          Take the next step towards smarter, cleaner, and more sustainable energy.
        </p>
        <button type="button" className="final-cta-btn" onClick={onOpenContact}>
          <span>Talk to Our Team</span>
          <span className="final-cta-btn__arrow" aria-hidden="true">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
              <path
                d="M5 12H19M19 12L13 6M19 12L13 18"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </button>
      </FadeIn>

      <div className="container contact-inline-wrap">
        <div className="contact-inline-card glossy-card glossy-card--dark glass">
          <SlideInLeft as="div" className="contact-inline-info">
            <span className="mono-label contact-inline-kicker">Contact Us</span>
            <h3 className="contact-inline-heading">Start Your Clean Energy Transition</h3>
            <p className="contact-inline-copy">
              Reach our engineering and project advisory specialists for site evaluations,
              commercial solar/wind feasibility, or grid telemetry integration.
            </p>
            <div className="contact-inline-meta">
              <div className="glass glass--inner">
                <span>Website</span>
                <strong>greenhourenergy.com</strong>
              </div>
              <div className="glass glass--inner">
                <span>Advisory Desk</span>
                <strong>+1 (800) 555-0194</strong>
              </div>
              <div className="glass glass--inner">
                <span>Operations</span>
                <strong>Mon–Fri · 24/7 Grid Telemetry</strong>
              </div>
            </div>
          </SlideInLeft>

          {inlineSent ? (
            <div className="contact-modal__success" role="status">
              Message received. A Green Hour Energy renewable energy specialist will reply within one
              business day.
            </div>
          ) : (
            <SlideInRight as="form" className="contact-inline-form" onSubmit={handleInlineSubmit}>
              <div className="contact-inline-row">
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  className="contact-modal__input"
                />
                <input
                  type="email"
                  required
                  placeholder="Work Email"
                  className="contact-modal__input"
                />
              </div>
              <select className="contact-modal__input contact-inline-select" defaultValue="Solar Energy">
                <option value="Solar Energy">Solar Energy Systems</option>
                <option value="Wind Energy">Wind Energy Solutions</option>
                <option value="Hybrid Microgrid">Hybrid &amp; Smart Monitoring</option>
                <option value="General Inquiry">General Partnership Inquiry</option>
              </select>
              <textarea
                rows="3"
                required
                placeholder="Share your location, target capacity, or timeline..."
                className="contact-modal__input"
              />
              <button type="submit" className="btn-primary-lime" style={{ justifyContent: 'center' }}>
                <span>Send Message</span>
              </button>
            </SlideInRight>
          )}
        </div>
      </div>
    </section>
  );
}


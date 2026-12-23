import { useEffect, useRef, useState } from 'react';
import { FadeIn, SlideInLeft } from './ScrollAnimations.jsx';
import PROJECTS from '@/data/landing/projects.js';
import '@/styles/landing/Sections.css';

const PROJECT_CATEGORIES = ['Solar', 'Wind', 'Hybrid'];
const CATEGORIES = ['All', ...PROJECT_CATEGORIES];

export default function Projects() {
  const [filter, setFilter] = useState('All');
  const [selectedProject, setSelectedProject] = useState(null);
  const detailsCloseRef = useRef(null);

  const visibleCategories = filter === 'All' ? PROJECT_CATEGORIES : [filter];

  useEffect(() => {
    if (!selectedProject) return undefined;

    const previousFocus = document.activeElement;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setSelectedProject(null);
    };

    document.addEventListener('keydown', handleKeyDown);
    const focusFrame = window.requestAnimationFrame(() => detailsCloseRef.current?.focus());

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      window.cancelAnimationFrame(focusFrame);
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [selectedProject]);

  const openProjectDetails = (project) => setSelectedProject(project);

  const handleProjectCardKeyDown = (event, project) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    openProjectDetails(project);
  };

  const handleDetailsDialogKeyDown = (event) => {
    if (event.key !== 'Tab') return;
    event.preventDefault();
    detailsCloseRef.current?.focus();
  };

  return (
    <section id="projects" className="projects-section" data-motion="section">
      <div className="container">
        <div className="projects-top">
          <SlideInLeft delay={0}>
            <div>
              <span className="solutions-kicker mono-label">Our Projects</span>
              <h2 className="projects-title">Clean Energy in Action</h2>
            </div>
          </SlideInLeft>

          <SlideInLeft
            as="div"
            delay={0.12}
            className="projects-filters glass glass--pill"
            role="tablist"
            aria-label="Filter projects by energy type"
          >
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={filter === cat}
                className={`projects-filter-btn ${filter === cat ? 'projects-filter-btn--active' : ''}`}
                onClick={() => setFilter(cat)}
              >
                {cat}
              </button>
            ))}
          </SlideInLeft>
        </div>

        {visibleCategories.map((category) => (
          <div className="projects-category" key={category}>
            <SlideInLeft as="h3" className="projects-category-title">
              {category} Projects
            </SlideInLeft>
            <div className="projects-grid">
              {PROJECTS.filter((project) => project.category === category).map((project, idx) => (
                <FadeIn
                  as="div"
                  key={project.id}
                  delay={Math.min(idx * 0.08, 0.6)}
                  className="project-card glossy-card glossy-card--white glass"
                  role="button"
                  tabIndex={0}
                  aria-label={`View details for ${project.title}`}
                  onClick={() => openProjectDetails(project)}
                  onKeyDown={(event) => handleProjectCardKeyDown(event, project)}
                >
                  <div className="project-card__media">
                    <img
                      src={project.image}
                      alt={project.title}
                      className="project-card__img"
                      width="640"
                      height="360"
                      loading="lazy"
                    />
                    <span className={`project-card__badge project-card__badge--${project.category.toLowerCase()}`}>
                      {project.category}
                    </span>
                  </div>
                  <div className="project-card__body">
                    <span className="project-card__location">{project.location}</span>
                    <h3 className="project-card__title">{project.title}</h3>
                    <div className="project-card__metrics">
                      <strong className="project-card__capacity">{project.capacity}</strong>
                      {project.impact.includes('homes powered') && (
                        <span className="project-card__homes">{project.impact}</span>
                      )}
                    </div>
                    {!project.impact.includes('homes powered') && (
                      <p className="project-card__impact">{project.impact}</p>
                    )}
                    <span className="project-card__action btn-primary-lime" aria-hidden="true">
                      View details
                    </span>
                  </div>
                </FadeIn>
              ))}
            </div>
          </div>
        ))}
      </div>

      {selectedProject && (
        <div
          className="contact-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`project-details-title-${selectedProject.id}`}
          onClick={(event) => {
            if (event.target === event.currentTarget) setSelectedProject(null);
          }}
          onKeyDown={handleDetailsDialogKeyDown}
        >
          <div className="contact-modal project-details-dialog">
            <div className="contact-modal__head">
              <h3
                id={`project-details-title-${selectedProject.id}`}
                className="contact-modal__title"
              >
                {selectedProject.title}
              </h3>
              <button
                ref={detailsCloseRef}
                type="button"
                className="contact-modal__close"
                aria-label="Close project details"
                onClick={() => setSelectedProject(null)}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M6 6L18 18M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            <img
              src={selectedProject.image}
              alt={selectedProject.title}
              className="project-details-dialog__image"
              width="640"
              height="360"
              loading="lazy"
            />
            <p className="project-details-dialog__location">{selectedProject.location}</p>
            <p className="project-details-dialog__category">{selectedProject.category}</p>
            <p className="project-details-dialog__description">{selectedProject.desc}</p>
            <div className="project-details-dialog__metrics">
              <strong>{selectedProject.capacity}</strong>
              <span>{selectedProject.impact}</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}


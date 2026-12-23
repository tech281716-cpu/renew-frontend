export function SectionHeading({ id, eyebrow, title, description, light = false, align = 'left' }) {
  return (
    <div className={`section-heading${light ? ' section-heading-light' : ''} section-heading-${align}`}>
      {eyebrow && <p className="section-eyebrow">{eyebrow}</p>}
      <h2 id={id}>{title}</h2>
      {description && <p className="section-description">{description}</p>}
    </div>
  )
}

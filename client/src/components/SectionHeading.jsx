export default function SectionHeading({ eyebrow, title, copy, light = false, center = false }) {
  return <div className={`section-heading ${light ? 'section-heading--light' : ''} ${center ? 'section-heading--center' : ''}`}>
    <p className="eyebrow"><span /> {eyebrow}</p><h2>{title}</h2>{copy && <p>{copy}</p>}
  </div>;
}

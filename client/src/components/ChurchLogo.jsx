export default function ChurchLogo({ compact = false, light = false }) {
  return (
    <span className={`brand ${light ? 'brand--light' : ''}`}>
      <span className="brand__mark"><img src="/assets/branding/pentecost-logo.jpg" alt="Church of Pentecost logo" /></span>
      {!compact && <span className="brand__text"><strong>Pentecost</strong><small>Feyiase English Assembly</small></span>}
    </span>
  );
}

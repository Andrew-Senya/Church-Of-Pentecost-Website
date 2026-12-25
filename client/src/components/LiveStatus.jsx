export default function LiveStatus({ isLive }) {
  return (
    <span className={`live-status${isLive ? ' live-status--active' : ''}`}>
      <span className={isLive ? 'live-dot' : 'live-status__dot'} aria-hidden="true" />
      {isLive ? 'Live now' : 'Offline'}
    </span>
  );
}

import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <span>© Heritage Route Digital Guide – Explore India</span>
        <span>
          <Link to="/explore">Explore</Link> · <Link to="/routes">Routes</Link> · <Link to="/map">Map</Link> ·{' '}
          <Link to="/login">Login</Link>
        </span>
      </div>
    </footer>
  );
}

import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import ChurchLogo from './ChurchLogo';
import { useAuth } from '../context/AuthContext';

const links = [
  ['Home', '/'], ['About Us', '/about'], ['Sermons', '/sermons'], ['Events', '/events'],
  ['Live Service', '/live'], ['Contact Us', '/contact'],
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const { member } = useAuth();
  const overlay = location.pathname === '/' && !scrolled;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 44);
    onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => { setOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }, [location.pathname]);

  return (
    <header className={`navbar ${overlay ? 'navbar--overlay' : 'navbar--solid'} ${open ? 'navbar--open' : ''}`}>
      <div className="navbar__inner container">
        <Link to="/" className="navbar__brand" aria-label="Feyiase English Assembly home"><ChurchLogo light={overlay && !open} /></Link>
        <nav className="navbar__links" aria-label="Main navigation">
          {links.map(([label, to]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}
          <NavLink to={member ? '/member' : '/login'}>{member ? 'Member Home' : 'Member Login'}</NavLink>
          {member?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <Link to="/give" className="button button--yellow navbar__give">Give Online</Link>
        <button className="navbar__toggle" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'}>
          {open ? <X /> : <Menu />}
        </button>
      </div>
      <div className="navbar__mobile">
        {links.map(([label, to]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}
        <NavLink to={member ? '/member' : '/login'}>{member ? 'Member Home' : 'Member Login'}</NavLink>
        {member?.role === 'admin' && <NavLink to="/admin">Admin Portal</NavLink>}
        <Link to="/give" className="button button--yellow">Give Online</Link>
      </div>
    </header>
  );
}

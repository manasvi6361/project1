import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Landmark, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const links = [
  ['/', 'Home'],
  ['/explore', 'Explore India'],
  ['/routes', 'Heritage Routes'],
  ['/map', 'Interactive Map'],
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const cls = ({ isActive }) => 'nav-link' + (isActive ? ' active' : '');
  const close = () => setOpen(false);

  return (
    <header className="nav">
      <nav className="container nav-inner" aria-label="Main">
        <Link to="/" className="brand" onClick={close}>
          <Landmark size={22} color="var(--gold-500)" />
          Heritage Route
        </Link>
        <button
          className="nav-toggle"
          aria-expanded={open}
          aria-label="Toggle menu"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
        <ul className={'nav-links' + (open ? ' open' : '')}>
          {links.map(([to, l]) => (
            <li key={to}>
              <NavLink to={to} end={to === '/'} className={cls} onClick={close}>
                {l}
              </NavLink>
            </li>
          ))}
          {user?.role === 'admin' && (
            <li>
              <NavLink to="/admin" className={cls} onClick={close}>
                Admin
              </NavLink>
            </li>
          )}
          {user ? (
            <>
              <li>
                <NavLink to="/profile" className={cls} onClick={close}>
                  {user.name.split(' ')[0]}
                </NavLink>
              </li>
              <li>
                <button
                  className="btn btn-ghost"
                  style={{ color: 'var(--gold-100)', padding: '.45rem 1.1rem' }}
                  onClick={() => {
                    logout();
                    close();
                    nav('/');
                  }}
                >
                  Sign out
                </button>
              </li>
            </>
          ) : (
            <>
              <li>
                <NavLink to="/login" className={cls} onClick={close}>
                  Login
                </NavLink>
              </li>
              <li>
                <Link to="/register" className="btn btn-gold" style={{ padding: '.45rem 1.1rem' }} onClick={close}>
                  Register
                </Link>
              </li>
            </>
          )}
        </ul>
      </nav>
    </header>
  );
}

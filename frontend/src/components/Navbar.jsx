import React from 'react';
import { NavLink, Link } from 'react-router-dom';

export default function Navbar() {
  return (
    <nav className="navbar">
      <Link to="/" className="navbar-logo">
        🎙️ MemoryVault Voice
      </Link>
      <div className="navbar-links">
        <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          🏠 <span className="link-text">Home</span>
        </NavLink>
        <NavLink to="/library" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          📚 <span className="link-text">Library</span>
        </NavLink>
        <NavLink to="/settings" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          ⚙️ <span className="link-text">Settings</span>
        </NavLink>
      </div>
    </nav>
  );
}

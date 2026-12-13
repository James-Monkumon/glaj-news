import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Menu, X, Search,
} from 'lucide-react';
import { categories } from '../../utils/categories';

export function Header() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="top">
        <span>News in one place</span>
        <span>
          {new Date().toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric',
          })}
        </span>
      </div>

      <header className="header">
        <Link to="/" className="brand">
          <img src="/image/logo.png" alt="GLAJ News" />
          <span>GLAJ <b>NEWS</b></span>
        </Link>

        <button
          className="mobile-toggle"
          onClick={() => setOpen(!open)}
          aria-label="Toggle navigation"
        >
          {open ? <X /> : <Menu />}
        </button>

        <nav className={open ? 'nav open' : 'nav'}>
          <Link to="/" onClick={() => setOpen(false)}>Home</Link>

          {categories.map((category) => (
            <Link
              key={category}
              to={`/category/${category}`}
              onClick={() => setOpen(false)}
            >
              {category}
            </Link>
          ))}

          <Link to="/videos" onClick={() => setOpen(false)}>
            Videos
          </Link>
        </nav>

        <Link className="search-link" to="/search">
          <Search size={19} />
        </Link>
      </header>
    </>
  );
}

export function Footer() {
  return (
    <footer>
      <div className="footer-inner">
        <div className="footer-brand">
          <img src="/image/logo.png" alt="GLAJ News" />
          <h2>GLAJ NEWS</h2>
          <p>
            News in one place. Stories that matter, from Nigeria
            and around the world.
          </p>
        </div>

        <div>
          <h4>Explore</h4>
          <Link to="/">Home</Link>
          <Link to="/videos">Videos</Link>
          <Link to="/contact">Contact us</Link>
          <Link to="/auth/login">Admin login</Link>
        </div>

        <div>
          <h4>Categories</h4>
          {categories.map((category) => (
            <Link key={category} to={`/category/${category}`}>
              {category}
            </Link>
          ))}
        </div>
      </div>

      <div className="copyright">
        © {new Date().getFullYear()} GLAJ News. All rights reserved.
      </div>
    </footer>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      {children}
      <Footer />
    </>
  );
}

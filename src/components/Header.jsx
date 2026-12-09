import { useEffect, useRef } from 'react';

export default function Header({ count, menuOpen, onOpenCart, onToggleMenu, cartBtnRef }) {
  const headerRef = useRef(null);

  useEffect(() => {
    const onScroll = () =>
      headerRef.current?.classList.toggle('scrolled', window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className="site-header" id="siteHeader" ref={headerRef}>
      <div className="container header-inner">
        <a className="brand" href="#accueil" aria-label="Restofood — retour en haut">
          <span className="brand-mark" aria-hidden="true">
            <svg className="ic"><use href="#i-chef" /></svg>
          </span>
          <span className="brand-name">Resto<em>food</em></span>
        </a>

        <nav className="main-nav" aria-label="Navigation principale">
          <a href="#menu">Le menu</a>
          <a href="#signature">Le coup de cœur</a>
          <a href="#engagements">Nos engagements</a>
          <a href="#avis">Avis</a>
        </nav>

        <div className="header-actions">
          <a className="header-login" href="/admin.html">
            <svg className="ic"><use href="#i-user" /></svg>
            <span>Connexion</span>
          </a>
          <button
            className="icon-btn cart-btn"
            id="cartOpenBtn"
            type="button"
            aria-label="Ouvrir le panier"
            onClick={onOpenCart}
            ref={cartBtnRef}
          >
            <svg className="ic"><use href="#i-bag" /></svg>
            <span className="cart-count" id="cartCount" hidden={count === 0}>{count}</span>
          </button>
          <a href="#menu" className="btn btn-primary header-cta">Commander</a>
          <button
            className="burger-btn"
            id="mobileMenuBtn"
            type="button"
            aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={menuOpen}
            aria-controls="mobileMenu"
            onClick={onToggleMenu}
          >
            <span></span><span></span>
          </button>
        </div>
      </div>
    </header>
  );
}

import { useEffect, useRef } from 'react';

export default function MobileMenu({ open, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    document.body.classList.add('menu-open');
    const first = ref.current?.querySelector('a');
    const t = setTimeout(() => first?.focus({ preventScroll: true }), 260);
    return () => {
      clearTimeout(t);
      document.body.classList.remove('menu-open');
    };
  }, [open]);

  return (
    <div className={`mobile-menu ${open ? 'open' : ''}`} id="mobileMenu" aria-hidden={!open} ref={ref}>
      <nav className="mm-nav" aria-label="Navigation mobile">
        <a href="#menu" onClick={onClose}><span>01</span>Le menu</a>
        <a href="#signature" onClick={onClose}><span>02</span>Le coup de cœur</a>
        <a href="#engagements" onClick={onClose}><span>03</span>Nos engagements</a>
        <a href="#avis" onClick={onClose}><span>04</span>Avis</a>
      </nav>
      <div className="mm-foot">
        <p><svg className="ic"><use href="#i-pin" /></svg>24 rue des Saveurs, Ouaga</p>
        <a href="tel:+22655555555"><svg className="ic"><use href="#i-phone" /></svg>+226 55 55 55 55</a>
        <a className="mm-login" href="/admin.html">
          <span><svg className="ic"><use href="#i-user" /></svg>Connexion équipe</span>
          <svg className="ic"><use href="#i-arrow" /></svg>
        </a>
      </div>
    </div>
  );
}

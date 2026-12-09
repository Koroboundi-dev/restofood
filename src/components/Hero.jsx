import { useEffect, useRef } from 'react';
import { hoverFine, reduceMotion } from '../lib/utils.js';

export default function Hero({ onOpenDish }) {
  const heroRef = useRef(null);
  const artRef = useRef(null);

  useEffect(() => {
    const hero = heroRef.current;
    const art = artRef.current;
    if (!hero || !art || !hoverFine || reduceMotion) return;
    let raf = null;

    const onMove = (e) => {
      if (e.pointerType === 'touch') return;
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = null;
        art.querySelectorAll('.plate').forEach((p) => {
          const depth = parseFloat(p.dataset.depth || '20');
          p.style.transform =
            `translate3d(${(-x * depth).toFixed(1)}px, ${(-y * depth).toFixed(1)}px, 0)`;
        });
      });
    };
    const onLeave = () => {
      art.querySelectorAll('.plate').forEach((p) => {
        p.style.transform = '';
      });
    };

    hero.addEventListener('pointermove', onMove);
    hero.addEventListener('pointerleave', onLeave);
    return () => {
      hero.removeEventListener('pointermove', onMove);
      hero.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  const openFromArt = (e) => {
    const plate = e.target.closest('.plate[data-dish]');
    if (plate) onOpenDish(plate.dataset.dish);
  };

  return (
    <section className="hero" id="accueil" ref={heroRef}>
      <div className="container hero-inner">
        <div className="hero-copy">
          <p className="eyebrow eyebrow-light"><span className="pulse-dot"></span>Livraison en 30 min · Ouaga &amp; environs</p>
          <h1 className="hero-title">Le goût,<br /><em>livré chaud.</em></h1>
          <p className="hero-sub">Smash burgers, pizza au feu de bois, ramen fumant… Une carte généreuse, préparée minute avec des produits frais, et livrée chez vous en 30 minutes.</p>
          <div className="hero-ctas">
            <a className="btn btn-primary btn-lg" href="#menu">Commander maintenant <svg className="ic"><use href="#i-arrow" /></svg></a>
            <a className="btn btn-ghost btn-lg" href="#signature">Le coup de cœur du chef</a>
          </div>
          <div className="hero-proof">
            <div className="avatars" aria-hidden="true">
              <span style={{ background: '#F2C879' }}>C</span>
              <span style={{ background: '#C7D9B8' }}>M</span>
              <span style={{ background: '#F3B7A7' }}>L</span>
            </div>
            <div className="proof-text">
              <div className="proof-stars" aria-hidden="true">
                <svg className="ic ic-fill"><use href="#i-star" /></svg><svg className="ic ic-fill"><use href="#i-star" /></svg><svg className="ic ic-fill"><use href="#i-star" /></svg><svg className="ic ic-fill"><use href="#i-star" /></svg><svg className="ic ic-fill"><use href="#i-star" /></svg>
              </div>
              <p><strong>4,9/5</strong> · 12 000 clients conquis</p>
            </div>
          </div>
        </div>

        <div className="hero-art" id="heroArt" ref={artRef} onClick={openFromArt}>
          <button className="plate plate-main" data-dish="smash" data-depth="26" type="button" aria-label="Voir le Smash Signature">
            <span className="plate-inner"><img src="https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=900&q=75" alt="Double smash burger fondant au cheddar" fetchPriority="high" /></span>
          </button>
          <button className="plate plate-sushi" data-dish="california" data-depth="44" type="button" aria-label="Voir les California Saumon">
            <span className="plate-inner"><img src="https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=600&q=75" alt="Sushi au saumon et avocat" /></span>
          </button>
          <button className="plate plate-pizza" data-dish="margherita" data-depth="36" type="button" aria-label="Voir la Margherita Reine">
            <span className="plate-inner"><img src="https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=600&q=75" alt="Pizza margherita au basilic frais" /></span>
          </button>

          <div className="float-chip chip-1" aria-hidden="true">
            <svg className="ic ic-fill gold"><use href="#i-star" /></svg>
            <span><strong>4,9</strong> · 2 340 avis</span>
          </div>
          <div className="float-chip chip-2" aria-hidden="true">
            <svg className="ic"><use href="#i-clock" /></svg>
            <span><strong>30 min</strong>Livraison chrono</span>
          </div>

          <div className="hero-badge" aria-hidden="true">
            <svg className="ring" viewBox="0 0 140 140">
              <defs><path id="ringPath" d="M70,70 m-51,0 a51,51 0 1,1 102,0 a51,51 0 1,1 -102,0" /></defs>
              <text><textPath href="#ringPath" textLength="318" lengthAdjust="spacing">FRAIS · FAIT MAISON · LIVRÉ CHAUD ·</textPath></text>
            </svg>
            <span className="badge-center"><svg className="ic"><use href="#i-arrow" /></svg></span>
          </div>
        </div>
      </div>
    </section>
  );
}

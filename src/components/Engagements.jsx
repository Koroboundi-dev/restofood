import { useEffect, useRef } from 'react';
import { reduceMotion } from '../lib/utils.js';

const STATS = [
  { count: '12', decimals: 0, suffix: 'k+', label: 'clients conquis' },
  { count: '4.9', decimals: 1, suffix: '/5', label: 'note moyenne' },
  { count: '30', decimals: 0, suffix: ' min', label: 'de livraison' },
  { count: '100', decimals: 0, suffix: '%', label: 'fait maison' },
];

export default function Engagements() {
  const statsRef = useRef(null);
  const numRefs = useRef([]);

  useEffect(() => {
    const setFinal = () => {
      numRefs.current.forEach((el, i) => {
        if (!el) return;
        const v = parseFloat(STATS[i].count);
        const dec = STATS[i].decimals;
        el.textContent = dec
          ? v.toFixed(dec).replace('.', ',')
          : Math.round(v).toLocaleString('fr-FR');
      });
    };

    if (reduceMotion || !('IntersectionObserver' in window)) {
      setFinal();
      return;
    }

    const animateNum = (el, i) => {
      const target = parseFloat(STATS[i].count);
      const dec = STATS[i].decimals;
      const start = performance.now();
      const dur = 1400;
      const tick = (now) => {
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        const val = target * eased;
        el.textContent = dec
          ? val.toFixed(dec).replace('.', ',')
          : Math.round(val).toLocaleString('fr-FR');
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          io.disconnect();
          numRefs.current.forEach((el, i) => el && animateNum(el, i));
        });
      },
      { threshold: 0.35 }
    );
    if (statsRef.current) io.observe(statsRef.current);
    return () => io.disconnect();
  }, []);

  return (
    <section className="engagements" id="engagements">
      <div className="container">
        <header className="section-head" data-reveal>
          <p className="eyebrow">Nos engagements</p>
          <h2>Du bon, du frais, <em>du rapide</em></h2>
          <p className="section-sub">Une cuisine de quartier qui met les petits plats dans les grands, sans jamais sacrifier la vitesse.</p>
        </header>

        <div className="engagement-grid">
          <article className="engagement-card" data-reveal>
            <span className="engagement-num">01</span>
            <span className="engagement-icon"><svg className="ic"><use href="#i-leaf" /></svg></span>
            <h3>Produits frais, jamais surgelés</h3>
            <p>Légumes de saison, viandes françaises et pain brioché maison. Nos producteurs sont à moins de 150 km de Ouaga.</p>
          </article>
          <article className="engagement-card" data-reveal style={{ transitionDelay: '.08s' }}>
            <span className="engagement-num">02</span>
            <span className="engagement-icon"><svg className="ic"><use href="#i-clock" /></svg></span>
            <h3>Chaud, en 30 minutes</h3>
            <p>Nos livreurs partent dès que le plat est prêt, en sacoche isotherme. Chrono tenu, sans exception.</p>
          </article>
          <article className="engagement-card" data-reveal style={{ transitionDelay: '.16s' }}>
            <span className="engagement-num">03</span>
            <span className="engagement-icon"><svg className="ic"><use href="#i-chef" /></svg></span>
            <h3>Fait maison, chaque jour</h3>
            <p>Sauces, bouillons, pains, desserts : tout est préparé sur place par notre brigade, chaque matin.</p>
          </article>
        </div>

        <div className="stats" id="stats" ref={statsRef}>
          {STATS.map((s, i) => (
            <div className="stat" key={i}>
              <strong>
                <span
                  className="stat-num"
                  data-count={s.count}
                  data-decimals={s.decimals || undefined}
                  ref={(el) => (numRefs.current[i] = el)}
                >0</span>
                {s.suffix}
              </strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

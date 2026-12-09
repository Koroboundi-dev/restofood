import { useEffect, useMemo, useRef, useState } from 'react';
import { IMG, SIG_IDS } from '../data/dishes.js';
import { fmt, reduceMotion } from '../lib/utils.js';

export default function Signature({ dishes, onAdd }) {
  const items = useMemo(() => {
    const list = SIG_IDS.map((id) => dishes.find((d) => d.id === id)).filter(Boolean);
    for (const d of dishes) {
      if (list.length >= 4) break;
      if (!list.includes(d)) list.push(d);
    }
    return list.slice(0, 4);
  }, [dishes]);
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [nonce, setNonce] = useState(0);
  const imgRef = useRef(null);
  const firstRef = useRef(true);
  const d = items.length ? items[Math.min(index, items.length - 1)] : null;

  useEffect(() => {
    const img = imgRef.current;
    if (!img || !d) return;
    if (firstRef.current) {
      firstRef.current = false;
      return;
    }
    img.classList.add('fading');
    const t = setTimeout(() => {
      const done = () => img.classList.remove('fading');
      img.addEventListener('load', done, { once: true });
      img.src = IMG(d.img, 1100);
      img.alt = d.name;
      setTimeout(done, 700);
    }, 190);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  useEffect(() => {
    if (reduceMotion || hovered || items.length < 2) return;
    const timer = setTimeout(() => {
      setIndex((i) => (i + 1) % items.length);
      setNonce((n) => n + 1);
    }, 6300);
    return () => clearTimeout(timer);
  }, [index, hovered, nonce, items.length]);

  const go = (i) => {
    setIndex(((i % items.length) + items.length) % items.length);
    setNonce((n) => n + 1);
  };

  if (!d) return null;

  return (
    <section
      className="signature"
      id="signature"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setNonce((n) => n + 1);
      }}
    >
      <div className="container signature-inner">
        <div className="signature-media" data-reveal>
          <div className="sig-image-wrap">
            <img id="sigImage" ref={imgRef} src={IMG(items[0].img, 1100)} alt={items[0].name} />
            <span className="sig-price" id="sigPrice">{fmt(d.price)}</span>
          </div>
          <div className="sig-thumbs" id="sigThumbs" aria-label="Choisir un plat">
            {items.map((item, i) => (
              <button
                type="button"
                key={item.id}
                className={`sig-thumb ${i === index ? 'active' : ''}`}
                data-sig={i}
                aria-label={`Voir ${item.name}`}
                onClick={() => go(i)}
              >
                <img src={IMG(item.img, 160)} alt="" />
              </button>
            ))}
          </div>
        </div>

        <div className="signature-copy" data-reveal>
          <p className="eyebrow eyebrow-light">Le coup de cœur du chef</p>
          <h2 id="sigName">{d.name}</h2>
          <p className="sig-desc" id="sigDesc">{d.desc}</p>
          <div className="sig-tags" id="sigTags">
            {d.ingredients.map((t) => <span className="sig-tag" key={t}>{t}</span>)}
          </div>
          <div className="sig-actions">
            <button
              className="btn btn-primary btn-lg"
              id="sigAdd"
              type="button"
              onClick={(e) => onAdd(d.id, 1, e.currentTarget)}
            >
              Ajouter au panier — <span id="sigPriceInline">{fmt(d.price)}</span>
            </button>
            <div className="sig-nav">
              <button type="button" id="sigPrev" aria-label="Plat précédent" onClick={() => go(index - 1)}>
                <svg className="ic"><use href="#i-arrow-left" /></svg>
              </button>
              <button type="button" id="sigNext" aria-label="Plat suivant" onClick={() => go(index + 1)}>
                <svg className="ic"><use href="#i-arrow" /></svg>
              </button>
            </div>
          </div>
          <div className={`sig-progress${hovered ? ' paused' : ''}`} id="sigProgress" aria-hidden="true">
            {items.map((_, i) => (
              <span className={`sig-bar ${i === index ? 'active' : ''}`} key={i}>
                <i key={`${i}-${nonce}`}></i>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

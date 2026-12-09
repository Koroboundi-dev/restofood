import { useEffect, useRef, useState } from 'react';
import { CATEGORIES, IMG, catLabel } from '../data/dishes.js';
import { fmt, rating, hoverFine, reduceMotion } from '../lib/utils.js';

function DishCard({ d, i, fav, pulsing, onAdd, onFav, onOpen }) {
  const cardRef = useRef(null);

  const onMove = (e) => {
    if (!hoverFine || reduceMotion || e.pointerType === 'touch') return;
    const card = cardRef.current;
    const r = card.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    card.style.transform =
      `perspective(900px) rotateX(${(-py * 3.4).toFixed(2)}deg) ` +
      `rotateY(${(px * 4.2).toFixed(2)}deg) translateY(-5px)`;
  };

  const onLeave = () => {
    if (cardRef.current) cardRef.current.style.transform = '';
  };

  const onClick = (e) => {
    const actionEl = e.target.closest('[data-action]');
    if (actionEl) {
      const { action, id } = actionEl.dataset;
      if (action === 'add') onAdd(id, 1, actionEl);
      else if (action === 'fav') onFav(id);
      else if (action === 'open') onOpen(id);
      return;
    }
    onOpen(d.id);
  };

  const onKeyDown = (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (!e.target.closest('.dish-media')) return;
    e.preventDefault();
    onOpen(d.id);
  };

  return (
    <article
      className="dish-card"
      data-id={d.id}
      style={{ '--i': Math.min(i, 9) }}
      ref={cardRef}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      onClick={onClick}
      onKeyDown={onKeyDown}
    >
      <div className="dish-media">
        <img src={IMG(d.img, 900)} alt={d.name} loading="lazy" decoding="async" />
        <div className="dish-badges">
          {d.badge ? <span className={`badge badge-${d.badge.type}`}>{d.badge.label}</span> : null}
        </div>
        <button className="media-open" data-action="open" data-id={d.id} type="button" aria-label={`Voir la fiche de ${d.name}`}></button>
        <button
          className={`fav-btn ${fav ? 'is-fav' : ''}${pulsing ? ' pulse' : ''}`}
          data-action="fav"
          data-id={d.id}
          type="button"
          aria-label={`${fav ? 'Retirer des favoris' : 'Ajouter aux favoris'} : ${d.name}`}
          aria-pressed={fav}
        >
          <svg className="ic"><use href="#i-heart" /></svg>
        </button>
        <span className="dish-time"><svg className="ic"><use href="#i-clock" /></svg>{d.time} min</span>
        <button className="quick-add" data-action="add" data-id={d.id} type="button" aria-label={`Ajouter ${d.name} au panier`}>
          <svg className="ic"><use href="#i-plus" /></svg>
        </button>
      </div>
      <div className="dish-body">
        <div className="dish-title-row">
          <h3>{d.name}</h3>
          <span className="dish-rating" title={`${d.reviews} avis`}>
            <svg className="ic ic-fill"><use href="#i-star" /></svg>{rating(d.rating)}
          </span>
        </div>
        <p className="dish-desc">{d.desc}</p>
        <div className="dish-foot">
          <span className="dish-price">{fmt(d.price)}</span>
          <button className="btn-add" data-action="add" data-id={d.id} type="button">
            Ajouter <svg className="ic"><use href="#i-plus" /></svg>
          </button>
        </div>
      </div>
    </article>
  );
}

export default function MenuSection({
  dishes,
  cat,
  setCat,
  search,
  setSearch,
  searchInputRef,
  favorites,
  pulseFav,
  onAdd,
  onFav,
  onOpen,
}) {
  const [q, setQ] = useState('');
  const timerRef = useRef(null);
  const catRef = useRef(cat);
  catRef.current = cat;

  useEffect(() => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setSearch(q);
      if (q.trim() && catRef.current !== 'all') setCat('all');
    }, 130);
    return () => clearTimeout(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const query = search.trim().toLowerCase();
  const list = dishes.filter((d) => {
    const okCat = cat === 'all' || d.cat === cat;
    const hay = `${d.name} ${d.desc} ${d.ingredients.join(' ')} ${catLabel(d.cat)}`.toLowerCase();
    return okCat && (!query || hay.includes(query));
  });

  const resultsMsg = search.trim()
    ? `${list.length} résultat${list.length !== 1 ? 's' : ''} pour « ${search.trim()} »`
    : cat === 'all'
      ? `${dishes.length} plats à la carte · préparés minute avec des produits frais`
      : `${list.length} plat${list.length !== 1 ? 's' : ''} dans « ${catLabel(cat)} »`;

  const resetSearch = () => {
    setQ('');
    setSearch('');
    setCat('all');
    if (searchInputRef.current) searchInputRef.current.value = '';
  };

  return (
    <section className="menu-section" id="menu">
      <div className="container">
        <header className="section-head" data-reveal>
          <p className="eyebrow">Notre carte</p>
          <h2>Choisissez votre <em>plaisir</em></h2>
          <p className="section-sub">Tout est préparé à la commande, avec des produits frais de saison. Survolez les plats, ajoutez ce qui vous fait envie — on s'occupe du reste.</p>
        </header>

        <div className="menu-toolbar" data-reveal>
          <div className="filters" id="filters" role="group" aria-label="Filtrer le menu par catégorie">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                className={`filter-btn ${cat === c.id ? 'active' : ''}`}
                data-cat={c.id}
                type="button"
                aria-pressed={cat === c.id}
                onClick={() => setCat(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>
          <label className="search">
            <svg className="ic"><use href="#i-search" /></svg>
            <input
              id="searchInput"
              type="search"
              placeholder="Rechercher un plat…"
              aria-label="Rechercher un plat"
              autoComplete="off"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              ref={searchInputRef}
            />
          </label>
        </div>

        <p className="results-line" id="resultsLine" role="status">{resultsMsg}</p>
        <div className="menu-grid" id="menuGrid">
          {list.map((d, i) => (
            <DishCard
              key={d.id}
              d={d}
              i={i}
              fav={favorites.has(d.id)}
              pulsing={pulseFav === d.id}
              onAdd={onAdd}
              onFav={onFav}
              onOpen={onOpen}
            />
          ))}
        </div>
        <div className="empty-state" id="menuEmpty" hidden={list.length > 0}>
          <span className="empty-icon"><svg className="ic"><use href="#i-search" /></svg></span>
          <h3>Aucun plat trouvé</h3>
          <p>Essayez un autre mot-clé ou explorez une autre catégorie.</p>
          <button className="btn btn-outline" id="resetSearchBtn" type="button" onClick={resetSearch}>Tout réafficher</button>
        </div>
        <p className="allergen-note">Allergènes disponibles sur demande — signalez-nous vos allergies dans les instructions de commande.</p>
      </div>
    </section>
  );
}

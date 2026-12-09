import { useEffect, useRef, useState } from 'react';

const COLORS = ['#F2C879', '#C7D9B8', '#F3B7A7', '#B9D4E8', '#E5C6E0'];

const dateLabel = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Avis client';
  return `Avis client · ${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`;
};

function Stars({ value, className = '' }) {
  return (
    <div className={`review-stars ${className}`} aria-label={`${value} étoiles sur 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} className={`ic${n <= value ? ' ic-fill' : ' off'}`}>
          <use href="#i-star" />
        </svg>
      ))}
    </div>
  );
}

function ReviewCard({ review, index }) {
  const initial = (review.name || '?').trim().charAt(0).toUpperCase();
  return (
    <article className="review-card">
      <Stars value={review.rating} />
      <blockquote>« {review.message} »</blockquote>
      <footer>
        <span className="review-avatar" style={{ background: COLORS[index % COLORS.length] }}>{initial}</span>
        <div><strong>{review.name}</strong><span>{dateLabel(review.at)}</span></div>
      </footer>
    </article>
  );
}

export default function Reviews({ toast }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', message: '', rating: 5 });
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const doneRef = useRef(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch('/api/reviews');
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (alive) setReviews(Array.isArray(data.reviews) ? data.reviews : []);
      } catch {
        /* les avis existants restent affichés */
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    const name = form.name.trim();
    const message = form.message.trim();
    if (name.length < 2) return setError('Indiquez votre nom (2 caractères minimum).');
    if (message.length < 5) return setError('Votre message est un peu court.');
    setError('');
    setSending(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, message, rating: form.rating }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || 'Envoi impossible.');
      setReviews((list) => [data.review, ...list]);
      setForm({ name: '', message: '', rating: 5 });
      toast?.('Merci ! Votre avis est publié.');
      doneRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (ex) {
      setError(ex.message || 'Envoi impossible. Réessayez.');
    } finally {
      setSending(false);
    }
  };

  const duration = Math.max(22, reviews.length * 8);
  const hasReviews = reviews.length > 0;

  return (
    <section className="reviews" id="avis">
      <div className="container">
        <header className="section-head" data-reveal>
          <p className="eyebrow">Avis clients</p>
          <h2>Ils se sont <em>régalés</em></h2>
          <p className="section-sub">Plus de 2 300 avis vérifiés, une moyenne de 4,9/5 et beaucoup de miettes sur les claviers. Votre avis s'affiche ici dès l'envoi.</p>
        </header>

        {loading ? (
          <p className="reviews-loading" role="status">Chargement des avis…</p>
        ) : hasReviews ? (
          <div className="reviews-viewport">
            <div
              className={`reviews-track${reviews.length < 3 ? ' centered' : ''}`}
              style={{ '--rev-dur': `${duration}s` }}
            >
              {[0, 1].map((copy) => (
                <div className="reviews-set" key={copy} aria-hidden={copy === 1}>
                  {reviews.map((r, i) => (
                    <ReviewCard review={r} index={i} key={`${copy}-${r.id}`} />
                  ))}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="reviews-loading">Soyez le premier à partager votre expérience.</p>
        )}

        <form className="review-form" id="reviewForm" noValidate onSubmit={submit} ref={doneRef}>
          <h3>Laissez votre avis</h3>
          <p className="review-form-sub">Une minute suffit : votre message apparaîtra tout de suite sur cette page.</p>
          <div className="review-field-row">
            <label className="field">
              <span>Votre nom</span>
              <input
                type="text"
                placeholder="Camille D."
                maxLength="60"
                value={form.name}
                onChange={(e) => {
                  setForm((f) => ({ ...f, name: e.target.value }));
                  if (error) setError('');
                }}
              />
            </label>
            <div className="field review-note">
              <span>Votre note</span>
              <div className="note-stars" role="group" aria-label="Note sur 5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`note-star${n <= form.rating ? ' on' : ''}`}
                    aria-label={`${n} étoile${n > 1 ? 's' : ''}`}
                    aria-pressed={n === form.rating}
                    onClick={() => setForm((f) => ({ ...f, rating: n }))}
                  >
                    <svg className="ic"><use href="#i-star" /></svg>
                  </button>
                ))}
              </div>
            </div>
          </div>
          <label className="field">
            <span>Votre message</span>
            <textarea
              rows="3"
              placeholder="Racontez-nous votre dernière commande…"
              maxLength="500"
              value={form.message}
              onChange={(e) => {
                setForm((f) => ({ ...f, message: e.target.value }));
                if (error) setError('');
              }}
            />
          </label>
          <p className="review-error" role="alert" hidden={!error}>{error}</p>
          <button className="btn btn-primary" type="submit" disabled={sending}>
            {sending ? 'Envoi…' : 'Publier mon avis'}
          </button>
        </form>
      </div>
    </section>
  );
}

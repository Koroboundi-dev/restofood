import { useEffect, useState } from 'react';

const dateLabel = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
};

function Stars({ value }) {
  return (
    <span className="admin-stars" aria-label={`${value} étoiles sur 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} viewBox="0 0 24 24" className={n <= value ? 'on' : ''}>
          <path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3-1.1-6.5L.4 9.4l6.5-.9L12 2.6z" />
        </svg>
      ))}
    </span>
  );
}

export default function ReviewsManager({ api, toast }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [kept, setKept] = useState(() => new Set());
  const [busy, setBusy] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const { reviews: list } = await api('/api/reviews');
        setReviews(list);
      } catch {
        toast('Impossible de charger les avis.');
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const average = reviews.length
    ? (reviews.reduce((s, r) => s + (r.rating || 0), 0) / reviews.length).toFixed(1).replace('.', ',')
    : '—';

  const keep = (r) => {
    setKept((s) => new Set(s).add(r.id));
    toast(`Avis de ${r.name} conservé.`);
  };

  const remove = async (r) => {
    if (!window.confirm(`Supprimer définitivement l’avis de ${r.name} ?`)) return;
    setBusy(r.id);
    try {
      await api(`/api/reviews/${encodeURIComponent(r.id)}`, { method: 'DELETE' });
      setReviews((list) => list.filter((x) => x.id !== r.id));
      toast('Avis supprimé.');
    } catch (ex) {
      toast(ex.message || 'Suppression impossible.');
    } finally {
      setBusy('');
    }
  };

  return (
    <section className="reviews-admin">
      <div className="admin-head">
        <div>
          <p className="eyebrow">Avis clients</p>
          <h1>Modérer les avis</h1>
          <p className="admin-sub">
            {reviews.length} avis publié{reviews.length !== 1 ? 's' : ''} · moyenne {average}/5. Les avis s’affichent
            automatiquement sur le site — conservez-les ou supprimez-les ici.
          </p>
        </div>
      </div>

      {loading ? (
        <p className="admin-loading">Chargement des avis…</p>
      ) : !reviews.length ? (
        <div className="empty">
          <h2>Aucun avis pour le moment</h2>
          <p>Les avis envoyés par les clients apparaîtront ici.</p>
        </div>
      ) : (
        <div className="review-admin-list">
          {reviews.map((r) => (
            <article className="review-admin" key={r.id}>
              <div className="review-admin-head">
                <span className="review-admin-avatar">{(r.name || '?').trim().charAt(0).toUpperCase()}</span>
                <div className="review-admin-who">
                  <strong>{r.name}</strong>
                  <span>{dateLabel(r.at)} · {r.id}</span>
                </div>
                <Stars value={r.rating} />
                {kept.has(r.id) ? <span className="review-admin-kept">Conservé</span> : null}
              </div>
              <p className="review-admin-msg">« {r.message} »</p>
              <div className="review-admin-actions">
                <button className="act ghost" type="button" onClick={() => keep(r)} disabled={kept.has(r.id)}>
                  Laisser
                </button>
                <button className="act danger" type="button" onClick={() => remove(r)} disabled={busy === r.id}>
                  {busy === r.id ? 'Suppression…' : 'Supprimer'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

import { useEffect, useRef, useState } from 'react';
import { CATEGORIES, IMG } from '../data/dishes.js';

const CATS = CATEGORIES.filter((c) => c.id !== 'all');
const fmt = (n) => `${Math.round(n).toLocaleString('fr-FR')} FCFA`;
const BADGES = [
  { id: 'best', label: 'Best-seller (rouge)' },
  { id: 'signature', label: 'Signature (or)' },
  { id: 'veg', label: 'Végé (vert)' },
  { id: 'new', label: 'Nouveau (bleu)' },
];

const blank = {
  name: '',
  cat: 'street',
  price: 5000,
  time: 15,
  rating: 4.8,
  reviews: 0,
  desc: '',
  ingredientsText: '',
  badgeLabel: '',
  badgeType: 'best',
  img: '',
};

export default function MenuManager({ api, toast }) {
  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editor, setEditor] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const { dishes: list } = await api('/api/menu');
        setDishes(list);
      } catch {
        toast('Impossible de charger le menu.');
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startNew = () => {
    setError('');
    setEditor({ ...blank });
  };

  const startEdit = (d) => {
    setError('');
    setEditor({
      id: d.id,
      name: d.name || '',
      cat: d.cat || 'street',
      price: d.price || 0,
      time: d.time || 15,
      rating: d.rating || 4.8,
      reviews: d.reviews || 0,
      desc: d.desc || '',
      ingredientsText: (d.ingredients || []).join(', '),
      badgeLabel: d.badge?.label || '',
      badgeType: d.badge?.type || 'best',
      img: d.img || '',
    });
  };

  const closeEditor = () => setEditor(null);

  const setF = (key) => (e) => setEditor((s) => ({ ...s, [key]: e.target.value }));

  const uploadImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(file.type)) {
      toast('Format non pris en charge (PNG, JPG, WEBP, GIF).');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      toast('Image trop lourde (3 Mo max).');
      return;
    }
    setUploading(true);
    try {
      const data = await new Promise((ok, fail) => {
        const reader = new FileReader();
        reader.onload = () => ok(reader.result);
        reader.onerror = fail;
        reader.readAsDataURL(file);
      });
      const { url } = await api('/api/upload', { method: 'POST', body: { data } });
      setEditor((s) => (s ? { ...s, img: url } : s));
      toast('Image envoyée.');
    } catch {
      toast('Envoi de l’image impossible.');
    } finally {
      setUploading(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    if (saving || uploading) return;
    const name = editor.name.trim();
    const price = Number(editor.price);
    if (name.length < 2) return setError('Indiquez le nom du plat.');
    if (!Number.isFinite(price) || price <= 0) return setError('Indiquez un prix en FCFA.');
    const payload = {
      name,
      cat: editor.cat,
      price,
      time: Number(editor.time) || 15,
      rating: Number(editor.rating) || 4.8,
      reviews: Number(editor.reviews) || 0,
      desc: editor.desc.trim(),
      img: editor.img.trim(),
      ingredients: editor.ingredientsText
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean),
      badgeLabel: editor.badgeLabel.trim(),
      badgeType: editor.badgeType,
    };
    setError('');
    setSaving(true);
    try {
      if (editor.id) {
        const { dish } = await api(`/api/menu/${encodeURIComponent(editor.id)}`, {
          method: 'PATCH',
          body: payload,
        });
        setDishes((list) => list.map((d) => (d.id === dish.id ? dish : d)));
        toast(`« ${dish.name} » mis à jour.`);
      } else {
        const { dish } = await api('/api/menu', { method: 'POST', body: payload });
        setDishes((list) => [...list, dish]);
        toast(`« ${dish.name} » ajouté au menu.`);
      }
      setEditor(null);
    } catch (ex) {
      setError(ex.message || 'Enregistrement impossible.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (d) => {
    if (!window.confirm(`Supprimer « ${d.name} » du menu ? Cette action est définitive.`)) return;
    try {
      await api(`/api/menu/${encodeURIComponent(d.id)}`, { method: 'DELETE' });
      setDishes((list) => list.filter((x) => x.id !== d.id));
      toast(`« ${d.name} » supprimé.`);
    } catch (ex) {
      toast(ex.message || 'Suppression impossible.');
    }
  };

  return (
    <section className="menu-admin">
      <div className="admin-head">
        <div>
          <p className="eyebrow">Carte & images</p>
          <h1>Gérer le menu</h1>
          <p className="admin-sub">{dishes.length} plat{dishes.length !== 1 ? 's' : ''} en ligne · les modifications apparaissent au prochain chargement du site.</p>
        </div>
        <button className="act main admin-add" type="button" onClick={startNew}>+ Ajouter un plat</button>
      </div>

      {loading ? (
        <p className="admin-loading">Chargement du menu…</p>
      ) : (
        <div className="admin-dish-list">
          {dishes.map((d) => (
            <article className="admin-dish" key={d.id}>
              <img src={IMG(d.img, 220)} alt={d.name} />
              <div className="admin-dish-info">
                <h3>{d.name}</h3>
                <p className="admin-dish-meta">
                  {fmt(d.price)} · {d.time} min · {d.rating?.toFixed?.(1) ?? d.rating}/5
                  {d.badge ? <span className={`admin-badge ${d.badge.type}`}>{d.badge.label}</span> : null}
                </p>
                <p className="admin-dish-desc">{d.desc || 'Pas de description.'}</p>
              </div>
              <div className="admin-dish-actions">
                <button className="act ghost" type="button" onClick={() => startEdit(d)}>Modifier</button>
                <button className="act danger" type="button" onClick={() => remove(d)}>Supprimer</button>
              </div>
            </article>
          ))}
        </div>
      )}

      {editor ? (
        <div className="editor-overlay" role="dialog" aria-modal="true" aria-label="Éditeur de plat">
          <form className="editor-card" onSubmit={save}>
            <div className="editor-head">
              <h2>{editor.id ? 'Modifier le plat' : 'Nouveau plat'}</h2>
              <button className="editor-close" type="button" aria-label="Fermer" onClick={closeEditor}>×</button>
            </div>
            <div className="editor-body">
              <div className="editor-img-row">
                <div className="editor-img-preview">
                  {editor.img ? <img src={IMG(editor.img, 320)} alt="Aperçu" /> : <span>Aucune image</span>}
                </div>
                <div className="editor-img-controls">
                  <label className="editor-file-btn">
                    Choisir une image…
                    <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={uploadImage} />
                  </label>
                  <input
                    type="text"
                    placeholder="…ou coller un lien d’image (https://…)"
                    value={editor.img}
                    onChange={setF('img')}
                  />
                  <p className="editor-hint">{uploading ? 'Envoi de l’image…' : 'PNG, JPG, WEBP ou GIF · 3 Mo max.'}</p>
                </div>
              </div>

              <div className="editor-grid">
                <label>Nom du plat<input type="text" maxLength="80" required value={editor.name} onChange={setF('name')} /></label>
                <label>Catégorie
                  <select value={editor.cat} onChange={setF('cat')}>
                    {CATS.map((c) => <option value={c.id} key={c.id}>{c.label}</option>)}
                  </select>
                </label>
                <label>Prix (FCFA)<input type="number" min="100" step="100" value={editor.price} onChange={setF('price')} /></label>
                <label>Temps de préparation (min)<input type="number" min="1" max="120" value={editor.time} onChange={setF('time')} /></label>
                <label>Note (1 à 5)<input type="number" min="1" max="5" step="0.1" value={editor.rating} onChange={setF('rating')} /></label>
                <label>Nombre d’avis<input type="number" min="0" step="1" value={editor.reviews} onChange={setF('reviews')} /></label>
                <label className="span2">Description<textarea rows="2" maxLength="400" value={editor.desc} onChange={setF('desc')} /></label>
                <label className="span2">Ingrédients (séparés par des virgules)<input type="text" value={editor.ingredientsText} onChange={setF('ingredientsText')} /></label>
                <label>Badge (optionnel)<input type="text" maxLength="60" placeholder="Ex. Best-seller" value={editor.badgeLabel} onChange={setF('badgeLabel')} /></label>
                <label>Style du badge
                  <select value={editor.badgeType} onChange={setF('badgeType')}>
                    {BADGES.map((b) => <option value={b.id} key={b.id}>{b.label}</option>)}
                  </select>
                </label>
              </div>

              <p className="editor-error" role="alert" hidden={!error}>{error}</p>
            </div>
            <div className="editor-foot">
              <button className="act ghost" type="button" onClick={closeEditor}>Annuler</button>
              <button className="act main" type="submit" disabled={saving || uploading}>
                {saving ? 'Enregistrement…' : 'Enregistrer'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </section>
  );
}

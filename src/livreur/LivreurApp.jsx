import { useEffect, useRef, useState } from 'react';

const TOKEN_KEY = 'restofood_livreur_token';
const fmt = (n) => `${Math.round(n).toLocaleString('fr-FR')} FCFA`;

function timeLabel(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const time = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const today = d.toDateString() === new Date().toDateString();
  return today
    ? `Aujourd'hui · ${time}`
    : `${d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })} · ${time}`;
}

const BrandMark = () => (
  <span className="brand-mark" aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 13.5A4.5 4.5 0 0 1 6 4.5h12a4.5 4.5 0 0 1 0 9" />
      <path d="M6 13.5h12V17a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-3.5Z" />
      <path d="M9.5 9.5v2M13 8.5v3" />
    </svg>
  </span>
);

const sortOrders = (list) =>
  [...list].sort(
    (a, b) =>
      Number(Boolean(a.delivered)) - Number(Boolean(b.delivered)) ||
      new Date(b.createdAt) - new Date(a.createdAt)
  );

export default function LivreurApp() {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) || '');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(() => new Set());
  const [lastSync, setLastSync] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [toastMsg, setToastMsg] = useState('');
  const toastTimer = useRef(null);
  const codeRef = useRef(null);

  useEffect(() => {
    if (!token) {
      const t = setTimeout(() => codeRef.current?.focus(), 60);
      return () => clearTimeout(t);
    }
  }, [token]);

  const showToast = (message) => {
    setToastMsg(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(''), 2600);
  };

  const api = async (path, { method = 'GET', body, auth = token } = {}) => {
    const res = await fetch(path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(auth ? { Authorization: `Bearer ${auth}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    if (!res.ok) {
      const err = new Error(data?.error || `Erreur ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return data;
  };

  const logout = (message = '') => {
    setToken('');
    sessionStorage.removeItem(TOKEN_KEY);
    setOrders([]);
    setError(message);
  };

  const loadOrders = async (silent = false, auth = token) => {
    if (!silent) setLoading(true);
    try {
      const { orders: list } = await api('/api/orders', { auth });
      setOrders(sortOrders(list));
      setLastSync(
        `Mis à jour à ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
      );
    } catch (ex) {
      if (ex.status === 401) return logout('Session expirée. Reconnectez-vous.');
      if (!silent) showToast('Impossible de charger les commandes.');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (token) loadOrders(false, token);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    if (!token) return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible' && !busy.size) loadOrders(true);
    }, 10_000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, busy]);

  const submitLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoggingIn(true);
    try {
      const data = await api('/api/login', { method: 'POST', body: { password: code }, auth: '' });
      if (data.role !== 'livreur') {
        setError("Ce code n'est pas un code livreur.");
        setCode('');
        return;
      }
      sessionStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setCode('');
    } catch (ex) {
      setError(
        ex.status === 401 ? 'Code incorrect.' : 'Connexion impossible. Vérifiez votre connexion.'
      );
      setCode('');
    } finally {
      setLoggingIn(false);
    }
  };

  const toggleDelivered = async (order) => {
    if (busy.has(order.id)) return;
    setBusy((b) => new Set(b).add(order.id));
    try {
      const { order: fresh } = await api(`/api/orders/${encodeURIComponent(order.id)}`, {
        method: 'PATCH',
        body: { delivered: !order.delivered },
      });
      setOrders((list) => sortOrders(list.map((o) => (o.id === order.id ? fresh : o))));
      showToast(
        fresh.delivered ? 'Commande marquée comme livrée.' : 'Commande remise à livrer.'
      );
    } catch (ex) {
      if (ex.status === 401) return logout('Session expirée. Reconnectez-vous.');
      showToast(ex.message || 'Mise à jour impossible.');
    } finally {
      setBusy((b) => {
        const next = new Set(b);
        next.delete(order.id);
        return next;
      });
    }
  };

  const card = (o) => {
    const isBusy = busy.has(o.id);
    return (
      <article className={`lv-card${o.delivered ? ' is-done' : ''}`} key={o.id}>
        <div className="lv-top">
          <span className="lv-id">{o.id}</span>
          <span className={`lv-pill ${o.delivered ? 'ok' : 'todo'}`}>
            {o.delivered ? 'Livrée' : 'À livrer'}
          </span>
          <span className="lv-when">{timeLabel(o.createdAt)}</span>
        </div>

        <div className="lv-cust">
          <strong>{o.customer?.name || 'Client'}</strong>
          <a className="lv-phone" href={`tel:${o.customer?.phone || ''}`}>
            {o.customer?.phone || '—'}
          </a>
          <span>{o.customer?.address || '—'}</span>
          {o.location ? (
            <a
              className="lv-map"
              href={`https://www.google.com/maps?q=${o.location.lat},${o.location.lng}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Voir la position GPS
            </a>
          ) : null}
          {o.customer?.notes ? <p className="lv-note">Note : {o.customer.notes}</p> : null}
        </div>

        <ul className="lv-items">
          {(o.items || []).map((it, i) => (
            <li key={i}>
              <span>
                <b>{it.qty}×</b> {it.name}
              </span>
              <span>{fmt(it.price * it.qty)}</span>
            </li>
          ))}
        </ul>

        <div className="lv-total">
          <span>Total</span>
          <span>{fmt(o.totals?.total || 0)}</span>
        </div>

        <label className={`lv-toggle${o.delivered ? ' on' : ''}${isBusy ? ' busy' : ''}`}>
          <input
            type="checkbox"
            checked={Boolean(o.delivered)}
            disabled={isBusy}
            onChange={() => toggleDelivered(o)}
          />
          <span>Commande livrée</span>
        </label>
      </article>
    );
  };

  const toDeliver = orders.filter((o) => !o.delivered).length;
  const delivered = orders.length - toDeliver;

  const q = query.trim().toLowerCase();
  const digits = q.replace(/\D/g, '');
  const visible = orders.filter((o) => {
    if (filter === 'todo' && o.delivered) return false;
    if (filter === 'done' && !o.delivered) return false;
    if (!q) return true;
    const hay = [
      o.id,
      o.customer?.name,
      o.customer?.phone,
      o.customer?.address,
      o.customer?.notes,
      ...(o.items || []).map((it) => it.name),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return (
      hay.includes(q) ||
      (digits.length >= 2 && String(o.customer?.phone || '').replace(/\D/g, '').includes(digits))
    );
  });

  return (
    <>
      <main className="login-view lv-login" hidden={Boolean(token)}>
        <div className="login-card">
          <div className="brand">
            <BrandMark />
            <span className="brand-name">Resto<em>food</em></span>
          </div>

          <p className="eyebrow">Espace livreur</p>
          <h1>Commandes à livrer</h1>
          <p className="login-sub">
            Saisissez le code livreur pour voir les commandes clôturées et cocher celles que
            vous avez livrées.
          </p>

          <form noValidate onSubmit={submitLogin}>
            <label htmlFor="lvCode">Code livreur</label>
            <div className="pass-row">
              <input
                id="lvCode"
                type="text"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Code d’accès"
                required
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  setError('');
                }}
                ref={codeRef}
              />
              <button type="submit" className="btn-primary" disabled={loggingIn}>
                Entrer
              </button>
            </div>
            <p className="login-error" role="alert" hidden={!error}>
              {error}
            </p>
          </form>

          <a className="back-link" href="/">← Retour au site</a>
        </div>
      </main>

      <div className="lv-dash" hidden={!token}>
        <header className="lv-header">
          <div className="brand brand-light">
            <BrandMark />
            <span className="brand-name">Resto<em>food</em></span>
            <span className="brand-tag">Espace livreur</span>
          </div>
          <button className="lv-logout" type="button" onClick={() => logout()}>
            Déconnexion
          </button>
        </header>

        <main className="lv-main">
          <div className="lv-title-row">
            <div>
              <p className="eyebrow">Livraisons</p>
              <h1>Commandes clôturées</h1>
            </div>
            <p className="lv-sync">{lastSync}</p>
          </div>

          <div className="lv-stats">
            <div className="lv-stat">
              <b>{toDeliver}</b>
              <small>à livrer</small>
            </div>
            <div className="lv-stat ok">
              <b>{delivered}</b>
              <small>livrées</small>
            </div>
          </div>

          <div className="lv-tools">
            <div className="lv-search">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.6-3.6" />
              </svg>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="N° commande, client, téléphone…"
                aria-label="Rechercher une commande"
              />
              {query ? (
                <button
                  type="button"
                  className="lv-search-clear"
                  onClick={() => setQuery('')}
                  aria-label="Effacer la recherche"
                >
                  ×
                </button>
              ) : null}
            </div>
            <div className="lv-filters" role="group" aria-label="Filtrer les commandes">
              <button
                type="button"
                className={filter === 'all' ? 'active' : ''}
                onClick={() => setFilter('all')}
              >
                Toutes <span>{orders.length}</span>
              </button>
              <button
                type="button"
                className={filter === 'todo' ? 'active' : ''}
                onClick={() => setFilter('todo')}
              >
                À livrer <span>{toDeliver}</span>
              </button>
              <button
                type="button"
                className={filter === 'done' ? 'active' : ''}
                onClick={() => setFilter('done')}
              >
                Livrées <span>{delivered}</span>
              </button>
            </div>
          </div>

          {loading ? (
            <p className="lv-loading">Chargement des commandes…</p>
          ) : orders.length === 0 ? (
            <div className="lv-empty">
              <h2>Aucune commande clôturée</h2>
              <p>Les commandes clôturées par l’équipe apparaîtront ici automatiquement.</p>
            </div>
          ) : visible.length === 0 ? (
            <div className="lv-empty">
              <h2>Aucune commande trouvée</h2>
              <p>Aucune commande ne correspond à votre recherche.</p>
              <button
                type="button"
                className="lv-reset"
                onClick={() => {
                  setQuery('');
                  setFilter('all');
                }}
              >
                Réinitialiser
              </button>
            </div>
          ) : (
            <section aria-live="polite">{visible.map(card)}</section>
          )}
        </main>

        <div className={`lv-toast${toastMsg ? ' show' : ''}`} role="status">
          {toastMsg}
        </div>
      </div>
    </>
  );
}

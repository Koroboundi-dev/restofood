import { useEffect, useRef, useState } from 'react';
import MenuManager from './MenuManager.jsx';
import ReviewsManager from './ReviewsManager.jsx';
import StatsPanel from './StatsPanel.jsx';

const TOKEN_KEY = 'restofood_admin_token';
const fmt = (n) => `${Math.round(n).toLocaleString('fr-FR')} FCFA`;

const STATUS = {
  new: { label: 'Nouvelle', cls: 'new' },
  prep: { label: 'En préparation', cls: 'prep' },
  ready: { label: 'Prête', cls: 'ready' },
  delivered: { label: 'En livraison', cls: 'delivered' },
  done: { label: 'Clôturée', cls: 'done' },
  cancelled: { label: 'Annulée', cls: 'cancelled' },
};
const ACTIVE = ['new', 'prep', 'ready', 'delivered'];
const PIPE = ['new', 'prep', 'ready', 'delivered', 'done'];
const NEXT = {
  new: { status: 'prep', label: 'Accepter et préparer', cls: 'main' },
  prep: { status: 'ready', label: 'Marquer prête', cls: 'main' },
  ready: { status: 'delivered', label: 'Envoyer en livraison', cls: 'main' },
  delivered: { status: 'done', label: 'Clôturer la commande', cls: 'finish' },
};
const CAN_CANCEL = ['new', 'prep', 'ready'];

const BrandMark = () => (
  <span className="brand-mark" aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 13.5A4.5 4.5 0 0 1 6 4.5h12a4.5 4.5 0 0 1 0 9" />
      <path d="M6 13.5h12V17a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-3.5Z" />
      <path d="M9.5 9.5v2M13 8.5v3" />
    </svg>
  </span>
);

function isToday(iso) {
  const d = new Date(iso);
  const now = new Date();
  return d.toDateString() === now.toDateString();
}

function timeLabel(iso) {
  const d = new Date(iso);
  const time = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const date = d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
  const diff = Math.round((Date.now() - d.getTime()) / 60000);
  let rel;
  if (diff < 1) rel = "à l'instant";
  else if (diff < 60) rel = `il y a ${diff} min`;
  else if (diff < 24 * 60) rel = `il y a ${Math.floor(diff / 60)} h`;
  else rel = `le ${date}`;
  return isToday(iso) ? `Aujourd'hui · ${time} · ${rel}` : `${date} · ${time}`;
}

const paymentLabel = (v) => (v === 'card' ? 'Carte à la livraison' : 'Paiement à la livraison');

export default function AdminApp() {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) || '');
  const [view, setView] = useState(() => (sessionStorage.getItem(TOKEN_KEY) ? 'dash' : 'login'));
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('active');
  const [section, setSection] = useState('orders');
  const [busy, setBusy] = useState(() => new Set());
  const [loginError, setLoginError] = useState('');
  const [password, setPassword] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [lastSync, setLastSync] = useState('');
  const toastRef = useRef(null);
  const toastTimer = useRef(null);
  const passRef = useRef(null);
  const knownIds = useRef(new Set());
  const loadingRef = useRef(false);

  const toast = (message) => {
    const el = toastRef.current;
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    requestAnimationFrame(() => el.classList.add('show'));
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => {
        el.hidden = true;
      }, 300);
    }, 2600);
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
    setView('login');
    setLoginError(message);
  };

  const loadOrders = async (silent = false, auth = token) => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    try {
      const { orders: list } = await api('/api/orders', { auth });
      if (silent && knownIds.current.size) {
        const fresh = list.filter((o) => !knownIds.current.has(o.id));
        if (fresh.length === 1) toast(`Nouvelle commande ${fresh[0].id} reçue.`);
        else if (fresh.length > 1) toast(`${fresh.length} nouvelles commandes reçues.`);
      }
      knownIds.current = new Set(list.map((o) => o.id));
      setOrders(list);
      if (!silent) setLoginError('');
      setLastSync(
        `Mis à jour à ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
      );
    } catch (ex) {
      if (ex.status === 401) return logout('Session expirée. Reconnectez-vous.');
      if (!silent) toast('Impossible de charger les commandes.');
    } finally {
      loadingRef.current = false;
    }
  };

  useEffect(() => {
    if (view === 'login') {
      const t = setTimeout(() => passRef.current?.focus(), 60);
      return () => clearTimeout(t);
    }
    loadOrders(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  useEffect(() => {
    if (view !== 'dash') return;
    const tick = () => {
      if (document.visibilityState === 'visible' && !busy.size) loadOrders(true);
    };
    const timer = setInterval(tick, 4000);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('focus', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('focus', tick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, busy]);
  const submitLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const { token: fresh, role } = await api('/api/login', {
        method: 'POST',
        body: { password },
        auth: '',
      });
      if (role === 'livreur') {
        sessionStorage.setItem('restofood_livreur_token', fresh);
        window.location.assign('/livreur.html');
        return;
      }
      setToken(fresh);
      sessionStorage.setItem(TOKEN_KEY, fresh);
      setPassword('');
      setView('dash');
      await loadOrders(false, fresh);
    } catch (ex) {
      setLoginError(
        ex.status === 401
          ? 'Mot de passe incorrect.'
          : 'Connexion impossible. Vérifiez que le serveur tourne.'
      );
      setPassword('');
    } finally {
      setLoggingIn(false);
    }
  };

  const changeStatus = async (id, status) => {
    if (busy.has(id)) return;
    setBusy((b) => new Set(b).add(id));
    try {
      const { order } = await api(`/api/orders/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: { status },
      });
      setOrders((list) => list.map((o) => (o.id === id ? order : o)));
      const msgs = {
        prep: 'Commande acceptée, en préparation.',
        ready: 'Commande prête pour le livreur.',
        delivered: 'Commande en livraison.',
        done: 'Commande clôturée. Bon appétit !',
        cancelled: 'Commande annulée.',
      };
      toast(msgs[status] || 'Commande mise à jour.');
    } catch (ex) {
      if (ex.status === 401) return logout('Session expirée. Reconnectez-vous.');
      toast('Mise à jour impossible. Réessayez.');
    } finally {
      setBusy((b) => {
        const next = new Set(b);
        next.delete(id);
        return next;
      });
    }
  };

  const onOrderAction = (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    const order = orders.find((o) => o.id === id);
    if (!order) return;
    if (btn.dataset.action === 'next') {
      changeStatus(id, NEXT[order.status]?.status);
    } else if (btn.dataset.action === 'cancel') {
      if (window.confirm(`Annuler la commande ${id} ?`)) changeStatus(id, 'cancelled');
    }
  };

  /* ---------- KPI ---------- */
  const today = orders.filter((o) => isToday(o.createdAt) && o.status !== 'cancelled');
  const activeCount = orders.filter((o) => ACTIVE.includes(o.status)).length;
  const newCount = orders.filter((o) => o.status === 'new').length;
  const revenue = today.reduce((s, o) => s + (o.totals?.total || 0), 0);
  const doneToday = orders.filter((o) => o.status === 'done' && isToday(o.createdAt)).length;
  const kpis = [
    { label: 'En cours', value: activeCount, sub: `${newCount} nouvelle${newCount > 1 ? 's' : ''} à traiter`, accent: true },
    { label: 'Commandes du jour', value: today.length, sub: 'hors annulations' },
    { label: 'Recettes du jour', value: fmt(revenue), sub: 'commandes valides' },
    { label: 'Clôturées', value: doneToday, sub: "aujourd'hui" },
  ];

  const counts = { active: 0, done: 0, cancelled: 0, all: orders.length };
  orders.forEach((o) => {
    if (ACTIVE.includes(o.status)) counts.active++;
    else if (o.status === 'done') counts.done++;
    else if (o.status === 'cancelled') counts.cancelled++;
  });

  const filtered = orders.filter((o) => {
    if (filter === 'active') return ACTIVE.includes(o.status);
    if (filter === 'all') return true;
    return o.status === filter;
  });

  const steps = (o) => {
    if (o.status === 'cancelled') {
      return <div className="steps" aria-hidden="true"><span className="off-cancel"></span></div>;
    }
    const idx = PIPE.indexOf(o.status);
    return (
      <div className="steps" aria-hidden="true">
        {PIPE.map((_, i) => {
          const cls = o.status === 'done' || i < idx ? 'on' : i === idx ? 'cur' : '';
          return <span className={cls} key={i}></span>;
        })}
      </div>
    );
  };

  const actions = (o) => {
    if (busy.has(o.id)) {
      return <div className="oc-actions"><button className="act ghost" disabled>Mise à jour…</button></div>;
    }
    if (o.status === 'done' || o.status === 'cancelled') {
      const last = (o.history || []).at(-1);
      const when = last ? new Date(last.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';
      const deliveredTime = o.deliveredAt
        ? new Date(o.deliveredAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
        : '';
      return (
        <div className="oc-actions">
          <p className={`act-note ${o.status === 'cancelled' ? 'muted' : ''}${o.delivered ? ' ok' : ''}`}>
            {o.status === 'done'
              ? o.delivered
                ? `Commande livrée · ${deliveredTime}`
                : 'Commande clôturée · en attente de livraison'
              : `Commande annulée · ${when}`}
          </p>
        </div>
      );
    }
    const next = NEXT[o.status];
    return (
      <div className="oc-actions">
        {next ? (
          <button className={`act ${next.cls}`} type="button" data-action="next" data-id={o.id}>{next.label}</button>
        ) : null}
        {CAN_CANCEL.includes(o.status) ? (
          <button className="act danger" type="button" data-action="cancel" data-id={o.id}>Annuler la commande</button>
        ) : null}
      </div>
    );
  };

  const orderCard = (o) => {
    const st = STATUS[o.status] || STATUS.new;
    const items = o.items || [];
    return (
      <article className={`order-card${o.status === 'new' ? ' fresh' : ''}${o.status === 'cancelled' ? ' cancelled' : ''}`} key={o.id}>
        <div className="oc-main">
          <div className="oc-head">
            <span className="oc-id">{o.id}</span>
            <span className={`pill ${st.cls}`}><i></i>{st.label}</span>
            <span className="oc-time">{timeLabel(o.createdAt)}</span>
          </div>
          <div className="oc-customer">
            <span className="oc-name">{o.customer?.name || 'Client'}</span>
            <span className="oc-line">
              <strong>Tél.</strong><a href={`tel:${o.customer?.phone || ''}`}>{o.customer?.phone || '—'}</a>
              <span>·</span><span>{paymentLabel(o.customer?.payment)}</span>
            </span>
            <span className="oc-line"><strong>Adresse</strong><span>{o.customer?.address || '—'}</span></span>
            {o.location ? (
              <span className="oc-line">
                <strong>Position GPS</strong>
                <a
                  className="oc-map-link"
                  href={`https://www.google.com/maps?q=${o.location.lat},${o.location.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 21.5s7-5.7 7-11.2a7 7 0 1 0-14 0C5 15.8 12 21.5 12 21.5Z" />
                    <circle cx="12" cy="10" r="2.6" />
                  </svg>
                  Voir la position du client sur la carte
                </a>
              </span>
            ) : null}
          </div>
          {o.customer?.notes ? (
            <p className="oc-notes"><strong>Note client :</strong> {o.customer.notes}</p>
          ) : null}
          <ul className="oc-items">
            {items.map((it, i) => (
              <li key={i}>
                <span className="oc-item-name"><span className="oc-item-qty">{it.qty}×</span>{it.name}</span>
                <span className="oc-item-price">{fmt(it.price * it.qty)}</span>
              </li>
            ))}
          </ul>
          {o.promo ? <span className="promo-tag">Code {o.promo} appliqué</span> : null}
        </div>
        <aside className="oc-side">
          {steps(o)}
          <div className="oc-totals">
            <div className="row"><span>Sous-total</span><span>{fmt(o.totals?.sub || 0)}</span></div>
            {o.totals?.discount > 0 ? (
              <div className="row discount"><span>Réduction {o.promo || ''}</span><span>-{fmt(o.totals.discount)}</span></div>
            ) : null}
            <div className="row"><span>Livraison</span><span>{o.totals?.delivery === 0 ? 'Offerte' : fmt(o.totals?.delivery || 0)}</span></div>
            <div className="total"><span>Total</span><span>{fmt(o.totals?.total || 0)}</span></div>
          </div>
          {actions(o)}
        </aside>
      </article>
    );
  };

  return (
    <>
      <main id="loginView" className="login-view" hidden={view !== 'login'}>
        <div className="login-card">
          <div className="brand">
            <BrandMark />
            <span className="brand-name">Resto<em>food</em></span>
          </div>

          <p className="eyebrow">Espace équipe</p>
          <h1>Gérer les commandes</h1>
          <p className="login-sub">Connectez-vous pour suivre les commandes en cours et les clôturer une fois livrées.</p>

          <form id="loginForm" noValidate onSubmit={submitLogin}>
            <label htmlFor="adminPass">Mot de passe</label>
            <div className="pass-row">
              <input
                id="adminPass"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setLoginError('');
                }}
                ref={passRef}
              />
              <button type="submit" className="btn-primary" disabled={loggingIn}>Se connecter</button>
            </div>
            <p className="login-error" id="loginError" role="alert" hidden={!loginError}>{loginError}</p>
          </form>

          <p className="login-hint">
            Livreur ? Saisissez votre code d’accès pour ouvrir la page de livraison.
          </p>

          <a className="back-link" href="/">← Retour au site</a>
        </div>
      </main>

      <div id="dashView" className="dash" hidden={view !== 'dash'}>
        <header className="dash-header">
          <div className="brand brand-light">
            <BrandMark />
            <span className="brand-name">Resto<em>food</em></span>
            <span className="brand-tag">Espace équipe</span>
          </div>
          <div className="dash-actions">
            <span className="live-dot" id="liveDot"><i></i>En direct</span>
            <button id="refreshBtn" className="ghost-btn" type="button" onClick={() => loadOrders()}>Actualiser</button>
            <button id="logoutBtn" className="ghost-btn" type="button" onClick={() => logout()}>Déconnexion</button>
          </div>
        </header>

        <main className="dash-main">
          <nav className="dash-nav" aria-label="Sections de l’espace équipe">
            <button type="button" className={section === 'orders' ? 'active' : ''} onClick={() => setSection('orders')}>
              Commandes <span className="dash-nav-count">{orders.length}</span>
            </button>
            <button type="button" className={section === 'stats' ? 'active' : ''} onClick={() => setSection('stats')}>
              Statistiques
            </button>
            <button type="button" className={section === 'menu' ? 'active' : ''} onClick={() => setSection('menu')}>
              Menu &amp; images
            </button>
            <button type="button" className={section === 'reviews' ? 'active' : ''} onClick={() => setSection('reviews')}>
              Avis clients
            </button>
          </nav>

          {section === 'menu' ? (
            <MenuManager api={api} toast={toast} />
          ) : section === 'reviews' ? (
            <ReviewsManager api={api} toast={toast} />
          ) : section === 'stats' ? (
            <StatsPanel orders={orders} lastSync={lastSync} />
          ) : (
            <>
              <div className="dash-title-row">
                <div>
                  <p className="eyebrow">Tableau de bord</p>
                  <h1>Commandes</h1>
                </div>
                <p className="last-sync" id="lastSync">{lastSync}</p>
              </div>

              <section className="kpis" id="kpis" aria-label="Indicateurs du jour">
                {kpis.map((k, i) => (
                  <article className="kpi" key={i}>
                    <p className="kpi-label">{k.label}</p>
                    <p className={`kpi-value${k.accent ? ' accent' : ''}`}>{k.value}</p>
                    <p className="kpi-sub">{k.sub}</p>
                  </article>
                ))}
              </section>

              <nav className="tabs" id="tabs" aria-label="Filtrer les commandes">
                <button type="button" data-filter="active" className={`tab ${filter === 'active' ? 'active' : ''}`} onClick={() => setFilter('active')}>
                  En cours <span className="tab-count">{counts.active}</span>
                </button>
                <button type="button" data-filter="done" className={`tab ${filter === 'done' ? 'active' : ''}`} onClick={() => setFilter('done')}>
                  Clôturées <span className="tab-count">{counts.done}</span>
                </button>
                <button type="button" data-filter="cancelled" className={`tab ${filter === 'cancelled' ? 'active' : ''}`} onClick={() => setFilter('cancelled')}>
                  Annulées <span className="tab-count">{counts.cancelled}</span>
                </button>
                <button type="button" data-filter="all" className={`tab ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
                  Toutes <span className="tab-count">{counts.all}</span>
                </button>
              </nav>

              <section id="orderList" className="order-list" aria-live="polite" onClick={onOrderAction}>
                {filtered.map(orderCard)}
              </section>

              <div id="emptyState" className="empty" hidden={filtered.length > 0}>
                <p className="empty-ico" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="13" r="7" />
                    <circle cx="12" cy="13" r="3.2" />
                    <path d="M12 2v2" />
                  </svg>
                </p>
                <h2>Aucune commande ici</h2>
                <p id="emptyText">
                  {filter === 'active'
                    ? 'Les nouvelles commandes apparaîtront ici automatiquement.'
                    : 'Aucune commande dans cette catégorie pour le moment.'}
                </p>
              </div>
            </>
          )}
        </main>
      </div>

      <div id="toast" className="toast" role="status" hidden ref={toastRef}></div>
    </>
  );
}

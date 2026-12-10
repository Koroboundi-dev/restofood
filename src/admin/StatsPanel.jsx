import { useMemo, useState } from 'react';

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

const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const monthKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

const now = new Date();
const TODAY = dayKey(now);
const THIS_MONTH = monthKey(now);
const THIS_YEAR = String(now.getFullYear());

const matchesPeriod = (order, mode, value) => {
  if (mode === 'all') return true;
  const d = new Date(order.createdAt);
  if (Number.isNaN(d.getTime())) return false;
  if (mode === 'day') return dayKey(d) === value;
  if (mode === 'month') return monthKey(d) === value;
  return String(d.getFullYear()) === value;
};

const periodLabel = (mode, day, month, year) => {
  if (mode === 'all') return 'Toutes les commandes';
  if (mode === 'day') {
    const [y, m, d] = day.split('-');
    return y ? `Journée du ${d}/${m}/${y}` : 'Journée';
  }
  if (mode === 'month') {
    const [y, m] = month.split('-');
    if (!y) return 'Mois';
    const label = new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('fr-FR', {
      month: 'long',
      year: 'numeric',
    });
    return label.charAt(0).toUpperCase() + label.slice(1);
  }
  return `Année ${year}`;
};

export default function StatsPanel({ orders, lastSync }) {
  const [mode, setMode] = useState('day');
  const [day, setDay] = useState(TODAY);
  const [month, setMonth] = useState(THIS_MONTH);
  const [year, setYear] = useState(THIS_YEAR);
  const [query, setQuery] = useState('');

  const years = useMemo(() => {
    const set = new Set(orders.map((o) => String(new Date(o.createdAt).getFullYear())));
    set.add(THIS_YEAR);
    return [...set].filter((y) => y !== 'NaN').sort().reverse();
  }, [orders]);

  const value = mode === 'day' ? day : mode === 'month' ? month : year;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders
      .filter((o) => matchesPeriod(o, mode, value))
      .filter((o) => {
        if (!q) return true;
        return [
          o.id,
          o.customer?.name,
          o.customer?.phone,
          o.customer?.address,
          STATUS[o.status]?.label,
          o.delivered ? 'livrée livree' : 'à livrer a livrer',
        ]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(q));
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [orders, mode, value, query]);

  const counts = useMemo(() => {
    const c = {
      total: filtered.length,
      active: 0,
      done: 0,
      delivered: 0,
      toDeliver: 0,
      cancelled: 0,
      revenue: 0,
      valid: 0,
    };
    filtered.forEach((o) => {
      if (ACTIVE.includes(o.status)) c.active++;
      else if (o.status === 'done') {
        c.done++;
        if (o.delivered) c.delivered++;
        else c.toDeliver++;
      } else if (o.status === 'cancelled') c.cancelled++;
      if (o.status !== 'cancelled') {
        c.revenue += o.totals?.total || 0;
        c.valid++;
      }
    });
    return c;
  }, [filtered]);

  const average = counts.valid ? Math.round(counts.revenue / counts.valid) : 0;

  const kpis = [
    { label: 'Commandes reçues', value: counts.total, sub: periodLabel(mode, day, month, year), accent: true },
    { label: 'En cours', value: counts.active, sub: 'à traiter en cuisine' },
    { label: 'Clôturées', value: counts.done, sub: 'prêtes à livrer ou livrées' },
    { label: 'Livrées', value: counts.delivered, sub: `${counts.toDeliver} encore à livrer`, ok: true },
    { label: 'Annulées', value: counts.cancelled, sub: 'sur la période' },
    { label: 'Recettes', value: fmt(counts.revenue), sub: `panier moyen ${fmt(average)}`, accent: true },
  ];

  return (
    <>
      <div className="dash-title-row">
        <div>
          <p className="eyebrow">Historique</p>
          <h1>Statistiques</h1>
        </div>
        <p className="last-sync">{lastSync}</p>
      </div>

      <section className="stats-controls" aria-label="Filtres des statistiques">
        <div className="stats-periods" role="group" aria-label="Période">
          {[
            ['day', 'Jour'],
            ['month', 'Mois'],
            ['year', 'Année'],
            ['all', 'Tout'],
          ].map(([m, label]) => (
            <button
              key={m}
              type="button"
              className={`stats-chip${mode === m ? ' active' : ''}`}
              onClick={() => setMode(m)}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === 'day' ? (
          <label className="stats-field">
            <span>Date</span>
            <input type="date" value={day} onChange={(e) => setDay(e.target.value)} />
          </label>
        ) : mode === 'month' ? (
          <label className="stats-field">
            <span>Mois</span>
            <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
          </label>
        ) : mode === 'year' ? (
          <label className="stats-field">
            <span>Année</span>
            <select value={year} onChange={(e) => setYear(e.target.value)}>
              {years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </label>
        ) : null}

        <label className="stats-field stats-search">
          <span>Rechercher</span>
          <input
            type="search"
            placeholder="N° commande, client, téléphone…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </section>

      <section className="kpis stats-kpis" aria-label="Indicateurs de la période">
        {kpis.map((k, i) => (
          <article className="kpi" key={i}>
            <p className="kpi-label">{k.label}</p>
            <p className={`kpi-value${k.accent ? ' accent' : ''}${k.ok ? ' ok' : ''}`}>{k.value}</p>
            <p className="kpi-sub">{k.sub}</p>
          </article>
        ))}
      </section>

      {filtered.length === 0 ? (
        <div className="empty">
          <h2>Aucune commande pour cette sélection</h2>
          <p>Essayez une autre date, une autre période ou modifiez la recherche.</p>
        </div>
      ) : (
        <div className="stats-table-wrap">
          <table className="stats-table">
            <thead>
              <tr>
                <th>Commande</th>
                <th>Date</th>
                <th>Client</th>
                <th>Statut</th>
                <th>Livraison</th>
                <th className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => {
                const st = STATUS[o.status] || STATUS.new;
                const d = new Date(o.createdAt);
                return (
                  <tr key={o.id}>
                    <td className="strong">{o.id}</td>
                    <td className="nowrap">
                      {d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: '2-digit' })}
                      {' · '}
                      {d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td>
                      <span className="stats-name">{o.customer?.name || 'Client'}</span>
                      <span className="stats-phone">{o.customer?.phone || '—'}</span>
                    </td>
                    <td><span className={`pill ${st.cls}`}><i></i>{st.label}</span></td>
                    <td>
                      {o.status === 'done' ? (
                        o.delivered ? (
                          <span className="stats-delivered">Livrée</span>
                        ) : (
                          <span className="stats-waiting">En attente</span>
                        )
                      ) : (
                        <span className="stats-na">—</span>
                      )}
                    </td>
                    <td className="num strong">{fmt(o.totals?.total || 0)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

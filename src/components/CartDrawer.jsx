import { useEffect, useRef, useState } from 'react';
import { IMG } from '../data/dishes.js';
import { fmt, FREE_FROM } from '../lib/utils.js';

function Summary({ t }) {
  return (
    <>
      <div className="summary-row"><span>Sous-total</span><span>{fmt(t.sub)}</span></div>
      {t.discount > 0 ? (
        <div className="summary-row discount"><span>Réduction RESTO10</span><span>-{fmt(t.discount)}</span></div>
      ) : null}
      <div className="summary-row"><span>Livraison</span><span>{t.delivery === 0 ? 'Offerte' : fmt(t.delivery)}</span></div>
      <div className="total-row"><span>Total</span><span>{fmt(t.total)}</span></div>
    </>
  );
}

export default function CartDrawer({
  open,
  view,
  order,
  lines,
  totals,
  promo,
  onClose,
  onSetView,
  onInc,
  onDec,
  onRemove,
  onApplyPromo,
  onRemovePromo,
  onPlaced,
  toast,
}) {
  const closeBtnRef = useRef(null);
  const bodyRef = useRef(null);
  const [promoInput, setPromoInput] = useState('');
  const [promoMsg, setPromoMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', address: '', notes: '', payment: 'cash' });
  const [invalid, setInvalid] = useState({});
  const [geo, setGeo] = useState(null);
  const [geoMsg, setGeoMsg] = useState('');
  const [geoBusy, setGeoBusy] = useState(false);

  useEffect(() => {
    if (open) closeBtnRef.current?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [view]);

  const browseMenu = () => {
    onClose();
    const menu = document.getElementById('menu');
    if (menu) menu.scrollIntoView({ behavior: 'smooth' });
  };

  const applyPromo = (e) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (code === 'RESTO10') {
      onApplyPromo();
      toast('Code promo appliqué : -10 % sur votre commande');
    } else {
      setPromoMsg(code ? 'Ce code promo n’est pas valide.' : 'Saisissez un code promo.');
    }
  };

  const validate = () => {
    const rules = {
      name: form.name.trim().length >= 2,
      phone: /^[0-9+ ().-]{8,}$/.test(form.phone.trim()),
      address: form.address.trim().length >= 5,
    };
    setInvalid(rules);
    return rules.name && rules.phone && rules.address;
  };

  const captureGeo = () => {
    if (!('geolocation' in navigator)) {
      setGeoMsg('La géolocalisation n’est pas disponible sur cet appareil.');
      return;
    }
    setGeoBusy(true);
    setGeoMsg('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeo({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy || 0),
        });
        setGeoBusy(false);
        setGeoMsg('Position enregistrée : le livreur pourra la voir pour vous trouver.');
      },
      (err) => {
        setGeoBusy(false);
        setGeoMsg(
          err.code === 1
            ? 'Autorisation refusée. Vous pouvez commander avec votre adresse seule.'
            : 'Position indisponible pour le moment. Réessayez ou commandez avec votre adresse.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const submitCheckout = async (e) => {
    e.preventDefault();
    if (!lines.length) return;
    if (!validate()) return;
    const payload = {
      customer: {
        name: form.name.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        notes: form.notes.trim(),
        payment: form.payment,
      },
      items: lines.map((l) => ({
        id: l.dish.id,
        name: l.dish.name,
        price: l.dish.price,
        qty: l.qty,
      })),
      promo,
      location: geo,
    };

    setSending(true);
    let placed = null;
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) placed = (await res.json()).order;
    } catch {
      placed = null;
    }
    setSending(false);

    onPlaced(
      {
        number: placed?.id || `RF-${Math.floor(10000 + Math.random() * 90000)}`,
        total: placed?.totals?.total ?? totals.total,
        eta: '30–40',
        name: payload.customer.name,
      },
      Boolean(placed)
    );
    setGeo(null);
    setGeoMsg('');
  };

  const setField = (key) => (e) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    if (invalid[key]) setInvalid((v) => ({ ...v, [key]: false }));
  };

  const lineHTMLItems = (
    <>
      {lines.map((l) => (
        <div className="cart-item" key={l.id}>
          <img src={IMG(l.dish.img, 200)} alt={l.dish.name} />
          <div className="cart-item-info">
            <p className="cart-item-name">{l.dish.name}</p>
            <p className="cart-item-price">{fmt(l.dish.price)} l'unité</p>
          </div>
          <div className="cart-item-side">
            <span className="cart-line-total">{fmt(l.dish.price * l.qty)}</span>
            <div className="qty" role="group" aria-label={`Quantité de ${l.dish.name}`}>
              <button type="button" onClick={() => onDec(l.id)} aria-label="Diminuer la quantité">
                <svg className="ic"><use href="#i-minus" /></svg>
              </button>
              <span>{l.qty}</span>
              <button type="button" onClick={() => onInc(l.id)} aria-label="Augmenter la quantité">
                <svg className="ic"><use href="#i-plus" /></svg>
              </button>
            </div>
            <button type="button" className="cart-remove" onClick={() => onRemove(l.id)}>Retirer</button>
          </div>
        </div>
      ))}
    </>
  );

  const remaining = Math.max(0, FREE_FROM - totals.net);
  const pct = Math.min(100, (totals.net / FREE_FROM) * 100);
  const shipText =
    totals.net >= FREE_FROM
      ? 'Livraison offerte, profitez-en'
      : `Plus que ${fmt(remaining)} pour la livraison offerte`;

  return (
    <>
      <div className={`cart-overlay ${open ? 'open' : ''}`} id="cartOverlay" onClick={onClose}></div>
      <aside
        className={`cart-drawer ${open ? 'open' : ''}`}
        id="cartDrawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cartTitle"
        aria-hidden={!open}
      >
        <div className="cart-head">
          <h2 id="cartTitle">Votre panier</h2>
          <button className="icon-btn icon-btn-dark" id="cartClose" type="button" aria-label="Fermer le panier" onClick={onClose} ref={closeBtnRef}>
            <svg className="ic"><use href="#i-close" /></svg>
          </button>
        </div>

        <div className="cart-body" id="cartBody" ref={bodyRef}>
          {view === 'success' && order ? (
            <div className="success">
              <div className="success-icon"><svg className="ic"><use href="#i-check" /></svg></div>
              <h3>Commande confirmée !</h3>
              <p>Merci {order.name}. Notre cuisine prépare déjà votre repas.</p>
              <div className="order-box">
                <div><span>Commande</span><strong>{order.number}</strong></div>
                <div><span>Total</span><strong>{fmt(order.total)}</strong></div>
                <div><span>Livraison estimée</span><strong>{order.eta} min</strong></div>
              </div>
              <button className="btn btn-primary" type="button" onClick={browseMenu}>Retour au menu</button>
            </div>
          ) : !lines.length ? (
            <div className="cart-empty">
              <span className="empty-icon"><svg className="ic"><use href="#i-bag" /></svg></span>
              <h3>Votre panier est vide</h3>
              <p>Ajoutez vos plats préférés depuis le menu.</p>
              <button className="btn btn-primary" type="button" onClick={browseMenu}>Découvrir le menu</button>
            </div>
          ) : view === 'checkout' ? (
            <>
              <button type="button" className="link-back" onClick={() => onSetView('cart')}>
                <svg className="ic"><use href="#i-arrow-left" /></svg> Retour au panier
              </button>
              <form id="checkoutForm" noValidate onSubmit={submitCheckout}>
                <div className={`field${invalid.name ? ' invalid' : ''}`}>
                  <label htmlFor="fName">Nom complet</label>
                  <input id="fName" name="name" type="text" autoComplete="name" placeholder="Camille Dupont" required value={form.name} onChange={setField('name')} />
                  <p className="field-error">Merci d’indiquer votre nom.</p>
                </div>
                <div className={`field${invalid.phone ? ' invalid' : ''}`}>
                  <label htmlFor="fPhone">Téléphone</label>
                  <input id="fPhone" name="phone" type="tel" autoComplete="tel" placeholder="55 55 55 55" required value={form.phone} onChange={setField('phone')} />
                  <p className="field-error">Merci d’indiquer un numéro valide.</p>
                </div>
                <div className={`field${invalid.address ? ' invalid' : ''}`}>
                  <label htmlFor="fAddress">Adresse de livraison</label>
                  <input id="fAddress" name="address" type="text" autoComplete="street-address" placeholder="24 rue des Saveurs, Ouaga" required value={form.address} onChange={setField('address')} />
                  <p className="field-error">Merci d’indiquer une adresse complète.</p>
                </div>
                <div className="field geo-field">
                  <label>Position GPS (optionnel)</label>
                  <button
                    type="button"
                    className={`btn-geo${geo ? ' is-set' : ''}`}
                    onClick={captureGeo}
                    disabled={geoBusy}
                  >
                    <svg className="ic"><use href="#i-pin" /></svg>
                    {geoBusy
                      ? 'Localisation en cours…'
                      : geo
                        ? 'Actualiser ma position'
                        : 'Envoyer ma position'}
                  </button>
                  {geo ? (
                    <p className="geo-status ok">
                      Position enregistrée ({geo.lat.toFixed(5)}, {geo.lng.toFixed(5)})
                      {geo.accuracy ? ` · précision ±${geo.accuracy} m` : ''}.
                    </p>
                  ) : geoMsg ? (
                    <p className="geo-status">{geoMsg}</p>
                  ) : (
                    <p className="geo-status muted">Partagez votre position pour aider le livreur à vous trouver plus vite.</p>
                  )}
                </div>
                <div className="field">
                  <label htmlFor="fNotes">Instructions (optionnel)</label>
                  <textarea id="fNotes" name="notes" rows="2" placeholder="Code porte, étage, allergies…" value={form.notes} onChange={setField('notes')} />
                </div>
                <fieldset className="pay">
                  <legend>Paiement</legend>
                  <label className="pay-opt">
                    <input type="radio" name="pay" value="cash" checked={form.payment === 'cash'} onChange={() => setForm((f) => ({ ...f, payment: 'cash' }))} />
                    <span>Paiement à la livraison</span>
                  </label>
                  <label className="pay-opt">
                    <input type="radio" name="pay" value="card" checked={form.payment === 'card'} onChange={() => setForm((f) => ({ ...f, payment: 'card' }))} />
                    <span>Carte bancaire à la livraison</span>
                  </label>
                </fieldset>
              </form>
            </>
          ) : (
            lineHTMLItems
          )}
        </div>

        <div className="cart-foot" id="cartFoot">
          {view === 'success' && order ? null : !lines.length ? null : view === 'checkout' ? (
            <>
              <Summary t={totals} />
              <button className="btn btn-primary btn-checkout" type="submit" form="checkoutForm" disabled={sending}>
                {sending ? 'Envoi en cours…' : `Confirmer la commande · ${fmt(totals.total)}`}
              </button>
            </>
          ) : (
            <>
              <div className="free-ship">
                <p>{shipText}</p>
                <div className="ship-bar" aria-hidden="true"><span style={{ width: `${Math.max(4, pct)}%` }}></span></div>
              </div>
              {promo ? (
                <div className="promo-applied">
                  <span>Code <strong>{promo}</strong> appliqué · -10 %</span>
                  <button type="button" onClick={onRemovePromo}>Retirer</button>
                </div>
              ) : (
                <>
                  <form className="promo-row" id="promoForm" onSubmit={applyPromo}>
                    <input
                      id="promoInput"
                      type="text"
                      placeholder="Code promo (ex. RESTO10)"
                      aria-label="Code promo"
                      autoComplete="off"
                      value={promoInput}
                      onChange={(e) => { setPromoInput(e.target.value); setPromoMsg(''); }}
                    />
                    <button className="btn-promo" type="submit">Appliquer</button>
                  </form>
                  <p className="promo-msg" id="promoMsg" role="status">{promoMsg}</p>
                </>
              )}
              <Summary t={totals} />
              <button className="btn btn-primary btn-checkout" type="button" onClick={() => onSetView('checkout')}>
                Passer commande <svg className="ic"><use href="#i-arrow" /></svg>
              </button>
            </>
          )}
        </div>
      </aside>
    </>
  );
}

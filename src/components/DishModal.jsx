import { useEffect, useRef } from 'react';
import { IMG, catLabel } from '../data/dishes.js';
import { fmt, rating } from '../lib/utils.js';

export default function DishModal({ modal, dish, onClose, onQty, onAdd }) {
  const closeRef = useRef(null);
  const d = dish || null;
  const open = Boolean(modal && modal.open && d);

  useEffect(() => {
    if (open) closeRef.current?.focus({ preventScroll: true });
  }, [open]);

  return (
    <div className={`modal ${open ? 'open' : ''}`} id="dishModal" aria-hidden={!open}>
      <div className="modal-backdrop" data-close="modal" onClick={onClose}></div>
      <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="dishModalTitle" aria-describedby="dishModalDesc">
        <button className="icon-btn modal-close" id="dishModalClose" type="button" aria-label="Fermer" onClick={onClose} ref={closeRef}>
          <svg className="ic"><use href="#i-close" /></svg>
        </button>
        <div className="modal-media">
          {d ? <img id="dishModalImg" src={IMG(d.img, 1000)} alt={d.name} /> : <img id="dishModalImg" alt="" />}
        </div>
        <div className="modal-content">
          <p className="modal-cat" id="dishModalCat">{d ? catLabel(d.cat) : ''}</p>
          <div className="modal-title-row">
            <h3 id="dishModalTitle">{d ? d.name : ''}</h3>
            <span className="dish-rating" id="dishModalRating">
              {d ? <><svg className="ic ic-fill"><use href="#i-star" /></svg>{rating(d.rating)}</> : null}
            </span>
          </div>
          <p id="dishModalDesc">{d ? d.desc : ''}</p>
          <ul className="ingredients" id="dishModalIngredients">
            {d ? d.ingredients.map((ing) => <li key={ing}>{ing}</li>) : null}
          </ul>
          <div className="modal-foot">
            <div className="qty qty-lg" role="group" aria-label="Quantité">
              <button id="modalMinus" type="button" aria-label="Diminuer la quantité" onClick={() => onQty(-1)}>
                <svg className="ic"><use href="#i-minus" /></svg>
              </button>
              <span id="modalQty">{modal ? modal.qty : 1}</span>
              <button id="modalPlus" type="button" aria-label="Augmenter la quantité" onClick={() => onQty(1)}>
                <svg className="ic"><use href="#i-plus" /></svg>
              </button>
            </div>
            <button className="btn btn-primary" id="dishModalAdd" type="button" onClick={(e) => d && onAdd(d.id, modal.qty, e.currentTarget)}>
              {d ? (modal.qty > 1 ? `Ajouter ${modal.qty} · ${fmt(d.price * modal.qty)}` : `Ajouter · ${fmt(d.price)}`) : 'Ajouter'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

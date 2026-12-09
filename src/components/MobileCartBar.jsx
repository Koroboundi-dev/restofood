import { fmt } from '../lib/utils.js';

export default function MobileCartBar({ count, total, onOpen }) {
  return (
    <button className={`mobile-cartbar ${count > 0 ? 'visible' : ''}`} id="mobileCartBar" type="button" aria-label="Voir le panier" onClick={onOpen}>
      <span className="mcb-left">
        <span className="mcb-count" id="mcbCount">{count} article{count > 1 ? 's' : ''}</span>
        <span className="mcb-total" id="mcbTotal">{fmt(total)}</span>
      </span>
      <span className="mcb-cta">Voir le panier <svg className="ic"><use href="#i-arrow" /></svg></span>
    </button>
  );
}

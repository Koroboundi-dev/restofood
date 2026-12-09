const ITEMS = [
  'Ingrédients frais',
  'Fait maison',
  'Livraison en 30 min',
  'Pain brioché maison',
  'Paiement sécurisé',
  'Nouveautés chaque semaine',
];

export default function Marquee() {
  const list = [...ITEMS, ...ITEMS];
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee-track">
        {list.map((label, i) => (
          <span className="marq-item" key={i}>
            {label} <svg className="ic marq-spark"><use href="#i-spark" /></svg>
          </span>
        ))}
      </div>
    </div>
  );
}

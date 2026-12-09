export const Icon = ({ name, fill = false, className = 'ic' }) => (
  <svg className={`${className}${fill ? ' ic-fill' : ''}`}>
    <use href={`#i-${name}`} />
  </svg>
);

export const ICON = {
  plus: <svg className="ic"><use href="#i-plus" /></svg>,
  minus: <svg className="ic"><use href="#i-minus" /></svg>,
  arrow: <svg className="ic"><use href="#i-arrow" /></svg>,
  arrowLeft: <svg className="ic"><use href="#i-arrow-left" /></svg>,
  star: <svg className="ic ic-fill"><use href="#i-star" /></svg>,
  check: <svg className="ic"><use href="#i-check" /></svg>,
};

export default function CtaBand() {
  return (
    <section className="cta-band">
      <div className="container">
        <div className="cta-card" data-reveal>
          <div className="cta-copy">
            <h2>Une petite <em>faim</em> ?</h2>
            <p>Notre cuisine est ouverte. Votre repas peut être en route dans 5 minutes.</p>
          </div>
          <div className="cta-actions">
            <a className="btn btn-light btn-lg" href="#menu">Voir le menu <svg className="ic"><use href="#i-arrow" /></svg></a>
            <a className="btn btn-outline-light btn-lg" href="tel:+22655555555">Nous appeler</a>
          </div>
        </div>
      </div>
    </section>
  );
}

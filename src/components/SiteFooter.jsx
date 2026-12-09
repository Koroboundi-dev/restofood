import { useState } from 'react';

export default function SiteFooter({ toast }) {
  const [email, setEmail] = useState('');
  const year = new Date().getFullYear();

  const onSubscribe = (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      toast('Merci d’indiquer un e-mail valide.');
      e.currentTarget.querySelector('input')?.focus();
      return;
    }
    setEmail('');
    toast('Merci ! Vous êtes inscrit(e) — code RESTO10 à saisir au panier.');
  };

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <a className="brand" href="#accueil" aria-label="Restofood">
              <span className="brand-mark" aria-hidden="true"><svg className="ic"><use href="#i-chef" /></svg></span>
              <span className="brand-name">Resto<em>food</em></span>
            </a>
            <p className="footer-about">La cuisine de quartier qui arrive chaude, avec le sourire. Fait maison à Ouaga depuis 2019.</p>
            <div className="socials">
              <a href="#accueil" aria-label="Instagram"><svg className="ic"><use href="#i-instagram" /></svg></a>
              <a href="#accueil" aria-label="X (Twitter)"><svg className="ic"><use href="#i-x" /></svg></a>
              <a href="#accueil" aria-label="Facebook"><svg className="ic"><use href="#i-facebook" /></svg></a>
            </div>
          </div>

          <div className="footer-col">
            <h4>Horaires</h4>
            <ul className="hours">
              <li><span>Lun — Ven</span><strong>11h30 – 14h30<br />18h00 – 22h30</strong></li>
              <li><span>Samedi</span><strong>11h30 – 23h00</strong></li>
              <li><span>Dimanche</span><strong>12h00 – 22h00</strong></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Nous trouver</h4>
            <ul className="contact-list">
              <li><svg className="ic"><use href="#i-pin" /></svg><span>24 rue des Saveurs<br />Ouaga</span></li>
              <li><svg className="ic"><use href="#i-phone" /></svg><a href="tel:+22655555555">+226 55 55 55 55</a></li>
              <li><svg className="ic"><use href="#i-mail" /></svg><a href="mailto:bonjour@restofood.fr">bonjour@restofood.fr</a></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Les bons plans</h4>
            <p className="footer-news-text">Nouveautés, offres et -10 % sur votre première commande avec le code <strong>RESTO10</strong>.</p>
            <form className="newsletter" id="newsletterForm" noValidate onSubmit={onSubscribe}>
              <label className="sr-only" htmlFor="newsletterEmail">Votre e-mail</label>
              <input
                id="newsletterEmail"
                type="email"
                placeholder="votre@email.fr"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button type="submit" aria-label="S'inscrire à la newsletter"><svg className="ic"><use href="#i-arrow" /></svg></button>
            </form>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© <span id="year">{year}</span> Restofood — Fait avec passion à Ouaga.</p>
          <div className="footer-legal">
            <a href="#accueil">Mentions légales</a>
            <a href="#accueil">CGV</a>
            <a href="#accueil">Confidentialité</a>
            <a href="/admin.html">Espace équipe</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

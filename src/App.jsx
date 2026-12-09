import { useEffect, useRef, useState } from 'react';
import Sprite from './components/Sprite.jsx';
import Header from './components/Header.jsx';
import Hero from './components/Hero.jsx';
import Marquee from './components/Marquee.jsx';
import MenuSection from './components/MenuSection.jsx';
import Signature from './components/Signature.jsx';
import Engagements from './components/Engagements.jsx';
import Reviews from './components/Reviews.jsx';
import CtaBand from './components/CtaBand.jsx';
import SiteFooter from './components/SiteFooter.jsx';
import CartDrawer from './components/CartDrawer.jsx';
import DishModal from './components/DishModal.jsx';
import MobileMenu from './components/MobileMenu.jsx';
import MobileCartBar from './components/MobileCartBar.jsx';
import Toasts from './components/Toasts.jsx';
import { DISHES, IMG } from './data/dishes.js';
import { load, save, reduceMotion, FREE_FROM, DELIVERY_FEE } from './lib/utils.js';

export default function App() {
  const [dishes, setDishes] = useState(DISHES);
  const findDish = (id) => dishes.find((d) => d.id === id);
  const [cart, setCart] = useState(() => {
    const saved = load('restofood_cart', []);
    return (Array.isArray(saved) ? saved : [])
      .filter((l) => l && l.id && Number.isFinite(l.qty) && l.qty > 0)
      .map((l) => ({ id: l.id, qty: Math.min(99, Math.floor(l.qty)) }));
  });
  const [favorites, setFavorites] = useState(() => {
    const saved = load('restofood_favs', []);
    return new Set(Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : []);
  });
  const [pulseFav, setPulseFav] = useState(null);
  const [promo, setPromo] = useState(null);
  const [cartView, setCartView] = useState('cart');
  const [order, setOrder] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [modal, setModal] = useState(null);
  const [cat, setCat] = useState('all');
  const [search, setSearch] = useState('');
  const [toasts, setToasts] = useState([]);

  const cartBtnRef = useRef(null);
  const searchInputRef = useRef(null);
  const toastSeq = useRef(0);

  const lines = cart
    .map((l) => ({ ...l, dish: findDish(l.id) }))
    .filter((l) => l.dish);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const sub = lines.reduce((s, l) => s + l.dish.price * l.qty, 0);
  const discount = promo === 'RESTO10' ? sub * 0.1 : 0;
  const net = sub - discount;
  const delivery = sub === 0 ? 0 : net >= FREE_FROM ? 0 : DELIVERY_FEE;
  const totals = { sub, discount, net, delivery, total: net + delivery };
  const modalOpen = Boolean(modal && modal.open);
  const modalDish = modal ? findDish(modal.id) : null;

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch('/api/menu');
        if (!res.ok) return;
        const data = await res.json();
        const list = Array.isArray(data.dishes) ? data.dishes : [];
        if (!alive || !list.length) return;
        setDishes(list);
        setCart((c) => c.filter((l) => list.some((d) => d.id === l.id)));
      } catch {
        /* hors-ligne : carte statique */
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    save('restofood_cart', cart);
  }, [cart]);

  useEffect(() => {
    save('restofood_favs', [...favorites]);
  }, [favorites]);

  useEffect(() => {
    document.body.classList.toggle('no-scroll', drawerOpen || modalOpen || menuOpen);
  }, [drawerOpen, modalOpen, menuOpen]);

  useEffect(() => {
    if (!pulseFav) return;
    const t = setTimeout(() => setPulseFav(null), 500);
    return () => clearTimeout(t);
  }, [pulseFav]);

  useEffect(() => {
    const els = document.querySelectorAll('[data-reveal]');
    if (reduceMotion || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('in');
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const toast = (message) => {
    const id = ++toastSeq.current;
    setToasts((t) => [...t, { id, message, leaving: false }]);
    setTimeout(() => {
      setToasts((t) => t.map((x) => (x.id === id ? { ...x, leaving: true } : x)));
    }, 2800);
    setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
    }, 3400);
  };

  const bumpCart = () => {
    const btn = cartBtnRef.current;
    if (!btn) return;
    btn.classList.remove('bump');
    void btn.offsetWidth;
    btn.classList.add('bump');
  };

  const flyToCart = (imgId, fromEl) => {
    if (reduceMotion || !fromEl || !cartBtnRef.current) return;
    const from = fromEl.getBoundingClientRect();
    const to = cartBtnRef.current.getBoundingClientRect();
    const size = 54;
    const startX = from.left + from.width / 2 - size / 2;
    const startY = from.top + from.height / 2 - size / 2;
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);

    const dot = document.createElement('div');
    dot.className = 'fly-dot';
    dot.style.width = `${size}px`;
    dot.style.height = `${size}px`;
    dot.style.left = `${startX}px`;
    dot.style.top = `${startY}px`;
    dot.style.backgroundImage = `url("${IMG(imgId, 160)}")`;
    document.body.appendChild(dot);

    const anim = dot.animate(
      [
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: `translate(${dx * 0.55}px, ${dy * 0.3 - 70}px) scale(0.75)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.15)`, opacity: 0.4 },
      ],
      { duration: 700, easing: 'cubic-bezier(.4,.1,.7,1)' }
    );
    anim.onfinish = () => dot.remove();
    setTimeout(() => dot.remove(), 1000);
  };

  const addToCart = (id, qty = 1, originEl = null) => {
    const d = findDish(id);
    if (!d) return;
    setCart((c) => {
      const line = c.find((l) => l.id === id);
      if (line) {
        return c.map((l) => (l.id === id ? { ...l, qty: Math.min(99, l.qty + qty) } : l));
      }
      return [...c, { id, qty }];
    });
    bumpCart();
    if (originEl) flyToCart(d.img, originEl);
    toast(`${d.name} ajouté au panier`);
  };

  const toggleFav = (id) => {
    const d = findDish(id);
    if (!d) return;
    const adding = !favorites.has(id);
    setFavorites((f) => {
      const next = new Set(f);
      if (adding) next.add(id);
      else next.delete(id);
      return next;
    });
    setPulseFav(id);
    toast(adding ? `${d.name} ajouté à vos favoris` : `${d.name} retiré de vos favoris`);
  };

  const openDish = (id) => setModal({ id, qty: 1, open: true });
  const closeModal = () => setModal((m) => (m ? { ...m, open: false } : m));

  const openCart = () => {
    setDrawerOpen(true);
    setMenuOpen(false);
  };

  const closeCart = () => {
    setDrawerOpen(false);
    if (cartView !== 'cart') {
      setCartView('cart');
      setOrder(null);
    }
  };

  const changeQty = (id, delta) => {
    setCart((c) =>
      c
        .map((l) => (l.id === id ? { ...l, qty: l.qty + delta } : l))
        .filter((l) => l.qty > 0)
    );
  };

  const removeLine = (id) => {
    setCart((c) => c.filter((l) => l.id !== id));
    toast('Plat retiré du panier');
  };

  const placeOrder = (placedOrder, serverOk) => {
    setOrder(placedOrder);
    setCart([]);
    setPromo(null);
    setCartView('success');
    toast(serverOk ? 'Commande envoyée, merci ! Votre repas arrive.' : 'Commande envoyée.');
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (modalOpen) closeModal();
        else if (drawerOpen) closeCart();
        else if (menuOpen) setMenuOpen(false);
      }
      if (
        e.key === '/' &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)
      ) {
        const input = searchInputRef.current;
        if (input) {
          e.preventDefault();
          input.scrollIntoView({ behavior: 'smooth', block: 'center' });
          input.focus({ preventScroll: true });
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalOpen, drawerOpen, menuOpen, cartView]);

  return (
    <>
      <Sprite />
      <a className="skip-link" href="#menu">Aller au menu</a>

      <Header
        count={count}
        menuOpen={menuOpen}
        onOpenCart={openCart}
        onToggleMenu={() => setMenuOpen((o) => !o)}
        cartBtnRef={cartBtnRef}
      />

      <main>
        <Hero onOpenDish={openDish} />
        <Marquee />
        <MenuSection
          dishes={dishes}
          cat={cat}
          setCat={setCat}
          search={search}
          setSearch={setSearch}
          searchInputRef={searchInputRef}
          favorites={favorites}
          pulseFav={pulseFav}
          onAdd={addToCart}
          onFav={toggleFav}
          onOpen={openDish}
        />
        <Signature dishes={dishes} onAdd={addToCart} />
        <Engagements />
        <Reviews toast={toast} />
        <CtaBand />
      </main>

      <SiteFooter toast={toast} />

      <CartDrawer
        open={drawerOpen}
        view={cartView}
        order={order}
        lines={lines}
        totals={totals}
        promo={promo}
        onClose={closeCart}
        onSetView={setCartView}
        onInc={(id) => changeQty(id, 1)}
        onDec={(id) => changeQty(id, -1)}
        onRemove={removeLine}
        onApplyPromo={() => setPromo('RESTO10')}
        onRemovePromo={() => setPromo(null)}
        onPlaced={placeOrder}
        toast={toast}
      />

      <DishModal
        modal={modal}
        dish={modalDish}
        onClose={closeModal}
        onQty={(delta) => setModal((m) => (m ? { ...m, qty: Math.min(20, Math.max(1, m.qty + delta)) } : m))}
        onAdd={(id, qty, el) => {
          addToCart(id, qty, el);
          closeModal();
        }}
      />

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />

      <MobileCartBar count={count} total={totals.total} onOpen={openCart} />

      <Toasts toasts={toasts} />
    </>
  );
}

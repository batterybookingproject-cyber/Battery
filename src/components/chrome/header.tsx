"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon, Logo } from "@/components/ui";
import type { Suggestion } from "@/lib/catalog/suggest";
import type { CartLine } from "@/lib/cart/queries";

type MenuData = { categories: { slug: string; name: string }[]; brands: { slug: string; name: string }[] };
type CartSummary = { count: number; total: string; lines: Pick<CartLine, "variantId" | "title" | "quantity" | "lineTotal" | "tone" | "image" | "capacity" | "warrantyMonths" | "category">[] };

/**
 * Sticky header: mega-menu, search overlay, live cart count and the mini-cart
 * drawer (documentation section 6.5).
 */
export function SiteHeader({ menu, cart, compareCount = 0 }: { menu: MenuData; cart: CartSummary; compareCount?: number }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  // One Escape handler for whichever overlay is showing.
  useEffect(() => {
    if (!searchOpen && !cartOpen && !megaOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setSearchOpen(false); setCartOpen(false); setMegaOpen(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [searchOpen, cartOpen, megaOpen]);

  // Close mega menu on a short delay so it doesn't stick around.
  const megaTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openMega = () => { if (megaTimer.current) clearTimeout(megaTimer.current); setMegaOpen(true); };
  const closeMega = () => { megaTimer.current = setTimeout(() => setMegaOpen(false), 150); };

  return <>
    <header className="header">
      <Logo/>

      <nav className="desktop-nav" onMouseLeave={closeMega}>
        <button
          className={`mega-trigger${megaOpen ? " open" : ""}`}
          onMouseEnter={openMega}
          onClick={() => setMegaOpen(o => !o)}
          aria-expanded={megaOpen}
        >
          Shop <Icon name="chevron" size={13}/>
        </button>
        <Link href="/battery-finder">Battery finder</Link>
        <Link href="/deals">Offers</Link>
        <Link href="/compare">Compare</Link>
        <Link href="/blog">Guides</Link>
      </nav>

      <div className="header-actions">
        <Link className="header-icon desktop-user" href="/account" aria-label="Account"><Icon name="user"/></Link>
        <button className="header-cart" onClick={() => setCartOpen(true)} aria-label={`Cart, ${cart.count} items`}>
          <Icon name="cart"/><b>{cart.count}</b>
        </button>
        <button className="mobile-menu" onClick={() => setMenuOpen(o => !o)} aria-label="Toggle menu">
          <Icon name={menuOpen ? "close" : "menu"}/>
        </button>
      </div>

      {megaOpen && (
        <div className="mega-menu" onMouseEnter={openMega} onMouseLeave={closeMega}>
          <div>
            <h4>Shop by type</h4>
            {menu.categories.map(c => (
              <Link key={c.slug} href={`/collections/${c.slug}`} onClick={() => setMegaOpen(false)}>{c.name}</Link>
            ))}
          </div>
          {menu.brands.length > 0 && (
            <div>
              <h4>Shop by brand</h4>
              {menu.brands.map(b => (
                <Link key={b.slug} href={`/brands/${b.slug}`} onClick={() => setMegaOpen(false)}>{b.name}</Link>
              ))}
            </div>
          )}
          <div>
            <h4>Help me choose</h4>
            <Link href="/battery-finder" onClick={() => setMegaOpen(false)}>Battery finder</Link>
            <Link href="/compare" onClick={() => setMegaOpen(false)}>
              Compare batteries{compareCount > 0 ? ` (${compareCount})` : ""}
            </Link>
            <Link href="/faq" onClick={() => setMegaOpen(false)}>FAQs</Link>
          </div>
        </div>
      )}

      {menuOpen && (
        <nav className="mobile-nav">
          {menu.categories.map(c => (
            <Link key={c.slug} href={`/collections/${c.slug}`} onClick={() => setMenuOpen(false)}>{c.name}</Link>
          ))}
          <Link href="/battery-finder" onClick={() => setMenuOpen(false)}>Battery finder</Link>
          <Link href="/deals" onClick={() => setMenuOpen(false)}>Offers</Link>
          <Link href="/account" onClick={() => setMenuOpen(false)}>My account</Link>
        </nav>
      )}
    </header>

    {searchOpen && <SearchOverlay onClose={() => setSearchOpen(false)}/>}
    {cartOpen && <MiniCart cart={cart} onClose={() => setCartOpen(false)}/>}
  </>;
}

/** Full-screen search with debounced instant suggestions. */
function SearchOverlay({ onClose }: { onClose: () => void }) {
  const [term, setTerm] = useState("");
  const [results, setResults] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { input.current?.focus(); }, []);

  useEffect(() => {
    if (term.trim().length < 2) { setResults([]); return; }

    // Debounce, and abort the in-flight request so a slow early response
    // cannot overwrite a newer one.
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: controller.signal });
        if (response.ok) setResults(await response.json());
      } catch {
        // aborted or offline; leave the previous results in place
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => { clearTimeout(timer); controller.abort(); };
  }, [term]);

  return (
    <div className="search-overlay" role="dialog" aria-modal="true" aria-label="Search">
      <div className="search-panel" onClick={e => e.stopPropagation()}>
        <form className="search-field" action="/search" method="get">
          <Icon name="search" size={18}/>
          <input
            ref={input}
            name="q"
            value={term}
            onChange={e => setTerm(e.target.value)}
            placeholder="Search by battery, brand, SKU or part number"
            aria-label="Search the catalogue"
          />
          <button type="button" className="header-icon" onClick={onClose} aria-label="Close search">
            <Icon name="close" size={17}/>
          </button>
        </form>

        {term.trim().length >= 2 && (
          <div className="search-results">
            {loading && results.length === 0 && <p className="admin-hint">Searching…</p>}
            {!loading && results.length === 0 && <p className="admin-hint">Nothing matches “{term}”.</p>}
            {results.map(r => (
              <Link key={r.slug} href={`/products/${r.slug}`} onClick={onClose}>
                <div><b>{r.title}</b><small>{r.category}</small></div>
                <span>{r.price}</span>
              </Link>
            ))}
            {results.length > 0 && (
              <Link className="search-all" href={`/search?q=${encodeURIComponent(term)}`} onClick={onClose}>
                See all results <Icon name="arrow" size={14}/>
              </Link>
            )}
          </div>
        )}
      </div>
      <button className="overlay-backdrop" onClick={onClose} aria-label="Close search" tabIndex={-1}/>
    </div>
  );
}

/** Slide-out cart summary (section 6.2, item 14). */
function MiniCart({ cart, onClose }: { cart: CartSummary; onClose: () => void }) {
  return (
    <div className="drawer" role="dialog" aria-modal="true" aria-label="Your cart">
      <button className="overlay-backdrop" onClick={onClose} aria-label="Close cart" tabIndex={-1}/>
      <aside className="drawer-panel">
        <div className="drawer-head">
          <b>Your cart ({cart.count})</b>
          <button className="header-icon" onClick={onClose} aria-label="Close cart"><Icon name="close" size={17}/></button>
        </div>

        {cart.lines.length === 0 ? (
          <div className="drawer-empty">
            <p>Your cart is empty.</p>
            <Link className="button button-dark wide" href="/battery-finder" onClick={onClose}>
              Find your battery <Icon name="arrow"/>
            </Link>
          </div>
        ) : <>
          <div className="drawer-lines">
            {cart.lines.map(line => (
              <div key={line.variantId}>
                <span className={`drawer-thumb${line.image ? " has-photo" : ""}`}>
                  {line.image
                    ? <img className="product-photo" src={line.image} alt="" loading="lazy"/>
                    : <Icon name="bolt" size={18}/>}
                </span>
                <div>
                  <b>{line.title}</b>
                  <small style={{ display: "block", color: "var(--muted)", margin: "2px 0 4px" }}>
                    {line.capacity}{line.capacity && " · "}{line.warrantyMonths} months warranty
                  </small>
                  <small>Qty {line.quantity}</small>
                </div>
                <span>{line.lineTotal.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 })}</span>
              </div>
            ))}
          </div>
          <div className="drawer-foot">
            <div><span>Subtotal</span><b>{cart.total}</b></div>
            <Link className="button button-dark wide" href="/cart" onClick={onClose}>View cart <Icon name="arrow"/></Link>
            <Link className="button button-light wide" href="/checkout" onClick={onClose}>Checkout</Link>
          </div>
        </>}
      </aside>
    </div>
  );
}

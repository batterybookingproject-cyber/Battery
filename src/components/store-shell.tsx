"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Icon, Logo } from "@/components/ui";

export function StoreShell({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  if (admin) return <div className="admin-shell">{children}</div>;
  return <div className="battery-store">
    <div className="announcement"><span><Icon name="bolt" size={13}/> Bengaluru&apos;s battery replacement desk</span><span className="announce-right">Genuine batteries · Free installation · Old battery exchange</span></div>
    <header className="header"><Logo/><nav className="desktop-nav"><Link href="/collections/car-batteries">Car batteries</Link><Link href="/collections/inverter-batteries">Inverter batteries</Link><Link href="/collections/two-wheeler-batteries">Two-wheeler</Link><Link href="/collections/solar-batteries">Solar</Link><Link href="/deals">Offers</Link></nav><div className="header-actions"><button className="header-icon search-trigger" aria-label="Search"><Icon name="search"/></button><Link className="header-icon desktop-user" href="/account" aria-label="Account"><Icon name="user"/></Link><Link className="header-cart" href="/cart"><Icon name="cart"/><b>0</b></Link><button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu"><Icon name={menuOpen ? "close" : "menu"}/></button></div>{menuOpen && <nav className="mobile-nav"><Link href="/collections/car-batteries" onClick={() => setMenuOpen(false)}>Car batteries</Link><Link href="/collections/inverter-batteries" onClick={() => setMenuOpen(false)}>Inverter batteries</Link><Link href="/collections/two-wheeler-batteries" onClick={() => setMenuOpen(false)}>Two-wheeler batteries</Link><Link href="/collections/solar-batteries" onClick={() => setMenuOpen(false)}>Solar batteries</Link><Link href="/deals" onClick={() => setMenuOpen(false)}>Offers</Link></nav>}</header>
    {children}
    <Footer/>
  </div>;
}

export function Footer() { return <footer><div className="footer-top"><div className="footer-brand"><Logo/><p>Genuine battery power, delivered with confidence across Bengaluru.</p><span><Icon name="phone" size={15}/> Need help? <b>080 6100 4100</b></span></div><div><h4>Shop</h4><Link href="/collections/car-batteries">Car batteries</Link><Link href="/collections/inverter-batteries">Inverter batteries</Link><Link href="/collections/two-wheeler-batteries">Two-wheeler</Link><Link href="/collections/solar-batteries">Solar batteries</Link></div><div><h4>Support</h4><Link href="/battery-finder">Battery finder</Link><Link href="/track-order">Track order</Link><Link href="/warranty">Warranty</Link><Link href="/faq">FAQs</Link></div><div className="footer-news"><h4>Stay charged</h4><p>Care tips and offers, straight to your inbox.</p><div><input placeholder="Your email address" aria-label="Email address"/><button aria-label="Subscribe"><Icon name="arrow" size={16}/></button></div></div></div><div className="footer-bottom"><span>© 2026 Voltloop Batteries Pvt. Ltd.</span><div><Link href="/privacy-policy">Privacy</Link><Link href="/terms-conditions">Terms</Link><Link href="/shipping-returns">Shipping & returns</Link></div><span>Made for Bengaluru <i>●</i></span></div></footer>; }
